#!/usr/bin/env node
/* Công cụ phủ thêm nhánh cho Book tĩnh (4 file ct_book1..4.js).
   node bookexp.js stats  --book DIR
   node bookexp.js shard  --book DIR --shard I --of N --engine CMD [--engine-args "a b"] --out adds-I.json
        [--minutes 300 --depth 20 --multipv 6 --workers 3 --tight 35 --wide 80 --maxcp 700 --wscale 0.35 --minp 1e-7 --topk 5 --plycap 0 --maxply 40 --hash 64]
        plycap>0: mỗi ply chỉ phân tích tối đa plycap vị trí/shard (chia đều công sức theo ply, giữ 4 file cân nhau)
   node bookexp.js merge  --book DIR --adds "adds-*.json" --out DIR2
*/
const fs=require('fs'),path=require('path');
const CT=(new Function(fs.readFileSync(path.join(__dirname,'ct_core.js'),'utf8')+';return CT;'))();
const {Uci,mvToUci}=require('./uci.js');
const A={};{const a=process.argv.slice(2);A._=a[0];for(let i=1;i<a.length;i++)if(a[i].startsWith('--'))A[a[i].slice(2)]=(a[i+1]&&!a[i+1].startsWith('--'))?a[++i]:'1';}
const num=(k,d)=>A[k]===undefined?d:+A[k];
const NAMES=['ct_book1.js','ct_book2.js','ct_book3.js','ct_book4.js'];
const MAXPLY=num('maxply',CT.MAXPLY_OUT);

function loadBook(dir){
  const txt=NAMES.map(n=>{const f=path.join(dir,n);if(!fs.existsSync(f))throw new Error('Thiếu file '+f);return fs.readFileSync(f,'utf8');});
  const all=txt.join('\n');const b=CT.parseBookFast(all);b.reg=CT.parseRegistry(all);return b;
}
function canon(k){const m=CT.mirrorKey(k);return m<k?m:k;}
function posKeys(b){ // duyệt cây nước dương, trả [{key,p}] đã bỏ trùng đối xứng gương
  const f=b.fast,out=[],seen=new Set(),st=[['',1]];
  while(st.length){const [k,p]=st.pop();const c=canon(k);if(seen.has(c))continue;seen.add(c);
    const e=f.entries(k)||[];let tot=0;for(const x of e)if(x[1]>0)tot+=x[1];
    out.push({key:k,p,pos:tot});
    if(!tot)continue;
    for(const [cd,w] of e){if(w<=0)continue;const ck=k+cd;const ce=f.entries(ck);if(ce&&ce.length)st.push([ck,p*w/tot]);}}
  return out;
}
function boardAt(key){const bd=CT.newBoard();let red=true;const u=[];
  for(let i=0;i<key.length;i+=3){const m=CT.decodeCode(key.substr(i,3));u.push(mvToUci(m));CT.applyMove(bd,m);red=!red;}
  return {bd,red,u};}

function cmdStats(){
  const b=loadBook(A.book);const f=b.fast;const ks=posKeys(b);
  const by={};let dead=0;for(const x of ks){const ply=x.key.length/3;by[ply]=(by[ply]||0)+1;if(!x.pos)dead++;}
  console.log('nodes',f.nodes(),'moves',f.moves(),'maxPly',f.maxPly());
  console.log('vị trí đi theo nước dương (bỏ trùng gương):',ks.length,' ngõ cụt (không còn nước dương):',dead);
  console.log('theo ply:',JSON.stringify(by));
  const pt=[0,0,0,0];for(const k in by){const q=Math.min(4,Math.max(1,Math.ceil((+k||1)/10)));pt[q-1]+=by[k];}
  console.log('theo file ct_book1..4 (ply 1-10, 11-20, 21-30, 31-40):',pt.join(' / '));
}

