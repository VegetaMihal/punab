"use server";

import type { ZodError } from "zod";
import {
  buildMuseumVisitTicketUrl,
  generateMuseumVisitTicketId,
  generateMuseumVisitTicketQrPngBuffer,
} from "@/lib/july-museum-visit-2026";
import {
  appendMuseumVisitRegistrationRow,
  isMuseumVisitEmailRegistered,
  isMuseumVisitSheetsConfigured,
  updateMuseumVisitRowTicketAndEmail,
} from "@/lib/july-museum-visit-sheet";
import { sendMuseumVisitTicketEmail } from "@/lib/marketing/july-museum-visit-email";
import { getPublicSettings } from "@/lib/data/site-content";
import { getSetting } from "@/lib/site-defaults";
import {
  echoMuseumVisitFieldsFromFormData,
  museumVisitRegistrationSchema,
  type MuseumVisitFieldValues,
} from "@/lib/validations/july-museum-visit";

export type MuseumVisitRegistrationState = {
  success?: boolean;
  duplicateEmail?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  fieldValues?: MuseumVisitFieldValues;
  ticketId?: string;
  ticketUrl?: string;
};

function flattenFieldErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out;
}

export async function submitMuseumVisitRegistration(
  _prev: MuseumVisitRegistrationState,
  formData: FormData
): Promise<MuseumVisitRegistrationState> {
  const fieldValues = echoMuseumVisitFieldsFromFormData(formData);

  try {
    const settingsMap = await getPublicSettings();
    if (getSetting(settingsMap, "july_museum_visit.registration_open") === "false") {
      return { error: "Registration is currently closed.", fieldValues };
    }

    if (!isMuseumVisitSheetsConfigured()) {
      return { error: "Registration sheet is not configured yet.", fieldValues };
    }

    const raw = {
      guidelinesAck: formData.get("guidelinesAck")?.toString() ?? "",
      fullName: fieldValues.fullName,
      email: fieldValues.email,
      phoneNumber: fieldValues.phoneNumber,
      institutionName: fieldValues.institutionName,
    };

    const parsed = museumVisitRegistrationSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        error: "Please fix the highlighted fields.",
        fieldErrors: flattenFieldErrors(parsed.error),
        fieldValues,
      };
    }

    if (await isMuseumVisitEmailRegistered(parsed.data.email)) {
      return {
        duplicateEmail: true,
        error: "This email is already registered for the museum visit.",
        fieldErrors: { email: "Already registered with this email." },
        fieldValues,
      };
    }

    const ticketId = generateMuseumVisitTicketId();
    const ticketUrl = buildMuseumVisitTicketUrl(ticketId);

    const saved = await appendMuseumVisitRegistrationRow({
      ticketId,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phoneNumber: parsed.data.phoneNumber,
      institutionName: parsed.data.institutionName,
    });

    if (!saved.ok) {
      return { error: saved.message, fieldValues };
    }

    // Best-effort ticket email; registration is already persisted in Google Sheets.
    try {
      const qr = await generateMuseumVisitTicketQrPngBuffer(ticketUrl);
      const sent = await sendMuseumVisitTicketEmail({
        recipientEmail: parsed.data.email,
        fullName: parsed.data.fullName,
        institutionName: parsed.data.institutionName,
        phoneNumber: parsed.data.phoneNumber,
        ticketId,
        ticketUrl,
        qrCodePngBuffer: qr,
      });
      if (sent.ok && saved.sheetRowNumber) {
        await updateMuseumVisitRowTicketAndEmail(saved.sheetRowNumber, ticketId, new Date().toISOString());
      }
    } catch {
      // Non-fatal: participant still receives ticketId/ticketUrl on confirmation screen.
    }

    return {
      success: true,
      ticketId,
      ticketUrl,
    };
  } catch (e) {
    console.error("[july-museum-visit-registration] unexpected failure", e);
    return { error: "Something went wrong. Please try again.", fieldValues };
  }
}
