"use client";

import { useActionState, useState, useTransition } from "react";
import {
  checkInSeminarTicket,
  logoutSeminarVolunteer,
  searchSeminarTickets,
  submitSeminarVolunteerPasscode,
  type SeminarPasscodeState,
  type SeminarTicketLookupResult,
} from "@/actions/gbahr-punab-seminar-verify";
import type { SeminarRegistrationRow } from "@/lib/gbahr-punab-seminar-sheet";

export function SeminarPasscodeForm() {
  const [state, action, pending] = useActionState<SeminarPasscodeState, FormData>(
    submitSeminarVolunteerPasscode,
    {}
  );
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm text-(--color-text-muted)">Enter volunteer passcode to verify or check in tickets.</p>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <input
          name="passcode"
          type="password"
          required
          placeholder="Volunteer passcode"
          className="rounded-md border border-(--color-border) bg-(--color-surface) px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-(--color-primary) px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Checking…" : "Unlock"}
        </button>
      </div>
    </form>
  );
}

function ParticipantCard({
  participant,
  onCheckedIn,
}: {
  participant: SeminarRegistrationRow;
  onCheckedIn?: (ts: string) => void;
}) {
  const [checkedInAt, setCheckedInAt] = useState(participant.checkedInAt);
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleCheckIn() {
    setErr(null);
    startTransition(async () => {
      const res = await checkInSeminarTicket(participant.ticketId);
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setCheckedInAt(res.checkedInAt);
      onCheckedIn?.(res.checkedInAt);
    });
  }

  return (
    <div className="rounded-lg border border-(--color-border) bg-(--color-surface) p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-(--color-text-muted)">{participant.ticketId}</p>
          <h2 className="text-lg font-semibold text-(--color-text)">{participant.fullName}</h2>
          <p className="text-sm text-(--color-text-muted)">
            {participant.institutionName} · {participant.department}
          </p>
          <p className="text-xs text-(--color-text-muted)">
            {participant.roleDesignation} · {participant.clubAffiliation} · Blood: {participant.bloodGroup}
          </p>
          <p className="text-xs text-(--color-text-muted)">
            {participant.phoneNumber} · {participant.email}
          </p>
        </div>
        {participant.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={participant.photoUrl}
            alt={participant.fullName}
            className="h-20 w-20 rounded-md object-cover border border-(--color-border)"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        {checkedInAt ? (
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
            Checked in ({new Date(checkedInAt).toLocaleString()})
          </span>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={handleCheckIn}
            className="rounded-md bg-(--color-primary) px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {pending ? "Checking in…" : "Mark checked in"}
          </button>
        )}
        {err && <span className="text-xs text-red-600">{err}</span>}
      </div>
    </div>
  );
}

export function SeminarTicketVerifyPanel({
  ticketId,
  initial,
}: {
  ticketId: string;
  initial: SeminarTicketLookupResult | null;
}) {
  if (!initial || !initial.found) {
    return (
      <p className="text-sm text-red-600">
        Ticket <code className="font-mono">{ticketId}</code> not found.
      </p>
    );
  }
  return <ParticipantCard participant={initial.participant} />;
}

export function SeminarScanPanel() {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<SeminarRegistrationRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function runSearch(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    startTransition(async () => {
      const res = await searchSeminarTickets(query);
      if (res.error) setErr(res.error);
      setRows(res.rows);
    });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={runSearch} className="flex flex-wrap gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search ticket ID, name, email, phone, institution…"
          className="min-w-[240px] flex-1 rounded-md border border-(--color-border) bg-(--color-surface) px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-(--color-primary) px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Searching…" : "Search"}
        </button>
        <button
          type="button"
          onClick={() => startTransition(() => logoutSeminarVolunteer())}
          className="rounded-md border border-(--color-border) px-3 py-2 text-xs text-(--color-text-muted)"
        >
          Lock
        </button>
      </form>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {rows && rows.length === 0 && <p className="text-sm text-(--color-text-muted)">No matching registrations.</p>}
      {rows && rows.length > 0 && (
        <div className="space-y-3">
          {rows.map((p) => (
            <ParticipantCard key={p.ticketId} participant={p} />
          ))}
        </div>
      )}
    </div>
  );
}
