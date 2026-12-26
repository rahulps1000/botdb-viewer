import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll } from "./helpers";

const PAGES = [
  ["/", "BotDB Viewer: See inside your Telegram bot's database.", "See inside your Telegram bot's database."],
  ["/how-to-use", "How to use | BotDB Viewer", "How to use BotDB Viewer"],
  ["/about", "About | BotDB Viewer", "About BotDB Viewer"],
  ["/privacy", "Privacy | BotDB Viewer", "Privacy"],
];

for (const [path, title, heading] of PAGES) {
  test(`${path} has its title, header, footer and working links`, async ({ page, request }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.getByRole("link", { name: "BotDB Viewer home" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("not affiliated with or endorsed by Telegram");
    await expectNoSidewaysScroll(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoSidewaysScroll(page);

    const links = await page.locator("a").evaluateAll((all) => all.map((link) => link.getAttribute("href") ?? ""));
    for (const link of new Set(links)) {
      if (link.startsWith("#")) await expect(page.locator(link)).toBeAttached();
      if (link.startsWith("/")) expect((await request.get(link)).status(), link).toBe(200);
    }
    expect(errors).toEqual([]);
  });
}

test("the FAQ opens by keyboard and the contents jump to a section", async ({ page }) => {
  await page.goto("/how-to-use");
  await page.getByRole("link", { name: "Common questions" }).click();
  await expect(page.getByRole("heading", { name: "Common questions" })).toBeInViewport();
  const question = page.getByRole("button", { name: "Can it change my data?" });
  await question.press("Enter");
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("its server refuses anything else")).toBeVisible();
});
