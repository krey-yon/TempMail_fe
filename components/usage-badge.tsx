"use client";

import { useEffect, useState } from "react";
import { fetchStats } from "@/lib/api";

const countFormat = new Intl.NumberFormat("en-US");

export function UsageBadge() {
  const [usage, setUsage] = useState<number | "loading" | "error">("loading");

  useEffect(() => {
    let alive = true;
    let inFlight = false;
    let controller: AbortController | undefined;

    async function refresh() {
      if (inFlight || document.hidden) return;
      inFlight = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 10_000);
      try {
        const stats = await fetchStats(controller.signal);
        if (alive) setUsage(stats.total_addresses_created);
      } catch {
        if (alive) setUsage("error");
      } finally {
        clearTimeout(timeout);
        inFlight = false;
      }
    }

    // Landing remounts after deletion/expiry: refetch the lifetime count,
    // including successful creations made during the previous mailbox session.
    void refresh();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      controller?.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return (
    <p
      role="status"
      aria-atomic="true"
      className="surface-card mt-5 inline-flex min-h-8 w-fit items-center gap-2 rounded-full py-1.5 pr-3 pl-2.5 font-mono text-[11px] text-ink-2 tiny:mt-2.5"
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-stamp" />
      {typeof usage === "number" ? (
        <span className="t-reveal">
          <span className="font-medium text-ink tabular-nums">{countFormat.format(usage)}</span>{" "}
          temporary {usage === 1 ? "inbox" : "inboxes"} created
        </span>
      ) : usage === "loading" ? (
        <span className="inline-flex items-center gap-2">
          <span className="sr-only">Loading inbox count</span>
          <span aria-hidden className="t-skeleton inline-block h-2.5 w-36 rounded-full" />
        </span>
      ) : (
        <span className="text-ink-3">Inbox count unavailable</span>
      )}
    </p>
  );
}
