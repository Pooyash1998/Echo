"use client";

import { Globe } from "lucide-react";
import { NATIVE_NAMES, PARENT_LOCALES, type ParentLocale } from "@/lib/locales";
import { cn } from "@/lib/utils";

/** Full-screen picker with native names (J2 step 2). */
export function LanguagePicker({ onPick }: { onPick: (l: ParentLocale) => void }) {
  const order: ParentLocale[] = ["tr", "ar", "uk", "de", "en"];
  return (
    <div className="grid gap-3">
      <Globe className="mx-auto size-12 text-indigo-600" aria-hidden />
      {order.map((l) => (
        <button
          key={l}
          lang={l}
          dir={l === "ar" ? "rtl" : "ltr"}
          onClick={() => onPick(l)}
          className="h-16 rounded-2xl border-2 border-slate-200 bg-white text-xl font-semibold shadow-sm hover:border-indigo-400"
        >
          {NATIVE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}

/** Always-visible compact switcher (FR-6.3). */
export function LanguageSwitcher({ value, onChange }: { value: ParentLocale; onChange: (l: ParentLocale) => void }) {
  return (
    <div className="flex flex-wrap justify-end gap-1" role="group" aria-label="Language">
      {PARENT_LOCALES.map((l) => (
        <button
          key={l}
          lang={l}
          onClick={() => onChange(l)}
          aria-pressed={value === l}
          className={cn("h-9 rounded-full px-3 text-sm", value === l ? "bg-indigo-600 text-white" : "bg-white text-slate-700 hover:bg-indigo-100")}
        >
          {NATIVE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}
