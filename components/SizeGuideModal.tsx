"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { toPersianDigits } from "@/lib/format";

type AudienceKey = "مردانه" | "زنانه" | "بچگانه";
type SizeRow = { eu: number; cm: string };

const AUDIENCE_TABS: ReadonlyArray<AudienceKey> = ["مردانه", "زنانه", "بچگانه"];

const SIZE_GUIDE: Record<AudienceKey, SizeRow[]> = {
  مردانه: [
    { eu: 40, cm: "25.5" },
    { eu: 41, cm: "26.0" },
    { eu: 42, cm: "26.5" },
    { eu: 43, cm: "27.5" },
    { eu: 44, cm: "28.0" },
    { eu: 45, cm: "29.0" },
  ],
  زنانه: [
    { eu: 36, cm: "22.5" },
    { eu: 37, cm: "23.5" },
    { eu: 38, cm: "24.0" },
    { eu: 39, cm: "25.0" },
    { eu: 40, cm: "25.5" },
    { eu: 41, cm: "26.0" },
  ],
  بچگانه: [
    { eu: 26, cm: "16.0" },
    { eu: 27, cm: "17.0" },
    { eu: 28, cm: "17.5" },
    { eu: 29, cm: "18.5" },
    { eu: 30, cm: "19.0" },
    { eu: 31, cm: "20.0" },
    { eu: 32, cm: "20.5" },
    { eu: 33, cm: "21.0" },
    { eu: 34, cm: "22.0" },
    { eu: 35, cm: "22.5" },
  ],
};

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

type Props = {
  open: boolean;
  onClose: () => void;
  audience: AudienceKey;
};

function SizeGuideDialogBody({
  initialAudience,
  onClose,
}: {
  initialAudience: AudienceKey;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeAudience, setActiveAudience] = useState<AudienceKey>(initialAudience);
  const rows = SIZE_GUIDE[activeAudience] ?? SIZE_GUIDE["مردانه"];

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.985 }}
      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
      transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
      className="relative z-10 w-full max-w-md overflow-hidden rounded-[10px] border border-sage-100 bg-canvas p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-ink">راهنمای سایز کیف و کفش تبریز</h2>
          <p className="mt-1 text-xs text-ink-muted">
            طول پا را روی کاغذ علامت بزنید و با جدول EU مطابقت دهید.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن راهنمای سایز"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] text-ink-muted transition-colors hover:bg-sage-50 hover:text-ink"
        >
          <X className="h-4.5 w-4.5" strokeWidth={1.8} />
        </button>
      </div>

      {/* Audience Tabs with motion layoutId */}
      <div
        role="tablist"
        aria-label="انتخاب جدول سایز"
        className="mt-4 grid grid-cols-3 gap-1 rounded-[8px] border border-sage-100 bg-sage-50/40 p-1"
      >
        {AUDIENCE_TABS.map((tab) => {
          const isSelected = tab === activeAudience;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveAudience(tab)}
              className={`relative rounded-[6px] py-2 text-xs font-semibold transition-colors ${
                isSelected ? "text-canvas" : "text-ink-muted hover:text-ink"
              }`}
            >
              {isSelected ? (
                <motion.span
                  layoutId="size-guide-audience-tab"
                  transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
                  className="absolute inset-0 rounded-[6px] bg-sage-700"
                />
              ) : null}
              <span className="relative z-10">{tab}</span>
            </button>
          );
        })}
      </div>

      {/* Clean hairline-divided cm-to-EU table (no nested box borders) */}
      <div className="mt-5 max-h-[55vh] overflow-y-auto">
        <table className="w-full border-y border-sage-100 text-sm">
          <thead>
            <tr className="border-b border-sage-100 text-xs text-ink-muted">
              <th className="py-2.5 text-start font-medium">سایز استاندارد (EU)</th>
              <th className="py-2.5 text-end font-medium">طول کف پا (سانتی‌متر)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sage-100">
            {rows.map((row) => (
              <tr key={row.eu}>
                <td className="py-2.5 text-start font-semibold tabular-nums text-ink">
                  {toPersianDigits(row.eu)}
                </td>
                <td className="py-2.5 text-end tabular-nums text-ink-muted">
                  {toPersianDigits(row.cm)} سانتی‌متر
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

export function SizeGuideModal({ open, onClose, audience }: Props) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-label="راهنمای سایز"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            className="fixed inset-0 bg-ink/25 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <SizeGuideDialogBody key={audience} initialAudience={audience} onClose={onClose} />
        </div>
      ) : null}
    </AnimatePresence>
  );
}
