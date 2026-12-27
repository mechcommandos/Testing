# AUBEFER, le long retour : prompt de réalisation

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Vos références.** Déposez dans `docs/aubefer/refs/` des images, des clips ou l'adresse d'un jeu dont la sensation vous plaît.
> **Durée.** Le prompt fixe un temps minimum par jalon. Dans Codex, activez le mode Persistent. Avec un autre agent, relancez la session tant que le budget n'est pas consommé. Un long budget coûte plus de jetons.
> **Vos actions.** La section 26 liste ce que vous seul pouvez faire dans les consoles Apple, Google et AdMob.
> **Titre.** « Aubefer » est un titre de travail. Une recherche rapide n'a trouvé aucun jeu de ce nom ; les boutiques et le registre des marques n'ont pas été consultés.
> **Base.** Les ressources relayées par Nader Dabit le 18 décembre 2026 (analyse dans `docs/saltwake/ANALYSE-TWEET.md`).

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es directeur technique, directeur artistique, game designer principal, scénariste, spécialiste des sièges médiévaux et développeur senior 3D temps réel. Tu vas réaliser **AUBEFER**, un jeu de guerre médiéval au rendu hyper réaliste, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Un seigneur a gagné une guerre de dix ans par une ruse ; il lui faudra traverser des périls pour rentrer. Chez lui, son épouse tient un donjon assiégé. Le joueur **mène les deux combats** : il se bat à l'épée et à l'arc, commande des hommes, abat des murailles et en défend d'autres. Il se connecte avec Game Center ou Google Play Jeux, se compare aux autres dans des classements, voit une publicité entre deux missions et peut acheter des équipements dans une boutique.

**La qualité demandée, sans ambiguïté.** Une capture doit passer pour le photogramme d'un grand film d'époque : pierre rongée, boue, mailles qui accrochent la lumière, bannières dans le vent, fumée sur les créneaux, un pan de muraille qui s'affaisse dans la poussière. Des châteaux de jouet, des soldats clonés au même pas, des murs qui disparaissent d'un bloc ou un air de dessin animé sont des échecs, même si tout fonctionne.

**L'exigence de design.** Un siège n'est pas une barre de vie. Chaque pierre a une raison de tenir, et le joueur gagne en la comprenant.

### Budget de temps

| Jalon | Temps de travail minimum |
|---|---|
| J0 Cadrage | Pas de minimum |
| J1 L'épée et l'arc | 8 heures |
| J2 L'image | 10 heures |
| J3 Le siège vivant | 10 heures |
| J4 Commander | 8 heures |
| J5 La tranche verticale | 10 heures |
| J6 Connexion, classements, publicité, boutique | 6 heures |

- Livre une version jouable le plus tôt possible, puis améliore-la sans attendre mon retour. Je peux te réorienter en cours de route.
- Quand les critères du jalon sont atteints et qu'il reste du temps, continue à corriger ce que montrent tes captures.
- N'arrête avant que si tu es bloqué, et dis pourquoi.
- À la fin du jalon, arrête-toi et montre-moi.

## 1. Règles non négociables

1. **Œuvre originale.** La trame vient de l'*Odyssée* d'Homère, qui appartient à tous, transposée dans un Moyen Âge inventé. Rien n'est repris d'un film, dont celui de 2026, ni d'une autre adaptation ou d'un autre jeu : ni image, ni visage d'acteur, ni costume, ni réplique, ni musique, ni affiche.
2. **La guerre sans boucherie.** Les combattants tombent épuisés ou assommés, reculent, fuient ou se rendent. Aucun sang, aucune blessure montrée, aucune mise à mort en gros plan, aucune torture, aucune violence sexuelle.
3. **Les civils ne sont jamais des cibles.** Ils fuient, s'abritent, sont escortés. Aucun pillage jouable.
4. **Ni religion ni peuple réels** présentés comme ennemis. Royaumes, blasons et croyances sont inventés.
5. **Ysabeau n'est pas un trophée.** Elle agit, décide, et le dernier choix est le sien.
6. **Ni coffre aléatoire ni jeu d'argent.**
7. **Le siège est déterministe** : mêmes ordres, même graine, même effondrement, sur tous les téléphones.
8. **Tranche verticale d'abord.** Une seule mission (1.1), finie au niveau de qualité visé, avant tout autre contenu.
9. **Rien n'est « fait » sans preuve.** Capture pour le visuel, chiffre mesuré pour la performance, test pour la logique. Dis ce que tu n'as pas vérifié.
10. **L'argent ne gagne pas les classements.** Tout défi classé impose l'armée et l'équipement.
11. **Le jeu marche sans réseau et sans compte.**
12. **Licences tracées** dans `ASSETS.md`, et **données avant code** : forteresses, unités, engins, missions, produits et dialogues sont des fichiers typés et validés.

## 2. Vision

**Pitch.** Dix ans devant les murs de Sarrance. Odon d'Aubefer y met fin par une ruse, puis prend la route du retour avec douze compagnons. Elle durera dix autres années. À Aubefer, les Prétendants campent dans la basse-cour et réclament la main de la dame Ysabeau et ses terres. Elle promet de choisir quand sa tapisserie sera finie. Le jour elle tisse, la nuit elle défait.

**La loi du récit :** chaque exploit devient un fil ; la tapisserie se souvient de tout.

**Sept piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| Le siège vivant | J'ai trouvé la faille | Murs porteurs, sape, balistique, feu |
| L'acier lourd | Chaque coup compte | Garde, posture, arc bandé, cheval |
| La ruse | Je gagne autrement | Déguisements, faux noms, lettres, nuit |
| Les deux bannières | Ici et là-bas se répondent | Voyage d'Odon, donjon d'Ysabeau, pigeons |
| La tapisserie | Mon histoire se tisse | Carte, récit et mécanique à la fois |
| Les compagnons | Je peux les perdre | Douze hommes avec un nom et une voix |
| Le retour | Encore une épreuve | Chaque halte tente de retenir Odon |

**Format.** Paysage. Missions de 7 à 12 minutes avec points de reprise toutes les 2 à 3 minutes. Solo, jouable hors ligne.

**Modèle** : gratuit, avec publicité entre les missions et achats intégrés.

## 3. Le monde

