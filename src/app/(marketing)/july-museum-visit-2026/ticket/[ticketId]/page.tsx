import { FormPageShell } from "@/components/ui/FormPageShell";
import {
  isMuseumVisitVolunteerAuthenticated,
  lookupMuseumVisitTicket,
} from "@/actions/july-museum-visit-verify";
import {
  MuseumVisitPasscodeForm,
  MuseumVisitTicketVerifyPanel,
} from "@/components/marketing/JulyMuseumVisitScan";
import { MUSEUM_VISIT_EVENT_DETAILS } from "@/lib/july-museum-visit-2026";

export const metadata = {
  title: "Ticket Pass · July Mass Uprising Memorial Museum Visit",
};

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function JulyMuseumVisitTicketPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = await params;
  const decodedId = decodeURIComponent(ticketId).trim().toUpperCase();
  const validFormat = /^JMMV26-[A-Z0-9]{6,12}$/.test(decodedId);
  const authenticated = await isMuseumVisitVolunteerAuthenticated().catch(() => false);
  const lookup = authenticated ? await lookupMuseumVisitTicket(decodedId).catch(() => null) : null;

  return (
    <FormPageShell
      title="Museum visit ticket pass"
      lead={`${MUSEUM_VISIT_EVENT_DETAILS.title} · ${MUSEUM_VISIT_EVENT_DETAILS.dateLabel} · ${MUSEUM_VISIT_EVENT_DETAILS.timeLabel}`}
      backHref="/events/73e1a23c-50c9-4e28-8a9c-c092d4b06036"
      backLabel="Event details"
    >
      <div className="wall-sheet wall-text space-y-6 p-6 pt-9 sm:p-8 sm:pt-10">
        <div className="border-b border-[#d8d2c3] pb-5">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#a5182f]">{decodedId}</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#1b1a17]">{MUSEUM_VISIT_EVENT_DETAILS.title}</h2>
          <p className="mt-2 text-small text-[#3a382f]">
            {MUSEUM_VISIT_EVENT_DETAILS.dateLabel} · {MUSEUM_VISIT_EVENT_DETAILS.timeLabel}
          </p>
          <p className="text-small text-[#3a382f]">{MUSEUM_VISIT_EVENT_DETAILS.venueLabel}</p>
          <div className="mt-3">
            {!validFormat ? (
              <span className="inline-block bg-[#fde8ea] px-3 py-1 text-xs font-bold text-[#a5182f]">
                Invalid ticket ID
              </span>
            ) : lookup && lookup.found && lookup.participant.checkedInAt ? (
              <span className="inline-block bg-[#e8f1eb] px-3 py-1 text-xs font-bold text-[#18572f]">
                Checked in
              </span>
            ) : (
              <span className="inline-block bg-[#e8f1eb] px-3 py-1 text-xs font-bold text-[#18572f]">
                Entry pass · Present this QR at the gate
              </span>
            )}
          </div>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold text-[#a5182f]">Volunteer check-in</h3>
          <div className="mt-3">
            {!authenticated ? (
              <MuseumVisitPasscodeForm />
            ) : (
              <MuseumVisitTicketVerifyPanel ticketId={decodedId} initial={lookup} />
            )}
          </div>
        </div>
      </div>
    </FormPageShell>
  );
}
