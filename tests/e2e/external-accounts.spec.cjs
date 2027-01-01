const { test, expect } = require("@playwright/test");
const cors = { "access-control-allow-origin": "*" };

test("associer et synchroniser Lichess et Chess.com", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.route("https://lichess.org/api/**", async route => {
    const url = route.request().url();
    if (url.includes("/api/user/"))
      return route.fulfill({ headers: cors, json: { username: "Alice", perfs: { rapid: { rating: 1500 } } } });
    if (url.includes("/api/games/user/")) {
      const game = { id: "abcd1234", variant: "standard", status: "mate", winner: "white",
        createdAt: 1700000000000, moves: "e4 e5 Nf3 Nc6",
        players: { white: { user: { name: "Alice" } }, black: { user: { name: "Bob" } } } };
      return route.fulfill({ headers: cors, contentType: "application/x-ndjson", body: JSON.stringify(game) + "\n" });
    }
    return route.abort();
  });
  await page.route("https://api.chess.com/pub/player/**", async route => {
    const url = route.request().url();
    let data = { username: "Alice" };
    if (url.endsWith("/stats")) data = { chess_rapid: { last: { rating: 1600 } } };
    else if (url.endsWith("/archives"))
      data = { archives: ["https://api.chess.com/pub/player/alice/games/2026/12"] };
    else if (url.endsWith("/2026/12")) data = { games: [{
      rules: "chess", url: "https://www.chess.com/game/live/123", end_time: 1700000000,
      pgn: '[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 1-0',
      white: { username: "Alice", result: "win" }, black: { username: "Bob", result: "resigned" }
    }] };
    return route.fulfill({ headers: cors, json: data });
  });
  await page.goto("/PROFIL_JOUEUR.html");
  for (const [provider, input] of [["lichess", "#lichess-name"], ["chesscom", "#chesscom-name"]]) {
    const card = page.locator("#external-" + provider);
    await page.locator(input).fill("Alice");
    await card.getByRole("button", { name: "Associer le pseudo" }).click();
    await card.getByRole("button", { name: "Synchroniser" }).click();
    await expect(card).toContainText("1 partie(s) importée(s)");
  }
  await page.reload();
  await expect(page.locator("#external-lichess")).toContainText("1 partie(s) importée(s)");
  await expect(page.locator("#external-chesscom")).toContainText("1 partie(s) importée(s)");
  await page.goto("/PLAYER_ANALYSIS.html");
  const diagnostic = await page.evaluate(() => ({ url: location.href, ready: document.readyState,
    analysis: typeof window.SupaPlayerAnalysisData, scripts: Array.from(document.scripts, s => s.src).filter(s => s.includes("player-analysis-data")) }));
  if (diagnostic.analysis !== "object") throw new Error(JSON.stringify({ diagnostic, pageErrors }));
  const count = await page.evaluate(() =>
    window.SupaPlayerAnalysisData.loadLocalAnalysis(localStorage, window.Chess).allGames
      .filter(game => game.externalProvider).length);
  expect(count).toBe(2);
  await page.goto("/PROFIL_JOUEUR.html");
  page.once("dialog", dialog => dialog.accept());
  await page.locator("#external-lichess").getByRole("button", { name: "Délier" }).click();
  await expect(page.locator("#external-lichess")).toContainText("Aucun compte lié");
  await expect(page.locator("#external-chesscom")).toContainText("1 partie(s) importée(s)");
});
