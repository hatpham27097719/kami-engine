// kami_gen - sinh du lieu huan luyen NNUE bang tu dau (engine tu dau voi chinh no).
// Moi vi tri "yen tinh" (khong dang bi chieu, nuoc tot nhat khong phai an quan, |diem| <= maxsc) ghi 48 byte:
//   [0..44]  45 byte = 90 nibble ma quan (0 = trong; 1..7 Do RNBAKCP; 9..15 Den), o 2i o nibble thap, o 2i+1 o nibble cao
//   [45..46] int16 little-endian: diem tim kiem, goc nhin BEN DANG DI (centipawn)
//   [47]     bit0 = ben dang di (0 Do, 1 Den); bit1-2 = ket qua van (0 thua, 1 hoa, 2 thang) goc nhin ben dang di
// dung: kami_gen --out f.bin [--games N] [--minutes M] [--depth 8] [--seed 1] [--rnd 8] [--nnue net.bin | --hce]
//                [--hash 16] [--cap 30000] [--maxsc 1500] [--win 900]
#include "../engine.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <map>
#include <random>
#include <chrono>
using namespace kami;
using std::string; using std::vector;
static const char* START="rnbakabnr..........c.....c.p.p.p.p.p..................P.P.P.P.P.C.....C..........RNBAKABNR";
static const char* CH_="RNBAKCP";
static int codeOf(char ch){for(int i=0;i<7;i++){if(ch==CH_[i])return i+1;if(ch==CH_[i]+32)return i+9;}return 0;}
static void applyMv(string&b,int m){int f=m&127,t=m>>7;b[t]=b[f];b[f]='.';}
struct Rec{string b;bool red;int sc;};
int main(int argc,char**argv){
  string out,nnue;int games=1<<30,depth=8,seed=1,rnd=8,hash=16,cap=30000,maxsc=1500,win=900;double minutes=0;bool hce=false;
  for(int i=1;i<argc;i++){string a=argv[i];auto nx=[&]()->const char*{return i+1<argc?argv[++i]:"";};
    if(a=="--out")out=nx();else if(a=="--games")games=atoi(nx());else if(a=="--minutes")minutes=atof(nx());
    else if(a=="--depth")depth=atoi(nx());else if(a=="--seed")seed=atoi(nx());else if(a=="--rnd")rnd=atoi(nx());
    else if(a=="--nnue")nnue=nx();else if(a=="--hce")hce=true;else if(a=="--hash")hash=atoi(nx());
    else if(a=="--cap")cap=atoi(nx());else if(a=="--maxsc")maxsc=atoi(nx());else if(a=="--win")win=atoi(nx());
    else{fprintf(stderr,"tham so la: %s\n",a.c_str());return 2;}}
  if(out.empty()){fprintf(stderr,"thieu --out\n");return 2;}
  init();setThreads(1);setHashMB(hash);
  if(hce)nnueEnable(false);
  else if(!nnue.empty()){if(!nnueLoadFile(nnue.c_str())){fprintf(stderr,"khong nap duoc mang %s\n",nnue.c_str());return 3;}}
  fprintf(stderr,"nhan danh gia: %s\n",nnueActive()?"NNUE":"HCE (ham tay)");
  FILE*fo=fopen(out.c_str(),"ab");if(!fo){perror("mo file");return 4;}
  std::mt19937 rng(seed*7919+13);
  auto t0=std::chrono::steady_clock::now();
  auto el=[&]{return std::chrono::duration<double>(std::chrono::steady_clock::now()-t0).count();};
  long long nrec=0;int W=0,D=0,L=0,g=0;
  for(;g<games;g++){
    if(minutes>0&&el()>minutes*60)break;
    string b=START;bool red=true;
    int nr=rnd>2?rnd-(int)(rng()%3):rnd;                      // so nuoc ngau nhien dau van: rnd-2..rnd
    for(int k=0;k<nr;k++){int mv[200];int n=legalMoves(b.c_str(),red,mv);if(!n)break;applyMv(b,mv[rng()%n]);red=!red;}
    ttClear();clearHeur();
    int ply=nr;vector<int32_t> H1,H2;vector<uint8_t> CH,CP;
    auto push=[&](bool cp_,bool r){int32_t a,c;int ck;posInfo(b.c_str(),r,&a,&c,&ck);H1.push_back(a);H2.push_back(c);CH.push_back((uint8_t)ck);CP.push_back(cp_);};
    push(false,red);
    std::map<string,int> seen;vector<Rec> recs;int res=0,stR=0,stB=0,quiet=0;
    for(int p=0;p<300;p++){
      int mv[200];int n=legalMoves(b.c_str(),red,mv);
      if(!n){res=red?-1:1;break;}
      Rep rp{(int)H1.size()-1,H1.data(),H2.data(),CH.data(),CP.data()};
      Result q=search(b.c_str(),red,mv,nullptr,n,depth,cap,0,0,0,ply,&rp);
      if(!q.mv){res=red?-1:1;break;}
      bool isCap=b[q.mv>>7]!='.';
      if(!q.only&&n>=2&&!CH.back()&&!isCap&&q.sc<=maxsc&&q.sc>=-maxsc)recs.push_back(Rec{b,red,(int)q.sc});
      int&st=red?stR:stB;st=(q.sc>=win)?st+1:0;if(st>=4){res=red?1:-1;break;}
      applyMv(b,q.mv);red=!red;ply++;quiet=isCap?0:quiet+1;push(isCap,red);
      if(++seen[b+(red?"r":"b")]>=3){res=0;break;}
      if(quiet>=120){res=0;break;}}
    if(res>0)W++;else if(res<0)L++;else D++;
    for(const Rec&r:recs){
      unsigned char buf[48];memset(buf,0,sizeof buf);
      for(int sq=0;sq<90;sq++){int c=codeOf(r.b[sq]);buf[sq>>1]|=(unsigned char)(c<<((sq&1)*4));}
      int16_t s=(int16_t)r.sc;buf[45]=(unsigned char)(s&255);buf[46]=(unsigned char)((s>>8)&255);
      int mres=r.red?res:-res;buf[47]=(unsigned char)((r.red?0:1)|((mres+1)<<1));
      fwrite(buf,1,48,fo);nrec++;}
    fflush(fo);
    if((g+1)%10==0)fprintf(stderr,"van %d: %lld vi tri, Do %d hoa %d Den %d, %.0f s\n",g+1,nrec,W,D,L,el());}
  fclose(fo);
  fprintf(stderr,"XONG: %d van, %lld vi tri, Do thang %d, hoa %d, Den thang %d, %.0f s\n",g,nrec,W,D,L,el());
  return 0;}
