"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Trash } from "@phosphor-icons/react";
import { SenderStamp } from "@/components/mailbox/sender-stamp";
import { relativeTime } from "@/lib/format";
import { senderLabel, type Mail } from "@/lib/mail";
import { useNow } from "@/lib/stores";
import { cn } from "@/lib/utils";

type Props = {
  mails: Mail[] | null;
  unread: ReadonlySet<string>;
  arrivals: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
};

type Filter = "all" | "unread";

export const mailDomId = (id: string) => `mail-${id}`;

export function InboxList({ mails, unread, arrivals, selectedId, onSelect, onDelete }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const visibleMails = mails && filter === "unread" ? mails.filter((m) => unread.has(m.id)) : mails;
  const totalCount = mails?.length ?? 0;

  return (
    <section aria-label="Inbox" className="surface-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px]">
      <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line-subtle px-4 font-mono text-[11px] tracking-[0.14em] uppercase">
        <h2 className="shrink-0 text-ink-2">
          Inbox <span className="text-ink-3 tabular-nums">· {totalCount}</span>
        </h2>

        <div className="flex items-center gap-2">
          {totalCount > 0 && (
            <FilterTabs filter={filter} onChange={setFilter} unreadCount={unread.size} />
          )}
          {unread.size > 0 && (
            <span className="relative">
              {arrivals > 0 && <ArrivalDrip key={arrivals} />}
              <span
                key={arrivals}
                className={cn(
                  "relative block rounded-full bg-stamp px-2 py-0.5 text-[10.5px] font-medium tracking-[0.08em] text-stamp-ink tabular-nums",
                  arrivals > 0 && "animate-[badge-squash_720ms_ease-out] motion-reduce:animate-none",
                )}
              >
                {unread.size} new
              </span>
            </span>
          )}
        </div>
      </header>

      {mails === null ? (
        <ul aria-busy="true" className="flex-1 overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex gap-3 border-b border-line-subtle px-4 py-3.5" style={{ opacity: 1 - i * 0.2 }}>
              <span className="t-skeleton size-9 shrink-0 rounded-md" />
              <span className="flex-1 space-y-2 pt-1">
                <span className="t-skeleton block h-2.5 w-1/3 rounded-full" />
                <span className="t-skeleton block h-2.5 w-3/4 rounded-full" />
              </span>
            </li>
          ))}
        </ul>
      ) : totalCount === 0 ? (
        <div className="grid flex-1 place-items-center p-6 text-center">
          <div>
            <p className="font-display text-xl text-ink-2 italic">Nothing yet.</p>
            <p className="mt-1 text-sm text-pretty text-ink-3">New mail shows up here on its own.</p>
          </div>
        </div>
      ) : visibleMails && visibleMails.length === 0 ? (
        <div className="grid flex-1 place-items-center p-6 text-center">
          <div>
            <p className="font-display text-xl text-ink-2 italic">All caught up.</p>
            <p className="mt-1 text-sm text-pretty text-ink-3">No unread messages right now.</p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="t-press t-hover-desk mt-4 rounded-lg border border-line-strong px-3 py-1.5 text-xs font-medium text-ink"
            >
              Show all
            </button>
          </div>
        </div>
      ) : (
        <ul className="scroll-quiet min-h-0 flex-1 overflow-y-auto">
          {(visibleMails ?? []).map((mail) => {
            const isUnread = unread.has(mail.id);
            const selected = mail.id === selectedId;
            return (
              <li key={mail.id} className="t-row-shell t-reveal relative">
                <button
                  id={mailDomId(mail.id)}
                  type="button"
                  onClick={() => onSelect(mail.id)}
                  aria-current={selected || undefined}
                  data-selected={selected ? "true" : "false"}
                  className={cn(
                    "t-row flex w-full gap-3 border-b border-line-subtle px-4 py-3.5 text-left focus-visible:shadow-[inset_0_0_0_2px_var(--stamp)] focus-visible:outline-none",
                    selected ? "bg-desk" : "bg-transparent",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-y-0 left-0 w-[3px] bg-stamp transition-opacity duration-150",
                      selected ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <SenderStamp sender={mail.from} className="mt-0.5 size-9 text-base" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      {isUnread && <span className="sr-only">Unread.</span>}
                      <span className={cn("truncate text-[14px]", isUnread ? "font-semibold text-ink" : "text-ink-2")}>
                        {senderLabel(mail.from)}
                      </span>
                      <Ago
                        time={mail.receivedAt}
                        className="t-row-meta ml-auto shrink-0 font-mono text-[11px] text-ink-3 tabular-nums"
                      />
                    </span>
                    <span className={cn("mt-0.5 flex items-center gap-1.5 text-[13.5px]", isUnread ? "text-ink" : "text-ink-2")}>
                      {isUnread && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-stamp" />}
                      <span data-morph="subject" className="truncate">
                        {mail.subject ?? <em className="text-ink-3">No subject</em>}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{mail.preview || "\u00a0"}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(mail.id)}
                  aria-label={`Delete message from ${senderLabel(mail.from)}`}
                  title="Delete (⌫)"
                  className="t-row-action t-press-icon t-hover-danger t-touch-target absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-md text-ink-3"
                >
                  <Trash size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function FilterTabs({
  filter,
  onChange,
  unreadCount,
}: {
  filter: Filter;
  onChange: (next: Filter) => void;
  unreadCount: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const allRef = useRef<HTMLButtonElement>(null);
  const unreadRef = useRef<HTMLButtonElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      const wrap = wrapRef.current;
      const target = filter === "all" ? allRef.current : unreadRef.current;
      if (!wrap || !target) return;
      const wrapRect = wrap.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      setPill({
        left: targetRect.left - wrapRect.left,
        width: targetRect.width,
      });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [filter, unreadCount]);

  return (
    <div
      ref={wrapRef}
      role="tablist"
      aria-label="Filter messages"
      className="relative flex items-center rounded-full bg-desk p-0.5 font-sans text-[11px] font-medium tracking-normal normal-case shadow-[inset_0_0_0_1px_var(--line-subtle)]"
    >
      {pill && (
        <span
          aria-hidden
          className="t-tabs-pill pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-full bg-elevated shadow-[0_1px_2px_rgb(0_0_0/0.18)]"
          style={{
            width: pill.width,
            transform: `translateX(${pill.left}px)`,
          }}
        />
      )}
      <button
        ref={allRef}
        type="button"
        role="tab"
        aria-selected={filter === "all"}
        onClick={() => onChange("all")}
        className={cn(
          "t-press relative z-10 rounded-full px-2 py-0.5 transition-colors",
          filter === "all" ? "text-ink" : "t-hover-ink text-ink-3",
        )}
      >
        All
      </button>
      <button
        ref={unreadRef}
        type="button"
        role="tab"
        aria-selected={filter === "unread"}
        onClick={() => onChange("unread")}
        className={cn(
          "t-press relative z-10 rounded-full px-2 py-0.5 tabular-nums transition-colors",
          filter === "unread" ? "text-ink" : "t-hover-ink text-ink-3",
        )}
      >
        Unread
      </button>
    </div>
  );
}

function ArrivalDrip() {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <>
      <svg aria-hidden className="absolute size-0">
        <filter id="goo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" />
        </filter>
      </svg>
      <span
        aria-hidden
        data-goo
        onAnimationEnd={(e) => e.target === e.currentTarget && setDone(true)}
        className="pointer-events-none absolute -inset-x-2 -top-3 -bottom-2 animate-[goo-life_720ms_linear] [filter:url(#goo)] motion-reduce:hidden"
      >
        <span className="absolute inset-x-2 top-3 bottom-2 animate-[goo-swell_720ms_ease-out] rounded-full bg-stamp" />
        <span className="absolute top-0 left-1/2 -ml-1 size-2 animate-[goo-drop_720ms_cubic-bezier(0.5,0,0.8,0.6)_both] rounded-full bg-stamp" />
      </span>
    </>
  );
}

export function Ago({ time, className }: { time: number; className?: string }) {
  const now = useNow();
  return (
    <time dateTime={new Date(time).toISOString()} className={className} suppressHydrationWarning>
      {now ? relativeTime(time, now) : ""}
    </time>
  );
}
