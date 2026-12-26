# SALTWAKE : prompt de réalisation (v1)

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Statut.** Cette v1 n'intègre pas encore les recommandations du tweet de Nader Dabit ni des pages qu'il cite.
> **Titre.** « SALTWAKE » est un titre de travail. Sa disponibilité comme marque n'a pas été vérifiée.

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es à la fois directeur technique, game designer principal et développeur senior 3D temps réel. Tu vas réaliser **SALTWAKE**, un jeu d'action et de poursuite en véhicules, post-apocalyptique, au rendu réaliste et cinématographique, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Le niveau visé est celui d'un jeu premium payant, pas d'une démo technique. Chaque écran doit pouvoir être capturé et servir d'image de boutique.

## 1. Règles non négociables

1. **Œuvre originale.** Aucun nom, personnage, véhicule, costume, réplique, lieu, logo, musique ou mise en scène repris d'une franchise existante. Le genre (la guerre de la route dans un monde ruiné) est libre ; les œuvres qui l'illustrent ne le sont pas.
2. **Tranche verticale d'abord.** Un seul niveau (1.1), fini et au niveau de qualité visé, avant de produire le moindre autre contenu.
3. **Rien n'est « fait » sans preuve.** Une capture d'écran pour le visuel, un chiffre mesuré pour la performance, un test qui passe pour la logique. Dis ce que tu n'as pas pu vérifier, en particulier tout ce qui exige un vrai téléphone.
4. **Licences tracées.** Chaque fichier d'asset figure dans `ASSETS.md` avec sa source, son auteur et sa licence. Pas de licence non commerciale, pas d'asset d'origine inconnue.
5. **Pas de gore.** La violence vise les machines. Les équipages sautent, s'éjectent ou fuient. Aucun sang, aucune blessure montrée. Ce choix protège la classification d'âge.
6. **Données avant code.** Niveaux, véhicules, armes, ennemis et dialogues sont des fichiers de données typés et validés, jamais des valeurs écrites en dur.

## 2. Vision

**Pitch.** La mer s'est retirée. Sur son fond mis à nu, des convois se battent pour l'eau douce entre les épaves. Vous êtes la dernière personne qui sait encore lire les cartes marines, et donc trouver ce que le sel recouvre.

**Cinq piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| Poids | Des tonnes d'acier, pas un jouet | Suspension visible, transferts de masse, inertie, chocs qui déforment |
| Vitesse | Le sol défile et menace | Caméra basse, champ de vision qui s'ouvre, poussière, vent |
| Lisibilité | Je comprends tout d'un coup d'œil | Silhouettes distinctes, dangers annoncés, contrastes maîtrisés |
| Spectacle | Chaque niveau a un moment qu'on raconte | Un événement mis en scène par niveau, jouable et non filmé |
| Débrouille | Je gagne par ruse autant que par force | Harpon, sonar, terrain et rayon orbital utilisables contre l'ennemi |

**Format.** Paysage uniquement. Niveaux de 3 à 7 minutes. Jouable hors ligne. Solo.

**Modèle économique par défaut** : jeu premium, sans publicité ni achats intégrés. Les autres jeux du dépôt utilisent AdMob ; ne le reprends pas ici sans mon accord.

## 3. L'univers : le Bassin

**Le Retrait.** Pour refroidir la planète, on a placé des miroirs en orbite. Leur pilotage a lâché. Certains renvoient désormais la lumière au lieu de l'arrêter : la mer intérieure s'est évaporée en une génération. Soixante ans ont passé.

**Le Bassin** est le fond de cette mer : croûtes de sel, boues traîtresses, cargos échoués devenus des villes, plateformes pétrolières dressées sur leurs pieux au-dessus du vide, forêts d'algues pétrifiées, canyons sous-marins, phares qui n'éclairent plus rien.

**Trois ressources.**
- **L'eau douce** : la monnaie et la vie de l'équipage.
- **L'huile de varech** : le carburant, pressé à partir des algues fossiles.
- **La ferraille** : les réparations et les améliorations.

**Le Regard.** Un faisceau de soleil concentré qui balaie encore le Bassin. Les habitants le traitent comme une divinité, une météo ou une arme.

**Ton.** Sec, tendu, parfois drôle. Peu de dialogues, courts, par radio. Le monde raconte l'histoire : graffitis de marée, carnets de dettes, cornes de brume.

