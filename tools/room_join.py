# Lay the rendered throw and sofa over the photo. The only joins are natural edges: the pillows above the throw and the arm.
import numpy as np,cv2,sys
photo=cv2.imread('dusk.png').astype(np.float32);r=cv2.imread('t2.png').astype(np.float32);m=cv2.imread('t2_mask.png').astype(np.float32)[...,0]/255
base=cv2.imread('ext_r5.png').astype(np.float32)           # right side of the room, unchanged
OV=104;H0,W=photo.shape[:2];H=base.shape[0];G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
yy,xx=np.mgrid[0:H0+H,0:W].astype(np.float32)
full=np.vstack([photo,base]);R=np.zeros_like(full);h=min(r.shape[0],OV+H);R[H0-OV:H0-OV+h]=r[:h]
M=np.zeros(full.shape[:2],np.float32);M[H0-OV:H0-OV+h]=m[:h]
M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((7,7)))
# colour of the seat: match the photo's cushion where the two meet, keep it over the whole sofa, fade over the floor
ref=photo[704:722,540:596].reshape(-1,3).mean(0);cur=R[728:746,545:596].reshape(-1,3).mean(0);gs=ref/cur
thr=photo[668:720,200:420].reshape(-1,3).mean(0);tc=R[(M>.9)].reshape(-1,3).mean(0);gt=thr/tc*1.04
print('gain seat',gs.round(2),'throw',gt.round(2))
def sofaedge(y):return 1086-1.40*1434/np.maximum(1.6*1434/np.maximum(y-342,1),.1)     # where the sofa meets the floor
floorx=1086+(-1.49)*(yy-342)/1.6
onsofa=G(np.clip((floorx+6-xx)/12,0,1)*(yy>=H0),3)
# floor beside the sofa: match the finished right half
band=np.s_[760:1300,690:750];gf=np.clip(full[band].reshape(-1,3).mean(0)/R[band].reshape(-1,3).mean(0),.6,1.7)
g=gf*(1-onsofa[...,None])+gs*(1-.12*np.clip((yy-H0)/500,0,1))[...,None]*onsofa[...,None]
low=R*g
a=np.clip((756-xx)/110,0,1);a=(a*a*(3-2*a))*np.clip((yy-H0)/1,0,1)
out=full*(1-a[...,None])+low*a[...,None]
# seat: ease the photo's cushion into the rendered one
for k in range(16):
    t=(k+.5)/16;xs=slice(525,622);out[H0+k,xs]=out[H0+k,xs]*(.35+.65*t)+photo[H0-1-k//2,xs]*(.65-.65*t)
wallp=(xx>626)&(xx<760)&(yy>=H0);out[wallp]*=(1-.45*np.exp(-(yy[wallp]-H0)/5.))[:,None]
# pillow bottom, hidden mostly by the throw
# throw on top, with its contact shadow on the pillows, seat and arm
sh=np.clip(G(np.roll(M,(9,4),(0,1)),12),0,1)*(1-M)*.52+np.clip(G(M,4),0,1)*(1-M)*.45
out*=(1-np.clip(sh,0,.75))[...,None]
al=np.clip(G(M,.8),0,1)[...,None]
thr=R*gt;mean=thr[M>.9].mean(0);thr=np.clip(mean+(thr-mean)*1.18,0,255)
out=out*(1-al)+thr*al
u=np.clip(out,0,255).astype(np.uint8);cv2.imwrite('photo_new.png',u[:H0]);cv2.imwrite('ext.png',u[H0-8:])  # 8 rows of overlap
cv2.imwrite('ext_only.png',u[H0:]);cv2.imwrite('full.png',u)
cv2.imwrite('fl.png',u[430:1130,0:1000])
