# Layjou Buzz · Assets et données manquants

Chaque ligne indique l'ID attendu, l'usage, le placeholder prévu et son caractère bloquant ou non.
`manifest.json` est relu au début de chaque étape : dès qu'un asset arrive, son placeholder est retiré.

| # | ID attendu | Usage | Placeholder | Bloquant ? |
|---|---|---|---|---|
| M-01 | Versions `.aac` des sons Buzz | Lecture sur iOS < 18.4, qui ne décode pas l'Ogg | **Levé (D25)** : `scripts/make-aac.sh` crée un jumeau `.aac` de chaque `.ogg` ; à relancer quand la pipeline livre de nouveaux sons. À écouter sur un vrai iPhone ancien. Les sons du pack Galaxy (D38) reçoivent leur jumeau de `scripts/audio/build.py`. | Non |
| M-02 | Icônes d'app finales | Icône iOS et Android adaptive | **Levé (D27)** : icône fournie par Hamza (le pilote dans son vaisseau), générée par `scripts/make-icons.py` | Non |
| M-03 | Splash final | Écran de démarrage natif | **Levé (D27)** : scène fournie par Hamza, avec le logo Layjou Galaxy (`scripts/make-icons.py`) | Non |
| M-04 | Captures de store (`buzz-store-portrait.png`, `buzz-store-landscape.png`) | Fiches App Store et Play | Générées par Playwright à l'Étape 11 | Non |
| M-05 | Planches de concept `assets_ai/inbox/buzz-*.png` | Référence artistique seulement | — | Non |
| M-06 | Effets de météo cosmique par planète (particules) | Feature 3 | Particules procédurales à partir de `texture_<planète>_glint` et `texture_space_dew_glow` | Non |
| M-07 | Assets propres aux mini-jeux (étoile qui tombe, kart, anneau à bulles, repère de rythme, point de constellation) | Feature 6 | Formes simples aux couleurs de la palette Playora (candy, sky, butter, lagoon, lavender, cream), plus les props `prop_space_playora_star_*`, `prism_*` et `stand_*` quand ils conviennent | Non |
| M-08 | Identifiants App Store / Play du pack « Collection Étoile » (`storeProductIds` de `pack_star`), entitlement RevenueCat | Boutique | Le pack s'affiche ; la boutique de test le vend ; sur téléphone il reste « prix indisponible » tant que les ids manquent (D22) | **Oui pour la sortie**, à fournir par Hamza (D8) |
| M-09 | Clip d'animation « jetpack » ou « plongée » | Feature 4 | Clips existants : `glide` pour le jetpack et le planeur, `swim` pour la plongée | Non |
| M-10 | Musique « hyperespace » longue | Transition de voyage | **Levé (D38)** : un bruitage d'hyperespace de 3,4 s couvre le voyage (2,6 s au moins). Si le chargement d'une planète dure plus longtemps, la fin du voyage est silencieuse : à écouter sur un téléphone lent | Non |
| M-11 | Recettes de cuisine Buzz (plats, ingrédients obtenables sur les planètes) | Cuisine du vaisseau (bible : « préparer une portion à offrir », « meuble et nourriture World ») | Le plan de travail `model.kitchen-island-mint` est posé dans la cabine sans interaction. Les recettes World utilisent des ingrédients (fruits, poissons) introuvables dans Buzz. | Non (fabrication, collecte et album fonctionnent). **Question pour Hamza** : réutiliser des plats World avec des ingrédients Buzz, ou attendre un lot de la pipeline ? |
| M-12 | Noms des objets non nommés par la bible (bouts de récif, de ferraille, de nuage, d'île ; éclat ; rondelle ; ruban ; jeton) | Sac, atelier, notifications | Noms provisoires FR/EN dans `src/i18n` (clés `item.*`), à relire | Non |
| M-13 | Habitats des aliens (données de zone ou de cabine par ami, meubles propres à chaque planète) | Étape 7 « décoration des habitats » | Aucune donnée dans la pipeline (aucun `habitat`, une seule cabine : le vaisseau). Seule la cabine du vaisseau se décore. | Non. **Question pour Hamza** : faut-il des habitats décorables par planète (lot de la pipeline), ou la cabine du vaisseau suffit-elle ? |
| M-14 | Ajustement des vêtements spatiaux (`wear_space_*`) sur les 6 tenues | Garde-robe | Placés sur le socket du rig par l'ajustement générique de World (pas de famille dédiée), teintables | Non, à valider à l'œil (capture `test-results/step7-look.png`) |
| M-15 | Noms des 4 vêtements spatiaux | Garde-robe | Noms provisoires FR/EN (« Casque de pilote », « Combinaison spatiale », « Sac fusée », « Ailes d'étoile »), à relire | Non |
| M-16 | Faisceau de lumière des miroirs de Cristallis | Énigme de Cristallis | **Levé (D25)** : rayon procédural du miroir à son récepteur | Non |
| M-17 | Ids des stores et entitlement RevenueCat du pack « Collection Comète » (`pack_comet`) | Boutique | Comme M-08 : le pack s'affiche, sans prix tant que les ids manquent (D25) | **Oui pour vendre ce pack**, à fournir par Hamza |
| M-18 | Carte de titre et logo au nom « Layjou Galaxy » (`ui/title.png`, `ui/logo.png` du pack prairie portent « Layjou Buzz ») | Écran titre, icône, splash | Le jeu n'affiche pas ces images ; l'icône et le splash en sont découpés sans le texte | Non |
| M-19 | Voix enregistrées des amis et du narrateur (français et anglais) | Dialogues, consignes du guide | Synthèse vocale de l'appareil, une hauteur de voix par ami (D26) ; la qualité dépend du téléphone | Non |
