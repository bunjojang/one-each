# 게임 배경: 영상과 같은 과슈 붓으로 기와 마을을 칠한다. 층마다 WebP. 1단위 = 5px
import sys,os; sys.path.insert(0,'.'); from brush import *; import brush, cv2
from bg_forest import cloud
K=5; H=216*K; FL=186*K; out=sys.argv[1] if len(sys.argv)>1 else 'out'; os.makedirs(out,exist_ok=True)
B=[dict(sky=[0x7f93ad,0xb7a7ad,0xe9b795,0xfad39a,0xffecbe],sun=(262,92,21,0xfffbe8),cl=[0xb08a94,0xdaa590,0xf6cf9f,0xffefcb],far=[0xb99a8c,0xd2b092,0xe9caa0,0xf9e2b4],far2=[0x93807c,0xb1967f,0xcfb285,0xecd198],hill=[0x5d6a55,0x7c8557,0xa7a562,0xd8c97e],pine=[0x22382f,0x37543a,0x5c7a42,0x93a24e,0xd6cc72],bark=[0x2f2422,0x5a3a2c,0x8b5a3c,0xc08a5a,0xecc48a],tile=[0x2e3440,0x474f5b,0x687079,0x949591,0xc9bfa4],plas=[0x8f7c6c,0xbfa88c,0xe4cfa8,0xfbeccb],wood=[0x33211c,0x59382a,0x85573a,0xb4824f,0xe0b478],win=[0xf2b25a,0xffd98a,0xfff3c4],stone=[0x3c3a40,0x5b5757,0x827a70,0xafa48e,0xddcfae],grass=[0x25402f,0x47653a,0x7b8f45,0xb9b957,0xf0e08a],flo=1.,haze=0xf6d6a4,lit=1.),
 dict(sky=[0x16283a,0x1f3f50,0x325f6c,0x578a8c,0x8fb8a8],sun=(286,56,17,0xfdf8e2),cl=[0x274555,0x3b636c,0x6a938f,0xb3cbb4],far=[0x3f6d75,0x558487,0x739f9a,0x9abfae],far2=[0x2d535f,0x3f6a70,0x588581,0x7da596],hill=[0x1f3d42,0x2f554f,0x487460,0x739a76],pine=[0x0f2228,0x1a3836,0x2c5346,0x4a7657,0x7fa677],bark=[0x181f27,0x2c343a,0x4a5150,0x6f7a70,0x9fae98],tile=[0x172431,0x263a4a,0x3f5969,0x65838b,0x9fbab0],plas=[0x3b4a55,0x5b6c72,0x8a9a94,0xb7c4b0],wood=[0x1c1b22,0x352c2e,0x574439,0x80634a,0xb08d66],win=[0xf0a850,0xffd07c,0xfff0c0],stone=[0x1f2a36,0x35444f,0x566870,0x7f9390,0xafc2b2],grass=[0x12302e,0x21493c,0x3a6b4a,0x639061,0xa3c084],flo=.8,haze=0x7fa8a0,lit=.8),
 dict(sky=[0x54465f,0x8f5a68,0xcb7466,0xf0a077,0xffd2a0],sun=(250,86,25,0xffeccc),cl=[0x7d4d62,0xb0626a,0xe39478,0xffcf9f],far=[0x9a6670,0xb77b74,0xd8987f,0xf2b892],far2=[0x734f60,0x8f6167,0xb27a6e,0xd59b7c],hill=[0x46404a,0x5f5248,0x86704f,0xb8955f],pine=[0x1d2a2e,0x2f4238,0x4e5d3e,0x7f7c48,0xc09a5c],bark=[0x2a1c22,0x4d2f2f,0x7a4838,0xad6f4c,0xe2a474],tile=[0x2a2632,0x43394a,0x65535f,0x927577,0xc89f8c],plas=[0x6f5560,0x9c7a75,0xcaa28c,0xf0cba6],wood=[0x2c191e,0x4f2b2a,0x7b4334,0xab6a48,0xdc9c6c],win=[0xf58f4a,0xffbf72,0xffe9b4],stone=[0x33262e,0x523d42,0x7a5a54,0xa9806c,0xdcb08e],grass=[0x29352f,0x4a5234,0x77703d,0xae9549,0xe6c878],flo=.95,haze=0xe59a7c,lit=1.)]
