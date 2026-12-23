# Profil joueur — Elo par domaine

## Pourquoi

Le joueur doit voir, au même endroit que le radar, ses ouvertures, sa tactique, sa stratégie, ses finales et ses coups brillants, plus l’évolution des gaffes / erreurs / imprécisions.

## Sources réelles

- Parties locales `supachess_games` (même origine GitHub Pages que le coach).
- PGN relus `supachess_reviewed_pgns` s’il y en a.
- Elo adaptatif `supachess_adaptive_elo_v1`.
- Elo puzzle `puzzle_elo`.
- Classements locaux `supachess-leaderboard-v1:*`.
- Estimation déjà stockée sur la partie : `stockfishRatingEstimate`.

Aucun Elo n’est recalculé à partir d’une note /10. Moins de 8 coups notés dans un domaine : **—** et **données insuffisantes**.

## Où ça s’affiche

- Hub : [PROFIL_JOUEUR.html](https://jira44.github.io/supachess-web/PROFIL_JOUEUR.html)
- Coach : bouton **Profil** — l’aperçu (5 domaines + évolution des %) est en tête du panneau, pas en bas
- Hub connecté : le même aperçu s’affiche en tête de la fenêtre profil
- Radar : inchangé, dans le panneau Profil

## Affichage de l’évolution

Sur `PROFIL_JOUEUR.html`, chaque colonne de répartition a une hauteur fixe (190 px). Sans cette hauteur, les barres en % s’écrasaient à 0 et le graphique paraissait vide alors que les totaux restaient justes.

## Limites

- Les grades enregistrés n’ont souvent ni `phase` ni `tactical` : la phase est déduite de la FEN, la tactique des prises / échecs / mats / promotions réellement joués.
- Un coup n’est « brillant » que s’il a été classé `brilliant`.
- Pas d’invention de comptes, d’Elo FIDE, ni de pourcentages.
