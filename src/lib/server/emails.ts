import type { Contact } from "../validation/contact.ts";
import { needs } from "../validation/contact-fields.ts";

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => entities[char]);

function template(title: string, body: string) {
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><body style="margin:0;background:#faf9fe;color:#0d0e12;font:16px/1.6 Arial,sans-serif"><div style="max-width:640px;margin:auto;padding:24px"><div style="background:#002452;color:#fff;padding:20px;font-size:22px">Falcon3X</div><h1 style="color:#002452;font-size:26px">${title}</h1>${body}</div></body></html>`;
}

export function notification(
  contact: Contact,
  reference: string,
  source: string,
  date: string,
) {
  const fields = [
    ["Référence", reference],
    ["Date", date],
    ["Nom", contact.name],
    ["Email", contact.email],
    ["Entreprise", contact.company || "Non renseignée"],
    ["Téléphone", contact.phone || "Non renseigné"],
    ["Besoin", needs[contact.need]],
    ["Page source", source],
  ];
  return {
    subject: `Nouvelle demande Falcon3X · ${reference}`,
    text: `${fields.map(([label, value]) => `${label} : ${value}`).join("\n")}\n\nMessage\n${contact.message}`,
    html: template(
      "Nouvelle demande",
      `<dl>${fields.map(([label, value]) => `<dt><strong>${label}</strong></dt><dd>${escape(value)}</dd>`).join("")}</dl><h2>Message</h2><p>${escape(contact.message).replaceAll("\n", "<br>")}</p>`,
    ),
  };
}

export function receipt(reference: string) {
  const message =
    "Votre demande a été transmise à l’équipe Falcon3X. Vous pouvez conserver cette référence pour votre prochain échange.";
  return {
    subject: `Votre demande Falcon3X · ${reference}`,
    text: `${message}\n\nRéférence : ${reference}`,
    html: template(
      "Merci pour votre demande",
      `<p>${message}</p><p><strong>Référence</strong> ${reference}</p>`,
    ),
  };
}
