# Thème jour / nuit — SupaChess Web

## Pourquoi

Le bouton d’en-tête de l’accueil, le bouton flottant et le sélecteur Apparence basculent tout le site entre fond nuit (dégradé noir / bleu) et fond jour (dégradés ciel / or). Le choix est enregistré sur l’appareil (`localStorage.supachess_site_theme`). Le thème nuit reste le défaut. Changer Apparence change le thème du **site**, pas seulement l’échiquier.

## À quoi ça sert

Lire le hub, le profil, les défis et le générateur en plein jour sans forcer un fond sombre. Les pièces et les échiquiers gardent leurs couleurs de plateau.

## Comment l’utiliser

1. Ouvrir n’importe quelle page du hub, par exemple [PROFIL_JOUEUR.html](https://jira44.github.io/supachess-web/PROFIL_JOUEUR.html).
2. Cliquer le bouton rond en bas à droite (`☀️` / `🌙`) ou Apparence → thème du site.
3. Recharger : le thème choisi est conservé.

## Contraste (correctif 23/12/2026)

En thème clair, le script global forçait un texte sombre (`#1c2740`) alors que la barre d’onglets du profil restait bleu nuit. Les libellés Ouvertures / Tactique / Stratégie / Finales / Coups brillants devenaient presque invisibles.

Le thème clair applique maintenant :

- fond clair sur `.tabs`, `.tab`, `.kpi` ;
- texte sombre sur les onglets inactifs ;
- texte blanc sur l’onglet sélectionné (dégradé or conservé) ;
- avis d’honnêteté lisible (texte brun sur fond crème).

## Limites

- Certaines pages anciennes gardent des styles inline très spécifiques ; le script global ne peut pas tout réécrire.
- Le thème du site est distinct du thème d’échiquier (Rose, Bois, etc.).
- Version du script : `1.13.14808` (fichier `shared/site-global-v1.13.14801.js`), cache des pages touchées `?v=1.13.14809`.
- Pas de fond gris plat : nuit = noir/bleu nuit, jour = dégradés cyan/or.

## Tests

```bash
node --test tests/site-theme-light-contrast.test.cjs
```
