// KamiNNUE (v22-nnue) - mang danh gia: 1260 dac trung -> 2 x NN_H (accumulator, cap nhat tang dan) -> 32 -> 1.
// File nay duoc engine.cpp #include BEN TRONG namespace an danh cua kami. Dinh dang file mang: xem nnue/README.md.
//  - Dac trung (goc nhin c: 0 = Do, 1 = Den): (khac_phe*7 + loai-1)*90 + o, o lat 180 do (89-o) khi c = 1.
//  - Dau vao lop 1 = [acc cua ben dang di, acc cua ben kia], moi phan tu kep vao 0..255 (CReLU).
//  - Ket qua so nguyen CHINH XAC nhu nhau o moi nhanh (scalar / NEON / UDOT): chi khac cach tinh (NEON: u8*u8 voi trong so +128 roi tru 128*tong activation).
//  - File mang v1 va v2 deu nap duoc, quy ve cung 1 dang noi bo: z = clamp((T*m1 + c1) >> NN_SH, 0, 255) voi T = sum(a*w1) (v1: m1 = 2^(SH-6), c1 = b1<<(SH-6), khop tung bit).
//    v2: FT thang 255<<ftShift (lam tron khi doi ve 0..255), lop 1 int8 thang RIENG tung dau ra, lop cuoi thang 1024.
//  - Tat ca so nguyen: ftw/ftb scale 255 (int16), w1 scale 64 (int8), w2 scale 64 (int16); dau ra nhan outScale (centipawn).
#ifndef KAMI_NN_H
#define KAMI_NN_H 256
#endif
const int NN_IN=1260, NN_H=KAMI_NN_H, NN_L1=32, NN_QA=255, NN_QB=64, NN_SH=24, NN_W2S=1024;
#ifndef KAMI_NN_LZM
#define KAMI_NN_LZM 0
#endif
const int NN_CLAMP=4000;                       // gioi han diem mang (cp), doi xung
static_assert(NN_H%32==0,"NN_H phai chia het cho 32");
struct NNet{
  int32_t outScale=400;
  int16_t ftb[NN_H]; int ftShift=0;             // thang FT = 255<<ftShift
  int32_t m1[NN_L1]; int64_t c1[NN_L1];          // lop 1: z = clamp((T*m1 + c1) >> NN_SH, 0, 255)
  int32_t w2[NN_L1]; int64_t b2=0;               // lop cuoi (thang NN_W2S)
  int16_t* ftw=nullptr;                        // [NN_IN][NN_H]
  int8_t*  w1t=nullptr;                        // [2*NN_H][NN_L1]   (nhanh scalar)
  uint8_t* w1u=nullptr;                        // [NN_L1][2*NN_H], gia tri w+128 (nhanh NEON)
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
      const int16_t*w=NN->ftw+(size_t)f*NN_H;
#ifdef KAMI_NN_NEON
      for(int k=0;k<NN_H;k+=8)vst1q_s16(acc[c]+k,vaddq_s16(vld1q_s16(acc[c]+k),vld1q_s16(w+k)));
#else
      for(int k=0;k<NN_H;k++)acc[c][k]=(int16_t)(acc[c][k]+w[k]);
#endif
    }}}
inline void nnMake(const int16_t(*src)[NN_H],int16_t(*dst)[NN_H],int f,int t,int pc,int cp){
  for(int c=0;c<2;c++){
    const int16_t*wf=NN->ftw+(size_t)FI[c][pc][f]*NN_H,*wt=NN->ftw+(size_t)FI[c][pc][t]*NN_H;
    const int16_t*s=src[c];int16_t*d=dst[c];
#ifdef KAMI_NN_NEON
    if(cp){const int16_t*wc=NN->ftw+(size_t)FI[c][cp][t]*NN_H;
      for(int k=0;k<NN_H;k+=8){int16x8_t r=vsubq_s16(vld1q_s16(s+k),vld1q_s16(wf+k));r=vaddq_s16(r,vld1q_s16(wt+k));r=vsubq_s16(r,vld1q_s16(wc+k));vst1q_s16(d+k,r);}}
    else for(int k=0;k<NN_H;k+=8){int16x8_t r=vsubq_s16(vld1q_s16(s+k),vld1q_s16(wf+k));r=vaddq_s16(r,vld1q_s16(wt+k));vst1q_s16(d+k,r);}
#else
    if(cp){const int16_t*wc=NN->ftw+(size_t)FI[c][cp][t]*NN_H;for(int k=0;k<NN_H;k++)d[k]=(int16_t)(s[k]-wf[k]+wt[k]-wc[k]);}
    else for(int k=0;k<NN_H;k++)d[k]=(int16_t)(s[k]-wf[k]+wt[k]);
#endif
  }}
