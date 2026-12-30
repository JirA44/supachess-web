# Leçons et progression

La page [Leçons et progression](../PROGRESSION_ECHECS.html) propose 21 leçons
de tactique, de finales, de stratégie, d’ouverture et de calcul. Chaque leçon
contient une définition, des indices, un exemple rejouable et une question.
Les 19 positions de rappel sont composées pour SupaChess et distinctes des
exemples des leçons correspondantes.

## Utilisation

1. Lire une leçon, avancer dans l’exemple et répondre à la question.
2. Ouvrir **Rappel actif** pour chercher un coup dans une séance de cinq
   positions au maximum. Une autre proposition peut être vérifiée avec
   Stockfish local. La solution consultée est enregistrée comme aide.
3. Ouvrir **Identifier le concept** pour reconnaître la notion ciblée parmi
   quatre choix, sans voir le nom ni l’indice au préalable. La réponse affiche
   le coup de référence. Les révisions d’identification sont indépendantes
   des révisions de coups. Ce mode réutilise les positions du rappel actif.
4. Ouvrir **Remédiation ciblée** pour identifier puis appliquer des variantes des dix notions
   couvertes. Les notions récemment ratées dans les leçons, rappels ou
   identifications sont prioritaires. Les variantes sont symétriques et
   comportent un pion blanc supplémentaire. Les réponses suivent le calendrier
   de révision local. L’identification et le coup sont évalués séparément.
   Après un autre coup légal, une comparaison locale avec Stockfish est disponible.
   Consulter le coup de référence compte comme une aide. Une position reste
   proposée tant que l’une des deux étapes reste à faire ou arrive à échéance.
5. Ouvrir **Mes erreurs** pour travailler les positions de parties locales
   disposant d’une position avant le coup et d’un meilleur coup UCI légal.
6. Utiliser **Coups candidats** pour comparer jusqu’à trois propositions avec
   les variantes de Stockfish local.
7. Consulter **Programme et progrès** pour les recommandations et les
   statistiques des coups par période.

Les liens directs acceptent `?tab=lesson`, `recall`, `recognition`, `remediation`, `personal`, `compare`
ou `program`. Les résultats sont conservés dans le stockage local du
navigateur sous `supachess_concept_training_v1`. Ils ne sont pas synchronisés
entre appareils.

## Mesures et limites

- Les intervalles de révision sont de 1, 3, 7, 14 et 30 jours. Une réponse
  incorrecte ou assistée ramène l’intervalle à un jour. Une répétition immédiate
  ne fait pas avancer le calendrier.
- Les recommandations utilisent les réponses, les échéances et les motifs
  géométriques possibles des variantes enregistrées. Ces motifs demandent une
  vérification de la suite et ne prouvent pas la cause d’une erreur.
- Les statistiques distinguent le premier essai des répétitions. Les erreurs
  et gaffes des cinq dernières parties datées sont comparées aux cinq
  précédentes quand les données existent. Le rapport par période compte les
  coups notés du joueur sur 7, 30 ou 365 jours, ou sur tout l’historique.
  Les regroupements utilisent UTC et excluent les parties sans date valide.
- L’analyse MultiPV tourne dans un worker local avec `stockfish.js`, à
  profondeur limitée. La tolérance de 25 centipions sert à accepter des coups
  proches. Les scores et les mats sont présentés du point de vue du camp au trait.
  Une évaluation proche ne garantit pas que le coup illustre le concept demandé.

## Tests

```bash
node --test tests/progression-training.test.cjs
node scripts/test_period_stats.mjs
npx playwright test --config=playwright.config.cjs tests/e2e/progression.spec.cjs
```
