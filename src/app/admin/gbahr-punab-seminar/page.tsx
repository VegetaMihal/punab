import Link from "next/link";
import { assertAdminScope } from "@/lib/auth/require-admin";
import { listSeminarRegistrationRows } from "@/lib/gbahr-punab-seminar-sheet";
import {
  GbahrPunabSeminarBackfillButton,
  GbahrPunabSeminarToggle,
} from "@/components/admin/GbahrPunabSeminarToggle";
import { getSiteSettingsMap } from "@/lib/repositories/site-settings-repository";
import { getSetting } from "@/lib/site-defaults";

export const metadata = {
  title: "GBAHR & PUNAB Seminar — Registrations",
};

export default async function AdminGbahrPunabSeminarPage() {
  await assertAdminScope("gbahr_punab_seminar");
  const [result, settingsMap] = await Promise.all([
    listSeminarRegistrationRows(),
    getSiteSettingsMap(),
  ]);

  const registrationOpen = getSetting(settingsMap, "gbahr_punab_seminar.registration_open") !== "false";
  const rows = result.ok ? result.rows : [];
  const checkedInCount = rows.filter((r) => Boolean(r.checkedInAt)).length;
  const pendingTicketEmailCount = rows.filter((r) => Boolean(r.email) && (!r.ticketId || !r.ticketEmailedAt)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">GBAHR &amp; PUNAB Seminar</h1>
          <p className="text-sm text-muted">
            Total: <strong>{rows.length}</strong> · Checked in: <strong>{checkedInCount}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/gbahr-punab-seminar-2026/register"
            className="rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            Public form
          </Link>
          <Link
            href="/gbahr-punab-seminar-2026/scan"
            className="rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            Scan / Check-in
          </Link>
          <a
            href="/api/admin/gbahr-punab-seminar/export-xlsx"
            className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900"
          >
            Export XLSX
          </a>
        </div>
      </div>

      <GbahrPunabSeminarToggle initialOpen={registrationOpen} />
      <GbahrPunabSeminarBackfillButton pendingCount={pendingTicketEmailCount} />

      {!result.ok && (
        <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {result.message}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-800">
        <table className="min-w-full divide-y divide-stone-200 text-sm dark:divide-stone-800">
          <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wide text-muted dark:bg-stone-900">
            <tr>
              <th className="px-3 py-2">Ticket</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Institution</th>
              <th className="px-3 py-2">Dept / Role</th>
              <th className="px-3 py-2">Club</th>
              <th className="px-3 py-2">Contact</th>
              <th className="px-3 py-2">Blood</th>
              <th className="px-3 py-2">Heard via</th>
              <th className="px-3 py-2">Check-in</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-6 text-center text-muted">
                  No registrations yet.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.ticketId || r.sheetRowNumber}>
                  <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">{r.ticketId}</td>
                  <td className="px-3 py-2 font-medium">{r.fullName}</td>
                  <td className="px-3 py-2">{r.institutionName}</td>
                  <td className="px-3 py-2 text-xs">
                    {r.department}
                    {r.roleDesignation ? ` · ${r.roleDesignation}` : ""}
                  </td>
                  <td className="px-3 py-2 text-xs">{r.clubAffiliation}</td>
                  <td className="px-3 py-2 text-xs">
                    <div>{r.phoneNumber}</div>
                    <div className="text-muted">{r.email}</div>
                  </td>
                  <td className="px-3 py-2 text-xs">{r.bloodGroup}</td>
                  <td className="px-3 py-2 text-xs">{r.heardAbout}</td>
                  <td className="px-3 py-2 text-xs whitespace-nowrap">
                    {r.checkedInAt ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 font-medium text-green-800">
                        Checked in
                      </span>
                    ) : (
                      <span className="text-muted">Pending</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
