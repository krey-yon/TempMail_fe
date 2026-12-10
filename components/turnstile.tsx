"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { useTheme, type Theme } from "@/lib/stores";

/** Public widget key. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` overrides it for local UI work. */
export const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "0x4AAAAAAFpK7cF3T0CInpf3";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";
const SCRIPT_MARK = "script[data-turnstile]";
const LOAD_WAIT_MS = 10_000;

export type TurnstileHandle = {
  reload: () => void;
};

type RenderOptions = {
  sitekey: string;
  action: string;
  theme: Theme;
  language: "auto";
  size: "flexible";
};

type TurnstileApi = {
  render: (container: HTMLElement, options: RenderOptions) => string;
  reset: (widgetId?: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

function alreadyRendered(el: HTMLElement) {
  return !!el.querySelector("iframe, input[name='cf-turnstile-response']");
}

function paint(el: HTMLElement, theme: Theme) {
  const api = window.turnstile;
  if (!api || alreadyRendered(el)) return;
  api.render(el, {
    sitekey: el.dataset.sitekey || TURNSTILE_SITE_KEY,
    action: "create",
    theme,
    language: "auto",
    size: "flexible",
  });
}

export function Turnstile({
  ref,
  onToken,
  onWidgetMissing,
}: {
  ref?: Ref<TurnstileHandle>;
  onToken: (token: string) => void;
  onWidgetMissing: (missing: boolean) => void;
}) {
  const theme = useTheme();
  const host = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  const onWidgetMissingRef = useRef(onWidgetMissing);
  const [attempt, setAttempt] = useState(0);
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const renderedThemeRef = useRef<Theme>(theme);

  useEffect(() => {
    onTokenRef.current = onToken;
    onWidgetMissingRef.current = onWidgetMissing;
  }, [onToken, onWidgetMissing]);

  useImperativeHandle(
    ref,
    () => ({
      reload() {
        document.querySelector(SCRIPT_MARK)?.remove();
        host.current?.replaceChildren();
        delete window.turnstile;
        onWidgetMissingRef.current(false);
        setReady(false);
        setToken("");
        onTokenRef.current("");
        setAttempt((n) => n + 1);
      },
    }),
    [],
  );

  // Re-render in the matching theme only when no verification token has been acquired yet.
  useEffect(() => {
    if (renderedThemeRef.current === theme) return;
    renderedThemeRef.current = theme;
    if (token) return;
    const el = host.current;
    if (!el || !window.turnstile) return;
    el.replaceChildren();
    paint(el, theme);
  }, [theme, token]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    const show = () => {
      if (!cancelled) {
        renderedThemeRef.current = theme;
        paint(el, theme);
      }
    };

    if (window.turnstile) {
      show();
      return () => {
        cancelled = true;
      };
    }

    let script = document.querySelector<HTMLScriptElement>(SCRIPT_MARK);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "true";
      document.head.appendChild(script);
    }
    const fail = () => {
      if (!cancelled) onWidgetMissingRef.current(true);
    };
    script.addEventListener("load", show);
    script.addEventListener("error", fail);
    return () => {
      cancelled = true;
      script?.removeEventListener("load", show);
      script?.removeEventListener("error", fail);
    };
  }, [attempt, theme]);

  useEffect(() => {
    const seen = { value: "" };
    const read = () => {
      const el = host.current;
      if (!el) return;
      const hasFrame = !!el.querySelector("iframe");
      if (hasFrame !== ready) setReady(hasFrame);
      const value = el.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')?.value.trim() ?? "";
      if (value === seen.value) return;
      seen.value = value;
      setToken(value);
      onTokenRef.current(value);
      if (value) onWidgetMissingRef.current(false);
    };
    read();
    const timer = window.setInterval(read, 300);
    return () => window.clearInterval(timer);
  }, [attempt, ready]);

  useEffect(() => {
    if (token) return;
    const timer = window.setTimeout(() => {
      if (!host.current?.querySelector("iframe")) onWidgetMissingRef.current(true);
    }, LOAD_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [token, attempt]);

  return (
    <div className="relative w-full max-w-full overflow-hidden rounded-xl">
      {!ready && (
        <div
          aria-hidden
          className="t-skeleton pointer-events-none absolute inset-0 rounded-xl opacity-55"
        />
      )}
      <div
        ref={host}
        className="cf-turnstile relative min-h-[65px] w-full overflow-x-auto"
        data-sitekey={TURNSTILE_SITE_KEY}
        data-action="create"
        data-theme={theme}
        data-language="auto"
        data-size="flexible"
      />
    </div>
  );
}
