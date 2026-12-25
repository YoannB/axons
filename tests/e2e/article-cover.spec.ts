import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ARTICLES_ENABLED } from "../../constants/site";
import { blockDisqus } from "./support/disqus";
import { acceptCookiesButton, cookieBanner } from "./support/home";

// The cover that opens a larger image in a modal (front matter `imageFull`, docs/articles.md → Cover
// image), on the demo article "writing-articles": a 1200x630 cover, a portrait 1080x1700 full image.
const ARTICLE = "/fr/articles/ecrire-un-article";
const FULL = "/articles/writing-articles/cover-full.svg";

const cover = (page: Page) => page.getByRole("link", { name: "Agrandir l'image", exact: true });
// The image of the body (docs/articles.md → Images in the body), linked to the same full image.
const BODY_ALT = "Couverture de démonstration, liée à sa version en hauteur";
const bodyImage = (page: Page) => page.getByRole("link", { name: `${BODY_ALT} Agrandir l'image` });
const modal = (page: Page) => page.getByRole("dialog", { name: "Image agrandie" });
const fullImage = (page: Page) => modal(page).locator("img");

test.describe("Article cover", () => {
    test.skip(!ARTICLES_ENABLED, "articles section disabled (ARTICLES_ENABLED = false)");

    test.describe("with JavaScript", () => {
        test.beforeEach(async ({ page }) => {
            await blockDisqus(page);
            await page.goto(ARTICLE);
            await expect(page.locator("#app-splash")).toHaveClass(/is-leaving/);
            if (await cookieBanner(page).isVisible()) {
                await acceptCookiesButton(page).click();
                await expect(cookieBanner(page)).toBeHidden();
            }
        });

        test("the full image is requested on opening only", async ({ page }) => {
            const requests: string[] = [];
            page.on("request", (r) => requests.push(new URL(r.url()).pathname));
            await page.reload();
            await page.waitForLoadState("load");
            await expect(page.locator("#app-splash")).toHaveClass(/is-leaving/);
            expect(requests).not.toContain(FULL);
            await cover(page).click();
            await expect(modal(page).getByRole("button", { name: "Zoomer" })).toBeVisible();
            expect(requests).toContain(FULL);
        });

        const closings: [string, (page: Page) => Promise<void>][] = [
            ["the close button", (page) => modal(page).getByRole("button", { name: "Fermer" }).click()],
            ["Escape", (page) => page.keyboard.press("Escape")],
            ["a click outside", (page) => page.mouse.click(4, 300)],
        ];
        for (const [name, close] of closings) {
            test(`closes with ${name}: same page, same scroll position, focus on the cover`, async ({ page }) => {
                // The cover only partly visible: a plain focus() would scroll it back into view.
                await cover(page).evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top + 60));
                const before = await page.evaluate(() => window.scrollY);
                expect(before).toBeGreaterThan(0);
                const box = (await cover(page).boundingBox())!;
                await page.mouse.click(box.x + box.width / 2, box.y + box.height - 20);
                await expect(fullImage(page)).toBeVisible();

                await close(page);
                await expect(modal(page)).toBeHidden();
                await expect(cover(page)).toBeFocused();
                expect(await page.evaluate(() => window.scrollY)).toBe(before);
                await expect(page).toHaveURL(new RegExp(`${ARTICLE}$`));
            });
        }

        test("an image of the body opens in the same modal, then gets the focus back", async ({ page }) => {
            await bodyImage(page).focus();
            const before = await page.evaluate(() => window.scrollY);
            expect(before).toBeGreaterThan(0);
            await page.keyboard.press("Enter");
            await expect(modal(page).getByRole("button", { name: "Zoomer" })).toBeVisible();
            await expect(fullImage(page)).toHaveAttribute("src", FULL);
            await expect(fullImage(page)).toHaveAttribute("alt", BODY_ALT);
            await page.keyboard.press("Escape");
            await expect(modal(page)).toBeHidden();
            await expect(bodyImage(page)).toBeFocused();
            expect(await page.evaluate(() => window.scrollY)).toBe(before);
        });

        for (const type of ["png", "svg"]) {
            test(`a body image smaller than the cover is never stretched (${type})`, async ({ page }) => {
                await page.setViewportSize({ width: 1280, height: 800 });
                await page.route("**/small.svg", (route) =>
                    route.fulfill({
                        contentType: "image/svg+xml",
                        body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"></svg>',
                    }),
                );
                const image = bodyImage(page).locator("img");
                await image.scrollIntoViewIfNeeded();
                await image.evaluate(async (img: HTMLImageElement, svg) => {
                    // Without the size sent by the server (an image of another site).
                    img.removeAttribute("width");
                    img.removeAttribute("height");
                    const canvas = Object.assign(document.createElement("canvas"), { width: 300, height: 200 });
                    img.src = svg ? "/small.svg" : canvas.toDataURL("image/png");
                    await img.decode();
                }, type === "svg");
                const box = (await image.boundingBox())!;
                expect(Math.abs(box.width - 300)).toBeLessThanOrEqual(2); // its border
                const text = (await page.locator(".article-body").boundingBox())!;
                expect(box.x + box.width / 2).toBeCloseTo(text.x + text.width / 2, 0);
                const hint = (await bodyImage(page).locator(".article__cover-hint").boundingBox())!;
                expect(box.x + box.width - (hint.x + hint.width)).toBeCloseTo(10, 0);
            });
        }

        test("the cover is centred over a wider text", async ({ page }) => {
            await page.setViewportSize({ width: 1280, height: 800 });
            const text = (await page.locator(".article-body").boundingBox())!;
            const box = (await cover(page).locator("img").boundingBox())!;
            expect(text.width).toBeGreaterThan(box.width);
            expect(box.x + box.width / 2).toBeCloseTo(text.x + text.width / 2, 0);
        });

        test("the images' place is reserved before they load, and the cover is shown whole at its own size", async ({
            page,
        }) => {
            await page.setViewportSize({ width: 1280, height: 800 });
            const image = cover(page).locator("img");
            const loaded = (await image.boundingBox())!;
            expect(loaded.width).toBeCloseTo(720, 0);
            const body = bodyImage(page).locator("img");
            await body.scrollIntoViewIfNeeded();
            const bodyLoaded = (await body.boundingBox())!;
            expect(bodyLoaded.height).toBeGreaterThan(300);
            // Same page, cover (also the body image) never received: nothing moves when it arrives.
            await page.route("**/writing-articles/cover.svg", () => undefined);
            await page.goto(ARTICLE, { waitUntil: "commit" });
            await expect
                .poll(async () => Math.abs(((await image.boundingBox())?.height ?? 0) - loaded.height))
                .toBeLessThanOrEqual(2);
            const bodyHeight = (await body.boundingBox())!.height;
            expect(Math.abs(bodyHeight - bodyLoaded.height)).toBeLessThanOrEqual(2);
            // A small, almost square cover: neither enlarged nor cropped.
            await image.evaluate((img: HTMLImageElement) => {
                img.width = 300;
                img.height = 310;
            });
            const small = (await image.boundingBox())!;
            expect(small.width).toBeCloseTo(300, 0);
            expect(small.height).toBeGreaterThan(305);
            const hint = (await cover(page).locator(".article__cover-hint").boundingBox())!;
            expect(small.x + small.width - (hint.x + hint.width)).toBeCloseTo(10, 0);
            await page.unrouteAll({ behavior: "ignoreErrors" });
        });

        // The demo image is an SVG without a size of its own: the case that could collapse or fill the text.
        for (const viewport of [
            { width: 1280, height: 800 },
            { width: 375, height: 700 },
        ]) {
            test(`${viewport.width}px: a body image is centred, as wide as the cover, its hint in the bottom right corner`, async ({
                page,
            }) => {
                await page.setViewportSize(viewport);
                const image = bodyImage(page).locator("img");
                await image.scrollIntoViewIfNeeded();
                const text = (await page.locator(".article-body > p").first().boundingBox())!;
                const expected = (await cover(page).locator("img").boundingBox())!.width;
                await expect.poll(async () => (await image.boundingBox())?.width).toBeCloseTo(expected, 0);
                const frame = (el: Element) => [getComputedStyle(el).border, getComputedStyle(el).borderRadius];
                expect(await image.evaluate(frame)).toEqual(await cover(page).locator("img").evaluate(frame));
                const box = (await image.boundingBox())!;
                expect(box.x + box.width / 2).toBeCloseTo(text.x + text.width / 2, 0);
                const hint = (await bodyImage(page).locator(".article__cover-hint").boundingBox())!;
                expect(box.x + box.width - (hint.x + hint.width)).toBeCloseTo(10, 0);
                expect(box.y + box.height - (hint.y + hint.height)).toBeCloseTo(10, 0);
            });
        }

        test("keyboard: Enter opens, Tab stays inside", async ({ page }) => {
            await cover(page).focus();
            await page.keyboard.press("Enter");
            await expect(modal(page)).toBeVisible();
            for (let i = 0; i < 4; i++) {
                await page.keyboard.press("Tab");
                expect(await modal(page).evaluate((el) => el.contains(document.activeElement))).toBe(true);
            }
        });

        test("a Ctrl/Cmd click opens the image in a new tab, not the modal", async ({ page, context }) => {
            const tab = context.waitForEvent("page");
            await cover(page).click({ modifiers: ["ControlOrMeta"] });
            await expect(await tab).toHaveURL(new RegExp(`${FULL}$`));
            await expect(modal(page)).toBeHidden();
        });

        for (const viewport of [
            { width: 375, height: 700 },
            { width: 1280, height: 720 },
        ]) {
            test(`${viewport.width}px: fits the screen, then zooms and scrolls inside the modal`, async ({ page }) => {
                await page.setViewportSize(viewport);
                await cover(page).click();
                const zoom = modal(page).getByRole("button", { name: "Zoomer" });
                await expect(zoom).toBeVisible();
                await expect(fullImage(page)).toBeInViewport({ ratio: 1 });

                await zoom.click();
                expect((await fullImage(page).boundingBox())!.width).toBe(1080);
                const area = modal(page).getByRole("group");
                const scrolled = await area.evaluate((el) => {
                    el.scrollTo(el.scrollWidth, el.scrollHeight);
                    return { top: el.scrollTop, right: el.getBoundingClientRect().right };
                });
                expect(scrolled.top).toBeGreaterThan(0);
                // Sideways only when the image is wider than the screen.
                expect(await area.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(viewport.width < 1080);
                expect(scrolled.right).toBeLessThanOrEqual(viewport.width);
                // Neither the page nor the dialog overflows sideways.
                expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
                    viewport.width,
                );

                await modal(page).getByRole("button", { name: "Ajuster à l'écran" }).click();
                await expect(fullImage(page)).toBeInViewport({ ratio: 1 });
            });
        }

        test("axe WCAG 2.1 AA on the open, zoomed modal", async ({ page }) => {
            await cover(page).click();
            await modal(page).getByRole("button", { name: "Zoomer" }).click();
            // The fade-in must be over: axe measures the painted contrast.
            await expect(page.locator(".MuiDialog-container")).toHaveCSS("opacity", "1");
            const results = await new AxeBuilder({ page })
                .include('[role="dialog"]')
                .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
                .analyze();
            expect(results.violations.map((v) => v.id)).toEqual([]);
        });
    });

    test.describe("without JavaScript", () => {
        test.use({ javaScriptEnabled: false });

        test("the cover and the body image are plain links to the full image", async ({ page }) => {
            for (const link of [cover, bodyImage]) {
                await page.goto(ARTICLE);
                await link(page).click();
                await expect(page).toHaveURL(new RegExp(`${FULL}$`));
            }
        });
    });
});
