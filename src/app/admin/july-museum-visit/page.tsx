import Link from "next/link";
import { assertAdminScope } from "@/lib/auth/require-admin";
import { listMuseumVisitRegistrationRows } from "@/lib/july-museum-visit-sheet";
import {
  JulyMuseumVisitBackfillButton,
  JulyMuseumVisitToggle,
} from "@/components/admin/JulyMuseumVisitToggle";
import { getSiteSettingsMap } from "@/lib/repositories/site-settings-repository";
import { getSetting } from "@/lib/site-defaults";

export const metadata = {
  title: "July Mass Uprising Memorial Museum Visit — Registrations",
};

export default async function AdminJulyMuseumVisitPage() {
  await assertAdminScope("july_museum_visit");
  const [result, settingsMap] = await Promise.all([
    listMuseumVisitRegistrationRows(),
    getSiteSettingsMap(),
  ]);

  const registrationOpen = getSetting(settingsMap, "july_museum_visit.registration_open") !== "false";
  const rows = result.ok ? result.rows : [];
  const checkedInCount = rows.filter((r) => Boolean(r.checkedInAt)).length;
  const pendingTicketEmailCount = rows.filter((r) => Boolean(r.email) && (!r.ticketId || !r.ticketEmailedAt)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">July Mass Uprising Memorial Museum Visit</h1>
          <p className="text-sm text-muted">
            Total: <strong>{rows.length}</strong> · Checked in: <strong>{checkedInCount}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/july-museum-visit-2026/register"
            className="rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            Public form
          </Link>
          <Link
            href="/july-museum-visit-2026/scan"
            className="rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            Scan / Check-in
          </Link>
          <a
            href="/api/admin/july-museum-visit/export-xlsx"
            className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900"
          >
            Export XLSX
          </a>
        </div>
      </div>

      <JulyMuseumVisitToggle initialOpen={registrationOpen} />
      <JulyMuseumVisitBackfillButton pendingCount={pendingTicketEmailCount} />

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
              <th className="px-3 py-2">Contact</th>
              <th className="px-3 py-2">Check-in</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-muted">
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
                    <div>{r.phoneNumber}</div>
                    <div className="text-muted">{r.email}</div>
                  </td>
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
