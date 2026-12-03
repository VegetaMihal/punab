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
 * GET /api/cron/july-museum-visit-tickets — called by the Vercel cron (vercel.json).
 * Auth: `Authorization: Bearer` matching CRON_SECRET (Vercel cron sends this automatically).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }

  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!bearer || !safeEqual(bearer, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runMuseumVisitTicketBackfill();
  return NextResponse.json(result);
}
