import { expect, test, type Page } from "@playwright/test";
import { BUILT_WITH_ENABLED } from "../../constants/site";
import { lp, lpRe } from "./support/locale-path";

// Button with `href` renders a real link styled as a button, never a <button> inside an <a>
// (invalid HTML: interactive content inside interactive content, two tab stops, ambiguous
// semantics). Checked on the hero "Showcase" CTA and the 404 "Back to home".

async function hydrated(page: Page) {
    await expect(page.locator("#app-splash")).toHaveClass(/is-leaving/);
}

async function expectNoNestedInteractive(page: Page) {
    expect(await page.locator("a button, a [role='button'], button a, button button").count()).toBe(0);
}

test.describe("Button as a link", () => {
    test("the hero showcase CTA is a localized link, reachable with the keyboard", async ({ page }) => {
        test.skip(!BUILT_WITH_ENABLED, "no site declared (constants/built-with.ts): no CTA");
        await page.goto("/fr"); // explicit prefix forces the locale (redirected to lp("fr") when fr is the default)
        await hydrated(page);
        await expectNoNestedInteractive(page);

        const cta = page.locator(".hero__cta");
        const showcase = cta.getByRole("link", { name: "Voir les réalisations" });
        await expect(showcase).toHaveAttribute("href", lp("fr", "/realisations"));
        await expect(cta.getByRole("button", { name: "Voir les réalisations" })).toHaveCount(0);

        // Tab order: the demo button, then the showcase link (one tab stop, not two).
        await cta.getByRole("button").first().focus();
        await page.keyboard.press("Tab");
        await expect(showcase).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(lpRe("fr", "/realisations"));
    });

    test("the 404 back-to-home action is a link to the localized home", async ({ page }) => {
        await page.goto("/fr/dsqd");
        await hydrated(page);
        await expectNoNestedInteractive(page);

        const home = page.locator(".not-found").getByRole("link", { name: "Retour à l'accueil" });
        await expect(home).toHaveAttribute("href", lp("fr"));
        await home.click();
        await expect(page).toHaveURL(lpRe("fr"));
    });
});
