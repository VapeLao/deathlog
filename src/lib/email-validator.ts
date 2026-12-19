import dns from "dns/promises";

const DISPOSABLE_DOMAINS = new Set([
  "10minutemail.com",
  "10minutemail.net",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "sharklasers.com",
  "grr.la",
  "mailinator.com",
  "maildrop.cc",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "tempmailo.com",
  "throwawaymail.com",
  "trashmail.com",
  "trashmail.me",
  "trashmail.net",
  "dispostable.com",
  "fakeinbox.com",
  "getnada.com",
  "nada.email",
  "mohmal.com",
  "minutemail.com",
  "mailnesia.com",
  "mintemail.com",
  "mytemp.email",
  "emailondeck.com",
  "burnermail.io",
  "inboxkitten.com",
  "moakt.com",
  "discard.email",
  "spamgourmet.com",
  "mailcatch.com",
  "getairmail.com",
  "crazymailing.com",
  "harakirimail.com",
  "tempr.email",
  "dropmail.me",
  "tmail.ws",
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "fake.com",
]);

const TRUSTED_MAJOR_PROVIDERS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "yahoo.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
  "zoho.com",
  "gmx.com",
]);

export function canonicalizeEmail(rawEmail: string): string {
  const email = rawEmail.trim().toLowerCase();
  const at = email.indexOf("@");
  if (at === -1) return email;
  let local = email.slice(0, at);
  let domain = email.slice(at + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") {
    local = local.split("+")[0].replace(/\./g, "");
  } else {
    local = local.split("+")[0];
  }
  return `${local}@${domain}`;
}

export async function validateRealEmail(
  rawEmail: string
): Promise<{ ok: boolean; email: string; canonicalEmail: string; error?: string }> {
  const email = rawEmail.trim().toLowerCase();
  const canonicalEmail = canonicalizeEmail(email);
  if (!email || email.length > 120) {
    return { ok: false, email, canonicalEmail, error: "Enter a valid email address." };
  }

  const match = email.match(/^([a-z0-9._%+-]{1,64})@([a-z0-9.-]+\.[a-z]{2,24})$/i);
  if (!match) {
    return { ok: false, email, canonicalEmail, error: "Invalid email format." };
  }

  const localPart = match[1];
  const domain = match[2].toLowerCase();

  if (localPart.includes("+")) {
    return {
      ok: false,
      email,
      canonicalEmail,
      error: "Email aliases with '+' are not allowed. Use your primary email address.",
    };
  }

  if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) {
    return { ok: false, email, canonicalEmail, error: "Invalid email address." };
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      ok: false,
      email,
      canonicalEmail,
      error: "Temporary or disposable emails are not allowed. Use a real Gmail or email.",
    };
  }

  // Block common disposable subdomains like *.yopmail.com / *.tempmail.*
  for (const blocked of ["tempmail", "temp-mail", "10minutemail", "guerrillamail", "yopmail", "mailinator", "trashmail"]) {
    if (domain.includes(blocked)) {
      return {
        ok: false,
        email,
        canonicalEmail,
        error: "Temporary or disposable emails are not allowed. Use a real Gmail or email.",
      };
    }
  }

  // Fast-pass trusted major providers (still requires 6-digit inbox code!)
  if (TRUSTED_MAJOR_PROVIDERS.has(domain)) {
    return { ok: true, email, canonicalEmail };
  }

  // Verify real DNS MX records so invented domains cannot register
  try {
    const mx = await Promise.race([
      dns.resolveMx(domain),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("dns_timeout")), 2500)
      ),
    ]);
    if (!Array.isArray(mx) || mx.length === 0) {
      return {
        ok: false,
        email,
        canonicalEmail,
        error: "That email domain cannot receive mail. Use a real Gmail or email address.",
      };
    }
    return { ok: true, email, canonicalEmail };
  } catch {
    return {
      ok: false,
      email,
      canonicalEmail,
      error: "That email domain does not exist. Use a real Gmail or email address.",
    };
  }
}
