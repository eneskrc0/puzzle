// Reconstruct at 2x in a worker. The same interpolation weights apply to RGB.
// Steepen transitions across edges while smoothing along their direction.
self.onmessage=({data:{pixels,w,h}})=>{
  const src=new Uint8ClampedArray(pixels),stride=w*4;
  const dst=new Uint8ClampedArray(w*h*16),l=new Float32Array(w*h);
  for(let i=0;i<l.length;i++)l[i]=src[i*4]*.2126+src[i*4+1]*.7152+src[i*4+2]*.0722;
  const weights=new Float32Array(16);
  for(let y=0;y<h*2;y++)for(let x=0;x<w*2;x++){
    const ox=x*.5-.25,oy=y*.5-.25,X=Math.floor(ox),Y=Math.floor(oy);
    const out=(y*w*2+x)*4;
    dst[out+3]=255;
    if(X<1||Y<1||X>=w-2||Y>=h-2){
      const p=((y>>1)*w+(x>>1))*4;
      for(let c=0;c<3;c++)dst[out+c]=src[p+c];
      continue;
    }
    const i=Y*w+X,a=l[i],b=l[i+1],c=l[i+w],d=l[i+w+1];
    const gx=b+d-a-c,gy=c+d-a-b,g2=gx*gx+gy*gy;
    const f=ox-X,t=oy-Y;
    const strength=g2/(g2+1000+2*(a+d-b-c)**2);
    const normal2=1/(g2+.01);
    let sum=0,k=0;
    // A compact, windowed negative-lobe kernel with a narrower cross-edge footprint.
    for(let v=-1;v<=2;v++)for(let u=-1;u<=2;u++){
      const dx=u-f,dy=v-t,n=(dx*gx+dy*gy)**2*normal2;
      const r=Math.min(4,(dx*dx+dy*dy)*(1-.28*strength)+n*.86*strength);
      const taper=1-r*.25, t2=taper*taper;
      const weight=(1-r)*t2*t2;
      weights[k++]=weight;sum+=weight;
    }
    for(let ch=0;ch<3;ch++){
      let value=0,j=0;
      const p=i*4+ch;
      for(let v=-1;v<=2;v++){
        const row=p+v*stride;
        value+=src[row-4]*weights[j++]+src[row]*weights[j++]+src[row+4]*weights[j++]+src[row+8]*weights[j++];
      }
      const lo=Math.min(src[p],src[p+4],src[p+stride],src[p+stride+4]);
      const hi=Math.max(src[p],src[p+4],src[p+stride],src[p+stride+4]);
      dst[out+ch]=Math.min(hi+3,Math.max(lo-3,value/sum));
    }
  }
  // Compensate for the remaining softening from the perspective resample.
  // Bound local contrast recovery to avoid ringing on flat colors and outlines.
  const W=w*2,H=h*2,lum=new Uint8Array(W*H);
  for(let i=0;i<lum.length;i++)lum[i]=(54*dst[4*i]+183*dst[4*i+1]+19*dst[4*i+2])>>8;
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
    const i=y*W+x,p=i*4;
    const near=(lum[i-1]+lum[i+1]+lum[i-W]+lum[i+W])*.25;
    const far=(lum[i-2]+lum[i+2]+lum[i-W*2]+lum[i+W*2])*.25;
    const edge=(lum[i]-near)*1.12+(lum[i]-far)*.36;
    const amount=edge/(1+Math.abs(edge)/32);
    for(let k=0;k<3;k++)dst[p+k]+=amount;
  }
  self.postMessage(dst.buffer,[dst.buffer]);
};
