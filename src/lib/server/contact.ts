import { createHash } from "node:crypto";
import { contactSchema, type Contact } from "../validation/contact.ts";
import { notification, receipt } from "./emails.ts";

const maxBytes = 20 * 1024;
const oversized = Symbol("oversized");
const interval = 10 * 60_000;
const maxRequests = 5;
const maxClients = 4096;
const retention = 24 * 60 * 60_000;
const maxReferences = 4096;
const action = "contact";

type Mail = {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
};
type Services = {
  origin: URL;
  from: string;
  to: string;
  acknowledge: boolean;
  verify(
    token: string,
  ): Promise<{ success?: boolean; hostname?: string; action?: string }>;
  send(message: Mail, idempotencyKey: string): Promise<boolean>;
  now(): number;
};

function result(status: number, message: string, extra = {}, headers = {}) {
  return Response.json(
    { message, ...extra },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

async function readBody(request: Request) {
  if (Number(request.headers.get("content-length")) > maxBytes)
    return oversized;
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Corps absent");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > maxBytes) return oversized;
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function fingerprint(contact: Contact, source: string) {
  const fields = [
    contact.name,
    contact.email,
    contact.company,
    contact.phone,
    contact.need,
    contact.message,
    source,
  ];
  return createHash("sha256").update(JSON.stringify(fields)).digest("hex");
}

type Reference = {
  fingerprint: string;
  date: string;
  expires: number;
  pending: boolean;
  accepted: boolean;
};

export function createContactHandler(services: Services) {
  const limits = new Map<string, { count: number; until: number }>();
  const references = new Map<string, Reference>();
  function rateLimit(ip: string) {
    const now = services.now();
    if (limits.size >= maxClients) {
      for (const [key, limit] of limits)
        if (limit.until <= now) limits.delete(key);
    }
    const current = limits.get(ip);
    if (!current || current.until <= now) {
      if (!current && limits.size >= maxClients)
        return Math.ceil(interval / 1000);
      limits.set(ip, { count: 1, until: now + interval });
      return 0;
    }
    current.count++;
    return current.count > maxRequests
      ? Math.ceil((current.until - now) / 1000)
      : 0;
  }

  return async function handle(request: Request, ip: string) {
    if (request.method !== "POST")
      return result(405, "Méthode non autorisée.", {}, { Allow: "POST" });
    if (Number(request.headers.get("content-length")) > maxBytes)
      return result(413, "Votre demande est trop volumineuse.");
    if (
      !/^application\/json(?:\s*;|$)/i.test(
        request.headers.get("content-type") ?? "",
      )
    )
      return result(415, "Format de demande non pris en charge.");
    let body: unknown;
    try {
      body = await readBody(request);
    } catch {
      return result(400, "Votre demande est illisible.");
    }
    if (body === oversized)
      return result(413, "Votre demande est trop volumineuse.");
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      const fields = [
        ...new Set(parsed.error.issues.map((issue) => issue.path[0])),
      ];
      return result(422, "Vérifiez les champs du formulaire puis réessayez.", {
        fields,
      });
    }
    if (request.headers.get("origin") !== services.origin.origin)
      return result(403, "Origine de la demande non autorisée.");
    const contact = parsed.data;
    if (contact.website)
      return result(422, "La demande n’a pas pu être validée.");
    if (!contact.token)
      return result(
        422,
        "Effectuez la vérification de sécurité puis réessayez.",
      );
    try {
      const challenge = await services.verify(contact.token);
      if (
        !challenge.success ||
        challenge.hostname !== services.origin.hostname ||
        challenge.action !== action
      ) {
        return result(
          422,
          "La vérification de sécurité a expiré ou échoué. Réessayez.",
        );
      }
    } catch {
      return result(
        503,
        "La vérification est momentanément indisponible. Réessayez.",
      );
    }
    const retry = rateLimit(ip);
    if (retry)
      return result(
        429,
        "Trop de demandes. Patientez quelques minutes avant de réessayer.",
        {},
        { "Retry-After": String(retry) },
      );

    const now = services.now();
    const source = new URL(contact.source, services.origin).href;
    const hash = fingerprint(contact, source);
    const reference = contact.requestId;
    let record = references.get(reference);
    if (record && !record.pending && record.expires <= now) {
      references.delete(reference);
      record = undefined;
    }
    if (record && record.fingerprint !== hash)
      return result(
        409,
        "La demande a été modifiée. Réessayez avec les informations actuelles.",
      );
    const success = () =>
      result(200, "Votre demande a été transmise à Falcon3X.", { reference });
    if (record?.accepted) return success();
    if (record?.pending)
      return result(
        409,
        "Votre demande est en cours de traitement. Patientez avant de réessayer.",
      );
    if (!record) {
      if (references.size >= maxReferences) {
        for (const [id, entry] of references)
          if (!entry.pending && entry.expires <= now) references.delete(id);
        if (references.size >= maxReferences)
          return result(
            503,
            "Le formulaire est très sollicité. Réessayez plus tard.",
          );
      }
      record = {
        fingerprint: hash,
        date: new Date(now).toISOString(),
        expires: now + retention,
        pending: false,
        accepted: false,
      };
      references.set(reference, record);
    }
    record.pending = true;
    try {
      const accepted = await services.send(
        {
          from: services.from,
          to: services.to,
          replyTo: contact.email,
          ...notification(contact, reference, source, record.date),
        },
        `contact/${reference}`,
      );
      if (!accepted)
        return result(
          502,
          "La demande n’a pas pu être transmise. Vos informations sont conservées dans le formulaire.",
        );
      record.accepted = true;
      if (services.acknowledge) {
        try {
          await services.send(
            { from: services.from, to: contact.email, ...receipt(reference) },
            `receipt/${reference}`,
          );
        } catch {
          // L’acceptation de la notification principale détermine le résultat.
        }
      }
      return success();
    } catch {
      return result(
        502,
        "La demande n’a pas pu être transmise. Vous pouvez réessayer.",
      );
    } finally {
      record.pending = false;
    }
  };
}
