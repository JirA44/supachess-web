const {Worker}=require('node:worker_threads'),fs=require('node:fs'),path=require('node:path');
const {Chess}=require('chess.js'),{Engine,candidate}=require('../shared/max-engine-lab.js');
const openings=[
 ['Espagnole',['e4','e5','Nf3','Nc6','Bb5','a6']],
 ['Sicilienne',['e4','c5','Nf3','d6','d4','cxd4']],
 ['Gambit dame',['d4','d5','c4','e6','Nc3','Nf6']],
 ['Anglaise',['c4','e5','Nc3','Nf6','g3','d5']]
];
const ms=200,depth=14,plies=64;
function adapter(){
 const w=new Worker(path.join(__dirname,'stockfish-node-worker.cjs')),a={postMessage:m=>w.postMessage(m),terminate:()=>w.terminate()};
 w.on('message',data=>a.onmessage?.({data}));w.on('error',()=>a.onerror?.());return a;
}
(async()=>{
 const engines=[new Engine(adapter()),new Engine(adapter())],games=[],studies=[];
 try{
  await Promise.all(engines.map(e=>e.init()));
  for(const [name,opening] of openings){
   const game=new Chess();game.header('Event','SupaChess · Stockfish self-play','White','Stockfish 2019','Black','Stockfish 2019','Opening',name,'Result','*');
   for(const san of opening)if(!game.move(san))throw Error('Ouverture invalide');
   const start=Date.now();let count=0;
   for(let i=opening.length;i<plies&&!game.game_over();i++){
    const side=game.turn(),r=await engines[side==='w'?0:1].search(game.fen(),ms,depth);
    const u=r.line.split(/\s+/)[1],item=candidate(game,r.lines,side);
    if(!u||!game.moves({verbose:true}).some(m=>m.from+m.to+(m.promotion||'')===u))throw Error('Coup moteur illégal : '+u);
    if(item&&item.move===u&&(item.motif!=='Décision positionnelle'||(item.gapCp!==null&&item.gapCp>=50))){
     const id=name+'-'+(i+1);
     studies.push({...item,id,game:name,ply:i+1,source:'Stockfish 2019 self-play',timeMs:ms,depthLimit:depth});count++;
    }
    const move=game.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!move)throw Error('Coup illégal');
   }
   games.push({name,plies:game.history().length,pgn:game.pgn(),elapsedMs:Date.now()-start,studies:count});
   console.log(name,game.history().length,'demi-coups',count,'études');
  }
  const bank={version:1,engine:'Stockfish 2019 Multi-Variant',method:'Ouvertures imposées de 6 demi-coups puis autojeu à force maximale. Sélection des échecs, prises, promotions, roques et écarts MultiPV ≥ 50 cp à profondeur égale.',timeMs:ms,depthLimit:depth,games,studies};
  fs.writeFileSync(path.join(__dirname,'../shared/generated-engine-bank.json'),JSON.stringify(bank));
  console.log(studies.length,'études');
 }finally{engines.forEach(e=>e.close());}
})().catch(e=>{console.error(e);process.exitCode=1;});
