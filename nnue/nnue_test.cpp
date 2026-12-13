// Kiem thu NNUE tren may chu:  nnue_test net.bin positions.txt
//  - positions.txt: moi dong "<90 ky tu ban co> <1 = Do di | 0 = Den di>"; in diem (goc nhin ben dang di) de so voi numpy
//  - chay nnueSelfTest tren vai ban co
#include "../engine.h"
#include <cstdio>
#include <cstring>
#include <string>
#include <fstream>
#include <sstream>
#include <vector>
using namespace kami;
int main(int argc,char**argv){
  if(argc<3){fprintf(stderr,"dung: nnue_test net.bin positions.txt\n");return 2;}
  init();
  if(!nnueLoadFile(argv[1])){fprintf(stderr,"khong nap duoc mang\n");return 3;}
  std::ifstream in(argv[2]);std::string line;std::vector<std::string> bs;std::vector<int> rs;
  while(std::getline(in,line)){std::istringstream ss(line);std::string b;int r;if(ss>>b>>r){bs.push_back(b);rs.push_back(r);}}
  for(size_t i=0;i<bs.size();i++){
    double v=evalPos(bs[i].c_str(),rs[i]!=0,0,0);   // goc nhin ben dang di, khong tinh phat chieu
    printf("EV %zu %d\n",i,(int)v);}
  int bad=0;
  for(size_t i=0;i<bs.size()&&i<40;i++)bad+=nnueSelfTest(bs[i].c_str(),rs[i]!=0,60,(unsigned)(i+1));
  printf("SELFTEST bad=%d\n",bad);
  return bad?1:0;}
