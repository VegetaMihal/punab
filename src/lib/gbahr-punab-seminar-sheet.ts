import { JWT } from "google-auth-library";
import { google } from "googleapis";

export const SEMINAR_DEFAULT_TAB = "registrations";

export const SEMINAR_SHEET_HEADER_ROW: string[] = [
  "Submitted at (UTC)",
  "Ticket ID",
  "Full name",
  "Email",
  "WhatsApp",
  "Blood group",
  "Institution",
  "Role / Designation",
  "Department",
  "Club affiliation",
  "Photo URL",
  "Full programme",
  "Heard about",
  "Media consent",
  "Comments",
  "Checked in at (UTC)",
  "Checked in via",
  "Ticket emailed at (UTC)",
];

function columnLetter(oneBasedIndex: number): string {
  let n = oneBasedIndex;
  let s = "";
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function quoteTab(tab: string): string {
  return `'${tab.replace(/'/g, "''")}'`;
}

/** Retries transient Google Sheets 429/5xx bursts with jittered backoff. */
async function withSheetRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 4; i++) {
    try {
      return await fn();
    } catch (e: unknown) {
      const code = (e as { code?: number; status?: number })?.code ?? (e as { status?: number })?.status;
      if (i === 3 || (code !== 429 && code !== 500 && code !== 503)) throw e;
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, i) + Math.floor(Math.random() * 250)));
    }
  }
  return fn();
}

function getJwtClient(): JWT | null {
  const client_email = process.env.GOOGLE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const private_key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!client_email || !private_key) return null;
  return new JWT({
    email: client_email,
    key: private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

export function getSeminarSpreadsheetId(): string | null {
  return process.env.GBAHR_PUNAB_SEMINAR_GOOGLE_SHEET_ID?.trim() || null;
}

export function isSeminarSheetsConfigured(): boolean {
  return Boolean(getJwtClient() && getSeminarSpreadsheetId());
}

async function getSheetsClient() {
  const jwt = getJwtClient();
  const spreadsheetId = getSeminarSpreadsheetId();
  if (!jwt || !spreadsheetId) {
    throw new Error("Seminar Google Sheets env is not configured.");
  }
  await jwt.authorize();
  return { sheets: google.sheets({ version: "v4", auth: jwt }), spreadsheetId };
}

async function resolveSheetTab(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string
): Promise<string> {
  const explicit = process.env.GBAHR_PUNAB_SEMINAR_SHEET_TAB?.trim();
  if (explicit) return explicit;
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: "sheets.properties.title" });
  const titles = (meta.data.sheets ?? []).map((s) => s.properties?.title).filter((t): t is string => Boolean(t));
  if (titles.includes(SEMINAR_DEFAULT_TAB)) return SEMINAR_DEFAULT_TAB;
  if (titles.includes("Form Responses 1")) return "Form Responses 1";
  return titles[0] ?? SEMINAR_DEFAULT_TAB;
}

type ColumnMap = {
  submittedAt: number;
  ticketId: number;
  fullName: number;
  email: number;
  fallbackEmail: number;
  phoneNumber: number;
  bloodGroup: number;
  institutionName: number;
  roleDesignation: number;
  department: number;
  clubAffiliation: number;
  photoUrl: number;
  attendFullProgramme: number;
  heardAbout: number;
  mediaConsent: number;
  comments: number;
  checkedInAt: number;
  checkedInVia: number;
  ticketEmailedAt: number;
  totalCols: number;
};

function findCol(headers: string[], patterns: RegExp[]): number {
  for (const pat of patterns) {
    const idx = headers.findIndex((h) => pat.test(h));
    if (idx !== -1) return idx;
  }
  return -1;
}

