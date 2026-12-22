# Join the rendered part of the room to the photo.
import numpy as np,cv2,sys
photo=cv2.imread('dusk.png').astype(np.float32);full=cv2.imread(sys.argv[1]).astype(np.float32)
OV=48;H0,W=photo.shape[:2];top=full[:OV];r=full[OV:];H=r.shape[0]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);rng=np.random.default_rng(4)
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
out=r.copy()
# colour match by surface: smooth gain per column, strongest at the cut
ref=photo[-14:-1].mean(0);cur=r[:14].mean(0)
floorcols=((np.arange(W)>628)&(np.arange(W)<2003)).astype(np.float32)
w=(1-floorcols)[:,None]+1e-3
def sm(a,s):
    n=cv2.GaussianBlur((a*w)[None],(0,0),s)[0];d=cv2.GaussianBlur(np.repeat(w,3,1)[None],(0,0),s)[0];return n/d
g=np.clip(sm(ref,38)/np.maximum(sm(cur,38),4),.55,1.6)
wall=G(floorcols[None],3)[0][None,:,None]
out*=1+(g[None]-1)*np.exp(-(yy/120.))[...,None]*(1-wall)
out*=1-.45*wall*np.exp(-yy/5.)[...,None]
# pillow bottom, taken from the photo
pm=((yy<34*np.sqrt(np.clip(1-((xx-10)/75)**4,0,1)))&(xx<85)).astype(np.float32)
pil=cv2.remap(photo,xx,H0-1.5-yy,cv2.INTER_CUBIC)*(1-.5*np.clip(yy/34,0,1)**2)[...,None]
out*=(1-.5*np.clip(G(np.roll(pm,(7,3),(0,1)),9),0,1))[...,None]
a=G(pm,1.)[...,None];out=out*(1-a)+pil*a
# the last rows of the photo's throw give way to the modelled stitches along an uneven line
ph=photo.copy();n=G(rng.normal(0,1,(OV,W)).astype(np.float32),5);n/=n.std()
y=np.arange(OV)[:,None];x=np.arange(W)[None]
side=np.clip((x-120)/50,0,1)*np.clip((500-x)/40,0,1)
m=np.clip((y-(OV-15)+5*n)/7,0,1)*side
m=G(m.astype(np.float32),1.2)[...,None]
ph[-OV:]=ph[-OV:]*(1-m)+top*g[None]*m
assert np.isfinite(out).all()
u8=lambda a:np.clip(a,0,255).astype(np.uint8)
cv2.imwrite(sys.argv[2],u8(out));cv2.imwrite('photo_new.png',u8(ph));cv2.imwrite('full.png',u8(np.vstack([ph,out])))
