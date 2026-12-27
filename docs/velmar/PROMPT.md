# VELMAR : prompt de réalisation

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Vos références.** Déposez dans `docs/velmar/refs/` des images, des clips ou l'adresse d'un jeu dont la sensation vous plaît.
> **Durée.** Le prompt fixe un temps minimum par jalon. Dans Codex, activez le mode Persistent. Avec un autre agent, relancez la session tant que le budget n'est pas consommé. Un long budget coûte plus de jetons.
> **Vos actions.** La section 24 liste ce que vous seul pouvez faire dans les consoles Apple, Google et AdMob.
> **Titre.** « Velmar » est un titre de travail. Sa disponibilité comme marque n'a pas été vérifiée.
> **Base.** Les ressources relayées par Nader Dabit le 18 décembre 2026 (analyse dans `docs/saltwake/ANALYSE-TWEET.md`).

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es directeur technique, directeur artistique, game designer principal et développeur senior 3D temps réel. Tu vas réaliser **VELMAR**, un jeu d'action et de casses dans une ville ouverte, au rendu hyper réaliste, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Le joueur conduit, court, grimpe, prépare des casses avec son équipe, échappe à la police et fait vivre son quartier. Il se connecte avec Game Center ou Google Play Jeux, se compare aux autres dans des classements, voit une publicité entre deux missions et peut acheter des véhicules et débloquer des armes dans une boutique.

**La qualité demandée, sans ambiguïté.** Une capture doit passer pour le photogramme d'un grand film de braquage : lumière rasante sur la corniche, néons qui bavent dans les flaques, carrosseries qui reflètent la rue, linge aux fenêtres, grues sur le port, une foule qui a l'air d'avoir une vie. Une ville de boîtes identiques, des rues vides, des voitures qui glissent ou un air de dessin animé sont des échecs, même si tout fonctionne.

### Budget de temps

| Jalon | Temps de travail minimum |
|---|---|
| J0 Cadrage | Pas de minimum |
| J1 La conduite | 6 heures |
| J2 L'image | 10 heures |
| J3 La ville vivante | 8 heures |
| J4 La police et une mission | 6 heures |
| J5 La tranche verticale | 8 heures |
| J6 Connexion, classements, publicité, boutique | 6 heures |

- Livre une version jouable le plus tôt possible, puis améliore-la sans attendre mon retour. Je peux te réorienter en cours de route.
- Quand les critères du jalon sont atteints et qu'il reste du temps, continue à corriger ce que montrent tes captures.
- N'arrête avant que si tu es bloqué, et dis pourquoi.
- À la fin du jalon, arrête-toi et montre-moi.

## 1. Règles non négociables

1. **Œuvre originale.** Le genre est libre, les œuvres ne le sont pas. Rien n'est repris de *Grand Theft Auto* ni d'un autre jeu : ni ville, ni personnage, ni nom, ni mission, ni réplique, ni musique, ni écran d'échec, ni jauge de recherche à étoiles, ni style d'affiche.
2. **Aucune marque réelle** : voitures, armes, radios, enseignes, uniformes et insignes sont inventés.
3. **Les passants ne sont pas des cibles.** Ils s'écartent, sautent, fuient, appellent la police. On ne peut ni les écraser ni les blesser.
4. **On n'abat pas la police.** On la sème, on la bloque, on se cache. Être pris fait échouer la mission.
5. **Pas de gore.** Les adversaires armés tombent ou se rendent ; aucun sang, aucune torture, aucune exécution. Chaque mission peut se finir sans tirer.
6. **Ni contenu sexuel, ni trafic ou usage de drogue en mécanique de jeu, ni jeux d'argent**, même pour de faux.
7. **Personne n'est défini par son origine.** Ni bandes ni métiers ethniques, ni accents moqués.
8. **Tranche verticale d'abord.** Une seule mission (1.1) dans un seul quartier, finie au niveau de qualité visé, avant tout autre contenu.
9. **Rien n'est « fait » sans preuve.** Capture pour le visuel, chiffre mesuré pour la performance, test pour la logique. Dis ce que tu n'as pas vérifié.
10. **L'argent ne gagne pas les classements.** Tout défi classé impose le véhicule. Aucun coffre aléatoire.
11. **Le jeu marche sans réseau et sans compte.**
12. **Licences tracées** dans `ASSETS.md`, et **données avant code** : quartiers, missions, casses, véhicules, produits et dialogues sont des fichiers typés et validés.

## 2. Vision

**Pitch.** Juin 1999. Charlie sort de prison après trois ans pour un coup monté par un autre. À Velmar, le garage de son père est saisi et tout le quartier des Grues doit être rasé au 1er janvier 2000 par le promoteur Aubanel. Charlie a sept mois, une dépanneuse et de vieux amis. La nuit du réveillon, quand toute la ville craint le bug de l'an 2000, l'équipe tentera le casse du siècle.

**Sept piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| La conduite d'abord | Je ne veux pas descendre | Poids, adhérence, dérapages, dégâts, radio |
| La ville vit | Elle n'attend pas pour moi | Circulation, passants, horaires, météo |
| Le casse se prépare | Mon plan a marché | Repérages, tableau, choix d'approche, imprévus |
| La fuite est un jeu | Le cœur qui bat | La police cherche, le joueur ruse |
| Le quartier compte | C'est chez moi | Les voisins aident ou dénoncent selon vos actes |
| Une époque | 1999 | Cabines, bipeurs, cassettes, peur du bug |
| L'équipe | Des gens avec leurs raisons | Spécialités, parts, loyauté |

**Format.** Paysage. Missions de 6 à 12 minutes avec points de reprise toutes les 2 à 3 minutes. Conduite libre entre les missions. Solo, jouable hors ligne.

**Modèle** : gratuit, avec publicité entre les missions et achats intégrés.

**Ce que permet un téléphone.** Vise une ville **dense de 4 à 6 km²**, pas un continent. La densité et la lumière font le réalisme, pas la surface.

## 3. Velmar, été et hiver 1999

Une métropole portuaire inventée, au bord d'une mer chaude, faite de collines, de quais et de béton.

