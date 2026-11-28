import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { TEACHER_LOCALE_COOKIE, isParentLocale, isTeacherLocale } from "./locales";
import { loadMessages } from "./messages";

// No locale in the URL: teacher UI reads a cookie (FR-1.2). Parent pages pass an explicit
// locale to their own NextIntlClientProvider, so this config only serves server components.
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const cookieLocale = (await cookies()).get(TEACHER_LOCALE_COOKIE)?.value;
  const locale = isParentLocale(requested) ? requested : isTeacherLocale(cookieLocale) ? cookieLocale : "de";
  return { locale, messages: loadMessages(locale).messages, timeZone: "Europe/Berlin" };
});
