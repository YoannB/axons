// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

// The switch of the "Built with" page: an empty list hides its route everywhere.
const list = vi.hoisted(() => ({ sites: [] as unknown[] }));
vi.mock("@/constants/built-with", async (importOriginal) => ({
    ...(await importOriginal<Record<string, unknown>>()),
    get BUILT_WITH() {
        return list.sites;
    },
}));

async function load(sites: unknown[]) {
    list.sites = sites;
    vi.resetModules();
    return import("@/constants/site");
}

describe("BUILT_WITH_ENABLED", () => {
    it("an empty list removes the nav entry, the sitemap.xml entry and the social image", async () => {
        const site = await load([]);
        expect(site.BUILT_WITH_ENABLED).toBe(false);
        expect(site.HIDDEN_HREFS).toContain("/built-with");
        expect(site.NAV.map((n) => n.href)).not.toContain("/built-with");
        expect(site.OG_PAGES).not.toHaveProperty("/built-with");
    });

    it("one site is enough to turn the page on", async () => {
        const site = await load([{ id: "a" }]);
        expect(site.BUILT_WITH_ENABLED).toBe(true);
        expect(site.HIDDEN_HREFS).not.toContain("/built-with");
        expect(site.OG_PAGES).toHaveProperty("/built-with");
    });
});
