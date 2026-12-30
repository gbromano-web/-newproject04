import { authServer, expect, resetState, sql, test } from "./support/helpers";

/**
 * The public site in every country, run against the test database's three
 * listings: test-bgc-2br-condo (Philippines), test-dubai-marina-2br (UAE) and
 * test-riyadh-malqa-villa (Saudi Arabia, switched on in the test build).
 */
test.beforeEach(async () => {
  await resetState();
});

const PH = { slug: "test-bgc-2br-condo", title: "Test 2BR condo in BGC" };
const AE = { slug: "test-dubai-marina-2br", title: "Test 2BR marina apartment" };
const SA = { slug: "test-riyadh-malqa-villa", title: "Test 5BR villa in Al Malqa" };
const TH = { slug: "test-thonglor-1br-condo", title: "Test 1BR condo near BTS Thong Lo" };
const UK = { slug: "test-islington-2bed-flat", title: "Test two-bedroom flat in Islington" };
const MY = { slug: "test-mont-kiara-3br-condo", title: "Test 3-bedroom condo in Mont Kiara" };

test.describe("Country selector", () => {
  test("shows the country with its calling code, and switches country", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: /^Country: Philippines \(\+63\)/ });
    await expect(button).toBeVisible();
    await expect(button).toContainText("+63");

    await button.click();
    const menu = page.getByRole("list", { name: "Choose a country" });
    await expect(menu.getByRole("link")).toHaveText([/Philippines\s*\+63/, /United Arab Emirates\s*\+971/, /Thailand\s*\+66/, /Malaysia\s*\+60/, /United Kingdom\s*\+44/, /Saudi Arabia\s*\+966/]);
    await menu.getByRole("link", { name: /United Arab Emirates/ }).click();
    await expect(page).toHaveURL(/\/uae$/);
    await expect(page.getByRole("button", { name: /^Country: United Arab Emirates \(\+971\)/ })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "UAE listings" })).toContainText("Off-plan");
  });

  test("closes with Escape or a click elsewhere, and is keyboard reachable", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: /^Country:/ });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    // A click anywhere outside the menu (a raw mouse click: the hero slideshow can make <main> "unstable" for locator clicks)
    const box = (await page.locator("main").boundingBox())!;
    await page.mouse.click(box.x + 8, box.y + box.height / 2);
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("a property page sets the country from its listing, and it is remembered", async ({ page }) => {
    await page.goto(`/property/${AE.slug}`);
    await expect(page.getByRole("button", { name: /^Country: United Arab Emirates/ })).toBeVisible();
    await page.goto("/about");
    await expect(page.getByRole("button", { name: /^Country: United Arab Emirates/ })).toBeVisible();
  });

  test("fits on a phone without sideways scrolling", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 780 }, bypassCSP: true, baseURL: test.info().project.use.baseURL });
    const p = await context.newPage();
    for (const path of ["/", "/uae", `/property/${AE.slug}`, "/saudi", `/property/${SA.slug}`, "/saudi/calculator", "/agent/sign-up", "/pricing", "/uae/pricing", "/saudi/pricing", "/thailand", `/property/${TH.slug}`, "/thailand/calculator", "/thailand/pricing", "/uk", `/property/${UK.slug}`, "/uk/calculator", "/uk/pricing", "/malaysia", `/property/${MY.slug}`, "/malaysia/calculator", "/malaysia/pricing"]) {
      await p.goto(path);
      expect(await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
    }
    await context.close();
  });
});