| Lieu | Ce qu'on y fait | L'écho chez Homère | Image forte |
|---|---|---|---|
| **Sarrance** | Grande ville fortifiée, triple enceinte | La guerre de Troie | Des camps vieux de dix ans devenus des villages |
| **Les Vergers gris** | Arracher ses hommes à un miel qui fait oublier | Les Lotophages | Brume dorée, soldats endormis |
| **Le Nid du Borgne** | S'évader d'une forteresse de montagne | Le Cyclope | Un troupeau qui passe la herse |
| **La Tour des Vents** | Recevoir un coffre qu'il ne faut pas ouvrir | Éole | Moulins à perte de vue |
| **Les Gorges de Fer** | Survivre à une embuscade | Les Lestrygons | Des chaînes tendues en travers du fleuve |
| **Le Manoir des Bêtes** | Déjouer une dame savante | Circé | Des masques d'animaux au dîner |
| **Le Marais des Voix** | Consulter un ermite aveugle | La descente chez les morts | Feux follets et stèles noyées |
| **Le Val Chantant** | Traverser sans céder | Les Sirènes | Odon lié à sa selle |
| **Le Détroit** | Choisir entre deux périls | Charybde et Scylla | Tourbillon d'un côté, arbalétriers de l'autre |
| **Les Prés du Soleil** | Retenir des hommes affamés | Les troupeaux sacrés | Bêtes blanches au couchant |
| **L'Île Claire** | Refuser la paix parfaite | Calypso | Un château sans une arme |
| **Port-Amène** | Raconter, et obtenir une nef | Les Phéaciens | Une salle qui écoute |
| **Aubefer** | Tenir, puis reprendre | Ithaque | Un donjon, des feux de camp tout autour |

Aucune créature fantastique n'est nécessaire : le Borgne est un homme immense, les merveilles gardent une explication possible et un doute.

## 4. Personnages

Pour chacun : fiche de données, portrait, modèle 3D, voix, gestes, réactions en mission.

| Nom | Qui | En jeu | Ce qui le travaille |
|---|---|---|---|
| **Odon d'Aubefer** | Seigneur, 40 ans, plus rusé que fort | Épée, arc, commandement | L'orgueil qui lui fait dire son vrai nom |
| **Ysabeau** | Sa femme, gouverne depuis dix ans | Tient le donjon | Attendre ou régner |
| **Tancrède** | Leur fils, 19 ans | Part chercher son père | N'avoir de lui que des récits |
| **Maître Eumet** | Porcher, fidèle | Passages secrets | Le seul à ne rien demander |
| **Clarisse** | Nourrice | Reconnaît Odon à une cicatrice ancienne | Garder le secret |
| **Argan** | Vieux chien | Attend à la poterne | Attendre assez longtemps |
| **Guilhem** | Second d'Odon | Commande une escouade | Contester les ordres |
| **Aymar de Rochebrune** | Chef des Prétendants, charmant et patient | Assiège Aubefer | La dame l'intéresse moins que la terre |
| **Les autres Prétendants** | Cinq seigneurs aux blasons distincts | Chacun son style d'assaut | Se méfient les uns des autres |
| **Le Borgne** | Géant des montagnes | Grand adversaire | La solitude |
| **Dame Orpha** | Savante du Manoir | Ennemie puis alliée | Le mépris des hommes armés |
| **La dame de l'Île** | Hôtesse sans âge | Offre tout sauf le départ | Ne pas rester seule |

**Les douze compagnons** ont un nom, un métier (sapeur, archer, charpentier…), une voix et une histoire. Leur sort dépend de vos ordres. On les perd de vue, on les quitte ou on les enterre hors champ, et la tapisserie garde leur fil.

## 5. Le siège vivant

La mécanique signature.

### La pierre
- Une forteresse est un **assemblage de blocs porteurs** reliés par un graphe d'appuis. Retirer assez d'appuis fait tomber ce qu'ils portaient.
- Courtines, tours, portes, barbacane, hourds de bois, mâchicoulis, donjon : chacun a des matériaux et des points faibles que l'on **repère en regardant** (fissures, reprises de maçonnerie, eau au pied du mur).
- Effondrement préfracturé, poussière, débris qui restent et deviennent une rampe ou un obstacle.

### Les moyens d'attaque

| Moyen | Principe | Contre-mesure |
|---|---|---|
| Trébuchet | Tir courbe réglé par contrepoids et fronde, avec le vent | Matelas de paille, tir de riposte |
| Bélier | La porte, sous un toit mobile | Jeter des pierres, crochets, incendie |
| Échelles | Vite et risqué | Fourches, créneaux |
| Beffroi | Tour roulante, fossé à combler d'abord | Sol détrempé, feu |
| Sape | Galerie sous la muraille, puis on brûle les étais | Contre-mine, écouter l'eau dans un bassin |
| Feu | Flèches et pots sur le bois | Peaux mouillées, sable |
| Blocus | Faim et temps | Sorties, ravitaillement secret |

Repères tirés d'extraits de recherche, non vérifiés sur les pages : un trébuchet à contrepoids lançait de l'ordre de 100 kg à 200 ou 300 mètres, à une cadence très lente. Le jeu accélère la cadence et garde la trajectoire crédible.

### Les mêmes règles des deux côtés
Ce qu'on apprend à Sarrance sert à défendre Aubefer. Le joueur qui a miné une tour sait où tendre l'oreille.

### La visée des engins
Arc de tir montré pour le premier coup, puis seulement l'impact : on **règle** son engin. La balistique est calculée par nous, déterministe, indépendante du rendu.

### Mise en œuvre
Module pur (ni Three.js ni DOM) : graphe d'appuis, calcul des chutes, balistique, feu. Les blocs qui tombent sont animés par le moteur physique pour l'image ; **le résultat de jeu vient du graphe**, jamais de la physique visuelle.

## 6. Le combat du héros

Troisième personne, lisible et pesant.

| Arme | Jeu | Sensation |
|---|---|---|
| Épée et écu | Trois directions de garde, parade au bon moment, feinte | Le choc qui fait reculer |
| Arc | Bander, tenir, lâcher ; vent et chute ; le bras tremble | Le silence avant |
| Lance à cheval | Prendre son élan, viser l'écu | Le sol qui défile |
| Hache | Brise les portes et les boucliers | Lente et définitive |
| Masse, bâton, mains nues | Assommer sans tuer | Pour les ruses |

- Une jauge de **posture** plutôt qu'une barre de sang : à zéro, l'adversaire tombe ou se rend.
- Ennemis distincts à la silhouette : piquiers, archers, écuyers, chevaliers, sergents à bannière (les abattre brise le moral).
- Jamais plus de trois adversaires au contact à la fois ; les autres tournent et attendent une ouverture crédible.
- **Le Grand Arc** : une arme que seul Odon sait bander, par un geste qu'on apprend et qui décide de la fin.

## 7. Commander

- Jusqu'à **huit escouades** d'une douzaine d'hommes. Ordres donnés en traçant une flèche au sol : marcher, tenir, mur de boucliers, tirer, sapper, porter les échelles.
- **Pause tactique** à tout moment.
- **Le moral** : une escouade flanquée, affamée ou sans bannière hésite puis fuit. Vaincre, c'est souvent faire fuir.
- Passer du commandement au héros d'un toucher ; les escouades gardent leurs ordres.
- Les soldats évitent les murs qui craquent et préviennent à voix haute.

