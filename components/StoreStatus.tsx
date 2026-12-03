"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { getStoreOpenStatus, type StoreOpenStatus } from "@/lib/store-config";

type Props = {
  initialStatus: StoreOpenStatus;
};

/**
 * The first client render mirrors the server-rendered status exactly, so
 * hydration is deterministic. A minute tick then keeps the status live.
 */
export function StoreStatus({ initialStatus }: Props) {
  const [status, setStatus] = useState(initialStatus);

  useEffect(() => {
    const update = () => setStatus(getStoreOpenStatus());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className="mt-6 border-t border-sage-100 pt-4"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              status.isOpen ? "bg-sage-700" : "bg-ink-muted/55"
            }`}
          />
          {status.isOpen ? "اکنون باز است" : "اکنون بسته است"}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-ink-muted">
          <Clock className="h-3.5 w-3.5 text-sage-700" strokeWidth={1.8} />
          {status.currentDayFa} · {status.todayHoursFa}
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-6 text-ink-muted">{status.nextStatusTextFa}</p>
    </div>
  );
}
