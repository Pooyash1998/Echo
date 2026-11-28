import { DashboardView } from "@/components/teacher/dashboard-view";
import { computeKpis, listChildCards } from "@/lib/children";
import { isDemoMode } from "@/lib/dates";
import { requireTeacher } from "@/lib/teacher";

export default async function DashboardPage() {
  const teacher = await requireTeacher();
  const cards = await listChildCards(teacher.groupId);
  return <DashboardView initial={{ cards, kpis: computeKpis(cards) }} groupName={teacher.group.name} demoMode={isDemoMode()} />;
}
