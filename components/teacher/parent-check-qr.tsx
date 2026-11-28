"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import { useTranslations } from "next-intl";
import { QrCode } from "lucide-react";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const TokenSchema = z.object({ token: z.string(), url: z.string(), expiresAt: z.string() });

export function ParentCheckQr({ childId, childName, className }: { childId: string; childName: string; className?: string }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<z.infer<typeof TokenSchema> | null>(null);
  const [error, setError] = useState(false);

  async function openQr() {
    setOpen(true);
    setError(false);
    try {
      const res = await fetch("/api/parent-checks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ childId }) });
      setLink(TokenSchema.parse(await res.json()));
    } catch {
      setError(true);
    }
  }

  return (
    <>
      <button onClick={openQr} className={className}>
        <QrCode className="size-5" aria-hidden /> {t("child.parentCheck")}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("child.parentCheckQrTitle", { name: childName })}</DialogTitle>
            <DialogDescription>{t("child.parentCheckQrHint")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 py-2">
            {link ? (
              <>
                <div className="rounded-xl bg-white p-4">
                  <QRCode value={link.url} size={256} />
                </div>
                <a href={link.url} target="_blank" rel="noreferrer" className="break-all text-center font-mono text-xs text-slate-500 underline">
                  {link.url}
                </a>
              </>
            ) : error ? (
              <p className="text-red-700">{t("common.error")}</p>
            ) : (
              <p className="text-slate-500">{t("common.loading")}</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