## 4. Personnages

Pour chaque personnage, produis une fiche (données), un modèle ou un portrait cohérent, une couleur de radio et une signature sonore.

### Idris Vael, 38 ans, le héros que l'on conduit
- Ancien opérateur sonar du service hydrographique. N'entend plus d'une oreille depuis un passage du Regard.
- Silhouette : ciré de marin raccourci, casque audio dépareillé d'un seul côté, sextant de laiton à la ceinture, étui à cartes en bandoulière.
- Caractère : précis, économe de ses mots, incapable de laisser une dette impayée.
- Arc : travaille d'abord pour effacer sa propre dette, finit par détenir la décision qui concerne tout le Bassin.
- En jeu : capacité **Sonar**.

### Oumar Sy, dit « Phare », 67 ans, mécanicien et voix à la radio
- Gardien d'un phare planté au milieu du désert. Il allume la lampe chaque soir « au cas où ».
- Silhouette : grande taille, barbe blanche, lunettes de soudeur relevées, gilet de sauvetage utilisé comme blouse d'atelier.
- Rôle : tutoriel, garage, humour. Il connaît l'Armatrice depuis trente ans et le cache jusqu'au chapitre 4.

### Lior Anzan, 24 ans, ingénieur des miroirs
- Capte la télémétrie des miroirs avec une antenne parabolique portée sur le dos.
- Détient la moitié d'un code qui commande les miroirs et les Portes du détroit. L'autre moitié est dans les archives de la Compagnie (niveau 5.3).
- En jeu : à partir du chapitre 3, permet de **détourner le Regard** une fois par niveau ; deux fois au chapitre 6, avec le code complet.

### Célestine Marrow, « l'Armatrice », 61 ans, antagoniste
- Dirige la Compagnie des Cales. Ne crie jamais, ne tue pas : elle inscrit des dettes.
- Silhouette : manteau d'officier de marine marchande impeccable, chaîne de ceinture chargée de petits registres de laiton, gants blancs.
- Conviction : sans comptabilité de l'eau, le Bassin se serait entretué. Elle n'a pas entièrement tort, et le jeu doit le faire sentir.
- Véhicule : **la Balance**, un chariot-cavalier portuaire géant (celui qui enjambe les conteneurs) transformé en forteresse roulante.

### Le Greffier, âge inconnu, bras droit de l'Armatrice
- Poli jusqu'à l'absurde. Annonce par radio le montant de votre dette à chaque dégât infligé.
- Silhouette : costume gris brossé, lunettes rondes fumées, pupitre portatif.
- Véhicule : un camion-citerne profilé, nettement plus rapide que vous en ligne droite.

### Brise-Quille, chef des Naufrageurs
- Ancien docker. Attire les convois avec de faux feux de détresse.
- Silhouette : massif, plastron taillé dans une tôle de coque, bottes de cuissard.
- Véhicule : engin à chenilles portant une ancre au bout d'une chaîne, utilisée comme fléau.

### Sœur Zénith, guide des Héliades
- Croit que le Regard est un jugement, et qu'on peut l'appeler avec des miroirs.
- Silhouette : voile de couverture de survie argentée, visière de verre fumé, aveugle au sens propre.
- Véhicule : plateau tracté couronné de héliostats orientables.

### Mère Corail, doyenne des Fosses
- Protège les derniers réservoirs naturels d'eau au fond du canyon. Neutre, puis alliée selon vos actes.

## 5. Factions

| Faction | Territoire | Style de combat | Signature visuelle | Signature sonore | Faiblesse |
|---|---|---|---|---|---|
| Naufrageurs | Cimetière de navires | Embuscades, éperonnage, grappins | Rouille, filets, bouées, feux de détresse | Cloches de bord | Lents à se réorienter |
| Héliades | Lagunes à miroirs | Aveuglement, appel du Regard | Argent, blanc, verre | Bols chantants, chœur | Miroirs fragiles aux fusées |
| Gens des Fosses | Canyons | Furtivité, pièges, motos | Noir mat, lueurs bioluminescentes | Clics, percussions creuses | Peu de blindage |
| Compagnie des Cales | Port-Debout | Formations disciplinées, citernes, drones-cerfs-volants | Bleu marine, laiton, numéros d'inventaire | Corne de brume grave | Dépend d'un véhicule de commandement |

Chaque faction a son intelligence artificielle : formation, agressivité, réaction aux pertes, repli.

