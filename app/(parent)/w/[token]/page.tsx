import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { WhileYouWaitApp } from "@/components/parent/while-you-wait-app";
import { audioManifest } from "@/lib/audio/manifest";
import { coaching } from "@/lib/content/load";
import { isDemoMode } from "@/lib/dates";
import { PARENT_LOCALES, PARENT_LOCALE_COOKIE, isParentLocale, pickFromAcceptLanguage, type ParentLocale } from "@/lib/locales";
import { loadMessages } from "@/lib/messages";

export const dynamic = "force-dynamic";

/**
 * The cards are generic (no child data), so the token is only a link identifier and is not
 * stored anywhere; it scopes the local "done today" ticks.
 */
export default async function WhileYouWaitPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ lang?: string }> }) {
  const [{ token }, { lang }] = await Promise.all([params, searchParams]);
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) notFound();
  const cookie = (await cookies()).get(PARENT_LOCALE_COOKIE)?.value;
  const initialLocale: ParentLocale = isParentLocale(lang)
    ? lang
    : isParentLocale(cookie)
      ? cookie
      : (pickFromAcceptLanguage((await headers()).get("accept-language")) ?? "de");
  const bundles = {} as Record<ParentLocale, { messages: Record<string, unknown>; unverified: boolean }>;
  for (const l of PARENT_LOCALES) {
    const { messages, status } = loadMessages(l);
    bundles[l] = { messages: { coaching: messages.coaching }, unverified: status.unverified.some((k) => k.startsWith("coaching.")) };
  }
  return (
    <WhileYouWaitApp
      token={token}
      initialLocale={initialLocale}
      bundles={bundles}
      audioFiles={PARENT_LOCALES.flatMap((l) => audioManifest(l))}
      weeks={coaching.weeks.map((w) => w.id)}
      demoMode={isDemoMode()}
    />
  );
}
