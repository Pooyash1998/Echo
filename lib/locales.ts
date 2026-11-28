export const TEACHER_LOCALES = ["de", "en"] as const;
export const PARENT_LOCALES = ["de", "en", "tr", "ar", "uk"] as const;
export type TeacherLocale = (typeof TEACHER_LOCALES)[number];
export type ParentLocale = (typeof PARENT_LOCALES)[number];
export const TEACHER_LOCALE_COOKIE = "echo_locale";
export const PARENT_LOCALE_COOKIE = "echo_parent_locale";

/** Native names for the parent language picker. */
export const NATIVE_NAMES: Record<ParentLocale, string> = {
  tr: "Türkçe",
  ar: "العربية",
  uk: "Українська",
  de: "Deutsch",
  en: "English",
};

export const isTeacherLocale = (v: unknown): v is TeacherLocale => TEACHER_LOCALES.includes(v as TeacherLocale);
export const isParentLocale = (v: unknown): v is ParentLocale => PARENT_LOCALES.includes(v as ParentLocale);
export const dirFor = (l: string) => (l === "ar" ? "rtl" : "ltr");

/** First supported language from an Accept-Language header, or undefined. */
export function pickFromAcceptLanguage(header: string | null): ParentLocale | undefined {
  if (!header) return undefined;
  for (const part of header.split(",")) {
    const code = part.split(";")[0].trim().slice(0, 2).toLowerCase();
    if (isParentLocale(code)) return code;
  }
  return undefined;
}
