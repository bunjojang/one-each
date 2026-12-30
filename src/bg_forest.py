# 버려진 숲: 넓은 전경. 새벽(cool)과 해 뜬 뒤(warm)를 같은 붓질로 두 번 칠한다.
import sys,time; from brush import *
W,H=2304,1296
PAL={ # 해 뜨기 전 / 뜬 뒤
 'cool':dict(sky=[0x9db8b4,0xb9cdc0,0xd3dcc6],far=[0x7f9f9d,0x8dadA7,0xa0bdb2,0xb6cdbf],mid=[0x3f6463,0x527975,0x6c9285,0x8dab95],leaf=[0x1b3a3a,0x2b524a,0x44705a,0x68906a,0x93ad7c],near=[0x0f2628,0x193835,0x2a4f43,0x447050,0x6b8d5e],bark=[0x1f2b2e,0x35413f,0x55605a,0x7c8478,0x9ea393],moss=[0x24473a,0x3f6a48,0x668c55,0x93ad68],grass=[0x1d3d36,0x33604a,0x55835a,0x86a66b,0xb3c486],earth=[0x2c3a36,0x43534a,0x5f6d5b,0x7f8a70],flo=.86),
 'warm':dict(sky=[0xf6dc9c,0xfbe9b8,0xfff6d8],far=[0xb9b98a,0xccc894,0xe0d8a4,0xf0e6ba],mid=[0x5f7f58,0x7f9a5e,0xa5b46c,0xd2cf86],leaf=[0x1f4038,0x33613f,0x5b8a42,0x9db84e,0xe6df7c],near=[0x11282a,0x1c3f36,0x346040,0x64883f,0xaeb858],bark=[0x2a2a2c,0x4a4238,0x776650,0xb0946a,0xe6cc98],moss=[0x28503a,0x4e8040,0x8fae48,0xd8d66c],grass=[0x1f4636,0x3b7242,0x74a048,0xb9c85a,0xf4ec96],earth=[0x33402f,0x545a3c,0x82794e,0xb8a368],flo=1.)}
