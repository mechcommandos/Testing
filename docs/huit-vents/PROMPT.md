# LES HUIT VENTS : prompt de réalisation

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Vos références.** Déposez dans `docs/huit-vents/refs/` des images, des clips ou l'adresse d'un jeu dont la sensation vous plaît.
> **Durée.** Le prompt fixe un temps minimum par jalon. Dans Codex, activez le mode Persistent. Avec un autre agent, relancez la session tant que le budget n'est pas consommé. Un long budget coûte plus de jetons.
> **Vos actions.** La section 20 liste ce que vous seul pouvez faire dans les consoles Apple, Google et AdMob.
> **Titre.** « Les Huit Vents » est un titre de travail. Sa disponibilité comme marque n'a pas été vérifiée.
> **Histoire.** Les repères de la section 3 viennent d'extraits de recherche : les pages d'origine n'ont pas été relues. Ils sont à vérifier avant d'apparaître dans le jeu.
> **Base.** Les ressources relayées par Nader Dabit le 18 décembre 2026 (analyse dans `docs/saltwake/ANALYSE-TWEET.md`).

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es directeur technique, directeur artistique, game designer principal et développeur senior 3D temps réel. Tu vas réaliser **LES HUIT VENTS**, un jeu d'aventure navale à quêtes dans la Méditerranée des corsaires barbaresques, au rendu hyper réaliste, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Le joueur commande un navire à rames et à voiles, combat en mer, débarque sur des côtes, suit des quêtes, déchiffre des cartes, plonge, affronte ou apaise des créatures de légende. Il se connecte avec Game Center ou Google Play Jeux, se compare aux autres dans des classements, voit une publicité entre deux niveaux et peut acheter navires et armes dans une boutique.

**La qualité demandée, sans ambiguïté.** Une capture doit passer pour le photogramme d'un grand film d'aventure historique : une mer qui a de la masse et de la transparence, des voiles latines traversées par la lumière, des rames qui ruissellent, des murailles blanches écrasées de soleil, de la fumée de poudre qui roule au vent. Une mer en plastique bleu, des navires qui glissent comme sur un rail, des aplats de couleur ou un air de dessin animé sont des échecs, même si tout fonctionne.

### Budget de temps

| Jalon | Temps de travail minimum |
|---|---|
| J0 Cadrage | Pas de minimum |
| J1 La mer et la galiote | 5 heures |
| J2 L'image | 8 heures |
| J3 Le combat naval | 5 heures |
| J4 La côte, le trésor et la plongée | 6 heures |
| J5 La tranche verticale | 8 heures |
| J6 Connexion, classements, publicité, boutique | 6 heures |

- Livre une version jouable le plus tôt possible, puis améliore-la sans attendre mon retour. Je peux te réorienter en cours de route.
- Quand les critères du jalon sont atteints et qu'il reste du temps, continue à corriger ce que montrent tes captures.
- N'arrête avant que si tu es bloqué, et dis pourquoi.
- À la fin du jalon, arrête-toi et montre-moi.

## 1. Règles non négociables

1. **Histoire réelle, récit original.** Des personnages historiques côtoient des personnages inventés. N'emprunte rien à une franchise de pirates : ni personnages, ni navires, ni objets, ni musiques, ni affiches.
2. **Honnêteté historique.** Chaque fait montré au joueur est classé « attesté », « discuté » ou « légende » dans le carnet du jeu. Ce qui est inventé est dit inventé.
3. **Une époque traitée avec justice.** Chrétiens et musulmans capturaient et réduisaient en servitude. Aucun camp n'est celui des méchants. Ni le joueur ni l'interface ne vendent ou n'achètent un être humain. On libère, on échange, on raccompagne.
4. **Les religions sont respectées.** Aucun lieu de culte n'est une cible ou un butin, aucune figure sacrée n'est représentée, aucune croyance vivante ne devient monstre ou gadget, aucune injure religieuse.
5. **Pas de gore.** Un équipage vaincu se rend, saute à l'eau ou fuit. Un duel finit par un désarmement ou une chute.
6. **Tranche verticale d'abord.** Un seul niveau (1.1), fini au niveau de qualité visé, avant tout autre contenu.
7. **Rien n'est « fait » sans preuve.** Capture pour le visuel, chiffre mesuré pour la performance, test pour la logique. Dis ce que tu n'as pas vérifié, en particulier ce qui exige un vrai téléphone ou un compte de boutique.
8. **L'argent ne gagne pas les classements.** Tout défi classé impose navire et armes. Aucun coffre aléatoire.
9. **Le jeu marche sans réseau et sans compte.** La connexion, la publicité et la boutique ne bloquent jamais la partie.
10. **Licences tracées.** Chaque asset figure dans `ASSETS.md` avec source, auteur et licence.
11. **Données avant code.** Niveaux, quêtes, navires, armes, produits, énigmes et dialogues sont des fichiers typés et validés.

## 2. Vision

**Pitch.** 1515. Nour, fille d'un fabricant d'astrolabes de Grenade, fuit la côte d'Andalousie avec la moitié d'un instrument. À Tétouan, une femme gouverne et arme des navires : Sayyida al-Hurra. À l'est, deux frères font trembler l'Espagne : Aruj et Khayr ad-Din Barberousse. L'astrolabe de son père, une fois complet, commande les vents. De Port-Brisant aux clochers engloutis de Valombre, Nour traverse vingt-six ans d'histoire et des eaux que les cartes ignorent. Elle devra choisir ce qu'on fait d'un tel pouvoir.

**Six piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| La mer vit | Elle porte, pousse et menace | Houle méditerranéenne courte et nerveuse, écume, sillage, météo |
| La rame et la toile | Deux moteurs, deux fatigues | Les rames vont partout mais épuisent ; la voile dépend du vent |
| Une grande Histoire | J'y étais | Alger, Tétouan, Tunis, des figures réelles, un carnet qui dit le vrai |
| La découverte | J'ai trouvé seul | Quêtes justes, repères réels, aucune flèche |
| L'équipage libre | Des gens, pas des points de vie | Rameurs volontaires, partage du butin, confiance |
| Le ciel comme clé | Je lis les étoiles | Astrolabe manipulé au doigt, vents levés par le joueur |

**Format.** Paysage. Niveaux de 6 à 12 minutes avec points de reprise toutes les 2 à 3 minutes. Solo, jouable hors ligne.

**Modèle** : gratuit, avec publicité entre les niveaux et achats intégrés.

## 3. L'Histoire : ce qui est attesté, discuté, légendaire

Vérifie chaque ligne sur au moins deux sources sérieuses avant de l'écrire dans le jeu.

| Sujet | Repère | Statut |
|---|---|---|
| Aruj et Khayr ad-Din | Frères originaires de Mytilène (Lesbos) | Attesté ; dates de naissance discutées |
| Aruj captif des chevaliers de Rhodes | Oui | Attesté ; durée et mode de libération discutés |
| Bras perdu devant Béjaïa | 1512 | Souvent rapporté ; le « bras d'argent » relève de la légende |
| Surnom « Barberousse » | Barbe rousse, ou déformation de « Baba Oruç » | Discuté |
| Aruj maître d'Alger | Vers 1516 | Discuté (1516 ou 1518) |
| Mort d'Aruj | 1518, en combattant les Espagnols près de Tlemcen | Année attestée, lieu précis discuté |
| Sayyida al-Hurra | Née à la fin du XVe siècle, de la famille des émirs de Chefchaouen | Dates et lieu de naissance discutés |
| Son gouvernement de Tétouan | Des années 1510 à 1542, avec une activité corsaire contre Portugais et Espagnols | Attesté dans les grandes lignes |
| Alliance avec les Barberousse | Souvent racontée | Aucun document d'époque identifié : à traiter en « récit » |
| Prise du Peñón d'Alger | 1529 ; les pierres servent à construire la jetée | Attesté |
| Passage de réfugiés d'Andalousie | La tradition avance environ 70 000 personnes | Fait rapporté, chiffre non vérifié |
| Khayr ad-Din à la tête de la flotte ottomane | 1533 ou 1534 | Attesté, année discutée |
| Tunis | Prise en 1534, reprise par Charles Quint en 1535 | Attesté |
| Préveza, contre Andrea Doria | 1538 | Attesté |
| Noces d'al-Hurra avec le sultan wattasside, à Tétouan | 1541 | Rapporté |
| La tempête devant Alger détruit une grande partie de l'armada de Charles Quint | Fin octobre 1541 | Attesté |
| Al-Hurra écartée du pouvoir, retraite à Chefchaouen | 1542 | Attesté ; auteur du coup et date de sa mort discutés |
| Les commandants des sièges | Martín de Vargas rend le Peñón en 1529 ; Hasan défend Alger en 1541 | Rapporté |
| Princes de Tlemcen et de Tunis | À certaines dates, alliés à l'Espagne | À vérifier |
| Qui ramait | Souvent des captifs sur les navires corsaires ; forçats, esclaves et volontaires sur les flottes chrétiennes | Attesté |