def smul(P): return P.C
def hz(C,col,a,seed=1): # 공기 원근: 아래로 갈수록 안개
    h,w=C.shape[:2]; y=np.linspace(0,1,h)[:,None]; k=np.clip((y-a[0])/(a[1]-a[0]),0,1)*a[2]+a[3]; k=k*(.8+.4*noise(w,h,260,seed,3)); k=np.clip(k,0,1)[...,None]*C[...,3:4]; C[...,:3]=C[...,:3]*(1-k/np.maximum(C[...,3:4],1e-4))+rgb(col)*k; return C
def ridge(P,W,base,amp,fr,seed,pal,L=.7):
    xs=np.arange(W); n=lambda c,s:cv2.resize(np.random.RandomState(s).rand(1,int(W/c)+4).astype(np.float32),(W+int(c)*2,1),interpolation=cv2.INTER_CUBIC)[0][int(c/2):int(c/2)+W]; y=(base-amp*(n(fr,seed)*.72+n(fr*.36,seed+1)*.2+n(fr*.12,seed+2)*.08)); r=np.random.RandomState(seed); sl=np.gradient(cv2.GaussianBlur(y[None].astype(np.float32),(0,0),9)[0]); m=int(W*(P.h-y.min())/520); x=r.rand(m)*W; yy=y[x.astype(int)]+r.rand(m)**1.4*(P.h-y[x.astype(int)]); o=np.argsort(yy); x,yy=x[o],yy[o]; d=(yy-y[x.astype(int)])/P.h; nn=noise(W,P.h,240,seed+4,3); yi=np.clip(yy,0,P.h-1).astype(int)
    fillm=np.arange(P.h)[:,None]>=y[None]+4; P.C[fillm]=np.r_[rgb(pal[1]),1]
    t=.42+np.clip(sl[x.astype(int)]*L,-.25,.3)+(nn[yi,x.astype(int)]-.5)*1.1-d*.3+r.normal(0,.05,m); P.dabs(x,yy+8,r.uniform(26,70,m),r.uniform(9,22,m),np.arctan(sl[x.astype(int)])*.8+r.normal(0,.25,m)+np.where(r.rand(m)<.5,.5,-.4),3,ramp(pal,np.clip(t,0,1)),r.uniform(.4,.8,m),jit=.012); m=W//5; x=r.rand(m)*W; P.dabs(x,y[x.astype(int)]+9,r.uniform(12,34,m),r.uniform(5,10,m),np.arctan(sl[x.astype(int)]),1,ramp(pal,np.clip(.5+sl[x.astype(int)]*L+r.normal(.1,.08,m),0,1)),1,jit=.012); e=y+cv2.resize(r.rand(1,W//9).astype(np.float32),(W,1),interpolation=cv2.INTER_CUBIC)[0]*5; k_=np.clip(np.arange(P.h)[:,None]-e[None],0,1.6)/1.6; P.C*=k_[...,None].astype(np.float32); return y
def pine(P,x,y,h,seed,p):
    r=np.random.RandomState(seed); ln=r.uniform(-.28,.28)*h; pts=[(x,y+6),(x+ln*.2+h*.05,y-h*.3),(x+ln*.8-h*.04,y-h*.62),(x+ln,y-h*.93)]; trunk(P,pts,h*.036,h*.012,p['bark'][:5],flare=1.8,seed=seed,rough=.8); n=5+int(h>280)*2
    for i in range(n):
        t=.42+.55*i/(n-1); sd=0 if i==n-1 else (1 if i%2 else -1)*(1 if seed%2 else -1); rx=h*(.30-t*.10)*r.uniform(.85,1.25); px=x+ln*t+sd*rx*.78; py=y-h*t-h*.035
        if sd: trunk(P,[(x+ln*t,y-h*t+h*.05),((x+ln*t+px)/2,py+h*.03),(px+sd*rx*.3,py+4)],h*.014,2,p['bark'][:4],flare=1,rough=.5,seed=seed+i)
        for q in(-.55,.5,0): foliage(P,px+q*rx*.8,py+abs(q)*h*.02,rx*.62,h*.052*(1.2-abs(q)*.5),p['pine'],leaf=max(4,h*.0165),dens=1.05,seed=seed*31+i*3+int(q*4)+5,light=(.4,-.95) ,hang=.05,edge=1.3,lit=p['lit'])
