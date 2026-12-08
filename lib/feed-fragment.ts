// What the "load more" control of a paginated listing takes from the NEXT page's own HTML
// (components/content/FeedPager.tsx, docs/articles.md → Pagination). Only DOM APIs (no React, no
// next-intl): unit-tested on parsed documents. Every text read here was translated by the server.

/** On the listing's card container (ArticleFeed): its children are the cards. */
export const FEED_ITEMS_ATTR = "data-feed-items";
/** On the pager <nav>: the page number it shows. */
export const FEED_PAGE_ATTR = "data-feed-page";
/** On the pager <nav>: what a screen reader hears once this page is appended (localized). */
export const FEED_ANNOUNCE_ATTR = "data-feed-announce";
/** On the "load more" link: href of the next (older) page. */
export const FEED_NEXT_ATTR = "data-feed-next";
/** On the pager's "Page N of T" text. */
export const FEED_STATUS_ATTR = "data-feed-status";

/** Plain navigation, FeedPager's fallback when the next page cannot be appended (stubbed in tests). */
export function navigateTo(href: string): void {
    window.location.assign(href);
}

export interface FeedFragment {
    /** The cards' HTML (server-rendered, same origin). */
    html: string;
    page: number;
    status: string;
    announce: string;
    /** Next page href, null on the last page. */
    next: string | null;
}

/** The cards and pager state of a fetched listing page, or null when it is not one (e.g. the 404 page). */
export function readFeedFragment(doc: Document): FeedFragment | null {
    const items = doc.querySelector(`[${FEED_ITEMS_ATTR}]`);
    const nav = doc.querySelector(`[${FEED_PAGE_ATTR}]`);
    if (!items || !nav) return null;
    const page = Number(nav.getAttribute(FEED_PAGE_ATTR));
    if (!Number.isInteger(page) || page < 1) return null;
    return {
        html: items.innerHTML,
        page,
        status: nav.querySelector(`[${FEED_STATUS_ATTR}]`)?.textContent ?? "",
        announce: nav.getAttribute(FEED_ANNOUNCE_ATTR) ?? "",
        next: nav.querySelector(`a[${FEED_NEXT_ATTR}]`)?.getAttribute("href") ?? null,
    };
}

// Emotion (MUI) writes the styles a SERVER render used as <style data-emotion="<key> <name> <name>…">
// next to the markup. A card part absent from the current page (e.g. the Chip of a "New" badge that
// only page 2 has) has its CSS only in the fetched page: without it the appended markup would be
// unstyled. Styles already in the page are not copied again (a duplicate would be harmless anyway:
// the class names are content hashes).
const EMOTION_STYLE = "style[data-emotion]";
/** Marks the styles copied from fetched pages (their names, like data-emotion). */
export const FEED_STYLE_ATTR = "data-feed-style";

function styleNames(el: Element, attr: string): string[] {
    // Selected by this very attribute ([data-emotion] / [data-feed-style]): never null.
    const value = el.getAttribute(attr) as string;
    // data-emotion starts with the cache key ("mui"); data-feed-style holds names only.
    const names = value.split(" ").filter(Boolean);
    return attr === FEED_STYLE_ATTR ? names : names.slice(1);
}

/**
 * Appends to `target.head` a copy of every emotion style of `fetched` that names a style `target`
 * does not have yet. Only ADDS nodes (never removes or edits one). Returns how many were copied.
 */
export function adoptMissingStyles(fetched: Document, target: Document): number {
    const known = new Set<string>();
    for (const el of target.querySelectorAll(EMOTION_STYLE))
        for (const n of styleNames(el, "data-emotion")) known.add(n);
    for (const el of target.querySelectorAll(`style[${FEED_STYLE_ATTR}]`)) {
        for (const n of styleNames(el, FEED_STYLE_ATTR)) known.add(n);
    }
    let copied = 0;
    for (const el of fetched.querySelectorAll(EMOTION_STYLE)) {
        const names = styleNames(el, "data-emotion");
        if (!names.length || names.every((n) => known.has(n))) continue;
        const style = target.createElement("style");
        style.setAttribute(FEED_STYLE_ATTR, names.join(" "));
        style.textContent = el.textContent;
        target.head.appendChild(style);
        for (const n of names) known.add(n);
        copied += 1;
    }
    return copied;
}
