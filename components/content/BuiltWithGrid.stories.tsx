// components/content/BuiltWithGrid.stories.tsx
import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, within } from "storybook/test";
import { BuiltWithGrid, type BuiltWithCard } from "./BuiltWithGrid";

const site = (id: string, name: string, types: string[], accent: `#${string}`): BuiltWithCard => ({
    id,
    name,
    url: `https://${id}.example.com/`,
    href: `https://${id}.example.com/`,
    types,
    image: "/storybook-assets/story-cover.svg",
    accent,
    description: "One sentence telling what the site is.",
    codedBy: { model: "Some Model", runs: "cloud" },
    codedByLabel: "Coded with Some Model",
});

const SITES: BuiltWithCard[] = [
    site("blue", "Blue site", ["seo"], "#1e96ff"),
    site("orange", "Orange site", ["apps"], "#ff7a1a"),
    site("violet", "Violet site", ["agents", "apps"], "#8b5cf6"),
    {
        ...site("oak", "Oak site", ["seo"], "#c08a4b"),
        codedBy: { model: "Small Model", runs: "local" },
        codedByLabel: "Coded by Small Model, running locally",
    },
];

const meta = {
    title: "Content/BuiltWithGrid",
    component: BuiltWithGrid,
    // The page's own frame: it holds the line's variables.
    decorators: [
        (Story) => (
            <div className="built-with container">
                <Story />
            </div>
        ),
    ],
    args: {
        sites: SITES,
        types: [
            { id: "agents", label: "AI agents" },
            { id: "seo", label: "SEO sites" },
            { id: "apps", label: "Next.js apps" },
            { id: "demos", label: "OpenRouter demos" },
        ],
        labels: {
            filters: "Filter by project type",
            all: "All",
            empty: "No site of this type yet.",
            newTab: "(new tab)",
        },
    },
} satisfies Meta<typeof BuiltWithGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

const pick =
    (name: string) =>
    async ({ canvasElement }: { canvasElement: HTMLElement }) => {
        await userEvent.click(within(canvasElement).getByRole("button", { name }));
    };

export const Default: Story = {};
/** The first card, alone on its row, is centred on the line. */
export const OddCount: Story = { args: { sites: [site("green", "Green site", ["apps"], "#27d39a"), ...SITES] } };
/** The AI mention links to an article: its own target, above the card's stretched link. */
export const CodedByLink: Story = {
    args: {
        sites: SITES.map((s) => ({ ...s, codedBy: { ...s.codedBy, href: "https://example.com/how-it-was-made" } })),
    },
    play: async ({ canvasElement }) => {
        const link = canvasElement.querySelector<HTMLElement>(".built-with__coded a")!;
        const box = link.getBoundingClientRect();
        await expect(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)).toBe(link);
        link.focus();
        await expect(link).toHaveFocus();
    },
};
export const OneMatch: Story = { play: pick("AI agents (1)") };
export const NoMatch: Story = { play: pick("OpenRouter demos (0)") };
/** Keyboard focus lights the card in its own colour, like the hover. */
export const FocusedCard: Story = {
    play: async ({ canvasElement }) => {
        within(canvasElement).getByRole("button", { name: "OpenRouter demos (0)" }).focus();
        await userEvent.tab();
    },
};
export const Mobile: Story = { globals: { viewport: { value: "mobile1" } } };
