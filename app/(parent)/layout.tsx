import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { PARENT_LOCALE_COOKIE, dirFor, isParentLocale, pickFromAcceptLanguage } from "@/lib/locales";
import "../globals.css";

export const metadata: Metadata = { title: "Echo", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#4f46e5" };

/** Separate root layout so <html dir> can be RTL for Arabic from the first byte (FR-6.3). */
export default async function ParentRootLayout({ children }: { children: React.ReactNode }) {
  const cookie = (await cookies()).get(PARENT_LOCALE_COOKIE)?.value;
  const locale = isParentLocale(cookie) ? cookie : (pickFromAcceptLanguage((await headers()).get("accept-language")) ?? "de");
  return (
    <html lang={locale} dir={dirFor(locale)}>
      <body className="min-h-dvh bg-indigo-50 text-[17px] text-slate-900 antialiased">{children}</body>
    </html>
  );
}
