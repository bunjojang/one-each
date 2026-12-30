# 과슈 붓 엔진: 붓털 자국 도장을 찍어 그림을 쌓는다. 캔버스는 float32 RGBA(미리 곱한 알파).
import numpy as np, cv2, math
from numba import njit
def rgb(h): return np.array([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],np.float32)
def noise(w,h,cell,seed,oct=3,pers=.5):
    r=np.random.RandomState(seed); o=np.zeros((h,w),np.float32); a=1;t=0
    for i in range(oct):
        c=max(2,cell/2**i); g=r.rand(int(h/c)+4,int(w/c)+4).astype(np.float32)
        G=cv2.resize(g,None,fx=c,fy=c,interpolation=cv2.INTER_CUBIC); ox,oy=r.randint(0,max(1,int(c))),r.randint(0,max(1,int(c))); o+=a*G[oy:oy+h,ox:ox+w]; t+=a; a*=pers
    return o/t
# 붓 모양 64x64: 0 잎(뾰족), 1 둥근 과슈 점, 2 긴 붓털, 3 마른 붓, 4 넓은 납작붓
def tips():
    T=[]; r=np.random.RandomState(4); y,x=np.mgrid[-1:1:64j,-1:1:64j].astype(np.float32)
    n=noise(64,64,10,1); n2=noise(64,64,5,2)
    leaf=np.clip((.78*(1-np.abs(x)**1.6)-np.abs(y)*1.25+(n-.5)*.18)*9,0,1); T.append(leaf*np.where(np.abs(x)>.97,0,1))
    rr=np.hypot(x,y); T.append(np.clip((.84-rr+(n-.5)*.45)*8,0,1)*(.86+.28*(n2-.5)))
    b=np.repeat(noise(1,64,3,5,2),64,1); T.append(np.clip((.95-np.abs(x)-np.abs(y)*.1+(b-.5)*.7)*5,0,1)*np.clip((.86-np.abs(y))*7,0,1)*np.clip(.55+(b-.42)*2.2,.25,1))
    T.append(np.clip((.93-np.abs(x)+(b-.5)*.9)*4,0,1)*np.clip((.88-np.abs(y))*6,0,1)*np.clip((b*.6+n2*.6-.52)*7,0,1))
    T.append(np.clip((.9-np.abs(x)+(b-.5)*.4)*7,0,1)*np.clip((.86-np.abs(y)+(n-.5)*.2)*8,0,1)*(.88+.24*(b-.5)))
    return np.stack(T).astype(np.float32)
TIPS=tips()
@njit(cache=True,fastmath=True)
def _stamp(C,T,X,Y,SX,SY,A,K,R,G,B,O,lock):
    H,W=C.shape[0],C.shape[1]
    for i in range(len(X)):
        ca,sa=math.cos(A[i]),math.sin(A[i]); sx,sy=SX[i],SY[i]; ex=abs(ca)*sx+abs(sa)*sy+1; ey=abs(sa)*sx+abs(ca)*sy+1
        x0=max(0,int(X[i]-ex)); x1=min(W-1,int(X[i]+ex)+1); y0=max(0,int(Y[i]-ey)); y1=min(H-1,int(Y[i]+ey)+1); k=K[i]
        for y in range(y0,y1+1):
            dy=y-Y[i]
            for x in range(x0,x1+1):
                dx=x-X[i]; u=(dx*ca+dy*sa)/sx; v=(-dx*sa+dy*ca)/sy
                if u<=-1 or u>=1 or v<=-1 or v>=1: continue
                fu=(u+1)*31.5; fv=(v+1)*31.5; iu=min(62,int(fu)); iv=min(62,int(fv)); fu-=iu; fv-=iv
                a=((T[k,iv,iu]*(1-fu)+T[k,iv,iu+1]*fu)*(1-fv)+(T[k,iv+1,iu]*(1-fu)+T[k,iv+1,iu+1]*fu)*fv)*O[i]
                if a<=.004: continue
                if lock: # 이미 칠한 곳 위에만
                    da=C[y,x,3]; C[y,x,0]+=(R[i]*da-C[y,x,0])*a; C[y,x,1]+=(G[i]*da-C[y,x,1])*a; C[y,x,2]+=(B[i]*da-C[y,x,2])*a
                else:
                    q=1-a; C[y,x,0]=C[y,x,0]*q+R[i]*a; C[y,x,1]=C[y,x,1]*q+G[i]*a; C[y,x,2]=C[y,x,2]*q+B[i]*a; C[y,x,3]=C[y,x,3]*q+a