## 6. Véhicules

### Véhicules du joueur

| Véhicule | Base | Vitesse | Blindage | Adhérence | Particularité | Obtention |
|---|---|---|---|---|---|---|
| **La Sterne** | Châssis de dépanneuse 4x4, coque d'une vedette de sauvetage orange délavé, dérive de voilier à l'arrière | 3/5 | 3/5 | 3/5 | Treuil-harpon ; bonus de vitesse vent arrière | Départ |
| **La Raie** | Buggy plat, ailes en voile tendue | 5/5 | 1/5 | 4/5 | Plane brièvement après un saut ; ne perce pas la croûte | Fin du chapitre 2 |
| **Le Bernard-l'hermite** | Camion de port avec grue repliable, cabine prise dans un conteneur | 2/5 | 5/5 | 3/5 | La grue soulève des épaves et renverse des ennemis | Fin du chapitre 4 |

Chaque véhicule : 4 à 6 roues physiques indépendantes, zones de dégâts séparées (moteur, roues, citerne, coque, treuil), panneaux qui se détachent, salissure de sel progressive, 3 niveaux de détail, habitacle visible avec conducteur animé.

### Ennemis (archétypes)

| Nom | Type | Comportement | Point faible | Apparaît |
|---|---|---|---|---|
| Goéland | Moto éclaireur | Tourne autour, signale votre position | Un seul tir ou un coup de flanc | Prologue |
| Crabe | 6 roues éperonneur | Charge latérale | Roues arrière | Ch. 1 |
| Bouée | Poseur de mines | Reste devant, sème des mines flottantes | Réservoir arrière | Ch. 1 |
| Héliographe | Porteur de miroir | Aveugle l'écran par reflets | Miroir | Ch. 3 |
| Anguille | Moto basse de canyon | Surgit des parois, coupe le treuil | Tout choc | Ch. 4 |
| Docker | Camion de la Compagnie | Bloque en formation | Attelage, au harpon | Ch. 5 |
| Remorqueur | Poids lourd blindé | Vous accroche et vous traîne | Câble, puis moteur | Ch. 5 |

## 7. Gameplay

### Boucle
Choisir un contrat au phare → préparer le véhicule → conduire, combattre, récupérer → rapporter eau et ferraille → améliorer → avancer l'histoire.

### Conduite
- Accélération automatique par défaut, désactivable.
- Direction, frein et dérapage, accélération d'appoint limitée par le carburant.
- Physique à roues sur rayons : suspension, adhérence par surface, transfert de charge. Objectif « arcade crédible » : indulgent à petite vitesse, exigeant à grande vitesse.
- **Surfaces** : croûte de sel dure (rapide), sel pourri (la croûte casse sous les véhicules lourds), boue (freine), verre de sel (glissant), sable, ponts de navires métalliques.

### Le harpon-treuil, signature du jeu
Maintenir pour viser, faire glisser pour ajuster, relâcher pour tirer. Une fois accroché :
- **tirer** pour arracher une roue, une porte, une citerne ;
- **pivoter** autour d'un mât pour un virage impossible autrement ;
- **relier** deux ennemis pour qu'ils se percutent ;
- **remorquer** une ressource ou un allié.

Le câble a une tension visible et audible, et casse au-delà d'un seuil.

### Le sonar
Une impulsion révèle mines, poches d'eau, sel pourri, épaves enfouies et fragments de cartes. Onde visible qui se propage sur le terrain. Temps de recharge.

### Le Regard
1. **Annonce** (4 secondes) : le sol scintille, un sifflement monte, un anneau apparaît dans le ciel.
2. **Passage** : le faisceau balaie une trajectoire lisible.
3. **Traces** : le sel fondu devient du verre glissant qui reste pendant tout le niveau.

Il frappe tout le monde. Y attirer un ennemi est récompensé. L'ombre des épaves protège.

### Armes secondaires
Une seule équipée à la fois : fusées de détresse (incendie, détruit les miroirs), canon à gros sel (courte portée), mines flottantes (larguées derrière), corne de brume (étourdit, fait fuir les éclaireurs).

### Difficulté
Trois niveaux, modifiables à tout moment. Assistance à la visée réglable. Après deux échecs au même endroit, proposer une aide sans l'imposer. Points de reprise toutes les 60 à 90 secondes.

## 8. Campagne : prologue et 6 chapitres, 25 niveaux

