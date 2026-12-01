"use server";

import { revalidatePath } from "next/cache";
import { assertAdminScope } from "@/lib/auth/require-admin";
import {
  buildSeminarTicketUrl,
  generateSeminarTicketId,
  generateSeminarTicketQrPngBuffer,
} from "@/lib/gbahr-punab-seminar-2026";
import {
  listSeminarRegistrationRows,
  updateSeminarRowTicketAndEmail,
} from "@/lib/gbahr-punab-seminar-sheet";
import { sendSeminarTicketEmail } from "@/lib/marketing/gbahr-punab-seminar-email";

const BATCH_LIMIT = 20;

export type SeminarBackfillResult = {
  processed: number;
  emailed: number;
  remaining: number;
  errors: string[];
};

export async function issuePendingSeminarTicketsAndEmails(): Promise<SeminarBackfillResult> {
  await assertAdminScope("gbahr_punab_seminar");
  const listed = await listSeminarRegistrationRows();
  if (!listed.ok) {
    return { processed: 0, emailed: 0, remaining: 0, errors: [listed.message] };
  }

  const pending = listed.rows.filter((r) => Boolean(r.email) && (!r.ticketId || !r.ticketEmailedAt));
  const batch = pending.slice(0, BATCH_LIMIT);
  const errors: string[] = [];
  let emailed = 0;

  for (const row of batch) {
    const ticketId = row.ticketId || generateSeminarTicketId();
    const ticketUrl = buildSeminarTicketUrl(ticketId);
    let emailedAt: string | undefined;

    try {
      const qr = await generateSeminarTicketQrPngBuffer(ticketUrl);
      const sent = await sendSeminarTicketEmail({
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

    const updated = await updateSeminarRowTicketAndEmail(row.sheetRowNumber, ticketId, emailedAt);
    if (!updated.ok) {
      errors.push(`${row.email} (sheet): ${updated.message}`);
    }
  }

  revalidatePath("/admin/gbahr-punab-seminar");
  return {
    processed: batch.length,
    emailed,
    remaining: Math.max(0, pending.length - batch.length),
    errors,
  };
}
