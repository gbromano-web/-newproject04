import { ACCOUNTS, expect, resetState, signIn, sql, test } from "./support/helpers";
import { CRM_PORT } from "./support/ports";

/** The price list shared with the CRM (ONE_PRICE_LIST=1). Run: AUTH_TEST_ONE_PRICE_LIST=1 npm run test:e2e */
test.beforeEach(async () => {
  await resetState();
  await sql(`DELETE FROM "CrmConnection"`);
});
test.afterAll(() => sql(`DELETE FROM "CrmConnection"`));

test("each country has its own prices per person, and the launch offer stays", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("One plan for your listings and your CRM");
  const plans = page.getByRole("list", { name: "Plans" }).getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2 }) });
  await expect(plans.getByRole("heading", { level: 2 })).toHaveText(["Pro", "Business"]);
  await expect(plans.nth(0)).toContainText("$19");
  await expect(plans.nth(1)).toContainText("$35");
  await expect(page.locator("main")).toContainText("Try everything free for 7 days, no card needed.");
  await expect(page.locator("main")).toContainText("25 live listings free until 31 March 2027");
  await page.getByRole("link", { name: /Prices for UAE/ }).click();
  await expect(plans.nth(0)).toContainText("$59");
  await expect(plans.nth(1)).toContainText("$99");
});

test("an agent is sent to the CRM for a plan, and one who pays already keeps theirs", async ({ page }) => {
  await signIn(page, ACCOUNTS.agent.email, ACCOUNTS.agent.password);
  await page.goto("/dashboard/billing");
  const plan = page.getByRole("region", { name: "Launch offer" });
  await expect(plan).toContainText("Launch offer: 25 live listings free until 31 March 2027.");
  await expect(plan.getByRole("link", { name: "Connect the CRM" })).toHaveAttribute("href", "/dashboard/crm");
  await expect(page.getByRole("button")).not.toContainText([/Pay|a month/]);

  await sql(`INSERT INTO "CrmConnection"(id, "agentId", "keyEncrypted", "keyHash", "planName", "listingLimit") VALUES ('c1', 'a_agent', 'x', 'x', 'Business', 100)`);
  await page.reload();
  await expect(page.getByRole("region", { name: "Business" })).toContainText("Up to 100 live listings");
  await expect(page.getByRole("link", { name: "Open the CRM" })).toHaveAttribute("href", `http://127.0.0.1:${CRM_PORT}`);

  await sql(`UPDATE "CrmConnection" SET "planName" = 'No plan', "listingLimit" = 0`);
  await page.reload();
  await expect(page.getByRole("region", { name: "No plan" })).toContainText("Launch offer: 25 live listings free");
  await expect(page.locator("main")).not.toContainText("Up to 0");

  await sql(`UPDATE "Agent" SET plan = 'BROKER', "planInterval" = 'month', "subscriptionStatus" = 'active', "stripeCustomerId" = 'cus_1' WHERE id = 'a_agent'`);
  try {
    await page.reload();
    await expect(page.getByRole("region", { name: "Brokerage" })).toContainText("$44 a month before VAT.");
    await expect(page.getByRole("button", { name: "Manage billing" })).toBeVisible();
  } finally {
    await sql(`UPDATE "Agent" SET plan = 'STARTER', "planInterval" = NULL, "subscriptionStatus" = NULL, "stripeCustomerId" = NULL WHERE id = 'a_agent'`);
  }
});
