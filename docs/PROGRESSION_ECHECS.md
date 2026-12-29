# Leçons et progression

La page [Leçons et progression](../PROGRESSION_ECHECS.html) propose des concepts
avec explications, indices de reconnaissance, exemples rejouables et questions.
Les 18 leçons couvrent la tactique, les finales, la stratégie, les ouvertures et
le calcul. Les positions pédagogiques sont composées pour ces leçons.

## Utilisation

1. Lire une leçon, avancer dans l’exemple et répondre à la question.
2. Tester la notion sur l’échiquier, puis revenir aux révisions proposées.
3. Ouvrir **Mes erreurs** pour travailler les positions de parties locales
   disposant d’une position avant le coup et d’un meilleur coup UCI légal.
4. Utiliser **Coups candidats** pour comparer jusqu’à trois propositions avec
   les variantes de Stockfish local.
5. Consulter **Programme et progrès** pour les recommandations et les mesures.

Les liens directs acceptent `?tab=lesson`, `personal`, `compare` ou `program`.
Les résultats sont conservés dans le stockage local du navigateur sous
`supachess_concept_training_v1`. Ils ne sont pas synchronisés entre appareils.

## Mesures et limites

- Les intervalles de révision sont de 1, 3, 7, 14 et 30 jours. Une réponse
  incorrecte ou assistée ramène l’intervalle à un jour. Une répétition immédiate
  ne fait pas avancer le calendrier.
- Les recommandations utilisent les réponses, les échéances et les motifs
  géométriques possibles des variantes enregistrées. Ces motifs demandent une
  vérification de la suite et ne prouvent pas la cause d’une erreur.
- Les statistiques distinguent le premier essai des répétitions. Les erreurs
  et gaffes des cinq dernières parties datées sont comparées aux cinq
  précédentes quand les données existent. Les classements des méthodes et
  les niveaux Elo sont des repères pédagogiques.
- L’analyse MultiPV tourne dans un worker local avec `stockfish.js`, à
  profondeur limitée. La tolérance de 25 centipions sert à accepter des coups
  proches. Les scores et les mats sont présentés du point de vue du camp au trait.

## Tests

```bash
node --test tests/progression-training.test.cjs
npx playwright test --config=playwright.config.cjs tests/e2e/progression.spec.cjs
```
