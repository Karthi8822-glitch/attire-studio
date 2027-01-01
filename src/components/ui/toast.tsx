"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastTone = "success" | "error" | "info";
export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 z-[70] flex max-w-sm flex-col gap-2 md:bottom-6 md:right-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg",
            t.tone === "success" && "border-[#374B3B] bg-[#374B3B] text-[#FFFDF9]",
            t.tone === "error" && "border-[#9B3F36] bg-[#9B3F36] text-[#FFFDF9]",
            t.tone === "info" && "border-[#DDD9CE] bg-[#FFFDF9] text-[#252A24]"
          )}
        >
          {t.tone === "success" && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#DFEBC3]" />}
          {t.tone === "error" && <AlertCircle className="h-4 w-4 shrink-0 text-[#EDDBCB]" />}
          {t.tone === "info" && <Info className="h-4 w-4 shrink-0 text-[#374B3B]" />}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="opacity-75 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
