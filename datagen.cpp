// datagen: tu dau engine voi chinh no, ghi (the co, ben di, diem tim kiem, ket qua) de huan luyen NNUE.
// dung: datagen <so_van> <ms_moi_nuoc> <do_sau_toi_da> <seed> <file_ra> [so_nuoc_ngau_nhien_dau_van=8] [file_nnue]
// Moi ban ghi 94 byte: board[90] (ky tu RNBAKCP rnbakcp '.'), stm(0 do/1 den), res(-1/0/1 tu goc stm), score(int16, goc stm, centipawn cua engine)
#include "engine.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <map>
#include <random>
using std::string; using std::vector;
static const char* START="rnbakabnr..........c.....c.p.p.p.p.p..................P.P.P.P.P.C.....C..........RNBAKABNR";
#pragma pack(push,1)
struct Rec{char b[90];uint8_t stm;int8_t res;int16_t sc;};
#pragma pack(pop)
static_assert(sizeof(Rec)==94,"rec");
static void apply(string&b,int m){int f=m&127,t=m>>7;b[t]=b[f];b[f]='.';}
int main(int argc,char**argv){
  if(argc<6){fprintf(stderr,"dung: datagen so_van ms depth seed out [rnd=8]\n");return 2;}
  int games=atoi(argv[1]),cap=atoi(argv[2]),maxD=atoi(argv[3]),seed=atoi(argv[4]);const char*out=argv[5];int rndMax=argc>6?atoi(argv[6]):8;
  kami::init();kami::setThreads(1);kami::setHashMB(32);
  if(argc>7&&argv[7][0]){if(!kami::nnueLoadFile(argv[7])||!kami::nnueEnable(true)){fprintf(stderr,"khong nap duoc mang %s\n",argv[7]);return 3;}fprintf(stderr,"dung mang NNUE: %s\n",argv[7]);}
  std::mt19937 rng(seed);FILE*fo=fopen(out,"ab");if(!fo){perror("out");return 1;}
  long total=0;int W=0,D=0,L=0;
  for(int g=0;g<games;g++){
    string b=START;bool red=true;int ply=0;int mv[200];
    int rnd=4+(int)(rng()%(rndMax-3)); if(rnd%2)rnd++;   // so nuoc ngau nhien chan => luon do di truoc khi engine vao cuoc
    for(int k=0;k<rnd;k++){int n=kami::legalMoves(b.c_str(),red,mv);if(!n)break;apply(b,mv[rng()%n]);red=!red;ply++;}
    kami::ttClear();kami::clearHeur();
    vector<int32_t> H1,H2;vector<uint8_t> CH,CP;
    auto push=[&](bool cp_,bool r){int32_t a,c;int ck;kami::posInfo(b.c_str(),r,&a,&c,&ck);H1.push_back(a);H2.push_back(c);CH.push_back(ck);CP.push_back(cp_);};
    push(false,red);std::map<string,int> seen;vector<Rec> recs;vector<int> recRed;int res=0,streak[2]={0,0};
    for(int p=0;p<240;p++){
      int n=kami::legalMoves(b.c_str(),red,mv);
      if(!n){res=red?-1:1;break;}                       // het nuoc di = thua (khong chieu het van la thua trong co tuong)
      kami::Rep rp{(int)H1.size()-1,H1.data(),H2.data(),CH.data(),CP.data()};
      kami::Result q=kami::search(b.c_str(),red,mv,nullptr,n,maxD,cap,0,0,0,ply,&rp);
      if(!q.mv){res=red?-1:1;break;}
      int side=red?0:1;double sc=q.sc;
      int32_t a,c;int chk;kami::posInfo(b.c_str(),red,&a,&c,&chk);
      bool cap_=b[q.mv>>7]!='.';
      if(p>=0&&!chk&&!cap_&&sc>-2000&&sc<2000&&n>1&&q.d>=4){
        Rec r;memcpy(r.b,b.data(),90);r.stm=side;r.res=0;r.sc=(int16_t)sc;recs.push_back(r);}
      streak[side]=(sc>=700)?streak[side]+1:0; if(streak[side]>=4){res=red?1:-1;break;}
      apply(b,q.mv);red=!red;ply++;push(cap_,red);
      if(++seen[b+(red?"r":"b")]>=3){res=0;break;}
    }
    // res tinh theo goc DO: +1 do thang. doi sang goc stm cua tung ban ghi
    for(auto&r:recs){r.res=(int8_t)(r.stm==0?res:-res);}
    if(!recs.empty())fwrite(recs.data(),sizeof(Rec),recs.size(),fo);
    total+=recs.size();if(res==1)W++;else if(res==-1)L++;else D++;
    if((g+1)%10==0){fflush(fo);fprintf(stderr,"van %d/%d  ban ghi %ld  (do thang %d hoa %d den thang %d)\n",g+1,games,total,W,D,L);}
  }
  fclose(fo);printf("XONG van=%d ban_ghi=%ld\n",games,total);return 0;}
