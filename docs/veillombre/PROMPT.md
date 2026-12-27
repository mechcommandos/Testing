# VEILLOMBRE : prompt de réalisation

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Vos références.** Déposez dans `docs/veillombre/refs/` des images, des clips ou l'adresse d'un jeu dont la sensation vous plaît.
> **Durée.** Le prompt fixe un temps minimum par jalon. Dans Codex, activez le mode Persistent. Avec un autre agent, relancez la session tant que le budget n'est pas consommé. Un long budget coûte plus de jetons.
> **Vos actions.** La section 26 liste ce que vous seul pouvez faire dans les consoles Apple, Google et AdMob.
> **Titre.** « Veillombre » est un titre de travail. Sa disponibilité comme marque n'a pas été vérifiée.
> **Base.** Les ressources relayées par Nader Dabit le 18 décembre 2026 (analyse dans `docs/saltwake/ANALYSE-TWEET.md`).

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es directeur technique, directeur artistique, game designer principal, scénariste et développeur senior 3D temps réel. Tu vas réaliser **VEILLOMBRE**, un jeu d'aventure et de magie au rendu hyper réaliste, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Le joueur, apprentie sorcière ou apprenti sorcier, étudie dans un collège bâti sur le corps d'un géant de pierre endormi. Il **dessine ses sorts du bout du doigt**, **détache son ombre** pour aller là où son corps ne peut pas, élève une créature, plane au-dessus des vallées et affronte l'homme qui veut abolir la nuit. Il se connecte avec Game Center ou Google Play Jeux, se compare aux autres dans des classements, voit une publicité entre deux missions et peut acheter des équipements dans une boutique.

**La qualité demandée, sans ambiguïté.** Une capture doit passer pour le photogramme d'un grand film fantastique : flamme des bougies sur la pierre mouillée, buée dans l'air froid, neige qui s'accroche aux mousses, vitraux qui colorent la poussière, un géant dont on voit les paupières au fond du brouillard. Des couloirs en boîtes, des sorts en boules de lumière interchangeables, des élèves figés ou un air de dessin animé sont des échecs, même si tout fonctionne.

**L'exigence de design.** Chaque mécanique doit surprendre une fois, puis se maîtriser. Si une idée pourrait figurer telle quelle dans n'importe quel jeu de magie, cherche mieux.

### Budget de temps

| Jalon | Temps de travail minimum |
|---|---|
| J0 Cadrage | Pas de minimum |
| J1 Le Tracé | 8 heures |
| J2 L'image | 10 heures |
| J3 L'Ombre | 8 heures |
| J4 Duel et créature | 6 heures |
| J5 La tranche verticale | 8 heures |
| J6 Connexion, classements, publicité, boutique | 6 heures |

- Livre une version jouable le plus tôt possible, puis améliore-la sans attendre mon retour. Je peux te réorienter en cours de route.
- Quand les critères du jalon sont atteints et qu'il reste du temps, continue à corriger ce que montrent tes captures.
- N'arrête avant que si tu es bloqué, et dis pourquoi.
- À la fin du jalon, arrête-toi et montre-moi.

## 1. Règles non négociables

1. **Œuvre originale.** La sorcellerie et le folklore appartiennent à tous ; les œuvres des autres, non. Rien n'est repris de *Harry Potter* ni d'un autre livre, film ou jeu : ni nom, ni lieu, ni créature inventée par un auteur, ni sortilège, ni maisons et cérémonie de répartition, ni sport à balais et balle dorée, ni baguettes, ni cicatrice d'élu, ni musique, ni typographie, ni affiche. En cas de ressemblance, change.
2. **Folklore libre.** Les créatures viennent des légendes populaires françaises, réinterprétées avec nos propres formes.
3. **Personne ne meurt à l'écran.** Un duel finit en désarmant ; une créature s'apaise ou s'enfuit ; seuls les automates se brisent. Aucun sang.
4. **Les héros sont des adolescents** : aucune romance physique, aucun contenu sexuel, aucune cruauté contre un enfant montrée.
5. **Ni alcool, ni tabac, ni jeu d'argent, ni coffre aléatoire.**
6. **Ni discussion en ligne ni texte libre partagé** : les autres joueurs n'apparaissent que par les classements de la plateforme.
7. **Le geste n'exclut personne.** Tout sort peut aussi se lancer sans dessiner (section 23).
8. **Tranche verticale d'abord.** Une seule mission (1.1), finie au niveau de qualité visé, avant tout autre contenu.
9. **Rien n'est « fait » sans preuve.** Capture pour le visuel, chiffre mesuré pour la performance, test pour la logique. Dis ce que tu n'as pas vérifié.
10. **L'argent ne gagne pas les classements.** Tout défi classé impose l'équipement, et la Renommée ne compte que des exploits que l'argent n'accélère pas.
11. **Le jeu marche sans réseau et sans compte.**
12. **Licences tracées** dans `ASSETS.md`, et **données avant code** : glyphes, énigmes, missions, créatures, produits et dialogues sont des fichiers typés et validés.

## 2. Vision

**Pitch.** Automne 1889. Les premières lampes électriques arrivent dans les vallées. La nuit de la fête des lanternes, à Pierrebasse, les ombres quittent les gens. Qui perd son ombre oublie peu à peu qui il est, et votre petite sœur Lou ne vous reconnaît plus. Votre ombre à vous est restée. Et elle parle. Pour comprendre, vous montez à Veillombre, le collège des veilleurs, bâti sur un géant qui dort depuis mille ans.

**La loi du monde, à ne jamais trahir : l'ombre est la mémoire.** La lumière la dessine, l'obscurité la repose. Trop de lumière l'efface.

**Sept piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| Le Tracé | La magie sort de ma main | Glyphes dessinés, tissés à deux, notés |
| L'Ombre | Je pense autrement | Énigmes de lumière et de projection |
| Le Dormeur | Le lieu est vivant | Il respire, bouge, ouvre et ferme des passages |
| La vie au collège | J'y habite | Emploi du temps, cours, amitiés, chambre |
| La créature | Elle me fait confiance | Lien qui grandit, aide dans les énigmes |
| Le vol | Le vide m'appartient | Cape à vent, courants, le souffle du géant |
| Le doute | L'ennemi a une raison | Une nuit abolie : plus de peur, plus de deuil |

**Format.** Paysage. Missions de 6 à 12 minutes avec points de reprise toutes les 2 à 3 minutes. Exploration libre entre les missions. Solo, jouable hors ligne.

**Modèle** : gratuit, avec publicité entre les missions et achats intégrés.

## 3. Le monde : Veillombre et le Dormeur

Le **Dormeur** est un géant de pierre et de mousse couché en travers d'une vallée de montagne, long de 600 mètres. Le collège est construit sur lui et en lui.

