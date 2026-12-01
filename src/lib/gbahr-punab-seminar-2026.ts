import { randomUUID } from "crypto";
import QRCode from "qrcode";

export const SEMINAR_SLUG = "gbahr-punab-seminar-2026";
export const SEMINAR_TICKET_VERIFY_BASE = `https://www.punab.com/${SEMINAR_SLUG}/ticket`;

export const SEMINAR_EVENT_DETAILS = {
  presenter: "GBAHR & PUNAB",
  title:
    'Special Seminar & Cultural Programme on "The History of Fascism & Crimes Against Humanity in Our Textbooks"',
  tagline: "Building a humane society begins with the history we choose to teach.",
  description:
    "Join GBAHR and PUNAB for The History of Fascism & Crimes Against Humanity in Our Textbooks; a special seminar and cultural programme exploring how our curriculum shapes memory, truth, and justice.",
  dateLabel: "Friday, December 04, 2026",
  timeLabel: "03:00 PM",
  venueLabel: "July Mass Uprising Memorial Museum, Sher-E-Bangla Nagar, Dhaka",
  mapUrl: "https://maps.app.goo.gl/Z8y36hYZQELgRRYt6",
  guidelinesText:
    "This is an in-person event held at the July Mass Uprising Memorial Museum, Sher-e-Bangla Nagar, Dhaka on Friday, 4 December 2026 at 3:00 PM. Seating is limited; please register only if you intend to attend, and arrive 15–20 minutes early for check-in. Participants are expected to maintain respectful conduct and follow all venue guidelines throughout the seminar and cultural programme.",
  mediaConsentText:
    "I understand that photographs and video recordings may be taken during the event for documentation and public outreach by GBAHR and PUNAB.",
} as const;

export const SEMINAR_HEARD_ABOUT_OPTIONS = [
  "GBAHR",
  "PUNAB",
  "University / Campus Newsletter",
  "Facebook / Social Media",
  "Friends / Colleague",
  "Other",
] as const;

/** Short unique ticket id, e.g. GPS26-9F3C2A1B. */
export function generateSeminarTicketId(): string {
  return `GPS26-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function buildSeminarTicketUrl(ticketId: string): string {
  return `${SEMINAR_TICKET_VERIFY_BASE}/${encodeURIComponent(ticketId)}`;
}

export async function generateSeminarTicketQrPngBuffer(ticketUrl: string): Promise<Buffer> {
  return QRCode.toBuffer(ticketUrl, {
    width: 240,
    margin: 1,
    color: { dark: "#18572f", light: "#ffffff" },
  });
}