def layers(mode,seed=7):
    p=PAL[mode]; out={}
    # 0 하늘빛과 아주 먼 숲
    P=Paint(W,H,seed); yy=np.linspace(0,1,H)[:,None]; xx=np.linspace(0,1,W)[None]; g=np.clip(1-np.hypot((xx-.6)*1.5,(yy-.3)*1.3)*1.1+(noise(W,H,300,3)-.5)*.35,0,1); P.C[...,:3]=ramp(p['sky'],g); P.C[...,3]=1
    r=np.random.RandomState(seed); n=2600; x=r.rand(n)*W; y=r.rand(n)*H*.8; P.dabs(x,y,r.uniform(50,120,n),r.uniform(12,30,n),r.normal(-.25,.4,n),3,ramp(p['sky'],g[y.astype(int),x.astype(int)]+r.normal(0,.12,n)),.28,jit=.015)
    for i in range(26): x=r.rand()*W; w=r.uniform(9,24); trunk(P,[(x,H*.7),(x+r.normal(0,14),H*.35),(x+r.normal(0,30),-40)],w,w*.6,[p['far'][0],p['far'][1],p['far'][2],p['sky'][1]],flare=1.2,rough=.4,seed=i+100)
    for i in range(30): foliage(P,r.rand()*W,r.uniform(-40,H*.3)*(1),r.uniform(120,260),r.uniform(50,110),p['far'],leaf=6,dens=.5,seed=i+50,edge=.7)
    for i in range(26): foliage(P,r.rand()*W,H*r.uniform(.5,.62),r.uniform(90,190),r.uniform(34,70),p['far'],leaf=5,dens=.55,seed=i+150,edge=.6)
    out['far']=P.C
    # 1 가운데 숲
    P=Paint(W,H,seed+1); mb=[p['mid'][0],p['mid'][1],p['mid'][2],p['mid'][3]]
    for i,(x,w) in enumerate([(120,46),(330,30),(560,40),(1640,38),(1850,52),(2090,34),(2230,48),(980,20),(1330,22)]):
        k=r.normal(0,40); trunk(P,[(x,H*.74),(x+k*.3,H*.48),(x+k,H*.2),(x+k*1.4,-60)],w,w*.62,mb,flare=1.9,seed=i+20,moss=[mb[0],mb[1],mb[2]],mossamt=.4)
        for j in range(3): sx=x+k*(.3+.35*j); sy=H*(.42-.13*j); dr=1 if (i+j)%2 else -1; z_=r.uniform(.6,1.25); up=r.uniform(.5,1.3); trunk(P,[(sx,sy),(sx+dr*46*z_,sy-40*up),(sx+dr*78*z_,sy-96*up),(sx+dr*132*z_,sy-150*up)],w*.26,3,mb,flare=1.2,rough=.6,seed=i*7+j); w>33 and foliage(P,sx+dr*130*z_,sy-160*up,58*z_,30*z_,p['mid'],leaf=7,dens=.6,seed=i*7+j+900)
    for i in range(34):
        x=r.rand()*W; e=abs(x/W-.52)*2; foliage(P,x,r.uniform(-60,H*(.05+.3*e)),r.uniform(110,230),r.uniform(52,100),p['mid'][:1]+p['leaf'][1:4]+[p['mid'][3]] if i%3==0 else p['mid'],leaf=8,dens=.62,seed=i+250)
    for i in range(30): x=r.rand()*W; foliage(P,x,H*r.uniform(.62,.7),r.uniform(80,180),r.uniform(36,74),p['mid'],leaf=7,dens=.7,seed=i+350)
    out['mid']=P.C
    # 2 빈터 바닥
    P=Paint(W,H,seed+2); top=lambda x:H*.655+26*np.sin(x*.004+1)+16*np.sin(x*.011)+np.exp(-((x-1180)/420)**2)*-34
    ln=noise(W,H,170,seed+9,3); lum=lambda x,y:(ln[np.clip(y,0,H-1).astype(int),np.clip(x,0,W-1).astype(int)]-.5)*1.15+.06
    n=9000; x=r.rand(n)*W; y=top(x)+(H*.4)*r.rand(n)**.8; o=np.argsort(y); x,y=x[o],y[o]; d=(y-H*.6)/(H*.4); P.dabs(x,y,24+70*d,7+15*d,r.normal(0,.12,n),4,ramp(p['earth'][:2]+p['grass'][:3],.4+lum(x,y)*.8+r.normal(0,.06,n)),1.,jit=.03,hue=.012)
    yf=lambda x,r:top(x)+(H*.42)*r.rand(len(x))**.75; hh=lambda y:7+np.clip((y-H*.62)/(H*.38),0,1.1)**1.2*46
    grass(P,0,W,yf,hh,p['grass'],26000,seed=seed,lum=lum)
    for i in range(46): x=r.rand()*W; y=top(x)+r.uniform(.05,.36)*H; s=(y-H*.58)/(H*.4); [fern(P,x,y,(60+150*s)*r.uniform(.7,1.1),a+r.normal(0,.12),p['grass'],seed=i*9+j,lum=float(lum(np.array([x]),np.array([y]))[0])*.6) for j,a in enumerate((-2.9,-2.4,-1.9,-1.25,-.75,-.3))]
    for i in range(70): x=r.rand()*W; foliage(P,x,top(x)+r.uniform(-6,16),r.uniform(40,95),r.uniform(12,26),p['grass'][:4] if i%2 else p['moss'][:4],leaf=6,dens=.8,seed=i+700,lit=.8)
    grass(P,0,W,lambda x,r:top(x)+r.uniform(-8,26,len(x)),lambda y:np.full_like(y,17),p['grass'],2600,seed=seed+8,lum=lambda x,y:lum(x,y)-.05)
    for c,k in ((0xf7f3e2,130),(0xf3b6c0,60),(0x9db4e6,90),(0xf6da6a,80)):
        cx=r.rand(9)*W; j=r.randint(0,9,k); x=cx[j]+r.normal(0,70,k); y=top(x)+r.uniform(.04,.38,k)*H; o=np.argsort(y); flowers(P,x[o],y[o],3+7*np.clip((y[o]-H*.62)/(H*.38),0,1),rgb(c)*p['flo'],seed=k)
    grass(P,0,W,lambda x,r:H*.93+r.rand(len(x))*H*.12,lambda y:np.full_like(y,74),p['grass'],2600,seed=seed+3,lum=lambda x,y:lum(x,np.minimum(y,H-1))-.1)
    out['ground']=P.C
    # 3 앞쪽 큰 나무와 덤불(어두운 액자)
    P=Paint(W,H,seed+3); nb=[p['near'][0]]+p['bark'][:4]
    for i,(pts,w0,w1) in enumerate([([(150,H*1.04),(190,H*.6),(120,H*.2),(160,-90)],120,84),([(2190,H*1.05),(2130,H*.62),(2200,H*.24),(2150,-90)],104,74)]):
        trunk(P,pts,w0,w1,nb,flare=2.1,seed=40+i,moss=[p['near'][1],p['near'][2],p['near'][3],p['near'][4]],mossamt=1.1,light=1 if i==0 else -1,rim=rgb(p['bark'][4]))
        for j,(ang) in enumerate((.25,.05,-.12)): q=1 if i==0 else -1; bx,by=pts[0][0]+q*70,H*.95; trunk(P,[(bx,by-40),(bx+q*120,by+20+j*24),(bx+q*(260-j*50),by+60+j*30)],34,8,nb,flare=1,seed=60+i*5+j,moss=[p['near'][1],p['near'][2],p['near'][3]],mossamt=.9)
    trunk(P,[(170,H*.3),(330,H*.2),(560,H*.13),(760,H*.12)],40,7,nb,flare=1.2,seed=77,moss=[p['near'][1],p['near'][3]],mossamt=.8); trunk(P,[(2150,H*.27),(1980,H*.15),(1760,H*.09)],34,6,nb,flare=1.2,seed=78,moss=[p['near'][1],p['near'][3]],mossamt=.8)
    for i,(x,y,rx,ry) in enumerate([(80,40,330,150),(420,30,260,110),(700,50,170,80),(2240,60,320,160),(1930,20,260,110),(1680,30,150,70),(20,330,130,110),(2300,360,120,110),(520,150,110,48),(1840,140,110,50)]): foliage(P,x,y,rx,ry,p['near'],leaf=13,dens=.9,seed=i+450,light=(.5,-.7) if x<W/2 else (-.5,-.7),lit=.95)
    for i in range(15): x=(r.uniform(-20,560) if i%2 else r.uniform(1780,W+20)); y=H*r.uniform(.94,1.05); [fern(P,x,y,r.uniform(190,320),a+r.normal(0,.12),p['near'],seed=i*11+j,lum=.03) for j,a in enumerate((-2.85,-2.35,-1.85,-1.3,-.8,-.3))]
    out['near']=P.C
    return out
