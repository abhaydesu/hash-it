import { test, expect } from "@playwright/test";

test.describe("Hash-It Core E2E Flows", () => {
  test.beforeEach(async ({ page }) => {
    // 1. Sign in as the fixed dev test user
    await page.goto("/auth/signin");
    await page.locator('button[type="submit"]:has-text("Continue as Jake Peralta")').click();
    // Wait for redirect to /today
    await page.waitForURL("**/today", { timeout: 30000 });
  });

  test("1. Login and Today dashboard loads correctly", async ({ page }) => {
    await expect(page).toHaveURL(/.*today/);
    // The heading is a time-of-day greeting ("Good morning, Jake"); every variant includes the first name.
    await expect(page.locator("h1")).toContainText("Jake", { timeout: 15000 });
    await expect(page.getByRole("navigation", { name: "Workspace navigation" }).getByRole("link", { name: "Today" })).toBeVisible();
  });

  test("2. Settings page adjusts retention target and persists", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.locator("h1")).toContainText(/Settings/i);

    // Adjust daily cap
    const capInput = page.locator('input[type="number"]').first();
    await capInput.fill("7");

    // Save
    await page.locator('button:has-text("Save settings")').click();
    await expect(page.locator("text=Settings saved successfully")).toBeVisible();

    // Reload page and check persistence
    await page.reload();
    await expect(capInput).toHaveValue("7");
  });

  test("3. Command bar opens with shortcut and logs a problem", async ({ page }) => {
    await page.goto("/problems");
    await expect(page).toHaveURL(/.*problems/);

    // Press Cmd+K or click Search trigger
    await page.keyboard.press("Meta+k");
    
    // Command bar input visible
    const commandInput = page.locator('input[placeholder*="Type problem number"]');
    await expect(commandInput).toBeVisible({ timeout: 10000 });

    // Type problem search
    await commandInput.fill("Two Sum");

    // Click the exact match (results are listbox options)
    const dialog = page.getByRole("dialog", { name: "Log a problem" });
    const resultItem = dialog.getByRole("option", { name: /^#1 Two Sum\b/ });
    await expect(resultItem).toBeVisible({ timeout: 10000 });
    await resultItem.click();

    // Fill minutes and submit
    const minutesInput = page.locator('input[placeholder="25"]');
    await expect(minutesInput).toBeVisible({ timeout: 10000 });
    await minutesInput.fill("15");

    // "Log new attempt" when the dev user has logged Two Sum on an earlier run.
    const submitBtn = dialog.getByRole("button", { name: /^(Log problem|Log new attempt)$/ });
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();
    await expect(dialog).toBeHidden({ timeout: 15000 });

    // Verify problem appears in catalog
    await page.goto("/problems");
    await expect(page.locator("text=Two Sum").first()).toBeVisible({ timeout: 15000 });
  });

  test("4. CSV Import wizard: upload, map, verify, commit", async ({ page }) => {
    await page.goto("/import");
    await expect(page.locator("h1")).toContainText(/Import/i);

    // Path B: upload an existing spreadsheet
    await page.getByRole("button", { name: /Upload a spreadsheet/ }).click();

    // A unique title and no link, so the row never collides with an existing problem
    const csvContent = `Problem Name,Problem Link,Topic,Pattern,Idea,What I did wrong,Status,Revisit?,Source\nE2E Import Problem ${Date.now()},,Algorithms,Hash Table,Map lookup,,Solved (Unaided),Yes,LeetCode`;
    await page.locator('input[type="file"]').setInputFiles({
      name: "import.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csvContent),
    });

    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Verify import" }).click();

    // Review → assign status → confirm
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    await page.getByRole("button", { name: "Commit 1 entries" }).click();
    await expect(page.getByRole("heading", { name: "Committed." })).toBeVisible({ timeout: 20000 });
  });
});
