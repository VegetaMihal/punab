"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import {
  findMuseumVisitByTicketId,
  listMuseumVisitRegistrationRows,
  markMuseumVisitCheckedIn,
  type MuseumVisitRegistrationRow,
} from "@/lib/july-museum-visit-sheet";

const VOLUNTEER_COOKIE = "july_museum_visit_volunteer";

function configuredPasscode(): string | null {
  return (
    process.env.JULY_MUSEUM_VISIT_VOLUNTEER_PASSCODE?.trim() ||
    process.env.GBAHR_PUNAB_SEMINAR_VOLUNTEER_PASSCODE?.trim() ||
    process.env.JULY_AWARD_VOLUNTEER_PASSCODE?.trim() ||
    null
  );
}

export type MuseumVisitPasscodeState = { error?: string };

export async function submitMuseumVisitVolunteerPasscode(
  _prev: MuseumVisitPasscodeState,
  formData: FormData
): Promise<MuseumVisitPasscodeState> {
  const expected = configuredPasscode();
  if (!expected) {
    return {
      error: "Volunteer access is not configured. Set JULY_MUSEUM_VISIT_VOLUNTEER_PASSCODE.",
    };
  }
  const entered = formData.get("passcode")?.toString().trim() ?? "";
  if (entered !== expected) {
    return { error: "Incorrect passcode." };
  }
  const jar = await cookies();
  jar.set(VOLUNTEER_COOKIE, "ok", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 16,
    path: "/",
  });
  return {};
}

export async function isMuseumVisitVolunteerAuthenticated(): Promise<boolean> {
  const expected = configuredPasscode();
  if (!expected) return false;
  const jar = await cookies();
  return jar.get(VOLUNTEER_COOKIE)?.value === "ok";
}

export async function logoutMuseumVisitVolunteer(): Promise<void> {
  const jar = await cookies();
  jar.delete(VOLUNTEER_COOKIE);
}

export async function getPublicMuseumVisitTicketStatus(
  ticketId: string
): Promise<{ found: boolean; ticketId: string; checkedInAt: string }> {
  const parsed = z.string().trim().min(1).safeParse(ticketId);
  if (!parsed.success) return { found: false, ticketId, checkedInAt: "" };
  const row = await findMuseumVisitByTicketId(parsed.data);
  if (!row) return { found: false, ticketId: parsed.data, checkedInAt: "" };
  return { found: true, ticketId: row.ticketId, checkedInAt: row.checkedInAt };
}

export type MuseumVisitTicketLookupResult =
  | { found: false; error?: string }
  | { found: true; participant: MuseumVisitRegistrationRow };

export async function lookupMuseumVisitTicket(ticketId: string): Promise<MuseumVisitTicketLookupResult> {
  if (!(await isMuseumVisitVolunteerAuthenticated())) {
    return { found: false, error: "Volunteer passcode required." };
  }
  const parsed = z.string().trim().min(1).safeParse(ticketId);
  if (!parsed.success) return { found: false };
  const participant = await findMuseumVisitByTicketId(parsed.data);
  if (!participant) return { found: false };
  return { found: true, participant };
}

export async function checkInMuseumVisitTicket(
  ticketId: string
): Promise<{ ok: true; checkedInAt: string } | { ok: false; error: string }> {
  if (!(await isMuseumVisitVolunteerAuthenticated())) {
    return { ok: false, error: "Volunteer passcode required." };
  }
  const parsed = z.string().trim().min(1).safeParse(ticketId);
  if (!parsed.success) return { ok: false, error: "Invalid ticket ID." };

  const participant = await findMuseumVisitByTicketId(parsed.data);
  if (!participant) return { ok: false, error: "Ticket not found." };
  if (participant.checkedInAt) return { ok: true, checkedInAt: participant.checkedInAt };

  const res = await markMuseumVisitCheckedIn(participant.sheetRowNumber, "volunteer");
  if (!res.ok) return { ok: false, error: res.message };
  return { ok: true, checkedInAt: res.checkedInAt };
}

export async function searchMuseumVisitTickets(
  query: string
): Promise<{ rows: MuseumVisitRegistrationRow[]; error?: string }> {
  if (!(await isMuseumVisitVolunteerAuthenticated())) {
    return { rows: [], error: "Volunteer passcode required." };
  }
  const res = await listMuseumVisitRegistrationRows();
  if (!res.ok) return { rows: [], error: res.message };
  const q = query.trim().toLowerCase();
  if (!q) return { rows: res.rows };
  return {
    rows: res.rows
      .filter(
        (r) =>
          r.ticketId.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phoneNumber.toLowerCase().includes(q) ||
          r.institutionName.toLowerCase().includes(q)
      )
      .slice(0, 50),
  };
}
