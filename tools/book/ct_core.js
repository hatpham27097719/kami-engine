var CT=(function(){
var B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function code(sr,sc,nr,nc){var n=(sr*9+sc)*90+(nr*9+nc);return B64[(n>>12)&63]+B64[(n>>6)&63]+B64[n&63];}
function newBoard(){var r=['rnbakabnr','         ',' c     c ','p p p p p','         ','         ','P P P P P',' C     C ','         ','RNBAKABNR'];return r.map(function(s){return s.split('');});}
function isRed(ch){return ch>='A'&&ch<='Z';}
function inb(r,c){return r>=0&&r<10&&c>=0&&c<9;}
var KN=[[2,1,1,0],[2,-1,1,0],[-2,1,-1,0],[-2,-1,-1,0],[1,2,0,1],[-1,2,0,1],[1,-2,0,-1],[-1,-2,0,-1]];
function pseudo(bd,r,c){
var ch=bd[r][c],red=isRed(ch),t=ch.toUpperCase(),out=[],i,d,nr,nc,p;
function add(a,b){var q=bd[a][b];if(q===' '||isRed(q)!==red)out.push([a,b]);}
if(t==='R'){var D=[[1,0],[-1,0],[0,1],[0,-1]];for(d=0;d<4;d++){nr=r+D[d][0];nc=c+D[d][1];while(inb(nr,nc)){p=bd[nr][nc];if(p===' ')out.push([nr,nc]);else{if(isRed(p)!==red)out.push([nr,nc]);break;}nr+=D[d][0];nc+=D[d][1];}}}
else if(t==='C'){var D2=[[1,0],[-1,0],[0,1],[0,-1]];for(d=0;d<4;d++){nr=r+D2[d][0];nc=c+D2[d][1];var j=false;while(inb(nr,nc)){p=bd[nr][nc];if(!j){if(p===' ')out.push([nr,nc]);else j=true;}else if(p!==' '){if(isRed(p)!==red)out.push([nr,nc]);break;}nr+=D2[d][0];nc+=D2[d][1];}}}
else if(t==='N'){for(i=0;i<8;i++){var q=KN[i];nr=r+q[0];nc=c+q[1];if(!inb(nr,nc))continue;if(bd[r+q[2]][c+q[3]]!==' ')continue;add(nr,nc);}}
else if(t==='B'){var E=[[2,2],[2,-2],[-2,2],[-2,-2]];for(i=0;i<4;i++){nr=r+E[i][0];nc=c+E[i][1];if(!inb(nr,nc))continue;if(red?nr<5:nr>4)continue;if(bd[r+E[i][0]/2][c+E[i][1]/2]!==' ')continue;add(nr,nc);}}
else if(t==='A'){var A=[[1,1],[1,-1],[-1,1],[-1,-1]];for(i=0;i<4;i++){nr=r+A[i][0];nc=c+A[i][1];if(!inb(nr,nc)||nc<3||nc>5)continue;if(red?nr<7:nr>2)continue;add(nr,nc);}}
else if(t==='K'){var K=[[1,0],[-1,0],[0,1],[0,-1]];for(i=0;i<4;i++){nr=r+K[i][0];nc=c+K[i][1];if(!inb(nr,nc)||nc<3||nc>5)continue;if(red?nr<7:nr>2)continue;add(nr,nc);}}
else if(t==='P'){var f=red?-1:1;nr=r+f;if(inb(nr,c))add(nr,c);if(red?r<=4:r>=5){if(inb(r,c-1))add(r,c-1);if(inb(r,c+1))add(r,c+1);}}
return out;}
function inCheck(bd,red){
var kr=-1,kc=-1,r,c;
for(r=0;r<10;r++)for(c=0;c<9;c++)if(bd[r][c]===(red?'K':'k')){kr=r;kc=c;}
if(kr<0)return true;
var eR=red?'r':'R',eC=red?'c':'C',eN=red?'n':'N',eP=red?'p':'P',eK=red?'k':'K';
var D=[[1,0],[-1,0],[0,1],[0,-1]],d,nr,nc,p,scr;
for(d=0;d<4;d++){nr=kr+D[d][0];nc=kc+D[d][1];scr=false;while(inb(nr,nc)){p=bd[nr][nc];if(p!==' '){if(!scr){if(p===eR||(D[d][1]===0&&p===eK))return true;scr=true;}else{if(p===eC)return true;break;}}nr+=D[d][0];nc+=D[d][1];}}
for(var i=0;i<8;i++){var a=KN[i][0],b=KN[i][1],hr=kr+a,hc=kc+b;if(!inb(hr,hc)||bd[hr][hc]!==eN)continue;var tall=(a===2||a===-2),lr=tall?hr-a/2:hr,lc=tall?hc:hc-b/2;if(bd[lr][lc]===' ')return true;}
var pr=red?kr-1:kr+1;if(inb(pr,kc)&&bd[pr][kc]===eP)return true;
if(kc>0&&bd[kr][kc-1]===eP)return true;if(kc<8&&bd[kr][kc+1]===eP)return true;
return false;}
function applyMove(bd,m){var cp=bd[m[2]][m[3]];bd[m[2]][m[3]]=bd[m[0]][m[1]];bd[m[0]][m[1]]=' ';return cp;}
function legalMoves(bd,red){
var out=[],r,c;
for(r=0;r<10;r++)for(c=0;c<9;c++){var ch=bd[r][c];if(ch===' '||isRed(ch)!==red)continue;
var ps=pseudo(bd,r,c);
for(var i=0;i<ps.length;i++){var m=[r,c,ps[i][0],ps[i][1]],cp=applyMove(bd,m);var bad=inCheck(bd,red);bd[m[0]][m[1]]=bd[m[2]][m[3]];bd[m[2]][m[3]]=cp;if(!bad)out.push(m);}}
return out;}
/* file number counted from the mover's right: red col 8 -> 1, black col 0 -> 1 */
function fileOf(red,c){return red?9-c:c+1;}
var PN={R:'Xe',N:'M\u00e3',B:'T\u01b0\u1ee3ng',A:'S\u0129',K:'T\u01b0\u1edbng',C:'Ph\u00e1o',P:'T\u1ed1t'};
function sameTypeOnFile(bd,ch,c){var rows=[];for(var r=0;r<10;r++)if(bd[r][c]===ch)rows.push(r);return rows;}
function fmtMove(bd,m){
var ch=bd[m[0]][m[1]],red=isRed(ch),t=ch.toUpperCase(),dr=m[2]-m[0],fw=red?-1:1,verb,arg;
if(dr===0){verb='b\u00ecnh';arg=fileOf(red,m[3]);}
else{verb=(dr*fw>0)?'ti\u1ebfn':'tho\u00e1i';arg=(t==='N'||t==='B'||t==='A')?fileOf(red,m[3]):Math.abs(dr);}
var rows=sameTypeOnFile(bd,ch,m[1]),head;
if(rows.length>=2){rows.sort(function(a,b){return red?a-b:b-a;});var idx=rows.indexOf(m[0]);var lab=idx===0?'tr\u01b0\u1edbc':(idx===rows.length-1?'sau':'gi\u1eefa');head=PN[t]+' '+lab+' '+fileOf(red,m[1]);}
else head=PN[t]+' '+fileOf(red,m[1]);
return head+' '+verb+' '+arg;}
/* ---------------- parsing Vietnamese notation ---------------- */
var PIECE_RE=/^(xe|xa|m\u00e3|ma|ph\u00e1o|phao|t\u1ed1t|tot|ch\u1ed1t|chot|s\u0129|s\u1ef9|si|sy|t\u01b0\u1ee3ng|t\u01b0\u01a1ng|tuong|t\u01b0\u1edbng)$/;
function pieceSet(tok){
if(tok==='xe'||tok==='xa')return ['R'];
if(tok==='m\u00e3'||tok==='ma')return ['N'];
if(tok==='ph\u00e1o'||tok==='phao')return ['C'];
if(tok==='t\u1ed1t'||tok==='tot'||tok==='ch\u1ed1t'||tok==='chot')return ['P'];
if(tok==='s\u0129'||tok==='s\u1ef9'||tok==='si'||tok==='sy')return ['A'];
if(tok==='t\u01b0\u1ee3ng')return ['B'];
if(tok==='t\u01b0\u1edbng')return ['K'];
return ['K','B'];}
function verbOf(tok){
if(/^(ti\u1ebfn|tien|t\u1edbi|toi)$/.test(tok))return 'f';
if(/^(tho\u00e1i|thoai|lui)$/.test(tok))return 'b';
if(/^(b\u00ecnh|binh|ngang)$/.test(tok))return 'h';
return null;}
function prefixOf(tok){
if(/^(tr\u01b0\u1edbc|truoc)$/.test(tok))return 'F';
if(/^(sau)$/.test(tok))return 'L';
if(/^(gi\u1eefa|giua)$/.test(tok))return 'M';
return null;}
function numOf(tok){if(/^[1-9]$/.test(tok))return +tok;if(/^[lI|!i]$/.test(tok))return 1;return 0;}
function tokenize(text){
var s=text.normalize('NFC').replace(/[\u00b7\u2022.,;:()\[\]{}\u2014\u2013\-_*]/g,' ').replace(/([^\s\d])(\d)/g,'$1 $2').replace(/(\d)([^\s\d])/g,'$1 $2');
var raw=s.split(/\s+/).filter(Boolean),out=[];
for(var i=0;i<raw.length;i++){var w=raw[i];out.push(/^[lI|!]$/.test(w)?w:w.toLowerCase());}
return out;}
/* returns list of {text, pieces, prefix, file, verb, arg} ; skips junk such as move numbers */
function parseMovesVn(text){
var tk=tokenize(text),res=[],i=0;
while(i<tk.length){
var t=tk[i];
if(!PIECE_RE.test(t)){i++;continue;}
var j=i+1,prefix=null,file=0;
var pf=j<tk.length?prefixOf(tk[j]):null;
if(pf){prefix=pf;j++;}
var f=j<tk.length?numOf(tk[j]):0;
if(f){file=f;j++;}
var v=j<tk.length?verbOf(tk[j]):null;
if(!v||(!file&&!prefix)){i++;continue;}
j++;
var a=j<tk.length?numOf(tk[j]):0;
if(!a){i++;continue;}
j++;
res.push({text:tk.slice(i,j).join(' '),pieces:pieceSet(t),prefix:prefix,file:file,verb:v,arg:a});
i=j;}
return res;}
var COMPACT=/^(Tg|X|M|P|C|B|T|S)([tsgTSG])?([1-9])?([.\-\/\\])([1-9])(\+)?$/;
function compactMove(tok){
var m=COMPACT.exec(tok);if(!m)return null;
var pc=m[1],pre=m[2]||'',file=m[3]?+m[3]:0;
if(pc==='Tg'&&pre)return null;
var pieces={X:['R'],M:['N'],P:['C'],C:['P'],B:['P'],T:['B'],S:['A'],Tg:['K']}[pc];
var prefix=pre?{t:'F',s:'L',g:'M'}[pre.toLowerCase()]:null;
if(!file&&!prefix)return null;
var verb=m[4]==='.'?'f':(m[4]==='-'?'h':'b');
return {text:tok,pieces:pieces,prefix:prefix,file:file,verb:verb,arg:+m[5],check:!!m[6]};}
/* ---- cot a-i + hang 1-10: Pc5 Nhg8 Cgxc7 Rab10 ; R Xe, N Ma, B Tuong, A Si, K Tuong, C Phao, P Tot ; chu sau quan = cot xuat phat (hoac hang), x = an quan ; cot a trai Do, hang 1 = hang cuoi cua Do, hang 10 = hang cuoi cua Den ---- */
var ALG=/^(?:\d+\.+)?([RNBACPK])([a-i]|10|[1-9])?([x\u00d7:\-])?([a-i])(10|[1-9])(\+)?[#!?]*$/;
function algMove(tok){
var m=ALG.exec(tok);if(!m)return null;
var dis=m[2]||null,ff=null,fr=null;
if(dis){if(/^[a-i]$/.test(dis))ff=dis.charCodeAt(0)-97;else fr=10-(+dis);}
return {text:tok.replace(/^\d+\.+/,''),alg:true,pieces:[m[1]],ffile:ff,frow:fr,cap:(m[3]==='x'||m[3]==='\u00d7'||m[3]===':'),tr:10-(+m[5]),tc:m[4].charCodeAt(0)-97,check:!!m[6]};}
/* toa do: H2-E2 (cot A-I trai->phai theo Do, hang 0 = hang cuoi cua Do, hang 9 = hang cuoi cua Den) */
var COORD=/^(?:\d+\.+)?([A-Ia-i])([0-9])[-\u2013\u2014x\u00d7:]?([A-Ia-i])([0-9])(\+)?$/;
function coordMove(tok){
var m=COORD.exec(tok);if(!m)return null;
var fc=m[1].toUpperCase().charCodeAt(0)-65,tc=m[3].toUpperCase().charCodeAt(0)-65,fr=9-(+m[2]),tr=9-(+m[4]);
if(fr===tr&&fc===tc)return null;
return {text:m[1].toUpperCase()+m[2]+'-'+m[3].toUpperCase()+m[4],coord:true,fr:fr,fc:fc,tr:tr,tc:tc,check:!!m[5]};}
/* ---- clubxiangqi.com / WXF notation: C2.5 h2+3 R+.2 ; UPPER=Do, lower=Den ; . binh, + tien, - thoai ; +/- truoc/sau ---- */
var SITE_DETECT=/(?:^|\s)(?:\d+\.+\s*)?[RHEAKrheak][1-9+\-][.+\-][1-9](?=\s|$)/;
var SITE_A=/^([RHCPEABKrhcpeabk])([1-9])([.+\-])([1-9])$/,SITE_B=/^([RHCPEABKrhcpeabk])([+\-])([.+\-])([1-9])$/,SITE_C=/^([Pp])([+\-.])([1-9])([.+\-])([1-9])$/;
var SITE_PC={R:['R'],H:['N'],C:['C'],P:['P'],E:['B'],B:['B'],A:['A'],K:['K']};
function siteMove(tok){
var m=SITE_A.exec(tok),pc,pre=null,file=0,vb,ar;
if(m){pc=m[1];file=+m[2];vb=m[3];ar=+m[4];}
else if((m=SITE_B.exec(tok))){pc=m[1];pre=m[2]==='+'?'F':'L';vb=m[3];ar=+m[4];}
else if((m=SITE_C.exec(tok))){pc=m[1];pre=m[2]==='+'?'F':(m[2]==='-'?'L':'M');file=+m[3];vb=m[4];ar=+m[5];}
else return null;
return {text:tok,pieces:SITE_PC[pc.toUpperCase()],prefix:pre,file:file,verb:vb==='.'?'h':(vb==='+'?'f':'b'),arg:ar};}
function parseSite(text){
var raw=text.replace(/\r/g,'').split(/\s+/).filter(Boolean),res=[];
for(var i=0;i<raw.length;i++){var t=raw[i].replace(/^\d+\.+(?=[A-Za-z])/,'');if(/^\d+\.+$/.test(t))continue;var sm=siteMove(t);if(sm)res.push(sm);}
return res;}

/* ---- tieng Trung: \u70ae\u4e8c\u5e73\u4e94 \u99ac\uff12\u9032\uff13 \u524d\u70ae\u5e73\u56db \u5f8c\u99ac\u9000\u56db (so Han, so toan chieu hoac 1-9) ---- */
var CN_PC={'\u8eca':'R','\u8f66':'R','\u4fe5':'R','\u99ac':'N','\u9a6c':'N','\u508c':'N','\u8c61':'B','\u76f8':'B','\u58eb':'A','\u4ed5':'A','\u5c07':'K','\u5c06':'K','\u5e25':'K','\u5e05':'K','\u70ae':'C','\u7832':'C','\u5305':'C','\u5352':'P','\u5175':'P'};
var CN_NUM={'\u4e00':1,'\u4e8c':2,'\u4e09':3,'\u56db':4,'\u4e94':5,'\u516d':6,'\u4e03':7,'\u516b':8,'\u4e5d':9,'\uff11':1,'\uff12':2,'\uff13':3,'\uff14':4,'\uff15':5,'\uff16':6,'\uff17':7,'\uff18':8,'\uff19':9};
var CN_RE=/(\u524d|\u5f8c|\u540e|\u4e2d|\u4e8c|\u4e09|\u56db|\u4e94)?([\u8eca\u8f66\u4fe5\u99ac\u9a6c\u508c\u8c61\u76f8\u58eb\u4ed5\u5c07\u5c06\u5e25\u5e05\u70ae\u7832\u5305\u5352\u5175])([\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\uff11-\uff191-9])?(\u9032|\u8fdb|\u9000|\u5e73)([\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\uff11-\uff191-9])/g;
function cnNum(c){return CN_NUM[c]||(/^[1-9]$/.test(c)?+c:0);}
function parseChinese(text){
var res=[],m;CN_RE.lastIndex=0;
while((m=CN_RE.exec(text))){
var ord=m[1]&&cnNum(m[1])?cnNum(m[1]):0,pre=m[1]&&!ord?{'\u524d':'F','\u5f8c':'L','\u540e':'L','\u4e2d':'M'}[m[1]]:null,file=m[3]?cnNum(m[3]):0,arg=cnNum(m[5]);
if(ord){if(file||CN_PC[m[2]]!=='P')continue;res.push({text:m[0],ordPos:ord,pieces:['P'],prefix:null,file:0,verb:m[4]==='\u5e73'?'h':(m[4]==='\u9000'?'b':'f'),arg:arg});continue;}
if(!arg)continue;
if(pre&&file)continue;
if(!pre&&!file)continue;
res.push({text:m[0],ordAlt:(CN_PC[m[2]]==='P'&&file>=2&&file<=5&&!pre)?file:0,pieces:[CN_PC[m[2]]],prefix:pre,file:file,verb:m[4]==='\u5e73'?'h':(m[4]==='\u9000'?'b':'f'),arg:arg});}
return res;}
function parseMoves(text){
if(/[\u4e00-\u9fff]/.test(text))return parseChinese(text);
if(SITE_DETECT.test(text))return parseSite(text);
var raw=text.replace(/\r/g,'').split(/\s+/).filter(Boolean),res=[],buf=[],i;
function flush(){if(buf.length){var seg=buf.join(' ');buf=[];var p=parseMovesVn(seg);for(var k=0;k<p.length;k++)res.push(p[k]);}}
for(i=0;i<raw.length;i++){var t=raw[i].replace(/^[(\[]+/,'').replace(/[,;:)\]]+$/,'');var cm=compactMove(t)||coordMove(t)||algMove(t);if(cm){flush();res.push(cm);}else buf.push(raw[i]);}
flush();return res;}
function resolve(bd,red,pm){
var legal=legalMoves(bd,red),fw=red?-1:1,cand=[];
if(pm.coord){
for(var q=0;q<legal.length;q++){var L=legal[q];if(L[0]===pm.fr&&L[1]===pm.fc&&L[2]===pm.tr&&L[3]===pm.tc)return {mv:L};}
var pc=bd[pm.fr][pm.fc],why=pc===' '?'ô xuất phát không có quân':(isRed(pc)!==red?'quân của bên kia, chưa đến lượt':'sai luật đi hoặc để Tướng bị chiếu');
return {err:'Nước '+pm.text+' không hợp lệ ('+why+')'};}
if(pm.alg){
var ac=[];
for(var z=0;z<legal.length;z++){var Lz=legal[z],cz=bd[Lz[0]][Lz[1]];
if(pm.pieces.indexOf(cz.toUpperCase())<0)continue;
if(Lz[2]!==pm.tr||Lz[3]!==pm.tc)continue;
if(pm.ffile!==null&&Lz[1]!==pm.ffile)continue;
if(pm.frow!==null&&Lz[0]!==pm.frow)continue;
if(pm.cap&&bd[Lz[2]][Lz[3]]===' ')continue;
ac.push(Lz);}
/* ky hieu bo cot xuat phat khi quan di thang theo cot (Rh6 = xe cot h di doc len/xuong h6): neu con nhieu nuoc thi uu tien nuoc di doc */
if(ac.length>1&&pm.ffile===null&&pm.frow===null){var av=ac.filter(function(q){return q[1]===pm.tc;});if(av.length===1)ac=av;}
if(ac.length===1)return {mv:ac[0]};
if(!ac.length)return {err:'Không có nước đi hợp lệ khớp với: '+pm.text};
return {err:'Nước mơ hồ (cần thêm cột hoặc hàng xuất phát): '+pm.text,alts:ac};}
for(var i=0;i<legal.length;i++){
var m=legal[i],ch=bd[m[0]][m[1]],t=ch.toUpperCase();
if(pm.ordPos)continue;
if(pm.pieces.indexOf(t)<0)continue;
var dr=m[2]-m[0],dc=m[3]-m[1];
if(pm.verb==='h'){if(dr!==0)continue;if(fileOf(red,m[3])!==pm.arg)continue;}
else{
if(dr===0)continue;
if(pm.verb==='f'&&dr*fw<0)continue;if(pm.verb==='b'&&dr*fw>0)continue;
if(t==='N'||t==='B'||t==='A'){if(fileOf(red,m[3])!==pm.arg)continue;}
else{if(Math.abs(dr)!==pm.arg)continue;if(dc!==0)continue;}}
if(pm.file&&fileOf(red,m[1])!==pm.file)continue;
if(pm.prefix){var rows=sameTypeOnFile(bd,ch,m[1]);if(rows.length<2)continue;rows.sort(function(a,b){return red?a-b:b-a;});var idx=rows.indexOf(m[0]);var lab=idx===0?'F':(idx===rows.length-1?'L':'M');if(lab!==pm.prefix)continue;}
else{var rows2=sameTypeOnFile(bd,ch,m[1]);
/* two identical pieces on the file that could both make the same move: ambiguous without tr/sau */
}
cand.push(m);}
if(cand.length===1)return {mv:cand[0]};
if(cand.length===0&&(pm.ordAlt||pm.ordPos)){var ordN=pm.ordAlt||pm.ordPos;
/* tot thu 2/3/4 trong cot co tu 3 tot tro len (二兵進一): thu tu tu truoc ra sau */
for(var oi=0;oi<legal.length;oi++){var om=legal[oi],oc=bd[om[0]][om[1]];
if(oc.toUpperCase()!=='P')continue;
var odr=om[2]-om[0];
if(pm.verb==='h'){if(odr!==0||fileOf(red,om[3])!==pm.arg)continue;}
else{if(odr===0||(pm.verb==='f'&&odr*fw<0)||(pm.verb==='b'&&odr*fw>0)||Math.abs(odr)!==pm.arg||om[3]!==om[1])continue;}
var orows=sameTypeOnFile(bd,oc,om[1]);if(orows.length<3)continue;
orows.sort(function(x,y){return red?x-y:y-x;});
if(orows.indexOf(om[0])+1!==ordN)continue;
cand.push(om);}
if(cand.length===1)return {mv:cand[0]};}
if(cand.length===0)return {err:'Không có nước đi hợp lệ khớp với: '+pm.text};
/* several candidates: ambiguous only if they come from different squares */
return {err:'Nước mơ hồ (cần thêm trước/sau): '+pm.text};}
/* plays a game from the start; returns {moves:[{text,vn,code,mv}], error:{ply,msg}|null} */
/* plays a game from the start; returns {moves:[{text,vn,code,mv,nm}], error:{ply,msg}|null, parsed}.
 A move that is ambiguous in the notation (several legal candidates, e.g. two bishops on one file) is resolved by looking
 ahead: every candidate is tried and kept only if the rest of the game stays legal. If exactly one candidate survives it is
 used; if several survive (the later moves do not tell them apart) or none, the game stops there with an "ambiguous" error. */
function playGame(text,firstRed){
var pms=parseMoves(text),rot=(firstRed===false),budget=4000;
function mk(pm,bd,m){var vn=fmtMove(bd,m),nm=rot?[9-m[0],8-m[1],9-m[2],8-m[3]]:m;return {text:pm.text,vn:vn,code:code(nm[0],nm[1],nm[2],nm[3]),mv:m,nm:nm};}
function chkErr(i,pm){return {ply:i+1,msg:'Có dấu + (chiếu) nhưng nước này không chiếu: '+pm.text+' (có thể đọc sai nước)'};}
function run(i,bd,red,out){
for(;i<pms.length;i++){
var r=resolve(bd,red,pms[i]);
if(r.err){
if(r.alts&&r.alts.length>1&&budget>0){
var ok=[],a;
for(a=0;a<r.alts.length&&budget>0;a++){budget--;
var m2=r.alts[a],b2=bd.map(function(x){return x.slice();}),o2=out.concat([mk(pms[i],bd,m2)]);
applyMove(b2,m2);
if(pms[i].check&&!inCheck(b2,!red))continue;
var res=run(i+1,b2,!red,o2);
if(!res.error||res.error.amb)ok.push(res);}
if(a<r.alts.length)return {moves:out,error:{amb:true,ply:i+1,msg:r.err+' (quá nhiều khả năng cần thử, dừng để tránh đoán sai)'}};
if(ok.length===1)return ok[0];
return {moves:out,error:{amb:true,ply:i+1,msg:r.err+(ok.length>1?' (các nước sau không giúp phân biệt: '+ok.length+' cách đi đều hợp lệ)':'')}};}
return {moves:out,error:{amb:!!(r.alts&&r.alts.length>1),ply:i+1,msg:r.err}};}
var m=r.mv;out.push(mk(pms[i],bd,m));applyMove(bd,m);
if(pms[i].check&&!inCheck(bd,!red)){out.pop();return {moves:out,error:chkErr(i,pms[i])};}
red=!red;}
return {moves:out,error:null};}
var R=run(0,newBoard(),firstRed!==false,[]);
return {moves:R.moves,error:R.error,parsed:pms.length};}
function mirrorMoves(moves){
return moves.map(function(x){var n=x.nm,q=[n[0],8-n[1],n[2],8-n[3]];return {code:code(q[0],q[1],q[2],q[3]),nm:q,mv:q,text:x.text,vn:x.vn};});}
var DCM={},MCM={};/* nhớ kết quả: chỉ có khoảng 2000 nước khác nhau nhưng được gọi hàng triệu lần */
function decodeCode(cd){var r=DCM[cd];if(r!==undefined)return r;var n=(B64.indexOf(cd[0])<<12)|(B64.indexOf(cd[1])<<6)|B64.indexOf(cd[2]),s=Math.floor(n/90),d=n%90;r=[Math.floor(s/9),s%9,Math.floor(d/9),d%9];DCM[cd]=r;return r;}
function mirrorCode(cd){var r=MCM[cd];if(r!==undefined)return r;var m=decodeCode(cd);r=code(m[0],8-m[1],m[2],8-m[3]);MCM[cd]=r;return r;}
var BIX=[];(function(){for(var q=0;q<64;q++)BIX[B64.charCodeAt(q)]=q;})();
function mirrorKey(k){var o='',L=k.length,i,n,sq,t,m;for(i=0;i<L;i+=3){n=(BIX[k.charCodeAt(i)]<<12)|(BIX[k.charCodeAt(i+1)]<<6)|BIX[k.charCodeAt(i+2)];sq=(n/90)|0;t=n-sq*90;m=(((sq/9)|0)*9+8-sq%9)*90+((t/9)|0)*9+8-t%9;o+=B64[(m>>12)&63]+B64[(m>>6)&63]+B64[m&63];}return o;}
function pathExists(book,moves,maxPly){
var key='',n=Math.min(moves.length,maxPly);
for(var i=0;i<n;i++){var e=book.map[key],f=false;if(e)for(var j=0;j<e.length;j++)if(e[j][0]===moves[i].code){f=true;break;}if(!f)return false;key+=moves[i].code;}
return n>0;}
function fnv(s,seed){var h=seed>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
function seqId(codes){var s=codes.join(''),a=fnv(s,2166136261).toString(36),b=(fnv(s,305419896)%1296).toString(36);while(a.length<7)a='0'+a;while(b.length<2)b='0'+b;return a+b;}
function gameId(moves){
var a=moves.map(function(x){return x.code;}),b=a.map(mirrorCode),ia=seqId(a),ib=seqId(b);
return ia<ib?ia:ib;}
function sameSeq(a,b){if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(a[i].code!==b[i].code)return false;return true;}
/* checks symmetry of touched positions: mirror key must exist with identical weights */
function symmetryBad(book){
var bad=0,k;
for(k in (book.touched||{})){var mk=mirrorKey(k),e=book.map[k],me=book.map[mk];
if(!me||me.length!==e.length){bad++;continue;}
for(var i=0;i<e.length;i++){var mc=mirrorCode(e[i][0]),f=null;for(var j=0;j<me.length;j++)if(me[j][0]===mc){f=me[j];break;}if(!f||f[1]!==e[i][1]){bad++;break;}}}
return bad;}
function detectFirst(text){
var t=text.normalize('NFC').toLowerCase(),re=/(\u0111\u1ecf|do|\u0111en|den)\s+(\u0111i|di)\s+(tr\u01b0\u1edbc|truoc)/g,m,last=null;
while((m=re.exec(t)))last=(m[1]==='\u0111\u1ecf'||m[1]==='do')?true:false;
return last;}
/* ---------------- ct_book1.java reading / writing ---------------- */
function javaStrings(src){
var out='',i=0,n=src.length;
while(i<n){var c=src[i];
if(c==='/'&&src[i+1]==='/'){while(i<n&&src[i]!=='\n')i++;continue;}
if(c==='/'&&src[i+1]==='*'){var e=src.indexOf('*/',i+2);i=e<0?n:e+2;continue;}
if(c==='"'){i++;var buf='';while(i<n&&src[i]!=='"'){if(src[i]==='\\'){var d=src[i+1];if(d==='n'){buf+='\n';i+=2;}else if(d==='t'){buf+='\t';i+=2;}else if(d==='r'){buf+='\r';i+=2;}else if(d==='u'){buf+=String.fromCharCode(parseInt(src.substr(i+2,4),16));i+=6;}else{buf+=d;i+=2;}}else buf+=src[i++];}i++;out+=buf;continue;}
i++;}
return out;}
function parseCompact(D,ver){
var keys=[],map={},p=0,L=D.length,q=0;
var T4=null,IX=null,N4=0,V4=0,NS4=0;
if(ver===4){T4=getTbl().T;IX={};for(var ii=0;ii<S4.length;ii++)IX[S4.charAt(ii)]=ii;N4=S4.length;V4=N4*N4;NS4=T4.length*3;}
function G4(){var v=IX[D.charAt(p)]*N4+IX[D.charAt(p+1)];p+=2;return v;}
function nd4(k){var a=[],c,v,w,z,lf,n;keys.push(k);map[k]=a;
for(;;){if(q>0){q--;break;}if(p>=L)break;v=G4();if(v>=NS4){q=v-NS4+1;continue;}
n=T4[(v/3)|0];c=B64.charAt((n>>12)&63)+B64.charAt((n>>6)&63)+B64.charAt(n&63);
if(v%3===0){w=3;lf=0;}else if(v%3===1){w=-1;lf=0;}else{z=G4();if(z===V4-1)z=G4()*V4+G4();lf=z%2;z=(z-lf)/2;w=(z%2)?-(z+1)/2:z/2;}
a.push([c,w]);if(!lf)nd4(k+c);}}
function nd(k){var a=[],c,e;keys.push(k);map[k]=a;
while(p<L&&D[p]!==')'){c=D.substr(p,3);p+=3;e=p;if(D[e]==='-')e++;while(e<L&&D.charCodeAt(e)>47&&D.charCodeAt(e)<58)e++;var ws=D.slice(p,e);if(ws==='')ws='3';else if(ws==='-')ws='-1';a.push([c,+ws]);p=e;if(D[p]==='('){p++;nd(k+c);p++;}}}
function nd3(k){var a=[],c,e,v,w;keys.push(k);map[k]=a;
for(;;){if(q>0){q--;break;}if(p>=L)break;v=B64.indexOf(D.charAt(p));
if(v>3){q=RUN3.indexOf(D.charAt(p))+1;p++;continue;}
c=B64.charAt(v&1)+D.substr(p+1,2);p+=3;e=p;if(D.charAt(e)==='-')e++;while(e<L&&D.charCodeAt(e)>47&&D.charCodeAt(e)<58)e++;
w=D.slice(p,e);if(w==='')w='3';else if(w==='-')w='-1';a.push([c,+w]);p=e;if(v<2)nd3(k+c);}}
if(ver===4)nd4('');else if(ver===3)nd3('');else nd('');
var ks=keys.slice();
for(var i=0;i<ks.length;i++){var k=ks[i],m=mirrorKey(k);if(m!==k&&!(m in map)){map[m]=mirEnt(map[k]);keys.push(m);}}
return {keys:keys,map:map};}
function parseBook(javaText){
var js=/\bb\.append\("/.test(javaText)?javaStrings(javaText):javaText;
var sp=/BKD\[(\d+)\]='([^']*)'/g,sm,spp=[],spi=[];
while((sm=sp.exec(js))){var pn=+sm[1];if(pn>=1&&pn<=NPARTS){spp[pn-1]=sm[2];if(spi.indexOf(pn)<0)spi.push(pn);}}
if(spi.length){spi.sort(function(x,y){return x-y;});for(var pj=0;pj<NPARTS;pj++)if(spp[pj]===undefined)spp[pj]='';
var pb=parseParts(spp);pb.baseD=spp.slice();pb.split=true;pb.partsIn=spi;pb.partial=(spi.length<NPARTS);return pb;}
var cm=/var A='[^']*',(?:V=([234]),)?D='([^']*)'/.exec(js);
if(cm)return parseCompact(cm[2],cm[1]==='4'?4:(cm[1]==='3'?3:2));
var re=/"([A-Za-z0-9_-]*)":"([^"]*)"/g,m,keys=[],map={};
while((m=re.exec(js))){var k=m[1];if(!(k in map))keys.push(k);var ent=[],parts=m[2]?m[2].split(','):[];
for(var i=0;i<parts.length;i++){var p=parts[i].split(':');if(p.length===2&&p[0].length===3&&/^-?\d+$/.test(p[1]))ent.push([p[0],+p[1]]);}
map[k]=ent;}
return {keys:keys,map:map};}
function validKey(k){return k.length<=300&&/^(?:[A-Za-z0-9_-]{3})*$/.test(k);}
/* adds a game: plies [0,maxPly); returns {newPos,newMv,bumped} */
function addGame(book,moves,maxPly,gain,loss,winnerFirst,onlyNew){
var key='',st={newPos:0,newMv:0,raised:0,lowered:0,kept:0},n=Math.min(moves.length,maxPly);if(!book.touched)book.touched={};
for(var i=0;i<n;i++){
var cd=moves[i].code,win=((i%2===0)===winnerFirst),d=win?gain:-loss;
var ent=book.map[key],f=null;
if(ent)for(var j=0;j<ent.length;j++)if(ent[j][0]===cd){f=ent[j];break;}
if(!ent){ent=book.map[key]=[];book.keys.push(key);st.newPos++;}
if(f){if(onlyNew)st.kept++;else if(d!==0){f[1]+=d;book.touched[key]=1;if(d>0)st.raised++;else st.lowered++;}else st.kept++;}
else{ent.push([cd,d]);st.newMv++;book.touched[key]=1;}
key+=cd;}
return st;}
function detectResult(text){
var t=text.normalize('NFC').toLowerCase(),re=/(\u0111\u1ecf|do|\u0111en|den)\s+(th\u1eafng|thang)/g,m,last=null,at=-1;
while((m=re.exec(t))){last=(m[1]==='\u0111\u1ecf'||m[1]==='do')?'R':'B';at=m.index;}
var r2=/(?:^|\s)(1\/2-1\/2|1-0|0-1)(?=\s|$)/g;
while((m=r2.exec(t))){if(m.index>=at){last=m[1]==='1-0'?'F':(m[1]==='0-1'?'S':'D');at=m.index;}}
var r3=/(\u7d05|\u7ea2)\u65b9?(\u52dd|\u80dc)|(\u9ed1|\u9ed1)\u65b9?(\u52dd|\u80dc)|\u548c\u68cb|\u548c\u5c40/g;
while((m=r3.exec(text))){if(m.index>=at){last=m[0].charAt(0)==='\u548c'?'D':((m[1])?'R':'B');at=m.index;}}
return last;}
function sortEntries(book){
for(var k in (book.touched||{})){var e=book.map[k];e.sort(function(a,b){return b[1]-a[1];});}}
function mirEnt(e){return e.map(function(x){return [mirrorCode(x[0]),x[1]];});}
function sameEnt(a,b){if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(a[i][0]!==b[i][0]||a[i][1]!==b[i][1])return false;return true;}
/* subtree of c is the exact mirror image of the subtree of m */
function eqSub(map,c,m){
var ec=map[c],em=map[m];if(!ec||!em||!sameEnt(ec,mirEnt(em)))return false;
for(var i=0;i<ec.length;i++){var kc=c+ec[i][0],km=m+em[i][0];if(!map[kc]!==!map[km])return false;if(map[kc]&&!eqSub(map,kc,km))return false;}
return true;}
/* compact tree: move+weight, optional (children) right after; the mirror half is not stored */
var RUN3='EFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_';
function wtok(w,c){var f=c.charAt(0);if(f!=='A'&&f!=='B')throw new Error('code');return w===3?'':w===-1?'-':String(w);}
function compactEncode(book){
var map=book.map,kept={'':1},layer=[''],i,j;
if(!map[''])return null;
while(layer.length){
var cand=[],seen={};
for(i=0;i<layer.length;i++){var e=map[layer[i]];for(j=0;j<e.length;j++){var ck=layer[i]+e[j][0];if(map[ck]&&!seen[ck]){seen[ck]=1;cand.push(ck);}}}
cand.sort();
var next=[];
for(i=0;i<cand.length;i++){var c=cand[i],mk=mirrorKey(c);if(mk<c&&kept[mk]&&eqSub(map,c,mk))continue;kept[c]=1;next.push(c);}
layer=next;}
function emit(key){var e=map[key],o='';for(var i=0;i<e.length;i++){var c=e[i][0],ck=key+c,has=!!kept[ck],f=c.charAt(0);o+=(has?f:(f==='A'?'C':'D'))+c.substr(1)+wtok(e[i][1],c);if(has)o+=emit(ck)+'\u0001';}return o;}
return emit('').replace(/\u0001+/g,function(m){var n=m.length,r='',t;while(n>0){t=Math.min(n,49);r+=RUN3.charAt(t-1);n-=t;}return r;});}
function compactVerify(book,data,ver){
var b=parseCompact(data,ver||3),n=0,bad=0,k;
for(k in book.map){n++;var x=b.map[k];if(!x||!sameEnt(x,book.map[k]))bad++;}
if(b.keys.length!==book.keys.length)bad++;
return {n:n,bad:bad};}
/* ===== v4: mỗi nước 2 ký tự (bảng nước hình học ~2086 mã thay cho 8100), mã + lớp trọng số + cờ lá gói chung 1 token ===== */
var S4='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.,;:!?*+=/()[]<>|^~';
var TBLSRC="var T=[],O=[],s,t,r1,c1,r2,c2,dr,dc,a,b,ok,E={0:[2,6],2:[0,4,8],4:[2,6],5:[2,6],7:[0,4,8],9:[2,6]};function ep(r,c){return !!E[r]&&E[r].indexOf(c)>=0;}function ap(r,c){return (c===4&&(r===1||r===8))||((c===3||c===5)&&(r===0||r===2||r===7||r===9));}for(s=0;s<90;s++)for(t=0;t<90;t++){O[s*90+t]=-1;if(s===t)continue;r1=Math.floor(s/9);c1=s%9;r2=Math.floor(t/9);c2=t%9;dr=r2-r1;dc=c2-c1;a=Math.abs(dr);b=Math.abs(dc);ok=dr===0||dc===0||a*b===2||(a===2&&b===2&&ep(r1,c1)&&ep(r2,c2)&&(r1<5)===(r2<5))||(a===1&&b===1&&ap(r1,c1)&&ap(r2,c2)&&(r1<5)===(r2<5));if(ok){O[s*90+t]=T.length;T.push(s*90+t);}}return {T:T,O:O};";
var TBL=null;function getTbl(){if(!TBL)TBL=(new Function(TBLSRC))();return TBL;}
function compactEncode4(book){
var map=book.map,kept={'':1},layer=[''],i,j,tb=getTbl();
if(!map[''])return null;
while(layer.length){
var cand=[],seen={};
for(i=0;i<layer.length;i++){var e0=map[layer[i]];for(j=0;j<e0.length;j++){var ck0=layer[i]+e0[j][0];if(map[ck0]&&!seen[ck0]){seen[ck0]=1;cand.push(ck0);}}}
cand.sort();
var next=[];
for(i=0;i<cand.length;i++){var c0=cand[i],mk=mirrorKey(c0);if(mk<c0&&kept[mk]&&eqSub(map,c0,mk))continue;kept[c0]=1;next.push(c0);}
layer=next;}
var N=S4.length,V=N*N,NS=tb.T.length*3,RM=V-NS;if(RM<1)throw new Error('alpha');
function tok(v){return S4.charAt((v/N)|0)+S4.charAt(v%N);}
function emit(key){var e=map[key],o='';for(var i2=0;i2<e.length;i2++){var c=e[i2][0],ck=key+c,has=!!kept[ck],w=e[i2][1];
 var n=(B64.indexOf(c.charAt(0))<<12)|(B64.indexOf(c.charAt(1))<<6)|B64.indexOf(c.charAt(2)),id=tb.O[n];
 if(id===undefined||id<0||w!==Math.floor(w))throw new Error('notable');
 if(has&&w===3)o+=tok(id*3);else if(has&&w===-1)o+=tok(id*3+1);
 else{o+=tok(id*3+2);var z=(w>=0?2*w:-2*w-1)*2+(has?0:1);
  if(z<V-1)o+=tok(z);else{var hi=Math.floor(z/V),lo=z%V;if(hi>=V)throw new Error('weight');o+=tok(V-1)+tok(hi)+tok(lo);}}
 if(has)o+=emit(ck)+'\u0001';}
 return o;}
return emit('').replace(/\u0001+/g,function(m){var n=m.length,r='',t;while(n>0){t=Math.min(n,RM);r+=tok(NS+t-1);n-=t;}return r;});}
var DEC_HEAD="const BOOK1=(function(){var A='"+B64+"',V=3,D='";
var DEC_HEAD4="const BOOK1=(function(){var A='"+B64+"',V=4,D='";
var DEC4_TAIL="',S='"+S4+"',B={},p=0,q=0,L=D.length,I=[],i,TB=(function(){"+TBLSRC+"})(),N=S.length,V2=N*N,NS=TB.T.length*3;\n"
+"for(i=0;i<N;i++)I[S.charCodeAt(i)]=i;\n"
+"function G(){var v=I[D.charCodeAt(p)]*N+I[D.charCodeAt(p+1)];p+=2;return v;}\n"
+"function cd(n){return A[(n>>12)&63]+A[(n>>6)&63]+A[n&63];}\n"
+"function mc(c){var n=(A.indexOf(c[0])<<12)|(A.indexOf(c[1])<<6)|A.indexOf(c[2]),s=Math.floor(n/90),t=n%90,m=(Math.floor(s/9)*9+8-s%9)*90+Math.floor(t/9)*9+8-t%9;return A[(m>>12)&63]+A[(m>>6)&63]+A[m&63];}\n"
+"function mk(k){var o='';for(var j=0;j<k.length;j+=3)o+=mc(k.substr(j,3));return o;}\n"
+"function nd(k){var a=[],c,v,w,z,lf;for(;;){if(q>0){q--;break;}if(p>=L)break;v=G();if(v>=NS){q=v-NS+1;continue;}c=cd(TB.T[(v/3)|0]);if(v%3===0){w=3;lf=0;}else if(v%3===1){w=-1;lf=0;}else{z=G();if(z===V2-1)z=G()*V2+G();lf=z%2;z=(z-lf)/2;w=(z%2)?-(z+1)/2:z/2;}a.push(c+':'+w);if(!lf)nd(k+c);}B[k]=a.join(',');}\n"
+"nd('');\n"
+"Object.keys(B).forEach(function(k){var m=mk(k);if(m!==k&&!(m in B))B[m]=B[k]===''?'':B[k].split(',').map(function(t){var x=t.split(':');return mc(x[0])+':'+x[1];}).join(',');});\n"
+"return B;})();";
var DEC_TAIL="',B={},p=0,q=0,L=D.length,R='"+RUN3+"';\n"
+"function mc(c){var n=(A.indexOf(c[0])<<12)|(A.indexOf(c[1])<<6)|A.indexOf(c[2]),s=Math.floor(n/90),t=n%90,m=(Math.floor(s/9)*9+8-s%9)*90+Math.floor(t/9)*9+8-t%9;return A[(m>>12)&63]+A[(m>>6)&63]+A[m&63];}\n"
+"function mk(k){var o='';for(var j=0;j<k.length;j+=3)o+=mc(k.substr(j,3));return o;}\n"
+"function nd(k){var a=[],c,e,v,w;for(;;){if(q>0){q--;break;}if(p>=L)break;v=A.indexOf(D[p]);if(v>3){q=R.indexOf(D[p])+1;p++;continue;}c=A[v&1]+D.substr(p+1,2);p+=3;e=p;if(D[e]==='-')e++;while(D.charCodeAt(e)>47&&D.charCodeAt(e)<58)e++;w=D.slice(p,e);if(w==='')w='3';else if(w==='-')w='-1';a.push(c+':'+w);p=e;if(v<2)nd(k+c);}B[k]=a.join(',');}\n"
+"nd('');\n"
+"Object.keys(B).forEach(function(k){var m=mk(k);if(m!==k&&!(m in B))B[m]=B[k]===''?'':B[k].split(',').map(function(t){var x=t.split(':');return mc(x[0])+':'+x[1];}).join(',');});\n"
+"return B;})();";
/* ===== v5: book chia 4 phần (ct_book1..4), mỗi phần 10 ply, engine chỉ giải mã phần nào khi chơi tới đó ===== */
var PART_PLY=10,NPARTS=4,MAXPLY_OUT=PART_PLY*NPARTS;
function truncBook(book){var m={},lim=3*MAXPLY_OUT,ks=book.keys||Object.keys(book.map),i,deep=false;
 for(i=0;i<ks.length;i++)if(ks[i].length>=lim){deep=true;break;}
 if(!deep)return {map:book.map,keys:ks,reg:book.reg};/* không có nước nào quá dài: dùng thẳng book, khỏi sao chép */
 for(i=0;i<ks.length;i++)if(ks[i].length<lim)m[ks[i]]=book.map[ks[i]];return {map:m,keys:Object.keys(m),reg:book.reg};}
function computeKept(map){
var kept={'':1},layer=[''],i,j;
while(layer.length){
var cand=[],seen={};
for(i=0;i<layer.length;i++){var e0=map[layer[i]];for(j=0;j<e0.length;j++){var ck0=layer[i]+e0[j][0];if(map[ck0]&&!seen[ck0]){seen[ck0]=1;cand.push(ck0);}}}
cand.sort();
var next=[];
for(i=0;i<cand.length;i++){var c0=cand[i],mk=mirrorKey(c0);if(mk<c0&&kept[mk]&&eqSub(map,c0,mk))continue;kept[c0]=1;next.push(c0);}
layer=next;}
return kept;}
/* trả về mảng NPARTS chuỗi dữ liệu; null nếu book rỗng; ném lỗi nếu có nước ngoài bảng */
function compactEncodeParts(book){
var tb=getTbl(),tv=truncBook(book),map=tv.map;
if(!map[''])return null;
var kept=computeKept(map),N=S4.length,V=N*N,NS=tb.T.length*3,RM=V-NS;if(RM<1)throw new Error('alpha');
function tok(v){return S4.charAt((v/N)|0)+S4.charAt(v%N);}
function emit(key,dep,lim,nb){var e=map[key],o='';for(var i2=0;i2<e.length;i2++){var c=e[i2][0],ck=key+c,has=!!kept[ck],w=e[i2][1];
 var n=(B64.indexOf(c.charAt(0))<<12)|(B64.indexOf(c.charAt(1))<<6)|B64.indexOf(c.charAt(2)),id=tb.O[n];
 if(id===undefined||id<0||w!==Math.floor(w))throw new Error('notable');
 if(has&&w===3)o+=tok(id*3);else if(has&&w===-1)o+=tok(id*3+1);
 else{o+=tok(id*3+2);var z=(w>=0?2*w:-2*w-1)*2+(has?0:1);
  if(z<V-1)o+=tok(z);else{var hi=Math.floor(z/V),lo=z%V;if(hi>=V)throw new Error('weight');o+=tok(V-1)+tok(hi)+tok(lo);}}
 if(has){if(dep+1<lim)o+=emit(ck,dep+1,lim,nb)+'\u0001';else nb.push(ck);}}
 return o;}
var parts=[],roots=[''];
for(var k=1;k<=NPARTS;k++){var lim=PART_PLY*k,nb=[],o='';
 for(var r=0;r<roots.length;r++)o+=emit(roots[r],lim-PART_PLY,lim,nb)+'\u0001';
 parts.push(o.replace(/\u0001+/g,function(m){var n=m.length,rr='',t;while(n>0){t=Math.min(n,RM);rr+=tok(NS+t-1);n-=t;}return rr;}));
 roots=nb;}
return parts;}
/* giải mã các phần (cùng thuật toán với bộ giải mã nằm trong file book) */
function parseParts(parts){
var map={},keys=[],roots=[''],T4=getTbl().T,IX={},N=S4.length,V=N*N,NS=T4.length*3,ii;
for(ii=0;ii<N;ii++)IX[S4.charAt(ii)]=ii;
function decPart(k,D){var p=0,q=0,L=D.length,lim=PART_PLY*k,nb=[],ks=[],r;
 function G(){var v=IX[D.charAt(p)]*N+IX[D.charAt(p+1)];p+=2;return v;}
 function nd(key,dep){var a=[],c,v,w,z,lf,n;
  for(;;){if(q>0){q--;break;}if(p>=L)break;v=G();if(v>=NS){q=v-NS+1;continue;}
   n=T4[(v/3)|0];c=B64.charAt((n>>12)&63)+B64.charAt((n>>6)&63)+B64.charAt(n&63);
   if(v%3===0){w=3;lf=0;}else if(v%3===1){w=-1;lf=0;}else{z=G();if(z===V-1)z=G()*V+G();lf=z%2;z=(z-lf)/2;w=(z%2)?-(z+1)/2:z/2;}
   a.push([c,w]);if(!lf){if(dep+1<lim)nd(key+c,dep+1);else nb.push(key+c);}}
  map[key]=a;ks.push(key);}
 for(r=0;r<roots.length;r++)nd(roots[r],lim-PART_PLY);
 for(r=0;r<ks.length;r++){var kk=ks[r],m=mirrorKey(kk);if(m!==kk&&!(m in map)){map[m]=mirEnt(map[kk]);keys.push(m);}}
 for(r=0;r<ks.length;r++)keys.push(ks[r]);
 roots=nb;}
for(var k=1;k<=parts.length;k++)decPart(k,parts[k-1]||'');
return {keys:keys,map:map};}
function partsVerify(book,parts){
var b=parseParts(parts),tv=truncBook(book),n=0,bad=0,k,i;
for(k in tv.map){n++;var x=tv.map[k],y=b.map[k];if(!y||!sameEnt(x,y)){bad++;continue;}}
for(k in b.map)if(!(k in tv.map))bad++;
return {n:n,bad:bad};}
var PART1_HEAD="const BOOK1={},BKD={},BP=[],BKRL=[['']];var BKN=0,BKP=0,BKMAX="+NPARTS+";\n(function(){var A='"+B64+"',S='"+S4+"',N=S.length,V2=N*N,I=[],i,TB=(function(){"+TBLSRC+"})(),NS=TB.T.length*3;\n"
+"for(i=0;i<N;i++)I[S.charCodeAt(i)]=i;\n"
+"function cd(n){return A[(n>>12)&63]+A[(n>>6)&63]+A[n&63];}\n"
+"function mc(c){var n=(A.indexOf(c[0])<<12)|(A.indexOf(c[1])<<6)|A.indexOf(c[2]),s=Math.floor(n/90),t=n%90,m=(Math.floor(s/9)*9+8-s%9)*90+Math.floor(t/9)*9+8-t%9;return A[(m>>12)&63]+A[(m>>6)&63]+A[m&63];}\n"
+"function mk(k){var o='';for(var j=0;j<k.length;j+=3)o+=mc(k.substr(j,3));return o;}\n"
+"function pn(d){return ((d/"+PART_PLY+")|0)+1;}\n"
+"function EV(){return typeof BKEVICT!=='undefined'&&!!BKEVICT;}\n"
+"function dec(k,st){if(!BKD[k]&&window.KamiBook){try{new Function('BKD',String(KamiBook.get(k)))(BKD);}catch(e){}}var D=BKD[k]||'',p=0,q=0,L=D.length,lim="+PART_PLY+"*k,nb=[],P=st?{}:null,R=BKRL[k-1]||[],r;\n"
+"function G(){var v=I[D.charCodeAt(p)]*N+I[D.charCodeAt(p+1)];p+=2;return v;}\n"
+"function nd(key,dep){var a=[],c,v,w,z,lf;for(;;){if(q>0){q--;break;}if(p>=L)break;v=G();if(v>=NS){q=v-NS+1;continue;}c=cd(TB.T[(v/3)|0]);if(v%3===0){w=3;lf=0;}else if(v%3===1){w=-1;lf=0;}else{z=G();if(z===V2-1)z=G()*V2+G();lf=z%2;z=(z-lf)/2;w=(z%2)?-(z+1)/2:z/2;}a.push(c+':'+w);if(!lf){if(dep+1<lim)nd(key+c,dep+1);else nb.push(key+c);}}if(P)P[key]=a.join(',');}\n"
+"for(r=0;r<R.length;r++)nd(R[r],lim-"+PART_PLY+");\n"
+"if(!BKRL[k])BKRL[k]=nb;if(st)BP[k]=P;if(k>BKN)BKN=k;if(k>1&&window.KamiBook&&EV())BKD[k]='';}\n"
+"window.bkGet=function(key){var P=BP[pn(key.length/3)],v,m;if(!P)return undefined;v=P[key];if(v!==undefined)return v;m=mk(key);if(m===key)return v;v=P[m];if(v===undefined||v==='')return v;return v.split(',').map(function(t){var x=t.split(':');return mc(x[0])+':'+x[1];}).join(',');};\n"
+"var BKOFF=null;function ob(d,key){if(!key||d<1)return false;if(BKOFF!==null&&key.indexOf(BKOFF)===0)return true;var par=key.slice(0,key.length-3);if(BP[pn(d)]&&bkGet(key)===undefined){BKOFF=key;return true;}if(BP[pn(d-1)]&&bkGet(par)===undefined){BKOFF=par;return true;}return false;}\n"
+"window.bkEnsure=function(d,key){var need=pn(d),par,k,keep=!EV();if(need>BKMAX)need=BKMAX;if(ob(d,key))return;par=(d%"+PART_PLY+"===0&&need>1)?need-1:0;\n"
+"for(k=1;k<=need;k++){if(keep||k===need||k===par){if(!BP[k])dec(k,1);}else if(k>BKN)dec(k,0);}\n"
+"if(!keep)for(k=1;k<=BKMAX;k++)if(BP[k]&&k!==need&&k!==par&&k!==need+1)BP[k]=null;};\n"
+"window.bkAhead=function(d,key){var need=pn(d),nx=need+1;if(nx>BKMAX||BKP||BP[nx]||BKN<need||d+4<need*"+PART_PLY+"||ob(d,key))return;setTimeout(function(){BKP=0;try{if(!BP[nx]&&BKN>=nx-1)dec(nx,1);}catch(e){}},40);BKP=1;};\n"+"})();\nBKD[1]='";
var PART1_TAIL="';\nbkEnsure(0);";
/* trả về {js:[JS phần 1..NPARTS], data:[...]} hoặc null; đặt book.fmtInfo */
function partsJs(book){
var parts=null;
try{parts=compactEncodeParts(book);}catch(ex){parts=null;book.fmtInfo={ok:false,n:book.keys.length,bad:-2,v:5};return null;}
if(parts===null){book.fmtInfo={ok:false,n:book.keys.length,bad:-1,v:5};return null;}
var v=partsVerify(book,parts),js=[],len=0,k;
for(k=0;k<NPARTS;k++){len+=parts[k].length;js.push(k===0?PART1_HEAD+parts[0]+PART1_TAIL:"BKD["+(k+1)+"]='"+parts[k]+"';");}
var cut=0,lim=3*MAXPLY_OUT,kk;for(kk in book.map)if(kk.length>=lim)cut+=book.map[kk].length;
book.fmtInfo={ok:v.bad===0,n:v.n,bad:v.bad,dataLen:len,v:5,cut:cut,sizes:parts.map(function(x){return x.length;})};
return {js:js,data:parts};}
/* Định dạng xuất: v4 (gọn nhất; tự lùi về v3 nếu có nước lạ ngoài bảng). fmtInfo.ok=false nghĩa là giải mã ngược không khớp, không được lưu file. */
function bookJs(book){
var data=null,ver=4;
try{data=compactEncode4(book);}catch(ex){data=null;}
if(data!==null&&compactVerify(book,data,4).bad!==0)data=null;
if(data===null){ver=3;try{data=compactEncode(book);}catch(ex2){data=null;}}
if(data===null){book.fmtInfo={ok:false,n:book.keys.length,bad:-1};return '';}
var v=compactVerify(book,data,ver);
book.fmtInfo={ok:v.bad===0,n:v.n,bad:v.bad,dataLen:data.length,v:ver};
return ver===4?DEC_HEAD4+data+DEC4_TAIL:DEC_HEAD+data+DEC_TAIL;}
function jesc(s){return s.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,'\\n');}
function parseRegistry(javaText){var ids={},re=/^\/\/ ctgames:(.*)$/gm,m;while((m=re.exec(javaText))){var p=m[1].trim().split(/\s+/);for(var i=0;i<p.length;i++)if(p[i])ids[p[i]]=1;}return ids;}
function toAsset(js,reg){
var out=[js],ids=Object.keys(reg||{}).sort(),ln='';
for(var q=0;q<ids.length;q++){if(ln.length>3000){out.push('// ctgames:'+ln);ln='';}ln+=' '+ids[q];}
if(ln)out.push('// ctgames:'+ln);
return out.join('\n')+'\n';}
function toJava(js,reg){
var chunks=[];
for(var p=0;p<js.length;p+=4000)chunks.push(js.slice(p,p+4000));
var out=['StringBuilder b = new StringBuilder();'];
for(var c=0;c<chunks.length;c++)out.push('b.append("'+jesc(chunks[c])+'");');
out.push('return b.toString();');
var ids=Object.keys(reg||{}).sort(),ln='';
for(var q=0;q<ids.length;q++){if(ln.length>3000){out.push('// ctgames:'+ln);ln='';}ln+=' '+ids[q];}
if(ln)out.push('// ctgames:'+ln);
return out.join('\n');}
/* ---- import "Book hoc" (kami-xiangqi-learn-v2 export: positions {key:{move:[score,count]}}) ----
 opt: {gain,loss,maxPly,minCount,positiveOnly}. Moves already in the book (or its mirror) are skipped.
 Weight of a new move = gain*W - loss*L, W=(count+score)/2 winning judgements, L=(count-score)/2 losing ones. */
function importLearned(book,pos,opt){
var st={total:0,dup:0,added:0,addedPath:0,skipLow:0,skipPly:0,skipCnt:0,illegal:0,newPos:0,weights:{},upd:0,updUp:0,updDn:0,updZero:0};
if(!book.touched)book.touched={};var seen={};
var items=[],k,m;
for(k in pos){if(!validKey(k))continue;for(m in pos[k]){var v=pos[k][m];if(!v||v.length<2||!/^[A-Za-z0-9_-]{3}$/.test(m))continue;
items.push({k:k,m:m,s:+v[0]||0,c:+v[1]||0});}}
items.sort(function(a,b){return a.k.length-b.k.length||(a.k<b.k?-1:a.k>b.k?1:(a.m<b.m?-1:1));});
function lw(key,mv){var e=pos[key];if(e&&e[mv])return wOf(+e[mv][0]||0,+e[mv][1]||0);
var mk=mirrorKey(key),mm=mirrorCode(mv);e=pos[mk];if(e&&e[mm])return wOf(+e[mm][0]||0,+e[mm][1]||0);return null;}
function wOf(sc,ct){var W=Math.round((ct+sc)/2),L=Math.round((ct-sc)/2);return opt.gain*W-opt.loss*L;}
function has(key,mv){var e=book.map[key];if(e)for(var i=0;i<e.length;i++)if(e[i][0]===mv)return true;
var mk=mirrorKey(key),me=book.map[mk],mm=mirrorCode(mv);if(me)for(var j=0;j<me.length;j++)if(me[j][0]===mm)return true;return false;}
function bump(key,mv,d){var e=book.map[key],i;if(!e)return false;for(i=0;i<e.length;i++)if(e[i][0]===mv){e[i][1]=Math.max(-999,Math.min(9999,e[i][1]+d));book.touched[key]=1;return true;}return false;}
function put(key,mv,w){var e=book.map[key];if(!e){e=book.map[key]=[];book.keys.push(key);st.newPos++;}
for(var i=0;i<e.length;i++)if(e[i][0]===mv)return false;e.push([mv,w]);book.touched[key]=1;return true;}
function legalPath(codes){var bd=newBoard(),red=true;for(var i=0;i<codes.length;i++){var d=decodeCode(codes[i]),ok=false,L=legalMoves(bd,red);
for(var j=0;j<L.length;j++)if(L[j][0]===d[0]&&L[j][1]===d[1]&&L[j][2]===d[2]&&L[j][3]===d[3]){ok=true;break;}
if(!ok)return false;applyMove(bd,d);red=!red;}return true;}
for(var ii=0;ii<items.length;ii++){var it=items[ii];st.total++;
var ply=it.k.length/3+1,w=wOf(it.s,it.c);
var sq1=it.k+it.m,sq2=mirrorKey(it.k)+mirrorCode(it.m),cn=sq1<sq2?sq1:sq2;
if(seen[cn]){st.dup++;continue;}seen[cn]=1;
if(has(it.k,it.m)){
 if(opt.update){if(w===0){st.updZero++;continue;}
  var mk1=mirrorKey(it.k),mm1=mirrorCode(it.m),a1=bump(it.k,it.m,w);if(!(mk1===it.k&&mm1===it.m))a1=bump(mk1,mm1,w)||a1;
  if(a1){st.upd++;if(w>0)st.updUp++;else st.updDn++;continue;}}
 st.dup++;continue;}
if(ply>opt.maxPly){st.skipPly++;continue;}
if(it.c<opt.minCount){st.skipCnt++;continue;}
if(opt.positiveOnly&&w<=0){st.skipLow++;continue;}
var codes=[];for(var p=0;p<it.k.length;p+=3)codes.push(it.k.slice(p,p+3));codes.push(it.m);
if(!legalPath(codes)){st.illegal++;continue;}
var key='',did=false,mirrored=false;
for(var q=0;q<codes.length;q++){var last=(q===codes.length-1),wq=last?w:lw(key,codes[q]);
if(!last&&has(key,codes[q])){key+=codes[q];continue;}
if(wq===null)wq=0;
var mkey=mirrorKey(key),mc=mirrorCode(codes[q]),a=put(key,codes[q],wq);
if(!(mkey===key&&mc===codes[q]))put(mkey,mc,wq);
if(a){if(last)did=true;else st.addedPath++;}
key+=codes[q];}
if(did){st.added++;st.weights[w]=(st.weights[w]||0)+1;}else st.dup++;}
sortEntries(book);return st;}
/* rebuilds the games stored in a learned-book JSON. Every stored (key,move) holds the WHOLE history up to that ply
 (key+move), either as played or left-right mirrored, so each event identifies a game prefix. A "line" is an event
 whose sequence is not the prefix of another event. Plies with no stored event were neutral for the learner. */
/* dấu vân tay nội dung book học (không phụ thuộc thứ tự, JSON hay SQL cho cùng kết quả): dùng để không cộng hai lần cùng một dữ liệu */
function learnFp(pos){var a=[],k,m,v;
for(k in pos)for(m in pos[k]){v=pos[k][m];if(!v||!validKey(k)||!/^[A-Za-z0-9_-]{3}$/.test(m))continue;
var s1=k+m,s2=mirrorKey(k)+mirrorCode(m);a.push((s1<s2?s1:s2)+'|'+(+v[0]||0)+'|'+(+v[1]||0));}
a.sort();var s=a.join('\n');return 'LJ'+fnv(s,2166136261).toString(36)+fnv(s,305419896).toString(36)+a.length.toString(36);}
function listLearned(pos){
function mseq(s){var o='';for(var i=0;i<s.length;i+=3)o+=mirrorCode(s.substr(i,3));return o;}
function canon(s){var m=mseq(s);return m<s?m:s;}
var ev=[],info={},prefixes={},k,m,games=0,bad=0;
for(k in pos)for(m in pos[k]){var v=pos[k][m];if(!v||!validKey(k)||!/^[A-Za-z0-9_-]{3}$/.test(m))continue;
var sq=k+m,sc=+v[0]||0,ct=+v[1]||0;ev.push(sq);var c=canon(sq);if(info[c]){info[c][0]+=sc;info[c][1]+=ct;}else info[c]=[sc,ct];
if(k==='')games+=ct;}
for(var i=0;i<ev.length;i++){for(var j=3;j<ev[i].length;j+=3)prefixes[canon(ev[i].slice(0,j))]=1;}
var lines=[];
for(i=0;i<ev.length;i++){var sq2=ev[i];if(prefixes[canon(sq2)])continue;
var bd=newBoard(),red=true,path=[],ok=true;
for(j=0;j<sq2.length;j+=3){var d=decodeCode(sq2.substr(j,3)),L=legalMoves(bd,red),f=false;
for(var q=0;q<L.length;q++)if(L[q][0]===d[0]&&L[q][1]===d[1]&&L[q][2]===d[2]&&L[q][3]===d[3]){f=true;break;}
if(!f){ok=false;break;}
var vn=fmtMove(bd,d),inf=info[canon(sq2.slice(0,j+3))];path.push({vn:vn,s:inf?inf[0]:0,c:inf?inf[1]:0});applyMove(bd,d);red=!red;}
if(!ok){bad++;continue;}
lines.push(path);}
return {games:games,lines:lines,bad:bad};}
/* ===== FBX: lõi cây gọn (mảng số) cho book rất lớn. Cùng định dạng file, chỉ khác cách giữ trong bộ nhớ ===== */
var FBUID=0;
var FBX=(function(){
var TT=getTbl(),TT_T=TT.T,TT_O=TT.O,N4=S4.length,V4=N4*N4,NS4=TT_T.length*3,RM4=V4-NS4,I4=new Int16Array(256),ii,jj;
for(ii=0;ii<256;ii++)I4[ii]=-1;for(ii=0;ii<N4;ii++)I4[S4.charCodeAt(ii)]=ii;
var MIRN=new Int32Array(8100),RANK=new Int32Array(8100),TOK2=new Array(V4);
for(ii=0;ii<8100;ii++){var sq=(ii/90)|0,tt=ii-sq*90;MIRN[ii]=(((sq/9)|0)*9+8-sq%9)*90+((tt/9)|0)*9+8-tt%9;}
(function(){var idx=[],cs=[],j;for(j=0;j<8100;j++){idx.push(j);cs[j]=B64.charAt((j>>12)&63)+B64.charAt((j>>6)&63)+B64.charAt(j&63);}
idx.sort(function(a,b){return cs[a]<cs[b]?-1:cs[a]>cs[b]?1:0;});for(j=0;j<8100;j++)RANK[idx[j]]=j;})();
for(ii=0;ii<V4;ii++)TOK2[ii]=S4.charAt((ii/N4)|0)+S4.charAt(ii%N4);
function nOf(c){return (BIX[c.charCodeAt(0)]<<12)|(BIX[c.charCodeAt(1)]<<6)|BIX[c.charCodeAt(2)];}
function cOf(n){return B64.charAt((n>>12)&63)+B64.charAt((n>>6)&63)+B64.charAt(n&63);}
function grow(a,T,c2){var b=new T(c2);b.set(a);return b;}
function create(){
var nc=0,ec=0,capN=1<<16,capE=1<<16,nHead=new Int32Array(capN),nTail=new Int32Array(capN),nMir=new Int32Array(capN),nCnt=new Uint16Array(capN),nDep=new Uint8Array(capN),nSt=new Uint8Array(capN),tflag=new Uint8Array(capN);
var eMove=new Uint16Array(capE),eW=new Int32Array(capE),eChild=new Int32Array(capE),eNext=new Int32Array(capE);
var touched=[],ver=0,mvCount=0,maxDep=0;
function newNode(d){if(nc>=capN){var c2=capN*2;nHead=grow(nHead,Int32Array,c2);nTail=grow(nTail,Int32Array,c2);nMir=grow(nMir,Int32Array,c2);nCnt=grow(nCnt,Uint16Array,c2);nDep=grow(nDep,Uint8Array,c2);nSt=grow(nSt,Uint8Array,c2);tflag=grow(tflag,Uint8Array,c2);capN=c2;}
nHead[nc]=-1;nTail[nc]=-1;nMir[nc]=-1;nCnt[nc]=0;nDep[nc]=d;nSt[nc]=0;if(d>maxDep)maxDep=d;return nc++;}
function addEntry(x,n,w){if(ec>=capE){var c2=capE*2;eMove=grow(eMove,Uint16Array,c2);eW=grow(eW,Int32Array,c2);eChild=grow(eChild,Int32Array,c2);eNext=grow(eNext,Int32Array,c2);capE=c2;}
var e=ec++;eMove[e]=n;eW[e]=w;eChild[e]=-1;eNext[e]=-1;if(nTail[x]<0)nHead[x]=e;else eNext[nTail[x]]=e;nTail[x]=e;nCnt[x]++;mvCount++;return e;}
function findEntry(x,n){for(var e=nHead[x];e>=0;e=eNext[e])if(eMove[e]===n)return e;return -1;}
/* ---- đọc các phần (cùng thuật toán với parseParts) ---- */
function decode(parts){
var root=newNode(0),roots=[root],k,r,D,L,lim,p,q,nb;nSt[root]=1;
function G(){var v=I4[D.charCodeAt(p)]*N4+I4[D.charCodeAt(p+1)];p+=2;return v;}
function nd(x,dep){var v,w,z,lf,n,e,ch,kd;
for(;;){if(q>0){q--;break;}if(p>=L)break;v=G();if(v>=NS4){q=v-NS4+1;continue;}
n=TT_T[(v/3)|0];kd=v%3;if(kd===0){w=3;lf=0;}else if(kd===1){w=-1;lf=0;}else{z=G();if(z===V4-1)z=G()*V4+G();lf=z%2;z=(z-lf)/2;w=(z%2)?-(z+1)/2:z/2;}
e=addEntry(x,n,w);if(!lf){if(dep+1<lim){ch=newNode(dep+1);nSt[ch]=1;eChild[e]=ch;nd(ch,dep+1);}else nb.push(e);}}}
for(k=1;k<=parts.length;k++){D=parts[k-1]||'';L=D.length;lim=PART_PLY*k;p=0;q=0;nb=[];
for(r=0;r<roots.length;r++){var xr;if(k===1)xr=roots[r];else{xr=newNode(lim-PART_PLY);nSt[xr]=1;eChild[roots[r]]=xr;}nd(xr,lim-PART_PLY);}
roots=nb;}
/* bản đối xứng: giống parseParts (chỉ tạo nếu chưa có) */
var bad=false;nMir[0]=0;
function rec(x){var y=nMir[x],e,f,cx,cy,e2;
for(e=nHead[x];e>=0;e=eNext[e]){cx=eChild[e];if(cx<0||!nSt[cx])continue;
f=findEntry(y,MIRN[eMove[e]]);if(f<0){bad=true;return;}
cy=eChild[f];
if(cy<0){cy=newNode(nDep[cx]);eChild[f]=cy;for(e2=nHead[cx];e2>=0;e2=eNext[e2])addEntry(cy,MIRN[eMove[e2]],eW[e2]);}
nMir[cx]=cy;nMir[cy]=cx;rec(cx);if(bad)return;}}
rec(0);return !bad;}
function touch(x){if(!tflag[x]){tflag[x]=1;touched.push(x);}}
function walkNs(ns,len,createPos,st){return 0;}
/* thêm 1 ván và bản đối xứng; trả {st:{...}, bad:số vị trí đối xứng bị lệch} */
function addPath(ns,mp,gain,loss,wf,onlyNew,st,nodesOut){
var n=Math.min(ns.length,mp),cur=0,i,e,win,d;
for(i=0;i<n;i++){nodesOut.push(cur);win=((i%2===0)===wf);d=win?gain:-loss;e=findEntry(cur,ns[i]);
if(e>=0){if(onlyNew)st.kept++;else if(d!==0){eW[e]+=d;touch(cur);if(d>0)st.raised++;else st.lowered++;}else st.kept++;}
else{e=addEntry(cur,ns[i],d);st.newMv++;touch(cur);}
if(i+1<n){var ch=eChild[e];if(ch<0){ch=newNode(i+1);eChild[e]=ch;st.newPos++;}cur=ch;}}
}
function addPair(movesA,movesB,mp,gain,loss,wf,onlyNew,same){
var a=[],b=[],i,s1={newPos:0,newMv:0,raised:0,lowered:0,kept:0},s2={newPos:0,newMv:0,raised:0,lowered:0,kept:0},pa=[],pb=[],badN=0,x,y,t0=touched.length;
for(i=0;i<movesA.length;i++)a.push(nOf(movesA[i].code));
for(i=0;i<movesB.length;i++)b.push(nOf(movesB[i].code));
addPath(a,mp,gain,loss,wf,onlyNew,s1,pa);
if(!same)addPath(b,mp,gain,loss,wf,onlyNew,s2,pb);else pb=pa.slice();
for(i=0;i<pa.length&&i<pb.length;i++){nMir[pa[i]]=pb[i];nMir[pb[i]]=pa[i];}
ver++;extSeq++;
var seen={};
for(i=0;i<pa.length;i++){x=pa[i];if(!seen[x]){seen[x]=1;badN+=symBad(x);}}
for(i=0;i<pb.length;i++){x=pb[i];if(!seen[x]){seen[x]=1;badN+=symBad(x);}}
return {st:s1,bad:badN};}
function symBad(x){var y=nMir[x],e,f;if(y<0||nCnt[y]!==nCnt[x])return 1;
for(e=nHead[x];e>=0;e=eNext[e]){f=findEntry(y,MIRN[eMove[e]]);if(f<0||eW[f]!==eW[e])return 1;}return 0;}
function sortTouched(){var i,x,a,e,L,j;
for(i=0;i<touched.length;i++){x=touched[i];tflag[x]=0;if(nCnt[x]<2)continue;a=[];for(e=nHead[x];e>=0;e=eNext[e])a.push(e);
a.sort(function(p,q2){return eW[q2]-eW[p];});for(j=0;j<a.length-1;j++)eNext[a[j]]=a[j+1];eNext[a[a.length-1]]=-1;nHead[x]=a[0];nTail[x]=a[a.length-1];}
touched=[];}
function pathExists(ns,mp){var len=Math.min(ns.length,mp),cur=0,i,e;if(len<=0)return false;
for(i=0;i<len;i++){e=findEntry(cur,nOf(ns[i].code));if(e<0)return false;if(i+1<len){cur=eChild[e];if(cur<0)return false;}}return true;}
/* ---- mã hóa (cùng kết quả với compactEncodeParts) ---- */
function encode(){
if(nHead[0]<0&&nCnt[0]===0)return null;
var kept=new Uint8Array(nc),cmp=new Int8Array(nc),layer=[0],next,i,j,x,cs,e,c,n,cm,mk,ch;kept[0]=1;
function eqSub(c1,m1,dep){var e1,e2,k1,k2,has1,has2;
if(nCnt[c1]!==nCnt[m1])return false;
for(e1=nHead[c1],e2=nHead[m1];e1>=0&&e2>=0;e1=eNext[e1],e2=eNext[e2])if(eMove[e1]!==MIRN[eMove[e2]]||eW[e1]!==eW[e2])return false;
for(e1=nHead[c1],e2=nHead[m1];e1>=0&&e2>=0;e1=eNext[e1],e2=eNext[e2]){k1=eChild[e1];k2=eChild[e2];has1=k1>=0&&dep+1<MAXPLY_OUT;has2=k2>=0&&dep+1<MAXPLY_OUT;
if(has1!==has2)return false;if(has1&&!eqSub(k1,k2,dep+1))return false;}
return true;}
while(layer.length){next=[];
for(i=0;i<layer.length;i++){x=layer[i];cs=[];
for(e=nHead[x];e>=0;e=eNext[e]){ch=eChild[e];if(ch>=0&&nDep[ch]<MAXPLY_OUT)cs.push(e);}
if(cs.length>1)cs.sort(function(p,q2){return RANK[eMove[p]]-RANK[eMove[q2]];});
for(j=0;j<cs.length;j++){e=cs[j];ch=eChild[e];n=eMove[e];
cm=cmp[x]!==0?cmp[x]:(n===MIRN[n]?0:(RANK[MIRN[n]]<RANK[n]?-1:1));cmp[ch]=cm;mk=nMir[ch];
if(cm===-1&&mk>=0&&kept[mk]&&eqSub(ch,mk,nDep[ch]))continue;
kept[ch]=1;next.push(ch);}}
layer=next;}
var parts=[],roots=[0],k,out,nb,lim,r;
function emit(x,dep){var e2,n2,id,w,z,ch2,has,hi,lo;
for(e2=nHead[x];e2>=0;e2=eNext[e2]){n2=eMove[e2];id=TT_O[n2];w=eW[e2];if(id===undefined||id<0||w!==Math.floor(w))throw new Error('notable');
ch2=eChild[e2];has=ch2>=0&&kept[ch2]===1&&nDep[ch2]<MAXPLY_OUT;
if(has&&w===3)out.push(id*3);else if(has&&w===-1)out.push(id*3+1);
else{out.push(id*3+2);z=(w>=0?2*w:-2*w-1)*2+(has?0:1);if(z<V4-1)out.push(z);else{hi=Math.floor(z/V4);lo=z%V4;if(hi>=V4)throw new Error('weight');out.push(V4-1);out.push(hi);out.push(lo);}}
if(has){if(dep+1<lim){emit(ch2,dep+1);out.push(-1);}else nb.push(ch2);}}}
for(k=1;k<=NPARTS;k++){lim=PART_PLY*k;nb=[];out=[];
for(r=0;r<roots.length;r++){emit(roots[r],lim-PART_PLY);out.push(-1);}
var sA=[],t,run;
for(i=0;i<out.length;i++){t=out[i];if(t>=0){sA.push(TOK2[t]);continue;}run=0;while(i<out.length&&out[i]<0){run++;i++;}i--;while(run>0){t=Math.min(run,RM4);sA.push(TOK2[NS4+t-1]);run-=t;}}
parts.push(sA.join(''));roots=nb;}
return parts;}

function nodeOfKey(key){var cur=0,i,e;for(i=0;i<key.length;i+=3){e=findEntry(cur,nOf(key.substr(i,3)));if(e<0)return -1;cur=eChild[e];if(cur<0)return -1;}return cur;}
var madeCnt=0;
function ensureKey(key){var cur=0,i,e,ch,made=0,d=0,y;madeCnt=0;
for(i=0;i<key.length;i+=3){e=findEntry(cur,nOf(key.substr(i,3)));if(e<0)return -2;ch=eChild[e];if(ch<0){ch=newNode(d+1);eChild[e]=ch;made++;}cur=ch;d++;}
if(made){y=nodeOfKey(mirrorKey(key));if(y>=0){nMir[cur]=y;nMir[y]=cur;}}
madeCnt=made;if(made)extSeq++;return cur;}
function hasMove(x,n){return findEntry(x,n)>=0;}
function bumpMove(x,n,d){var e=findEntry(x,n);if(e<0)return false;eW[e]=Math.max(-999,Math.min(9999,eW[e]+d));touch(x);extSeq++;return true;}
function putMove(x,n,w){if(findEntry(x,n)>=0)return false;addEntry(x,n,w);touch(x);extSeq++;return true;}
function learnDone(){var i,b=0;for(i=0;i<touched.length;i++)b+=symBad(touched[i]);sortTouched();ver++;extSeq++;return b;}
function cutCount(){var c=0,i;if(dirty){var st=[0],x,e,ch;while(st.length){x=st.pop();if(nDep[x]>=MAXPLY_OUT)c+=nCnt[x];for(e=nHead[x];e>=0;e=eNext[e]){ch=liveChild(e);if(ch>=0)st.push(ch);}}return c;}for(i=0;i<nc;i++)if(nDep[i]>=MAXPLY_OUT)c+=nCnt[i];return c;}
function raw(){return {nHead:nHead,eMove:eMove,eW:eW,eChild:eChild,eNext:eNext,nCnt:nCnt};}
function verifyWith(o){var R=o.raw(),bad=0,n=0;
function same(a,b,dep){var e1,e2,c1,c2,h1,h2,r=0;n++;if(nCnt[a]!==R.nCnt[b])return 1;
for(e1=nHead[a],e2=R.nHead[b];e1>=0&&e2>=0;e1=eNext[e1],e2=R.eNext[e2])if(eMove[e1]!==R.eMove[e2]||eW[e1]!==R.eW[e2])return 1;
for(e1=nHead[a],e2=R.nHead[b];e1>=0&&e2>=0;e1=eNext[e1],e2=R.eNext[e2]){c1=eChild[e1];c2=R.eChild[e2];h1=c1>=0&&dep+1<MAXPLY_OUT;h2=c2>=0;
if(h1!==h2){r++;continue;}if(h1)r+=same(c1,c2,dep+1);}
return r;}
bad=same(0,0,0);return {n:n,bad:bad};}
function toLegacy(){var keys=[],map={},path=[''],stk=[0],dk=[''],x,key,e,ent;
while(stk.length){x=stk.pop();key=dk.pop();ent=[];keys.push(key);map[key]=ent;
for(e=nHead[x];e>=0;e=eNext[e]){ent.push([cOf(eMove[e]),eW[e]]);}
for(e=nHead[x];e>=0;e=eNext[e])if(eChild[e]>=0){stk.push(eChild[e]);dk.push(key+cOf(eMove[e]));}}
return {keys:keys,map:map};}
/* ---- lớp sửa/kiểm tra trên lõi nhanh (có nhật ký để hoàn tác) ---- */
var jr=null,extSeq=0,dirty=false,stC=null,uid=(FBUID=(typeof FBUID==='number'?FBUID:0)+1);
function jw(k,i,old){if(jr)jr.push(k,i,old);}
function sW(e,v){jw(0,e,eW[e]);eW[e]=v;}
function sCh(e,v){jw(1,e,eChild[e]);eChild[e]=v;}
function sHd(x,v){jw(2,x,nHead[x]);nHead[x]=v;}
function sTl(x,v){jw(3,x,nTail[x]);nTail[x]=v;}
function sNx(e,v){jw(4,e,eNext[e]);eNext[e]=v;}
function sCn(x,v){jw(5,x,nCnt[x]);nCnt[x]=v;}
function begin(){jr=[];return jr;}
function end(){var j=jr;jr=null;ver++;dirty=true;return j;}
function undoJ(j){for(var i=j.length-3;i>=0;i-=3){var k=j[i],a=j[i+1],o=j[i+2];if(k===0)eW[a]=o;else if(k===1)eChild[a]=o;else if(k===2)nHead[a]=o;else if(k===3)nTail[a]=o;else if(k===4)eNext[a]=o;else nCnt[a]=o;}dirty=true;ver++;}
function liveChild(e){var c=eChild[e];return (c>=0&&nCnt[c]>0)?c:-1;}
function entriesOf(x){var a=[],e;for(e=nHead[x];e>=0;e=eNext[e])a.push(e);return a;}
function subCount(x){var n=nCnt[x],e,c;for(e=nHead[x];e>=0;e=eNext[e]){c=liveChild(e);if(c>=0)n+=subCount(c);}return n;}
function relink(x,b){var i;for(i=0;i<b.length-1;i++)if(eNext[b[i]]!==b[i+1])sNx(b[i],b[i+1]);
if(b.length){if(eNext[b[b.length-1]]!==-1)sNx(b[b.length-1],-1);sHd(x,b[0]);sTl(x,b[b.length-1]);}else{sHd(x,-1);sTl(x,-1);}sCn(x,b.length);}
function sortNode(x){var a=entriesOf(x);a.sort(function(p,q2){return eW[q2]-eW[p];});relink(x,a);}
function relinkMirror(x,y){var a=entriesOf(x),b=[],i,f;for(i=0;i<a.length;i++){f=findEntry(y,MIRN[eMove[a[i]]]);if(f<0)return;b.push(f);}if(b.length===nCnt[y])relink(y,b);}
function addEntryJ(x,n,w){jw(3,x,nTail[x]);jw(2,x,nHead[x]);if(nTail[x]>=0)jw(4,nTail[x],eNext[nTail[x]]);jw(5,x,nCnt[x]);addEntry(x,n,w);}
function entryOfKey(key){if(!key)return -1;var cur=0,i,e=-1;for(i=0;i<key.length;i+=3){e=findEntry(cur,nOf(key.substr(i,3)));if(e<0)return -1;if(i+3<key.length){cur=eChild[e];if(cur<0)return -1;}}return e;}
function hasKey(key){var x=nodeOfKey(key);return x>=0&&(nCnt[x]>0);}
function entries(key){var x=nodeOfKey(key),a=[],e;if(x<0||nCnt[x]===0&&key)return null;for(e=nHead[x];e>=0;e=eNext[e])a.push([cOf(eMove[e]),eW[e]]);return a;}
function subOf(key,code){var x=nodeOfKey(key),e,c;if(x<0)return 0;e=findEntry(x,nOf(code));if(e<0)return 0;c=liveChild(e);return c<0?0:subCount(c);}
function stats(){if(stC&&stC.v===ver)return stC;var n=0,m=0,md=0,st=[0],dp=[0],x,d,e,c;
while(st.length){x=st.pop();d=dp.pop();n++;m+=nCnt[x];if(d>md)md=d;for(e=nHead[x];e>=0;e=eNext[e]){c=liveChild(e);if(c>=0){st.push(c);dp.push(d+1);}}}
stC={v:ver,nodes:n,moves:m,maxPly:md+1};return stC;}
function setWeightPair(key,code,w){var x=nodeOfKey(key);if(x<0)return {err:1};var n=nOf(code),mkey=mirrorKey(key),mn=MIRN[n],y=(mkey===key)?x:nodeOfKey(mkey),e;
e=findEntry(x,n);if(e>=0)sW(e,w);
if(mkey!==key||mn!==n){if(y>=0){e=findEntry(y,mn);if(e>=0)sW(e,w);}}
sortNode(x);if(mkey!==key&&y>=0)relinkMirror(x,y);return {ok:1};}
function addMovePair(key,code,w){var x=nodeOfKey(key);if(x<0)return {err:1};var n=nOf(code),mkey=mirrorKey(key),mn=MIRN[n],y=(mkey===key)?x:nodeOfKey(mkey);
var T=[[x,n]];if(mkey!==key||mn!==n){if(y<0)return {err:3};T.push([y,mn]);}
for(var i=0;i<T.length;i++){if(findEntry(T[i][0],T[i][1])<0)addEntryJ(T[i][0],T[i][1],w);}
sortNode(x);if(mkey!==key)relinkMirror(x,y);return {ok:1};}
function removePair(key,code,keepEdge){var x=nodeOfKey(key);if(x<0)return {err:1};var n0=nOf(code),mkey=mirrorKey(key),mn=MIRN[n0];
var T=[[key,n0]];if(mkey!==key||mn!==n0)T.push([mkey,mn]);
if(!keepEdge&&key===''&&nCnt[0]<=T.length)return {err:2};
var n=0,i,k,nd,e,ch,pe;
for(i=0;i<T.length;i++){k=T[i][0];nd=nodeOfKey(k);if(nd<0)continue;e=findEntry(nd,T[i][1]);
 if(e>=0){ch=liveChild(e);if(ch>=0){n+=subCount(ch);sCh(e,-1);}}
 if(!keepEdge&&e>=0){var a=entriesOf(nd),b=[],j;for(j=0;j<a.length;j++)if(a[j]!==e)b.push(a[j]);relink(nd,b);n++;
  if(nCnt[nd]===0&&k!==''){pe=entryOfKey(k);if(pe>=0)sCh(pe,-1);}}}
return {n:n};}
function dropEntries(x,gone){var a=entriesOf(x),b=[],i,any=false;for(i=0;i<a.length;i++){if(gone[i])any=true;else b.push(a[i]);}if(any)relink(x,b);}
function deadOp(apply){var memo=new Uint8Array(nc),cnt=0;
function useful(x){if(memo[x])return memo[x]===2;var u=false,e,c;for(e=nHead[x];e>=0;e=eNext[e]){if(eW[e]>0)u=true;c=liveChild(e);if(c>=0&&useful(c))u=true;}memo[x]=u?2:1;return u;}
function walk(x){var a=entriesOf(x),gone=[],i,e,ck,ch;
for(i=a.length-1;i>=0;i--){e=a[i];ck=liveChild(e);ch=ck>=0;
 if(eW[e]<=0&&!(ch&&useful(ck))){cnt+=1+(ch?subCount(ck):0);if(apply){if(ch)sCh(e,-1);gone[i]=1;}}
 else if(ch){if(walk(ck)&&apply)sCh(e,-1);}}
if(apply)dropEntries(x,gone);return nCnt[x]===0;}
walk(0);return cnt;}
function thinOp(P,g,l,apply){var memo=new Uint8Array(nc),cnt=0;
function thin(w){return w===g||w===-l;}
function allThin(x){if(memo[x])return memo[x]===2;var a=true,e,c;for(e=nHead[x];e>=0;e=eNext[e]){if(!thin(eW[e])||(liveChild(e)>=0&&!allThin(liveChild(e))))a=false;}memo[x]=a?2:1;return a;}
function walk(x,ply){var a=entriesOf(x),gone=[],i,e,ck,ch;
for(i=a.length-1;i>=0;i--){e=a[i];ck=liveChild(e);ch=ck>=0;
 if(ply>P&&thin(eW[e])&&(!ch||allThin(ck))){cnt+=1+(ch?subCount(ck):0);if(apply){if(ch)sCh(e,-1);gone[i]=1;}}
 else if(ch){if(walk(ck,ply+1)&&apply)sCh(e,-1);}}
if(apply)dropEntries(x,gone);return nCnt[x]===0;}
walk(0,1);return cnt;}
function capOp(cap,apply){var n=0,st=[0],x,e,c;while(st.length){x=st.pop();for(e=nHead[x];e>=0;e=eNext[e]){if(eW[e]>cap){n++;if(apply)sW(e,cap);}c=liveChild(e);if(c>=0)st.push(c);}}return n;}
function hardOp(H,apply){var n=0,st=[0],dp=[0],x,d,e,c;while(st.length){x=st.pop();d=dp.pop();for(e=nHead[x];e>=0;e=eNext[e]){c=liveChild(e);if(c<0)continue;if(d+1>=H){n+=subCount(c);if(apply)sCh(e,-1);}else{st.push(c);dp.push(d+1);}}}return n;}
function cl2(bd){return bd.map(function(r){return r.slice();});}
function mkOk(){return new Uint8Array(8100);}
function illegalOp(apply){if(!apply){return legalCheck(true).bad;}
var bad=0,OKS=[];
function rec(x,bd,red,ply){var ok=OKS[ply]||(OKS[ply]=mkOk()),lg=legalMoves(bd,red),i,a=entriesOf(x),gone=[],e,n,ch,ids=[];
for(i=0;i<lg.length;i++){n=(lg[i][0]*9+lg[i][1])*90+lg[i][2]*9+lg[i][3];ok[n]=1;ids.push(n);}
for(i=a.length-1;i>=0;i--){e=a[i];n=eMove[e];ch=liveChild(e);
 if(!ok[n]){bad+=1+(ch>=0?subCount(ch):0);if(apply){if(ch>=0)sCh(e,-1);gone[i]=1;}continue;}
 if(ch>=0){var nb=cl2(bd);applyMove(nb,decodeCode(cOf(n)));if(rec(ch,nb,!red,ply+1)&&apply)sCh(e,-1);}}
for(i=0;i<ids.length;i++)ok[ids[i]]=0;
if(apply)dropEntries(x,gone);return nCnt[x]===0;}
rec(0,newBoard(),true,1);return bad;}
function legalCheck(withSub){var bad=0,ex=[],nodes=0,path=[],OKS=[],sym=(symAll()===0),done=sym?new Uint8Array(nc):null,rB=sym?new Int32Array(nc):null,rN=sym?new Int32Array(nc):null;
function rec(x,bd,red,ply){nodes++;var ok=OKS[ply]||(OKS[ply]=mkOk()),lg=legalMoves(bd,red),i,e,n,ch,ids=[],my,b0,n0;
for(i=0;i<lg.length;i++){n=(lg[i][0]*9+lg[i][1])*90+lg[i][2]*9+lg[i][3];ok[n]=1;ids.push(n);}
for(e=nHead[x];e>=0;e=eNext[e]){n=eMove[e];
 ch=liveChild(e);
 if(!ok[n]){bad+=withSub?1+(ch>=0?subCount(ch):0):1;if(ex.length<5)ex.push({ply:ply,key:path.map(cOf).join(''),code:cOf(n)});continue;}
 if(ch>=0){
  if(sym){my=nMir[ch];if(my>=0&&my!==ch&&done[my]){bad+=rB[my];nodes+=rN[my];continue;}}
  b0=bad;n0=nodes;path.push(n);var nb=cl2(bd);applyMove(nb,decodeCode(cOf(n)));rec(ch,nb,!red,ply+1);path.pop();
  if(sym&&nMir[ch]>=0&&nMir[ch]!==ch){done[ch]=1;rB[ch]=bad-b0;rN[ch]=nodes-n0;}}}
for(i=0;i<ids.length;i++)ok[ids[i]]=0;}
rec(0,newBoard(),true,1);return {bad:bad,ex:ex,nodes:nodes};}
function symAll(){var st=[0],x,e,c,bad=0;while(st.length){x=st.pop();bad+=symBad(x);for(e=nHead[x];e>=0;e=eNext[e]){c=liveChild(e);if(c>=0)st.push(c);}}return bad;}
function keptSet(){var kept=new Uint8Array(nc),cmp=new Int8Array(nc),layer=[0],next,i,j,x,cs,e,n,cm,mk,ch;kept[0]=1;
function eqSub(c1,m1,dep){var e1,e2,k1,k2,has1,has2;
if(nCnt[c1]!==nCnt[m1])return false;
for(e1=nHead[c1],e2=nHead[m1];e1>=0&&e2>=0;e1=eNext[e1],e2=eNext[e2])if(eMove[e1]!==MIRN[eMove[e2]]||eW[e1]!==eW[e2])return false;
for(e1=nHead[c1],e2=nHead[m1];e1>=0&&e2>=0;e1=eNext[e1],e2=eNext[e2]){k1=eChild[e1];k2=eChild[e2];has1=k1>=0&&dep+1<MAXPLY_OUT;has2=k2>=0&&dep+1<MAXPLY_OUT;
if(has1!==has2)return false;if(has1&&!eqSub(k1,k2,dep+1))return false;}
return true;}
while(layer.length){next=[];
for(i=0;i<layer.length;i++){x=layer[i];cs=[];
for(e=nHead[x];e>=0;e=eNext[e]){ch=eChild[e];if(ch>=0&&nDep[ch]<MAXPLY_OUT)cs.push(e);}
if(cs.length>1)cs.sort(function(p,q2){return RANK[eMove[p]]-RANK[eMove[q2]];});
for(j=0;j<cs.length;j++){e=cs[j];ch=eChild[e];n=eMove[e];
cm=cmp[x]!==0?cmp[x]:(n===MIRN[n]?0:(RANK[MIRN[n]]<RANK[n]?-1:1));cmp[ch]=cm;mk=nMir[ch];
if(cm===-1&&mk>=0&&kept[mk]&&eqSub(ch,mk,nDep[ch]))continue;
kept[ch]=1;next.push(ch);}}
layer=next;}
return kept;}
function encodeV3(){if(nHead[0]<0&&nCnt[0]===0)return null;var kept=keptSet(),out=[],run=0;
function flush(){while(run>0){var t=Math.min(run,49);out.push(RUN3.charAt(t-1));run-=t;}}
function emit(x){var e,c,ch,has,f;for(e=nHead[x];e>=0;e=eNext[e]){c=cOf(eMove[e]);ch=eChild[e];has=ch>=0&&kept[ch]===1;f=c.charAt(0);
if(f!=='A'&&f!=='B')throw new Error('code');flush();out.push((has?f:(f==='A'?'C':'D'))+c.substr(1)+(eW[e]===3?'':eW[e]===-1?'-':String(eW[e])));
if(has){emit(ch);run++;}}}
emit(0);flush();return out.join('');}
return {nodeOf:nodeOfKey,ensure:ensureKey,made:function(){return madeCnt;},has:hasMove,bump:bumpMove,put:putMove,learnDone:learnDone,decode:decode,addPair:addPair,sortTouched:sortTouched,pathExists:pathExists,encode:encode,verifyWith:verifyWith,raw:raw,cutCount:cutCount,toLegacy:toLegacy,
nodes:function(){return dirty?stats().nodes:nc;},moves:function(){return dirty?stats().moves:mvCount;},maxPly:function(){return dirty?stats().maxPly:maxDep+1;},ver:function(){return ver;},
uid:function(){return uid;},begin:begin,end:end,undo:undoJ,seq:function(){return extSeq;},entries:entries,hasKey:hasKey,subOf:subOf,setW:setWeightPair,addM:addMovePair,remP:removePair,dead:deadOp,thin:thinOp,cap:capOp,hard:hardOp,illegal:illegalOp,legalCheck:legalCheck,symAll:symAll,encodeV3:encodeV3};}
function fromParts(parts){var f=create();var ok;try{ok=f.decode(parts);}catch(ex){return null;}return ok?f:null;}
function fromParts0(parts){return fromParts(parts);}
function encodeVerified(f){var parts=null,ex=null;try{parts=f.encode();}catch(e2){ex=e2;}
if(ex)return {fail:-2};if(parts===null)return {fail:-1};
var g=fromParts(parts);if(!g)return {fail:0,parts:parts,n:0,bad:-3,cut:f.cutCount()};
var v=f.verifyWith(g);return {parts:parts,n:v.n,bad:v.bad,cut:f.cutCount()};}
return {fromParts:fromParts,encodeVerified:encodeVerified,nOf:nOf};
})();
/* đọc book dạng 4 phần bằng lõi nhanh; trả null nếu không áp dụng được (khi đó dùng parseBook cũ) */
function parseBookFast(javaText){
var js=/\bb\.append\("/.test(javaText)?javaStrings(javaText):javaText,sp=/BKD\[(\d+)\]='([^']*)'/g,sm,spp=[],spi=[];
while((sm=sp.exec(js))){var pn=+sm[1];if(pn>=1&&pn<=NPARTS){spp[pn-1]=sm[2];if(spi.indexOf(pn)<0)spi.push(pn);}}
if(!spi.length)return null;
spi.sort(function(x,y){return x-y;});for(var pj=0;pj<NPARTS;pj++)if(spp[pj]===undefined)spp[pj]='';
var f=FBX.fromParts(spp);if(!f)return null;
return {fast:f,baseD:spp.slice(),split:true,partsIn:spi,partial:(spi.length<NPARTS)};}

/* mã hóa book đang giữ bằng lõi nhanh; trả cùng dạng với partsJs */
function fastPartsJs(book){
var r=FBX.encodeVerified(book.fast);
if(r.parts===undefined){book.fmtInfo={ok:false,n:book.fast.nodes(),bad:r.fail,v:5};return null;}
var parts=r.parts,js=[],len=0,k;
for(k=0;k<NPARTS;k++){len+=parts[k].length;js.push(k===0?PART1_HEAD+parts[0]+PART1_TAIL:"BKD["+(k+1)+"]='"+parts[k]+"';");}
book.fmtInfo={ok:r.bad===0,n:r.n,bad:r.bad,dataLen:len,v:5,cut:r.cut,sizes:parts.map(function(x){return x.length;})};
return {js:js,data:parts};}
/* nhập book học bằng lõi nhanh (cùng thuật toán với importLearned) */
function importLearnedFast(book,pos,opt){
var fb=book.fast,nOf2=FBX.nOf;
var st={total:0,dup:0,added:0,addedPath:0,skipLow:0,skipPly:0,skipCnt:0,illegal:0,newPos:0,weights:{},upd:0,updUp:0,updDn:0,updZero:0};var seen={};
var items=[],k,m;
for(k in pos){if(!validKey(k))continue;for(m in pos[k]){var v=pos[k][m];if(!v||v.length<2||!/^[A-Za-z0-9_-]{3}$/.test(m))continue;
items.push({k:k,m:m,s:+v[0]||0,c:+v[1]||0});}}
items.sort(function(a,b){return a.k.length-b.k.length||(a.k<b.k?-1:a.k>b.k?1:(a.m<b.m?-1:1));});
function lw(key,mv){var e=pos[key];if(e&&e[mv])return wOf(+e[mv][0]||0,+e[mv][1]||0);
var mk=mirrorKey(key),mm=mirrorCode(mv);e=pos[mk];if(e&&e[mm])return wOf(+e[mm][0]||0,+e[mm][1]||0);return null;}
function wOf(sc,ct){var W=Math.round((ct+sc)/2),L=Math.round((ct-sc)/2);return opt.gain*W-opt.loss*L;}
function has(key,mv){var x=fb.nodeOf(key);if(x>=0&&fb.has(x,nOf2(mv)))return true;
var y=fb.nodeOf(mirrorKey(key));return y>=0&&fb.has(y,nOf2(mirrorCode(mv)));}
function bump(key,mv,d){var x=fb.nodeOf(key);if(x<0)return false;return fb.bump(x,nOf2(mv),d);}
function put(key,mv,w){var x=fb.nodeOf(key);if(x<0){x=fb.ensure(key);if(x<0)throw new Error('vị trí lệch cấu trúc, hãy dùng chế độ cũ');st.newPos+=fb.made();}
return fb.put(x,nOf2(mv),w);}
function legalPath(codes){var bd=newBoard(),red=true;for(var i=0;i<codes.length;i++){var d=decodeCode(codes[i]),ok=false,L=legalMoves(bd,red);
for(var j=0;j<L.length;j++)if(L[j][0]===d[0]&&L[j][1]===d[1]&&L[j][2]===d[2]&&L[j][3]===d[3]){ok=true;break;}
if(!ok)return false;applyMove(bd,d);red=!red;}return true;}
for(var ii=0;ii<items.length;ii++){var it=items[ii];st.total++;
var ply=it.k.length/3+1,w=wOf(it.s,it.c);
var sq1=it.k+it.m,sq2=mirrorKey(it.k)+mirrorCode(it.m),cn=sq1<sq2?sq1:sq2;
if(seen[cn]){st.dup++;continue;}seen[cn]=1;
if(has(it.k,it.m)){
 if(opt.update){if(w===0){st.updZero++;continue;}
  var mk1=mirrorKey(it.k),mm1=mirrorCode(it.m),a1=bump(it.k,it.m,w);if(!(mk1===it.k&&mm1===it.m))a1=bump(mk1,mm1,w)||a1;
  if(a1){st.upd++;if(w>0)st.updUp++;else st.updDn++;continue;}}
 st.dup++;continue;}
if(ply>opt.maxPly){st.skipPly++;continue;}
if(it.c<opt.minCount){st.skipCnt++;continue;}
if(opt.positiveOnly&&w<=0){st.skipLow++;continue;}
var codes=[];for(var p=0;p<it.k.length;p+=3)codes.push(it.k.slice(p,p+3));codes.push(it.m);
if(!legalPath(codes)){st.illegal++;continue;}
var key='',did=false;
for(var q=0;q<codes.length;q++){var last=(q===codes.length-1),wq=last?w:lw(key,codes[q]);
if(!last&&has(key,codes[q])){key+=codes[q];continue;}
if(wq===null)wq=0;
var mkey=mirrorKey(key),mc=mirrorCode(codes[q]),a=put(key,codes[q],wq);
if(!(mkey===key&&mc===codes[q]))put(mkey,mc,wq);
if(a){if(last)did=true;else st.addedPath++;}
key+=codes[q];}
if(did){st.added++;st.weights[w]=(st.weights[w]||0)+1;}else st.dup++;}
st.bad=fb.learnDone();return st;}

return {FBX:FBX,parseBookFast:parseBookFast,fastPartsJs:fastPartsJs,importLearnedFast:importLearnedFast,learnFp:learnFp,partsJs:partsJs,parseParts:parseParts,compactEncodeParts:compactEncodeParts,PART_PLY:PART_PLY,NPARTS:NPARTS,MAXPLY_OUT:MAXPLY_OUT,listLearned:listLearned,importLearned:importLearned,parseCompact:parseCompact,detectFirst:detectFirst,parseRegistry:parseRegistry,mirrorMoves:mirrorMoves,mirrorCode:mirrorCode,mirrorKey:mirrorKey,pathExists:pathExists,gameId:gameId,sameSeq:sameSeq,symmetryBad:symmetryBad,decodeCode:decodeCode,detectResult:detectResult,code:code,newBoard:newBoard,legalMoves:legalMoves,inCheck:inCheck,applyMove:applyMove,fmtMove:fmtMove,parseMoves:parseMoves,resolve:resolve,playGame:playGame,javaStrings:javaStrings,parseBook:parseBook,addGame:addGame,sortEntries:sortEntries,bookJs:bookJs,toJava:toJava,toAsset:toAsset,toAsset:toAsset,validKey:validKey,parseCompact:parseCompact,compactEncode:compactEncode,compactVerify:compactVerify};
})();