class Paint:
    def __init__(s,w,h,seed=0): s.w,s.h=w,h; s.C=np.zeros((h,w,4),np.float32); s.r=np.random.RandomState(seed); s.q=[]
    def dabs(s,x,y,sx,sy,ang,tip,col,op=1.,jit=.03,lock=False,hue=0.):
        n=len(x); f=lambda v:np.broadcast_to(np.asarray(v,np.float32),(n,)).astype(np.float32).copy()
        c=np.broadcast_to(np.asarray(col,np.float32),(n,3)).copy(); L=s.r.normal(0,1,(n,1))*jit; c=c*(1+L*1.6)+s.r.normal(0,1,(n,3))*jit*.35
        if hue: t=s.r.normal(0,hue,n); c[:,0]+=t; c[:,2]-=t*.7
        c=np.clip(c,0,1).astype(np.float32)
        _stamp(s.C,TIPS,f(x),f(y),np.maximum(f(sx),.6),np.maximum(f(sy),.6),f(ang),np.broadcast_to(np.asarray(tip,np.int64),(n,)).copy(),c[:,0].copy(),c[:,1].copy(),c[:,2].copy(),f(op),lock)
    def fill(s,col): s.C[...,:3]=np.asarray(col,np.float32); s.C[...,3]=1
def ramp(cols,t):
    cols=np.asarray([rgb(c) if isinstance(c,int) else c for c in cols],np.float32); t=np.clip(np.asarray(t,np.float32),0,1)*(len(cols)-1); i=np.minimum(t.astype(int),len(cols)-2); f=(t-i)[...,None]; return cols[i]*(1-f)+cols[i+1]*f
def over(dst,src,a=1.): # dst RGB float, src 미리 곱한 RGBA
    return dst*(1-src[...,3:4]*a)+src[...,:3]*a
# ---- 나뭇잎 덩어리: 어두운 속부터 빛 받는 끝잎까지 ----
def foliage(P,cx,cy,rx,ry,pal,leaf=7,dens=1.,light=(-.45,-.9),clump=None,hang=.25,edge=1.,seed=None,lit=1.):
    r=np.random.RandomState(seed if seed is not None else P.r.randint(1<<30)); clump=clump or max(leaf*3.2,min(rx,ry)*.3); A=math.pi*rx*ry; n=max(3,int(A/(clump*clump)*1.5*dens)); lx,ly=light
    a=r.rand(n)*2*math.pi; q=np.sqrt(r.rand(n))*.93; X=cx+np.cos(a)*q*rx; Y=cy+np.sin(a)*q*ry
    o=np.argsort(-Y*.6+r.normal(0,clump*.8,n)*1.0) # 아래에서 위로 쌓아 윗덩이가 앞에 온다
    o=o[::1]
    for j in o:
        x,y=X[j],Y[j]; ux,uy=(x-cx)/rx,(y-cy)/ry; g=.5+.42*(ux*lx+uy*ly)+r.normal(0,.09); c=clump*r.uniform(.75,1.3); m=int(26*dens*(c/leaf/3.2)**2)+6
        for lev,(k,ox,oy,sp,cnt) in enumerate(((.0,0,.22,1.08,1.),(.34,-.04,.02,.92,1.),(.62,-.14,-.24,.74,.75),(.88,-.24,-.42,.5,.34))):
            if lev==3 and g*lit<.5: continue
            nn=int(m*cnt); aa=r.rand(nn)*2*math.pi; qq=np.sqrt(r.rand(nn))*c*sp; dx=np.cos(aa)*qq+ox*c*(1 if lx<0 else -1)*(1 if lev>1 else 0)*1.2; dy=np.sin(aa)*qq*.72+oy*c
            t=np.clip(k*.62+(g-.42)*.62*lit+r.normal(0,.05,nn)+(-dy/c)*.07,0,1); sz=leaf*r.uniform(.6,1.25,nn)*(1.25 if lev==0 else 1); an=np.arctan2(dy+c*hang,dx)+r.normal(0,.55,nn)
            P.dabs(x+dx,y+dy,sz,sz*r.uniform(.42,.66,nn),an,0 if leaf>3.2 else 1,ramp(pal,t),r.uniform(.82,1,nn),jit=.028,hue=.012)
    if edge: # 가장자리 흩어진 잎
        n=int(2*math.pi*max(rx,ry)/leaf*1.5*edge); a=r.rand(n)*2*math.pi; q=r.uniform(.9,1.13,n); x=cx+np.cos(a)*rx*q; y=cy+np.sin(a)*ry*q; t=np.clip(.34+.3*(np.cos(a)*lx+np.sin(a)*ly)*lit+r.normal(0,.06,n),0,1); sz=leaf*r.uniform(.5,1,n); P.dabs(x,y,sz,sz*.5,a+r.normal(0,.8,n),0,ramp(pal,t),.95,hue=.012)
