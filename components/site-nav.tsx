"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { GithubLogo } from "@phosphor-icons/react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
] as const;

export function SiteNav() {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  const activeIndex = LINKS.findIndex((item) => item.href === pathname);

  useLayoutEffect(() => {
    const update = () => {
      if (activeIndex < 0) {
        setPill(null);
        return;
      }
      const el = linkRefs.current[activeIndex];
      const container = containerRef.current;
      if (!el || !container) {
        setPill(null);
        return;
      }
      const containerRect = container.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setPill({
        left: elRect.left - containerRect.left,
        width: elRect.width,
      });
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [activeIndex, pathname]);

  return (
    <nav className="flex items-center gap-1" aria-label="Site">
      <div ref={containerRef} className="relative flex items-center gap-0.5">
        {pill && (
          <span
            aria-hidden
            className="t-tabs-pill pointer-events-none absolute inset-y-0 left-0 rounded-full bg-raised shadow-[0_0_0_1px_var(--line-subtle)]"
            style={{
              width: pill.width,
              transform: `translateX(${pill.left}px)`,
            }}
          />
        )}
        {LINKS.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <Link
              key={item.href}
              ref={(el) => {
                linkRefs.current[idx] = el;
              }}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "t-press t-touch-target relative z-10 rounded-full px-3 py-1.5 text-sm font-medium",
                active ? "text-ink" : "t-hover-surface text-ink-2",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <span aria-hidden className="mx-1 h-4 w-px bg-line-subtle" />

      <a
        href="https://github.com/krey-yon/TempMail_fe"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Source on GitHub"
        title="Source on GitHub"
        className="t-press-icon t-hover-surface t-touch-target grid size-9 place-items-center rounded-full text-ink-2"
      >
        <GithubLogo size={18} />
      </a>
      <ThemeToggle />
    </nav>
  );
}
