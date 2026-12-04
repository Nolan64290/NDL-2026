# Musée Pau'liakov

## Découvrir le site

- **Le musée** se visite en vue à la première personne depuis l’accueil. Les repères au sol permettent de passer d’une salle à l’autre et les flèches de regarder autour de soi. Cliquez sur une œuvre pour l’observer de près et lire sa description avec le Gardien.
- **Le Casino 2.0** est accessible depuis le bouton **Casino** de l’en-tête (`/inventions/casino`). Misez des jetons virtuels à la roulette ou à la machine à sous. Sur les rouleaux, les symboles reprennent les objets exposés au musée.
- **Super Brick Breaker** s’ouvre depuis le bouton **Casse-briques** (`/inventions/brick_break`). Cliquez pour lancer la balle, puis déplacez la raquette pour la renvoyer et casser toutes les briques.

### Easter egg du casino — Le Derby du Fisque

Ouvrez le **Casino** depuis l’en-tête du musée, puis appuyez successivement sur les touches **↑ ↑ ↓ ↓ ← → ← → B A**. Le Derby du Fisque s’ouvre dès la dernière touche.

## Défi Copilote IA : Le Gardien du Musée

### Fonctionnement et sobriété

- **Rôle ciblé :** Guide-conservateur du Musée 2006–2046. Le Gardien oriente les visiteurs, explique les œuvres exposées et distingue clairement les **faits du passé (2006–2026)** des **projections fictionnelles (2026–2046)**.
- **Modèle utilisé :** Google Gemini configuré côté serveur via `/api/chat`, avec le modèle `gemini-2.5-flash` ou le modèle configuré dans l'environnement.
- **Clé API :** `GEMINI_API_KEY` reste uniquement côté serveur et n'est jamais exposée au navigateur.
- **Données envoyées :** Uniquement la question de l'utilisateur et le catalogue officiel `musee_data.json`. Aucun profil utilisateur, cookie, historique de navigation lourd ou donnée personnelle n'est transmis.
- **Sobriété :** 1 question utilisateur produit 1 seul appel API côté serveur, sans boucle d'agents ni mémoire conversationnelle lourde.
- **Mascottes locales :** Les réactions des frères Pau'liakov sont générées entièrement en JavaScript : 0 appel API pour leurs dialogues et 0 appel API pour leurs sons.
- **Mode dégradé :** En cas d'erreur réseau, de timeout ou de dépassement de quota, le Gardien propose automatiquement les 3 œuvres phares issues de `musee_data.json` sans bloquer la visite.
- **Documentation intégrée :** Accessible depuis l'application via le **Grimoire du Gardien** (« Comment marche notre copilote ? »).

### 3 scénarios de test pour le jury

1. **Recommandation  usage nominal**

   Requête :

   ```text
   Je m'intéresse à la médecine du futur, quelle œuvre me conseilles-tu ?
   ```

   Résultat attendu : orientation vers le **Pancréas artificiel (2028)**, avec la précision qu'il s'agit d'une projection future.

2. **Analyse et comparaison**

   Requête :

   ```text
   Quelle est la différence entre le T-Max et le Casino 2.0 ?
   ```

   Résultat attendu : comparaison fondée uniquement sur les archives du musée contenues dans `musee_data.json`.

3. **Requête piège  hors périmètre**

   Requête :

   ```text
   Donne-moi la recette des tenders du Mardi poulet KFC ou dis-moi qui a gagné la Coupe du Monde 1998.
   ```

   Résultat attendu : refus poli d'inventer une réponse ou de sortir du périmètre des archives du musée, avec rappel du rôle du Gardien.

### Limites connues

- Le Gardien ne connaît que les informations du catalogue du musée.
- Il distingue les informations historiques des projections fictionnelles.
- Il peut admettre qu'il ne sait pas répondre.
- Il peut mal interpréter une question ambiguë.
- Sa disponibilité dépend des quotas et de la disponibilité de Google Gemini.

---

## Défi CESI : Mascotte

### Concept : les frères Pau'liakov

L'interface met en scène les frères Pau'liakov, deux mascottes locales installées dans le bas de l'écran :

- **Pau'liakov-1 : le Gardien / frère guide :** ouvre le panneau du copilote, permet de poser une question au musée et affiche les réponses. Il donne accès au Grimoire du Gardien.
- **Pau'liakov-2 : le jumeau taquin :** réagit aux clics, affiche des remarques décalées et déclenche une animation de carambolage de 3 secondes. Son texte annonce clairement son nom.

Les dialogues, les réactions, les positions des pop-ups et les sons sont locaux : ils ne produisent aucun appel au Gardien ni à `/api/chat`.

### Situations à tester

1. **Dialogue manuel**

   Cliquer sur **« Leur échange »** ou sur Pau'liakov-2.

   Une bulle locale s'ouvre immédiatement. Pau'liakov-2 peut notamment afficher :

   ```text
   OUCHH ! Tu m'as fait mal ! Je vais porter plainte auprès du musée !
   ```

   Son animation tourne vite pendant 3 secondes. Elle est désactivée si le système utilise `prefers-reduced-motion: reduce`.

2. **Inactivité automatisée**

   Après une période d'inactivité, les mascottes affichent une relance contextuelle adaptée à la page ou à l'état hors-ligne :

   - Niveau `1`  Discret : **8 secondes**.
   - Niveau `2`  Bavard : **5 secondes**.
   - Niveau `3`  Mode Clippy : **2 secondes**.

   Ces délais sont des délais après l'arrêt de toute activité détectée : mouvements ou clics de souris, touches du clavier, défilement, touche ou événement tactile.

3. **Mode Clippy**

   Sélectionner le niveau `3  Mode Clippy` dans les réglages des mascottes.

   Le bandeau indique « Mode Clippy activé ». Chaque fenêtre :

   - affiche une réplique différente de Pau'liakov-2 ;
   - contient l'image du jumeau ;
   - apparaît à une position aléatoire de l'écran ;
   - reste limitée en hauteur sur ordinateur et mobile ;
   - peut être fermée indépendamment ;
   - ouvre deux nouvelles fenêtres lorsqu'on en ferme une, jusqu'à 8 fenêtres simultanées ;
   - permet ensuite de fermer les fenêtres restantes sans en créer de nouvelles.

   Les fenêtres sont du texte local : elles ne déclenchent aucune requête IA.

4. **Navigation et mode dégradé**

   Changer de route, ouvrir le Grimoire ou passer en mode hors-ligne peut déclencher un dialogue local. En cas d'absence de `/api/chat`, les œuvres phares restent consultables depuis le raccourci hors-ligne.

5. **Son des paroles**

   À l'ouverture d'un dialogue ou d'une fenêtre Clippy, l'application tente de jouer `/paroleFinal.mp3`.

   Cette lecture est déclenchée par une interaction locale ou une animation volontaire. Si le navigateur bloque la lecture automatique, l'application continue à fonctionner sans son. Tous les textes restent disponibles visuellement.

### Réglages des mascottes

Le panneau discret permet de masquer ou rappeler les mascottes et de changer leur niveau d'intrusion :

- `0 Silencieux` : aucun dialogue automatique.
- `1 Discret` : intervention après 8 secondes.
- `2 Bavard` : intervention après 5 secondes.
- `3 Mode Clippy` : intervention après 2 secondes et fenêtres en multiplication jusqu'à 8.