async function cmdShard(){
  const b=loadBook(A.book),f=b.fast;
  const SH=num('shard',0),N=num('of',1),deadline=Date.now()+num('minutes',300)*60000;
  const depth=num('depth',20),mpv=num('multipv',6),W=num('workers',3),tight=num('tight',35),wide=num('wide',80),maxcp=num('maxcp',700),wscale=num('wscale',0.35),minp=num('minp',1e-7),topk=num('topk',5),plycap=num('plycap',0);
  const maxpos=num('maxpos',1e9),movetime=num('movetime',0);
  let items=posKeys(b).filter(x=>x.key.length/3<MAXPLY).sort((a,b)=>b.p-a.p||(a.key<b.key?-1:1));
  items=items.filter((x,i)=>i%N===SH);
  console.log(`shard ${SH}/${N}: ${items.length} vị trí ban đầu`);
  // hàng đợi CHIA ĐỀU THEO PLY: mỗi ply một heap (p lớn ở đầu); mỗi lần lấy nước từ ply đang được phân tích ÍT NHẤT
  // (served[ply]), nhờ đó mọi ply phát triển song song thay vì "sóng" dồn vào vài ply giữa. plycap>0: trần số vị trí/ply/shard.
  const hl=(x,y)=>x.p>y.p;
  const HP=Array.from({length:MAXPLY+1},()=>[]),served=new Array(MAXPLY+1).fill(0);let qn=0;
  const plyOf=x=>x.key.length/3;
  const pushQ=x=>{const H=HP[plyOf(x)];qn++;let i=H.push(x)-1;while(i>0){const j=(i-1)>>1;if(!hl(H[i],H[j]))break;[H[i],H[j]]=[H[j],H[i]];i=j;}};
  const popQ=()=>{let bp=-1,bs=Infinity;
    for(let k=0;k<HP.length;k++){if(!HP[k].length)continue;if(plycap>0&&served[k]>=plycap)continue;if(served[k]<bs){bs=served[k];bp=k;}}
    if(bp<0)return null;const H=HP[bp],top=H[0],l=H.pop();qn--;
    if(H.length){H[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&hl(H[c+1],H[c]))c++;if(!hl(H[c],H[i]))break;[H[c],H[i]]=[H[i],H[c]];i=c;}}return top;};
  const Q={get length(){return qn;}};
  items.forEach(pushQ);
  const adds=[],pending=new Set(),done=new Set();let nAn=0,nAdd=0,nSkipDecided=0;
  const opt={Threads:1,Hash:num('hash',64),MultiPV:mpv};if(A.evalfile)opt.EvalFile=A.evalfile;
  const engs=[];for(let i=0;i<W;i++){const e=new Uci(A.engine,(A['engine-args']||'').split(' ').filter(Boolean));await e.init(opt);engs.push(e);}
  const dump=()=>fs.writeFileSync(A.out||('adds-'+SH+'.json'),JSON.stringify({shard:SH,of:N,analysed:nAn,perPly:served,adds}));
  let lastDump=Date.now();
  async function worker(e){
    while(Date.now()<deadline&&nAn<maxpos){
      const it=popQ();if(!it){ if(pending.size===0)return; await new Promise(r=>setTimeout(r,200));continue;}
      const c=canon(it.key);if(done.has(c))continue;done.add(c);served[plyOf(it)]++;pending.add(it.key);
      try{
        const {bd,red,u}=boardAt(it.key);
        const L=CT.legalMoves(bd,red);if(!L.length)continue;
        const res=await e.analyse(u,depth,movetime);nAn++;
        if(!res.length)continue;
        const best=res[0].cp;
        if(Math.abs(best)>maxcp){nSkipDecided++;continue;}
        const ents=f.entries(it.key)||[];const have=new Map(ents);let ref=0,tot=0;for(const [,w] of ents)if(w>0){tot+=w;if(w>ref)ref=w;}
        const base=ref>0?ref*wscale:100;
        const lim=best>300?Math.min(wide,30):wide;
        let added=0,sumW=0;const kids=[];
        for(const r of res){if(added>=topk)break;const loss=best-r.cp;if(loss>lim)break;
          const cd=CT.code(r.mv[0],r.mv[1],r.mv[2],r.mv[3]);
          if(have.has(cd))continue; // đã có (kể cả nước âm): không đụng
          if(!L.some(m=>m[0]===r.mv[0]&&m[1]===r.mv[1]&&m[2]===r.mv[2]&&m[3]===r.mv[3]))continue;
          const w=Math.max(1,Math.round(base*Math.exp(-loss/40)*(loss<=tight?1:0.6)));
          adds.push({k:it.key,c:cd,w,cp:r.cp,best,loss});nAdd++;added++;kids.push([cd,w]);sumW+=w;}
        // xác suất con = p cha × w/(tổng trọng số CUỐI CÙNG của vị trí) — tính sau khi đã biết đủ các nước thêm
        {const totAll=tot+sumW;if(it.key.length/3+1<MAXPLY&&totAll>0)for(const [cd,w] of kids){const cp=it.p*w/totAll;if(cp>=minp)pushQ({key:it.key+cd,p:cp,pos:0});}}
        // nước có sẵn trong sách mà là nước dương được duyệt riêng ở danh sách ban đầu
      }catch(err){console.error('lỗi vị trí',it.key,err.message);}
      finally{pending.delete(it.key);}
      if(Date.now()-lastDump>60000){lastDump=Date.now();dump();console.log(`[${new Date().toISOString().slice(11,19)}] phân tích ${nAn}  thêm ${nAdd}  hàng đợi ${Q.length}`);}
    }
  }
  await Promise.all(engs.map(worker));
  engs.forEach(e=>e.quit());dump();
  console.log(`xong shard ${SH}: phân tích ${nAn}, đã thêm ${nAdd} nước, bỏ vị trí đã phân thắng bại ${nSkipDecided}, còn hàng đợi ${Q.length}`);
  console.log('đã phân tích theo ply:',JSON.stringify(served.map((v,k)=>[k,v]).filter(x=>x[1]).reduce((o,x)=>(o[x[0]]=x[1],o),{})));
  setTimeout(()=>process.exit(0),800);
}

