# Audit du jeu — Layjou World 0.14.3

Date : 4 décembre 2026. Périmètre : le jeu tel qu'il est sur la branche `claude/keen-mccarthy-11mf6r`.
`docs/AUDIT.md` couvre les assets ; ce document couvre le jeu lui-même.

Méthode : deux inventaires du dépôt (contenu, technique), puis lecture critique. Les chiffres de
taille et de quantité ci-dessous ont été remesurés à la main. Les constats de gameplay (tutoriel,
arrosoir, animations manquantes) viennent de la lecture du code et des données, pas d'une séance de
jeu sur téléphone : **aucune mesure sur appareil réel n'existe encore**.

## 1. Verdict

Le socle technique est celui d'un jeu sérieux. Le jeu, lui, est encore une **démo technique
jolie** : un enfant fait le tour du contenu en une à deux heures, sans être guidé, et rien ne le
fait revenir le lendemain.

Les meilleurs jeux pour jeunes enfants (Toca Boca, Sago Mini, Pok Pok, Lego Duplo World) gagnent
sur quatre points, dans cet ordre :

1. un enfant de 3 ans comprend quoi faire **sans lire et sans adulte** ;
2. chaque geste donne une réponse immédiate et drôle ;
3. il y a toujours quelque chose de neuf à trouver ;
4. les parents ont confiance (pas de pub, pas de piège, hors ligne).

Layjou World est bon sur le point 4, moyen sur le 2, faible sur le 1 et le 3. C'est là qu'il faut
investir, avant toute nouvelle technique de rendu.

## 2. Ce qui est déjà au niveau

| Domaine | Constat |
| --- | --- |
| Confiance parentale | Aucune pub, aucun analytics, identifiant publicitaire retiré, contrôle parental devant achats, liens et effacement. |
| Qualité du code | TypeScript strict, données validées par zod, 0 TODO, 183 tests unitaires et 40 e2e, CI web + Android. |
| Performance prévue | Paliers de qualité, résolution adaptative, végétation en instances par chunks, budget de 150 draw calls testé (69 à 106 mesurés en test). |
| Sauvegarde | Versionnée avec migrations, copie de secours, 6 parties avec vignette. |
| Poids | APK de 25,6 Mo, 15 Mo d'assets : très léger pour un jeu 3D. |
| Direction artistique | Toon cohérent, 4 îles, saisons, cycle jour/nuit, monde sous-marin. |
| Accessibilité | Aide daltonisme, échelle d'interface, voix de synthèse sur les dialogues, fr/en. |

## 3. Ce qui manque, par priorité

### P0 — Bloquant pour « parmi les meilleurs »

**3.1 Première minute de jeu.** Il n'y a ni écran-titre, ni tutoriel ; un seul conseil, écrit,
pendant 9 secondes. La cible ne sait pas lire.
- Écran-titre avec un seul gros bouton « Jouer ».
- Tutoriel sans texte : une main animée montre le geste, un PNJ guide (« viens me voir »), une
  flèche ou une lueur désigne l'objectif. Trois gestes à apprendre : bouger, ramasser, parler.
- Chaque étape réussie est fêtée (son, confettis, PNJ qui applaudit).

**3.2 Tout doit se comprendre sans lire.** Le suivi de quête est du texte ; la voix ne lit que les
dialogues.
- Quêtes en pictogrammes : icône de l'objet + compteur + portrait du PNJ.
- Voix sur tout ce qui est écrit pour l'enfant : quêtes, conseils, noms d'objets à la première
  prise, boutons principaux.
- Marqueur dans le monde au-dessus du PNJ ou de la cible de quête.
- À terme, vraies voix enregistrées : la synthèse de l'appareil est inégale et muette sur certains
  Android (limite déjà notée dans MISSING_ASSETS.md).