## 8. La ruse

Chaque mission de combat a au moins une voie rusée, mieux notée.
- **Déguisements** et mots de passe, avec des gardes qui posent des questions.
- **Faux noms** : dire « Personne » protège ; se vanter attire une vengeance à la mission suivante.
- **Lettres scellées** fabriquées pour brouiller deux seigneurs entre eux.
- **La nuit** : lumière, bruit, vent qui porte les sons.
- **Négocier** : des choix courts, où ce que l'on sait de l'autre compte.

## 9. Le donjon d'Ysabeau

Un jeu de siège vu de l'intérieur, en temps réel avec pause.

### Le jour et la nuit
- **Le jour** : audiences avec les Prétendants, promesses, répartition des vivres, réparations, métier à tisser.
- **La nuit** : défaire la toile, mener une sortie, faire entrer du grain, espionner un camp.

### Ce qu'il faut tenir
Grain, eau, moral des gens, murs, et la **patience des Prétendants**. La défaire trop vite éveille les soupçons ; une servante peut vous trahir.

### La tapisserie qu'on défait
Ysabeau choisit les fils à retirer. Chaque scène défaite gagne des jours et efface un avantage qu'elle donnait. Un choix difficile, et superbe à regarder.

### Le lien
Des **pigeons** portent un message entre deux missions : une ruse apprise en voyage, un nom à se méfier, un fils à envoyer. Ce qu'Odon perd en temps, Aubefer le paie ; ce qu'Ysabeau tient, il le retrouve.

## 10. La tapisserie, carte et mémoire

- La sélection des missions est une **longue broderie** que l'on fait défiler : chaque mission y ajoute une scène, brodée d'après ce que le joueur a réellement fait (la porte prise par le bélier ou par la ruse, les compagnons présents).
- Les étoiles sont des fils d'or ; les secrets, des détails cachés dans la bordure.
- On peut toucher une scène pour la rejouer.
- Elle est générée à partir de motifs dessinés et de l'état de la partie, et peut être partagée comme image, après confirmation.

## 11. La campagne : 6 chants, 30 missions

Une mission est une donnée : lieu, saison, heure, forces, engins, objectifs, voies (force, ruse), événements, points de reprise, récompenses, textes. Chacune note 3 étoiles : objectif, économie d'hommes, secret ou ruse.

| # | Fil | Mission | Contenu | Nouveauté |
|---|---|---|---|---|
| **Chant I : La dernière nuit** | | | | |
| 1.1 | Odon | Le Cerf de bois | Entrer dans Sarrance dans un présent, ouvrir la porte | Tranche verticale |
| 1.2 | Odon | La troisième enceinte | Prendre la citadelle et protéger ceux qui fuient | Escouades |
| 1.3 | Ysabeau | La promesse | Recevoir les Prétendants et lancer la tapisserie | Donjon |
| 1.4 | Odon | Les Vergers gris | Réveiller ses hommes | Moral |
| 1.5 | Ysabeau | Première nuit | Défaire la toile sans être entendue | Discrétion |
| **Chant II : La montagne** | | | | |
| 2.1 | Odon | Le Nid du Borgne | Explorer, être pris | Infiltration |
| 2.2 | Odon | Personne | Aveugler sa tour de guet et sortir avec le troupeau | Grande ruse |
| 2.3 | Tancrède | La poterne | Quitter Aubefer à travers les camps | Fils |
| 2.4 | Odon | Le coffre des vents | Escorter un coffre que ses hommes veulent ouvrir | Loyauté |
| 2.5 | Ysabeau | Le grain sous la neige | Faire entrer un convoi | Sortie |
| **Chant III : Les enchantements** | | | | |
| 3.1 | Odon | Les Gorges de Fer | Sauver une nef sur trois | Fuite |
| 3.2 | Odon | Le Manoir des Bêtes | Libérer ses hommes sans blesser les « bêtes » | Énigme |
| 3.3 | Ysabeau | L'espion à table | Trouver le traître | Enquête |
| 3.4 | Odon | Le Marais des Voix | Apprendre le chemin, et le prix | Présage |
| 3.5 | Tancrède | La cour du vieux roi | Recueillir les récits sur son père | Diplomatie |
| **Chant IV : Les périls** | | | | |
| 4.1 | Odon | Le Val Chantant | Mener sa troupe sans entendre ses propres ordres | Commande par gestes |
| 4.2 | Odon | Le Détroit | Choisir le moindre mal | Choix sans bonne réponse |
| 4.3 | Ysabeau | Le premier assaut | Repousser Rochebrune | Défense complète |
| 4.4 | Odon | Les Prés du Soleil | Retenir des affamés, puis subir la tempête | Faim |
| 4.5 | Ysabeau | La contre-mine | Écouter la terre et couper la galerie | Guerre souterraine |
| **Chant V : L'oubli** | | | | |
| 5.1 | Odon | L'Île Claire | Vivre la paix, puis vouloir partir | Mission sans arme |
| 5.2 | Tancrède | L'embuscade au gué | Échapper aux hommes des Prétendants | Poursuite |
| 5.3 | Odon | Port-Amène | Raconter son voyage : rejouer un exploit, vrai ou embelli | Récit jouable |
| 5.4 | Ysabeau | La toile découverte | Tenir quand la ruse est connue | Négociation sous la menace |
| 5.5 | Ysabeau | La basse-cour perdue | Se replier dans le donjon | Retraite en combat |
| **Chant VI : Le retour** | | | | |
| 6.1 | Odon | Le mendiant | Rentrer chez soi sans être reconnu | Déguisement |
| 6.2 | Père et fils | La nuit des clefs | Retirer les armes de la grande salle | Duo |
| 6.3 | Odon | Le Grand Arc | Le concours | Le geste appris |
| 6.4 | Tous | Le siège retourné | Reprendre Aubefer pierre par pierre | Tout ce qu'on sait |
| 6.5 | Ysabeau | Le dernier fil | Décider du sort des vaincus | Final |

### Trois fins, choisies par Ysabeau
- **L'épée** : Aubefer est repris de force, les Prétendants chassés ; leurs familles préparent la guerre.
- **Le jugement** : la ville juge les Prétendants ; la paix est fragile et juste.
- **La toile** : on tend la tapisserie achevée devant tous ; les promesses tissées obligent chacun. Demande des fils gagnés dans les quatre premiers chants.

Aucune n'est présentée comme la seule juste.

### Écriture
Dialogues courts et vivants. Chaque chant s'ouvre sur quelques vers **originaux** et finit sur une image. Donne-moi le texte d'un chant avant de le produire.

## 12. Les quêtes secondaires

