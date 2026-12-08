// What FeedPager reads from a fetched listing page (lib/feed-fragment.ts), on parsed documents.
import { adoptMissingStyles, FEED_STYLE_ATTR, navigateTo, readFeedFragment } from "@/lib/feed-fragment";
import { describe, expect, it } from "vitest";

const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

// The markup a listing page carries (ArticleFeed with feedItems + the FeedPager nav).
const listingPage = ({ next = '<a href="/fr/articles/page/3" data-feed-next="">more</a>', page = "2" } = {}) => `
    <style data-emotion="mui css-chip1 css-chip2">.css-chip1{color:green}</style>
    <div class="article-feed" data-feed-items=""><article>A</article><article>B</article></div>
    <nav data-feed-page="${page}" data-feed-announce="2 éléments ajoutés, page 2 sur 3.">
        <p data-feed-status="">Page 2 sur 3</p>${next}
    </nav>`;

describe("readFeedFragment", () => {
    it("reads the cards, the page, the localized texts and the next link", () => {
        expect(readFeedFragment(parse(listingPage()))).toEqual({
            html: "<article>A</article><article>B</article>",
            page: 2,
            status: "Page 2 sur 3",
            announce: "2 éléments ajoutés, page 2 sur 3.",
            next: "/fr/articles/page/3",
        });
    });

    it("the last page has no next link", () => {
        expect(readFeedFragment(parse(listingPage({ next: "" })))?.next).toBeNull();
    });

    it("missing texts read as empty", () => {
        const doc = parse('<div data-feed-items=""></div><nav data-feed-page="3"></nav>');
        expect(readFeedFragment(doc)).toEqual({ html: "", page: 3, status: "", announce: "", next: null });
    });

    it("not a listing page (e.g. the 404 page): null", () => {
        expect(readFeedFragment(parse("<h1>404</h1>"))).toBeNull();
        expect(readFeedFragment(parse('<div data-feed-items=""></div>'))).toBeNull();
        expect(readFeedFragment(parse(listingPage({ page: "x" })))).toBeNull();
        expect(readFeedFragment(parse(listingPage({ page: "0" })))).toBeNull();
    });
});

describe("adoptMissingStyles", () => {
    it("copies the emotion styles the current page lacks (e.g. a badge Chip only on page 2), once", () => {
        const target = parse('<head><style data-emotion="mui css-card">.css-card{}</style></head><body></body>');
        const fetched = parse(
            '<style data-emotion="mui css-card">.css-card{}</style>' +
                '<style data-emotion="mui css-chip">.css-chip{color:green}</style>' +
                '<style data-emotion="mui">.ignored{}</style>',
        );
        expect(adoptMissingStyles(fetched, target)).toBe(1);
        const copied = target.head.querySelectorAll(`style[${FEED_STYLE_ATTR}]`);
        expect(copied).toHaveLength(1);
        expect(copied[0].getAttribute(FEED_STYLE_ATTR)).toBe("css-chip");
        expect(copied[0].textContent).toBe(".css-chip{color:green}");
        // The original page styles are untouched (only an addition).
        expect(target.head.querySelectorAll("style[data-emotion]")).toHaveLength(1);
        // A second page with the same parts copies nothing more.
        expect(adoptMissingStyles(fetched, target)).toBe(0);
    });

    it("a style tag naming at least one unknown style is copied", () => {
        const target = parse('<head><style data-emotion="mui a">x</style></head>');
        expect(adoptMissingStyles(parse('<style data-emotion="mui a b">y</style>'), target)).toBe(1);
    });

    it("a style without attribute value is skipped", () => {
        const fetched = parse("<style data-emotion>z</style>");
        expect(adoptMissingStyles(fetched, parse("<head></head>"))).toBe(0);
    });

    it("knows the styles of an already copied tag with an empty name list", () => {
        const target = parse(`<head><style ${FEED_STYLE_ATTR}="">x</style></head>`);
        expect(adoptMissingStyles(parse('<style data-emotion="mui c">y</style>'), target)).toBe(1);
    });
});

describe("navigateTo", () => {
    it("navigates the window (a hash here: jsdom implements no other navigation)", () => {
        navigateTo("#page-2");
        expect(window.location.hash).toBe("#page-2");
    });
});
