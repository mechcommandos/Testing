# LES SEPT CLOCHES : prompt de réalisation

> **Mode d'emploi.** Copiez tout ce qui suit la ligne `--- DÉBUT DU PROMPT ---` dans une session d'agent de code ouverte sur le dépôt.
> **Vos références.** Déposez dans `docs/sept-cloches/refs/` des images, des clips ou l'adresse d'un jeu dont la sensation vous plaît.
> **Durée.** Le prompt fixe un temps minimum par jalon. Dans Codex, activez le mode Persistent. Avec un autre agent, relancez la session tant que le budget n'est pas consommé. Un long budget coûte plus de jetons.
> **Titre.** « Les Sept Cloches » est un titre de travail. Sa disponibilité comme marque n'a pas été vérifiée.
> **Base.** Les ressources relayées par Nader Dabit le 18 décembre 2026 (analyse dans `docs/saltwake/ANALYSE-TWEET.md`).

--- DÉBUT DU PROMPT ---

## 0. Ton rôle et ta mission

Tu es directeur technique, directeur artistique, game designer principal et développeur senior 3D temps réel. Tu vas réaliser **LES SEPT CLOCHES**, un jeu d'aventure navale et de chasse au trésor, au rendu hyper réaliste, pour **Android et iOS**, avec **Three.js** et **Capacitor**.

Le joueur commande un navire, se bat au canon, débarque sur des îles, déchiffre des cartes, plonge dans des grottes et affronte ou apaise des créatures gigantesques.

**La qualité demandée, sans ambiguïté.** Une capture doit passer pour le photogramme d'un grand film d'aventure maritime : une mer qui a de la masse et de la transparence, des voiles traversées par la lumière, du bois trempé qui brille, de la fumée de poudre qui roule au vent, des créatures dont on sent l'échelle. Une mer en plastique bleu, des navires qui glissent comme sur un rail, des aplats de couleur ou un air de dessin animé sont des échecs, même si tout fonctionne.

### Budget de temps

| Jalon | Temps de travail minimum |
|---|---|
| J0 Cadrage | Pas de minimum |
| J1 La mer et le navire | 5 heures |
| J2 L'image | 8 heures |
| J3 Le combat naval | 5 heures |
| J4 L'île, le trésor et la plongée | 6 heures |
| J5 La tranche verticale | 8 heures |

- Livre une version jouable le plus tôt possible, puis améliore-la sans attendre mon retour. Je peux te réorienter en cours de route.
- Quand les critères du jalon sont atteints et qu'il reste du temps, continue à corriger ce que montrent tes captures.
- N'arrête avant que si tu es bloqué, et dis pourquoi.
- À la fin du jalon, arrête-toi et montre-moi.

## 1. Règles non négociables

1. **Œuvre originale.** Aucun élément de *Pirates des Caraïbes* ni d'une autre franchise : noms, personnages, navires, objets magiques, malédictions, créatures telles qu'elles y sont dessinées, répliques, musiques, affiches. La piraterie historique, le folklore et la nature sont libres ; les œuvres des autres ne le sont pas.
2. **Tranche verticale d'abord.** Un seul niveau (1.1), fini au niveau de qualité visé, avant tout autre contenu.
3. **Rien n'est « fait » sans preuve.** Capture pour le visuel, chiffre mesuré pour la performance, test pour la logique. Dis ce que tu n'as pas vérifié, en particulier ce qui exige un vrai téléphone.
4. **Licences tracées.** Chaque asset figure dans `ASSETS.md` avec source, auteur et licence. Ni licence non commerciale ni origine inconnue.
5. **Pas de gore.** Un équipage vaincu se rend, saute à l'eau ou fuit en chaloupe. Un duel finit par un désarmement ou une chute. Aucun sang, aucune blessure montrée. Peu de références à l'alcool et au tabac.
6. **Une histoire digne.** La Caraïbe de 1716 est marquée par l'esclavage et la colonisation. Ne les décore pas et ne les efface pas. Les personnages d'origines diverses ont leurs propres buts et leur propre voix. Aucune religion vivante n'est transformée en monstre ou en gadget.
7. **Données avant code.** Niveaux, navires, créatures, énigmes, dialogues et sonneries sont des fichiers typés et validés.

## 2. Vision

**Pitch.** 1716. Solène Marec, fondeuse de cloches, débarque dans un archipel où la mer obéit au son. Sept cloches englouties commandent les vents, les marées et les bêtes des profondeurs. Une compagnie marchande les veut pour posséder les routes. Un capitaine en deuil les veut pour rappeler ses morts. Solène veut comprendre pourquoi son père les a fondues.

**Six piliers**, à relire avant chaque décision :

| Pilier | Ce que le joueur ressent | Traduction concrète |
|---|---|---|
| La mer vit | Elle porte, pousse et menace | Houle, écume, sillage, météo qui change le jeu |
| Le navire pèse | Cent tonnes de chêne | Inertie, gîte, roulis, grincements, dégâts qui restent |
| La découverte | J'ai trouvé seul | Énigmes justes, repères réels dans le monde, aucune flèche |
| Le vertige de l'échelle | Je suis minuscule | Créatures plus grandes que le navire, annoncées avant d'être vues |
| Le son comme pouvoir | Ma cloche change le monde | Sonneries jouées par le joueur, effets visibles sur la mer |
| L'équipage | Des gens, pas des points de vie | Voix, partage du butin, confiance qui monte et descend |

**Format.** Paysage. Niveaux de 6 à 12 minutes avec points de reprise toutes les 2 à 3 minutes. Solo, hors ligne.

**Modèle économique par défaut** : premium, sans publicité ni achats intégrés. Demande avant de changer cela.

## 3. L'univers : les Îles Sonnantes

Un archipel imaginaire au bord de la Caraïbe, que les cartes officielles dessinent mal. Ses marins disent qu'il « sonne » : par nuit calme, on entend des cloches sous l'eau.

**La légende.** Il y a cent ans, la cité de Valombre tenait la mer en respect avec un carillon de huit cloches. Ses maîtres voulurent l'employer pour noyer leurs rivaux. La huitième cloche sonna, et c'est Valombre qui fut engloutie. Les sept autres furent dispersées. La huitième n'a jamais été retrouvée, parce que ce n'est pas un objet : c'est la marée elle-même.

**Il y a dix ans**, Yann Marec, fondeur breton, fut engagé pour refondre les cloches fêlées. Il disparut après la septième.

**Les règles du monde**, que le joueur apprend en jouant :
- **Le vent** a une direction et une force visibles sur les voiles, les flammes, la fumée et la crête des vagues.
- **La marée** monte et descend selon la lune. Des passes, des grottes et des plages n'existent qu'à marée basse.
- **La lune** change la marée et le comportement des créatures.
- **Le son** porte sur l'eau : une cloche, un coup de canon ou un chant attire ou éloigne.

