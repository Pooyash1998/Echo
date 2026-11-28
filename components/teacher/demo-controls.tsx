"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import QRCode from "react-qr-code";
import { z } from "zod";
import { RouteSchema } from "@/lib/content/schemas";
import { usePoll } from "@/lib/use-poll";
import { cn } from "@/lib/utils";
import { RouteChip } from "./route-chip";

const StatusSchema = z.object({
  hero: z.object({ id: z.string(), firstName: z.string(), route: RouteSchema, provisional: z.boolean(), resultId: z.string().nullable() }),
  qrUrl: z.string().nullable(),
  cachedScoring: z.boolean(),
  scoring: z.object({ ok: z.boolean(), allosaurus: z.boolean().optional(), whisperModel: z.string().nullable().optional() }),
  publicBaseUrl: z.string(),
});
type Status = z.infer<typeof StatusSchema>;
const parse = (v: unknown) => StatusSchema.parse(v);

const btn = "h-14 rounded-xl px-5 text-base font-semibold disabled:opacity-50";

export function DemoControls({ initial }: { initial: Status }) {
  const t = useTranslations("demo");
  const router = useRouter();
  const polled = usePoll("/api/demo/status", initial, parse);
  const [override, setOverride] = useState<Status | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const status = override && override !== polled ? override : polled;

  async function call(action: string, body?: unknown) {
    setBusy(action);
    setMsg(null);
    try {
      const res = await fetch(action === "reset" ? "/api/demo/reset" : `/api/demo/${action}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) throw new Error(String(res.status));
      if (res.status !== 204) setOverride(parse(await res.json()));
      else setOverride(parse(await (await fetch("/api/demo/status", { cache: "no-store" })).json()));
      setMsg(t("done"));
      router.refresh();
    } catch {
      setMsg(t("failed"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
      <div className="grid content-start gap-4">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-white p-4">
          <span className="text-lg font-semibold">{status.hero.firstName}</span>
          <RouteChip route={status.hero.route} provisional={status.hero.provisional && status.hero.route !== "pending"} />
          <span className={cn("ms-auto rounded-full px-3 py-1 text-sm", status.scoring.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900")}>
            {t("scoring")}: {status.scoring.ok ? `OK${status.scoring.allosaurus ? " · Allosaurus" : ""}${status.scoring.whisperModel ? ` · Whisper ${status.scoring.whisperModel}` : ""}` : t("down")}
          </span>
        </div>
        <button onClick={() => call("reset")} disabled={!!busy} className={cn(btn, "bg-slate-900 text-white")}>{t("reset")}</button>
        <button onClick={() => call("hero-pending")} disabled={!!busy} className={cn(btn, "border bg-white")}>{t("heroPending", { name: status.hero.firstName })}</button>
        <button onClick={() => call("hero-submit")} disabled={!!busy || !status.qrUrl} className={cn(btn, "bg-indigo-600 text-white")}>{t("heroSubmit", { name: status.hero.firstName })}</button>
        <label className="flex items-center gap-3 rounded-2xl border bg-white p-4">
          <input type="checkbox" className="size-6" checked={status.cachedScoring} onChange={(e) => call("cached-scoring", { on: e.target.checked })} />
          <span>
            <span className="font-semibold">{t("cached")}</span>
            <span className="block text-sm text-slate-600">{t("cachedHint")}</span>
          </span>
        </label>
        {msg && <p className="text-sm text-slate-600">{msg}</p>}
        <p className="text-xs text-slate-500">{t("baseUrl")}: <code>{status.publicBaseUrl}</code></p>
      </div>
      <div className="grid justify-items-center gap-3 rounded-2xl border bg-white p-6">
        <h2 className="text-lg font-semibold">{t("qrTitle", { name: status.hero.firstName })}</h2>
        {status.qrUrl ? (
          <>
            <QRCode value={status.qrUrl} size={360} />
            <a href={status.qrUrl} target="_blank" rel="noreferrer" className="max-w-[360px] break-all font-mono text-xs text-slate-500 underline">{status.qrUrl}</a>
          </>
        ) : (
          <p className="max-w-[360px] text-slate-600">{t("noQr")}</p>
        )}
      </div>
    </div>
  );
}
