# Grade the simulated fire, tuck it behind the logs, make a seamless loop and pack a sprite sheet.
import numpy as np,cv2
from PIL import Image
from look import load,NX,NY
F=load();n,ov=96,20
for i in range(ov):                       # last frames melt into the first ones
    a=(i+1)/(ov+1);F[i]=F[i]*a+F[n+i]*(1-a)
F=F[:n]
W,H=480,144;fullh=round(W*NY/NX)
X0,Y1,PW=799,669,573;s=W/PW                # photo pixel -> sprite pixel
def poly(ps):
    m=np.zeros((H*4,W*4),np.float32);p=np.array([[(x+700-X0)*s*4,(H-(Y1-(y+398))*s)*4] for x,y in ps],np.int32);cv2.fillPoly(m,[p],1.)
    return cv2.resize(cv2.GaussianBlur(m,(0,0),5),(W,H),interpolation=cv2.INTER_AREA)
logs=np.maximum.reduce([poly([(228,236),(290,232),(376,203),(379,222),(302,258),(232,262)]),poly([(286,246),(375,234),(379,259),(290,263)]),poly([(383,212),(440,233),(542,237),(542,263),(395,260),(385,235)])])
bar=poly([(203,240),(212,240),(212,260),(557,260),(557,240),(567,240),(567,293),(557,293),(557,270),(212,270),(212,293),(203,293)])
keep=(1-.80*logs)*(1-.85*bar)
yy=np.arange(H)[:,None]/H
base=1-np.clip((yy-.80)/.10,0,1)*.9        # nothing glows as a flat line under the logs
top=np.clip(yy/.06,0,1)
cols=8;rows=n//cols;sheet=np.zeros((rows*H,cols*W,4),np.uint8);prev=[]
bg=cv2.imread('/home/claude/room/full.png').astype(np.float32)/255
for i in range(n):
    L=cv2.resize(F[i,...,0],(W,fullh),interpolation=cv2.INTER_CUBIC).clip(0)[-H:]*keep*base*top
    x=1-np.exp(-L*.30)
    rgb=np.dstack([np.clip(x*1.75,0,1)**.95,np.clip(x*1.12-.06,0,1)**1.45,np.clip(x*1.05-.38,0,1)**1.9*.75])
    a=rgb.max(2);a[a<.012]=0;c=np.where(a[...,None]>0,rgb/np.maximum(a,1e-3)[...,None],[1,.35,.05])
    sheet[(i//cols)*H:(i//cols+1)*H,(i%cols)*W:(i%cols+1)*W]=(np.dstack([c,a])*255+.5).astype(np.uint8)
    if i in(8,40,72,95):
        im=bg[470:720,700:1470].copy();r=im[Y1-470-round(H/s):Y1-470,X0-700:X0-700+PW];r[:]=cv2.resize(np.dstack([rgb[...,2],rgb[...,1],rgb[...,0]]),(PW,round(H/s)))+r*(1-cv2.resize(a,(PW,round(H/s))))[...,None];prev.append(im)
Image.fromarray(sheet).save('/home/claude/puzzle-repo/art/fire.webp',quality=82,method=5,alpha_quality=80)
cv2.imwrite('look.png',(np.vstack([np.hstack(prev[:2]),np.hstack(prev[2:])])*255).clip(0,255).astype(np.uint8));print(sheet.shape)
