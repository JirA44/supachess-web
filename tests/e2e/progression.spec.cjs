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
  await expect(page.locator('#metrics')).toContainText('1 / 18');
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