| Quartier | Caractère | Image forte |
|---|---|---|
| **Les Grues** | Quartier ouvrier sur le port, le garage | Grues rouges au-dessus des toits, linge tendu |
| **La Vieille Ville** | Ruelles, escaliers, marché | Ombre fraîche, scooters, façades écaillées |
| **Le Front de Mer** | Hôtels, néons, promenade | Palmiers et enseignes après la pluie |
| **La Corniche et les Hauteurs** | Villas, lacets au-dessus de la mer | Le soleil couchant au virage |
| **La Zone** | Conteneurs, voies ferrées, entrepôts | Projecteurs orange, trains de nuit |
| **Le Centre d'Affaires** | Tours, banque, commissariat central | Vitres qui reflètent tout |
| **Les Marais Salants** | Pistes, canaux, cabanes | Miroirs d'eau rose à l'aube |
| **L'Île du Phare** | Au large, accessible en bateau | Le faisceau qui balaie |

**Les radios.** Cinq stations inventées, avec musique originale, animateurs, fausses réclames et un journal qui commente vos coups : « Radio Quai » (rap et soul d'époque imaginée), « Azur FM » (variété), « La Friture » (rock), « Nocturne » (électronique), « Parole libre » (débats d'auditeurs).

## 4. Personnages

Pour chacun : fiche de données, portrait, modèle 3D, voix, réactions en mission.

### Charlie Vidal, le personnage joué
- Femme ou homme au choix. 29 ans. Mécanicien de formation, conducteur hors pair.
- Calme, loyal, rancunier avec mémoire. Refuse de blesser « les gens qui rentrent du travail ».
- **Silhouette** : bleu de mécanicien noué à la taille, vieille montre du père, tenues changeables.

### L'équipe

| Nom | Rôle dans un casse | Qui il ou elle est | Capacité | Quête personnelle |
|---|---|---|---|---|
| Tito Mallet, 30 ans | Mécanique et second volant | Ami d'enfance, père de famille | Prépare les véhicules de fuite | Quitter la combine pour sa fille |
| Rose Castagne, 71 ans | Coffres | Perceuse à la retraite, tricote en attendant | Ouvre ce que personne n'ouvre | Un dernier coffre, celui de son mari |
| Inès Roumi, 23 ans | Piratage des lignes et des alarmes | Étudiante, sûre que le bug aura lieu | Coupe caméras et feux | Prouver une fraude du promoteur |
| Bako Diallo, 44 ans | Bateau et guetteur | Ancien pilote du port, licencié | Voies d'eau | Retrouver sa licence |
| Vera Solenn, 52 ans | Faux papiers et couvertures | « La Marquise », faussaire élégante | Fait entrer partout par la porte | Récupérer un tableau volé |
| Gigot | Chien du garage | Trapu, paresseux, flair sûr | Trouve les caches | Manger |

### Les adversaires

| Nom | Qui | En jeu |
|---|---|---|
| **Victor Aubanel** | Promoteur, mécène, sourire permanent | Rachète, rase, blanchit |
| **Commissaire Delmas** | Chef d'une brigade qu'il a corrompue | Traque Charlie avec des preuves fabriquées |
| **Sacha Ferrat** | Ancien complice qui a fait tomber Charlie | Travaille pour Aubanel ; rival au volant |
| **Les Murènes** | Contrebandiers du port | Alliés ou ennemis selon le chapitre |
| **Lieutenante Armand** | Policière honnête | Peut devenir une alliée si vous n'avez pas causé de dégâts inutiles |

## 5. La police et la « Chaleur »

Une **jauge de chaleur** en forme de thermomètre, à cinq paliers, propre au jeu.

| Palier | Réponse | Comment redescendre |
|---|---|---|
| Tiède | Un agent regarde, note la plaque | S'éloigner calmement |
| Chaud | Une patrouille suit | Sortir de sa vue, se garer |
| Brûlant | Plusieurs voitures, barrages | Changer de voiture, ruelles, parking |
| Fournaise | Motards, herses, quadrillage | Repeindre, changer de tenue, se cacher |
| Canicule | Hélicoptère et projecteur | Passer sous un toit, prendre l'eau ou le métro |

- La police ne devine rien : elle voit, entend, communique et cherche autour du dernier point connu, affiché sur la carte.
- Les témoins appellent depuis les cabines. Un quartier qui vous aime ne voit rien.
- La peinture, la plaque et la tenue comptent.
- Être arrêté : retour au dernier point, avec une amende qui ne ruine jamais.

## 6. Les véhicules

| Véhicule | Type | Force | Faiblesse | Obtention |
|---|---|---|---|---|
| **La Dépanneuse** | Camion du père | Remorque tout, encaisse | Lourde | Mission 1.1 |
| **Pipistrelle** | Petite citadine | Ruelles et escaliers | Lente en ligne droite | Mission 1.2 |
| **Calanque** | Berline familiale | Passe inaperçue | Molle | Rue ou concession |
| **Taureau** | Pick-up | Pistes des marais, barrages | Gourmand en virage | Chapitre 3 ou boutique |
| **Murène GT** | Coupé sportif | Très rapide | Se remarque, survire | Chapitre 4 ou boutique |
| **Duchesse** | Grande berline | Entrées dans le beau monde | Longue en ruelle | Chapitre 4 ou boutique |
| **Mistral** | Scooter | Se faufile partout | Chute facile | Chapitre 1 |
| **Frelon** | Moto | Accélération, sauts | Aucune protection | Chapitre 4 ou boutique |
| **Rafiot** | Bateau de pêche | Discret, grande cale | Lent | Chapitre 2 |
| **Squale** | Hors-bord | Fuite en mer | Bruyant | Chapitre 3 ou boutique |
| **Libellule** | Petit hélicoptère | Le ciel | Attire la police | Final, puis boutique |

Chaque véhicule a une masse, une répartition, une adhérence par surface, des dégâts visibles (tôle, vitres, phares, pneus), un son propre et des réglages au garage. La circulation ajoute d'autres modèles civils : utilitaires, bus, taxis, camions.

## 7. Gameplay

### Boucle
Conduire dans la ville → accepter un travail → repérer → préparer → exécuter → semer la police → partager → investir (garage, quartier, équipe) → débloquer le chapitre suivant.