test.describe("Home page by location", () => {
  const from = (country: string) => ({ extraHTTPHeaders: { "x-vercel-ip-country": country } });

  test.describe("a visitor in the UAE", () => {
    test.use(from("AE"));
    test("opens the UAE home page, and can still choose the Philippines", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(/\/uae$/);
      await expect(page.getByRole("button", { name: /^Country: United Arab Emirates/ })).toBeVisible();

      // Picking the Philippines is remembered, so "/" no longer follows the location
      await page.getByRole("button", { name: /^Country:/ }).click();
      await page.getByRole("list", { name: "Choose a country" }).getByRole("link", { name: /Philippines/ }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("button", { name: /^Country: Philippines/ })).toBeVisible();
      await page.goto("/");
      await expect(page).toHaveURL(/\/$/);
      expect((await page.context().cookies()).find((c) => c.name === "gsp_country")?.value).toBe("PH");
    });

    test("search engines and link previews are not redirected", async ({ request }) => {
      const r = await request.get("/", { maxRedirects: 0, headers: { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" } });
      expect(r.status()).toBe(200);
      const human = await request.get("/", { maxRedirects: 0 });
      expect(human.status()).toBe(307);
      expect(human.headers().location).toMatch(/\/uae$/);
      expect(human.headers()["cache-control"]).toContain("no-store");
    });
  });

  test.describe("a visitor in the Philippines", () => {
    test.use(from("PH"));
    test("opens the Philippine home page, and a UAE choice is remembered", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("button", { name: /^Country: Philippines/ })).toBeVisible();
      await page.getByRole("button", { name: /^Country:/ }).click();
      await page.getByRole("list", { name: "Choose a country" }).getByRole("link", { name: /United Arab Emirates/ }).click();
      await expect(page).toHaveURL(/\/uae$/);
      await page.goto("/");
      await expect(page).toHaveURL(/\/uae$/);
    });
  });

  test("a visitor in Saudi Arabia opens the Saudi home page", async ({ request }) => {
    const r = await request.get("/", { maxRedirects: 0, headers: { "x-vercel-ip-country": "SA" } });
    expect(r.status()).toBe(307);
    expect(r.headers().location).toMatch(/\/saudi$/);
  });

  test("a visitor in Thailand opens the Thai home page", async ({ request }) => {
    const r = await request.get("/", { maxRedirects: 0, headers: { "x-vercel-ip-country": "TH" } });
    expect(r.status()).toBe(307);
    expect(r.headers().location).toMatch(/\/thailand$/);
  });

  test("a visitor in Malaysia opens the Malaysian home page", async ({ request }) => {
    const r = await request.get("/", { maxRedirects: 0, headers: { "x-vercel-ip-country": "MY" } });
    expect(r.status()).toBe(307);
    expect(r.headers().location).toMatch(/\/malaysia$/);
  });

  test("a visitor in the UK opens the UK home page", async ({ request }) => {
    const r = await request.get("/", { maxRedirects: 0, headers: { "x-vercel-ip-country": "GB" } });
    expect(r.status()).toBe(307);
    expect(r.headers().location).toMatch(/\/uk$/);
  });

  test("visitors elsewhere get the Philippine home page", async ({ request }) => {
    for (const country of ["US", "QA", ""]) {
      const r = await request.get("/", { maxRedirects: 0, headers: country ? { "x-vercel-ip-country": country } : {} });
      expect(r.status(), country || "no location").toBe(200);
    }
  });
});