| Quête | Donneur | Lieu | Objectif | Récompense |
|---|---|---|---|---|
| La cloche fêlée | Sonneur | Sarrance | La descendre entière | Deniers |
| Les lettres du camp | Soldats | Sarrance | Les faire parvenir | Moral |
| Le maître charpentier | Artisan | Camp | Trouver un bois pour un engin | Plan |
| Le cheval sans maître | Écuyer | Plaine | L'approcher et le monter | Monture |
| Le puits empoisonné | Villageois | Vergers | Trouver la source | Eau |
| Le berger du Borgne | Berger | Montagne | Sauver ses bêtes | Ruse |
| Une nef à calfater | Charpentier | Côte | Réunir la poix | Renfort |
| La fille du meunier | Meunier | Tour des Vents | La ramener avant l'orage | Deniers |
| Les noms des morts | Guilhem | Marais | Les graver | Fidélité |
| L'herbier d'Orpha | Orpha | Manoir | Cueillir de nuit | Remède |
| La cire et les cordes | Cirier | Val | Préparer la traversée | Protection |
| Le péage | Passeur | Détroit | Négocier ou contourner | Passage |
| Le banquet à sec | Cuisinière | Aubefer | Nourrir sans céder la réserve | Moral |
| Le maçon captif | Sa femme | Camp | Le faire évader | Réparations |
| Les blasons volés | Héraut | Aubefer | Les reprendre | Prestige |
| La source sous la tour | Eumet | Aubefer | La rouvrir | Eau |
| Le troubadour | Lui-même | Partout | Corriger ou enjoliver sa chanson | Renommée |
| Le vieux chien | Argan | Aubefer | L'aider à atteindre la porte | Souvenir |
| Tournoi des écuyers | Maître d'armes | Cour | Joutes sans blessure | Armure |
| La servante qui doute | Servante | Donjon | La garder de votre côté | Alliée |
| Les archères des remparts | Veuves | Aubefer | Les former | Escouade |
| Le fil pourpre | Teinturière | Vallée | Trouver la couleur perdue | Fil rare |
| Le sapeur fou | Vétéran | Gorges | Récupérer son carnet | Sape améliorée |
| La table vide | Ysabeau | Donjon | Raconter Odon à Tancrède par objets | Fin enrichie |

**Collections** : 36 blasons, 24 chansons, 20 plans d'engins, 12 récits de compagnons.

## 13. La tranche verticale : mission 1.1, « Le Cerf de bois »

**Durée** : 10 à 12 minutes. **Saison** : fin d'hiver, nuit puis aube. **Lieu** : Sarrance, puis Aubefer.

| Temps | Événement | Ce que le joueur apprend | Moment fort |
|---|---|---|---|
| 0:00 | Une main brode un cerf ; le fil devient un vrai cerf de bois haut comme une maison | La tapisserie | La broderie prend vie |
| 0:45 | Dans le ventre, avec les compagnons ; des voix dehors | Se taire, regarder | Une lance traverse une planche, à un doigt d'Odon |
| 2:00 | Sortie de nuit, deux gardes | Se glisser, assommer | La ville endormie vue des remparts |
| 3:30 | La poterne est gardée | Épée, parade | Premier choc d'acier |
| 5:00 | Ouvrir la grande porte : deux roues à tourner sous l'alerte | Tenir à plusieurs | La herse monte en grinçant |
| 6:00 | L'armée entre ; une tour résiste | Commander une escouade | La bannière avance |
| 7:30 | La tour tient sur un étai fissuré | Regarder la pierre | Elle s'affaisse dans la poussière |
| 9:00 | Aube ; Odon pourrait se taire, il crie son nom sur la muraille | Un choix | L'écho sur la ville |
| 10:00 | Très loin, la même aube sur Aubefer : des feux de camp entourent le donjon | La suite | Ysabeau coupe un fil ; titre : « Aubefer » |

**Échec** : reprise au dernier point. **Défi d'étoile** : ouvrir la porte sans donner l'alerte.

## 14. Progression et économie

- **Une monnaie** : les **deniers**, gagnés en jouant et vendus en boutique.
- **Le fer**, gagné en jouant seulement, améliore armes et engins.
- **Ruses et savoir des sièges** : appris par l'histoire, jamais achetés.
- **Équipement** : armes, armures, montures, 3 rangs, visibles.
- **Équilibre** : tout objet de la boutique s'obtient aussi en jouant. Vise 2 à 6 heures de jeu pour une monture et vérifie ce rythme par simulation.
- Ni énergie, ni attente artificielle.

## 15. Connexion, sauvegarde et statistiques

**Service** : Google Play Jeux sur Android, Game Center sur iOS. Aucun compte maison, aucune adresse e-mail demandée.

### Règles
- Connexion tentée au démarrage, sans écran bloquant. Refusée ou absente, le jeu continue ; un bouton dans les réglages permet de réessayer.
- La **sauvegarde locale fait foi** pendant le jeu (versionnée, écrite à chaque point de reprise et à la mise en arrière-plan).
- La **copie dans le nuage** est envoyée à la fin d'une mission, à la mise en arrière-plan et après un achat.
- Scores et succès obtenus hors ligne sont mis en file et renvoyés.
- **Fusion sans perte** entre appareils : meilleure étoile et meilleur temps de chaque mission, union des déblocages, compteurs par appareil qui ne font que croître. Le solde de deniers est la somme des gains moins la somme des dépenses de tous les appareils, jamais « le plus grand des deux soldes ».
- Les droits achetés viennent de la boutique (restauration), pas de la sauvegarde.
- Un bouton « effacer mes données » supprime la sauvegarde locale et celle du nuage, avec confirmation.

### Statistiques conservées
Temps de jeu, missions et étoiles, sièges gagnés par la force et par la ruse, murailles abattues, assauts repoussés, hommes ramenés, précision à l'arc, plus long tir d'engin, messages par pigeon, scènes brodées, collections, fin obtenue.

Un écran **« La chronique »** les présente en manuscrit enluminé.

### Succès (24 au total, dont)
Le Cerf, Personne, Sans perdre un homme, Sape parfaite, Contre-mine, Une pierre bien placée, Le Grand Arc, Toile défaite, Nul n'a sonné l'alarme, Tous les compagnons nommés, Argan, Les trois fins.

### Ce que les plateformes imposent (état au 26 décembre 2026, à revérifier à J6)

