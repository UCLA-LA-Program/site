// Email templates, ported from Postmark ("Login Link" 44160184 and
// "Cancelled Observation" 44230508). Styles are inline because email clients
// strip <style> blocks; the wrapper mimics Postmark's "basic" layout.

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const SITE_URL = "https://laprogramucla.com";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const FONT =
  "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;";
const H1 = `${FONT} margin: 0 0 16px; color: #333333; font-size: 22px; font-weight: bold;`;
const P = `${FONT} margin: 0 0 16px; color: #51545E; font-size: 16px; line-height: 1.625;`;
const SUB = `${FONT} margin: 0 0 8px; color: #6B6E76; font-size: 13px; line-height: 1.625;`;
const LINK = "color: #3869D4;";

function layout(subject: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; width: 100%; background-color: #F2F4F6;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #F2F4F6;">
  <tr>
    <td align="center" style="padding: 24px 12px;">
      <table width="570" cellpadding="0" cellspacing="0" role="presentation" style="width: 100%; max-width: 570px; background-color: #FFFFFF; border-radius: 4px;">
        <tr>
          <td style="padding: 35px;">
${body}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

function button(href: string, label: string): string {
  return `<table align="center" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin: 30px auto;">
  <tr>
    <td align="center">
      <table border="0" cellspacing="0" cellpadding="0" role="presentation">
        <tr>
          <td style="border-radius: 3px; background-color: #22BC66;">
            <a href="${href}" target="_blank" style="${FONT} display: inline-block; padding: 10px 24px; border: 1px solid #22BC66; border-radius: 3px; color: #FFFFFF; font-size: 16px; font-weight: bold; text-decoration: none;">${label}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
}

const SIGN_OFF_HTML = `<p style="${P}">Thanks!<br>UCLA LA Program PDT</p>`;
const SIGN_OFF_TEXT = "Thanks!\nUCLA LA Program PDT";

function textHeading(name: string): string {
  const line = `Hi ${name}!`;
  const stars = "*".repeat(line.length);
  return `${stars}\n${line}\n${stars}`;
}

export function loginLinkEmail({
  name,
  actionUrl,
}: {
  name: string;
  actionUrl: string;
}): RenderedEmail {
  const subject =
    "[UCLA LA Program] Login link has been requested for your account";
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(actionUrl);

  const html = layout(
    subject,
    `<h1 style="${H1}">Hi ${safeName}!</h1>
<p style="${P}">You recently requested to login to the UCLA LA Program website at <a href="${SITE_URL}" style="${LINK}">laprogramucla.com</a>.</p>
<p style="${P}">Please click the button below to log in. <strong>This login link is only valid for 5 minutes.</strong></p>
${button(safeUrl, "Login")}
<p style="${P}">If you did not request a login link, you can safely ignore this email. Please reply to this email if you have questions.</p>
${SIGN_OFF_HTML}
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-top: 25px; padding-top: 25px; border-top: 1px solid #EAEAEC;">
  <tr>
    <td>
      <p style="${SUB}">If you’re having trouble with the button above, copy and paste the URL below into your web browser.</p>
      <p style="${SUB} word-break: break-all;"><a href="${safeUrl}" style="${LINK}">${safeUrl}</a></p>
    </td>
  </tr>
</table>`,
  );

  const text = `${textHeading(name)}

You recently requested to login to the UCLA LA Program website at ${SITE_URL}
Please click the button below to log in. This login link is only valid for 5 minutes.

Login ( ${actionUrl} )

If you did not request a login link, you can safely ignore this email. Please reply to this email if you have questions.

${SIGN_OFF_TEXT}

If you’re having trouble with the button above, copy and paste the URL below into your web browser.
${actionUrl}
`;

  return { subject, html, text };
}

export function cancelledObservationEmail({
  name,
  observationDate,
  sectionName,
}: {
  name: string;
  observationDate: string;
  sectionName: string;
}): RenderedEmail {
  const subject = "[UCLA LA Program] Your observation may have been cancelled";
  const signupUrl = `${SITE_URL}/observations/signup`;

  const html = layout(
    subject,
    `<h1 style="${H1}">Hi ${escapeHtml(name)}!</h1>
<p style="${P}">The following observation you signed up for may be cancelled due to an LA withdrawing, changing sections, etc.</p>
<p style="${P}">${escapeHtml(observationDate)}</p>
<p style="${P}">${escapeHtml(sectionName)}</p>
<p style="${P}">Please sign up for new observation slot(s) at your earliest convenience at <a href="${signupUrl}" style="${LINK}">laprogramucla.com/observations/signup</a>.</p>
<p style="${P}">Please reply to this email if you have any questions. We apologize for the inconvenience!</p>
${SIGN_OFF_HTML}`,
  );

  const text = `${textHeading(name)}

The following observation you signed up for may be cancelled due to an LA withdrawing, changing sections, etc.

${observationDate}
${sectionName}

Please sign up for new observation slot(s) at your earliest convenience at laprogramucla.com/observations/signup

Please reply to this email if you have any questions. We apologize for the inconvenience!

${SIGN_OFF_TEXT}
`;

  return { subject, html, text };
}
