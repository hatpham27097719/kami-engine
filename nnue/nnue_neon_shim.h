// Gia lap cac ham NEON (intrinsics) bang C thuan, CHI de kiem thu logic nhanh NEON tren may x86 (khong dung khi build Android).
// Bien dich thu: g++ -DKAMI_NN_NEON_SHIM [-DNN_SHIM_A64] -Innue ...   (NN_SHIM_A64 = nhanh aarch64; khong co = nhanh armv7)
#pragma once
#include <stdint.h>
#include <string.h>
struct int8x8_t{int8_t v[8];}; struct int8x16_t{int8_t v[16];}; struct uint8x8_t{uint8_t v[8];};
struct int16x8_t{int16_t v[8];}; struct int32x4_t{int32_t v[4];}; struct int32x2_t{int32_t v[2];};
static inline int8x16_t vld1q_s8(const int8_t*p){int8x16_t r;memcpy(r.v,p,16);return r;}
static inline int8x8_t vget_low_s8(int8x16_t a){int8x8_t r;memcpy(r.v,a.v,8);return r;}
static inline int8x8_t vget_high_s8(int8x16_t a){int8x8_t r;memcpy(r.v,a.v+8,8);return r;}
static inline int16x8_t vmull_s8(int8x8_t a,int8x8_t b){int16x8_t r;for(int i=0;i<8;i++)r.v[i]=(int16_t)((int)a.v[i]*(int)b.v[i]);return r;}
static inline int16x8_t vmlal_s8(int16x8_t c,int8x8_t a,int8x8_t b){int16x8_t r;for(int i=0;i<8;i++)r.v[i]=(int16_t)((int)c.v[i]+(int)a.v[i]*(int)b.v[i]);return r;}
static inline int32x4_t vpadalq_s16(int32x4_t a,int16x8_t b){int32x4_t r;for(int i=0;i<4;i++)r.v[i]=a.v[i]+(int)b.v[2*i]+(int)b.v[2*i+1];return r;}
static inline int32x4_t vdupq_n_s32(int32_t x){int32x4_t r;for(int i=0;i<4;i++)r.v[i]=x;return r;}
static inline int32x4_t vaddq_s32(int32x4_t a,int32x4_t b){int32x4_t r;for(int i=0;i<4;i++)r.v[i]=a.v[i]+b.v[i];return r;}
static inline int32_t vaddvq_s32(int32x4_t a){return a.v[0]+a.v[1]+a.v[2]+a.v[3];}
static inline int32x2_t vget_low_s32(int32x4_t a){int32x2_t r;r.v[0]=a.v[0];r.v[1]=a.v[1];return r;}
static inline int32x2_t vget_high_s32(int32x4_t a){int32x2_t r;r.v[0]=a.v[2];r.v[1]=a.v[3];return r;}
static inline int32x2_t vadd_s32(int32x2_t a,int32x2_t b){int32x2_t r;r.v[0]=a.v[0]+b.v[0];r.v[1]=a.v[1]+b.v[1];return r;}
static inline int32x2_t vpadd_s32(int32x2_t a,int32x2_t b){int32x2_t r;r.v[0]=a.v[0]+a.v[1];r.v[1]=b.v[0]+b.v[1];return r;}
static inline int32_t vget_lane_s32(int32x2_t a,int l){return a.v[l];}
static inline int16x8_t vld1q_s16(const int16_t*p){int16x8_t r;memcpy(r.v,p,16);return r;}
static inline void vst1q_s16(int16_t*p,int16x8_t a){memcpy(p,a.v,16);}
static inline int16x8_t vsubq_s16(int16x8_t a,int16x8_t b){int16x8_t r;for(int i=0;i<8;i++)r.v[i]=(int16_t)((int)a.v[i]-(int)b.v[i]);return r;}
static inline int16x8_t vaddq_s16(int16x8_t a,int16x8_t b){int16x8_t r;for(int i=0;i<8;i++)r.v[i]=(int16_t)((int)a.v[i]+(int)b.v[i]);return r;}
static inline uint8x8_t vqmovun_s16(int16x8_t a){uint8x8_t r;for(int i=0;i<8;i++){int x=a.v[i];r.v[i]=(uint8_t)(x<0?0:(x>255?255:x));}return r;}
static inline uint8x8_t vrshr_n_u8(uint8x8_t a,int n){uint8x8_t r;for(int i=0;i<8;i++)r.v[i]=(uint8_t)(((int)a.v[i]+(1<<(n-1)))>>n);return r;}
static inline uint8x8_t vmin_u8(uint8x8_t a,uint8x8_t b){uint8x8_t r;for(int i=0;i<8;i++)r.v[i]=a.v[i]<b.v[i]?a.v[i]:b.v[i];return r;}
static inline uint8x8_t vdup_n_u8(uint8_t x){uint8x8_t r;for(int i=0;i<8;i++)r.v[i]=x;return r;}
static inline void vst1_u8(uint8_t*p,uint8x8_t a){memcpy(p,a.v,8);}
struct uint8x16_t{uint8_t v[16];}; struct uint16x8_t{uint16_t v[8];}; struct uint32x4_t{uint32_t v[4];}; struct uint32x2_t{uint32_t v[2];};
static inline uint8x16_t vld1q_u8(const uint8_t*p){uint8x16_t r;memcpy(r.v,p,16);return r;}
static inline uint8x8_t vget_low_u8(uint8x16_t a){uint8x8_t r;memcpy(r.v,a.v,8);return r;}
static inline uint8x8_t vget_high_u8(uint8x16_t a){uint8x8_t r;memcpy(r.v,a.v+8,8);return r;}
static inline uint16x8_t vmull_u8(uint8x8_t a,uint8x8_t b){uint16x8_t r;for(int i=0;i<8;i++)r.v[i]=(uint16_t)((unsigned)a.v[i]*(unsigned)b.v[i]);
#ifdef NN_SHIM_BREAK
  r.v[3]^=1;     // thu nghiem: co tinh lam sai de kiem tra co che tu kiem tra
#endif
  return r;}
