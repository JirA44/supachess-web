(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.SupaMetricCorrelations=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function number(v){return v===null||v===undefined||v===''||typeof v==='boolean'||!Number.isFinite(Number(v))?null:Number(v);}
 function pearson(rows,a,b){
  const pairs=rows.map(r=>[number(r[a]),number(r[b])]).filter(p=>p.every(v=>v!==null));
  const n=pairs.length;if(n<3)return {n,r:null};
  const x=pairs.reduce((s,p)=>s+p[0],0)/n,y=pairs.reduce((s,p)=>s+p[1],0)/n;
  let xx=0,yy=0,xy=0;for(const p of pairs){const dx=p[0]-x,dy=p[1]-y;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy;}
  return {n,r:xx&&yy?Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))):null};
 }
 function difference(value,baseline){const v=number(value),b=number(baseline);return {absolute:v===null||b===null?null:v-b,percent:v===null||b===null||b===0?null:(v-b)/Math.abs(b)*100};}
 function fromGame(game){
  const moves=(game.history||[]).filter(m=>m.color===game.userColor);
  const losses=moves.map(m=>number(m.lossCp)).filter(v=>v!==null&&v>=0);
  const ratings=moves.map(m=>number(m.rating)).filter(v=>v!==null&&v>=0&&v<=10);
  return {id:String(game.id),label:game.opponent||String(game.id),
   acpl:losses.length?losses.reduce((a,b)=>a+b,0)/losses.length:null,
   fide:number(game.fideRating),
   quality:ratings.length?ratings.reduce((a,b)=>a+b,0)/ratings.length*10:null,
   count:losses.length};
 }
 return {number,pearson,difference,fromGame};
});
