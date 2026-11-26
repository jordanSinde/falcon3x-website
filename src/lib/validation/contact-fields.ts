export const needs = {
  "sur-mesure": "Développement logiciel sur mesure",
  retail: "Falcon3X Retail",
  horeca: "Falcon3X Horeca",
  flotte: "Falcon3X Flotte",
  "risk-management": "Falcon3X Risk Management",
  integration: "Intégration ou refonte d’un système existant",
  partenariat: "Partenariat",
  autre: "Autre",
} as const;

export const needKeys = Object.keys(needs) as (keyof typeof needs)[];

export const phoneError =
  "Indiquez un numéro avec l’indicatif international, par exemple +237.";
export function validPhone(value: string) {
  const phone = value.trim();
  return (
    phone === "" ||
    (/^\+[1-9][\d ().-]+$/.test(phone) &&
      /^\d{7,15}$/.test(phone.replace(/\D/g, "")))
  );
}
