# Deploy your own Trip Planner — for non-coders

> 🇫🇷 [Lire en français ↓](#français)

You don't need any programming knowledge. You'll create accounts on 3 free services, copy a few values, and click "Deploy". **About 15 minutes total.**

## What you'll get

A private URL like `https://your-trip-name.vercel.app` that you share with your group. Each member opens it, picks their name, votes 0–4 on the activities/films/dishes/games proposed, fills the schedule together. Works on iPhone, Android, computer.

## Before you start

You need 3 free accounts. **No credit card required** for any of them.

1. **GitHub** — to store your copy of the code. <https://github.com>
2. **Supabase** — for the database (where votes are saved). <https://supabase.com>
3. **Vercel** — to host the app. <https://vercel.com>

Open the 3 sites in separate tabs. Sign up with the same email if possible — keeps things simple.

---

## Step 1 — Fork this repo on GitHub (1 min)

1. Open <https://github.com/bachdanslesbach/trip-planner>
2. Click the **Fork** button (top right, near the star icon)
3. Confirm by clicking **Create fork**

You now have your own copy at `https://github.com/YOUR-USERNAME/trip-planner`. Keep this tab open.

---

## Step 2 — Create your Supabase project (3 min)

1. Open <https://supabase.com> → **Start your project** → sign in with GitHub
2. Click **New Project**
3. Fill in:
   - **Name**: anything, e.g. `family-trip`
   - **Database password**: click **Generate a password**, **copy it somewhere safe** (you won't need it for this, but it's important not to lose)
   - **Region**: pick the closest one to your group (Europe West for Europe, US East for North America)
   - **Pricing Plan**: Free
4. Click **Create new project**. Wait about 1 minute for provisioning.

When it's ready, you'll land on the project dashboard.

### Get your two keys

5. In the left sidebar: **Project Settings** (gear icon) → **API Keys** (or "API")
6. Note down two values:
   - **Project URL** — looks like `https://abcdefg.supabase.co`. Copy it somewhere safe.
   - **Publishable key** (also called "anon public" in older interfaces) — starts with `sb_publishable_...`. Copy it somewhere safe.

These two values are public — they go in your frontend. Don't worry about them being exposed.

> ⚠️ If you see a **Secret key** (`sb_secret_...`), **DO NOT copy it anywhere or share it**. Never use it for deployment.

### Apply the database schema

7. In the left sidebar: **SQL Editor** → **New query**
8. Open this URL in another tab: <https://raw.githubusercontent.com/bachdanslesbach/trip-planner/main/supabase/schema.sql>
9. Select all the SQL text (Cmd+A on Mac, Ctrl+A elsewhere) and copy (Cmd+C / Ctrl+C)
10. Back in the Supabase SQL Editor, paste the SQL and click **Run** (or press Cmd+Enter / Ctrl+Enter)
11. You should see "Success. No rows returned." at the bottom.

Your database is ready.

---

## Step 3 — Deploy on Vercel (5 min)

1. Open <https://vercel.com> → **Sign Up** with GitHub
2. After signing in, you land on the dashboard. Click **Add New...** → **Project**
3. You'll see your GitHub repos. Find **trip-planner** and click **Import**
4. On the configuration screen:
   - **Framework Preset**: should auto-detect as **Vite** — leave it
   - **Root Directory**: leave as `.`
   - Don't change anything else
5. Scroll down to **Environment Variables**. Click to expand. Add these **two variables** one by one:
   - First variable:
     - Name: `VITE_SUPABASE_URL`
     - Value: paste your Project URL from Supabase (the `https://...supabase.co` one)
   - Click **Add**
   - Second variable:
     - Name: `VITE_SUPABASE_PUBLISHABLE_KEY`
     - Value: paste your Publishable key from Supabase (`sb_publishable_...`)
   - Click **Add**
6. Click the big **Deploy** button at the bottom
7. Wait ~2 minutes while it builds. You'll see green checks when it's done.
8. Click **Continue to Dashboard** or **Visit**. You get a URL like `https://trip-planner-xxxx.vercel.app`.

---

## Step 4 — First visit and setup wizard (3 min)

Open the Vercel URL you just got. Since your database is empty, a 2-step **Setup Wizard** appears:

### Step 1 of the wizard

- **Trip name**: e.g. "Summer holidays 2026"
- **Start date** and **End date**: pick them on the calendar
- **Location**: optional, e.g. "Marseille" or "Granny's house"
- **Google Maps link or coordinates**: optional. Useful for the map feature later. You can paste any Google Maps URL pointing to your home base, and the app will extract the GPS coordinates.
- **Language**: pick FR or EN

Click **Next →**

### Step 2 of the wizard

- Add a row for each participant. Click the colored square to pick their personal color, then type their first name.
- Click **+ Add a person** to add more rows.
- Click **Let's go!**

The wizard disappears and the regular app starts. **The first member you added is automatically the admin** (you'll see an "ADMIN" badge next to their name in the header).

---

## Step 5 — Share with the group (1 min)

Copy the Vercel URL (something like `https://trip-planner-xxxx.vercel.app`) and share it with the group via WhatsApp, SMS, email…

Each person opens it, picks their name on the welcome screen, and starts voting / adding ideas.

### Suggested WhatsApp message

> Hey everyone — I made a little tool so we can plan the trip together. Pick your name, then rate the activities / restaurants / dishes / games from 0 (no thanks) to 4 (love it). Add your own ideas. Fill the schedule together.
>
> 👉 [paste your Vercel URL]
>
> No account to create. On iPhone you can add it to the home screen (Share → Add to Home Screen) so it looks like a real app.

---

## What if something goes wrong?

### "Connection error" or blank page after the wizard

Most likely: a typo in the environment variables on Vercel. Double-check:
- `VITE_SUPABASE_URL` is exactly your `https://xxx.supabase.co` URL, no trailing slash
- `VITE_SUPABASE_PUBLISHABLE_KEY` starts with `sb_publishable_` and has no spaces

To fix: Vercel dashboard → your project → Settings → Environment Variables → edit the wrong one → Redeploy from the Deployments tab.

### "SQL execution failed"

Probably copied only part of the schema. Re-open <https://raw.githubusercontent.com/bachdanslesbach/trip-planner/main/supabase/schema.sql>, select all (Cmd+A), copy everything, paste in SQL Editor, click Run.

### The setup wizard re-appears even though I filled it once

Means the wizard wasn't able to save the trip — usually a Supabase connectivity issue. Reload the page; if it persists, check your env vars in Vercel.

### I need help

The repo has an Issues tab on GitHub: <https://github.com/bachdanslesbach/trip-planner/issues> — open one with what you tried and what error you see.

---

<a id="français"></a>

# Déployer ton Trip Planner — pour non-codeurs 🇫🇷

Aucune connaissance en programmation nécessaire. Tu crées des comptes sur 3 services gratuits, copies quelques valeurs, cliques sur "Deploy". **Environ 15 minutes au total.**

## Ce que tu vas obtenir

Une URL privée du type `https://nom-de-ton-sejour.vercel.app` que tu partages à ton groupe. Chaque membre l'ouvre, choisit son prénom, vote de 0 à 4 sur les activités / films / plats / jeux proposés, et remplit le calendrier ensemble. Marche sur iPhone, Android, ordinateur.

## Avant de commencer

Tu as besoin de 3 comptes gratuits. **Aucune carte bancaire requise.**

1. **GitHub** — pour héberger ta copie du code. <https://github.com>
2. **Supabase** — pour la base de données (où les votes sont enregistrés). <https://supabase.com>
3. **Vercel** — pour héberger l'app. <https://vercel.com>

Ouvre les 3 sites dans des onglets séparés. Inscris-toi avec la même adresse email si possible — ça simplifie tout.

---

## Étape 1 — Forker ce repo sur GitHub (1 min)

1. Ouvre <https://github.com/bachdanslesbach/trip-planner>
2. Clique sur le bouton **Fork** (en haut à droite, près de l'étoile)
3. Confirme en cliquant **Create fork**

Tu as maintenant ta propre copie à l'adresse `https://github.com/TON-USERNAME/trip-planner`. Garde cet onglet ouvert.

---

## Étape 2 — Créer ton projet Supabase (3 min)

1. Ouvre <https://supabase.com> → **Start your project** → connecte-toi avec GitHub
2. Clique sur **New Project**
3. Remplis :
   - **Name** : ce que tu veux, ex. `vacances-famille`
   - **Database password** : clique sur **Generate a password**, **copie-le quelque part en lieu sûr** (tu n'en auras pas besoin ici, mais c'est important de ne pas le perdre)
   - **Region** : choisis la plus proche de ton groupe (Europe West pour l'Europe)
   - **Pricing Plan** : Free
4. Clique sur **Create new project**. Attends environ 1 minute le provisionnement.

Une fois prêt, tu arrives sur le dashboard du projet.

### Récupère tes deux clés

5. Dans la barre latérale de gauche : **Project Settings** (icône engrenage) → **API Keys** (ou "API")
6. Note deux valeurs :
   - **Project URL** — du type `https://abcdefg.supabase.co`. Copie-la en lieu sûr.
   - **Publishable key** (appelée "anon public" dans les vieilles interfaces) — commence par `sb_publishable_...`. Copie-la en lieu sûr.

Ces deux valeurs sont publiques — elles vont dans le frontend. Pas de souci à les exposer.

> ⚠️ Si tu vois une **Secret key** (`sb_secret_...`), **NE LA COPIE NULLE PART et ne la partage pas**. N'utilise jamais cette clé pour le déploiement.

### Applique le schéma de la base

7. Dans la barre latérale gauche : **SQL Editor** → **New query**
8. Ouvre cette URL dans un autre onglet : <https://raw.githubusercontent.com/bachdanslesbach/trip-planner/main/supabase/schema.sql>
9. Sélectionne tout le texte SQL (Cmd+A sur Mac, Ctrl+A ailleurs) et copie (Cmd+C / Ctrl+C)
10. Retourne dans le SQL Editor Supabase, colle le SQL et clique **Run** (ou Cmd+Enter / Ctrl+Enter)
11. Tu dois voir "Success. No rows returned." en bas.

Ta base de données est prête.

---

## Étape 3 — Déployer sur Vercel (5 min)

1. Ouvre <https://vercel.com> → **Sign Up** avec GitHub
2. Une fois connecté, sur le dashboard, clique **Add New...** → **Project**
3. Tu vois tes repos GitHub. Trouve **trip-planner** et clique **Import**
4. Sur l'écran de config :
   - **Framework Preset** : doit être auto-détecté **Vite** — laisse comme c'est
   - **Root Directory** : laisse `.`
   - Ne change rien d'autre
5. Descends jusqu'à **Environment Variables**. Clique pour déplier. Ajoute ces **deux variables** une par une :
   - Première variable :
     - Name : `VITE_SUPABASE_URL`
     - Value : colle ton Project URL Supabase (le `https://...supabase.co`)
   - Clique **Add**
   - Deuxième variable :
     - Name : `VITE_SUPABASE_PUBLISHABLE_KEY`
     - Value : colle ta Publishable key Supabase (`sb_publishable_...`)
   - Clique **Add**
6. Clique le gros bouton **Deploy** en bas
7. Attends ~2 minutes pendant le build. Tu verras des coches vertes quand c'est fini.
8. Clique **Continue to Dashboard** ou **Visit**. Tu obtiens une URL du type `https://trip-planner-xxxx.vercel.app`.

---

## Étape 4 — Premier accès et setup wizard (3 min)

Ouvre l'URL Vercel que tu viens d'obtenir. Comme ta base est vide, un **Setup Wizard** en 2 étapes apparaît :

### Étape 1 du wizard

- **Nom du séjour** : ex. "Vacances été 2026"
- **Date de début** et **Date de fin** : choisis-les sur le calendrier
- **Lieu** : optionnel, ex. "Marseille" ou "Maison de Mamie"
- **Lien Google Maps ou coordonnées** : optionnel. Utile pour la carte plus tard. Tu peux coller n'importe quel lien Google Maps pointant vers ton point d'attache, l'app en extrait les coordonnées GPS.
- **Langue** : FR ou EN

Clique **Suivant →**

### Étape 2 du wizard

- Ajoute une ligne par participant. Clique le carré de couleur pour choisir sa couleur personnelle, puis tape son prénom.
- Clique **+ Ajouter une personne** pour ajouter d'autres lignes.
- Clique **C'est parti !**

Le wizard disparaît, l'app normale démarre. **Le premier membre que tu as ajouté devient automatiquement administrateur** (tu verras un badge "ADMIN" à côté de son prénom dans le header).

---

## Étape 5 — Partage au groupe (1 min)

Copie l'URL Vercel (du type `https://trip-planner-xxxx.vercel.app`) et envoie-la au groupe par WhatsApp, SMS, email…

Chacun l'ouvre, choisit son prénom à l'accueil, et commence à voter / ajouter des idées.

### Message WhatsApp suggéré

> Coucou — j'ai préparé un petit outil pour planifier le séjour ensemble. Choisis ton prénom, puis note les activités / restaurants / plats / jeux de 0 (non merci) à 4 (j'adore). Ajoute tes idées. On remplit le calendrier ensemble.
>
> 👉 [colle ton URL Vercel]
>
> Pas de compte à créer. Sur iPhone tu peux l'ajouter à l'écran d'accueil (Partager → Ajouter à l'écran d'accueil) pour l'avoir comme une vraie app.

---

## Si quelque chose se passe mal

### "Erreur de connexion" ou page blanche après le wizard

Le plus probable : faute de frappe dans les variables d'environnement Vercel. Re-vérifie :
- `VITE_SUPABASE_URL` est exactement ton `https://xxx.supabase.co`, sans slash final
- `VITE_SUPABASE_PUBLISHABLE_KEY` commence par `sb_publishable_` et n'a pas d'espace

Pour corriger : dashboard Vercel → ton projet → Settings → Environment Variables → édite la mauvaise → Redeploy depuis l'onglet Deployments.

### "SQL execution failed"

Tu as probablement copié seulement une partie du schéma. Ré-ouvre <https://raw.githubusercontent.com/bachdanslesbach/trip-planner/main/supabase/schema.sql>, sélectionne tout (Cmd+A), copie, colle dans SQL Editor, clique Run.

### Le setup wizard ré-apparaît alors que je l'ai déjà rempli une fois

Ça veut dire que le wizard n'a pas réussi à enregistrer le séjour — généralement un problème de connexion Supabase. Recharge la page ; si ça persiste, vérifie tes env vars dans Vercel.

### J'ai besoin d'aide

Le repo a un onglet Issues sur GitHub : <https://github.com/bachdanslesbach/trip-planner/issues> — ouvre une issue en décrivant ce que tu as fait et l'erreur que tu vois.