test.describe("Listings in both countries", () => {
  test("each home page shows only its own country's listings", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("main")).toContainText(PH.title);
    await expect(page.locator("main")).not.toContainText(AE.title);
    await page.goto("/uae");
    await expect(page.locator("main")).toContainText(AE.title);
    await expect(page.locator("main")).not.toContainText(PH.title);
    await expect(page.locator("main")).not.toContainText(SA.title);
    await page.goto("/saudi");
    await expect(page.locator("main")).toContainText(SA.title);
    await expect(page.locator("main")).not.toContainText(AE.title);
    await page.goto("/thailand");
    await expect(page.locator("main")).toContainText(TH.title);
    await expect(page.locator("main")).not.toContainText(SA.title);
    await page.goto("/uk");
    await expect(page.locator("main")).toContainText(UK.title);
    await expect(page.locator("main")).not.toContainText(TH.title);
    await page.goto("/malaysia");
    await expect(page.locator("main")).toContainText(MY.title);
    await expect(page.locator("main")).not.toContainText(UK.title);
  });

  test("search covers places inside a place, per country", async ({ page }) => {
    await page.goto("/search?location=Metro%20Manila");
    await expect(page.locator("main")).toContainText(PH.title);
    await page.goto("/uae/search?location=Dubai");
    await expect(page.locator("main")).toContainText(AE.title);
    await page.goto("/search?location=Dubai");
    await expect(page.locator("main")).not.toContainText(AE.title);
    await page.goto("/saudi/search?location=Riyadh");
    await expect(page.locator("main")).toContainText(SA.title);
    await page.goto("/saudi/search?location=Jeddah");
    await expect(page.locator("main")).not.toContainText(SA.title);
    await page.goto("/thailand/search?location=Bangkok");
    await expect(page.locator("main")).toContainText(TH.title);
    await page.goto("/thailand/search?location=Phuket");
    await expect(page.locator("main")).not.toContainText(TH.title);
    await page.goto("/search?location=Bangkok");
    await expect(page.locator("main")).not.toContainText(TH.title);
    await page.goto("/uk/search?location=London");
    await expect(page.locator("main")).toContainText(UK.title);
    await page.goto("/uk/search?location=Manchester");
    await expect(page.locator("main")).not.toContainText(UK.title);
  });

  test("Malaysian listing: ringgit, square feet, BOVAEA numbers, tenure, foreign buyers, stamp duty", async ({ page }) => {
    await page.goto(`/property/${MY.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText("RM1.2M");
    await expect(main).toContainText("sqft");
    await expect(main).toContainText("REN 12345, firm E (1) 1234");
    await expect(main).toContainText("Freehold");
    await expect(main).toContainText("Open to foreigners");
    await expect(main).toContainText("Malay");
    // RM1.2m, Malaysian or PR: 1,000 + 8,000 + 15,000 + 8,000 = RM32,000 on the transfer
    await expect(main).toContainText("RM32,000");
    await page.getByLabel("You are").selectOption("FOREIGNER");
    await expect(main).toContainText("RM96,000"); // flat 8%
    await expect(main).toContainText("Kuala Lumpur is RM1,000,000");
    await expect(main).not.toContainText("₱");
  });

  test("Malaysia pages: home, calculator and pricing", async ({ page }) => {
    await page.goto("/malaysia");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your home in Malaysia");
    await page.goto("/malaysia/calculator");
    const main = page.locator("main");
    await page.getByLabel("Property price (RM)").fill("450000");
    await page.getByLabel("You are").selectOption("FIRST_HOME");
    await expect(main).toContainText("pay no stamp duty on the transfer");
    await page.getByLabel("You are").selectOption("THIRD");
    await expect(main).toContainText("Up to 70% margin of financing");
    await page.goto("/malaysia/pricing");
    await expect(main).toContainText("Malaysian service tax of 8%");
    await expect(main).toContainText("BOVAEA");
  });

  test("Malaysian rules: agents need both BOVAEA numbers, list only in Malaysia, and new launches need a KPKT permit", async () => {
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_my' WHERE id = 'p_th'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_thai' WHERE id = 'p_my'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`INSERT INTO "Agent"(id, "userId", "licenseType", "myAgentNumber", "displayName", mobile, "updatedAt") VALUES ('a_nofirm', 'u_unlinked3', 'MY_AGENT', 'REN 99999', 'No Firm', '+60120000000', now())`)).rejects.toThrow(/agent_license_fields/);
    await expect(sql(`UPDATE "Property" SET "listingType" = 'PRE_SELLING' WHERE id = 'p_my'`)).rejects.toThrow(/KPKT advertising and sales permit/);
  });

  test("UK listing: pounds, square feet, material information, redress scheme, mortgage with stamp duty", async ({ page }) => {
    await page.goto(`/property/${UK.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText("£650,000");
    await expect(main).toContainText("sqft");
    await expect(main).toContainText("Band D");
    await expect(main).toContainText("EPC rating");
    await expect(main).toContainText("Leasehold");
    await expect(main).toContainText("118 years");
    await expect(main).toContainText("£1,800 a year");
    await expect(main).toContainText("TPO T01234");
    await expect(main).not.toContainText("Filipino");
    // £650,000 in England, replacing a main home: 0 + 2,500 + 20,000 = £22,500
    await expect(main).toContainText("Stamp Duty Land Tax");
    await expect(main).toContainText("£22,500");
    await expect(main).not.toContainText("Foreign freehold");
    await expect(main).not.toContainText("₱");
    await expect(main.getByRole("link", { name: /Viber/ })).toHaveCount(0);
  });

  test("UK pages: home, calculator by nation and pricing", async ({ page }) => {
    await page.goto("/uk");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your home in the UK");
    await page.goto("/uk/calculator");
    const main = page.locator("main");
    await page.getByLabel("Property price (£)").fill("400000");
    await page.getByLabel("You are").selectOption("FIRST_TIME");
    await expect(main).toContainText("£5,000"); // first-time buyer relief: 5% of £100,000 over £300,000
    await page.getByLabel("Where is the property?").selectOption("SCOTLAND");
    await expect(main).toContainText("Land and Buildings Transaction Tax");
    await page.getByLabel("You are").selectOption("ADDITIONAL");
    await expect(main).toContainText("Up to 75% loan to value");
    await expect(main).toContainText("Additional Dwelling Supplement");
    await page.goto("/uk/pricing");
    await expect(main).toContainText("UK VAT of 20%");
    await expect(main).toContainText("approved redress scheme");
  });

  test("UK rules: agents need a redress scheme, list only in the UK, and live listings need material information", async () => {
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_uk' WHERE id = 'p_th'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_thai' WHERE id = 'p_uk'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`INSERT INTO "Agent"(id, "userId", "licenseType", "displayName", mobile, "updatedAt") VALUES ('a_noredress', 'u_unlinked2', 'UK_AGENT', 'No Scheme', '+447700900000', now())`)).rejects.toThrow(/agent_license_fields/);
    await expect(sql(`UPDATE "Property" SET "epcRating" = NULL WHERE id = 'p_uk'`)).rejects.toThrow(/council tax band and EPC rating/);
    await expect(sql(`UPDATE "Property" SET "leaseYearsRemaining" = NULL WHERE id = 'p_uk'`)).rejects.toThrow(/years left on the lease/);
    await expect(sql(`UPDATE "Property" SET "epcRating" = 'Z' WHERE id = 'p_uk'`)).rejects.toThrow(/property_uk_values/);
  });

  test("Thai listing: baht, square metres, foreign freehold, checked agent, home loan with fees", async ({ page }) => {
    await page.goto(`/property/${TH.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText("฿6.5M");
    await expect(main).toContainText("sqm");
    await expect(main).toContainText("Foreign freehold");
    await expect(main).toContainText("DBD 0105561234567, TREBA 1234");
    await expect(main).toContainText("Your half of the transfer fee (2%)"); // a foreigner with a work permit, the default
    await expect(main).toContainText("Foreign Exchange Transaction form");
    await expect(main).not.toContainText("₱");
    await expect(main).not.toContainText("Advertising permit");
    await expect(main.getByRole("link", { name: /Viber/ })).toHaveCount(0);
  });

  test("Thai pages: home, calculator and pricing in baht and US dollars", async ({ page }) => {
    await page.goto("/thailand");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your home in Thailand");
    await expect(page.getByRole("navigation", { name: "Thailand listings" })).toContainText("Home loans");
    await page.goto("/thailand/calculator");
    await page.getByLabel("You are").selectOption("FOREIGN_ABROAD");
    await expect(page.locator("main")).toContainText("Usually a cash purchase");
    await page.getByLabel("You are").selectOption("THAI");
    await expect(page.locator("main")).toContainText("Up to 100% financing");
    await expect(page.locator("main")).toContainText("Your half of the transfer fee (0.01%)"); // THB 5M default, under the THB 7M cap
    await page.goto("/thailand/pricing");
    await expect(page.locator("main")).toContainText("Thai VAT of 7%");
    await expect(page.locator("main")).toContainText("Thailand has no licence for property agents");
  });

  test("a Thai agent needs a company or association, and lists only in Thailand", async () => {
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_thai' WHERE id = 'p_ae'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_uae' WHERE id = 'p_th'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`INSERT INTO "Agent"(id, "userId", "licenseType", "displayName", mobile, "updatedAt") VALUES ('a_nothai', 'u_unlinked2', 'TH_AGENT', 'No Company', '+66812340000', now())`)).rejects.toThrow(/agent_license_fields/);
  });

  test("Saudi listing: riyals, square metres, REGA advertising licence, FAL licence, home finance with RETT", async ({ page }) => {
    await page.goto(`/property/${SA.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText("SAR 3.2M");
    await expect(main).toContainText("sqm");
    await expect(main).toContainText("REGA advertising licence");
    await expect(main).toContainText("7200012345");
    await expect(main).toContainText("REGA FAL 1100012345");
    await expect(main).toContainText("Open to non-Saudi buyers");
    await expect(main).toContainText("Real estate transaction tax (5%)");
    await expect(main).toContainText("Non-Saudi fee (2%)"); // Riyadh, for a resident (the default)
    await expect(main).not.toContainText("₱");
    await expect(main.getByRole("link", { name: /Viber/ })).toHaveCount(0);
  });

  test("Saudi pages: home, calculator and pricing in riyals and US dollars", async ({ page }) => {
    await page.goto("/saudi");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your home in Saudi Arabia");
    await expect(page.getByRole("navigation", { name: "Saudi Arabia listings" })).toContainText("Home finance");
    await page.goto("/saudi/calculator");
    await page.getByLabel("You are").selectOption("NON_RESIDENT");
    await expect(page.locator("main")).toContainText("Usually a cash purchase");
    await page.getByLabel("You are").selectOption("SAUDI");
    await expect(page.locator("main")).toContainText("Up to 90% financing");
    await expect(page.locator("main")).not.toContainText("Non-Saudi fee");
    await page.goto("/saudi/pricing");
    await expect(page.locator("main")).toContainText("Saudi VAT of 15%");
    await expect(page.locator("main")).toContainText("REGA FAL brokerage licence");
    await expect(page.locator("footer")).toContainText("REGA electronic real estate platform licence (FAL) 7000000001");
  });

  test("a Saudi listing needs its REGA advertising licence to stay live, and a Saudi-licensed broker", async () => {
    await expect(sql(`UPDATE "Property" SET "adPermitNumber" = NULL WHERE id = 'p_sa'`)).rejects.toThrow(/REGA advertising licence number before they go live/);
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_new' WHERE id = 'p_sa'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`UPDATE "Property" SET "agentId" = 'a_saudi' WHERE id = 'p_ae'`)).rejects.toThrow(/needs an agent licensed in that country/);
    await expect(sql(`INSERT INTO "Agent"(id, "userId", "licenseType", "displayName", mobile, "updatedAt") VALUES ('a_nofal', 'u_unlinked', 'SA_BROKER', 'No Licence', '+966500000002', now())`)).rejects.toThrow(/agent_license_fields/);
  });

  test("Philippine listing: pesos, square metres, PRC licence, Viber and WhatsApp", async ({ page }) => {
    await page.goto(`/property/${PH.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText("₱12.5M");
    await expect(main).toContainText("sqm");
    await expect(main).toContainText("PRC 0099999");
    await expect(main.getByRole("link", { name: /Viber/ }).first()).toBeVisible();
  });

  test("UAE listing: dirhams, square feet, Trakheesi permit, BRN and ORN, WhatsApp only", async ({ page }) => {
    await page.goto(`/property/${AE.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText("AED 2.45M");
    await expect(main).toContainText("sqft");
    await expect(main).toContainText("DLD Trakheesi permit");
    await expect(main).toContainText("7100001234");
    await expect(main).toContainText("RERA BRN 12345");
    await expect(main).toContainText("RERA ORN 6789");
    await expect(main).not.toContainText("₱");
    await expect(main.getByRole("link", { name: /Viber/ })).toHaveCount(0);
  });

  test("a suspended agent's listings disappear everywhere at once, and come back when reinstated", async ({ page, request }) => {
    try {
      await sql(`UPDATE "Agent" SET verification = 'REJECTED' WHERE id = 'a_new'`);
      await page.goto(`/property/${AE.slug}`);
      await expect(page.locator("main")).toContainText("This page isn't here");
      await expect(page.locator("main")).not.toContainText("AED 2.45M");
      // The home page's list is cached and refreshes in the background, so it follows within moments
      await expect(async () => {
        await page.goto("/uae");
        await expect(page.locator("main")).not.toContainText(AE.title, { timeout: 1_000 });
      }).toPass({ timeout: 15_000 });
      await page.goto("/uae/search?location=Dubai");
      await expect(page.locator("main")).not.toContainText(AE.title);
      expect(await (await request.get("/sitemap.xml")).text()).not.toContain(AE.slug);
      // Chat links and inquiries treat the listing as gone too
      const chat = await request.get(`/api/ph/leads/whatsapp?listing=p_ae`, { maxRedirects: 0 });
      expect(chat.headers().location).toMatch(/\/search$/);
      const lead = await request.post("/api/ph/leads", { data: { listingId: "p_ae", name: "Ana", email: "ana@example.com", consent: true } });
      expect(lead.status()).toBe(404);
    } finally {
      await sql(`UPDATE "Agent" SET verification = 'VERIFIED' WHERE id = 'a_new'`);
    }
    await page.goto(`/property/${AE.slug}`);
    await expect(page.locator("main")).toContainText("AED 2.45M");
    await expect(async () => {
      await page.goto("/uae");
      await expect(page.locator("main")).toContainText(AE.title, { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
  });

  test("home pages are prerendered and served from cache, not rendered per visit", async ({ request }) => {
    for (const path of ["/", "/uae"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const cc = res.headers()["cache-control"] ?? "";
      expect(cc, `${path} cache-control`).not.toMatch(/no-store|private/);
      expect(cc, `${path} cache-control`).toMatch(/s-maxage=\d+/);
    }
  });

  test("an unknown listing shows the not-found page and is not indexed", async ({ page }) => {
    await page.goto("/property/no-such-listing");
    await expect(page.locator("main")).toContainText("This page isn't here");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });
});

test.describe("Inquiries and saved homes", () => {
  test("an inquiry is stored, with the mobile in international form from the country-code picker", async ({ page }) => {
    await page.goto(`/property/${PH.slug}`);
    const card = page.locator("aside form");
    await card.locator("input[name=name]").fill("Ana Buyer");
    await card.locator("input[name=email]").fill("ana.buyer@example.com");
    await expect(card.getByLabel("Country code")).toHaveValue("PH");
    await card.getByLabel("Mobile number (optional)").fill("0917 765 4321");
    await card.locator("input[name=consent]").check();
    const res = page.waitForResponse((r) => r.url().endsWith("/api/ph/leads") && r.request().method() === "POST");
    await card.getByRole("button", { name: "Send inquiry" }).click();
    expect((await res).status()).toBe(201);
    await expect(page.locator("aside")).toContainText("Inquiry sent.");
    const [lead] = await sql<{ mobile: string; agentId: string }>(`SELECT mobile, "agentId" FROM "Lead" WHERE email = 'ana.buyer@example.com'`);
    expect(lead).toEqual({ mobile: "+639177654321", agentId: "a_agent" });
    // The agent gets an email they can reply to
    await expect.poll(async () => (await authServer.emails()).filter((e) => e.tags[0]?.value === "lead_alert")).toHaveLength(1);
    const [mail] = (await authServer.emails()).filter((e) => e.tags[0]?.value === "lead_alert");
    expect(mail).toMatchObject({ to: ["agent@test.local"], reply_to: "ana.buyer@example.com", subject: `New inquiry: ${PH.title}`, from: "Go Search Property <hello@test.local>" });
    expect(mail.text).toContain("Mobile: +639177654321");
  });

  test("a UAE inquiry defaults to +971", async ({ page }) => {
    await page.goto(`/property/${AE.slug}`);
    await expect(page.locator("aside form").getByLabel("Country code")).toHaveValue("AE");
  });

  test("the heart saves a listing on this device", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: `Save ${PH.title}` }).click();
    await expect(page.getByRole("link", { name: "Saved properties (1)" })).toBeVisible();
    await page.goto("/saved");
    await expect(page.locator("main")).toContainText(PH.title);
  });
});

test.describe("Plans for agents", () => {
  test("the Philippine page shows dollar plans, the launch offer and VAT, and links to sign-up", async ({ page }) => {
    await page.goto("/pricing");
    const main = page.locator("main");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plans for agents and brokers");
    const plans = main.getByRole("list", { name: "Plans" }).getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2 }) });
    await expect(plans.getByRole("heading", { level: 2 })).toHaveText(["Starter", "Pro", "Brokerage"]);
    await expect(plans.nth(0)).toContainText("Free");
    await expect(plans.nth(1)).toContainText("$14");
    await expect(plans.nth(1)).toContainText("$140");
    await expect(plans.nth(2)).toContainText("$44");
    await expect(main).toContainText("Pro free until 31 March 2027");
    await expect(main).toContainText("Prices in US dollars (USD), before VAT (12% where it applies)");
    await expect(page.locator('main ul[aria-label="Plans"]:visible')).not.toContainText(/AED|₱/);
    await expect(plans.nth(0).getByRole("link", { name: "Create a free account" })).toHaveAttribute("href", "/agent/sign-up");
    await expect(plans.nth(2).getByRole("link", { name: "Get Brokerage" })).toHaveAttribute("href", "/dashboard/billing");
    await expect(page.getByRole("button", { name: /^Country: Philippines/ })).toBeVisible();
  });

  test("the UAE page shows its own dollar plans with 5% VAT, and each page links to the other country", async ({ page }) => {
    await page.goto("/pricing");
    await page.getByRole("link", { name: /Prices for UAE/ }).click();
    await expect(page).toHaveURL(/\/uae\/pricing$/);
    const main = page.locator("main");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plans for brokers");
    await expect(main).toContainText("$79");
    await expect(main).toContainText("$269");
    await expect(main).toContainText("VAT (5% where it applies)");
    await expect(main).toContainText("advertising permit");
    // The Philippine page stays mounted but hidden after the client-side navigation: check what is visible
    await expect(page.locator('main ul[aria-label="Plans"]:visible')).not.toContainText("₱");
    await expect(page.getByRole("button", { name: /^Country: United Arab Emirates/ })).toBeVisible();
    await page.getByRole("link", { name: /Prices for Philippines/ }).click();
    await expect(page).toHaveURL(/\/pricing$/);
  });

  test("plans are linked from the footer, sign-up and the sitemap", async ({ page, request }) => {
    await page.goto("/");
    await expect(page.locator("footer").getByRole("link", { name: "Plans and pricing" })).toHaveAttribute("href", "/pricing");
    await page.goto("/agent/sign-up");
    await expect(page.locator("main").getByRole("link", { name: "see plans" })).toHaveAttribute("href", "/pricing");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/pricing</loc>");
    expect(sitemap).toContain("/uae/pricing</loc>");
  });
});

