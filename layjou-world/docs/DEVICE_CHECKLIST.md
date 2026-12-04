# Checklist de test sur appareils (étape 10)

À faire sur chaque version candidate : l'APK ou l'AAB du test fermé Google Play, et le build TestFlight. Pour chaque appareil, noter le modèle, la version du système et le **rapport technique** (Réglages → Parties → « Rapport technique », derrière le contrôle parental). Ce rapport donne les images par seconde, le temps de calcul par image, les saccades, le palier de qualité, la résolution et la mémoire. Il se copie : il suffit de le coller dans un message.

## Appareils conseillés

| Gamme | Android | iOS |
| --- | --- | --- |
| Entrée de gamme (minimum visé) | 3 Go de RAM, Android 10 ou plus (par exemple Galaxy A13, Redmi 10) | iPhone SE 2e génération, iPad 9e génération |
| Milieu de gamme | Galaxy A54, Pixel 6a | iPhone 12 |
| Haut de gamme | Pixel 8 ou plus récent | iPhone 15 ou plus récent, iPad Pro |
| Tablette | une tablette Android 10 pouces | un iPad |

## Objectifs de performance

| Mesure (rapport technique) | Entrée de gamme | Milieu et haut de gamme |
| --- | --- | --- |
| `fpsMedian` | ≥ 30 (réglage « 30 i/s » conseillé) | ≥ 50 |
| `fpsLow` (5 % les plus lents) | ≥ 24 | ≥ 40 |
| `hitches` en 1 minute de marche | ≤ 5 | ≤ 2 |
| `loadMs` (chargement d'une île) | ≤ 8 000 | ≤ 4 000 |
| `device.jsHeapMb` (Android) | ≤ 250 | ≤ 250 |
| Température après 20 min | tiède, sans alerte du système | tiède |
| Batterie en 20 min | ≤ 8 % | ≤ 6 % |

Si un appareil est sous l'objectif, envoie le rapport. Les leviers déjà prêts sont le palier de qualité (`engine.json > render.quality`), la résolution minimale, le rayon de végétation et le plafond de 30 i/s.

## Parcours à jouer (20 minutes)

1. **Premier lancement** : écran de démarrage, langue de l'appareil (français ou anglais), aucun écran blanc de plus de 2 s.
2. **Plage** : marcher, courir, sauter, planer, nager, plonger. Le joystick et le pouce répondent tout de suite.
3. **LayJou** se promène, s'arrête quand on approche, et le dialogue se lit à voix haute si l'option est active.
4. **Ponts** vers la forêt, la montagne et le parc : pas de saccade longue au passage.
5. **Pêche**, **jardin**, **cuisine** et **album** : pas de bouton hors de l'écran ni caché par l'encoche.
6. **Cabane** : poser, tourner, colorer et ranger des meubles au doigt.
7. **Garde-robe** : tenues, accessoires et teintures.
8. **Boutique** : le contrôle parental s'ouvre avant l'achat. Faire un achat de test (sandbox Apple ou testeur de licence Google), puis « Restaurer ».
9. **Arrière-plan** : appuyer sur le bouton d'accueil pendant 1 min, puis revenir. Le son reprend, la partie aussi, et rien n'est perdu.
10. **Coupure** : tuer l'app, la relancer. La sauvegarde est là.
11. **Hors ligne** : mode avion, puis relancer. Le jeu marche, et la boutique dit qu'elle est indisponible sans planter.
12. **Rotation** : le jeu reste en paysage, dans les deux sens.
13. **Réglages** : taille du texte au maximum, aide aux couleurs, 30 i/s et volumes. Tout est gardé après relance.
14. **Voix** : parler à LayJou avec la musique au maximum. La musique baisse pendant que la voix parle, puis remonte.
15. **Mes parties** : Réglages → Parties → « Mes parties » → « Nouvelle partie ». Tuer l'app, la relancer : l'écran « Choisis une partie » montre les deux, avec une image. Effacer une partie demande le contrôle parental.

## Vérifications propres aux stores

- [ ] Android : `npm run release:check` passe (permissions, absence d'AD_ID, versions, textes).
- [ ] Android : l'AAB s'installe via le test fermé, et la mise à jour par-dessus la version précédente garde la sauvegarde.
- [ ] iOS : l'archive passe la validation d'App Store Connect (privacy manifest, chiffrement), sans avertissement « Missing Purpose String ».
- [ ] iOS iPad : plein écran, sans Split View (`UIRequiresFullScreen`).
- [ ] Aucun lien sortant sans contrôle parental (politique de confidentialité, store).
