import { CheckCircle2, CircleDashed, CircleSlash, Clock, HeartHandshake, MessagesSquare, Stethoscope, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Route } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

// PRD §6 route styles. Meaning is never colour alone: icon and label always render.
export const ROUTE_STYLE: Record<Route, { icon: LucideIcon; chip: string; banner: string; severity: number }> = {
  refer: { icon: Stethoscope, chip: "bg-red-100 text-red-900 border-red-300", banner: "bg-red-50 border-red-400 text-red-950", severity: 0 },
  recheck: { icon: Clock, chip: "bg-amber-100 text-amber-900 border-amber-300", banner: "bg-amber-50 border-amber-400 text-amber-950", severity: 1 },
  more_german: { icon: MessagesSquare, chip: "bg-blue-100 text-blue-900 border-blue-300", banner: "bg-blue-50 border-blue-400 text-blue-950", severity: 2 },
  already_supported: { icon: HeartHandshake, chip: "bg-purple-100 text-purple-900 border-purple-300", banner: "bg-purple-50 border-purple-400 text-purple-950", severity: 3 },
  pending: { icon: CircleDashed, chip: "bg-slate-100 text-slate-700 border-slate-300", banner: "bg-slate-50 border-slate-300 text-slate-900", severity: 4 },
  on_track: { icon: CheckCircle2, chip: "bg-green-100 text-green-900 border-green-300", banner: "bg-green-50 border-green-400 text-green-950", severity: 5 },
  out_of_range: { icon: CircleSlash, chip: "bg-slate-100 text-slate-600 border-slate-300", banner: "bg-slate-50 border-slate-300 text-slate-900", severity: 6 },
};

export function RouteChip({ route, provisional, className }: { route: Route; provisional?: boolean; className?: string }) {
  const t = useTranslations();
  const s = ROUTE_STYLE[route];
  const Icon = s.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-medium", s.chip, provisional && "border-dashed", className)}>
      <Icon className="size-4 shrink-0" aria-hidden />
      <span>{t(`route.${route}.label`)}</span>
      {provisional && <span className="text-xs font-normal opacity-80">· {t("common.provisional").split(" – ")[0]}</span>}
    </span>
  );
}
