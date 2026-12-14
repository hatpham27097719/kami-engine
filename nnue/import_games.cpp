// kami_import - nhap kho van co co ket qua thang/thua thanh du lieu huan luyen NNUE (cung dinh dang 48 byte voi kami_gen).
// Moi van: phat lai tung nuoc (kiem tra hop le), voi vi tri "yen tinh" thi cho engine tim kiem do sau co dinh de lay DIEM,
// con KET QUA lay tu van co that. => mang hoc ca diem tim kiem lan ket qua cua cac van nguoi/engine khac.
// Dinh dang file van (moi van 1 dong; dong trong hoac bat dau bang # bi bo qua):
//      <ket qua> <nuoc1> <nuoc2> <nuoc3> ...
//   ket qua: 1-0 | red  (Do thang);  0-1 | black (Den thang);  1/2-1/2 | draw (hoa)
//   nuoc:    toa do ICCS, vd. h2e2 b9c7 (cot a-i tu trai sang phai theo phia Do; hang 0 = hang duoi cung cua Do, 9 = hang cua Den). Do di truoc,
//            tru khi ngay sau ket qua co the "@black" (Den di truoc).
// dung: kami_import --out f.bin [--depth 8] [--repeat 3] [--shard 0 --nshards 1] [--nnue net.bin | --hce] [--hash 16]
//                   [--maxsc 1500] [--skip 0] [--stride 1] [--maxplies 200] van1.txt van2.txt ...
#include "../engine.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <fstream>
#include <sstream>
#include <unordered_set>
#include <chrono>
using namespace kami;
using std::string; using std::vector;
static const char* START="rnbakabnr..........c.....c.p.p.p.p.p..................P.P.P.P.P.C.....C..........RNBAKABNR";
static const char* CH_="RNBAKCP";
static int codeOf(char ch){for(int i=0;i<7;i++){if(ch==CH_[i])return i+1;if(ch==CH_[i]+32)return i+9;}return 0;}
static bool parseMove(const string&tok,int&m){
  string s;for(char c:tok)if(isalnum((unsigned char)c))s+=c;
  if(s.size()!=4)return false;
  auto file=[](char c){c=(char)tolower((unsigned char)c);return(c>='a'&&c<='i')?c-'a':-1;};
  auto rank=[](char c){return(c>='0'&&c<='9')?c-'0':-1;};
  int c1=file(s[0]),r1=rank(s[1]),c2=file(s[2]),r2=rank(s[3]);
  if(c1<0||r1<0||c2<0||r2<0)return false;
  int f=(9-r1)*9+c1,t=(9-r2)*9+c2;m=f|(t<<7);return true;}
static int parseResult(string t){
  for(char&c:t)c=(char)tolower((unsigned char)c);
  if(t=="1-0"||t=="red"||t=="r"||t=="w")return 1;
  if(t=="0-1"||t=="black"||t=="b")return -1;
  if(t=="1/2-1/2"||t=="0.5-0.5"||t=="draw"||t=="d"||t=="=")return 0;
  return 99;}
