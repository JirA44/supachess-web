const {Worker,isMainThread,parentPort}=require('node:worker_threads'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
if(!isMainThread){
 const ctx={console,setTimeout,clearTimeout,performance,WebAssembly,TextDecoder,TextEncoder,importScripts(){},location:{href:'http://localhost/stockfish.js'},postMessage:x=>parentPort.postMessage(x),close(){}};
 ctx.self=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../stockfish.js'),'utf8'),ctx);
 parentPort.on('message',data=>ctx.onmessage({data}));
}else{
 const {Engine,candidate}=require('../shared/max-engine-lab'),{Chess}=require('chess.js');
 function adapter(){
  const w=new Worker(__filename),a={postMessage:m=>w.postMessage(m),terminate:()=>w.terminate()};
  w.on('message',data=>a.onmessage?.({data}));w.on('error',()=>a.onerror?.());return a;
 }
 (async()=>{const a=new Engine(adapter()),b=new Engine(adapter()),g=new Chess();
  try{await Promise.all([a.init(),b.init()]);
   for(let i=0;i<4;i++){const r=await (i%2?b:a).search(g.fen(),250,8),u=r.line.split(' ')[1];
    if(!candidate(g,r.lines,g.turn())||!g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'}))throw Error('Coup moteur invalide');
   }
   console.log('Deux moteurs locaux, quatre demi-coups légaux.');
  }finally{a.close();b.close();}
 })().catch(e=>{console.error(e);process.exitCode=1;});
}