### Conduite, la priorité
- Modèle arcade exigeant : transfert de masse, adhérence, frein à main, contre-braquage possible.
- Surfaces sensibles : asphalte sec ou mouillé, pavés, gravier, sable.
- Caméra de poursuite qui anticipe le virage, vue capot et vue intérieure.
- Aide au freinage et à la direction réglables, désactivables.
- Radio qui change avec le véhicule, les tunnels et la chaleur.

### À pied
Troisième personne : marcher, courir, franchir, grimper aux gouttières et aux toits balisés par l'architecture, se baisser, se fondre dans la foule, parler, photographier, crocheter.

### Affrontements
Rares et contre des adversaires armés ou des vigiles. Voie discrète toujours ouverte.

| Outil | Usage |
|---|---|
| Poings et parade | Mêlée lisible |
| Matraque télescopique | Mêlée plus forte |
| Pistolet à impulsion | Neutralise sans blesser |
| Fusil à balles souples | Met à terre à moyenne distance |
| Fumigène | Couper la vue |
| Pistolet, fusil à pompe | Contre des adversaires armés seulement ; font monter la chaleur |
| Crochets, coupe-câble, grappin, brouilleur | Entrer et sortir |

Visée assistée, couverture automatique près des murs. La voie sans tir rapporte davantage.

### Le Tableau : préparer un casse
1. **Repérer** : photographier gardes, caméras, horaires, issues.
2. **Choisir une approche** : discrète, par la ruse ou en force.
3. **Préparer** : voler une tenue, placer un véhicule, couper une ligne.
4. **Affecter l'équipe** : chacun son poste, chacun sa part.
5. **Exécuter** en changeant de personnage d'un toucher aux moments clés.
6. **Improviser** : un imprévu à chaque casse, tiré de vos préparations manquantes.

### La ville et le quartier
- **Réputation par quartier** : les voisins préviennent d'un barrage, cachent une voiture, ou appellent la police.
- **Affaires** : garage, bar, station de radio pirate ; elles rapportent et se décorent.
- **Planques** : sauvegarde, garage, tenues.

### Sensation de jeu (valeurs de départ, à régler en jouant)

| Élément | Exigence |
|---|---|
| Vitesse | Champ de vision qui s'ouvre, vent, lampadaires qui défilent |
| Collision | Choc sec, verre, ralenti de 0,3 s au plus sur les gros, vibration |
| Dérapage | Fumée, traces qui restent, pneus qui crient selon la surface |
| Sirènes | Situées dans l'espace, étouffées par les murs |
| Grimpe | Aimantation discrète aux prises, jamais de chute injuste |
| Secousses | Modèle à « traumatisme » qui décroît, désactivable |
| Retours | Toute action importante : image, son, vibration |

## 8. La campagne : 6 chapitres, 30 missions

Une mission est une donnée : date, quartier, moment de la journée, véhicules autorisés, objectifs, événements, points de reprise, récompenses, textes. Chacune note 3 étoiles : objectif, défi de style, secret trouvé.

| # | Mission | Contenu | Nouveauté |
|---|---|---|---|
| **1. Juin : La sortie** | | | |
| 1.1 | Le dernier bus | Sortir, rentrer aux Grues, reprendre la dépanneuse, semer la police | Tranche verticale |
| 1.2 | Les clés du garage | Retrouver Tito, remettre la Pipistrelle en route | Garage |
| 1.3 | Rose | Convaincre la perceuse dans la Vieille Ville | À pied |
| 1.4 | Courses de nuit | Livrer sans attirer l'attention | Chaleur |
| 1.5 | **Casse 1 : la caisse du chantier** | Vider le coffre du bureau de vente | Le Tableau |
| **2. Juillet : La canicule** | | | |
| 2.1 | La voix des cabines | Recruter Inès en détournant des lignes | Piratage |
| 2.2 | La boucle du bord de mer | Battre Sacha | Course |
| 2.3 | Le Rafiot | Embarquer Bako | Bateau |
| 2.4 | Les photos | Surprendre Aubanel et Delmas ensemble | Filature |
| 2.5 | **Casse 2 : le gala flottant** | Voler le registre à bord d'un yacht | Équipe sur l'eau |
| **3. Août : Les Murènes** | | | |
| 3.1 | Droit de quai | Négocier ou s'imposer face aux contrebandiers | Affrontement |
| 3.2 | Le conteneur 88 | Retrouver la marchandise du père | Infiltration |
| 3.3 | Convoi | Remorquer un camion sous poursuite | Remorquage |
| 3.4 | Ramener Tito | Le sortir d'un entrepôt | Sauvetage |
| 3.5 | **Casse 3 : le train de nuit** | Détacher le wagon blindé en marche | Décor mobile |
| **4. Septembre : Les Hauteurs** | | | |
| 4.1 | Chauffeur de maître | Conduire Aubanel sans se trahir | Conduite douce |
| 4.2 | La Marquise | Entrer par la porte | Ruse |
| 4.3 | Les lacets | Poursuite à moto sur la corniche | Deux-roues |
| 4.4 | Vernissage | Prendre les empreintes d'une clé | Foule habillée |
| 4.5 | **Casse 4 : la villa** | La chambre forte sous la piscine | Eau et alarmes |
| **5. Octobre et novembre : La brigade** | | | |
| 5.1 | Perquisition | Fuir le garage encerclé | Évasion |
| 5.2 | La taupe | Suivre le messager de Delmas | Filature longue |
| 5.3 | Les archives | Récupérer les preuves fabriquées | Silence |
| 5.4 | La rue est à nous | Protéger la manifestation des Grues | Foule |
| 5.5 | **Casse 5 : la banque de dépôt** | Répétition générale dans la banque d'Aubanel | Tout le Tableau |
| **6. 31 décembre : La nuit du bug** | | | |
| 6.1 | La liste | Les derniers préparatifs, dans l'ordre choisi | Compte à rebours |
| 6.2 | Les trois clés | Une course, un vol à la tire, une conversation | Changements rapides |
| 6.3 | Réveillon | Entrer dans la tour à 23 h | Ruse et discrétion |
| 6.4 | **Casse final : minuit** | La ville s'éteint quartier par quartier | Toute l'équipe |
| 6.5 | L'aube de 2000 | Fuir en voiture, en bateau, puis en hélicoptère | Final |

