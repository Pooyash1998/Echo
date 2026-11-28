import { TopBar } from "@/components/teacher/top-bar";
import { DisclaimerFooter } from "@/components/teacher/disclaimer-footer";
import { requireTeacher } from "@/lib/teacher";

export const dynamic = "force-dynamic";

export default async function TeacherAppLayout({ children }: { children: React.ReactNode }) {
  const teacher = await requireTeacher();
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar kitaName={teacher.group.kita.name} groupName={teacher.group.name} teacherName={teacher.name} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <DisclaimerFooter />
    </div>
  );
}
