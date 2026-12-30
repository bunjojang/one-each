# 도형 목록을 영상과 같은 셀 그림으로: 부품마다 부풀린 면, 2단 그림자, 앞 부품이 드리우는 그림자, 강약 있는 잉크선
import sys,json,numpy as np,cv2,math; sys.path.insert(0,'.'); from brush import noise,rgb
from scipy.interpolate import CubicSpline
K=5; SS=2; Q=K*SS
SHARP={'hat_','crown','band','blade','shine','tooth','mouth','trunk','plate','ink','gap','nail','guard','skirt','eye','ear2','ear','earin','lap','pleat'}
def smooth(P,n=8):
    P=np.asarray(P,float); q=np.vstack([P,P[:1]]); d=np.r_[0,np.cumsum(np.maximum(np.hypot(*np.diff(q,axis=0).T),1e-3)**.5)]; return CubicSpline(d,q,bc_type='periodic')(np.linspace(0,d[-1],len(P)*n))
def render(F,seed=0,line=1.,L=(-.55,-.83),worn=True):
    pts=[]; 
    for s in F['S']:
        if s['t'] in'cl': r=max(s.get('r',.5),s.get('q',.5)); pts+=[[s['a'][0]-r,s['a'][1]-r],[s['a'][0]+r,s['a'][1]+r],[s['b'][0]-r,s['b'][1]-r],[s['b'][0]+r,s['b'][1]+r]]
        elif s['t']=='e': r=max(s['r'],s['q']); pts+=[[s['a'][0]-r,s['a'][1]-r],[s['a'][0]+r,s['a'][1]+r]]
        else: pts+=s['P']
    p=np.array(pts); m=3; x0,y0=np.floor(p.min(0)-m); x1,y1=np.ceil(p.max(0)+m); w,h=int((x1-x0)*Q),int((y1-y0)*Q); T=lambda a:((np.asarray(a,float)-[x0,y0])*Q)
    fx=lambda a:np.round(a*16).astype(np.int32); ID=np.full((h,w),-1,np.int16); OR=np.full((h,w),-1,np.int16); PT=F['parts']; M={}; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32)); FO=[]
    def cone(a,b,r,q): # 굵기가 변하는 팔다리
        k=np.zeros((h,w),np.uint8); a,b=T(a),T(b); r,q=r*Q,q*Q; cv2.circle(k,tuple(fx(a)),int(r*16),255,-1,8,4); cv2.circle(k,tuple(fx(b)),int(q*16),255,-1,8,4); d=b-a; l=np.hypot(*d)
        if l>1e-3: n=np.array([-d[1],d[0]])/l; cv2.fillPoly(k,[fx(np.array([a+n*r,b+n*q,b-n*q,a-n*r]))],255,8,4)
        return k>0
    names=[q['n'] for q in PT]; par=[names.index(q['join']) if q.get('join') else i for i,q in enumerate(PT)]
    for o,s in enumerate(F['S']):
        n=names[s['p']]; P=None
        if s['t']=='c': k=cone(s['a'],s['b'],s['r'],s['q'])
        elif s['t']=='l':
            if n in('fold','lap','pleat','grain','lash','chest','navel','collar','ribbon','strap','sheen','ink'): FO.append((o,s['p'],T(s['a']),T(s['b']))); k=cone(s['a'],s['b'],.34 if n!='ink' else .5,.2 if n!='ink' else .5)
            else: k=cone(s['a'],s['b'],.5,.42)
        elif s['t']=='e': k=np.zeros((h,w),np.uint8); cv2.ellipse(k,tuple(fx(T(s['a']))),(int(s['r']*Q*16),int(s['q']*Q*16)),math.degrees(s['k']),0,360,255,-1,8,4); k=k>0
        else: P=s['P']; q=T(P if n in SHARP or len(P)<4 else smooth(P)); k=np.zeros((h,w),np.uint8); cv2.fillPoly(k,[fx(q)],255,8,4); k=k>0
        ID[k]=s['p']; OR[k]=o; g=par[s['p']]; M.setdefault(g,np.zeros((h,w),bool)); M[g]|=k
    A=ID>=0; col=np.zeros((h,w,3),np.float32); sh=col.copy(); hi=col.copy(); lit=np.ones((h,w),np.float32); G=np.array(par)[np.maximum(ID,0)]; G[~A]=-1; nn=(noise(w,h,Q*5,3,3)-.5)
    for i,q in enumerate(PT):
        k=ID==i
        if not k.any(): continue
        R=[rgb(c) for c in q['ramp']]; n=len(R); b=q['base'] if q.get('base') is not None else (1 if n<=4 else 2); b=max(0,b-(0 if n<3 else 0)); c=lambda j:R[int(np.clip(j,0,n-1))]
        a=c(b)*.5+c(b+1)*.5 if not q['flat'] else c(b); d=(c(b-1)*.55+c(b)*.45) if not q['flat'] else c(b)*np.array([.82,.80,.9]); 
        if q['dim']: a=a*np.array([.8,.8,.88]); d=d*np.array([.8,.8,.88])
        if n<3 and not q['flat']: d=c(0); a=c(1)
        col[k]=a; sh[k]=d; hi[k]=np.clip(a*1.06+.06,0,1)
    for g,m_ in M.items(): # 부품 덩어리를 부풀려 면 방향을 얻는다
        k=G==g
        if not k.any(): continue
        ys,xs=np.where(m_); a,b,c,d=max(0,ys.min()-3),ys.max()+4,max(0,xs.min()-3),xs.max()+4; mm=m_[a:b,c:d].astype(np.uint8); D=cv2.distanceTransform(mm,cv2.DIST_L2,5); r=max(D.max(),1); Hh=np.sqrt(np.clip(1-(1-np.clip(D/min(r,Q*4.2),0,1))**2,0,1))*min(r,Q*4.2); Hh=cv2.GaussianBlur(Hh,(0,0),Q*.55); gx=cv2.Sobel(Hh,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(Hh,cv2.CV_32F,0,1,ksize=3)/8; z=1/np.sqrt(1+gx*gx+gy*gy); l=(-gx*z)*L[0]*1.1+(-gy*z)*L[1]*1.1+z*.34; sub=k[a:b,c:d]; lit[a:b,c:d][sub]=l[sub]
    lit=lit+nn*.26; dx,dy=int(Q*.75),int(Q*1.35); S_=np.full((h,w),-1,np.int16); S_[dy:,dx:]=OR[:h-dy,:w-dx]; 
    big=np.isin(ID,[i for i,q in enumerate(PT) if q['n'] in('brim','crown','scarf','sleeve','arm','head','hair','robe','body','beard','top','hat','hairB','mop','brow','skirt','trunk')]); B_=np.zeros((h,w),bool); B_[dy:,dx:]=big[:h-dy,:w-dx]; Gs=np.full((h,w),-1,G.dtype); Gs[dy:,dx:]=G[:h-dy,:w-dx]; cast=(S_>OR)&B_&(Gs!=G)&A; lit=np.where(cast,-1,lit) # 앞 부품의 그림자
    pn=noise(w,h,Q*2.4,17,3); # 낡은 자국: 나무와 살갗에 옅은 얼룩
    for i,q in enumerate(PT):
        if worn and q['n'] in('trunk','club','body','head','arm','leg','arm2','leg2','plate') and len(q['ramp'])>3: k=(ID==i)&(pn>.60); col[k]*=np.array([.90,.88,.86]); sh[k]*=np.array([.92,.9,.9])
    t=cv2.GaussianBlur((lit>.17).astype(np.float32),(0,0),Q*.16); t=np.clip((t-.5)*4+.5,0,1); hl=np.clip((cv2.GaussianBlur(lit,(0,0),Q*.1)-1.02)*12,0,1)
    C_=sh+(col-sh)*t[...,None]; C_=C_+(hi-C_)*(hl*t)[...,None]
    seam=np.array([q['seam'] for q in PT]); Is=ID.copy()
    def ed(Z): e=np.zeros((h,w),bool); e[:,1:]|=Z[:,1:]!=Z[:,:-1]; e[1:]|=Z[1:]!=Z[:-1]; return e
    keep=np.where(ID>=0,np.where(seam[np.maximum(ID,0)],G,-2),-1) # 이음새 없는 부품은 선을 긋지 않는다
    e1=ed(A.astype(np.int8)); kk=keep.copy(); e2=ed(kk)&~e1; a_=kk==-2; e2&=~(cv2.dilate(a_.astype(np.uint8),np.ones((3,3)))>0); e3=ed(ID)&(cv2.dilate(a_.astype(np.uint8),np.ones((3,3)))>0)&~e1
    pr=np.clip(.55+(noise(w,h,Q*4,seed%3+9,2)-.2)*1.1,.6,1.5); ln=lambda e,th:np.clip((th*Q*.1*line*pr-cv2.distanceTransform((~e).astype(np.uint8),cv2.DIST_L2,3))/1.4+.5,0,1) if e.any() else np.zeros((h,w),np.float32)
    ink=np.maximum.reduce([ln(e1,2.7),ln(e2,1.7)*.95,ln(e3,.9)*.5]); 
    for (o,p,a,b) in FO: pass
    ic=rgb(0x2a2030); lc=ic*.72+C_*.2; al=np.maximum(cv2.GaussianBlur(A.astype(np.float32),(0,0),.8),ln(e1,2.7)); C_=C_*(1-ink[...,None])+lc*ink[...,None]; bg=~A; C_[bg]=ic
    I=np.dstack([C_*al[...,None],al]).astype(np.float32); f=lambda sd,c_,a:(cv2.resize(noise(w//8+2,h//8+2,c_,sd,2),(w,h))-.5)*a*Q*.1; I=cv2.remap(I,X+f(seed*2+5,5,3.4)+f(71,14,4),Y+f(seed*2+6,5,3.4)+f(72,14,4),cv2.INTER_LINEAR); I=cv2.resize(I,(w//SS,h//SS),interpolation=cv2.INTER_AREA); g=(I[...,:3]@np.array([.3,.59,.11],np.float32))[...,None]; I[...,:3]=I[...,:3]*.86+g*.14*np.array([1.02,1.,.94],np.float32); return I,(int(x0*K),int(y0*K))
if __name__=='__main__':
    O=json.load(open('hd/shapes.json')); rows=[['hero.idle0','hero.run0','hero.run2','hero.a0','hero.a2','hero.c3'],['hero.dash0','hero.parry','grunt.idle0','grunt.wind1','grunt.act1','egg.idle0'],['egg.act0','totem.idle0','totem.wind1','fox.idle0','fox.walk1','fox.run2'],['boss.idle0','boss.wind1','boss.act1']]; W_=310; out=[]
    for r in rows:
        c=np.full((330 if r[0][:4]!='boss' else 420,W_*6,3),(.72,.74,.62),np.float32)
        for i,k in enumerate(r):
            a,b=k.split('.'); im,(ox,oy)=render(O[a][b],i,worn=a in('grunt','boss','totem')); step=W_ if a!='boss' else W_*2; X=int(i*step+step/2+ox); Y=c.shape[0]-40+oy; h,w=im.shape[:2]; y0,x0=max(0,Y),max(0,X); y1,x1=min(c.shape[0],Y+h),min(c.shape[1],X+w); q=im[y0-Y:y1-Y,x0-X:x1-X]; c[y0:y1,x0:x1]=c[y0:y1,x0:x1]*(1-q[...,3:])+q[...,:3]
        out.append(c)
    cv2.imwrite('hd/sheet.png',(np.clip(np.vstack(out)[...,::-1],0,1)*255).astype(np.uint8))
