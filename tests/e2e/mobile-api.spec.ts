import { expect, test } from "./support/helpers";

/**
 * The read-only API behind the mobile app (src/app/api/v1). Public listing data
 * only: agents' numbers must never be in it (the app asks /api/ph/leads/call).
 */
const NUMBERS = ["+639990000001", "639990000001", "+971500000001", "971500000001"];

test.describe("Mobile app API", () => {
  test("search returns live listings per country, without agents' numbers", async ({ request }) => {
    const ph = await request.get("/api/v1/listings?country=PH");
    expect(ph.status()).toBe(200);
    const body = await ph.json();
    expect(body.country).toBe("PH");
    expect(body.listings.map((l: { slug: string }) => l.slug)).toContain("test-bgc-2br-condo");
    expect(body.listings.map((l: { slug: string }) => l.slug)).not.toContain("test-dubai-marina-2br");
    const card = body.listings.find((l: { slug: string }) => l.slug === "test-bgc-2br-condo");
    expect(card).toMatchObject({ country: "PH", listingType: "SALE", price: 12500000, bedrooms: 2 });

    const ae = await (await request.get("/api/v1/listings?country=AE&location=Dubai")).json();
    expect(ae.listings.map((l: { slug: string }) => l.slug)).toEqual(["test-dubai-marina-2br"]);

    for (const text of [JSON.stringify(body), JSON.stringify(ae)]) for (const n of NUMBERS) expect(text).not.toContain(n);
    expect((await request.get("/api/v1/listings?country=XX")).status()).toBe(400);
  });

  test("a listing has its details and agent, with only a hint of the number", async ({ request }) => {
    const res = await request.get("/api/v1/listings/test-dubai-marina-2br");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("s-maxage=60");
    const { listing } = await res.json();
    expect(listing).toMatchObject({ slug: "test-dubai-marina-2br", country: "AE", adPermit: "7100001234" });
    expect(listing.agent.name).toBe("Nadia Rahman");
    expect(listing.agent.phoneHint).toMatch(/•/);
    expect(listing.webUrl).toMatch(/\/property\/test-dubai-marina-2br$/);
    const text = JSON.stringify(listing);
    for (const n of NUMBERS) expect(text).not.toContain(n);
    expect(text).not.toMatch(/"(mobile|viber|whatsapp)"/);

    expect((await request.get("/api/v1/listings/no-such-listing")).status()).toBe(404);
  });
});
