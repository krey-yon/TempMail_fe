"use client";

import { useEffect } from "react";
import { Landing } from "@/components/landing";
import { Mailbox } from "@/components/mailbox/mailbox";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/toaster";
import { useSession } from "@/lib/stores";

export function XelioApp() {
  const session = useSession();

  useEffect(() => {
    document.documentElement.toggleAttribute("data-session", session !== null);
  }, [session]);

  return (
    <Toaster>
      <div className="flex h-dvh flex-col overflow-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-stamp focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-stamp-ink focus:shadow-(--shadow-floating)"
        >
          Skip to main content
        </a>
        <SiteHeader />
        {session ? <Mailbox key={session.address} session={session} /> : <Landing />}
      </div>
    </Toaster>
  );
}
