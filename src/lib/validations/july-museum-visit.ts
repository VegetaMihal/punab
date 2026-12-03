import { z } from "zod";

const req = (msg = "Required") => z.string().trim().min(1, msg);

export const museumVisitRegistrationSchema = z.object({
  guidelinesAck: z.literal("on", { message: "You must confirm your commitment to attend." }),
  fullName: req("Full name is required"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
  phoneNumber: z
    .string()
    .trim()
    .min(1, "Contact number is required")
    .regex(/^[\d+\-\s()]{8,22}$/, "Enter a valid phone number"),
  institutionName: req("Institution is required"),
});

export type MuseumVisitRegistrationParsed = z.infer<typeof museumVisitRegistrationSchema>;

export type MuseumVisitFieldValues = {
  fullName: string;
  email: string;
  phoneNumber: string;
  institutionName: string;
};

export function emptyMuseumVisitFieldValues(): MuseumVisitFieldValues {
  return { fullName: "", email: "", phoneNumber: "", institutionName: "" };
}

export function echoMuseumVisitFieldsFromFormData(formData: FormData): MuseumVisitFieldValues {
  const g = (k: keyof MuseumVisitFieldValues) => formData.get(k)?.toString() ?? "";
  return {
    fullName: g("fullName"),
    email: g("email"),
    phoneNumber: g("phoneNumber"),
    institutionName: g("institutionName"),
  };
}
