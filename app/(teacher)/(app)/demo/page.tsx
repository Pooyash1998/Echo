import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AudioCheck } from "@/components/teacher/audio-check";
import { DemoControls } from "@/components/teacher/demo-controls";
import { audioReview } from "@/lib/audio/review";
import { isDemoMode } from "@/lib/dates";
import { demoStatus } from "@/lib/demo";

export default async function DemoPage() {
  if (!isDemoMode()) notFound();
  const t = await getTranslations("demo");
  const status = await demoStatus(await headers());
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <DemoControls initial={status} />
      <AudioCheck groups={audioReview()} />
    </div>
  );
}
