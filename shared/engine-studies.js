(function(){
'use strict';
const $=id=>document.getElementById(id);
const champions=[['Magnus Carlsen',2882],['Garry Kasparov',2851],['Fabiano Caruana',2844],['Levon Aronian',2830],['Wesley So',2822],['Shakhriyar Mamedyarov',2820],['Maxime Vachier-Lagrave',2819],['Viswanathan Anand',2817],['Vladimir Kramnik',2817],['Veselin Topalov',2816],['Hikaru Nakamura',2816],['Ding Liren',2816],['Alexander Grischuk',2810],['Alireza Firouzja',2804],['Arjun Erigaisi',2801],['Bobby Fischer',2785],['Anatoli Karpov',2780]];
const game=new window.SupaChessRules();
let studies=[],study=null,ply=0,selected=null,finished=false,worker=null,serial=0,score=0,attempts=0;
const message=t=>$('message').textContent=t;
function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o;}
champions.forEach(([name,elo],i)=>$('champion').append(option(i,name+' · '+elo+' Elo')));
function stop(){serial++;if(worker){worker.terminate();worker=null;}}
function render(){
 const board=game.board(),grid=$('study-grid');grid.replaceChildren();
 board.forEach((row,r)=>row.forEach((p,c)=>{
  const sq='abcdefgh'[c]+(8-r),b=document.createElement('button');b.type='button';
  b.className=((r+c)%2?'dark':'light')+(selected===sq?' selected':'');
  b.setAttribute('aria-label',sq+(p?' '+({p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'}[p.type])+' '+(p.color==='w'?'blanc':'noir'):' vide'));
  if(p){const img=document.createElement('img');img.src='assets/chess-pieces/'+p.color+p.type.toUpperCase()+'.svg';img.alt='';b.append(img);}
  const coord=document.createElement('small');coord.textContent=sq;b.append(coord);
  b.addEventListener('click',()=>choose(sq));grid.append(b);
 }));
 $('legal').textContent='Coups légaux · '+(game.turn()==='w'?'Blancs':'Noirs')+' au trait : '+game.moves().length;
 $('history').textContent=game.history().join(' ')||'Position de départ de l’exercice.';
 $('progress').textContent='Réponses correctes : '+score+' / '+attempts;
}
function choose(sq){
 if(finished||($('mode').value==='play'&&game.turn()!==$('color').value))return;
 const piece=game.get(sq);
 if(piece&&piece.color===game.turn()){selected=sq;render();return;}
 if(!selected)return;
 const move=game.moves({square:selected,verbose:true}).find(m=>m.to===sq&&(!m.promotion||m.promotion===$('promotion').value));
 if(!move){message('Coup illégal. Choisis une autre case.');return;}
 selected=null;
 if($('mode').value==='study'){
   attempts++;
   const expected=study.moves[ply];
   if(move.from!==expected.from||move.to!==expected.to||(move.promotion||'')!==(expected.promotion||'')){
     message('Ce coup diffère de la partie. Essaie encore ou affiche la solution.');render();return;
   }
   score++;game.move(move);finished=true;message('Bravo ! Coup de la partie : '+move.san+'.');render();
 }else{
   game.move(move);render();if(game.game_over()){message('Partie terminée.');finished=true;}else requestEngine();
 }
}
function loadStudy(){
 stop();study=studies[Number($('study').value)];$('position').replaceChildren();
 if(!study){message('Aucune étude disponible.');return;}
 study.moves.forEach((m,i)=>$('position').append(option(i,Math.floor(i/2)+1+(m.color==='w'?'. Blancs':'... Noirs'))));
 reset();
}
function reset(){
 stop();selected=null;finished=false;game.reset();
 if($('mode').value==='study'){
  if(!study)return;
  ply=Number($('position').value)||0;
  if(!game.load(study.moves[ply].before)){finished=true;message('Position invalide.');return;}
  message('Trouve le coup joué dans la partie.');
 }else{message('Nouvelle partie.');}
 render();
 if($('mode').value==='play'&&game.turn()!==$('color').value)requestEngine();
}
function requestEngine(){
 const ticket=++serial,elo=champions[Number($('champion').value)][1];
 message('Le moteur réfléchit…');
 try{
  worker=new Worker('stockfish.js');let uciElo=false,skill=false,ready=false;
  const timer=setTimeout(()=>{if(ticket===serial){stop();message('Le moteur ne répond pas. Recommence la partie.');}},30000);
  const old=worker;
  const fail=()=>{clearTimeout(timer);if(ticket===serial){stop();message('Impossible de démarrer le moteur local.');}};
  worker.onerror=fail;
  worker.onmessage=e=>{
   if(ticket!==serial)return;
   for(const line of String(e.data).split('\n')){
    if(line.startsWith('option name UCI_Elo'))uciElo=true;
    if(line.startsWith('option name Skill Level'))skill=true;
    if(line==='uciok'){
      if(uciElo)worker.postMessage('setoption name UCI_LimitStrength value true');
      if(uciElo)worker.postMessage('setoption name UCI_Elo value '+Math.min(2850,Math.max(1350,elo)));
      else if(skill)worker.postMessage('setoption name Skill Level value '+Math.min(20,Math.max(0,Math.round((elo-1200)/85))));
      worker.postMessage('isready');
    }else if(line==='readyok'&&!ready){
      ready=true;worker.postMessage('position fen '+game.fen());worker.postMessage('go movetime 500');
    }else if(line.startsWith('bestmove ')){
      clearTimeout(timer);const u=line.split(/\s+/)[1];old.terminate();worker=null;
      const m=/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)?game.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'}):null;
      if(!m){finished=true;message('Le moteur ne propose aucun coup légal.');return;}
      render();if(game.game_over()){finished=true;message('Partie terminée.');}else message('Réponse du moteur : '+m.san+'.');
    }
   }
  };
  worker.postMessage('uci');
 }catch(e){stop();message('Impossible de démarrer le moteur local.');}
}
function switchMode(){
 const play=$('mode').value==='play';$('study-options').hidden=play;$('play-options').hidden=!play;
 $('solution').hidden=play;$('next').hidden=play;reset();
}
$('mode').onchange=switchMode;$('study').onchange=loadStudy;$('position').onchange=reset;
$('champion').onchange=reset;$('color').onchange=reset;$('restart').onclick=reset;
$('solution').onclick=()=>{if(study){finished=true;message('Solution de la partie : '+study.moves[ply].san+'.');render();}};
$('next').onclick=()=>{if(study){$('position').value=String((ply+1)%study.moves.length);reset();}};
const requested=new URLSearchParams(location.search).get('champion');
if(requested){const i=champions.findIndex(c=>c[0]===requested);if(i>=0){$('champion').value=String(i);$('mode').value='play';switchMode();}}
fetch('shared/engine-studies.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
 studies=data;studies.forEach((s,i)=>$('study').append(option(i,s.white+' – '+s.black+' · '+s.event)));
 if(studies.length){if($('mode').value==='study')loadStudy();}else message('Aucune étude disponible.');
}).catch(()=>message('Impossible de charger les études.'));
})();
