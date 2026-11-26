import { z } from "zod";

import { needKeys, phoneError, validPhone } from "./contact-fields.ts";

const needSchema = z.enum(needKeys);

export const fieldSchema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom complet.").max(120),
  email: z.email("Indiquez une adresse email valide.").max(254),
  company: z.string().trim().max(150).default(""),
  phone: z.string().trim().max(35).refine(validPhone, phoneError).default(""),
  need: needSchema,
  message: z
    .string()
    .trim()
    .min(10, "Décrivez votre besoin en au moins 10 caractères.")
    .max(4000),
});

export const contactSchema = fieldSchema.extend({
  website: z.string().max(200),
  token: z.string().max(2048),
  source: z
    .string()
    .regex(/^\/(?:[a-z0-9-]+\/)*$/)
    .max(200),
  requestId: z.uuid(),
});
export type Contact = z.infer<typeof contactSchema>;
