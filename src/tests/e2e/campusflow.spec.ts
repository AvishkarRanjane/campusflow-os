import { test, expect } from "@playwright/test";

test.describe("CampusFlow OS Full-Story Browser Verification", () => {
  test("public website navigation, interactive demo, ROI calculator, and request intake work end-to-end", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("One Platform");
    await page.screenshot({ path: "test-results/home-desktop.png" });
    await page.screenshot({ path: "test-results/home-full.png", fullPage: true });

    // Check interactive hero switcher
    await page.getByRole("button", { name: "College Mode" }).click();
    await expect(page.getByText("Aurelia Institute of Technology", { exact: true })).toBeVisible();

    // Visit key marketing routes
    for (const route of [
      "/features",
      "/features/attendance",
      "/solutions",
      "/solutions/engineering-colleges",
      "/deployment",
      "/downloads",
      "/security",
      "/integrations",
      "/customers",
      "/help",
      "/blog",
      "/contact",
      "/partners",
      "/legal",
      "/external/greenwood-school",
      "/external/aurelia-tech",
    ]) {
      const res = await page.goto(route);
      expect(res?.status()).toBeLessThan(400);
    }

    // Visit Interactive Demo and execute live workflow
    await page.goto("/demo");
    await expect(page.getByText("Interactive CampusFlow OS Sandbox")).toBeVisible();
    await page.getByRole("button", { name: "ABSENT" }).first().click();
    await expect(page.getByText(/Guardian Alert/i).first()).toBeVisible();
    await page.screenshot({ path: "test-results/demo-desktop.png" });

    // Visit Pricing & ROI calculator
    await page.goto("/pricing");
    await expect(page.getByText("Institutional ROI Calculator")).toBeVisible();

    // Submit a real Request Access form -> generates CF-REQ-2026-XXX
    await page.goto("/request-demo");
    await page.getByPlaceholder("e.g., St. Xavier High School").fill("Playwright Test High School");
    await page.getByPlaceholder("Principal / Director / Admin Name").fill("Dr. E2E Tester");
    await page.getByPlaceholder("principal@institution.edu.in").fill("e2e@testcampus.edu.in");
    await page.getByPlaceholder("+91 98220 00000").fill("+91 98000 12345");
    await page.getByPlaceholder("Pune").fill("Pune");
    await page.getByPlaceholder("Maharashtra").fill("Maharashtra");
    await page.getByRole("button", { name: "Submit Institutional Request" }).click();
    await expect(page.getByText(/CF-REQ-2026-\d+/)).toBeVisible({ timeout: 15000 });
    expect(errors).toEqual([]);
  });

  test("Customer Account, Seller Panel, Admin Studio, and ERP Portals authenticate and operate cleanly", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    // 1. Customer Login -> Dashboard -> Proposals
    await page.goto("/account/login");
    await page.getByRole("button", { name: /Nalanda Junior/i }).click();
    await page.waitForURL("**/account/dashboard", { timeout: 15000 });
    await expect(page.getByText("CF-REQ-2026-001", { exact: true })).toBeVisible();
    await page.screenshot({ path: "test-results/customer-dashboard.png" });

    await page.getByRole("button", { name: "Sign Out" }).first().click();
    await page.waitForURL("**/account/login");

    // 2. Seller Login -> Dashboard -> Requests
    await page.goto("/seller/login");
    await page.getByRole("button", { name: /Vikramaditya Kulkarni/i }).click();
    await page.waitForURL("**/seller/dashboard", { timeout: 15000 });
    await expect(page.getByText("Quick Seller Operations")).toBeVisible();
    await page.screenshot({ path: "test-results/seller-dashboard.png" });
    await page.goto("/seller/requests");
    await expect(page.getByText("Nalanda Junior & Degree College").first()).toBeVisible();

    await page.getByRole("button", { name: "Sign Out" }).first().click();
    await page.waitForURL("**/seller/login");

    // 3. ERP Institution Admin Login -> PII Redaction Check -> Edit Everything Studio
    await page.goto("/app/login");
    await page.getByRole("button", { name: /Institution Super Admin/i }).click();
    await page.waitForURL("**/app/institution-admin", { timeout: 15000 });
    await expect(page.getByText(/REDACTED/).first()).toBeVisible();
    await page.goto("/app/institution-admin/studio");
    await expect(page.getByText(/Edit Everything/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Students & Parents" }).click();
    await expect(page.getByText(/Add Student & Link Verified Guardian/i)).toBeVisible();
    await page.getByRole("button", { name: "Staff, Teachers & Assignments" }).click();
    await expect(page.getByText(/Assign Teacher to Class \/ Subject/i)).toBeVisible();
    await page.screenshot({ path: "test-results/admin-studio.png" });

    await page.getByRole("button", { name: "Sign Out" }).first().click();
    await page.waitForURL("**/app/login");

    // 4. Verify Parent Portal child verification guard
    await page.getByRole("button", { name: /Parent \(Meera Mehta\)/i }).click();
    await page.waitForURL("**/app/parent", { timeout: 15000 });
    await expect(page.getByText(/Aarav Mehta/).first()).toBeVisible();
    await expect(page.getByText("Diya Nair")).toHaveCount(0);

    await page.getByRole("button", { name: "Sign Out" }).first().click();
    await page.waitForURL("**/app/login");

    // 5. Verify Admission Clerk workspace isolation (cannot see Accountant fee ledgers)
    await page.getByRole("button", { name: /Admission Clerk/i }).click();
    await page.waitForURL("**/app/office", { timeout: 15000 });
    await expect(page.getByText(/Admission Management/i)).toBeVisible();
    await expect(page.getByText("Student Fee Ledger")).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("public pricing calculator and all marketing routes fit 1440px, 768px tablet, and 375px mobile without overflow", async ({ page }) => {
    const routes = [
      "/",
      "/features",
      "/solutions",
      "/demo",
      "/pricing",
      "/request-demo",
      "/deployment",
      "/downloads",
      "/security",
      "/integrations",
      "/customers",
      "/help",
      "/blog",
      "/contact",
      "/partners",
      "/legal",
    ];

    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 812 });
      for (const route of routes) {
        const res = await page.goto(route);
        expect(res?.status()).toBeLessThan(400);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
        expect(overflow, `Horizontal overflow detected on ${route} at ${width}px`).toBe(false);
      }
      if (width === 768) {
        await page.goto("/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.screenshot({ path: "test-results/home-tablet.png" });
      }
      if (width === 375) {
        await page.goto("/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.screenshot({ path: "test-results/home-mobile.png" });
        await page.getByRole("button", { name: "Toggle Menu" }).click();
        await expect(page.getByText("Product Modules")).toBeVisible();
        await page.getByRole("button", { name: "Toggle Menu" }).click();
        await page.goto("/demo");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.screenshot({ path: "test-results/demo-mobile.png" });
      }
    }
  });

  test("Mobile Companion (/mobile) authenticates Teacher & Verified Parent and syncs live state", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/mobile/login");
    await page.getByRole("button", { name: /Faculty \/ Teacher/i }).click();
    await page.waitForURL("**/mobile", { timeout: 15000 });
    await expect(page.getByText("Greenwood Public School")).toBeVisible();
    await expect(page.getByText(/Standard 10.*Division A/i).first()).toBeVisible();

    await page.getByRole("button", { name: "Attendance", exact: true }).click();
    await expect(page.getByText("Aarav Mehta").first()).toBeVisible();
    await page.getByRole("button", { name: "PRESENT" }).first().click();
    await expect(page.getByText(/marked PRESENT/i)).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "test-results/mobile-teacher.png" });

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/mobile/login", { timeout: 15000 });

    await page.getByRole("button", { name: /Verified Parent/i }).click();
    await page.waitForURL("**/mobile", { timeout: 15000 });
    await expect(page.getByText("Aarav Mehta").first()).toBeVisible();
    await expect(page.getByText("Diya Nair")).toHaveCount(0);
    await page.getByRole("button", { name: "Fees", exact: true }).click();
    await expect(page.getByText(/Fee Ledger/i)).toBeVisible();
    await page.screenshot({ path: "test-results/mobile-parent.png" });

    expect(errors).toEqual([]);
  });
});
