(function(){
 'use strict';
 const api=window.SupaMetricCorrelations,source=window.SupaPlayerAnalysisData;if(!api||!source)return;
 let games=[];try{games=source.loadLocalAnalysis(localStorage,window.Chess).localGames;}catch(_){}
 const rows=games.filter(g=>g.userColor==='w'||g.userColor==='b').map(api.fromGame);
 const key='supachess_metric_overrides_v1';let overrides={};
 try{overrides=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch(_){}
 rows.forEach(r=>Object.assign(r,overrides[r.id]||{}));
 const host=document.createElement('section');host.id='metric-correlations';host.style.cssText='max-width:1100px;margin:20px auto;padding:16px;border:1px solid #64748b;border-radius:12px;background:#14213b;color:#fff;font:16px/1.5 system-ui';
 host.innerHTML='<h2>Corrélations et écarts</h2><p>ACPL en centipions, Elo FIDE déclaré et qualité moyenne des coups sur 100. Le score de qualité provient des notes SupaChess sur 10. Les champs absents peuvent être renseignés manuellement.</p><label>Partie de référence <select id="metric-baseline"></select></label><div style="overflow:auto"><table style="border-collapse:collapse;width:100%;text-align:left"><thead><tr><th>Partie</th><th>ACPL</th><th>Elo FIDE</th><th>Qualité /100</th><th>Écarts à la référence</th></tr></thead><tbody></tbody></table></div><div id="metric-results" aria-live="polite"></div><p>Les écarts relatifs sont calculés séparément pour chaque mesure. Pour la qualité, l’écart en points de pourcentage est aussi indiqué. Pearson exige au moins trois paires et une variation des deux mesures. Une corrélation ne prouve pas une causalité.</p>';
 const target=document.querySelector('footer')||document.body.lastElementChild;document.body.insertBefore(host,target);
 const select=host.querySelector('select'),body=host.querySelector('tbody'),results=host.querySelector('#metric-results');
 const metrics=['acpl','fide','quality'],names={acpl:'ACPL',fide:'FIDE',quality:'Qualité'};
 const format=v=>v===null?'—':v.toFixed(2);
 rows.forEach((r,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+' · '+r.label;select.append(o);});
 function update(){
  const base=rows[Number(select.value)];
  body.replaceChildren();
  rows.forEach(r=>{
   const tr=document.createElement('tr');const label=document.createElement('td');label.textContent=r.label;tr.append(label);
   metrics.forEach(k=>{
    const td=document.createElement('td'),input=document.createElement('input');input.type='number';input.min='0';if(k==='quality')input.max='100';input.step='any';input.value=r[k]??'';input.setAttribute('aria-label',names[k]+' · '+r.label);input.style.cssText='width:80px;color:#fff;background:#0b1020;border:1px solid #64748b;padding:6px';
    input.onchange=()=>{const v=api.number(input.value);if(v!==null&&(v<0||(k==='quality'&&v>100))){input.value=r[k]??'';return;}r[k]=v;overrides[r.id]={...(overrides[r.id]||{}),[k]:v};try{localStorage.setItem(key,JSON.stringify(overrides));}catch(_){}update();};
    td.append(input);tr.append(td);
   });
   const td=document.createElement('td');td.textContent=metrics.map(k=>{const d=api.difference(r[k],base&&base[k]);return names[k]+' '+(d.percent===null?'—':format(d.percent)+' %')+(k==='quality'&&d.absolute!==null?' ('+format(d.absolute)+' points)':'');}).join(' · ');tr.append(td);body.append(tr);
  });
  results.replaceChildren();
  [['acpl','fide'],['acpl','quality'],['fide','quality']].forEach(([a,b])=>{
   const p=document.createElement('p'),v=api.pearson(rows,a,b);p.textContent=names[a]+' / '+names[b]+' · Pearson r = '+format(v.r)+' · n = '+v.n;results.append(p);
  });
  if(!rows.length)results.textContent='Aucune partie locale exploitable.';
 }
 select.onchange=update;update();
})();
