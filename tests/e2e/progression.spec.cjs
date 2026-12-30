const { test, expect } = require('@playwright/test');

test('leçon, application et révision locale', async ({ page }) => {
  await page.goto('/PROGRESSION_ECHECS.html');
  await expect(page.locator('#board button')).toHaveCount(64);
  await page.locator('#quiz button').first().click();
  await expect(page.locator('#quiz [role=status]')).toContainText('Bonne réponse');
  await page.locator('#lesson-select').selectOption('royal-fork');
  await page.locator('#practice').click();
  for (const square of ['b5', 'c7', 'c7', 'a8']) await page.locator('[data-square="' + square + '"]').click();
  await expect(page.locator('#board-status')).toContainText('réussie');
  await page.locator('[data-tab=program]').click();
  await expect(page.locator('#metrics')).toContainText('1 / 21');
  await page.reload();
  await expect(page.locator('#lesson-select option[value=pin]')).toContainText('✓');
});

test('positions personnelles et recommandation', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('supachess_games', JSON.stringify([{
      id: 'fixture', userColor: 'w', date: '2026-12-01',
      pgn: '[White "Joueur"]\n[Black "Bot"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 *',
      moveGrades: [{ ply: 1, category: 'mistake', lossCp: 90, bestMoveUci: 'd2d4',
        fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' }]
    }]));
  });
  await page.goto('/PROGRESSION_ECHECS.html?tab=personal');
  await expect(page.locator('#personal-select option')).toHaveCount(1);
  for (const square of ['d2', 'd4']) await page.locator('[data-square="' + square + '"]').click();
  await expect(page.locator('#personal-feedback')).toContainText('Coup moteur retrouvé');
  await page.locator('[data-tab=program]').click();
  await expect(page.locator('#game-metrics')).toContainText('1 partie');
});

test('Stockfish local et comparaison MultiPV', async ({ page }) => {
  await page.goto('/PROGRESSION_ECHECS.html?tab=compare');
  const lines = await page.evaluate(async () => {
    const fen = window.SupaProgressionLessons.lessons.find(l => l.id === 'development').fen;
    const r = await window.SupaProgressionUci.analyze({ fen, selected: ['a2a3'], depth: 5, timeout: 20000 });
    return r.lines.map(x => x.moves[0]);
  });
  expect(lines).toContain('a2a3');
  expect(lines.length).toBeGreaterThanOrEqual(3);
});

test('affichage mobile sans débordement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/PROGRESSION_ECHECS.html');
  await expect(page.locator('#board button')).toHaveCount(64);
  const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(sizes[0]).toBeLessThanOrEqual(sizes[1]);
});

test('séance de rappel et suivi par période', async ({ page }) => {
  await page.goto('/PROGRESSION_ECHECS.html?tab=recall');
  await expect(page.locator('#recall-progress')).toContainText('Position 1 / 5');
  const move = await page.evaluate(() => {
    const training = window.SupaProgression;
    const card = training.recallQueue(window.SupaProgressionRecall.cards, training.read(localStorage), new Date().toISOString(), 5)[0];
    return new window.SupaChessRules(card.fen).move(card.move);
  });
  for (const square of [move.from, move.to]) await page.locator('[data-square="' + square + '"]').click();
  await expect(page.locator('#recall-feedback')).toContainText('Coup de référence retrouvé');
  await page.locator('#recall-next').click();
  await expect(page.locator('#recall-progress')).toContainText('Position 2 / 5');
  await page.locator('#recall-reveal').click();
  await expect(page.locator('#recall-feedback')).toContainText('Solution consultée');
  await page.locator('[data-tab=program]').click();
  await page.locator('#quality-period').selectOption('all');
  await expect(page.locator('#quality-report')).toContainText('Aucun coup');
});

test('identifier un concept sans indice et conserver le résultat', async ({ page }) => {
  await page.goto('/PROGRESSION_ECHECS.html?tab=recognition');
  await expect(page.locator('#recognition-progress')).toContainText('Position 1 / 5');
  await expect(page.locator('#recognition-options button')).toHaveCount(4);
  const title = await page.evaluate(() => {
    const t = window.SupaProgression;
    const card = t.recallQueue(window.SupaProgressionRecall.cards, { recalls: t.read(localStorage).recognitions }, new Date().toISOString(), 5)[0];
    return window.SupaProgressionLessons.lessons.find(l => l.id === card.lessonId).title;
  });
  await page.locator('#recognition-options').getByRole('button', { name: title, exact: true }).click();
  await expect(page.locator('#recognition-feedback')).toContainText('Concept identifié');
  await page.locator('#recognition-next').click();
  await page.locator('#recognition-reveal').click();
  await expect(page.locator('#recognition-feedback')).toContainText('Réponse consultée');
  await page.locator('[data-tab=program]').click();
  await expect(page.locator('#metrics')).toContainText('Concepts identifiés');
});

test('remédiation identifie puis fait jouer la variante', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('supachess_concept_training_v1', JSON.stringify({
      version: 1, lessons: {}, reviews: {}, recalls: {}, recognitions: {},
      events: [{ id: 'blockade-e', kind: 'recognition', lessonId: 'blockade',
        success: false, assisted: false, at: new Date().toISOString() }]
    }));
  });
  await page.goto('/PROGRESSION_ECHECS.html?tab=remediation');
  await expect(page.locator('#remediation-note')).toBeVisible();
  await expect(page.locator('#recognition-progress')).toContainText('Position 1 / 5');
  await page.locator('#recognition-options').getByRole('button', { name: 'Blocage d’un pion passé', exact: true }).click();
  await expect(page.locator('#recognition-feedback')).toContainText('Concept identifié');
  await expect(page.locator('#recognition-next')).toBeDisabled();
  for (const square of ['c1', 'd3']) await page.locator('[data-square="' + square + '"]').click();
  await expect(page.locator('#recognition-feedback')).toContainText('Coup de référence retrouvé');
  await page.locator('#recognition-next').click();
  await expect(page.locator('#recognition-progress')).toContainText('Position 2 / 5');
  await page.locator('#recognition-reveal').click();
  await page.locator('#transfer-reveal').click();
  await expect(page.locator('#recognition-feedback')).toContainText('Coup consulté');
});
