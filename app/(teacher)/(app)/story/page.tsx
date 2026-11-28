import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FlaskConical } from "lucide-react";
import { StoryPanel } from "@/components/story/story-panels";
import { StoryView } from "@/components/story/story-view";
import { audioManifest } from "@/lib/audio/manifest";
import { loadPrecomputed, storyConfig, storyEnabled } from "@/lib/story/load";

export const dynamic = "force-dynamic";

/** M15 (P2, experimental): isolated story-retell analysis, only when STORY_ENABLED=true. */
export default async function StoryPage() {
  if (!storyEnabled()) notFound();
  const t = await getTranslations("story");
  const pre = loadPrecomputed();
  const audio = audioManifest("story").includes(storyConfig.sample.audio) ? storyConfig.sample.audio : null;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-sm font-medium text-violet-900">
          <FlaskConical className="size-4" aria-hidden /> {t("badge")}
        </span>
      </div>
      <p className="max-w-3xl text-slate-700">{t("intro")}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="story-panels">
        {storyConfig.panels.map((p, i) => (
          <StoryPanel key={p.id} id={p.id} n={i + 1} />
        ))}
      </div>
      <StoryView initial={pre?.analysis ?? null} source={pre?.source ?? null} placeholder={storyConfig.sample.placeholderTranscript} audioUrl={audio} />
    </div>
  );
}