**Google Play Jeux, version 2**
- Dépendance `com.google.android.gms:play-services-games-v2` (22.1.0 sur le dépôt Maven de Google).
- Connexion automatique au lancement ; pas de déconnexion à gérer.
- Sauvegarde « Snapshots » : 3 Mo de données et 800 Ko de vignette au plus par fichier ; fournis vignette, description et date ; résous les conflits.
- Google écrit de ne pas faire de Play Jeux le système d'identité principal pour le compte, la progression et l'inventaire du joueur. D'où notre règle : la sauvegarde locale fait foi, le nuage en est une copie, la boutique donne les droits achetés.
- 70 classements au plus, avec versions jour, semaine et total ; la semaine bascule dans la nuit de samedi à dimanche, heure UTC-7.
- Succès : 400 au plus, 200 points chacun, 2 000 au total.
- Un programme facultatif, « Level Up », ajoute des exigences : ne le vise pas sans mon accord.

**Apple Game Center**
- Authentification par `GKLocalPlayer.authenticateHandler` ; respecte les restrictions du compte (mineur, multijoueur, communication).
- Envoi des scores par `submitScore`, lecture par `loadEntries`.
- Le défi hebdomadaire est un classement récurrent (de 5 minutes à 30 jours, sans chevauchement) : cale-le sur la bascule de Google, le dimanche à 07:00 UTC.
- Un classement publié ne peut plus être supprimé : fixe les identifiants avec moi avant.
- Classements et succès nouveaux ou modifiés passent par la revue d'Apple.
- Succès : 100 au plus, 100 points chacun, 1 000 au total. Applique ces limites, plus strictes, aux deux plateformes, avec au moins 4 succès obtenables dans la première heure.
- `GKGameCenterViewController` est déprécié depuis la version 26 : utilise `GKAccessPoint` (ouvrir directement un classement demande iOS 18).
- Sauvegarde par `GKSavedGame` : demande un compte iCloud avec iCloud Drive et la capacité iCloud. Sans cela, la sauvegarde reste locale et le jeu le dit.

**Extensions Capacitor**
D'après la documentation de celles relevées (aucune essayée), aucune ne couvre avec certitude connexion, envoi et lecture des classements, succès et sauvegarde sur les deux plateformes, et aucune ne documente la lecture du haut d'un classement sur iOS. Écris une extension locale, en Swift et en Kotlin, limitée à ces fonctions. Si tu en trouves une maintenue qui couvre tout, lis son code natif avant de l'adopter.

**Entre les deux plateformes**, traite classements et sauvegardes comme séparés : un joueur qui passe d'Android à iPhone ne retrouve pas sa progression. La transférer demanderait un compte maison et un serveur : demande-moi avant.

## 16. L'écran Classements

| Classement | Mesure | Sens | Période | Équipement |
|---|---|---|---|---|
| Renommée | Étoiles, secrets et collections | Plus haut | Depuis toujours | Libre |
| Le Grand Arc | Précision sur une série de tirs | Plus haut | Depuis toujours | **Imposé** |
| La barbacane | Temps pour la prendre avec une armée donnée | Plus court | Depuis toujours | **Imposé** |
| Tenir le donjon | Assauts repoussés | Plus haut | Depuis toujours | **Imposé** |
| Le siège de la semaine | Score sur une forteresse à graine fixe | Plus haut | Hebdomadaire | **Imposé** |

Le siège déterministe permet de **rejouer** un score à partir de la suite des ordres : vérifie tout record avant de l'envoyer. Chaque forteresse de la semaine est prouvée prenable par un test.

**Écran dessiné dans le style du jeu** (un rouleau de héraut avec les blasons) : onglets par classement, filtre amis ou monde, les dix premiers, ma ligne et mes voisins, pseudonyme et avatar fournis par la plateforme, compte à rebours, bouton « Relever ce défi », états vide, hors ligne et non connecté. Un bouton ouvre aussi l'interface native. Si une plateforme ne permet pas de lire les scores dans notre écran, affiche l'interface native et dis-le-moi.

Les classements Apple et Google sont séparés : ne promets pas un classement commun sans serveur, et demande-moi avant d'en ajouter un.

Sans serveur, un score envoyé par le téléphone peut être falsifié. Rejette les valeurs impossibles et présente ces classements comme un jeu amical, sans récompense payante.

## 17. Publicité AdMob entre les missions

**Format** : interstitielle.

**Quand** : à chaque passage d'une mission à la suivante. L'écran de résultats s'affiche, le joueur touche « Continuer », la publicité passe, puis la mission suivante se charge.

**Jamais** : au lancement, à la sortie, pendant une mission, au milieu d'un siège ou d'une nuit au donjon, sur un point de reprise, après un échec ou un « Recommencer », avant la mission 1.1, deux fois en moins de 120 secondes, ni pour un joueur qui a payé « Sans publicité ».

**Comportement** : préchargée au début de la mission ; si elle n'est pas prête, on passe sans attendre ; sauvegarde avant affichage ; rendu et son suspendus, puis repris ; délai de secours pour ne jamais rester bloqué ; la fermeture mène toujours à la mission suivante.

**Consentement** : formulaire Google UMP pour les régions qui l'exigent, puis demande de suivi d'Apple (ATT) sur iOS. Vérifie l'ordre et les conditions dans la documentation officielle à jour. Sans accord, annonces non personnalisées, et le jeu reste complet. Un bouton « Confidentialité » rouvre les choix.

**Tests** : uniquement les annonces de test en développement. Identifiants de démonstration interstitielle de Google : Android `ca-app-pub-3940256099942544/1033173712`, iOS `ca-app-pub-3940256099942544/4411468910` (ce second est à confirmer sur la page officielle). La bascule vers les vrais identifiants dépend du mode de construction, sur les deux plateformes, et un test échoue si une version de production contient un identifiant de test. Ne clique jamais une annonce réelle.

**Identifiants** : une application AdMob par jeu et par plateforme, sans réutiliser ceux des autres jeux du dépôt. Limite les catégories d'annonces au public visé (adultes).

## 18. La boutique et les achats intégrés

### Écran, « La foire au pied des remparts »
Onglets **Armes, Armures et blasons, Montures, Engins, Deniers**. Chaque article montre le modèle 3D qu'on fait tourner, un essai, ses caractéristiques comparées à l'actuel, **la manière de l'obtenir en jouant**, et le prix fourni par la boutique (jamais écrit en dur). Bouton « Restaurer les achats » visible. Ni fausse promotion, ni compte à rebours de pression.

### Catalogue (prix indicatifs, à me faire valider)