**Ton.** Aventure, mystère, humour d'équipage, quelques moments d'effroi et d'émerveillement. Dialogues courts, doublables, sous-titrés.

**Lieux.**

| Zone | Caractère | Image forte |
|---|---|---|
| Port-Brisant | Port franc bâti avec des bois d'épaves | Lanternes sur pilotis à l'aube |
| Les Dentelles | Labyrinthe de récifs affleurants | Eau turquoise, coraux sous la coque |
| La Mangrove aux Mille Racines | Chenaux sombres, village caché | Racines comme des nefs, brume verte |
| Morne-Fumée | Île volcanique | Sable noir, coulées, mer qui fume |
| L'Anneau Bleu | Atoll et trou bleu sans fond connu | Cercle d'encre au milieu du turquoise |
| La Vieille Patience | Une tortue si grande qu'on l'a prise pour une île | La colline qui se soulève |
| La Ceinture des Grains | Mur d'orages permanents | Trombes, éclairs, mâts qui chantent |
| Fort-Ambre | Comptoir fortifié de la Compagnie | Murailles ocre, chaîne en travers de la rade |
| Valombre | La cité engloutie | Des clochers qui sortent de la mer |

## 4. Personnages

Pour chacun : fiche de données, portrait, modèle 3D si le joueur le voit de près, couleur de sous-titre, timbre de voix, animations signature.

### Solène Marec, 27 ans, capitaine élue, le personnage joué
- **Métier** : fondeuse de cloches à Tréguier. N'a jamais commandé un navire au début.
- **Silhouette** : tablier de cuir de fonderie recoupé en manteau court, avant-bras marqués par le bronze, cheveux noués dans un foulard indigo, diapason à la ceinture (une invention toute neuve).
- **Caractère** : obstinée, précise, parle aux objets avant de parler aux gens.
- **Arc** : cherche son père, apprend à commander, doit décider qui a le droit de tenir la mer.
- **Capacité, l'Oreille** : frapper le diapason fait résonner les creux. Révèle caveaux, coffres enfouis, parois minces et cloches proches, par une onde visible et un accord.
- **Réplique type** : « Une cloche fêlée ne ment pas. Elle dit juste où elle a mal. »

### Ignace Dorvil, 52 ans, quartier-maître
- Ancien canonnier de marine, à moitié sourd, élu par l'équipage pour garder la charte-partie et arbitrer le butin.
- **Silhouette** : massif, veste de marine dont les boutons ont été arrachés un à un, registre de cuir sous le bras.
- **En jeu** : recharge des canons plus rapide ; il annonce le meilleur moment de la bordée.
- **Tension** : quitte le bord si la charte est trahie deux fois.

### Tamar de Leon, 44 ans, navigatrice et astronome
- **Silhouette** : longue redingote usée aux coudes, quartier de Davis en bandoulière, doigts tachés d'encre.
- **En jeu** : relève les gisements sur la carte, prévoit marées et grains.
- **Arc** : a vendu autrefois une carte à la Compagnie et le cache.

### Kélé, 19 ans, plongeur du village des marrons
- **Silhouette** : torse bandé de toile, lame courte à la cuisse, collier de nacre gravé.
- **En jeu** : plongées longues, repère les courants, guide sous l'eau.
- **Arc** : veut que son village cesse d'être un secret à protéger et devienne un lieu libre reconnu.

### Frère Amaro, 61 ans, charpentier et chirurgien
- Ancien moine, soigne et calfate avec la même patience. Nomme ses outils.
- **En jeu** : réparations sous le feu, remise à flot.

### Mère Adjoa, cheffe du village de la Mangrove
- Stratège. N'aide que contre des engagements tenus. Refuse qu'on décide de la mer sans les siens.

### Roque Salgado, dit « le Glas », 49 ans, capitaine rival
- Ancien apprenti de Yann Marec. A perdu femme et enfants dans un grain et croit que le carillon complet peut les lui rendre.
- **Silhouette** : manteau couleur d'ardoise, une petite cloche muette au cou dont il a ôté le battant.
- **Navire** : *La Veuve-Claire*, brigantine aux voiles gris perle.
- Ennemi, puis allié ou adversaire final selon les actes du joueur.

### Aurèle de Vaubrécourt, 38 ans, intendant de la Compagnie du Levant Occidental
- Courtois, exact, jamais cruel par plaisir. « Qui tient la marée tient le commerce. »
- **Silhouette** : habit ambre sans un pli, canne-règle graduée, secrétaire à sa suite.
- **Navire** : *Le Sceptre*, vaisseau de soixante canons.

### Amiral, fou brun apprivoisé
- Éclaireur ailé : signale voiles, hauts-fonds et ailerons. Vole le biscuit.

## 5. Factions

| Faction | Manière de combattre | Signature visuelle | Signature sonore | Faiblesse |
|---|---|---|---|---|
| Compagnie | Ligne de bataille disciplinée, signaux par pavillons | Ambre et bleu sombre | Tambour et sifflet | Perd sa cohésion sans navire amiral |
| La Fratrie du Glas | Attaque de nuit, voiles grises, abordages | Ardoise, nacre | Une seule note tenue | Refuse de laisser des hommes à l'eau |
| Naufrageurs de lanterne | Faux fanaux, brûlots, récifs | Toile goudronnée, lanternes rouges | Conques | Fuient un combat franc |
| Marrons de la Mangrove (alliés) | Pirogues rapides, pièges, connaissance des chenaux | Teintures végétales, nacre | Tambours d'appel | Peu d'artillerie |

**Intelligence artificielle navale** : chaque navire choisit entre gagner le vent, présenter sa bordée, fuir, aborder ou secourir. Il ne tire que si sa géométrie le permet. Il annonce ses intentions par des gestes visibles (sabords qui s'ouvrent, voiles qu'on borde, pavillons).

**Réglage par la simulation** : fais combattre les intelligences sans affichage, en accéléré, avec des variantes de paramètres. Garde celles qui manœuvrent bien et mettent sous pression sans injustice. Mesure le temps sous le feu, les bordées reçues, les fenêtres de fuite et les défaites.

## 6. Les navires

### Navires du joueur

