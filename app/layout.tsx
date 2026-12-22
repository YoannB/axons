import { AppSplash } from "@/components/ui/AppSplash";
import { InlineScript } from "@/components/ui/InlineScript";
import {
    DEFAULT_DESCRIPTION,
    DEFAULT_TITLE,
    GOOGLE_SITE_VERIFICATION,
    SITE_NAME,
    SITE_URL,
    SPLASH,
} from "@/constants/site";
import { LOCALES } from "@/i18n/locales";
import { AXONS_VERSION } from "@/lib/axons";
import { buildBootScript } from "@/lib/boot-script";
import { siteVerificationMetadata } from "@/lib/seo";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import "./globals.css";

// Real root layout: owns <html>/<body> and the boot script, an inline <script> in <head>
// (components/ui/InlineScript.tsx) that the browser runs while parsing, before the first paint and
// before any bundle (next/script beforeInteractive only runs once the Next runtime has loaded;
// docs/architecture.md → Boot-script placement). The localized lang is kept via getLocale().
export const metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: DEFAULT_TITLE,
        template: `%s | ${SITE_NAME}`,
    },
    description: DEFAULT_DESCRIPTION,
    // The Axons release the site runs (docs/architecture.md → Versions).
    generator: `Axons ${AXONS_VERSION}`,
    openGraph: { siteName: SITE_NAME, type: "website", url: SITE_URL },
    // <meta name="google-site-verification"> on every page when GOOGLE_SITE_VERIFICATION is set.
    ...siteVerificationMetadata(GOOGLE_SITE_VERIFICATION),
};

// Anti-flash boot: sets js + data-theme + has-consent + lang before hydration and arms the splash
// safety net (lib/boot-script.ts).
// The root does not receive params.locale: every served locale is recognized from the pathname
// (the list is serialized from i18n/locales.ts at build time).
const bootScript = buildBootScript(LOCALES, SPLASH);

export default async function RootLayout({ children }: { children: ReactNode }) {
    // getLocale() reads the locale resolved from the request context (set by middleware.ts / next-intl),
    // including at static build time. Fallback: 'en' (the routing defaultLocale).
    const locale = (await getLocale()) ?? "en";

    return (
        <html lang={locale} data-theme="dark" suppressHydrationWarning>
            <head>
                <InlineScript id="boot-script" html={bootScript} />
            </head>
            <body>
                {/* Pre-hydration splash: server node, shown only when JS runs (`js` class from the boot
            script), hidden (never removed) by SplashLoader on hydration, which lives under the
            providers in app/[locale]/layout.tsx (same document), or by the boot script's SPLASH.maxMs
            timer. Its content and switch: SPLASH in constants/site.ts. */}
                {SPLASH.enabled ? <AppSplash logo={SPLASH.logo} bar={SPLASH.bar} /> : null}
                {children}
            </body>
        </html>
    );
}