| Identifiant | Type | Contenu | Prix |
|---|---|---|---|
| `aub_sans_pub` | Permanent | Retire les interstitielles | 3,99 € |
| `aub_pack_retour` | Permanent | Sans publicité, armure du départ, 2 000 deniers | 4,99 € |
| `aub_epee_heritage` | Permanent | Épée des aïeux | 2,99 € |
| `aub_arc_if` | Permanent | Arc d'if | 1,99 € |
| `aub_hache_charpentier` | Permanent | Grande hache | 1,99 € |
| `aub_armure_blanche` | Permanent | Harnois clair | 3,99 € |
| `aub_blasons` | Permanent | Vingt blasons et bannières | 1,99 € |
| `aub_destrier` | Permanent | Destrier | 4,99 € |
| `aub_palefroi` | Permanent | Palefroi rapide | 2,99 € |
| `aub_engin_couillard` | Permanent | Engin à deux contrepoids | 3,99 € |
| `aub_engin_chat` | Permanent | Toit mobile renforcé | 2,99 € |
| `aub_fils_precieux` | Permanent | Fils et bordures de tapisserie | 1,99 € |
| `aub_donjon_decor` | Permanent | Décors du donjon | 2,99 € |
| `aub_deniers_500` | Consommable | 500 deniers | 0,99 € |
| `aub_deniers_3000` | Consommable | 3 000 deniers | 4,99 € |
| `aub_deniers_7000` | Consommable | 7 000 deniers | 9,99 € |
| `aub_deniers_16000` | Consommable | 16 000 deniers | 19,99 € |

Sur l'App Store, un identifiant de produit est unique pour tout le compte développeur : garde le préfixe.

Un achat sert dans l'histoire, en rejouant et dans les missions qui n'imposent pas d'équipement. Les défis classés l'ignorent.

### Fiabilité des achats
- Ne livre qu'un achat **confirmé**. Un paiement en attente affiche « en attente » et se livre plus tard.
- Au démarrage et à la reprise : traite les transactions non terminées et écoute les mises à jour (paiement différé, demande à un parent, code promotionnel).
- Jamais de double crédit : journal des transactions déjà livrées.
- Google rembourse un achat non accusé de réception sous trois jours : vérifie par un essai que l'extension le fait, pour les permanents comme pour les consommables.
- Restauration des permanents ; les deniers achetés n'expirent jamais.
- Remboursement ou révocation : retire le droit à la prochaine vérification.
- Sans serveur, la validation se fait sur l'appareil et se contourne. Propose-moi une validation côté serveur avant tout succès commercial, sans la mettre en place d'office.
- Si la boutique est injoignable : écran lisible, aucun bouton mort.

## 19. Âge, confidentialité et règles des boutiques

- **Public visé : les adultes. J'accepte la classification 18+.** Des combats réalistes et fréquents entre humains relèvent chez Apple de la « violence réaliste fréquente ». Réponds honnêtement au questionnaire et déclare un public adulte sur les deux boutiques. La règle 2 reste entière : le 18+ ne change pas ce qu'Apple 1.1.2 refuse.
- **À vérifier à J0** : ce qu'une note 18+ entraîne selon les pays (contrôle de l'âge, disponibilité), et la note que donne le questionnaire de Google Play, qui est distinct.
- **Apple 1.1.2** refuse les représentations réalistes de personnes tuées, mutilées, torturées ou maltraitées, et les contenus qui encouragent la violence. D'où la règle 2.
- **Apple 4.1** refuse les applications qui copient les autres. La fiche de la boutique ne cite aucun film.
- **Google Play** : ses règles sur la violence n'ont pas été consultées. Lis-les à J0.
- La publicité, les services de jeu et les achats changent ce qu'il faut déclarer : étiquettes Apple, manifeste de confidentialité, formulaire « Sécurité des données » de Google, politique publiée et liée dans le jeu, qui doit mentionner les interstitielles. Rédige les brouillons ; je valide et je dépose.
- Limite les catégories d'annonces à la classification obtenue.

## 20. Direction artistique : hyper réalisme

**Palette** : gris et ocre de la pierre, vert sombre, rouge et azur des blasons, or de l'aube, gris d'acier. La tapisserie a ses propres teintes de laine.

### La pierre et la boue
Appareil de maçonnerie varié, mousses, coulures, reprises, traces d'anciens incendies. Sol labouré par les armées, flaques, ornières. L'usure est placée par la logique : au pied des murs, aux angles des portes, sous les gargouilles.

### Les hommes
Mailles, gambisons, cuir, fer terni ; équipement dépareillé après dix ans de guerre. Silhouettes et démarches variées ; personne ne marche au même pas sauf sur ordre.

### Le ciel et le feu
Saisons franches, pluie qui ruisselle sur les casques, brouillard du matin, fumées, torches, feux de camp qui dessinent le siège de nuit.

### La tapisserie
Laine, relief du point, fils qui se tirent et se défont. C'est la signature visuelle : elle doit donner envie d'être touchée.

### Techniques par palier

| Technique | Bas | Moyen | Haut |
|---|---|---|---|
| PBR en espace linéaire, rendu HDR, tons AgX ou ACES | oui | oui | oui |
| Éclairage précalculé du décor intact | oui | oui | oui |
| Soldats visibles | 60 | 140 | 250 |
| Ombres dynamiques | taches | 1 à 2 cascades | 3 cascades |
| Débris d'effondrement | peu | oui | dense |
| Fumée et poussière | plans | oui | oui, plus fines |
| Bannières et capes simulées | animées | proches | proches et moyennes |

## 21. Références et plans cibles

Avant de modéliser, constitue la planche dans `refs/` : une image de concept par plan (que je valide), des photos libres de droits de châteaux, de maçonneries, de machines de siège reconstituées et de tapisseries anciennes, et mes références. Aucune image tirée d'un film.

| Plan | Mission | Ce que l'image montre |
|---|---|---|
| A « Le fil » | 1.1 | La broderie qui devient le Cerf |
| B « La porte » | 1.1 | La herse qui monte, les torches, l'armée dehors |
| C « La chute » | 1.1 | La tour qui s'affaisse dans l'aube |
| D « Le donjon » | 1.3 | Ysabeau au métier, la fenêtre pleine de feux de camp |
| E « Le troupeau » | 2.2 | La herse du Borgne, les bêtes, des mains agrippées à la laine |
| F « Le détroit » | 4.2 | La nef entre le tourbillon et la forteresse |
| G « La sape » | 4.5 | La galerie, les étais, une lampe et un bassin d'eau qui tremble |
| H « L'Île Claire » | 5.1 | La paix parfaite, et une nef au loin |
| I « Le Grand Arc » | 6.3 | La grande salle retient son souffle |
| J « La toile » | 6.5 | La tapisserie achevée tendue entre les tours |

Compare capture et plan cible côte à côte, nomme les trois écarts les plus visibles et corrige-les dans cet ordre. Le plan C est la promesse du jeu : ne passe pas J3 sans lui.

## 22. Son et musique

