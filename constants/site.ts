import { LOCALES as SERVED_LOCALES } from "../i18n/locales";
import {
    findCollection,
    hiddenHrefs,
    validateCollections,
    type CollectionConfig,
    type CollectionDefaults,
} from "../lib/articles/collections";
import { DEFAULT_PAGE_SIZE, validatePageSize } from "../lib/articles/pagination";
import { resolveRules, validateRules, type ResolvedRules } from "../lib/articles/status";
import {
    collectionHasComments,
    commentsActive,
    resolveComments,
    validateCommentsSwitch,
    type SiteComments,
} from "../lib/comments";
import { resolveTimeZone } from "../lib/day";
import {
    isAdsEnabled,
    isAiEnabled,
    isConsentRequired,
    parseSiteVerification,
    validatePageWidth,
    validateSiteBackground,
    type PageWidth,
    type SiteBackground,
} from "../lib/flags";
import { buildOgPages } from "../lib/og/model";
import { normalizeSiteUrl } from "../lib/site-url";
import { validateSplash, type SplashConfig } from "../lib/splash";
import type { SiteModule, UpdateNoticeMode } from "../lib/update-check";
import { BUILT_WITH } from "./built-with";

// Relative imports only (never `@/`): next.config.ts imports this file, and the config loader
// does not resolve `@/` aliases in the files it imports.
//
// The site's identity and configuration, as plain values. The copy lives in
// messages/<locale>.json, the colour tokens in styles/tokens.css, the favicon in app/icon.svg and
// the logo drawing in components/ui/Logo.tsx.

export const SITE_NAME = "Axons";
/** Root metadata fallbacks (pages set their own localized title/description). */
export const DEFAULT_TITLE = "Axons - Next.js AI/SEO boilerplate";
export const DEFAULT_DESCRIPTION = "Next.js 16 boilerplate for SEO and AI (OpenRouter), deployable on Netlify.";
export const GITHUB_URL = "https://github.com/YoannB/axons";
// Never ends with "/" (lib/site-url.ts): consumers append paths to it.
export const SITE_URL: string = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
export const AI_DAILY_LIMIT = Number(process.env.NEXT_PUBLIC_AI_DAILY_LIMIT ?? 0) || 0;
// AI feature switch. NEXT_PUBLIC_AI_ENABLED is computed by next.config.ts at build time from the
// presence of OPENROUTER_API_KEY (only the boolean reaches the client, never the key). No key or a
// daily limit of 0 => every AI surface (buttons, counter, notices, dev reset) is hidden.
export const AI_ENABLED = isAiEnabled(process.env.NEXT_PUBLIC_AI_ENABLED, AI_DAILY_LIMIT);
// Time zone of the AI "day" (client counter and server quota keys): empty => UTC.
export const AI_QUOTA_TZ = resolveTimeZone(process.env.NEXT_PUBLIC_AI_QUOTA_TZ);
// Advertising layout (docs/seo-layout.md → Ads): true = the site is designed for ads (ad rails
// and slots, placeholders in development, reserved width in production); false (default) = a
// wide site with no rail, no slot and no reserved space anywhere.
export const ADVERTISING_LAYOUT: boolean = process.env.NEXT_PUBLIC_ADVERTISING_LAYOUT === "true";
// Ad network client id; may arrive after go-live. Only meaningful with ADVERTISING_LAYOUT.
export const ADVERTISING_CLIENT_ID: string = process.env.NEXT_PUBLIC_ADVERTISING_CLIENT_ID ?? "";
// Ads declared (cookie banner purpose, legal pages) only with the layout AND a client id.
export const ADS_ENABLED = isAdsEnabled(ADVERTISING_LAYOUT, ADVERTISING_CLIENT_ID);
// Content width without the advertising layout (a design choice, not an env variable; no effect
// when ADVERTISING_LAYOUT is true): "default" = the rails layout's center column (~912px),
// centered, with no rail; "wide" = the full 1280px container with the centered wide home.
export const PAGE_WIDTH: PageWidth = validatePageWidth("default");
// Fixed site background of the wide page mode (docs/seo-layout.md → Site background): images under
// public/ (e.g. public/backgrounds/), one per screen shape, only the matching one is downloaded.
// Example: { default: "/backgrounds/site-16x10.webp", wide: "/backgrounds/site-16x9.webp",
// portrait: "/backgrounds/site-portrait.webp", portraitPosition: "center bottom" }.
// null (Axons) = no background. Needs PAGE_WIDTH "wide" (any other value fails the build); ignored
// with ADVERTISING_LAYOUT, like PAGE_WIDTH (components/layout/SiteBackground.tsx decides).
export const SITE_BACKGROUND: SiteBackground | null = validateSiteBackground(null, PAGE_WIDTH);
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "";
// Google Search Console verification token (server-only, not a secret): the `content` value of the
// <meta name="google-site-verification"> tag. Empty => no tag (docs/articles.md → Search Console
// verification). Only the root layout metadata reads it.
export const GOOGLE_SITE_VERIFICATION: string = parseSiteVerification(process.env.GOOGLE_SITE_VERIFICATION);

