import { expect, test } from "@playwright/test";
import { API, apiLoad, apiToken, apiUnload, creds, freeCells, loginUI, unique } from "./helpers";

test("login rejects a wrong password", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill(creds("technician").username);
  await page.getByLabel("Password").fill("definitely-wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Invalid username or password.");
  await expect(page).toHaveURL(/\/login$/);
});

test("technician loads a pallet into a free cell, then unloads it", async ({ page, request }) => {
  const admin = await apiToken(request, "admin");
  const [code] = await freeCells(request, admin);
  test.skip(!code, "No free storage location available");
  const pallet = unique("E2E");

  try {
    await loginUI(page, "technician");
    await page.getByTestId(`cell-${code}`).click();
    await page.getByRole("button", { name: `Load into ${code}` }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Pallet number").fill(pallet);
    await dialog.getByLabel("Barcode").fill("12345678");
    await dialog.getByLabel("Item / product name").fill("Playwright bolts");
    await dialog.getByLabel("Quantity").fill("12");
    await expect(dialog.getByLabel("Destination location")).toHaveValue(code);
    await dialog.getByRole("button", { name: "Load pallet" }).click();

    await expect(page.getByText(`Pallet ${pallet} loaded into ${code}.`)).toBeVisible();
    await expect(page.getByTestId(`cell-${code}`)).toHaveAttribute("data-state", "occupied");
    await expect(page.getByTestId("detail-pallet-number")).toHaveText(pallet);

    await page.getByRole("button", { name: "Unload to A1" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Confirm unload" }).click();
    await expect(page.getByTestId(`cell-${code}`)).toHaveAttribute("data-state", "free");
  } finally {
    await apiUnload(request, admin, code);
  }
});

test("loading a pallet number that is already stored shows a clear error", async ({ page, request }) => {
  const admin = await apiToken(request, "admin");
  const [first, second] = await freeCells(request, admin);
  test.skip(!second, "Need two free storage locations");
  const pallet = unique("DUP");
  await apiLoad(request, admin, first, pallet);

  try {
    await loginUI(page, "technician");
    await page.getByRole("button", { name: "Load pallet", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Pallet number").fill(pallet);
    await dialog.getByLabel("Barcode").fill("12345678");
    await dialog.getByLabel("Item / product name").fill("Duplicate");
    await dialog.getByLabel("Quantity").fill("1");
    await dialog.getByLabel("Destination location").selectOption(second);
    await dialog.getByRole("button", { name: "Load pallet" }).click();

    await expect(dialog.getByRole("alert")).toContainText("already stored");
    await expect(page.getByTestId(`cell-${second}`)).toHaveAttribute("data-state", "free");
  } finally {
    await apiUnload(request, admin, first);
  }
});

test("load dialog validates required fields before submitting", async ({ page }) => {
  await loginUI(page, "technician");
  await page.getByRole("button", { name: "Load pallet", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Load pallet" }).click();
  await expect(dialog.getByText("Item name is required.")).toBeVisible();
  await expect(dialog.getByText(/Enter a whole number/)).toBeVisible();
  await expect(dialog).toBeVisible(); // nothing was submitted
});

test("map shows a change made in another session within 5 seconds", async ({ page, request }) => {
  const admin = await apiToken(request, "admin");
  const [code] = await freeCells(request, admin);
  test.skip(!code, "No free storage location available");

  await loginUI(page, "auditor");
  await expect(page.getByTestId(`cell-${code}`)).toHaveAttribute("data-state", "free");
  try {
    await apiLoad(request, admin, code, unique("POLL")); // "another session"
    await expect(page.getByTestId(`cell-${code}`)).toHaveAttribute("data-state", "occupied", { timeout: 5000 });
  } finally {
    await apiUnload(request, admin, code);
  }
});

test("auditor is read-only in the UI and blocked by the API", async ({ page, request }) => {
  await loginUI(page, "auditor");
  await expect(page.getByRole("button", { name: "Load pallet", exact: true })).toHaveCount(0);

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByTestId("stat-occupied")).toHaveText(/^\d+$/);
  await expect(page.getByTestId("stat-free")).toHaveText(/^\d+$/);
  const occupied = Number(await page.getByTestId("stat-occupied").textContent());
  const free = Number(await page.getByTestId("stat-free").textContent());
  expect(occupied + free).toBe(24);
  await expect(page.getByTestId("history-chart")).toBeVisible();

  const auditor = await apiToken(request, "auditor");
  const [code] = await freeCells(request, auditor);
  const res = await request.post(`${API}/api/pallets/load/`, {
    headers: { Authorization: `Token ${auditor}` },
    data: { pallet_number: unique("NOPE"), barcode: "12345678", item_name: "x", quantity: 1, location: code ?? "B2" },
  });
  expect(res.status()).toBe(403);
});

test("technician cannot open the auditor dashboard", async ({ page }) => {
  await loginUI(page, "technician");
  await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
  await page.goto("/dashboard");
  await expect(page.getByText("Access denied")).toBeVisible();
});

test("admin creates a user who can log in, then removes their access", async ({ page, request }) => {
  const username = `e2e_${Date.now()}`;
  const password = "E2e-Pass-2026!";

  await loginUI(page, "admin");
  await page.getByRole("link", { name: "Users" }).click();
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create", exact: true }).click();

  const row = page.getByTestId(`user-row-${username}`);
  await expect(row).toContainText("Active");
  const login = await request.post(`${API}/api/auth/login/`, { data: { username, password } });
  expect(login.ok()).toBeTruthy();

  await row.getByRole("button", { name: "Remove access" }).click();
  await expect(row).toContainText("No access");
  const loginAfter = await request.post(`${API}/api/auth/login/`, { data: { username, password } });
  expect(loginAfter.status()).toBe(401);
});

test("shuttle page shows identifier, status and battery from the API", async ({ page }) => {
  await loginUI(page, "technician");
  await page.getByRole("link", { name: "Shuttle" }).click();
  await expect(page.getByTestId("shuttle-id")).toHaveText(/\S+/);
  await expect(page.getByTestId("shuttle-status")).toHaveText(/idle|busy|charging|error/);
  await expect(page.getByTestId("shuttle-battery")).toHaveText(/^\d{1,3}%$/);
});