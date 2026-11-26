import type { APIRoute } from "astro";
import { isIP } from "node:net";
import { createContactHandler } from "../../lib/server/contact";
import { Resend } from "resend";

export const prerender = false;
const runtime = process.env;
const endpoint = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
let handler: ReturnType<typeof createContactHandler> | undefined;

const respond = (status: number, message: string, headers = {}) =>
  Response.json(
    { message },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );

export const ALL: APIRoute = async ({ request, site, clientAddress }) => {
  if (request.method !== "POST")
    return respond(405, "Méthode non autorisée.", { Allow: "POST" });
  const {
    RESEND_API_KEY,
    CONTACT_FROM_EMAIL,
    CONTACT_TO_EMAIL,
    TURNSTILE_SECRET_KEY,
  } = runtime;
  if (
    !RESEND_API_KEY ||
    !CONTACT_FROM_EMAIL ||
    !CONTACT_TO_EMAIL ||
    !TURNSTILE_SECRET_KEY
  ) {
    return respond(503, "Le formulaire est momentanément indisponible.");
  }
  const origin = import.meta.env.DEV ? new URL(request.url) : site;
  if (
    !origin ||
    (runtime.SITE_URL &&
      !import.meta.env.DEV &&
      new URL(runtime.SITE_URL).origin !== origin.origin)
  ) {
    return respond(503, "Le formulaire est momentanément indisponible.");
  }
  const forwarded = request.headers.get("x-real-ip");
  const localProxy =
    clientAddress === "127.0.0.1" ||
    clientAddress === "::1" ||
    clientAddress === "::ffff:127.0.0.1";
  const ip =
    runtime.CONTACT_TRUST_PROXY === "true" &&
    localProxy &&
    forwarded &&
    isIP(forwarded)
      ? forwarded
      : clientAddress;
  if (!handler) {
    const resend = new Resend(RESEND_API_KEY);
    handler = createContactHandler({
      origin,
      from: CONTACT_FROM_EMAIL,
      to: CONTACT_TO_EMAIL,
      acknowledge: runtime.CONTACT_SEND_RECEIPT === "true",
      async verify(token) {
        const response = await fetch(endpoint, {
          method: "POST",
          body: new URLSearchParams({
            secret: TURNSTILE_SECRET_KEY,
            response: token,
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) throw new Error("Vérification indisponible");
        return await response.json();
      },
      async send(message, idempotencyKey) {
        const { data, error } = await resend.emails.send(message, {
          idempotencyKey,
          signal: AbortSignal.timeout(8000),
        });
        return !error && Boolean(data?.id);
      },
      now: Date.now,
    });
  }
  return handler(request, ip);
};
