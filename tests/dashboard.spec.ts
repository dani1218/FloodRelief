import { test, expect } from "@playwright/test";

const plan = {
  id: "test-operation",
  name: "North District Response",
  region: "North District",
  families: 2,
  peoplePerFamily: 4,
  days: 5,
  rationKg: 0.5,
  priceKg: 2,
  supplier: "District Supply",
  stockKg: 25,
  foodBudget: 100,
  medicalBudget: 100,
  logisticsBudget: 100,
  medicalSpent: 0,
  logisticsSpent: 0,
  camps: [
    {
      id: "C-01",
      name: "North Camp",
      location: "North District",
      capacity: 8,
      assigned: 8,
      womenChildren: 2,
      separated: true,
      powered: true,
    },
  ],
  vehicles: [
    {
      id: "V-01",
      type: "Truck",
      name: "Truck 1",
      capacityKg: 10,
      available: 1,
      assignedKg: 5,
      coldChain: false,
      route: "North Route",
      restricted: false,
      costPerTrip: 10,
    },
  ],
  shifts: [{ camp: "C-01", morning: 2, evening: 2, required: 2 }],
  medicine: [
    {
      name: "Oral rehydration salts",
      quantity: 20,
      unit: "packs",
      coldChain: false,
    },
  ],
  doctors: [
    {
      name: "Duty doctor",
      camp: "C-01",
      start: "08:00",
      end: "16:00",
      hours: 8,
    },
  ],
  volunteerHours: 8,
  volunteersAvailable: 4,
  minStaff: 2,
  roadClosures: [],
  updatedAt: "2026-01-01T00:00:00+00:00",
  version: 1,
};

const workspace = () => ({
  plan: structuredClone(plan),
  messages: [],
  checks: [],
  decisions: [],
  modelCalls: [],
  updates: [],
  activity: [],
});

const modelCall = {
  id: "call-test",
  callNumber: 1,
  model: "test-model",
  area: "report",
  input: {},
  output: {},
  inputTokens: null,
  outputTokens: null,
  totalTokens: null,
  durationMs: null,
  phase: "initial",
  timestamp: "2026-01-01T00:00:00+00:00",
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/workspace", (route) =>
    route.fulfill({ json: workspace() }),
  );
  await page.route("**/api/health", (route) =>
    route.fulfill({
      json: {
        status: "ok",
        modelConfigured: false,
        provider: null,
        model: null,
        storage: "in-memory reference service",
      },
    }),
  );
  await page.goto("/");
});

test("overview loads backend operation data without demonstration state", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { name: "Operations overview" }),
  ).toBeVisible();
  await expect(page.getByText("North District Response").first()).toBeVisible();
  await expect(page.getByText("1,240", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Demo scenario", { exact: true })).toHaveCount(0);
});

test("missing constraint results are never shown as a valid plan", async ({
  page,
}) => {
  await expect(
    page.getByText("Not checked", { exact: true }).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Validation & Constraints", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Plan not validated" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "All constraints passed" }),
  ).toHaveCount(0);
});

test("empty live workspace offers a text-report upload", async ({ page }) => {
  await page.route("**/api/workspace", (route) =>
    route.fulfill({ json: null }),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Upload an operation report" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Upload TXT report" }).click();
  await expect(
    page.getByRole("dialog").getByRole("heading", {
      name: "Create a five-day plan from a report",
    }),
  ).toBeVisible();
});

