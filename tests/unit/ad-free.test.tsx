import { PageShell } from "@/components/layout/PageShell";
import { AdSlot } from "@/components/ui/AdSlot";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mutable stand-ins for the two ad switches (read at render through live bindings).
const site = vi.hoisted(() => ({ adFree: false, adsEnabled: false }));
vi.mock("@/constants/site", async (importOriginal) => {
    const actual = await importOriginal<Record<string, unknown>>();
    return {
        ...actual,
        get AD_FREE() {
            return site.adFree;
        },
        get ADS_ENABLED() {
            return site.adsEnabled;
        },
    };
});

// The components/ui barrel reaches next-intl navigation (not resolvable under Vitest): stub it.
vi.mock("@/i18n/routing", () => ({
    Link: ({ children }: { children: unknown }) => children,
    usePathname: () => "/",
    useRouter: () => ({ replace: () => undefined }),
    getPathname: () => "/",
    routing: { locales: ["en"], defaultLocale: "en" },
}));

beforeEach(() => {
    site.adFree = false;
    site.adsEnabled = false;
    vi.stubEnv("NODE_ENV", "development");
});
afterEach(() => {
    vi.unstubAllEnvs();
});

describe("PageShell", () => {
    it("ads layout: two rails around the single container", () => {
        const html = renderToStaticMarkup(<PageShell>content</PageShell>);
        expect(html).toContain('class="page-shell"');
        expect(html.match(/page-shell__rail /g)).toHaveLength(2);
        expect(html.match(/class="container"/g)).toHaveLength(1);
        expect(html).toContain("rail-left");
        expect(html).toContain("rail-right");
    });

    it("AD_FREE: only the container, no grid, no rail, no slot", () => {
        site.adFree = true;
        const html = renderToStaticMarkup(<PageShell>content</PageShell>);
        expect(html).toBe('<div class="container">content</div>');
    });
});

describe("AdSlot", () => {
    const render = (label?: string) => renderToStaticMarkup(<AdSlot w={728} h={90} label={label} />);

    it("development placeholder with its size and label", () => {
        const html = render("seo-top");
        expect(html).toContain('class="ad-slot"');
        expect(html).toContain("728×90");
        expect(html).toContain('aria-label="Espace publicitaire seo-top"');
    });

    it("development placeholder without a label", () => {
        expect(render()).toContain('aria-label="Espace publicitaire"');
    });

    it("AD_FREE renders nothing, even in development", () => {
        site.adFree = true;
        expect(render("seo-top")).toBe("");
    });

    it("ads enabled renders nothing until real tags are wired", () => {
        site.adsEnabled = true;
        expect(render("seo-top")).toBe("");
    });

    it("production renders no placeholder", () => {
        vi.stubEnv("NODE_ENV", "production");
        expect(render("seo-top")).toBe("");
    });
});
