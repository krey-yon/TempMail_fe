import Link from "next/link";
import { SiteNav } from "@/components/site-nav";

export function SiteHeader() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line-subtle px-4 sm:px-6 [view-transition-name:site-header]">
      <Link
        href="/"
        className="t-press t-hover-ink group flex items-baseline gap-2.5 rounded-lg py-1 pr-2 text-ink"
        aria-label="Xelio home"
      >
        <span className="font-display text-[26px] leading-none font-medium tracking-tight italic">Xelio</span>
        <span className="hidden font-mono text-[10px] tracking-[0.18em] text-ink-3 uppercase sm:inline">
          poste restante
        </span>
      </Link>
      <SiteNav />
    </header>
  );
}