| Navire | Type | Longueur | Canons | Équipage | Force | Faiblesse | Obtention |
|---|---|---|---|---|---|---|---|
| **La Mésange** | Sloop | 18 m | 10 | 40 | Remonte au vent, faible tirant d'eau | Coque fragile | Chapitre 1 |
| **La Bonne-Rumeur** | Brigantine | 26 m | 18 | 90 | Polyvalente | Moyenne partout | Chapitre 3 |
| **Le Tocsin** | Frégate | 38 m | 32 | 200 | Bordée terrible, grosse cloche de bord | Lente à virer, échoue vite | Chapitre 6 |

Chaque navire a un nom peint à la poupe, une figure de proue, des décorations qui racontent ses voyages et des réparations visibles après chaque combat.

### Adversaires

| Navire | Rôle | Particularité | Apparaît |
|---|---|---|---|
| Chaloupe armée | Harcèlement | À rames, ignore le vent | Ch. 1 |
| Cotre garde-côte | Poursuite | Rapide, appelle des renforts | Ch. 1 |
| Brûlot | Navire incendiaire, abandonné par son équipage avant l'impact | À couler avant le contact | Ch. 2 |
| Brigantine de la Fratrie | Duelliste | Manœuvre pour prendre en enfilade | Ch. 3 |
| Frégate de la Compagnie | Ligne de bataille | Boulets ramés contre vos mâts | Ch. 5 |
| Le Sceptre | Boss | Deux ponts de canons, escorte de frégates | Ch. 7 |

### Anatomie d'un navire
- **Coque** en 4 flancs et 6 compartiments. Un boulet sous la flottaison crée une voie d'eau : le compartiment se remplit, le navire s'alourdit, gîte, puis coule.
- **Mâts** avec points de rupture. Un mât tombé traîne dans l'eau et fait tourner le navire tant qu'on n'a pas coupé les cordages.
- **Voiles** qui se trouent réellement ; la poussée baisse avec la surface perdue.
- **Gouvernail** qui peut se bloquer.
- **Canons** démontables individuellement.
- **Sainte-barbe** : un incendie qui l'atteint détruit tout. Alerte claire avant.

### L'équipage aux postes
Cinq postes : **voiles, canons, pompes, réparations, vigie**. Le joueur fait glisser des groupes d'un poste à l'autre. Trois préréglages en un toucher : chasse, combat, survie. Les marins courent réellement vers leur poste.

## 7. Gameplay

### Boucle
Choisir un cap sur la carte → naviguer selon le vent et la marée → rencontrer (voiles, grain, créature) → débarquer ou plonger → résoudre → rapporter → partager le butin → améliorer → comprendre un peu plus la légende.

### Navigation
- **Vent apparent** calculé à partir du vent réel et de la vitesse du navire.
- **Allures** : un sloop remonte jusqu'à environ 45° du vent, un gréement carré environ 65°. Face au vent, il n'avance pas. Tirer des bords est nécessaire et agréable.
- **Voilure** à trois crans : basse (manœuvre), de combat, toute la toile (vite mais fragile).
- **Gouvernail** sans effet à l'arrêt ; la quille retient la dérive ; la gîte augmente avec la toile.
- **Ancre** : virage brutal sur l'ancre pour présenter l'autre bordée.
- **Hauts-fonds** lisibles à la couleur de l'eau ; s'échouer se répare avec la marée.
- **Aide** désactivable qui maintient le cap et règle les voiles, pour qui ne veut que combattre.

### Combat naval
- Bordée bâbord ou tribord. Maintenir pour viser, faire glisser pour la hausse, relâcher pour tirer.
- **Le roulis compte** : tirer quand le navire monte vise le gréement, quand il descend vise la coque. Ignace l'annonce.
- **Munitions** : boulet plein (coque), boulets ramés (mâts et voiles), mitraille (force l'équipage adverse à se baisser, ralentit sa recharge), pot à feu (incendie).
- Balistique réelle en arc, gerbes d'eau à l'impact des coups manqués pour corriger le tir.
- Recharge visible, canon par canon.
- **Tenir ou couler** : un ennemi démâté peut se rendre. Le capturer rapporte plus que le couler.

### Abordage
Séquences courtes, de moins de 90 secondes : lancer les grappins, franchir, duel contre un chef. Duel à la lecture des postures : parer, esquiver, riposter. Objectif : désarmer.

### Exploration à pied
Caméra à la troisième personne. Marcher, grimper aux prises marquées par la roche, se balancer à une liane ou un bout, pousser, creuser, tirer des leviers. Petites îles denses plutôt que grandes îles vides.

### Plongée
Jauge de souffle, poches d'air, courants, lumière qui disparaît avec la profondeur. Kélé guide. Jamais de noyade brutale : à souffle nul, on est remonté et l'on reprend au dernier point.

### Les sonneries, mécanique centrale
La cloche de bord se joue : une suite de coups rythmés, avec une fenêtre de tolérance généreuse. Chaque cloche retrouvée apprend une sonnerie.

| Cloche | Motif (● coup, ▬ résonance) | Effet en mer | Effet à terre | Contre les créatures |
|---|---|---|---|---|
| Aube | ● ● ▬ | Dissipe la brume | Révèle les inscriptions | Éblouit la Murène |
| Vase | ● ▬ ● | Avance la marée d'un cran (flot, pleine mer, jusant, basse mer) | Remplit ou vide des bassins | Endort le Caïman |
| Braise | ● ● ● | Lève une brise d'un bord choisi | Attise un feu | Fait reculer les crabes |
| Abîme | ▬ ● ● | Aplanit la mer autour du navire | Ouvre les portes d'eau | Attire la Lusca en surface |
| Errance | ● ▬ ▬ | Appelle des courants porteurs | Fait chanter les repères | Guide la tortue |
| Orage | ●●● ▬ | Attire la foudre sur un point | Alimente les mécanismes | Étourdit le Serpent |
| Silence | ▬ | Étouffe tout son 10 secondes | Permet de passer inaperçu | Coupe l'appel adverse |

Chaque sonnerie a un temps de recharge et un **coût** : elle modifie aussi quelque chose que le joueur n'avait pas demandé (une brise qui pousse l'ennemi, une marée qui ferme une grotte). Une sonnerie automatique est disponible pour l'accessibilité.

### La charte-partie et la confiance
Au chapitre 1, l'équipage vote ses articles : parts du butin, secours aux blessés, sort des prisonniers. Chaque trésor se partage. Garder trop, abandonner un homme ou mentir fait baisser la confiance : manœuvres plus lentes, contestation, puis mutinerie jouable. La respecter ouvre des quêtes personnelles.

