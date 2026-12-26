const assert=require('node:assert/strict'),api=require('../shared/max-engine-lab.js'),{Chess}=require('chess.js');
assert.equal(api.parseInfo('info depth 12 score cp 35 lowerbound pv e2e4'),null);
assert.deepEqual(api.parseInfo('info depth 12 multipv 2 score cp -20 pv d2d4 d7d5').score,{type:'cp',value:-20});
const game=new Chess(),lines=[api.parseInfo('info depth 12 multipv 1 score cp 50 pv e2e4 e7e5'),api.parseInfo('info depth 12 multipv 2 score cp 10 pv d2d4')];
const item=api.candidate(game,lines,'w');assert.equal(item.move,'e2e4');assert.equal(item.gapCp,40);
assert.equal(api.candidate(game,[{...lines[0],pv:['a1a8']}],'w'),null);
class Worker{
 constructor(){this.commands=[];}
 postMessage(c){this.commands.push(c);queueMicrotask(()=>{
  const emit=s=>this.onmessage({data:s});
  if(c==='uci'){emit('option name Skill Level type spin default 20 min 0 max 20');emit('option name UCI_LimitStrength type check default true');emit('option name MultiPV type spin default 1 min 1 max 500');emit('uciok');}
  if(c==='isready')emit('readyok');
  if(c.startsWith('go ')){emit('info depth 12 multipv 1 score cp 50 pv e2e4');emit('bestmove e2e4');}
 });}
 terminate(){this.terminated=true;}
}
(async()=>{const w=new Worker(),engine=new api.Engine(w);await engine.init();assert(w.commands.includes('setoption name UCI_LimitStrength value false'));assert(w.commands.includes('setoption name Skill Level value 20'));const r=await engine.search(game.fen(),100,10);assert.equal(r.line,'bestmove e2e4');engine.close();assert(w.terminated);console.log('Protocole UCI et extraction des exercices validés.');})().catch(e=>{console.error(e);process.exitCode=1;});
