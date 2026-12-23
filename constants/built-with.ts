// "Built with" page (/built-with, docs/architecture.md → Built-with page): the sites it shows and
// their filters. Plain values, no import (constants/site.ts, so next.config.ts, reads this file).
//
// Adding a site = one entry here, its sentence in every messages/<locale>.json
// (`pages.builtWith.sites.<id>`) and one 1440x900 WebP screenshot (public/built-with/).
// An empty BUILT_WITH switches the page off: 404, no nav entry, no hero button, no sitemap entry.

/** Filters, in display order (labels: messages `pages.builtWith.types.<id>`). Axons: the hero's 4 words. */
export const PROJECT_TYPES = ["ai-agents", "seo-sites", "next-apps", "openrouter-demos"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export interface BuiltWithSite {
    /** Key of its sentence in the messages. */
    readonly id: string;
    readonly name: string;
    readonly url: `https://${string}`;
    /** At least one; the first ones are the most telling. */
    readonly types: readonly ProjectType[];
    /** Root-relative 16:10 screenshot under public/. */
    readonly image: string;
    /** The site's own colour (hex): its branch of the light line, its card's border and glow. */
    readonly accent: `#${string}`;
}

export const BUILT_WITH: readonly BuiltWithSite[] = [
    {
        id: "ezjsdev",
        name: "ezjsdev",
        url: "https://ezjsdev.netlify.app/",
        types: ["seo-sites"],
        image: "/built-with/ezjsdev.webp",
        accent: "#1e96ff",
    },
    {
        id: "gwivv-cs2",
        name: "Gwivv CS2",
        url: "https://gwivv-cs2.netlify.app/",
        types: ["next-apps"],
        image: "/built-with/gwivv-cs2.webp",
        accent: "#ff7a1a",
    },
    {
        id: "correctai",
        name: "CorrectAI",
        url: "https://correctai-preview.netlify.app/",
        types: ["ai-agents", "openrouter-demos"],
        image: "/built-with/correctai.webp",
        accent: "#8b5cf6",
    },
    {
        id: "atelier-chene-fil",
        name: "Atelier Chêne & Fil",
        url: "https://atelier-chene-fil-qwen4.netlify.app/",
        types: ["seo-sites"],
        image: "/built-with/atelier-chene-fil.webp",
        accent: "#c08a4b",
    },
];
