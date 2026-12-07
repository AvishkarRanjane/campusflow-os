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

  test("Institution Setup Wizard (/install) -> Staff & Class Teacher Registration -> Centralized 10-Digit Login without URL prompt", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const uniqueSuffix = String(Date.now()).slice(-4);
    const schoolName = `ABC Public School ${uniqueSuffix}`;

    // 1. Open First-Time Setup Wizard (/install) and fill 3 steps
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/install");
    await expect(page.getByText("Initialize Your School or College Environment")).toBeVisible();

    await page.getByPlaceholder("e.g. ABC Public School or XYZ Junior College").fill(schoolName);
    await page.getByPlaceholder("Dr. Anita Kulkarni").fill("Dr. Anand Joshi");
    await page.getByPlaceholder("Street address, area, pin code").fill("42 MG Road, Camp");
    await page.getByPlaceholder("Pune").fill("Pune");
    await page.getByPlaceholder("Maharashtra").fill("Maharashtra");
    await page.getByPlaceholder("+91 98220 00000").fill("+91 98220 55555");
    await page.getByPlaceholder("principal@school.edu.in").fill(`principal.${uniqueSuffix}@abcpublic.edu.in`);

    await page.getByRole("button", { name: /Continue to Branding Preview/i }).click();
    await expect(page.getByText(schoolName).first()).toBeVisible();

    await page.getByRole("button", { name: "Review & Confirm", exact: true }).click();
    await expect(page.getByText("Step 3: Review Institution Installation Summary")).toBeVisible();

    await page.getByRole("button", { name: /Confirm & Initialize Institution Environment/i }).click();
    await expect(page.getByText("Institution Desktop & Mobile Environment Initialized")).toBeVisible({ timeout: 20000 });
    await page.screenshot({ path: "test-results/install-wizard-complete.png" });

    // 2. Enter branded Institution Admin dashboard & configure Standard 9 + Teacher with 10-digit ID
    await page.getByRole("link", { name: /Open Institution Dashboard/i }).click();
    await page.waitForURL("**/app/institution-admin", { timeout: 15000 });
    await expect(page.getByText(schoolName).first()).toBeVisible();

    await page.goto("/app/institution-admin/studio");
    await page.getByRole("button", { name: "Classes, Subjects & Exams" }).click();
    await page.getByPlaceholder("e.g. Standard 10").fill("Standard 9");
    await page.getByRole("button", { name: "+ Add Unit" }).click();
    await expect(page.getByText("Added academic unit.")).toBeVisible({ timeout: 10000 });

    await page.getByPlaceholder("e.g. Division A or Batch B1").fill("Division A");
    await page.getByRole("button", { name: "+ Add Section/Batch" }).click();
    await expect(page.getByText("Added division/batch.")).toBeVisible({ timeout: 10000 });

    await page.getByPlaceholder("Code (MATH10)").fill("MATH9");
    await page.getByPlaceholder("Subject Name").fill("Mathematics");
    await page.getByRole("button", { name: "+ Add Subject" }).click();
    await expect(page.getByText("Added subject.")).toBeVisible({ timeout: 10000 });

    await page.getByRole("button", { name: "Staff, Teachers & Assignments" }).click();
    await page.getByPlaceholder("Full Name *").fill("Sunita Patil");
    await page.getByPlaceholder("Email Address *").fill(`sunita.${uniqueSuffix}@abcpublic.edu.in`);
    await page.getByPlaceholder("Employee ID (e.g. EMP-101)").fill(`EMP-${uniqueSuffix}`);
    await page.getByRole("button", { name: "Provision Employee Account" }).click();
    const staffCard = page.getByText(/10-Digit Login ID: \d{10}.*12-Char Password:/).first();
    await expect(staffCard).toBeVisible({ timeout: 10000 });
    const staffText = await staffCard.innerText();
    const teacherLoginId = staffText.match(/10-Digit Login ID:\s*(\d{10})/)?.[1] || "";
    const teacherPassword = staffText.match(/12-Char Password:\s*(\S+)/)?.[1] || "";
    expect(teacherLoginId).toMatch(/^\d{10}$/);
    expect(teacherPassword.length).toBeGreaterThanOrEqual(8);

    await page.getByRole("button", { name: "+ Link Teacher Assignment" }).click();
    await expect(page.getByText(/Assigned Teacher to class/)).toBeVisible({ timeout: 10000 });

    await page.getByRole("button", { name: "Sign Out" }).first().click();
    await page.waitForURL("**/app/login");

    // 3. Sign in on Desktop Faculty Portal via 10-digit Login ID -> Class Teacher registers Student & Parent
    await page.getByPlaceholder("10-digit Login ID (e.g. 2026100016) or email").fill(teacherLoginId);
    await page.getByPlaceholder("Enter 12-char password or pick a role").fill(teacherPassword);
    await page.getByRole("button", { name: "Sign In to Workspace" }).click();
    await page.waitForURL("**/app/faculty", { timeout: 15000 });
    await expect(page.getByText(/Class Teacher: Register Student & Parent/i)).toBeVisible();

    await page.getByPlaceholder("Student Full Name *").fill("Rohan Deshmukh");
    await page.getByPlaceholder("Roll No *").fill("01");
    await page.getByPlaceholder("Parent / Guardian Name *").fill("Mahesh Deshmukh");
    await page.getByPlaceholder("Parent Mobile Number *").fill("+91 98999 00001");
    await page.getByRole("button", { name: /Register Student & Generate 10-Digit IDs/i }).click();
    const slip = page.getByText(/Student 10-Digit Login ID:\s*\d{10}/).first();
    await expect(slip).toBeVisible({ timeout: 15000 });
    const slipText = await slip.innerText();
    const studentLoginId = slipText.match(/Student 10-Digit Login ID:\s*(\d{10})/)?.[1] || "";
    const studentTempPassword = slipText.match(/Student 10-Digit Login ID:\s*\d{10}\s*\|\s*Temp Password:\s*(\S+)/)?.[1] || "";
    expect(studentLoginId).toMatch(/^\d{10}$/);
    expect(studentTempPassword.length).toBe(12);

    await page.getByRole("button", { name: "Sign Out" }).first().click();
    await page.waitForURL("**/app/login");

    // 4. Centralized Mobile Login (/mobile/login) WITHOUT any Campus URL input -> auto-loads ABC Public School branding
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/mobile/login");
    await expect(page.getByPlaceholder(/CampusFlow URL/i)).toHaveCount(0);
    await page.getByPlaceholder("10-digit Login ID (e.g. 2026100016) or email").fill(studentLoginId);
    await page.getByPlaceholder("Enter 12-char password or pick a role").fill(studentTempPassword);
    await page.getByRole("button", { name: "Sign In to Workspace" }).click();
    await page.waitForURL("**/mobile", { timeout: 15000 });

    await expect(page.getByText(schoolName).first()).toBeVisible();
    await expect(page.getByText("Rohan Deshmukh").first()).toBeVisible();
    await expect(page.getByText(/Temporary Password Active/i)).toBeVisible();
    await page.screenshot({ path: "test-results/mobile-central-login.png" });

    expect(errors).toEqual([]);
  });
});
