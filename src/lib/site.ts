export const brand = {
  name: "Falcon3X",
  language: "fr",
  locale: "fr_CM",
  description:
    "Falcon3X conçoit des logiciels sur mesure et des plateformes sectorielles pour les entreprises au Cameroun.",
};

export const catalog = {
  expertises: {
    name: "Expertises",
    title: "Quatre expertises, un système cohérent.",
    description:
      "Reliez pilotage, coordination, opérations et données dans une architecture qui suit le fonctionnement de votre entreprise.",
  },
  services: {
    name: "Services",
    title: "Ingénierie logicielle sur mesure.",
    description:
      "De la digitalisation d’un processus à l’intégration de votre système d’information, Falcon3X développe des logiciels adaptés à votre entreprise.",
  },
  solutions: {
    name: "Solutions",
    title: "Des plateformes pour votre métier.",
    description:
      "Explorez les solutions Falcon3X conçues pour le commerce, l’hôtellerie-restauration, la gestion de flotte et la maîtrise des risques.",
  },
  secteurs: {
    name: "Secteurs",
    title: "Des logiciels ancrés dans le métier.",
    description:
      "Découvrez comment Falcon3X aborde les enjeux du commerce, de l’hôtellerie, de la logistique et des services aux entreprises.",
  },
} as const;

export type Catalog = keyof typeof catalog;
export const catalogKeys = Object.keys(catalog) as Catalog[];
export const navigation = [
  ...catalogKeys.map((id) => ({ href: `/${id}/`, label: catalog[id].name })),
  { href: "/methode/", label: "Méthode" },
];
export const entryPath = (category: Catalog, id: string) =>
  `/${category}/${id}/`;
export const indexable =
  !import.meta.env.DEV && import.meta.env.PUBLIC_SITE_INDEXABLE === true;
