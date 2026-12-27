# FULGURE, la trilogie du vent : prompt de réalisation

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Vos références.** Déposez dans `docs/fulgure/refs/` des images, des clips ou l'adresse d'un jeu dont la sensation vous plaît.
> **Durée.** Le prompt fixe un temps minimum par jalon. Dans Codex, activez le mode Persistent. Avec un autre agent, relancez la session tant que le budget n'est pas consommé. Un long budget coûte plus de jetons.
> **Vos actions.** La section 26 liste ce que vous seul pouvez faire dans les consoles Apple, Google et AdMob.
> **Titre.** « Fulgure » est un titre de travail. Une recherche rapide n'a montré aucun jeu de ce nom sur Steam ; l'App Store, Google Play et les marques déposées n'ont pas été vérifiés.
> **Base.** Les ressources relayées par Nader Dabit le 18 décembre 2026 (analyse dans `docs/saltwake/ANALYSE-TWEET.md`).

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es directeur technique, directeur artistique, game designer principal, scénariste, spécialiste de simulation et développeur senior 3D temps réel. Tu vas réaliser **FULGURE**, un jeu d'aventure dans un désert vivant au rendu hyper réaliste, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Le joueur **commande au vent pour déplacer les dunes**, navigue sur le sable à la voile, **chasse la foudre au cœur des tempêtes** pour récolter le verre qu'elle laisse. L'histoire est une **trilogie** : la chute, l'ascension, puis le prix du pouvoir. Il se connecte avec Game Center ou Google Play Jeux, se compare aux autres dans des classements, voit une publicité entre deux missions et peut acheter des équipements dans une boutique.

**La qualité demandée, sans ambiguïté.** Une capture doit passer pour le photogramme d'un grand film d'aventure : rides du sable au soleil rasant, grains qui fument aux crêtes, ombres longues, une planète à anneaux qui occupe le ciel, un mur de tempête haut comme une montagne, des arbres de verre qui accrochent la lumière. Un terrain lisse et beige, une voile rigide, une tempête réduite à un filtre marron ou un air de dessin animé sont des échecs, même si tout fonctionne.

**L'exigence de design.** Le sable n'est pas un décor, c'est le personnage principal. Si une mission peut se jouer sur un sol fixe sans rien perdre, réécris-la.

### Budget de temps

| Jalon | Temps de travail minimum |
|---|---|
| J0 Cadrage | Pas de minimum |
| J1 Le sable vivant | 10 heures |
| J2 La voile | 8 heures |
| J3 L'image | 10 heures |
| J4 La tempête et la foudre | 8 heures |
| J5 La tranche verticale | 8 heures |
| J6 Connexion, classements, publicité, boutique | 6 heures |

- Livre une version jouable le plus tôt possible, puis améliore-la sans attendre mon retour. Je peux te réorienter en cours de route.
- Quand les critères du jalon sont atteints et qu'il reste du temps, continue à corriger ce que montrent tes captures.
- N'arrête avant que si tu es bloqué, et dis pourquoi.
- À la fin du jalon, arrête-toi et montre-moi.

## 1. Règles non négociables

