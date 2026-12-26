const fs=require('node:fs'),path=require('node:path'),{Chess}=require('chess.js');
const files=['alphazero_stockfish_game10','leela_stockfish_tcec15_game71','stockfish_komodo_tcec13_game47','tcec_s28_game83_stockfish_vs_lc0','supaengine_vs_stockfish17_skill20','zup_8ai_vs_stockfish17_recorded_replay'];
const studies=[];
for(const id of files){
 const game=new Chess(),text=fs.readFileSync(path.join(__dirname,'../data/games',id+'.pgn'),'utf8');
 if(!game.load_pgn(text)) {console.warn('PGN invalide',id);continue;}
 const header=game.header(),moves=game.history({verbose:true});
 if(!moves.length)continue;
 const replay=new Chess();
 const positions=moves.map(m=>{const before=replay.fen();replay.move(m);return {from:m.from,to:m.to,promotion:m.promotion,san:m.san,color:m.color,before};});
 studies.push({id,white:header.White,black:header.Black,event:header.Event,site:header.Site,moves:positions});
}
fs.writeFileSync(path.join(__dirname,'../shared/engine-studies.json'),JSON.stringify(studies));
console.log(studies.map(s=>s.id+': '+s.moves.length).join('\n'));
