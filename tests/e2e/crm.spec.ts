import { ACCOUNTS, expect, resetState, signIn, sql, test } from "./support/helpers";

/**
 * Leads CRM (/dashboard/leads). Agents see their own leads with the buyer's
 * details; a broker on a paid Brokerage plan also sees the agency's leads with
 * contacts hidden until revealed (recorded); admins see everything. Every change
 * lands in the lead's history.
 *   Maria (a_agent, agency ag_test)  Sam (a_short, ag_test)  Omar (a_uae, no agency)
 */
const IDS = ["crm_late", "crm_team", "crm_other"];

const cleanUp = async () => {
  await sql(`DELETE FROM "LeadEvent" WHERE "leadId" = ANY($1)`, [IDS]);
  await sql(`DELETE FROM "Lead" WHERE id = ANY($1)`, [IDS]);
  await sql(`DELETE FROM "DataRequest"`);
  await sql(`UPDATE "Agent" SET plan = 'STARTER', "subscriptionStatus" = NULL WHERE id = 'a_agent'`);
};

test.beforeEach(async () => {
  await resetState();
  await cleanUp();
  await sql(`
    INSERT INTO "Lead"(id, "agentId", "propertyId", channel, name, email, mobile, message, "consentAt", "createdAt", "lastActivityAt", "updatedAt") VALUES
      ('crm_late', 'a_agent', 'p_ph', 'INQUIRY', 'Lito Bautista', 'lito@example.com', '+639171234567', 'Still available?', NULL, now() - interval '30 hours', now() - interval '30 hours', now()),
      ('crm_team', 'a_short', 'p_ph', 'INQUIRY', 'Tess Villar', 'tess.villar@example.com', '+639179998877', 'Can I view on Saturday?', now(), now() - interval '2 hours', now() - interval '2 hours', now()),
      ('crm_other', 'a_uae', NULL, 'SAMPLE_COMPUTATION', 'Rania Aziz', 'rania@example.com', '+971501234567', NULL, now(), now() - interval '1 hour', now() - interval '1 hour', now())`);
});
test.afterAll(cleanUp);

const leadRow = (page: import("@playwright/test").Page, name: string) => page.getByRole("row").filter({ hasText: name });

