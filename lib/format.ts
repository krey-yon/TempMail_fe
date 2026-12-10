export function relativeTime(then: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return new Date(then).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function fullDate(time: number): string {
  return new Date(time).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const DAY_MS = 86_400_000;

export function formatRemaining(createdAt: string, now: number): string | null {
  if (!now || !createdAt) return null;
  const iso = createdAt.includes("T") ? createdAt : createdAt.replace(" ", "T");
  const createdMs = Date.parse(/Z|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(createdMs)) return null;

  const remainingMs = createdMs + DAY_MS - now;
  if (remainingMs <= 0) return null;

  const totalMinutes = Math.ceil(remainingMs / 60_000);
  if (totalMinutes <= 1) return "< 1m left";
  if (totalMinutes < 60) return `${totalMinutes}m left`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}m left` : `${hours}h left`;
}
