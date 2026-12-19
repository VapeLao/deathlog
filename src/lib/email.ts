/**
 * Transactional email delivery via Resend REST API (zero extra npm dependencies).
 * Configure RESEND_API_KEY and EMAIL_FROM (e.g. "DEATHLOG <noreply@deathlog.lol>") in production.
 */

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "DEATHLOG <noreply@deathlog.lol>";

  if (!apiKey) {
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "Email delivery failed");
      return { ok: false, error: errText.slice(0, 200) };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Email request failed",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendVerificationCodeEmail(to: string, code: string) {
  return sendTransactionalEmail({
    to,
    subject: `${code} is your deathlog.lol verification code`,
    text: `Your deathlog.lol verification code is: ${code}\n\nThis code expires in 10 minutes. Never share it with anyone.`,
    html: `
      <div style="background:#050507;color:#ffffff;font-family:Inter,system-ui,sans-serif;padding:32px;border-radius:16px;max-width:480px;margin:0 auto;border:1px solid #222;">
        <div style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin-bottom:14px;">deathlog.lol</div>
        <p style="color:#a1a1aa;font-size:13px;line-height:1.6;margin:0 0 18px 0;">Enter this 6-digit code to verify your email and finish creating your account:</p>
        <div style="background:#0d0d11;border:1px solid #26262c;border-radius:12px;padding:18px;text-align:center;font-family:monospace;font-size:32px;font-weight:700;letter-spacing:0.28em;color:#ffffff;margin-bottom:18px;">
          ${code}
        </div>
        <p style="color:#71717a;font-size:12px;line-height:1.5;margin:0;">Expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(to: string, username: string, resetUrl: string) {
  const safeUser = username.replace(/[<>&"]/g, "");
  return sendTransactionalEmail({
    to,
    subject: "Reset your deathlog.lol password",
    text: `Hi @${safeUser},\n\nUse this link to reset your deathlog.lol password (expires in 30 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="background:#050507;color:#ffffff;font-family:Inter,system-ui,sans-serif;padding:32px;border-radius:16px;max-width:520px;margin:0 auto;border:1px solid #222;">
        <div style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin-bottom:16px;">deathlog.lol</div>
        <p style="color:#d4d4d8;font-size:14px;line-height:1.6;">Hi <strong>@${safeUser}</strong>,</p>
        <p style="color:#a1a1aa;font-size:14px;line-height:1.6;">Click the button below to reset your password. This link expires in 30 minutes and can only be used once.</p>
        <div style="margin:24px 0;">
          <a href="${resetUrl}" style="display:inline-block;background:#ffffff;color:#000000;font-weight:600;font-size:13px;padding:12px 22px;border-radius:10px;text-decoration:none;">Reset Password</a>
        </div>
        <p style="color:#71717a;font-size:12px;line-height:1.5;">If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export async function sendPurchaseReceiptEmail(opts: {
  to: string;
  username: string;
  productLabel: string;
  amountFormatted: string;
  provider: string;
  orderId: string;
}) {
  const safeUser = opts.username.replace(/[<>&"]/g, "");
  return sendTransactionalEmail({
    to: opts.to,
    subject: `Receipt: ${opts.productLabel} — deathlog.lol`,
    text: `Hi @${safeUser},\n\nThank you for your purchase on deathlog.lol!\nItem: ${opts.productLabel}\nAmount: ${opts.amountFormatted}\nMethod: ${opts.provider}\nOrder ID: ${opts.orderId}\n\nYour perks and Discord role have been activated.`,
    html: `
      <div style="background:#050507;color:#ffffff;font-family:Inter,system-ui,sans-serif;padding:32px;border-radius:16px;max-width:520px;margin:0 auto;border:1px solid #222;">
        <div style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin-bottom:16px;">deathlog.lol</div>
        <p style="color:#d4d4d8;font-size:14px;">Thanks <strong>@${safeUser}</strong> — your upgrade is now active.</p>
        <div style="background:#0d0d11;border:1px solid #222;border-radius:12px;padding:16px;margin:20px 0;font-size:13px;color:#d4d4d8;">
          <div><strong>Product:</strong> ${opts.productLabel}</div>
          <div style="margin-top:6px;"><strong>Total:</strong> ${opts.amountFormatted}</div>
          <div style="margin-top:6px;"><strong>Method:</strong> ${opts.provider}</div>
          <div style="margin-top:6px;color:#71717a;font-family:monospace;">Order: ${opts.orderId}</div>
        </div>
        <p style="color:#a1a1aa;font-size:12px;">Your account perks and matching Discord server role have been synced automatically.</p>
      </div>
    `,
  });
}
