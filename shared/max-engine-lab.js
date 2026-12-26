(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.SupaMaxEngineLab=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function parseInfo(line){
  if(!line.startsWith('info ')||!line.includes(' pv ')||line.includes(' lowerbound')||line.includes(' upperbound'))return null;
  const depth=Number(line.match(/\bdepth (\d+)/)?.[1]),rank=Number(line.match(/\bmultipv (\d+)/)?.[1]||1);
  const score=line.match(/\bscore (cp|mate) (-?\d+)/),pv=line.match(/\bpv (.+)/)?.[1].trim().split(/\s+/);
  if(!Number.isFinite(depth)||!score||!pv?.length||!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(pv[0]))return null;
  return {depth,rank,score:{type:score[1],value:Number(score[2])},pv};
 }
 function comparable(score){return !score?null:score.type==='cp'?score.value:Math.sign(score.value||1)*(100000-Math.abs(score.value)*100);}
 function candidate(game,lines,side){
  const first=lines.find(l=>l.rank===1),second=lines.find(l=>l.rank===2);
  if(!first)return null;
  const u=first.pv[0],move=game.moves({verbose:true}).find(m=>m.from+m.to+(m.promotion||'')===u);
  if(!move)return null;
  const gap=second&&second.depth===first.depth?comparable(first.score)-comparable(second.score):null;
  const motif=move.san.includes('#')?'Mat':move.san.includes('+')?'Échec':move.flags.includes('c')||move.flags.includes('e')?'Prise':move.promotion?'Promotion':move.flags.includes('k')||move.flags.includes('q')?'Roque':'Décision positionnelle';
  const prompts={
   'Mat':'Repère les cases de fuite du roi et les pièces qui couvrent ces cases.',
   'Échec':'Cherche toutes les réponses légales à l’échec et compare leur efficacité.',
   'Prise':'Calcule les reprises possibles et compare le matériel après les échanges.',
   'Promotion':'Compare les choix de promotion et les réponses adverses.',
   'Roque':'Vérifie la sécurité du roi et l’activité de la tour après le roque.',
   'Décision positionnelle':'Compare l’activité des pièces et les menaces des deux camps.'
  };
  return {fen:game.fen(),side,move:u,san:move.san,depth:first.depth,score:first.score,gapCp:gap, motif,pv:first.pv.slice(0,8),
   lesson:prompts[motif]+' Le moteur choisit '+move.san+'. Rejoue la variante pour vérifier ton calcul.'};
 }
 class Engine{
  constructor(worker){this.worker=worker;this.pending=null;this.options=new Set();this.closed=false;
   worker.onmessage=e=>{for(const line of String(e.data).split('\n'))this.receive(line.trim());};
   worker.onerror=()=>this.fail(new Error('Erreur du moteur local.'));
  }
  fail(err){if(this.pending){clearTimeout(this.pending.timer);this.pending.reject(err);this.pending=null;}}
  wait(command,token,ms=30000){
   if(this.closed||this.pending)return Promise.reject(new Error('Moteur indisponible.'));
   return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.fail(new Error('Délai du moteur dépassé.'));this.close();},ms);
    this.pending={token,resolve,reject,timer,lines:new Map()};this.worker.postMessage(command);
   });
  }
  receive(line){
   const opt=line.match(/^option name (.+?) type /);if(opt)this.options.add(opt[1]);
   const p=this.pending;if(!p)return;
   const info=parseInfo(line);if(info){const old=p.lines.get(info.rank);if(!old||info.depth>=old.depth)p.lines.set(info.rank,info);}
   if(line===p.token||line.startsWith(p.token+' ')){clearTimeout(p.timer);this.pending=null;p.resolve({line,lines:[...p.lines.values()].sort((a,b)=>a.rank-b.rank)});}
  }
  async init(){await this.wait('uci','uciok');for(const [name,value] of [['UCI_LimitStrength','false'],['Skill Level','20'],['MultiPV','2']])if(this.options.has(name))this.worker.postMessage('setoption name '+name+' value '+value);await this.wait('isready','readyok');}
  async search(fen,ms,depth){this.worker.postMessage('position fen '+fen);return this.wait('go movetime '+ms+' depth '+depth,'bestmove',ms+30000);}
  close(){if(this.closed)return;this.closed=true;this.fail(new Error('Génération arrêtée.'));this.worker.terminate();}
 }
 return {parseInfo,comparable,candidate,Engine};
});
