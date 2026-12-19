// Bọc engine UCI (Pikafish). Toạ độ: cột a..i = col 0..8, hạng = 9 - row.
const {spawn}=require('child_process');
const FILES='abcdefghi';
function mvToUci(m){return FILES[m[1]]+(9-m[0])+FILES[m[3]]+(9-m[2]);}
function uciToMv(s){return [9-(+s[1]),FILES.indexOf(s[0]),9-(+s[3]),FILES.indexOf(s[2])];}
class Uci{
  constructor(cmd,args,opts){this.p=spawn(cmd,args||[],{stdio:['pipe','pipe','inherit']});this.buf='';this.waiters=[];this.lines=[];
    this.p.stdout.on('data',d=>{this.buf+=d;let i;while((i=this.buf.indexOf('\n'))>=0){const l=this.buf.slice(0,i).trim();this.buf=this.buf.slice(i+1);if(l)this._line(l);}});
    this.p.on('exit',()=>{this.dead=true;this._line('__exit__');});this.opts=opts||{};}
  _line(l){this.lines.push(l);this._flush();}
  _flush(){while(this.waiters.length&&this.lines.length){const w=this.waiters[0];const l=this.lines.shift();if(w.fn(l)){this.waiters.shift();w.res();}}}
  send(s){if(!this.dead)this.p.stdin.write(s+'\n');}
  until(fn){return new Promise(res=>{this.waiters.push({fn,res});this._flush();});}
  async init(options){this.send('uci');await this.until(l=>l==='uciok'||l==='__exit__');
    for(const k in options)this.send('setoption name '+k+' value '+options[k]);
    this.send('isready');await this.until(l=>l==='readyok'||l==='__exit__');}
  // trả về [{mv:[sr,sc,nr,nc],cp,depth}] theo multipv 1..n
  async analyse(movesUci,depth,movetime){
    this.send('position startpos'+(movesUci.length?' moves '+movesUci.join(' '):''));
    this.send(movetime?'go movetime '+movetime:'go depth '+depth);
    const best={};
    await this.until(l=>{
      if(l.startsWith('info ')&&l.includes(' pv ')&&l.includes(' score ')){
        const t=l.split(/\s+/);const g=n=>{const i=t.indexOf(n);return i<0?null:t[i+1];};
        const mpv=+(g('multipv')||1);const si=t.indexOf('score');let cp;
        if(t[si+1]==='cp')cp=+t[si+2];else if(t[si+1]==='mate'){const m=+t[si+2];cp=(m>0?1:-1)*(10000-Math.abs(m));}else return false;
        if(t[si+3]==='lowerbound'||t[si+3]==='upperbound')return false;
        best[mpv]={mv:uciToMv(t[t.indexOf('pv')+1]),cp,depth:+(g('depth')||0)};
      }
      return l.startsWith('bestmove')||l==='__exit__';});
    return Object.keys(best).map(Number).sort((a,b)=>a-b).map(k=>best[k]);
  }
  quit(){try{this.send('quit');}catch(e){} setTimeout(()=>{try{this.p.kill();}catch(e){}},500);}
}
module.exports={Uci,mvToUci,uciToMv};
