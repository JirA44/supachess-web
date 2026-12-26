const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom'),{Chess}=require('chess.js');
const studies=JSON.parse(fs.readFileSync('shared/engine-studies.json','utf8'));
assert.equal(studies.length,6);
let positions=0;
for(const s of studies){
 const replay=new Chess();
 for(const m of s.moves){
  assert.equal(replay.fen(),m.before);
  assert(replay.moves({verbose:true}).some(x=>x.from===m.from&&x.to===m.to&&x.promotion===m.promotion));
  assert(replay.move(m.san));positions++;
 }
}
const dom=new JSDOM(fs.readFileSync('ENGINE_STUDIES.html','utf8'),{runScripts:'outside-only',url:'https://example.test/ENGINE_STUDIES.html'});
const w=dom.window;
w.fetch=async()=>({ok:true,json:async()=>studies});
w.eval(fs.readFileSync('shared/vendor/chess-0.10.3.js','utf8'));
w.eval(fs.readFileSync('shared/engine-studies.js','utf8'));
setTimeout(()=>{
 const d=w.document,first=studies[0].moves[0];
 assert.match(d.querySelector('#legal').textContent,/20/);
 const click=sq=>d.querySelector('[aria-label^="'+sq+' "]').click();
 click(first.from);click(first.to);
 assert.match(d.querySelector('#message').textContent,/Bravo/);
 d.querySelector('#next').click();
 assert.equal(d.querySelector('#position').value,'1');
 d.querySelector('#solution').click();
 assert.match(d.querySelector('#message').textContent,/Solution/);
 d.querySelector('#mode').value='play';d.querySelector('#mode').dispatchEvent(new w.Event('change'));
 assert.match(d.querySelector('#legal').textContent,/20/);
 console.log('Études validées : '+positions+' positions, sélection, solution et mode champion.');
 dom.window.close();
},50);
