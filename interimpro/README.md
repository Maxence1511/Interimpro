# InterimPro

Suivi de missions d'intérim pour soignants. Application reprise de Base44 :
les écrans (`src/`) sont ceux de Base44 ; la couche Base44 est remplacée par Supabase.

- **Front** : React + Vite + Tailwind, hébergé sur Vercel
- **Serveur** : Supabase (Postgres, authentification, fichiers, fonctions, tâches planifiées)
- **Services** : Stripe (abonnements), Google Agenda, API Claude (fiches de paie), Resend (e-mails)

`src/api/base44Client.js` garde l'interface du SDK Base44 (`base44.entities…`, `base44.auth…`) au-dessus de Supabase.

## Développement

    cp .env.example .env.local   # URL et clé publique du projet Supabase
    npm install
    npm run dev

## Mise en service

1. **Supabase** : créer (ou réactiver) le projet, puis `supabase link --project-ref <ref>`.
2. **Secrets du planificateur**, dans l'éditeur SQL, avant d'appliquer les migrations :

       select vault.create_secret('https://<ref>.supabase.co', 'project_url');
       select vault.create_secret('<une longue chaîne aléatoire>', 'cron_secret');

3. `supabase db push` puis `supabase functions deploy`.
4. **Secrets des fonctions** (`supabase secrets set NOM=valeur`) :

   | Nom | Rôle |
   |---|---|
   | `APP_URL` | Adresse publique de l'application |
   | `CRON_SECRET` | La même valeur que `cron_secret` ci-dessus |
   | `ANTHROPIC_API_KEY` | Analyse des fiches de paie (`ANTHROPIC_MODEL` en option) |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Agenda |
   | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Abonnements |
   | `RESEND_API_KEY`, `EMAIL_FROM` | E-mails (domaine vérifié chez Resend) |

5. **Authentification** (Supabase > Authentication) : laisser la confirmation d'e-mail activée
   (les droits d'accès reposent sur l'adresse), ajouter l'adresse de l'application aux « Redirect URLs »,
   activer le fournisseur Google.
6. **Google Cloud** : URI de redirection autorisées
   `https://<ref>.supabase.co/auth/v1/callback` (connexion) et
   `https://<ref>.supabase.co/functions/v1/gcalCallback` (agenda). Activer l'API Google Calendar.
7. **Stripe** : webhook vers `https://<ref>.supabase.co/functions/v1/stripeWebhook` avec les événements
   `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.
8. **Vercel** : dossier racine `interimpro`, variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.

## Écarts avec la version Base44

- Page de connexion propre à l'application (`/login`) à la place de celle de Base44.
- Chaque utilisateur doit reconnecter son Google Agenda une fois ; l'accès demandé est en lecture seule.
- L'abonnement n'est modifiable que par le serveur ; le paiement crée le profil s'il manque.
- Fiches de paie et photos dans un espace privé (liens signés).
- Les e-mails sont limités au contact de l'équipe et à la recommandation, avec un plafond par jour.
- Non repris, car inutilisés par l'application : `gcalWebhookHandler` et la page `OAuthConsent`.

## Comportements de Base44 conservés, à revoir

- La synchronisation Google Agenda détecte « nuit » et « dimanche » en heure UTC.
- Elle applique +30 % le dimanche, alors que la saisie manuelle applique +50 %.
- Elle compte toujours 1 h de pause.

## Données

Les données de Base44 ne sont pas encore importées. Les lignes sont rattachées par adresse e-mail
(`created_by`) et les identifiants Base44 peuvent être conservés.
