# Oceanest — site vitrine

Site statique hébergé sur GitHub Pages : https://agenceconfluence.github.io/oceanest-site/

| Fichier | Rôle |
|---|---|
| `index.html` | La page (contenu, SEO, aperçus réseaux sociaux) |
| `style.css` | Mise en page et animations CSS (couleurs du logo) |
| `main.js` | Animations au défilement : vidéo FPV pilotée par le scroll, cartes 3D, compteurs, parallaxe, formulaire |
| `scene.js` | Scène 3D du héros (Three.js) : océan au coucher du soleil, logo Oceanest en relief, vol de caméra |
| `assets/vendor/three.module.min.js` | Three.js 0.170 (MIT), servi localement |
| `assets/` | Logos, vidéos, images |

Formulaire : remplacer `VOTRE_ID` dans `index.html` par l'identifiant Formspree.
Accessibilité : les animations sont coupées si le visiteur a activé « réduire les animations ».
