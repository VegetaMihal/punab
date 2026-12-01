"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import {
  checkInSeminarTicket,
  logoutSeminarVolunteer,
  searchSeminarTickets,
  submitSeminarVolunteerPasscode,
  type SeminarPasscodeState,
  type SeminarTicketLookupResult,
} from "@/actions/gbahr-punab-seminar-verify";
import { Button } from "@/components/ui/Button";
import type { SeminarRegistrationRow } from "@/lib/gbahr-punab-seminar-sheet";

const inputCls =
  "rounded-none border border-[#c8c1b0] bg-[#fffaf2] px-3 py-2 text-sm text-[#1b1a17] placeholder:text-[#7a7467] focus:border-[#c41e3a] focus:outline-none";

export function SeminarPasscodeForm() {
  const [state, action, pending] = useActionState<SeminarPasscodeState, FormData>(
    submitSeminarVolunteerPasscode,
    {}
  );
  return (
    <form action={action} className="space-y-3">
      <p className="text-small text-[#3a382f]">Enter volunteer passcode to verify or check in tickets.</p>
      {state.error && <p className="text-xs font-semibold text-[#c41e3a]">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <input
          name="passcode"
          type="password"
          required
          placeholder="Volunteer passcode"
          className={inputCls}
        />
        <Button type="submit" variant="primary" size="md" disabled={pending}>
          {pending ? "Checking…" : "Unlock"}
        </Button>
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
    <div className="border border-[#d8d2c3] bg-[#fffaf2] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs font-bold text-[#a5182f]">{participant.ticketId}</p>
          <h3 className="text-base font-bold text-[#1b1a17]">{participant.fullName}</h3>
          <p className="text-small text-[#3a382f]">
            {participant.institutionName} · {participant.department}
          </p>
          <p className="text-xs text-[#5a5648]">
            {participant.roleDesignation} · {participant.clubAffiliation} · Blood: {participant.bloodGroup}
          </p>
          <p className="text-xs text-[#5a5648]">
            {participant.phoneNumber} · {participant.email}
          </p>
        </div>
        {participant.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={participant.photoUrl}
            alt={participant.fullName}
            className="h-20 w-20 object-cover border border-[#d8d2c3]"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-[#e9e6dc] pt-3">
        {checkedInAt ? (
          <span className="inline-block bg-[#e8f1eb] px-3 py-1 text-xs font-bold text-[#18572f]">
            Checked in ({new Date(checkedInAt).toLocaleString()})
          </span>
        ) : (
          <Button type="button" variant="primary" size="md" disabled={pending} onClick={handleCheckIn}>
            {pending ? "Checking in…" : "Mark checked in"}
          </Button>
        )}
        {err && <span className="text-xs font-semibold text-[#c41e3a]">{err}</span>}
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
      <p className="text-small font-semibold text-[#c41e3a]">
        Ticket <code className="font-mono">{ticketId}</code> not found.
      </p>
    );
  }
  return <ParticipantCard participant={initial.participant} />;
}

export function SeminarScanPanel() {
  const [query, setQuery] = useState("");
  const [allRows, setAllRows] = useState<SeminarRegistrationRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function loadAll() {
    setErr(null);
    startTransition(async () => {
      const res = await searchSeminarTickets("");
      if (res.error) setErr(res.error);
      setAllRows(res.rows);
    });
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filtered = useMemo(() => {
    if (!allRows) return null;
    const q = query.trim().toLowerCase();
    if (!q) return allRows.slice(0, 30);
    return allRows
      .filter(
        (r) =>
          r.ticketId.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phoneNumber.toLowerCase().includes(q) ||
          r.institutionName.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allRows, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search ticket ID, name, email, phone, institution…"
          className={`min-w-[240px] flex-1 ${inputCls}`}
        />
        <Button type="button" variant="primary" size="md" disabled={pending} onClick={loadAll}>
          {pending ? "Loading…" : "Refresh"}
        </Button>
        <button
          type="button"
          onClick={() => startTransition(() => logoutSeminarVolunteer())}
          className="border border-[#c8c1b0] bg-[#fffaf2] px-3 py-2 text-xs font-semibold text-[#3a382f] hover:border-[#1b1a17]"
        >
          Lock
        </button>
      </div>
      {err && <p className="text-small font-semibold text-[#c41e3a]">{err}</p>}
      {filtered === null && <p className="text-small text-[#5a5648]">Loading registrations…</p>}
      {filtered && filtered.length === 0 && <p className="text-small text-[#5a5648]">No matching registrations.</p>}
      {filtered && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((p) => (
            <ParticipantCard
              key={p.ticketId}
              participant={p}
              onCheckedIn={(ts) =>
                setAllRows((prev) =>
                  prev ? prev.map((x) => (x.ticketId === p.ticketId ? { ...x, checkedInAt: ts } : x)) : prev
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