1. **Œuvre originale.** Le désert et l'aventure appartiennent à tous ; les œuvres des autres, non. Rien n'est repris de *Dune*, livres, films ou jeux : ni nom, ni lieu, ni peuple, ni maison noble, ni épice, ni ver géant ni monture tirée du sable, ni combinaison qui recycle l'eau du corps, ni appareil à ailes battantes, ni marche rythmée pour tromper une bête, ni yeux bleuis, ni musique, ni typographie, ni palette et cadrages copiés des films. On garde les grands mouvements d'une trilogie (arriver, tomber et s'élever, payer le pouvoir), aucune de ses intrigues, scènes ou répliques. En cas de ressemblance, change.
2. **Ni élu ni prophétie.** La légende naît des actes du héros, et devient son problème.
3. **Aucun peuple caricaturé.** Les habitants du désert ne copient aucune culture réelle : langue, habits, rites et architecture sont inventés à partir de leur histoire.
4. **Personne ne meurt à l'écran.** Les machines se brisent ; les humains se rendent, sont désarmés ou s'enfuient. Aucun sang.
5. **Les créatures ne sont pas du gibier.** On les observe, on les suit, on les libère.
6. **Ni coffre aléatoire ni jeu d'argent.**
7. **Le sable est déterministe** : mêmes actions, même graine, mêmes dunes, sur tous les téléphones (section 5).
8. **Tranche verticale d'abord.** Une seule mission (1.1), finie au niveau de qualité visé, avant tout autre contenu.
9. **Rien n'est « fait » sans preuve.** Capture pour le visuel, chiffre mesuré pour la performance, test pour la logique. Dis ce que tu n'as pas vérifié.
10. **L'argent ne gagne pas les classements.** Tout défi classé impose l'équipement.
11. **Le jeu marche sans réseau et sans compte.**
12. **Licences tracées** dans `ASSETS.md`, et **données avant code** : terrains, vents, tempêtes, missions, produits et dialogues sont des fichiers typés et validés.

## 2. Vision

**Pitch.** Ysarre est une lune de sable qui tourne autour d'une géante à anneaux. Ses tempêtes sèches frappent le désert, et là où la foudre tombe naissent des arbres de verre chargés d'énergie, la matière la plus chère du système. Vous êtes paratonnière ou paratonnier : vous plantez des tiges devant l'orage et revenez moissonner. La Compagnie Aurigère bâtit une tour pour rendre la tempête éternelle. Et sous le sable dort une machine qui pourrait faire pleuvoir.

**La loi du monde :** le vent écrit, le sable garde, la foudre signe.

**Huit piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| Le sable vivant | J'ai changé la carte | Dunes qui migrent, s'écroulent, ensevelissent, dévoilent |
| La voile | Je vole au ras du sol | Vent apparent, gîte, sauts de crête |
| La foudre | Encore dix secondes | Planter, attendre, s'abriter, moissonner |
| Le ciel | Ce monde est immense | Géante à anneaux, éclipses, nuits, orages |
| La survie douce | Je sais vivre ici | Brume, ombre, étoiles, sans corvée |
| Les gens | Ils ont leurs raisons | Sillons, ouvriers de la Compagnie, choix |
| La légende | On agit en mon nom | La Rumeur grossit mes actes, puis me dépasse |
| Le dilemme | Aucune réponse propre | Garder le pouvoir, faire pleuvoir ou disparaître |

**Format.** Paysage. Missions de 6 à 12 minutes avec points de reprise toutes les 2 à 3 minutes. Navigation libre entre les missions. Solo, jouable hors ligne.

**Modèle** : gratuit, avec publicité entre les missions et achats intégrés.

## 3. Le monde : Ysarre

### Le ciel commande
La géante **le Cerceau** occupe un tiers du ciel. Le cycle d'Ysarre alterne :

| Moment | Durée en jeu | Vent | Ce qui change |
|---|---|---|---|
| Aube de brume | 3 min | Faible | On récolte l'eau, les créatures boivent |
| Plein jour | 6 min | Régulier | Chaleur, mirages, bonne voile |
| Grande éclipse | 2 min | Tombe puis tourne | Froid, pénombre rouge, les gardes aveugles |
| Nuit des anneaux | 5 min | Frais | Navigation aux étoiles, verre luminescent |
| Tempête | Selon la mission | Violent | La foudre, et la carte qui se réécrit |

Le joueur lit l'heure à la position du Cerceau, sans horloge.

### Les régions

| Région | Caractère | Particularité de jeu | Image forte |
|---|---|---|---|
| **Port-aux-Mâts** | Village bâti dans des coques renversées, sur un îlot rocheux | Refuge, atelier, échoppe | Des centaines de mâts et de linges au couchant |
| **Les Chantantes** | Grandes dunes ocre | Elles grondent quand elles s'écroulent : signal et danger | Une avalanche qui chante |
| **La Blanche** | Plaine de sel et de gypse | Vitesse pure, mirages | Le ciel doublé au sol |
| **La Verrière** | Forêt d'arbres de verre | Fragiles, précieux, labyrinthe | La nuit, la forêt luit |
| **La Faille aux Brumes** | Canyon humide | Courants d'air, cerf-volant | Mer de nuages sous les pieds |
| **Les Dents Noires** | Basalte et sable noir | Récifs qui brisent les coques | Contraste noir et or |
| **Le Cimetière des Nefs** | Vaisseaux des premiers colons, ensevelis | Se dévoile selon le vent que vous commandez | Une proue de 80 mètres qui sort de la dune |
| **L'Aiguille** | Tour d'orage de la Compagnie | Zone surveillée, orages artificiels | Des éclairs attachés au métal |
| **La Noria** | Machine à pluie enterrée | Finale | Une roue plus grande qu'un village |

## 4. Personnages

Pour chacun : fiche de données, portrait, modèle 3D, voix, gestes, réactions en mission.

### Maren Solis, le personnage joué
Femme ou homme au choix, 26 ans. Arrive sur la concession vide de sa mère disparue pendant une tempête. Métier : paratonnière. Prudence apparente, goût du risque réel. Manteau de toile cirée, lunettes de vent, gants isolants, le tout inventé.

### Grésil, le compagnon
Petit animal sauteur à grandes oreilles dont le poil se dresse avant la foudre. **C'est votre alarme** : on apprend à lire ses oreilles, son poil, ses cris.

### Les alliés

| Nom | Qui | Aide en jeu | Sa quête |
|---|---|---|---|
| **Oriane Tesk**, 74 ans | Dernière maîtresse des vents | Enseigne les claustras | Transmettre avant de mourir de vieillesse |
| **Tobiah Lorne** | Voilier et charpentier | Répare et modifie les chars | Construire une nef qui vole |
| **Kessa Ambre** | Sillonne, guetteuse aux miroirs | Messages et repérage | Réunir trois villages brouillés |
| **Dr Ferran Ivole** | Météorologue de la Compagnie | Prévoit les tempêtes, puis déserte | Réparer ce qu'il a calculé |

### Les Sillons
Descendants des premiers colons, trois siècles sur Ysarre. Ils parlent de loin par **éclats de miroir**, comptent le temps en ombres, ne jettent jamais une voile, rapiécée de génération en génération.

### Les adversaires
- **Cassandre Vael**, directrice de la Compagnie Aurigère : brillante, sincère. Le verre d'Ysarre alimente des hôpitaux sur des mondes froids. Elle le dit, et c'est vrai.
- **Dario Sorn**, ancien compagnon de votre mère, meilleur coureur de tempêtes, passé à la Compagnie.
- **Les ouvriers** : endettés, pas méchants ; certains rejoignent votre camp.
- **Les machines** : Glaneuses (portiques marcheurs qui raflent le verre), sondes volantes, dirigeables remorqueurs.

## 5. Le sable vivant

La mécanique qui fait ce jeu. **Elle se construit en premier.**

### La simulation
- Terrain en **grille de hauteurs** : une couche de roche fixe, une couche de sable mobile.
- **Transport par le vent** : des plaques de sable sont arrachées, sautent sous le vent et se déposent, plus volontiers sur le sable que sur la roche.
- **Ombre au vent** : derrière un relief ou un obstacle, le sable n'est plus arraché et se dépose.
- **Avalanches** : au-delà de la pente de repos, le sable glisse jusqu'à l'équilibre.
- Le résultat attendu émerge tout seul : des dunes en croissant qui avancent sous le vent, une pente douce d'un côté et raide de l'autre. Vérifie-le par des tests.
- Base : le modèle de plaques de B. T. Werner (*Eolian dunes: Computer simulations and attractor interpretation*, Geology, 1995). La référence vient d'extraits de recherche et l'article n'a pas été lu pour ce prompt : lis-le avant de coder. Pente de repos du sable sec : environ 33 à 35°, à régler.

### Les exigences techniques
- Module **pur** (ni Three.js ni DOM), exécuté dans un **Web Worker**, en arithmétique entière, avec générateur aléatoire à graine : même entrée, même empreinte de grille sur tous les appareils.
- Zone active fine autour du joueur (par exemple 256 × 256 cases d'un mètre, à régler par la mesure), paysage lointain figé. Transferts par tampons transférables : ne compte pas sur `SharedArrayBuffer` dans la WebView sans le vérifier.
- **La masse de sable se conserve** : aucun grain créé ou perdu hors des bords déclarés.
- Le rendu interpole entre deux états ; aucune dune ne saute à l'écran.

### Les outils du joueur

| Outil | Effet | Obtention |
|---|---|---|
| **Claustra** | Palissade qui freine le vent : le sable s'y amasse | Mission 1.2 |
| **Voile déflectrice** | Oriente le vent | Mission 2.2 |
| **Ancre de roche** | Fixe une zone | Mission 2.3 |
| **Ventail** | Concentre le vent : creuse | Mission 3.6 |
| **Appel du vent** | Accélère le temps du sable quelques secondes, autour de vous | Mission 1.2 |

### Ce qu'on fait avec
Lever une rampe pour franchir une faille, dévoiler un puits ou une épave, abriter un village, barrer la route d'un convoi, enfouir un câble, détourner une coulée, creuser un chenal pour son char.

**L'aperçu.** Avant d'appeler le vent, une **dune fantôme** montre le résultat : la même simulation, jouée en avance. L'aperçu et le réel donnent exactement la même grille.

**Jamais de blocage** : si le joueur ensevelit un objectif, le vent peut le dévoiler de nouveau, et un « rendre au désert » restaure l'état du dernier point.

## 6. La voile des sables

Un char à voile, sur roues ou patins, piloté au vent.

- Vent réel et **vent apparent** ; allures lisibles : près, travers, portant. On ne remonte pas droit dans le vent, on tire des bords.
- Réglage de la voile au pouce, gîte, roulis, dérapage, rattrapage.
- **Le sol compte** : sel rapide, sable mou qui freine, basalte qui casse, face d'avalanche qui emporte.
- **Sauts de crête** : on prend de l'air au sommet d'une dune, on se réceptionne dans la pente.
- Dégâts visibles et réparables : voile déchirée, mât, essieu.
- Option de réglage automatique de la voile.

| Char | Type | Force | Faiblesse | Obtention |
|---|---|---|---|---|
| **La Teigne** | Monoplace rafistolé | Maniable | Fragile | Mission 1.1 |
| **La Mule des vents** | Cargo à deux mâts | Grande soute | Lourde | Partie I |
| **La Sauterelle** | Patins à ressorts | Sauts | Instable au travers | Partie II |
| **La Vaillante** | Trois-roues de course | Vitesse | Peu de soute | Partie II ou boutique |
| **L'Aile-de-Raie** | Voile rigide | Remonte mieux au vent | Exigeante | Partie III ou boutique |
| **La Barge** | Abri roulant | Tient dans la tempête | Lente | Partie III ou boutique |
| **Le Cerf-volant porteur** | Aile à main | Franchir les failles | Besoin de vent | Partie II ou boutique (modèle long) |

## 7. La foudre et la tempête

Une tempête est un événement en quatre temps, chacun lisible sans texte.

| Phase | Signes | Ce qu'on fait |
|---|---|---|
| **Annonce** | Les Voiliers descendent, le poil de Grésil frémit, l'horizon brunit | Choisir son terrain, planter |
| **Front** | Mur de sable, vent qui tourne | Manœuvrer, s'éloigner des tiges |
| **Cœur** | Visibilité faible, feux de Saint-Elme sur les mâts | S'abriter ou braver pour replanter |
| **Traîne** | Calme, verre tiède | Moissonner avant les Glaneuses |

### La pêche à la foudre
- **Où planter** : hauteur, nature du sable, distance entre tiges. Vous pouvez d'abord **façonner une dune** pour y attirer les éclairs.
- **Combien risquer** : chaque tige de plus rapporte davantage et rapproche le danger.
- **La charge** monte à l'écran par le monde : crépitements, cheveux qui se lèvent, Grésil. Un éclair près de vous étourdit et fait perdre la récolte en main ; il ne tue pas.
- **Le verre** prend une forme et une couleur selon le sable frappé : blanc, ocre, noir. Les combinaisons rares demandent de déplacer du sable d'une région à l'autre.

Les fulgurites existent vraiment ; qu'elles stockent de l'énergie est **notre invention**.

## 8. Vivre dans le désert

La survie ajoute du sens, jamais de la corvée.
- **L'eau** : filets à brume à l'aube, citernes, partage. Manquer d'eau raccourcit l'effort, sans fin de partie soudaine.
- **La chaleur** : ombre, voiles tendues, voyage de nuit.
- **Se repérer** : le Cerceau, les étoiles, le sens des rides du sable qui indique le vent.
- **Les miroirs** : envoyer et lire des messages lumineux, un petit langage qu'on apprend vraiment.
- **Le campement** : un terrain qu'on aménage et qu'on protège du sable avec ses propres claustras.

### Les créatures

| Créature | Allure | Comportement à apprendre |
|---|---|---|
| **Les Voiliers** | Grandes bêtes planeuses à membrane dorsale | Descendent avant la tempête ; leur sillage porte votre voile |
| **Le Grand Voilier** | Membrane de 200 mètres | Migre avec les orages ; la Compagnie le harponne |
| **Les bancs** | Petits nageurs du sable qui filent en groupe | Indiquent le sable profond et mou |
| **Les citernières** | Coléoptères gros comme des barques, carapace perlée de brume | Mènent à l'eau |
| **Les tisse-sel** | Araignées qui cimentent la croûte | Leurs zones portent les chars lourds |
| **Le Grésil** | Votre compagnon | Sent la charge |

## 9. Affrontements et grands moments

On se bat peu et toujours d'une façon propre au désert.
- **En char** : grappins, coupures d'écoute, jets de sable, priver l'adversaire de vent en se plaçant devant lui.
- **À pied** : discrétion, miroir-leurre, fumée de sable, lance à impulsion qui étourdit les machines et désarme.
- **Avec le paysage** : ensevelir une Glaneuse, faire s'écrouler une crête devant un convoi, sans écraser personne.

| Grand moment | L'idée |
|---|---|
| La première Glaneuse | La faire s'enliser en sculptant le sable sous elle |
| Le dirigeable remorqueur | L'aborder au cerf-volant |
| Le harpon du Grand Voilier | Couper les câbles en plein vol sans blesser la bête |
| Dario dans la tempête | Une régate sous la foudre, où lire le vent bat la puissance |
| La charge des portiques | Lever un rempart de dunes en une nuit |
| L'Aiguille | Retourner la foudre artificielle contre ses propres câbles |

## 10. La campagne : une trilogie de 30 missions

Trois parties de dix missions. Chacune a son titre, sa lumière, sa mécanique nouvelle et une vraie fin. Une mission est une donnée : région, moment du ciel, vent, outils autorisés, objectifs, événements, points de reprise, récompenses, textes. Chacune note 3 étoiles : objectif, élégance (peu d'outils, belle trajectoire), secret trouvé.

### Première partie : La Concession
*Ocre et aube. Une arrivante apprend un métier, puis perd tout.*

| # | Mission | Contenu | Nouveauté |
|---|---|---|---|
| 1.1 | La première foudre | Trouver la concession, affronter un premier orage | Tranche verticale |
| 1.2 | Le puits sous la dune | Dévoiler le puits de votre mère | Claustra, appel du vent |
| 1.3 | La Teigne reprend le vent | Réparer le char et rallier Port-aux-Mâts | Voile |
| 1.4 | Les filets d'aube | Sauver l'eau du village avant le soleil | Brume |
| 1.5 | La moisson | Première vraie campagne de tiges | Risque et récolte |
| 1.6 | Trois éclats | Apprendre les miroirs avec Kessa | La Rumeur |
| 1.7 | Les Glaneuses | Défendre sa récolte | Enlisement |
| 1.8 | La nuit rouge | S'infiltrer à l'Aiguille pendant l'éclipse et en faire sortir Ivole | Discrétion |
| 1.9 | La saisie | La Compagnie confisque la concession : sauver ce qu'on peut | Poursuite |
| 1.10 | Le mur | La tempête artificielle vous avale ; au village, on ne retrouve qu'un lambeau de voile | Fin de partie |

### Deuxième partie : La Voix des miroirs
*Nuit et verre. Laissée pour morte, Maren apprend le désert profond et revient.*

| # | Mission | Contenu | Nouveauté |
|---|---|---|---|
| 2.1 | Sans eau | Survivre avec Grésil | Se repérer |
| 2.2 | La leçon d'Oriane | Façonner une rampe pour passer la faille | Voile déflectrice |
| 2.3 | La caravane ensevelie | Creuser avec le vent sans l'effondrer | Ancre de roche |
| 2.4 | La migration | Suivre les Voiliers jusqu'à la Verrière | Sillage porteur |
| 2.5 | Ma propre voile | Le rite des Sillons : coudre sa voile et traverser seul un orage, jusqu'à la dernière balise de votre mère | Initiation |
| 2.6 | Le pacte des mâts | Abriter trois villages de la tempête et de la charge des portiques | Sculpture à grande échelle |
| 2.7 | Le remorqueur | Monter à bord d'un dirigeable | Abordage |
| 2.8 | Couper les câbles | Libérer le Grand Voilier | Vol |
| 2.9 | La régate de Dario | Duel dans l'orage | Course sous la foudre |
| 2.10 | La tour prise | Retourner la foudre contre l'Aiguille ; les miroirs vous donnent un nom | Fin de partie |

### Troisième partie : Le Poids du vent
*Blanc et pourpre. Cinq ans plus tard, Maren tient la tour, et l'on agit en son nom.*

| # | Mission | Contenu | Nouveauté |
|---|---|---|---|
| 3.1 | La place pleine | Rentrer au village sous des milliers de voiles à votre signe | La légende pèse |
| 3.2 | Ceux qui parlent pour vous | Des fidèles ont saisi un village : le rendre sans violence | Désarmer les siens |
| 3.3 | Les lampes froides | Des hôpitaux lointains s'éteignent : faire partir une livraison | Négocier par miroirs |
| 3.4 | La flotte des voiles | Mener dix chars à distance | Tactique |
| 3.5 | Le complot | Déjouer un sabotage monté par d'anciens alliés | Enquête |
| 3.6 | La boîte noire | Exhumer une nef et apprendre ce que les colons ont enterré | Ventail |
| 3.7 | La roue qui dort | Trouver la Noria sous 40 mètres de sable | Vaste excavation |
| 3.8 | Cassandre | La revoir, et l'écouter avoir en partie raison | Choix |
| 3.9 | La tempête de votre nom | Vos fidèles rallument l'Aiguille : la traverser | Tout ce qu'on sait |
| 3.10 | Ce qui reste du vent | Décider du pouvoir et de la pluie | Final |

### La Rumeur
Après les missions marquantes, **les miroirs racontent ce que vous avez fait, et ils exagèrent.** Vous avez sauvé six personnes : on dit soixante. Vous répondez en composant un message : **confirmer, corriger ou vous taire.**
- Une légende qui grandit apporte des alliés, des tiges prêtées, des villages ralliés.
- Elle apporte aussi des fidèles qui décident à votre place dans la troisième partie, et qui changent les missions 3.2, 3.5 et 3.9.
- Aucune jauge : la Rumeur se voit sur les voiles peintes, s'entend dans les chants, se lit dans la façon dont on vous salue.

Chaque effet est une donnée testée ; toutes les combinaisons mènent à la mission 3.10.

### Trois fins
- **La régence** : vous gardez la tour et le vent. La paix tient, et votre légende devient la loi.
- **La pluie** : la Noria tourne. En une génération Ysarre verdit ; le verre, les Voiliers et votre pouvoir s'éteignent ensemble.
- **La voile vide** : un matin, on ne trouve plus que votre voile. Les villages se gouvernent eux-mêmes. Demande les alliances de la partie III et une Rumeur que vous avez su corriger.

Aucune n'est présentée comme la seule juste. L'épilogue montre ce que chaque personnage devient.

### Écriture
Dialogues courts. Chaque partie finit sur une image et une question. Les personnages vieillissent et changent d'avis d'une partie à l'autre. Les indices sur la mère de Maren se lisent dans le paysage avant de se dire. Donne-moi le texte d'une partie avant de la produire.

## 11. Les quêtes secondaires

| Quête | Donneur | Région | Objectif | Récompense |
|---|---|---|---|---|
| Le courrier des sables | Poste | Toutes | Livrer avant l'éclipse | Perles |
| La voile de l'aïeule | Famille | Port | Retrouver les pièces d'une voile | Peinture |
| Le puits qui chante | Enfants | Chantantes | Comprendre le grondement | Secret |
| Mirage ou village | Voyageur | La Blanche | Vérifier | Carte |
| Le verrier | Artisan | Verrière | Cueillir sans briser | Perles |
| La citernière perdue | Éleveuse | Faille | La ramener à l'eau | Eau |
| Courses du dimanche | Coureurs | La Blanche | Chronos | Pièces |
| Le sel du marchand | Caravanier | La Blanche | Cargaison intacte | Réputation |
| Les tiges volées | Voisin | Dents | Suivre les traces avant le vent | Outil |
| Le jardin sous cloche | Botaniste | Port | L'abriter du sable | Plantes |
| La cloche des nefs | Gardien | Cimetière | La dégager | Relique |
| Les miroirs brouillés | Kessa | Trois villages | Rétablir un relais | Alliés |
| L'ouvrier en fuite | Sa sœur | Aiguille | Le cacher | Informateur |
| Le nid du Voilier | Oriane | Faille | Observer sans déranger | Cerf-volant |
| Concert de dunes | Musicienne | Chantantes | Faire s'écrouler dans l'ordre | Morceau |
| La tombe de sable | Vieil homme | Dents | Dévoiler avec douceur | Histoire |
| La course au Cerceau | Tobiah | Toutes | Parcours de nuit | Voile |
| Verre noir | Collectionneuse | Dents | Faire frapper le basalte | Perles |
| Le pont des vents | Villageois | Faille | Façonner un passage durable | Raccourci |
| L'éclipse du peintre | Peintre | Toutes | Atteindre un point de vue à l'heure | Image |
| La dette | Contremaître | Aiguille | Effacer un registre | Alliés |
| Le Grésil orphelin | Voyageuse | Verrière | Le ramener à sa portée | Lien |
| Les bornes anciennes | Ivole | Toutes | Relever douze stations météo | Prévisions |
| La lettre de maman | Personne | Nefs | Assembler des fragments | Fin enrichie |

**Collections** : 40 pages du journal des colons, 25 formes de verre, 12 dunes chantantes, 20 croquis de créatures.

## 12. La tranche verticale : mission 1.1, « La première foudre »

**Durée** : 10 à 12 minutes. **Ciel** : fin de jour, éclipse, orage, nuit. **Lieu** : la concession de la mère de Maren.

| Temps | Événement | Ce que le joueur apprend | Moment fort |
|---|---|---|---|
| 0:00 | Une corde claque, une oreille se dresse : Grésil vous réveille sous une voile | Regarder, se lever | Le Cerceau remplit le ciel |
| 0:45 | La Teigne à moitié ensevelie | Creuser à la main, puis voir le vent finir le travail | Le sable coule comme de l'eau |
| 2:00 | Premier bord sur les crêtes | Barre et voile | Premier saut |
| 3:30 | Les Voiliers passent très bas | Suivre | Leur ombre glisse sur les dunes |
| 4:30 | La radio grésille : un orage, dans six minutes | Choisir où planter | La voix de la mère sur une vieille bande |
| 5:30 | Trois tiges, une claustra pour grossir la dune | Planter, façonner | La dune monte sous les yeux |
| 7:00 | Le mur arrive | S'abriter, lire Grésil | L'horizon disparaît |
| 8:30 | La foudre frappe les tiges | Attendre encore ou rentrer | Le verre naît dans un éclair |
| 9:30 | Moisson sous les anneaux | Cueillir | La première branche luit dans les mains |
| 10:30 | Au loin, une tour allume un éclair qui ne s'arrête pas | La suite | Titre : « Fulgure » |

**Échec** : reprise au dernier point. **Défi d'étoile** : rapporter les trois verres intacts.

## 13. Progression et économie

- **Une monnaie** : les **perles**, gagnées en jouant et vendues en boutique.
- **Le verre de foudre**, gagné en jouant seulement, améliore chars et outils.
- **Outils du sable** : appris par l'histoire, jamais achetés.
- **Chars** : mât, voile, patins, soute, 3 rangs, visibles.
- **Équilibre** : tout objet de la boutique s'obtient aussi en jouant. Vise 2 à 6 heures de jeu pour un char et vérifie ce rythme par simulation.
- Ni énergie, ni attente artificielle.

## 14. Connexion, sauvegarde et statistiques

**Service** : Google Play Jeux sur Android, Game Center sur iOS. Aucun compte maison, aucune adresse e-mail demandée.

### Règles
- Connexion tentée au démarrage, sans écran bloquant. Refusée ou absente, le jeu continue ; un bouton dans les réglages permet de réessayer.
- La **sauvegarde locale fait foi** pendant le jeu (versionnée, écrite à chaque point de reprise et à la mise en arrière-plan).
- La **copie dans le nuage** est envoyée à la fin d'une mission, à la mise en arrière-plan et après un achat.
- Scores et succès obtenus hors ligne sont mis en file et renvoyés.
- **Fusion sans perte** entre appareils : meilleure étoile et meilleur temps de chaque mission, union des déblocages, compteurs par appareil qui ne font que croître. Le solde de perles est la somme des gains moins la somme des dépenses de tous les appareils, jamais « le plus grand des deux soldes ».
- Les droits achetés viennent de la boutique (restauration), pas de la sauvegarde.
- Un bouton « effacer mes données » supprime la sauvegarde locale et celle du nuage, avec confirmation.

L'état des dunes modifiées fait partie de la sauvegarde : enregistre la graine, les actions et une grille compressée, et respecte la limite de taille de la copie dans le nuage.

### Statistiques conservées
Temps de jeu, missions et étoiles, distance à la voile, pointe de vitesse, plus long saut, sable déplacé en mètres cubes, tiges plantées, verres récoltés et intacts, tempêtes traversées, créatures observées, rumeurs corrigées, collections, fin obtenue.

Un écran **« Journal de bord »** les présente en carnet relié de toile.

### Succès (24 au total, dont)
Première foudre, Main du vent, Mille mètres cubes, La proue, Sans une déchirure, Voler avec les Voiliers, Nuit sans boussole, Forêt intacte, Les trois sables, Grand Voilier libéré, La lettre, Parole tenue, Les trois fins.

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

## 15. L'écran Classements

| Classement | Mesure | Sens | Période | Équipement |
|---|---|---|---|---|
| Renommée | Étoiles, secrets et collections | Plus haut | Depuis toujours | Libre |
| La course des crêtes | Temps | Plus court | Depuis toujours | **Imposé** |
| La moisson d'orage | Valeur récoltée dans une tempête fixe | Plus haut | Depuis toujours | **Imposé** |
| Le maître des sables | Défi de sculpture : moins d'outils, puis temps | Plus haut | Depuis toujours | **Imposé** |
| La tempête de la semaine | Score sur une tempête à graine fixe | Plus haut | Hebdomadaire | **Imposé** |

La simulation déterministe permet de **rejouer** un score à partir de la suite des actions : garde-la localement et vérifie tout record avant de l'envoyer.

**Écran dessiné dans le style du jeu** (un tableau de miroirs qui s'orientent) : onglets par classement, filtre amis ou monde, les dix premiers, ma ligne et mes voisins, pseudonyme et avatar fournis par la plateforme, compte à rebours, bouton « Relever ce défi », états vide, hors ligne et non connecté. Un bouton ouvre aussi l'interface native. Si une plateforme ne permet pas de lire les scores dans notre écran, affiche l'interface native et dis-le-moi.

Les classements Apple et Google sont séparés : ne promets pas un classement commun sans serveur, et demande-moi avant d'en ajouter un.

Sans serveur, un score envoyé par le téléphone peut être falsifié. Rejette les valeurs impossibles et présente ces classements comme un jeu amical, sans récompense payante.

## 16. Publicité AdMob entre les missions

**Format** : interstitielle.

**Quand** : à chaque passage d'une mission à la suivante. L'écran de résultats s'affiche, le joueur touche « Continuer », la publicité passe, puis la mission suivante se charge.

**Jamais** : au lancement, à la sortie, pendant une mission ou la navigation libre, au milieu d'une tempête ou d'une moisson, sur un point de reprise, après un échec ou un « Recommencer », avant la mission 1.1, deux fois en moins de 120 secondes, ni pour un joueur qui a payé « Sans publicité ».

**Comportement** : préchargée au début de la mission ; si elle n'est pas prête, on passe sans attendre ; sauvegarde avant affichage ; rendu et son suspendus, puis repris ; délai de secours pour ne jamais rester bloqué ; la fermeture mène toujours à la mission suivante.

**Consentement** : formulaire Google UMP pour les régions qui l'exigent, puis demande de suivi d'Apple (ATT) sur iOS. Vérifie l'ordre et les conditions dans la documentation officielle à jour. Sans accord, annonces non personnalisées, et le jeu reste complet. Un bouton « Confidentialité » rouvre les choix.

**Tests** : uniquement les annonces de test en développement. Identifiants de démonstration interstitielle de Google : Android `ca-app-pub-3940256099942544/1033173712`, iOS `ca-app-pub-3940256099942544/4411468910` (ce second est à confirmer sur la page officielle). La bascule vers les vrais identifiants dépend du mode de construction, sur les deux plateformes, et un test échoue si une version de production contient un identifiant de test. Ne clique jamais une annonce réelle.

**Identifiants** : une application AdMob par jeu et par plateforme, sans réutiliser ceux des autres jeux du dépôt. Limite les catégories d'annonces au public visé (13 ans et plus).

## 17. La boutique et les achats intégrés

### Écran, « Le comptoir de Tobiah »
Onglets **Chars, Voiles, Tiges et outils, Tenues et campement, Perles**. Chaque article montre le modèle 3D qu'on fait tourner, un essai sur une piste, ses caractéristiques comparées à l'actuel, **la manière de l'obtenir en jouant**, et le prix fourni par la boutique (jamais écrit en dur). Bouton « Restaurer les achats » visible. Ni fausse promotion, ni compte à rebours de pression.

### Catalogue (prix indicatifs, à me faire valider)

| Identifiant | Type | Contenu | Prix |
|---|---|---|---|
| `ful_sans_pub` | Permanent | Retire les interstitielles | 3,99 € |
| `ful_pack_concession` | Permanent | Sans publicité, voile aux couleurs de la concession, 2 000 perles | 4,99 € |
| `ful_char_vaillante` | Permanent | La Vaillante | 5,99 € |
| `ful_char_raie` | Permanent | L'Aile-de-Raie | 4,99 € |
| `ful_char_barge` | Permanent | La Barge | 3,99 € |
| `ful_cerfvolant_long` | Permanent | Cerf-volant long courrier | 2,99 € |
| `ful_voiles_teintes` | Permanent | Huit voiles peintes | 1,99 € |
| `ful_tige_trident` | Permanent | Trident, trois pointes | 1,99 € |
| `ful_tige_couronne` | Permanent | Couronne, attire de plus loin | 2,99 € |
| `ful_outil_grappin` | Permanent | Grappin long | 1,99 € |
| `ful_outil_lance` | Permanent | Lance à impulsion renforcée | 1,99 € |
| `ful_tenues_vent` | Permanent | Cinq tenues | 2,99 € |
| `ful_campement` | Permanent | Décors du campement | 1,99 € |
| `ful_perles_500` | Consommable | 500 perles | 0,99 € |
| `ful_perles_3000` | Consommable | 3 000 perles | 4,99 € |
| `ful_perles_7000` | Consommable | 7 000 perles | 9,99 € |
| `ful_perles_16000` | Consommable | 16 000 perles | 19,99 € |

Sur l'App Store, un identifiant de produit est unique pour tout le compte développeur : garde le préfixe.

Un achat sert en navigation libre, en rejouant et dans les missions qui n'imposent pas d'équipement. Les défis classés l'ignorent.

### Fiabilité des achats
- Ne livre qu'un achat **confirmé**. Un paiement en attente affiche « en attente » et se livre plus tard.
- Au démarrage et à la reprise : traite les transactions non terminées et écoute les mises à jour (paiement différé, demande à un parent, code promotionnel).
- Jamais de double crédit : journal des transactions déjà livrées.
- Google rembourse un achat non accusé de réception sous trois jours : vérifie par un essai que l'extension le fait, pour les permanents comme pour les consommables.
- Restauration des permanents ; les perles achetées n'expirent jamais.
- Remboursement ou révocation : retire le droit à la prochaine vérification.
- Sans serveur, la validation se fait sur l'appareil et se contourne. Propose-moi une validation côté serveur avant tout succès commercial, sans la mettre en place d'office.
- Si la boutique est injoignable : écran lisible, aucun bouton mort.

## 18. Confidentialité et règles des boutiques

- La publicité, les services de jeu et les achats changent ce qu'il faut déclarer : étiquettes Apple, manifeste de confidentialité, formulaire « Sécurité des données » de Google, politique publiée et liée dans le jeu, qui doit mentionner les interstitielles. Rédige les brouillons ; je valide et je dépose.
- **Apple 4.1** refuse les applications qui copient les autres, et l'emploi du nom ou de la marque d'un autre dans l'icône ou le titre. La fiche de la boutique ne cite jamais *Dune*.
- **Classification Apple** : violence de fantaisie fréquente et violence réaliste peu fréquente, 13+ ; violence réaliste fréquente, 18+. Vise 13+. Remplis le questionnaire honnêtement et dis-moi la note obtenue.
- **Google Play** : ses règles sur la violence n'ont pas été consultées. Lis-les à J0.
- Limite les catégories d'annonces au public visé.

## 19. Direction artistique : hyper réalisme

**Palette** : ocre, rouge de fer, blanc de gypse, noir de basalte, turquoise de l'aube, pourpre des éclipses, et les verres colorés. Pas de voile monochrome sur toute l'image.

### Le sable, premier sujet
- Rides fines qui s'orientent selon le vent, traces qui s'effacent.
- Grains qui scintillent au soleil bas, sans fourmillement.
- Fumée de sable aux crêtes, qui annonce le vent avant qu'on le sente.
- Ombres longues et nettes sur les faces raides ; lumière rebondie chaude dans les creux.
- Raccord invisible entre la zone simulée et le paysage lointain.

### Le ciel
Cerceau et anneaux avec leur ombre, éclipses, étoiles, brume d'aube, mur de tempête volumineux, éclairs qui éclairent le relief et dont le tonnerre arrive après.

### Le verre
Branches translucides, réfraction simulée à bas coût, lueur chargée la nuit.

### La matière des hommes
Toiles rapiécées, cordages, bois de coque, cuivre patiné, métal poncé par le sable du côté du vent. L'usure est placée par la logique.

### Techniques par palier

| Technique | Bas | Moyen | Haut |
|---|---|---|---|
| PBR en espace linéaire, rendu HDR, tons AgX ou ACES | oui | oui | oui |
| Terrain à niveaux de détail concentriques | oui | oui | oui |
| Rides et scintillement du sable | rides | oui | oui, fins |
| Sable soulevé aux crêtes | peu | oui | dense |
| Ombres dynamiques | 1 cascade | 2 cascades | 3 cascades |
| Mur de tempête | plans superposés | plans et bruit | volume à faible résolution |
| Mirage de chaleur, flou de vitesse | non | non | oui |
| Grille simulée | réduite | moyenne | pleine |

La grille réduite du palier bas ne sert jamais aux défis classés : ceux-ci utilisent une même grille sur tous les appareils.

## 20. Références et plans cibles

Avant de modéliser, constitue la planche dans `refs/` : une image de concept par plan (que je valide), des photos libres de droits de dunes, de fulgurites, de chars à voile et d'orages de sable, et mes références. Aucune image tirée d'un film.

| Plan | Mission | Ce que l'image montre |
|---|---|---|
| A « Le réveil » | 1.1 | La voile au premier plan, le Cerceau immense, Grésil |
| B « La crête » | 1.1 | La Teigne en l'air au-dessus d'une dune, traînée de sable |
| C « Le mur » | 1.1 | La tempête, trois tiges minuscules devant |
| D « La forêt de verre » | 2.4 | La nuit, les arbres luisent, les Voiliers passent |
| E « La dune obéit » | 2.2 | Claustra, sable qui monte, dune fantôme |
| F « La proue » | 3.6 | Un vaisseau qui sort du sable au soleil levant |
| G « Le Grand Voilier » | 2.8 | La membrane contre la géante, câbles tendus |
| H « L'Aiguille » | 2.10 | La tour dans les éclairs |
| I « La pluie » | 3.10 | La première goutte sur le sable |
| J « La place pleine » | 3.1 | Des milliers de voiles peintes à votre signe, une seule personne immobile |

Compare capture et plan cible côte à côte, nomme les trois écarts les plus visibles et corrige-les dans cet ordre. Le plan B est la promesse du jeu : ne passe pas J3 sans lui.

## 21. Son et musique

- Le vent renseigne : sa hauteur dit la vitesse, son côté dit la direction. On doit pouvoir naviguer à l'oreille.
- Le sable : crissement selon la nature du sol, **grondement** des dunes qui s'écroulent.
- La voile et le gréement : claquements, tensions, craquements avant la casse.
- La foudre : crépitement qui monte, silence, frappe, tonnerre retardé par la distance.
- Grésil : cinq cris distincts qui ont chacun un sens.
- Musique **originale** : cordes, percussions de bois et de verre, voix des Sillons dans leur langue inventée. Elle se tait souvent.
- Format AAC (`.m4a`), volumes séparés, sous-titres toujours disponibles.

## 22. Commandes, interface, accessibilité

| Moment | Pouce gauche | Droite |
|---|---|---|
| Voile | Barre | Écoute (curseur), grappin, saut, miroir |
| Sable | Déplacer la vue | Poser et orienter un outil, aperçu, appel du vent |
| Tempête et moisson | Manette flottante | Planter, cueillir, s'abriter |

- Manette Bluetooth, mode gaucher, boutons déplaçables, zones de 48 points au moins, plusieurs doigts simultanés.
- **Écrans** : titre, carte (qui se redessine après chaque tempête), journal de bord, atelier, comptoir, classements, réglages (dont confidentialité et restauration des achats).
- Presque pas d'affichage en jeu : le vent se lit sur les fanions et le sable, la charge sur Grésil.
- Accessibilité : réglage automatique de la voile, temps ralenti en sculpture, éclairs atténués et sans clignotement rapide, signaux sonores doublés à l'écran, palette adaptée au daltonisme, taille des textes, passage d'une poursuite après trois échecs.
- Français et anglais dès le départ.

## 23. Architecture technique

### Dépôt
Le dépôt contient d'autres jeux Capacitor, avec publicité et achats déjà en place. Lis leur code et leurs README pour reprendre ce qui marche. Ce jeu vit dans `fulgure/`, avec ses projets `android/` et `ios/`. Ne modifie pas les autres et n'utilise ni leurs identifiants publicitaires ni leurs identifiants de produit.

### Pile
- TypeScript strict, Vite, Vitest.
- `three` en version figée (r188 au 26 décembre 2026 ; vérifie).
- Physique de la voile écrite par toi, pure et testable, posée sur la grille de hauteurs ; Rapier (`@dimforge/rapier3d-compat`, 0.21.0 à la même date) seulement pour les objets et le personnage.
- Simulation de jeu à pas fixe de 60 Hz, interpolée ; le sable avance à sa propre cadence dans son Worker.
- glTF avec compression meshopt, textures KTX2.
- Capacitor : **demande-moi la version à J0.** La 9 exige iOS 16, Android `minSdk` 26 et `targetSdk` 37, Node 24 et Xcode 27. La 8, celle des autres jeux, accepte Node 22 et Xcode 26.
- Extensions à vérifier dans leur version actuelle : `@capacitor-community/admob`, `@capgo/native-purchases`, `@capacitor/preferences`.

### Les trois risques techniques, à traiter en premier
1. **Le sable** : vitesse du calcul, déterminisme, envoi de la grille à la carte graphique sans à-coup.
2. **La voile sur un sol qui bouge** : le char ne doit ni traverser une dune qui monte, ni décoller quand elle descend.
3. **La tempête sur téléphone** : transparences superposées et remplissage.

### Moteur de rendu : à trancher à J3 par la mesure
La documentation de la r188 qualifie `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux ne partagent ni matériaux ni post-traitement. Construis la même dune au soleil rasant avec tempête dans les deux, mesure sur un iPhone et un Android réels, consigne la décision. À égalité, choisis `WebGLRenderer`. Le sable reste calculé sur le processeur dans les deux cas.

### Pièges des WebViews
- Un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo de mémoire graphique, sans appeler `onDeviceLost`. Charge région par région, libère ce que tu quittes, prévois un chien de garde.
- Une publicité ou un écran d'achat met l'application en arrière-plan : sauvegarde avant, et survis à un rechargement de la WebView.
- Sur Android, gère `onRenderProcessGone`.
- Vise 60 images par seconde ; ne promets pas 120.

### Organisation proposée
```
fulgure/src/
  core/        boucle, temps, entrées, événements, sauvegarde, fusion
  sand/        grille, vent, transport, avalanches, aperçu (pur, Worker)
  sail/        aérodynamique, contact au sol, dégâts (pur)
  sky/         cycle du Cerceau, tempête, foudre
  render/      moteur, terrain, matériaux, ciel, qualité
  actors/      personnages, créatures, machines
  missions/  harvest/  camp/  mirrors/
  services/    interfaces jeu, pub, boutique, consentement
    native/    implémentations Android et iOS
    fake/      simulation pour le navigateur et les tests
  content/  ui/  audio/  i18n/
```

Le jeu ne parle aux services que par leurs interfaces. Aucune allocation dans la boucle.

## 24. Budgets de performance

| | Bas | Moyen | Haut |
|---|---|---|---|
| Images par seconde | 30 stables | 30 à 60 | 60 |
| Ratio de pixels | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 150 | 250 | 350 |
| Triangles visibles | 250 000 | 500 000 | 900 000 |
| Mémoire graphique | 140 Mo | 220 Mo | 340 Mo |
| Un pas de sable, hors fil principal | 8 ms | 6 ms | 4 ms |
| Envoi de la grille modifiée par image | 3 ms | 2 ms | 2 ms |

Points de départ à corriger par la mesure. Le palier moyen inclut l'iPhone 13. Les budgets tiennent avec les extensions de publicité, de boutique et de jeu chargées. Menu en moins de 5 s, région prête en moins de 8 s, 30 minutes sans hausse continue de la mémoire ni chauffe excessive.

## 25. Accueil du joueur

- Aucune fenêtre d'explication avant de jouer : on apprend en faisant.
- Chaque outil du sable a sa salle d'essai à ciel ouvert, où tout se réinitialise d'un geste.
- Une aide propose, après un long blocage, de montrer où poser l'outil, sans le poser à la place du joueur.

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
| Char joué | 30 000 / 10 000 / 2 000 | 2 048 px |
| Personnage principal | 25 000 / 9 000 / 2 000 | 2 048 px, 65 os au plus |
| Personnage secondaire | 12 000 / 4 000 / imposteur | 1 024 px |
| Créature | 15 000 / 5 000 / 800 | 1 024 px |
| Grand Voilier, nefs | 60 000 / 20 000 / 3 000 | Textures répétables |
| Arbre de verre | 3 000 / 900 / imposteur | Atlas commun |

Chaîne : image de concept, modèle Blender construit par script, revue de silhouette, export GLB, contrôle automatique des budgets. Sources CC0, CC-BY avec crédit, créations maison. Le désert coûte peu d'assets : mets l'effort dans le sable, le ciel, les voiles et les personnages. Moins de 600 Mo installé est la cible.

## 28. Joue à ton propre jeu, puis recommence

### Les prises à prévoir dès J1
- Interface `window.__FULGURE__` en développement : état (position, région, moment du ciel, vent, charge, empreinte de la grille, mission), compteurs (temps d'image, temps du sable, appels, triangles, textures), commandes (se téléporter, régler le vent, poser un outil, avancer de N pas, déclencher la foudre, capturer, forcer une réponse de service).
- Scènes nommées : `reveil`, `crete`, `claustra`, `tempete`, `moisson`, `verriere`, `proue`, `voilier`, `aiguille`, `resultats`, `comptoir`, `classements`.
- Graine fixe et rejeu d'une suite d'actions.
- Une vue de dessus du vent, du transport et des avalanches pour le débogage.

### La boucle
1. Joue avec les vraies commandes, pas seulement depuis une scène préparée.
2. Compose une planche-contact de 12 vues en une image.
3. Enregistre une courte vidéo avec le son ; regarde-la, ou extrais des images.
4. Compare au plan cible.
5. Nomme les trois défauts les plus graves.
6. Corrige, rejoue avec la même graine, compare.
7. Recommence tant qu'il reste du budget.

### Invariants testés automatiquement
- La masse de sable se conserve.
- Même graine et mêmes actions donnent la même empreinte de grille.
- L'aperçu donne la même grille que l'exécution.
- Aucune pente ne dépasse durablement la pente de repos.
- Un champ uniforme de sable sous vent constant forme des dunes qui avancent sous le vent.
- Aucun char ni personnage ne passe sous le sable ; un personnage enseveli est remonté.
- Aucune suite d'actions ne rend une mission infaisable.
- Aucun humain ni aucune créature ne peut mourir.
- Aucune publicité hors d'un passage de mission, ni pour un joueur « Sans publicité ».
- Un achat rejoué deux fois ne crédite qu'une fois ; un achat en attente ne livre rien.
- Deux sauvegardes divergentes fusionnent sans perte ni duplication de perles.
- Un défi classé donne le même équipement et la même grille à tous.
- Sans réseau, sans compte, consentement refusé : on peut finir la mission 1.1.

### Quand je signale un défaut
Je donne une capture, ce que je faisais et la direction du regard. Enregistre ce point de vue, reproduis, corrige, puis ajoute un test.

## 29. Sous-agents

| Rôle | Périmètre | Livrable |
|---|---|---|
| Direction (toi) | Architecture, intégration, arbitrages, revue visuelle | Jalon jouable |
| Sable | Simulation, déterminisme, performance | Module testé et mesuré |
| Voile | Aérodynamique, contact, sensation | Conduite agréable |
| Ciel | Cycle, tempête, foudre, rendu | Orages lisibles |
| Monde | Régions, terrain, lumière | Région mesurée |
| Êtres | Personnages, créatures, machines | Modèles et licences |
| Récit | Missions, dialogues, quêtes | Données validées |
| Services | Jeu, pub, boutique, sauvegarde | Interfaces, simulations, tests |
| Son | Vent, sable, musique, voix | Fichiers et mixage |
| Testeur | Joue, capture, signale ; ne corrige pas | Défauts classés |

Chaque sous-agent reçoit son budget, son plan cible, son dossier et ses formats. Vérifie toi-même avant d'intégrer.

## 30. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, risques, carte de la concession, récit de la mission 1.1, images de concept | J'ai validé le plan et les images |
| J1 Le sable vivant | Simulation, claustra, aperçu, sur un rendu simple | Les invariants du sable passent et façonner une dune amuse, sur un vrai téléphone |
| J2 La voile | La Teigne sur des dunes mouvantes | Naviguer 5 minutes sans but est un plaisir |
| J3 L'image | Plans A et B atteints, choix du moteur | Les captures convainquent, budgets tenus |
| J4 La tempête | Un orage complet et la moisson | On hésite vraiment à rentrer |
| J5 Tranche verticale | Mission 1.1 complète | Jouable de bout en bout sur Android et iOS |
| J6 Services | Connexion, sauvegarde, classements, publicité, boutique | Tous les parcours passent avec les comptes de test sur les deux plateformes |
| J7 Partie I | Missions 1.2 à 1.10 | Jouable et notée, avec sa fin |
| J8 Partie II | Missions 2.1 à 2.10 | Chaque mission finissable |
| J9 Partie III | Missions 3.1 à 3.10, la Rumeur aboutie | Les trois fins atteignables |
| J10 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J11 Publication | Icônes, fiches, déclarations | Versions de test internes livrées |

Arrête-toi à la fin de chaque jalon jusqu'à J6 inclus. Les interfaces de services (section 23) existent dès J1 en version simulée.

**Si J1 échoue** (le sable est trop lent ou sans plaisir), arrête et propose-moi : une grille plus grossière, des zones sculptables limitées, puis un autre cœur de jeu. Ne construis rien par-dessus un sable qui ne marche pas.

**La trilogie peut sortir en trois fois** : la partie I d'abord, complète avec sa fin, puis II et III en mises à jour. **Si le périmètre ne tient pas**, coupe dans cet ordre, avec mon accord : quêtes secondaires, chars, créatures, missions par partie. Ne sacrifie jamais le sable vivant, la voile, la tempête ni la fiabilité des achats.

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
3. Dessine la carte de la concession avec le sens du vent et les dunes.
4. Décris ta simulation du sable : règles, taille de grille, budget de calcul, façon de la tester.
5. Produis les images de concept des plans A, B et C, ou décris-les précisément si tu n'as pas de générateur d'images.
6. Rends le plan de J1 à J6, les risques classés, l'arborescence et les questions dont la réponse change le plan.
