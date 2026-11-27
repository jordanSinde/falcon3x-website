import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { z } from "astro/zod";

const faq = z.array(z.object({ question: z.string(), answer: z.string() }));
const sections = z
  .array(
    z.object({
      title: z.string(),
      text: z.string(),
      items: z.array(z.string()).optional(),
    }),
  )
  .min(2);

const base = z.object({
  title: z.string(),
  seoTitle: z.string(),
  description: z.string(),
  short: z.string(),
  order: z.number(),
  draft: z.boolean().default(false),
  sections,
  related: z.array(z.string()).default([]),
  faq: faq.default([]),
});

export const collections = {
  expertises: defineCollection({
    loader: file("src/content/expertises.json"),
    schema: base,
  }),
  services: defineCollection({
    loader: file("src/content/services.json"),
    schema: base.extend({
      sectors: z.array(z.string()).min(1),
      faq: faq.min(1),
    }),
  }),
  solutions: defineCollection({
    loader: file("src/content/solutions.json"),
    schema: base.extend({
      sector: z.string(),
      image: z.string(),
      alt: z.string(),
      need: z.string(),
      productUrl: z.url({ protocol: /^https$/ }).optional(),
    }),
  }),
  secteurs: defineCollection({
    loader: file("src/content/secteurs.json"),
    schema: base,
  }),
  editorial: defineCollection({
    loader: file("src/content/editorial.json"),
    schema: z.object({
      type: z.enum([
        "article",
        "guide",
        "case-study",
        "comparison",
        "technical",
      ]),
      title: z.string(),
      description: z.string(),
      body: z.array(z.string()).min(1),
      date: z.coerce.date(),
      draft: z.boolean().default(true),
    }),
  }),
};
