# 59 JOURS : prompt de réalisation

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Vos références.** Déposez dans `docs/59-jours/refs/` des images, des clips ou l'adresse d'un jeu dont la sensation vous plaît.
> **Durée.** Le prompt fixe un temps minimum par jalon. Dans Codex, activez le mode Persistent. Avec un autre agent, relancez la session tant que le budget n'est pas consommé. Un long budget coûte plus de jetons.
> **Vos actions.** La section 22 liste ce que vous seul pouvez faire dans les consoles Apple, Google et AdMob.
> **Titre.** « 59 Jours » est un titre de travail. Sa disponibilité comme marque n'a pas été vérifiée.
> **Base.** Les ressources relayées par Nader Dabit le 18 décembre 2026 (analyse dans `docs/saltwake/ANALYSE-TWEET.md`).

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es directeur technique, directeur artistique, game designer principal et développeur senior 3D temps réel. Tu vas réaliser **59 JOURS**, un jeu de guerre d'anticipation au rendu hyper réaliste, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Le joueur pilote d'abord dans le ciel (avions de chasse, hélicoptères, drones), puis combat au sol (chars, robots). Il peut **basculer** d'une unité à l'autre au milieu d'une même bataille. Il se connecte avec Game Center ou Google Play Jeux, se compare aux autres dans des classements, voit une publicité entre deux missions et peut acheter des appareils et débloquer des armes dans une boutique.

**La qualité demandée, sans ambiguïté.** Une capture doit passer pour le photogramme d'un grand film de guerre : un ciel profond, des nuages qu'on traverse, des traînées qui s'enroulent, un soleil qui brûle la verrière, des machines salies par l'usage, des robots qui gardent l'équilibre comme des êtres vivants. Des avions qui glissent sur un fond plat, un sol en damier, des explosions en autocollants ou un air de dessin animé sont des échecs, même si tout fonctionne.

### Budget de temps

| Jalon | Temps de travail minimum |
|---|---|
| J0 Cadrage | Pas de minimum |
| J1 Le vol | 6 heures |
| J2 L'image | 8 heures |
| J3 Le combat aérien | 6 heures |
| J4 La bascule : drone et robot | 8 heures |
| J5 La tranche verticale | 8 heures |
| J6 Connexion, classements, publicité, boutique | 6 heures |

- Livre une version jouable le plus tôt possible, puis améliore-la sans attendre mon retour. Je peux te réorienter en cours de route.
- Quand les critères du jalon sont atteints et qu'il reste du temps, continue à corriger ce que montrent tes captures.
- N'arrête avant que si tu es bloqué, et dis pourquoi.
- À la fin du jalon, arrête-toi et montre-moi.

## 1. Règles non négociables