### Sensation de jeu (valeurs de départ, à régler en jouant)
| Élément | Exigence |
|---|---|
| Poids | La barre répond après un temps ; le navire continue sur son erre |
| Caméras | Poursuite, visée de bordée, longue-vue, hune ; transitions de moins de 0,4 s |
| Bordée | Canons en rafale décalée de 40 à 80 ms, recul, fumée, secousse courte |
| Chute d'un mât | Ralenti à 0,4 pendant 1 s au plus, craquement grave, vibration |
| Secousses | Modèle à « traumatisme » qui décroît ; désactivable |
| Annonce des dangers | Au moins 1 s pour une bordée ennemie, 2 s pour une attaque de créature |
| Aide à la visée | Arc de chute affiché ; désactivable |
| Retours superposés | Toute action importante : image, son, vibration |

## 8. La chasse au trésor

### Principes
1. Tout indice se résout **dans le jeu**, avec ce que le monde montre. Aucune connaissance extérieure requise.
2. Jamais de marqueur au sol avant la découverte.
3. Trois niveaux d'aide à la demande : reformulation, direction générale, solution montrée.
4. Une bonne déduction se confirme par un signe : un écho, un oiseau, un reflet.
5. Les repères cités par les cartes sont visibles de loin et uniques.

### Outils
Carte dessinée qu'on annote, compas ordinaire et relèvements, longue-vue, table des marées, étoiles, ombres, écho du diapason.

Hors mission, **mouiller et attendre** fait passer à un autre moment préparé (aube, midi, soir, nuit), à une autre lune et à une autre marée. Les énigmes qui dépendent de l'heure restent ainsi résolubles.

### Catégories
- **7 cloches** : l'histoire principale.
- **21 trésors de capitaines** : trois par chapitre, avec récit, carte et récompense utile.
- **40 caches** : coffrets, bouteilles, carnets du père.
- **1 secret final** : la tombe de Yann Marec, ou ce qui en tient lieu.

### Sept énigmes entièrement spécifiées

| Trésor | Indice tel que le joueur le lit | Solution | Récompense |
|---|---|---|---|
| Les Deux Regards | « Mets le Morne à ton nord et le phare brisé à ton levant ; creuse où tes regards se croisent. » | Se placer au croisement des deux relèvements (000° et 090°) | Longue-vue supérieure |
| La Porte des Vives-Eaux | « La porte s'ouvre quand la lune est pleine et que la mer s'est retirée. » | Revenir une nuit de pleine lune à marée basse, ou y avancer la marée avec Vase | Doublage de coque |
| La Dernière Vergue | « À midi, le bois mort montre du doigt. » | Au niveau de midi, creuser au bout de l'ombre de la vergue plantée | Canons de chasse |
| La Falaise qui Répond | « Parle à la roche ; celle qui répond deux fois a la bouche ouverte. » | Sonner dans la baie, écouter, repérer le double écho : grotte derrière la cascade | Sonnerie plus rapide |
| Le Visage d'Eau Calme | « Seule la mer qui se tait montre son œil. » | Sonner Abîme : le reflet de la falaise forme un visage, plonger sous son œil | Carnet du père |
| L'Étoile du Fondeur | « Que la Polaire couronne le clocher, et marche vers elle jusqu'à mouiller tes bottes. » | De nuit, aligner l'étoile et le clocher, avancer jusqu'au rivage, fouiller le sable | Voiles renforcées |
| La Carte sur le Dos | « Ma maison marche. Ne te fie pas à la terre, fie-toi au ciel. » | Sur la tortue qui nage, les repères terrestres bougent : relever deux étoiles | Figure de proue légendaire |

Chaque énigme est une donnée avec ses conditions, sa zone de fouille, ses aides et un test prouvant qu'elle est résoluble.

## 9. Créatures et monstres marins

### Règles de conception
- On les **devine avant de les voir** : silhouette sous la coque, mer qui se bombe, oiseaux qui fuient, silence.
- Chacune a un comportement, une raison d'agir et une issue **pacifique** ou **de combat**.
- Les attaques sont annoncées par la posture et le son.
- Aucun démembrement : une créature vaincue plonge, lâche prise ou s'endort.

### Les grandes créatures

