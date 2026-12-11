#include "engine.cpp"   // truy cap Worker de kiem tra cong don tang dan
#include <random>
using namespace kami;
#pragma pack(push,1)
struct Rec{char b[90];uint8_t stm;int8_t res;int16_t sc;};
#pragma pack(pop)
int main(int argc,char**argv){
  init();
  if(!nnueLoadFile(argv[1])){printf("LOAD FAIL\n");return 1;}
  FILE*f=fopen(argv[2],"rb");std::vector<Rec> R(400);size_t n=fread(R.data(),sizeof(Rec),400,f);fclose(f);
  FILE*g=fopen("ref_eval.txt","r");double mx=0;
  for(size_t i=0;i<n;i++){double ref;fscanf(g,"%lf",&ref);std::string b(R[i].b,90);double e=nnueEvalStm(b.c_str(),R[i].stm==0);double d=fabs(e-ref);if(d>mx)mx=d;}
  printf("so ban ghi %zu  sai lech toi da C++ vs numpy: %.4f (don vi diem)\n",n,mx);
  // incremental vs refresh
  nnueEnable(true);Worker w;std::mt19937 rng(7);long bad=0,chk=0;double maxd=0;
  for(int t=0;t<300;t++){
    std::string b(R[t].b,90);w.setup(b.c_str(),R[t].stm==0);
    int stack[40];int depth=0;
    for(int k=0;k<30;k++){
      int mvv[200];int c=0;int cnt=w.gen(depth,false);for(int i=0;i<cnt;i++){mvv[c++]=w.MVS[depth*MS+i];}
      if(!c)break;int m=mvv[rng()%c];
      if(rng()%3==0&&depth>0){w.um(stack[depth-1],depth-1);depth--;continue;}
      w.mk(m,depth);stack[depth++]=m;
      // so sanh ACC voi tinh lai tu dau
      float a0[2][NNHMAX];memcpy(a0,w.ACC,sizeof a0);w.nnRefresh();
      for(int P=0;P<2;P++)for(int h=0;h<g_nn.H;h++){double d=fabs(a0[P][h]-w.ACC[P][h]);if(d>maxd)maxd=d;}
      chk++;
    }
    while(depth>0){w.um(stack[depth-1],depth-1);depth--;}
    // sau khi go het: ACC phai bang luc dau
    float a1[2][NNHMAX];memcpy(a1,w.ACC,sizeof a1);w.nnRefresh();
    for(int P=0;P<2;P++)for(int h=0;h<g_nn.H;h++){if(fabs(a1[P][h]-w.ACC[P][h])>1e-3)bad++;}
  }
  printf("kiem tra cong don: %ld buoc, lech toi da %.2e, sai sau khi go het: %ld\n",chk,maxd,bad);
}
