# Analyse de Layjou Galaxy (16 décembre)

Demande de Hamza : trouver ce qu'il faut corriger ou améliorer, refaire la bande-son et les effets sonores, ajouter les retours haptiques.

**Méthode.** Un tour complet du jeu dans un navigateur à la taille d'un téléphone (captures de chaque écran), la lecture du code, et des mesures sur chaque son. **Limite :** ici, je ne peux ni écouter un son ni sentir une vibration, et je n'ai pas de téléphone. Tout ce qui touche au goût (la musique plaît-elle ?) et au dosage (vibre-t-il trop ?) reste à juger sur ton téléphone.

## 1. Corrigé dans cette passe

### Son (D38)
| Avant | Maintenant |
|---|---|
| Musiques : des boucles mono de 16 s, qui lassent vite | 13 morceaux de 60 à 72 s en stéréo : une mélodie par planète, une version jour et une version nuit, plus le vaisseau |
| Bruitages : des bips très courts | 52 bruitages dessinés pour leur moment, 6 ambiances de 20 s, une voix par ami |
| Aucun son pour les pas, le saut, l'atterrissage, les ailes, le plouf, le jetpack | Tous présents ; les pas ont 4 variantes et une hauteur qui change un peu, pour ne pas faire « mitraillette » |
| Mini-jeu réussi : une boucle de musique de 16 s jouée comme jingle | Une vraie fanfare courte |
| Plusieurs jingles en même temps (objet rangé, fête, énigme) | Un seul son par moment |
| Niveaux inégaux d'un son à l'autre | Musique, ambiances et bruitages calés sur des niveaux mesurés ; un limiteur empêche la saturation |

### Vibrations (D38)
Avant : un seul tic léger, sur quelques actions. Maintenant, chaque moment a sa vibration :
- un tic sur les boutons, les pas d'énigme, la parole d'un ami ;
- un coup léger pour ramasser, poser un meuble, ouvrir un panneau, atterrir ;
- un coup plus fort pour une chute, un plouf, une pièce d'énigme en place ;
- une vibration de réussite ou de refus (mauvais code parental, sac plein) ;
- une phrase qui monte pour le décollage et l'hyperespace, qui se pose pour l'atterrissage.

Le réglage « Vibrations » les coupe toutes.

### Trouvé en route et corrigé (D39)
- **Arrière-plan** : la mise en place native n'était pas branchée. Le son s'arrête maintenant quand on quitte l'app, et la partie est sauvegardée à ce moment.
- **Bouton retour d'Android** : il ferme le panneau ouvert au lieu de sortir du jeu.
- **Échap** ne fermait pas les réglages.
- **Mémoire** : les musiques décodées n'étaient jamais libérées en changeant de planète.
- **Réglages** : le libellé « Ambiance (vagues, vent, pluie) » venait de Layjou World ; il parle maintenant des planètes.

## 2. Reste à faire, par ordre de priorité

### Priorité 1 : ce qui se voit tout de suite
1. **L'invite d'action est peu lisible.** « Monter à bord · Nuage-Fusée », « Ramasser · … » : un texte bleu foncé posé directement sur le décor, qui passe sur le personnage et se perd sur un fond sombre. Proposition : la même pastille claire que les messages du guide, placée au-dessus du bouton d'action.
2. **Deux écrans gardent des boutons carrés.** Les onglets de l'album et les trois boutons de niveau des mini-jeux ont l'aspect par défaut du navigateur, alors que tout le reste est arrondi et coloré.
3. **Deux polices pour les titres de panneaux.** « Boutique », « Réglages » et « Le vestiaire de Layjou » utilisent la police de titre ; « Sac », « Album », « Carte des étoiles » et les mini-jeux, la police du texte.

Ces trois points sont de petites retouches d'interface. Je peux les faire dès ton accord.

### Priorité 2 : le ressenti
4. **Trois animations manquent dans les modèles** : la chute, le plongeon et la grimpe. Le jeu met une animation de remplacement : le saut pour la chute, la nage pour le plongeon, la marche pour la grimpe. Les générateurs des modèles ne sont pas dans ce dépôt : c'est une demande pour la pipeline.
5. **Fin de voyage silencieuse sur un téléphone lent.** Le bruitage d'hyperespace dure 3,4 s ; si la planète met plus longtemps à charger, la fin du tunnel est muette. Proposition : une nappe qui tient jusqu'à l'arrivée.
6. **iPhone avant iOS 18.4.** Ces appareils ne lisent pas l'Ogg : ils reçoivent une version AAC en mono, avec un très court blanc à chaque tour de boucle. Proposition si tu vises ces appareils : des fichiers AAC stéréo préparés pour boucler.

### Priorité 3 : poids et nettoyage
7. **L'app grossit de 19 Mo** avec le nouveau son (11 Mo d'Ogg, 8,3 Mo de jumeaux AAC). C'est le prix d'une musique longue en stéréo. Si le poids compte, deux leviers : une qualité d'encodage un peu plus basse, ou la nuit dérivée du jour dans le jeu.
8. **Les 71 anciens sons remplacés sont encore dans l'app** (1,2 Mo). À retirer quand la nouvelle bande-son est validée ; je les garde d'ici là pour pouvoir revenir en arrière.

### Questions déjà ouvertes (rappel, voir `MISSING_ASSETS.md`)
- **M-08 et M-17** : les identifiants des deux packs dans l'App Store, Google Play et RevenueCat. Sans eux, la boutique affiche « prix indisponible » sur téléphone. Bloquant pour vendre.
- **M-11** : la cuisine du vaisseau n'a pas de recettes.
- **M-13** : pas d'habitats à décorer pour les amis, seulement la cabine.
- **M-12 et M-15** : des noms d'objets et de vêtements provisoires, à relire.

## 3. Si la nouvelle bande-son ne te plaît pas
Tout est réglable sans toucher au jeu :
- **une mélodie, un instrument, un tempo** : `scripts/audio/music.py`, une partition par planète ;
- **un bruitage** : `scripts/audio/sfx.py` ;
- **le volume d'un son, sa vibration, l'écart entre deux pas** : `src/data/game/buzz-feedback.json` ;
- puis `python3 scripts/audio/build.py` refait le pack.

Dis-moi simplement ce que tu entends (« Pastelia trop aiguë », « les pas trop forts », « Ferraille trop triste ») et je corrige.

## 4. À écouter et à sentir sur ton téléphone
1. Chaque planète de jour, puis de nuit, et le vaisseau : la mélodie plaît-elle, lasse-t-elle après deux tours ?
2. Marcher une minute : les pas sont-ils discrets ?
3. Sauter, planer, voler au jetpack, tomber de haut.
4. Un décollage, un voyage, un atterrissage : le son et la vibration vont-ils ensemble ?
5. Une énigme et un mini-jeu jusqu'au bout.
6. Les vibrations sur Android et sur iPhone : trop, pas assez ?
7. Le bouton d'accueil pendant une musique, puis le retour dans le jeu.
8. Le bouton retour d'Android avec un panneau ouvert.