struct Rec{string b;bool red;int sc;};
int main(int argc,char**argv){
  string out,nnue;vector<string> files;int depth=8,repeat=1,shard=0,nshards=1,hash=16,maxsc=1500,skip=0,stride=1,maxplies=200,cap=30000;bool hce=false;
  for(int i=1;i<argc;i++){string a=argv[i];auto nx=[&]()->const char*{return i+1<argc?argv[++i]:"";};
    if(a=="--out")out=nx();else if(a=="--depth")depth=atoi(nx());else if(a=="--repeat")repeat=atoi(nx());
    else if(a=="--shard")shard=atoi(nx());else if(a=="--nshards")nshards=atoi(nx());else if(a=="--nnue")nnue=nx();
    else if(a=="--hce")hce=true;else if(a=="--hash")hash=atoi(nx());else if(a=="--maxsc")maxsc=atoi(nx());
    else if(a=="--skip")skip=atoi(nx());else if(a=="--stride")stride=atoi(nx());else if(a=="--maxplies")maxplies=atoi(nx());
    else if(a.size()>2&&a[0]=='-'&&a[1]=='-'){fprintf(stderr,"tham so la: %s\n",a.c_str());return 2;}
    else files.push_back(a);}
  if(out.empty()||files.empty()){fprintf(stderr,"dung: kami_import --out f.bin [tuy chon] van1.txt ...\n");return 2;}
  if(repeat<1)repeat=1;if(stride<1)stride=1;if(nshards<1)nshards=1;
  init();setThreads(1);setHashMB(hash);
  if(hce)nnueEnable(false);
  else if(!nnue.empty()){if(!nnueLoadFile(nnue.c_str())){fprintf(stderr,"khong nap duoc mang %s\n",nnue.c_str());return 3;}}
  fprintf(stderr,"nhan danh gia: %s | do sau %d | shard %d/%d\n",nnueActive()?"NNUE":"HCE (ham tay)",depth,shard,nshards);
  FILE*fo=fopen(out.c_str(),"ab");if(!fo){perror("mo file");return 4;}
  auto t0=std::chrono::steady_clock::now();
  auto el=[&]{return std::chrono::duration<double>(std::chrono::steady_clock::now()-t0).count();};
  std::unordered_set<unsigned long long> seen;
  long long gidx=0,gused=0,gbad=0,gskip=0,nsearched=0,nrec=0;int W=0,D=0,L=0;
  for(const string&fn:files){
    std::ifstream in(fn);if(!in){fprintf(stderr,"khong mo duoc %s\n",fn.c_str());continue;}
    string line;
    while(std::getline(in,line)){
      std::istringstream ss(line);string tok;if(!(ss>>tok)||tok[0]=='#')continue;
      long long myIdx=gidx++;if(myIdx%nshards!=shard)continue;
      int res=parseResult(tok);if(res==99){gskip++;continue;}
      vector<int> mvs;bool ok=true,blackFirst=false;
      while(ss>>tok){if(mvs.empty()&&tok=="@black"){blackFirst=true;continue;}int m;if(!parseMove(tok,m)){ok=false;break;}mvs.push_back(m);}
      if(!ok||mvs.empty()){gskip++;continue;}
      // phat lai van
      string b=START;bool red=!blackFirst;ttClear();clearHeur();
      vector<int32_t> H1,H2;vector<uint8_t> CH,CP;
      auto push=[&](bool cp_){int32_t a,c;int ck;posInfo(b.c_str(),red,&a,&c,&ck);H1.push_back(a);H2.push_back(c);CH.push_back((uint8_t)ck);CP.push_back(cp_);};
      push(false);
      vector<Rec> recs;bool bad=false;
      for(size_t p=0;p<mvs.size()&&(int)p<maxplies;p++){
        int mv[200];int n=legalMoves(b.c_str(),red,mv);bool legal=false;
        for(int i=0;i<n;i++)if(mv[i]==mvs[p]){legal=true;break;}
        if(!legal){bad=true;break;}
        if((int)p>=skip&&(int)p%stride==0){
          int32_t h1,h2;int ck;posInfo(b.c_str(),red,&h1,&h2,&ck);
          unsigned long long key=((unsigned long long)(uint32_t)h1<<32)|(uint32_t)h2;if(red)key^=0x9E3779B97F4A7C15ULL;
          if(!ck&&n>=2&&seen.insert(key).second){
            Rep rp{(int)H1.size()-1,H1.data(),H2.data(),CH.data(),CP.data()};
            Result q=search(b.c_str(),red,mv,nullptr,n,depth,cap,0,0,0,(int)p,&rp);nsearched++;
            bool isCap=q.mv&&b[q.mv>>7]!='.';
            if(!q.only&&q.mv&&!isCap&&q.sc<=maxsc&&q.sc>=-maxsc)recs.push_back(Rec{b,red,(int)q.sc});}}
        int f=mvs[p]&127,t=mvs[p]>>7;bool isCapP=b[t]!='.';
        b[t]=b[f];b[f]='.';red=!red;push(isCapP);}
      if(bad){gbad++;}
      gused++;if(res>0)W++;else if(res<0)L++;else D++;
      for(const Rec&r:recs){
        unsigned char buf[48];memset(buf,0,sizeof buf);
        for(int sq=0;sq<90;sq++){int c=codeOf(r.b[sq]);buf[sq>>1]|=(unsigned char)(c<<((sq&1)*4));}
        int16_t s=(int16_t)r.sc;buf[45]=(unsigned char)(s&255);buf[46]=(unsigned char)((s>>8)&255);
        int mres=r.red?res:-res;buf[47]=(unsigned char)((r.red?0:1)|((mres+1)<<1));
        for(int k=0;k<repeat;k++){fwrite(buf,1,48,fo);}nrec+=repeat;}
      fflush(fo);
      if(gused%50==0)fprintf(stderr,"%lld van (%lld loi nuoc di), %lld vi tri da tim, %lld ban ghi, %.0f s\n",gused,gbad,nsearched,nrec,el());}}
  fclose(fo);
  fprintf(stderr,"XONG: %lld van dung (Do thang %d, hoa %d, Den thang %d), %lld van bo qua (sai dinh dang), %lld van co nuoc di khong hop le (chi dung phan truoc do), %lld vi tri tim kiem, %lld ban ghi (x%d lap), %.0f s\n",
    gused,W,D,L,gskip,gbad,nsearched,nrec,repeat,el());
  return 0;}
