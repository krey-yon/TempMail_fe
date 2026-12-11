"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Trash } from "@phosphor-icons/react";
import { Postmark } from "@/components/postmark";
import { SenderStamp } from "@/components/mailbox/sender-stamp";
import { Ago } from "@/components/mailbox/inbox-list";
import { buildEmailDocument, linkify } from "@/lib/email-document";
import { fullDate } from "@/lib/format";
import { senderLabel, type Mail, type MailBody } from "@/lib/mail";
import { cn } from "@/lib/utils";

type Props = {
  mail: Mail | null;
  address: string;
  hasMail: boolean;
  onBack: () => void;
  onDelete: (id: string) => void;
  onCopy: () => void;
};

export function Reader({ mail, address, hasMail, onBack, onDelete, onCopy }: Props) {
  if (!mail) return <EmptyReader address={address} hasMail={hasMail} onCopy={onCopy} />;

  return (
    <article aria-label="Message" className="surface-card flex h-full min-h-0 flex-col overflow-hidden rounded-[20px]">
      <header data-reader-header className="shrink-0 border-b border-line-subtle px-4 pt-3 pb-4 sm:px-6 sm:pt-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to inbox"
            className="t-press-icon t-hover-desk t-touch-target -ml-1.5 grid size-9 shrink-0 place-items-center rounded-[10px] text-ink-2 md:hidden"
          >
            <ArrowLeft size={18} />
          </button>
          <SenderStamp sender={mail.from} className="size-10 text-lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-[15px] font-semibold text-ink">{senderLabel(mail.from)}</p>
              <Ago time={mail.receivedAt} className="shrink-0 font-mono text-[11px] text-ink-3 tabular-nums sm:hidden" />
            </div>
            <p className="truncate font-mono text-[11.5px] text-ink-3">{mail.from.address}</p>
          </div>
          <div className="hidden text-right sm:block">
            <Ago time={mail.receivedAt} className="block font-mono text-[11px] text-ink-2 tabular-nums" />
            <p className="font-mono text-[11px] text-ink-3 tabular-nums" suppressHydrationWarning>
              {fullDate(mail.receivedAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDelete(mail.id)}
            aria-label="Delete message"
            title="Delete (⌫)"
            className="t-press-icon t-hover-danger t-touch-target grid size-9 shrink-0 place-items-center rounded-[10px] text-ink-2"
          >
            <Trash size={17} />
          </button>
        </div>
        <h2
          data-morph="subject"
          className="mt-3 line-clamp-2 font-display text-[clamp(1.35rem,2.4vw,1.9rem)] leading-[1.15] tracking-[-0.01em] break-words text-balance"
        >
          {mail.subject ?? <em className="text-ink-3">No subject</em>}
        </h2>
      </header>
      {/* Concentric geometry: outer 20px = p-2 (8px) + inner 12px (rounded-xl) */}
      <div className="min-h-0 flex-1 p-2">
        <Body key={mail.id} body={mail.body} title={mail.subject ?? "Message"} />
      </div>
    </article>
  );
}

function Body({ body, title }: { body: MailBody; title: string }) {
  return (
    <div className="t-reveal size-full">
      {body.kind === "html" ? <HtmlBody html={body.html} title={title} /> : <TextBody text={body.text} />}
    </div>
  );
}

/** Fixed-width email layouts (usually 600–700px) shrink to fit. Anything wider is real data and scrolls sideways. */
const MAX_FIT_WIDTH = 820;

function fitToWidth(frame: HTMLIFrameElement) {
  const root = frame.contentDocument?.documentElement;
  if (!root) return;
  root.style.zoom = "";
  const { clientWidth, scrollWidth } = root;
  if (scrollWidth > clientWidth && scrollWidth <= MAX_FIT_WIDTH) {
    root.style.zoom = String(Math.floor((clientWidth / scrollWidth) * 1000) / 1000);
  }
}

function HtmlBody({ html, title }: { html: string; title: string }) {
  const doc = useMemo(() => buildEmailDocument(html), [html]);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(() => fitToWidth(el));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="surface-paper flex size-full flex-col overflow-hidden rounded-xl bg-white dark:brightness-[0.94]">
      <div aria-hidden className="airmail h-1 shrink-0 opacity-90" />
      {/* Scripts stay blocked (no allow-scripts, plus a CSP in the document). allow-same-origin only lets us measure for fit-to-width. */}
      <iframe
        ref={frame}
        title={title}
        srcDoc={doc}
        onLoad={(e) => fitToWidth(e.currentTarget)}
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        className="min-h-0 w-full flex-1 bg-white"
      />
    </div>
  );
}

function TextBody({ text }: { text: string }) {
  const segments = useMemo(() => linkify(text), [text]);
  return (
    <div className="scroll-quiet surface-paper size-full overflow-auto rounded-xl bg-sheet px-5 py-5 sm:px-7">
      <pre className="font-mono text-[13.5px] leading-[1.7] break-words whitespace-pre-wrap text-ink">
        {text.length === 0 ? (
          <em className="text-ink-3">This message has no body.</em>
        ) : (
          segments.map((s, i) =>
            s.kind === "link" ? (
              <a
                key={i}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-air underline decoration-air/45 underline-offset-2 transition-colors hover:decoration-air"
              >
                {s.value}
              </a>
            ) : (
              s.value
            ),
          )
        )}
      </pre>
    </div>
  );
}

const KEYS: [string, string][] = [
  ["J K", "browse"],
  ["R", "check now"],
  ["C", "copy address"],
  ["⌫", "delete"],
  ["Esc", "close"],
];

function EmptyReader({ address, hasMail, onCopy }: { address: string; hasMail: boolean; onCopy: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col items-center justify-center overflow-hidden rounded-[20px] border border-dashed border-line-strong p-8 text-center">
      <Postmark className="animate-stamp mb-6 w-52 text-ink-3 opacity-60 [--tilt:-8deg] short:mb-3 short:w-40" />
      {hasMail ? (
        <>
          <h2 className="font-display text-3xl leading-tight text-balance">Pick a letter.</h2>
          <p className="mt-2 text-sm text-pretty text-ink-2">Choose a message on the left to read it here.</p>
        </>
      ) : (
        <>
          <h2 className="font-display text-3xl leading-tight text-balance">Your address is live.</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-pretty text-ink-2">
            Anything sent to <span className="font-mono text-ink">{address}</span> lands here. We check every ten seconds.
          </p>
          {/* Optical padding: 14px icon side / 16px text side */}
          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              "t-press t-touch-target mt-5 inline-grid h-10 items-center rounded-[10px] pr-4 pl-3.5 text-sm font-medium",
              copied ? "bg-stamp text-stamp-ink shadow-(--shadow-button-primary)" : "t-hover-neutral bg-ink text-desk",
            )}
          >
            <span data-visible={!copied ? "true" : "false"} className="t-icon-swap gap-2">
              <Copy size={16} />
              <span>Copy address</span>
            </span>
            <span data-visible={copied ? "true" : "false"} className="t-icon-swap gap-2">
              <Check size={16} weight="bold" />
              <span>Copied</span>
            </span>
          </button>
        </>
      )}
      <dl className="absolute inset-x-0 bottom-5 hidden flex-wrap justify-center gap-x-5 gap-y-2 px-6 text-[11px] text-ink-3 lg:flex short:hidden">
        {KEYS.map(([key, action]) => (
          <div key={key} className="flex items-center gap-1.5">
            <dt>
              <kbd className="kbd-cap rounded-md px-1.5 py-0.5 font-mono text-[10.5px] text-ink-2">{key}</kbd>
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
