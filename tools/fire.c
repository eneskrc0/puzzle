// 3D gas simulation of a log fire. Writes float emission images (two channels: light and heat).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define NX 320
#define NY 104
#define NZ 40
#define N (NX*NY*NZ)
#define I(x,y,z) ((x)+NX*((y)+NY*(z)))
static float *u,*v,*w,*Y,*T,*u1,*v1,*w1,*Y1,*T1,*p,*p1,*dv,*cx,*cy,*cz,*cm;
static float H[4096];
static inline float cl(float a,float lo,float hi){return a<lo?lo:a>hi?hi:a;}
static float vn(float t,int s){int i=(int)floorf(t);float f=t-i;f=f*f*(3-2*f);return H[(i*131+s*977)&4095]*(1-f)+H[((i+1)*131+s*977)&4095]*f;}
static inline float smp(const float*q,float x,float y,float z){
  x=cl(x,0,NX-1.001f);y=cl(y,0,NY-1.001f);z=cl(z,0,NZ-1.001f);int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;const float*r=q+I(i,j,k);
  float A=(r[0]*(1-a)+r[1]*a)*(1-b)+(r[NX]*(1-a)+r[NX+1]*a)*b;r+=NX*NY;float B=(r[0]*(1-a)+r[1]*a)*(1-b)+(r[NX]*(1-a)+r[NX+1]*a)*b;return A*(1-c)+B*c;}