function cmdMerge(){
  const b=loadBook(A.book),f=b.fast;
  const files=[];const pat=A.adds;const dir=path.dirname(pat),re=new RegExp('^'+path.basename(pat).replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*')+'$');
  for(const n of fs.readdirSync(dir))if(re.test(n))files.push(path.join(dir,n));
  files.sort();let adds=[];for(const fn of files){adds=adds.concat(JSON.parse(fs.readFileSync(fn,'utf8')).adds);}
  console.log('file adds:',files.length,' tổng nước đề xuất:',adds.length);
  adds.sort((x,y)=>x.k.length-y.k.length);
  const n0=f.nodes(),m0=f.moves();let ok=0,dup=0,bad=0;
  for(const a of adds){
    if(a.k.length/3>=MAXPLY){bad++;continue;}
    // kiểm tra hợp lệ bằng cách chơi lại
    const {bd,red}=boardAt(a.k);const d=CT.decodeCode(a.c);
    if(!CT.legalMoves(bd,red).some(m=>m[0]===d[0]&&m[1]===d[1]&&m[2]===d[2]&&m[3]===d[3])){bad++;continue;}
    if(f.ensure(a.k)<0){bad++;continue;}
    const mk=CT.mirrorKey(a.k);if(mk!==a.k&&f.ensure(mk)<0){bad++;continue;}
    const cur=f.entries(a.k)||[];if(cur.some(x=>x[0]===a.c)){dup++;continue;}
    const r=f.addM(a.k,a.c,a.w);if(!r||!r.ok){bad++;continue;}ok++;}
  f.sortTouched();
  console.log(`đã thêm ${ok}, trùng/đã có ${dup}, bỏ (sai/ngoài giới hạn) ${bad}`);
  console.log('nodes',n0,'→',f.nodes(),' moves',m0,'→',f.moves(),' maxPly',f.maxPly());
  const P=CT.fastPartsJs(b);if(!P)throw new Error('xuất rỗng');
  fs.mkdirSync(A.out,{recursive:true});
  P.js.forEach((j,i)=>fs.writeFileSync(path.join(A.out,NAMES[i]),CT.toAsset(j,i===0?b.reg:{})));
  // kiểm tra: đọc lại các file vừa ghi
  const b2=loadBook(A.out);console.log('đọc lại: nodes',b2.fast.nodes(),'moves',b2.fast.moves(),'maxPly',b2.fast.maxPly());
  if(b2.fast.nodes()!==f.nodes()||b2.fast.moves()!==f.moves())throw new Error('Đọc lại không khớp!');
  const sym=b2.fast.symAll();console.log('kiểm tra đối xứng gương: số nút lệch =',sym);if(sym>0)throw new Error('Lệch đối xứng gương!');
  const lc=b2.fast.legalCheck(false);console.log('kiểm tra nước đi hợp lệ: số nước sai luật =',lc.bad,' (đã duyệt',lc.nodes,'vị trí)');if(lc.bad>0)throw new Error('Có nước sai luật: '+JSON.stringify(lc.ex));
  console.log('OK. 4 file mới ở',A.out);
}
(async()=>{
  if(A._==='stats')cmdStats();else if(A._==='shard')await cmdShard();else if(A._==='merge')cmdMerge();
  else console.log(fs.readFileSync(__filename,'utf8').split('*/')[0]);
})().catch(e=>{console.error(e);process.exit(1);});