| Créature | Apparence | Arène | Attaques annoncées | Point faible | Issue pacifique |
|---|---|---|---|---|---|
| **La Murène-Lanterne** (25 m) | Corps de ruban irisé, gueule translucide, leurre lumineux imitant un fanal | Récifs des Dentelles | Lueur qui attire, puis morsure de la coque ; queue qui soulève une vague | Le leurre | L'éblouir à l'Aube et lui rendre son nid obstrué par une ancre |
| **Le Caïman-Racine** (30 m) | Dos couvert de palétuviers vivants, yeux d'ambre, respiration visible dans la vase | Chenaux de la Mangrove | Immobile comme une île, rouleau, barrage de queue | Gorge quand il bâille | L'endormir et retirer les harpons de la Compagnie |
| **Le Grand Forgeron** (crabe, 20 m d'envergure) | Carapace soudée d'ancres, de canons et de tôles rougies | Plage noire de Morne-Fumée | Pince qui frappe le sol, projection de scories | Articulations refroidies à l'eau | Lui offrir une coque d'épave comme nouvelle carapace |
| **La Lusca** | Avant de requin aveugle, huit bras à ventouses cerclées de nacre, taches qui clignotent | Trou bleu de l'Anneau, surface puis plongée | Tourbillon, bras qui saisit un mât, jet d'encre | La tache frontale quand elle clignote | La suivre au fond et libérer l'entrée de sa fosse |
| **La Vieille Patience** (tortue, 600 m) | Colline boisée, ruines sur le dos, paupières grandes comme des voiles | On marche sur elle | Secousses, plongée partielle | Aucun : on ne la combat pas | La guider loin des mineurs de la Compagnie |
| **Le Serpent de Foudre** (90 m) | Anguille cuirassée, crêtes qui crépitent, lumière courant le long du corps | Ceinture des Grains, en pleine tempête | Arc électrique vers le plus haut mât, anneau autour du navire | Crêtes chargées | Planter un mât mort comme paratonnerre et l'y décharger |
| **La Mère des Marées** | La mer elle-même prenant forme, charriant cent ans d'épaves | Valombre émergeant | Murs d'eau, épaves lancées, gouffres | Les sept notes dans l'ordre | La dernière sonnerie est le combat |

### Vie marine et menaces mineures
Requins, raies manta, bancs de poissons qui s'ouvrent devant la coque, baleines au loin, dauphins à l'étrave, méduses lumineuses, poissons volants sur le pont. **Les Chanteurs** (raies phosphorescentes) dérèglent le compas. **Les Carillonneurs** (colonies de corail grandies autour de cloches perdues) gardent les caveaux sous-marins.

### Déroulé type d'un boss
1. **Présage** (30 à 60 s) : indices, musique qui s'efface.
2. **Apparition** : un plan qui donne l'échelle, sans retirer la commande.
3. **Phase de lecture** : apprendre les attaques.
4. **Phase de crise** : la créature change de tactique, le décor change.
5. **Dénouement** : combat ou apaisement, avec conséquence visible dans le monde.

## 10. Campagne : prologue, 7 chapitres et un final, 24 niveaux

Chaque niveau note 3 étoiles : objectif, défi de style (dans ses données), trésor trouvé.

### Prologue
| # | Niveau | Contenu | Ambiance |
|---|---|---|---|
| 0.1 | La nuit du grain | Sur un navire marchand en perdition : apprendre à se déplacer, sauver la caisse à outils du père | Orage nocturne |

### Chapitres
| # | Niveau | Contenu principal | Nouveauté | Ambiance |
|---|---|---|---|---|
| **1. La cloche d'Aube** | | | | |
| 1.1 | Le premier départ | Appareiller, semer un cotre, trouver la grotte | Tranche verticale | Aube dorée |
| 1.2 | La charte | Réunir un équipage à Port-Brisant, voter les articles | Postes, confiance | Soir aux lanternes |
| 1.3 | La Murène | Boss dans les récifs | Sonneries en combat | Brume matinale |
| **2. La cloche de Vase** | | | | |
| 2.1 | Les chenaux | Naviguer à la sonde, suivre les pirogues | Marée | Brume verte |
| 2.2 | Le village | Gagner la confiance de Mère Adjoa | Infiltration d'un camp de chasseurs | Nuit, lucioles |
| 2.3 | Le Caïman | Boss | Apaisement | Pluie chaude |
| **3. La cloche de Braise** | | | | |
| 3.1 | La prise | Capturer La Bonne-Rumeur | Abordage | Midi éclatant |
| 3.2 | La montée au cratère | Exploration et énigmes de chaleur | Escalade | Cendres |
| 3.3 | Le Grand Forgeron | Boss sur la plage, navire en soutien | Ordres à la bordée depuis la terre | Lueur de lave |
| **4. La cloche d'Abîme** | | | | |
| 4.1 | Course à l'Anneau | Gagner Salgado de vitesse | Duel de manœuvre | Grand soleil |
| 4.2 | Le trou bleu | Plongée profonde | Souffle, courants | Bleu qui noircit |
| 4.3 | La Lusca | Boss en surface puis sous l'eau | Alternance navire et plongée | Crépuscule |
| **5. La cloche d'Errance** | | | | |
| 5.1 | L'île qui n'était pas là | Retrouver une île par les étoiles | Navigation astronomique | Nuit claire |
| 5.2 | Sur son dos | Explorer les ruines vivantes | Décor qui bouge | Aube rose |
| 5.3 | Les foreurs | Repousser la Compagnie sans blesser la tortue | Tir de précision | Fumée et soleil bas |
| **6. La cloche d'Orage** | | | | |
| 6.1 | Le Tocsin | S'emparer de la frégate en cale sèche | Coup de main de nuit | Lune voilée |
| 6.2 | La Ceinture | Traverser la tempête | Survie, pompes | Grain noir |
| 6.3 | Le Serpent | Boss | Foudre maîtrisée | Éclairs |
| **7. La cloche du Silence** | | | | |
| 7.1 | Sous la chaîne | Entrer dans Fort-Ambre | Infiltration à la nage | Nuit chaude |
| 7.2 | La salle des cartes | Énigme à plusieurs salles, évasion | Alarme, toits | Aube grise |
| 7.3 | Le Sceptre | Bataille navale avec les alliés gagnés | Ligne de bataille | Soleil rouge |
| **Final. La huitième marée** | | | | |
| 8.1 | Les clochers | Naviguer entre les tours qui émergent | Sonneries enchaînées | Ciel irréel |
| 8.2 | La Mère des Marées | Jouer le carillon sous l'assaut | Tout à la fois | De la tempête au calme |

### Trois fins
- **Garder** le carillon : Solène devient gardienne de la mer. La dernière image la montre seule, à écouter.
- **Rendre** les cloches à la mer : plus personne ne commande les vents, ni la Compagnie ni les alliés.
- **Partager** : disponible seulement si la confiance des alliés est haute. Chaque communauté garde une cloche et il faut s'entendre pour sonner.

Aucune n'est présentée comme la seule juste.

## 11. La tranche verticale : niveau 1.1, « Le premier départ »

**Durée visée** : 9 à 11 minutes. **Heure** : de l'aube au soleil levé. **Marée** : descendante.

| Temps | Événement | Ce que le joueur apprend | Moment fort |
|---|---|---|---|
| 0:00 | Sur le quai de Port-Brisant, Ignace charge les derniers tonneaux | Marcher, parler | Les lanternes s'éteignent une à une |
| 1:00 | Larguer les amarres, sortir du port | Barre, voilure | La première houle soulève l'étrave |
| 2:00 | La passe, vent de travers puis au près | Allures, tirer un bord | Dauphins à l'étrave |
| 3:00 | Un cotre de la Compagnie somme de mettre en panne | Fuir ou combattre | Coup de semonce, gerbe d'eau |
| 3:30 | Échange de bordées | Viser avec le roulis, boulets ramés | La vergue ennemie tombe |
| 5:00 | Mouiller devant l'îlot, débarquer | Ancre, à pied | Eau transparente sur le sable |
| 5:30 | Deux relèvements sur la carte | Énigme des Deux Regards, version d'apprentissage | Le fou brun se pose sur le bon rocher |
| 6:30 | Grotte découverte par la marée, diapason | L'Oreille | L'onde révèle des formes dans la roche |
| 7:30 | Courte plongée | Souffle | La cloche, prise dans le corail, sonne seule |
| 8:30 | La mer se bombe : une forme immense passe sous l'îlot | Rien à combattre : fuir vers le bord | Silhouette de la Murène, leurre allumé |
| 9:30 | Première sonnerie au grand mât | Sonner Aube | La brume s'ouvre sur tout l'archipel, soleil levant, titre |

**Échec** : navire coulé ou Solène hors de combat ; reprise au dernier point. **Défi d'étoile** : ne perdre aucun mât.

## 12. Progression et économie

- **Butin** : or, matériaux (chêne, toile, bronze), objets d'histoire.
- **Navire** : coque, gréement, canons, pompes, cloche ; 3 rangs chacun, visibles.
- **Solène** : souffle, portée de l'Oreille, vitesse de sonnerie.
- **Équipage** : recrues nommées avec une qualité et un défaut.
- **Repaire** : la fonderie de Port-Brisant, où l'on voit les cloches récupérées et la table des cartes.
- **Rejouabilité** : contrats, chasses générées à partir de repères existants, mode photo, mer libre après la fin.
- Ni énergie, ni attente artificielle, ni coffre aléatoire.

## 13. Direction artistique : hyper réalisme

**Palette** : turquoise des hauts-fonds, bleu d'encre du large, or de l'aube, ambre des lanternes, ardoise des grains, cyan du plancton la nuit.

### La mer, priorité absolue
Ne te contente pas de l'objet d'eau fourni avec Three.js.
- **Houle** : somme de vagues de Gerstner (cambrure bornée pour éviter les boucles), avec normales analytiques et petites rides en cartes de normales.
- **Une seule vérité** : la même fonction de vagues alimente le shader et la flottaison. Comme les vagues de Gerstner déplacent aussi horizontalement, retrouve la hauteur en un point par quelques itérations. Un test compare les hauteurs côté processeur et côté carte graphique.
- **Maillage** en anneaux de détail autour de la caméra, calé sur une grille pour ne pas « nager » ; origine flottante pour les grandes distances.
- **Couleur** selon la profondeur : le rouge disparaît d'abord ; turquoise sur sable clair, bleu d'encre au large.
- **Lumière** : reflet du ciel selon l'angle (effet Fresnel), transmission dans les crêtes face au soleil, chemin de scintillement sous le soleil sans crépitement au loin.
- **Écume** : aux crêtes qui se replient, autour des coques et des rochers, sur le rivage qui avance et recule, en sillage qui persiste puis se dissout.
- **Embruns** à l'étrave selon la vitesse et la houle ; pont mouillé qui sèche.
- **Peu profond** : réfraction, caustiques sur le fond, ombre du navire sur le sable.
- **Nuit** : plancton qui s'allume dans le sillage et sous les rames.

### Ciel et météo
Ciel physique ou HDRI cohérent avec le soleil du niveau, nuages à plusieurs vitesses, grains visibles à l'horizon avec leurs rideaux de pluie, brume d'aube, éclairs qui illuminent vraiment la scène. La météo change la mer, le vent et la visibilité.

### Navires
- Bois fil à fil, bordés distincts, coutures calfatées, cuivre ou goudron sous la flottaison, algues et coquillages.
- Voiles translucides à contre-jour, coutures, pièces rapportées, faseyement au vent, trous aux bords effilochés.
- Cordages en géométrie simple de près, texturés au loin.
- Lanternes qui se balancent avec le roulis.

### Combat
Flamme de bouche qui éclaire la coque, fumée épaisse qui dérive avec le vent et masque la vue, éclats de chêne, gerbes d'eau hautes, débris qui flottent et restent.

### Sous l'eau
Rais de lumière, particules en suspension, absorption des couleurs avec la profondeur, surface vue d'en dessous avec sa fenêtre de ciel, son étouffé.

### Personnages et créatures
Peau avec transmission simple, tissus usés, cheveux en mèches à alpha. Créatures : matière mouillée, iridescence discrète, cicatrices, parasites, respiration. Une grande créature bouge lentement.

### L'usure suit une logique
Sel et algues sous la flottaison, bois poli là où les mains passent, rouille sous les ferrures, mousse au nord des pierres, mur noirci près des canons. Jamais deux fois la même tache. Les textures ne contiennent ni ombre ni brillance peintes.

### Techniques par palier
| Technique | Bas | Moyen | Haut |
|---|---|---|---|
| PBR en espace linéaire, rendu HDR | oui | oui | oui |
| Tons AgX ou ACES, table de couleurs par niveau | oui | oui | oui |
| Éclairage d'environnement depuis le ciel | oui | oui | oui |
| Vagues de Gerstner | 4 | 8 | 12 |
| Écume de sillage persistante | simple | oui | oui |
| Réfraction et caustiques en eau peu profonde | non | oui | oui |
| Reflet du navire dans l'eau | non | simplifié | plane ou à l'écran, basse résolution |
| Ombres en cascade | taches | 1 | 2 |
| Éblouissement, exposition adaptative | non | oui | oui |
| Rais de lumière, brume volumétrique simplifiée | non | simplifiés | oui |
| Flou de mouvement, profondeur de champ en mode photo | non | non | oui |
| Anticrénelage choisi par la mesure | oui | oui | oui |

### Lumière : ce qui est précalculé, ce qui vit
Chaque mission a une heure fixe ; la mer libre propose quelques moments préparés, un seul chargé à la fois. **Précalculés pour chaque moment** : occlusion des modules d'îles et de navires, sondes de lumière des grottes et du port, ombres du décor fixe à terre. **En direct** : mer, navires, voiles, personnages, créatures, canons, lanternes, éclairs. Les navires sont destructibles et les marées changent : n'inclus jamais dans le précalcul ce qui peut bouger ou disparaître. Aucun cycle continu jour et nuit n'est prévu.

## 14. Références et plans cibles

**Avant de modéliser**, constitue la planche dans `refs/` :
1. Une image de concept par plan cible, générée si tu disposes d'un générateur d'images. Je les valide.
2. Des photos réelles libres de droits : mers par temps varié, répliques de voiliers anciens, mangroves, sable noir, récifs.
3. Mes références, si j'en ai déposé.

Une référence guide la lumière, la matière ou la sensation. Elle n'est jamais un modèle à recopier.

| Plan | Niveau | Ce que l'image montre |
|---|---|---|
| A « Appareillage » | 1.1 | Aube. La Mésange sort du port de trois quarts arrière, voiles traversées par le soleil bas, lanternes encore allumées, eau qui passe du violet à l'or |
| B « Bordée » | 1.1 | Deux navires à 60 m, flammes, fumée qui roule, éclats, gerbe d'eau au premier plan |
| C « La grotte » | 1.1 | Eau claire, rai de lumière par une faille, cloche de bronze verdie dans le corail |
| D « Sous la coque » | 4.3 | Vue d'en haut : le navire minuscule, l'ombre immense qui passe dessous |
| E « Plancton » | 2.2 | Pirogues la nuit, sillages cyan, racines monumentales |
| F « La Ceinture » | 6.2 | Frégate qui plonge dans un creux, éclair, paquets de mer sur le pont |
| G « La tortue » | 5.2 | La colline se soulève, cascades qui ruissellent de la carapace, œil au premier plan |
| H « Valombre » | 8.1 | Des clochers sortent de la mer sous un ciel doré et noir |

Compare toujours la capture et le plan cible côte à côte, nomme les trois écarts les plus visibles et corrige-les dans cet ordre.

## 15. Son et musique

- **Navire** : grincements liés au roulis, vent dans le gréement qui monte avec sa force, eau le long de la coque liée à la vitesse, claquement des voiles.
- **Canons** : l'éclair arrive avant le son selon la distance (environ 340 m par seconde).
- **Cloches** : synthèse ou enregistrements avec les partiels d'une vraie cloche (bourdon, fondamentale, tierce mineure, quinte, nominal) et une longue résonance. Une cloche fêlée sonne faux.
- **Sous l'eau** : filtre, battements de cœur discrets quand le souffle manque.
- **Équipage** : ordres, réponses, **chants de travail originaux** qui rythment les manœuvres.
- **Musique originale** adaptative en couches : calme, exploration, tension, combat. Un motif pour chaque cloche, qui se superposent au final.
- Format AAC (`.m4a`). Volumes séparés. Sous-titres toujours disponibles, avec indication des sons importants.

## 16. Commandes, interface, accessibilité

| Mode | Pouce gauche | Droite |
|---|---|---|
| Navigation | Barre (curseur), voilure (haut, bas) | Longue-vue, carte, cloche, postes |
| Combat | Barre | Bordée bâbord, bordée tribord (maintenir et glisser), munition |
| À pied | Manette flottante | Action, saut ou grimpe, diapason |
| Plongée | Manette flottante | Monter, descendre, saisir |

- Manette Bluetooth, mode gaucher, boutons déplaçables, zones de 48 points au moins.
- Interface discrète : compas, vent, marée, état du navire en silhouette. La carte et le registre sont des objets dessinés.
- Accessibilité : secousses et flashs réduits, roulis de caméra atténué contre le mal de mer, énigmes avec aides, sonnerie automatique, alertes doublées (image, son, vibration), palette adaptée au daltonisme, taille des textes.
- Français et anglais dès le départ.

## 17. Architecture technique

### Dépôt
Le dépôt contient d'autres jeux Capacitor. Ce jeu vit dans son dossier `sept-cloches/`, avec ses projets `android/` et `ios/`. Ne modifie pas les autres. N'utilise ni leur marque ni leurs identifiants. L'identifiant d'application est à me demander.

### Pile
- TypeScript strict, Vite, Vitest.
- `three` en version figée (r188 au 26 décembre 2026 ; vérifie).
- Rapier (`@dimforge/rapier3d-compat`, 0.21.0 au 26 décembre 2026) pour collisions, débris et contrôleur de personnage. Flottaison et voiles : modèle maison appliqué aux corps rigides.
- Simulation à pas fixe de 60 Hz, déterministe, interpolée à l'affichage.
- glTF avec compression meshopt, textures KTX2.
- Capacitor : **demande-moi la version à J0.** La 9 exige iOS 16, Android `minSdk` 26 et `targetSdk` 37, Node 24 et Xcode 27. La 8, celle des autres jeux, accepte Node 22 et Xcode 26.

### Moteur de rendu : à trancher à J1 par la mesure
La documentation de la r188 qualifie `WebGPURenderer` d'expérimental et recommande `WebGLRenderer` pour une application purement WebGL 2. Les deux ne partagent ni matériaux (TSL contre GLSL) ni post-traitement (`RenderPipeline` contre `EffectComposer`). Construis la même scène de mer avec un navire dans les deux, mesure sur un iPhone et un Android réels, puis consigne la décision. À égalité, choisis `WebGLRenderer`. Dans tous les cas, la mer doit être belle en WebGL 2.

### Pièges connus des WebViews
- WebGPU n'existe qu'à partir d'iOS 26, et sur Android d'environ la version 121 de la WebView, selon l'appareil.
- Un rapport sur three.js r187 (Safari, iPhone 13) indique qu'iOS tue le processus graphique au-delà d'environ 300 Mo de mémoire graphique, sans appeler `onDeviceLost`. Prévois un chien de garde.
- Si iOS arrête le processus web, Capacitor recharge la WebView : sauvegarde à chaque point de reprise.
- Sur Android, gère `onRenderProcessGone` côté natif.
- Vise 60 images par seconde ; ne promets pas 120.

### Organisation proposée (amende-la à J0 si tu as mieux)
```
sept-cloches/src/
  core/        boucle, temps, entrées, événements, sauvegarde
  render/      moteur, matériaux, post-traitement, qualité
  ocean/       vagues, écume, sillage, météo, marée
  sailing/     vent, voiles, gouvernail, flottaison, voies d'eau
  naval/       canons, balistique, dégâts, abordage
  onfoot/      personnage, caméra, interactions
  dive/        souffle, courants
  treasure/    cartes, indices, fouilles
  creatures/   comportements et animations
  bells/       sonneries et effets
  crew/        postes, confiance, partage
  ai/  content/  ui/  audio/  i18n/
```

### Exigences de code
Aucune allocation dans la boucle de jeu ; réserves d'objets ; libération des ressources à chaque changement de zone ; chargement progressif des îles ; reprise après mise en arrière-plan ; sauvegarde versionnée ; générateur à graine.

## 18. Budgets de performance

| | Bas | Moyen | Haut |
|---|---|---|---|
| Images par seconde | 30 stables | 60 | 60 |
| Ratio de pixels | 1,0 | 1,5 | 2,0 |
| Appels de dessin | 120 | 200 | 300 |
| Triangles visibles | 250 000 | 500 000 | 900 000 |
| Sommets de la mer | 20 000 | 45 000 | 90 000 |
| Mémoire graphique totale | 130 Mo | 220 Mo | 350 Mo |
| Navires détaillés à l'écran | 2 | 3 | 5 |
| Particules | 1 500 | 5 000 | 12 000 |
| Texture d'écume | 256 px | 512 px | 1 024 px |

Points de départ à corriger par la mesure. Le palier moyen inclut l'iPhone 13. Palier choisi par un court banc d'essai, modifiable ; résolution dynamique. Menu en moins de 5 s, zone chargée en moins de 10 s, 30 minutes sans hausse continue de la mémoire.

## 19. Chaîne des assets

| Asset | Triangles (proche / moyen / loin) | Textures |
|---|---|---|
| Navire du joueur | 80 000 / 25 000 / 5 000 | 2 048 px, atlas partagés |
| Navire ennemi | 35 000 / 12 000 / 3 000 | 1 024 px |
| Personnage proche | 20 000 / 8 000 / 2 000 | 1 024 px, 65 os au plus |
| Grande créature | 60 000 / 20 000 / 5 000 | 2 048 px |
| Module d'île | 15 000 / 5 000 / 1 000 | 1 024 px |

- Navires **modulaires** (coque, pont, mâts, voiles, canons) pour les dégâts et la réutilisation.
- Chaîne : image de concept, vues sous plusieurs angles, modèle Blender construit par script, revue de la silhouette sur rendu, export GLB en 8 lots de matériaux au plus, contrôle automatique des budgets.
- Sources : CC0, CC-BY avec crédit, créations maison, modèles générés si le service permet l'usage commercial.
- Les **personnages humains animés sont le poste le plus coûteux** : peu de modèles vus de près, variantes par vêtements et couleurs, animations partagées, licences vérifiées.
- D'abord des volumes simples aux bonnes proportions : naviguer doit être agréable avant d'être beau.
- Moins de 800 Mo installé ; au-delà, chapitres téléchargeables.

## 20. Joue à ton propre jeu, puis recommence

### Les prises à prévoir dès J1
- Interface `window.__CLOCHES__`, en développement : état (navire, vent, marée, équipage, énigme), compteurs (temps d'image, appels, triangles, textures), commandes (charger une scène, régler vent et marée, avancer de N pas, capturer).
- Scènes nommées : `appareillage`, `bordee`, `voie-d-eau`, `brulot`, `plage-releves`, `grotte`, `plongee`, `murene`, `tempete`.
- Graine fixe et rejeu d'une suite d'entrées.

### La boucle
1. Joue avec les vraies commandes, pas seulement depuis une scène préparée.
2. Compose une planche-contact de 12 vues en une image.
3. Enregistre une courte vidéo avec le son. Regarde-la si tu sais lire la vidéo ; sinon extrais des images.
4. Compare au plan cible.
5. Nomme les trois défauts les plus graves : image, sensation ou bogue.
6. Corrige, rejoue avec la même graine, compare avant et après.
7. Recommence tant qu'il reste du budget.

### Invariants testés automatiquement
- La coque ne flotte jamais au-dessus de l'eau ni ne s'y enfonce au-delà de la tolérance.
- Face au vent, aucun navire n'avance sans erre.
- Un compartiment percé se remplit ; les pompes le vident au débit prévu.
- Chaque énigme est résolue par un robot qui ne lit que ses indices et les repères du monde.
- Chaque boss qui a deux issues (combat et apaisement) peut se terminer par les deux.
- Aucun niveau ne peut se bloquer à cause de la marée : elle revient, ou une sonnerie la ramène.
- Mesures sur au moins 90 images par scène (moyenne et 95e centile). Un rendu sans carte graphique sert à comparer, pas à annoncer une cadence.
- Liste de contrôle sur téléphone, que j'exécute : chaleur, batterie, réactivité, encoches, appel entrant.

### Quand je signale un défaut
Je donne une capture, ce que je faisais et la direction du regard. Enregistre ce point de vue, reproduis, corrige, rejoue, puis ajoute un test.

## 21. Sous-agents

| Rôle | Périmètre | Livrable |
|---|---|---|
| Direction (toi) | Architecture, intégration, arbitrages, revue visuelle | Jalon jouable |
| Océan et ciel | Vagues, écume, météo, lumière | Scène de mer mesurée |
| Navires | Concept, Blender, GLB, dégâts | Navires aux budgets, avec rendus |
| Îles et grottes | Modules, végétation, énigmes posées | Zones jouables |
| Créatures | Modèles, animation, comportements | Boss testables |
| Personnages | Rigs, animations, portraits | Modèles et licences |
| Son | Cloches, navire, chants, musique | Fichiers et mixage |
| Testeur | Joue, capture, signale ; ne corrige pas | Défauts classés |

Chaque sous-agent reçoit son budget, son plan cible, son dossier et ses formats. Vérifie toi-même avant d'intégrer. Tu restes responsable de tout.

## 22. Jalons et critères d'acceptation

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 Cadrage | Plan, risques, récit du niveau 1.1, images de concept | J'ai validé le plan et les images |
| J1 La mer et le navire | Houle, flottaison, vent, voiles, barre, choix du moteur | Naviguer 5 minutes est un plaisir, sur un vrai téléphone |
| J2 L'image | Plan A atteint : mer, ciel, navire fini | Les captures convainquent, budgets tenus |
| J3 Le combat | Bordées, dégâts, voies d'eau, un cotre intelligent | Un duel complet est lisible et tendu |
| J4 L'île | À pied, une énigme, grotte, plongée | On trouve la cloche sans aide écrite |
| J5 Tranche verticale | Niveau 1.1 complet | Jouable du début à la fin sur Android et iOS |
| J6 Chapitre 1 | Équipage, charte, sonneries, Murène | Chapitre fini et noté |
| J7 Contenu | Chapitres 2 à 7 et final, un par livraison | Chaque niveau finissable |
| J8 Finition | Performance, accessibilité, traductions | Aucun défaut bloquant connu |
| J9 Publication | Icônes, fiches, classification, confidentialité | Versions de test internes livrées |

Arrête-toi à la fin de chaque jalon jusqu'à J5 inclus.

**Si le périmètre ne tient pas**, coupe dans cet ordre, avec mon accord : nombre de niveaux, abordages, plongée libre, troisième navire. Ne sacrifie jamais la mer, la sensation de navigation ni la chasse au trésor.

## 23. Publication

- iOS : Xcode 26 et SDK iOS 26 au minimum.
- Android : API 36 au minimum, pages mémoire de 16 Ko (exigées pour les mises à jour à partir du 1er février 2027).
- Gros contenus : « Background Assets » chez Apple, et non les « On-Demand Resources », dépréciées.
- Uniquement du contenu créé ou sous licence (règle 5.2 de l'App Store).
- Classification : des armes fréquentes mènent à 13+ chez Apple, une violence réaliste fréquente à 18+. Vise 13+ avec la règle « pas de gore ».
- Ne publie ni n'envoie rien sans mon accord.

## 24. Façon de travailler

- Lis d'abord le dépôt et ses conventions.
- Tiens `PROGRESS.md`, `DECISIONS.md` et `ASSETS.md`. Un commit par étape cohérente.
- Vérifie la documentation à jour des bibliothèques au lieu de te fier à ta mémoire.
- Avance seul sur les choix réversibles. Demande-moi pour : titre, identifiant, version de Capacitor, modèle économique, dépense, publication.
- Si une exigence est irréaliste sur mobile, dis-le avec la mesure à l'appui et propose la meilleure alternative.
- À chaque fin de jalon : ce qui marche, les captures, les chiffres, ce qui n'est pas vérifié, la suite.

## Ta première tâche

Ne code pas encore.
1. Lis le dépôt et mes références.
2. Raconte-moi le niveau 1.1 tel que le joueur le voit et l'entend, instant par instant.
3. Produis les images de concept des plans A, B et C, ou décris-les précisément si tu n'as pas de générateur d'images.
4. Rends le plan de J1 à J5, les risques classés, l'arborescence proposée et les questions dont la réponse change le plan.
