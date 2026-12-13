// KamiNNUE (v23) - mang danh gia: 1260 dac trung -> 2 x NN_H (accumulator, cap nhat tang dan) -> 32 -> 1.
// File nay duoc engine.cpp #include BEN TRONG namespace an danh cua kami. Dinh dang file mang: xem nnue/README.md.
//  - Dac trung (goc nhin c: 0 = Do, 1 = Den): (khac_phe*7 + loai-1)*90 + o, o lat 180 do (89-o) khi c = 1.
//  - Dau vao lop 1 = [acc cua ben dang di, acc cua ben kia], moi phan tu kep vao 0..255 (CReLU).
//  - Tat ca so nguyen: ftw/ftb scale 255 (int16), w1 scale 64 (int8), w2 scale 64 (int16); dau ra nhan outScale (centipawn).
#ifndef KAMI_NN_H
#define KAMI_NN_H 256
#endif
const int NN_IN=1260, NN_H=KAMI_NN_H, NN_L1=32, NN_QA=255, NN_QB=64;
#ifndef KAMI_NN_LZM
#define KAMI_NN_LZM 250
#endif
const int NN_CLAMP=4000;                       // gioi han diem mang (cp), doi xung
static_assert(NN_QB==64,"nnEval dung >>6");
struct NNet{
  int32_t outScale=400;
  int16_t ftb[NN_H]; int32_t b1[NN_L1]; int16_t w2[NN_L1]; int32_t b2=0;
  int16_t* ftw=nullptr;                        // [NN_IN][NN_H]
  int8_t*  w1t=nullptr;                        // [2*NN_H][NN_L1]
};
NNet* NN=nullptr; bool NN_ON=false;
int NN_LZM=KAMI_NN_LZM;                       // bien do "lazy eval" khi dung mang (cp); 0 = tat. Xem evL.
struct NNDelta{int16_t f,t,pc,cp;};            // nuoc di can ap vao accumulator (cap nhat luoi: chi khi can danh gia)
int16_t FI[2][16][90];
struct FiInit{FiInit(){
  for(int c=0;c<2;c++)for(int code=0;code<16;code++)for(int sq=0;sq<90;sq++){
    int s=code>>3,t=code&7;
    if(code==0||t<1||t>7){FI[c][code][sq]=-1;continue;}
    int rel=(s!=c)?1:0,q=c?89-sq:sq;
    FI[c][code][sq]=(int16_t)((rel*7+(t-1))*90+q);}}} fiInit_;
inline void nnRefresh(const int8_t*B,int16_t acc[2][NN_H]){
  for(int c=0;c<2;c++){
    memcpy(acc[c],NN->ftb,sizeof(int16_t)*NN_H);
    for(int sq=0;sq<90;sq++){int code=B[sq];if(!code)continue;int f=FI[c][code][sq];if(f<0)continue;
      const int16_t*w=NN->ftw+(size_t)f*NN_H;for(int k=0;k<NN_H;k++)acc[c][k]=(int16_t)(acc[c][k]+w[k]);}}}
inline void nnMake(const int16_t(*src)[NN_H],int16_t(*dst)[NN_H],int f,int t,int pc,int cp){
  for(int c=0;c<2;c++){
    const int16_t*wf=NN->ftw+(size_t)FI[c][pc][f]*NN_H,*wt=NN->ftw+(size_t)FI[c][pc][t]*NN_H;
    const int16_t*s=src[c];int16_t*d=dst[c];
    if(cp){const int16_t*wc=NN->ftw+(size_t)FI[c][cp][t]*NN_H;for(int k=0;k<NN_H;k++)d[k]=(int16_t)(s[k]-wf[k]+wt[k]-wc[k]);}
    else for(int k=0;k<NN_H;k++)d[k]=(int16_t)(s[k]-wf[k]+wt[k]);}}
// diem theo goc nhin DO (+ = Do hon), tinh tu accumulator; stm = ben dang di (0 Do, 1 Den)
inline double nnEvalRed(const int16_t(*acc)[NN_H],int stm){
  uint8_t a[2*NN_H];
  const int16_t*as=acc[stm],*ao=acc[stm^1];
  for(int k=0;k<NN_H;k++){int v=as[k];a[k]=(uint8_t)(v<0?0:(v>NN_QA?NN_QA:v));v=ao[k];a[NN_H+k]=(uint8_t)(v<0?0:(v>NN_QA?NN_QA:v));}
  int32_t s[NN_L1];for(int j=0;j<NN_L1;j++)s[j]=NN->b1[j];
  for(int i=0;i<2*NN_H;i++){int ai=a[i];if(!ai)continue;const int8_t*w=NN->w1t+(size_t)i*NN_L1;for(int j=0;j<NN_L1;j++)s[j]+=ai*(int)w[j];}
  int32_t out=NN->b2;
  for(int j=0;j<NN_L1;j++){int z=s[j];z=z<0?0:(z>NN_QA*NN_QB?NN_QA*NN_QB:z);out+=(z>>6)*(int)NN->w2[j];}
  int64_t cp=(int64_t)out*NN->outScale/(NN_QA*NN_QB);
  if(cp>NN_CLAMP)cp=NN_CLAMP;if(cp<-NN_CLAMP)cp=-NN_CLAMP;
  double v=(double)cp;return stm==0?v:-v;}
bool nnParse(const uint8_t*d,size_t n,NNet*&out){
  const size_t HDR=32;
  const size_t need=HDR+2*(size_t)NN_H+2*(size_t)NN_IN*NN_H+4*(size_t)NN_L1+(size_t)2*NN_H*NN_L1+2*(size_t)NN_L1+4;
  if(!d||n<HDR)return false;
  uint32_t ver,nin,nh,nl1;int32_t osc;
  if(memcmp(d,"KNN1",4)!=0)return false;
  memcpy(&ver,d+4,4);memcpy(&nin,d+8,4);memcpy(&nh,d+12,4);memcpy(&nl1,d+16,4);memcpy(&osc,d+20,4);
  if(ver!=1||nin!=(uint32_t)NN_IN||nh!=(uint32_t)NN_H||nl1!=(uint32_t)NN_L1||osc<=0||osc>100000)return false;
  if(n!=need)return false;
  NNet*nn=new NNet();nn->outScale=osc;
  nn->ftw=(int16_t*)malloc(sizeof(int16_t)*(size_t)NN_IN*NN_H);nn->w1t=(int8_t*)malloc((size_t)2*NN_H*NN_L1);
  if(!nn->ftw||!nn->w1t){free(nn->ftw);free(nn->w1t);delete nn;return false;}
  const uint8_t*p=d+HDR;
  memcpy(nn->ftb,p,2*(size_t)NN_H);p+=2*(size_t)NN_H;
  memcpy(nn->ftw,p,2*(size_t)NN_IN*NN_H);p+=2*(size_t)NN_IN*NN_H;
  memcpy(nn->b1,p,4*(size_t)NN_L1);p+=4*(size_t)NN_L1;
  memcpy(nn->w1t,p,(size_t)2*NN_H*NN_L1);p+=(size_t)2*NN_H*NN_L1;
  memcpy(nn->w2,p,2*(size_t)NN_L1);p+=2*(size_t)NN_L1;
  memcpy(&nn->b2,p,4);
  out=nn;return true;}
