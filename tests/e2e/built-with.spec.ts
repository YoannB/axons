import { expect, test, type Page } from "@playwright/test";
import { BUILT_WITH, CONTACT_URLS, PROJECT_TYPES } from "../../constants/built-with";
import { BUILT_WITH_ENABLED, HEADER_NAV, HEADER_NAV_ENABLED, NAV } from "../../constants/site";
import { header } from "./support/home";
import { lp, lpRe } from "./support/locale-path";
import { localized } from "./support/pathnames";

// The "Built with" page (docs/architecture.md → Built-with page). Counts come from
// constants/built-with.ts, so another list of sites keeps the specs valid.
const URL_FR = localized("fr", "/built-with");
const cards = (page: Page) => page.locator(".built-with__item");
const filters = (page: Page) => page.getByRole("group", { name: "Filtrer par type de projet" }).getByRole("button");

// A card opens its site, or the localized home when the site is this one.
const target = (site: (typeof BUILT_WITH)[number]) => (site.self ? lp("fr", "/") : site.url);

async function open(page: Page) {
    await page.goto(URL_FR);
    await expect(page.locator("#app-splash")).toHaveClass(/is-leaving/);
}

test.describe("Built-with page", () => {
    test.skip(!BUILT_WITH_ENABLED, "no site declared (constants/built-with.ts)");

    test("each filter shows its own sites", async ({ page }) => {
        await open(page);
        await expect(filters(page)).toHaveCount(PROJECT_TYPES.length + 1);
        await expect(cards(page)).toHaveCount(BUILT_WITH.length);
        for (const [i, type] of PROJECT_TYPES.entries()) {
            const button = filters(page).nth(i + 1);
            const expected = BUILT_WITH.filter((s) => s.types.includes(type));
            await button.click();
            await expect(button).toHaveAttribute("aria-pressed", "true");
            await expect(button).toContainText(`(${expected.length})`);
            await expect(cards(page)).toHaveCount(expected.length);
            for (const site of expected) {
                await expect(page.locator(`.built-with__name a[href="${target(site)}"]`)).toBeVisible();
            }
        }
        await filters(page).first().click();
        await expect(cards(page)).toHaveCount(BUILT_WITH.length);
    });

    test("every screenshot loads", async ({ page }) => {
        await open(page);
        for (const image of await page.locator(".built-with__shot").all()) {
            await image.scrollIntoViewIfNeeded();
            await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
        }
    });

    test("desktop: an odd count centres the first card, the others sit two by two with a branch each", async ({
        page,
        isMobile,
    }) => {
        test.skip(isMobile, "one column on mobile");
        await open(page);
        const body = (await page.locator(".built-with__body").boundingBox())!;
        const middle = body.x + body.width / 2;
        for (const button of await filters(page).all()) {
            await button.click();
            const items = await cards(page).evaluateAll((els) =>
                els.map((el) => {
                    const { left, width } = el.getBoundingClientRect();
                    const branch = getComputedStyle(el, "::before");
                    return { left, right: left + width, width, branchLeft: parseFloat(branch.left) };
                }),
            );
            const odd = items.length % 2;
            for (const [i, item] of items.entries()) {
                expect(Math.abs(item.width - items[0].width)).toBeLessThan(2);
                if (odd && i === 0) expect(Math.abs((item.left + item.right) / 2 - middle)).toBeLessThan(2);
                else if ((i - odd) % 2 === 0) {
                    // Left column: the branch leaves by the right edge.
                    expect(item.right).toBeLessThan(middle);
                    expect(item.branchLeft).toBeGreaterThan(item.width - 2);
                } else {
                    expect(item.left).toBeGreaterThan(middle);
                    expect(item.branchLeft).toBeLessThan(0);
                }
            }
        }
    });

    test("each card tells which AI coded the site, a local model with its own look", async ({ page }) => {
        await open(page);
        for (const [i, { codedBy }] of BUILT_WITH.entries()) {
            const mention = cards(page).nth(i).locator(".built-with__coded");
            await expect(mention).toContainText(codedBy.model);
            await expect(mention).toHaveCSS("border-top-style", codedBy.runs === "local" ? "dashed" : "none");
        }
    });

    test("the card of this very site opens the localized home in the same tab", async ({ page, context }) => {
        const self = BUILT_WITH.findIndex((s) => s.self);
        test.skip(self === -1, "this site is not in its own list");
        await open(page);
        // On the screenshot: the stretched link covers the whole card.
        await cards(page)
            .nth(self)
            .locator(".built-with__card")
            .click({ position: { x: 40, y: 60 } });
        await expect(page).toHaveURL(lpRe("fr"));
        expect(context.pages()).toHaveLength(1);
    });

    test("the button under the grid opens the contact page in a new tab", async ({ page }) => {
        await open(page);
        const button = page.locator(".built-with__next a");
        await expect(button).toHaveAttribute("href", CONTACT_URLS.fr ?? CONTACT_URLS.default);
        await expect(button).toHaveAttribute("target", "_blank");
    });

    test("a card left alone sits centred on the line (desktop)", async ({ page, isMobile }) => {
        test.skip(isMobile, "one column on mobile");
        const single = PROJECT_TYPES.findIndex((t) => BUILT_WITH.filter((s) => s.types.includes(t)).length === 1);
        test.skip(single === -1, "no type with exactly one site");
        await open(page);
        await filters(page)
            .nth(single + 1)
            .click();
        await expect(cards(page)).toHaveCount(1);
        const body = (await page.locator(".built-with__body").boundingBox())!;
        const card = (await cards(page).boundingBox())!;
        expect(Math.abs(card.x + card.width / 2 - (body.x + body.width / 2))).toBeLessThan(2);
    });

    test("one column: every card, the last one included, has its branch on the left", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 800 });
        await open(page);
        for (const button of await filters(page).all()) {
            await button.click();
            const branches = await cards(page).evaluateAll((els) =>
                els.map((el) => {
                    const { left, width, height } = getComputedStyle(el, "::before");
                    return parseFloat(left) + parseFloat(width) === 0 && height === "2px";
                }),
            );
            expect(branches).not.toContain(false);
        }
    });

    test("keyboard: from the last filter, Tab reaches the first site, whose card lights up", async ({ page }) => {
        await open(page);
        await filters(page).last().focus();
        await page.keyboard.press("Tab");
        await expect(page.locator(".built-with__name a").first()).toBeFocused();
        await expect(page.locator(".built-with__card").first()).not.toHaveCSS("box-shadow", "none");
        const accent = await cards(page)
            .first()
            .evaluate((el) => {
                const probe = document.createElement("i");
                probe.style.color = getComputedStyle(el).getPropertyValue("--site-accent");
                el.append(probe);
                const color = getComputedStyle(probe).color;
                probe.remove();
                return color;
            });
        await expect(page.locator(".built-with__card").first()).toHaveCSS("border-top-color", accent);
    });

    test("no motion when reduced", async ({ page }) => {
        const signal = () =>
            page.locator(".built-with__body").evaluate((el) => getComputedStyle(el, "::after").animationName);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await open(page);
        expect(await signal()).toBe("builtWithSignal");
        await page.emulateMedia({ reducedMotion: "reduce" });
        expect(await signal()).toBe("none");
    });

    for (const width of [320, 375, 768, 920]) {
        test(`${width}px: nothing overflows the page`, async ({ page }) => {
            await page.setViewportSize({ width, height: 800 });
            await open(page);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
            // body clips its overflow: also check the cards themselves.
            for (const card of await cards(page).all()) {
                const box = (await card.boundingBox())!;
                expect(box.x).toBeGreaterThanOrEqual(0);
                expect(box.x + box.width).toBeLessThanOrEqual(width);
            }
            // The filters stay on one line.
            const tops = await filters(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
            expect(new Set(tops.map(Math.round)).size).toBe(1);
        });
    }
});

