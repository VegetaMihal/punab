import * as XLSX from "xlsx";
import { assertAdminScope } from "@/lib/auth/require-admin";
import { listMuseumVisitRegistrationRows } from "@/lib/july-museum-visit-sheet";

export async function GET() {
  try {
    await assertAdminScope("july_museum_visit");
    const result = await listMuseumVisitRegistrationRows();
    if (!result.ok) {
      return new Response(JSON.stringify({ error: result.message }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }

    const sheet = XLSX.utils.json_to_sheet(
      result.rows.map((r) => ({
        "Ticket ID": r.ticketId,
        "Full Name": r.fullName,
        Email: r.email,
        "Contact Number": r.phoneNumber,
        Institution: r.institutionName,
        "Submitted At": r.submittedAt,
        "Checked In At": r.checkedInAt,
      }))
    );

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Registrations");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": 'attachment; filename="july-museum-visit-2026-registrations.xlsx"',
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Export failed";
    return new Response(JSON.stringify({ error: msg }), {
      status: msg.toLowerCase().includes("forbidden") || msg.toLowerCase().includes("unauthorized") ? 403 : 500,
      headers: { "content-type": "application/json" },
    });
  }
}
