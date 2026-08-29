export type EmailAttachment = {
  filename: string;
  content: Buffer;
};

export function normalizeEmail(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  const email = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: EmailAttachment[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      error:
        "Correo no configurado. Agrega RESEND_API_KEY y EMAIL_FROM en las variables de entorno (Vercel).",
    };
  }

  const from =
    process.env.EMAIL_FROM?.trim() || "Benfra English <onboarding@resend.dev>";

  const body: Record<string, unknown> = {
    from,
    to: [opts.to],
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  };

  if (opts.attachments?.length) {
    body.attachments = opts.attachments.map((file) => ({
      filename: file.filename,
      content: file.content.toString("base64"),
    }));
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as { message?: string; id?: string };

  if (!res.ok) {
    return {
      ok: false,
      error: data.message ?? `No se pudo enviar el correo (${res.status}).`,
    };
  }

  return { ok: true };
}
