# Musée numérique — template de départ

Bienvenue dans le projet du musée ! Ce dépôt contient une application **Next.js (App Router) + React + TypeScript** conçue pour accueillir les inventions développées par les membres de l'équipe.

L'objectif est simple : **une seule application web, une seule URL publique, et un module React par invention**. Chaque personne développe son invention dans son propre dossier, puis l'enregistre dans le catalogue central.

## 1. Prérequis

- Node.js 20.9 ou supérieur
- npm
- Git
- Un compte GitHub
- (Pour le déploiement) un compte Railway

Vérifier les versions :

```bash
node -v
npm -v
```

## 2. Démarrer le projet en local

À la racine du dépôt :

```bash
npm install
npm run dev
```

Ouvrir ensuite [http://localhost:3000](http://localhost:3000).

Commandes utiles :

```bash
npm run dev        # serveur de développement
npm run typecheck  # vérification TypeScript
npm run lint       # vérification ESLint
npm run build      # build de production
npm start          # lance le build de production
```

## 3. Organisation du projet

```text
src/
├── app/                         # Les routes Next.js
│   ├── page.tsx                 # Accueil du musée
│   ├── museum/page.tsx          # Entrée dans le musée
│   └── inventions/
│       ├── page.tsx             # Catalogue
│       └── [slug]/page.tsx      # Route dynamique d'une invention
│
├── components/
│   ├── layout/                  # En-tête, navigation, pied de page
│   └── museum/                  # Scène 3D et éléments du musée
│
├── inventions/                  # Tous les modules d'inventions
│   ├── registry.ts              # Registre central des inventions
│   ├── types.ts                 # Contrat TypeScript commun
│   ├── time-machine/            # Exemple 1
│   └── flying-car/              # Exemple 2
│
└── styles/                      # Styles globaux et tokens éventuels
```

### Comment une URL affiche une invention ?

Exemple : `/inventions/time-machine`

1. Next.js reçoit l'URL et exécute `src/app/inventions/[slug]/page.tsx`.
2. La page récupère le paramètre `slug` (`time-machine`).
3. Elle cherche les métadonnées correspondantes dans `src/inventions/registry.ts`.
4. Si le slug n'existe pas, Next.js affiche la page 404.
5. Sinon, `InventionRenderer` charge le composant React associé au slug.

**Le dossier d'une invention n'est pas une application Next.js indépendante.** C'est un module/composant React intégré à l'application principale. Il ne faut donc pas créer un deuxième `package.json`, un deuxième routeur ou un deuxième projet Next.js dans son dossier.

## 4. Ajouter une nouvelle invention — procédure obligatoire

Supposons que tu développes l'invention « Téléportation ».

### Étape A — Créer ton dossier

Crée un dossier avec un slug en minuscules, sans espace ni accent :

```text
src/inventions/teleportation/
├── manifest.ts
├── index.tsx
├── components/
├── assets/
└── styles.module.css
```

Le slug doit rester stable : il devient une partie de l'URL publique.

### Étape B — Déclarer les métadonnées (`manifest.ts`)

Copie ce modèle et adapte les valeurs :

```ts
import type { InventionManifest } from "../types";

const manifest: InventionManifest = {
  slug: "teleportation",
  title: "La téléportation",
  description: "Se déplacer instantanément d'un lieu à un autre.",
  category: "Transport",
  era: "future", // "past" | "present" | "future"
  author: "Prénom",
  cover: "/images/inventions/teleportation-cover.webp",
};

export default manifest;
```

`cover` est facultatif. Si tu l'utilises, place l'image dans `public/images/inventions/` et indique un chemin commençant par `/`.

### Étape C — Créer le composant principal (`index.tsx`)

Le fichier doit exporter **un composant React par défaut** :

```tsx
"use client";

import styles from "./styles.module.css";

export default function Teleportation() {
  return (
    <article className={styles.experience}>
      <p className={styles.eyebrow}>Invention du futur</p>
      <h1>La téléportation</h1>
      <p>
        Imaginez pouvoir traverser le monde en une fraction de seconde.
      </p>
      <button type="button">Tester la machine</button>
    </article>
  );
}
```

Tu peux utiliser des composants supplémentaires dans `components/`, des images/sons dans `assets/` et ton fichier CSS Module.

### Étape D — Enregistrer l'invention dans le registre

Ouvre `src/inventions/registry.ts` et ajoute **deux entrées** :

1. Importer le manifeste.
2. Ajouter le manifeste dans `inventionManifests`.
3. Ajouter un import dynamique dans `inventionLoaders`.

Exemple :

```ts
// En haut du fichier
import teleportationManifest from "./teleportation/manifest";

// Dans inventionManifests
export const inventionManifests = [
  // ...les inventions déjà présentes
  teleportationManifest,
];

// Dans inventionLoaders
export const inventionLoaders = {
  // ...les inventions déjà présentes
  teleportation: () => import("./teleportation"),
};
```

Attention : le nom de la clé `teleportation` doit être exactement le même que `manifest.slug`.

Le registre est le seul fichier central à modifier pour raccorder une invention. **Ne modifie pas** `src/app/inventions/[slug]/page.tsx` ni `InventionRenderer.tsx` pour ajouter une invention.

### Étape E — Tester

```bash
npm run typecheck
npm run lint
npm run dev
```

Puis ouvre :

```text
http://localhost:3000/inventions/teleportation
```

Vérifie aussi :
- que la page catalogue affiche ton invention ;
- que le bouton retour/navigation fonctionne ;
- que la page est utilisable sur mobile ;
- que ton invention ne modifie pas le style des autres pages.

### Étape F — Envoyer ton travail

Chaque membre travaille sur une branche dédiée :

```bash
git checkout -b invention/teleportation
git add .
git commit -m "feat(inventions): add teleportation"
git push -u origin invention/teleportation
```

Ouvre ensuite une Pull Request vers `main`. Demande une revue avant la fusion.

**Évite de modifier le registre en même temps qu'un autre membre.** Si plusieurs inventions sont ajoutées simultanément, les PR peuvent entrer en conflit dans `registry.ts`. Le responsable de l'intégration peut ajouter les entrées au registre lors de la revue.

## 5. Règles techniques communes

Pour éviter les conflits et les bugs :

- **TypeScript obligatoire** pour les nouveaux fichiers.
- Chaque invention a son propre dossier et son propre slug unique.
- Le composant principal est exporté par défaut depuis `index.tsx`.
- Utiliser des **CSS Modules** (`styles.module.css`) ou des classes Tailwind. Éviter les sélecteurs globaux.
- Ne pas modifier `globals.css`, le layout général ou le routeur sans accord de l'équipe.
- Ne pas ajouter de dépendance npm sans validation du responsable technique.
- Ne pas installer une autre version de React ou Next.js dans une invention.
- Ne pas créer de `package.json` dans un dossier d'invention.
- Garder les images et ressources dans le dossier du module ou dans `public/`.
- Ne jamais commiter de clé API, mot de passe ou fichier `.env.local`.
- Préférer des composants client uniquement lorsque c'est nécessaire.

### Motion et animations

Motion est installé. Dans un composant qui utilise des animations interactives :

```tsx
"use client";

import { motion } from "motion/react";

export function AnimatedExample() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      Mon invention
    </motion.div>
  );
}
```

Respecter autant que possible la préférence `prefers-reduced-motion` des visiteurs.

### Three.js / React Three Fiber

Les scènes 3D doivent être des composants client. Pour éviter les erreurs de rendu serveur, charger la scène avec `next/dynamic` et `ssr: false` depuis un composant client.

Exemple :

```tsx
"use client";

import dynamic from "next/dynamic";

const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <p>Chargement de l'expérience 3D…</p>,
});

export default function MyInvention() {
  return <Scene />;
}
```

Ne charge pas une scène 3D lourde sur toutes les pages : elle doit être chargée uniquement quand le visiteur en a besoin.

## 6. Architecture technique : Server Components et Client Components

Next.js App Router utilise les React Server Components par défaut.

- Les pages et layouts peuvent rester des composants serveur.
- Un composant qui utilise `useState`, `useEffect`, des événements, Motion ou une API du navigateur doit être un Client Component avec `"use client"` en haut du fichier.
- Le composant d'invention peut être client si son expérience est interactive.
- Ne mets pas `"use client"` partout : garde la frontière client aussi petite que possible.

Le rendu du module est isolé dans une Error Boundary afin qu'une erreur d'une invention ne fasse pas tomber toute l'application.

## 7. Backend et données

Le template démarre volontairement **sans backend séparé et sans Supabase**.

Pour une invention purement interactive (animation, simulation locale, mini-jeu), React peut suffire.

Si une invention doit sauvegarder des résultats ou partager des données :
- discuter d'abord du besoin avec le responsable technique ;
- privilégier un service commun plutôt qu'une API différente par invention ;
- ajouter ultérieurement des Route Handlers Next.js (`src/app/api/.../route.ts`) ou Supabase selon le besoin.

Ne place jamais de secret côté navigateur. Les clés privées et opérations sensibles doivent rester côté serveur.

Le guide du musée reçoit les messages via `POST /api/chat` au format
`{ "message": "..." }`. Il lit `src/inventions/copilote/musee_data.json` et utilise
le modèle Gemini `gemini-3.5-flash-lite` via son endpoint compatible OpenAI. Configure
`GEMINI_API_KEY` uniquement dans l'environnement serveur. Sans cette variable, l'API répond
`503` ; ne place jamais la clé dans le code ou dans une variable `NEXT_PUBLIC_*`.

## 8. Déploiement Railway

Le projet est une seule application Next.js : un seul service Railway suffit pour commencer.

1. Pousser le dépôt sur GitHub.
2. Créer un projet Railway.
3. Ajouter un service depuis le dépôt GitHub.
4. Laisser Railway détecter Next.js ou utiliser le build standard.
5. Vérifier que la commande de build est `npm run build`.
6. Générer un domaine public Railway dans les paramètres réseau du service.

Aucune base de données n'est requise pour le premier déploiement.

Ne pas utiliser `output: "export"` dans `next.config.ts` pour ce déploiement : l'application utilise le serveur Next.js (routes dynamiques et composants serveur).

## 9. Avant chaque Pull Request

Checklist :

- [ ] Mon invention possède un slug unique.
- [ ] Le manifeste est ajouté au registre.
- [ ] Le composant principal est exporté par défaut.
- [ ] `npm run typecheck` passe.
- [ ] `npm run lint` passe.
- [ ] `npm run build` passe.
- [ ] La route `/inventions/mon-slug` fonctionne.
- [ ] Le catalogue affiche l'invention.
- [ ] Les styles n'impactent pas les autres modules.
- [ ] Aucun secret ou fichier local n'est commité.

## 10. Ressources

- Next.js : https://nextjs.org/docs
- Motion : https://motion.dev/docs/react
- React Three Fiber : https://r3f.docs.pmnd.rs/
- Three.js : https://threejs.org/docs/
- Railway : https://docs.railway.com/

Bon développement et bonne Nuit de l'Info !