function buildColumnMap(headers: string[]): ColumnMap {
  const norm = headers.map((h) => h.trim().toLowerCase());
  const emailAddressIdx = norm.findIndex((h) => h === "email address");
  const plainEmailIdx = norm.findIndex((h) => h === "email");
  return {
    submittedAt: findCol(norm, [/^timestamp$/, /^submitted at/]),
    ticketId: findCol(norm, [/^ticket id$/]),
    fullName: findCol(norm, [/^full name$/]),
    email: emailAddressIdx !== -1 ? emailAddressIdx : plainEmailIdx,
    fallbackEmail: plainEmailIdx !== -1 && plainEmailIdx !== emailAddressIdx ? plainEmailIdx : -1,
    phoneNumber: findCol(norm, [/whatsapp/, /^phone$/, /contact number/]),
    bloodGroup: findCol(norm, [/blood group/]),
    institutionName: findCol(norm, [/institution/, /university/]),
    roleDesignation: findCol(norm, [/role/, /designation/, /affiliation.*designation/]),
    department: findCol(norm, [/^department$/]),
    clubAffiliation: findCol(norm, [/club affiliation/]),
    photoUrl: findCol(norm, [/photo/]),
    attendFullProgramme: findCol(norm, [/full programme/]),
    heardAbout: findCol(norm, [/hear about/, /^heard about$/]),
    mediaConsent: findCol(norm, [/media.*consent/]),
    comments: findCol(norm, [/^comments?$/]),
    checkedInAt: findCol(norm, [/^checked in at/]),
    checkedInVia: findCol(norm, [/^checked in via$/]),
    ticketEmailedAt: findCol(norm, [/^ticket emailed at/]),
    totalCols: headers.length,
  };
}