def roof(P,x,y,w,h,p,seed,lift=.42,ins=.24,sc=1.):
    r=np.random.RandomState(seed); half=w/2; ev=lambda u:y+h-lift*h*np.abs(u)**3.2; ru=1-ins*2
    def tp(u): a=np.abs(u); return np.where(a<ru,y+a**2*h*.1,y+h*.1+np.clip((a-ru)/(ins*2),0,1)**.8*(h*.9-lift*h-10*sc))
    cw=11*sc; n=int(w/cw); T_=p['tile']
    us=np.linspace(-1,1,n*4); P.dabs(x+half+us*half,(tp(us)+ev(us))/2,cw*.8,(ev(us)-tp(us))/2+3,0,4,rgb(T_[0]),1,jit=.01)
    for i in range(n): # 기왓골 한 줄씩
        u=-1+2*(i+.5)/n; a,b=float(tp(u)),float(ev(u)); X=x+half+u*half; m=max(3,int((b-a)/(9*sc))); yy=np.linspace(a,b,m); t=.52+.2*u*(1 if p['lit']>.9 else .8)+r.normal(0,.05,m)-.1*np.linspace(0,1,m); P.dabs(np.full(m,X-1),yy,7*sc,cw*.36,math.pi/2,4,ramp(T_,np.clip(t,0,1)),1,jit=.02); P.dabs(np.full(m,X+cw*.12),yy-2,5*sc,cw*.13,math.pi/2,2,ramp(T_,np.clip(t+.28,0,1)),.8,jit=.02); P.dabs([X],[b+3*sc],cw*.46,5.4*sc,0,1,ramp(T_,np.array([.62+.15*u])),1)
    us=np.linspace(-.97,.97,int(w/(9*sc))); P.dabs(x+half+us*half,ev(us)+11*sc,8*sc,3*sc,0,4,np.where((np.arange(len(us))%2==0)[:,None],rgb(0x4f8f7c)*(.7+.3*p['lit']),rgb(0xb8503a)*(.7+.3*p['lit'])),.95,jit=.03); us=us[np.abs(us)<.9]; P.dabs(x+half+us*half,ev(us)+18*sc,9*sc,4*sc,0,4,rgb(p['wood'][1]),1)
    us=np.linspace(-ru,ru,int(w*ru/(9*sc))); P.dabs(x+half+us*half,tp(us)-3*sc,9*sc,5*sc,0,4,rgb(T_[1]),1); P.dabs(x+half+us*half,tp(us)-4*sc,8*sc,2.2*sc,0,4,rgb(p['plas'][2]),1); P.dabs(x+half+us*half,tp(us)-9*sc,9*sc,3*sc,0,4,ramp(T_,np.full(len(us),.72)),1)
    for s in(-1,1): X=x+half+s*ru*half; Y=float(tp(ru)); P.dabs([X,X+s*4*sc],[Y-12*sc,Y-22*sc],[7*sc,8*sc],[11*sc,5*sc],[1.57+s*.2,s*.3],1,ramp(T_,np.array([.4,.62])),1); q=np.linspace(ru,.99,14); P.dabs(x+half+s*q*half,tp(q)-1*sc,9*sc,4.4*sc,np.arctan2(np.gradient(tp(q)),s*np.gradient(q)*half),4,ramp(T_,np.full(14,.66+.1*s)),1)
