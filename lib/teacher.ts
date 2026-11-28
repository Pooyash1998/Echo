import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

export const TEACHER_COOKIE = "echo_teacher";

export async function currentTeacher() {
  const id = (await cookies()).get(TEACHER_COOKIE)?.value;
  if (!id) return null;
  return db.teacher.findUnique({ where: { id }, include: { group: { include: { kita: true } } } });
}

export async function requireTeacher() {
  const t = await currentTeacher();
  if (!t) redirect("/login");
  return t;
}
