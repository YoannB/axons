import { ArticleBody } from "@/components/content/ArticleBody";
import messages from "@/messages/en.json";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// next-intl navigation is not resolvable under Vitest (reached through the components/ui barrel).
vi.mock("@/i18n/routing", () => ({
    Link: ({ children }: { children: ReactNode }) => children,
    usePathname: () => "/",
    useRouter: () => ({ replace: () => undefined }),
    getPathname: () => "/",
    routing: { locales: ["en"], defaultLocale: "en" },
}));

const html = (markdown: string) =>
    renderToStaticMarkup(
        <NextIntlClientProvider locale="en" messages={messages}>
            <ArticleBody markdown={markdown} imageLabels={messages.entryCover} />
        </NextIntlClientProvider>,
    );
const block = (lang: string, code: string) => "```" + lang + "\n" + code + "\n```";

describe("ArticleBody — code highlighting (server render, no client JS)", () => {
    it("highlights a JavaScript block with hljs token classes", () => {
        const out = html(block("js", "const answer = 42; // done"));
        expect(out).toContain('<code class="hljs language-js">');
        expect(out).toContain('<span class="hljs-keyword">const</span>');
        expect(out).toContain('<span class="hljs-number">42</span>');
        expect(out).toContain('<span class="hljs-comment">// done</span>');
    });

    it.each([
        ["bash", 'echo "hi"', "hljs-built_in"],
        ["sh", 'echo "hi"', "hljs-string"],
        ["html", '<a href="/x">x</a>', "hljs-tag"],
        ["css", ".a { color: red; }", "hljs-selector-class"],
        ["json", '{ "a": 1 }', "hljs-attr"],
        ["ts", "type A = string;", "hljs-keyword"],
        ["stylus", ".a\n  color red", "hljs-selector-class"],
    ])("highlights %s", (lang, code, token) => {
        expect(html(block(lang, code))).toContain(`class="${token}"`);
    });

    it("leaves an unknown language as plain text, without throwing", () => {
        const out = html(block("klingon", "qapla' <b>"));
        expect(out).toContain('<code class="hljs language-klingon">');
        expect(out).not.toContain("<span");
        expect(out).toContain("qapla&#x27; &lt;b&gt;");
    });

    it("does not auto-detect a block without language", () => {
        const out = html(block("", "const a = 1;"));
        expect(out).toContain("<code>const a = 1;\n</code>");
        expect(out).not.toContain("hljs");
    });

    it("leaves inline code untouched", () => {
        expect(html("Use `const a = 1` here.")).toContain("<code>const a = 1</code>");
    });
});

// The modal itself: tests/unit/cover-zoom.test.tsx. The rules: tests/unit/body-images.test.ts.
describe("ArticleBody — images (server render: what a visitor without JS gets)", () => {
    const parse = (markdown: string) => new DOMParser().parseFromString(html(markdown), "text/html");

    it("an image is a link to itself, named by its alt text", () => {
        const doc = parse("Before ![The layout](/a.png) after");
        const link = doc.querySelector("p > a.article-body__zoom")!;
        expect(link.getAttribute("href")).toBe("/a.png");
        expect(link.hasAttribute("target")).toBe(false);
        expect(link.hasAttribute("aria-label")).toBe(false);
        expect(link.querySelector("img")?.getAttribute("alt")).toBe("The layout");
        expect(link.textContent?.trim()).toBe("Enlarge the image");
        expect(link.closest("p")?.textContent).toMatch(/^Before .* after$/);
    });

    it("an image linked to a larger file links to that file only, which is not loaded", () => {
        const doc = parse("[![Small](/small.webp)](/large.png)");
        expect([...doc.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["/large.png"]);
        expect([...doc.querySelectorAll("img")].map((i) => i.getAttribute("src"))).toEqual(["/small.webp"]);
        expect(doc.querySelector("a")?.className).toBe("article-body__zoom");
    });

    it("an image linked to a page or another site stays a normal link", () => {
        const doc = parse("[![A](/a.png)](/page) [![B](/b.png)](https://example.com/b.png)");
        const [page, site] = doc.querySelectorAll("a");
        expect(page.outerHTML).toBe('<a href="/page"><img alt="A" loading="lazy" src="/a.png"></a>');
        expect(site.getAttribute("target")).toBe("_blank");
        expect(doc.querySelector(".article-body__zoom")).toBeNull();
    });

    it("a known size goes on the image, linked or not; an unknown one adds nothing", () => {
        const sizes: Record<string, { width: number; height: number }> = { "/a.png": { width: 400, height: 480 } };
        const out = renderToStaticMarkup(
            <NextIntlClientProvider locale="en" messages={messages}>
                <ArticleBody
                    markdown={"![A](/a.png) [![B](/a.png)](/page) ![C](https://example.com/c.png)"}
                    imageLabels={messages.entryCover}
                    imageSize={(src) => sizes[src]}
                />
            </NextIntlClientProvider>,
        );
        const images = [...new DOMParser().parseFromString(out, "text/html").querySelectorAll("img")];
        expect(images.map((i) => [i.getAttribute("width"), i.getAttribute("height")])).toEqual([
            ["400", "480"],
            ["400", "480"],
            [null, null],
        ]);
    });

    it("an address refused by react-markdown gives no link", () => {
        const doc = parse("![A](data:image/png;base64,AAAA)");
        expect(doc.querySelector("a")).toBeNull();
        expect(doc.querySelector("img")?.getAttribute("alt")).toBe("A");
    });
});