def house(P,x,base,w,seed,p,sc=1.,on=.7,lamps=None):
    r=np.random.RandomState(seed); wall=(128+r.uniform(0,18))*sc; rh=(88+r.uniform(0,16))*sc; X=x+w*.14; W_=w*.72; y=base-wall
    stones(P,X-14*sc,base-20*sc,W_+28*sc,46*sc,p,seed,13*sc)
    n=int(W_*wall/(150*sc)); P.dabs(X+r.rand(n)*W_,y+r.rand(n)*(wall-26*sc),r.uniform(14,34,n)*sc,r.uniform(8,16,n)*sc,r.normal(0,.3,n),4,ramp(p['plas'],np.clip(.45+r.normal(0,.09,n),0,1)),.95,jit=.015)
    k=max(2,round(W_/(78*sc))); bw=W_/k; G=[]
    for i in range(k):
        a=X+i*bw+13*sc; b=bw-22*sc; t=y+22*sc; hh=wall-64*sc; lit=r.rand()<on; m=60; xs=a+r.rand(m)*b; ys=t+r.rand(m)*hh; c=ramp(p['win'],np.clip(.55+r.normal(0,.12,m)-(np.abs(xs-a-b/2)/b)*.5,0,1)) if lit else ramp(p['plas'],np.clip(.15+r.normal(0,.05,m),0,1)); P.dabs([a+b/2],[t+hh/2],b/2+3,hh/2+3,0,4,c[0],1); P.dabs(xs,ys,13*sc,9*sc,r.normal(0,.3,m),4,c,.85,jit=.01)
        wc=rgb(0xa86a34) if lit else rgb(p['wood'][2]); 
        for q in np.linspace(a,a+b,max(3,int(b/(13*sc)))): P.dabs([q],[t+hh/2],hh/2+4*sc,1.5*sc,math.pi/2+r.normal(0,.01),2,wc,.95)
        for q in np.linspace(t,t+hh,max(3,int(hh/(17*sc)))): P.dabs([a+b/2],[q],b/2+4*sc,1.4*sc,r.normal(0,.01),2,wc,.95)
        if lit: G.append((a+b/2,t+hh/2,b))
        P.dabs([a+b/2],[t+hh+10*sc],b/2+8*sc,6*sc,0,4,ramp(p['wood'],np.array([.55])),1)
    for i in range(k+1): q=X+i*bw; P.dabs([q-2*sc]*3,y+wall*np.array([.2,.5,.75])-6*sc,wall*.24,6.4*sc,math.pi/2,4,ramp(p['wood'],np.array([.42,.46,.4])),1); P.dabs([q+2*sc]*3,y+wall*np.array([.2,.5,.75])-6*sc,wall*.2,1.8*sc,math.pi/2,2,ramp(p['wood'],np.array([.72,.75,.7])),.9)
    for yy,c in((y+2*sc,.5),(base-24*sc,.52)): q=np.linspace(X-8*sc,X+W_+8*sc,int(W_/(26*sc))); P.dabs(q,np.full(len(q),yy),20*sc,6*sc,0,4,ramp(p['wood'],np.full(len(q),c)),1)
    m=int(W_/(5*sc)); P.dabs(X+r.rand(m)*W_,y+r.uniform(-2,17,m)*sc,24*sc,8*sc,0,3,rgb(p['wood'][0]),.6,lock=True) # 처마 그늘
    roof(P,x,y-rh-10*sc,w,rh,p,seed,sc=sc)
    for gx,gy,b in G: glow(P,gx,gy,b*1.5,p,.20)
def glow(P,x,y,R,p,a,col=0xffb45c):
    h,w=P.C.shape[:2]; x0,x1,y0,y1=[int(v) for v in(max(0,x-R),min(w,x+R),max(0,y-R),min(h,y+R))]; 
    if x1<=x0 or y1<=y0: return
    Y,X=np.mgrid[y0:y1,x0:x1]; g=(np.clip(1-np.hypot(X-x,Y-y)/R,0,1)**1.7*a)[...,None]; C=P.C[y0:y1,x0:x1]; C[...,:3]=C[...,:3]+(C[...,3:4]-C[...,:3])*g*rgb(col)
