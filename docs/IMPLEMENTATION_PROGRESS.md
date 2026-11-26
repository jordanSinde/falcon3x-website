# État de l’implémentation

Le build Astro génère 26 pages publiques prérendues, une page 404 et un endpoint de contact dynamique. Parmi les pages publiques, 25 sont indexables avec la configuration de production. La politique de confidentialité est accessible depuis le formulaire et reste en `noindex` en attendant validation.

## Vérifications

| Contrôle                                   | Résultat                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Astro, TypeScript strict, ESLint, Prettier | Astro 7.4.13, adaptateur Node 11.1.14 et Node.js 24.22.3. Build, contrôles locaux et audit npm sans vulnérabilité détectée.                                                                                                                                                                                   |
| Playwright                                 | 20 scénarios réussis sur Chromium (Chrome), Firefox et WebKit. Quatre exécutions redondantes sont ignorées volontairement. Navigation et dimensions à 360, 390, 768, 1024, 1440 et 1920 px. Tests de l’animation, du menu, des onglets, du HTML sans JS, des liens, des métadonnées, de la 404 et du contact. |
| Contact                                    | 4 tests unitaires sur requêtes invalides, filtrage, échappement, limite, déduplication et accusé facultatif. Tests navigateur avec Turnstile et Resend simulés.                                                                                                                                               |
| Indexation                                 | Build local avec origine fictive HTTPS et indexation activée. Les 25 entrées du sitemap correspondent à des canonical absolues, avec titles et descriptions distincts. Robots d’environnement de test vérifié séparément.                                                                                     |
| Accessibilité                              | Axe sur l’accueil avec mouvement réduit, navigation clavier et états accessibles. Pour parcourir tous les liens dans WebKit en configuration macOS par défaut, la suite utilise Option+Tab.                                                                                                                   |

### Lighthouse mobile local

Lighthouse 13.6, Chrome et profil mobile simulé, sur l’accueil compilé avec indexation activée et domaine fictif. Mesure locale réalisée le 26 novembre 2026.

| Mesure           | Résultat |
| ---------------- | -------- |
| Performance      | 100/100  |
| Accessibilité    | 100/100  |
| Bonnes pratiques | 100/100  |
| SEO              | 100/100  |
| LCP              | 1,1 s    |
| CLS              | 0,002    |
| TBT              | 30 ms    |

Les mesures sont réalisées en laboratoire sans script tiers actif. Le P75 de terrain et l’INP restent à mesurer après mise en ligne.

### Revue des compositions

[Accueil 1440 px](captures/accueil-1440.jpg) · [Accueil 390 px](captures/accueil-390.jpg)

L’accueil conserve le hero sombre, les quatre expertises, la mosaïque sectorielle et la méthode de la V4 desktop. Le menu compact et la lecture verticale suivent la V4 mobile. La revue a porté sur les trois largeurs principales, sur une fiche de service et de solution, ainsi que sur le contact. Les corrections comprennent la fermeture du menu hors interaction, la lisibilité des animations, les ponctuations insécables et la simplification des légendes.

Le contrôle de design conserve les exceptions au style de l’inspecteur qui répondent au brief. L’intitulé du hero identifie l’activité B2B, IBM Plex Mono est réservé aux annotations, les filets structurent la grille et les éléments interactifs, et les quatre symboles relient les expertises au schéma d’ouverture. La scène SVG remplit le rôle de visuel en mouvement. Après ces exceptions, l’inspecteur remonte zéro échec et six avertissements de style à 390, 768 et 1440 px.

## Conditions de mise en ligne

- Valider le domaine, les mentions légales, la politique de confidentialité et le périmètre commercial des solutions. Les réalisations et ressources complètes seront publiées à partir des collections une fois leurs contenus validés.
- Configurer Resend et Turnstile, faire une demande de test avec les services réels et vérifier sa livraison.
- Appliquer les configurations Nginx et systemd sur le VPS, vérifier HTTPS et les journaux, puis activer l’indexation. Les configurations Linux sont fournies comme exemples. Le VPS n’a pas été modifié pendant l’implémentation.

### Critique finale

**Tour 2**

- **Vu en une seconde.** Le titre et les quatre plaques bleues.
- **Idée.** Les quatre dimensions de Falcon3X deviennent des couches qui convergent vers une seule architecture.
- **Interaction principale.** Les onglets de la méthode activent le détail d’une étape et la couche correspondante du diagramme.
- **Compositions.** Hero en deux moitiés, quatre expertises alignées, mosaïque sectorielle, méthode interactive, FAQ en vis-à-vis, formulaire et plan du site.
- **Évaluation visuelle.** Design 7,5 · ergonomie 8 · créativité 7 · contenu 7,5. Note interne pondérée de 7,6, ramenée à 6,5 par la grille de style qui pénalise les filets et annotations de la direction graphique retenue.
- **Points revus.** Le libellé de contact fut raccourci dans l’en-tête mobile, les légendes répétées retirées des sections et la convergence de la scène avancée pour rester visible pendant le scroll. Les fiches utilisent des illustrations de secteur en attendant des captures authentifiées.

Le principe du rapport imprimé (tirage 1182484687) a guidé la composition. Le hero côte à côte, les onglets, la FAQ et le formulaire reprennent les exigences des maquettes et du cahier des charges.
