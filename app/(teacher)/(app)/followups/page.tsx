import { getTranslations } from "next-intl/server";
import { FollowUpBoard } from "@/components/teacher/followup-board";
import { listFollowUpBoard } from "@/lib/followups";
import { requireTeacher } from "@/lib/teacher";

export default async function FollowUpsPage() {
  const teacher = await requireTeacher();
  const t = await getTranslations("followups");
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="text-slate-600">{t("intro")}</p>
      <FollowUpBoard initial={await listFollowUpBoard(teacher.groupId)} />
    </div>
  );
}
