import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { SiteHeader } from "@/components/site-header";

type Props = { eyebrow: string; title: string; updated: string; children: React.ReactNode };

const stage = (index: number) => ({ "--stage": index }) as CSSProperties;

export function DocumentPage({ eyebrow, title, updated, children }: Props) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-stamp focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-stamp-ink focus:shadow-(--shadow-floating)"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" className="min-h-0 flex-1 px-3 pt-3 pb-3 sm:px-4 sm:pt-4 sm:pb-4">
        <div className="scroll-quiet surface-card mx-auto h-full max-w-3xl overflow-y-auto rounded-[20px]">
          <div aria-hidden className="airmail sticky top-0 z-10 h-1.5 border-b border-line-subtle" />
          <article className="mx-auto max-w-[65ch] px-6 pt-8 pb-14 sm:px-10 sm:pt-12">
            <div className="t-stage" style={stage(0)}>
              <Link
                href="/"
                className="t-press t-hover-ink t-hover-nudge-left t-touch-target inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-sm text-ink-3"
              >
                <ArrowLeft size={14} className="t-nudge-icon" /> Back to your inbox
              </Link>
              <p className="mt-7 font-mono text-[11px] tracking-[0.2em] text-stamp uppercase">{eyebrow}</p>
              <h1 className="mt-2 font-display text-[clamp(2.3rem,5.5vw,3.6rem)] leading-[1.02] tracking-[-0.02em] text-balance">
                {title}
              </h1>
              <p className="mt-3 font-mono text-xs text-ink-3 tabular-nums">{updated}</p>
              <div className="mt-5 border-t border-dashed border-line-strong" />
            </div>

            <div className="t-stage" style={stage(1)}>
              {children}
            </div>

            <footer className="t-stage mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-line-strong pt-6 text-xs text-ink-3" style={stage(2)}>
              <span className="font-mono tracking-[0.12em] uppercase">Xelio · Poste Restante</span>
              <div className="flex items-center gap-4">
                <Link href="/" className="t-hover-ink transition-colors">
                  Inbox
                </Link>
                <Link href="/about" className="t-hover-ink transition-colors">
                  About
                </Link>
                <Link href="/privacy" className="t-hover-ink transition-colors">
                  Privacy
                </Link>
                <a
                  href="https://github.com/krey-yon/TempMail_fe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="t-hover-ink transition-colors"
                >
                  GitHub
                </a>
              </div>
            </footer>
          </article>
        </div>
      </main>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-[1.6rem] leading-tight text-balance text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-pretty text-ink-2 [&_a]:text-ink [&_a]:underline [&_a]:decoration-stamp/60 [&_a]:underline-offset-2 [&_a]:transition-colors [&_a]:hover:decoration-stamp [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}
