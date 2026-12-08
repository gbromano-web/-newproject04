import { ACCOUNTS, authServer, expect, resetState, sql, test } from "./support/helpers";
import type { APIRequestContext } from "@playwright/test";

/**
 * The agent side of the mobile app: token sign-in, the Leads CRM over /api/v1/agent,
 * push alerts for new leads (never with the buyer's details), sign-out.
 * Maria (a_agent) owns p_ph; Omar (a_uae) owns p_ae; Sam (a_short) is in Maria's agency.
 */
const IDS = ["app_mine", "app_team", "app_other"];
const PUSH = { maria: "ExponentPushToken[maria-phone-0001]", gone: "ExponentPushToken[Gone-phone-0002]" };

async function signIn(request: APIRequestContext, who: { email: string; password: string }) {
  const res = await request.post("/api/v1/agent/session", { data: { email: who.email, password: who.password } });
  expect(res.status()).toBe(200);
  const t = await res.json();
  return { authorization: `Bearer ${t.accessToken}`, refreshToken: t.refreshToken as string };
}

test.beforeEach(async () => {
  await resetState();
  await sql(`DELETE FROM "DevicePushToken"`);
  await sql(`DELETE FROM "LeadEvent" WHERE "leadId" = ANY($1) OR "leadId" IN (SELECT id FROM "Lead" WHERE email = 'push.buyer@example.com')`, [IDS]);
  await sql(`DELETE FROM "Lead" WHERE id = ANY($1) OR email = 'push.buyer@example.com'`, [IDS]);
  await sql(`UPDATE "Agent" SET plan = 'STARTER', "subscriptionStatus" = NULL WHERE id = 'a_agent'`);
  await sql(`
    INSERT INTO "Lead"(id, "agentId", "propertyId", channel, name, email, mobile, message, "consentAt", "createdAt", "lastActivityAt", "updatedAt") VALUES
      ('app_mine', 'a_agent', 'p_ph', 'INQUIRY', 'Lito Bautista', 'lito@example.com', '+639171234567', 'Still available?', now(), now() - interval '30 hours', now() - interval '30 hours', now()),
      ('app_team', 'a_short', 'p_ph', 'INQUIRY', 'Tess Villar', 'tess.villar@example.com', '+639179998877', 'Saturday?', now(), now() - interval '2 hours', now() - interval '2 hours', now()),
      ('app_other', 'a_uae', 'p_ae', 'INQUIRY', 'Rania Aziz', 'rania@example.com', '+971501234567', NULL, now(), now() - interval '1 hour', now() - interval '1 hour', now())`);
});

