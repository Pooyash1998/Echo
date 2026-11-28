import { notFound } from "next/navigation";
import { ScreeningApp } from "@/components/child/screening-app";
import { audioManifest } from "@/lib/audio/manifest";
import { db } from "@/lib/db";

export default async function ScreenPage({ params }: { params: Promise<{ id: string }> }) {
  const child = await db.child.findUnique({ where: { id: (await params).id } });
  if (!child) notFound();
  return (
    <ScreeningApp
      child={{ id: child.id, firstName: child.firstName, consentScreening: child.consentScreening, consentAudio: child.consentAudio, isGuest: child.isGuest }}
      audioFiles={audioManifest("stimuli")}
    />
  );
}
