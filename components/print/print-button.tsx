"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button onClick={() => window.print()} className="inline-flex h-12 items-center gap-2 rounded-xl border bg-white px-5 font-semibold hover:bg-slate-50">
      <Printer className="size-5" aria-hidden /> {label}
    </button>
  );
}
