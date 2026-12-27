import { expect, test, type Page } from "@playwright/test";
import { stubApi } from "./fixtures";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const CALL = {
  app: "just-a-bot",
  model: "gpt-oss:120b",
  reason: null,
  queuedAt: 0,
  startedAt: 1,
  finishedAt: Date.UTC(2026, 10, 12, 22, 48),
};

/** A column is as wide as its widest cell, so the longest cells of these calls add up: the table needs 712 px. */
const LONGEST = [
  {
    ...CALL,
    id: 3,
    ticket: 21_113,
    outcome: "failed",
    reason: "wrong-format",
    waitMs: 12 * MINUTE + 24 * SECOND,
    runMs: 10 * MINUTE + 58 * SECOND,
  },
  { ...CALL, id: 2, ticket: 21_112, outcome: "cancelled", model: null, startedAt: null, waitMs: 31_000, runMs: null },
  { ...CALL, id: 1, ticket: 21_111, outcome: "ok", waitMs: SECOND, runMs: 4 * SECOND },
];

const SHORT = [{ ...CALL, id: 1, ticket: 213, outcome: "ok", waitMs: SECOND, runMs: 4 * SECOND }];

/** One column up to 839 px, two from 840. The card reaches 712 px at a window of 762, and again at 1146. */
const WINDOWS = [
  [390, "list"],
  [670, "list"],
  [761, "list"],
  [762, "table"],
  [839, "table"],
  [840, "list"],
  [1054, "list"],
  [1145, "list"],
  [1146, "table"],
  [1200, "table"],
  [1280, "table"],
] as const;

async function open(page: Page, records: object[]) {
  await stubApi(page);
  await page.route("**/wicket-api/v1/records*", (route) =>
    route.fulfill({ json: { records, counts: { day: [], week: [] } } }),
  );
  await page.goto("/wicket/");
  const card = page.getByRole("region", { name: "Recent calls" });
  await expect(card.getByText("OK", { exact: true }).filter({ visible: true })).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  return card;
}

test("the longest calls stay inside their card at every width", async ({ page }) => {
  const card = await open(page, LONGEST);
  for (const [width] of WINDOWS) {
    await page.setViewportSize({ width, height: 900 });
    const cut = await card.evaluate((element) => {
      const edge = element.getBoundingClientRect().left + element.clientLeft + element.clientWidth;
      return [...element.querySelectorAll("td, li, li span")]
        .filter((part) => part.getBoundingClientRect().right > edge)
        .map((part) => part.textContent);
    });
    expect(cut, `cut in a window of ${width} px`).toEqual([]);
  }
});

for (const [calls, records] of [
  ["long", LONGEST],
  ["short", SHORT],
] as const) {
  test(`the card's width picks the table or the list, with ${calls} calls`, async ({ page }) => {
    const card = await open(page, records);
    for (const [width, shown] of WINDOWS) {
      await page.setViewportSize({ width, height: 900 });
      const layouts = [
        (await card.getByRole("table").isVisible()) && "table",
        (await card.getByRole("list").isVisible()) && "list",
      ].filter(Boolean);
      expect(layouts, `shown in a window of ${width} px`).toEqual([shown]);
    }
  });
}
