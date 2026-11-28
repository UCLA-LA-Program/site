import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { loginLinkEmail, type RenderedEmail } from "./email-templates";

const SENDER = { email: "admin@laprogramucla.com", name: "UCLA LA Program" };

/**
 * Send an email through the Cloudflare Email Service `send_email` binding.
 * Never throws: failures are logged so callers (e.g. BetterAuth) aren't broken.
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: RenderedEmail & { to: string }): Promise<boolean> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    if (!env.EMAIL) {
      // `next dev` (wrangler's getPlatformProxy) doesn't provide send_email
      // bindings; use `npm run preview` to send real email locally.
      console.error(
        `[email] EMAIL binding unavailable (next dev?); not sent "${subject}" to ${to}`,
      );
      return false;
    }
    const { messageId } = await env.EMAIL.send({
      from: SENDER,
      replyTo: SENDER.email,
      to,
      subject,
      html,
      text,
    });
    console.log(`[email] sent "${subject}" to ${to} (${messageId})`);
    return true;
  } catch (e) {
    const code = (e as { code?: string }).code ?? "UNKNOWN";
    const message = e instanceof Error ? e.message : String(e);
    console.error(`[email] failed to send "${subject}" to ${to}: ${code} ${message}`);
    return false;
  }
}

/**
 * True when the link points at a local server (`npm run dev` / `npm run
 * preview`). Keyed off the link itself rather than an env flag because
 * OpenNext bakes `.env` into every build, including `npm run deploy`, while
 * production links always point at the real domain.
 */
function isLocalUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

export async function sendMagicLink(email: string, url: string) {
  const { env } = await getCloudflareContext({ async: true });

  const name = await env.data
    ?.prepare("SELECT id, name FROM user WHERE email = ?")
    .bind(email)
    .first<string>("name");

  if (!name) {
    console.log(
      `User with email ${email} attempted to log in; no such user found`,
    );
    return;
  }

  // Local testing: print the link instead of emailing whoever you log in as.
  // Set EMAIL_LOCAL_SEND=true (with `npm run preview`) to send for real.
  if (isLocalUrl(url) && process.env.EMAIL_LOCAL_SEND !== "true") {
    console.log(`[email] login link for ${name} <${email}> (not emailed):\n${url}`);
    return;
  }

  await sendEmail({ to: email, ...loginLinkEmail({ name, actionUrl: url }) });
}
