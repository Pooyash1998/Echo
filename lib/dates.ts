import seedJson from "@/content/seed.json";

/** "YYYY-MM" or a Date -> whole months between, as the PRD defines (no day component). */
export function monthsBetween(from: string, to: string | Date): number {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = typeof to === "string" ? to.split("-").map(Number) : [to.getFullYear(), to.getMonth() + 1];
  return (ty - fy) * 12 + (tm - fm);
}

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

/** In demo mode "today" is the seed's demoDate so ages match the PRD tables. */
export function today(): Date {
  if (isDemoMode()) return new Date(`${seedJson.demoDate}T10:00:00`);
  return new Date();
}

export function ageYm(months: number): { y: number; m: number } {
  return { y: Math.floor(months / 12), m: months % 12 };
}

export function formatAge(months: number): string {
  const { y, m } = ageYm(months);
  return `${y};${m}`;
}

export function formatYearMonth(ym: string, locale = "de"): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(locale === "de" ? "de-DE" : "en-GB", { month: "2-digit", year: "numeric" });
}

export function formatDate(d: Date, locale = "de"): string {
  return d.toLocaleDateString(locale === "de" ? "de-DE" : locale, { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function toYearMonth(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