test.describe("Site health", () => {
  test("health check, robots and sitemap", async ({ request }) => {
    const health = await (await request.get("/api/health")).json();
    expect(health).toMatchObject({ status: "ok", database: "ok" });
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /agent/");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Sitemap:");
    // AI training crawlers are turned away from everything; AI search and assistants follow the normal rules
    const groups = robots.split(/\n\s*\n/);
    const training = groups.find((g) => /User-Agent: GPTBot/i.test(g))!;
    expect(training).toMatch(/User-Agent: ClaudeBot/i);
    expect(training).toMatch(/User-Agent: CCBot/i);
    expect(training).toMatch(/User-Agent: Google-Extended/i);
    expect(training).toMatch(/Disallow: \/$/m);
    expect(robots).not.toMatch(/User-Agent: (OAI-SearchBot|ChatGPT-User|PerplexityBot|Claude-User|Googlebot)\b/i);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain(`/property/${PH.slug}`);
    expect(sitemap).toContain(`/property/${AE.slug}`);
    expect(sitemap).toContain("/uae/search");
  });

  test("every footer link opens", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = [...new Set(await page.locator("footer a").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? "")))].filter((h) => h.startsWith("/"));
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) expect((await request.get(href.split("#")[0])).status(), href).toBeLessThan(400);
  });

  test("main pages load without browser errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const path of ["/", "/uae", "/search", "/uae/search", "/calculator", "/uae/calculator", "/pricing", "/uae/pricing", `/property/${PH.slug}`, `/property/${AE.slug}`, "/about", "/contact", "/terms", "/privacy", "/agent/sign-up"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
    }
    expect(errors).toEqual([]);
  });

  test("inquiries are rate limited without crashing", async ({ request }) => {
    const body = { listingId: "p_ph", name: "Spam", email: "spam@example.com", consent: true };
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await request.post("/api/ph/leads", { data: body, headers: { "x-real-ip": "203.0.113.77" } })).status());
    expect(codes.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
    expect(codes.slice(5)).toEqual([429, 429]);
  });
});

