# Thème du site — SupaChess Web

## Pourquoi

L’accueil n’offrait dans **Apparence** qu’un choix jour/nuit (`Sombre` / `Clair`). Hugop demandait de **choisir parmi plusieurs thèmes SITE** (Minuit, Nébuleuse, Émeraude, etc.), distincts du thème des cases de l’échiquier.

## À quoi ça sert

Changer le fond, les panneaux et le texte de **tout le hub** (accueil, profil, générateur, défis…), pas seulement la page d’accueil ni l’échiquier. Le pack choisi est enregistré sur l’appareil (`localStorage.supachess_site_theme`) et relu sur chaque page qui charge le script global.

## Comment l’utiliser

1. Ouvrir [l’accueil](https://jira44.github.io/supachess-web/#accueil).
2. Cliquer l’icône réglages, puis **Apparence**.
3. Dans **Thème du site**, choisir un pack (pastilles colorées) : Sombre/Minuit cyan, Nébuleuse, Émeraude, Lave, Océan, Plasma, Royal or, Aurore, ou Clair (jour).
4. Le chrome change immédiatement. Naviguer vers une autre page : le même thème reste appliqué.
5. Le bouton jour/nuit (en-tête et bouton flottant) bascule vers Clair, puis revient au dernier thème sombre choisi.

Les packs nommés sont les mêmes que sur le coach [https://jira44.github.io/supachess/](https://jira44.github.io/supachess/) (Apparence → thème du site).

## Contraste (correctif 23/12/2026)

En thème clair, le script global forçait un texte sombre (`#1c2740`) alors que la barre d’onglets du profil restait bleu nuit. Les libellés d’onglets devenaient presque invisibles. Le thème clair applique maintenant des fonds clairs et un texte lisible.

## Limites

- Certaines pages anciennes gardent des styles inline très spécifiques ; le script global réécrit le chrome principal (fond, panneaux, texte), pas chaque pixel.
- Le thème du site est distinct du thème d’échiquier (cases Classique, Vert, Bois…).
- Pas de fond gris plat : les packs utilisent des dégradés colorés.
- Le coach `/supachess/` n’a pas le pack Clair ; un choix `light` sur le hub y est alors lu comme thème sombre par défaut.

## Tests

```bash
node test_hub_site_themes.js
node --test tests/site-theme-light-contrast.test.cjs
```