### Trois fins
- **Publier** les preuves : le quartier est sauvé par la justice, l'argent est rendu.
- **Partir** avec le magot : riches, loin, et les Grues tombent.
- **Partager** avec le quartier, qui rachète ses murs. Demande une réputation haute et peu de dégâts.

Aucune n'est présentée comme la seule juste.

## 9. Les activités secondaires

| Activité | Donneur | Quartier | Objectif | Récompense |
|---|---|---|---|---|
| Taxi de nuit | Coopérative | Toute la ville | Courses chronométrées en douceur | Billets |
| Dépannage | Garage | Corniche | Secourir les automobilistes | Réputation |
| Courses des quais | Sacha | Grues | Courses illégales, sans passants | Pièces |
| Rallye du sel | Pêcheurs | Marais | Pistes et dérapages | Réglages |
| Récupération | Prêteur | Hauteurs | Reprendre des voitures impayées | Billets |
| Cascades | Équipe de cinéma | Front de Mer | Sauts imposés | Tenue |
| Photographe | Journal local | Centre | Clichés précis | Renseignements |
| Contrebande de cassettes | Murènes | Île du Phare | Traversées de nuit | Squale amélioré |
| Ambulance | Dispensaire | Vieille Ville | Trajets sans secousses | Soins |
| La radio pirate | Inès | Toits | Poser des antennes | Nouvelle station |
| Les chats du port | Une voisine | Grues | Les retrouver avec Gigot | Planque |
| Déménagement | Familles | Grues | Charge arrimée | Réputation |
| Le videur | Bar | Front de Mer | Calmer sans frapper | Allié |
| Eau fraîche | Mairie de quartier | Vieille Ville | Livrer pendant la canicule | Réputation |
| Pêche au trésor | Bako | Large | Plonger sur des épaves | Billets |
| Les fresques | Peintre | Zone | Atteindre des murs hauts | Décoration |
| Salle de boxe | Entraîneur | Grues | Combats sportifs | Parade améliorée |
| Les courses de Rose | Rose | Vieille Ville | La conduire sans la réveiller | Outil |
| Hors-bord | Club | Large | Bouées chronométrées | Moteur |
| Trial des escaliers | Gamins | Vieille Ville | Scooter sur parcours | Peinture |
| Le collectionneur | La Marquise | Hauteurs | Échanger des œuvres sans casse | Tableau |
| Gardien de nuit | Entrepôt | Zone | Repérer des intrus | Plans |
| La fête des voisins | Tito | Grues | Préparer avec des courses en ville | Loyauté |
| L'honnête agente | Lieutenante Armand | Centre | Suivre un suspect sans enfreindre | Alliée |

**Collections** : 50 cassettes qui ajoutent des morceaux, 30 cartes postales, 12 sauts remarquables.

## 10. Les casses en détail

Chaque casse précise : repérages possibles, au moins deux approches, postes de l'équipe, imprévus, fuite, partage. Règles communes :
- Un échec partiel rapporte moins, sans bloquer l'histoire.
- Chaque préparation sautée ajoute un imprévu annoncé au Tableau.
- Tous les casses ont une voie sans un seul tir.
- Un robot de test les réussit par chaque approche.

## 11. La tranche verticale : mission 1.1, « Le dernier bus »

**Durée** : 10 à 12 minutes. **Heure** : du coucher de soleil à la nuit. **Lieu** : la corniche basse et les Grues.

| Temps | Événement | Ce que le joueur apprend | Moment fort |
|---|---|---|---|
| 0:00 | La porte de la prison se referme ; Tito n'est pas là | Marcher, regarder | La ville entière au soleil couchant |
| 0:45 | Le bus longe la corniche, la radio parle de l'an 2000 | Caméra | Les grues des Grues apparaissent |
| 2:00 | À pied dans le quartier, voisins qui reconnaissent | Parler, interagir | Une voisine sort avec une assiette |
| 3:00 | Le garage est sous scellés, la dépanneuse à la fourrière | Objectif | Gigot reconnaît Charlie |
| 3:45 | Entrer dans la fourrière | Grimper, se baisser | La lampe du gardien |
| 5:00 | Sortir avec la dépanneuse | Conduire un camion | La barrière qui vole |
| 6:00 | Une patrouille, chaleur « Chaud » | Fuir, ruelles | Sirène qui rebondit sur les murs |
| 8:00 | Passage sous le pont, changement de peinture chez Tito | Semer, repeindre | La voiture de police passe sans voir |
| 9:00 | Retour par le front de mer sous l'averse | Conduite sur sol mouillé | Néons dans les flaques |
| 10:30 | Au garage, Tito déroule le tableau vide | La suite | La radio annonce la démolition ; titre : « Velmar » |

**Échec** : arrestation, reprise au dernier point. **Défi d'étoile** : aucune collision avec un véhicule civil.

## 12. Progression et économie

- **Une monnaie** : les **billets**, gagnés en jouant et vendus en boutique.
- **Pièces détachées**, gagnées en jouant seulement.
- **Véhicules** : moteur, freins, pneus, carrosserie, peinture, 3 rangs, visibles.
- **Charlie et l'équipe** : quelques talents à effet net.
- **Réputation** : jamais achetable.
- **Équilibre** : tout véhicule et toute arme de la boutique s'obtiennent aussi en jouant. Vise 2 à 6 heures de jeu pour un véhicule et vérifie ce rythme par simulation.
- Ni énergie, ni attente artificielle, ni coffre aléatoire.

## 13. Connexion, sauvegarde et statistiques

**Service** : Google Play Jeux sur Android, Game Center sur iOS. Aucun compte maison, aucune adresse e-mail demandée.

### Règles
- Connexion tentée au démarrage, sans écran bloquant. Refusée ou absente, le jeu continue ; un bouton dans les réglages permet de réessayer.
- La **sauvegarde locale fait foi** pendant le jeu (versionnée, écrite à chaque point de reprise et à la mise en arrière-plan).
- La **copie dans le nuage** est envoyée à la fin d'une mission, à la mise en arrière-plan et après un achat.
- Scores et succès obtenus hors ligne sont mis en file et renvoyés.
- **Fusion sans perte** entre appareils : meilleure étoile et meilleur temps de chaque mission, union des déblocages, compteurs par appareil qui ne font que croître. Le solde de billets est la somme des gains moins la somme des dépenses de tous les appareils, jamais « le plus grand des deux soldes ».
- Les droits achetés viennent de la boutique (restauration), pas de la sauvegarde.
- Un bouton « effacer mes données » supprime la sauvegarde locale et celle du nuage, avec confirmation.