/** Ensures Row 1 has headers (writes full header if empty, or appends missing system columns for existing Google Form sheets). */
async function ensureHeadersAndMap(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string,
  tab: string
): Promise<ColumnMap> {
  const q = quoteTab(tab);
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${q}!1:1` });
  const existing = (res.data.values?.[0] ?? []).map((v) => String(v ?? "").trim());

  if (existing.length === 0 || !existing[0]) {
    const last = columnLetter(SEMINAR_SHEET_HEADER_ROW.length);
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${q}!A1:${last}1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [SEMINAR_SHEET_HEADER_ROW] },
    });
    return buildColumnMap(SEMINAR_SHEET_HEADER_ROW);
  }

  const requiredSystemCols = [
    "Ticket ID",
    "Checked in at (UTC)",
    "Checked in via",
    "Ticket emailed at (UTC)",
  ];
  const updated = [...existing];
  let changed = false;
  for (const colName of requiredSystemCols) {
    if (!updated.some((h) => h.toLowerCase() === colName.toLowerCase())) {
      updated.push(colName);
      changed = true;
    }
  }
  if (changed) {
    const last = columnLetter(updated.length);
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${q}!A1:${last}1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [updated] },
    });
  }
  return buildColumnMap(updated);
}

const META_TTL_MS = 5 * 60 * 1000;
const ROWS_TTL_MS = 10 * 1000;
let cachedMeta: { spreadsheetId: string; tab: string; map: ColumnMap; at: number } | null = null;
let cachedRows: { spreadsheetId: string; rows: SeminarRegistrationRow[]; at: number } | null = null;

function invalidateRowsCache() {
  cachedRows = null;
}

async function getSheetMeta(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string
): Promise<{ tab: string; map: ColumnMap }> {
  const now = Date.now();
  if (cachedMeta && cachedMeta.spreadsheetId === spreadsheetId && now - cachedMeta.at < META_TTL_MS) {
    return { tab: cachedMeta.tab, map: cachedMeta.map };
  }
  const tab = await resolveSheetTab(sheets, spreadsheetId);
  const map = await ensureHeadersAndMap(sheets, spreadsheetId, tab);
  cachedMeta = { spreadsheetId, tab, map, at: now };
  return { tab, map };
}

export type SeminarRegistrationRow = {
  sheetRowNumber: number;
  submittedAt: string;
  ticketId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  bloodGroup: string;
  institutionName: string;
  roleDesignation: string;
  department: string;
  clubAffiliation: string;
  photoUrl: string;
  attendFullProgramme: string;
  heardAbout: string;
  mediaConsent: string;
  comments: string;
  checkedInAt: string;
  checkedInVia: string;
  ticketEmailedAt: string;
};

function rowFromCells(cells: string[], sheetRowNumber: number, map: ColumnMap): SeminarRegistrationRow {
  const c = (idx: number) => (idx >= 0 ? (cells[idx] ?? "").trim() : "");
  const primaryEmail = c(map.email);
  return {
    sheetRowNumber,
    submittedAt: c(map.submittedAt),
    ticketId: c(map.ticketId),
    fullName: c(map.fullName),
    email: primaryEmail || c(map.fallbackEmail),
    phoneNumber: c(map.phoneNumber),
    bloodGroup: c(map.bloodGroup),
    institutionName: c(map.institutionName),
    roleDesignation: c(map.roleDesignation),
    department: c(map.department),
    clubAffiliation: c(map.clubAffiliation),
    photoUrl: c(map.photoUrl),
    attendFullProgramme: c(map.attendFullProgramme),
    heardAbout: c(map.heardAbout),
    mediaConsent: c(map.mediaConsent),
    comments: c(map.comments),
    checkedInAt: c(map.checkedInAt),
    checkedInVia: c(map.checkedInVia),
    ticketEmailedAt: c(map.ticketEmailedAt),
  };
}

export type AppendSeminarRowInput = {
  ticketId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  bloodGroup: string;
  institutionName: string;
  roleDesignation: string;
  department: string;
  clubAffiliation: string;
  photoUrl: string;
  attendFullProgramme: string;
  heardAbout: string;
  mediaConsent: string;
  comments: string;
  ticketEmailedAt?: string;
};

export async function appendSeminarRegistrationRow(
  input: AppendSeminarRowInput
): Promise<{ ok: true; sheetRowNumber?: number } | { ok: false; message: string }> {
  try {
    const { sheets, spreadsheetId } = await getSheetsClient();
    const { tab, map } = await getSheetMeta(sheets, spreadsheetId);

    const row = Array<string>(map.totalCols).fill("");
    const set = (idx: number, val: string) => {
      if (idx >= 0) row[idx] = val;
    };

    set(map.submittedAt, new Date().toISOString());
    set(map.ticketId, input.ticketId);
    set(map.fullName, input.fullName);
    set(map.email, input.email);
    set(map.fallbackEmail, input.email);
    set(map.phoneNumber, input.phoneNumber);
    set(map.bloodGroup, input.bloodGroup);
    set(map.institutionName, input.institutionName);
    set(map.roleDesignation, input.roleDesignation);
    set(map.department, input.department);
    set(map.clubAffiliation, input.clubAffiliation);
    set(map.photoUrl, input.photoUrl);
    set(map.attendFullProgramme, input.attendFullProgramme);
    set(map.heardAbout, input.heardAbout);
    set(map.mediaConsent, input.mediaConsent);
    set(map.comments, input.comments);
    if (input.ticketEmailedAt) set(map.ticketEmailedAt, input.ticketEmailedAt);

    const last = columnLetter(map.totalCols);
    const appended = await withSheetRetry(() =>
      sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `${quoteTab(tab)}!A:${last}`,
        valueInputOption: "USER_ENTERED",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: [row] },
      })
    );
    const match = appended.data.updates?.updatedRange?.match(/![A-Z]+(\d+)/);
    const sheetRowNumber = match ? Number.parseInt(match[1]!, 10) : undefined;
    invalidateRowsCache();
    return { ok: true, sheetRowNumber };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed to save registration." };
  }
}

export async function listSeminarRegistrationRows(): Promise<
  { ok: true; rows: SeminarRegistrationRow[] } | { ok: false; message: string }
> {
  try {
    const { sheets, spreadsheetId } = await getSheetsClient();
    const now = Date.now();
    if (cachedRows && cachedRows.spreadsheetId === spreadsheetId && now - cachedRows.at < ROWS_TTL_MS) {
      return { ok: true, rows: cachedRows.rows };
    }
    const { tab, map } = await getSheetMeta(sheets, spreadsheetId);
    const last = columnLetter(map.totalCols);
    const res = await withSheetRetry(() =>
      sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${quoteTab(tab)}!A2:${last}`,
      })
    );
    const raw = (res.data.values ?? []) as string[][];
    const rows = raw
      .map((cells, idx) => rowFromCells(cells, idx + 2, map))
      .filter((r) => Boolean(r.ticketId || r.email || r.fullName))
      .reverse();
    cachedRows = { spreadsheetId, rows, at: now };
    return { ok: true, rows };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed to read registrations." };
  }
}