#ifdef KAMI_NN_NEON
inline int nnHsumU(uint32x4_t v){
#if defined(__aarch64__)||defined(NN_SHIM_A64)
  return (int)vaddvq_u32(v);
#else
  uint32x2_t t=vadd_u32(vget_low_u32(v),vget_high_u32(v));t=vpadd_u32(t,t);return (int)vget_lane_u32(t,0);
#endif
}
bool NN_SIMD=true;   // tat neu tu kiem tra luc nap mang phat hien nhanh NEON lech nhanh scalar
#endif
// chuyen accumulator -> activation 0..255 (CReLU, kep). a[0..NN_H) = ben dang di, a[NN_H..) = ben kia
inline void nnConvScalar(const int16_t*as,const int16_t*ao,uint8_t*a){
  const int sh=NN->ftShift,half=sh?(1<<(sh-1)):0;
  for(int k=0;k<NN_H;k++){int v=(as[k]+half)>>sh;a[k]=(uint8_t)(v<0?0:(v>NN_QA?NN_QA:v));v=(ao[k]+half)>>sh;a[NN_H+k]=(uint8_t)(v<0?0:(v>NN_QA?NN_QA:v));}}
// lop 1 (khong bias): T[j] = sum_i a[i]*w1[j][i]
inline void nnL1Scalar(const uint8_t*a,int32_t*s){
  for(int j=0;j<NN_L1;j++)s[j]=0;
  for(int i=0;i<2*NN_H;i++){int ai=a[i];if(!ai)continue;const int8_t*w=NN->w1t+(size_t)i*NN_L1;for(int j=0;j<NN_L1;j++)s[j]+=ai*(int)w[j];}}
#ifdef KAMI_NN_NEON
inline void nnConvNeon(const int16_t*as,const int16_t*ao,uint8_t*a){
  const int sh=NN->ftShift;
  if(sh==0){for(int k=0;k<NN_H;k+=8){vst1_u8(a+k,vqmovun_s16(vld1q_s16(as+k)));vst1_u8(a+NN_H+k,vqmovun_s16(vld1q_s16(ao+k)));}}
  else if(sh==1){for(int k=0;k<NN_H;k+=8){vst1_u8(a+k,vqrshrun_n_s16(vld1q_s16(as+k),1));vst1_u8(a+NN_H+k,vqrshrun_n_s16(vld1q_s16(ao+k),1));}}
  else{for(int k=0;k<NN_H;k+=8){vst1_u8(a+k,vqrshrun_n_s16(vld1q_s16(as+k),2));vst1_u8(a+NN_H+k,vqrshrun_n_s16(vld1q_s16(ao+k),2));}}}
inline void nnL1Neon(const uint8_t*a,int32_t*s){
  uint32x4_t sa=vdupq_n_u32(0);
  for(int i=0;i<2*NN_H;i+=16)sa=vpadalq_u16(sa,vpaddlq_u8(vld1q_u8(a+i)));
  const int off=128*nnHsumU(sa);                    // sum(a*(w+128)) - 128*sum(a) = sum(a*w)
  for(int j=0;j<NN_L1;j++){
    const uint8_t*w=NN->w1u+(size_t)j*2*NN_H;
    uint32x4_t c0=vdupq_n_u32(0),c1=vdupq_n_u32(0);
    for(int i=0;i<2*NN_H;i+=16){
      uint8x16_t av=vld1q_u8(a+i),wv=vld1q_u8(w+i);
      c0=vpadalq_u16(c0,vmull_u8(vget_low_u8(av),vget_low_u8(wv)));
      c1=vpadalq_u16(c1,vmull_u8(vget_high_u8(av),vget_high_u8(wv)));}
    s[j]=nnHsumU(vaddq_u32(c0,c1))-off;}}
