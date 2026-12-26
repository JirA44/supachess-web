const assert=require('node:assert/strict'),m=require('../shared/metric-correlations.js');
assert.deepEqual(m.pearson([{a:1,b:3},{a:2,b:2},{a:3,b:1}],'a','b'),{n:3,r:-1});
assert.equal(m.pearson([{a:1,b:2},{a:1,b:3},{a:1,b:4}],'a','b').r,null);
assert.equal(m.pearson([{a:1,b:null}],'a','b').n,0);
assert.deepEqual(m.difference(60,50),{absolute:10,percent:20});
assert.equal(m.difference(1,0).percent,null);
assert.equal(m.fromGame({id:1,userColor:'w',history:[{color:'w',lossCp:12,rating:8},{color:'b',lossCp:50,rating:2}]}).quality,80);
console.log('Corrélations et écarts validés.');
