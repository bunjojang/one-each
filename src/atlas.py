import json; from celfig import *; from PIL import Image
O=json.load(open('hd/shapes.json')); F=[]
for a in O:
    for i,(k,v) in enumerate(O[a].items()):
        im,(ox,oy)=render(v,i%4,worn=a in('grunt','boss','totem')); al=im[...,3]>.02; ys,xs=np.where(al); im=im[ys.min():ys.max()+1,xs.min():xs.max()+1]; F.append((f'{a}.{k}',im,ox+int(xs.min()),oy+int(ys.min())))
F.sort(key=lambda f:-f[1].shape[0]); W=4096; x=y=rh=0; M={}; P=[]
for n,im,ox,oy in F:
    h,w=im.shape[:2]
    if x+w+2>W: x=0; y+=rh+2; rh=0
    P.append((x,y,im)); M[n]=[x,y,w,h,ox,oy]; x+=w+2; rh=max(rh,h)
A=np.zeros((y+rh,W,4),np.float32)
for x,y,im in P: A[y:y+im.shape[0],x:x+im.shape[1]]=im
a=A[...,3:4]; c=np.where(a>.004,A[...,:3]/np.maximum(a,.004),0); im=Image.fromarray((np.clip(np.dstack([c,a]),0,1)*255+.5).astype(np.uint8)); im.save('out/actors.webp',quality=92,method=6,alpha_quality=95); json.dump(M,open('out/atlas.json','w'),separators=(',',':')); print(im.size,len(M))
