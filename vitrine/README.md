# Layjou — nouveau site vitrine (motion design)

Refonte visuelle et animée de layjou.com. Tout le contenu du site d'origine est conservé : les ~286 pages publiques en FR, EN et ES (54 fiches de jeux, jeux par âge et par thème, aide, boutique, espace parent, arcade, contact, pages légales).

## Dossiers

| Dossier | Rôle |
| --- | --- |
| `src/` | Copie du site en ligne (HTML, images, CSS et JS d'origine). C'est la source du contenu. |
| `theme/` | Le nouveau thème : `layjou.css` (toutes les pages), `home.css` (accueil), `motion.js` (mouvement commun), `home.js` (chorégraphie de l'accueil), polices et bibliothèques. |
| `templates/home.html.j2` | Mise en scène de la page d'accueil, remplie avec le contenu des accueils FR, EN et ES. |
| `build.py` | Assemble `dist/` à partir de `src/` et de `theme/`. |
| `dist/` | **Le site prêt à mettre en ligne.** |

## Reconstruire

```bash
pip install beautifulsoup4 jinja2
```

```bash
python3 build.py
```

Pour prévisualiser :

```bash
cd dist && python3 -m http.server 8000
```

## Ce qui a changé

- **Direction artistique** : papier crème, cobalt, rose, menthe et soleil (les couleurs de la mascotte), formes géométriques en aplat façon blocs de jeu, contours épais et ombres décalées, grain papier.
- **Typographies** auto-hébergées : Unbounded (titres), Instrument Sans (texte), Instrument Serif italique (accents).
- **Mouvement** avec GSAP 3.15 (ScrollTrigger, SplitText, Draggable, Inertia, CustomEase) et Lenis pour le défilement doux :
  - accueil : titre lettre par lettre, mascotte et décor en parallaxe sous le pointeur, anneau de texte qui tourne, chiffres qui comptent, bandeau qui accélère avec le défilement, téléphones qui s'ouvrent en éventail (section épinglée), cartes d'engagements qui s'empilent avec pictogrammes dessinés, bobine du dessin animé à faire glisser, index des collections collant avec un fond qui change de couleur, prix barré animé, disque rose qui s'ouvre sur « Prêt à jouer ? » ;
  - toutes les pages : rideau de transition entre les pages, titres révélés ligne par ligne, cartes inclinées en 3D sous le pointeur, curseur personnalisé, boutons aimantés, en-tête qui se cache en descendant, menu plein écran sur mobile, grand mot « Layjou » qui rebondit dans le pied de page.
- **Accessibilité** : si le visiteur demande moins de mouvement (`prefers-reduced-motion`), aucune animation ne tourne et tout le contenu reste visible. Si les scripts ne démarrent pas, la page s'affiche normalement après 4 s au plus.
- **Thème sombre** : les boutons Clair et Sombre du pied de page fonctionnent toujours.

## Ce qui n'a pas changé

- `app.html` (l'application) et ses scripts ne sont pas modifiés.
- Les scripts fonctionnels d'origine restent chargés tels quels : consentement, partage, boutique, espace parent, contact, installation, captures tournantes, avis. `css/site.css` reste la couche de base, et le thème la redéfinit par-dessus.
- Liens, adresses, balises SEO (titres, descriptions, `hreflang`, JSON-LD) et textes sont identiques.

## Intégration dans le vrai projet

Les pages du site sont générées par `tools/build-site.php`, et `dist/` contient le résultat sous forme de HTML statique. Deux façons de faire :

1. **Rapide** : copier le dossier `dist/theme/` et les pages HTML de `dist/` par-dessus le site déployé.
2. **Durable** : reporter dans `tools/build-site.php` les modifications que fait `build.py` : le nouvel en-tête et le nouveau pied de page, les balises `<link>` et `<script>` du thème dans `<head>`, et le gabarit de l'accueil. Les prochaines générations garderont ainsi le nouveau design.

Les pages hors contenu (`sw.js`, `content/…`, `js/core/…`) ne sont pas dans `src/`, car elles n'ont pas été téléchargées. Elles restent celles du serveur.
