import { AdSlot, Container } from "@/components/ui";
import { AD_FREE, AD_SIZES } from "@/constants/site";
import type { ReactNode } from "react";

// Page wrapper: left ad rail (160x600) + content (<=1280px) + right ad rail (160x600).
// AdSlot is a Client Component; only primitives are passed here (w, h, label),
// so it is serializable. In production, AdSlot renders null until real tags exist.
// AD_FREE (build-inlined, so server and client agree) drops the rails and their reserved width:
// the content is the single .container. Derived sites remove the rails this way, never by
// bypassing PageShell in their pages (docs/seo-layout.md → Container & rails discipline).
export function PageShell({ children }: { children: ReactNode }) {
    if (AD_FREE) return <Container>{children}</Container>;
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
