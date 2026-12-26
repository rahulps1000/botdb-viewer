import { expect, type Page } from "@playwright/test";

export const tokenField = (page: Page) => page.getByLabel("Serverless access token");

export async function connect(page: Page, token = "app1:mock") {
  await page.goto("/");
  await tokenField(page).fill(token);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
}

export const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });

export async function openTable(page: Page, name: string) {
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await page.getByRole("button", { name: "Show or hide the table list" }).click();
  }
  await page.getByRole("button", { name, exact: true }).click();
  await expect(heading(page, name)).toBeVisible();
}

export const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
