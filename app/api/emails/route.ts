import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const API_BASE = process.env.TEMPMAIL_API_URL || "https://api.xelio.me";

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function POST(request: Request) {
  const dashboardToken = process.env.DASHBOARD_CREATE_TOKEN?.trim() ?? "";
  if (!dashboardToken) {
    return NextResponse.json(
      { success: false, data: null, error: "Mailbox creation is unavailable" },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: "Invalid JSON" },
      { status: 400 },
    );
  }

  const payload = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const username = text(payload.username).trim();
  if (!username) {
    return NextResponse.json(
      { success: false, data: null, error: "Username is required" },
      { status: 400 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/api/emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-dashboard-token": dashboardToken,
      },
      body: JSON.stringify({
        username,
        turnstile_token: text(payload.turnstile_token),
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: "Mailbox service unavailable" },
      { status: 503 },
    );
  }

  const json = await upstream.json().catch(() => null);
  return NextResponse.json(
    json ?? { success: false, data: null, error: "Request failed" },
    { status: upstream.status },
  );
}
