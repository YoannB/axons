// "Built with" page (/built-with, docs/architecture.md → Built-with page): the sites it shows and
// their filters. Plain values, no import (constants/site.ts, so next.config.ts, reads this file).
//
// Adding a site = one entry here, its sentence in every messages/<locale>.json
// (`pages.builtWith.sites.<id>`) and one 1440x900 WebP screenshot (public/built-with/).
// An empty BUILT_WITH switches the page off: 404, no nav entry, no hero button, no sitemap entry.

/** Filters, in display order (labels: messages `pages.builtWith.types.<id>`). Axons: the hero's 4 words. */
export const PROJECT_TYPES = ["ai-agents", "seo-sites", "next-apps", "openrouter-demos"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

/** The AI that wrote the site's code, shown on its card (messages `pages.builtWith.codedBy.<runs>`). */
export interface CodedBy {
    readonly model: string;
    /** "local" = a model running on the author's own machine: its mention stands out on the card. */
    readonly runs: "cloud" | "local";
    /** Page telling how the site was made, once published. Absent = plain text. */
    readonly href?: `https://${string}`;
}

export interface BuiltWithSite {
    /** Key of its sentence in the messages. */
    readonly id: string;
    readonly name: string;
    readonly url: `https://${string}`;
    /** This very site: its card opens the home of the current locale, in the same tab. */
    readonly self?: true;
    /** At least one; the first ones are the most telling. */
    readonly types: readonly ProjectType[];
    /** Root-relative 16:10 screenshot under public/. */
    readonly image: string;
    /** The site's own colour (hex): its branch of the light line, its card's border and glow. */
    readonly accent: `#${string}`;
    readonly codedBy: CodedBy;
}

/** Target of the button under the grid ("your project"): the contact page, per locale when it has one. */
export const CONTACT_URLS: {
    readonly default: `https://${string}`;
    readonly [locale: string]: `https://${string}` | undefined;
} = {
    default: "https://ezjsdev.netlify.app/contact",
    en: "https://ezjsdev.netlify.app/en/contact",
    es: "https://ezjsdev.netlify.app/es/contacto",
    de: "https://ezjsdev.netlify.app/de/kontakt",
    it: "https://ezjsdev.netlify.app/it/contatti",
    pt: "https://ezjsdev.netlify.app/pt/contacto",
};

export const BUILT_WITH: readonly BuiltWithSite[] = [
    {
        id: "axons",
        name: "Axons",
        url: "https://axons-preview.netlify.app/",
        self: true,
        types: ["next-apps", "openrouter-demos"],
        image: "/built-with/axons.webp",
        accent: "#22d3ee",
        codedBy: { model: "Claude Opus", runs: "cloud" },
    },
    {
        id: "ezjsdev",
        name: "ezjsdev",
        url: "https://ezjsdev.netlify.app/",
        types: ["seo-sites"],
        image: "/built-with/ezjsdev.webp",
        accent: "#1e96ff",
        codedBy: { model: "Claude Opus", runs: "cloud" },
    },
    {
        id: "gwivv-cs2",
        name: "Gwivv CS2",
        url: "https://gwivv-cs2.netlify.app/",
        types: ["next-apps"],
        image: "/built-with/gwivv-cs2.webp",
        accent: "#ff7a1a",
        codedBy: { model: "Claude Opus", runs: "cloud" },
    },
    {
        id: "correctai",
        name: "CorrectAI",
        url: "https://correctai-preview.netlify.app/",
        types: ["ai-agents", "openrouter-demos"],
        image: "/built-with/correctai.webp",
        accent: "#8b5cf6",
        codedBy: { model: "Claude Opus", runs: "cloud" },
    },
    {
        id: "atelier-chene-fil",
        name: "Atelier Chêne & Fil",
        url: "https://atelier-chene-fil-qwen4.netlify.app/",
        types: ["seo-sites"],
        image: "/built-with/atelier-chene-fil.webp",
        accent: "#c08a4b",
        codedBy: { model: "Qwen 4 (35B)", runs: "local" },
    },
];
