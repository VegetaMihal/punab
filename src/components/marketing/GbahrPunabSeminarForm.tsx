"use client";

import { useActionState, useState } from "react";
import {
  submitSeminarRegistration,
  type SeminarRegistrationState,
} from "@/actions/gbahr-punab-seminar-registration";
import { Button } from "@/components/ui/Button";
import {
  SEMINAR_EVENT_DETAILS,
  SEMINAR_HEARD_ABOUT_OPTIONS,
} from "@/lib/gbahr-punab-seminar-2026";
import {
  emptySeminarFieldValues,
  SEMINAR_MAX_PHOTO_BYTES,
} from "@/lib/validations/gbahr-punab-seminar";
import { BLOOD_HERO_BLOOD_GROUPS } from "@/lib/validations/bloodhero-shared";

const initialState: SeminarRegistrationState = {
  fieldValues: emptySeminarFieldValues(),
};

const inputCls =
  "mt-1.5 w-full rounded-none border border-[#c8c1b0] bg-[#fffaf2] px-3 py-2.5 text-sm text-[#1b1a17] placeholder:text-[#7a7467] focus:border-[#c41e3a] focus:outline-none";

const labelCls = "block text-small font-bold text-[#1b1a17]";
const errCls = "mt-1 text-xs font-semibold text-[#c41e3a]";

