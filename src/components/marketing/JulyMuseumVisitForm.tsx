"use client";

import { useActionState } from "react";
import {
  submitMuseumVisitRegistration,
  type MuseumVisitRegistrationState,
} from "@/actions/july-museum-visit-registration";
import { Button } from "@/components/ui/Button";
import { MUSEUM_VISIT_EVENT_DETAILS } from "@/lib/july-museum-visit-2026";
import { emptyMuseumVisitFieldValues } from "@/lib/validations/july-museum-visit";

const initialState: MuseumVisitRegistrationState = {
  fieldValues: emptyMuseumVisitFieldValues(),
};

const inputCls =
  "mt-1.5 w-full rounded-none border border-[#c8c1b0] bg-[#fffaf2] px-3 py-2.5 text-sm text-[#1b1a17] placeholder:text-[#7a7467] focus:border-[#c41e3a] focus:outline-none";

const labelCls = "block text-small font-bold text-[#1b1a17]";
const errCls = "mt-1 text-xs font-semibold text-[#c41e3a]";

export function JulyMuseumVisitForm() {
  const [state, formAction, pending] = useActionState(submitMuseumVisitRegistration, initialState);
  const fv = state.fieldValues ?? emptyMuseumVisitFieldValues();

  if (state.success) {
    return (
      <div className="border border-[#1f8a5b] bg-[#fffaf2] p-6 text-[#1b1a17]" role="status">
        <h3 className="font-display text-2xl font-bold text-[#1f8a5b]">Registration confirmed</h3>
        <p className="mt-2 text-small leading-relaxed text-[#3a382f]">
          Your ticket ID is <strong className="font-mono text-[#1b1a17]">{state.ticketId}</strong>. A copy with your
          QR code has been sent to your email.
        </p>
        <p className="mt-2 text-small text-[#3a382f]">
          Please arrive 10–15 minutes early at {MUSEUM_VISIT_EVENT_DETAILS.venueLabel}.
        </p>
        {state.ticketId && (
          <div className="mt-5">
            <Button
              href={`/july-museum-visit-2026/ticket/${encodeURIComponent(state.ticketId)}`}
              variant="primary"
              size="md"
            >
              View ticket pass
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div role="alert" className="border border-[#c41e3a] bg-[#fffaf2] px-4 py-3 text-small font-medium text-[#a5182f]">
          {state.error}
        </div>
      )}

      <fieldset className="border border-[#d8d2c3] bg-[#f5f2e9] p-4">
        <legend className="px-1 text-small font-extrabold text-[#1b1a17]">Registration Notice *</legend>
        <p className="mt-1 text-xs leading-relaxed text-[#3a382f]">{MUSEUM_VISIT_EVENT_DETAILS.guidelinesText}</p>
        <p className="mt-2 text-xs leading-relaxed text-[#3a382f]">{MUSEUM_VISIT_EVENT_DETAILS.importantNoticeText}</p>
        <label className="mt-3 flex items-start gap-2.5 text-small font-semibold text-[#1b1a17]">
          <input type="checkbox" name="guidelinesAck" required className="mt-0.5 h-4 w-4 accent-[#c41e3a]" />
          <span>I Understand</span>
        </label>
        {state.fieldErrors?.guidelinesAck && <p className={errCls}>{state.fieldErrors.guidelinesAck}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>
            Full Name *
            <input name="fullName" required defaultValue={fv.fullName} className={inputCls} />
          </label>
          {state.fieldErrors?.fullName && <p className={errCls}>{state.fieldErrors.fullName}</p>}
        </div>

        <div>
          <label className={labelCls}>
            Email *
            <input name="email" type="email" required defaultValue={fv.email} className={inputCls} />
          </label>
          {state.fieldErrors?.email && <p className={errCls}>{state.fieldErrors.email}</p>}
        </div>

        <div>
          <label className={labelCls}>
            Contact Number *
            <input
              name="phoneNumber"
              type="tel"
              required
              placeholder="01XXXXXXXXX"
              defaultValue={fv.phoneNumber}
              className={inputCls}
            />
          </label>
          {state.fieldErrors?.phoneNumber && <p className={errCls}>{state.fieldErrors.phoneNumber}</p>}
        </div>

        <div>
          <label className={labelCls}>
            Institution *
            <input name="institutionName" required defaultValue={fv.institutionName} className={inputCls} />
          </label>
          {state.fieldErrors?.institutionName && <p className={errCls}>{state.fieldErrors.institutionName}</p>}
        </div>
      </div>

      <div className="pt-2">
        <Button type="submit" variant="primary" size="md" disabled={pending}>
          {pending ? "Submitting…" : "Submit registration"}
        </Button>
      </div>
    </form>
  );
}
