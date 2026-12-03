import { FormPageShell } from "@/components/ui/FormPageShell";
import { JulyMuseumVisitForm } from "@/components/marketing/JulyMuseumVisitForm";
import { MUSEUM_VISIT_EVENT_DETAILS } from "@/lib/july-museum-visit-2026";
import { isMuseumVisitSheetsConfigured, MUSEUM_VISIT_DEFAULT_TAB } from "@/lib/july-museum-visit-sheet";
import { getSiteSettingsMap } from "@/lib/repositories/site-settings-repository";
import { getSetting } from "@/lib/site-defaults";

export const metadata = {
  title: `Register · ${MUSEUM_VISIT_EVENT_DETAILS.title}`,
  description: MUSEUM_VISIT_EVENT_DETAILS.tagline,
};

export const maxDuration = 60;

export default async function JulyMuseumVisitRegisterPage() {
  const sheetsReady = isMuseumVisitSheetsConfigured();
  const settingsMap = await getSiteSettingsMap();
  const registrationOpen = getSetting(settingsMap, "july_museum_visit.registration_open") !== "false";

  return (
    <FormPageShell
      title="Register as a participant"
      lead={`${MUSEUM_VISIT_EVENT_DETAILS.title} · ${MUSEUM_VISIT_EVENT_DETAILS.dateLabel} · ${MUSEUM_VISIT_EVENT_DETAILS.timeLabel}`}
      backHref="/events/73e1a23c-50c9-4e28-8a9c-c092d4b06036"
      backLabel="Event details"
    >
      <div className="wall-sheet wall-text p-6 pt-9 sm:p-8 sm:pt-10">
        <div className="mb-6 border-b border-[#d8d2c3] pb-5">
          <h2 className="font-display text-2xl font-bold leading-snug text-[#a5182f]">
            {MUSEUM_VISIT_EVENT_DETAILS.title}
          </h2>
          <p className="mt-2 text-small leading-relaxed text-[#3a382f]">
            {MUSEUM_VISIT_EVENT_DETAILS.venueLabel} ·{" "}
            <a
              href={MUSEUM_VISIT_EVENT_DETAILS.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#c41e3a] underline"
            >
              Google Maps
            </a>
          </p>
        </div>

        {!sheetsReady && (
          <div
            className="mb-6 border border-[#c41e3a] bg-[#fffaf2] px-4 py-3 text-small text-[#a5182f]"
            role="status"
          >
            Set <code className="bg-[#e9e6dc] px-1">JULY_MUSEUM_VISIT_GOOGLE_SHEET_ID</code> (optional{" "}
            <code className="bg-[#e9e6dc] px-1">JULY_MUSEUM_VISIT_SHEET_TAB</code>, default{" "}
            <code className="bg-[#e9e6dc] px-1">{MUSEUM_VISIT_DEFAULT_TAB}</code>) and share the sheet as Editor with
            the service account.
          </div>
        )}

        {!registrationOpen ? (
          <div className="py-8 text-center">
            <h3 className="font-display text-xl font-bold text-[#1b1a17]">Registration is closed</h3>
            <p className="mt-2 text-small text-[#3a382f]">
              Participant registration for this visit is currently closed.
            </p>
          </div>
        ) : (
          <JulyMuseumVisitForm />
        )}
      </div>
    </FormPageShell>
  );
}
