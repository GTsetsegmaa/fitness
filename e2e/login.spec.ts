import { expect, test, type Page } from "@playwright/test";
import { TEST_USER, testPassword } from "./test-user";

async function logIn(page: Page, password = testPassword()) {
  await page.getByLabel("Email").fill(TEST_USER.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test("logged out: every page sends you to the login page", async ({ page }) => {
  await page.goto("/exercises");
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
});

test("a wrong password shows an error", async ({ page }) => {
  await page.goto("/login");
  await logIn(page, `wrong-${testPassword()}`);
  // filter(): Next.js has its own (empty) role="alert" element that announces page changes.
  await expect(
    page.getByRole("alert").filter({ hasText: "Wrong email or password." }),
  ).toBeVisible();
  await expect(page).toHaveURL("/login");
});

test("log in, browse exercises, log out", async ({ page }) => {
  await page.goto("/login");
  await logIn(page);

  await expect(page).toHaveURL("/");
  await expect(page.getByText(`Signed in as ${TEST_USER.email}`)).toBeVisible();

  await page.getByRole("link", { name: "Browse exercises" }).click();
  await expect(page.getByRole("heading", { name: "Exercises" })).toBeVisible();
  await expect(page.getByText("Bench Press")).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");

  // The session is really gone, not just hidden.
  await page.goto("/exercises");
  await expect(page).toHaveURL("/login");
});
