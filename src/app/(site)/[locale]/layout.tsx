import type { Metadata } from "next";
import { Suspense } from "react";
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale, routing } from "@/i18n/routing";
import { Header } from "@/components/site/layout/header";
import { Footer } from "@/components/site/layout/footer";
import { Providers } from "@/components/site/providers";
import { SiteToast } from "@/components/site/ui/site-toast";
import { getSettings } from "@/lib/site/cms";
import { localized } from "@/lib/site/utils";
import "@/styles/site.css";

/*
 * Root layout of the public website. It is separate from the (system) root layout,
 * so the website's stylesheet never mixes with the private system's styles.
 */

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans-en",
  display: "swap",
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-ar",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "SAAD International Projects W.L.L.",
    template: "%s | SAAD International",
  },
  description: "SAAD International Projects manages, builds and fits out homes and commercial spaces across Qatar.",
  icons: { icon: "/favicon.png" },
};

/** Rendered per request (as before the merge): the header reads the current path. */
export const instant = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  // Only the website's own text goes to the browser
  const all = await getMessages();
  const messages = { site: all.site };
  const settings = await getSettings();

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body className={`${sans.variable} ${arabic.variable} antialiased`}>
        <Providers>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <SiteToast />
            <Header hours={localized(settings.hours, locale)} companyName={localized(settings.companyName, locale)} />
            <main>
              <Suspense>{children}</Suspense>
            </main>
            <Footer settings={settings} locale={locale} />
          </NextIntlClientProvider>
        </Providers>
      </body>
    </html>
  );
}