async function compressPhoto(file: File): Promise<File> {
  if (file.size <= 250 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const maxDim = 800;
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function GbahrPunabSeminarForm() {
  const [state, formAction, pending] = useActionState(submitSeminarRegistration, initialState);
  const [heardAbout, setHeardAbout] = useState(state.fieldValues?.heardAbout ?? "");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fv = state.fieldValues ?? emptySeminarFieldValues();

  if (state.success) {
    return (
      <div className="border border-[#1f8a5b] bg-[#fffaf2] p-6 text-[#1b1a17]" role="status">
        <h3 className="font-display text-2xl font-bold text-[#1f8a5b]">Registration confirmed</h3>
        <p className="mt-2 text-small leading-relaxed text-[#3a382f]">
          Your ticket ID is <strong className="font-mono text-[#1b1a17]">{state.ticketId}</strong>. A copy with your
          QR code has been sent to your email.
        </p>
        <p className="mt-2 text-small text-[#3a382f]">
          Please arrive 15–20 minutes early at {SEMINAR_EVENT_DETAILS.venueLabel}.
        </p>
        {state.ticketId && (
          <div className="mt-5">
            <Button
              href={`/gbahr-punab-seminar-2026/ticket/${encodeURIComponent(state.ticketId)}`}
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
        <legend className="px-1 text-small font-extrabold text-[#1b1a17]">
          Event Guidelines &amp; Attendance Acknowledgment *
        </legend>
        <p className="mt-1 text-xs leading-relaxed text-[#3a382f]">{SEMINAR_EVENT_DETAILS.guidelinesText}</p>
        <label className="mt-3 flex items-start gap-2.5 text-small font-semibold text-[#1b1a17]">
          <input
            type="checkbox"
            name="guidelinesAck"
            required
            className="mt-0.5 h-4 w-4 accent-[#c41e3a]"
          />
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
            Email Address *
            <input name="email" type="email" required defaultValue={fv.email} className={inputCls} />
          </label>
          {state.fieldErrors?.email && <p className={errCls}>{state.fieldErrors.email}</p>}
        </div>

        <div>
          <label className={labelCls}>
            Contact Number (WhatsApp) *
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
            Blood Group *
            <select name="bloodGroup" required defaultValue={fv.bloodGroup} className={inputCls}>
              <option value="">Select blood group</option>
              {BLOOD_HERO_BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </label>
          {state.fieldErrors?.bloodGroup && <p className={errCls}>{state.fieldErrors.bloodGroup}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className={labelCls}>
            University / Organization / Institution Name *
            <input name="institutionName" required defaultValue={fv.institutionName} className={inputCls} />
          </label>
          {state.fieldErrors?.institutionName && <p className={errCls}>{state.fieldErrors.institutionName}</p>}
        </div>

        <div>
          <label className={labelCls}>
            Role / Affiliation / Designation *
            <input name="roleDesignation" required defaultValue={fv.roleDesignation} className={inputCls} />
          </label>
          {state.fieldErrors?.roleDesignation && <p className={errCls}>{state.fieldErrors.roleDesignation}</p>}
        </div>

        <div>
          <label className={labelCls}>
            Department *
            <input name="department" required defaultValue={fv.department} className={inputCls} />
          </label>
          {state.fieldErrors?.department && <p className={errCls}>{state.fieldErrors.department}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className={labelCls}>
            Club Affiliation *
            <input name="clubAffiliation" required defaultValue={fv.clubAffiliation} className={inputCls} />
          </label>
          {state.fieldErrors?.clubAffiliation && <p className={errCls}>{state.fieldErrors.clubAffiliation}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className={labelCls}>
            Participant&apos;s Photo *{" "}
            <span className="text-xs font-normal text-[#5a5648]">(Image, max 1 MB)</span>
            <input
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              required
              onChange={async (e) => {
                const input = e.currentTarget;
                const file = input.files?.[0];
                if (!file) {
                  setPhotoError(null);
                  return;
                }
                const compressed = await compressPhoto(file);
                if (compressed !== file && typeof DataTransfer !== "undefined") {
                  const dt = new DataTransfer();
                  dt.items.add(compressed);
                  input.files = dt.files;
                }
                if (compressed.size > SEMINAR_MAX_PHOTO_BYTES) {
                  setPhotoError("File exceeds 1 MB limit.");
                } else {
                  setPhotoError(null);
                }
              }}
              className={`${inputCls} file:mr-3 file:border-0 file:bg-[#e2ddd0] file:px-3 file:py-1 file:text-xs file:font-bold file:text-[#1b1a17]`}
            />
          </label>
          {(photoError || state.fieldErrors?.photo) && (
            <p className={errCls}>{photoError ?? state.fieldErrors?.photo}</p>
          )}
        </div>
      </div>

      <div>
        <span className={labelCls}>
          Will you attend the full programme (Seminar &amp; Cultural Programme)? *
        </span>
        <label className="mt-2 inline-flex items-center gap-2 text-small text-[#1b1a17]">
          <input
            type="radio"
            name="attendFullProgramme"
            value="Yes"
            required
            defaultChecked
            className="h-4 w-4 accent-[#c41e3a]"
          />
          <span>Yes</span>
        </label>
        {state.fieldErrors?.attendFullProgramme && <p className={errCls}>{state.fieldErrors.attendFullProgramme}</p>}
      </div>

      <div>
        <span className={labelCls}>How did you hear about this event? *</span>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SEMINAR_HEARD_ABOUT_OPTIONS.map((opt) => (
            <label key={opt} className="flex items-center gap-2 text-small text-[#1b1a17]">
              <input
                type="radio"
                name="heardAbout"
                value={opt}
                required
                checked={heardAbout === opt}
                onChange={() => setHeardAbout(opt)}
                className="h-4 w-4 accent-[#c41e3a]"
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
        {heardAbout === "Other" && (
          <input
            name="heardAboutOther"
            placeholder="Please specify…"
            required
            defaultValue={fv.heardAboutOther}
            className={inputCls}
          />
        )}
        {(state.fieldErrors?.heardAbout || state.fieldErrors?.heardAboutOther) && (
          <p className={errCls}>{state.fieldErrors.heardAbout ?? state.fieldErrors.heardAboutOther}</p>
        )}
      </div>

      <div>
        <span className={labelCls}>Media &amp; Communication Consent *</span>
        <label className="mt-2 flex items-start gap-2.5 text-small text-[#3a382f]">
          <input
            type="checkbox"
            name="mediaConsent"
            required
            className="mt-0.5 h-4 w-4 accent-[#c41e3a]"
          />
          <span>{SEMINAR_EVENT_DETAILS.mediaConsentText}</span>
        </label>
        {state.fieldErrors?.mediaConsent && <p className={errCls}>{state.fieldErrors.mediaConsent}</p>}
      </div>

      <div>
        <label className={labelCls}>
          Comments
          <textarea name="comments" rows={3} defaultValue={fv.comments} className={inputCls} />
        </label>
      </div>

      <div className="pt-2">
        <Button type="submit" variant="primary" size="md" disabled={pending || Boolean(photoError)}>
          {pending ? "Submitting…" : "Submit registration"}
        </Button>
      </div>
    </form>
  );
}
