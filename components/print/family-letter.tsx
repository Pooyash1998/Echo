import type { buildLetter } from "@/lib/letter";
import { EchoBat } from "@/components/child/echo-bat";

type Letter = Awaited<ReturnType<typeof buildLetter>>;

export function FamilyLetter({ letter, kita }: { letter: Letter; kita: { name: string; city: string } }) {
  return (
    <article
      lang={letter.locale}
      dir={letter.dir}
      className="mx-auto w-full max-w-[210mm] rounded-xl bg-white p-10 text-[17px] leading-relaxed shadow-sm print:max-w-none print:rounded-none print:p-0 print:shadow-none"
    >
      <header className="mb-8 flex items-center gap-3 border-b pb-4">
        <EchoBat className="size-12" />
        <div>
          <div className="font-semibold">{kita.name}</div>
          <div className="text-sm text-slate-600">{kita.city}</div>
        </div>
      </header>
      <div className="grid gap-3">
        {letter.lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      <p className="mt-8">
        {letter.signatureParts.map((part, i) => (
          <span key={i}>
            {i > 0 && letter.separator}
            <bdi>{part}</bdi>
          </span>
        ))}
      </p>
      <p className="mt-10 rounded-lg border-2 border-slate-300 p-3 text-base font-medium" data-testid="letter-disclaimer">
        {letter.disclaimer}
      </p>
    </article>
  );
}
