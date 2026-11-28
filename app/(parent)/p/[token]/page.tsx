import { cookies } from "next/headers";
import { ParentCheckApp } from "@/components/parent/parent-check-app";
import { audioManifest } from "@/lib/audio/manifest";
import { questionnaire } from "@/lib/content/load";
import { PARENT_LOCALES, PARENT_LOCALE_COOKIE, isParentLocale, type ParentLocale } from "@/lib/locales";
import { loadMessages } from "@/lib/messages";
import { lookupToken } from "@/lib/parent-check-server";
import { isDemoMode } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function ParentCheckPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await lookupToken(token);
  const cookie = (await cookies()).get(PARENT_LOCALE_COOKIE)?.value;
  const bundles = {} as Record<ParentLocale, { messages: Record<string, unknown>; untranslated: string[]; unverified: string[] }>;
  for (const l of PARENT_LOCALES) {
    const { messages, status } = loadMessages(l);
    const flagged = (keys: string[]) => keys.filter((k) => k.startsWith("parent."));
    bundles[l] = { messages: { parent: messages.parent }, untranslated: flagged(status.untranslated), unverified: flagged(status.unverified) };
  }

  return (
    <ParentCheckApp
      token={token}
      state={found.state}
      childFirstName={found.state === "ok" ? found.childFirstName : ""}
      questions={questionnaire.questions}
      bundles={bundles}
      savedLocale={isParentLocale(cookie) ? cookie : null}
      audioFiles={PARENT_LOCALES.flatMap((l) => audioManifest(l))}
      demoMode={isDemoMode()}
    />
  );
}