def lookup(seed=5): # 올려다본 수관의 틈
    P=Paint(W,H,seed); r=np.random.RandomState(seed); cx,cy=W*.5,H*.42; y,x=np.mgrid[0:H,0:W].astype(np.float32); d=np.hypot((x-cx)/W*1.5,(y-cy)/H*1.15); g=np.clip(1-d*1.6+(noise(W,H,260,4)-.5)*.3,0,1); sk=[0xf0c98a,0xf9dc9c,0xfdecbc,0xfffae6]; P.C[...,:3]=ramp(sk,g); P.C[...,3]=1
    n=1800; X=r.rand(n)*W; Y=r.rand(n)*H; P.dabs(X,Y,r.uniform(50,120,n),r.uniform(12,30,n),r.normal(-.3,.5,n),3,ramp(sk,g[Y.astype(int),X.astype(int)]+r.normal(0,.1,n)),.35,jit=.015)
    q=PAL['warm']; far=[0x9aa66a,0xb9bb78,0xd8cf8c,0xf3e6ac]
    def ring(R0,R1,pal,leaf,n,sz,seed,lit=1.):
        rr=np.random.RandomState(seed); A=np.sort(rr.rand(n)*2*math.pi)[rr.permutation(n)]; Q=rr.uniform(R0,R1,n)
        for i in np.argsort(Q): a,k=A[i],Q[i]*(1+.22*math.sin(A[i]*3+seed)+.1*math.sin(A[i]*7)); px,py=cx+math.cos(a)*k*W*.5,cy+math.sin(a)*k*H*.62; foliage(P,px,py,sz*rr.uniform(.7,1.3),sz*.62*rr.uniform(.7,1.2),pal,leaf=leaf,dens=.75,seed=seed*99+i,light=(-math.cos(a),-math.sin(a)),lit=lit)
    ring(.38,.75,far,7,34,120,1); 
    for i,a in enumerate((.25,.75,1.25,2.0,2.5,2.95,3.6,4.3,5.35,5.95)): R=1.5; e=r.uniform(.42,.6); trunk(P,[(cx+math.cos(a)*W*R*.5,cy+math.sin(a)*H*R*.68),(cx+math.cos(a+.05)*W*.42,cy+math.sin(a+.05)*H*.55),(cx+math.cos(a+.02)*W*e*.5,cy+math.sin(a+.02)*H*e*.62)],70 if i%2 else 48,9,[q['near'][0]]+q['bark'][:4],flare=1.5,seed=i+5,moss=q['near'][1:4],mossamt=.6)
    for i,a in enumerate((.25,.75,1.25,2.0,2.5,2.95,3.6,4.3,5.35,5.95)): rr=np.random.RandomState(i+70); [foliage(P,cx+math.cos(a+rr.normal(0,.05))*W*.5*e,cy+math.sin(a+rr.normal(0,.05))*H*.62*e,rr.uniform(110,170),rr.uniform(60,95),q['leaf'],leaf=10,dens=.8,seed=i*9+int(e*10),light=(-math.cos(a),-math.sin(a))) for e in (.56,.74)]
    ring(.62,1.0,q['leaf'],10,44,150,2); ring(.95,1.45,q['near'],14,40,230,3,.9); return P.C[...,:3]