def stones(P,x,y,w,h,p,seed,s): # 돌 하나하나: 어두운 바탕, 몸, 밝은 윗면
    r=np.random.RandomState(seed); n=max(4,int(w*h/(s*s*1.3))); X=x+r.rand(n)*w; Y=y+r.rand(n)*h; P.dabs(X,Y,s*1.5,s*1.2,r.normal(0,.3,n),4,rgb(p['stone'][0]),1); rows=max(1,int(h/(s*1.25)))
    for j in range(rows):
        q=x+r.uniform(-s,0)
        while q<x+w: l=s*r.uniform(1.,2.3); cx=q+l/2; cy=y+(j+.5)*h/rows+r.normal(0,s*.08); t=.45+r.normal(0,.09)-.16*(j/max(1,rows))*(h>120); a=r.normal(0,.06); P.dabs([cx,cx-l*.05,cx-l*.12],[cy,cy-s*.12,cy-s*.3],[l*.6,l*.5,l*.36],[s*.72,s*.55,s*.2],[a]*3,[1,1,3],ramp(p['stone'],np.clip([t-.12,t+.04,t+.26],0,1)),[1,.9,.8],jit=.02); m=5; P.dabs(cx+r.uniform(-.4,.4,m)*l,cy+r.uniform(-.3,.4,m)*s,s*.18,s*.1,r.rand(m)*3,1,ramp(p['stone'],np.clip(t+r.normal(-.05,.12,m),0,1)),.6); q+=l
def save(n,C,q=88): 
    from PIL import Image
    a=np.clip(C[...,3:4],0,1); c=np.where(a>.002,C[...,:3]/np.maximum(a,.002),0); im=(np.clip(np.dstack([c,a]),0,1)*255+.5).astype(np.uint8); Image.fromarray(im if n[:3]!='sky' else im[...,:3]).save(f'{out}/{n}.webp',quality=q,method=6,alpha_quality=90)