test.describe("Scraping protection", () => {
  // Maria Santos, the agent of both test listings in the Philippines
  const MOBILE = "+639990000001";
  const DIGITS = "9990000001";

  test("agents' numbers are not in listing or search pages; a visitor reveals one on request", async ({ page, request }) => {
    await sql(`DELETE FROM "Lead" WHERE channel = 'CALL'`);
    for (const path of [`/property/${PH.slug}`, "/search?location=Taguig", "/"]) {
      const html = await (await request.get(path)).text();
      expect(html, path).not.toContain(DIGITS);
    }
    // Omar Saeed, the UAE test agent
    for (const path of [`/property/${AE.slug}`, "/uae/search?location=Dubai", "/uae"]) {
      const html = await (await request.get(path)).text();
      expect(html, path).not.toContain("500000009");
    }
    await page.goto(`/property/${PH.slug}`);
    const card = page.locator("#inquire");
    await expect(card.getByRole("button", { name: /Show number \+63 999 ••• ••••/ })).toBeVisible();
    await card.getByRole("button", { name: /Show number/ }).click();
    await expect(card.getByRole("link", { name: "Call +63 999 000 0001" })).toHaveAttribute("href", `tel:${MOBILE}`);
    // Recorded once as a call lead, even if revealed again
    await page.reload();
    await page.locator("#inquire").getByRole("button", { name: /Show number/ }).click();
    await expect(page.locator("#inquire").getByRole("link", { name: /Call \+63/ })).toBeVisible();
    const calls = await sql<{ n: number }>(`SELECT count(*)::int AS n FROM "Lead" WHERE channel = 'CALL' AND "agentId" = 'a_agent'`);
    expect(calls[0].n).toBe(1);
  });

  test("numbers can't be harvested in bulk through the reveal or chat links", async ({ request }) => {
    const [{ id }] = await sql<{ id: string }>(`SELECT id FROM "Property" WHERE slug = $1`, [PH.slug]);
    const reveal = () => request.post("/api/ph/leads/call", { data: { listingId: id } });
    for (let i = 0; i < 15; i++) expect((await reveal()).status()).toBe(200);
    const over = await reveal();
    expect(over.status()).toBe(429);
    expect(await over.json()).not.toHaveProperty("mobile");

    const chat = () => request.get(`/api/ph/leads/whatsapp?listing=${id}`, { maxRedirects: 0 });
    for (let i = 0; i < 20; i++) expect((await chat()).status()).toBe(302);
    const blocked = await chat();
    expect(blocked.status()).toBe(429);
    expect(blocked.headers().location).toBeUndefined();
    expect(await blocked.text()).not.toContain(DIGITS);
    // Wrong content type or unknown listing never reveals anything
    expect((await request.post("/api/ph/leads/call", { data: "listingId=x", headers: { "content-type": "application/x-www-form-urlencoded" } })).status()).toBe(415);
  });
});