def cloud(P,cx,cy,w,h,pal,seed,light=(-.7,-.6),k=1.): # 뭉게구름: 둥근 덩이를 쌓고 붓으로 결을 준다
    r=np.random.RandomState(seed); n=int(30*k); X=cx+r.normal(0,.42,n)*w; e=np.exp(-((X-cx)/(w*.62))**2); Y=cy-r.rand(n)*h*e; R=h*.34*r.uniform(.55,1.2,n)*(.55+.6*e); o=np.argsort(Y)
    for i in o:
        m=int(70+R[i]*.9); a=r.rand(m)*2*math.pi; q=np.sqrt(r.rand(m))*R[i]; dx=np.cos(a)*q; dy=np.sin(a)*q*.86; t=.46+.42*(dx*light[0]+dy*light[1])/R[i]-.2*(Y[i]-cy+h*.5)/h+r.normal(0,.045,m); s=np.maximum(3,R[i]*r.uniform(.12,.34,m)); P.dabs(X[i]+dx,Y[i]+dy,s*1.25,s*.8,np.arctan2(dy,dx)+1.57+r.normal(0,.3,m),1,ramp(pal,np.clip(t,0,1)),r.uniform(.55,.95,m),jit=.008)
    m=int(160*k); P.dabs(cx+r.normal(0,.62,m)*w,cy+r.normal(0,.05,m)*h,r.uniform(.05,.16,m)*w,r.uniform(.015,.05,m)*h,r.normal(0,.05,m),3,ramp(pal,r.uniform(.1,.42,m)),.5,jit=.01)