// Site chrome switches. A one-page tool can drop the header nav (the footer and the HTML sitemap
// still list every page) and the GitHub links.
export const HEADER_NAV_ENABLED: boolean = true;
export const GITHUB_LINK_ENABLED: boolean = true;
// Versions (docs/architecture.md → Versions). SITE_VERSION = this site's package.json `version`,
// inlined by next.config.ts (empty outside Next: unit tests, Storybook).
export const SITE_VERSION: string = process.env.NEXT_PUBLIC_SITE_VERSION ?? "";
export interface SiteVersionDisplay {
    readonly enabled: boolean;
    /** Where the version links to; null = plain text. */
    readonly href: string | null;
}
/** Discreet site version in the footer. Axons links it to the GitHub release of the tag. */
export const SITE_VERSION_DISPLAY: SiteVersionDisplay = {
    enabled: true,
    href: `${GITHUB_URL}/releases/tag/v${SITE_VERSION}`,
};
/** "Made with Axons" credit in the footer: a link to the Axons repository, without its version. */
export const MADE_WITH_AXONS: boolean = false;
// Notice shown in a tab left open when another deploy is published (docs/architecture.md → Update
// notice). "off" = no check; "banner" = a bar that cannot be closed and never blocks; "blocking" = a
// dialog the visitor must click, except during a game, unsaved input or an AI call.
export const UPDATE_NOTICE: UpdateNoticeMode = "banner";
// Standalone modules with their own version, e.g. { id: "my-game", version: GAME_VERSION, notesHref:
// "/game/notes" }: the notice then names the new version (messages `update.modules.<id>`).
export const MODULES: readonly SiteModule[] = [];
/** Brand word: SITE_NAME[0..BRAND_ACCENT_FROM) plain, the rest accented. */
export const BRAND_ACCENT_FROM: number = 1;

/** MUI colours of one theme mode (hex): primary/secondary main and the text drawn on the primary. */
export interface PaletteMode {
    readonly primary: string;
    readonly secondary: string;
    readonly contrastText: string;
}
// MUI palette per mode (buttons, chips, focus rings…), read by components/ui/material/theme.ts.
// The CSS tokens (--accent-1, --bg-0, --btn-fg…) live in styles/tokens.css: keep both in step.
export const PALETTE: { readonly dark: PaletteMode; readonly light: PaletteMode } = {
    dark: { primary: "#7c5cff", secondary: "#22d3ee", contrastText: "#fff" },
    light: { primary: "#7c5cff", secondary: "#22d3ee", contrastText: "#fff" },
};

/**
 * The pre-hydration splash (`#app-splash`, rendered by app/layout.tsx; docs/seo-layout.md →
 * Pre-hydration splash). It shows only when JavaScript runs and leaves on hydration.
 * `enabled: false` = no splash. `logo` = the logo (class `.splash-logo`, animated by CSS) above the
 * bar; `bar` = the animated progress bar. `maxMs` = safety net: it fades out after that delay even
 * if hydration has not happened (slow JS). 3000: lets a logo animation finish (the breath cycle is
 * 2.6 s; derived sites draw theirs) and rarely cuts a normal mobile hydration short.
 */
export const SPLASH: SplashConfig = validateSplash({ enabled: true, logo: false, bar: true, maxMs: 3000 });

export type LocaleCode = "fr" | "en" | "es" | "de" | "it" | "pt";
export interface LocaleMeta {
    code: LocaleCode;
    native: string;
    flag: string;
    active: boolean;
}

