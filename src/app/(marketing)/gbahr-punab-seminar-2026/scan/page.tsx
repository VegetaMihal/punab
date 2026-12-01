import { FormPageShell } from "@/components/ui/FormPageShell";
import { isSeminarVolunteerAuthenticated } from "@/actions/gbahr-punab-seminar-verify";
import {
  SeminarPasscodeForm,
  SeminarScanPanel,
} from "@/components/marketing/GbahrPunabSeminarScan";
import { SEMINAR_EVENT_DETAILS } from "@/lib/gbahr-punab-seminar-2026";

export const metadata = {
  title: "Check Tickets · GBAHR & PUNAB Seminar",
};

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function GbahrPunabSeminarScanPage() {
  const authenticated = await isSeminarVolunteerAuthenticated().catch(() => false);

  return (
    <FormPageShell
      title="Check seminar tickets"
      lead={`${SEMINAR_EVENT_DETAILS.presenter} Special Seminar & Cultural Programme · Gate check-in`}
      backHref="/events/0868ab41-8730-4393-81cd-96c80bf9be49"
      backLabel="Event details"
    >
      <div className="wall-sheet wall-text p-6 pt-9 sm:p-8 sm:pt-10">
        {!authenticated ? <SeminarPasscodeForm /> : <SeminarScanPanel />}
      </div>
    </FormPageShell>
  );
}