## 4. La légende et les lieux

**L'astrolabe des huit vents.** Un maître de Grenade l'a conçu : un corps de laiton (la mère), une araignée qui porte les étoiles, une règle de visée (l'alidade) et des plaques interchangeables, les tympans. Sept tympans gravés d'un vent ont été dispersés pour qu'aucun prince ne les réunisse. Nour n'a que la mère. Il n'existe pas de huitième tympan : le huitième vent, le Maestral, ne s'appelle pas.

### Les lieux de légende
Ils sont absents des cartes officielles ; le carnet les classe « légende ».

| Lieu | Caractère | Image forte | Dans cette histoire |
|---|---|---|---|
| Port-Brisant | Port franc bâti avec des bois d'épaves | Lanternes sur pilotis à l'aube | Îlot au large du Rif, port d'attache de Nour sous la protection d'al-Hurra |
| Les Dentelles | Labyrinthe de récifs affleurants | Eau turquoise, coraux sous la coque | Passage que seuls les petits navires osent |
| La Mangrove aux Mille Racines | Chenaux sombres, village caché | Racines comme des nefs, brume verte | Marais inconnu au pied des Babors, refuge d'évadés des galères et des marchés |
| Morne-Fumée | Île volcanique | Sable noir, coulées, mer qui fume | Au nord de la Sicile, repaire de Yunus Reis |
| L'Anneau Bleu | Atoll et trou bleu sans fond connu | Cercle d'encre au milieu du turquoise | Cache d'un tympan, au large d'Alger |
| La Vieille Patience | Une tortue si grande qu'on l'a prise pour une île | La colline qui se soulève | L'île que les marins racontent depuis des siècles |
| La Ceinture des Grains | Mur d'orages permanents | Trombes, éclairs, mâts qui chantent | Barre la route de Valombre |
| Fort-Ambre | Comptoir fortifié | Murailles ocre, chaîne en travers de la rade | Place de Don Gaspar de Valcárcel, où le père de Nour a été retenu |
| Valombre | La cité engloutie | Des clochers qui sortent de la mer | La ville dont le maître de Grenade tenait son art |

### Les lieux de l'Histoire

| Lieu | Image forte | Rôle |
|---|---|---|
| La côte de Grenade | Des feux d'alarme qui s'allument de tour en tour | Prologue et traversées |
| Tétouan et Martil | Médina blanche sous les montagnes du Rif | La cour d'al-Hurra |
| Béjaïa et Jijel | Montagnes boisées tombant dans la mer | Les campagnes d'Aruj |
| Alger et le Peñón | Ville en amphithéâtre, îlot fortifié à portée de canon | Cœur de la campagne et final |
| Tlemcen | Remparts de terre rouge dans les collines | La fin d'Aruj |
| Messine | L'eau qui tourne sous la galiote | Scylla et Charybde |
| Tunis et La Goulette | Des fumées sur la lagune plate | 1534 et 1535 |
| Préveza | Deux flottes entières face à face | 1538 |

Entre les missions, une **mer libre** relie ces lieux par des cartes de trajet : on n'y simule pas toute la Méditerranée.

## 5. Personnages

Pour chacun : fiche de données, portrait, modèle 3D si le joueur le voit de près, couleur de sous-titre, timbre de voix, animations signature.

### Nour al-Asturlabiya, le personnage joué (inventée)
- 17 ans en 1515, 43 ans en 1541. Trois apparences sur le même squelette : jeune fuyarde, capitaine, vétérane.
- **Métier** : sait graver, calculer et viser une étoile. N'a jamais commandé.
- **Silhouette** : burnous court couleur sable, foulard bleu, astrolabe de laiton à la ceinture, mains tachées d'huile et de vert-de-gris.
- **Capacité, la Visée** : l'alidade pointée révèle relèvements, passages cachés et caveaux par de fines lignes de lumière.
- **Réplique type** : « Les étoiles ne prennent parti pour personne. C'est reposant. »

### Les figures historiques

| Personnage | Ce que le jeu en fait | Silhouette et voix |
|---|---|---|
| **Sayyida al-Hurra** | Gouverneure de Tétouan, mentore exigeante : elle juge sur les engagements tenus, donne les premières quêtes, ferme son port à qui trahit | Étoffes sombres et sobres, sceau à la main, parole brève |
| **Aruj Reis** | Fougueux, généreux avec ses hommes, impatient : enseigne l'abordage et l'audace | Un seul bras, carrure large, rire sonore |
| **Ishaq Reis** | Frère d'Aruj, tient les places à terre | Sobre, méticuleux |
| **Khayr ad-Din Reis** | Patient et politique, passe de corsaire à amiral : enseigne la flotte et les alliances, puis réclame l'astrolabe pour le sultan | Barbe soignée, voix basse |
| **Hasan** | Gouverneur d'Alger, tient la ville en 1541 | Jeune autorité inquiète |
| **Ahmad al-Wattasi** | Sultan, épouse al-Hurra à Tétouan en 1541 | Faste de cour |
| **Martín de Vargas** | Commandant du Peñón en 1529, adversaire digne | Armure usée, ne supplie pas |
| **Andrea Doria** | Amiral génois, adversaire de Préveza | Vieux marin vêtu de noir |
| **Charles Quint** | Jamais rencontré | On voit ses bannières et ses voiles |

Leurs paroles sont inventées et signalées comme telles. Portraits d'après des sources d'époque quand elles existent ; sinon, dis que l'apparence est imaginée.

### Les compagnons (inventés)

| Nom | Rôle | Qui il ou elle est | En jeu | Quête personnelle |
|---|---|---|---|---|
| Hamza ibn Yusuf, 55 ans | Maître canonnier | Vétéran des guerres de Grenade, dur d'oreille | Recharge plus rapide, annonce le moment du tir | Retrouver la clé de sa maison |
| Miriam Benveniste, 39 ans | Cartographe | Juive séfarade expulsée d'Espagne enfant | Relève les côtes, prévoit les grains | Sauver les livres de son père |
| Matteo, 24 ans | Vigie et rameur | Napolitain évadé des galères, chrétien, engagé libre | Connaît les signaux ennemis, donne l'autre point de vue | Revoir sa sœur sans être repris |
| Amghar, 33 ans | Guide à terre | Montagnard amazigh des Babors | Pistes, escalade, embuscades | Faire respecter les terres de son village |
| Safiya, 20 ans | Plongeuse | Pêcheuse d'éponges de Jijel | Plongées longues, courants | La grotte où son frère a disparu |
| Shahin | Faucon | Oiseau de Nour | Signale voiles et hauts-fonds | Aucune, et il le fait sentir |

### Alliés et adversaires inventés
- **Awa**, cheffe du village de la Mangrove : venue du fleuve Niger par les caravanes, évadée. Accueille toutes les confessions, refuse toute chaîne, même celles des alliés de Nour, et ne laisse personne décider pour les siens.
- **Don Gaspar de Valcárcel**, capitaine castillan, maître de Fort-Ambre. Son village a été razzié par des corsaires. Il n'est pas un monstre : au chapitre 6, Nour découvre que la razzia partait d'Alger.
- **Yunus Reis**, corsaire rival qui enchaîne ses captifs et veut l'astrolabe pour le vendre.

## 6. Factions

| Faction | Place dans l'histoire | Manière de combattre | Signature visuelle | Signature sonore | Faiblesse |
|---|---|---|---|---|---|
| **Tétouan d'al-Hurra** | Alliée jusqu'en 1542 | Fustes rapides, prises puis négociation | Bannières vertes et blanches | Tambours d'appel | Peu d'artillerie lourde |
| **Les Barberousse et Alger** | Alliés ; sous protection ottomane à partir de 1518 | Galiotes en meute, puis flotte régulière | Étendards rouges, voiles latines rayées | Tambour et fifre | Dépend de ses chefs |
| **Castille et Empire** | Adversaire principal | Forteresses, escadres disciplinées | Croix de Bourgogne, acier sombre | Trompettes | Lente à réagir loin de ses ports |
| **Portugal de Ceuta** | Adversaire du Détroit, trêves possibles | Patrouilles rapides | Blanc et rouge | Cloche de bord | Peu de navires à la fois |
| **Gênes d'Andrea Doria** | Au service de l'Empereur dans la seconde moitié | Galères à la manœuvre parfaite | Rouge et blanc, poupes dorées | Sifflets de comite | Prudente à l'excès |
| **Ordre de Saint-Jean** | De Rhodes à Malte | Galères lourdes, abordeurs d'élite | Rouge à croix blanche | Tambour grave | Ne poursuit pas en eau peu profonde |
| **Princes de Tlemcen** | Tantôt avec Alger, tantôt avec l'Espagne | Cavalerie à terre | Bannières claires | Cors | Divisés entre eux |
| **Hafsides de Tunis** | Rétablis par Charles Quint en 1535 | Garnisons et petits navires | Étendards blancs | Timbales | Tiennent par l'appui étranger |
| **Montagnards des Babors** | Alliés s'ils sont respectés | Embuscades à terre | Laines brunes | Appels de crête en crête | Ne combattent pas en mer |
| **Évadés de la Mangrove** | Neutres, puis alliés | Pirogues, pièges, chenaux | Teintures végétales, nacre | Conques | Très peu nombreux |
| **Corsaires de Yunus** (inventés) | Rivaux | Attaques à plusieurs, pièges de nuit | Toiles rapiécées | Sifflements | Se débandent quand leur chef recule |

Les alliances changent avec les années : une table de données les fixe chapitre par chapitre, et le carnet explique chaque retournement. Vérifie les places de Tlemcen et de Tunis avant de les écrire.

**Intelligence navale** : chaque navire choisit entre présenter la proue, briser vos rames, éperonner, aborder, fuir ou secourir. Il annonce ses intentions par des gestes visibles (cadence des rames, vergue qu'on abaisse, pavillons). Fais combattre les intelligences sans affichage, en accéléré, avec des variantes de paramètres, et garde celles qui mettent sous pression sans injustice.

## 7. Les navires

Méditerranée du XVIe siècle : galères et voiles latines. Pas de chébec, qui est plus tardif.

| Navire | Bancs par bord | Longueur | Armes à la proue | Force | Faiblesse | Obtention |
|---|---|---|---|---|---|---|
| **Al-Nawras**, fuste | 14 | 22 m | 1 pièce, 2 pierriers | Vire sur place, faible tirant d'eau | Fragile | Niveau 1.1 |
| **Brigantin de Martil** | 12 | 18 m | 2 pierriers | Très discret, se tire sur la plage | Peu d'hommes | Quête ou boutique |
| **Galiote de Jijel** | 20 | 32 m | 1 coursier, 2 pièces | Équilibre | Moyenne partout | Chapitre 3, ou boutique |
| **Galère capitane** | 25 | 42 m | 1 gros coursier, 4 pièces | Éperon et puissance | Fatigue vite, craint la houle | Chapitre 6, ou boutique |
| **Nef capturée** | sans rames | 30 m | Bordées | Encaisse, tient la mer | Dépend entièrement du vent | Quête tardive, ou boutique |

Chaque navire a un nom, une poupe décorée, des bannières choisies et des réparations visibles après chaque combat.

**Anatomie** : coque en compartiments avec voies d'eau et pompes ; rames qui se brisent une à une et déséquilibrent ; antennes et voiles qui se rompent ; gouvernail qui peut se bloquer ; poudre qui peut prendre feu avec une alerte claire avant.

**Postes d'équipage** : rames, voiles, canons, pompes et réparations, vigie. On glisse des groupes d'un poste à l'autre ; trois préréglages en un toucher (chasse, combat, survie).

## 8. Gameplay

### Boucle
Choisir une quête → appareiller → naviguer à la rame et à la voile → rencontrer (voiles, grain, créature) → débarquer ou plonger → résoudre → rentrer → partager le butin → améliorer → débloquer la quête suivante.

### Rame et voile
- **Cadence** réglée au tambour : repos, croisière, chasse, éperonnage. Plus on force, plus le souffle de la chiourme baisse. Elle se refait au repos ou sous voile.
- **Rameurs volontaires** : leur confiance fait leur force. Nour refuse d'enchaîner, et cela se paie parfois en vitesse.
- **Voile latine** : remonte jusqu'à environ 50° du vent (valeur à régler), se manœuvre mal dans les rafales.
- **Vent apparent** calculé, visible sur les flammes, la fumée et la crête des vagues.
- Hauts-fonds lisibles à la couleur de l'eau ; on peut tirer les petits navires au sec.

### Combat naval
- L'artillerie d'une galère tire **vers l'avant** : viser, c'est manœuvrer. Aux rames, on pivote sur place.
- **Coursier** (gros canon de proue) : lent, puissant. **Pièces latérales** et **pierriers** : contre les hommes sur le pont, qui se baissent et cessent de ramer.
- **Passe au ras** : frôler l'ennemi après avoir rentré ses propres rames brise les siennes.
- **Éperon** : ouvre une brèche et lance l'abordage.
- **Pots à feu** : incendie à éteindre.
- Balistique réelle, gerbes d'eau des coups manqués pour corriger.
- La nef capturée combat en bordées, avec le roulis à anticiper.
- Un ennemi désemparé peut se rendre : le capturer vaut plus que le couler, et libérer ses rameurs augmente la renommée.

### Abordage et duel
Moins de 90 secondes : grappins, passerelle, duel contre un chef. Lecture des postures : parer, esquiver, riposter. Armes : sabre, épée, lance courte, adarga (bouclier de cuir d'al-Andalus). Objectif : désarmer.

### À pied
Troisième personne : marcher, grimper, se faufiler, se mêler à une foule, pousser, creuser, actionner des mécanismes. Médinas denses et courtes plutôt que grandes villes vides.

### Plongée
Souffle, poches d'air, courants, lumière qui disparaît. Safiya guide. Jamais de noyade brutale.

### L'astrolabe, mécanique centrale
On tourne l'araignée avec deux doigts pour amener l'étoile demandée sur la ligne gravée du tympan, puis on relâche. Tolérance généreuse, et mode automatique pour l'accessibilité.

| Tympan | Vent | Effet en mer | Effet à terre | En combat | Coût |
|---|---|---|---|---|---|
| 1 | Levant (est) | Pousse fort, lève la brume | Disperse les fumées | Découvre ce qui se cache | La brume partie, on vous voit aussi |
| 2 | Ponant (ouest) | Mer qui se range, eau claire | Sèche les passages inondés | Tirs plus précis | L'ennemi vise mieux lui aussi |
| 3 | Sirocco (sud-est) | Air brûlant, poussière ocre | Attise les feux | Épuise les équipages adverses | Vos rameurs se fatiguent aussi |
| 4 | Libeccio (sud-ouest) | Grosse houle d'un bord choisi | Fait tourner les moulins | Gêne le tir des nefs | Votre navire roule |
| 5 | Marin (sud) | Pluie tiède, eau calme près des côtes | Couvre les bruits | Cache votre approche | Portée des canons réduite |
| 6 | Grec (nord-est) | Rafales qui couchent les voiles | Ouvre les volets et les portes légères | Détourne la foudre et la fumée | Vos voiles à surveiller |
| 7 | Tramontane (nord) | Ciel d'acier, froid, vitesse | La condensation révèle les inscriptions | Rompt la cadence adverse | Mer dure pour les galères |

Un vent levé ne se rappelle pas avant un délai, et il sert aussi à l'ennemi.

### Équipage et parole
- **Charte** votée au chapitre 1 : parts du butin, soins aux blessés, sort des prisonniers.
- **Confiance** de l'équipage : manœuvres, contestation, puis mutinerie jouable.
- **Parole** : engagements tenus envers alliés et ennemis. Elle ouvre ou ferme des ports et des fins.

### Sensation de jeu (valeurs de départ, à régler en jouant)

| Élément | Exigence |
|---|---|
| Poids | La coque continue sur son erre ; les rames mordent avec un temps |
| Cadence | Tambour, pelles qui plongent ensemble, caméra qui pulse à peine |
| Tir de proue | Recul qui freine le navire, fumée qui masque 2 s, secousse courte |
| Éperonnage | Ralenti à 0,4 pendant 1 s au plus, craquement, vibration |
| Secousses | Modèle à « traumatisme » qui décroît, désactivable |
| Annonce des dangers | Au moins 1 s pour un tir ennemi, 2 s pour une créature |
| Retours | Toute action importante : image, son, vibration |

## 9. Les quêtes

### Système
Une quête est une donnée : identifiant, type, donneur, conditions d'ouverture, étapes, lieux, échecs possibles, récompenses, textes dans les deux langues. Un **journal de bord** dessiné la raconte à la première personne. Aucune flèche : on note des noms de lieux, des relèvements, des croquis. Trois niveaux d'aide à la demande.

| Type | Nombre | Rôle |
|---|---|---|
| Principales | 24 (une par niveau) | L'histoire |
| Compagnons | 15 (3 pour chacun des 5) | Liens, capacités, fins |
| Ports | 24 | La vie des côtes |
| Trésors | 7 énigmes majeures et 30 caches | Récompenses et légende |
| Créatures | 7 | Combat ou apaisement |
| Défis | 1 par semaine | Classement |

### Quêtes de ports (les 24, à détailler en données)

| Quête | Lieu | Donneur | Objectif | Nœud | Récompense |
|---|---|---|---|---|---|
| Le sel de Martil | Martil | Saunière | Escorter une barque de sel | Patrouille portugaise : ruse ou force | Sultanins, rameurs |
| La rançon qu'on refuse | Port-Brisant | Mère d'un pêcheur captif | Ramener le fils sans payer | Échange contre un officier capturé | Parole |
| Le faux corsaire | Tétouan | Al-Hurra | Démasquer qui pille en son nom | Enquête dans le port | Bannière de Tétouan |
| L'eau douce | Morne-Fumée | Vieux puisatier | Retrouver une source | Lecture du terrain | Vivres |
| La caisse du marchand | Port-Brisant | Marchand génois | Rendre une cargaison confisquée | Déplaît à l'équipage | Carte rare |
| Les oliviers | Babors | Village montagnard | Tenir une crique le temps d'une récolte | Défense à terre | Guides |
| Le calfat épuisé | Port-Brisant | Charpentier | Rapporter poix et étoupe | Marché de nuit | Réparations gratuites |
| La fiancée et le rameur | Fort-Ambre | Matteo | Faire passer une lettre | Traverser un blocus | Signaux ennemis |
| Les livres de cuir | Côte de Grenade | Miriam | Sauver une bibliothèque cachée | Poids à bord contre vitesse | Cartes améliorées |
| Le phare éteint | Les Dentelles | Gardien | Rallumer avant la nuit de tempête | Course contre la montre | Raccourci permanent |
| Les éponges | Jijel | Safiya | Protéger les plongeuses | Requins et contrebandiers | Plongée plus longue |
| Le fondeur | Béjaïa | Artisan | Trouver du bronze | Épave sous la forteresse | Pièce de proue |
| La mule et le col | Babors | Amghar | Acheminer de la poudre | Embuscade évitable | Munitions |
| Les enfants des terrasses | Alger | Une famille | Retrouver un enfant avant un bombardement | Toits, temps limité | Parole |
| La jument blanche | Alger | Notable | Transporter un cheval sans le blesser | Naviguer en douceur | Sultanins |
| Le message au sultan | Alger | Khayr ad-Din | Porter une lettre scellée | La lire ou non | Accès à la flotte |
| Les filets de Charybde | Messine | Pêcheur sicilien | Rapporter des filets perdus | Gouffres | Figure de proue |
| Trêve à Ceuta | Le Détroit | Officier portugais | Escorter une délégation | Tenir parole malgré l'équipage | Port neutre |
| Les derniers de la plage | Andalousie | Ancienne du village | Embarquer des familles | Choisir qui part en premier | Renommée |
| La chiourme de Yunus | L'Anneau Bleu | Comite repenti | Délivrer des rameurs | Infiltration d'une galiote au mouillage | Rameurs |
| Le puits de Grenade | Côte de Grenade | Voisine du père | Retrouver ses carnets | Pays sous surveillance | Gravure de tympan |
| L'ambassadeur muet | Tunis | Diplomate | Le mener vivant à bon port | Sabotage à bord | Voile de soie |
| Le marché des nouvelles | La Mangrove | Awa | Recouper trois rumeurs | Déduction | Position d'un trésor |
| La dernière traversée d'Hamza | Côte de Grenade | Hamza | Revoir sa rue | Sans combattre | Clé de sa maison |

### Quêtes de compagnons
Trois actes chacune : confidence, expédition, choix. Le choix change la scène finale du compagnon.

## 10. La chasse au trésor

Tout indice se résout avec ce que le jeu montre. Jamais de marqueur avant la découverte. Une bonne déduction se confirme par un signe.

| Trésor | Lieu | Indice tel que le joueur le lit | Solution | Récompense |
|---|---|---|---|---|
| Les Deux Tours | Côte du Rif | « Que la tour brisée soit à ton levant et le pic à ton midi. » | Croiser deux relèvements (090° et 180°) | Longue-vue |
| La Porte du Ressac | Les Dentelles | « La roche respire ; entre quand elle retient son souffle. » | Plonger entre deux vagues longues sous l'arche | Doublage de coque |
| L'Ombre de la Tour Blanche | Tétouan | « À la mi-journée, l'ombre la plus courte montre la plus vieille citerne. » | À midi, suivre l'ombre jusqu'à la citerne | Voile renforcée |
| La Citerne aux Échos | Fort-Ambre | « Trois coups de tambour ; compte les réponses. » | La salle qui répond trois fois cache le faux mur | Tambour amélioré |
| L'Étoile du Graveur | Alger | « Amène Véga à la main de laiton, et marche vers elle. » | Régler l'astrolabe de nuit, avancer jusqu'au rivage | Carnet du père |
| Le Récif aux Trois Colonnes | L'Anneau Bleu | « La mer ne montre ses colonnes qu'au vent d'ouest. » | Lever le Ponant : l'eau devient claire, plonger | Coursier gravé |
| La Carte sur le Dos | La Vieille Patience | « Ne te fie pas à la terre, elle marche. » | Se repérer aux étoiles seules | Figure de proue légendaire |

Chaque énigme est une donnée avec conditions, zone de fouille, aides et un test prouvant qu'elle est résoluble. Les énigmes d'heure ou de saison se résolvent en **mouillant pour attendre**.

## 11. Créatures de légende

Mythes antiques, récits de marins et contes. On les devine avant de les voir ; leurs attaques sont annoncées ; chacune a une issue de combat et une issue pacifique ; aucune n'est démembrée. Chaque issue pacifique n'emploie que des vents déjà obtenus.

| Créature | Apparence | Lieu | Attaques annoncées | Point faible | Issue pacifique |
|---|---|---|---|---|---|
| **La Murène-Lanterne** (25 m) | Ruban irisé, gueule translucide, leurre imitant un fanal | Les Dentelles | Lueur qui attire, morsure de la coque, vague de la queue | Le leurre | Lever le Levant pour l'éblouir, puis dégager son nid bouché par une ancre |
| **Le Crocodile-Racine** (30 m) | Dos couvert de plantes vivantes, yeux d'ambre | La Mangrove | Immobile comme une île, rouleau, barrage de queue | La gorge quand il bâille | L'endormir au tambour lent et retirer les harpons de Yunus |
| **Le Grand Forgeron** (crabe, 20 m) | Carapace soudée d'ancres et de canons | Morne-Fumée | Pince qui frappe le sol, scories | Articulations refroidies à l'eau | Lui offrir une coque d'épave pour nouvelle carapace |
| **Scylla et Charybde** | Six cous sur la falaise, gouffre en face | Messine | Têtes sur les bancs, tourbillon en cadence | Le repaire ; la phase où le gouffre recrache | Leurrer l'une, attendre le souffle de l'autre |
| **La Bête de l'Anneau** | Avant de requin aveugle, huit bras cerclés de nacre | L'Anneau Bleu | Tourbillon, bras sur l'antenne, jet d'encre | La tache frontale quand elle clignote | La suivre au fond et libérer l'entrée de sa fosse |
| **La Vieille Patience** (600 m) | Colline boisée, ruines sur le dos | On marche sur elle | Secousses, plongée partielle | Aucun : on ne la combat pas | La guider hors de portée des canons |
| **Le Serpent de Foudre** (90 m) | Anguille cuirassée, crêtes qui crépitent | La Ceinture des Grains | Arc vers le plus haut mât, anneau autour du navire | Les crêtes chargées | Planter un mât mort et l'y décharger |

**Les Sirènes**, dans les grottes de Sicile, ne sont pas un boss : leur chant dérègle la cadence des rameurs, et le joueur doit tenir le rythme.

La tempête de 1541 est le dernier adversaire. Ce n'est pas une créature.

**Déroulé d'un boss** : présage, apparition qui donne l'échelle, lecture des attaques, crise qui change le décor, dénouement aux conséquences visibles.

## 12. Campagne : prologue, 7 chapitres et un final, 24 niveaux

Chaque niveau note 3 étoiles : objectif, défi de style, trésor trouvé.

| # | Niveau | Année | Lieu | Contenu principal | Tympan ou nouveauté |
|---|---|---|---|---|---|
| **Prologue** | | | | | |
| 0.1 | La nuit des feux | 1515 | Côte de Grenade | Fuir avec la mère de l'astrolabe | Déplacement, barque |
| **1. Le Levant** | | | | | |
| 1.1 | Le premier départ | 1515 | Port-Brisant | Appareiller, semer une patrouille, explorer une grotte | Tympan 1, tranche verticale |
| 1.2 | La charte | 1515 | Tétouan | Former l'équipage devant al-Hurra | Postes, parole |
| 1.3 | La Murène | 1515 | Les Dentelles | Boss dans les récifs | Vent en combat |
| **2. Le Ponant** | | | | | |
| 2.1 | La côte des Babors | 1516 | Jijel | Rejoindre Aruj | Abordage |
| 2.2 | Le village caché | 1516 | La Mangrove | Gagner la confiance d'Awa | Tympan 2 |
| 2.3 | Le Crocodile-Racine | 1516 | La Mangrove | Boss | Apaisement |
| **3. Le Sirocco** | | | | | |
| 3.1 | Alger ouvre ses portes | 1516 | Alger | La ville et ses factions | Médina |
| 3.2 | La descente espagnole | 1516 | Alger | Défendre la baie, prendre la galiote | Tympan 3 |
| 3.3 | La dernière chevauchée | 1518 | Tlemcen | Couvrir la retraite | Récit, pertes |
| **4. Le Libeccio** | | | | | |
| 4.1 | La course | 1522 | Eaux de Sicile | Devancer Yunus, chants des Sirènes | Manœuvre et cadence |
| 4.2 | La forge sous la cendre | 1522 | Morne-Fumée | Le Grand Forgeron | Tympan 4 |
| 4.3 | Entre deux périls | 1522 | Messine | Scylla et Charybde | Boss double |
| **5. Le Marin** | | | | | |
| 5.1 | Affamer la forteresse | 1529 | Le Peñón | Blocus | Stratégie |
| 5.2 | Le trou bleu | 1529 | L'Anneau Bleu | La Bête, en surface puis en plongée | Tympan 5 |
| 5.3 | Les pierres de la jetée | 1529 | Le Peñón | L'assaut, puis la ville bâtit son port | Siège |
| **6. Le Grec** | | | | | |
| 6.1 | La plage des lanternes | 1530 | Andalousie | Embarquer des familles | Charge et stabilité |
| 6.2 | Sous la chaîne | 1530 | Fort-Ambre | La trace du père, la vérité sur Valcárcel | Tympan 6 |
| 6.3 | Le convoi dans l'orage | 1530 | La Ceinture des Grains | Le Serpent de Foudre, prendre la galère | Boss |
| **7. La Tramontane** | | | | | |
| 7.1 | La lagune | 1535 | Tunis | Fuir la ville reprise | Retraite |
| 7.2 | Sur son dos | 1536 | La Vieille Patience | Explorer les ruines, la guider | Tympan 7 |
| 7.3 | Préveza | 1538 | Préveza | Flotte contre flotte | Ordres d'escadre |
| **Final. Le Maestral** | | | | | |
| 8.1 | Les clochers | 1541 | Valombre | Des noces d'al-Hurra à la cité qui émerge | Les sept vents réunis |
| 8.2 | Le huitième vent | 1541 | Alger | La tempête devant la ville | Tout à la fois |

La flotte impériale est brisée dans tous les cas, comme dans l'Histoire. Le choix de Nour porte sur la suite :
- **Tenir** : garder les vents sur les épaves jusqu'au dernier navire, et rester la gardienne de l'astrolabe.
- **Sauver** : apaiser l'eau et repêcher les naufragés, ennemis compris. Demande une parole intacte.
- **Briser** : démonter l'astrolabe et ne laisser les vents à personne.

**Épilogue**, 1542 : Chefchaouen, auprès d'al-Hurra écartée du pouvoir.

## 13. La tranche verticale : niveau 1.1, « Le premier départ »

**Durée** : 9 à 11 minutes. **Heure** : de l'aube au soleil levé.

| Temps | Événement | Ce que le joueur apprend | Moment fort |
|---|---|---|---|
| 0:00 | Sur les pontons de Port-Brisant, Hamza charge la poudre | Marcher, parler | Les lanternes sur pilotis s'éteignent une à une |
| 1:00 | Larguer, premiers coups de tambour | Cadence | Les quatorze paires de rames plongent ensemble |
| 2:00 | L'entrée des Dentelles, voile établie | Voile et rame, lire la couleur de l'eau | Coraux sous la coque, dauphins |
| 3:00 | Une patrouille portugaise surgit | Fuir ou combattre | Coup de semonce, gerbe d'eau |
| 3:30 | Échange de tirs | Viser en manœuvrant, passe au ras | Les rames ennemies éclatent |
| 5:00 | Échouer la fuste sur un îlot | Tirer au sec, à pied | Eau transparente sur les galets |
| 5:30 | Deux relèvements sur la carte | Énigme des Deux Tours, version d'apprentissage | Le faucon se pose sur la bonne roche |
| 6:30 | Grotte, la Visée | Astrolabe | Des lignes de lumière dessinent un passage |
| 7:30 | Courte plongée | Souffle | Le tympan du Levant brille dans une jarre antique |
| 8:30 | Une lueur passe sous la coque : la Murène | Rien à combattre : fuir entre les récifs | Une silhouette plus longue que le navire |
| 9:30 | Premier vent | Tourner l'araignée | La voile claque, la brume s'ouvre sur deux continents, titre |

**Échec** : navire coulé ou Nour hors de combat, reprise au dernier point. **Défi d'étoile** : ne perdre aucune rame.

## 14. Progression et économie

- **Une monnaie** : les **sultanins**, gagnés en jouant et vendus en boutique.
- **Matériaux** (bois, toile, bronze), gagnés en jouant seulement.
- **Navire** : coque, rames, voilure, pièces de proue, tambour, 3 rangs chacun, visibles.
- **Nour** : souffle, portée de la Visée, vitesse de réglage.
- **Renommée** : points de prestige, jamais achetables.
- **Repaire** : l'atelier d'astrolabes, à Tétouan puis à Alger.
- **Équilibre** : tout navire et toute arme de la boutique peuvent aussi s'obtenir en jouant. Vise 2 à 6 heures de jeu pour un navire et vérifie ce rythme par simulation.
- Ni énergie, ni attente artificielle, ni coffre aléatoire.

## 15. Connexion, sauvegarde et statistiques

**Service** : Google Play Jeux sur Android, Game Center sur iOS. Aucun compte maison, aucune adresse e-mail demandée.

### Règles
- Connexion tentée au démarrage, sans écran bloquant. Refusée ou absente, le jeu continue ; un bouton dans les réglages permet de réessayer.
- La **sauvegarde locale fait foi** pendant le jeu (versionnée, écrite à chaque point de reprise et à la mise en arrière-plan).
- La **copie dans le nuage** est envoyée à la fin d'un niveau, à la mise en arrière-plan et après un achat.
- Scores et succès obtenus hors ligne sont mis en file et renvoyés.
- **Fusion sans perte** entre appareils : meilleure étoile et meilleur temps de chaque niveau, union des déblocages, compteurs par appareil qui ne font que croître. Le solde de sultanins est la somme des gains moins la somme des dépenses de tous les appareils, jamais « le plus grand des deux soldes ».
- Les droits achetés viennent de la boutique (restauration), pas de la sauvegarde.
- Un bouton « effacer mes données » supprime la sauvegarde locale et celle du nuage, avec confirmation.

### Statistiques conservées
Temps de jeu, niveaux et étoiles, meilleurs temps, navires capturés, rendus et coulés, rames brisées, captifs libérés, trésors et caches, quêtes par type, milles parcourus, renommée, parole, confiance, fin obtenue.

Un écran **« Mon registre »** les présente comme un journal de bord.

### Succès (24 au total, dont)
Premier tambour, Sans perdre une rame, Parole tenue, Cent libres, La charte respectée, Entre deux périls, Sans un coup de canon, Plongeuse d'honneur, Les sept tympans, Lecteur d'étoiles, Amiral, Les trois fins.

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
| Renommée | Points de prestige | Plus haut | Depuis toujours | Libre |
| Captifs libérés | Nombre | Plus haut | Depuis toujours | Libre |
| Chasseurs de trésors | Trésors et caches | Plus haut | Depuis toujours | Libre |
| La course du Détroit | Temps sur un parcours fixe | Plus court | Depuis toujours | **Imposé** |
| Défi de la semaine | Score d'une mission à graine fixe | Plus haut | Hebdomadaire | **Imposé** |

**Écran dessiné dans le style du jeu** : onglets par classement, filtre amis ou monde, les dix premiers, ma ligne et mes voisins, pseudonyme et avatar fournis par la plateforme, compte à rebours du défi, bouton « Jouer ce défi », états vide, hors ligne et non connecté. Un bouton ouvre aussi l'interface native du classement. Si une plateforme ne permet pas de lire les scores dans notre écran, affiche l'interface native et dis-le-moi.

Les classements Apple et Google sont séparés : ne promets pas un classement commun aux deux sans serveur, et demande-moi avant d'en ajouter un.

Sans serveur, un score envoyé par le téléphone peut être falsifié. Rejette les valeurs impossibles et présente ces classements comme un jeu amical, sans récompense payante.

## 17. Publicité AdMob entre les niveaux

**Format** : interstitielle.

**Quand** : à chaque passage d'un niveau au suivant. L'écran de résultats s'affiche, le joueur touche « Continuer », la publicité passe, puis le niveau suivant se charge.

**Jamais** : au lancement, à la sortie, pendant une mission, sur un point de reprise, après une défaite ou un « Recommencer », entre le prologue et le niveau 1.1, deux fois en moins de 120 secondes, ni pour un joueur qui a payé « Sans publicité ».

**Comportement** : préchargée au début du niveau ; si elle n'est pas prête, on passe sans attendre ; sauvegarde avant affichage ; rendu et son suspendus, puis repris ; délai de secours pour ne jamais rester bloqué ; la fermeture mène toujours au niveau suivant.

**Consentement** : formulaire Google UMP pour les régions qui l'exigent, puis demande de suivi d'Apple (ATT) sur iOS. Vérifie l'ordre et les conditions dans la documentation officielle à jour. Sans accord, annonces non personnalisées, et le jeu reste complet. Un bouton « Confidentialité » rouvre les choix.

**Tests** : uniquement les annonces de test en développement. Identifiants de démonstration interstitielle de Google : Android `ca-app-pub-3940256099942544/1033173712`, iOS `ca-app-pub-3940256099942544/4411468910` (ce second est à confirmer sur la page officielle). La bascule vers les vrais identifiants dépend du mode de construction, sur les deux plateformes, et un test échoue si une version de production contient un identifiant de test. Ne clique jamais une annonce réelle.

**Identifiants** : une application AdMob par jeu et par plateforme. N'utilise pas ceux des autres jeux du dépôt. Public visé : 13 ans et plus, application non destinée aux enfants.

## 18. La boutique et les achats intégrés

### Écran
Onglets **Navires, Armes, Parures, Sultanins**. Chaque article montre le modèle 3D qui tourne, ses caractéristiques comparées à l'actuel, **la manière de l'obtenir en jouant**, et le prix fourni par la boutique (jamais écrit en dur). Bouton « Restaurer les achats » visible. Ni fausse promotion, ni compte à rebours de pression.

### Catalogue (prix indicatifs, à me faire valider)

| Identifiant | Type | Contenu | Prix |
|---|---|---|---|
| `vents_sans_pub` | Permanent | Retire les interstitielles | 3,99 € |
| `vents_pack_depart` | Permanent | Sans publicité, brigantin de Martil, 2 000 sultanins | 4,99 € |
| `vents_navire_brigantin` | Permanent | Brigantin de Martil | 1,99 € |
| `vents_navire_galiote` | Permanent | Galiote de Jijel | 3,99 € |
| `vents_navire_galere` | Permanent | Galère capitane | 6,99 € |
| `vents_navire_nef` | Permanent | Nef capturée | 6,99 € |
| `vents_arme_pierriers` | Permanent | Pierriers jumelés | 0,99 € |
| `vents_arme_coursier` | Permanent | Coursier de bronze gravé | 1,99 € |
| `vents_arme_feu` | Permanent | Pots à feu | 1,99 € |
| `vents_arme_lames` | Permanent | Sabre et adarga | 0,99 € |
| `vents_parure_tetouan` | Permanent | Voiles et poupe de Tétouan | 2,99 € |
| `vents_parure_alger` | Permanent | Voiles et poupe d'Alger | 2,99 € |
| `vents_sultanins_500` | Consommable | 500 sultanins | 0,99 € |
| `vents_sultanins_3000` | Consommable | 3 000 sultanins | 4,99 € |
| `vents_sultanins_7000` | Consommable | 7 000 sultanins | 9,99 € |
| `vents_sultanins_16000` | Consommable | 16 000 sultanins | 19,99 € |

Sur l'App Store, un identifiant de produit est unique pour tout le compte développeur : garde le préfixe.

Un navire ou une arme achetés servent en mer libre, en rejouant et dans les missions qui n'imposent pas de navire. Une mission ajuste son opposition au rang du navire pour rester intéressante. Les défis classés les ignorent.

### Fiabilité des achats
- Ne livre qu'un achat **confirmé**. Un paiement en attente affiche « en attente » et se livre plus tard.
- Au démarrage et à la reprise : traite les transactions non terminées et écoute les mises à jour (paiement différé, demande à un parent, code promotionnel).
- Jamais de double crédit : journal des transactions déjà livrées.
- Google rembourse un achat non accusé de réception sous trois jours : vérifie par un essai que l'extension le fait, pour les permanents comme pour les consommables.
- Restauration des permanents ; les sultanins achetés n'expirent jamais.
- Remboursement ou révocation : retire le droit à la prochaine vérification.
- Sans serveur, la validation se fait sur l'appareil et se contourne. Propose-moi une validation côté serveur avant tout succès commercial, sans la mettre en place d'office.
- Si la boutique est injoignable : écran lisible, aucun bouton mort.

## 19. Confidentialité

La publicité, les services de jeu et les achats changent ce qu'il faut déclarer : étiquettes de confidentialité Apple, manifeste de confidentialité, formulaire « Sécurité des données » de Google, politique publiée et liée dans le jeu. La politique doit dire qu'il y a des interstitielles. Rédige les brouillons et la liste des données de chaque extension ; je valide et je dépose.

## 20. Ce que moi seul peux faire

Prépare-moi une liste pas à pas, sans me demander de mot de passe :
1. Créer l'application dans la Play Console et dans App Store Connect, avec l'identifiant choisi.
2. Signer l'accord des applications payantes chez Apple, et créer le profil de paiement chez Google.
3. Activer Play Jeux (avec les sauvegardes), Game Center et iCloud, puis créer les classements et les succès (fournis-moi le tableau des identifiants, noms et icônes).
4. Créer les 16 produits (fournis le tableau prêt à recopier).
5. Créer l'application AdMob de chaque plateforme et le bloc interstitiel, et configurer le message de consentement.
6. Créer les comptes de test.

Tant que ce n'est pas fait, le jeu fonctionne avec des **services simulés** qui répondent comme les vrais, y compris en échec.

## 21. Direction artistique : hyper réalisme

**Palette** : bleu cobalt et turquoise des criques, blanc de chaux, ocre des remparts, vert sombre des cèdres, or du soir, cuivre du laiton.

### La mer, priorité absolue
- Somme de vagues de Gerstner avec normales analytiques ; en Méditerranée, houle plus courte et clapot plus vif que sur un océan.
- **Une seule vérité** : la même fonction alimente le shader et la flottaison ; la hauteur en un point se retrouve par quelques itérations, et un test compare processeur et carte graphique.
- Maillage en anneaux de détail autour de la caméra ; origine flottante.
- Couleur selon la profondeur, reflet du ciel selon l'angle, transmission dans les crêtes, scintillement sans crépitement.
- Écume aux crêtes, aux coques, sur les rives ; sillage persistant ; **trous d'eau et ruissellement à chaque coup de rame**.
- Eau peu profonde : réfraction, caustiques, ombre du navire sur le sable.

### Ciel, côtes et villes
Ciel cohérent avec l'heure, air chaud qui tremble, brume du Détroit, poussière de Sirocco, grains. Villes modulaires : chaux écaillée, tuiles vertes, bois de cèdre, zelliges, marchés d'étoffes et de jarres. Remparts avec une usure logique. Architecture propre à chaque ville, documentée par des sources, sans copier de monuments actuels postérieurs à l'époque.

### Navires et hommes
Coques noircies au suif, poupes peintes, rames polies par les mains, voiles latines translucides et rapiécées, bannières qui claquent. Rameurs animés en groupe par instances, tous légèrement différents. Costumes d'après des gravures et des textiles d'époque, sans déguisement orientaliste.

### Techniques par palier

| Technique | Bas | Moyen | Haut |
|---|---|---|---|
| PBR en espace linéaire, rendu HDR, tons AgX ou ACES | oui | oui | oui |
| Éclairage d'environnement depuis le ciel | oui | oui | oui |
| Vagues de Gerstner | 4 | 8 | 12 |
| Réfraction et caustiques | non | oui | oui |
| Reflet du navire | non | simplifié | basse résolution |
| Ombres en cascade | taches | 1 | 2 |
| Éblouissement, exposition adaptative | non | oui | oui |
| Rais de lumière, brume simplifiée | non | simplifiés | oui |

**Lumière** : chaque mission a une heure fixe. Précalculés par moment : occlusion des modules et sondes des intérieurs. En direct : mer, navires, voiles, personnages, canons, lanternes. Rien de destructible n'entre dans le précalcul.

## 22. Références et plans cibles

Avant de modéliser, constitue la planche dans `refs/` : une image de concept par plan (que je valide), des photos libres de droits (mer Méditerranée, répliques de galères, médinas, côtes du Rif et de Kabylie), des gravures du XVIe siècle pour les costumes, et mes références. Une référence guide, elle ne se recopie pas.

| Plan | Niveau | Ce que l'image montre |
|---|---|---|
| A « Appareillage » | 1.1 | Aube. La fuste quitte Port-Brisant, lanternes encore allumées sur les pilotis, voile traversée par le soleil bas |
| B « Proue contre proue » | 1.1 | Deux navires à 40 m, flamme du coursier, rames levées, gerbe d'eau |
| C « La jarre » | 1.1 | Eau claire, rai de lumière, le tympan de laiton dans une jarre antique |
| D « Plancton » | 2.2 | Pirogues la nuit, sillages cyan, racines monumentales |
| E « Alger » | 3.1 | La ville blanche en gradins vue du large au soir, l'îlot fortifié devant |
| F « Sous la coque » | 5.2 | Vue d'en haut : le navire minuscule, l'ombre immense qui passe dessous |
| G « La Ceinture » | 6.3 | Galiote qui plonge dans un creux, éclair, paquets de mer sur le pont |
| H « La tortue » | 7.2 | La colline se soulève, cascades sur la carapace, œil au premier plan |
| I « Valombre » | 8.1 | Des clochers sortent de la mer sous un ciel doré et noir |
| J « Le Maestral » | 8.2 | L'armada sous un ciel de plomb, mer démontée |

Compare capture et plan cible côte à côte, nomme les trois écarts les plus visibles et corrige-les dans cet ordre.

## 23. Son et musique

- Tambour de chiourme qui est aussi une jauge : on entend la fatigue.
- Rames, bois qui travaille, vergue qui grince, vent dans la toile.
- Canons : l'éclair avant le son selon la distance.
- Villes : marchands, métiers, eau des fontaines, langues mêlées (arabe maghrébin, castillan, turc, italien, hébreu), **relues par des locuteurs avant publication**.
- Musique originale inspirée des traditions andalouse, maghrébine et ottomane, sans pastiche, sans récitation religieuse. Un motif par vent.
- Format AAC (`.m4a`), volumes séparés, sous-titres toujours disponibles.

## 24. Commandes, interface, accessibilité

| Mode | Pouce gauche | Droite |
|---|---|---|
| Navigation | Barre, cadence | Longue-vue, carte, astrolabe, postes |
| Combat | Barre, cadence | Coursier (maintenir, glisser), pierriers, éperon |
| À pied | Manette flottante | Action, grimpe, Visée |
| Plongée | Manette flottante | Monter, descendre, saisir |

- Manette Bluetooth, mode gaucher, boutons déplaçables, zones de 48 points au moins.
- **Écrans** : titre, reprise, carte, journal de quêtes, carnet (vrai, discuté, légende), registre, classements, boutique, réglages (dont confidentialité et restauration des achats).
- Accessibilité : secousses réduites, roulis de caméra atténué, réglage automatique de l'astrolabe, alertes doublées, palette adaptée au daltonisme, taille des textes.
- Français et anglais dès le départ ; arabe envisagé, avec une interface capable de s'écrire de droite à gauche.

## 25. Architecture technique

### Dépôt
Le dépôt contient d'autres jeux Capacitor, avec publicité et achats déjà en place. Lis leur code et leurs README pour reprendre ce qui marche. Ce jeu vit dans `huit-vents/`, avec ses projets `android/` et `ios/`. Ne modifie pas les autres et n'utilise ni leurs identifiants publicitaires ni leurs identifiants de produit.

### Pile
- TypeScript strict, Vite, Vitest.
- `three` en version figée (r188 au 26 décembre 2026 ; vérifie).
- Rapier (`@dimforge/rapier3d-compat`, 0.21.0 à la même date). Flottaison, rames et voiles : modèle maison.
- Simulation à pas fixe de 60 Hz, déterministe, interpolée à l'affichage.
- glTF avec compression meshopt, textures KTX2.
- Capacitor : **demande-moi la version à J0.** La 9 exige iOS 16, Android `minSdk` 26 et `targetSdk` 37, Node 24 et Xcode 27. La 8, celle des autres jeux, accepte Node 22 et Xcode 26.
- Extensions déjà utilisées dans le dépôt, à vérifier dans leur version actuelle : `@capacitor-community/admob`, `@capgo/native-purchases`, `@capacitor/preferences`.

### Moteur de rendu : à trancher à J1 par la mesure
La documentation de la r188 qualifie `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux ne partagent ni matériaux ni post-traitement. Construis la même scène de mer dans les deux, mesure sur un iPhone et un Android réels, consigne la décision. À égalité, choisis `WebGLRenderer`.

### Pièges des WebViews
- WebGPU n'existe qu'à partir d'iOS 26, et sur Android d'environ la version 121 de la WebView.
- Un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo de mémoire graphique, sans appeler `onDeviceLost`. Prévois un chien de garde.
- Une publicité ou un écran d'achat met l'application en arrière-plan : sauvegarde avant, et survis à un rechargement de la WebView au retour.
- Sur Android, gère `onRenderProcessGone`.
- Vise 60 images par seconde ; ne promets pas 120.

### Organisation proposée
```
huit-vents/src/
  core/        boucle, temps, entrées, événements, sauvegarde, fusion
  render/      moteur, matériaux, post-traitement, qualité
  sea/         vagues, écume, sillage, météo
  sailing/     rames, voiles, gouvernail, flottaison, voies d'eau
  naval/       tir, éperon, rames brisées, abordage
  onfoot/  dive/  astrolabe/  quests/  treasure/  creatures/  crew/  ai/
  services/    interfaces jeu, pub, boutique, consentement
    native/    implémentations Android et iOS
    fake/      simulation pour le navigateur et les tests
  content/  ui/  audio/  i18n/
```

Le jeu ne parle aux services que par leurs interfaces. Aucune allocation dans la boucle ; réserves d'objets ; libération à chaque changement de zone ; chargement progressif.

## 26. Budgets de performance

| | Bas | Moyen | Haut |
|---|---|---|---|
| Images par seconde | 30 stables | 60 | 60 |
| Ratio de pixels | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 120 | 200 | 300 |
| Triangles visibles | 250 000 | 500 000 | 900 000 |
| Sommets de la mer | 20 000 | 45 000 | 90 000 |
| Mémoire graphique | 130 Mo | 220 Mo | 350 Mo |
| Navires détaillés | 2 | 3 | 5 |
| Rameurs animés | 28 simplifiés | 60 | 100 |
| Particules | 1 500 | 5 000 | 12 000 |

Points de départ à corriger par la mesure. Le palier moyen inclut l'iPhone 13. Les budgets tiennent avec les extensions de publicité, de boutique et de jeu chargées. Menu en moins de 5 s, niveau en moins de 10 s, 30 minutes sans hausse continue de la mémoire. Pour Préveza, les navires lointains sont des instances simplifiées.

## 27. Chaîne des assets

| Asset | Triangles (proche / moyen / loin) | Textures |
|---|---|---|
| Navire du joueur | 80 000 / 25 000 / 4 000 | 2 048 px, atlas partagés |
| Navire ennemi | 35 000 / 12 000 / 2 000 | 1 024 px |
| Personnage proche | 20 000 / 8 000 / 2 000 | 1 024 px, 65 os au plus |
| Rameur | 4 000 / 1 500 / 500 | Atlas commun |
| Grande créature | 60 000 / 20 000 / 5 000 | 2 048 px |
| Module de ville ou de côte | 15 000 / 5 000 / 1 000 | 1 024 px |

Navires modulaires ; chaîne image de concept, modèle Blender construit par script, revue de silhouette, export GLB, contrôle automatique des budgets. Sources CC0, CC-BY avec crédit, créations maison. Les personnages humains animés sont le poste le plus coûteux : peu de modèles vus de près, variantes par costumes. Volumes simples d'abord. Moins de 800 Mo installé ; au-delà, chapitres téléchargeables.

## 28. Joue à ton propre jeu, puis recommence

### Les prises à prévoir dès J1
- Interface `window.__VENTS__` en développement : état, compteurs (temps d'image, appels, triangles, textures), commandes (charger une scène, régler le vent, avancer de N pas, capturer, forcer une réponse de service : publicité absente, achat en attente, nuage en conflit).
- Scènes nommées : `mise-a-l-eau`, `proue`, `eperon`, `voie-d-eau`, `crique`, `grotte`, `plongee`, `murene`, `mangrove`, `alger`, `tempete`, `resultats`, `boutique`, `classements`.
- Graine fixe et rejeu d'une suite d'entrées.

### La boucle
1. Joue avec les vraies commandes, pas seulement depuis une scène préparée.
2. Compose une planche-contact de 12 vues en une image.
3. Enregistre une courte vidéo avec le son ; regarde-la, ou extrais des images.
4. Compare au plan cible.
5. Nomme les trois défauts les plus graves.
6. Corrige, rejoue avec la même graine, compare.
7. Recommence tant qu'il reste du budget.

### Invariants testés automatiquement
- La coque ne flotte pas au-dessus de l'eau et ne s'y enfonce pas au-delà de la tolérance.
- Sans rames et face au vent, un navire n'avance pas.
- Chaque énigme est résolue par un robot qui ne lit que ses indices.
- Chaque quête peut se terminer ; aucune ne bloque une autre.
- Aucune publicité hors d'un passage de niveau, ni pour un joueur « Sans publicité ».
- Un achat rejoué deux fois ne crédite qu'une fois ; un achat en attente ne livre rien.
- Deux sauvegardes divergentes fusionnent sans perte ni duplication de sultanins.
- Un défi classé donne le même équipement à un joueur qui a tout acheté et à un débutant.
- Sans réseau, sans compte, consentement refusé : on peut finir le niveau 1.1.
- Mesures sur au moins 90 images par scène ; un rendu sans carte graphique sert à comparer, pas à annoncer une cadence.

### Quand je signale un défaut
Je donne une capture, ce que je faisais et la direction du regard. Enregistre ce point de vue, reproduis, corrige, puis ajoute un test.

## 29. Sous-agents

| Rôle | Périmètre | Livrable |
|---|---|---|
| Direction (toi) | Architecture, intégration, arbitrages, revue visuelle | Jalon jouable |
| Mer et ciel | Vagues, écume, météo, lumière | Scène de mer mesurée |
| Navires | Concept, Blender, GLB, rames, dégâts | Navires aux budgets |
| Villes et côtes | Modules, végétation | Zones jouables |
| Personnages et créatures | Rigs, animations, comportements | Modèles testables |
| Quêtes et récit | Données, dialogues, carnet historique | Contenu validé, sources jointes |
| Services | Jeu, pub, boutique, sauvegarde | Interfaces, simulations, tests |
| Son | Tambour, navire, villes, musique | Fichiers et mixage |
| Testeur | Joue, capture, signale ; ne corrige pas | Défauts classés |

Chaque sous-agent reçoit son budget, son plan cible, son dossier et ses formats. Vérifie toi-même avant d'intégrer.

## 30. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, risques, récit du niveau 1.1, images de concept | J'ai validé le plan et les images |
| J1 La mer et la galiote | Houle, flottaison, rames, voile, choix du moteur | Naviguer 5 minutes est un plaisir, sur un vrai téléphone |
| J2 L'image | Plan A atteint | Les captures convainquent, budgets tenus |
| J3 Le combat | Tir de proue, rames, éperon, un ennemi intelligent | Un duel complet est lisible et tendu |
| J4 La côte | À pied, une énigme, grotte, plongée, astrolabe | On trouve le tympan sans aide écrite |
| J5 Tranche verticale | Niveau 1.1 complet et son journal de quête | Jouable de bout en bout sur Android et iOS |
| J6 Services | Connexion, sauvegarde, classements, publicité, boutique | Tous les parcours passent avec les comptes de test sur les deux plateformes |
| J7 Chapitre 1 | Niveaux 1.2 et 1.3, premières quêtes | Chapitre fini et noté |
| J8 Contenu | Chapitres 2 à 7 et final, un par livraison | Chaque niveau et quête finissables |
| J9 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J10 Publication | Icônes, fiches, déclarations | Versions de test internes livrées |

Arrête-toi à la fin de chaque jalon jusqu'à J6 inclus.

Les interfaces de services (section 25) existent dès J1 en version simulée, pour ne pas tout reprendre à J6.

**Si le périmètre ne tient pas**, coupe dans cet ordre, avec mon accord : villes historiques réduites à leur port vu de la mer, quêtes de ports, plongée libre, nef capturée, puis nombre de niveaux. Ne sacrifie jamais les lieux de légende, la mer, la sensation des rames, les quêtes principales ni la fiabilité des achats.

## 31. Publication

- iOS : Xcode 26 et SDK iOS 26 au minimum.
- Android : API 36 au minimum, pages mémoire de 16 Ko (exigées pour les mises à jour à partir du 1er février 2027). Vérifie la version de la bibliothèque de facturation exigée par la Play Console.
- Gros contenus : « Background Assets » chez Apple, et non les « On-Demand Resources », dépréciées.
- Classification : des armes fréquentes mènent à 13+ chez Apple, une violence réaliste fréquente à 18+. Vise 13+ avec la règle « pas de gore ».
- Fais relire le traitement historique et les langues par des personnes compétentes avant de publier.
- Ne publie ni n'envoie rien sans mon accord.

## 32. Façon de travailler

- Lis d'abord le dépôt et ses conventions.
- Tiens `PROGRESS.md`, `DECISIONS.md`, `ASSETS.md` et `HISTOIRE.md` (chaque fait, sa source, son statut). Un commit par étape cohérente.
- Vérifie la documentation à jour des bibliothèques au lieu de te fier à ta mémoire.
- Avance seul sur les choix réversibles. Demande-moi pour : titre, identifiant, version de Capacitor, prix, dépense, publication.
- Ne me demande jamais de mot de passe et n'écris aucun secret dans le dépôt.
- À chaque fin de jalon : ce qui marche, les captures, les chiffres, ce qui n'est pas vérifié, la suite.

## Ta première tâche

Ne code pas encore.
1. Lis le dépôt, ses jeux existants et mes références.
2. Raconte-moi le niveau 1.1 tel que le joueur le voit et l'entend, instant par instant.
3. Produis les images de concept des plans A, B et C, ou décris-les précisément si tu n'as pas de générateur d'images.
4. Vérifie les repères historiques du prologue et du chapitre 1 et donne tes sources.
5. Rends le plan de J1 à J6, les risques classés, l'arborescence et les questions dont la réponse change le plan.
