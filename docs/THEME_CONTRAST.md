# Contraste et lisibilité des thèmes SITE

## Pourquoi

Plusieurs packs de thème rendaient des libellés trop pâles, et certains textes restaient sous 13 px.

## À quoi ça sert

Garder chaque thème lisible : encre claire sur fond sombre, encre foncée sur le thème clair, sans gris.

## Utilisation

`shared/site-themes.js` injecte `shared/theme-contrast.css` sur les pages du hub. L’accueil charge aussi la feuille directement.

Les cartes de maîtrise du profil et du radar ouvrent l’exercice ciblé du domaine (ouvertures, tactique, stratégie, finales).

## Limites

Le contraste corrige les couleurs et la taille minimale des libellés de navigation. Il ne recalcule pas un Elo.

## Tests

```bash
node --test tests/site-theme-contrast.test.cjs tests/supachess-go-20261227.test.cjs
```
