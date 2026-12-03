import { FormPageShell } from "@/components/ui/FormPageShell";
import { isMuseumVisitVolunteerAuthenticated } from "@/actions/july-museum-visit-verify";
import {
  MuseumVisitPasscodeForm,
  MuseumVisitScanPanel,
} from "@/components/marketing/JulyMuseumVisitScan";
import { MUSEUM_VISIT_EVENT_DETAILS } from "@/lib/july-museum-visit-2026";

export const metadata = {
  title: "Check Tickets · July Mass Uprising Memorial Museum Visit",
};

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function JulyMuseumVisitScanPage() {
  const authenticated = await isMuseumVisitVolunteerAuthenticated().catch(() => false);

  return (
    <FormPageShell
      title="Check museum visit tickets"
      lead={`${MUSEUM_VISIT_EVENT_DETAILS.title} · Gate check-in`}
      backHref="/events/73e1a23c-50c9-4e28-8a9c-c092d4b06036"
      backLabel="Event details"
    >
      <div className="wall-sheet wall-text p-6 pt-9 sm:p-8 sm:pt-10">
        {!authenticated ? <MuseumVisitPasscodeForm /> : <MuseumVisitScanPanel />}
      </div>
    </FormPageShell>
  );
}
