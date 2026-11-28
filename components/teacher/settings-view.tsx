"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2, FileUp, History, RotateCcw, XCircle } from "lucide-react";
import { z } from "zod";
import sample from "@/content/indicators/echo-v1.1-demo.json";
import { RouteSchema } from "@/lib/content/schemas";
import { RouteChip } from "./route-chip";

const ResultSchema = z.object({
  applied: z.boolean(),
  version: z.string(),
  from: z.string(),
  diff: z.array(z.object({ path: z.string(), from: z.string(), to: z.string() })),
  changes: z.array(z.object({ childId: z.string(), name: z.string(), from: RouteSchema, to: RouteSchema })),
});
const ErrorsSchema = z.object({ errors: z.array(z.object({ path: z.string(), message: z.string() })) });
type History = Array<{ version: string; createdAt: string | null; active: boolean; builtIn: boolean }>;

const btn = "inline-flex h-12 items-center gap-2 rounded-xl px-5 font-semibold disabled:opacity-50";

export function SettingsView({ activeVersion, defaultVersion, history }: { activeVersion: string; defaultVersion: string; history: History }) {
  const t = useTranslations("settings");
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<unknown>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<z.infer<typeof ResultSchema> | null>(null);
  const [errors, setErrors] = useState<Array<{ path: string; message: string }>>([]);
  const [busy, setBusy] = useState(false);

  async function send(set: unknown, apply: boolean) {
    setBusy(true);
    setErrors([]);
    try {
      const res = await fetch("/api/indicators", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set, apply }) });
      const json: unknown = await res.json();
      const rejected = ErrorsSchema.safeParse(json);
      if (!res.ok || rejected.success) {
        setResult(null);
        setErrors(rejected.data?.errors ?? [{ path: "", message: String(res.status) }]);
        return;
      }
      setResult(ResultSchema.parse(json));
      if (apply) {
        setCandidate(null);
        router.refresh();
      }
    } catch {
      setErrors([{ path: "", message: t("networkError") }]);
    } finally {
      setBusy(false);
    }
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    setFileName(f.name);
    try {
      const json: unknown = JSON.parse(await f.text());
      setCandidate(json);
      await send(json, false);
    } catch {
      setResult(null);
      setErrors([{ path: "", message: t("notJson") }]);
    }
  }

  async function restore() {
    setBusy(true);
    try {
      setResult(ResultSchema.parse(await (await fetch("/api/indicators/restore", { method: "POST" })).json()));
      setCandidate(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <section className="grid content-start gap-4 rounded-2xl border bg-white p-5">
        <p className="text-slate-700">{t("intro")}</p>
        <div className="flex flex-wrap gap-3">
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} data-testid="indicator-file" />
          <button onClick={() => fileRef.current?.click()} disabled={busy} className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}>
            <FileUp className="size-5" aria-hidden /> {t("upload")}
          </button>
          <button
            onClick={() => {
              setFileName("echo-v1.1-demo.json");
              setCandidate(sample);
              void send(sample, false);
            }}
            disabled={busy}
            className={`${btn} border bg-white hover:bg-slate-50`}
          >
            {t("loadSample")}
          </button>
          <button onClick={restore} disabled={busy || activeVersion === defaultVersion} className={`${btn} border bg-white hover:bg-slate-50`}>
            <RotateCcw className="size-5" aria-hidden /> {t("restore", { version: defaultVersion })}
          </button>
        </div>
        {fileName && <p className="text-sm text-slate-600">{t("file")}: <code>{fileName}</code></p>}

        {errors.length > 0 && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900" data-testid="indicator-errors">
            <p className="mb-2 flex items-center gap-2 font-semibold"><XCircle className="size-4" aria-hidden /> {t("invalid")}</p>
            <ul className="list-disc ps-5">
              {errors.map((e, i) => (
                <li key={i}><code>{e.path || "(root)"}</code>: {e.message}</li>
              ))}
            </ul>
          </div>
        )}

        {result && (
          <div className="grid gap-4" data-testid="indicator-result">
            <p className="flex items-center gap-2 font-semibold">
              {result.applied ? <CheckCircle2 className="size-5 text-green-700" aria-hidden /> : null}
              {result.applied ? t("applied", { version: result.version }) : t("preview", { from: result.from, to: result.version })}
            </p>
            <div>
              <h3 className="mb-1 font-semibold">{t("diff")}</h3>
              {result.diff.length === 0 ? (
                <p className="text-sm text-slate-600">{t("noDiff")}</p>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {result.diff.map((d) => (
                      <tr key={d.path} className="border-b last:border-0">
                        <td className="py-1.5 pe-3 font-mono">{d.path}</td>
                        <td className="py-1.5 pe-3 font-mono text-red-700 line-through">{d.from}</td>
                        <td className="py-1.5 font-mono font-semibold text-green-800">{d.to}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div>
              <h3 className="mb-1 font-semibold">{t("routeChanges", { n: result.changes.length })}</h3>
              <ul className="grid gap-2">
                {result.changes.map((c) => (
                  <li key={c.childId} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="w-28 font-medium">{c.name}</span>
                    <RouteChip route={c.from} className="text-xs" />
                    <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                    <RouteChip route={c.to} className="text-xs" />
                  </li>
                ))}
              </ul>
            </div>
            {!result.applied && candidate !== null && (
              <button onClick={() => send(candidate, true)} disabled={busy} className={`${btn} self-start bg-green-600 text-white hover:bg-green-700`}>
                {t("apply", { version: result.version })}
              </button>
            )}
          </div>
        )}
      </section>

      <aside className="grid content-start gap-3 rounded-2xl border bg-white p-5">
        <h2 className="flex items-center gap-2 font-semibold"><History className="size-4" aria-hidden /> {t("history")}</h2>
        <ul className="grid gap-2 text-sm">
          {history.map((h) => (
            <li key={h.version} className="flex items-center justify-between gap-2">
              <code>{h.version}</code>
              <span className="text-slate-500">
                {h.builtIn ? t("builtIn") : h.createdAt ? new Date(h.createdAt).toLocaleString() : ""}
                {h.active && <span className="ms-2 rounded-full bg-green-100 px-2 py-0.5 text-green-900">{t("active")}</span>}
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