test.describe("Built-with page without JavaScript", () => {
    test.skip(!BUILT_WITH_ENABLED, "no site declared (constants/built-with.ts)");
    test.use({ javaScriptEnabled: false });

    test("every site is listed and the filters are not offered", async ({ page }) => {
        await page.goto(URL_FR);
        await expect(cards(page)).toHaveCount(BUILT_WITH.length);
        await expect(cards(page).first()).toBeVisible();
        await expect(page.locator(".built-with__filters")).toBeHidden();
    });
});

test.describe("Header menu", () => {
    test.skip(!HEADER_NAV_ENABLED, "no header nav (HEADER_NAV_ENABLED = false)");

    test("the header holds HEADER_NAV only, the footer every page", async ({ page }) => {
        await page.goto(lp("fr", "/"));
        await expect(header(page).locator(".site-nav__link")).toHaveCount(HEADER_NAV.length);
        const footer = page.getByRole("contentinfo");
        for (const { href } of NAV) {
            await expect(footer.locator(`a[href="${localized("fr", href)}"]`).first()).toBeAttached();
        }
    });

    test("at 920px the menu does not run under the tools", async ({ page }) => {
        await page.setViewportSize({ width: 920, height: 800 });
        await page.goto(lp("fr", "/"));
        await expect(page.locator("#app-splash")).toHaveClass(/is-leaving/);
        const link = (await header(page).locator(".site-nav__link").last().boundingBox())!;
        const tools = (await header(page).locator(".site-header__tools").boundingBox())!;
        expect(link.x + link.width).toBeLessThanOrEqual(tools.x);
    });

    test("the header entry opens the page", async ({ page, isMobile }) => {
        test.skip(!BUILT_WITH_ENABLED || isMobile, "page off, or nav behind the burger");
        await page.goto(lp("fr", "/"));
        await expect(page.locator("#app-splash")).toHaveClass(/is-leaving/);
        await header(page).getByRole("link", { name: "Réalisations" }).click();
        await expect(page).toHaveURL(lpRe("fr", "/realisations"));
        await expect(header(page).locator(".site-nav__link.is-active")).toHaveText("Réalisations");
    });
});
