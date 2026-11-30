import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const API = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

type Role = "admin" | "auditor" | "technician";

export function creds(role: Role) {
  const key = role.toUpperCase();
  const username = process.env[`EVAL_${key}_USERNAME`];
  const password = process.env[`EVAL_${key}_PASSWORD`];
  if (!username || !password) {
    throw new Error(`Set EVAL_${key}_USERNAME and EVAL_${key}_PASSWORD before running the tests.`);
  }
  return { username, password };
}

export const unique = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}`;

export async function loginUI(page: Page, role: Role) {
  const { username, password } = creds(role);
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByTestId("current-user")).toContainText(username);
}

export async function apiToken(request: APIRequestContext, role: Role): Promise<string> {
  const res = await request.post(`${API}/api/auth/login/`, { data: creds(role) });
  expect(res.ok(), `API login as ${role}`).toBeTruthy();
  return (await res.json()).token;
}

export async function freeCells(request: APIRequestContext, token: string): Promise<string[]> {
  const res = await request.get(`${API}/api/locations/`, { headers: { Authorization: `Token ${token}` } });
  expect(res.ok()).toBeTruthy();
  const cells: { code: string; state: string }[] = await res.json();
  return cells.filter((c) => c.state === "free").map((c) => c.code);
}

export async function apiLoad(request: APIRequestContext, token: string, code: string, palletNumber: string) {
  const res = await request.post(`${API}/api/pallets/load/`, {
    headers: { Authorization: `Token ${token}` },
    data: { pallet_number: palletNumber, barcode: "99887766", item_name: "E2E item", quantity: 5, location: code },
  });
  expect(res.status(), "API load for test setup").toBe(201);
}

// Cleanup helper: ignores "already empty" so it is safe to call in finally blocks
export async function apiUnload(request: APIRequestContext, token: string, code: string) {
  await request.post(`${API}/api/locations/${code}/unload/`, { headers: { Authorization: `Token ${token}` } });
}