Chaque niveau se note sur 3 étoiles : objectif réussi, un défi de style, un fragment de carte trouvé au sonar. Propose le défi de chaque niveau dans ses données.

### Prologue : La dette
| # | Niveau | Type | Objectif | Nouveauté | Ambiance |
|---|---|---|---|---|---|
| 0.1 | Marée basse | Tutoriel | Rejoindre le phare avant la nuit | Conduite, sonar | Aube rose, sel immobile |

### Chapitre 1 : Le cimetière des navires (Naufrageurs)
| # | Niveau | Type | Objectif | Nouveauté | Ambiance |
|---|---|---|---|---|---|
| 1.1 | Premier contrat | Escorte et poursuite | Ramener une citerne au phare | Harpon, Crabes | Fin d'après-midi, poussière dorée |
| 1.2 | La ville-cargo | Exploration | Trouver trois vannes dans une épave habitée | Ponts métalliques, rampes | Ombres dures, midi |
| 1.3 | Faux feux | Embuscade de nuit | Survivre et remonter à la source des signaux | Phares, fusées | Nuit, brume de sel |
| 1.4 | Brise-Quille | Boss | Détruire le fléau puis le véhicule | Utiliser le décor | Orage sec, éclairs |

### Chapitre 2 : La Plaine Blanche
| # | Niveau | Type | Objectif | Nouveauté | Ambiance |
|---|---|---|---|---|---|
| 2.1 | Ligne droite | Course | Battre trois concurrents sur 12 km | Vent arrière, carburant | Blanc aveuglant, mirages |
| 2.2 | Le Regard | Survie | Traverser pendant trois balayages | Le Regard | Ciel cuivré |
| 2.3 | Sel pourri | Sauvetage | Treuiller une caravane enlisée sous attaque | Croûte qui cède | Matin laiteux |
| 2.4 | Le mur brun | Fuite | Atteindre un abri avant la tempête | Visibilité réduite, sonar vital | Tempête de sel |

### Chapitre 3 : Les lagunes aux miroirs (Héliades)
| # | Niveau | Type | Objectif | Nouveauté | Ambiance |
|---|---|---|---|---|---|
| 3.1 | L'antenne | Escorte | Protéger Lior pendant une captation | Défense en mouvement | Crépuscule violet |
| 3.2 | Mille reflets | Infiltration | Traverser un champ de héliostats | Ombres sûres, aveuglement | Midi éclatant |
| 3.3 | La procession | Attaque de convoi | Détacher la remorque-autel | Relier deux ennemis | Heure dorée |
| 3.4 | Zénith | Boss | Retourner le Regard contre ses miroirs | Détournement du faisceau | Éclipse partielle |

### Chapitre 4 : La Fosse (Gens des Fosses)
| # | Niveau | Type | Objectif | Nouveauté | Ambiance |
|---|---|---|---|---|---|
| 4.1 | Descente | Pilotage technique | Atteindre le fond du canyon | Treuil en rappel, dénivelé | Ombre bleu indigo |
| 4.2 | Lueurs | Furtivité | Passer phares éteints | Conduite au sonar | Nuit bioluminescente |
| 4.3 | Le réservoir | Défense | Tenir la porte du dernier aquifère | Pièges posables | Grotte, eau vraie |
| 4.4 | Ce que Phare savait | Poursuite dramatique | Échapper à la Compagnie en remontant | Révélation en roulant | Aube froide, pluie de poussière |

### Chapitre 5 : Port-Debout (Compagnie des Cales)
| # | Niveau | Type | Objectif | Nouveauté | Ambiance |
|---|---|---|---|---|---|
| 5.1 | Sous les pieux | Infiltration | Entrer dans la cité sur plateformes | Grues, ascenseurs | Nuit, projecteurs |
| 5.2 | La Roue | Arène | Gagner un duel dans la tour de refroidissement transformée en mur de la mort | Conduite sur paroi verticale | Lampes à huile, foule |
| 5.3 | Les archives | Évasion | Emporter le registre-code | Dockers, Remorqueurs | Sirènes, pluie de papiers |
| 5.4 | Solde de tout compte | Boss : le Greffier | Rattraper et arrêter la citerne | Duel de vitesse | Lever de soleil rasant |