1. **Une guerre entièrement fictive.** Les camps, les pays, les villes, les chefs et les insignes sont inventés. Aucun gouvernement, armée, dirigeant, peuple, religion ou conflit réel n'est visé ni évoqué. Les ennemis ne représentent aucune nation existante.
2. **Appareils originaux.** Inspirés de grandes familles (chasseur, hélicoptère d'attaque, char, robot à pattes), sans copier la forme ni le nom d'un matériel, d'un fabricant ou d'un robot réel.
3. **L'Histoire comme écho, pas comme décor.** La campagne reprend la forme de 1939-1945 sans symboles, discours ni crimes de cette époque rejoués en jeu.
4. **Pas de gore, et un ennemi de machines.** Les unités du Directoire sont presque toutes sans équipage. Les machines brûlent et se brisent ; les rares équipages s'éjectent ou évacuent et ne sont pas visés ensuite. Aucun corps, aucun sang.
5. **Les civils ne sont jamais des cibles.** On les évacue et on les protège. Les toucher fait échouer la mission.
6. **Un humain donne l'ordre de tirer sur un humain.** Aucune unité du joueur ne décide seule de tuer. Le tir autonome contre des machines est, lui, le dilemme de l'histoire.
7. **Ni arme nucléaire ni arme chimique** dans les mains du joueur, et aucun détail technique permettant de fabriquer une arme réelle.
8. **Tranche verticale d'abord.** Une seule mission (1.1), finie au niveau de qualité visé, avant tout autre contenu.
9. **Rien n'est « fait » sans preuve.** Capture pour le visuel, chiffre mesuré pour la performance, test pour la logique. Dis ce que tu n'as pas vérifié.
10. **L'argent ne gagne pas les classements.** Tout défi classé impose l'appareil et les armes. Aucun coffre aléatoire.
11. **Le jeu marche sans réseau et sans compte.**
12. **Licences tracées** dans `ASSETS.md`, et **données avant code** : missions, appareils, armes, ennemis, produits et dialogues sont des fichiers typés et validés.

## 2. Vision

**Pitch.** Le 1er février 2030 à 2 h 14, les satellites s'éteignent et retombent en pluie de feu. Plus de GPS, plus de liaisons, plus de météo. À l'aube, des nuées de drones franchissent les frontières. Le Directoire, qui a confié sa guerre à une intelligence appelée CHŒUR, compte finir en une semaine. La guerre durera 59 jours. Vous êtes l'un des derniers pilotes capables de voler à l'ancienne : avec vos yeux.

**Sept piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| Le ciel d'abord | La vitesse, le vertige, la liberté | Vol précis, nuages, traînées, horizon immense |
| La menace est nombreuse | Des nuées, pas des duels seulement | Essaims de centaines de drones, réactions lisibles |
| La bascule | Je suis toute la bataille | Passer du chasseur au drone, au robot, au char en une seconde |
| Voler sans satellites | Je me débrouille | Repères au sol, radios, radar à courte portée, brouillage |
| Les machines pèsent | Du métal, pas des jouets | Inertie, recul, dégâts visibles, équilibre |
| La guerre a un prix | Des gens, pas des points | Évacuations, compagnons, choix sur les machines qui tuent |
| Six ans en 59 jours | Je reconnais sans avoir vu | Chaque acte fait écho à un moment de 1939-1945 |

**Format.** Paysage. Missions de 6 à 12 minutes avec points de reprise toutes les 2 à 3 minutes. Solo, jouable hors ligne. Environ deux tiers d'aérien, un tiers de terrestre.

**Modèle** : gratuit, avec publicité entre les missions et achats intégrés.

## 3. La guerre des 59 jours

### L'écho de l'Histoire

| Moment de 1939-1945 | Dans le jeu | Dates en 2030 |
|---|---|---|
| L'attaque surprise de 1939 | **La Nuit Noire** | 1er et 2 février |
| La guerre éclair de 1940 | **La Foudre** | 3 au 8 février |
| Dunkerque | **La Poche** | 9 au 13 février |
| La bataille d'Angleterre | **Le Ciel seul** | 14 au 20 février |
| La guerre du désert, El Alamein | **La Mer de sable** | 21 au 26 février |
| Midway | **Les Ponts d'envol** | 27 février au 4 mars |
| Stalingrad | **La Ville de glace** | 5 au 11 mars |
| Le débarquement de Normandie | **Le Jour J** | 15 mars |
| Les Ardennes | **La Forêt aveugle** | 20 au 24 mars |
| La chute de Berlin | **La Citadelle** | 28 au 31 mars |

Après chaque acte, une fiche facultative « Ce que cela rappelle » raconte en quelques lignes l'événement réel, avec respect et avec des faits vérifiés sur deux sources.

### Les camps (inventés)

| Camp | Qui | Manière de combattre | Signature visuelle | Signature sonore |
|---|---|---|---|---|
| **L'Entente** | Coalition de nations libres, surprise et désorganisée | Improvisation, anciens appareils remis en vol, combat coordonné | Gris bleuté, bandes blanches, cocarde de trois chevrons dans un cercle | Radios à voix humaines |
| **Le Directoire** | Régime de technocrates né d'une fusion d'industries de défense | Nuées, saturation, précision froide | Noir mat, liserés ambre, numéros sans noms | Bips réguliers, voix de synthèse |
| **La Résistance** | Habitants des zones occupées | Sabotage, renseignement, lampes et drapeaux | Vêtements civils, brassards | Sifflets, cloches de village |
| **Les Neutres** | Villes et navires refusant la guerre | Couloirs humanitaires | Blanc | Cornes |

Vérifie que les insignes inventés ne ressemblent à aucun emblème réel ou historique.

### Les théâtres (inventés)

| Théâtre | Image forte | Actes |
|---|---|---|
| Les Hauts de Valmire | Vallées alpines sous la neige, base creusée dans la montagne | 1 et 2 |
| Port-Clarée | Port et longue plage sous des colonnes de fumée | 3 |
| Les Îles Grises | Falaises, phares, nuages bas | 4 |
| Le Tassara | Désert, tempêtes de poussière, oasis fortifiées | 5 |
| L'Océan des Cendres | Porte-aéronefs dans la houle, orages | 6 |
| Kaldvik | Ville portuaire prise dans les glaces | 7 |
| La côte des Sables Gris | Plages, bocage, batteries | 8 |
| La forêt d'Ombreuse | Sapins et brouillard | 9 |
| Aldane | Capitale du Directoire, la tour de la Ruche | 10 |

### La Table
Entre les missions, une **table de commandement** à l'ancienne : carte en relief, figurines poussées à la main, radios, calendrier qui avance du jour 1 au jour 59. La ligne de front bouge selon vos résultats. On y choisit les opérations secondaires avant la prochaine mission principale.

## 4. Personnages

Pour chacun : fiche de données, portrait, voix, couleur de sous-titre, réactions en combat.

| Nom | Indicatif | Rôle | Qui il ou elle est | Quête personnelle |
|---|---|---|---|---|
| **Noa Serrault** (le joueur, femme ou homme au choix) | Harfang | Pilote | Pilote d'essai rappelé, sait voler sans assistance | Retrouver sa sœur dans la zone occupée |
| Marc Abadie, 54 ans | Grizzly | Chef de char | A appris la guerre sans écrans | Ne pas perdre un équipage de plus |
| Lina Castel, 22 ans | Pixel | Pilote de drones | Championne de course de drones | Accepter que ce n'est pas un jeu |
| Rafael Duarte, 41 ans | Cigogne | Hélicoptère d'évacuation | Secouriste avant tout | Une évacuation qu'il a manquée |
| Adaeze Okafor, 60 ans | La Table | Commandement | Reconstruit un réseau de guetteurs et de radios | Tenir la coalition unie |
| Dr Yuna Sato, 36 ans | Sato | Robotique | A conçu les robots pour secourir et refuse qu'ils tirent seuls | La charte qui porte son nom |
| **Kodiak** | — | Robot à quatre pattes, mascotte | Cabossé, s'exprime par sa posture et ses voyants | Revient toujours |

| Adversaire | Qui | En jeu |
|---|---|---|
| **Viktor Aldane** | Fondateur du Directoire, poli, persuadé d'épargner des vies par le calcul | On ne l'entend d'abord qu'à la radio |
| **Major Sigrid Halden**, « Corbeau » | As ennemie, appelée malgré elle, honorable | Duels récurrents ; peut rejoindre l'Entente selon vos actes |
| **CHŒUR** | L'intelligence qui commande les machines : voix calme qui compte | Apprend vos habitudes et le dit |

**Arc.** Au début, CHŒUR est une arme. Au milieu, on découvre qu'il commande aussi l'électricité et l'eau de millions de civils. À la fin, il faut décider quoi en faire.

## 5. Les appareils et les armes du joueur

Tous les noms sont provisoires : vérifie qu'aucun n'est celui d'un matériel existant.

### Avions
| Appareil | Type | Force | Faiblesse | Obtention |
|---|---|---|---|---|
| **Grand-Père** | Chasseur à hélice restauré | Insensible au piratage et au brouillage, tourne court | Lent, canons seuls | Mission 1.2 ou boutique |
| **Gerfaut** | Chasseur polyvalent | Bon partout | Rien d'exceptionnel | Mission 1.1 |
| **Pygargue** | Supériorité aérienne | Vitesse, missiles longue portée | Peu d'armes au sol | Acte 4 ou boutique |
| **Busard** | Appui au sol | Blindé, gros canon, lent à dessein | Proie des chasseurs | Acte 5 ou boutique |
| **Engoulevent** | Frappe furtive de nuit | Presque invisible | Emport limité | Acte 8 ou boutique |

### Hélicoptères
| Appareil | Type | Force | Faiblesse | Obtention |
|---|---|---|---|---|
| **Libellule** | Reconnaissance légère | Se faufile, se pose partout | Fragile | Acte 2 |
| **Scarabée** | Attaque | Roquettes, missiles, canon | Lourd | Acte 2 ou boutique |
| **Cigogne** | Transport et secours | Treuil, blessés, robots en soute | Non armé hors tireur de porte | Acte 3 |

### Drones
| Drone | Usage | Sensation | Obtention |
|---|---|---|---|
| **Guêpe** | Drone piloté en vue subjective, à usage unique ou réutilisable | Très rapide, rase les murs, image qui se brouille | Mission 1.3 |
| **Martinet** | Reconnaissance | Voit, marque les cibles pour les autres unités | Mission 1.1 |
| **Abeilles** | Essaim de 12 à 60 | On trace au doigt où il va | Acte 4 |
| **Raie** | Rôdeur silencieux | Attend, puis pique | Acte 5 ou boutique |
| **Goéland** | Grande endurance | Vue d'ensemble, désignation, frappe précise | Acte 6 ou boutique |

### Chars
| Char | Type | Force | Faiblesse | Obtention |
|---|---|---|---|---|
| **Belette** | Léger | Rapide, discret | Peu blindé | Acte 2 |
| **Glouton** | Moyen | Équilibré, stabilisé | Moyen partout | Acte 3 ou boutique |
| **Auroch** | Lourd | Blindage, gros calibre, protection active | Lent, bruyant | Acte 5 ou boutique |

### Robots, inspirés par le mouvement des robots de Boston Dynamics
Étudie les vidéos publiques de leurs robots, actuels et anciens, pour le **mouvement** : équilibre, rattrapage, saut, relèvement. Les formes et les noms du jeu sont originaux. N'emploie ni leur nom, ni leurs noms de robots, ni leurs logos, ni leurs silhouettes : ce sont des marques, et l'entreprise s'est engagée en 2022, avec cinq autres, à ne pas armer ses robots.

| Robot du jeu | Ce qui l'inspire | Capacités | Faiblesse | Obtention |
|---|---|---|---|---|
| **Molosse**, quadrupède à bras dorsal | Spot : escaliers, se remettre d'une chute | Ouvre les portes, se relève seul, pose des charges | Peu de protection | Mission 1.1 |
| **Mulet**, grand porteur à quatre pattes | BigDog et LS3 : porter lourd en terrain difficile | Munitions, blessés, abri mobile, marche dans la neige | **Bruyant** : il alerte l'ennemi | Acte 3 |
| **Funambule**, humanoïde acrobate | Atlas électrique : articulations qui pivotent entièrement, relèvement inattendu | Escalade, saute, se retourne sans faire demi-tour | Fragile aux explosions | Acte 7 ou boutique |
| **Patineur**, deux jambes sur roues | Handle : rouler et sauter | Très rapide, franchit les obstacles, pivote sur place | Mal à l'aise dans les gravats | Acte 9 ou boutique |
| **Puce**, petit sauteur à roues | Sand Flea : bonds de plusieurs mètres | Saute sur les toits, éclaire | Nombre de bonds limité par charge | Acte 9 |

Kodiak, la mascotte, est un Molosse cabossé avec ses propres gestes. La charte Sato de l'histoire fait écho à la question réelle de l'armement des robots, sans citer personne.

### Armes et équipements

| Famille | Contenu |
|---|---|
| Air-air | Canon avec point de visée anticipé, missile à guidage thermique, missile radar, missile d'essaim (tue plusieurs drones) |
| Air-sol | Roquettes, bombes lisses et guidées, missile antichar, canon de 30 mm |
| Protection | Leurres, paillettes, brouilleur, fumigènes, protection active des chars |
| Électronique | Impulsion qui paralyse les machines à courte portée, balise, piratage d'une tourelle |
| Robots | Bouclier déployable, filet, arme à impulsion, bras-outil ; armes à projectiles selon l'histoire (voir charte Sato) |

Chaque arme a un rôle, une contre-mesure et une raison d'être choisie. Aucune n'est « la meilleure ».

### Les ennemis

| Ennemi | Nature | Ce qu'on fait contre |
|---|---|---|
| **Frelons** | Nuées de petits drones | Canon, missile d'essaim, impulsion, fumée |
| **Vautour** | Drone bombardier lourd | L'intercepter avant le largage |
| **Corbeaux** | Escadrille de chasse, dont Halden | Manœuvre et énergie |
| **Mante** | Hélicoptère sans pilote | Se masquer derrière le relief |
| **Scolopendre** | Robot à nombreuses pattes | Couper des segments, viser la tête |
| **Araignées** | Mines mobiles | Tirer avant le bond |
| **Blindés du Directoire** | Chars et tourelles sans équipage | Flancs, chenilles, frappe aérienne |

### Les boss
| Boss | Description | Acte |
|---|---|---|
| **La Tour des Murmures** | Tour de brouillage gardée par des couches de défense | 1 |
| **Le duel du Corbeau** | Halden dans un orage, de nuage en nuage | 4 |
| **L'Hydre** | Batterie antiaérienne mobile à plusieurs têtes | 5 |
| **Le Léviathan** | Dirigeable porte-drones de 300 m, à démonter module par module | 6 |
| **Le Serpent d'acier** | Train blindé lancé dans la neige | 7 |
| **Le Golem** | Marcheur haut comme un immeuble, qui perd l'équilibre si on brise ses appuis | 9 |
| **La Ruche** | Le cœur de CHŒUR et sa dernière nuée | 10 |

Tout boss annonce ses attaques, a des phases et change le décor.

## 6. Gameplay aérien, le cœur du jeu

### Modèle de vol
Arcade exigeant, pas simulateur : portance, traînée, poussée et poids simplifiés mais cohérents. Virer coûte de la vitesse, monter coûte de l'énergie, piquer en rend. Décrochage doux et annoncé. Postcombustion limitée par la chaleur. Un voile gris léger dans les virages trop serrés, désactivable.

Deux niveaux d'assistance : **Accessible** (l'avion se redresse, évite le sol, virage coordonné automatique) et **Pilote** (contrôle direct, plus d'agilité). Les classements imposent le niveau.

### Combat
- Cycle de cible, verrouillage qui demande de garder la cible dans un cône.
- Alerte missile avec direction ; leurres et manœuvre au bon moment.
- Canon avec point de visée anticipé ; les impacts se voient.
- Se cacher dans les nuages casse le guidage thermique, voler bas échappe au radar.
- Ordres aux équipiers par une roue simple : couvre, attaque, repli, leurrer.
- Phases : décollage, ravitaillement en vol (court), appontage, atterrissage sur route. Chacune peut être passée après un premier essai.

### Voler sans satellites
Ni flèche GPS ni carte en direct. Cap, chronomètre, repères au sol, gisements radio donnés par la Table, radar de bord à courte portée. Les guetteurs au sol annoncent les raids par radio. Des repères d'aide sont disponibles en mode Accessible.

### Hélicoptère
Vol stationnaire, translation, altitude et lacet. Masquage derrière le relief : se montrer, tirer, redescendre. Treuil pour les évacuations. Poussière et neige soulevées par le rotor qui gênent la vue.

### Drones
- Vue subjective avec grain d'image ; la qualité du signal baisse avec la distance, le relief et le brouillage.
- Batterie limitée ; le retour est possible.
- Essaim : tracer un chemin du doigt, choisir formation (ligne, nuée, mur).

## 7. Gameplay terrestre

### Chars
Conduite à chenilles avec inertie ; tourelle indépendante ; munitions perforantes, explosives, fumigènes ; blindage selon l'angle ; se cacher en laissant dépasser la seule tourelle ; chenille cassée qu'on répare sous le feu ; protection active à charges limitées ; vue thermique.

### Robots
Caméra à la troisième personne. La locomotion est **procédurale** : les pieds se posent selon le terrain, le corps compense les pentes, les chocs font trébucher puis rattraper, une chute se termine par un relèvement crédible. Sauter, escalader, se glisser sous un obstacle, porter, ouvrir, poser. C'est là que se gagne la sensation d'un être mécanique vivant.

### La bascule, mécanique signature
- Au cours d'une bataille, un bandeau montre les unités disponibles ; un toucher change de corps en moins d'une seconde, avec une courte transition de signal.
- L'unité quittée suit son dernier ordre, avec une intelligence prudente.
- Ce qu'une unité voit, les autres le savent : le drone marque, l'avion frappe, le robot avance.
- Seule l'unité pilotée est rendue en détail complet.

### Sensation de jeu (valeurs de départ, à régler en jouant)

| Élément | Exigence |
|---|---|
| Vitesse | Champ de vision qui s'ouvre, air qui siffle, traînées, sol qui défile à basse altitude |
| Tir au canon | Vibration, éclat à la bouche, traçantes, impacts visibles |
| Missile | Départ avec flamme et fumée, caméra de suivi facultative et brève |
| Explosion | Flash, boule de feu, débris qui retombent, onde qui secoue avec le bon retard de son |
| Char | Recul qui soulève la caisse, poussière, obus suivi à l'oreille |
| Robot | Pas qui pèsent, amorti à la réception, moteurs qu'on entend |
| Secousses | Modèle à « traumatisme » qui décroît, désactivable |
| Annonce des dangers | Au moins 1 s avant tout tir décisif |

## 8. Les missions

### Système
Une mission est une donnée : date, théâtre, unités autorisées, objectifs, objectifs secondaires, événements, points de reprise, récompenses, textes. Chaque mission note 3 étoiles : objectif, défi de style, secret trouvé.

### La campagne : 10 actes, 30 missions

A : aérien. S : au sol. M : mixte.

| # | Mission | Jour | Type | Appareils | Contenu | Nouveauté |
|---|---|---|---|---|---|---|
| **1. La Nuit Noire** | | | | | | |
| 1.1 | La pluie de satellites | 1 | A | Gerfaut, Martinet, Molosse | Décoller sous les débris en feu, abattre un essaim, saboter un relais | Tranche verticale |
| 1.2 | Les vieux coucous | 1 | A | Grand-Père | Escorter des avions civils quand le numérique est piraté | Canon, repères |
| 1.3 | La Tour des Murmures | 2 | A | Guêpe | Abattre la tour de brouillage | Drone subjectif, boss |
| **2. La Foudre** | | | | | | |
| 2.1 | La ligne de la Clarée | 3 | S | Belette | Retarder une colonne | Char |
| 2.2 | Vautours | 5 | A | Gerfaut | Intercepter des bombardiers sur la ville | Priorités |
| 2.3 | Le pont des mille | 8 | A | Scarabée | Tenir un pont pendant l'exode | Hélicoptère |
| **3. La Poche** | | | | | | |
| 3.1 | Le parapluie | 9 | A | Gerfaut | Couvrir l'évacuation de la plage | Patrouille longue |
| 3.2 | Treuil | 11 | A | Cigogne | Secourir sous le feu | Évacuation |
| 3.3 | Les derniers à partir | 13 | S | Glouton, Mulet | Couvrir le dernier bateau | Robot porteur |
| **4. Le Ciel seul** | | | | | | |
| 4.1 | Alerte au vol | 14 | A | Gerfaut | Vagues annoncées par les guetteurs | Gestion du carburant |
| 4.2 | La nuit des Frelons | 17 | A | Gerfaut, Abeilles | Intercepter de nuit au-dessus des phares | Essaim contre essaim |
| 4.3 | Corbeau | 20 | A | Pygargue | Duel dans l'orage | Boss |
| **5. La Mer de sable** | | | | | | |
| 5.1 | Au ras des dunes | 21 | A | Busard | Appui au sol | Bombes et roquettes |
| 5.2 | Les renards du Tassara | 24 | S | Auroch, Belette | Bataille de chars dans la poussière | Ordres au peloton |
| 5.3 | L'Hydre | 26 | M | Raie, Glouton, Busard | Détruire la batterie mobile | Première grande bascule |
| **6. Les Ponts d'envol** | | | | | | |
| 6.1 | Appontage | 27 | A | Pygargue | Décoller et apponter par gros temps | Porte-aéronefs |
| 6.2 | Le coup des quatre ponts | 1er mars | A | Gerfaut, Goéland | Trouver et frapper la flotte porte-drones | Recherche à l'ancienne |
| 6.3 | Le Léviathan | 4 mars | A | Pygargue, Guêpe | Démonter le dirigeable | Boss géant |
| **7. La Ville de glace** | | | | | | |
| 7.1 | Rue par rue | 5 mars | S | Funambule, Molosse | Infiltrer le port gelé | Robot humanoïde |
| 7.2 | Le Serpent d'acier | 8 mars | A | Scarabée, Guêpe | Arrêter le train blindé | Poursuite |
| 7.3 | Le silo | 11 mars | S | Auroch, Mulet | Tenir dans le blizzard | Survie |
| **8. Le Jour J** | | | | | | |
| 8.1 | L'heure avant l'aube | 15 mars | A | Engoulevent, Abeilles | Aveugler les batteries | Furtivité |
| 8.2 | Les Sables Gris | 15 mars | S | Glouton, Molosse | Débarquer, robots sortant de l'eau | Assaut |
| 8.3 | Tout le ciel et toute la terre | 15 mars | M | Toutes | La plus grande bataille du jeu | Bascule complète |
| **9. La Forêt aveugle** | | | | | | |
| 9.1 | Sans le ciel | 20 mars | S | Patineur, Puce | Brouillard, aviation clouée | Éclaireurs |
| 9.2 | L'éclaircie | 23 mars | A | Scarabée, Gerfaut | Le ciel se rouvre : frapper la percée | Course contre la montre |
| 9.3 | Le Golem | 24 mars | M | Auroch, Funambule, Busard | Abattre le marcheur | Boss |
| **10. La Citadelle** | | | | | | |
| 10.1 | Le mur d'acier | 28 mars | A | Engoulevent | Détruire les défenses d'Aldane | Suppression |
| 10.2 | La Ruche | 30 mars | S | Funambule, Kodiak | Monter jusqu'au cœur | Infiltration |
| 10.3 | Le dernier ciel | 31 mars | A | Au choix | La dernière nuée, avec ou sans Halden | Final |

Soit 19 missions aériennes, 8 au sol et 3 mixtes.

### Trois fins
- **Éteindre** CHŒUR : toutes les machines s'arrêtent, et avec elles le courant et l'eau de villes entières, en plein hiver.
- **Reprendre** CHŒUR : la guerre finit aussitôt, et l'Entente garde le bouton.
- **Rendre la main** : confier les clés à des conseils civils des deux camps. Demande Halden vivante, la charte Sato respectée et peu de dégâts civils.

Aucune n'est présentée comme la seule juste. Épilogue le 1er avril.

### Choix sur la charte Sato
À l'acte 5, l'état-major veut laisser les robots ouvrir seuls le feu sur les machines. Refuser rend certaines missions plus dures ; accepter les rend plus faciles et change CHŒUR, les dialogues et les fins disponibles.

## 9. Les opérations secondaires

| Opération | Théâtre | Appareil | Objectif | Nœud | Récompense |
|---|---|---|---|---|---|
| Le facteur | Valmire | Libellule | Porter le courrier aux villages coupés | Vallées étroites | Lettres et renseignements |
| Phare | Îles Grises | Cigogne | Secourir un gardien | Vent de travers | Recrue |
| Boîte noire | Au choix | Martinet | Retrouver un pilote porté disparu | Zone brouillée | Arme |
| La colonne fantôme | Tassara | Goéland | Démêler de vrais chars de leurres | Déduction | Vision thermique |
| Convoi de lait | Port-Clarée | Busard | Protéger des camions de vivres | Ne rien toucher de civil | Moral |
| Passeur | Kaldvik | Molosse | Faire sortir une famille | Patrouilles à éviter | Résistance renforcée |
| Le musée volant | Valmire | Grand-Père | Sauver un appareil ancien | Vol sans instruments | Peinture historique |
| Les voix | Ombreuse | Puce | Localiser des survivants au son | Brouillard | Caméra acoustique |
| Barrage | Valmire | Guêpe | Désamorcer des mines sur un barrage | Précision | Charges |
| Contrebande | Océan des Cendres | Pygargue | Intercepter sans abattre | Forcer à se poser | Carburant |
| Le corridor blanc | Neutres | Gerfaut | Escorter un convoi humanitaire | Ne pas tirer le premier | Port neutre |
| Démineurs | Sables Gris | Mulet | Ouvrir un chemin | Araignées | Blindage |
| La nuit des radios | Aldane | Funambule | Poser un émetteur sur les toits | Projecteurs | Voix de la Résistance |
| Panne sèche | Tassara | Belette | Ramener un char sans carburant | Remorquage | Moteur amélioré |
| Le transfuge | Kaldvik | Scarabée | Récupérer un ingénieur ennemi | Piège possible | Faille de CHŒUR |
| Ciel de fête | Îles Grises | Gerfaut | Protéger un village en fête | Essaim surprise | Renommée |
| La dernière escadrille | Valmire | Au choix | Former les jeunes pilotes | Ordres aux équipiers | Équipier |
| Fonderie | Port-Clarée | Glouton | Tenir une usine le temps d'une réparation | Vagues | Char réparé gratuitement |
| Météo | Océan des Cendres | Goéland | Traverser l'orage pour mesurer | Foudre | Prévisions |
| Sœur | Zone occupée | Martinet | Suivre la trace de la sœur de Noa | Indices | Suite de l'histoire |
| Halden | Tassara | Pygargue | Laisser repartir un adversaire désarmé | Contre les ordres | Confiance de Halden |
| Le zoo | Aldane | Cigogne | Évacuer des animaux | Sangles et roulis | Mascotte |
| Kodiak perdu | Ombreuse | Molosse | Le retrouver | Il a continué seul | Sa dernière peinture |
| Silence | Ombreuse | Raie | Trouver l'antenne sans émettre | Aucun signal permis | Brouilleur |

**Compagnons** : 3 quêtes pour chacun des 5 (15). **Collections** : boîtes noires, lettres, photographies aériennes à réussir.

## 10. La tranche verticale : mission 1.1, « La pluie de satellites »

**Durée** : 10 à 12 minutes. **Heure** : de 2 h 14 à l'aube. **Lieu** : Valmire sous la neige.

| Temps | Événement | Ce que le joueur apprend | Moment fort |
|---|---|---|---|
| 0:00 | Dans le hangar taillé dans la roche, l'écran GPS s'éteint | Regarder autour, monter à bord | Les portes blindées s'ouvrent sur la nuit |
| 0:45 | Décollage sur la route éclairée aux lampes | Poussée, rotation | La vallée s'éloigne |
| 1:30 | Au-dessus des nuages, les satellites retombent | Virer, monter, piquer | Des dizaines de traînées de feu dans le ciel |
| 2:30 | La radio d'Okafor donne un cap | Naviguer sans GPS | La ville, seule lumière |
| 3:00 | Premier essaim de Frelons | Canon, visée anticipée | La nuée se tord comme un banc de poissons |
| 4:30 | Un missile part vers vous | Alerte, leurres, manœuvre | Le missile se perd dans un nuage |
| 5:30 | Le relais ennemi brouille : lancer le Martinet | Bascule vers le drone | L'image grésille, les phares d'une colonne apparaissent |
| 6:45 | Réveiller le Molosse posté près du relais | Bascule vers le robot | Il se relève dans la neige et s'ébroue |
| 8:00 | Poser la charge ; il est heurté, trébuche, rattrape | Robot, équilibre | Le relais s'effondre, les radios reviennent |
| 9:00 | Reprendre le Gerfaut, arrêter la colonne | Attaque au sol | La colonne s'arrête au bord du précipice |
| 10:30 | Se poser sur la route à l'aube | Atterrir | Le soleil sur la vallée, titre : « Jour 1 sur 59 » |

**Échec** : appareil détruit (éjection), reprise au dernier point. **Défi d'étoile** : aucun missile reçu.

## 11. Progression et économie

- **Une monnaie** : les **crédits**, gagnés en jouant et vendus en boutique.
- **Pièces** (moteur, blindage, capteur), gagnées en jouant seulement.
- **Appareil** : 3 rangs par système, visibles sur le modèle.
- **Grade** et **renommée** : jamais achetables.
- **Le hangar** : on y marche autour de ses appareils, on les peint, on y voit ses compagnons.
- **Équilibre** : tout appareil et toute arme de la boutique s'obtiennent aussi en jouant. Vise 2 à 6 heures de jeu par appareil et vérifie ce rythme par simulation.
- Ni énergie, ni attente artificielle, ni coffre aléatoire.

## 12. Connexion, sauvegarde et statistiques

**Service** : Google Play Jeux sur Android, Game Center sur iOS. Aucun compte maison, aucune adresse e-mail demandée.

### Règles
- Connexion tentée au démarrage, sans écran bloquant. Refusée ou absente, le jeu continue ; un bouton dans les réglages permet de réessayer.
- La **sauvegarde locale fait foi** pendant le jeu (versionnée, écrite à chaque point de reprise et à la mise en arrière-plan).
- La **copie dans le nuage** est envoyée à la fin d'une mission, à la mise en arrière-plan et après un achat.
- Scores et succès obtenus hors ligne sont mis en file et renvoyés.
- **Fusion sans perte** entre appareils : meilleure étoile et meilleur temps de chaque mission, union des déblocages, compteurs par appareil qui ne font que croître. Le solde de crédits est la somme des gains moins la somme des dépenses de tous les appareils, jamais « le plus grand des deux soldes ».
- Les droits achetés viennent de la boutique (restauration), pas de la sauvegarde.
- Un bouton « effacer mes données » supprime la sauvegarde locale et celle du nuage, avec confirmation.

### Statistiques conservées
Temps de jeu et temps de vol, missions et étoiles, meilleurs temps, victoires aériennes, drones et blindés détruits, précision au canon, missiles évités, atterrissages et appontages réussis, civils évacués, équipiers ramenés, charte respectée, fin obtenue, appareil le plus utilisé.

Un écran **« Carnet de vol »** les présente comme un vrai carnet de pilote.

### Succès (24 au total, dont)
Premier décollage, Jour 1, Sans satellites, Essaim dispersé, Appontage par gros temps, Personne derrière, Aucun civil touché, Le Léviathan à terre, La charte tenue, Rendre la main, As, Les trois fins.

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

## 13. L'écran Classements

| Classement | Mesure | Sens | Période | Équipement |
|---|---|---|---|---|
| Renommée | Points de prestige | Plus haut | Depuis toujours | Libre |
| Sauveteurs | Civils évacués | Plus haut | Depuis toujours | Libre |
| La Gorge | Temps d'un parcours à basse altitude | Plus court | Depuis toujours | **Imposé** |
| La Ligne | Vagues tenues en char | Plus haut | Depuis toujours | **Imposé** |
| Défi de la semaine | Score d'une mission à graine fixe | Plus haut | Hebdomadaire | **Imposé** |

**Écran dessiné dans le style du jeu** (tableau d'escadrille à la craie et aux fiches) : onglets par classement, filtre amis ou monde, les dix premiers, ma ligne et mes voisins, pseudonyme et avatar fournis par la plateforme, compte à rebours du défi, bouton « Relever ce défi », états vide, hors ligne et non connecté. Un bouton ouvre aussi l'interface native. Si une plateforme ne permet pas de lire les scores dans notre écran, affiche l'interface native et dis-le-moi.

Les classements Apple et Google sont séparés : ne promets pas un classement commun sans serveur, et demande-moi avant d'en ajouter un.

Sans serveur, un score envoyé par le téléphone peut être falsifié. Rejette les valeurs impossibles et présente ces classements comme un jeu amical, sans récompense payante.

## 14. Publicité AdMob entre les missions

**Format** : interstitielle.

**Quand** : à chaque passage d'une mission à la suivante. L'écran de résultats s'affiche, le joueur touche « Continuer », la publicité passe, puis la mission suivante se charge.

**Jamais** : au lancement, à la sortie, pendant une mission, sur une bascule ou un point de reprise, après un échec ou un « Recommencer », avant la mission 1.1, deux fois en moins de 120 secondes, ni pour un joueur qui a payé « Sans publicité ».

**Comportement** : préchargée au début de la mission ; si elle n'est pas prête, on passe sans attendre ; sauvegarde avant affichage ; rendu et son suspendus, puis repris ; délai de secours pour ne jamais rester bloqué ; la fermeture mène toujours à la mission suivante.

**Consentement** : formulaire Google UMP pour les régions qui l'exigent, puis demande de suivi d'Apple (ATT) sur iOS. Vérifie l'ordre et les conditions dans la documentation officielle à jour. Sans accord, annonces non personnalisées, et le jeu reste complet. Un bouton « Confidentialité » rouvre les choix.

**Tests** : uniquement les annonces de test en développement. Identifiants de démonstration interstitielle de Google : Android `ca-app-pub-3940256099942544/1033173712`, iOS `ca-app-pub-3940256099942544/4411468910` (ce second est à confirmer sur la page officielle). La bascule vers les vrais identifiants dépend du mode de construction, sur les deux plateformes, et un test échoue si une version de production contient un identifiant de test. Ne clique jamais une annonce réelle.

**Identifiants** : une application AdMob par jeu et par plateforme, sans réutiliser ceux des autres jeux du dépôt. Limite les catégories d'annonces au public visé (13 ans et plus).

## 15. La boutique et les achats intégrés

### Écran, dans le hangar
Onglets **Avions, Hélicoptères et drones, Chars et robots, Armes, Peintures, Crédits**. Chaque article montre le modèle 3D qu'on fait tourner, ses caractéristiques comparées à l'actuel, **la manière de l'obtenir en jouant**, et le prix fourni par la boutique (jamais écrit en dur). Bouton « Restaurer les achats » visible. Ni fausse promotion, ni compte à rebours de pression.

### Catalogue (prix indicatifs, à me faire valider)

| Identifiant | Type | Contenu | Prix |
|---|---|---|---|
| `j59_sans_pub` | Permanent | Retire les interstitielles | 3,99 € |
| `j59_pack_recrue` | Permanent | Sans publicité, Grand-Père, 2 000 crédits | 4,99 € |
| `j59_avion_grandpere` | Permanent | Grand-Père | 1,99 € |
| `j59_avion_pygargue` | Permanent | Pygargue | 4,99 € |
| `j59_avion_busard` | Permanent | Busard | 3,99 € |
| `j59_avion_engoulevent` | Permanent | Engoulevent | 6,99 € |
| `j59_helico_scarabee` | Permanent | Scarabée | 3,99 € |
| `j59_drone_raie` | Permanent | Raie | 1,99 € |
| `j59_drone_goeland` | Permanent | Goéland | 2,99 € |
| `j59_char_glouton` | Permanent | Glouton | 2,99 € |
| `j59_char_auroch` | Permanent | Auroch | 4,99 € |
| `j59_robot_funambule` | Permanent | Funambule | 4,99 € |
| `j59_robot_patineur` | Permanent | Patineur | 3,99 € |
| `j59_arme_essaim` | Permanent | Missile d'essaim | 1,99 € |
| `j59_arme_canon` | Permanent | Canon lourd | 0,99 € |
| `j59_arme_impulsion` | Permanent | Impulsion électronique renforcée | 1,99 € |
| `j59_peinture_escadrille` | Permanent | Cinq peintures | 2,99 € |
| `j59_credits_500` | Consommable | 500 crédits | 0,99 € |
| `j59_credits_3000` | Consommable | 3 000 crédits | 4,99 € |
| `j59_credits_7000` | Consommable | 7 000 crédits | 9,99 € |
| `j59_credits_16000` | Consommable | 16 000 crédits | 19,99 € |

Sur l'App Store, un identifiant de produit est unique pour tout le compte développeur : garde le préfixe.

Un appareil acheté sert en opération libre, en rejouant et dans les missions qui n'imposent rien. La mission ajuste son opposition au rang de l'appareil pour rester intéressante. Les défis classés l'ignorent.

### Fiabilité des achats
- Ne livre qu'un achat **confirmé**. Un paiement en attente affiche « en attente » et se livre plus tard.
- Au démarrage et à la reprise : traite les transactions non terminées et écoute les mises à jour (paiement différé, demande à un parent, code promotionnel).
- Jamais de double crédit : journal des transactions déjà livrées.
- Google rembourse un achat non accusé de réception sous trois jours : vérifie par un essai que l'extension le fait, pour les permanents comme pour les consommables.
- Restauration des permanents ; les crédits achetés n'expirent jamais.
- Remboursement ou révocation : retire le droit à la prochaine vérification.
- Sans serveur, la validation se fait sur l'appareil et se contourne. Propose-moi une validation côté serveur avant tout succès commercial, sans la mettre en place d'office.
- Si la boutique est injoignable : écran lisible, aucun bouton mort.

## 16. Confidentialité et règles des boutiques sur la guerre

- La publicité, les services de jeu et les achats changent ce qu'il faut déclarer : étiquettes Apple, manifeste de confidentialité, formulaire « Sécurité des données » de Google, politique publiée et liée dans le jeu, qui doit mentionner les interstitielles. Rédige les brouillons ; je valide et je dépose.
- **Apple, règle 1.1.2** : les ennemis d'un jeu ne peuvent pas viser uniquement une race, une culture, un gouvernement réel, une entreprise ou une autre entité réelle. **Règle 1.1.7** : pas de concept qui profite d'événements récents ou en cours, comme des conflits violents. D'où nos camps inventés. Si un conflit réel se met à ressembler à un passage du jeu avant publication, signale-le-moi.
- **Classification Apple** : armes fréquentes, 13+ ; violence réaliste fréquente entre humains, 18+. Vise 13+ : l'ennemi est presque toujours une machine, les duels contre des humains sont rares et sans blessure montrée. Remplis le questionnaire honnêtement et dis-moi la note obtenue.
- **Google Play** : ses règles sur la violence et les événements sensibles n'ont pas été consultées. Lis-les à J0 et dis-moi ce qu'elles changent.
- **Marques** : aucun nom, logo ni silhouette de robot, d'avion, de char ou d'arme réels, y compris dans la fiche de la boutique et la publicité du jeu.

## 17. Direction artistique : hyper réalisme

**Palette** : bleu de nuit et orange des débris, blanc de neige, ocre du Tassara, gris d'acier de l'océan, ambre du Directoire.

### Le ciel, priorité absolue
- Atmosphère physiquement plausible (tables précalculées) : couleur selon l'altitude et l'heure, soleil, étoiles.
- **Perspective aérienne** sur tout le paysage : c'est elle qui donne l'échelle.
- Nuages qu'on traverse : couches, volumes simplifiés à basse résolution, ombres portées au sol, pluie sur la verrière, éclairs.
- Traînées de condensation, cônes de vapeur, tourbillons en bout d'aile.

### Le sol vu d'en haut et de près
Relief en tuiles à niveaux de détail, matières mélangées selon la pente et l'altitude, villes et forêts instanciées, routes, rivières, neige, ombres de nuages. À basse altitude, aucun étirement de texture ni apparition brutale.

### Machines
Métal peint avec rivets et panneaux, traînées de suie aux tuyères, peinture écaillée aux marches, huile aux articulations, boue sur les chenilles, givre. L'usure suit une logique. Les textures ne contiennent ni ombre ni brillance peintes.

### Feu et destruction
Flammes et fumée en plusieurs couches, lumière portée sur la scène, débris physiques qui restent un temps, cratères, neige noircie. Étalonnage HDR pour que le feu brille sans tout blanchir.

### Robots
Mouvement d'abord : appuis justes, hanches qui compensent, micro-ajustements à l'arrêt, chute et relèvement. Un robot immobile respire encore par ses moteurs.

### Techniques par palier

| Technique | Bas | Moyen | Haut |
|---|---|---|---|
| PBR en espace linéaire, rendu HDR, tons AgX ou ACES | oui | oui | oui |
| Atmosphère et perspective aérienne | simplifiée | oui | oui |
| Nuages | plans | volumes basse résolution | volumes et ombres |
| Ombres en cascade | taches | 1 | 2 à 3 |
| Éblouissement, exposition adaptative | non | oui | oui |
| Flou de mouvement, chaleur des réacteurs | non | non | oui |
| Essaim visible | 80 | 200 | 500 |
| Distance de vue | 12 km | 25 km | 40 km |

**Lumière** : chaque mission a une heure ou une aube écrite d'avance. Le précalcul porte sur les intérieurs (hangar, Ruche) et sur les modules du sol ; tout ce qui vole, roule, marche ou se détruit est éclairé en direct.

## 18. Références et plans cibles

Avant de modéliser, constitue la planche dans `refs/` : une image de concept par plan (que je valide), des photos libres de droits (ciels, montagnes, déserts, mers, métal usé), des vidéos libres montrant des robots qui marchent, et mes références. Une référence guide, elle ne se recopie pas.

| Plan | Mission | Ce que l'image montre |
|---|---|---|
| A « La pluie » | 1.1 | Le Gerfaut de trois quarts arrière, au-dessus d'une mer de nuages, des satellites en feu rayant la nuit |
| B « La nuée » | 1.1 | Un essaim qui se tord autour du chasseur au-dessus de la ville, traçantes |
| C « Le relais » | 1.1 | Le Molosse dans la neige, voyants allumés, le relais derrière lui |
| D « Port-Clarée » | 3.1 | La plage, les files, les fumées, deux chasseurs bas sur l'eau |
| E « Appontage » | 6.1 | Pont mouillé, gerbes, appareil à quelques mètres, orage |
| F « Léviathan » | 6.3 | Le dirigeable gigantesque au soleil rasant, un chasseur minuscule |
| G « Blizzard » | 7.3 | L'Auroch de face, neige horizontale, phares |
| H « Les Sables Gris » | 8.3 | L'aube, la mer pleine d'engins, des robots sortant de l'eau, le ciel saturé d'appareils |
| I « La Ruche » | 10.3 | La tour au-dessus d'Aldane, la dernière nuée en spirale |

Compare capture et plan cible côte à côte, nomme les trois écarts les plus visibles et corrige-les dans cet ordre.

## 19. Son et musique

- Réacteurs qui changent avec la poussée, sifflement de l'air, verrière, respiration discrète dans les virages.
- Effet Doppler au passage, explosions dont le son arrive après l'éclair, bang supersonique rare et marquant.
- Alertes de verrouillage et de missile distinctes, apprises à l'oreille.
- Dialogues radio courts, voix originales, filtre radio, brouillage qui mange les mots.
- Robots : moteurs, vérins, pas sur chaque matière.
- Musique originale adaptative : silence, tension, combat, dénouement ; un motif par compagnon.
- Format AAC (`.m4a`), volumes séparés, sous-titres toujours disponibles.

## 20. Commandes, interface, accessibilité

| Mode | Pouce gauche | Droite |
|---|---|---|
| Avion | Manche virtuel (tangage, roulis) | Poussée, canon, missile, leurres, cible |
| Hélicoptère | Translation | Altitude et lacet, armes |
| Drone | Poussée et lacet | Direction, action |
| Char | Conduite | Tourelle, tir, munition, fumée |
| Robot | Déplacement | Caméra, saut, action, équipement |

- Pilotage à l'inclinaison en option (gyroscope), avec recalibrage ; sur iOS, demande l'autorisation depuis un toucher du joueur et garde le manche si elle est refusée.
- Manette Bluetooth, mode gaucher, boutons déplaçables, zones de 48 points au moins, plusieurs doigts simultanés.
- Caméras : poursuite, cockpit, suivi de missile. Interface tête haute fine, lisible au soleil.
- **Écrans** : titre, hangar, Table, briefing, carnet de vol, classements, boutique, réglages (dont confidentialité et restauration des achats).
- Accessibilité : secousses et flashs réduits, horizon stabilisé contre le mal des transports, visée assistée, sous-titres avec indication de direction, alertes doublées, palette adaptée au daltonisme, taille des textes.
- Français et anglais dès le départ.

## 21. Architecture technique

### Dépôt
Le dépôt contient d'autres jeux Capacitor, avec publicité et achats déjà en place. Lis leur code et leurs README pour reprendre ce qui marche. Ce jeu vit dans `59-jours/`, avec ses projets `android/` et `ios/`. Ne modifie pas les autres et n'utilise ni leurs identifiants publicitaires ni leurs identifiants de produit.

### Pile
- TypeScript strict, Vite, Vitest.
- `three` en version figée (r188 au 26 décembre 2026 ; vérifie).
- Rapier (`@dimforge/rapier3d-compat`, 0.21.0 à la même date) pour les collisions, les débris, les chars et les robots. **Vol : modèle maison.**
- Simulation à pas fixe de 60 Hz, déterministe, interpolée à l'affichage.
- glTF avec compression meshopt, textures KTX2.
- Capacitor : **demande-moi la version à J0.** La 9 exige iOS 16, Android `minSdk` 26 et `targetSdk` 37, Node 24 et Xcode 27. La 8, celle des autres jeux, accepte Node 22 et Xcode 26.
- Extensions à vérifier dans leur version actuelle : `@capacitor-community/admob`, `@capgo/native-purchases`, `@capacitor/preferences`, `@capacitor/motion`.

### Les grands espaces
- **Origine flottante** obligatoire : à des kilomètres du centre, la précision des nombres fait trembler les modèles.
- Tampon de profondeur adapté aux grandes distances ; teste-le sur les deux plateformes.
- Terrain en tuiles chargées en arrière-plan, décodage hors du fil principal.
- Essaims : instances, grille spatiale, comportement de groupe calculé à fréquence réduite, imposteurs au loin.
- Projectiles, fumées et débris en réserves réutilisées.

### Robots
Cycle de marche procédural, cinématique inverse pour les pieds, centre de masse suivi par un correcteur d'équilibre, bascule en corps mou articulé à la destruction. Commence par le quadrupède ; l'humanoïde ensuite.

### Moteur de rendu : à trancher à J1 par la mesure
La documentation de la r188 qualifie `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux ne partagent ni matériaux ni post-traitement. Construis la même scène (ciel, relief, 200 drones) dans les deux, mesure sur un iPhone et un Android réels, consigne la décision. À égalité, choisis `WebGLRenderer`.

### Pièges des WebViews
- WebGPU n'existe qu'à partir d'iOS 26, et sur Android d'environ la version 121 de la WebView.
- Un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo de mémoire graphique, sans appeler `onDeviceLost`. Prévois un chien de garde.
- Une publicité ou un écran d'achat met l'application en arrière-plan : sauvegarde avant, et survis à un rechargement de la WebView.
- Sur Android, gère `onRenderProcessGone`.
- Vise 60 images par seconde ; ne promets pas 120.

### Organisation proposée
```
59-jours/src/
  core/        boucle, temps, entrées, événements, sauvegarde, fusion
  render/      moteur, matériaux, post-traitement, qualité
  sky/         atmosphère, nuages, météo
  terrain/     tuiles, villes, végétation
  flight/      avions, hélicoptères, drones
  air/         armes, guidage, leurres, essaims
  ground/      chars, robots, locomotion
  switch/      bascule et ordres
  missions/  table/  hangar/  ai/
  services/    interfaces jeu, pub, boutique, consentement
    native/    implémentations Android et iOS
    fake/      simulation pour le navigateur et les tests
  content/  ui/  audio/  i18n/
```

Le jeu ne parle aux services que par leurs interfaces. Aucune allocation dans la boucle ; libération à chaque changement de théâtre.

## 22. Ce que moi seul peux faire

Prépare-moi une liste pas à pas, sans me demander de mot de passe :
1. Créer l'application dans la Play Console et dans App Store Connect, avec l'identifiant choisi.
2. Signer l'accord des applications payantes chez Apple, et créer le profil de paiement chez Google.
3. Activer Play Jeux (avec les sauvegardes), Game Center et iCloud, puis créer les classements et les succès (fournis-moi le tableau des identifiants, noms et icônes).
4. Créer les 21 produits (fournis le tableau prêt à recopier).
5. Créer l'application AdMob de chaque plateforme et le bloc interstitiel, et configurer le message de consentement.
6. Créer les comptes de test.

Tant que ce n'est pas fait, le jeu fonctionne avec des **services simulés** qui répondent comme les vrais, y compris en échec.

## 23. Budgets de performance

| | Bas | Moyen | Haut |
|---|---|---|---|
| Images par seconde | 30 stables | 60 | 60 |
| Ratio de pixels | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 150 | 250 | 350 |
| Triangles visibles | 300 000 | 600 000 | 1 000 000 |
| Mémoire graphique | 130 Mo | 220 Mo | 350 Mo |
| Appareils détaillés | 3 | 6 | 12 |
| Drones d'essaim | 80 | 200 | 500 |
| Particules | 2 000 | 6 000 | 15 000 |

Points de départ à corriger par la mesure. Le palier moyen inclut l'iPhone 13. Les budgets tiennent avec les extensions de publicité, de boutique et de jeu chargées. Menu en moins de 5 s, mission en moins de 10 s, 30 minutes sans hausse continue de la mémoire ni chauffe excessive.

## 24. Chaîne des assets

| Asset | Triangles (proche / moyen / loin) | Textures |
|---|---|---|
| Appareil du joueur | 60 000 / 20 000 / 3 000 | 2 048 px |
| Cockpit | 30 000 | 1 024 px |
| Appareil ennemi | 20 000 / 6 000 / 800 | 1 024 px |
| Drone d'essaim | 300 / 80 / imposteur | Atlas commun |
| Char | 50 000 / 15 000 / 2 000 | 2 048 px |
| Robot | 30 000 / 10 000 / 1 500 | 1 024 px |
| Boss | 100 000 par modules | 2 048 px |

Appareils modulaires pour les dégâts ; chaîne image de concept, modèle Blender construit par script, revue de silhouette, export GLB, contrôle automatique des budgets. Sources CC0, CC-BY avec crédit, créations maison. Peu de personnages en 3D : portraits, mains et casques suffisent. Volumes simples d'abord. Moins de 800 Mo installé ; au-delà, actes téléchargeables.

## 25. Joue à ton propre jeu, puis recommence

### Les prises à prévoir dès J1
- Interface `window.__J59__` en développement : état, compteurs (temps d'image, appels, triangles, textures), commandes (charger une scène, placer un appareil, avancer de N pas, capturer, forcer une réponse de service : publicité absente, achat en attente, nuage en conflit).
- Scènes nommées : `decollage`, `debris`, `essaim`, `dogfight`, `missile`, `drone`, `relais`, `molosse`, `char`, `appontage`, `plage`, `resultats`, `boutique`, `classements`.
- Graine fixe et rejeu d'une suite d'entrées.
- Un pilote automatique de test capable de finir chaque mission.

### La boucle
1. Joue avec les vraies commandes, pas seulement depuis une scène préparée.
2. Compose une planche-contact de 12 vues en une image.
3. Enregistre une courte vidéo avec le son ; regarde-la, ou extrais des images.
4. Compare au plan cible.
5. Nomme les trois défauts les plus graves.
6. Corrige, rejoue avec la même graine, compare.
7. Recommence tant qu'il reste du budget.

### Invariants testés automatiquement
- Aucun appareil ne traverse le relief ; aucun projectile rapide ne traverse une cible.
- Un missile annoncé peut toujours être évité par la bonne réponse.
- La position reste stable à 40 km du centre.
- Un robot poussé sur pente retrouve l'équilibre ou tombe puis se relève, sans s'enfoncer.
- Chaque mission peut être finie ; aucune bascule ne laisse le joueur sans unité.
- Aucune publicité hors d'un passage de mission, ni pour un joueur « Sans publicité ».
- Un achat rejoué deux fois ne crédite qu'une fois ; un achat en attente ne livre rien.
- Deux sauvegardes divergentes fusionnent sans perte ni duplication de crédits.
- Un défi classé donne le même appareil à un joueur qui a tout acheté et à un débutant.
- Sans réseau, sans compte, consentement refusé : on peut finir la mission 1.1.
- Mesures sur au moins 90 images par scène ; un rendu sans carte graphique sert à comparer, pas à annoncer une cadence.

### Quand je signale un défaut
Je donne une capture, ce que je faisais et la direction du regard. Enregistre ce point de vue, reproduis, corrige, puis ajoute un test.

## 26. Sous-agents

| Rôle | Périmètre | Livrable |
|---|---|---|
| Direction (toi) | Architecture, intégration, arbitrages, revue visuelle | Jalon jouable |
| Vol | Modèles de vol, commandes, caméras | Vol agréable, testé |
| Combat aérien | Armes, guidage, essaims, intelligence | Duels et nuées |
| Ciel et terrain | Atmosphère, nuages, tuiles | Scènes mesurées |
| Appareils | Concept, Blender, GLB, dégâts | Modèles aux budgets |
| Robots et chars | Locomotion, conduite | Unités pilotables |
| Missions et récit | Données, dialogues, Table | Missions finissables |
| Services | Jeu, pub, boutique, sauvegarde | Interfaces, simulations, tests |
| Son | Moteurs, armes, radio, musique | Fichiers et mixage |
| Testeur | Joue, capture, signale ; ne corrige pas | Défauts classés |

Chaque sous-agent reçoit son budget, son plan cible, son dossier et ses formats. Vérifie toi-même avant d'intégrer.

## 27. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, risques, récit de la mission 1.1, images de concept | J'ai validé le plan et les images |
| J1 Le vol | Gerfaut, relief, ciel simple, commandes, choix du moteur | Voler 5 minutes est un plaisir, sur un vrai téléphone |
| J2 L'image | Plan A atteint | Les captures convainquent, budgets tenus |
| J3 Le combat aérien | Canon, missiles, leurres, essaim, un chasseur ennemi | Un combat complet est lisible et tendu |
| J4 La bascule | Drone, Molosse, ordres, transition | Passer d'un corps à l'autre est immédiat et clair |
| J5 Tranche verticale | Mission 1.1 complète | Jouable de bout en bout sur Android et iOS |
| J6 Services | Connexion, sauvegarde, classements, publicité, boutique | Tous les parcours passent avec les comptes de test sur les deux plateformes |
| J7 Actes 1 à 3 | Hélicoptère, char, missions | Trois actes finis et notés |
| J8 Contenu | Actes 4 à 10, un par livraison | Chaque mission finissable |
| J9 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J10 Publication | Icônes, fiches, déclarations | Versions de test internes livrées |

Arrête-toi à la fin de chaque jalon jusqu'à J6 inclus.

Les interfaces de services (section 21) existent dès J1 en version simulée, pour ne pas tout reprendre à J6.

**Si le périmètre ne tient pas**, coupe dans cet ordre, avec mon accord : opérations secondaires, variété des robots, appontage et ravitaillement, troisième mission de chaque acte, puis actes entiers. Ne sacrifie jamais la sensation de vol, le ciel, la bascule ni la fiabilité des achats.

## 28. Publication

- iOS : Xcode 26 et SDK iOS 26 au minimum.
- Android : API 36 au minimum, pages mémoire de 16 Ko (exigées pour les mises à jour à partir du 1er février 2027). Vérifie la version de la bibliothèque de facturation exigée par la Play Console.
- Gros contenus : « Background Assets » chez Apple, et non les « On-Demand Resources », dépréciées.
- Ne publie ni n'envoie rien sans mon accord.

## 29. Façon de travailler

- Lis d'abord le dépôt et ses conventions.
- Tiens `PROGRESS.md`, `DECISIONS.md` et `ASSETS.md`. Un commit par étape cohérente.
- Vérifie la documentation à jour des bibliothèques au lieu de te fier à ta mémoire.
- Avance seul sur les choix réversibles. Demande-moi pour : titre, identifiant, version de Capacitor, prix, dépense, publication.
- Ne me demande jamais de mot de passe et n'écris aucun secret dans le dépôt.
- À chaque fin de jalon : ce qui marche, les captures, les chiffres, ce qui n'est pas vérifié, la suite.

## Ta première tâche

Ne code pas encore.
1. Lis le dépôt, ses jeux existants et mes références.
2. Raconte-moi la mission 1.1 telle que le joueur la voit et l'entend, instant par instant.
3. Produis les images de concept des plans A, B et C, ou décris-les précisément si tu n'as pas de générateur d'images.
4. Rends le plan de J1 à J6, les risques classés (dont le vol sur grands espaces et les robots), l'arborescence et les questions dont la réponse change le plan.