| Lieu | Sur le géant | Ce qu'on y fait | Image forte |
|---|---|---|---|
| **La Bibliothèque du Crâne** | La tête | Apprendre, fouiller, les réserves interdites | La lune par les orbites |
| **L'Observatoire** | Le front | Étoiles, secrets du fondateur | Une coupole de cuivre givrée |
| **La Nef des Côtes** | La poitrine | Grande salle, cours, dortoirs | Des arches qui sont des côtes |
| **La Forge du Cœur** | Le cœur | Tailler les calames | Une lueur lente qui bat |
| **Les Poumons** | Sous la nef | Cavernes de vent | La respiration soulève tout |
| **La Tour de la Main** | La main levée | Envol, courses | Cinq tours en guise de doigts |
| **Les Serres des Genoux** | Les genoux | Plantes et bêtes | Verrières embuées |
| **La Barbe** | La barbe | Forêt suspendue de mousses géantes | Brume et lianes |

Autour : **Pierrebasse**, le village aux pieds du géant ; le **Lac des Soupirs** ; la **Forêt des Brumes** ; la **voie ferrée** ; et **Clarté**, la ville neuve sans une seule ombre.

**Le souffle.** Toutes les dix minutes de jeu, le Dormeur inspire puis expire : poussière qui tombe, flammes qui se couchent, portes de pierre qui s'ouvrent, grand courant ascendant pour voler. Le joueur apprend à l'attendre.

**Les saisons** structurent l'histoire : automne doré, neige, dégel, printemps, puis le jour sans fin du solstice. Chaque saison change lumière, météo, sons et passages.

## 4. Personnages

Pour chacun : fiche de données, portrait, modèle 3D, voix, gestes propres, réactions en mission.

### Alix, le personnage joué
Fille ou garçon au choix, 16 ans. Vient de Pierrebasse, apprenti lanternier. Curieux, têtu, protège les petits. Apparence, voix, chambre et calame personnalisables.

### Nuance, votre ombre
Elle a sa propre voix, ses peurs et un humour sec. Elle se souvient de choses que vous n'avez pas vécues : une comptine, une fenêtre, une petite fille. **Elle n'est pas la vôtre.** La révélation est au chapitre 4 : c'est l'ombre d'Aurélien Vaste, qu'il s'est arrachée enfant pour ne plus souffrir de la mort de sa sœur. Sème des indices dès la mission 1.1.

### Les amis

| Nom | Qui | Aide en jeu | Sa quête |
|---|---|---|---|
| **Basile Ferrand** | Fils de ferblantier, maladroit et génial | Invente des lanternes | Oser montrer une invention à son père |
| **Ysolde Kermarrec** | Bretonne qui marchande avec les korrigans | Ouvre leurs chemins | Retrouver ce qu'ils lui ont pris |
| **Naïm Belkacem** | Cartographe du corps du géant | Révèle les passages | Trouver où est son oreille |

### Les maîtres

| Nom | Enseigne | Secret |
|---|---|---|
| **Mère Hortense**, directrice | La veille | Aveugle, elle ne voit que les ombres |
| **Maître Corentin** | Le Tracé | A été l'ami d'Aurélien |
| **Professeure Solange Mirabel** | Les bêtes | Parle aux gargouilles |
| **Gaspard**, concierge | Rien, officiellement | Plus vieux que le collège |

### Les autres
- **Élodie Saint-Rémy**, rivale brillante et fière, qui devient alliée ou adversaire selon vos choix.
- **Aurélien Vaste, « le Lampiste »** : inventeur courtois, bienfaiteur des villes. Ses lampes guérissent la peur et le chagrin. Il croit sincèrement bien faire.
- **La Veuve de Verre** : sa lieutenante, qui garde les ombres volées dans des bocaux.
- **Les Falots** : automates à tête de lampe qui brûlent les ombres.
- **Les Sans-Ombre** : villageois pâles et paisibles qui oublient. On les aide, on ne les combat pas.

## 5. La magie : le Tracé

Les veilleurs n'ont pas de baguette. Ils taillent un **calame**, une plume de roseau, de bois, de corne ou de verre, et **dessinent la lumière dans l'air**.

### Les douze glyphes

| Glyphe | Geste (un seul trait) | En exploration | En duel | Appris |
|---|---|---|---|---|
| **Lueur** | Cercle | Crée une lumière, donc des ombres | Éblouit | 1.1 |
| **Souffle** | Vague | Éteint, pousse, déploie les voiles | Dévie | 1.1 |
| **Braise** | Accent circonflexe (^) | Allume, réchauffe, fait fondre | Frappe | 1.3 |
| **Lien** | Boucle | Attrape et tire | Arrache le calame | 1.4 |
| **Onde** | U | Manie l'eau | Repousse | 2.3 |
| **Pierre** | Carré | Relève un pan de mur | Bouclier | 2.5 |
| **Givre** | Z | Gèle l'eau, fige un mécanisme | Ralentit | 3.1 |
| **Voile** | Spirale | Cache, fait naître la brume | Leurre | 3.3 |
| **Rompre** | V | Brise un sceau ou un verre | Annule un sort | 3.4 |
| **Écho** | Epsilon (ε) | Rejoue ce qui s'est passé ici | Renvoie | 4.2 |
| **Racine** | Angle (L) | Fait pousser et grimper | Entrave | 5.2 |
| **Aube** | Oméga (Ω) | Rend une ombre à son porteur | Dissipe | 6.1 |

### Tisser
Deux glyphes enchaînés en moins de 1,2 seconde se tissent. Vingt tissages à découvrir par l'expérience, notés dans le grimoire. Exemples :

| Tissage | Effet |
|---|---|
| Braise + Souffle | Tourbillon de flammes |
| Onde + Givre | Pont de glace |
| Lueur + Voile | Double lumineux qui attire les Falots |
| Pierre + Lien | Chaîne de pierre |
| Onde + Racine | Croissance soudaine |
| Voile + Souffle | Brouillard qui roule |
| Lueur + Rompre | Éclat : les ombres bondissent à dix fois leur taille |

Un tissage fonctionne partout où ses effets ont un sens. Pas d'énigme à solution unique quand le monde permet mieux.

### La qualité du geste
- La forme et l'élan donnent une note : **hésitant, juste, parfait**. Un tracé parfait renforce l'effet et change le son.
- Le trait reste visible en lumière, avec une texture propre au calame. Un raté grésille et dit pourquoi (trop petit, ouvert, trop lent).
- Pendant le tracé, le temps ralentit à 40 % en exploration, à 70 % en duel.

