const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const training=fs.readFileSync('TRAINING_TACTICS.html','utf8');
const daily=fs.readFileSync('DAILY_CHALLENGE.html','utf8');
const between=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert(start>=0&&end>start,a);return s.slice(start,end);};
const puzzles=vm.runInNewContext(between(training,'const PUZZLES = ','\n]').replace(/^const PUZZLES = /,'')+'\n]');
const render=vm.runInNewContext(between(training,'const UNICODE_PIECES =','const SESSION_RECENT_COOLDOWN')+between(training,'function pieceGlyph(','function puzzleIdentity(')+between(training,'function parseBoard(','function applySharedBoardTheme(')+'\n;renderBigBoard');
const renderDaily=vm.runInNewContext(between(daily,'const PIECES =','// ─── Render puzzle')+'\n;renderBoard');
let checked=0;
function expand(fen){return fen.split('/').flatMap(row=>[...row].flatMap(c=>/[1-8]/.test(c)?Array(Number(c)).fill('.'):c));}
function expected(c){return c==='.'?null:(c===c.toUpperCase()?'w':'b')+c.toUpperCase();}
for(const p of puzzles){
 const cells=expand(p.board);
 assert.equal(cells.length,64);
 for(const turn of ['w','b']){
  const html=render(p.board,[],turn);
  const buttons=[...html.matchAll(/<button[^>]*data-square="([a-h][1-8])"[^>]*>(.*?)<\/button>/g)];
  assert.equal(buttons.length,64);
  for(const [,square,inner] of buttons){
   const index=(8-Number(square[1]))*8+square.charCodeAt(0)-97;
   const art=inner.match(/assets\/chess-pieces\/([wb][KQRBNP])\.svg/);
   assert.equal(art?.[1]||null,expected(cells[index]),p.id+' '+square+' '+turn);
  }
  checked++;
 }
 const images=[...renderDaily(p.board).matchAll(/assets\/chess-pieces\/([wb][KQRBNP])\.svg/g)].map(m=>m[1]);
 assert.deepEqual(images,cells.map(expected).filter(Boolean));
 for(const image of images)assert(fs.existsSync('assets/chess-pieces/'+image+'.svg'));
}
console.log(checked+' orientations et '+puzzles.length+' diagrammes quotidiens vérifiés.');
