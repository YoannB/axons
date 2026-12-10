import { expect, test, type Page } from "@playwright/test";
import { ARTICLES_ENABLED, SITE_NAME } from "../../constants/site";
import { aiButton } from "./support/ai";
import { header, languageButton, themeToggle } from "./support/home";
import { lp } from "./support/locale-path";
import { localized, pagePath } from "./support/pathnames";
import { isUncovered } from "./support/visibility";

// A visitor WITHOUT JavaScript (or a crawler that does not run it): every page is readable at once
// (no splash: it shows only when JS runs, docs/seo-layout.md → Pre-hydration splash), links work,
// and the controls that need JS are not offered (hidden under `html:not(.js)`) instead of
// sitting there inert.
test.use({ javaScriptEnabled: false });

const PAGES = [
    { name: "home", path: lp("en", "/"), articles: false },
    { name: "articles listing", path: localized("fr", "/articles"), articles: true },
    { name: "articles page 2", path: pagePath("fr", "/articles/page/[n]", 2), articles: true },
    { name: "an article", path: "/fr/articles/visite-de-l-architecture", articles: true },
    { name: "a legal page", path: localized("fr", "/legal"), articles: false },
    // The root 404 (a path no locale route serves, e.g. with a dot): a static, server-rendered page.
    { name: "the root 404 page", path: "/no-such-file.xyz", articles: false },
];

async function expectReadable(page: Page) {
    await expect(page).toHaveTitle(new RegExp(SITE_NAME));
    await expect(page.locator("#app-splash")).toBeHidden();
    const h1 = page.locator("main h1").first();
    await expect(h1).toBeVisible();
    expect(await isUncovered(h1)).toBe(true);
}

test.describe("Without JavaScript", () => {
    for (const p of PAGES) {
        test(`${p.name}: title and main content are visible at once`, async ({ page }) => {
            test.skip(p.articles && !ARTICLES_ENABLED, "articles section disabled");
            await page.goto(p.path);
            await expectReadable(page);
        });
    }

    // A notFound() 404 under [locale] (unknown path, slug, page): Next answers it BEFORE streaming
    // (real 404 status) with an EMPTY HTML shell (`<html id="__next_error__">`): the not-found UI
    // only exists in the RSC payload and is rendered by the browser. Without JS the visitor gets
    // the status, the title and noindex, not the page body (a Next 16 limit, the price of the real
    // status). docs/seo-layout.md → Empty state / 404.
    test("a notFound() 404: real status, title and noindex (its body needs JS)", async ({ page }) => {
        const res = await page.goto(lp("fr", "/no-such-page-xyz"));
        expect(res?.status()).toBe(404);
        await expect(page).toHaveTitle(new RegExp(SITE_NAME));
        await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    });

    test("the footer navigation works (plain links)", async ({ page }) => {
        await page.goto(localized("fr", "/legal"));
        await page.getByRole("contentinfo").getByRole("link", { name: "Accueil" }).click();
        await expect(page).toHaveURL(/\/fr$/);
        await expectReadable(page);
    });

    test("the header navigation works on desktop", async ({ page, isMobile }) => {
        test.skip(isMobile, "the header nav lives behind the burger on mobile: the footer covers it");
        test.skip(!ARTICLES_ENABLED, "articles section disabled");
        await page.goto(lp("fr", "/"));
        await header(page).getByRole("link", { name: "Articles" }).click();
        await expect(page).toHaveURL(new RegExp(`${localized("fr", "/articles")}$`));
        await expectReadable(page);
    });

    test("load more is a plain link to page 2, and page 2 links back", async ({ page }) => {
        test.skip(!ARTICLES_ENABLED, "articles section disabled");
        await page.goto(localized("fr", "/articles"));
        await page.getByRole("link", { name: "Charger la suite" }).click();
        await expect(page).toHaveURL(new RegExp(`${pagePath("fr", "/articles/page/[n]", 2)}$`));
        await expectReadable(page);
        await page.locator('a[rel="prev"]').click();
        await expect(page).toHaveURL(new RegExp(`${localized("fr", "/articles")}$`));
    });

    test("JS-only controls are not offered (AI, theme toggle, language menu, burger)", async ({ page }) => {
        await page.goto(lp("en", "/"));
        await expectReadable(page);
        await expect(themeToggle(page)).toBeHidden();
        await expect(languageButton(page)).toBeHidden();
        await expect(header(page).locator(".menu-toggle")).toBeHidden();
        await expect(aiButton(page)).toBeHidden();
    });
});
