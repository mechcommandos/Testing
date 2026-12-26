# Analyse du tweet de Nader Dabit et de ses références

Source : https://x.com/dabit3/status/2133968616542326813, publié le 18 décembre 2026. Lu le 26 décembre 2026.

## Le tweet

Nader Dabit écrit échanger avec OpenAI sur la façon d'étendre les capacités de Devin (Cognition) pour le jeu vidéo, avec @xujennyc. Puis Nader relaie une liste de ressources de @FieroTy pour créer des jeux « ultra réalistes » : trois guides officiels, cinq conseils et sept exemples sur X.

Toute la liste porte sur GPT-6.3 Astra et Codex, les produits d'OpenAI. Les méthodes se transposent à un autre agent ; les fonctions nommées, pas forcément.

## Les cinq conseils

| Conseil | Ce qu'il apporte | Dans le prompt v2 |
|---|---|---|
| Mode Persistent et budget de temps (au moins 3 h) | L'agent ne s'arrête pas à la première version qui marche | Budget minimum par jalon (3, 6 puis 8 h ; au-delà de 3 h, c'est mon choix) |
| Donner des références : images, clips, adresse d'un jeu | La cible visuelle devient vérifiable | Dossier `refs/` et 5 plans cibles |
| Sous-agents pour la modélisation | Travail en parallèle sur les assets | Tableau des rôles |
| Laisser l'agent jouer à son jeu et itérer | Il trouve lui-même ses défauts | Section « Joue à ton propre jeu » |
| Demander explicitement la qualité visuelle | Sans le mot précis, le rendu reste générique | Qualité exigée et techniques par palier |

## Les pages officielles

### 1. Afterlight, une piscine abandonnée photoréaliste (Thomas Ricouard, 13 décembre 2026)
- Scène explorable dans le navigateur : Three.js en WebGL 2, shaders GLSL sur mesure.
- Lumière indirecte précalculée par un traceur de chemins en C++ ; réflexions des flaques recalculées en direct.
- Une première version jouable 28 minutes après la première demande, puis des retours faits en jouant.
- Une image de concept a servi de cible pour la piscine.
- Usure placée selon la logique du bâtiment (coulures sous les fenêtres, rouille sous les ferrures).
- Pour signaler un défaut : une capture, le déplacement et la direction du regard, puis un test qui empêche son retour.
- Le précalcul suppose un soleil fixe : un cycle jour et nuit ou des murs destructibles se décident dès le départ.

**Retenu :** précalcul par niveau, usure logique, forme des signalements, tests d'image.

### 2. Building games with Astra, le jeu spatial Void Explorer (même auteur, 4 septembre 2026)
- Commencer par décrire ce que le joueur doit pouvoir faire, avec des contraintes concrètes.
- Fixer la direction artistique par des images de concept conservées comme cibles.
- TypeScript, Vite, Three.js ; WebGL 2 d'abord, puis passage au moteur WebGPU.
- Donner à l'agent des prises : une interface JavaScript d'état et de compteurs, des scènes de test nommées, Playwright, des mesures sur 90 images.
- Une mesure sans carte graphique sert à comparer, pas à annoncer une cadence.
- Vaisseau : images sous plusieurs angles, modèle Blender, export à 14 968 triangles en 8 lots de matériaux.

**Retenu :** `window.__SALTWAKE__`, scènes nommées, chaîne concept vers GLB.

### 3. Galerie des jeux (developers.openai.com/showcase/games)
Une trentaine de projets, plusieurs en Three.js, dont deux de course (Linea GT, Parkbound). La page ne donne que des titres et des descriptions. Je n'ai joué à aucun.

### 4. Persistent reasoning (documentation de l'API)
- Fonction en bêta de l'API Responses, pour GPT-6.3 Astra, jusqu'à 24 h.
- La seule échéance acceptée par l'API est « 24h », avec l'outil horloge. La durée « au moins 3 heures » du tweet s'écrit dans la consigne.
- Elle peut augmenter la consommation de jetons et le coût.

### 5. Video understanding (documentation de l'API)
- GPT-6.3 Astra seul peut lire une vidéo, en choisissant l'intervalle et la cadence des images, avec le son.
- Facturation selon les images et l'audio traités.

**Retenu :** la boucle du prompt demande une vidéo si l'agent sait la lire, sinon des images extraites.

## Les exemples sur X

| Thème | Auteur | Contenu | Utile ici |
|---|---|---|---|
| Lumière | @Dimillian | Début d'un fil sur le photoréalisme, avec 4 rendus de piscines : rais de lumière, sol mouillé, usure dense, verrière colorée | Niveau de finition à viser |
| Rendu | @dkundel | Une seule consigne, mode Persistent, 6 h : un clip de 40 s en forêt avec un moteur écrit en C++ ou Rust | Budget long ; ce n'est pas un jeu |
| Arcade | @reach_vb | Mêmes consignes données à deux versions d'Astra pour produire des jeux Game Boy | Peu |
| Tests de jeu | @pvncher | Une planche de captures lue en une fois au lieu de 12 images, pour économiser des jetons | Oui, repris |
| Coopération | @nickbaumann_ | Joueurs de football entraînés par sélection de variantes, récompensés pour se démarquer | Oui, pour l'IA des convois |
| Vocabulaire du jeu | @ziwenxu_ | Longue liste de termes : sensations, lumière, matières, caméra, performance, son, production | Oui, section « Sensation de jeu » |
| Vocabulaire graphique | @Dimillian | PBR, anticrénelage, HDR, effets d'objectif, réflexions, lumière volumétrique, éclairage précalculé, relief | Oui, tableau des techniques |

## Ce qui ne se transpose pas sur un téléphone

- Les démos tournent sur ordinateur : image en 4K, millions de fragments de débris, précalculs de plusieurs dizaines de minutes. SALTWAKE vise 500 000 triangles et 220 Mo de mémoire graphique au palier moyen.
- Le clip de 40 s utilise un moteur natif sur mesure, pas Three.js dans une WebView.
- Le mode Persistent et la lecture de vidéo sont propres à OpenAI.

On peut reprendre leurs méthodes, mais pas leurs budgets. Le rendu des images de piscine n'est pas garanti sur mobile.

## Ce que je n'ai pas vu

- Les vidéos jointes aux posts.
- La suite du fil de @Dimillian sur la lumière : seul le premier message a été récupéré.
- Les démos jouables liées depuis les articles.