# ---- 줄기: 결을 따라 긴 붓질 ----
def trunk(P,pts,w0,w1,pal,light=-1,moss=None,flare=1.6,rough=1.,seed=0,mossamt=.5,rim=None):
    r=np.random.RandomState(seed); pts=np.asarray(pts,np.float32); d=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))]; L=d[-1]; N=int(L/3)+2; s=np.linspace(0,L,N); from scipy.interpolate import CubicSpline
    cs=CubicSpline(d,pts); p=cs(s); tn=cs(s,1); tn/=np.hypot(*tn.T)[:,None]+1e-6; nm=np.c_[-tn[:,1],tn[:,0]]; t=s/L; W=(w0+(w1-w0)*t**.8)*(1+(flare-1)*np.exp(-t*11)); W=W*(1+.07*np.sin(t*23+seed)+.05*np.sin(t*51+seed*2)) # t=0 밑동
    ang=np.arctan2(tn[:,1],tn[:,0])
    def strokes(n,ulo,uhi,f,ln,wd,tip,op,jit=.03):
        i=r.randint(0,N,n); u=r.uniform(ulo,uhi,n); x=p[i,0]+nm[i,0]*u*W[i]; y=p[i,1]+nm[i,1]*u*W[i]; l=ln*r.uniform(.6,1.4,n); P.dabs(x,y,l,np.maximum(1.2,wd*W[i]*r.uniform(.6,1.3,n)),ang[i]+r.normal(0,.05,n)+u*np.gradient(W)[i]*.25,tip,f(u,t[i],n),op,jit=jit,hue=.01)
    A=L*(w0+w1)/2; side=lambda u:np.clip(.5+u*light*(-1 if True else 1)*.46,0,1)
    sgn=1 if nm[len(nm)//2,0]*(-light)<0 else -1
    lum=lambda u:np.clip(.42+u*sgn*.42*(1),0,1)
    n=int(A/(26*max(3,w0*.16))*3)+40
    strokes(n,-.84,.84,lambda u,t,n:ramp(pal,lum(u)*.72+.06+r.normal(0,.05,n)),24,.17,2,1.); strokes(n,-.86,.86,lambda u,t,n:ramp(pal,lum(u)*.72+.06+r.normal(0,.05,n)),15,.13,1,1.); strokes(n,-.98,.98,lambda u,t,n:ramp(pal,lum(u)*.7+.05+r.normal(0,.06,n)),20,.05,2,1.)
    strokes(int(n*1.1),-.96,.96,lambda u,t,n:ramp(pal,lum(u)*.86+r.normal(0,.13,n)),22,.09,2,.85,.05)
    strokes(int(n*.55*rough),-.94,.94,lambda u,t,n:ramp(pal,np.clip(lum(u)*.35-.02,0,1)),17,.035,2,.9)
    strokes(int(n*.35*rough),-.1 if sgn>0 else -.95,.95 if sgn>0 else .1,lambda u,t,n:ramp(pal,.78+r.normal(0,.09,n)),15,.045,3,.9)
    if rim is not None: strokes(int(n*.3),.8 if sgn>0 else -1,1 if sgn>0 else -.8,lambda u,t,n:np.tile(rim,(n,1)),16,.05,2,.8)
    if moss is not None:
        nm_=noise(64,N+8,14,seed+5); n=int(A/40*mossamt); i=r.randint(0,N,n); u=r.uniform(-.98,.98,n); k=nm_[i,((u+1)*31).astype(int)]>.56-.2*np.exp(-t[i]*5)-mossamt*.08; i,u=i[k],u[k]; m=len(i)
        P.dabs(p[i,0]+nm[i,0]*u*W[i],p[i,1]+nm[i,1]*u*W[i],r.uniform(2.5,6.5,m)*(w0/60)**.4,r.uniform(1.8,4,m)*(w0/60)**.4,r.uniform(0,6.3,m),1,ramp(moss,lum(u)*.8+r.normal(.05,.1,m)),.92,hue=.015)
    return p,nm,W
def grass(P,x0,x1,yf,h,pal,n,sway=.15,wid=.07,seed=0,lum=None): # yf(x,r)->밑동 y, 먼 것부터
    r=np.random.RandomState(seed); x=r.uniform(x0,x1,n); y=yf(x,r); o=np.argsort(y); x,y=x[o],y[o]; H=h(y)*r.uniform(.5,1.25,n); a=-math.pi/2+r.normal(0,.28,n)+sway*np.sin(x*.013+seed); t=np.clip(.45+(lum(x,y) if lum else 0)+r.normal(0,.14,n),0,1)
    for k,(f,b,dt) in enumerate(((.0,0,-.16),(.5,.5,.06))): # 밑은 어둡게, 끝은 꺾여 밝게
        aa=a+(a+math.pi/2)*b; bx=x+np.cos(a)*H*f*.9; by=y+np.sin(a)*H*f*.9; P.dabs(bx+np.cos(aa)*H*.32,by+np.sin(aa)*H*.32,H*.38,np.maximum(.9,H*wid*(1-.3*k)),aa,0,ramp(pal,t+dt),.95,jit=.03,hue=.015)
def fern(P,x,y,L,a,pal,seed=0,bend=1.,lum=0):
    r=np.random.RandomState(seed); n=int(13+L/17); s=np.linspace(.08,1,n); side=1 if math.cos(a)>=0 else -1; aa=a+side*bend*s**1.6; dx=np.cumsum(np.cos(aa))*L/n; dy=np.cumsum(np.sin(aa))*L/n; X,Y=x+dx,y+dy
    P.dabs(X,Y,L/n*1.3,max(1,L*.009),aa,2,ramp(pal,.3+lum),.95)
    for sg in (-1,1):
        l=L*.21*np.sin(np.clip(s*1.08,0,1)*math.pi)**.75*(1.05-s*.45)+2; b=aa+sg*(1.05-.4*s)+r.normal(0,.07,n); P.dabs(X+np.cos(b)*l*.55,Y+np.sin(b)*l*.55,l*.6*r.uniform(.8,1.12,n),np.maximum(1.1,np.minimum(L/n*.52,l*.2)),b,0,ramp(pal,np.clip(.52+lum+(.13 if sg*side<0 else -.1)+r.normal(0,.05,n),0,1)),.97,hue=.012)
def flowers(P,x,y,sz,col,seed=0,core=0xf2c94e):
    r=np.random.RandomState(seed); n=len(x)
    for k in range(5): a=k*2*math.pi/5+r.uniform(0,1,n); P.dabs(x+np.cos(a)*sz*.55,y+np.sin(a)*sz*.42,sz*.55,sz*.36,a,1,np.clip(col+(.05 if k%2 else -.06),0,1),1,jit=.03)
    P.dabs(x,y,sz*.26,sz*.22,0,1,rgb(core),1)
def save(p,im): cv2.imwrite(p,(np.clip(im[...,2::-1],0,1)*255+.5).astype(np.uint8))