def sky(seed=11,h=1900): # 황금빛 하늘과 구름바다(세로로 길게, 카메라가 훑는다)
    P=Paint(W,h,seed); r=np.random.RandomState(seed); y,x=np.mgrid[0:h,0:W].astype(np.float32); sx,sy=W*.26,h*.66; t=np.clip(y/(h*.78)+(noise(W,h,500,3)-.5)*.1,0,1); sk=[0x3f7f9c,0x62a0ad,0x9cc3b4,0xdcd9a8,0xfbdc92,0xffc977]; g=np.clip(1-np.hypot((x-sx)/W*1.1,(y-sy)/h*1.5)*1.7,0,1)[...,None]; P.C[...,:3]=ramp(sk,t)*(1-g*.85)+rgb(0xfff3c4)*g*.85; P.C[...,3]=1
    n=3400; X=r.rand(n)*W; Y=r.rand(n)*h; c=P.C[Y.astype(int),X.astype(int),:3]; P.dabs(X,Y,r.uniform(70,190,n),r.uniform(12,34,n),r.normal(-.08,.1,n),3,c*r.uniform(.965,1.05,(n,1)),.4,jit=.006)
    for i in range(15): # 새털구름: 마른 붓으로 길게 쓸어 준다
        X0,Y0,l=r.rand()*W,h*r.uniform(.05,.44),r.uniform(160,420); m=int(l*.5); u=r.normal(0,.4,m); v=r.normal(0,1,m)*np.exp(-u*u*2); P.dabs(X0+u*l,Y0+v*l*.045-u*l*.1,r.uniform(24,80,m),r.uniform(3,10,m),-.1+r.normal(0,.09,m)-v*.05,3,ramp([0xb4cdbf,0xf0e6c0,0xfff8e2],np.clip(.55-v*.22+r.normal(0,.12,m),0,1)),r.uniform(.25,.7,m),jit=.006)
    pal=[0xa98f97,0xcfa89a,0xf0c99a,0xfde7b8,0xfffbe8]; pf=[0xcba890,0xe6c294,0xf8dba4,0xffefc6]
    for i in range(16): cloud(P,W*(i+.5)/16+r.normal(0,60),h*r.uniform(.66,.72),r.uniform(110,220),r.uniform(50,130),pf,i+20,k=.8)
    cloud(P,W*.82,h*.74,330,560,pal,41,k=2.6); cloud(P,W*.60,h*.77,220,300,pal,44,k=1.7); cloud(P,W*.04,h*.77,250,380,pal,47,k=1.9)
    for i in range(24): cloud(P,W*r.rand(),h*(.76+.2*(i/24))+r.normal(0,10),r.uniform(190,420),r.uniform(90,210),pal if i%3 else pf,i+60,k=1.2)
    return P.C[...,:3]
def crowns(n=9,sz=360): # 위에서 비스듬히 본 나무 하나씩
    out=[]
    for m in('cool','warm'):
        q=PAL[m]; A=[]
        for i in range(n): P=Paint(sz,sz,i); pal=[q['leaf'],q['leaf'],q['moss'],q['grass'],q['near']][i%5]; r=np.random.RandomState(i+5); foliage(P,sz*.5,sz*.62,sz*.33,sz*.24,[pal[0]]+pal[:3],leaf=8,dens=.8,seed=i); [foliage(P,sz*(.5+a*.2),sz*(.55-b*.12),sz*r.uniform(.17,.24),sz*r.uniform(.12,.17),pal,leaf=8,dens=.95,seed=i*20+j,light=(-.7,-.75)) for j,(a,b) in enumerate([(-1,.1),(1,0),(-.5,1),(.55,1.1),(0,.4),(0,1.6)])]; A.append(P.C)
        out.append(A)
    return out
if __name__=='__main__':
    np.save('cache_lookup.npy',(np.clip(lookup(),0,1)*255).astype(np.uint8)); np.save('cache_sky.npy',(np.clip(sky(),0,1)*255).astype(np.uint8)); C=crowns(); np.save('cache_crowns.npy',(np.clip(np.array(C),0,1)*255).astype(np.uint8))
    save('b_look.png',np.load('cache_lookup.npy')/255); save('b_sky.png',np.load('cache_sky.npy')/255)
    for m in ('cool','warm'):
        t=time.time(); L=layers(m); np.savez_compressed(f'cache_forest_{m}.npz',**{k:(np.clip(v,0,1)*255+.5).astype(np.uint8) for k,v in L.items()}); im=L['far'][...,:3]
        for k in ('mid','ground','near'): im=over(im,L[k])
        save(f'f_{m}.png',im); print(m,time.time()-t)
