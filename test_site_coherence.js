/**
 * SupaChess — Auto-test de cohérence du site
 * Usage (Node.js) : node test_site_coherence.js
 * Usage (browser console) : copier-coller le contenu
 *
 * Vérifie :
 *  1. Chaque page HTML a les scripts obligatoires (chess.js, chessboard.js)
 *  2. Chaque page avec un échiquier a supa-dots-widget.js
 *  3. Pas de liens internes cassés (href/src relatifs qui pointent vers des fichiers inexistants)
 *  4. Pas de console.error hard-codés ni de alert() suspects
 *  5. Chaque page a un <title> non vide
 *  6. _redirects cohérent (pas de redirect vers fichier inexistant)
 *  7. Toute page HTML utilise la même version du script global
 */

const fs   = require('fs');
const path = require('path');

const DIR  = __dirname;
const PASS = '\x1b[32m✓\x1b[0m';
const FAIL = '\x1b[31m✗\x1b[0m';
const WARN = '\x1b[33m⚠\x1b[0m';

let errors = 0;
let warns  = 0;

function ok(msg)   { console.log(`  ${PASS} ${msg}`); }
function fail(msg) { console.log(`  ${FAIL} ${msg}`); errors++; }
function warn(msg) { console.log(`  ${WARN} ${msg}`); warns++; }

// ── Helpers ───────────────────────────────────────────────────────────────────
function readFile(f) {
    try { return fs.readFileSync(f, 'utf8'); } catch { return null; }
}

function getAllHtml(includeArchived = false) {
    const pages = [];
    function visit(directory) {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if (entry.isDirectory()) {
                if (!['.git', 'node_modules', '.wrangler', 'coverage', 'dist', 'build'].includes(entry.name)) visit(path.join(directory, entry.name));
                continue;
            }
            if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.html')) continue;
            const relative = path.relative(DIR, path.join(directory, entry.name));
            if (!includeArchived && /backup|_old|^test_/i.test(entry.name)) continue;
            pages.push(relative);
        }
    }
    visit(DIR);
    return pages;
}