static inline uint32x4_t vpadalq_u16(uint32x4_t a,uint16x8_t b){uint32x4_t r;for(int i=0;i<4;i++)r.v[i]=a.v[i]+(uint32_t)b.v[2*i]+(uint32_t)b.v[2*i+1];return r;}
static inline uint16x8_t vpaddlq_u8(uint8x16_t a){uint16x8_t r;for(int i=0;i<8;i++)r.v[i]=(uint16_t)((unsigned)a.v[2*i]+(unsigned)a.v[2*i+1]);return r;}
static inline uint32x4_t vdupq_n_u32(uint32_t x){uint32x4_t r;for(int i=0;i<4;i++)r.v[i]=x;return r;}
static inline uint32x4_t vaddq_u32(uint32x4_t a,uint32x4_t b){uint32x4_t r;for(int i=0;i<4;i++)r.v[i]=a.v[i]+b.v[i];return r;}
static inline uint32_t vaddvq_u32(uint32x4_t a){return a.v[0]+a.v[1]+a.v[2]+a.v[3];}
static inline uint32x2_t vget_low_u32(uint32x4_t a){uint32x2_t r;r.v[0]=a.v[0];r.v[1]=a.v[1];return r;}
static inline uint32x2_t vget_high_u32(uint32x4_t a){uint32x2_t r;r.v[0]=a.v[2];r.v[1]=a.v[3];return r;}
static inline uint32x2_t vadd_u32(uint32x2_t a,uint32x2_t b){uint32x2_t r;r.v[0]=a.v[0]+b.v[0];r.v[1]=a.v[1]+b.v[1];return r;}
static inline uint32x2_t vpadd_u32(uint32x2_t a,uint32x2_t b){uint32x2_t r;r.v[0]=a.v[0]+a.v[1];r.v[1]=b.v[0]+b.v[1];return r;}
static inline uint32_t vget_lane_u32(uint32x2_t a,int l){return a.v[l];}
static inline uint8x16_t vdupq_n_u8(uint8_t x){uint8x16_t r;for(int i=0;i<16;i++)r.v[i]=x;return r;}
static inline uint8x8_t vqrshrun_n_s16(int16x8_t a,int n){uint8x8_t r;for(int i=0;i<8;i++){int x=((int)a.v[i]+(1<<(n-1)))>>n;r.v[i]=(uint8_t)(x<0?0:(x>255?255:x));}return r;}
