import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { DoctorSummary } from "@/components/print/doctor-summary";
import { PrintButton } from "@/components/print/print-button";
import { getResultView } from "@/lib/results";

export default async function DoctorPage({ params }: { params: Promise<{ id: string }> }) {
  const view = await getResultView((await params).id);
  if (!view) notFound();
  const t = await getTranslations();
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-4 print:hidden">
        <Link href={`/results/${view.id}`} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> {t("result.title")}: {view.child.firstName}
        </Link>
        <PrintButton label={t("doctor.savePdf")} />
      </div>
      <DoctorSummary view={view} />
    </div>
  );
}
