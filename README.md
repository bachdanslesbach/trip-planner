# Trip Planner

> 🇫🇷 [Lire en français ↓](#français)

A collaborative trip planner for families and groups. Vote on activities, restaurants, films, dishes and games. Fill the schedule together. Mobile-first.

Originally built for one family's summer trip. Re-packaged here as an open template you can fork and deploy for your own group in ~15 minutes.

![App screenshot — main screen with vote buttons and member badges](docs/screenshot.png)

## Features

- **Group identification by first name** — no signup, no password. Each person taps their name on the welcome screen; the choice is remembered locally.
- **Vote 0–4** on any item (activity, restaurant, film, dish, game, or a custom category you create). Always-visible legend "0 = no, 4 = love".
- **Custom categories** — beyond the built-ins, create your own groupings (Books, Music, Photo spots…).
- **Per-vote comments** + a separate **discussion thread per item** for collaborative debate.
- **Schedule** with 5 slots per day (morning / lunch / afternoon / dinner / evening). Up to 2 activities per slot. Meals can be "at home" (multi-select dishes for the menu) or "outside" (restaurant or picnic).
- **"I'm in" toggle** on each scheduled item — some go on the activity while the rest stay home cooking.
- **Smart hints**: full-group day → suggest a meal outside; subset day → suggest cooking at home.
- **Analyse page**: full consensus, enthusiastic subgroups (with explicit teams), divisive items, items to schedule near each other (Haversine-based), top-to-schedule.
- **Map** (OpenStreetMap + Leaflet) showing all geolocated items relative to your home base.
- **iCal export** of the final schedule, importable in Google Cal / Apple Cal / Outlook.
- **CSV + JSON export** for offline analysis or AI-assisted reasoning.
- **Realtime sync** — votes and edits propagate to everyone's screen via Supabase Realtime.
- **PWA** — add to home screen on iPhone / Android for a native-app feel.
- **Dark mode** auto via system preference.
- **First-launch setup wizard** — when the database is empty, the app prompts you to create the trip and members. No code to edit.

## Stack

- Vite + React 19 + TypeScript + Tailwind v4
- Supabase (Postgres + Realtime + permissive RLS)
- TanStack Query, react-router-dom v7, Radix UI
- Leaflet + OpenStreetMap tiles (free, no API key)
- Hosted on Vercel (free tier)

## Quick deploy — under 15 minutes

Three free services needed: GitHub (host the fork), Supabase (database), Vercel (hosting). No credit card.

### 1. Fork this repo

Click **Fork** on GitHub (top right). You now own a copy.

### 2. Create a Supabase project

- Go to <https://supabase.com> and sign up
- Create a new project (region close to your family — Europe West for France)
- Once created: **Settings → API Keys**, copy:
  - `Project URL`
  - `Publishable key` (`sb_publishable_...`)

### 3. Apply the schema

- Supabase dashboard → **SQL Editor → New query**
- Paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql)
- Click **Run** → expect "Success. No rows returned."

### 4. Deploy on Vercel

