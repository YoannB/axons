import { BuiltWithGrid, type BuiltWithGridProps } from "@/components/content/BuiltWithGrid";
import { BUILT_WITH, PROJECT_TYPES } from "@/constants/built-with";
import { SITE_NAME } from "@/constants/site";
import { SUPPORTED_LOCALES } from "@/i18n/locales";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The declared data: true for any list a site declares, the empty one included.
describe("BUILT_WITH — the declared sites", () => {
    it("has unique ids, https URLs, known types and a hex accent", () => {
        expect(new Set(BUILT_WITH.map((s) => s.id)).size).toBe(BUILT_WITH.length);
        for (const site of BUILT_WITH) {
            expect(new URL(site.url).protocol).toBe("https:");
            expect(site.types.length).toBeGreaterThan(0);
            for (const type of site.types) expect(PROJECT_TYPES).toContain(type);
            expect(site.accent).toMatch(/^#[0-9a-f]{6}$/i);
            expect(site.codedBy.model.trim(), `${site.id}: which AI coded it?`).not.toBe("");
            expect(["cloud", "local"]).toContain(site.codedBy.runs);
        }
    });

    it("declares this very site at most once", () => {
        expect(BUILT_WITH.filter((s) => s.self).length).toBeLessThanOrEqual(1);
    });

    // Fails in a derived site that merged Axons and still shows its sites. Compared with SITE_NAME, not
    // with the package.json name, which some sites never changed.
    it("the `self` card is this site, not Axons brought by a merge", () => {
        const self = BUILT_WITH.find((s) => s.self);
        expect(
            self?.name ?? SITE_NAME,
            "constants/built-with.ts still lists the sites of Axons: set BUILT_WITH to [] and delete " +
                "public/built-with/, or declare this site's own (docs/architecture.md, Built-with page)",
        ).toBe(SITE_NAME);
    });

    it("has a screenshot file per site", () => {
        for (const site of BUILT_WITH)
            expect(existsSync(join(process.cwd(), "public", site.image)), site.image).toBe(true);
    });

    it.each(SUPPORTED_LOCALES)("has a sentence per site a label per type and the AI mentions in %s", async (locale) => {
        const { builtWith } = (await import(`../../messages/${locale}.json`)).default.pages;
        for (const site of BUILT_WITH) expect(builtWith.sites[site.id], site.id).toBeTruthy();
        for (const type of PROJECT_TYPES) expect(builtWith.types[type], type).toBeTruthy();
        for (const runs of ["cloud", "local"]) expect(builtWith.codedBy[runs]).toContain("{model}");
    });
});

const site = (id: string, types: string[]) => ({
    id,
    name: `Site ${id}`,
    url: `https://${id}.example.com/` as const,
    href: `https://${id}.example.com/`,
    types,
    image: `/${id}.webp`,
    accent: "#123456" as const,
    description: `About ${id}`,
    codedBy: { model: "Model", runs: "cloud" as const },
    codedByLabel: "Coded with Model",
});

const PROPS: BuiltWithGridProps = {
    sites: [site("a", ["seo"]), site("b", ["apps", "seo"]), site("c", ["apps"])],
    types: [
        { id: "seo", label: "SEO" },
        { id: "apps", label: "Apps" },
        { id: "demos", label: "Demos" },
    ],
    labels: { filters: "Filter", all: "All", empty: "Nothing yet", newTab: "(new tab)" },
};

describe("BuiltWithGrid", () => {
    let host: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        host = document.body.appendChild(document.createElement("div"));
        root = createRoot(host);
        act(() => root.render(<BuiltWithGrid {...PROPS} />));
    });
    afterEach(() => {
        act(() => root.unmount());
        host.remove();
        vi.unstubAllGlobals();
    });

    const buttons = () => [...host.querySelectorAll("button")];
    const names = () => [...host.querySelectorAll("h2 a")].map((a) => a.firstChild?.textContent);
    const click = (label: string) =>
        act(() =>
            buttons()
                .find((b) => b.textContent === label)!
                .click(),
        );

    it("lists every filter with its count, even without any site, and starts on All", () => {
        expect(buttons().map((b) => b.textContent)).toEqual(["All (3)", "SEO (2)", "Apps (2)", "Demos (0)"]);
        expect(buttons().map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "false", "false", "false"]);
        expect(names()).toEqual(["Site a", "Site b", "Site c"]);
    });

    it("shows only the matching sites, then all of them again", () => {
        click("SEO (2)");
        expect(names()).toEqual(["Site a", "Site b"]);
        expect(host.querySelector("[aria-pressed='true']")?.textContent).toBe("SEO (2)");
        click("All (3)");
        expect(names()).toHaveLength(3);
    });

    it("says so when a type has no site", () => {
        click("Demos (0)");
        expect(names()).toEqual([]);
        expect(host.textContent).toContain("Nothing yet");
    });

    it("links each card to the site in a new tab, announced, with its domain and types", () => {
        const card = host.querySelectorAll<HTMLElement>(".built-with__item")[1];
        const link = card.querySelector("a")!;
        expect(link.href).toBe("https://b.example.com/");
        expect(link.target).toBe("_blank");
        expect(link.rel).toBe("noopener noreferrer");
        expect(link.textContent).toBe("Site b (new tab)");
        expect(card.textContent).toContain("b.example.com");
        expect([...card.querySelectorAll(".built-with__types li")].map((li) => li.textContent)).toEqual([
            "Apps",
            "SEO",
        ]);
        expect(card.style.getPropertyValue("--site-accent")).toBe("#123456");
    });

    const render = (sites: BuiltWithGridProps["sites"]) =>
        act(() => root.render(<BuiltWithGrid {...PROPS} sites={sites} />));

    it("opens this very site in the same tab, on the localized home, and shows its public domain", () => {
        render([{ ...site("a", ["seo"]), self: true, href: "/fr" }]);
        const link = host.querySelector("h2 a")!;
        expect(link.getAttribute("href")).toBe("/fr");
        expect(link.hasAttribute("target")).toBe(false);
        expect(link.textContent).toBe("Site a");
        expect(host.querySelector(".built-with__domain")?.textContent).toBe("a.example.com");
    });

    it("tells which AI coded the site: plain text without a link, a separate link with one", () => {
        const codedBy = { model: "Local", runs: "local" as const };
        render([site("a", []), { ...site("b", []), codedBy, codedByLabel: "Coded by Local, running locally" }]);
        const [cloud, local] = host.querySelectorAll(".built-with__coded");
        expect(cloud.textContent).toBe("Coded with Model");
        expect(cloud.classList.contains("is-local")).toBe(false);
        expect(local.textContent).toBe("Coded by Local, running locally");
        expect(local.classList.contains("is-local")).toBe(true);
        expect(host.querySelector(".built-with__coded a")).toBeNull();

        render([{ ...site("a", []), codedBy: { ...codedBy, href: "https://example.com/how" } }]);
        const link = host.querySelector<HTMLAnchorElement>(".built-with__coded a")!;
        expect(link.href).toBe("https://example.com/how");
        expect(link.target).toBe("_blank");
        expect(link.closest("h2")).toBeNull();
        expect(host.querySelectorAll("a")).toHaveLength(2);
    });

    it("loads the first row eagerly: one card when the count is odd, two when it is even", () => {
        const eager = () => host.querySelectorAll("img[loading='eager']").length;
        expect(eager()).toBe(1);
        render(PROPS.sites.slice(0, 2));
        expect(eager()).toBe(2);
    });

    it("renders every card on the server (no JavaScript)", () => {
        const html = renderToStaticMarkup(<BuiltWithGrid {...PROPS} />);
        for (const { url } of PROPS.sites) expect(html).toContain(`href="${url}"`);
    });
});