**3.3 Profondeur du contenu.** Mesuré : 5 quêtes (toutes « apporte-moi X », sans suite), 5 PNJ avec
une réplique chacun, 5 événements, 11 recettes pour 40 aliments (10 plats sans recette, le four
n'en a aucune), 6 poissons tous à la plage, 4 papillons tous en forêt.
- Viser 25 à 30 quêtes, en chaînes de 3 à 5 par PNJ, avec des types variés : livrer, trouver,
  photographier, cuisiner, réparer, cache-cache.
- 8 à 10 répliques par PNJ, selon l'heure, la saison, la météo et le niveau d'amitié.
- Poissons et insectes propres à chaque île et à chaque saison : 20 poissons, 16 insectes.
- Compléter les recettes : chaque plat de `items.json` doit pouvoir être cuisiné.
- Finir ce qui est annoncé : l'arrosoir affiche « Bientôt », les 7 manèges se réparent mais ne
  s'utilisent pas. Un manège réparé sur lequel on ne peut pas monter est la plus grosse déception
  possible pour un enfant.

**3.4 Raison de revenir.** Pas de monnaie, pas de niveaux, pas de succès, pas d'objectif du jour ;
l'amitié a 5 paliers sans récompense.
- Album d'autocollants : un autocollant par découverte (poisson, insecte, plat, lieu, ami).
- Cadeau à chaque palier d'amitié (vêtement, meuble, recette).
- Une surprise par jour de jeu : visiteur, objet échoué sur la plage, météo spéciale.
- Fêtes de saison (une par saison, 3 jours chacune : le rythme existe déjà).
- Pas de série quotidienne punitive ni de compte à rebours : interdits par l'esprit des programmes
  Kids/Familles et mal vus des parents.

**3.5 Essais sur appareils réels.** Tout est testé sous Chromium logiciel. Aucune valeur mesurée de
fps, de temps de chargement ou de mémoire n'existe. Avant d'ajouter du contenu, dérouler
`DEVICE_CHECKLIST.md` sur un Android d'entrée de gamme (3 Go) et un iPhone ancien, et noter les
chiffres.

### P1 — Fait la différence entre « bon » et « excellent »

**3.6 Réponse aux gestes (juice).** 4 types de particules, pas de secousse de caméra, animations
absentes : ramasser, atterrir, tomber, grimper, coups d'outils.
- Animations de ramassage, d'outil (pelle, filet, canne, arrosoir), d'atterrissage, de joie.
- Les membres du personnage sont rigides (pas de coude ni de genou) : passer à un squelette skinné
  simple change toute l'expressivité. Chantier d'assets, à faire avec Codex.
- Petits rebonds et écrasements sur les objets touchés, PNJ qui tournent la tête vers le joueur,
  émotions visibles (bulle avec cœur, note de musique).
- Objets « jouets » sans but : ballon, balançoire, flaque où sauter, coquillage qui fait un son.
  C'est le cœur des jeux Toca et Sago.

**3.7 Rendu.** Pas d'ombres, pas d'anticrénelage, pas de brouillard de distance, pas de LOD.
- Ombre ronde sous chaque personnage et objet mobile (coût quasi nul, gros gain de lisibilité).
- Anticrénelage (MSAA ou FXAA) au palier moyen et haut.
- Brouillard léger de distance pour fondre l'horizon et masquer l'apparition de la végétation.
- Ombres portées du soleil au palier haut seulement, après mesure sur appareil.

**3.8 Voyage entre îles.** Changer d'île recharge toute la page. C'est robuste pour la mémoire,
mais c'est une coupure. À court terme : transition habillée (bateau ou ballon animé, musique
continue). À moyen terme : libérer et charger la zone sans recharger.

**3.9 Confort tactile et caméra.** Pas de recentrage automatique de la caméra, pas d'option gaucher,
pas de taille de boutons, pas de joystick fixe.
- Caméra qui se replace seule derrière le personnage après 2 secondes sans toucher : un enfant de
  3 ans ne gère pas deux pouces.
- Mode « un doigt » : toucher le sol pour y aller, toucher un objet pour l'utiliser.
- Options gaucher et grands boutons.

**3.10 Son.** L'audio pèse 9,1 Mo sur 15 Mo d'assets et tout est décodé en mémoire ; aucun son
n'est placé dans l'espace.
- Musiques en lecture continue (streaming) plutôt que décodées en entier : moins de mémoire.
- Sons placés dans l'espace (cascade, feu, manèges, PNJ) : le monde devient vivant.
- Musique qui évolue (calme la nuit, plus pleine pendant une fête).

**3.11 Sauvegarde dans le nuage.** Rien n'existe (iCloud, Play Jeux). Un téléphone changé ou cassé
égale une partie perdue : premier motif d'avis à une étoile sur ce type de jeu. `allowBackup` aide
sur Android, rien sur iOS au-delà de la sauvegarde d'appareil.

### P2 — Solidité et entretien

**3.12 Architecture.** `main.ts` fait 2 054 lignes, dont une seule fonction `boot()` de 1 870 lignes
et plus de 57 fermetures. Aucun système d'états (titre, jeu, pause, voyage). Chaque ajout de P0 y
passera : il faut le découper d'abord (états de jeu + un module par système), sinon le coût de
chaque fonctionnalité monte.