#ifdef KAMI_NN_DOT
// UDOT (dotprod, armv8.2): moi lenh nhan-cong 16 cap u8*u8. Dung asm vi header NDK cu co the khong khai bao vdotq_u32.
inline uint32x4_t nnUdot(uint32x4_t acc,uint8x16_t a,uint8x16_t b){
#ifdef KAMI_NN_NEON_SHIM
  for(int i=0;i<4;i++)acc.v[i]+=(uint32_t)a.v[4*i]*b.v[4*i]+(uint32_t)a.v[4*i+1]*b.v[4*i+1]+(uint32_t)a.v[4*i+2]*b.v[4*i+2]+(uint32_t)a.v[4*i+3]*b.v[4*i+3];
#ifdef NN_SHIM_BREAK_DOT
  acc.v[1]^=1;
#endif
  return acc;
#else
  __asm__(".arch_extension dotprod\n\tudot %0.4s, %1.16b, %2.16b" : "+w"(acc) : "w"(a),"w"(b));
  return acc;
#endif
}
inline bool nnHasDot(){
#ifdef KAMI_NN_NEON_SHIM
  return true;
#else
  return (getauxval(AT_HWCAP)&HWCAP_ASIMDDP)!=0;
#endif
}
bool NN_DOT=false;   // dung UDOT: CPU co dotprod va nhanh nay da khop scalar luc nap mang
inline void nnL1Dot(const uint8_t*a,int32_t*s){
  uint32x4_t sa=vdupq_n_u32(0);const uint8x16_t one=vdupq_n_u8(1);
  for(int i=0;i<2*NN_H;i+=16)sa=nnUdot(sa,vld1q_u8(a+i),one);
  const int off=128*nnHsumU(sa);                    // sum(a*(w+128)) - 128*sum(a) = sum(a*w)
  for(int j=0;j<NN_L1;j++){
    const uint8_t*w=NN->w1u+(size_t)j*2*NN_H;
    uint32x4_t c0=vdupq_n_u32(0),c1=c0,c2=c0,c3=c0;
    for(int i=0;i<2*NN_H;i+=64){
      c0=nnUdot(c0,vld1q_u8(a+i),vld1q_u8(w+i));
      c1=nnUdot(c1,vld1q_u8(a+i+16),vld1q_u8(w+i+16));
      c2=nnUdot(c2,vld1q_u8(a+i+32),vld1q_u8(w+i+32));
      c3=nnUdot(c3,vld1q_u8(a+i+48),vld1q_u8(w+i+48));}
    s[j]=nnHsumU(vaddq_u32(vaddq_u32(c0,c1),vaddq_u32(c2,c3)))-off;}}
inline bool nnDotCheck(){
  unsigned x=88172645u;uint8_t a[2*NN_H];int32_t s1[NN_L1],s2[NN_L1];
  for(int t=0;t<48;t++){
    for(int i=0;i<2*NN_H;i++){x^=x<<13;x^=x>>17;x^=x<<5;int v=(int)(x%700)-200;a[i]=(uint8_t)(v<0?0:(v>255?255:v));}
    nnL1Scalar(a,s1);nnL1Dot(a,s2);if(memcmp(s1,s2,sizeof s1)!=0)return false;}
  return true;}
#endif
// so nhanh NEON voi scalar tren du lieu gia (goi sau khi NN da duoc gan); sai => NN_SIMD=false
inline bool nnSimdCheck(){
  unsigned x=2463534242u;int16_t as[NN_H],ao[NN_H];uint8_t a1[2*NN_H],a2[2*NN_H];int32_t s1[NN_L1],s2[NN_L1];
  for(int t=0;t<48;t++){
    for(int k=0;k<NN_H;k++){x^=x<<13;x^=x>>17;x^=x<<5;as[k]=(int16_t)((int)(x%900)-250);x^=x<<13;x^=x>>17;x^=x<<5;ao[k]=(int16_t)((int)(x%900)-250);}
    nnConvScalar(as,ao,a1);nnConvNeon(as,ao,a2);if(memcmp(a1,a2,sizeof a1)!=0)return false;
    nnL1Scalar(a1,s1);nnL1Neon(a1,s2);if(memcmp(s1,s2,sizeof s1)!=0)return false;}
  return true;}
#endif
// diem theo goc nhin DO (+ = Do hon), tinh tu accumulator; stm = ben dang di (0 Do, 1 Den)
inline double nnEvalRed(const int16_t(*acc)[NN_H],int stm){
  alignas(16) uint8_t a[2*NN_H];
  const int16_t*as=acc[stm],*ao=acc[stm^1];
  int32_t s[NN_L1];
#ifdef KAMI_NN_NEON
  if(NN_SIMD){nnConvNeon(as,ao,a);
#ifdef KAMI_NN_DOT
    if(NN_DOT)nnL1Dot(a,s);else
#endif
    nnL1Neon(a,s);}
  else
#endif
  {nnConvScalar(as,ao,a);nnL1Scalar(a,s);}
  int64_t out=NN->b2;
  for(int j=0;j<NN_L1;j++){
    int64_t v=((int64_t)s[j]*NN->m1[j]+NN->c1[j])>>NN_SH;
    int z=v<0?0:(v>NN_QA?NN_QA:(int)v);out+=(int64_t)z*NN->w2[j];}
  int64_t cp=out*NN->outScale/(NN_QA*NN_W2S);
  if(cp>NN_CLAMP)cp=NN_CLAMP;if(cp<-NN_CLAMP)cp=-NN_CLAMP;
  double v=(double)cp;return stm==0?v:-v;}
