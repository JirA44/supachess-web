const assert=require('node:assert/strict'),fs=require('node:fs'),{Chess}=require('chess.js');
const bank=JSON.parse(fs.readFileSync('shared/generated-engine-bank.json','utf8')),positions=new Map();
for(const g of bank.games){
 const game=new Chess();assert(game.load_pgn(g.pgn));const moves=game.history({verbose:true});assert.equal(moves.length,g.plies);
 const replay=new Chess();for(let i=0;i<moves.length;i++){
  positions.set(g.name+'-'+(i+1),{fen:replay.fen(),move:moves[i].from+moves[i].to+(moves[i].promotion||'')});
  assert(replay.move(moves[i]));
 }
}
for(const s of bank.studies){
 const actual=positions.get(s.id);assert(actual,s.id);assert.equal(s.fen,actual.fen,s.id);assert.equal(s.move,actual.move,s.id);
 const game=new Chess(s.fen);for(const u of s.pv){const move=game.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});assert(move,'Variante illégale : '+s.id+' '+u);}
}
assert(bank.studies.length>0);console.log(bank.games.length+' parties et '+bank.studies.length+' études vérifiées.');
