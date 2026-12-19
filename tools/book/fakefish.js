#!/usr/bin/env node
// Engine UCI GIẢ chỉ để thử đường ống (không phải Pikafish). Điểm = hàm băm của nước đi.
const fs=require('fs'),path=require('path');
const CT=(new Function(fs.readFileSync(path.join(__dirname,'ct_core.js'),'utf8')+';return CT;'))();
const {mvToUci,uciToMv}=require('./uci.js');
let multipv=1,moves=[];
function h(s){let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0;}return x;}
require('readline').createInterface({input:process.stdin}).on('line',l=>{
 const t=l.trim().split(/\s+/);
 if(t[0]==='uci'){console.log('id name fakefish\nuciok');}
 else if(t[0]==='isready')console.log('readyok');
 else if(t[0]==='setoption'){const i=t.indexOf('value');if(t[2]==='MultiPV')multipv=+t[i+1];}
 else if(t[0]==='position'){const i=t.indexOf('moves');moves=i<0?[]:t.slice(i+1);}
 else if(t[0]==='go'){
  const bd=CT.newBoard();let red=true;for(const u of moves){CT.applyMove(bd,uciToMv(u));red=!red;}
  const L=CT.legalMoves(bd,red).map(m=>({u:mvToUci(m),s:(h(moves.join(',')+mvToUci(m))%401)-200}));
  L.sort((a,b)=>b.s-a.s);
  const k=Math.min(multipv,L.length);
  for(let i=0;i<k;i++)console.log('info depth 12 seldepth 14 multipv '+(i+1)+' score cp '+L[i].s+' nodes 1000 pv '+L[i].u);
  console.log('bestmove '+(L[0]?L[0].u:'(none)'));}
 else if(t[0]==='quit')process.exit(0);
});
