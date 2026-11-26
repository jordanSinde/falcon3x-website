# Falcon3X

Site vitrine francophone pour une agence d’ingénierie logicielle B2B et un éditeur de plateformes sectorielles. Les pages sont prégénérées par Astro. Le serveur Node standalone traite le formulaire de contact.

## Démarrer

Prérequis. Node.js 24 LTS (version recommandée dans `.nvmrc`) ou Node.js 22 LTS à partir de 22.23.4, et npm 10.8.2 ou supérieur.

```sh
npm ci
npm run dev
```

Aperçu local sur `http://localhost:4321`. Le site est navigable sans clés. L’envoi nécessite une clé publique Turnstile au build et la configuration privée au runtime. Utiliser `.env` pour les variables publiques et `.env.runtime` pour les secrets en local. Les deux fichiers sont ignorés par Git.

```sh
npm run check
npm run lint
npm run format:check
npx playwright install chromium firefox webkit
npm test
npm run build
npm start
```

Le serveur de test construit une version locale distincte et simule Turnstile et Resend. Relancer le build avec les variables du domaine cible après les tests.

## Faire évoluer le contenu

- `src/content/` contient les collections validées par Astro. Ajouter une entrée avec un identifiant stable, un titre, une description unique et un ordre.
- Pour une solution, ajouter une illustration WebP au nom correspondant dans `src/assets/images/` et un libellé de besoin dans `src/lib/validation/contact-fields.ts`.
- Les ressources et études de cas restent en brouillon par défaut. Leur index est généré dès qu’une entrée du type correspondant passe en publication.
- Les routes actuelles servent le français à la racine. La langue, la locale et les libellés de navigation sont centralisés dans `src/lib/site.ts`. Prévoir des collections et variantes de routes propres à chaque langue lors de l’ajout de traductions vérifiées.

Le navigateur communique uniquement avec `POST /api/contact` et le widget de vérification si celui-ci est configuré. Le statut de succès reflète l’acceptation de la notification par Resend. L’exploitation de la messagerie et le suivi de livraison restent nécessaires.

- [Plan d’implémentation](docs/IMPLEMENTATION_PLAN.md)
- [Système graphique](docs/DESIGN_SYSTEM.md) et [animations](docs/MOTION_SYSTEM.md)
- [Stratégie SEO](docs/SEO_STRATEGY.md)
- [Contenus à valider](docs/CONTENT_VALIDATION.md) et [assets attendus](docs/ASSETS_REQUIRED.md)
- [Déploiement OVH](docs/DEPLOYMENT.md)
- [État et vérifications](docs/IMPLEMENTATION_PROGRESS.md)
