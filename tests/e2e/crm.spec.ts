import { createHash, randomBytes } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { findPlace, toValues, type Place } from "../../src/lib/server/crm/mapping";
import type { CrmLead, PublicListing } from "../../src/lib/server/crm/client";
import { ACCOUNTS, authServer, expect, resetState, signIn, sql, test } from "./support/helpers";
import { BASE_URL, CRM_PORT, PORTAL_SECRET } from "./support/ports";

/**
 * The connection to the owner's CRM (playbook 3.25), against a stand-in that
 * answers like the CRM's website API: listings come in, inquiries go out.
 * Its /connect page agrees at once; in the CRM the person signs in and confirms.
 */

const KEY = `crm_${"k".repeat(43)}`;
const PHOTOS = "https://crm-test.supabase.co/storage/v1/object/public/photos/";
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const crm = {
  listings: [] as object[],
  reports: new Map<string, { state: string; url?: string; message?: string }>(),
  leads: [] as CrmLead[],
  down: false,
  keys: [KEY],
  account: { plan: "Pro", listings: 25 },
  codes: new Map<string, string>(), // one-time code -> challenge
};
const server = http.createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const url = new URL(req.url!, "http://crm");
    const send = (status: number, body: unknown) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    const bearer = (req.headers.authorization ?? "").replace("Bearer ", "");
    if (url.pathname === "/connect") {
      const code = randomBytes(32).toString("base64url");
      crm.codes.set(code, url.searchParams.get("challenge")!);
      return res.writeHead(303, { location: `${BASE_URL}/dashboard/crm/connected?code=${code}` }).end();
    }
    if (crm.down) return send(503, { error: { message: "Down" } });
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null;
    if (url.pathname === "/api/site/v1/connect") {
      if (bearer !== PORTAL_SECRET) return send(401, { error: { message: "No" } });
      const challenge = crm.codes.get(body.code);
      crm.codes.delete(body.code);
      if (!challenge || challenge !== createHash("sha256").update(body.verifier).digest("base64url") || body.country !== "PH") return send(400, { error: { message: "Late" } });
      return send(200, { key: KEY });
    }
    if (!crm.keys.includes(bearer)) return send(401, { error: { message: "This key is not valid." } });
    if (url.pathname === "/api/site/v1/account") return send(200, crm.account);
    if (url.pathname === "/api/site/v1/listings") {
      const from = Number(url.searchParams.get("cursor") ?? 0);
      const page = crm.listings.slice(from, from + Number(url.searchParams.get("limit")));
      return send(200, { listings: page, cursor: String(from + page.length), hasMore: from + page.length < crm.listings.length });
    }
    if (url.pathname === "/api/site/v1/leads") {
      if (!crm.leads.some((l) => l.id === body.id)) crm.leads.push(body);
      return send(201, { contactId: uuid(1), opportunityId: uuid(2), isNew: true });
    }
    const status = /^\/api\/site\/v1\/listings\/([^/]+)\/status$/.exec(url.pathname);
    if (status) crm.reports.set(status[1], body);
    send(200, { ok: true });
  });
});

const listing = (n: number, over: Partial<PublicListing> = {}): PublicListing => ({
  id: uuid(n), reference: `L-${n}`, updatedAt: "2026-12-24T08:00:00.000Z", state: "published",
  title: `CRM condo number ${n} with city views`, description: "Two bedrooms, close to the park, shops and offices. Parking included.",
  listingType: "sale", propertyType: "condominium", price: 9_500_000, currency: "PHP", rentPeriod: null, priceNegotiable: true, associationDues: 5200,
  floorArea: 60, lotArea: null, bedrooms: 2, bathrooms: 2, parkingSlots: 1, furnishing: "semi_furnished", titleType: "cct", foreignOwnership: true,
  countryCode: "PH", city: "Taguig City", area: "BGC", addressLine: null, latitude: 14.55, longitude: 121.05, isExactPosition: false,
  adPermitNumber: null, videoUrl: null, tourUrl: null, details: [{ key: "floor_level", label: "Floor", value: 21 }],
  photos: [{ id: uuid(900 + n), kind: "photo", url: `${PHOTOS}a/${n}.jpg`, width: 1600, height: 1000, caption: null }],
  priceChanges: [], agent: { name: "Maria Santos", email: ACCOUNTS.agent.email }, publishedAt: "2026-12-24T07:00:00.000Z", ...over,
});

