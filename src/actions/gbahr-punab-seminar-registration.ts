"use server";

import type { ZodError } from "zod";
import {
  buildSeminarTicketUrl,
  generateSeminarTicketId,
  generateSeminarTicketQrPngBuffer,
} from "@/lib/gbahr-punab-seminar-2026";
import {
  appendSeminarRegistrationRow,
  isSeminarEmailRegistered,
  isSeminarSheetsConfigured,
  updateSeminarRowTicketAndEmail,
} from "@/lib/gbahr-punab-seminar-sheet";
import { sendSeminarTicketEmail } from "@/lib/marketing/gbahr-punab-seminar-email";
import {
  getJulyAwardUploadFile,
  isJulyAwardLogoImage,
  julyAwardLogoContentType,
} from "@/lib/marketing/july-award-nomination-upload";
import { getSiteSettingsMap } from "@/lib/repositories/site-settings-repository";
import { getSetting } from "@/lib/site-defaults";
import { ensureSupabasePublicObjectUrl, getGalleryBucket, sanitizeStorageFileName } from "@/lib/storage";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role";
import {
  echoSeminarFieldsFromFormData,
  SEMINAR_MAX_PHOTO_BYTES,
  seminarRegistrationSchema,
  type SeminarFieldValues,
} from "@/lib/validations/gbahr-punab-seminar";

export type SeminarRegistrationState = {
  success?: boolean;
  duplicateEmail?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  fieldValues?: SeminarFieldValues;
  ticketId?: string;
  ticketUrl?: string;
  photoUrl?: string;
};

function flattenFieldErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out;
}

async function uploadSeminarPhoto(file: File): Promise<{ url?: string; error?: string }> {
  try {
    const bytes = (await file.arrayBuffer()).byteLength;
    if (!Number.isFinite(bytes) || bytes <= 0) {
      return { error: "Could not read that image. Try choosing the file again." };
    }
    if (bytes > SEMINAR_MAX_PHOTO_BYTES) {
      return { error: "Participant photo must be 1 MB or smaller." };
    }
    if (!isJulyAwardLogoImage(file)) {
      return { error: "Photo must be JPEG, PNG, WebP, or GIF." };
    }

    const storage = createServiceRoleSupabase();
    const bucket = getGalleryBucket();
    const safe = sanitizeStorageFileName(file.name);
    const path = `gbahr-punab-seminar-2026/participants/${Date.now()}-${safe}`;
    const { error: upErr } = await storage.storage.from(bucket).upload(path, file, {
      upsert: false,
      contentType: julyAwardLogoContentType(file),
      cacheControl: "31536000",
    });
    if (upErr) {
      return { error: upErr.message };
    }
    const { data: pub } = storage.storage.from(bucket).getPublicUrl(path);
    return { url: ensureSupabasePublicObjectUrl(pub.publicUrl) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Photo upload failed." };
  }
}

export async function submitSeminarRegistration(
  _prev: SeminarRegistrationState,
  formData: FormData
): Promise<SeminarRegistrationState> {
  const fieldValues = echoSeminarFieldsFromFormData(formData);

  try {
    const settingsMap = await getSiteSettingsMap();
    if (getSetting(settingsMap, "gbahr_punab_seminar.registration_open") === "false") {
      return { error: "Registration is currently closed.", fieldValues };
    }

    if (!isSeminarSheetsConfigured()) {
      return { error: "Registration sheet is not configured yet.", fieldValues };
    }

    const raw = {
      guidelinesAck: formData.get("guidelinesAck")?.toString() ?? "",
      fullName: fieldValues.fullName,
      email: fieldValues.email,
      phoneNumber: fieldValues.phoneNumber,
      bloodGroup: fieldValues.bloodGroup,
      institutionName: fieldValues.institutionName,
      roleDesignation: fieldValues.roleDesignation,
      department: fieldValues.department,
      clubAffiliation: fieldValues.clubAffiliation,
      attendFullProgramme: formData.get("attendFullProgramme")?.toString() ?? "",
      heardAbout: fieldValues.heardAbout,
      heardAboutOther: fieldValues.heardAboutOther,
      mediaConsent: formData.get("mediaConsent")?.toString() ?? "",
      comments: fieldValues.comments,
    };

    const parsed = seminarRegistrationSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        error: "Please fix the highlighted fields.",
        fieldErrors: flattenFieldErrors(parsed.error),
        fieldValues,
      };
    }

    const photo = getJulyAwardUploadFile(formData, "photo");
    if (!photo) {
      return {
        error: "Participant photo is required (max 1 MB).",
        fieldErrors: { photo: "Participant photo is required (max 1 MB)." },
        fieldValues,
      };
    }

    if (await isSeminarEmailRegistered(parsed.data.email)) {
      return {
        duplicateEmail: true,
        error: "This email is already registered for the seminar.",
        fieldErrors: { email: "Already registered with this email." },
        fieldValues,
      };
    }

    const uploaded = await uploadSeminarPhoto(photo);
    if (!uploaded.url) {
      return {
        error: uploaded.error ?? "Photo upload failed.",
        fieldErrors: { photo: uploaded.error ?? "Photo upload failed." },
        fieldValues,
      };
    }

    const ticketId = generateSeminarTicketId();
    const ticketUrl = buildSeminarTicketUrl(ticketId);
    const heardAboutValue =
      parsed.data.heardAbout === "Other"
        ? `Other: ${parsed.data.heardAboutOther}`
        : parsed.data.heardAbout;

    const saved = await appendSeminarRegistrationRow({
      ticketId,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phoneNumber: parsed.data.phoneNumber,
      bloodGroup: parsed.data.bloodGroup,
      institutionName: parsed.data.institutionName,
      roleDesignation: parsed.data.roleDesignation,
      department: parsed.data.department,
      clubAffiliation: parsed.data.clubAffiliation,
      photoUrl: uploaded.url,
      attendFullProgramme: parsed.data.attendFullProgramme,
      heardAbout: heardAboutValue,
      mediaConsent: "Yes",
      comments: parsed.data.comments,
    });

    if (!saved.ok) {
      return { error: saved.message, fieldValues };
    }

    // Best-effort ticket email; registration is already persisted in Google Sheets.
    try {
      const qr = await generateSeminarTicketQrPngBuffer(ticketUrl);
      const sent = await sendSeminarTicketEmail({
        recipientEmail: parsed.data.email,
        fullName: parsed.data.fullName,
        institutionName: parsed.data.institutionName,
        phoneNumber: parsed.data.phoneNumber,
        ticketId,
        ticketUrl,
        qrCodePngBuffer: qr,
      });
      if (sent.ok && saved.sheetRowNumber) {
        await updateSeminarRowTicketAndEmail(saved.sheetRowNumber, ticketId, new Date().toISOString());
      }
    } catch {
      // Non-fatal: participant still receives ticketId/ticketUrl on confirmation screen.
    }

    return {
      success: true,
      ticketId,
      ticketUrl,
      photoUrl: uploaded.url,
    };
  } catch (e) {
    console.error("[gbahr-punab-seminar-registration] unexpected failure", e);
    return { error: "Something went wrong. Please try again.", fieldValues };
  }
}