- L'acier : un son distinct pour parade, garde brisée, casque.
- Les engins : bois qui grince, corde qui claque, silence du vol, impact.
- La pierre prévient avant de tomber : craquements, filets de poussière.
- Foules situées : ordres criés, pas dans la boue, chevaux, cloches d'alarme.
- Ysabeau : le battant du métier à tisser rythme ses scènes.
- Musique **originale** : vièle, luth, tambours, chœur sans paroles réelles ; un thème pour le retour, qui se complète à chaque chant.
- Format AAC (`.m4a`), volumes séparés, sous-titres toujours disponibles.

## 23. Commandes, interface, accessibilité

| Moment | Pouce gauche | Droite |
|---|---|---|
| Combat | Manette flottante, garde | Frapper, parer, verrouiller |
| Arc et engins | Viser | Bander ou régler, lâcher |
| Commandement | Déplacer la vue | Choisir une escouade, tracer un ordre, pause |
| Donjon | Déplacer la vue | Toucher, affecter, tisser |

- Manette Bluetooth, mode gaucher, boutons déplaçables, zones de 48 points au moins, plusieurs doigts simultanés.
- **Écrans** : titre, tapisserie, carte du voyage, donjon, armurerie, chronique, classements, foire, réglages (dont confidentialité et restauration des achats).
- Accessibilité : difficulté de combat réglable, parade élargie, visée assistée, pause tactique toujours disponible, secousses réduites, alertes sonores doublées à l'écran, blasons reconnaissables sans la couleur, taille des textes, passage d'un combat après trois échecs.
- Français et anglais dès le départ.

## 24. Architecture technique

### Dépôt
Le dépôt contient d'autres jeux Capacitor, avec publicité et achats déjà en place. Lis leur code et leurs README pour reprendre ce qui marche. Ce jeu vit dans `aubefer/`, avec ses projets `android/` et `ios/`. Ne modifie pas les autres et n'utilise ni leurs identifiants publicitaires ni leurs identifiants de produit.

### Pile
- TypeScript strict, Vite, Vitest.
- `three` en version figée (r188 au 26 décembre 2026 ; vérifie).
- Rapier (`@dimforge/rapier3d-compat`, 0.21.0 à la même date) pour le héros et les débris visuels.
- Simulation à pas fixe de 60 Hz, interpolée à l'affichage.
- glTF avec compression meshopt, textures KTX2.
- Capacitor : **demande-moi la version à J0.** La 9 exige iOS 16, Android `minSdk` 26 et `targetSdk` 37, Node 24 et Xcode 27. La 8, celle des autres jeux, accepte Node 22 et Xcode 26.
- Extensions à vérifier dans leur version actuelle : `@capacitor-community/admob`, `@capgo/native-purchases`, `@capacitor/preferences`.

