"use client";
import { Icon } from "@/components/ui/Icon";
import { Tabs } from "@/components/ui/Tabs";
import type { BuiltWithSite } from "@/constants/built-with";
import Image from "next/image";
import { useState, type CSSProperties } from "react";

export interface BuiltWithCard extends Omit<BuiltWithSite, "types"> {
    readonly types: readonly string[];
    /** One sentence, already translated by the server. */
    readonly description: string;
}

export interface BuiltWithGridProps {
    sites: readonly BuiltWithCard[];
    /** Every filter, in order: one without any site stays, with a count of 0. */
    types: readonly { id: string; label: string }[];
    /** Already translated by the server. */
    labels: { filters: string; all: string; empty: string; newTab: string };
}

// Not a type id (those are kebab-case).
const ALL = "*";
// The first row is above the fold on desktop: not lazy-loaded.
const EAGER_CARDS = 2;

// Filterable grid of site cards (docs/architecture.md → Built-with page). The filters are client
// state, not URLs. Without JS every card shows and the filters are hidden (built-with.css). The
// light line and its branches are CSS pseudo-elements, one branch per rendered card: they follow the
// filter by themselves and assistive tech never meets them.
export function BuiltWithGrid({ sites, types, labels }: BuiltWithGridProps) {
    const [filter, setFilter] = useState(ALL);
    const shown = filter === ALL ? sites : sites.filter((s) => s.types.includes(filter));
    const typeLabel = new Map(types.map((type) => [type.id, type.label]));
    const items = [
        { id: ALL, label: `${labels.all} (${sites.length})` },
        ...types.map(({ id, label }) => ({
            id,
            label: `${label} (${sites.filter((s) => s.types.includes(id)).length})`,
        })),
    ];

    return (
        <div className="built-with__body">
            <Tabs
                className="built-with__filters"
                items={items}
                activeId={filter}
                ariaLabel={labels.filters}
                onSelect={setFilter}
            />
            {shown.length ? (
                <ul className="built-with__grid">
                    {shown.map((site) => (
                        <li
                            key={site.id}
                            className="built-with__item"
                            style={{ "--site-accent": site.accent } as CSSProperties}
                        >
                            <article className="built-with__card">
                                <Image
                                    src={site.image}
                                    alt=""
                                    width={1440}
                                    height={900}
                                    sizes="(min-width: 1280px) 552px, (min-width: 901px) 44vw, 92vw"
                                    loading={sites.indexOf(site) < EAGER_CARDS ? "eager" : "lazy"}
                                    className="built-with__shot"
                                />
                                <h2 className="built-with__name">
                                    {/* The link covers the whole card (::after). */}
                                    <a href={site.url} target="_blank" rel="noopener noreferrer">
                                        {site.name}
                                        <span className="sr-only"> {labels.newTab}</span>
                                    </a>
                                </h2>
                                <p className="built-with__desc">{site.description}</p>
                                <div className="built-with__meta">
                                    <ul className="built-with__types">
                                        {site.types.map((id) => (
                                            <li key={id}>{typeLabel.get(id)}</li>
                                        ))}
                                    </ul>
                                    <span className="built-with__domain">
                                        <Icon name="link" size={15} />
                                        {new URL(site.url).host}
                                    </span>
                                </div>
                            </article>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="built-with__empty">{labels.empty}</p>
            )}
        </div>
    );
}
