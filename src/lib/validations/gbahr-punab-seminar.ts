import { z } from "zod";
import { BLOOD_HERO_BLOOD_GROUPS } from "@/lib/validations/bloodhero-shared";
import { SEMINAR_HEARD_ABOUT_OPTIONS } from "@/lib/gbahr-punab-seminar-2026";

export const SEMINAR_MAX_PHOTO_BYTES = 1 * 1024 * 1024; // 1 MB per form spec

const req = (msg = "Required") => z.string().trim().min(1, msg);

export const seminarRegistrationSchema = z
  .object({
    guidelinesAck: z.literal("on", { message: "You must acknowledge the event guidelines." }),
    fullName: req("Full name is required"),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
    phoneNumber: z
      .string()
      .trim()
      .min(1, "WhatsApp contact number is required")
      .regex(/^[\d+\-\s()]{8,22}$/, "Enter a valid phone number"),
    bloodGroup: z
      .string()
      .trim()
      .refine((v) => (BLOOD_HERO_BLOOD_GROUPS as readonly string[]).includes(v), "Select a valid blood group"),
    institutionName: req("University / Organization / Institution is required"),
    roleDesignation: req("Role / Affiliation / Designation is required"),
    department: req("Department is required"),
    clubAffiliation: req("Club affiliation is required"),
    attendFullProgramme: z.literal("Yes", { message: "Please confirm attendance for the full programme." }),
    heardAbout: z.enum(SEMINAR_HEARD_ABOUT_OPTIONS, { message: "Select how you heard about this event." }),
    heardAboutOther: z.string().trim().optional().default(""),
    mediaConsent: z.literal("on", { message: "Media & communication consent is required." }),
    comments: z.string().trim().max(1000, "Max 1000 characters").optional().default(""),
  })
  .refine((d) => d.heardAbout !== "Other" || d.heardAboutOther.length > 0, {
    message: "Please specify how you heard about this event.",
    path: ["heardAboutOther"],
  });

export type SeminarRegistrationParsed = z.infer<typeof seminarRegistrationSchema>;

export type SeminarFieldValues = {
  fullName: string;
  email: string;
  phoneNumber: string;
  bloodGroup: string;
  institutionName: string;
  roleDesignation: string;
  department: string;
  clubAffiliation: string;
  heardAbout: string;
  heardAboutOther: string;
  comments: string;
};

export function emptySeminarFieldValues(): SeminarFieldValues {
  return {
    fullName: "",
    email: "",
    phoneNumber: "",
    bloodGroup: "",
    institutionName: "",
    roleDesignation: "",
    department: "",
    clubAffiliation: "",
    heardAbout: "",
    heardAboutOther: "",
    comments: "",
  };
}

export function echoSeminarFieldsFromFormData(formData: FormData): SeminarFieldValues {
  const g = (k: keyof SeminarFieldValues) => formData.get(k)?.toString() ?? "";
  return {
    fullName: g("fullName"),
    email: g("email"),
    phoneNumber: g("phoneNumber"),
    bloodGroup: g("bloodGroup"),
    institutionName: g("institutionName"),
    roleDesignation: g("roleDesignation"),
    department: g("department"),
    clubAffiliation: g("clubAffiliation"),
    heardAbout: g("heardAbout"),
    heardAboutOther: g("heardAboutOther"),
    comments: g("comments"),
  };
}