const modules = [
  ["Shelter Planning", "Shelter planning"],
  ["Food & Supplies", "Food & supplies"],
  ["Transport Logistics", "Transport logistics"],
  ["Medical Operations", "Medical operations"],
  ["Budget Management", "Budget management"],
  ["Volunteer Scheduling", "Volunteer scheduling"],
  ["Message Intelligence", "Message intelligence"],
  ["Validation & Constraints", "Validation & constraints"],
  ["AI Decision Trace", "AI decision trace"],
];
for (const [nav, heading] of modules)
  test(`${heading} navigates without browser errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.getByRole("button", { name: nav, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

test("field messages can be sent only to an active operation", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Add field message" }).click();
  await expect(
    page.getByRole("dialog").getByRole("heading", {
      name: "Add a field message",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Original field message" }),
  ).toBeVisible();
});

test("uploaded reports prompt for missing facts before plan confirmation", async ({
  page,
}) => {
  let analyses = 0;
  await page.route("**/api/reports/analyze", async (route) => {
    analyses += 1;
    if (analyses === 1) {
      await route.fulfill({
        json: {
          analysisId: "analysis-incomplete",
          filename: "field-report.txt",
          facts: {},
          missingFields: ["Number of displaced families"],
          plan: null,
          checks: [
            {
              id: "capacity",
              name: "Camp capacities",
              area: "shelter",
              severity: "passed",
              detail: "Capacity is sufficient.",
              observed: "8",
              expected: "8",
            },
          ],
          modelCall,
        },
      });
      return;
    }
    await route.fulfill({
      json: {
        analysisId: "analysis-complete",
        filename: "field-report.txt",
        facts: { families: 2 },
        missingFields: [],
        plan,
        checks: [
          {
            id: "capacity",
            name: "Camp capacities",
            area: "shelter",
            severity: "passed",
            detail: "Capacity is sufficient.",
            observed: "8",
            expected: "8",
          },
        ],
        modelCall,
      },
    });
  });
  await page.route("**/api/reports/confirm", (route) =>
    route.fulfill({ json: workspace() }),
  );

  await page.getByRole("button", { name: "Upload TXT report" }).click();
  await page.getByLabel("Upload operation report text file").setInputFiles({
    name: "field-report.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "North district flood response. Families need shelter.",
    ),
  });
  await page.getByRole("button", { name: "Analyze report" }).click();
  await expect(
    page.getByText("Number of displaced families", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Re-analyze with added facts" }),
  ).toBeVisible();

  await page
    .getByRole("textbox", { name: "Add the missing details" })
    .fill("The confirmed count is 2 families.");
  await page
    .getByRole("button", { name: "Re-analyze with added facts" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Review extracted operation plan" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm and activate five-day plan" }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Confirm and activate five-day plan" })
    .click();
  await expect(page.getByText("North District Response").first()).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(analyses).toBe(2);
});

test("invalid uploads and failed constraints cannot be activated", async ({
  page,
}) => {
  await page.route("**/api/reports/analyze", (route) =>
    route.fulfill({
      json: {
        analysisId: "analysis-blocked",
        filename: "field-report.txt",
        facts: {},
        missingFields: [],
        plan,
        checks: [
          {
            id: "capacity",
            name: "Camp capacities",
            area: "shelter",
            severity: "failed",
            detail: "Registered people exceed available capacity.",
            observed: "8",
            expected: "9",
          },
        ],
        modelCall,
      },
    }),
  );
  await page.getByRole("button", { name: "Upload TXT report" }).click();
  await page.getByLabel("Upload operation report text file").setInputFiles({
    name: "field-report.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not a text report"),
  });
  await expect(
    page.getByRole("alert").getByText("Choose a plain-text .txt report."),
  ).toBeVisible();
  await page.getByLabel("Upload operation report text file").setInputFiles({
    name: "field-report.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Operation facts from the field."),
  });
  await page.getByRole("button", { name: "Analyze report" }).click();
  await expect(
    page.getByText("Mandatory constraints failed.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm and activate five-day plan" }),
  ).toBeDisabled();
});

test("mobile navigation works without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("button", { name: "Budget Management" }).click();
  await expect(
    page.getByRole("heading", { name: "Budget management" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBeTruthy();
});

test("plan export contains the loaded backend operation", async ({ page }) => {
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Plan", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("floodrelief-live-plan-v1.json");
  const stream = await download.createReadStream();
  let text = "";
  for await (const chunk of stream!) text += chunk.toString();
  expect(JSON.parse(text).plan.name).toBe("North District Response");
});
