"use client";

import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { ArrowClockwise, Check, Copy, Trash } from "@phosphor-icons/react";
import { POLL_MS, type Poll } from "@/hooks/use-mailbox";
import { formatRemaining } from "@/lib/format";
import { useNow } from "@/lib/stores";
import { cn } from "@/lib/utils";

type Props = {
  address: string;
  createdAt: string;
  poll: Poll;
  online: boolean;
  onCopy: () => void;
  onRefresh: () => void;
  onDelete: () => void;
};

const iconButton =
  "t-press-icon t-hover-desk t-touch-target grid size-9 place-items-center rounded-[10px] text-ink-2 disabled:opacity-40";

export function AddressCard({ address, createdAt, poll, online, onCopy, onRefresh, onDelete }: Props) {
  const [copied, setCopied] = useState(false);
  const now = useNow();
  const remainingWindow = formatRemaining(createdAt, now);
  const [local, domain] = address.split("@");

  const copy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <section
      aria-label="Your address"
      data-morph-dst="addr-card"
      className="surface-card relative shrink-0 overflow-hidden rounded-[20px]"
    >
      <div className="airmail h-1.5" />
      <div className="px-4 pt-3.5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="font-mono text-[11px] tracking-[0.14em] text-ink-3 uppercase">Your address</p>
            {remainingWindow ? (
              <span
                className="font-mono text-[11px] whitespace-nowrap text-ink-3 tabular-nums"
                suppressHydrationWarning
                title="Automatic deletion window"
              >
                · {remainingWindow}
              </span>
            ) : null}
          </div>
          <SyncStatus poll={poll} online={online} />
        </div>

        <button
          type="button"
          onClick={copy}
          title="Copy address"
          className="t-press group -mx-2 mt-1.5 flex w-[calc(100%+1rem)] items-baseline gap-2 rounded-lg px-2 py-1 text-left"
        >
          <span data-morph-dst="addr-text" className="min-w-0 truncate font-mono text-[clamp(17px,2.2vw,21px)] tracking-tight text-ink">
            {local}
            <span className="text-ink-3">@{domain}</span>
          </span>
          <span className="sr-only">Copy address</span>
        </button>

        <div className="mt-3 flex items-center gap-1 border-t border-dashed border-line-strong pt-2.5">
          {/* Optical padding: 12px icon side / 14px text side */}
          <button
            type="button"
            onClick={copy}
            className={cn(
              "t-press t-touch-target inline-grid h-9 items-center rounded-[10px] pr-3.5 pl-3 text-sm font-medium",
              copied ? "bg-stamp text-stamp-ink shadow-(--shadow-button-primary)" : "t-hover-neutral bg-ink text-desk",
            )}
          >
            <span data-visible={!copied ? "true" : "false"} className="t-icon-swap gap-2">
              <Copy size={16} />
              <span>Copy</span>
            </span>
            <span data-visible={copied ? "true" : "false"} className="t-icon-swap gap-2">
              <Check size={16} weight="bold" />
              <span>Copied</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={poll.status === "checking"}
            aria-label="Check for mail now"
            title="Check now (R)"
            className={iconButton}
          >
            <ArrowClockwise size={17} className={cn(poll.status === "checking" && "animate-spin")} />
          </button>

          <AlertDialog.Root>
            <AlertDialog.Trigger asChild>
              <button
                type="button"
                className={cn(iconButton, "t-hover-danger ml-auto text-ink-2")}
                aria-label="Delete address"
                title="Delete address"
              >
                <Trash size={17} />
              </button>
            </AlertDialog.Trigger>
            <AlertDialog.Portal>
              <AlertDialog.Overlay className="t-modal-overlay fixed inset-0 z-40 bg-(--scrim) backdrop-blur-[2px]" />
              <AlertDialog.Content className="t-modal surface-floating fixed top-1/2 left-1/2 z-50 w-[min(92vw,420px)] overflow-hidden rounded-[20px] text-ink">
                <div className="airmail h-1.5" />
                <div className="p-6">
                  <AlertDialog.Title className="font-display text-2xl text-balance">Delete this address?</AlertDialog.Title>
                  <AlertDialog.Description className="mt-2 text-sm leading-relaxed text-pretty text-ink-2">
                    Every stored message in <span className="font-mono text-ink">{address}</span> will be gone for good. The username becomes available again, so future mail to this address can reach a new owner.
                  </AlertDialog.Description>
                  <div className="mt-6 flex justify-end gap-2">
                    <AlertDialog.Cancel className="t-press t-hover-desk h-10 rounded-[10px] px-4 text-sm font-medium text-ink-2">
                      Keep it
                    </AlertDialog.Cancel>
                    <AlertDialog.Action
                      onClick={onDelete}
                      className="t-press t-hover-primary btn-primary-stamp h-10 rounded-[10px] px-4 text-sm font-medium"
                    >
                      Delete address
                    </AlertDialog.Action>
                  </div>
                </div>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        </div>
      </div>
    </section>
  );
}

function SyncStatus({ poll, online }: { poll: Poll; online: boolean }) {
  const now = useNow();
  const remaining = poll.status === "waiting" && now ? Math.max(0, poll.nextAt - now) : 0;
  const label = !online
    ? "Offline, retrying"
    : poll.status === "checking"
      ? "Checking"
      : poll.status === "paused"
        ? "Paused"
        : `Next check ${Math.ceil(remaining / 1000)}s`;
  const r = 6;
  const circumference = 2 * Math.PI * r;
  const progress = poll.status === "waiting" ? remaining / POLL_MS : poll.status === "checking" ? 0.3 : 0;

  return (
    <p className={cn("flex shrink-0 items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] uppercase tabular-nums", online ? "text-ink-3" : "text-stamp")}>
      <svg viewBox="0 0 16 16" className={cn("size-3.5 shrink-0 -rotate-90", poll.status === "checking" && "animate-spin")} aria-hidden>
        <circle cx="8" cy="8" r={r} fill="none" stroke="var(--line)" strokeWidth="2" />
        <circle
          cx="8"
          cy="8"
          r={r}
          fill="none"
          stroke={online ? "var(--stamp)" : "currentColor"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span aria-live="off">{label}</span>
    </p>
  );
}
