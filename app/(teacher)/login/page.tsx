import { getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { EchoBat } from "@/components/child/echo-bat";
import { login } from "../actions";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const t = await getTranslations();
  const teachers = await db.teacher.findMany({ orderBy: { name: "desc" } });
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-8 p-6">
      <EchoBat className="h-28 w-28" />
      <div className="text-center">
        <h1 className="text-3xl font-semibold">{t("login.title")}</h1>
        <p className="mt-2 text-slate-600">{t("login.subtitle")}</p>
      </div>
      <form action={login} className="grid w-full gap-4">
        {teachers.map((teacher) => (
          <button
            key={teacher.id}
            name="teacherId"
            value={teacher.id}
            className="h-20 rounded-2xl border-2 border-slate-200 bg-white text-2xl font-medium shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-3 focus-visible:outline-indigo-500"
          >
            {teacher.name}
          </button>
        ))}
      </form>
      <p className="text-center text-xs text-slate-500">{t("common.disclaimer")}</p>
    </main>
  );
}
