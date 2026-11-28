"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { TEACHER_LOCALE_COOKIE, isTeacherLocale } from "@/lib/locales";
import { TEACHER_COOKIE } from "@/lib/teacher";
import { db } from "@/lib/db";

const YEAR = 60 * 60 * 24 * 365;

export async function login(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("teacherId"));
  const teacher = await db.teacher.findUnique({ where: { id } });
  if (!teacher) redirect("/login");
  (await cookies()).set(TEACHER_COOKIE, teacher.id, { path: "/", maxAge: YEAR, sameSite: "lax" });
  redirect("/dashboard");
}

export async function logout() {
  (await cookies()).delete(TEACHER_COOKIE);
  redirect("/login");
}

export async function setTeacherLocale(formData: FormData) {
  const locale = formData.get("locale");
  if (isTeacherLocale(locale)) (await cookies()).set(TEACHER_LOCALE_COOKIE, locale, { path: "/", maxAge: YEAR, sameSite: "lax" });
}