export async function isSeminarEmailRegistered(email: string): Promise<boolean> {
  const target = email.trim().toLowerCase();
  if (!target) return false;
  const res = await listSeminarRegistrationRows();
  if (!res.ok) return false;
  return res.rows.some((r) => r.email.toLowerCase() === target);
}

export async function findSeminarByTicketId(ticketId: string): Promise<SeminarRegistrationRow | null> {
  const target = ticketId.trim().toUpperCase();
  if (!target) return null;
  const res = await listSeminarRegistrationRows();
  if (!res.ok) return null;
  return res.rows.find((r) => r.ticketId.toUpperCase() === target) ?? null;
}

export async function markSeminarCheckedIn(
  sheetRowNumber: number,
  checkedInVia: string
): Promise<{ ok: true; checkedInAt: string } | { ok: false; message: string }> {
  try {
    const { sheets, spreadsheetId } = await getSheetsClient();
    const { tab, map } = await getSheetMeta(sheets, spreadsheetId);
    const q = quoteTab(tab);
    const checkedInAt = new Date().toISOString();
    const data: { range: string; values: string[][] }[] = [];
    if (map.checkedInAt >= 0) {
      data.push({ range: `${q}!${columnLetter(map.checkedInAt + 1)}${sheetRowNumber}`, values: [[checkedInAt]] });
    }
    if (map.checkedInVia >= 0) {
      data.push({ range: `${q}!${columnLetter(map.checkedInVia + 1)}${sheetRowNumber}`, values: [[checkedInVia]] });
    }
    if (data.length > 0) {
      await withSheetRetry(() =>
        sheets.spreadsheets.values.batchUpdate({
          spreadsheetId,
          requestBody: { valueInputOption: "USER_ENTERED", data },
        })
      );
      invalidateRowsCache();
    }
    return { ok: true, checkedInAt };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed to update check-in." };
  }
}

export async function updateSeminarRowTicketAndEmail(
  sheetRowNumber: number,
  ticketId: string,
  ticketEmailedAt?: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const { sheets, spreadsheetId } = await getSheetsClient();
    const { tab, map } = await getSheetMeta(sheets, spreadsheetId);
    const q = quoteTab(tab);
    const data: { range: string; values: string[][] }[] = [];
    if (map.ticketId >= 0) {
      data.push({ range: `${q}!${columnLetter(map.ticketId + 1)}${sheetRowNumber}`, values: [[ticketId]] });
    }
    if (ticketEmailedAt && map.ticketEmailedAt >= 0) {
      data.push({
        range: `${q}!${columnLetter(map.ticketEmailedAt + 1)}${sheetRowNumber}`,
        values: [[ticketEmailedAt]],
      });
    }
    if (data.length > 0) {
      await withSheetRetry(() =>
        sheets.spreadsheets.values.batchUpdate({
          spreadsheetId,
          requestBody: { valueInputOption: "USER_ENTERED", data },
        })
      );
      invalidateRowsCache();
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed to update ticket row." };
  }
}
