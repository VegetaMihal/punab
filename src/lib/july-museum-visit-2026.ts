import { randomUUID } from "crypto";
import QRCode from "qrcode";

export const MUSEUM_VISIT_SLUG = "july-museum-visit-2026";
export const MUSEUM_VISIT_TICKET_VERIFY_BASE = `https://www.punab.com/${MUSEUM_VISIT_SLUG}/ticket`;

export const MUSEUM_VISIT_EVENT_DETAILS = {
  presenter: "PUNAB",
  title: "PUNAB | July Mass Uprising Memorial Museum Visit 2026",
  tagline: "Reflecting on the historic July Mass Uprising and its significance in Bangladesh's history.",
  description:
    "Join us for an educational and commemorative visit to the July Mass Uprising Memorial Museum, reflecting on the historic July Mass Uprising and its significance in Bangladesh's history.",
  dateLabel: "Friday, December 04, 2026",
  timeLabel: "03:00 PM",
  venueLabel: "July Mass Uprising Memorial Museum, Sher-E-Bangla Nagar, Dhaka",
  mapUrl: "https://maps.app.goo.gl/Z8y36hYZQELgRRYt6",
  guidelinesText:
    "Seats are limited and will be allocated on a first-come, first-served basis. Please complete this form only if you are certain about attending the visit. Your registration will be considered subject to seat availability.",
  importantNoticeText:
    "All participants are required to arrive at the venue at least 10–15 minutes before the scheduled time (03:00 PM). Please ensure punctuality, as the visit will begin on time.",
} as const;

/** Short unique ticket id, e.g. JMMV26-9F3C2A1B. */
export function generateMuseumVisitTicketId(): string {
  return `JMMV26-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function buildMuseumVisitTicketUrl(ticketId: string): string {
  return `${MUSEUM_VISIT_TICKET_VERIFY_BASE}/${encodeURIComponent(ticketId)}`;
}

export async function generateMuseumVisitTicketQrPngBuffer(ticketUrl: string): Promise<Buffer> {
  return QRCode.toBuffer(ticketUrl, {
    width: 240,
    margin: 1,
    color: { dark: "#18572f", light: "#ffffff" },
  });
}
