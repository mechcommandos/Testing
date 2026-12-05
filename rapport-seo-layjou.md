# Rapport SEO : layjou.com

*Audit du 5 décembre 2026, fait à partir des données publiques. La Search Console et les outils de backlinks n'étaient pas accessibles depuis cette session (voir § 5).*

---

## 1. Synthèse

| Axe | État | Commentaire |
|---|---|---|
| SEO technique | ✅ Très bon | Redirections, canonicals, hreflang, sitemap, robots, données structurées : tout est propre. |
| SEO on-page | ✅ Bon | Titles et descriptions uniques, un seul H1 par page, contenu de taille suffisante. |
| Contenu | 🟡 Correct, peu étoffé | 54 fiches de jeux et 8 guides pour les parents. C'est peu pour se positionner sur des requêtes très concurrentielles. |
| Popularité (backlinks) | 🔴 Quasi nulle | Aucune mention externe de layjou.com trouvée. |
| Visibilité / clics | 🔴 Très faible (probable) | Aucun résultat sur la requête « site:layjou.com » dans le moteur de recherche disponible ici. Le sitemap est daté de novembre 2026, le site est donc très récent. |

**Conclusion.** Le site est techniquement prêt à être bien référencé. Ce qui lui manque, c'est la popularité, autrement dit des liens entrants et des signaux de marque. Il manque aussi du temps : un domaine qui a un mois n'a pas encore pu gagner la confiance de Google. La priorité n'est donc plus la technique, c'est le netlinking et la notoriété.

---

## 2. SEO technique (vérifié par curl sur le HTML brut)

### Ce qui fonctionne
- **HTTPS et redirections** : `http://layjou.com` et `https://www.layjou.com` renvoient une 301 vers `https://layjou.com/`. Il n'y a qu'une seule version du site, sans duplication.
- **Barre oblique finale** : `/jeux` renvoie une 301 vers `/jeux/`. C'est cohérent.
- **Page 404** : elle renvoie un vrai code 404 avec `noindex`. Il n'y a pas de soft 404.
- **robots.txt** : seul `/api/` est bloqué. Les robots des moteurs de recherche et des IA sont explicitement autorisés (Googlebot, Bingbot, GPTBot, ClaudeBot, PerplexityBot, etc.). C'est un bon choix pour apparaître dans les réponses des IA.
- **Sitemap** : 286 URL, référencé dans robots.txt, hreflang fr/en/es/x-default sur 282 URL, `lastmod` à jour (nov.–déc. 2026).
  - Répartition : 94 URL en anglais, 94 en espagnol, et côté français 55 jeux, 16 pages « par âge », 8 « par thème », 8 guides d'aide, plus les pages institutionnelles.
- **Balises de la page d'accueil** :
  - `<html lang="fr">`
  - title : « Layjou · Jeux éducatifs en ligne pour enfants de 2 à 12 ans » (59 caractères ✅)
  - meta description : 157 caractères, avec des arguments clairs (54 jeux, sans pub, sans inscription) ✅
  - `robots: index, follow, max-image-preview:large, max-snippet:-1` ✅
  - canonical auto-référent ✅ et hreflang réciproques ✅
  - 10 balises Open Graph et 1 balise Twitter
  - JSON-LD : `WebSite`, `Organization`, `WebApplication`, `ItemList` ✅
- **Échantillon de 25 pages du sitemap** : chacune a un title unique, une meta description et un canonical qui pointe vers elle-même ✅
- **Pages de jeu** (ex. `/jeux/histoires-a-remettre-dans-l-ordre/`) : title, description et H1 spécifiques, 3 blocs JSON-LD, environ 500 mots.
- **Pages utilitaires** : `app.html` est en `noindex, follow` (bon choix).
- **Poids** : la page d'accueil fait 85 Ko de HTML, 15 Ko compressés en gzip. Le temps de réponse est de 0,3 à 0,8 s. Les en-têtes de sécurité sont complets (HSTS, CSP, X-Frame-Options).

### Points à corriger
1. **Texte alternatif des images** : 75 des 85 images de la page d'accueil ont `alt=""`. Pour les éléments décoratifs, c'est correct. En revanche, les vignettes de jeux et de dessins animés mériteraient un alt descriptif (ex. « Jeu de tri des déchets pour enfants de 4 à 8 ans »). C'est une opportunité pour Google Images.
2. **`espace-parent.html` et `games/` sont indexables.** Il faut vérifier qu'elles ont un contenu utile à un internaute venant de Google. Sinon, il vaut mieux les passer en `noindex`. L'extension `.html` diffère aussi du reste de l'arborescence, mais ce n'est pas grave.
3. **`cache-control: no-cache` sur le HTML** : sans conséquence pour le SEO. Un cache court (ex. `max-age=300`) allégerait cependant la charge.
4. **Core Web Vitals** : non mesurés, car le quota de l'API PageSpeed était épuisé. À tester sur pagespeed.web.dev, ou dans la Search Console, rubrique « Signaux Web essentiels ».

---

## 3. Contenu et mots-clés

**Structure actuelle, solide** : on trouve des hubs par âge (2 à 12 ans) et par thème (nombres, lettres, logique, émotions…), puis les fiches de jeux, en trois langues. C'est un bon maillage en silo.

