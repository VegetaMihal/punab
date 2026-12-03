import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runMuseumVisitTicketBackfill } from "@/actions/july-museum-visit-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/**
 * POST /api/webhooks/july-museum-visit-new-row — called by the Google Apps Script
 * "on form submit" trigger bound to the registration sheet, for near-instant ticket emails.
 * Auth: `x-webhook-secret` header matching CRON_SECRET (already set on Vercel for other crons).
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 503 });
  }

  const header = req.headers.get("x-webhook-secret") ?? "";
  if (!header || !safeEqual(header, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runMuseumVisitTicketBackfill();
  return NextResponse.json(result);
}
