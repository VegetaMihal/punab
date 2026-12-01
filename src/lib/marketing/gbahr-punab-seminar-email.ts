import { getResendClient } from "@/lib/resend";
import { SEMINAR_EVENT_DETAILS } from "@/lib/gbahr-punab-seminar-2026";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveMailFrom(): string {
  return (
    process.env.GBAHR_PUNAB_SEMINAR_RESEND_FROM?.trim() ||
    process.env.MEMBER_ACCOUNT_RESEND_FROM?.trim() ||
    process.env.JULY_AWARD_RESEND_FROM?.trim() ||
    "PUNAB <no-reply@punab.com>"
  );
}

export type SendSeminarTicketEmailInput = {
  recipientEmail: string;
  fullName: string;
  institutionName: string;
  phoneNumber: string;
  ticketId: string;
  ticketUrl: string;
  qrCodePngBuffer: Buffer;
};

export async function sendSeminarTicketEmail(
  input: SendSeminarTicketEmailInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const resend = getResendClient();
    const siteUrl = new URL(input.ticketUrl).origin;
    const name = escapeHtml(input.fullName.trim() || "Participant");
    const institution = escapeHtml(input.institutionName.trim() || "—");
    const phone = escapeHtml(input.phoneNumber.trim() || "—");
    const ticketId = escapeHtml(input.ticketId);
    const ticketUrl = escapeHtml(input.ticketUrl);
    const subject = `Your Ticket — ${SEMINAR_EVENT_DETAILS.presenter} Seminar (${input.ticketId})`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f1;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f3f4f1;">Your seminar ticket (${ticketId}) is confirmed.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f4f1;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e4e7e1;">

  <tr>
    <td style="padding:0;font-size:0;line-height:0;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
          <td width="70%" height="6" style="background:#18572f;font-size:0;line-height:0;">&nbsp;</td>
          <td width="20%" height="6" style="background:#d72229;font-size:0;line-height:0;">&nbsp;</td>
          <td width="10%" height="6" style="background:#f9a72b;font-size:0;line-height:0;">&nbsp;</td>
        </tr>
      </table>
    </td>
  </tr>

  <tr>
    <td align="center" style="padding:32px 32px 8px 32px;">
      <a href="${siteUrl}" style="text-decoration:none;">
        <img src="${siteUrl}/branding/punab-logo-v2.png" width="148" alt="PUNAB" style="display:block;width:148px;max-width:148px;height:auto;border:0;outline:none;">
      </a>
    </td>
  </tr>

  <tr>
    <td style="padding:20px 36px 0 36px;">
      <p style="margin:0 0 10px 0;text-align:center;">
        <span style="display:inline-block;background:#e8f1eb;color:#18572f;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:5px 12px;border-radius:999px;">Registration confirmed</span>
      </p>
      <h1 style="margin:0 0 12px 0;font-size:21px;line-height:1.35;font-weight:700;color:#14281c;text-align:center;">Hello ${name}, your seat is reserved</h1>
      <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#45514a;text-align:center;">${escapeHtml(SEMINAR_EVENT_DETAILS.presenter)} Special Seminar &amp; Cultural Programme on <strong>The History of Fascism &amp; Crimes Against Humanity in Our Textbooks</strong>. Please bring this QR pass and arrive 15–20 minutes early for check-in.</p>
    </td>
  </tr>

  <tr>
    <td style="padding:0 36px 20px 36px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f7f8f5;border:1px solid #e4e7e1;border-radius:10px;">
        <tr>
          <td style="padding:16px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;">Ticket ID</td>
        </tr>
        <tr>
          <td style="padding:0 20px 14px 20px;font-size:18px;color:#14281c;font-weight:700;font-family:'SFMono-Regular',Consolas,Menlo,monospace;letter-spacing:0.05em;">${ticketId}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;border-top:1px solid #e4e7e1;">Date &amp; Time</td>
        </tr>
        <tr>
          <td style="padding:0 20px 14px 20px;font-size:14px;color:#14281c;font-weight:600;">${escapeHtml(SEMINAR_EVENT_DETAILS.dateLabel)} · ${escapeHtml(SEMINAR_EVENT_DETAILS.timeLabel)}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;border-top:1px solid #e4e7e1;">Venue</td>
        </tr>
        <tr>
          <td style="padding:0 20px 14px 20px;font-size:14px;color:#14281c;font-weight:600;">${escapeHtml(SEMINAR_EVENT_DETAILS.venueLabel)}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;border-top:1px solid #e4e7e1;">Participant</td>
        </tr>
        <tr>
          <td style="padding:0 20px 16px 20px;font-size:14px;color:#45514a;">${name} · ${institution} · ${phone}</td>
        </tr>
      </table>
    </td>
  </tr>

  <tr>
    <td align="center" style="padding:4px 36px 20px 36px;">
      <img src="cid:ticket-qr" alt="Ticket QR code" width="200" height="200" style="display:block;border:1px solid #e4e7e1;border-radius:10px;padding:8px;background:#ffffff;" />
    </td>
  </tr>

  <tr>
    <td align="center" style="padding:0 36px 28px 36px;">
      <a href="${ticketUrl}" style="display:inline-block;background:#18572f;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:8px;">View ticket pass</a>
    </td>
  </tr>

  <tr>
    <td style="padding:0 36px 32px 36px;">
      <p style="margin:0 0 10px 0;font-size:14px;line-height:1.5;color:#45514a;">With Regards,</p>
      <p style="margin:0;font-size:15px;line-height:1.4;color:#14281c;font-weight:700;">Kazi Rohanuzzaman Mehal</p>
      <p style="margin:2px 0 0 0;font-size:13px;line-height:1.4;color:#18572f;font-weight:600;">PUNAB Technology &amp; Innovation Forum</p>
    </td>
  </tr>

  <tr>
    <td style="padding:20px 36px;background:#f7f8f5;border-top:1px solid #e4e7e1;text-align:center;">
      <p style="margin:0;font-size:12px;font-weight:600;color:#45514a;">Private University National Association of Bangladesh</p>
      <p style="margin:4px 0 0 0;font-size:11px;letter-spacing:0.08em;color:#7a857e;">UNITY &middot; MOBILIZING &middot; PROGRESS</p>
      <p style="margin:8px 0 0 0;font-size:12px;">
        <a href="${siteUrl}" style="color:#18572f;font-weight:600;text-decoration:none;">punab.com</a>
        &nbsp;&middot;&nbsp;
        <a href="${escapeHtml(SEMINAR_EVENT_DETAILS.mapUrl)}" style="color:#18572f;font-weight:600;text-decoration:none;">Venue Map</a>
      </p>
    </td>
  </tr>

</table>
</td></tr>
</table>
</body>
</html>`;

    const text = [
      `Hello ${input.fullName},`,
      "",
      `Your registration for ${SEMINAR_EVENT_DETAILS.title} is confirmed.`,
      `Ticket ID: ${input.ticketId}`,
      `Date: ${SEMINAR_EVENT_DETAILS.dateLabel} · ${SEMINAR_EVENT_DETAILS.timeLabel}`,
      `Venue: ${SEMINAR_EVENT_DETAILS.venueLabel}`,
      `Verify: ${input.ticketUrl}`,
      "",
      "With Regards,",
      "Kazi Rohanuzzaman Mehal",
      "PUNAB Technology & Innovation Forum",
    ].join("\n");

    let error: { message: string; name?: string } | null = null;
    for (let i = 0; i < 3; i++) {
      const res = await resend.emails.send({
        from: resolveMailFrom(),
        to: input.recipientEmail,
        subject,
        html,
        text,
        attachments: [
          {
            filename: "ticket-qr.png",
            content: input.qrCodePngBuffer,
            contentId: "ticket-qr",
          },
        ],
      });
      error = res.error;
      if (!error || (error.name !== "rate_limit_exceeded" && !/429|rate.?limit/i.test(error.message))) {
        break;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, i)));
    }
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Resend request failed." };
  }
}
