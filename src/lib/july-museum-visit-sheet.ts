import { JWT } from "google-auth-library";
import { google } from "googleapis";

export const MUSEUM_VISIT_DEFAULT_TAB = "registrations";

export const MUSEUM_VISIT_SHEET_HEADER_ROW: string[] = [
  "Submitted at (UTC)",
  "Ticket ID",
  "Full name",
  "Email",
  "Contact number",
  "Institution",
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

export function getMuseumVisitSpreadsheetId(): string | null {
  return process.env.JULY_MUSEUM_VISIT_GOOGLE_SHEET_ID?.trim() || null;
}

export function isMuseumVisitSheetsConfigured(): boolean {
  return Boolean(getJwtClient() && getMuseumVisitSpreadsheetId());
}

async function getSheetsClient() {
  const jwt = getJwtClient();
  const spreadsheetId = getMuseumVisitSpreadsheetId();
  if (!jwt || !spreadsheetId) {
    throw new Error("Museum visit Google Sheets env is not configured.");
  }
  await jwt.authorize();
  return { sheets: google.sheets({ version: "v4", auth: jwt }), spreadsheetId };
}

async function resolveSheetTab(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string
): Promise<string> {
  const explicit = process.env.JULY_MUSEUM_VISIT_SHEET_TAB?.trim();
  if (explicit) return explicit;
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: "sheets.properties.title" });
  const titles = (meta.data.sheets ?? []).map((s) => s.properties?.title).filter((t): t is string => Boolean(t));
  if (titles.includes(MUSEUM_VISIT_DEFAULT_TAB)) return MUSEUM_VISIT_DEFAULT_TAB;
  if (titles.includes("Form Responses 1")) return "Form Responses 1";
  return titles[0] ?? MUSEUM_VISIT_DEFAULT_TAB;
}

type ColumnMap = {
  submittedAt: number;
  ticketId: number;
  fullName: number;
  email: number;
  fallbackEmail: number;
  phoneNumber: number;
  institutionName: number;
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
    phoneNumber: findCol(norm, [/^contact number$/, /^phone$/, /contact number/]),
    institutionName: findCol(norm, [/institution/, /university/]),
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
    const last = columnLetter(MUSEUM_VISIT_SHEET_HEADER_ROW.length);
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${q}!A1:${last}1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [MUSEUM_VISIT_SHEET_HEADER_ROW] },
    });
    return buildColumnMap(MUSEUM_VISIT_SHEET_HEADER_ROW);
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
let cachedRows: { spreadsheetId: string; rows: MuseumVisitRegistrationRow[]; at: number } | null = null;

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

export type MuseumVisitRegistrationRow = {
  sheetRowNumber: number;
  submittedAt: string;
  ticketId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  institutionName: string;
  checkedInAt: string;
  checkedInVia: string;
  ticketEmailedAt: string;
};

function rowFromCells(cells: string[], sheetRowNumber: number, map: ColumnMap): MuseumVisitRegistrationRow {
  const c = (idx: number) => (idx >= 0 ? (cells[idx] ?? "").trim() : "");
  const primaryEmail = c(map.email);
  return {
    sheetRowNumber,
    submittedAt: c(map.submittedAt),
    ticketId: c(map.ticketId),
    fullName: c(map.fullName),
    email: primaryEmail || c(map.fallbackEmail),
    phoneNumber: c(map.phoneNumber),
    institutionName: c(map.institutionName),
    checkedInAt: c(map.checkedInAt),
    checkedInVia: c(map.checkedInVia),
    ticketEmailedAt: c(map.ticketEmailedAt),
  };
}

export type AppendMuseumVisitRowInput = {
  ticketId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  institutionName: string;
  ticketEmailedAt?: string;
};

export async function appendMuseumVisitRegistrationRow(
  input: AppendMuseumVisitRowInput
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
    set(map.institutionName, input.institutionName);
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

export async function listMuseumVisitRegistrationRows(): Promise<
  { ok: true; rows: MuseumVisitRegistrationRow[] } | { ok: false; message: string }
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

export async function isMuseumVisitEmailRegistered(email: string): Promise<boolean> {
  const target = email.trim().toLowerCase();
  if (!target) return false;
  const res = await listMuseumVisitRegistrationRows();
  if (!res.ok) return false;
  return res.rows.some((r) => r.email.toLowerCase() === target);
}

export async function findMuseumVisitByTicketId(ticketId: string): Promise<MuseumVisitRegistrationRow | null> {
  const target = ticketId.trim().toUpperCase();
  if (!target) return null;
  const res = await listMuseumVisitRegistrationRows();
  if (!res.ok) return null;
  return res.rows.find((r) => r.ticketId.toUpperCase() === target) ?? null;
}

export async function markMuseumVisitCheckedIn(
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

export async function updateMuseumVisitRowTicketAndEmail(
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
