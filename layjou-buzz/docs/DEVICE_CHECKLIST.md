# Checklist de test sur appareils (étape 11)

À faire sur chaque version candidate : l'APK ou l'AAB du test interne ou fermé Google Play, et le build TestFlight.

Pour chaque appareil, noter :
- le modèle et la version du système ;
- les chiffres de l'affichage de debug (Réglages → Contrôles → « Afficher les infos de performance ») : images par seconde, appels de rendu, temps de logique par image en ms, assets manquants.

Les mesures faites pendant le développement viennent d'un Chromium à rendu logiciel. Seul un vrai téléphone donne le fps réel, surtout pour le sol des planètes (shader de World, D19).

## Appareils conseillés

| Gamme | Android | iOS |
| --- | --- | --- |
| Entrée de gamme (minimum visé) | 3 Go de RAM, Android 10 ou plus (par exemple Galaxy A13, Redmi 10) | iPhone SE 2e génération, iPad 9e génération |
| Milieu de gamme | Galaxy A54, Pixel 6a | iPhone 12 |
| Haut de gamme | Pixel 8 ou plus récent | iPhone 15 ou plus récent, iPad Pro |
| Tablette | une tablette Android 10 pouces | un iPad |

## Objectifs de performance

| Mesure | Entrée de gamme | Milieu et haut de gamme |
| --- | --- | --- |
| Images par seconde sur chaque planète | ≥ 30 (réglage « 30 i/s » conseillé) | ≥ 50 |
| Appels de rendu (mesurés en développement : 31 à 35) | ≤ 60 | ≤ 60 |
| Logique par image (mesurée en développement : 0,2 à 0,7 ms) | ≤ 4 ms | ≤ 2 ms |
| Voyage d'une planète à l'autre | ≤ 8 s | ≤ 4 s |
| Température après 20 min | tiède, sans alerte du système | tiède |
| Batterie en 20 min | ≤ 8 % | ≤ 6 % |

Si un appareil est sous l'objectif, envoie les chiffres et la planète concernée. Le levier déjà prêt est le réglage 30 i/s. Les autres leviers possibles sont un sol plus simple sur les petits appareils et une résolution réduite, à ajouter selon tes mesures.

## Parcours à jouer (20 minutes)

1. **Premier lancement** : langue de l'appareil (français ou anglais), aucun écran blanc de plus de 2 s.
2. **Pastelia** : marcher, courir, sauter, planer, jetpack. Le joystick et le pouce répondent tout de suite.
3. **Bulbine** : parler, donner la rosée, faire les trois gestes. Le vaisseau est réparé.
4. **Vaisseau** : monter à bord, carte des étoiles, voyage vers Cristallis, sans saccade longue.
5. **Énigmes** : les miroirs de Cristallis, les bulles d'Aquarion, les rondelles de Ferraille (panneau au doigt), les hélices de Nébuleuse.
6. **Playora** : réparer une attraction avec un ticket, jouer à un mini-jeu au doigt, à chaque niveau.
7. **Cabine** : poser, tourner, colorer et ranger des meubles au doigt.
8. **Garde-robe** : tenues, accessoires et teintures. Toucher un accessoire de la Collection Étoile ouvre la boutique.
9. **Boutique** : le contrôle parental s'ouvre avant l'achat. Faire un achat de test (sandbox Apple ou testeur de licence Google), puis « Restaurer mes achats ».
10. **Arrière-plan** : appuyer sur le bouton d'accueil pendant 1 min, puis revenir. Le son se coupe dès la sortie et reprend au retour, la partie aussi, et rien n'est perdu (D39). Sur Android, le bouton retour ferme d'abord le panneau ouvert.
11. **Coupure** : tuer l'app, la relancer. La sauvegarde est là.
12. **Hors ligne** : mode avion, puis relancer. Le jeu marche, les achats déjà faits restent (cache), et la boutique dit qu'elle est indisponible sans planter.
13. **Rotation** : le jeu reste en paysage, dans les deux sens.
14. **Réglages** : langue, taille du texte au maximum, volumes, 30 i/s. Tout est gardé après relance.
15. **Son sur iOS** : sur iOS 18.4 ou plus récent, les sons jouent en Ogg. Sur un iOS plus ancien, le jeu prend les jumeaux AAC (M-01, D40) : vérifier qu'on entend la musique en stéréo et qu'elle boucle sans blanc ni clic au bout d'une minute environ.
16. **Bande-son** (D38) : écouter chaque planète de jour et de nuit, puis le vaisseau. La mélodie reste la même de jour et de nuit, plus calme la nuit. Aucun craquement ni saturation, même pendant une fête.
17. **Bruitages** (D38) : pas, saut, atterrissage, ailes, jetpack, ramassage, portes, décollage, hyperespace. Aucun ne couvre la musique ; les pas ne lassent pas après une minute de marche.
18. **Vibrations** (D38) : un tic sur les boutons, un coup net à l'atterrissage, une phrase qui monte au décollage. Le réglage « Vibrations » les coupe toutes. Sur iPhone, elles suivent aussi le réglage système « Vibrations du système ».
19. **Son sur Android** (D40) : l'app Android n'embarque que l'Ogg. Après installation, vérifier la musique, les bruitages et la voix des amis sur chaque planète.
20. **Voyage long** (D40) : sur le téléphone le plus lent, faire un voyage ; le son tient jusqu'à l'arrivée, sans trou avant l'atterrissage.
21. **Chute** (D41) : sauter d'une hauteur, ou couper le jetpack en l'air. Le joueur lève les bras et pédale, puis se pose sans à-coup.
22. **Interface** (D42) : l'invite d'action est une pastille au-dessus du bouton d'action, lisible sur fond clair comme sur fond sombre ; les titres de panneaux ont la même police sur Android et sur iPhone.

## Vérifications propres aux stores

- [ ] Android : `npm run release:check` passe (permissions, absence d'AD_ID, versions, textes).
- [ ] Android : l'AAB s'installe via le test interne, et la mise à jour par-dessus la version précédente garde la sauvegarde.
- [ ] iOS : l'archive passe la validation d'App Store Connect (privacy manifest, chiffrement), sans avertissement « Missing Purpose String ».
- [ ] iOS iPad : plein écran, sans Split View (`UIRequiresFullScreen`).
- [ ] Aucun lien sortant sans contrôle parental (politique de confidentialité).