### Statistiques conservées
Temps de jeu, missions et étoiles, casses par approche, meilleurs temps, kilomètres par véhicule, plus longue fuite, chaleur maximale semée, missions sans tir, réputation par quartier, véhicules possédés, collections, fin obtenue.

Un écran **« Mon casier »** les présente comme un dossier à couverture cartonnée.

### Succès (24 au total, dont)
Sorti, Premier casse, Sans une rayure, Sans un coup de feu, Fantôme de la corniche, Voisin du mois, Canicule semée, Les cinq radios, Plan parfait, Minuit pile, La fête des voisins, Les trois fins.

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

## 14. L'écran Classements

| Classement | Mesure | Sens | Période | Équipement |
|---|---|---|---|---|
| Réputation | Points de prestige | Plus haut | Depuis toujours | Libre |
| Le tour de la corniche | Temps | Plus court | Depuis toujours | **Imposé** |
| La grande fuite | Durée tenue sous chaleur maximale | Plus haut | Depuis toujours | **Imposé** |
| Taxi express | Recette en cinq minutes | Plus haut | Depuis toujours | **Imposé** |
| Défi de la semaine | Score d'un travail à graine fixe | Plus haut | Hebdomadaire | **Imposé** |

**Écran dessiné dans le style du jeu** (panneau d'affichage de gare à volets) : onglets par classement, filtre amis ou monde, les dix premiers, ma ligne et mes voisins, pseudonyme et avatar fournis par la plateforme, compte à rebours du défi, bouton « Relever ce défi », états vide, hors ligne et non connecté. Un bouton ouvre aussi l'interface native. Si une plateforme ne permet pas de lire les scores dans notre écran, affiche l'interface native et dis-le-moi.

Les classements Apple et Google sont séparés : ne promets pas un classement commun sans serveur, et demande-moi avant d'en ajouter un.

Sans serveur, un score envoyé par le téléphone peut être falsifié. Rejette les valeurs impossibles et présente ces classements comme un jeu amical, sans récompense payante.

## 15. Publicité AdMob entre les missions

**Format** : interstitielle.

**Quand** : à chaque passage d'une mission à la suivante. L'écran de résultats s'affiche, le joueur touche « Continuer », la publicité passe, puis la mission suivante se charge.

**Jamais** : au lancement, à la sortie, pendant une mission ou la conduite libre, sur un changement de personnage ou un point de reprise, après un échec ou un « Recommencer », avant la mission 1.1, deux fois en moins de 120 secondes, ni pour un joueur qui a payé « Sans publicité ».

**Comportement** : préchargée au début de la mission ; si elle n'est pas prête, on passe sans attendre ; sauvegarde avant affichage ; rendu et son suspendus, puis repris ; délai de secours pour ne jamais rester bloqué ; la fermeture mène toujours à la mission suivante.

**Consentement** : formulaire Google UMP pour les régions qui l'exigent, puis demande de suivi d'Apple (ATT) sur iOS. Vérifie l'ordre et les conditions dans la documentation officielle à jour. Sans accord, annonces non personnalisées, et le jeu reste complet. Un bouton « Confidentialité » rouvre les choix.

**Tests** : uniquement les annonces de test en développement. Identifiants de démonstration interstitielle de Google : Android `ca-app-pub-3940256099942544/1033173712`, iOS `ca-app-pub-3940256099942544/4411468910` (ce second est à confirmer sur la page officielle). La bascule vers les vrais identifiants dépend du mode de construction, sur les deux plateformes, et un test échoue si une version de production contient un identifiant de test. Ne clique jamais une annonce réelle.

**Identifiants** : une application AdMob par jeu et par plateforme, sans réutiliser ceux des autres jeux du dépôt. Limite les catégories d'annonces au public visé (13 ans et plus).

## 16. La boutique et les achats intégrés

### Écran, dans le garage
Onglets **Véhicules, Armes et outils, Tenues et peintures, Planques, Billets**. Chaque article montre le modèle 3D qu'on fait tourner, ses caractéristiques comparées à l'actuel, **la manière de l'obtenir en jouant**, et le prix fourni par la boutique (jamais écrit en dur). Bouton « Restaurer les achats » visible. Ni fausse promotion, ni compte à rebours de pression.

### Catalogue (prix indicatifs, à me faire valider)

| Identifiant | Type | Contenu | Prix |
|---|---|---|---|
| `vel_sans_pub` | Permanent | Retire les interstitielles | 3,99 € |
| `vel_pack_sortie` | Permanent | Sans publicité, Frelon, 2 000 billets | 4,99 € |
| `vel_vehicule_taureau` | Permanent | Taureau | 2,99 € |
| `vel_vehicule_murene` | Permanent | Murène GT | 5,99 € |
| `vel_vehicule_duchesse` | Permanent | Duchesse | 3,99 € |
| `vel_vehicule_frelon` | Permanent | Frelon | 2,99 € |
| `vel_bateau_squale` | Permanent | Squale | 3,99 € |
| `vel_helico_libellule` | Permanent | Libellule, en conduite libre après le final | 6,99 € |
| `vel_arme_impulsion` | Permanent | Pistolet à impulsion renforcé | 0,99 € |
| `vel_arme_balles_souples` | Permanent | Fusil à balles souples | 1,99 € |
| `vel_arme_grappin` | Permanent | Grappin silencieux | 1,99 € |
| `vel_arme_brouilleur` | Permanent | Brouilleur longue portée | 1,99 € |
| `vel_tenues_nuit` | Permanent | Cinq tenues | 2,99 € |
| `vel_peintures_1999` | Permanent | Dix peintures | 1,99 € |
| `vel_planque_phare` | Permanent | Planque sur l'Île du Phare | 2,99 € |
| `vel_billets_500` | Consommable | 500 billets | 0,99 € |
| `vel_billets_3000` | Consommable | 3 000 billets | 4,99 € |
| `vel_billets_7000` | Consommable | 7 000 billets | 9,99 € |
| `vel_billets_16000` | Consommable | 16 000 billets | 19,99 € |

Sur l'App Store, un identifiant de produit est unique pour tout le compte développeur : garde le préfixe.

Un achat sert en conduite libre, en rejouant et dans les missions qui n'imposent pas de véhicule. Les défis classés l'ignorent.

### Fiabilité des achats
- Ne livre qu'un achat **confirmé**. Un paiement en attente affiche « en attente » et se livre plus tard.
- Au démarrage et à la reprise : traite les transactions non terminées et écoute les mises à jour (paiement différé, demande à un parent, code promotionnel).
- Jamais de double crédit : journal des transactions déjà livrées.
- Google rembourse un achat non accusé de réception sous trois jours : vérifie par un essai que l'extension le fait, pour les permanents comme pour les consommables.
- Restauration des permanents ; les billets achetés n'expirent jamais.
- Remboursement ou révocation : retire le droit à la prochaine vérification.
- Sans serveur, la validation se fait sur l'appareil et se contourne. Propose-moi une validation côté serveur avant tout succès commercial, sans la mettre en place d'office.
- Si la boutique est injoignable : écran lisible, aucun bouton mort.

## 17. Confidentialité et règles des boutiques pour un jeu de ce genre

- La publicité, les services de jeu et les achats changent ce qu'il faut déclarer : étiquettes Apple, manifeste de confidentialité, formulaire « Sécurité des données » de Google, politique publiée et liée dans le jeu, qui doit mentionner les interstitielles. Rédige les brouillons ; je valide et je dépose.
- **Apple 1.1.2** refuse les représentations réalistes de personnes tuées ou maltraitées et les contenus qui encouragent la violence ; **1.1.3** ceux qui encouragent l'usage illégal ou dangereux des armes. D'où les règles 3 à 5.
- **Apple 4.1** refuse les applications qui copient les autres, et l'emploi du nom ou de la marque d'un autre dans l'icône ou le titre. La ville, les noms et l'interface sont à nous.
- **Classification Apple** : armes fréquentes, 13+ ; violence réaliste fréquente, 18+ ; jeux d'argent simulés ou drogue et alcool fréquents, 18+. Garde les fusillades rares. Remplis le questionnaire honnêtement et dis-moi la note obtenue.
- **Google Play** : ses règles sur la violence n'ont pas été consultées. Lis-les à J0 et dis-moi ce qu'elles changent.
- Limite les catégories d'annonces au public visé.

## 18. Direction artistique : hyper réalisme

**Palette** : ocre et rose des façades, bleu profond de la mer, rouge des grues, vert des persiennes, néons magenta et cyan la nuit.

### La lumière et le moment
La ville a quatre moments écrits d'avance : matin, midi, crépuscule, nuit, plus la pluie. Chaque mission en fixe un ; en conduite libre, on en change en dormant à la planque. Pas de cycle continu. Cela permet de précalculer l'éclairage du décor et de garder le calcul en direct pour les véhicules, les personnages et les phares.

### La ville
Façades modulaires jamais alignées à l'identique : volets, climatiseurs, câbles, linge, enseignes, rideaux de fer, affiches inventées. Sols avec plaques, reprises de goudron, caniveaux. Végétation, mobilier, détritus placés par la logique du lieu. Lignes de toits variées et mer visible entre les immeubles.

### Les véhicules
Peinture multicouche, vitres qui reflètent, chrome, rouille, poussière d'été, gouttes de pluie, impacts qui restent.

### Les gens
Variété de corps, d'âges et de tenues d'époque ; démarches différentes ; gestes (porter des courses, discuter, s'abriter).

### La pluie et la nuit
Route mouillée avec reflets des néons et des phares, halos, buée, éclaboussures.

### Techniques par palier

| Technique | Bas | Moyen | Haut |
|---|---|---|---|
| PBR en espace linéaire, rendu HDR, tons AgX ou ACES | oui | oui | oui |
| Éclairage précalculé du décor | oui | oui | oui |
| Reflets de route mouillée | simplifiés | oui | oui, plus nets |
| Ombres dynamiques | taches | 1 cascade | 2 à 3 cascades |
| Éblouissement, exposition adaptative | non | oui | oui |
| Flou de mouvement à haute vitesse | non | non | oui |
| Passants visibles | 12 | 30 | 60 |
| Véhicules en circulation | 8 | 18 | 30 |

## 19. Références et plans cibles

Avant de modéliser, constitue la planche dans `refs/` : une image de concept par plan (que je valide), des photos libres de droits de villes portuaires, de néons sous la pluie et de voitures des années 1990 (pour les proportions et les matières, sans copier un modèle), et mes références.

| Plan | Mission | Ce que l'image montre |
|---|---|---|
| A « La sortie » | 1.1 | La porte, l'arrêt de bus, la ville au soleil couchant |
| B « La corniche » | 1.1 | La dépanneuse dans un lacet, mer dorée, grues au loin |
| C « Néons » | 1.1 | Averse, front de mer, reflets, gyrophare au bout de la rue |
| D « Le garage » | 1.2 | Nuit, néon blanc, capot ouvert, Gigot endormi |
| E « Le train » | 3.5 | Projecteurs orange, wagon détaché, équipe en silhouettes |
| F « La villa » | 4.5 | Piscine éclairée de nuit, ville en contrebas |
| G « Minuit » | 6.4 | La ville qui s'éteint quartier par quartier sous les feux d'artifice |
| H « L'aube » | 6.5 | La mer rose, l'hélicoptère, le phare |

Compare capture et plan cible côte à côte, nomme les trois écarts les plus visibles et corrige-les dans cet ordre.

## 20. Son et musique

- Moteurs en couches selon le régime et la charge, pneus par surface, carrosserie, pluie sur le toit.
- Ville spatialisée : marché, port, mobylettes, cigales, goélands, trains.
- Sirènes et radio de police qui renseignent le joueur.
- Cinq stations : morceaux **originaux**, animateurs, fausses réclames, journal réactif. Aucune chanson existante.
- Musique de casse adaptative : repérage, infiltration, alerte, fuite.
- Format AAC (`.m4a`), volumes séparés, sous-titres toujours disponibles.

## 21. Commandes, interface, accessibilité

| Mode | Pouce gauche | Droite |
|---|---|---|
| Voiture | Direction (volant, boutons ou inclinaison) | Accélérer, frein, frein à main, radio, caméra |
| À pied | Manette flottante | Action, courir, sauter, outil |
| Casse | Manette flottante | Action, changer de personnage |

- Manette Bluetooth, mode gaucher, boutons déplaçables, zones de 48 points au moins, plusieurs doigts simultanés.
- **Écrans** : titre, carte, téléphone d'époque (le bipeur), Tableau, garage, casier, classements, boutique, réglages (dont confidentialité et restauration des achats).
- Accessibilité : secousses réduites, aide à la conduite et à la visée, sirènes doublées par une indication visuelle, palette adaptée au daltonisme, taille des textes, possibilité de passer une poursuite après trois échecs.
- Français et anglais dès le départ.

## 22. Architecture technique

### Dépôt
Le dépôt contient d'autres jeux Capacitor, avec publicité et achats déjà en place. Lis leur code et leurs README pour reprendre ce qui marche. Ce jeu vit dans `velmar/`, avec ses projets `android/` et `ios/`. Ne modifie pas les autres et n'utilise ni leurs identifiants publicitaires ni leurs identifiants de produit.

### Pile
- TypeScript strict, Vite, Vitest.
- `three` en version figée (r188 au 26 décembre 2026 ; vérifie).
- Rapier (`@dimforge/rapier3d-compat`, 0.21.0 à la même date) : contrôleur de véhicule à rayons pour les voitures, contrôleur de personnage pour les piétons joués.
- Simulation à pas fixe de 60 Hz, interpolée à l'affichage.
- glTF avec compression meshopt, textures KTX2.
- Capacitor : **demande-moi la version à J0.** La 9 exige iOS 16, Android `minSdk` 26 et `targetSdk` 37, Node 24 et Xcode 27. La 8, celle des autres jeux, accepte Node 22 et Xcode 26.
- Extensions à vérifier dans leur version actuelle : `@capacitor-community/admob`, `@capgo/native-purchases`, `@capacitor/preferences`, `@capacitor/motion`.

### La ville ouverte, le risque principal
- La ville est décrite par des données : graphe des routes et des voies, parcelles, modules, points d'intérêt. Un éditeur ou des scripts la génèrent, et tu retouches à la main les rues jouées.
- Découpage en **cellules** chargées à l'avance selon la direction et la vitesse, décodage hors du fil principal, budget de temps par image pour l'envoi à la carte graphique.
- Instances et atlas pour les façades ; silhouettes lointaines simplifiées ; visibilité précalculée par cellule.
- **Trois niveaux de vie** : complet près du joueur, simplifié à moyenne distance, statistique au-delà.
- Circulation sur le graphe des voies avec distance de sécurité, feux et priorités ; physique complète seulement près du joueur.
- Passants sur un maillage de navigation par cellule, animation instanciée.
- Aucune apparition visible à l'écran : ni voiture ni passant qui surgit devant le joueur.

### Moteur de rendu : à trancher à J1 par la mesure
La documentation de la r188 qualifie `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux ne partagent ni matériaux ni post-traitement. Construis la même rue de nuit dans les deux, mesure sur un iPhone et un Android réels, consigne la décision. À égalité, choisis `WebGLRenderer`.

### Pièges des WebViews
- Un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo de mémoire graphique, sans appeler `onDeviceLost`. Une ville ouverte y arrive vite : libère ce que tu quittes et prévois un chien de garde.
- Une publicité ou un écran d'achat met l'application en arrière-plan : sauvegarde avant, et survis à un rechargement de la WebView.
- Sur Android, gère `onRenderProcessGone`.
- Vise 60 images par seconde ; ne promets pas 120.

### Organisation proposée
```
velmar/src/
  core/        boucle, temps, entrées, événements, sauvegarde, fusion
  render/      moteur, matériaux, post-traitement, qualité
  city/        données, cellules, visibilité, moments de la journée
  vehicles/    voitures, deux-roues, bateaux, hélicoptère, dégâts
  traffic/  crowd/  police/
  onfoot/  combat/  heist/  missions/  reputation/  radio/
  services/    interfaces jeu, pub, boutique, consentement
    native/    implémentations Android et iOS
    fake/      simulation pour le navigateur et les tests
  content/  ui/  audio/  i18n/
```

Le jeu ne parle aux services que par leurs interfaces. Aucune allocation dans la boucle.

## 23. Budgets de performance

| | Bas | Moyen | Haut |
|---|---|---|---|
| Images par seconde | 30 stables | 30 à 60 | 60 |
| Ratio de pixels | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 180 | 300 | 400 |
| Triangles visibles | 300 000 | 600 000 | 1 000 000 |
| Mémoire graphique | 150 Mo | 230 Mo | 350 Mo |
| À-coup maximal au chargement d'une cellule | 66 ms | 50 ms | 33 ms |

Points de départ à corriger par la mesure. Le palier moyen inclut l'iPhone 13. Les budgets tiennent avec les extensions de publicité, de boutique et de jeu chargées. Menu en moins de 5 s, ville prête en moins de 12 s, 30 minutes de conduite sans hausse continue de la mémoire ni chauffe excessive.

## 24. Ce que moi seul peux faire

Prépare-moi une liste pas à pas, sans me demander de mot de passe :
1. Créer l'application dans la Play Console et dans App Store Connect, avec l'identifiant choisi.
2. Signer l'accord des applications payantes chez Apple, et créer le profil de paiement chez Google.
3. Activer Play Jeux (avec les sauvegardes), Game Center et iCloud, puis créer les classements et les succès (fournis-moi le tableau des identifiants, noms et icônes).
4. Créer les 19 produits (fournis le tableau prêt à recopier).
5. Créer l'application AdMob de chaque plateforme et le bloc interstitiel, et configurer le message de consentement.
6. Créer les comptes de test.

Tant que ce n'est pas fait, le jeu fonctionne avec des **services simulés** qui répondent comme les vrais, y compris en échec.

## 25. Chaîne des assets

| Asset | Triangles (proche / moyen / loin) | Textures |
|---|---|---|
| Véhicule joué | 50 000 / 15 000 / 2 000 | 2 048 px |
| Véhicule de circulation | 12 000 / 4 000 / 600 | Atlas commun |
| Personnage principal | 25 000 / 9 000 / 2 000 | 2 048 px, 65 os au plus |
| Passant | 6 000 / 2 000 / imposteur | Atlas commun |
| Module de façade | 2 000 / 600 / 100 | Atlas par quartier |
| Bâtiment unique | 40 000 / 12 000 / 1 500 | 2 048 px |

Chaîne : image de concept, modèle Blender construit par script, revue de silhouette, export GLB, contrôle automatique des budgets. Sources CC0, CC-BY avec crédit, créations maison. N'importe pas de carte d'une ville réelle. Les **personnages animés** et la **variété de la ville** sont les postes les plus coûteux : modules combinables d'abord. Volumes simples avant l'habillage. Moins de 1 Go installé ; au-delà, quartiers téléchargeables.

## 26. Joue à ton propre jeu, puis recommence

### Les prises à prévoir dès J1
- Interface `window.__VELMAR__` en développement : état (position, cellule, véhicule, chaleur, mission), compteurs (temps d'image, appels, triangles, textures, à-coups), commandes (se téléporter, choisir le moment, régler la chaleur, avancer de N pas, capturer, forcer une réponse de service).
- Scènes nommées : `sortie`, `corniche`, `averse`, `fourriere`, `poursuite`, `garage`, `foule`, `train`, `minuit`, `resultats`, `boutique`, `classements`.
- Graine fixe et rejeu d'une suite d'entrées.
- Un conducteur automatique qui parcourt la ville pour mesurer les à-coups.

### La boucle
1. Joue avec les vraies commandes, pas seulement depuis une scène préparée.
2. Compose une planche-contact de 12 vues en une image.
3. Enregistre une courte vidéo avec le son ; regarde-la, ou extrais des images.
4. Compare au plan cible.
5. Nomme les trois défauts les plus graves.
6. Corrige, rejoue avec la même graine, compare.
7. Recommence tant qu'il reste du budget.

### Invariants testés automatiquement
- Aucun véhicule ni personnage ne passe à travers le sol, même au chargement d'une cellule.
- Aucun passant ne peut être blessé ; aucun policier ne peut être abattu.
- Chaque mission et chaque approche d'un casse peuvent être finies.
- La police perd la trace quand les conditions affichées sont remplies.
- Une sauvegarde prise en conduite libre se recharge à l'identique.
- Aucune publicité hors d'un passage de mission, ni pour un joueur « Sans publicité ».
- Un achat rejoué deux fois ne crédite qu'une fois ; un achat en attente ne livre rien.
- Deux sauvegardes divergentes fusionnent sans perte ni duplication de billets.
- Un défi classé donne le même véhicule à un joueur qui a tout acheté et à un débutant.
- Sans réseau, sans compte, consentement refusé : on peut finir la mission 1.1.

### Quand je signale un défaut
Je donne une capture, ce que je faisais et la direction du regard. Enregistre ce point de vue, reproduis, corrige, puis ajoute un test.

## 27. Sous-agents

| Rôle | Périmètre | Livrable |
|---|---|---|
| Direction (toi) | Architecture, intégration, arbitrages, revue visuelle | Jalon jouable |
| Ville | Données, cellules, modules, lumière | Quartier mesuré |
| Véhicules | Conduite, modèles, dégâts, son | Conduite agréable |
| Vie | Circulation, passants, police | Rues crédibles |
| Personnages | Rigs, animations, tenues | Modèles et licences |
| Missions et casses | Données, dialogues, Tableau | Missions finissables |
| Services | Jeu, pub, boutique, sauvegarde | Interfaces, simulations, tests |
| Radio et son | Stations, ambiances, voix | Fichiers et mixage |
| Testeur | Joue, capture, signale ; ne corrige pas | Défauts classés |

Chaque sous-agent reçoit son budget, son plan cible, son dossier et ses formats. Vérifie toi-même avant d'intégrer.

## 28. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, risques, plan des Grues, récit de la mission 1.1, images de concept | J'ai validé le plan et les images |
| J1 La conduite | Dépanneuse, un bout de ville en cellules, choix du moteur | Conduire 5 minutes est un plaisir sur un vrai téléphone, sans à-coups |
| J2 L'image | Plans B et C atteints | Les captures convainquent, budgets tenus |
| J3 La ville vivante | Circulation, passants, à pied | Le quartier paraît habité |
| J4 La police et une mission | Chaleur, fuite, une mission complète | La poursuite est lisible et tendue |
| J5 Tranche verticale | Mission 1.1 complète | Jouable de bout en bout sur Android et iOS |
| J6 Services | Connexion, sauvegarde, classements, publicité, boutique | Tous les parcours passent avec les comptes de test sur les deux plateformes |
| J7 Chapitre 1 | Missions 1.2 à 1.5, premier casse, Tableau | Chapitre fini et noté |
| J8 Contenu | Chapitres 2 à 6, un par livraison | Chaque mission finissable |
| J9 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J10 Publication | Icônes, fiches, déclarations | Versions de test internes livrées |

Arrête-toi à la fin de chaque jalon jusqu'à J6 inclus.

Les interfaces de services (section 22) existent dès J1 en version simulée, pour ne pas tout reprendre à J6.

**Si le périmètre ne tient pas**, coupe dans cet ordre, avec mon accord : activités secondaires, quartiers (cinq au lieu de huit), hélicoptère et bateaux, missions par chapitre, puis chapitres. Ne sacrifie jamais la sensation de conduite, l'image de la ville, les casses ni la fiabilité des achats.

## 29. Publication

- iOS : Xcode 26 et SDK iOS 26 au minimum.
- Android : API 36 au minimum, pages mémoire de 16 Ko (exigées pour les mises à jour à partir du 1er février 2027). Vérifie la version de la bibliothèque de facturation exigée par la Play Console.
- Gros contenus : « Background Assets » chez Apple, et non les « On-Demand Resources », dépréciées.
- La fiche de la boutique et la publicité du jeu ne citent aucun autre jeu.
- Ne publie ni n'envoie rien sans mon accord.

## 30. Façon de travailler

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
3. Dessine le plan des Grues et de la corniche basse, avec les cellules.
4. Produis les images de concept des plans A, B et C, ou décris-les précisément si tu n'as pas de générateur d'images.
5. Rends le plan de J1 à J6, les risques classés (dont la ville ouverte sur téléphone), l'arborescence et les questions dont la réponse change le plan.