- Go to <https://vercel.com> and sign up with your GitHub
- **Add New → Project** → import your fork
- Framework Preset will auto-detect as Vite
- **Environment Variables** — add only these two (the secret key stays out):
  - `VITE_SUPABASE_URL` = `https://<your-project>.supabase.co`
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_...`
- Click **Deploy**

### 5. First visit — setup wizard

Open the Vercel URL. Since the database is empty, a **2-step wizard** appears:
1. Trip name + start/end dates + optional location + GPS coordinates of your home base + UI language (FR / EN)
2. The list of participants (names + colors)

After "C'est parti", the wizard disappears and the regular app starts.

### 6. Share with the group

Send the Vercel URL to your family chat. Each person opens it, picks their name on the welcome screen, and starts voting.

## Local development

```bash
npm install
cp .env.local.example .env.local   # fill in your Supabase URL + key
npm run dev                         # http://localhost:5173
npm run build                       # production build
```

## Roadmap

This v0.1 covers the core scenario. Coming in subsequent versions:

- Full **English UI translation** (most strings are still in French — the wizard speaks FR for now)
- **Setup wizard in English** (the language toggle stores the preference but the wizard itself is FR)
- **Edit trip config** later (re-open the wizard from inside the app)
- **Per-trip security** so the URL alone isn't enough to vote as someone else
- **One-click Vercel deploy button** in this README

Pull requests welcome.

## License

MIT — see [LICENSE](LICENSE). Do whatever you want with it.

---

<a id="français"></a>

# Trip Planner 🇫🇷

Un planificateur collaboratif pour vacances en famille ou entre amis. Tout le monde vote sur les activités, restaurants, films, plats, jeux. On remplit le calendrier ensemble. Mobile-first.

Au départ développé pour les vacances d'une famille. Re-packagé ici en template open-source que tu peux forker et déployer pour ton propre groupe en 15 min.

## Fonctionnalités

- **Identification par prénom** — pas de compte, pas de mot de passe. Chacun tape son prénom sur l'écran d'accueil ; le choix est mémorisé localement.
- **Vote 0 à 4** sur chaque item (activité, restaurant, film, plat, jeu, ou catégorie perso). Légende toujours visible "0 = non, 4 = j'adore".
- **Catégories personnalisées** — au-delà des 5 fournies, crée tes propres groupes (Lectures, Musique, Spots photo…).
- **Commentaire par vote** + **fil de discussion par item** pour vraiment débattre.
- **Calendrier** : 5 créneaux par jour (matin / déjeuner / après-midi / dîner / soir). Max 2 activités par créneau. Pour les repas : choisir "à la maison" (sélection de plats pour le menu) ou "dehors" (restaurant ou pique-nique).
- **"Je participe"** sur chaque entrée — certains vont à l'activité, les autres restent cuisiner.
- **Suggestions intelligentes** : journée famille complète → suggère un repas dehors ; sous-groupe → suggère de cuisiner à la maison.
- **Page Analyse** : consensus complet, sous-groupes enthousiastes (équipes nommées), items à diviser, suggestions de groupement par proximité géographique, top à programmer.
- **Carte** (OpenStreetMap + Leaflet) montrant tous les items géolocalisés autour de ton point d'attache.
- **Export iCal** du planning final, importable dans Google Cal / Apple Cal / Outlook.
- **Export CSV + JSON** pour analyse hors-ligne ou avec une IA.
- **Sync temps réel** — votes et modifications se propagent instantanément.
- **PWA** — ajout à l'écran d'accueil iPhone / Android, comme une vraie app.
- **Mode sombre** automatique selon le système.
- **Setup wizard au premier lancement** — quand la base est vide, le wizard te demande tout. Aucune ligne de code à modifier.

## Déploiement express — moins de 15 min

Trois services gratuits : GitHub (fork), Supabase (base de données), Vercel (hébergement). Pas de carte bancaire.

### 1. Fork ce repo

Clique sur **Fork** en haut à droite sur GitHub. Tu as ta copie.

### 2. Créer un projet Supabase

- Va sur <https://supabase.com> et inscris-toi
- Crée un nouveau projet (région Europe West si tu es en France)
- Une fois prêt : **Settings → API Keys**, copie :
  - `Project URL`
  - `Publishable key` (`sb_publishable_...`)

### 3. Appliquer le schéma

- Dans Supabase → **SQL Editor → New query**
- Copie le contenu de [`supabase/schema.sql`](supabase/schema.sql)
- Clique **Run** → "Success. No rows returned."

### 4. Déployer sur Vercel

- Va sur <https://vercel.com>, inscription via GitHub
- **Add New → Project** → importe ton fork
- Le framework Vite est auto-détecté
- **Environment Variables** — ajoute uniquement ces deux-là :
  - `VITE_SUPABASE_URL` = `https://<your-project>.supabase.co`
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_...`
- Clique **Deploy**

### 5. Premier accès — Setup wizard

Ouvre l'URL Vercel. La base est vide → un **wizard 2 étapes** apparaît :
1. Nom du séjour + dates + lieu (optionnel) + coordonnées GPS du point d'attache + langue (FR / EN)
2. Liste des participants (prénoms + couleurs)

"C'est parti" → le wizard disparaît, l'app démarre normalement.

### 6. Partage au groupe

Envoie l'URL Vercel à ton groupe famille. Chacun l'ouvre, choisit son prénom à l'accueil, commence à voter.

## Roadmap

Cette v0.1 couvre le scénario principal. À venir :
- **Traduction anglaise complète** de l'UI (la majorité des textes sont en français)
- **Wizard en anglais** (le toggle de langue est là mais le wizard parle FR pour l'instant)
- **Réouverture du wizard** depuis l'app pour modifier la config
- **Sécurité par participant** pour qu'on ne puisse pas se faire passer pour quelqu'un d'autre
- **Bouton "Deploy to Vercel"** en un clic

Les pull requests sont les bienvenues.

## Licence

MIT — voir [LICENSE](LICENSE).