bool nnParse(const uint8_t*d,size_t n,NNet*&out){
  const size_t HDR=32;
  if(!d||n<HDR)return false;
  uint32_t ver,nin,nh,nl1,fsh;int32_t osc;
  if(memcmp(d,"KNN1",4)!=0)return false;
  memcpy(&ver,d+4,4);memcpy(&nin,d+8,4);memcpy(&nh,d+12,4);memcpy(&nl1,d+16,4);memcpy(&osc,d+20,4);memcpy(&fsh,d+24,4);
  if((ver!=1&&ver!=2)||nin!=(uint32_t)NN_IN||nh!=(uint32_t)NN_H||nl1!=(uint32_t)NN_L1||osc<=0||osc>100000)return false;
  if(ver==2&&fsh>2)return false;
  const size_t common=HDR+2*(size_t)NN_H+2*(size_t)NN_IN*NN_H;
  const size_t need=common+(ver==1?4*(size_t)NN_L1:12*(size_t)NN_L1)+(size_t)2*NN_H*NN_L1+2*(size_t)NN_L1+4;
  if(n!=need)return false;
  NNet*nn=new NNet();nn->outScale=osc;nn->ftShift=(ver==2)?(int)fsh:0;
  nn->ftw=(int16_t*)malloc(sizeof(int16_t)*(size_t)NN_IN*NN_H);
  nn->w1t=(int8_t*)malloc((size_t)2*NN_H*NN_L1);
#ifdef KAMI_NN_NEON
  nn->w1u=(uint8_t*)malloc((size_t)2*NN_H*NN_L1);
#endif
  if(!nn->ftw||!nn->w1t
#ifdef KAMI_NN_NEON
     ||!nn->w1u
#endif
    ){free(nn->ftw);free(nn->w1t);free(nn->w1u);delete nn;return false;}
  const uint8_t*p=d+HDR;
  memcpy(nn->ftb,p,2*(size_t)NN_H);p+=2*(size_t)NN_H;
  memcpy(nn->ftw,p,2*(size_t)NN_IN*NN_H);p+=2*(size_t)NN_IN*NN_H;
  if(ver==1){
    int32_t b1[NN_L1];memcpy(b1,p,4*(size_t)NN_L1);p+=4*(size_t)NN_L1;
    for(int j=0;j<NN_L1;j++){nn->m1[j]=1<<(NN_SH-6);nn->c1[j]=(int64_t)b1[j]*(1<<(NN_SH-6));}   // v1: z = (T+b1)>>6, khop tung bit
  }else{
    memcpy(nn->m1,p,4*(size_t)NN_L1);p+=4*(size_t)NN_L1;
    memcpy(nn->c1,p,8*(size_t)NN_L1);p+=8*(size_t)NN_L1;
    for(int j=0;j<NN_L1;j++)if(nn->m1[j]<=0){free(nn->ftw);free(nn->w1t);free(nn->w1u);delete nn;return false;}
  }
  memcpy(nn->w1t,p,(size_t)2*NN_H*NN_L1);
#ifdef KAMI_NN_NEON
  {const int8_t*src=(const int8_t*)p;for(int i=0;i<2*NN_H;i++)for(int j=0;j<NN_L1;j++)nn->w1u[(size_t)j*2*NN_H+i]=(uint8_t)((int)src[(size_t)i*NN_L1+j]+128);}
#endif
  p+=(size_t)2*NN_H*NN_L1;
  {int16_t w2[NN_L1];memcpy(w2,p,2*(size_t)NN_L1);p+=2*(size_t)NN_L1;int32_t b2;memcpy(&b2,p,4);
   const int mulw=(ver==1)?(NN_W2S/NN_QB):1;                         // v1: thang 64 -> 1024 (nhan 16, khop tung bit)
   for(int j=0;j<NN_L1;j++)nn->w2[j]=(int32_t)w2[j]*mulw;nn->b2=(int64_t)b2*mulw;}
  out=nn;return true;}
