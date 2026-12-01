import { MarketingContainer } from "@/components/ui/MarketingContainer";
import { Card } from "@/components/ui/Card";
import { isSeminarVolunteerAuthenticated } from "@/actions/gbahr-punab-seminar-verify";
import {
  SeminarPasscodeForm,
  SeminarScanPanel,
} from "@/components/marketing/GbahrPunabSeminarScan";

export const metadata = {
  title: "GBAHR & PUNAB Seminar — Check tickets",
};

export default async function GbahrPunabSeminarScanPage() {
  const authenticated = await isSeminarVolunteerAuthenticated().catch(() => false);

  return (
    <main className="min-h-[calc(100dvh-12rem)] bg-[color:var(--color-surface-2)] py-12 md:py-16">
      <MarketingContainer maxWidth="3xl">
        <Card variant="elevated" className="space-y-4 p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-[color:var(--color-text)]">Check seminar tickets</h1>
          {!authenticated ? <SeminarPasscodeForm /> : <SeminarScanPanel />}
        </Card>
      </MarketingContainer>
    </main>
  );
}
