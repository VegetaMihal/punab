import { MarketingContainer } from "@/components/ui/MarketingContainer";
import { Card } from "@/components/ui/Card";
import {
  isSeminarVolunteerAuthenticated,
  lookupSeminarTicket,
} from "@/actions/gbahr-punab-seminar-verify";
import {
  SeminarPasscodeForm,
  SeminarTicketVerifyPanel,
} from "@/components/marketing/GbahrPunabSeminarScan";

export const metadata = {
  title: "GBAHR & PUNAB Seminar — Ticket verification",
};

export default async function GbahrPunabSeminarTicketPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = await params;
  const authenticated = await isSeminarVolunteerAuthenticated().catch(() => false);

  return (
    <main className="min-h-[calc(100dvh-12rem)] bg-[color:var(--color-surface-2)] py-12 md:py-16">
      <MarketingContainer maxWidth="3xl">
        <Card variant="elevated" className="space-y-4 p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-[color:var(--color-text)]">Ticket verification</h1>
          {!authenticated ? (
            <SeminarPasscodeForm />
          ) : (
            <SeminarTicketVerifyPanel
              ticketId={ticketId}
              initial={await lookupSeminarTicket(ticketId).catch(() => null)}
            />
          )}
        </Card>
      </MarketingContainer>
    </main>
  );
}
