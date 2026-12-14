import { AdSlot, Container } from "@/components/ui";
import { AD_SIZES, ADVERTISING_LAYOUT } from "@/constants/site";
import type { ReactNode } from "react";

// Page wrapper: left ad rail (160x600) + content (<=1280px) + right ad rail (160x600).
// AdSlot is a Client Component; only primitives are passed here (w, h, label),
// so it is serializable. In production, AdSlot renders null until real tags exist.
// Without ADVERTISING_LAYOUT (build-inlined, so server and client agree) there are no rails and no
// reserved width: the content is the single .container (wide site). Derived sites choose this
// with the env variable, never by bypassing PageShell in their pages (docs/seo-layout.md →
// Container & rails discipline). The page-shell--wide class scopes the wide-only CSS fixes
// (centered hero, centered grid items, reading measure): the ads layout is untouched.
export function PageShell({ children }: { children: ReactNode }) {
    if (!ADVERTISING_LAYOUT) return <Container className="page-shell--wide">{children}</Container>;
    const { verticalLeft: vl, verticalRight: vr } = AD_SIZES;
    return (
        <div className="page-shell">
            <aside className="page-shell__rail page-shell__rail--left">
                <AdSlot w={vl.w} h={vl.h} label="rail-left" />
            </aside>
            <Container>{children}</Container>
            <aside className="page-shell__rail page-shell__rail--right">
                <AdSlot w={vr.w} h={vr.h} label="rail-right" />
            </aside>
        </div>
    );
}