const run = async (auth = "Bearer e2e-cron-secret") => {
  const res = await fetch(`${BASE_URL}/api/cron/crm-sync`, { headers: { authorization: auth } });
  return { status: res.status, body: await res.json() };
};
const row = async (n: number) =>
  (await sql<Record<string, unknown>>(`SELECT p.*, p.status::text AS st, (SELECT count(*)::int FROM "PropertyMedia" m WHERE m."propertyId" = p.id) AS photos FROM "Property" p WHERE "crmListingId" = $1`, [uuid(n)]))[0];
const inquiry = (listingId: string, name: string) =>
  fetch(`${BASE_URL}/api/ph/leads`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` },
    body: JSON.stringify({ listingId, name, email: "buyer@example.com", mobile: "+639171234567", message: "Is it still available?", consent: true }),
  });

const cleanUp = async () => {
  await sql(`DELETE FROM "CrmConnection"`);
  await sql(`DELETE FROM "Lead" WHERE email = 'buyer@example.com'`);
  await sql(`DELETE FROM "Property" WHERE id LIKE 'l\\_%'`);
  await sql(`DELETE FROM "Agent" WHERE id = 'a_sales'`);
  await sql(`DELETE FROM "User" WHERE id = 'u_sales'`);
  await sql(`UPDATE "Agent" SET verification = 'VERIFIED' WHERE id = 'a_agent'`);
};
/** Connects through the page, as an agent does. */
async function connect(page: import("@playwright/test").Page) {
  await signIn(page, ACCOUNTS.agent.email, ACCOUNTS.agent.password);
  await page.getByRole("link", { name: "Your CRM" }).click();
  await page.getByRole("link", { name: "Connect the CRM" }).click();
  await page.waitForURL("**/dashboard/crm");
}

test.beforeAll(async () => {
  await new Promise<void>((done) => server.listen(CRM_PORT, "127.0.0.1", done));
  expect((server.address() as AddressInfo).port).toBe(CRM_PORT);
});
test.afterAll(async () => {
  await cleanUp();
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
});
test.beforeEach(async () => {
  await resetState();
  await cleanUp();
  Object.assign(crm, { listings: [], leads: [], down: false, keys: [KEY], account: { plan: "Pro", listings: 25 } });
  crm.codes.clear();
  crm.reports.clear();
});

test.describe("CRM connection", () => {
  test("listings arrive, follow changes, and cannot be edited on the site until the CRM is disconnected", async ({ page }) => {
    crm.listings = [listing(1), listing(2, { listingType: "rent", rentPeriod: "monthly", price: 55_000, details: [{ key: "deposit_months", label: "", value: 2 }] })];
    await connect(page);
    await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
    await expect(page.getByText("Pro, up to 25 live listings")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open the CRM" })).toHaveAttribute("href", `http://127.0.0.1:${CRM_PORT}`);

    const first = await row(1);
    expect(first).toMatchObject({ st: "ACTIVE", agentId: "a_agent", bedrooms: 2, floorLevel: 21, priceNegotiable: true, showExactPin: false, photos: 1 });
    expect(await row(2)).toMatchObject({ st: "ACTIVE", rentPeriod: "MONTHLY", rentDepositMonths: 2 });
    expect(crm.reports.get(uuid(1))).toEqual({ state: "live", url: `${BASE_URL}/property/${first.slug}` });
    const stored = await sql<{ keyEncrypted: string }>(`SELECT * FROM "CrmConnection"`);
    expect(JSON.stringify(stored)).not.toContain(KEY);

    await page.goto(`/property/${first.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("CRM condo number 1 with city views");
    expect(await page.content()).toContain("crm-test.supabase.co");

    // The site's own editor stays out of it, also when someone calls the action directly
    await page.goto(`/dashboard/listings/${first.id}`);
    await expect(page.getByText("This listing is managed in your CRM.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pause" })).toHaveCount(0);

    // A new price, a sold one, and nothing sent twice
    crm.reports.clear();
    crm.listings.push(listing(1, { price: 9_000_000, updatedAt: "2026-12-24T09:00:00.000Z" }), listing(2, { state: "rented", listingType: "rent", rentPeriod: "monthly" }));
    expect((await run()).body).toMatchObject({ connections: 1, read: 2, failed: 0 });
    expect(Number((await row(1)).price)).toBe(9_000_000);
    expect(await sql(`SELECT 1 FROM "PriceChange" WHERE "propertyId" = $1`, [first.id])).toHaveLength(1);
    expect((await row(2)).st).toBe("RENTED");
    expect(crm.reports.get(uuid(2))).toMatchObject({ state: "removed" });
    expect((await run()).body).toMatchObject({ read: 0 });
    crm.listings.push({ id: uuid(1), reference: "L-1", updatedAt: "2026-12-24T10:00:00.000Z", state: "removed" });
    await run();
    expect((await row(1)).st).toBe("PAUSED");

    await page.goto("/dashboard/crm");
    await page.getByRole("button", { name: "Disconnect" }).click();
    await page.getByRole("button", { name: "Disconnect the CRM" }).click();
    await expect(page.getByRole("link", { name: "Connect the CRM" })).toBeVisible();
    await page.goto(`/dashboard/listings/${first.id}`);
    await expect(page.getByRole("button", { name: "Publish again" })).toBeVisible();

    // Connecting again finds the listings instead of copying them
    crm.listings = [listing(1)];
    await page.goto("/dashboard/crm");
    await page.getByRole("link", { name: "Connect the CRM" }).click();
    await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
    expect(await sql(`SELECT 1 FROM "Property" WHERE "crmListingId" = $1`, [uuid(1)])).toHaveLength(1);
    expect((await row(1)).st).toBe("ACTIVE");
  });

  test("a listing that breaks a rule is refused with a reason, and the others go on", async ({ page }) => {
    crm.listings = [
      listing(1, { photos: [] }),
      listing(2, { city: "Atlantis", area: null }),
      listing(3, { price: null }),
      listing(4, { currency: "AED" }),
      listing(5, { photos: [{ id: uuid(5), kind: "photo", url: "https://evil.supabase.co/storage/v1/object/public/x.jpg", width: 1, height: 1, caption: null }] }),
      listing(6, { listingType: "foreclosed" }),
      listing(7),
    ];
    await connect(page);
    await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
    const said = (n: number) => crm.reports.get(uuid(n))!;
    expect(said(1)).toEqual({ state: "rejected", message: "Add at least one photo." });
    expect(said(2).message).toContain('does not know the place "Atlantis"');
    expect(said(3).message).toContain("Enter the price in pesos");
    expect(said(4).message).toBe("The price must be in PHP.");
    expect(said(5).message).toBe("Add at least one photo.");
    expect(said(6).message).toContain("Name the foreclosing institution");
    expect(said(7).state).toBe("live");

    // A live listing that becomes wrong comes off, because its old price is no longer true
    crm.listings.push(listing(7, { price: 0 }));
    await run();
    expect((await row(7)).st).toBe("PAUSED");
    expect(said(7).state).toBe("rejected");

    // What the site's team took down stays down, and a listing that vanished from the CRM goes with the nightly full read
    await sql(`UPDATE "Property" SET status = 'REJECTED' WHERE "crmListingId" = $1`, [uuid(7)]);
    crm.listings = [listing(7), listing(8)];
    await sql(`UPDATE "CrmConnection" SET "fullSyncAt" = now() - interval '2 days'`);
    await run();
    expect((await row(7)).st).toBe("REJECTED");
    expect((await row(8)).st).toBe("ACTIVE");
    crm.listings = [listing(7)];
    await sql(`UPDATE "CrmConnection" SET "fullSyncAt" = now() - interval '2 days'`);
    await run();
    expect((await row(8)).st).toBe("PAUSED");
  });

  test("a broker's connection covers their salespersons and nobody else", async ({ page }) => {
    await sql(`INSERT INTO "User"(id, email, role, "updatedAt") VALUES ('u_sales', 'sales@test.local', 'AGENT', now())`);
    await sql(`INSERT INTO "Agent"(id, "userId", "licenseType", "dhsudAccreditationNumber", "supervisingBrokerId", "displayName", mobile, verification, "updatedAt")
      VALUES ('a_sales', 'u_sales', 'REAL_ESTATE_SALESPERSON', 'DH-1', 'a_agent', 'Lito Ramos', '+639990000077', 'PENDING', now())`);
    crm.listings = [
      listing(1, { agent: { name: "Lito", email: "Sales@test.local" } }),
      listing(2, { agent: { name: "Sam", email: ACCOUNTS.shortlived.email } }),
      listing(3, { agent: null }),
    ];
    await connect(page);
    await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
    expect((await row(1)).agentId).toBe("a_sales");
    expect(crm.reports.get(uuid(1))!.state).toBe("in_review"); // not verified yet
    expect((await row(2)).agentId).toBe("a_agent"); // Sam works under another licence
    expect((await row(3)).agentId).toBe("a_agent");
    await sql(`UPDATE "Agent" SET verification = 'VERIFIED' WHERE id = 'a_sales'`);
    await sql(`UPDATE "CrmConnection" SET "fullSyncAt" = now() - interval '2 days'`);
    await run();
    expect(crm.reports.get(uuid(1))!.state).toBe("live");
  });

  test("inquiries go to the CRM, wait while it is down, and are never sent twice", async ({ page }) => {
    crm.listings = [listing(1)];
    await connect(page);
    await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
    const id = (await row(1)).id as string;

    expect((await inquiry(id, "Ben Cruz")).status).toBe(201);
    await expect.poll(() => crm.leads.length).toBe(1);
    expect(crm.leads[0]).toMatchObject({ listingId: uuid(1), agentEmail: ACCOUNTS.agent.email, name: "Ben Cruz", phone: "+639171234567", message: "Is it still available?", intent: "buy" });
    expect(crm.leads[0].consentAt).toBeTruthy();
    // The CRM emails the agent, so the site does not do it as well
    expect((await authServer.emails()).filter((e) => JSON.stringify(e).includes("Ben Cruz"))).toHaveLength(0);

    // Down: the buyer notices nothing, the agent gets the site's email, and the inquiry follows later
    crm.down = true;
    expect((await inquiry("p_ph", "Carla Lim")).status).toBe(201);
    await expect.poll(async () => (await authServer.emails()).filter((e) => JSON.stringify(e).includes("Carla Lim")).length).toBe(1);
    await page.goto("/dashboard/crm");
    await expect(page.getByText("Inquiries not yet in the CRM")).toBeVisible();
    crm.down = false;
    expect((await run()).body.leads).toBe(0); // not due yet
    await sql(`UPDATE "CrmLeadDelivery" SET "nextAttemptAt" = now()`);
    expect((await run()).body.leads).toBe(1);
    expect(crm.leads[1].listingId).toBeUndefined(); // the site's own listing: named in the message instead
    expect(crm.leads[1].message).toContain("About: Test 2BR condo in BGC");
    await sql(`UPDATE "CrmLeadDelivery" SET "nextAttemptAt" = now()`);
    expect((await run()).body.leads).toBe(0);
    expect(crm.leads).toHaveLength(2);

    // Another agent's inquiry does not go to this CRM
    await inquiry("p_ae", "Dana Aziz");
    await run();
    expect(crm.leads).toHaveLength(2);
  });

  test("a key that no longer works is explained, and strangers cannot start a run", async ({ page }) => {
    await connect(page);
    await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
    crm.keys = [];
    await page.getByRole("button", { name: "Update now" }).click();
    await expect(page.locator("main").getByText("The CRM no longer accepts this key.").first()).toBeVisible();
    expect((await run("Bearer wrong")).status).toBe(401);
    crm.keys = [KEY];
    await page.goto("/dashboard/crm");
    await page.getByRole("link", { name: "Connect again" }).click();
    await expect(page.getByText("The CRM no longer accepts this key.")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Connect again" })).toHaveCount(0);
    await sql(`UPDATE "Agent" SET verification = 'PENDING' WHERE id = 'a_agent'`);
    await page.goto("/dashboard/crm/start");
    await expect(page.getByText("You can connect the CRM once your licence is verified.")).toBeVisible();
  });

  test("only the browser that started can finish connecting, and a code works once", async ({ page }) => {
    await signIn(page, ACCOUNTS.agent.email, ACCOUNTS.agent.password);
    const connections = () => sql(`SELECT 1 FROM "CrmConnection"`);
    const late = page.getByText("The connection was not finished in time. Please connect again.");

    // A link with someone else's code: this browser never started, so it has no secret to show
    const code = randomBytes(32).toString("base64url");
    crm.codes.set(code, createHash("sha256").update("their secret").digest("base64url"));
    await page.goto(`/dashboard/crm/connected?code=${code}`);
    await expect(late).toBeVisible();
    expect(crm.codes.has(code)).toBe(true); // not even sent on
    expect(await connections()).toHaveLength(0);

    // Started here, but the code belongs to another start
    const context = page.context();
    await context.request.get("/dashboard/crm/start", { maxRedirects: 0 });
    await page.goto(`/dashboard/crm/connected?code=${code}`);
    await expect(late).toBeVisible();
    expect(await connections()).toHaveLength(0);

    crm.down = true;
    await page.getByRole("link", { name: "Connect the CRM" }).click();
    await expect(page.getByText("The CRM could not be reached. Please try again in a minute.")).toBeVisible();
    expect(await connections()).toHaveLength(0);
  });

  test("a smaller plan pauses the newest listings after 14 days, and a bigger one brings them back", async ({ page }) => {
    // Without the launch offer: a paid site plan would also raise the limit, a free one includes 3
    const n = 27;
    crm.listings = Array.from({ length: n }, (_, i) => listing(i + 1, { publishedAt: `2026-12-${String(1 + Math.floor(i / 2)).padStart(2, "0")}T0${i % 2}:00:00.000Z` }));
    crm.account = { plan: "Business", listings: 50 };
    await connect(page);
    await run();
    const live = async () => (await sql<{ n: number }>(`SELECT count(*)::int AS n FROM "Property" WHERE "crmListingId" IS NOT NULL AND status = 'ACTIVE'`))[0].n;
    expect(await live()).toBe(n);

    const nightly = () => sql(`UPDATE "CrmConnection" SET "fullSyncAt" = now() - interval '2 days'`);
    crm.account = { plan: "Pro", listings: 25 };
    await nightly();
    await run();
    expect(await live()).toBe(n);
    await sql(`UPDATE "CrmConnection" SET "overLimitSince" = now() - interval '15 days'`);
    await nightly();
    await run();
    expect(await live()).toBe(25);

    // One more is refused with the reason
    crm.reports.clear();
    crm.listings.push(listing(40));
    await run();
    expect(crm.reports.get(uuid(40))).toMatchObject({ state: "rejected" });
    expect(crm.reports.get(uuid(40))!.message).toContain("25");

    crm.account = { plan: "Business", listings: 50 };
    await nightly();
    await run();
    expect(await live()).toBe(n + 1);
  });
});

test("places are matched by name and alias, and never guessed", () => {
  const place = (id: string, name: string, level: string, ancestorIds: string[] = [], aliases: string[] = []): Place => ({ id, name, displayName: name, aliases, ancestorIds, level, lat: 1, lng: 1 });
  const places = [
    place("cebu", "Cebu", "PROVINCE"), place("cebu-city", "Cebu City", "CITY", ["cebu"]), place("taguig", "Taguig", "CITY"),
    place("bgc", "Bonifacio Global City", "DISTRICT", ["taguig"], ["BGC", "The Fort"]),
    place("sa1", "San Antonio", "BARANGAY", ["taguig"]), place("sa2", "San Antonio", "BARANGAY", ["cebu", "cebu-city"]),
    place("dn", "Las Piñas", "CITY"),
  ];
  const find = (city: string | null, area: string | null) => findPlace(places, city, area)?.id ?? null;
  expect(find("City of Taguig", "bgc")).toBe("bgc");
  expect(find("Taguig City", "Unknown village")).toBe("taguig");
  expect(find("Cebu City", null)).toBe("cebu-city");
  expect(find("Cebu", null)).toBe("cebu");
  expect(find("Cebu City", "San Antonio")).toBe("sa2");
  expect(find(null, "San Antonio")).toBeNull();
  expect(find("las pinas", null)).toBe("dn");
  expect(find("Atlantis", "BGC")).toBeNull();
  expect(toValues(listing(1, { floorArea: 100 }), "x", "AE").floorArea).toBe("1076.39");
});
