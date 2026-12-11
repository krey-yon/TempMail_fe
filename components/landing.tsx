"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, DiceFive, SpinnerGap, X } from "@phosphor-icons/react";
import { Envelope } from "@/components/envelope";
import { Turnstile, type TurnstileHandle } from "@/components/turnstile";
import { UsageBadge } from "@/components/usage-badge";
import { ApiError, createEmailAddress } from "@/lib/api";
import { addressPairs, morph } from "@/lib/morph";
import { sessionStore } from "@/lib/stores";
import { DOMAIN, randomUsername, usernameProblem } from "@/lib/username";
import { cn } from "@/lib/utils";

type Failure = { username: string; message: string } | null;

const CHECK_AGAIN = "Complete the verification check, then try again.";
const CHECK_FAILED = "Verification failed. Complete the check and try again.";
const CHECK_DOWN = "Verification is temporarily unavailable. Try again in a moment.";
const WIDGET_MISSING = "Could not load the verification widget.";
const TOKEN_WAIT_MS = 10_000;

const stage = (index: number) => ({ "--stage": index }) as CSSProperties;

function turnstileToken(form: HTMLFormElement | null): string {
  return form?.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')?.value.trim() ?? "";
}

function resetTurnstile() {
  window.turnstile?.reset();
}

function waitForFreshToken(form: HTMLFormElement, spent: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      const token = turnstileToken(form);
      if (token && token !== spent) {
        window.clearInterval(timer);
        resolve(token);
        return;
      }
      if (Date.now() - started >= TOKEN_WAIT_MS) {
        window.clearInterval(timer);
        reject(new Error("turnstile-timeout"));
      }
    }, 200);
  });
}

function inlineError(error: unknown): string {
  if (!(error instanceof ApiError)) return "Could not create that address.";
  if (error.code === "turnstile_missing") return CHECK_AGAIN;
  if (error.code === "turnstile_failed") return CHECK_FAILED;
  if (error.code === "turnstile_unavailable") return CHECK_DOWN;
  if (error.status === 409) return "That username is already taken.";
  if (error.status === 400) return "That username cannot be used.";
  return "Could not create that address.";
}

async function create(formData: FormData, form: HTMLFormElement | null): Promise<Failure> {
  const username = String(formData.get("username") ?? "");
  const problem = username ? usernameProblem(username) : "Pick a username first.";
  if (problem) return { username, message: problem };

  const token = turnstileToken(form);
  if (!token) return { username, message: CHECK_AGAIN };

  const open = (nextToken: string) => createEmailAddress(username, nextToken);

  try {
    const session = await open(token);
    morph(() => sessionStore.set(session), { from: addressPairs("landing"), to: () => addressPairs("mailbox") });
    return null;
  } catch (error) {
    resetTurnstile();
    if (error instanceof ApiError && error.code === "turnstile_failed" && form) {
      try {
        const nextToken = await waitForFreshToken(form, token);
        const session = await open(nextToken);
        morph(() => sessionStore.set(session), { from: addressPairs("landing"), to: () => addressPairs("mailbox") });
        return null;
      } catch (retryError) {
        resetTurnstile();
        return { username, message: inlineError(retryError) };
      }
    }
    return { username, message: inlineError(error) };
  }
}

const FEATURES = ["No sign-up", "24-hour inbox", "Delete any time"];

