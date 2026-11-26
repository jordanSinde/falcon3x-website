# Déploiement sur VPS OVH

Cible. Nginx termine TLS. Astro Node standalone écoute sur `127.0.0.1:4321`. Le système de fichiers contient des versions indépendantes et un lien `/srv/falcon3x/current` désigne la version active. Aucune opération distante n’a été exécutée par l’implémentation.

## Installation et configuration

1. Installer Node.js 24 LTS ou 22 LTS (≥22.23.4), npm, Nginx et Certbot selon la distribution. Vérifier `command -v node` et adapter le chemin absolu dans `deploy/falcon3x.service`.
2. Créer l’utilisateur système `falcon3x` sans shell de connexion et les dossiers `/srv/falcon3x/releases`, `/var/www/acme`, `/etc/falcon3x`. Le compte d’installation écrit dans `releases`. L’utilisateur du service et Nginx doivent pouvoir lire les fichiers nécessaires. Réserver le port local à Astro.
3. Copier le code dans `/srv/falcon3x/releases/<version>`. Dans ce dossier, exécuter `npm ci` et `npm run build`. Pour le build, fournir `SITE_URL` avec l’origine HTTPS et `PUBLIC_TURNSTILE_SITE_KEY`. Laisser `SITE_INDEXABLE=false` jusqu’à validation des contenus et du domaine. `GOOGLE_SITE_VERIFICATION` et `PUBLIC_ANALYTICS_ID` sont optionnelles.
4. Créer `/etc/falcon3x/runtime.env`, propriété root, mode 0600. Y définir `SITE_URL` avec la même origine qu’au build, `HOST=127.0.0.1`, `PORT=4321`, `CONTACT_TRUST_PROXY=true` si Nginx est le seul proxy local, puis les variables privées. Fournir ces secrets au runtime uniquement.
5. Préparer le lien, installer le service et démarrer.

```sh
sudo ln -s /srv/falcon3x/releases/<version> /srv/falcon3x/current
sudo cp deploy/falcon3x.service /etc/systemd/system/falcon3x.service
sudo systemctl daemon-reload
sudo systemctl enable --now falcon3x.service
curl -fsS http://127.0.0.1:4321/ -o /dev/null
```

### HTTPS et Nginx

Faire pointer le DNS A et, si applicable, AAAA vers le VPS. Lors du premier déploiement, activer d’abord le serveur HTTP de l’exemple Nginx, avec le vrai domaine et la racine ACME. Vérifier les fichiers chargés avec `nginx -T`, puis `sudo nginx -t` et `sudo systemctl reload nginx`.

```sh
sudo certbot certonly --webroot -w /var/www/acme -d <domaine>
sudo certbot renew --dry-run
```

Une fois les certificats obtenus, installer le bloc HTTPS et vérifier les chemins TLS et le port upstream. Activer le fichier dans `sites-enabled`, tester avec `sudo nginx -t` et recharger. Configurer le hook de renouvellement Certbot pour recharger Nginx. Vérifier en HTTPS la page d’accueil, une fiche, un chemin inexistant, le formulaire et les redirections HTTP. Un alias `www`, s’il est retenu, doit disposer d’un certificat couvrant l’alias et rediriger vers le domaine canonique.

Autoriser SSH, HTTP et HTTPS au pare-feu. Garder le port Node local. Avant toute modification de pare-feu, vérifier que l’accès SSH actuel reste autorisé. Vérifier la politique de rétention des journaux Nginx et journald. La configuration Nginx désactive le journal d’accès du formulaire et applique une limite avant l’appel à Turnstile. En préproduction, ajouter la protection HTTP Basic et l’en-tête `X-Robots-Tag` proposés. Conserver `SITE_INDEXABLE=false` et utiliser une origine distincte.

### Resend et Turnstile

1. Dans Resend, vérifier le domaine d’envoi et publier les enregistrements DNS demandés. Créer une clé d’envoi et configurer `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (expéditeur du domaine vérifié) et `CONTACT_TO_EMAIL` (boîte Falcon3X). `CONTACT_SEND_RECEIPT=true` active l’accusé facultatif. Le prospect est placé en Reply-To sur la notification.
2. Dans Cloudflare, créer un widget Turnstile et autoriser le nom d’hôte final. Mettre la clé publique dans l’environnement de build et `TURNSTILE_SECRET_KEY` dans le runtime. La validation contrôle aussi le nom d’hôte et l’action `contact`. Les clés fictives officielles utilisent un nom d’hôte et une action différents. Exécuter les tests locaux du dépôt pour la simulation complète.
3. Tester une demande de bout en bout après configuration, avec des coordonnées de test autorisées. Vérifier l’événement et la livraison dans Resend, la réception dans la boîte, le Reply-To et la règle de traitement des demandes.

Le site ne possède aucun registre persistant. L’acceptation Resend autorise le succès dans le formulaire. Le suivi de livraison et la gestion des rebonds se font dans Resend et la messagerie. Le compteur et le verrou de soumission sont propres à un processus Node et se réinitialisent au redémarrage. Le reverse proxy maintient sa propre limite. Le SDK utilise les clés d’idempotence de Resend. Après un redémarrage, une nouvelle tentative ambiguë peut nécessiter une vérification dans Resend, car la date de la première tentative était mémorisée dans le processus. Une future intégration CRM peut remplacer ou compléter l’appel de notification dans `src/lib/server/contact.ts`.

## Mise à jour et retour arrière

Construire dans un nouveau répertoire de version, avec les variables du domaine cible. Vérifier le build et conserver la version précédente. Sur Linux, basculer atomiquement le lien sur le même système de fichiers.

```sh
sudo ln -s /srv/falcon3x/releases/<nouvelle-version> /srv/falcon3x/current.next
sudo mv -Tf /srv/falcon3x/current.next /srv/falcon3x/current
sudo systemctl restart falcon3x.service
sudo systemctl is-active falcon3x.service
```

Tester les routes publiques et le formulaire. Pour un retour arrière, répéter la bascule avec le répertoire précédent puis redémarrer le service. Préserver le fichier d’environnement compatible avec la version précédente. Vérifier `journalctl -u falcon3x.service` et la rotation des fichiers Nginx via la configuration `logrotate` de la distribution.

### Mesure d’audience

Par défaut, aucun script externe de mesure n’est chargé. Pour GA4, définir `PUBLIC_ANALYTICS_ID` au build et désactiver la mesure améliorée du formulaire et la collecte automatique non pertinente dans la propriété. Le pied de page demande une activation explicite. Les événements sont `contact_form_start`, `contact_form_success`, `contact_form_error`, `request_demo_click`, `solution_view`, `service_view` et `cta_click`. Aucun champ de formulaire n’est ajouté aux événements. Valider la politique de consentement et de conservation applicable avant activation.
