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

## 2. Reste à faire : traité le 16 décembre (D40 à D42)

| Point | Ce qui a été fait |
|---|---|
| 1. Invite d'action peu lisible | Une pastille claire, au-dessus du bouton d'action ; un texte trop long est coupé proprement (D42) |
| 2. Boutons carrés (album, niveaux des mini-jeux) | Arrondis et colorés comme le reste (D42) |
| 3. Deux polices de titre | Une seule, Marcellus, pour tous les panneaux. Elle n'était pas dans l'app : chaque téléphone affichait la sienne. Elle est maintenant embarquée (46 ko, licence libre OFL 1.1) (D42) |
| 4. Animations manquantes | La chute a son mouvement, écrit au chargement. La grimpe et le plongeon ne peuvent pas arriver dans Galaxy : rien à escalader, et 31 cm d'eau au plus (D41) |
| 5. Fin de voyage silencieuse | Une nappe tient sous le bruitage d'hyperespace jusqu'à l'arrivée (D40) |
| 6. iPhone avant iOS 18.4 | Jumeaux AAC en stéréo, préparés pour boucler sans blanc (D40) |
| 7. Poids de l'app | Android : 19 Mo de moins, le coût de la nouvelle bande-son est effacé (les `.aac`, jamais lus sur Android, n'y sont plus). iOS : presque inchangé (D40) |
| 8. Anciens sons remplacés | Plus copiés dans l'app ; ils restent dans le dépôt, et une ligne à enlever suffit pour en reprendre un (D40) |

**Correction de la première analyse.** Elle rangeait le « plouf » parmi les sons présents en jeu. Le son existe, mais le joueur n'entre jamais dans une eau assez profonde pour le déclencher : sur Aquarion, l'eau fait 31 cm au plus et la nage commence à 75 cm. Si tu veux qu'on nage sur Aquarion, c'est un choix de jeu (un lagon plus profond, avec une surface d'eau visible) : dis-le-moi et je le prépare.

**Poids réel.** Mesuré par la CI sur le commit `262f88b` : `release:check` a lu les APK construits (musique du pack en Ogg présente, aucun `.aac`, aucun son remplacé), et les trois paquets Android réunis (APK de debug, APK de release, AAB) pèsent 127,8 Mo contre 124,1 Mo avant la nouvelle bande-son, soit environ 1,2 Mo de plus par paquet.

**Non vérifiable ici** : la boucle sur un vrai iPhone ancien.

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
9. Android, après installation : musique, bruitages et voix sur chaque planète (l'app n'embarque plus que l'Ogg).
10. Un voyage sur le téléphone le plus lent : le son tient-il jusqu'à l'arrivée ?
11. Une chute : la pose se lit-elle bien ?
12. L'invite d'action : gêne-t-elle le pouce ou le personnage ?