// Display metadata of every supported locale. `active` = served on this site (NEXT_PUBLIC_LOCALES,
// single source in i18n/locales.ts): the language switcher lists active locales only.
const LOCALE_META: Omit<LocaleMeta, "active">[] = [
    { code: "fr", native: "Français", flag: "🇫🇷" },
    { code: "en", native: "English", flag: "🇬🇧" },
    { code: "es", native: "Español", flag: "🇪🇸" },
    { code: "de", native: "Deutsch", flag: "🇩🇪" },
    { code: "it", native: "Italiano", flag: "🇮🇹" },
    { code: "pt", native: "Português", flag: "🇵🇹" },
];
export const LOCALES: LocaleMeta[] = LOCALE_META.map((l) => ({
    ...l,
    active: (SERVED_LOCALES as readonly string[]).includes(l.code),
}));

// Markdown articles section (listing, article pages, home "latest articles" block, nav entry and
// sitemap entries). false => every article surface disappears and /articles answers 404; the
// files in content/articles/ stay in the repo but are not published. See docs/articles.md.
export const ARTICLES_ENABLED: boolean = true;

// Markdown collections: the articles (the default collection, switched by ARTICLES_ENABLED), then
// any other one, e.g. { id: "reminders", enabled: true, href: "/reminders", itemHref:
// "/reminders/[slug]", namespace: "pages.reminders", schemaType: "TechArticle" } + content/reminders/
// + both routes in i18n/pathnames.ts + two page files (docs/articles.md → Collections).
export const ARTICLES_COLLECTION = {
    id: "articles",
    enabled: ARTICLES_ENABLED,
    href: "/articles",
    itemHref: "/articles/[slug]",
    pageHref: "/articles/page/[n]",
    namespace: "pages.articles",
    schemaType: "BlogPosting",
} as const satisfies CollectionConfig;
export const COLLECTIONS = validateCollections([ARTICLES_COLLECTION]);
export type Collection = (typeof COLLECTIONS)[number];
export const getCollection = (id: string): Collection => findCollection(COLLECTIONS, id);
// "New" / "Archive" badge rules and comments switch of every collection; a collection's own value
// wins. e.g. { newForDays: 90, archiveBefore: "2018-01-01" }. No rule => no badge
// (docs/articles.md → New and archive badges). `comments: true` shows comments under the
// non-archived entries, active only with a Disqus shortname (see COMMENTS below). `pageSize`: entries
// per listing page of the collections that declare a `pageHref` (docs/articles.md → Pagination).
export const COLLECTION_DEFAULTS: CollectionDefaults = { comments: true, pageSize: DEFAULT_PAGE_SIZE };
validateRules(COLLECTION_DEFAULTS, "COLLECTION_DEFAULTS");
validatePageSize(COLLECTION_DEFAULTS.pageSize, "COLLECTION_DEFAULTS");
validateCommentsSwitch(COLLECTION_DEFAULTS, "COLLECTION_DEFAULTS");
/** Badge rules of a collection: its own newForDays / archiveBefore, else the site defaults. */
export const collectionRules = (collection: CollectionConfig): ResolvedRules =>
    resolveRules(collection, COLLECTION_DEFAULTS);
/** Entries per listing page of a collection: its own pageSize, else the site default. */
export const collectionPageSize = (collection: CollectionConfig): number =>
    collection.pageSize ?? COLLECTION_DEFAULTS.pageSize ?? DEFAULT_PAGE_SIZE;
/** The "Built with" page is on when it has a site to show (constants/built-with.ts). */
export const BUILT_WITH_ENABLED: boolean = BUILT_WITH.length > 0;
/** Routes of the disabled collections and pages (nav and sitemap.xml skip them). */
export const HIDDEN_HREFS: readonly string[] = [
    ...hiddenHrefs(COLLECTIONS),
    ...(BUILT_WITH_ENABLED ? [] : ["/built-with"]),
];
export const ENABLED_COLLECTIONS = COLLECTIONS.filter((c) => c.enabled);

// Footer + HTML sitemap: every entry, in this order (labels: messages `nav.<id>`). A disabled
// collection or page drops its entry. Header: HEADER_NAV (an entry with `header: false` stays out of it,
// keeping the header short).
interface NavEntry {
    readonly href: string;
    readonly key: string;
    readonly header?: boolean;
}
const ALL_NAV = [
    { href: "/", key: "nav.home" },
    { href: "/built-with", key: "nav.builtWith" },
    { href: "/articles", key: "nav.articles" },
    { href: "/sitemap", key: "nav.sitemap" },
    { href: "/legal", key: "nav.legal", header: false },
    { href: "/privacy", key: "nav.privacy", header: false },
    { href: "/cookies", key: "nav.cookies", header: false },
] as const satisfies readonly NavEntry[];
export const NAV: readonly (NavEntry & (typeof ALL_NAV)[number])[] = ALL_NAV.filter(
    (n) => !HIDDEN_HREFS.includes(n.href),
);
export const HEADER_NAV = NAV.filter((n) => n.header !== false);

