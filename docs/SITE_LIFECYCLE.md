# Historique du site — pied de page

## Pourquoi

En bas du site, il manquait la date de création, le nombre de mises à jour et le temps moyen entre deux mises à jour.

## À quoi ça sert

Afficher trois chiffres vérifiables, sans inventer de date ni de compteur.

## Sources

| Affiché | Source |
| --- | --- |
| Date de création | Premier commit GitHub `main` : `9f454bd` du 13 février 2026, message *Initial commit: SupaChess web interface* |
| Nombre de MAJ | Nombre de commits git sur GitHub `main` (historique complet ; le JSON est régénéré à chaque publication) |
| Moyenne de temps / MAJ | Durée entre le premier et le dernier commit, divisée par (nombre de commits − 1) |

Le clone local `D:\Code\web\supachess-web` est **shallow** (historique tronqué au 15 novembre 2026) : il n’est pas utilisé pour le compteur.

L’API GitHub Pages ne conserve les builds de ce dépôt qu’à partir du 6 août 2026 : ce n’est pas le compteur.

Un commentaire HTML `Deploy: 20260208-HUB-AUTH-STATS` existe sur l’accueil. Ce n’est pas une preuve de mise en ligne publique ; la date affichée reste celle du premier commit.

## Utilisation

Le bloc apparaît en bas des pages qui chargent `shared/site-lifecycle.js` (accueil) ou `shared/site-global-v1.13.14801.js` (script global).

Régénérer les chiffres avant publication :

```bash
python scripts/write_site_lifecycle.py --pending 1
```

`--pending 1` compte le commit de publication sur le point d’être poussé.

## Limites

- Un commit git compte comme une mise à jour enregistrée, même s’il est petit.
- Si le JSON est absent, le pied de page dit que les données sont indisponibles.
- Les couleurs du bloc sont cyan / bleu nuit, sans gris.
- Le texte du pied de page est affiché à 16 px (méthode 15 px) pour rester lisible.

## Tests

```bash
node --test tests/site-lifecycle.test.cjs
```