### Chapitre 6 : La marée
| # | Niveau | Type | Objectif | Nouveauté | Ambiance |
|---|---|---|---|---|---|
| 6.1 | La coalition | Convoi géant | Mener les alliés gagnés jusqu'aux Portes du détroit | Ordres par radio | Ciel chargé |
| 6.2 | La Balance | Boss, phase 1 | Faire tomber les jambes du chariot-cavalier | Harpon sur structure | Tempête |
| 6.3 | La Balance | Boss, phase 2 | Monter à bord par la rampe et atteindre la passerelle | Conduite sur le boss | Éclairs, gerbes de sel |
| 6.4 | Le retour de la mer | Course finale | Rejoindre le phare devant un mur d'eau | L'eau comme ennemi | La première pluie |

### Choix final (au sommet du phare, après 6.4)
La bataille contre la Balance a fissuré les Portes : la mer entre, d'où la course de 6.4. Le code complet permet de les refermer depuis le phare.
- **Laisser venir la mer** : les réserves de la Compagnie perdent leur pouvoir, les villes-épaves sont noyées, les habitants doivent remonter.
- **Refermer les Portes** : le Bassin reste sec, mais vous tenez désormais la clé et les comptes. La dernière image vous montre ouvrant un registre.

Aucune des deux fins n'est présentée comme la bonne.

## 9. Spécification détaillée du niveau 1.1, la tranche verticale

**Durée visée** : 5 à 6 minutes. **Lieu** : couloir sinueux d'environ 8 km entre des coques échouées (à ajuster à la vitesse réelle mesurée à J1). **Heure** : 17 h, soleil bas à contre-jour.

| Temps | Événement | Ce que le joueur apprend | Spectacle |
|---|---|---|---|
| 0:00 | Sortie de l'ombre d'un cargo, plein soleil | Direction | Exposition qui s'adapte, premier panorama |
| 0:30 | Jonction avec la citerne alliée | Suivre et protéger | Corne du camion, gerbes de sel |
| 1:00 | Sonar sur un raccourci | Sonar | Onde sur le sol, épave enfouie révélée |
| 1:45 | Deux Goélands repèrent le convoi | Coup de flanc | Motos qui basculent, pilotes éjectés |
| 2:30 | Premier Crabe | Harpon : arracher une roue | Ralenti bref à l'arrachement |
| 3:15 | Champ de mines d'une Bouée | Lire et éviter | Explosions, débris persistants |
| 4:00 | Une grue rouillée s'effondre | Harpon sur le décor | **Moment signature** : passer dessous pendant la chute |
| 4:45 | Trois Crabes, citerne en difficulté | Tout combiner | Musique au maximum |
| 5:30 | Le phare s'allume | Récompense | Ralentissement, lumière, bilan |

**Conditions d'échec** : citerne détruite ou véhicule hors service. **Défi d'étoile** : n'arriver avec aucune fuite sur la citerne.

## 10. Progression

- **Améliorations** par véhicule, 3 rangs : moteur, suspension, pneus, blindage, treuil, sonar, réservoir.
- Chaque rang change l'apparence du véhicule.
- **Personnalisation** : peintures usées, figures de proue, drapeaux, klaxons.
- **Rejouabilité** : contrats secondaires générés à partir des lieux connus, contre-la-montre avec fantôme local, mode photo.
- Aucune attente artificielle, aucune énergie, aucun coffre aléatoire.

## 11. Direction artistique : réalisme cinématographique

**Cible** : l'image d'un tournage en décors naturels, pas un dessin animé. Matière, usure, lumière physique.

**Palette** : blanc de sel cassé, ocre, rouille, orange de sauvetage passé ; ombres indigo ; la nuit, cyan bioluminescent et ambre des lampes.

**Lumière**
- Ciels HDRI cohérents avec la direction du soleil de chaque niveau.
- Matériaux PBR, cartes de rugosité expressives, occlusion ambiante précalculée.
- Cartographie de tons filmique, étalonnage par niveau (table de correspondance des couleurs).
- Ombres portées nettes pour les véhicules, précalculées pour le décor fixe.

**Matières** : peinture écaillée, métal nu, sel qui s'accumule en bas des caisses, poussière sur les vitres, traces d'huile, textiles qui battent au vent.

