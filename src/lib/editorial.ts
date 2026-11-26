import { getCollection } from "astro:content";

export async function publishedEditorial() {
  return (await getCollection("editorial"))
    .filter(({ data }) => !data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const editorialPaths = {
  article: "articles",
  guide: "guides",
  "case-study": "etudes-de-cas",
  comparison: "comparatifs",
  technical: "technique",
} as const;

export const method = [
  {
    label: "Cadrage",
    title: "Immersion métier et cartographie des flux",
    text: "Nous rencontrons les équipes, observons les situations de travail et identifions les décisions à outiller. Le cadrage aboutit à une cartographie des flux, à un périmètre priorisé et à des critères de réussite.",
    result: "Feuille de route priorisée",
  },
  {
    label: "Architecture",
    title: "Design système et modélisation des données",
    text: "Nous prototypons les parcours clés et définissons les données de référence, les rôles et les interfaces. L’architecture tient compte des outils à conserver et des contraintes d’exploitation.",
    result: "Parcours et architecture validés",
  },
  {
    label: "Ingénierie",
    title: "Ingénierie agile et intégration SI",
    text: "Nous développons par incréments, démontrons les parcours aux équipes et vérifions les échanges avec le système d’information. Les retours terrain orientent les itérations suivantes.",
    result: "Incréments testés avec les équipes",
  },
  {
    label: "Déploiement",
    title: "Mise en production, formation et maintenance",
    text: "Nous préparons la reprise des données, la mise en service et l’accompagnement des utilisateurs. Les modalités de supervision, de support et de maintenance sont définies avec l’entreprise.",
    result: "Plan de mise en service et de suivi",
  },
];

export const commonFaq = [
  {
    question: "Sur mesure ou solution sectorielle ?",
    answer:
      "Falcon3X conçoit des plateformes sur mesure et édite des solutions pour des métiers ciblés. Le premier échange permet d’identifier les besoins couverts par une solution et les adaptations à étudier.",
  },
  {
    question: "Combien de temps faut-il pour lancer une première version ?",
    answer:
      "Le délai dépend du périmètre, de la qualité des données et des systèmes à connecter. Le cadrage permet de définir une première version utile et d’établir un calendrier avec vos équipes.",
  },
  {
    question: "Pouvez-vous connecter nos outils existants ?",
    answer:
      "Nous étudions les interfaces disponibles, les formats d’échange, les droits et la qualité des données. Cet inventaire permet de proposer une intégration adaptée à votre ERP, CRM ou logiciel comptable.",
  },
  {
    question: "Comment préparer le premier échange ?",
    answer:
      "Décrivez le processus à améliorer, les outils utilisés et les équipes concernées. Un exemple concret de difficulté ou de double saisie aide à identifier le premier chantier.",
  },
];

export const about = [
  {
    title: "Deux activités complémentaires",
    text: "Falcon3X développe des logiciels et des plateformes sur mesure. L’agence édite aussi des solutions sectorielles pour le commerce, l’hôtellerie-restauration, la gestion de flotte et la maîtrise des risques.",
  },
  {
    title: "Une démarche centrée sur l’entreprise",
    text: "Chaque projet commence par l’observation des décisions, des équipes, du travail opérationnel et des données. Cette lecture commune aide à définir un périmètre utile et à construire un logiciel que l’entreprise peut exploiter.",
  },
  {
    title: "Un premier marché au Cameroun",
    text: "Falcon3X s’adresse d’abord aux entreprises au Cameroun. Les conditions d’intervention et d’accompagnement sont précisées selon le projet et les besoins de vos équipes.",
  },
];
