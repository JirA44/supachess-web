# Bibliothèques locales du hub (Chart.js, Stockfish, plateaux)

## Pourquoi

Plusieurs pages encore ouvertes par les joueurs chargeaient jQuery, chessboard.js, chess.js, Chart.js ou Stockfish depuis un CDN. Hors ligne, ou si le CDN est bloqué, le plateau ou les graphiques ne démarraient pas.

## À quoi ça sert

Les pages concernées lisent maintenant des fichiers du dépôt :

- `shared/vendor/chess-0.10.3.js` — règles
- `shared/replay-board.js` — plateau SVG local, sans jQuery
- `shared/vendor/chart-3.9.1.min.js` et `shared/vendor/chart-4.4.0.umd.min.js` — graphiques
- `shared/vendor/stockfish-10.0.2.js` — moteur de repli
- `shared/vendor/stockfish-19-lite-single.js` + `.wasm` — Stockfish 19 NNUE servi avec Pages (le dossier `js/sf19/` n’est pas publié)
- `shared/board-ui.js` et `shared/chessboard-protocol.js` — combinaisons longues, sans dépendre du site Coach

ChessMentor, AIMIX, le mode professeur, les études v31 et les séquences tactiques affichent un plateau jusqu’à 720 px.

Un coup illégal renvoyé `snapback` remet le plateau local à la position précédente.

## Utilisation

Ouvrir par exemple `chessmentor.html`, `supaengine_vs_stockfish_v31.html` ou `TACTICAL_SEQUENCES.html`. Aucun téléchargement CDN n’est requis pour le plateau.

Les pages de diagnostic peuvent encore **tester** des URL CDN : ce sont des sondes, pas des dépendances de chargement.

Firebase (gstatic) reste optionnel : le hub fonctionne en local-first.

## Limites

- Stockfish 19 lite WASM pèse environ 1,8 Mo ; le build 10 (~1,6 Mo) reste le repli si le 19 ne charge pas.
- Le générateur de parties brillantes propose encore des liens de téléchargement moteur si l’utilisateur fournit ses propres fichiers.
- Les classements Firebase restent vides hors connexion, sans inventer de scores.

## Tests

```bash
node --test tests/replay-board.test.cjs tests/hub-local-boards.test.cjs
```
