import { ACCOUNTS, authServer, expect, resetState, test } from "./support/helpers";
import { BASE_URL } from "./support/ports";

/** Signing in to the CRM with a Go Search Property account (playbook 3.25). The Auth stand-in plays Supabase's OAuth server. */
test.beforeEach(() => resetState());

test("an agent signs in, confirms once, and passes straight through the next time", async ({ page }) => {
  const visit = "/oauth/consent?authorization_id=auth-ok";
  await page.goto(visit);
  await expect(page).toHaveURL(/\/agent\/sign-in\?next=/);
  await page.getByLabel("Email").fill(ACCOUNTS.agent.email);
  await page.locator("main input[name=password]").fill(ACCOUNTS.agent.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(`${BASE_URL}${visit}`);
  await expect(page.getByText(`You continue as ${ACCOUNTS.agent.email}.`)).toBeVisible();
  await page.getByRole("button", { name: "Continue to The CRM" }).click();
  await expect(page).toHaveURL(`${BASE_URL}/api/health?code=allowed`);
  await page.goto(visit);
  await expect(page).toHaveURL(`${BASE_URL}/api/health?code=allowed`);
});

test("an agent can refuse, an old request is explained, and other addresses are not followed after sign-in", async ({ page }) => {
  await page.goto("/oauth/consent?authorization_id=auth-ok");
  await page.getByLabel("Email").fill(ACCOUNTS.agent.email);
  await page.locator("main input[name=password]").fill(ACCOUNTS.agent.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(`${BASE_URL}/api/health?error=access_denied`);
  await page.goto("/oauth/consent?authorization_id=auth-old");
  await expect(page.getByRole("heading", { name: "This sign-in has expired" })).toBeVisible();
  expect((await authServer.log()).filter((l) => l.path.includes("/oauth/"))).not.toHaveLength(0);

  await page.context().clearCookies();
  await page.goto(`/agent/sign-in?next=${encodeURIComponent("/oauth/consent/../../search?authorization_id=x")}`);
  await page.getByLabel("Email").fill(ACCOUNTS.agent.email);
  await page.locator("main input[name=password]").fill(ACCOUNTS.agent.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});
