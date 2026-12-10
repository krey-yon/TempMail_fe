"use client";

import { MoonStars, Sun } from "@phosphor-icons/react";
import { themeStore, useTheme } from "@/lib/stores";

export function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => themeStore.set(next)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="t-press-icon t-hover-surface t-touch-target grid size-9 place-items-center rounded-full text-ink-2"
    >
      <span className="grid size-[18px] place-items-center">
        <span
          data-visible={theme === "dark" ? "true" : "false"}
          className="t-icon-swap"
          style={theme === "dark" ? undefined : { transform: "scale(0.84) rotate(-40deg)" }}
        >
          <Sun size={18} weight="regular" />
        </span>
        <span
          data-visible={theme === "light" ? "true" : "false"}
          className="t-icon-swap"
          style={theme === "light" ? undefined : { transform: "scale(0.84) rotate(40deg)" }}
        >
          <MoonStars size={18} weight="regular" />
        </span>
      </span>
    </button>
  );
}