**Recommandations**
- **Guides pour les parents** : il n'y a que 8 articles `/aide/` par langue. C'est le levier principal pour la longue traîne, avec des requêtes comme « activité pour enfant de 3 ans à la maison », « apprendre l'alphabet en jouant », « temps d'écran enfant 4 ans recommandation » ou « jeu pour apprendre à compter maternelle ». Un objectif de 2 à 4 articles par mois, chacun lié à 3 à 5 jeux, serait raisonnable.
- **Requêtes concurrentielles** : « jeux éducatifs enfants » ou « jeux éducatifs gratuits » sont dominées par des sites anciens à forte autorité (Logiciel éducatif, Lumni, Poisson Rouge, Pomme d'Api, ABCya en anglais…). Sans backlinks, ces requêtes sont hors de portée à court terme. Il vaut mieux viser des requêtes plus précises (« jeu tri des déchets enfant », « jeu programmation robot labyrinthe enfant »).
- **Fiches de jeux** : environ 500 mots, c'est correct. Pour les renforcer, on peut ajouter une FAQ (balisée avec `FAQPage`), les compétences travaillées selon le programme de l'école, et des conseils pour accompagner l'enfant.
- **YouTube** : la chaîne @layjou et le dessin animé sont des atouts. On peut intégrer chaque épisode sur une page dédiée avec une transcription, et balisée en `VideoObject`.

---

## 4. Popularité : backlinks et PageRank

- **PageRank** : Google ne publie plus le PageRank depuis 2016. Les équivalents publics sont l'Open PageRank, le Domain Rating d'Ahrefs, l'Authority Score de Semrush et le Domain Authority de Moz. Ces services ont tous été **bloqués par le réseau de cette session**. Je n'ai donc pas de chiffre, mais tout indique un score proche de 0 pour un domaine aussi récent sans mentions externes.
- **Backlinks trouvés** : aucun. Les recherches « layjou » et « "layjou.com" » ne renvoient aucune page qui cite le domaine, seulement des homonymes (GitHub « Layjoo », etc.).
- **Liens qui ne dépendent que de vous** (à faire en premier) :
  - Fiches App Store et Google Play : ajouter le lien vers le site dans le champ « site web du développeur ».
  - Chaîne YouTube : lien dans la bannière, dans « À propos » et dans chaque description de vidéo.
  - Instagram, Facebook, X : lien dans la bio.

### Plan de netlinking proposé
1. **Annuaires et répertoires spécialisés** : annuaires d'applications éducatives, Product Hunt, AlternativeTo, Capterra Education, répertoires d'outils pour enseignants (Eduscol / Primabord si éligible, ressources des académies).
2. **Blogs et presse parentalité** : envoyer un communiqué de presse « 54 jeux éducatifs sans publicité ni inscription » à des blogs de mamans et papas, à des magazines (Parents, Famili, Magicmaman…) et à des blogs de professeurs des écoles et d'instruction en famille.
3. **Enseignants** : un « kit classe » gratuit en PDF à télécharger attire naturellement des liens depuis les blogs et sites d'école.
4. **Langues EN et ES** : faire le même travail sur les marchés anglophone et hispanophone, où la concurrence de niche est plus faible en espagnol.
5. **À éviter** : l'achat massif de liens et les fermes de PBN. Dans une thématique liée aux enfants, Google est particulièrement strict.

---

## 5. Clics depuis les moteurs de recherche : à compléter

Ces données ne se trouvent que dans **Google Search Console** et **Bing Webmaster Tools**, ou dans GA4, en filtrant le canal « Organic Search ». Je n'ai pas pu y accéder : l'extension Claude in Chrome n'était pas connectée et aucun ordinateur n'était rattaché à la session.

Points à relever en priorité dans la Search Console :
- **Performances** (16 derniers mois) : clics, impressions, CTR, position moyenne, top requêtes et top pages, réparties par pays (FR / ES / US…).
- **Indexation des pages** : combien des 286 URL sont indexées, et pour les autres, la raison (« Explorée, actuellement non indexée », « Détectée, non indexée »…).
- **Sitemaps** : statut et nombre d'URL découvertes.
- **Liens** : liens externes vus par Google, sites référents principaux.
- **Signaux Web essentiels** et **Améliorations** (données structurées).

---

## 6. Plan d'action priorisé

| Priorité | Action | Effort | Impact |
|---|---|---|---|
| 1 | Vérifier dans la Search Console que les 286 URL sont soumises et indexées (inspection d'URL et demande d'indexation pour les pages clés) | Faible | Fort |
| 2 | Ajouter le lien layjou.com sur les stores, YouTube et les réseaux sociaux | Faible | Moyen |
| 3 | Inscription sur Bing Webmaster Tools et import depuis la Search Console | Faible | Moyen |
| 4 | Campagne de netlinking : annuaires et relations presse parentalité / enseignants | Moyen | Fort |
| 5 | Un article de blog par semaine pour la longue traîne, avec maillage vers les jeux | Moyen | Fort |
| 6 | Alt descriptifs sur les vignettes de jeux et de vidéos | Faible | Faible à moyen |
| 7 | FAQ et `FAQPage` sur les fiches de jeux, `VideoObject` pour les épisodes | Moyen | Moyen |
| 8 | Mesure des Core Web Vitals sur mobile | Faible | À évaluer |