test.describe("Leads CRM", () => {
  test("an agent sees only their own leads, with contacts, deadlines and consent", async ({ page }) => {
    await signIn(page, ACCOUNTS.agent.email, ACCOUNTS.agent.password);
    await page.getByRole("link", { name: "Open Leads CRM" }).click();
    await expect(page.getByRole("heading", { name: "Leads", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Our promise")).toContainText("within 24 hours");
    // Five columns, the simplified list
    await expect(page.getByRole("columnheader")).toHaveText(["Lead", "Stage", "Responsible", "Reply by", "Last activity"]);
    await expect(page.getByText("Viewing as")).toHaveCount(0); // one role only

    const row = leadRow(page, "Lito Bautista");
    await expect(row).toContainText("lito@example.com");
    await expect(row).toContainText("Late — reply now");
    await expect(row).toContainText("Test 2BR condo in BGC · Inquiry form");
    await expect(page.getByText("Tess Villar")).toHaveCount(0);
    await expect(page.getByText("Rania Aziz")).toHaveCount(0);

    await page.getByRole("textbox", { name: "Search leads" }).fill("nobody-matches");
    await page.keyboard.press("Enter");
    await expect(page.getByText("No leads match.")).toBeVisible();

    // Someone else's lead can't be opened by id
    await page.goto("/dashboard/leads/crm_team");
    await expect(page.getByText("Tess Villar")).toHaveCount(0);
    await expect(page.getByText("tess.villar@example.com")).toHaveCount(0);
  });

  test("moving a stage records the reply and the history; Kanban shows it", async ({ page }) => {
    await signIn(page, ACCOUNTS.agent.email, ACCOUNTS.agent.password);
    await page.goto("/dashboard/leads");
    const row = leadRow(page, "Lito Bautista");
    await row.getByRole("combobox").selectOption("CONTACTED");
    await row.getByRole("button", { name: "Move" }).click();
    await expect(leadRow(page, "Lito Bautista")).toContainText("Replied");
    await expect(page.getByRole("link", { name: /^Contacted 1$/ })).toBeVisible();

    const [lead] = await sql<{ status: string; firstReplyAt: Date | null }>(`SELECT status::text, "firstReplyAt" FROM "Lead" WHERE id = 'crm_late'`);
    expect(lead.status).toBe("CONTACTED");
    expect(lead.firstReplyAt).not.toBeNull();
    const events = await sql<{ type: string; actor: string }>(`SELECT type, actor FROM "LeadEvent" WHERE "leadId" = 'crm_late' ORDER BY "createdAt"`);
    expect(events.map((e) => e.type)).toEqual(["stage_changed", "replied"]);
    expect(events[0].actor).toBe("a_agent");

    await page.getByRole("link", { name: "Kanban" }).click();
    await expect(page.getByRole("region", { name: "Contacted" })).toContainText("Lito Bautista");
    await expect(page.getByRole("region", { name: "New" })).not.toContainText("Lito Bautista");
    await expect(page.getByRole("region")).toHaveCount(6); // New, Contacted, Viewing, Offer, Won, Lost

    await page.getByRole("link", { name: "Lito Bautista" }).click();
    await page.getByRole("textbox", { name: "Add a note" }).fill("Called, sending the price list");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByRole("status")).toHaveText("Note added.");
    await expect(page.getByRole("region", { name: "History" })).toContainText("Note: Called, sending the price list");
    await expect(page.getByRole("region", { name: "History" })).toContainText("Stage: New → Contacted");
  });

  test("a broker team lead sees the agency's leads with contacts hidden, reveals (recorded), reassigns and exports", async ({ page }) => {
    await sql(`UPDATE "Agent" SET plan = 'BROKER', "subscriptionStatus" = 'active' WHERE id = 'a_agent'`);
    await signIn(page, ACCOUNTS.agent.email, ACCOUNTS.agent.password);
    await page.goto("/dashboard/leads");
    const roles = page.getByRole("navigation", { name: "Viewing as" });
    await expect(roles).toContainText("Agent");
    await roles.getByRole("link", { name: "Team lead" }).click();

    const row = leadRow(page, "Tess Villar");
    await expect(row).toContainText("t•••@example.com");
    await expect(row).not.toContainText("tess.villar@example.com");
    await expect(row).toContainText("Sam Cruz");
    await expect(leadRow(page, "Lito Bautista")).toContainText("lito@example.com"); // own lead: in full
    await expect(page.getByText("Rania Aziz")).toHaveCount(0); // not in the agency

    await row.getByRole("link", { name: "Tess Villar" }).click();
    await expect(page.getByText("tess.villar@example.com")).toHaveCount(0);
    await page.getByRole("button", { name: "Show contact details" }).click();
    await expect(page.getByRole("status")).toContainText("This was recorded");
    await expect(page.getByText("tess.villar@example.com")).toBeVisible();
    await expect(page.getByRole("region", { name: "History" })).toContainText("Contact details viewed");
    expect(await sql(`SELECT 1 FROM "AuditLog" WHERE action = 'lead.contact_revealed' AND "entityId" = 'crm_team'`)).toHaveLength(1);

    await page.getByRole("combobox", { name: "Responsible agent" }).selectOption({ label: "Maria Santos" });
    await page.getByRole("button", { name: "Assign" }).click();
    await expect(page.getByRole("status")).toHaveText("Lead reassigned.");
    const [lead] = await sql<{ assignedAgentId: string; status: string }>(`SELECT "assignedAgentId", status::text FROM "Lead" WHERE id = 'crm_team'`);
    expect(lead).toEqual({ assignedAgentId: "a_agent", status: "NEW" });

    const csv = await page.request.get("/dashboard/leads/export?scope=team");
    expect(csv.status()).toBe(200);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    const body = await csv.text();
    expect(body).toContain("Tess Villar");
    expect(body).toContain("contact_revealed");
    expect(body).not.toContain("Rania Aziz");
    expect(await sql(`SELECT 1 FROM "AuditLog" WHERE action = 'lead.exported'`)).not.toHaveLength(0);
    expect((await page.request.get("/dashboard/leads/export?scope=admin")).status()).toBe(403);
  });

  test("an agent can't export; a plain agent can't reassign", async ({ page }) => {
    await signIn(page, ACCOUNTS.uae.email, ACCOUNTS.uae.password);
    expect((await page.request.get("/dashboard/leads/export?scope=team")).status()).toBe(403);
    await page.goto("/dashboard/leads/crm_other");
    await expect(page.getByText("rania@example.com")).toBeVisible(); // their own buyer
    await expect(page.getByRole("combobox", { name: "Responsible agent" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Show contact details" })).toHaveCount(0);
  });

  test("an admin sees every lead, rates after the briefing, handles a complaint and erases on request", async ({ page }) => {
    await signIn(page, ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    await page.getByRole("link", { name: "All leads" }).click();
    await expect(leadRow(page, "Rania Aziz")).toContainText("r•••@example.com");
    await expect(leadRow(page, "Tess Villar")).toBeVisible();
    await leadRow(page, "Rania Aziz").getByRole("link", { name: "Rania Aziz" }).click();

    await page.locator("summary").click();
    await expect(page.getByText("Available from the viewing on.")).toBeVisible();
    await page.getByRole("combobox", { name: "Stage" }).selectOption("MEETING");
    await page.getByRole("button", { name: "Move" }).click();
    await expect(page.getByRole("combobox", { name: "Rating", includeHidden: true })).toBeAttached(); // reloaded at Viewing
    await page.locator("summary").click();
    await page.getByRole("combobox", { name: "Rating" }).selectOption("4");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("status")).toHaveText("Rating saved.");
    await page.locator("summary").click();

    await page.getByRole("textbox", { name: "Complaint" }).fill("Nobody called me back");
    await page.getByRole("button", { name: "Record complaint" }).click();
    await expect(page.getByText(/answer within 5 working days/)).toBeVisible();
    await page.getByRole("textbox", { name: "How it was resolved" }).fill("Apologised and called the same day");
    await page.getByRole("button", { name: "Close complaint" }).click();
    await expect(page.getByRole("region", { name: "History" })).toContainText("Complaint closed: Apologised");
    const [lead] = await sql<{ rating: number; complaintResolvedAt: Date | null }>(`SELECT rating, "complaintResolvedAt" FROM "Lead" WHERE id = 'crm_other'`);
    expect(lead.rating).toBe(4);
    expect(lead.complaintResolvedAt).not.toBeNull();

    await page.goto("/admin/data-requests");
    const form = page.getByRole("form", { name: "Log a request" });
    await form.getByRole("combobox").selectOption("ERASURE");
    await form.getByLabel("Person's email").fill("RANIA@example.com");
    await form.getByRole("button", { name: "Log request" }).click();
    await expect(page.getByRole("status")).toHaveText("Request logged.");
    const item = page.getByRole("list", { name: "Requests" }).getByRole("listitem").first();
    await expect(item).toContainText("1 lead with this email");
    await item.getByRole("textbox", { name: "Type ERASE to confirm" }).fill("ERASE");
    await item.getByRole("button", { name: "Erase their details" }).click();
    await expect(page.getByRole("status")).toContainText("erased");
    const [erased] = await sql<{ name: string | null; email: string | null; mobile: string | null }>(`SELECT name, email, mobile FROM "Lead" WHERE id = 'crm_other'`);
    expect(erased).toEqual({ name: null, email: null, mobile: null });
    expect(await sql(`SELECT 1 FROM "DataRequest" WHERE status = 'DONE'`)).toHaveLength(1);
  });

  test("agents can't open the data requests page; visitors are sent to sign in", async ({ page }) => {
    const anon = await page.request.get("/dashboard/leads", { maxRedirects: 0 });
    expect(anon.status()).toBe(307);
    await signIn(page, ACCOUNTS.agent.email, ACCOUNTS.agent.password);
    await page.goto("/admin/data-requests");
    await expect(page.getByRole("heading", { name: "Customer data requests" })).toHaveCount(0);
  });
});
