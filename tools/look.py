import numpy as np,cv2,sys
NX,NY=320,104
def load():return np.fromfile('fire.raw',np.float32).reshape(-1,NY,NX,2)
def grade(f,w=480,h=156):
    L=cv2.resize(f[...,0],(w,h),interpolation=cv2.INTER_CUBIC).clip(0)
    x=1-np.exp(-L*.30)                       # film response
    r=np.clip(x*1.75,0,1)**.95;g=np.clip(x*1.12-.06,0,1)**1.45;b=np.clip(x*1.05-.38,0,1)**1.9*.75
    return np.dstack([b,g,r])
if __name__=='__main__':
    F=load();bg=cv2.imread('/home/claude/room/full.png').astype(np.float32)/255
    print(F.shape,np.percentile(F[...,0],[50,90,99,100]))
    x0,x1=799,1372;rows=[]
    for i in (3,7,11):
        w=x1-x0;h=int(w*NY/NX);e=cv2.resize(grade(F[i]),(w,h));y1=668
        im=bg[470:720,700:1470].copy();a=im[y1-470-h if y1-470>=h else 0:y1-470,x0-700:x1-700];e=e[-a.shape[0]:]
        a[:]=1-(1-a)*(1-e);rows.append(im)
    cv2.imwrite('look.png',(np.vstack(rows)*255).clip(0,255).astype(np.uint8))
