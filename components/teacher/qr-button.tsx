"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import { HeartHandshake } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** A button that shows a fixed URL as a large QR code. */
export function QrButton({ url, label, title, hint, className }: { url: string; label: string; title: string; hint: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={className}>
        <HeartHandshake className="size-5" aria-hidden /> {label}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{hint}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="rounded-xl bg-white p-4">
              <QRCode value={url} size={256} />
            </div>
            <a href={url} target="_blank" rel="noreferrer" className="break-all text-center font-mono text-xs text-slate-500 underline" data-testid="wyw-link">
              {url}
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
