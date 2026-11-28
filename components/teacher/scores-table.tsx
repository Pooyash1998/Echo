import { getTranslations } from "next-intl/server";
import type { ResultView } from "@/lib/results";

/** FR-8.3: raw scores against the prototype threshold for the child's age band. */
export async function ScoresTable({ view }: { view: ResultView }) {
  const t = await getTranslations();
  const s = view.screening;
  const m = view.evaluation.measures;
  const b = view.band;
  if (!s) return null;
  // PRD §8.6 format: NWR x/8, SR x/12, Comp x/6; administered shown separately.
  const rows = [
    { task: t("task.nwr"), raw: `${s.nwrCorrect} / 8`, administered: `${s.nwrAdministered} / 8`, threshold: b ? `< ${b.nwrLowBelow}` : "–" },
    { task: t("task.sr"), raw: `${s.srPoints} / 12`, administered: `${s.srAdministered} / 6`, threshold: "–" },
    { task: t("task.comp"), raw: `${s.compCorrect} / 6`, administered: `${s.compAdministered} / 6`, threshold: "–" },
  ];
  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-3 text-xl font-semibold">{t("result.scores")}</h2>
      <table className="w-full text-sm">
        <thead className="text-start text-slate-600">
          <tr className="border-b">
            <th className="py-2 pe-3 text-start font-medium">{t("result.task")}</th>
            <th className="py-2 pe-3 text-start font-medium">{t("result.raw")}</th>
            <th className="py-2 pe-3 text-start font-medium">{t("result.administered")}</th>
            <th className="py-2 pe-3 text-start font-medium">{t("result.threshold", { band: m.ageBand ?? "–" })}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.task} className="border-b last:border-0">
              <td className="py-2 pe-3">{r.task}</td>
              <td className="py-2 pe-3 font-mono tabular-nums">{r.raw}</td>
              <td className="py-2 pe-3 tabular-nums">{r.administered}</td>
              <td className="py-2 pe-3 font-mono">{r.threshold}</td>
            </tr>
          ))}
          <tr>
            <td className="py-2 pe-3">{t("task.composite")}</td>
            <td className="py-2 pe-3 font-mono tabular-nums">{m.germanComposite?.toFixed(2) ?? "–"}</td>
            <td className="py-2 pe-3 text-slate-600">{t("result.exposure", { n: m.exposureMonths })}</td>
            <td className="py-2 pe-3 font-mono">{b ? `< ${b.germanLowBelow.toFixed(2)}` : "–"}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