### Les trois risques techniques, à traiter en premier
1. **Les foules de soldats** : animation instanciée (textures d'animation), niveaux de détail, chemins par champs de flux, combats lointains simplifiés.
2. **La destruction** : forteresses découpées en blocs sans multiplier les appels de dessin, mémoire libérée.
3. **Deux jeux en un** : le héros et le commandement partagent les mêmes unités et les mêmes règles.

### Moteur de rendu : à trancher à J2 par la mesure
La documentation de la r188 qualifie `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux ne partagent ni matériaux ni post-traitement. Construis la même muraille avec cent soldats dans les deux, mesure sur un iPhone et un Android réels, consigne la décision. À égalité, choisis `WebGLRenderer`.

### Pièges des WebViews
- Un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo de mémoire graphique, sans appeler `onDeviceLost`. Charge une forteresse à la fois, libère ce que tu quittes, prévois un chien de garde.
- Une publicité ou un écran d'achat met l'application en arrière-plan : sauvegarde avant, et survis à un rechargement de la WebView.
- Sur Android, gère `onRenderProcessGone`.
- Vise 60 images par seconde ; ne promets pas 120.

### Organisation proposée
```
aubefer/src/
  core/        boucle, temps, entrées, événements, sauvegarde, fusion
  siege/       blocs, appuis, balistique, feu, sape (pur)
  army/        escouades, chemins, moral (pur)
  combat/      garde, posture, arc, cheval
  castle/      vivres, nuits, Prétendants, pigeons
  tapestry/    motifs, broderie, détricotage
  render/      moteur, matériaux, foules, qualité
  actors/  missions/  ruse/
  services/    interfaces jeu, pub, boutique, consentement
    native/    implémentations Android et iOS
    fake/      simulation pour le navigateur et les tests
  content/  ui/  audio/  i18n/
```

Le jeu ne parle aux services que par leurs interfaces. Aucune allocation dans la boucle.

## 25. Budgets de performance

| | Bas | Moyen | Haut |
|---|---|---|---|
| Images par seconde | 30 stables | 30 à 60 | 60 |
| Ratio de pixels | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 180 | 300 | 400 |
| Triangles visibles | 300 000 | 600 000 | 1 000 000 |
| Mémoire graphique | 150 Mo | 230 Mo | 350 Mo |
| Calcul d'un effondrement, sans bloquer | 16 ms | 10 ms | 8 ms |

Points de départ à corriger par la mesure. Le palier moyen inclut l'iPhone 13. Les budgets tiennent avec les extensions de publicité, de boutique et de jeu chargées. Menu en moins de 5 s, forteresse prête en moins de 10 s, 30 minutes sans hausse continue de la mémoire ni chauffe excessive.

## 26. Ce que moi seul peux faire

Prépare-moi une liste pas à pas, sans me demander de mot de passe :
1. Créer l'application dans la Play Console et dans App Store Connect, avec l'identifiant choisi.
2. Signer l'accord des applications payantes chez Apple, et créer le profil de paiement chez Google.
3. Activer Play Jeux (avec les sauvegardes), Game Center et iCloud, puis créer les classements et les succès (fournis-moi le tableau des identifiants, noms et icônes).
4. Créer les 17 produits (fournis le tableau prêt à recopier).
5. Créer l'application AdMob de chaque plateforme et le bloc interstitiel, et configurer le message de consentement.
6. Créer les comptes de test.

Tant que ce n'est pas fait, le jeu fonctionne avec des **services simulés** qui répondent comme les vrais, y compris en échec.

## 27. Chaîne des assets

| Asset | Triangles (proche / moyen / loin) | Textures |
|---|---|---|
| Héros | 30 000 / 10 000 / 2 000 | 2 048 px, 70 os au plus |
| Personnage principal | 20 000 / 8 000 / 1 500 | 2 048 px |
| Soldat de foule | 4 000 / 1 500 / imposteur | Atlas commun |
| Cheval | 12 000 / 4 000 / 800 | 1 024 px |
| Module de forteresse | 2 000 / 600 / 100 | Atlas par château |
| Engin de siège | 20 000 / 7 000 / 1 200 | 2 048 px |

Chaîne : image de concept, modèle Blender construit par script, revue de silhouette, export GLB, contrôle automatique des budgets. Sources CC0, CC-BY avec crédit, créations maison. Les **forteresses modulaires** servent à tout : fais-les d'abord et bien. Les **personnages animés** sont le poste le plus coûteux. Moins de 1 Go installé ; au-delà, chants téléchargeables.

## 28. Joue à ton propre jeu, puis recommence

### Les prises à prévoir dès J1
- Interface `window.__AUBEFER__` en développement : état (position, mission, escouades, posture, murs, moral), compteurs (temps d'image, temps de siège, appels, triangles, soldats), commandes (se téléporter, placer une armée, tirer un engin, retirer un bloc, avancer de N pas, capturer, forcer une réponse de service).
- Scènes nommées : `cerf`, `porte`, `chute`, `donjon`, `troupeau`, `detroit`, `sape`, `arc`, `tapisserie`, `resultats`, `foire`, `classements`.
- Graine fixe et rejeu d'une suite d'ordres.
- Un adversaire automatique pour éprouver chaque forteresse.

### La boucle
1. Joue avec les vraies commandes, pas seulement depuis une scène préparée.
2. Compose une planche-contact de 12 vues en une image.
3. Enregistre une courte vidéo avec le son ; regarde-la, ou extrais des images.
4. Compare au plan cible.
5. Nomme les trois défauts les plus graves.
6. Corrige, rejoue avec la même graine, compare.
7. Recommence tant qu'il reste du budget.

### Invariants testés automatiquement
- Aucun bloc ne tient sans appui ; même graine et mêmes ordres donnent le même effondrement.
- Chaque forteresse est prenable, et chaque donjon défendable, par au moins deux voies.
- Aucun soldat ni héros ne reste coincé dans des débris.
- Aucun civil ne peut être blessé.
- Aucune perte d'un personnage essentiel ne bloque la campagne.
- Aucune publicité hors d'un passage de mission, ni pour un joueur « Sans publicité ».
- Un achat rejoué deux fois ne crédite qu'une fois ; un achat en attente ne livre rien.
- Deux sauvegardes divergentes fusionnent sans perte ni duplication de deniers.
- Un défi classé donne la même armée à tous.
- Sans réseau, sans compte, consentement refusé : on peut finir la mission 1.1.

### Quand je signale un défaut
Je donne une capture, ce que je faisais et la direction du regard. Enregistre ce point de vue, reproduis, corrige, puis ajoute un test.

## 29. Sous-agents

| Rôle | Périmètre | Livrable |
|---|---|---|
| Direction (toi) | Architecture, intégration, arbitrages, revue visuelle | Jalon jouable |
| Siège | Blocs, balistique, sape, feu | Module testé et mesuré |
| Combat | Épée, arc, cheval | Sensation |
| Armée | Escouades, chemins, moral, foules | Batailles lisibles |
| Monde | Forteresses, terrains, lumière | Lieu mesuré |
| Êtres | Personnages, chevaux, animations | Modèles et licences |
| Récit | Missions, tapisserie, quêtes | Données validées |
| Services | Jeu, pub, boutique, sauvegarde | Interfaces, simulations, tests |
| Son | Acier, pierre, musique, voix | Fichiers et mixage |
| Testeur | Joue, capture, signale ; ne corrige pas | Défauts classés |

Chaque sous-agent reçoit son budget, son plan cible, son dossier et ses formats. Vérifie toi-même avant d'intégrer.

## 30. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, risques, plan de Sarrance, récit de la mission 1.1, images de concept, effets du 18+ | J'ai validé le plan et les images |
| J1 L'épée et l'arc | Le héros face à trois adversaires | Se battre 5 minutes est un plaisir sur un vrai téléphone |
| J2 L'image | Plans B et D atteints, choix du moteur | Les captures convainquent, budgets tenus |
| J3 Le siège vivant | Blocs, trébuchet, sape, une tour | Abattre une tour est satisfaisant et compréhensible |
| J4 Commander | Quatre escouades et le moral | Un assaut se mène au doigt sans confusion |
| J5 Tranche verticale | Mission 1.1 complète | Jouable de bout en bout sur Android et iOS |
| J6 Services | Connexion, sauvegarde, classements, publicité, boutique | Tous les parcours passent avec les comptes de test sur les deux plateformes |
| J7 Chant I | Missions 1.2 à 1.5, le donjon | Chant fini et noté |
| J8 Contenu | Chants II à VI, un par livraison | Chaque mission finissable |
| J9 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J10 Publication | Icônes, fiches, déclarations | Versions de test internes livrées |

Arrête-toi à la fin de chaque jalon jusqu'à J6 inclus. Les interfaces de services (section 24) existent dès J1 en version simulée.

**Si le périmètre ne tient pas**, coupe dans cet ordre, avec mon accord : quêtes secondaires, cheval, nombre de soldats, missions par chant, puis chants (le voyage peut perdre des haltes, jamais le retour). Ne sacrifie jamais le siège vivant, les deux bannières, la tapisserie ni la fiabilité des achats.

## 31. Publication

- iOS : Xcode 26 et SDK iOS 26 au minimum.
- Android : API 36 au minimum, pages mémoire de 16 Ko (exigées pour les mises à jour à partir du 1er février 2027). Vérifie la version de la bibliothèque de facturation exigée par la Play Console.
- Gros contenus : « Background Assets » chez Apple, et non les « On-Demand Resources », dépréciées.
- La fiche de la boutique et la publicité du jeu ne citent aucune autre œuvre.
- Ne publie ni n'envoie rien sans mon accord.

## 32. Façon de travailler

- Lis d'abord le dépôt et ses conventions.
- Tiens `PROGRESS.md`, `DECISIONS.md` et `ASSETS.md`. Un commit par étape cohérente.
- Vérifie la documentation à jour des bibliothèques au lieu de te fier à ta mémoire.
- Avance seul sur les choix réversibles. Demande-moi pour : titre, identifiant, version de Capacitor, prix, dépense, publication.
- Ne me demande jamais de mot de passe et n'écris aucun secret dans le dépôt.
- À chaque fin de jalon : ce qui marche, les captures, les chiffres, ce qui n'est pas vérifié, la suite.

## Ta première tâche

Ne code pas encore.
1. Lis le dépôt, ses jeux existants et mes références.
2. Raconte-moi la mission 1.1 telle que le joueur la voit, l'entend et la joue, instant par instant.
3. Dessine le plan de Sarrance (les trois enceintes) et celui d'Aubefer.
4. Décris ta simulation du siège : blocs, appuis, balistique, façon de la tester.
5. Produis les images de concept des plans A, C et D, ou décris-les précisément si tu n'as pas de générateur d'images.
6. Rends le plan de J1 à J6, les risques classés, les effets du 18+, l'arborescence et les questions dont la réponse change le plan.
