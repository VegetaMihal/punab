import { getResendClient } from "@/lib/resend";
import {
  createCertificateEmailLog,
  updateCertificate,
} from "@/lib/repositories";
import type { Certificate } from "@/types/database";

type SendCertificateEmailInput = {
  certificate: Certificate;
  pdfBuffer: Buffer;
};

function resolveCertificateMailFrom(): string {
  const explicitCertificateFrom = process.env.CERTIFICATE_RESEND_FROM?.trim();
  if (explicitCertificateFrom) {
    return explicitCertificateFrom;
  }

  const sharedFrom = process.env.BLOODHERO_RESEND_FROM?.trim();
  if (sharedFrom) {
    return sharedFrom;
  }

  if (process.env.NODE_ENV === "development") {
    return "PUNAB <onboarding@resend.dev>";
  }

  return "PUNAB <noreply@punab.com>";
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildCertificateEmailHtml(certificate: Certificate, verificationUrl: string): string {
  const issueDate = new Date(certificate.issueDate).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const safeName = escapeHtml(certificate.recipientName);
  const safeTitle = escapeHtml(certificate.certificateTitle);
  const safeNumber = escapeHtml(certificate.certificateNumber ?? "");
  const safeReason = certificate.reason ? escapeHtml(certificate.reason) : "";
  const safeUrl = escapeHtml(verificationUrl);
  const siteUrl = verificationUrl ? new URL(verificationUrl).origin : "https://www.punab.com";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Your Certificate — ${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f1;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f3f4f1;">Your certificate (${safeNumber}) has been issued.</div>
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
        <span style="display:inline-block;background:#e8f1eb;color:#18572f;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:5px 12px;border-radius:999px;">Certificate issued</span>
      </p>
      <h1 style="margin:0 0 12px 0;font-size:21px;line-height:1.35;font-weight:700;color:#14281c;text-align:center;">Hello ${safeName}, your certificate is ready</h1>
      <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#45514a;text-align:center;">On behalf of PUNAB, we are pleased to present you the following certificate. Please find it attached as a PDF.</p>
    </td>
  </tr>

  <tr>
    <td style="padding:0 36px 20px 36px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f7f8f5;border:1px solid #e4e7e1;border-radius:10px;">
        <tr>
          <td style="padding:16px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;">Certificate</td>
        </tr>
        <tr>
          <td style="padding:0 20px 14px 20px;font-size:14px;color:#14281c;font-weight:600;">${safeTitle}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;border-top:1px solid #e4e7e1;">Certificate No.</td>
        </tr>
        <tr>
          <td style="padding:0 20px 14px 20px;font-size:14px;color:#14281c;font-weight:600;font-family:'SFMono-Regular',Consolas,Menlo,monospace;letter-spacing:0.05em;">${safeNumber}</td>
        </tr>
        <tr>
          <td style="padding:14px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;border-top:1px solid #e4e7e1;">Issue Date</td>
        </tr>
        <tr>
          <td style="padding:0 20px 14px 20px;font-size:14px;color:#14281c;font-weight:600;">${issueDate}</td>
        </tr>
        ${
          safeReason
            ? `<tr><td style="padding:14px 20px 4px 20px;font-size:11px;color:#7a857e;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;border-top:1px solid #e4e7e1;">Reason</td></tr>
        <tr><td style="padding:0 20px 16px 20px;font-size:14px;color:#45514a;">${safeReason}</td></tr>`
            : ""
        }
      </table>
    </td>
  </tr>

  ${
    safeUrl
      ? `<tr>
    <td align="center" style="padding:4px 36px 28px 36px;">
      <a href="${safeUrl}" style="display:inline-block;background:#18572f;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:8px;">Verify certificate</a>
    </td>
  </tr>`
      : ""
  }

  <tr>
    <td style="padding:0 36px 28px 36px;">
      <p style="margin:0 0 10px 0;font-size:14px;line-height:1.5;color:#45514a;">Thank you for your contribution and participation with PUNAB.</p>
      <p style="margin:12px 0 0 0;font-size:14px;line-height:1.5;color:#45514a;">With Regards,</p>
      <p style="margin:2px 0 0 0;font-size:15px;line-height:1.4;color:#14281c;font-weight:700;">Kazi Rohanuzzaman Mehal</p>
      <p style="margin:2px 0 0 0;font-size:13px;line-height:1.4;color:#18572f;font-weight:600;">PUNAB Technology &amp; Innovation Forum</p>
    </td>
  </tr>

  <tr>
    <td style="padding:20px 36px;background:#f7f8f5;border-top:1px solid #e4e7e1;text-align:center;">
      <p style="margin:0;font-size:12px;font-weight:600;color:#45514a;">Private University National Association of Bangladesh</p>
      <p style="margin:4px 0 0 0;font-size:11px;letter-spacing:0.08em;color:#7a857e;">UNITY &middot; MOBILIZING &middot; PROGRESS</p>
      <p style="margin:8px 0 0 0;font-size:12px;">
        <a href="${siteUrl}" style="color:#18572f;font-weight:600;text-decoration:none;">punab.com</a>
      </p>
    </td>
  </tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

export async function sendCertificateEmail(input: SendCertificateEmailInput): Promise<{ ok: boolean; error?: string }> {
  const recipient = input.certificate.recipientEmail?.trim() ?? "";
  if (!recipient) {
    await createCertificateEmailLog({
      certificateId: input.certificate.id,
      recipientEmail: "",
      subject: "Your PUNAB Certificate Has Been Issued",
      status: "FAILED: missing recipient email",
    });
    return { ok: false, error: "Recipient email missing" };
  }

  try {
    const resend = getResendClient();
    const subject = `Your Certificate — ${input.certificate.certificateTitle} (${input.certificate.certificateNumber})`;
    const verificationUrl = input.certificate.verificationUrl ?? "";
    const html = buildCertificateEmailHtml(input.certificate, verificationUrl);
    const text = [
      `Hello ${input.certificate.recipientName}, your certificate is ready`,
      "",
      `On behalf of PUNAB, we are pleased to present you the following certificate. Please find it attached as a PDF.`,
      "",
      `Certificate: ${input.certificate.certificateTitle}`,
      `Certificate No.: ${input.certificate.certificateNumber}`,
      `Issue Date: ${new Date(input.certificate.issueDate).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}`,
      input.certificate.reason ? `Reason: ${input.certificate.reason}` : "",
      "",
      verificationUrl ? `Verify certificate: ${verificationUrl}` : "",
      "",
      "Thank you for your contribution and participation with PUNAB.",
      "",
      "With Regards,",
      "Kazi Rohanuzzaman Mehal",
      "PUNAB Technology & Innovation Forum",
    ]
      .filter(Boolean)
      .join("\n");

    const { error } = await resend.emails.send({
      from: resolveCertificateMailFrom(),
      to: recipient,
      subject,
      html,
      text,
      attachments: [
        {
          filename: `${input.certificate.certificateNumber}.pdf`,
          content: input.pdfBuffer,
        },
      ],
    });

    if (error) {
      await createCertificateEmailLog({
        certificateId: input.certificate.id,
        recipientEmail: recipient,
        subject,
        status: `FAILED: ${error.message}`,
      });
      return { ok: false, error: error.message };
    }

    await createCertificateEmailLog({
      certificateId: input.certificate.id,
      recipientEmail: recipient,
      subject,
      status: "SENT",
    });
    await updateCertificate(input.certificate.id, {
      status: "EMAILED",
      emailSentAt: new Date(),
    });
    return { ok: true };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await createCertificateEmailLog({
      certificateId: input.certificate.id,
      recipientEmail: recipient,
      subject: "Your PUNAB Certificate Has Been Issued",
      status: `FAILED: ${error}`,
    });
    return { ok: false, error };
  }
}