// Comments under collection entries (docs/articles.md → Comments). The shortname:
// NEXT_PUBLIC_DISQUS_SHORTNAME (inlined at build) wins over COMMENTS_PROVIDER.shortname; none =>
// off (COMMENTS null). COMMENTS_ENABLED = at least one enabled collection shows them (next.config.ts
// then widens the CSP to Disqus).
const COMMENTS_PROVIDER: SiteComments = { provider: "disqus" };
export const COMMENTS = resolveComments(COMMENTS_PROVIDER, process.env.NEXT_PUBLIC_DISQUS_SHORTNAME);
export const COMMENTS_ENABLED: boolean = commentsActive(COMMENTS, COLLECTIONS, COLLECTION_DEFAULTS);
/** Does this collection show comments under its non-archived entries? */
export const collectionComments = (collection: CollectionConfig): boolean =>
    collectionHasComments(COMMENTS, collection, COLLECTION_DEFAULTS);
// The cookie banner exists only when a tracker that needs consent is configured (CNIL: no
// banner theatre when the site sets no such tracker; functional storage needs none).
export const CONSENT_REQUIRED = isConsentRequired({
    gtmId: GTM_ID,
    adsEnabled: ADS_ENABLED,
    commentsEnabled: COMMENTS_ENABLED,
});

// Pages with their own social image (logical href → messages namespace with title + description
// or intro), then the enabled collection listings. Entries of enabled collections are automatic;
// any other page shares the home image (lib/seo.ts, docs/seo-layout.md → Social images).
export const OG_PAGES: Readonly<Record<string, string>> = buildOgPages(
    {
        "/": "meta.home",
        ...(BUILT_WITH_ENABLED ? { "/built-with": "pages.builtWith" } : {}),
        "/sitemap": "pages.sitemap",
        "/legal": "pages.legal",
        "/privacy": "pages.privacy",
        "/cookies": "pages.cookies",
    },
    Object.fromEntries(ENABLED_COLLECTIONS.map((c) => [c.href, c.namespace])),
);

export interface SeoResource {
    id: string;
    kind: "video" | "article";
    url: string;
    videoId?: string;
    short?: boolean;
    mark: string;
    titleKey: string;
    summaryKey: string;
    sourceKey: string;
    durationKey: string;
}
export const SEO_RESOURCES: readonly SeoResource[] = [
    {
        id: "yt",
        kind: "video",
        url: "https://www.youtube.com/watch?v=jzdTBDmCAKE",
        videoId: "jzdTBDmCAKE",
        short: false,
        mark: "YT",
        titleKey: "seo.a1.title",
        summaryKey: "seo.a1.summary",
        sourceKey: "seo.a1.source",
        durationKey: "seo.a1.duration",
    },
    {
        id: "oc",
        kind: "article",
        url: "https://openclassrooms.com/fr/courses/8710351-creez-une-application-react-avec-next-js/8856186-demarrez-un-projet-next-js",
        mark: "OC",
        titleKey: "seo.a2.title",
        summaryKey: "seo.a2.summary",
        sourceKey: "seo.a2.source",
        durationKey: "seo.a2.duration",
    },
    {
        id: "ti",
        kind: "article",
        url: "https://tech-insider.org/fr/nextjs-16-tutoriel-app-full-stack-13-etapes-2026/",
        mark: "TI",
        titleKey: "seo.a3.title",
        summaryKey: "seo.a3.summary",
        sourceKey: "seo.a3.source",
        durationKey: "seo.a3.duration",
    },
];
/** Hero video of the SEO block; "" (with no SEO_RESOURCES either) removes the whole block. */
export const HERO_VIDEO_ID: string = "jzdTBDmCAKE";

// Two symmetric 160x600 rails leave ~912px of content on a 1280 container. 300px rails
// would take 600px from the content and squeeze the hero and the feature strip.
export const AD_SIZES = {
    verticalRight: { w: 160, h: 600 },
    verticalLeft: { w: 160, h: 600 },
    horizontal: { w: 728, h: 90 },
} as const;