export function Landing() {
  const [username, setUsername] = useState("");
  const [diceSpin, setDiceSpin] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [widgetMissing, setWidgetMissing] = useState(false);
  const turnstile = useRef<TurnstileHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [failure, submit, pending] = useActionState(
    (_prev: Failure, formData: FormData) => create(formData, formRef.current),
    null,
  );
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, []);

  const message =
    usernameProblem(username) ??
    (widgetMissing ? WIDGET_MISSING : null) ??
    (failure?.username === username ? failure.message : null);

  const rollUsername = () => {
    setUsername(randomUsername());
    setDiceSpin((n) => n + 1);
  };

  const clearUsername = () => {
    setUsername("");
    input.current?.focus();
  };

  return (
    <main id="main-content" data-landing className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-10 lg:px-16 lg:py-8">
      <div className="mx-auto grid min-h-full max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
        <section className="mx-auto w-full max-w-xl lg:mx-0">
          <div className="t-stage" style={stage(0)}>
            <Envelope
              username={username}
              className="mb-6 max-w-[290px] rotate-1 short:hidden lg:hidden"
            />
            <p className="mb-3.5 font-mono text-[11px] tracking-[0.2em] text-ink-2 uppercase tiny:mb-2">
              <span className="text-stamp">Xelio</span> · Temporary email
            </p>
            <h1 className="font-display text-[clamp(2.45rem,6vw,5.4rem)] leading-[0.94] font-normal tracking-[-0.025em] text-balance tiny:text-[2.25rem]">
              Mail that <em className="text-stamp">forgets</em> you were here.
            </h1>
          </div>

          <p className="t-stage mt-5 max-w-md text-[15px] leading-relaxed text-pretty text-ink-2 sm:text-base tiny:mt-3 tiny:text-sm" style={stage(1)}>
            Catch the code. Skip the spam. Gone in 24 hours.
          </p>

          <form
            ref={formRef}
            action={submit}
            noValidate
            className="t-stage mt-7 tiny:mt-5"
            style={stage(2)}
            aria-label="Create an address"
          >
            <div className="flex flex-col gap-3">
              {/* Outer radius 16px = inner control radius 10px + 6px padding */}
              <div
                data-morph-fallback="addr-card"
                data-invalid={message ? "true" : undefined}
                className="landing-input-shell flex min-h-14 min-w-0 items-center gap-1.5 rounded-2xl bg-raised p-1.5 pl-4"
              >
                <label htmlFor="username" className="sr-only">
                  Username
                </label>
                <input
                  ref={input}
                  data-morph-fallback="addr-text"
                  id="username"
                  name="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ""))}
                  placeholder="yourname"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={40}
                  disabled={pending}
                  aria-invalid={message ? true : undefined}
                  aria-describedby="username-note"
                  className="min-w-0 flex-1 bg-transparent font-mono text-[15px] text-ink outline-none placeholder:text-ink-3 focus-visible:outline-none"
                />
                <span className="shrink-0 font-mono text-[14.5px] text-ink-3 select-none">@{DOMAIN}</span>
                {username && !pending ? (
                  <button
                    type="button"
                    onClick={clearUsername}
                    aria-label="Clear username"
                    title="Clear username"
                    className="t-press-icon t-hover-desk t-touch-target grid size-9 shrink-0 place-items-center rounded-[10px] text-ink-3"
                  >
                    <X size={15} weight="bold" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={rollUsername}
                  disabled={pending}
                  aria-label="Suggest a random username"
                  title="Suggest a random username"
                  className="t-press-icon t-hover-desk t-touch-target grid size-10 shrink-0 place-items-center rounded-[10px] text-ink-2 disabled:opacity-45"
                >
                  <DiceFive
                    size={20}
                    className="transition-transform duration-300 ease-(--ease-out-quart)"
                    style={{ transform: `rotate(${diceSpin * 90}deg)` }}
                  />
                </button>
              </div>

              <Turnstile ref={turnstile} onToken={setTurnstileToken} onWidgetMissing={setWidgetMissing} />

              <button
                type="submit"
                disabled={pending || !turnstileToken}
                aria-busy={pending || undefined}
                title={turnstileToken ? undefined : "Complete the verification check first"}
                className="t-press t-hover-primary t-hover-nudge-right btn-primary-stamp group inline-grid h-12 w-full items-center justify-center self-start rounded-xl pr-[18px] pl-5 text-[15px] font-medium disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <span
                  data-visible={!pending ? "true" : "false"}
                  className="t-icon-swap gap-2"
                >
                  <span>Open inbox</span>
                  <ArrowRight size={17} className="t-nudge-icon" />
                </span>
                <span
                  data-visible={pending ? "true" : "false"}
                  className="t-icon-swap gap-2"
                >
                  <SpinnerGap size={17} className="animate-spin" />
                  <span>Opening…</span>
                </span>
              </button>
            </div>

            <div className="mt-2.5 flex min-h-5 items-baseline justify-between gap-3">
              <p
                id="username-note"
                role={message ? "alert" : undefined}
                className={cn("text-sm text-pretty", message ? "text-stamp" : "text-ink-3")}
              >
                {message ?? "3–32 characters: a–z, 0–9, hyphen, underscore."}
              </p>
              {widgetMissing ? (
                <button
                  type="button"
                  onClick={() => turnstile.current?.reload()}
                  className="t-press t-touch-target shrink-0 rounded-md px-2 py-0.5 text-sm font-medium text-stamp"
                >
                  Retry
                </button>
              ) : null}
            </div>
          </form>

          <div className="t-stage" style={stage(3)}>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-[0.12em] text-ink-2 uppercase tiny:hidden">
              {FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span aria-hidden className="size-1 rotate-45 bg-stamp" />
                  {f}
                </li>
              ))}
            </ul>
            <UsageBadge />
          </div>
        </section>

        <aside aria-hidden className="t-stage hidden lg:block" style={stage(2)}>
          <Envelope username={username} className="max-w-[600px]" />
        </aside>
      </div>
    </main>
  );
}