static void advect(float**q,float**o,int n,float dt){
  #pragma omp parallel for schedule(static)
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){int c=I(i,j,k);
    float mx=i-.5f*dt*u[c],my=j-.5f*dt*v[c],mz=k-.5f*dt*w[c];
    float x=i-dt*smp(u,mx,my,mz),y=j-dt*smp(v,mx,my,mz),z=k-dt*smp(w,mx,my,mz);
    for(int f=0;f<n;f++)o[f][c]=smp(q[f],x,y,z);}
  // MacCormack correction with clamping keeps the flame edges sharp
  static float*bk[5];if(!bk[0])for(int f=0;f<5;f++)bk[f]=malloc(N*4);
  #pragma omp parallel for schedule(static)
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){int c=I(i,j,k);float x=i+dt*u[c],y=j+dt*v[c],z=k+dt*w[c];for(int f=0;f<n;f++)bk[f][c]=smp(o[f],x,y,z);}
  static float*r[5];if(!r[0])for(int f=0;f<5;f++)r[f]=malloc(N*4);
  #pragma omp parallel for schedule(static)
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){int c=I(i,j,k);
    float x=cl(i-dt*u[c],0,NX-1.001f),y=cl(j-dt*v[c],0,NY-1.001f),z=cl(k-dt*w[c],0,NZ-1.001f);int b=I((int)x,(int)y,(int)z);
    for(int f=0;f<n;f++){const float*s=q[f]+b;float lo=1e9,hi=-1e9;for(int m=0;m<8;m++){float a=s[(m&1)+((m>>1)&1)*NX+((m>>2)&1)*NX*NY];if(a<lo)lo=a;if(a>hi)hi=a;}
      r[f][c]=cl(o[f][c]+.45f*(q[f][c]-bk[f][c]),lo,hi);}}
  for(int f=0;f<n;f++)memcpy(o[f],r[f],N*4);
}
int main(int ac,char**av){
  int frames=atoi(av[1]),warm=atoi(av[2]);float**all[]={&u,&v,&w,&Y,&T,&u1,&v1,&w1,&Y1,&T1,&p,&p1,&dv,&cx,&cy,&cz,&cm};
  for(int i=0;i<17;i++)*all[i]=calloc(N,4);srand(11);for(int i=0;i<4096;i++)H[i]=rand()/(float)RAND_MAX*2-1;
  FILE*f=fopen("fire.raw","wb");float dt=1/72.f;float t=0;
  // where flames leave the logs: x (0..1), depth, radius, strength
  float S[][4]={{.292,.55,6,.55},{.345,.4,8,.8},{.395,.62,9,.95},{.44,.42,10,1.12},{.487,.55,12,1.3},{.53,.4,11,1.22},{.575,.6,10,1.0},{.625,.45,9,.9},{.672,.58,8,.72},{.712,.45,6,.5}};
  for(int s=-warm*3;s<frames*3;s++,t+=dt){
    #pragma omp parallel for
    for(int k=1;k<NZ-1;k++)for(int j=1;j<14;j++)for(int i=1;i<NX-1;i++){float a=0;
      for(int m=0;m<10;m++){float x=S[m][0]*NX+4*vn(t*1.3f,m),z=S[m][1]*NZ+2*vn(t*1.7f,m+30),R=S[m][2]*(1+.28f*vn(t*2.6f,m+60));
        float y0=5+3*vn(m*3.1f,99);float d=((i-x)*(i-x)*.55f+(k-z)*(k-z)*1.3f)/(R*R)+(j-y0)*(j-y0)/9.f;float q=S[m][3]*(.82f+.45f*vn(t*3.3f,m+90)+.2f*vn(t*9,m+120));
        float e=q*(1.25f-d)*1.6f;if(e>a)a=e;}
      if(a>0){int c=I(i,j,k);float b=cl(a,0,1.25f);if(b>Y[c])Y[c]+=(b-Y[c])*.5f;if(b>T[c])T[c]+=(b-T[c])*.5f;}}
    #pragma omp parallel for
    for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++)for(int i=1;i<NX-1;i++){int c=I(i,j,k);
      float a=.5f*((w[c+NX]-w[c-NX])-(v[c+NX*NY]-v[c-NX*NY])),b=.5f*((u[c+NX*NY]-u[c-NX*NY])-(w[c+1]-w[c-1])),d=.5f*((v[c+1]-v[c-1])-(u[c+NX]-u[c-NX]));cx[c]=a;cy[c]=b;cz[c]=d;cm[c]=sqrtf(a*a+b*b+d*d);}
    #pragma omp parallel for
    for(int k=2;k<NZ-2;k++)for(int j=2;j<NY-2;j++)for(int i=2;i<NX-2;i++){int c=I(i,j,k);
      float gx=cm[c+1]-cm[c-1],gy=cm[c+NX]-cm[c-NX],gz=cm[c+NX*NY]-cm[c-NX*NY],L=1/(sqrtf(gx*gx+gy*gy+gz*gz)+1e-3f);gx*=L;gy*=L;gz*=L;float e=7.5f*dt*(T[c]>.02f);
      u[c]+=e*(gy*cz[c]-gz*cy[c]);v[c]+=e*(gz*cx[c]-gx*cz[c]);w[c]+=e*(gx*cy[c]-gy*cx[c]);v[c]+=dt*1500*T[c];
      u[c]+=dt*26*vn(t*.9f+j*.015f,200);}
    #pragma omp parallel for
    for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++)for(int i=1;i<NX-1;i++){int c=I(i,j,k);dv[c]=.5f*(u[c+1]-u[c-1]+v[c+NX]-v[c-NX]+w[c+NX*NY]-w[c-NX*NY])-5.f*T[c]*(Y[c]>.2f);}
    for(int it=0;it<46;it++){
      #pragma omp parallel for
      for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++)for(int i=1;i<NX-1;i++){int c=I(i,j,k);p1[c]=(p[c-1]+p[c+1]+p[c-NX]+p[c+NX]+p[c-NX*NY]+p[c+NX*NY]-dv[c])/6;}
      float*q=p;p=p1;p1=q;
      for(int k=0;k<NZ;k++)for(int i=0;i<NX;i++){p[I(i,0,k)]=p[I(i,1,k)];p[I(i,NY-1,k)]=0;}
    }
    #pragma omp parallel for
    for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++)for(int i=1;i<NX-1;i++){int c=I(i,j,k);u[c]-=.5f*(p[c+1]-p[c-1]);v[c]-=.5f*(p[c+NX]-p[c-NX]);w[c]-=.5f*(p[c+NX*NY]-p[c-NX*NY]);}
    float*a[5]={u,v,w,Y,T},*b[5]={u1,v1,w1,Y1,T1};advect(a,b,5,dt);
    #define SW(A,B){float*q=A;A=B;B=q;}
    SW(u,u1)SW(v,v1)SW(w,w1)SW(Y,Y1)SW(T,T1)
    #pragma omp parallel for
    for(int c=0;c<N;c++){Y[c]=cl(Y[c]-dt*2.55f,0,2);T[c]*=1-dt*1.9f;u[c]*=.998f;v[c]*=.997f;w[c]*=.998f;}
    if(s>=0&&s%3==2){static float im[NX*NY*2];memset(im,0,sizeof im);
      #pragma omp parallel for
      for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float L=0,M=0,tr=1;
        for(int k=0;k<NZ;k++){float y=Y[I(i,j,k)];if(y<=0)continue;float e=y<.5f?y*2:1-.55f*cl((y-.5f)*1.6f,0,1);e*=e;L+=tr*e;M+=tr*e*cl(y*1.5f,0,1.2f);tr*=1-.035f*e;}
        im[2*(i+NX*(NY-1-j))]=L;im[2*(i+NX*(NY-1-j))+1]=M;}
      fwrite(im,4,NX*NY*2,f);}
  }
  fclose(f);float m=0;for(int c=0;c<N;c++)if(v[c]>m)m=v[c];printf("max rise %.0f\n",m);}
