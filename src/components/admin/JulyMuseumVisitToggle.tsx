"use client";

import { useState, useTransition } from "react";
import { setJulyMuseumVisitRegistrationOpen } from "@/actions/cms";
import {
  issuePendingMuseumVisitTicketsAndEmails,
  type MuseumVisitBackfillResult,
} from "@/actions/july-museum-visit-admin";

export function JulyMuseumVisitToggle({ initialOpen }: { initialOpen: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    const next = !open;
    setError(null);
    startTransition(async () => {
      const res = await setJulyMuseumVisitRegistrationOpen(next);
      if (res.error) {
        setError(res.error);
        return;
      }
      setOpen(next);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
      <span className="text-sm text-muted">
        Registration is{" "}
        <span className={open ? "font-semibold text-green-700 dark:text-green-400" : "font-semibold text-red-700 dark:text-red-400"}>
          {open ? "open" : "closed"}
        </span>
      </span>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className="rounded-md bg-brand-red px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-red/90 disabled:opacity-50"
      >
        {pending ? "Saving…" : open ? "Close registration" : "Open registration"}
      </button>
      {error && <span className="text-xs text-red-700 dark:text-red-400">{error}</span>}
    </div>
  );
}

export function JulyMuseumVisitBackfillButton({ pendingCount }: { pendingCount: number }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<MuseumVisitBackfillResult | null>(null);

  if (pendingCount === 0 && !result) return null;

  function run() {
    startTransition(async () => {
      const res = await issuePendingMuseumVisitTicketsAndEmails();
      setResult(res);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm dark:border-amber-800 dark:bg-amber-950/30">
      <span>
        <strong>{result ? result.remaining : pendingCount}</strong> registration(s) missing ticket ID or email.
      </span>
      <button
        type="button"
        onClick={run}
        disabled={pending || (result ? result.remaining === 0 : pendingCount === 0)}
        className="rounded-md bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
      >
        {pending ? "Sending…" : "Issue tickets & send emails (batch 20)"}
      </button>
      {result && (
        <span className="text-xs text-muted">
          Sent {result.emailed}/{result.processed}
          {result.errors.length > 0 ? ` · Errors: ${result.errors.slice(0, 3).join("; ")}` : ""}
        </span>
      )}
    </div>
  );
}
