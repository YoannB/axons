import { BuiltWithGrid } from "@/components/content/BuiltWithGrid";
import { Button } from "@/components/ui";
import { BUILT_WITH, PROJECT_TYPES } from "@/constants/built-with";
import { getPathname } from "@/i18n/routing";
import { AXONS_URL } from "@/lib/axons";
import { pageMetadata } from "@/lib/seo";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

// The sites built from this one (constants/built-with.ts; docs/architecture.md → Built-with page).
// An empty list switches the page off: a real 404.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
    if (!BUILT_WITH.length) notFound();
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "pages.builtWith" });
    return pageMetadata({ title: t("title"), description: t("description"), href: "/built-with", locale });
}

export default async function BuiltWithPage({ params }: { params: Promise<{ locale: string }> }) {
    if (!BUILT_WITH.length) notFound();
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "pages.builtWith" });
    const tc = await getTranslations({ locale, namespace: "common" });
    return (
        <div className="built-with container">
            <header className="built-with__head">
                <h1 className="built-with__title">
                    {t("headingLead")} <span className="built-with__title-accent">{t("headingAccent")}</span>
                </h1>
                <p className="built-with__intro">{t("intro")}</p>
            </header>
            <BuiltWithGrid
                sites={BUILT_WITH.map((site) => ({
                    ...site,
                    href: site.self ? getPathname({ locale, href: "/" }) : site.url,
                    description: t(`sites.${site.id}`),
                    codedByLabel: t(`codedBy.${site.codedBy.runs}`, { model: site.codedBy.model }),
                }))}
                types={PROJECT_TYPES.map((id) => ({ id, label: t(`types.${id}`) }))}
                labels={{
                    filters: t("filtersLabel"),
                    all: t("all"),
                    empty: t("empty"),
                    newTab: tc("newTab"),
                }}
            />
            <section className="built-with__next">
                <h2>{t("nextTitle")}</h2>
                <Button size="lg" href={`${AXONS_URL}#create-a-site-from-axons`} external>
                    {t("nextCta")}
                </Button>
            </section>
        </div>
    );
}
