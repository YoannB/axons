// Pure feature switches derived from configuration (no process.env read here: constants/site.ts
// passes the inlined values, so every branch is unit-testable).

/**
 * The AI layer is on when the build saw an OpenRouter key (`flag === "true"`, computed by
 * next.config.ts) and the daily limit is positive. Anything else hides every AI surface.
 */
export function isAiEnabled(flag: string | undefined, dailyLimit: number): boolean {
    return flag === "true" && dailyLimit > 0;
}

/**
 * Ads are on only on a site designed for them (advertising layout) that also has an ad network
 * client id: a tracker that does not run is never declared (cookie banner, legal pages).
 */
export function isAdsEnabled(advertisingLayout: boolean, advertisingClientId: string | undefined): boolean {
    return advertisingLayout && (advertisingClientId ?? "").trim() !== "";
}

/**
 * A consent banner is needed only when a tracker that requires consent is configured: GTM, ads,
 * or a third-party comment service (Disqus places its own cookies).
 */
export function isConsentRequired(cfg: { gtmId: string; adsEnabled: boolean; commentsEnabled?: boolean }): boolean {
    return cfg.gtmId.trim() !== "" || cfg.adsEnabled || cfg.commentsEnabled === true;
}

/** Content width of a site without the advertising layout (docs/seo-layout.md → Container & rails). */
export const PAGE_WIDTHS = ["default", "wide"] as const;
export type PageWidth = (typeof PAGE_WIDTHS)[number];

/** Returns `value` as a PageWidth, or throws (fail-fast at build) when it is not one. */
export function validatePageWidth(value: unknown): PageWidth {
    if ((PAGE_WIDTHS as readonly unknown[]).includes(value)) return value as PageWidth;
    throw new Error(`Invalid PAGE_WIDTH: expected one of ${PAGE_WIDTHS.join(", ")} (got ${String(value)}).`);
}