def make(k):
    p=B[k]; W=420*K; P=Paint(W,H,k+1); sx,sy,sr,sc=p['sun']; sx*=K; sy*=K; sr*=K; y,x=np.mgrid[0:H,0:W].astype(np.float32); g=np.clip(1-np.hypot(x-sx,(y-sy)*1.2)/(150*K),0,1); t=np.clip(y/(175*K)*.9+(noise(W,H,420,k+3)-.5)*.14+g**2*.5,0,1); P.C[...,:3]=ramp(p['sky'],t); P.C[...,3]=1; r=np.random.RandomState(k)
    n=2600; X=r.rand(n)*W; Y=r.rand(n)*H; P.dabs(X,Y,r.uniform(60,170,n),r.uniform(12,34,n),r.normal(-.08,.12,n),3,ramp(p['sky'],np.clip(t[Y.astype(int),X.astype(int)]+r.normal(0,.05,n),0,1)),.4,jit=.006)
    d=np.hypot(x-sx,y-sy); P.C[...,:3]+=(rgb(sc)-P.C[...,:3])*(np.clip((sr-d)/3+.5,0,1)+np.clip(1-(d-sr)/(26*K),0,1)**2*(d>sr)*.42)[...,None]
    if k==1:
        m=8; a=r.rand(m)*6.28; q=np.sqrt(r.rand(m))*sr*.65; P.dabs(sx+np.cos(a)*q,sy+np.sin(a)*q,r.uniform(9,24,m),r.uniform(7,18,m),a,1,rgb(0xdfe6d0),.7); n=130; P.dabs(r.rand(n)*W,r.rand(n)**1.3*H*.55,r.uniform(1.4,3.4,n),r.uniform(1.4,3.4,n),0,1,rgb(0xeaf3dc),r.uniform(.4,1,n))
    for i in range(9): # 새털구름
        X0,Y0,l=r.rand()*W,H*r.uniform(.05,.42),r.uniform(180,420); m=int(l*.5); u=r.normal(0,.4,m); v=r.normal(0,1,m)*np.exp(-u*u*2); P.dabs(X0+u*l,Y0+v*l*.045-u*l*.06,r.uniform(24,80,m),r.uniform(3,10,m),-.06+r.normal(0,.09,m),3,ramp(p['cl'],np.clip(.62-v*.22+r.normal(0,.12,m),0,1)),r.uniform(.25,.7,m),jit=.006)
    for i in range(7): cloud(P,W*(i+.5)/7+r.normal(0,70),H*r.uniform(.50,.60),r.uniform(150,300),r.uniform(70,190 if k!=1 else 110),p['cl'],k*50+i,light=(.45 if sx>W/2 else -.45,-.8),k=1.2)
    save(f'sky{k}',P.C,90)
    W=450*K; P=Paint(W,H,5); ridge(P,W,158*K,92*K,74*K,3+k,p['far']); hz(P.C,p['haze'],(.45,.85,.75,.22)); Q=Paint(W,H,6); ridge(Q,W,178*K,66*K,50*K,27+k*3,p['far2']); hz(Q.C,p['haze'],(.6,.88,.7,.1),2); a=Q.C[...,3:4]; P.C=P.C*(1-a)+Q.C; save(f'far{k}',P.C,84)
    W=510*K; P=Paint(W,H,7); yy=ridge(P,W,186*K,44*K,66*K,31+k*7,p['hill']); 
    for i in range(20): x=r.rand()*W; pine(P,x,yy[int(x)]+10,r.uniform(95,190),i+k*40,p)
    for i in range(26): x=r.rand()*W; foliage(P,x,yy[int(x)]+r.uniform(0,60),r.uniform(40,90),r.uniform(18,34),p['pine'],leaf=6,dens=.8,seed=i+k*70,lit=p['lit'])
    if k<2: house(P,300*K,152*K,300,5+k,p,.62)
    hz(P.C,p['haze'],(.62,.86,.62,.16),3); save(f'mid{k}',P.C,84)
    W=600*K; P=Paint(W,H,8); 
    for x,h,s in((46,78,4),(268,66,9),(512,84,13),(150,58,17),(400,60,21)): pine(P,x*K,178*K,h*K,s+k,p)
    if k<2: [house(P,x*K,b*K,w*K,s+k*9,p,1.,o) for x,b,w,s,o in((84,177,96,2,.8),(182,178,76,6,.6),(314,177,108,11,.8),(430,178,80,15,.6),(536,177,90,19,.7))]
    else:
        house(P,54*K,177*K,116*K,41,p,1.,.9); house(P,428*K,177*K,120*K,47,p,1.,.9); red=[0x4a1c22,0x7d2c2a,0xb24a38,0xe08a62] # 홍살문
        for X in(228,332): trunk(P,[(X*K,180*K),(X*K+3,130*K),(X*K,80*K)],13,11,red,flare=1.25,seed=X,rough=.7)
        for y in(92,107): trunk(P,[(214*K,y*K),(280*K,y*K-3),(346*K,y*K)],10,10,red,flare=1,seed=y,rough=.7)
        for i in range(17): X=(236+i*5.7)*K; trunk(P,[(X,112*K),(X+1,92*K),(X,73*K)],4,1.6,red,flare=1,seed=i,rough=.4)
    n=1500; x=r.rand(n)*W; P.dabs(x,(176+r.rand(n)*40)*K,r.uniform(20,60,n),r.uniform(7,15,n),r.normal(0,.12,n),4,ramp(p['grass'][:3]+p['stone'][1:2],np.clip(.35+r.normal(0,.14,n),0,1)),1,jit=.02); [foliage(P,r.rand()*W,(177+r.rand()*6)*K,r.uniform(40,110),r.uniform(16,34),p['pine'],leaf=7,dens=.8,seed=i+900,lit=p['lit']) for i in range(34)]; grass(P,0,W,lambda x,r:(178+r.rand(len(x))*10)*K,lambda y:np.full_like(y,34),p['grass'],2600,seed=k)
    hz(P.C,p['haze'],(.72,.92,.45,.12),4); P.C[...,:3]*=np.array([.90,.88,.91],np.float32); save(f'town{k}',P.C,86)
    W=760*K; P=Paint(W,H,9); P.C[FL+6:]=np.r_[rgb(p['stone'][0])*1.15,1]; stones(P,-20,FL+24,W+40,H-FL+10,p,5+k,40); P.C[:FL+1]=0; n=2600; x=r.rand(n)*W; yq=r.rand(n); P.dabs(x,FL+2+yq*25,r.uniform(26,70,n),r.uniform(4,9,n),r.normal(0,.03,n),4,ramp(p['stone'],np.clip(.78-yq*.3+r.normal(0,.07,n),0,1)),1,jit=.02); x=np.cumsum(r.uniform(70,170,60)); x=x[x<W]; P.dabs(x,np.full(len(x),FL+14),13,1.8,1.35,2,rgb(p['stone'][1]),.9); P.dabs(r.rand(700)*W,FL+29+r.normal(0,1.5,700),r.uniform(20,40,700),3.4,0,2,rgb(p['stone'][0]),.9); n=500; P.dabs(r.rand(n)*W,FL+r.normal(1,1.2,n),r.uniform(20,60,n),2.2,0,2,ramp(p['stone'],np.full(n,.97)),.8)
    ln=noise(W,60,300,k+2)[30]; cx=[i for i in range(0,W,26) if ln[i]>.5]
    for i,X in enumerate(cx): foliage(P,X+r.normal(0,14),FL+16+r.rand()*16,r.uniform(18,46),r.uniform(8,20),p['grass'],leaf=5,dens=.8,seed=i+k*300,lit=p['lit'])
    x=r.rand(5200)*W; x=x[ln[x.astype(int)]>.47+r.normal(0,.03,len(x))]; grass(P,0,1,lambda q,r:np.zeros(1),lambda y:y+1,p['grass'],1,seed=1); m=len(x); a=-math.pi/2+r.normal(0,.3,m); h=r.uniform(14,46,m); tt=np.clip(.5+r.normal(0,.17,m),0,1); P.dabs(x+np.cos(a)*h*.4,FL+6+np.sin(a)*h*.4,h*.5,np.maximum(1.6,h*.07),a,0,ramp(p['grass'],tt-.1),1); P.dabs(x+np.cos(a)*h*.85,FL+6+np.sin(a)*h*.85,h*.34,np.maximum(1.4,h*.055),a+np.sign(np.cos(a))*.35,0,ramp(p['grass'],np.clip(tt+.14,0,1)),1)
    for c,q in((0xf7f3e2,46),(0xf3b6c0,30),(0x9db4e6,34),(0xf6da6a,30)): X=r.rand(q)*W; X=X[ln[X.astype(int)]>.45]; flowers(P,X,FL-r.uniform(4,34,len(X)),r.uniform(4.5,7.5,len(X)),rgb(c)*p['flo'],seed=q)
    for X in range(74,760,190): # 청사초롱
        x=X*K; w_=p['wood']; trunk(P,[(x,FL+6),(x+2,FL-170),(x,FL-335)],8,6.5,w_,flare=1.7,seed=X,rough=.9); trunk(P,[(x-12,FL-318),(x+50,FL-321),(x+98,FL-316)],6,4.5,w_,flare=1,seed=X+1); trunk(P,[(x+4,FL-268),(x+22,FL-296),(x+44,FL-318)],3.4,2.6,w_,flare=1,seed=X+2,rough=.5); stones(P,x-26,FL-16,56,22,p,X,15); lx=x+80; ly=FL-248; m=150; a=r.rand(m)*6.28; q=np.sqrt(r.rand(m)); dx=np.cos(a)*q*24; dy=np.sin(a)*q*42; P.dabs([lx],[ly-56],22,1.4,1.57,2,rgb(w_[0]),1); P.dabs([lx],[ly],25,44,0,1,rgb(0xd0482e),1); e=np.abs(dx)/24; top=dy<2; c=np.where(top[:,None],ramp([0xffb45e,0xee6a38,0xb5341f],e**1.2),ramp([0xc8efe6,0x6fb0cc,0x34628e],e**1.2)); P.dabs(lx+dx,ly+dy,8,11,0,4,c,.9,jit=.02); [P.dabs([lx+q_],[ly],42,1.2,1.57,2,rgb(0x8a2c20),.5) for q_ in(-15,-5,6,16)]; P.dabs([lx,lx],[ly-43,ly+43],15,5,0,4,rgb(w_[0]),1); P.dabs([lx-2,lx+2,lx],[ly+62]*3,17,1.4,[1.5,1.64,1.57],2,rgb(0xc8432c),1); glow(P,lx,ly,300,p,.50 if k==1 else .32)
    y=np.linspace(0,1,H)[:,None,None]; P.C[...,:3]*=1-np.clip((y-.885)/.115,0,1)*.42; save(f'play{k}',P.C,88)
    P=Paint(330*K,24*K,10); X=0
    for w in(90,100,110): W_=w*K; x=np.arange(X+6,X+W_-4,11.); m=len(x); P.dabs([X+W_/2],[60],W_/2-14,24,0,4,rgb(p['wood'][1]),1); q=np.arange(X+26,X+W_-22,16.); P.dabs(q,np.full(len(q),64),7.4,5.6,0,4,np.where((np.arange(len(q))%2==0)[:,None],rgb(0x4f9480),rgb(0xc2563c))*(.72+.28*p['lit']),1); P.dabs(q,np.full(len(q),75),9,3,0,4,ramp(p['wood'],np.full(len(q),.62)),1); P.dabs([X+W_/2],[38],W_/2-1,15,0,4,rgb(p['tile'][0]),1); P.dabs(x,np.full(m,39),15,4.6,1.57,4,ramp(p['tile'],np.clip(.62+r.normal(0,.05,m),0,1)),1); P.dabs(x-1,np.full(m,36),11,1.6,1.57,2,ramp(p['tile'],np.full(m,.95)),.9); P.dabs(x,np.full(m,52),5.4,5.4,0,1,ramp(p['tile'],np.full(m,.78)),1); q=np.arange(X+8,X+W_-4,14.); P.dabs(q,np.full(len(q),24),12,5.6,0,4,ramp(p['tile'],np.clip(.72+r.normal(0,.04,len(q)),0,1)),1); P.dabs(q,np.full(len(q),20.5),12,2.4,0,4,ramp(p['plas'],np.full(len(q),.98)),1); X+=W_+10*K
    save(f'plat{k}',P.C,90)
    W=900*K; P=Paint(W,H,11); ln=noise(W,60,420,k+22)[30]; dk=[p['pine'][0]]+p['grass'][:3]; n=2600; x=r.rand(n)*W; x=x[ln[x.astype(int)]>.5]; m=len(x); h=r.uniform(50,130,m); a=-math.pi/2+r.normal(0,.3,m); P.dabs(x+np.cos(a)*h*.4,H+8+np.sin(a)*h*.4,h*.5,h*.06,a,0,ramp(dk,np.clip(.35+r.normal(0,.15,m),0,1)),1); P.dabs(x+np.cos(a)*h*.85,H+8+np.sin(a)*h*.85,h*.36,h*.045,a+np.sign(np.cos(a))*.35,0,ramp(dk,np.clip(.55+r.normal(0,.15,m),0,1)),1)
    for i in range(16): X=r.rand()*W; ln[int(X)]>.48 and [fern(P,X,H+14,r.uniform(110,170),a_+r.normal(0,.1),dk,seed=i*9+j,lum=.05) for j,a_ in enumerate((-2.8,-2.3,-1.8,-1.3,-.8,-.35))]
    save(f'fore{k}',P.C,82)
if __name__=='__main__':
    for k in range(3): make(k); print(k,flush=True)
