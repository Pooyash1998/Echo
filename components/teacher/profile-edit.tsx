"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { Switch } from "@/components/ui/switch";

type Props = {
  childId: string;
  languages: string[];
  homeLanguage: string;
  strongestLanguage: string;
  germanExposureStart: string;
  inSpeechTherapy: boolean;
};

/** FR-3.3: inline edit of languages, exposure start and therapy flag; save recomputes the route. */
export function ProfileEdit(props: Props) {
  const t = useTranslations();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [langs, setLangs] = useState(props.languages.join(", "));
  const [exposure, setExposure] = useState(props.germanExposureStart);
  const [therapy, setTherapy] = useState(props.inSpeechTherapy);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save() {
    setState("saving");
    const languages = langs.split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const home = languages.find((l) => l !== "de") ?? "de";
    const res = await fetch(`/api/children/${props.childId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ languages, homeLanguage: home, strongestLanguage: languages.includes(props.strongestLanguage) ? props.strongestLanguage : home, germanExposureStart: exposure, inSpeechTherapy: therapy }),
    });
    if (!res.ok) return setState("error");
    setState("saved");
    setEditing(false);
    router.refresh();
  }

  if (!editing)
    return (
      <div className="flex items-center gap-3">
        <button onClick={() => setEditing(true)} className="inline-flex h-11 items-center gap-2 rounded-lg border bg-white px-4 text-sm font-medium hover:bg-slate-50">
          <Pencil className="size-4" aria-hidden /> {t("child.editProfile")}
        </button>
        {state === "saved" && <span className="text-sm text-green-700">{t("child.saved")}</span>}
      </div>
    );

  return (
    <div className="grid gap-4 rounded-xl border bg-white p-4">
      <label className="grid gap-1 text-sm">
        <span className="font-medium">{t("child.languages")}</span>
        <input value={langs} onChange={(e) => setLangs(e.target.value)} className="h-11 rounded-lg border px-3 font-mono" />
        <span className="text-slate-500">{t("child.languagesHint")}</span>
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">{t("child.exposureStart")}</span>
        <input type="month" value={exposure} onChange={(e) => setExposure(e.target.value)} className="h-11 rounded-lg border px-3" />
      </label>
      <label className="flex items-center gap-3 text-sm">
        <Switch checked={therapy} onCheckedChange={setTherapy} />
        <span className="font-medium">{t("child.inTherapy")}</span>
      </label>
      <div className="flex gap-2">
        <button onClick={save} disabled={state === "saving"} className="h-11 rounded-lg bg-indigo-600 px-4 font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
          {t("common.save")}
        </button>
        <button onClick={() => setEditing(false)} className="h-11 rounded-lg border px-4 hover:bg-slate-50">{t("common.cancel")}</button>
        {state === "error" && <span className="self-center text-sm text-red-700">{t("common.error")}</span>}
      </div>
    </div>
  );
}
