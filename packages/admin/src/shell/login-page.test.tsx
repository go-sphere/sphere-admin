import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { renderPage } from "../test-app";
import { LoginPage } from "./login-page";

test("keeps the username and clears the password when the login is refused", async () => {
  const login = vi.fn(async (_username: string, password: string) => {
    if (password !== "right") throw new Error("invalid username or password");
  });
  const { router } = await renderPage(<LoginPage title="Test" logo="" login={login} />);
  const username = page.getByLabelText("Username");
  const password = page.getByLabelText("Password", { exact: true });
  await username.fill("admin");
  await password.fill("wrong");
  await expect.element(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect.element(password).toHaveAttribute("type", "text");
  await expect.element(password).toHaveValue("wrong");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect.element(page.getByText("invalid username or password")).toBeVisible();
  await expect.element(password).toHaveValue("");
  await expect.element(username).toHaveValue("admin");

  await password.fill("right");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect.poll(() => router.state.location.pathname).toBe("/");
  expect(login).toHaveBeenLastCalledWith("admin", "right");
});
