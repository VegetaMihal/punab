import { FormPageShell } from "@/components/ui/FormPageShell";
import {
  getPublicSeminarTicketStatus,
  isSeminarVolunteerAuthenticated,
  lookupSeminarTicket,
} from "@/actions/gbahr-punab-seminar-verify";
import {
  SeminarPasscodeForm,
  SeminarTicketVerifyPanel,
} from "@/components/marketing/GbahrPunabSeminarScan";
import { SEMINAR_EVENT_DETAILS } from "@/lib/gbahr-punab-seminar-2026";

export const metadata = {
  title: "Ticket Pass · GBAHR & PUNAB Seminar",
};

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function GbahrPunabSeminarTicketPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = await params;
  const [status, authenticated] = await Promise.all([
    getPublicSeminarTicketStatus(ticketId).catch(() => ({ found: false, ticketId, checkedInAt: "" })),
    isSeminarVolunteerAuthenticated().catch(() => false),
  ]);

  return (
    <FormPageShell
      title="Seminar ticket pass"
      lead={`${SEMINAR_EVENT_DETAILS.presenter} Special Seminar & Cultural Programme · ${SEMINAR_EVENT_DETAILS.dateLabel} · ${SEMINAR_EVENT_DETAILS.timeLabel}`}
      backHref="/events/0868ab41-8730-4393-81cd-96c80bf9be49"
      backLabel="Event details"
    >
      <div className="wall-sheet wall-text space-y-6 p-6 pt-9 sm:p-8 sm:pt-10">
        <div className="border-b border-[#d8d2c3] pb-5">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#a5182f]">
            {status.ticketId}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#1b1a17]">
            The History of Fascism &amp; Crimes Against Humanity in Our Textbooks
          </h2>
          <p className="mt-2 text-small text-[#3a382f]">
            {SEMINAR_EVENT_DETAILS.dateLabel} · {SEMINAR_EVENT_DETAILS.timeLabel}
          </p>
          <p className="text-small text-[#3a382f]">{SEMINAR_EVENT_DETAILS.venueLabel}</p>
          <div className="mt-3">
            {!status.found ? (
              <span className="inline-block bg-[#fde8ea] px-3 py-1 text-xs font-bold text-[#a5182f]">
                Ticket not found
              </span>
            ) : status.checkedInAt ? (
              <span className="inline-block bg-[#e8f1eb] px-3 py-1 text-xs font-bold text-[#18572f]">
                Checked in
              </span>
            ) : (
              <span className="inline-block bg-[#e8f1eb] px-3 py-1 text-xs font-bold text-[#18572f]">
                Confirmed · Present this pass at the gate
              </span>
            )}
          </div>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold text-[#a5182f]">Volunteer check-in</h3>
          <div className="mt-3">
            {!authenticated ? (
              <SeminarPasscodeForm />
            ) : (
              <SeminarTicketVerifyPanel
                ticketId={ticketId}
                initial={await lookupSeminarTicket(ticketId).catch(() => null)}
              />
            )}
          </div>
        </div>
      </div>
    </FormPageShell>
  );
}