**3.13 Robustesse.** Pas de gestion de la perte du contexte WebGL (fréquente sur Android quand
l'app revient de l'arrière-plan), pas de filet global d'erreurs, pas de maintien de l'écran allumé.
Ajouter : reprise après perte de contexte (au pire, rechargement propre sur la sauvegarde), écran
d'erreur doux avec bouton « Recommencer », journal local consultable derrière le contrôle parental.

**3.14 Outillage.** Pas de lint, pas de couverture, pas de build iOS en CI, `loadMs` jamais vérifié
en test. Ajouter ESLint, un job iOS (macOS), un test de budget sur le temps de chargement et la
taille du JS (le JS principal est passé de 439 ko à 544 ko sans alerte).

**3.15 Documentation périmée.** Le README annonce un APK de 17,9 Mo (réel : 25,6), 120 tests
(réel : 183), un JS de 439 ko (réel : 544), un déploiement rsync absent du workflow, et pointe sur
l'APK 0.13.0. AUDIT.md dit 23 Mo d'assets, le README 15 (réel : 15). MISSING_ASSETS.md a 99 cases
ouvertes dont une partie est faite.

**3.16 Publication.** Boutique : un seul produit (pack à 1,99 €). 12 cases de
`PRIVACY_CHECKLIST.md` non cochées, politique de confidentialité en français seulement, test fermé
Google de 14 jours non lancé, compatibilité de RevenueCat avec le programme Familles « à vérifier ».
Langues : fr et en seulement ; l'espagnol, l'allemand et le portugais ouvrent l'essentiel du marché
restant à faible coût (256 clés d'interface, 155 d'objets).

## 4. Feuille de route proposée

| Version | Thème | Contenu | Résultat attendu |
| --- | --- | --- | --- |
| 0.15 | Fondations | Découpage de `main.ts` en états de jeu ; perte de contexte et écran d'erreur ; mise à jour des docs ; mesures sur 2 appareils réels | Base saine, chiffres réels |
| 0.16 | Première minute | Écran-titre, tutoriel sans texte, quêtes en pictogrammes, marqueurs, voix sur tout | Un enfant de 3 ans joue seul |
| 0.17 | Réponse aux gestes | Ombres rondes, anticrénelage, animations de ramassage et d'outils, objets jouets, caméra automatique, mode un doigt | Chaque geste fait plaisir |
| 0.18 | Contenu | 25 quêtes en chaînes, répliques variées, faune par île et saison, recettes complètes, arrosoir, manèges utilisables | 8 à 10 heures de jeu |
| 0.19 | Revenir | Album d'autocollants, cadeaux d'amitié, surprise du jour, fêtes de saison | Envie de rouvrir le jeu |
| 0.20 | Lancement | Sauvegarde nuage, 3 langues, voix enregistrées, 2 ou 3 packs, test fermé, fiches stores | Prêt pour les stores |

Chantiers d'assets à lancer en parallèle avec Codex dès 0.16 (longs délais) : squelette skinné du
personnage, animations manquantes, voix enregistrées, nouveaux poissons et insectes.

## 5. Risques

- **Sur-investir dans la technique** (ombres, WebGPU, rechargement sans coupure) avant le tutoriel
  et le contenu : c'est le piège principal, le jeu resterait une belle démo.
- **Performance inconnue** sur appareil réel : les 29 palmiers et toute nouvelle passe de rendu
  doivent être mesurés avant d'être gardés.
- **Dépendance aux assets** : animations, squelette et voix ne peuvent pas être produits ici
  (Blender absent) ; ils conditionnent 0.17 et 0.20.
- **Conformité Familles** : si RevenueCat n'est pas accepté, la boutique Android est à refaire.
- **Découpage de `main.ts`** : risque de régression, couvert par les 40 tests e2e ; à faire sans
  changement de comportement.

## 6. Indicateurs à suivre

| Indicateur | Aujourd'hui | Cible de lancement |
| --- | --- | --- |
| Temps avant la première action réussie d'un enfant seul | non mesuré | moins de 60 s |
| Heures de contenu avant d'avoir tout vu | 1 à 2 h (estimation) | 8 à 10 h |
| Images par seconde, entrée de gamme | non mesuré | 30 stables |
| Chargement d'une île, entrée de gamme | non mesuré | 8 s ou moins |
| Quêtes / répliques par PNJ | 5 / 1 | 25 à 30 / 8 à 10 |
| Poissons / insectes | 6 / 4 | 20 / 16 |
| Lignes de `main.ts` | 2 054 | moins de 400 |
| Langues | 2 | 5 |