### La reconnaissance
Écris ton propre reconnaisseur en TypeScript pur (comparaison de points rééchantillonnés, dans l'esprit des algorithmes publics « $1 » et « $Q »), **sensible à l'orientation** pour distinguer ^ de V. Enregistre un corpus de tracés, y compris maladroits, d'enfants et de gauchers si j'en fournis. Objectifs : **95 % de reconnaissance au moins**, et aucune paire de glyphes confondue dans plus de 2 % des cas. Publie la matrice de confusion à J1.

## 6. L'Ombre

La mécanique qui n'appartient qu'à ce jeu. Le joueur touche son ombre : son corps s'immobilise, et il devient **Nuance**.

### Les lois
1. **Pas de lumière, pas d'ombre.** Nuance ne traverse pas le noir.
2. **La distance fait la taille.** Près de la flamme, l'ombre est immense et atteint un levier haut perché ; loin, elle se faufile.
3. **Nuance glisse sur les surfaces éclairées** : sols, murs, plafonds, le flanc d'un meuble. Elle passe les grilles.
4. **Tirer une ombre tire l'objet**, dans la limite de son poids.
5. **La lumière crue la brûle.** Les lampes de Clarté sont ses ennemies.
6. **Le corps reste vulnérable.** On revient d'un toucher.
7. **Si sa lumière s'éteint, Nuance rentre seule.** Jamais de blocage définitif.

### Ce que les énigmes combinent
Déplacer une lanterne, allumer (Braise), souffler (Souffle), créer une lumière (Lueur), attendre le souffle du géant qui couche les flammes, faire grandir une ombre pour fabriquer un pont que Nuance seule peut emprunter, poser deux lumières pour obtenir deux ombres qui agissent à tour de rôle.

Aux chapitres 5 et 6, la règle se renverse : Nuance est prisonnière, puis il n'y a plus de nuit.

### Mise en œuvre
La logique ne dépend **pas** des cartes d'ombre du moteur. Déclare dans les données les surfaces jouables, les lumières et les occultants ; calcule les silhouettes projetées par géométrie ; affiche-les avec un rendu soigné (bords doux, léger décalage vivant). Le résultat doit être déterministe, identique sur tous les téléphones et testable sans affichage.

## 7. La vie à Veillombre

### Une journée
Matin : un cours. Après-midi : exploration ou quête. Nuit : sortir sans être vu, quand les gargouilles rondent. Le joueur avance le temps à son lit.

### Les cours, qui sont aussi des mini-jeux

| Cours | Jeu | Récompense |
|---|---|---|
| Le Tracé | Suivre des motifs de plus en plus exigeants | Glyphes affinés |
| Les Ombres | Énigmes courtes chronométrées | Portée de Nuance |
| Les Bêtes | Approcher, nourrir, soigner sans effrayer | Lien |
| La Distillerie | Doser brumes, rosée et lichens à la température juste | Fioles utiles |
| Les Étoiles | Relier les constellations au calame | Passages de nuit |
| La Cartographie | Lever le plan d'une partie du géant | Raccourcis |

### Les créatures
Au chapitre 2, choisissez l'un des trois œufs ; les autres se gagnent plus tard.

| Créature | Allure | Aide | Caractère |
|---|---|---|---|
| **La Vouivre** | Petit serpent ailé portant un rubis | Éclaire les lieux noirs, donne des ombres rouges | Jalouse de sa pierre |
| **Le Drac** | Bête d'eau qui change de forme | Nage, ouvre sous l'eau | Farceur |
| **Le Dahu** | Chamois aux pattes inégales | Grimpe les pentes, flaire les chemins cachés | Tourne toujours du même côté |

Le lien grandit par le soin et le jeu, jamais par l'argent. Une créature négligée boude ; elle ne souffre ni ne meurt.

**Le reste du bestiaire** : les Korrigans (marchandages), la Dame Blanche du lac (énigmes), les Gargouilles (rondes), le Cheval Mallet (qui égare les voyageurs), la Coquecigrue (introuvable), la Chasse sauvage (tempête de cavaliers), la Tarasque (colosse à carapace). Chacun a une règle de comportement que le joueur peut apprendre et exploiter.

### Le vol
Une **cape à vent** se déploie avec Souffle. On plane, on plonge pour prendre de la vitesse, on remonte dans les courants des cheminées, des falaises et du géant. Deux pouces : incliner et freiner. Sensation d'abord : tissu qui claque, champ de vision qui s'ouvre, nuages traversés.

### La chambre et les amitiés
Une chambre à décorer. Des conversations à choix, courtes, qui changent l'aide reçue et la fin. Aucune amitié ne s'achète.

## 8. Duels et grands adversaires

### Le duel d'encre
Face à face, en temps réel et lisible : **le glyphe adverse se dessine dans l'air avant de partir**. Le joueur répond par le bon contre, esquive d'un glissé, ou tisse plus vite. Une jauge d'aplomb ; à zéro, le calame tombe. Douze adversaires aux styles distincts : l'un feinte, l'autre tisse, un troisième efface votre lumière.

| Sort adverse | Contre |
|---|---|
| Braise | Onde |
| Onde | Givre |
| Givre | Braise |
| Lien | Rompre |
| Lueur | Voile |
| Voile | Souffle |

### Les grands adversaires, chacun avec une idée

| Adversaire | L'idée |
|---|---|
| La Tarasque | Éveillée par une lampe : l'éteindre et l'apaiser, pas la blesser |
| Le Cheval Mallet | Une poursuite où le décor ment |
| La Veuve de Verre | Elle utilise les ombres volées : Rompre les bocaux et rendre chacune |
| La Chasse sauvage | Duel en plein vol dans l'orage |
| La Gargouille mère | Elle ne voit que ce qui bouge dans la lumière |
| La Grande Lampe | Toutes les ombres disparaissent : en fabriquer une avec des amis |
| Le Lampiste | Un duel, puis une conversation menée au calame |

## 9. La campagne : 6 chapitres, 30 missions

Une mission est une donnée : saison, heure, lieu, glyphes disponibles, objectifs, événements, points de reprise, récompenses, textes. Chacune note 3 étoiles : objectif, élégance (tracés et détours), secret trouvé.

| # | Mission | Contenu | Nouveauté |
|---|---|---|---|
| **1. Automne : les ombres s'en vont** | | | |
| 1.1 | La nuit des lanternes | Les ombres quittent Pierrebasse | Tranche verticale |
| 1.2 | La montée | Escalader le géant jusqu'au collège pendant qu'il respire | Le souffle |
| 1.3 | Le calame | Tailler sa plume à la Forge du Cœur | Braise |
| 1.4 | Premier cours | Duel d'essai contre Élodie | Duel, Lien |
| 1.5 | La réserve du Crâne | Voler un livre de nuit avec Nuance, sous l'œil de la Gargouille mère | Énigme longue |
| **2. Brumaire : la créature** | | | |
| 2.1 | L'œuf | Descendre dans la Barbe et choisir | Créature |
| 2.2 | La première voile | S'élancer de la Tour de la Main | Vol |
| 2.3 | Le marché des korrigans | Négocier une mémoire contre un chemin | Onde |
| 2.4 | La Dame du lac | Trois énigmes sous la lune | Reflets |
| 2.5 | La Tarasque | Une lampe l'a réveillée | Grand adversaire, Pierre |
| **3. Hiver : le Lampiste** | | | |
| 3.1 | Traces dans la neige | Suivre une ombre qui marche seule ; le Cheval Mallet brouille la piste | Givre |
| 3.2 | Le train de verre | Infiltrer le convoi des bocaux | Décor mobile |
| 3.3 | La foire de Clarté | Première visite de la ville sans ombre | Voile |
| 3.4 | Le cabinet des bocaux | Rendre les ombres de dix personnes | Rompre |
| 3.5 | La Chasse sauvage | Fuir puis combattre dans le ciel d'orage | Duel en vol |
| **4. Dégel : la mémoire** | | | |
| 4.1 | Lou | Aider votre sœur à retrouver un souvenir | Mission sans combat |
| 4.2 | Ce que les murs ont vu | Rejouer le passé de Maître Corentin | Écho |
| 4.3 | Dans les poumons | Traverser les cavernes au rythme du géant | Vent |
| 4.4 | Le fondateur effacé | La vérité sur Nuance | Révélation |
| 4.5 | La Veuve de Verre | Affronter la collectionneuse | Grand adversaire |
| **5. Printemps : le siège** | | | |
| 5.1 | Les Falots aux portes | Défendre le collège la nuit | Tissages en chaîne |
| 5.2 | Les serres qui mordent | Réveiller les plantes | Racine |
| 5.3 | La vallée debout | Rallier korrigans, gargouilles et villageois | Alliés |
| 5.4 | Sans Nuance | Elle est prise : jouer sans ombre, puis la délivrer | Règle renversée |
| 5.5 | La nuit trahie | Un choix d'Élodie, ou le vôtre | Embranchement |
| **6. Solstice : le jour sans fin** | | | |
| 6.1 | Le matin blanc | Plus de nuit : créer ses propres ombres | Aube |
| 6.2 | Au-dessus de la lumière | Vol vers Clarté | Grande traversée |
| 6.3 | La ville blanche | Infiltration où la lumière est le danger | Énigmes inversées |
| 6.4 | La Grande Lampe | Toute l'équipe fait une seule ombre | Coopération |
| 6.5 | L'homme sans ombre | Duel, puis choix | Final |

### Trois fins
- **Rendre** : Nuance retourne à Aurélien, qui se souvient et éteint ses lampes. Vous la perdez.
- **Garder** : vous le battez et gardez Nuance. Les ombres reviennent ; lui reste vide.
- **Réveiller** : le Dormeur se lève et la nuit retombe sur tous. Le collège est à rebâtir dans la vallée. Demande l'aide gagnée à la mission 5.3.

Aucune n'est présentée comme la seule juste.

### Écriture
Dialogues courts, jamais plus de trois répliques sans que le joueur agisse. Chaque chapitre finit sur une image et une question. Donne-moi le texte du chapitre avant de le produire.

## 10. Les quêtes secondaires

| Quête | Donneur | Lieu | Objectif | Récompense |
|---|---|---|---|---|
| Le chat de la directrice | Mère Hortense | Nef | Suivre son ombre, pas lui | Secret |
| Lettres perdues | Facteur | Pierrebasse | Les rendre à des gens qui oublient | Amitié |
| La fuite des bougies | Gaspard | Dortoirs | Rattraper des cires vivantes | Écus |
| La coquecigrue | Ysolde | Partout | La photographier, si elle existe | Titre |
| L'horloge du front | Naïm | Observatoire | Remettre les rouages | Raccourci |
| Théâtre d'ombres | Élèves | Nef | Jouer une pièce avec Nuance | Tenue |
| Les bocaux du grenier | Solange | Serres | Trier sans ouvrir le mauvais | Fiole |
| La gargouille enrhumée | Gargouille | Toits | La réchauffer | Alliée |
| Les lanternes de Basile | Basile | Forge | Tester des inventions | Lanterne |
| Le moulin figé | Meunier | Vallée | Dégeler sans casser | Écus |
| Duels du soir | Élèves | Toits | Tournoi secret | Calame |
| La cloche engloutie | Pêcheur | Lac | Plonger avec le Drac | Relique |
| Les champignons qui chantent | Cuisinière | Barbe | Les accorder | Recette |
| Une fenêtre pour Nuance | Nuance | Partout | Retrouver ses souvenirs | Indices |
| Le géant a mal | Solange | Genoux | Retirer un câble électrique | Passage |
| Le dernier allumeur | Vieil homme | Pierrebasse | Rallumer les réverbères à huile | Réputation |
| Constellations manquantes | Professeur | Observatoire | Les redessiner | Cape |
| Le miroir qui retarde | Élodie | Côtes | Comprendre son reflet | Alliance |
| Le troupeau dans la brume | Bergère | Forêt | Guider avec Lueur | Écus |
| La route du Cheval Mallet | Voyageurs | Forêt | Ne pas se laisser égarer | Secret |
| Le herbier de minuit | Solange | Serres | Cueillir à la bonne ombre | Fioles |
| La porte sans serrure | Personne | Crâne | Énigme en plusieurs saisons | Salle cachée |
| Raccommoder un vitrail | Sacristain | Nef | Reconstituer la lumière colorée | Décor |
| Le silence de Gaspard | Gaspard | Cœur | Découvrir qui il est | Fin enrichie |

**Collections** : 40 pages du fondateur, 30 estampes de créatures, 12 encres rares, 7 souffles du géant à entendre depuis des lieux précis.

## 11. La Course aux Lanternes

Le sport du collège. À la nuit, des centaines de lanternes de papier s'élèvent du lac. Les coureurs planent à travers elles.
- Une lanterne traversée donne de l'élan et des points ; les **dorées** montent vite et demandent de lire le vent.
- On peut souffler une lanterne devant un rival, au risque de perdre son élan.
- Trois épreuves : contre la montre, moisson de lanternes, poursuite.
- Les rivaux ont des trajectoires et des fautes crédibles, pas de rattrapage truqué.

## 12. La tranche verticale : mission 1.1, « La nuit des lanternes »

**Durée** : 10 à 12 minutes. **Saison** : automne, crépuscule puis nuit. **Lieu** : Pierrebasse, aux pieds du Dormeur.

| Temps | Événement | Ce que le joueur apprend | Moment fort |
|---|---|---|---|
| 0:00 | Alix accroche des lanternes, Lou sur ses épaules | Marcher, toucher | Le village doré, une colline qui ressemble à un visage |
| 1:30 | Lou veut la sienne : une vieille femme tend un calame | Premier glyphe, Lueur | La lumière naît au bout du doigt |
| 3:00 | Une lampe électrique s'allume sur la place | Observer | Tous applaudissent ; les ombres tremblent |
| 3:45 | Les ombres se détachent et s'enfuient | Poursuivre | Des silhouettes qui courent sur les façades |
| 5:00 | Celle de Lou disparaît dans un grenier fermé | Nuance parle | Votre ombre se retourne vers vous |
| 5:30 | Première énigme : faire une lumière, déplacer la lanterne, atteindre le loquet | L'Ombre | Nuance grandit jusqu'au toit |
| 7:30 | Un Falot garde la ruelle | Souffle, esquive | Sa lampe éteinte, il s'affaisse |
| 9:00 | Le bocal se referme au loin ; Lou demande qui vous êtes | Rien à faire : regarder | Silence |
| 10:00 | La « colline » ouvre un œil, puis se rendort | La suite | Le collège s'allume sur son corps ; titre : « Veillombre » |

**Échec** : reprise au dernier point, sans perte. **Défi d'étoile** : trois tracés parfaits.

## 13. Progression et économie

- **Une monnaie** : les **écus**, gagnés en jouant et vendus en boutique.
- **L'encre vive**, gagnée en jouant seulement, améliore les glyphes.
- **Glyphes et tissages** : appris par l'histoire et l'expérience, jamais achetés.
- **Calames** : matière et encre changent le trait, le son et une nuance de jeu (rapide, puissant, endurant), sans hiérarchie absolue.
- **Capes** : maniabilité différente.
- **Équilibre** : tout objet de la boutique s'obtient aussi en jouant. Vise 2 à 6 heures de jeu pour un calame et vérifie ce rythme par simulation.
- Ni énergie, ni attente artificielle.

## 14. Connexion, sauvegarde et statistiques

**Service** : Google Play Jeux sur Android, Game Center sur iOS. Aucun compte maison, aucune adresse e-mail demandée.

### Règles
- Connexion tentée au démarrage, sans écran bloquant. Refusée ou absente, le jeu continue ; un bouton dans les réglages permet de réessayer.
- La **sauvegarde locale fait foi** pendant le jeu (versionnée, écrite à chaque point de reprise et à la mise en arrière-plan).
- La **copie dans le nuage** est envoyée à la fin d'une mission, à la mise en arrière-plan et après un achat.
- Scores et succès obtenus hors ligne sont mis en file et renvoyés.
- **Fusion sans perte** entre appareils : meilleure étoile et meilleur temps de chaque mission, union des déblocages, compteurs par appareil qui ne font que croître. Le solde d'écus est la somme des gains moins la somme des dépenses de tous les appareils, jamais « le plus grand des deux soldes ».
- Les droits achetés viennent de la boutique (restauration), pas de la sauvegarde.
- Un bouton « effacer mes données » supprime la sauvegarde locale et celle du nuage, avec confirmation.

### Statistiques conservées
Temps de jeu, missions et étoiles, glyphes tracés et part de parfaits, glyphe favori, tissages découverts, duels gagnés, énigmes résolues sans indice, distance planée, lien avec chaque créature, amitiés, collections, fin obtenue.

Un écran **« Mon grimoire »** les présente en pages manuscrites qui se remplissent.

### Succès (24 au total, dont)
Première lueur, Main sûre, Tisseur, Tous les tissages, Ombre portée, Sans un bruit, Ami des korrigans, Trois œufs, Plume de vent, Cent lanternes, Ombres rendues, Les trois fins.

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
| Course aux Lanternes | Temps | Plus court | Depuis toujours | **Imposé** |
| La Main sûre | Précision et vitesse sur trente glyphes | Plus haut | Depuis toujours | **Imposé** |
| Le duel sans fin | Adversaires battus d'affilée | Plus haut | Depuis toujours | **Imposé** |
| L'énigme de la semaine | Temps sur une salle d'ombres à graine fixe | Plus court | Hebdomadaire | **Imposé** |

**L'énigme de la semaine** est générée à partir de pièces vérifiées ; un solveur prouve qu'elle est faisable avant de la proposer.

**Écran dessiné dans le style du jeu** (un registre ouvert, les noms écrits à l'encre lumineuse) : onglets par classement, filtre amis ou monde, les dix premiers, ma ligne et mes voisins, pseudonyme et avatar fournis par la plateforme, compte à rebours, bouton « Relever ce défi », états vide, hors ligne et non connecté. Un bouton ouvre aussi l'interface native. Si une plateforme ne permet pas de lire les scores dans notre écran, affiche l'interface native et dis-le-moi.

Les classements Apple et Google sont séparés : ne promets pas un classement commun sans serveur, et demande-moi avant d'en ajouter un.

Sans serveur, un score envoyé par le téléphone peut être falsifié. Rejette les valeurs impossibles et présente ces classements comme un jeu amical, sans récompense payante.

## 16. Publicité AdMob entre les missions

**Format** : interstitielle.

**Quand** : à chaque passage d'une mission à la suivante. L'écran de résultats s'affiche, le joueur touche « Continuer », la publicité passe, puis la mission suivante se charge.

**Jamais** : au lancement, à la sortie, pendant une mission, un cours ou l'exploration libre, sur un passage dans l'ombre ou un point de reprise, après un échec ou un « Recommencer », avant la mission 1.1, deux fois en moins de 120 secondes, ni pour un joueur qui a payé « Sans publicité ».

**Comportement** : préchargée au début de la mission ; si elle n'est pas prête, on passe sans attendre ; sauvegarde avant affichage ; rendu et son suspendus, puis repris ; délai de secours pour ne jamais rester bloqué ; la fermeture mène toujours à la mission suivante.

**Consentement** : formulaire Google UMP pour les régions qui l'exigent, jamais présenté à un enfant (section 18). Pas de demande de suivi d'Apple : les annonces sont non personnalisées pour tout le monde. Un bouton « Confidentialité » rouvre les choix.

**Tests** : uniquement les annonces de test en développement. Identifiants de démonstration interstitielle de Google : Android `ca-app-pub-3940256099942544/1033173712`, iOS `ca-app-pub-3940256099942544/4411468910` (ce second est à confirmer sur la page officielle). La bascule vers les vrais identifiants dépend du mode de construction, sur les deux plateformes, et un test échoue si une version de production contient un identifiant de test. Ne clique jamais une annonce réelle.

**Identifiants** : une application AdMob par jeu et par plateforme, sans réutiliser ceux des autres jeux du dépôt. Limite les catégories d'annonces au public visé (13 ans et plus).

## 17. La boutique et les achats intégrés

### Écran, « L'échoppe du colporteur »
Onglets **Calames, Capes, Créatures, Chambre, Écus**. Chaque article montre le modèle 3D qu'on fait tourner, un essai de son trait ou de son vol, **la manière de l'obtenir en jouant**, et le prix fourni par la boutique (jamais écrit en dur). Bouton « Restaurer les achats » visible. Ni fausse promotion, ni compte à rebours de pression, ni personnage qui supplie d'acheter.

### Catalogue (prix indicatifs, à me faire valider)

| Identifiant | Type | Contenu | Prix |
|---|---|---|---|
| `veil_sans_pub` | Permanent | Retire les interstitielles | 3,99 € |
| `veil_pack_rentree` | Permanent | Sans publicité, calame de sureau, 2 000 écus | 4,99 € |
| `veil_calame_sureau` | Permanent | Calame de sureau, rapide | 1,99 € |
| `veil_calame_ambre` | Permanent | Calame d'ambre, endurant | 2,99 € |
| `veil_calame_verre` | Permanent | Calame de verre, puissant | 2,99 € |
| `veil_cape_corbeau` | Permanent | Cape agile | 2,99 € |
| `veil_cape_aurore` | Permanent | Cape qui plane longtemps | 2,99 € |
| `veil_parures_creatures` | Permanent | Parures des trois créatures | 1,99 € |
| `veil_tenues_hiver` | Permanent | Cinq tenues | 2,99 € |
| `veil_encres` | Permanent | Huit couleurs de trait | 1,99 € |
| `veil_chambre_observatoire` | Permanent | Chambre sous la coupole | 2,99 € |
| `veil_relures` | Permanent | Reliures du grimoire | 0,99 € |
| `veil_ecus_500` | Consommable | 500 écus | 0,99 € |
| `veil_ecus_3000` | Consommable | 3 000 écus | 4,99 € |
| `veil_ecus_7000` | Consommable | 7 000 écus | 9,99 € |
| `veil_ecus_16000` | Consommable | 16 000 écus | 19,99 € |

Sur l'App Store, un identifiant de produit est unique pour tout le compte développeur : garde le préfixe.

Un achat sert dans l'histoire, l'exploration et les missions qui n'imposent pas d'équipement. Les défis classés l'ignorent.

### Fiabilité des achats
- Ne livre qu'un achat **confirmé**. Un paiement en attente affiche « en attente » et se livre plus tard.
- Au démarrage et à la reprise : traite les transactions non terminées et écoute les mises à jour (paiement différé, demande à un parent, code promotionnel).
- Jamais de double crédit : journal des transactions déjà livrées.
- Google rembourse un achat non accusé de réception sous trois jours : vérifie par un essai que l'extension le fait, pour les permanents comme pour les consommables.
- Restauration des permanents ; les écus achetés n'expirent jamais.
- Remboursement ou révocation : retire le droit à la prochaine vérification.
- Sans serveur, la validation se fait sur l'appareil et se contourne. Propose-moi une validation côté serveur avant tout succès commercial, sans la mettre en place d'office.
- Si la boutique est injoignable : écran lisible, aucun bouton mort.

## 18. Âge, confidentialité et règles des boutiques

Un jeu de sorciers dont les héros ont 16 ans **attirera des enfants**, quel que soit l'âge déclaré. C'est le premier risque de publication.

### Choix par défaut (à me faire confirmer à J0)
- Public déclaré : **13 ans et plus**. Pas de catégorie « Enfants » chez Apple.
- **Annonces non personnalisées pour tous**, classification des annonces limitée à `G`, pas de demande de suivi.
- **Écran d'âge neutre** au premier lancement (aucune réponse proposée d'avance, réponse gardée sur l'appareil). Moins de 15 ans : `tagForUnderAgeOfConsent`. Moins de 13 ans : `tagForChildDirectedTreatment` en plus, et porte parentale avant la boutique.
- Ces réglages existent dans `@capacitor-community/admob` (`maxAdContentRating`, `tagForUnderAgeOfConsent`, `tagForChildDirectedTreatment`). La documentation iOS de Google annoncerait le remplacement du dernier par un autre réglage d'âge : vérifie avant de l'utiliser.
- Aucune mesure d'audience tierce.

### Ce que disent les règles
- **Apple 1.3 et 5.1.4** : la catégorie Enfants interdit les achats hors d'une zone protégée par une porte parentale, et les applications destinées d'abord aux enfants ne devraient contenir ni publicité ni mesure d'audience tierces.
- **Classification Apple** : violence de fantaisie fréquente, peur et horreur fréquentes, violence réaliste peu fréquente, 13+ ; violence réaliste fréquente, 18+. Remplis le questionnaire honnêtement et dis-moi la note obtenue.
- **Apple 4.1** refuse les applications qui copient les autres, et l'emploi du nom ou de la marque d'un autre dans l'icône ou le titre.
- **Google Play, à lire à J0** (pages non consultées, extraits de recherche seulement) : si des enfants font partie du public, les règles « Familles » s'appliquent ; des personnages ou des visuels enfantins peuvent faire contester le public déclaré.
- **France, à confirmer** (extrait de la CNIL, page non consultée) : sous 15 ans, un traitement fondé sur le consentement demande aussi l'accord des parents.

La publicité, les services de jeu et les achats changent ce qu'il faut déclarer : étiquettes Apple, manifeste de confidentialité, formulaire « Sécurité des données » de Google, politique publiée et liée dans le jeu, qui doit mentionner les interstitielles. Rédige les brouillons ; je valide et je dépose.

## 19. Direction artistique : hyper réalisme

**Palette** : indigo de la nuit, ambre des bougies, bleu de la neige, vert des mousses, cuivre. Et le **blanc sans ombre** de Clarté, qui doit mettre mal à l'aise.

### La lumière est le sujet
Le jeu parle d'ombre et de lumière : c'est là que va l'effort. Éclairage du décor précalculé par saison et par heure ; en direct, seulement ce qui agit : la lanterne, le calame, quelques flammes proches. Flammes qui vacillent sans coûter une ombre chacune. Faisceaux dans la poussière et la brume simulés à bas coût.

### La matière
Pierre suintante, mousse épaisse, bois ciré par des siècles, vitraux, cuivre vert-de-gris, laine et toile des uniformes (originaux : capelines et bottes de montagne), papier des lanternes, cire coulée. L'usure est placée par la logique : marches creusées au centre, suie au-dessus des torches, mousse au nord.

### Le Dormeur
Lisible à toutes les distances : silhouette de colline au loin, puis visage, puis pierres. Il bouge lentement et peu ; chaque mouvement est un événement.

### La magie
Un trait de calame a de l'épaisseur, des éclaboussures de lumière et éclaire ce qui l'entoure. Chaque glyphe a sa matière, sa forme et son son : on les reconnaît sans lire. Surveille la transparence superposée, première cause de chute d'images.

### Techniques par palier

| Technique | Bas | Moyen | Haut |
|---|---|---|---|
| PBR en espace linéaire, rendu HDR, tons AgX ou ACES | oui | oui | oui |
| Éclairage précalculé du décor | oui | oui | oui |
| Lumières dynamiques simultanées | 2 | 4 | 6 |
| Ombres portées dynamiques | taches et projections calculées | 1 | 2 à 3 |
| Brume volumétrique simulée | plans | oui | oui, plus dense |
| Eau et reflets | simples | oui | oui, plus nets |
| Éblouissement et exposition adaptative | non | oui | oui |
| Cape simulée | animée | héroïne seule | héroïne et proches |
| Personnages visibles | 8 | 16 | 28 |

## 20. Références et plans cibles

Avant de modéliser, constitue la planche dans `refs/` : une image de concept par plan (que je valide), des photos libres de droits de montagnes, d'abbayes, de bibliothèques anciennes et de neige, et mes références. Aucune image tirée d'un film ou d'un autre jeu.

| Plan | Mission | Ce que l'image montre |
|---|---|---|
| A « Les lanternes » | 1.1 | La place dorée, Lou sur les épaules, les ombres qui se détachent |
| B « Le Dormeur » | 1.2 | L'aube, le visage de pierre dans la brume, le collège sur son corps |
| C « Le Crâne » | 1.5 | La bibliothèque, la lune par les orbites |
| D « Nuance » | 1.1 | Une ombre immense sur un mur, une petite lanterne au sol |
| E « Le Tracé » | 2.3 | Un glyphe qui brûle sous la pluie et éclaire un visage |
| F « La course » | 2.2 | Des centaines de lanternes au-dessus du lac noir |
| G « La Chasse » | 3.5 | Des cavaliers d'orage derrière une cape |
| H « Clarté » | 3.3 | Une ville blanche sans une ombre, des passants qui sourient |
| I « Le réveil » | 6.5 | Le géant debout sous les étoiles |

Compare capture et plan cible côte à côte, nomme les trois écarts les plus visibles et corrige-les dans cet ordre. Le plan B est la promesse du jeu : ne passe pas J2 sans lui.

## 21. Son et musique

- Le calame : un son de plume qui suit la vitesse du doigt, une note par glyphe, un accord pour un tissage. Les glyphes forment une gamme : un tissage réussi sonne juste.
- Le Dormeur : souffle grave qu'on ressent avant de l'entendre, pierres qui grincent, vibration discrète.
- Nuance : sa voix change quand elle est détachée ; le reste du monde s'assourdit.
- Ambiances par lieu et par saison : cire, vent, gouttes, pas sur neige, lac.
- Musique **originale** adaptative : exploration, énigme, duel, vol. Un thème pour Lou, repris quand un souvenir revient.
- Voix des dialogues principaux si disponibles, sous-titres toujours. Format AAC (`.m4a`), volumes séparés.

## 22. Interface

- L'interface est un **grimoire** : pages, encre, rubans, rien qui ressemble à un menu d'ordinateur.
- En jeu, presque rien : aplomb en duel, objectif sur demande, indice de glyphe disponible.
- **Écrans** : titre, grimoire (glyphes, tissages, créatures, casier), carte du géant, chambre, échoppe, classements, réglages (dont confidentialité et restauration des achats).
- Un grimoire d'entraînement permet de répéter un glyphe avec le tracé modèle en filigrane.

## 23. Commandes et accessibilité

| Moment | Pouce gauche | Droite |
|---|---|---|
| Exploration | Manette flottante | Dessiner, ou toucher pour agir |
| Ombre | Guider Nuance | Saisir, revenir |
| Duel | Esquive glissée | Dessiner |
| Vol | Inclinaison | Plonger, freiner, Souffle |

- **Sorts sans dessin** : une roue de glyphes en deux touches, disponible à tout moment, sans pénalité dans l'histoire. Les défis classés de précision restent réservés au dessin et le disent.
- Tolérance du tracé réglable, grande zone de dessin, mode gaucher, manette Bluetooth, zones de 48 points au moins.
- Temps ralenti davantage sur demande, indices progressifs pour les énigmes, saut d'une énigme après un long blocage.
- Tout son utile a un signe visuel ; aucune information par la seule couleur ; secousses et éclairs réglables, sans clignotement rapide.
- Français et anglais dès le départ.

## 24. Architecture technique

### Dépôt
Le dépôt contient d'autres jeux Capacitor, avec publicité et achats déjà en place. Lis leur code et leurs README pour reprendre ce qui marche. Ce jeu vit dans `veillombre/`, avec ses projets `android/` et `ios/`. Ne modifie pas les autres et n'utilise ni leurs identifiants publicitaires ni leurs identifiants de produit.

### Pile
- TypeScript strict, Vite, Vitest.
- `three` en version figée (r188 au 26 décembre 2026 ; vérifie).
- Rapier (`@dimforge/rapier3d-compat`, 0.21.0 à la même date) pour le personnage et les objets ; le vol a son propre modèle, simple et testable.
- Simulation à pas fixe de 60 Hz, interpolée à l'affichage.
- glTF avec compression meshopt, textures KTX2.
- Capacitor : **demande-moi la version à J0.** La 9 exige iOS 16, Android `minSdk` 26 et `targetSdk` 37, Node 24 et Xcode 27. La 8, celle des autres jeux, accepte Node 22 et Xcode 26.
- Extensions à vérifier dans leur version actuelle : `@capacitor-community/admob`, `@capgo/native-purchases`, `@capacitor/preferences`.

### Les trois risques techniques, à traiter en premier
1. **Le Tracé au doigt** : lire tous les points tactiles, pas un par image ; latence du trait la plus faible possible ; éviter les gestes système aux bords.
2. **L'Ombre** : projection par géométrie (section 6), indépendante du rendu.
3. **Les lumières sur téléphone** : précalcul, peu de sources dynamiques, mesure sur appareil réel.

### Moteur de rendu : à trancher à J2 par la mesure
La documentation de la r188 qualifie `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux ne partagent ni matériaux ni post-traitement. Construis la même salle aux bougies dans les deux, mesure sur un iPhone et un Android réels, consigne la décision. À égalité, choisis `WebGLRenderer`.

### Pièges des WebViews
- Un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo de mémoire graphique, sans appeler `onDeviceLost`. Charge lieu par lieu, libère ce que tu quittes, prévois un chien de garde.
- Une publicité ou un écran d'achat met l'application en arrière-plan : sauvegarde avant, et survis à un rechargement de la WebView.
- Sur Android, gère `onRenderProcessGone`.
- Vise 60 images par seconde ; ne promets pas 120.

### Organisation proposée
```
veillombre/src/
  core/        boucle, temps, entrées, événements, sauvegarde, fusion
  render/      moteur, matériaux, lumières, post-traitement, qualité
  glyph/       capture, reconnaissance, tissages, corpus
  shadow/      surfaces, projection, règles, solveur
  world/       lieux, saisons, souffle, chargement
  actors/      personnages, créatures, adversaires
  duel/  flight/  missions/  school/  friendship/
  services/    interfaces jeu, pub, boutique, consentement
    native/    implémentations Android et iOS
    fake/      simulation pour le navigateur et les tests
  content/  ui/  audio/  i18n/
```

`glyph/` et `shadow/` sont purs : ni Three.js ni DOM, entièrement testés. Le jeu ne parle aux services que par leurs interfaces. Aucune allocation dans la boucle.

## 25. Budgets de performance

| | Bas | Moyen | Haut |
|---|---|---|---|
| Images par seconde | 30 stables | 30 à 60 | 60 |
| Ratio de pixels | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 150 | 250 | 350 |
| Triangles visibles | 250 000 | 500 000 | 900 000 |
| Mémoire graphique | 150 Mo | 230 Mo | 350 Mo |
| Latence entre le doigt et le trait | 50 ms | 35 ms | 25 ms |

Points de départ à corriger par la mesure. Le palier moyen inclut l'iPhone 13. Les budgets tiennent avec les extensions de publicité, de boutique et de jeu chargées. Menu en moins de 5 s, lieu prêt en moins de 8 s, 30 minutes sans hausse continue de la mémoire ni chauffe excessive.

## 26. Ce que moi seul peux faire

Prépare-moi une liste pas à pas, sans me demander de mot de passe :
1. Créer l'application dans la Play Console et dans App Store Connect, avec l'identifiant choisi.
2. Signer l'accord des applications payantes chez Apple, et créer le profil de paiement chez Google.
3. Activer Play Jeux (avec les sauvegardes), Game Center et iCloud, puis créer les classements et les succès (fournis-moi le tableau des identifiants, noms et icônes).
4. Créer les 16 produits (fournis le tableau prêt à recopier).
5. Créer l'application AdMob de chaque plateforme et le bloc interstitiel, et configurer le message de consentement.
6. Créer les comptes de test.

Tant que ce n'est pas fait, le jeu fonctionne avec des **services simulés** qui répondent comme les vrais, y compris en échec.

## 27. Chaîne des assets

| Asset | Triangles (proche / moyen / loin) | Textures |
|---|---|---|
| Héroïne ou héros | 30 000 / 10 000 / 2 000 | 2 048 px, 70 os au plus |
| Personnage principal | 20 000 / 8 000 / 1 500 | 2 048 px |
| Élève de fond | 6 000 / 2 000 / imposteur | Atlas commun |
| Créature | 15 000 / 5 000 / 1 000 | 1 024 px |
| Module d'architecture | 3 000 / 800 / 120 | Atlas par lieu |
| Le Dormeur, par morceau visible | 60 000 / 20 000 / 3 000 | Textures répétables |

Chaîne : image de concept, modèle Blender construit par script, revue de silhouette, export GLB, contrôle automatique des budgets. Sources CC0, CC-BY avec crédit, créations maison. Les **personnages animés**, les **créatures** et les **effets de glyphes** sont les postes les plus coûteux. Volumes simples avant l'habillage. Moins de 1 Go installé ; au-delà, chapitres téléchargeables.

## 28. Joue à ton propre jeu, puis recommence

### Les prises à prévoir dès J1
- Interface `window.__VEILLOMBRE__` en développement : état (position, lieu, saison, glyphes, lumières, Nuance, mission), compteurs (temps d'image, appels, triangles, textures, latence du trait), commandes (se téléporter, choisir saison et heure, donner un glyphe, injecter un tracé enregistré, avancer de N pas, capturer, forcer une réponse de service).
- Scènes nommées : `lanternes`, `dormeur`, `crane`, `nuance`, `trace`, `duel`, `course`, `chasse`, `clarte`, `resultats`, `echoppe`, `classements`.
- Graine fixe et rejeu d'une suite d'entrées, tracés compris.
- Un solveur qui résout chaque énigme d'ombre et signale les solutions imprévues.

### La boucle
1. Joue avec les vraies commandes, pas seulement depuis une scène préparée.
2. Compose une planche-contact de 12 vues en une image.
3. Enregistre une courte vidéo avec le son ; regarde-la, ou extrais des images.
4. Compare au plan cible.
5. Nomme les trois défauts les plus graves.
6. Corrige, rejoue avec la même graine, compare.
7. Recommence tant qu'il reste du budget.

### Invariants testés automatiquement
- Le corpus de tracés reste au-dessus des objectifs de la section 5 après chaque changement.
- Nuance n'est jamais sur une surface non éclairée.
- Chaque énigme est faisable, et aucune suite d'actions ne la bloque définitivement.
- Aucun personnage ni aucune créature ne peut mourir.
- Chaque mission peut être finie avec la roue de glyphes comme en dessinant.
- Aucune publicité hors d'un passage de mission, ni pour un joueur « Sans publicité ».
- Un achat rejoué deux fois ne crédite qu'une fois ; un achat en attente ne livre rien.
- Deux sauvegardes divergentes fusionnent sans perte ni duplication d'écus.
- Un défi classé donne le même équipement à un joueur qui a tout acheté et à un débutant.
- Sans réseau, sans compte, consentement refusé : on peut finir la mission 1.1.

### Quand je signale un défaut
Je donne une capture, ce que je faisais et la direction du regard. Enregistre ce point de vue, reproduis, corrige, puis ajoute un test.

## 29. Sous-agents

| Rôle | Périmètre | Livrable |
|---|---|---|
| Direction (toi) | Architecture, intégration, arbitrages, revue visuelle | Jalon jouable |
| Tracé | Capture, reconnaissance, effets, corpus | Matrice de confusion et sensation |
| Ombre | Projection, énigmes, solveur | Salles prouvées faisables |
| Monde | Dormeur, lieux, saisons, lumière | Lieu mesuré |
| Êtres | Personnages, créatures, animations | Modèles et licences |
| Récit | Missions, dialogues, quêtes | Données validées |
| Services | Jeu, pub, boutique, sauvegarde | Interfaces, simulations, tests |
| Son | Musique, ambiances, voix | Fichiers et mixage |
| Testeur | Joue, capture, signale ; ne corrige pas | Défauts classés |

Chaque sous-agent reçoit son budget, son plan cible, son dossier et ses formats. Vérifie toi-même avant d'intégrer.

## 30. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, risques, plan de Pierrebasse, récit de la mission 1.1, images de concept, charte des douze glyphes | J'ai validé le plan et les images |
| J1 Le Tracé | Six glyphes, deux tissages, reconnaissance, effets sur une salle | Dessiner est un plaisir sur un vrai téléphone ; matrice publiée |
| J2 L'image | Plans B et D atteints, choix du moteur | Les captures convainquent, budgets tenus |
| J3 L'Ombre | Cinq salles d'énigmes et le solveur | Un testeur comprend les lois sans texte |
| J4 Duel et créature | Un duel complet, la Vouivre | Le duel se lit et se gagne par le bon choix |
| J5 Tranche verticale | Mission 1.1 complète | Jouable de bout en bout sur Android et iOS |
| J6 Services | Connexion, sauvegarde, classements, publicité, boutique | Tous les parcours passent avec les comptes de test sur les deux plateformes |
| J7 Chapitre 1 | Missions 1.2 à 1.5, premiers cours | Chapitre fini et noté |
| J8 Contenu | Chapitres 2 à 6, un par livraison | Chaque mission finissable |
| J9 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J10 Publication | Icônes, fiches, déclarations | Versions de test internes livrées |

Arrête-toi à la fin de chaque jalon jusqu'à J6 inclus. Les interfaces de services (section 24) existent dès J1 en version simulée.

**Si le périmètre ne tient pas**, coupe dans cet ordre, avec mon accord : quêtes secondaires, cours (trois au lieu de six), créatures (une au lieu de trois), missions par chapitre, puis chapitres. Ne sacrifie jamais le plaisir du Tracé, les lois de l'Ombre, l'image du Dormeur ni la fiabilité des achats.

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
- Avance seul sur les choix réversibles. Demande-moi pour : titre, identifiant, version de Capacitor, public visé, prix, dépense, publication.
- Ne me demande jamais de mot de passe et n'écris aucun secret dans le dépôt.
- À chaque fin de jalon : ce qui marche, les captures, les chiffres, ce qui n'est pas vérifié, la suite.

## Ta première tâche

Ne code pas encore.
1. Lis le dépôt, ses jeux existants et mes références.
2. Raconte-moi la mission 1.1 telle que le joueur la voit, l'entend et la dessine, instant par instant.
3. Dessine le plan de Pierrebasse et la silhouette du Dormeur vue du village.
4. Montre les douze gestes, et dis lesquels risquent d'être confondus.
5. Produis les images de concept des plans A, B et D, ou décris-les précisément si tu n'as pas de générateur d'images.
6. Rends le plan de J1 à J6, les risques classés, l'arborescence et les questions dont la réponse change le plan.
