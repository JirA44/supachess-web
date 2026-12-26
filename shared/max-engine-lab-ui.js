(function(){
'use strict';
const $=id=>document.getElementById(id),api=window.SupaMaxEngineLab,Chess=window.SupaChessRules;
let engines=[],studies=[],game=new Chess(),running=false,urls=[],session=0,bank=null,bankMode=false;
const status=t=>$('status').textContent=t;
function close(){engines.forEach(e=>e.close());engines=[];urls.forEach(u=>URL.revokeObjectURL(u));urls=[];}
function number(id,min,max){const n=Number($(id).value);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):min;}
function makeEngine(id){
 const file=$(id).files[0];let url='stockfish.js';
 if(file){url=URL.createObjectURL(file);urls.push(url);}
 const e=new api.Engine(new Worker(url));engines.push(e);return e;
}
function controls(active){running=active;$('start').disabled=active;$('stop').disabled=!active;
 ['white-engine','black-engine','time','depth','plies'].forEach(id=>$(id).disabled=active);
 $('export').disabled=!studies.length;$('pgn').disabled=bankMode||!game.history().length;
 $('load-bank').disabled=active||!bank;$('bank-pgn').disabled=active||!bank;}
function show(){
 const index=Number($('exercise').value),item=studies[index],board=$('board-preview');board.replaceChildren();
 $('feedback').textContent='';$('prompt').textContent=item?'Trouve le coup du moteur · '+(item.side==='w'?'Blancs':'Noirs')+' au trait · profondeur '+item.depth+'.':'Aucune position disponible.';
 if(!item)return;
 const pos=new Chess();if(!pos.load(item.fen))return;
 const grid=document.createElement('div');grid.id='study-grid';grid.setAttribute('role','img');grid.setAttribute('aria-label','Position de l’exercice');
 pos.board().forEach((row,r)=>row.forEach((p,c)=>{
  const cell=document.createElement('div');cell.className=(r+c)%2?'dark':'light';
  cell.style.cssText='display:grid;place-items:center;'+((r+c)%2?'background:#638b75':'background:#e5e9d8');
  if(p){const img=document.createElement('img');img.src='assets/chess-pieces/'+p.color+p.type.toUpperCase()+'.svg';img.alt='';cell.append(img);}
  grid.append(cell);
 }));board.append(grid);
}
function add(item){studies.push(item);const opt=document.createElement('option');opt.value=studies.length-1;opt.textContent=studies.length+' · '+(item.side==='w'?'Blancs':'Noirs')+' · '+item.motif;$('exercise').append(opt);}
async function generate(){
 if(running)return;close();bankMode=false;studies=[];game=new Chess();$('exercise').replaceChildren();show();
 const ms=number('time',100,60000),depth=number('depth',1,100),plies=number('plies',2,300),ticket=++session;
 controls(true);
 try{
  const white=makeEngine('white-engine'),black=makeEngine('black-engine');
  status('Démarrage des deux moteurs…');await Promise.all([white.init(),black.init()]);
  for(let i=0;i<plies&&!game.game_over()&&ticket===session;i++){
   status('Demi-coup '+(i+1)+' / '+plies+' · '+studies.length+' exercices.');
   const side=game.turn(),engine=side==='w'?white:black;
   const result=await engine.search(game.fen(),ms,depth);
   if(ticket!==session)break;
   const u=result.line.split(/\s+/)[1],legal=game.moves({verbose:true});
   const move=legal.find(m=>m.from+m.to+(m.promotion||'')===u);
   if(!move)throw Error('Le moteur a renvoyé un coup illégal ou aucun coup.');
   const item=api.candidate(game,result.lines,side);
   // Keep the actual played move when the last PV and bestmove differ.
   if(item&&item.move===u&&(item.motif!=='Décision positionnelle'||(item.gapCp!==null&&item.gapCp>=50)))add(item);
   game.move(move);
   if(studies.length&&$('exercise').options.length===1){$('exercise').value='0';show();}
  }
  if(ticket===session)status('Partie terminée · '+game.history().length+' demi-coups · '+studies.length+' exercices.');
 }catch(e){if(ticket===session)status('Génération interrompue : '+e.message);}
 finally{if(ticket===session){close();controls(false);}}
}
function stop(){session++;close();controls(false);status('Génération arrêtée · '+studies.length+' exercices conservés.');}
function reveal(){
 const item=studies[Number($('exercise').value)];if(!item)return;
 $('feedback').textContent='Solution : '+item.san+' ('+item.move+'). '+item.lesson+' Variante UCI : '+item.pv.join(' ')+'.';
}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function loadBank(){
 if(running||!bank)return;bankMode=true;studies=bank.studies.slice();$('exercise').replaceChildren();
 studies.forEach(addOption);$('exercise').value='0';show();controls(false);
 status('Banque chargée · '+studies.length+' exercices.');
}
function addOption(item,i){const opt=document.createElement('option');opt.value=i;opt.textContent=(i+1)+' · '+item.game+' · '+item.motif;$('exercise').append(opt);}
$('load-bank').onclick=loadBank;
$('bank-pgn').onclick=()=>{const g=bank?.games[Number($('bank-game').value)];if(g)download('supachess-'+g.name+'.pgn',g.pgn,'application/x-chess-pgn');};
fetch('shared/generated-engine-bank.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
 bank=data;$('bank-summary').textContent=bank.games.length+' parties · '+bank.studies.length+' exercices · '+bank.engine+' · '+bank.timeMs+' ms par coup, profondeur maximale '+bank.depthLimit+'. '+bank.method;
 bank.games.forEach((g,i)=>{const o=document.createElement('option');o.value=i;o.textContent=g.name+' · '+g.plies+' demi-coups';$('bank-game').append(o);});
 controls(running);if(!running&&!studies.length)loadBank();
}).catch(()=>$('bank-summary').textContent='Banque indisponible.');
$('start').onclick=generate;$('stop').onclick=stop;$('exercise').onchange=show;$('reveal').onclick=reveal;
$('answer-form').onsubmit=e=>{e.preventDefault();const item=studies[Number($('exercise').value)];if(!item)return;
 const pos=new Chess();pos.load(item.fen);const u=$('answer').value.trim().toLowerCase();
 const legal=pos.moves({verbose:true}).some(m=>m.from+m.to+(m.promotion||'')===u);
 $('feedback').textContent=u===item.move?'Bravo ! '+item.san+'. '+item.lesson:legal?'Coup légal, différent du choix moteur. Compare la variante.':'Coup illégal dans cette position.';
};
$('export').onclick=()=>download('supachess-etudes-moteur.json',JSON.stringify({studies},null,2),'application/json');
$('pgn').onclick=()=>download('supachess-moteurs.pgn',game.pgn(),'application/x-chess-pgn');
})();