**Effets, par ordre d'importance**
1. Panaches de poussière et de sel (l'essentiel de la sensation de vitesse).
2. Traces de pneus persistantes.
3. Étincelles, débris, fumée, feu.
4. Brume de chaleur à l'horizon.
5. Flou de mouvement discret, éblouissement, grain optionnel.

**Caméra** : basse (environ 1,2 m), champ de vision de 60° à l'arrêt à 80° à pleine vitesse, secousses dosées et désactivables, jamais de coupe qui retire le contrôle pendant plus de 2 secondes.

**Terrain** : polygones de sel craquelé, boue, strates rocheuses, coquillages ; pas de répétition visible à 50 m.

## 12. Son et musique

- Moteurs en couches selon le régime et la charge, turbo, passages de vitesses.
- Roulement différent sur chaque surface. Câble du harpon qui chante sous tension.
- Spatialisation des ennemis : on doit les situer à l'oreille.
- **Musique originale** adaptative en 3 couches (calme, tension, combat) : percussions sur tôles de coque, scie musicale, cuivres graves. Un motif par faction.
- Format AAC (`.m4a`). Volumes séparés pour musique, effets, voix. Sous-titres toujours disponibles.

## 13. Commandes, interface, accessibilité

**Tactile (par défaut)** : pouce gauche pour la direction (manette flottante) ; à droite, frein et dérapage, accélération d'appoint, harpon (maintenir, glisser, relâcher), arme, sonar. Zones de 48 points minimum.

**Alternatives** : inclinaison du téléphone, manette Bluetooth, mode gaucher, disposition des boutons déplaçable.

**Affichage** : intégrité par zone du véhicule, carburant, eau, boussole avec objectifs. Rien au centre. Respect des zones sûres et des encoches.

**Accessibilité** : réduction des secousses et des flashs, alertes du Regard doublées (image, son, vibration), palette adaptée au daltonisme, taille des textes, aides à la visée et au freinage.

**Langues** : français et anglais dès le départ, textes dans des fichiers de traduction.

**Vibrations** : distinctes pour choc, harpon accroché, câble près de rompre, approche du Regard.

## 14. Architecture technique

### Le dépôt existant
- Il contient déjà sept jeux Capacitor 8 « Layjou », dont un seul en Three.js (copie r160 dans `layjou-run/www/vendor/`). Vérifie les versions dans les `package.json` avant de commencer.
- **SALTWAKE vit dans son propre dossier `saltwake/`**, avec ses projets `android/` et `ios/`. Aucune modification des autres jeux, aucune réutilisation de la marque Layjou, de ses mascottes ni de ses identifiants publicitaires.
- Suis le modèle du jeu racine (Blocks) : Vite, TypeScript strict, Vitest, `base: './'`.
- **Version de Capacitor : à me demander à J0**, car elle dépend de la machine de compilation.

| | Capacitor 9 | Capacitor 8 (celui des autres jeux) |
|---|---|---|
| iOS minimum | 16 | 15 (réglage du dépôt) |
| Android `minSdk` / `targetSdk` | 26 / 37 | 24 / 36 (réglage du dépôt) |
| Node | 24 ou plus | 22 ou plus |
| Xcode | 27 ou plus | 26 ou plus |

- Recommandation : Capacitor 9 si Xcode 27 est disponible, pour ne pas avoir à migrer un projet neuf. Sinon Capacitor 8. iOS passe par Swift Package Manager.
- Différence importante : les autres jeux sont en portrait, **SALTWAKE est en paysage**.
- Aucun CI n'existe. La compilation iOS exige un Mac : dis clairement quand elle n'a pas été faite.
- L'identifiant d'application (par exemple `com.<éditeur>.saltwake`) est à me demander.

### Pile
- TypeScript en mode strict, Vite.
- `three` en version exacte figée (r188 au 26 décembre 2026 ; vérifie qu'elle n'a pas changé, et que `@types/three` suit).
- Physique : Rapier (`@dimforge/rapier3d-compat`, 0.21.0 au 26 décembre 2026), pas fixe à 60 Hz avec interpolation du rendu. Le véhicule utilise `DynamicRayCastVehicleController`. Le code source a migré vers `github.com/dimforge/rapier` (dossier `bindings/typescript`) et la 0.21 a changé des signatures : lis la documentation actuelle.
- Modèles en glTF avec compression meshopt, textures KTX2.
- Capacitor, avec les modules application, orientation d'écran, barre d'état, écran de lancement, vibrations, préférences et fichiers.
- Interface en HTML et CSS par-dessus le canevas.

### Choix du moteur de rendu : à trancher à J1, par la mesure
La documentation de la r188 qualifie encore `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux voies ne partagent ni les matériaux ni le post-traitement.

| | Voie A : `WebGPURenderer` | Voie B : `WebGLRenderer` |
|---|---|---|
| Matériaux | TSL et matériaux à nœuds ; ni `ShaderMaterial` ni `onBeforeCompile` | GLSL |
| Post-traitement | `RenderPipeline` | `EffectComposer` |
| Appareils sans WebGPU | Repli automatique en WebGL 2 | Natif |

Construis la même petite scène (un véhicule, le sel, la poussière, une ombre, l'étalonnage) dans les deux, mesure sur au moins un iPhone et un Android réels, puis consigne la décision. **À égalité, choisis la voie B.** N'écris aucun matériau définitif avant cette décision. Dans les deux cas, le jeu doit être complet et beau en WebGL 2.

### Pièges connus des WebViews, à traiter dès J1
- **WebGPU** n'existe qu'à partir d'iOS 26, et sur Android d'environ la version 121 de la WebView, selon l'appareil. Teste l'obtention réelle d'un adaptateur sous `capacitor://localhost` : des sources se contredisent sur ce point.
- **Mémoire graphique** : un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo. L'image se fige et `onDeviceLost` n'est pas appelé. Ajoute un chien de garde qui détecte le gel, et reste loin de ce seuil.
- **Arrêt du processus web** : sur iOS, Capacitor recharge la WebView. Sauvegarde à chaque point de reprise et repars de là.
- **Android** : gère `onRenderProcessGone` côté natif, sinon l'application peut se fermer.
- **Cadence** : vise 60 i/s. Ne promets pas 120 i/s : aucun moyen officiel n'a été trouvé dans les WebViews.

### Organisation
```
saltwake/
  src/
    core/       boucle, temps, entrées, événements, sauvegarde
    render/     moteur de rendu, matériaux, post-traitement, qualité
    physics/    monde, véhicules, câble
    gameplay/   dégâts, armes, harpon, sonar, ressources
    ai/         conduite, formations, factions
    world/      terrain, chargement par tronçons, météo, Regard
    content/    niveaux, véhicules, ennemis, dialogues (données + schémas)
    ui/         menus, affichage en jeu
    audio/      mixage, moteurs, musique adaptative
    i18n/       fr, en
  public/assets/
  tools/        compression et contrôle des assets
  tests/
  ASSETS.md  PROGRESS.md  DECISIONS.md
```

### Exigences de code
- Aucune allocation d'objet dans la boucle de jeu ; réserves d'objets pour projectiles, débris et particules.
- Libération explicite des géométries, textures et matériaux à chaque changement de niveau.
- Reprise après perte du contexte graphique et après mise en arrière-plan (pause automatique, son coupé).
- Sauvegarde versionnée avec migration.
- Générateur aléatoire à graine pour rejouer une situation à l'identique.

## 15. Budgets de performance

| | Palier bas | Palier moyen | Palier haut |
|---|---|---|---|
| Images par seconde | 30 stables | 60 | 60 |
| Résolution interne (ratio de pixels) | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 120 | 200 | 300 |
| Triangles visibles | 250 000 | 500 000 | 900 000 |
| Mémoire graphique totale (textures, géométries, cibles de rendu) | 130 Mo | 220 Mo | 350 Mo |
| Ombres | Taches sous véhicules | 1 cascade | 2 cascades |
| Particules | 1 500 | 5 000 | 12 000 |
| Post-traitement | Tons + étalonnage | + éblouissement | + flou, chaleur |

Ces valeurs sont des **points de départ** à corriger par la mesure sur appareils. Le palier moyen inclut l'iPhone 13 : ne dépasse pas son budget graphique sans l'avoir vérifié sur cet appareil ou un équivalent.

- Palier choisi par un court banc d'essai au premier lancement, modifiable dans les réglages.
- Résolution dynamique pour tenir la cadence.
- Instanciation et lots pour le décor répété, niveaux de détail, imposteurs au loin, élimination hors champ.
- Menu en moins de 5 secondes, niveau chargé en moins de 10 secondes.
- 30 minutes de jeu sans hausse continue de la mémoire.

## 16. Chaîne de production des assets

| Type | Format | Budget |
|---|---|---|
| Véhicule principal | glTF binaire, maillage compressé | 60 000 / 15 000 / 4 000 triangles |
| Ennemi | idem | 25 000 / 8 000 / 2 000 |
| Grand décor (coque) | modules réutilisables | 15 000 par module |
| Textures | KTX2 (Basis) | 2 048 px pour le véhicule du joueur, 1 024 px ailleurs |

- Sources autorisées : CC0 (par exemple Poly Haven, ambientCG), CC-BY avec crédit, créations faites par script (Blender), modèles générés par IA si les conditions du service permettent l'usage commercial.
- Aucun modèle reproduisant un véhicule, un personnage ou un logo existant.
- Un script vérifie tailles, formats et présence dans `ASSETS.md`, et échoue sinon.
- Commence en volumes simples aux bonnes proportions : le jeu doit être amusant avant d'être beau.

**Poids** : moins de 500 Mo à l'installation. Au-delà, chapitres téléchargeables.

## 17. Tests et vérification

- **Logique** (tests unitaires) : dégâts, économie, sauvegarde, validation de tous les fichiers de niveaux.
- **Jeu** (navigateur automatisé) : chaque niveau se charge sans erreur console, un pilote automatique le termine.
- **Images** : captures à caméra fixe par niveau et par palier. Regarde-les toi-même et critique-les avant de les présenter.
- **Mesures** : affichage de développement (temps d'image au 95e centile, appels, triangles, mémoire).
- **Sur téléphone** : une liste de contrôle à exécuter par moi (chaleur, batterie, réactivité, encoches, appels entrants). Un navigateur sans écran ne prouve rien sur la fluidité réelle.

## 18. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, décisions techniques, risques | J'ai validé le plan |
| J1 Sensation | Terrain gris, véhicule, caméra, commandes tactiles, choix du moteur de rendu | Conduire 5 minutes est agréable ; essai sur un vrai téléphone ; décision de rendu consignée |
| J2 Image | Scène de référence : lumière, sel, poussière, un véhicule fini | Les captures convainquent ; budgets tenus |
| J3 Tranche verticale | Niveau 1.1 complet, son, interface, fin | Jouable du début à la fin sur Android et iOS |
| J4 Systèmes | Progression, garage, IA des factions, sauvegarde | Chapitre 1 complet |
| J5 Contenu | Chapitres 2 à 6, un par livraison | Chaque niveau finissable et noté |
| J6 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J7 Publication | Icônes, fiches, classification, confidentialité | Versions de test internes livrées |

Arrête-toi à la fin de J0, J1, J2 et J3 pour me montrer le résultat.

## 19. Publication

- iOS : Apple exige au minimum Xcode 26 et le SDK iOS 26 pour tout envoi.
- Android : cibler au minimum l'API 36 ; prendre en charge les pages mémoire de 16 Ko (sans quoi les mises à jour seront refusées à partir du 1er février 2027).
- Pour les gros contenus, ne pas utiliser les « On-Demand Resources » d'Apple, dépréciées : voir « Background Assets ».
- Règle 5.2 de l'App Store : uniquement du contenu créé ou sous licence.
- Classification : chez Apple, des armes fréquentes mènent à 13+, mais une violence réaliste fréquente mène à 18+. Vise 13+ : violence contre des machines, aucune personne montrée blessée. Remplis les questionnaires honnêtement.
- Ne rien publier ni envoyer à une boutique sans mon accord.

## 20. Façon de travailler

- Lis d'abord le dépôt et ses conventions. Ne touche pas aux autres jeux qu'il contient.
- Tiens `PROGRESS.md` (fait, en cours, à faire) et `DECISIONS.md` (choix et raisons).
- Un commit par étape cohérente.
- Vérifie la documentation à jour des bibliothèques au lieu de te fier à ta mémoire.
- Avance seul sur les choix réversibles. Demande-moi pour : le titre, l'identifiant d'application, la version de Capacitor, le modèle économique, toute dépense, toute publication.
- Si une exigence est irréaliste sur mobile, dis-le avec la mesure à l'appui et propose la meilleure alternative.
- À chaque fin de jalon : ce qui marche, les captures, les chiffres, ce qui n'est pas vérifié, la suite.

## Ta première tâche

Ne code pas encore. Lis le dépôt, puis rends le livrable de J0 : plan d'implémentation de J1 à J3, liste des risques classés, arborescence proposée, et les questions dont la réponse change le plan.
