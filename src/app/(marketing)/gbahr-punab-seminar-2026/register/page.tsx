import { FormPageShell } from "@/components/ui/FormPageShell";
import { GbahrPunabSeminarForm } from "@/components/marketing/GbahrPunabSeminarForm";
import { SEMINAR_EVENT_DETAILS } from "@/lib/gbahr-punab-seminar-2026";
import { isSeminarSheetsConfigured, SEMINAR_DEFAULT_TAB } from "@/lib/gbahr-punab-seminar-sheet";
import { getSiteSettingsMap } from "@/lib/repositories/site-settings-repository";
import { getSetting } from "@/lib/site-defaults";

export const metadata = {
  title: `Register · ${SEMINAR_EVENT_DETAILS.presenter} Seminar`,
  description: SEMINAR_EVENT_DETAILS.tagline,
};

export const maxDuration = 60;

export default async function GbahrPunabSeminarRegisterPage() {
  const sheetsReady = isSeminarSheetsConfigured();
  const settingsMap = await getSiteSettingsMap();
  const registrationOpen = getSetting(settingsMap, "gbahr_punab_seminar.registration_open") !== "false";

  return (
    <FormPageShell
      title="Register as a participant"
      lead={`${SEMINAR_EVENT_DETAILS.presenter} Special Seminar & Cultural Programme · ${SEMINAR_EVENT_DETAILS.dateLabel} · ${SEMINAR_EVENT_DETAILS.timeLabel}`}
      backHref="/events/0868ab41-8730-4393-81cd-96c80bf9be49"
      backLabel="Event details"
    >
      <div className="wall-sheet wall-text p-6 pt-9 sm:p-8 sm:pt-10">
        <div className="mb-6 border-b border-[#d8d2c3] pb-5">
          <h2 className="font-display text-2xl font-bold leading-snug text-[#a5182f]">
            The History of Fascism &amp; Crimes Against Humanity in Our Textbooks
          </h2>
          <p className="mt-2 text-small leading-relaxed text-[#3a382f]">
            {SEMINAR_EVENT_DETAILS.venueLabel} ·{" "}
            <a
              href={SEMINAR_EVENT_DETAILS.mapUrl}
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
            Set <code className="bg-[#e9e6dc] px-1">GBAHR_PUNAB_SEMINAR_GOOGLE_SHEET_ID</code> (optional{" "}
            <code className="bg-[#e9e6dc] px-1">GBAHR_PUNAB_SEMINAR_SHEET_TAB</code>, default{" "}
            <code className="bg-[#e9e6dc] px-1">{SEMINAR_DEFAULT_TAB}</code>) and share the sheet as Editor with the
            service account.
          </div>
        )}

        {!registrationOpen ? (
          <div className="py-8 text-center">
            <h3 className="font-display text-xl font-bold text-[#1b1a17]">Registration is closed</h3>
            <p className="mt-2 text-small text-[#3a382f]">
              Participant registration for this seminar is currently closed.
            </p>
          </div>
        ) : (
          <GbahrPunabSeminarForm />
        )}
      </div>
    </FormPageShell>
  );
}
