"use server";

import { revalidatePath } from "next/cache";
import { assertAdminScope } from "@/lib/auth/require-admin";
import {
  buildMuseumVisitTicketUrl,
  generateMuseumVisitTicketId,
  generateMuseumVisitTicketQrPngBuffer,
} from "@/lib/july-museum-visit-2026";
import {
  listMuseumVisitRegistrationRows,
  updateMuseumVisitRowTicketAndEmail,
} from "@/lib/july-museum-visit-sheet";
import { sendMuseumVisitTicketEmail } from "@/lib/marketing/july-museum-visit-email";

const BATCH_LIMIT = 20;

export type MuseumVisitBackfillResult = {
  processed: number;
  emailed: number;
  remaining: number;
  errors: string[];
};

export async function runMuseumVisitTicketBackfill(): Promise<MuseumVisitBackfillResult> {
  const listed = await listMuseumVisitRegistrationRows();
  if (!listed.ok) {
    return { processed: 0, emailed: 0, remaining: 0, errors: [listed.message] };
  }

  const pending = listed.rows.filter((r) => Boolean(r.email) && (!r.ticketId || !r.ticketEmailedAt));
  const batch = pending.slice(0, BATCH_LIMIT);
  const errors: string[] = [];
  let emailed = 0;

  for (const row of batch) {
    const ticketId = row.ticketId || generateMuseumVisitTicketId();
    const ticketUrl = buildMuseumVisitTicketUrl(ticketId);
    let emailedAt: string | undefined;

    try {
      const qr = await generateMuseumVisitTicketQrPngBuffer(ticketUrl);
      const sent = await sendMuseumVisitTicketEmail({
        recipientEmail: row.email,
        fullName: row.fullName || "Participant",
        institutionName: row.institutionName || "—",
        phoneNumber: row.phoneNumber || "—",
        ticketId,
        ticketUrl,
        qrCodePngBuffer: qr,
      });
      if (sent.ok) {
        emailed += 1;
        emailedAt = new Date().toISOString();
      } else {
        errors.push(`${row.email}: ${sent.error}`);
      }
    } catch (e) {
      errors.push(`${row.email}: ${e instanceof Error ? e.message : "Email failed"}`);
    }

    const updated = await updateMuseumVisitRowTicketAndEmail(row.sheetRowNumber, ticketId, emailedAt);
    if (!updated.ok) {
      errors.push(`${row.email} (sheet): ${updated.message}`);
    }
  }

  revalidatePath("/admin/july-museum-visit");
  return {
    processed: batch.length,
    emailed,
    remaining: Math.max(0, pending.length - batch.length),
    errors,
  };
}

export async function issuePendingMuseumVisitTicketsAndEmails(): Promise<MuseumVisitBackfillResult> {
  await assertAdminScope("july_museum_visit");
  return runMuseumVisitTicketBackfill();
}
