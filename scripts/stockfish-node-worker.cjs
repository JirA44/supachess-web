const {parentPort}=require('node:worker_threads'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={console,setTimeout,clearTimeout,performance,WebAssembly,TextDecoder,TextEncoder,importScripts(){},location:{href:'http://localhost/stockfish.js'},postMessage:x=>parentPort.postMessage(x),close(){}};
ctx.self=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../stockfish.js'),'utf8'),ctx);
parentPort.on('message',data=>ctx.onmessage({data}));