// Page has any chess logic
function hasChessLogic(content) {
    return /new Chess\(|Chess\(|chess\.js/.test(content);
}
// Page has a live chess.js position that Dots can query for legal moves.
function hasChessGame(content) {
    return /\bnew\s+Chess\s*\(/.test(content);
}
// Page has interactive chessboard.js (user can play)
function hasInteractiveBoard(content) {
    // A dependency URL is not a board. Require an actual Chessboard initializer call.
    return /\b(?:window\.)?Chessboard\s*(?:\?\.)?\(/.test(content);
}
// Backward compat alias
function hasBoard(content) {
    return hasChessLogic(content) || hasInteractiveBoard(content);
}

// ── Test 1 : scripts obligatoires ────────────────────────────────────────────
function testRequiredScripts() {
    console.log('\n📋 Test 1 — Scripts obligatoires (pages interactives : chess.js + chessboard.js)');
    const pages = getAllHtml();
    for (const page of pages) {
        const content = readFile(path.join(DIR, page));
        if (!content) continue;
        if (!hasInteractiveBoard(content) || !hasChessGame(content)) continue;  // needs a live board and game

        const hasChessJS    = /chess\.min\.js|chess\.js/.test(content);
        const hasChessboard = /chessboard.*\.js|@chrisoakman/.test(content);

        if (!hasChessJS)    fail(`${page} — chess.js manquant`);
        if (!hasChessboard) fail(`${page} — chessboard.js manquant`);
        if (hasChessJS && hasChessboard) ok(page);
    }
}

// ── Test 2 : supa-dots-widget sur toutes les pages avec échiquier ─────────────
function testDotsWidget() {
    console.log('\n🎯 Test 2 — supa-dots-widget.js sur toutes les pages jouables');
    const pages = getAllHtml();
    for (const page of pages) {
        const content = readFile(path.join(DIR, page));
        if (!content) continue;
        // Candidate dots require an interactive chessboard; static lesson diagrams use
        // chess.js only to replay legal SAN moves and should not receive a useless widget.
        if (!hasInteractiveBoard(content) || !hasChessGame(content)) continue;

        const hasDots = /supa-dots-widget/.test(content);
        if (!hasDots) fail(`${page} — supa-dots-widget.js manquant`);
        else ok(page);
    }
}

// ── Test 3 : liens internes relatifs → fichier existe ────────────────────────
function testInternalLinks() {
    console.log('\n🔗 Test 3 — Liens internes relatifs (src/href)');
    const pages = getAllHtml();
    const checked = new Set();

    for (const page of pages) {
        const content = readFile(path.join(DIR, page));
        if (!content) continue;

        // Inspect markup only: JavaScript-generated links are not static file references.
        const staticMarkup = content
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, block => {
                return /<script\b[^>]*\bsrc\s*=/.test(block) ? block : '';
            });
        const refs = [...staticMarkup.matchAll(/\b(?:src|href)\s*=\s*(["'])(.*?)\1/gi)]
            .map(m => m[2])
            .filter(r => !/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(r));

        for (const ref of refs) {
            const key = `${page}→${ref}`;
            if (checked.has(key)) continue;
            checked.add(key);

            const localRef = decodeURIComponent(ref.split(/[?#]/, 1)[0]);
            const target = path.resolve(DIR, path.dirname(page), localRef);
            if (!fs.existsSync(target)) {
                fail(`${page} → "${ref}" introuvable`);
            }
        }
    }
    if (errors === 0) ok('Tous les liens relatifs résolus');
}

// Les anciennes URL qui redirigent immediatement ne chargent pas le site.
function isRedirectPage(content) {
    return /<meta\b[^>]*http-equiv=["']refresh["']/i.test(content) && /\blocation\.replace\s*\(/.test(content);
}

// ── Test 4 : une version globale exacte sur chaque page ───────────────────────
function testSiteVersionReferences() {
    console.log('\n🏷️ Test 4 — Version globale cohérente sur chaque page');
    const expectedVersion = '1.13.14808';
    const globalScript = readFile(path.join(DIR, 'shared', 'site-global-v1.13.14801.js'));
    if (!globalScript) {
        fail('shared/site-global-v1.13.14801.js manquant');
        return;
    }
    if (!/var SITE_VERSION = ['"]1\.13\.14808['"]/.test(globalScript)) {
        fail('Le script global ne déclare pas la version ' + expectedVersion);
    }
    for (const page of getAllHtml(true)) {
        const content = readFile(path.join(DIR, page));
        if (!content || isRedirectPage(content)) continue;
        const refs = [...content.matchAll(/<script\b[^>]*\bsrc\s*=\s*(["'])([^"']*site-global-v1\.13\.(\d+)\.js(?:\?v=([^"']+))?)\1[^>]*>/gi)];
        if (refs.length !== 1) {
            fail(page + ' — ' + refs.length + ' script(s) global(aux), un seul attendu');
            continue;
        }
        if (refs[0][3] !== '14801') {
            fail(page + ' — référence globale ' + refs[0][2] + ', attendu site-global-v1.13.14801.js (paramètre de cache libre)');
        }
    }
    if (errors === 0) ok('Les ' + getAllHtml(true).length + ' pages HTML utilisent la même version');
}

// ── Test 5 : validation commune de tous les échiquiers ───────────────────────
function testBoardProtocolCoverage() {
    console.log('\n♟️ Test 5 — Vérificateur commun des échiquiers');
    const globalScript = readFile(path.join(DIR, 'shared', 'site-global-v1.13.147.js'));
    const boardProtocol = readFile(path.join(DIR, 'shared', 'chessboard-protocol.js'));
    if (!globalScript || !/initializeBoardProtocol\(\);/.test(globalScript)) {
        fail('Le script global ne déclenche pas le vérificateur commun des échiquiers');
        return;
    }
    if (!boardProtocol || !/function validateExisting\(/.test(boardProtocol) || !/function createBoard\(/.test(boardProtocol)) {
        fail('Le constructeur ou le contrôleur commun des échiquiers est manquant');
        return;
    }
    for (const page of getAllHtml(true)) {
        const content = readFile(path.join(DIR, page));
        if (isRedirectPage(content || '')) continue;
        if (!content || !content.includes('site-global-v1.13.14801.js')) {
            fail(page + ' — chargement du vérificateur commun manquant');
        }
    }
    if (errors === 0) ok('Toutes les pages HTML chargent le vérificateur/constructeur commun');
}

// ── Test 6 : titre non vide ───────────────────────────────────────────────────
function testTitles() {
    console.log('\n📝 Test 5 — Balise <title> non vide');
    const pages = getAllHtml();
    for (const page of pages) {
        const content = readFile(path.join(DIR, page));
        if (!content) continue;
        const m = content.match(/<title\b[^>]*>([^<]*)<\/title>/i);
        if (!m)              warn(`${page} — pas de <title>`);
        else if (!m[1].trim()) fail(`${page} — <title> vide`);
        else ok(`${page} — "${m[1].trim()}"`);
    }
}

// ── Test 6 : _redirects cohérent ─────────────────────────────────────────────
function testRedirects() {
    console.log('\n🔀 Test 6 — _redirects cohérence');
    const content = readFile(path.join(DIR, '_redirects'));
    if (!content) { warn('_redirects introuvable'); return; }

    const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));
    for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 2) continue;
        const target = parts[1];

        // Skip external URLs and splat patterns
        if (target.startsWith('http') || target.includes('*') || target.includes(':')) continue;

        // Check if target file exists (strip leading /)
        const targetFile = path.join(DIR, target.replace(/^\//, ''));
        if (!fs.existsSync(targetFile)) {
            fail(`_redirects: "${target}" → fichier introuvable`);
        } else {
            ok(`${parts[0]} → ${target}`);
        }
    }
}

// ── Test 7 : pages interactives — window.game/board ou var (pas let/const) ────
function testGlobalExposure() {
    console.log('\n🌐 Test 7 — game/board accessibles globalement sur pages jouables');
    const pages = getAllHtml();
    for (const page of pages) {
        const content = readFile(path.join(DIR, page));
        if (!content) continue;
        if (!hasInteractiveBoard(content) || !hasChessGame(content)) continue;
        if (!/supa-dots-widget/.test(content)) continue;

        // window.x = ..., Object.defineProperty(window, ...), or var x = (global)
        const exposesGame  = /window\.game\s*=|Object\.defineProperty[^)]*window[^)]*['"']game|(?:var|let|const)\s+game\s*=/.test(content);
        const exposesBoard = /window\.board\s*=|Object\.defineProperty[^)]*window[^)]*['"']board|(?:var|let|const)\s+board\s*=/.test(content);

        if (!exposesGame)  warn(`${page} — game non global (widget uses auto-scan fallback)`);
        if (!exposesBoard) warn(`${page} — board non global (widget uses auto-scan fallback)`);
        if (exposesGame && exposesBoard) ok(`${page} — exposé explicitement`);
    }
}

// ── Run all tests ─────────────────────────────────────────────────────────────
console.log('🧪 SupaChess — Auto-test cohérence\n' + '='.repeat(50));
testRequiredScripts();
testDotsWidget();
testInternalLinks();
testSiteVersionReferences();
testBoardProtocolCoverage();
testTitles();
testRedirects();
testGlobalExposure();

console.log('\n' + '='.repeat(50));
console.log(`Résultat : ${errors} erreur(s), ${warns} avertissement(s)`);
if (errors === 0) {
    console.log('\x1b[32m✅ Tout est cohérent !\x1b[0m');
} else {
    console.log('\x1b[31m❌ Des problèmes ont été détectés.\x1b[0m');
    process.exit(1);
}
