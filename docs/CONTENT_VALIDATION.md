# Contenus à valider avant publication

| Point                           | Preuve ou décision à obtenir                                                                                                                                                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Statut juridique et publication | Dénomination, forme, siège, identifiants, directeur de publication, coordonnées et hébergeur. La mention « Falcon3x SAS » de la maquette reste à vérifier.                                                                   |
| Certifications et garanties     | Justificatifs pour ISO, conformité NF525, références RGPD, hébergement souverain, support dédié/24 h et garantie 99,98 %.                                                                                                    |
| Délais et conditions            | Confirmer le cadrage de dix jours, le premier déploiement annoncé en 4 à 8 semaines, le rythme de sprint, le SLA et la promesse de réponse en deux heures. Ces valeurs sont retirées du site.                                |
| Retail                          | Vérifier la caisse omnicanale, les prix dégressifs, le multisite, le réassort prédictif et les modalités de déploiement. Le texte public retient achats, ventes et stocks.                                                   |
| Horeca                          | Vérifier réservations, plan de salle, écrans cuisine KDS, comptoir bar et temps réel. Le texte public retient hébergement, restauration et bar.                                                                              |
| Flotte                          | Vérifier cartes carburant, sinistres, maintenance préventive et l’affirmation −19 % TCO. Le texte public retient parc et maintenance.                                                                                        |
| Risk Management                 | Vérifier l’horodatage, les modalités d’audit, la remédiation et l’affirmation « 100 % audits ». Le texte public retient le périmètre métier général.                                                                         |
| Résultats et témoignages        | Confirmer Claire Lefèvre / Maison Delacroix / −32 % / 18 boutiques, Marc Deschamps / Groupe Nord Table / +4,2 pts, Sébastien Bazin / Aura Logistique / 3×. Obtenir méthodes de calcul, période, autorisations et logos.      |
| Commercialisation               | Confirmer le statut des solutions, les modules disponibles, les conditions d’hébergement, de déploiement, de support et les zones desservies.                                                                                |
| Données et analytics            | Compléter l’identité du responsable du traitement, l’adresse dédiée, les durées de conservation, les modalités d’exercice des droits, les destinataires, les transferts éventuels et la politique de consentement à valider. |

## Mentions légales, brouillon interne

Renseigner l’éditeur, le directeur de publication, un contact vérifié, les identifiants légaux applicables, l’adresse et les coordonnées de l’hébergeur. Valider le texte avant de créer la route publique `/mentions-legales/` et son lien de pied de page. La politique de confidentialité accessible depuis le formulaire décrit le traitement implémenté et reste en `noindex` jusqu’à validation.

## Publication éditoriale

Les listings `/realisations/` et `/ressources/` sont générés dès publication d’un contenu complet et validé. Utiliser la collection `editorial`, valider la date, les autorisations et les sources, puis passer `draft` à `false`.