test.describe("Mobile app: agents", () => {
  test("sign-in gives tokens; wrong passwords get the website's answer and limits", async ({ request }) => {
    const bad = await request.post("/api/v1/agent/session", { data: { email: ACCOUNTS.agent.email, password: "nope nope nope" } });
    expect(bad.status()).toBe(401);
    expect((await bad.json()).error).toBe("That email and password do not match.");
    expect((await request.post("/api/v1/agent/session", { form: { email: "x" } })).status()).toBe(415);

    const { authorization, refreshToken } = await signIn(request, ACCOUNTS.agent);
    const me = await (await request.get("/api/v1/agent/me", { headers: { authorization } })).json();
    expect(me).toMatchObject({ name: "Maria Santos", scopes: ["agent"] });

    const refreshed = await request.post("/api/v1/agent/session/refresh", { data: { refreshToken } });
    expect(refreshed.status()).toBe(200);
    expect((await refreshed.json()).accessToken).toBeTruthy();

    expect((await request.get("/api/v1/agent/me")).status()).toBe(401);
    expect((await request.get("/api/v1/agent/me", { headers: { authorization: "Bearer not-a-real-token-at-all-xx" } })).status()).toBe(401);
  });

  test("an agent sees and works only their own leads, with the same rules as the website", async ({ request }) => {
    const { authorization } = await signIn(request, ACCOUNTS.agent);
    const list = await (await request.get("/api/v1/agent/leads", { headers: { authorization } })).json();
    const names = list.leads.map((l: { name: string }) => l.name);
    expect(names).toContain("Lito Bautista");
    expect(names).not.toContain("Tess Villar");
    expect(names).not.toContain("Rania Aziz");
    const lito = list.leads.find((l: { name: string }) => l.name === "Lito Bautista");
    expect(lito).toMatchObject({ email: "lito@example.com", contactHidden: false, stage: "NEW", deadline: { kind: "late" } });
    expect(list.stages.map((s: { id: string }) => s.id)).toEqual(["NEW", "CONTACTED", "MEETING", "OFFER", "WON", "LOST"]);

    const moved = await request.post("/api/v1/agent/leads/app_mine", { headers: { authorization }, data: { action: "stage", stage: "CONTACTED" } });
    expect(moved.status()).toBe(200);
    const { lead } = await moved.json();
    expect(lead).toMatchObject({ stage: "CONTACTED", deadline: { kind: "replied" } });
    expect(lead.history[0].text).toMatch(/First reply|Stage: New → Contacted/);

    const noted = await (await request.post("/api/v1/agent/leads/app_mine", { headers: { authorization }, data: { action: "note", text: "Called from the app" } })).json();
    expect(noted.lead.history.map((h: { text: string }) => h.text)).toContain("Note: Called from the app");
    const [ev] = await sql<{ actor: string }>(`SELECT actor FROM "LeadEvent" WHERE "leadId" = 'app_mine' AND type = 'note'`);
    expect(ev.actor).toBe("a_agent");

    // Someone else's lead: not found, for reading and for changes
    expect((await request.get("/api/v1/agent/leads/app_other", { headers: { authorization } })).status()).toBe(404);
    expect((await request.post("/api/v1/agent/leads/app_other", { headers: { authorization }, data: { action: "stage", stage: "WON" } })).status()).toBe(404);
    expect((await request.post("/api/v1/agent/leads/app_mine", { headers: { authorization }, data: { action: "assign", agentId: "a_short" } })).status()).toBe(403);
  });

  test("a team lead sees the agency's leads with contacts hidden until revealed (recorded)", async ({ request }) => {
    await sql(`UPDATE "Agent" SET plan = 'BROKER', "subscriptionStatus" = 'active' WHERE id = 'a_agent'`);
    const { authorization } = await signIn(request, ACCOUNTS.agent);
    const list = await (await request.get("/api/v1/agent/leads?scope=team", { headers: { authorization } })).json();
    expect(list.scopes).toEqual(["agent", "team"]);
    const tess = list.leads.find((l: { name: string }) => l.name === "Tess Villar");
    expect(tess).toMatchObject({ email: "t•••@example.com", contactHidden: true, responsible: "Sam Cruz" });
    expect(JSON.stringify(list)).not.toContain("tess.villar@example.com");

    const shown = await (await request.post("/api/v1/agent/leads/app_team", { headers: { authorization }, data: { action: "reveal" } })).json();
    expect(shown.lead).toMatchObject({ email: "tess.villar@example.com", contactHidden: false });
    expect(await sql(`SELECT 1 FROM "AuditLog" WHERE action = 'lead.contact_revealed' AND "entityId" = 'app_team'`)).toHaveLength(1);
  });

  test("a new lead alerts the agent's phones without the buyer's details; signing out stops it", async ({ request }) => {
    const { authorization } = await signIn(request, ACCOUNTS.agent);
    expect((await request.post("/api/v1/agent/push-token", { headers: { authorization }, data: { token: "not-a-token", platform: "ios" } })).status()).toBe(400);
    for (const token of [PUSH.maria, PUSH.gone]) {
      expect((await request.post("/api/v1/agent/push-token", { headers: { authorization }, data: { token, platform: "ios" } })).status()).toBe(200);
    }

    // A buyer sends an inquiry on Maria's listing, as the website or the app does
    const [p] = await sql<{ id: string }>(`SELECT id FROM "Property" WHERE id = 'p_ph'`);
    const sent = await request.post("/api/ph/leads", {
      data: { listingId: p.id, name: "Push Buyer", email: "push.buyer@example.com", mobile: "+639170000123", message: "Private question", consent: true },
    });
    expect(sent.status()).toBe(201);
    await expect.poll(async () => (await authServer.pushes()).length, { timeout: 10_000 }).toBe(2);
    const pushes = await authServer.pushes();
    expect(pushes.map((m) => m.to).sort()).toEqual([PUSH.gone, PUSH.maria].sort());
    expect(pushes[0].title).toBe("New lead: Inquiry form");
    expect(pushes[0].body).toBe("About Test 2BR condo in BGC. Open to reply.");
    const text = JSON.stringify(pushes);
    for (const secret of ["Push Buyer", "push.buyer@example.com", "+639170000123", "Private question"]) expect(text).not.toContain(secret);
    // The uninstalled phone was dropped
    await expect.poll(async () => (await sql(`SELECT token FROM "DevicePushToken"`)).map((r) => (r as { token: string }).token)).toEqual([PUSH.maria]);

    // Sign out on this phone: its token goes, and the access token stops working
    const out = await request.delete("/api/v1/agent/session", { headers: { authorization, "x-push-token": PUSH.maria } });
    expect(out.status()).toBe(200);
    expect(await sql(`SELECT 1 FROM "DevicePushToken"`)).toHaveLength(0);
    expect((await request.get("/api/v1/agent/me", { headers: { authorization } })).status()).toBe(401);
  });

  test("an admin signed in on the app gets the Admin view of every lead", async ({ request }) => {
    const res = await request.post("/api/v1/agent/session", { data: { email: ACCOUNTS.admin.email, password: ACCOUNTS.admin.password } });
    const { accessToken } = await res.json();
    // The admin has no agent profile but is an admin: the app shows them all leads
    const me = await (await request.get("/api/v1/agent/me", { headers: { authorization: `Bearer ${accessToken}` } })).json();
    expect(me.scopes).toEqual(["admin"]);
    const list = await (await request.get("/api/v1/agent/leads", { headers: { authorization: `Bearer ${accessToken}` } })).json();
    expect(list.leads.map((l: { name: string }) => l.name)).toEqual(expect.arrayContaining(["Lito Bautista", "Tess Villar", "Rania Aziz"]));
    expect(list.leads.find((l: { name: string }) => l.name === "Rania Aziz").email).toBe("r•••@example.com");
  });
});
