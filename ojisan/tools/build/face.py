"""肌の絵（色・凹凸・つや）を位置から計算して描く。髪・眉"""
import numpy as np, cv2, os
from lib import *
import human
from suit import noise
from scipy.spatial import cKDTree
import trimesh
TW,TH=2048,3072
def mask(n):return cv2.GaussianBlur(cv2.imread('/tmp/mhsrc/mpfb2/src/mpfb/data/textures/mpfb_%s.jpg'%n,0),(0,0),3).astype(float)/255
def samp(m,uv):
    x=np.clip(uv[...,0]*m.shape[1],0,m.shape[1]-1).astype(int);y=np.clip((1-uv[...,1])*m.shape[0],0,m.shape[0]-1).astype(int);return m[y,x]
def remap(uv):
    """MakeHumanのUV → 頭専用の配置（v は下向き）"""
    o=np.full_like(uv,.0);a=uv[:,0]>.62;b=(uv[:,1]>.82)&(uv[:,0]<.6);c=a&(uv[:,1]<.142)
    o[:,0]=np.where(a,(uv[:,0]-.638)/.362,np.where(b,(uv[:,0]-.21)/.34,.004));o[:,1]=np.where(a,1-(uv[:,1]-.140)/.69*.80,np.where(b,.195-(uv[:,1]-.825)/.15*.19,.004))
    o[c]=[.004,.004];return np.clip(o,.001,.999)
def raster(tri,att,W,H):
    out=np.zeros((H,W,att.shape[-1]));cov=np.zeros((H,W),bool);t=tri*[W,H]-.5
    lo=np.maximum(np.floor(t.min(1)).astype(int),0);hi=np.minimum(np.ceil(t.max(1)).astype(int)+1,[W,H])
    for i in range(len(t)):
        a,b,c=t[i];d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-6 or (hi[i]-lo[i]).max()>400:continue
        X,Y=np.meshgrid(np.arange(lo[i,0],hi[i,0]),np.arange(lo[i,1],hi[i,1]))
        w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d;w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d;w0=1-w1-w2
        m=(w0>-.02)&(w1>-.02)&(w2>-.02)
        if m.any():out[Y[m],X[m]]=w0[m][:,None]*att[i,0]+w1[m][:,None]*att[i,1]+w2[m][:,None]*att[i,2];cov[Y[m],X[m]]=True
    return out,cov
def fbm(p,f,o=4):return sum(noise(p*[1,1,1]+i*.37,f*2**i)/2**i for i in range(o))
HL=sp([(0,1.7740),(14,1.7755),(30,1.7850),(40,1.7840),(52,1.7620),(60,1.7380),(68,1.7180),(75,1.6880),(84,1.6760),(90,1.6760),(97,1.7080),(112,1.7050),(122,1.6720),(135,1.6200),(150,1.6060),(180,1.6020)])
def az(p):return np.degrees(np.arctan2(np.abs(p[...,0]),p[...,2]-.012))
def hairm(p,soft=.004):
    return smooth(-soft,soft,p[...,1]-HL(az(p))+.0025*noise(p,60))
def head():
    v,F,U,uv=human.headraw(1)
    fc=v[F].mean(1);r=np.hypot(fc[:,0]/.080,(fc[:,2]+.012)/.076)
    keep=(fc[:,1]>1.475)&~((fc[:,1]<1.560)&(r>1.0)&((fc[:,2]<.055)|(fc[:,1]<1.525)));F=F[keep];U=U[keep]
    m0=human.tomesh(v,F,U,uv,'skin');ou=m0.UV.copy();m0.UV=remap(ou);return m0,ou
def paint(m,ou):
    N=m.normals();lips,ears=mask('lips'),mask('ears')
    att=np.concatenate([m.V,N,samp(lips,ou)[:,None],samp(ears,ou)[:,None],ou],1)
    f='/tmp/raster.npz'
    M,cov=raster(m.UV[m.F],att[m.F],TW,TH)
    P=M[...,:3];n=M[...,3:6];uv0=M[...,8:10];L=samp(lips,uv0)*cov;E=samp(ears,uv0)*cov
    p=P[cov];nn=n[cov];x,y,z=p.T;ax=np.abs(x);L=L[cov];E=E[cov]
    big=fbm(p,14,3);fin=fbm(p,120,3)
    g=lambda cx,cy,cz,r:np.exp(-(((ax-cx)**2+(y-cy)**2+(z-cz)**2)/r**2))
    # ---- 凹凸（単位 m）
    h=np.zeros(len(p));front=smooth(.02,.06,z)
    fo=front*smooth(1.722,1.735,y)*(1-smooth(1.762,1.774,y))*(1-smooth(.038,.058,ax))
    yy=y+.0030*np.cos(x*55)+.0015*noise(p*[1,.3,1],25)
    for c,a in((1.7315,.8),(1.7415,1.),(1.7515,.9),(1.7605,.55)):h-=.00055*a*fo*np.exp(-((yy-c)/.0011)**2)*smooth(-1.2,.4,noise(p*[1,0,0]+c*7,30));h+=.00025*a*fo*np.exp(-((yy-c-.0028)/.002)**2)
    gl=front*smooth(1.693,1.700,y)*(1-smooth(1.716,1.730,y))
    for c,a in((.0072,1.),(.0105,.5)):h-=.0007*a*gl*np.exp(-((ax-c-(y-1.705)*.10+.0006*np.sign(x))/.0009)**2)
    cf=smooth(.049,.055,ax)*(1-smooth(.066,.074,ax))*np.exp(-((y-1.685)/.016)**2)         # 目じり
    an=(y-1.686)/np.maximum(ax-.040,.004);h-=.00042*cf*np.maximum(np.cos(an*17+.5),0)**6
    ub=np.exp(-((y-1.668-.10*(ax-.03))/.0012)**2)*np.exp(-((ax-.032)/.013)**2)*front;h-=.00035*ub
    # 首の横じわ
    nk=smooth(1.50,1.51,y)*(1-smooth(1.555,1.565,y))
    for c in(1.543,):h-=.0003*nk*np.exp(-((y-c+.010*np.cos(x*25)-.012*0+.002*noise(p,20))/.0012)**2)
    pore=noise(p,430);pk=(1-E)*(.45+.9*g(.0,1.645,.12,.028)+.6*g(.035,1.645,.09,.030));h-=.00011*np.maximum(pore-.35,0)*pk*(1-L);h+=.00006*fin
    h-=.00022*L*np.maximum(np.cos(x*1500+noise(p,60)*2.5),0)**3
    # ---- 色
    base=np.array([.545,.325,.225]);C=np.repeat(base[None],len(p),0)
    red=np.array([.55,.215,.15]);mix=lambda C,t,a:C*(1-a[:,None])+np.asarray(t)*a[:,None]
    C=mix(C,red,np.clip(.42*g(.040,1.650,.085,.026)+.55*g(0,1.640,.130,.018)+.30*E+.10*nk+.05*big,0,.7))
    C=mix(C,[.60,.39,.265],np.clip(.35*g(.0,1.75,.105,.045),0,1))
    C=mix(C,[.40,.215,.175],np.clip(.50*g(.030,1.672,.10,.012),0,.6))          # 目の下
    C=mix(C,[.44,.185,.155],np.clip(L*.62,0,1))
    C*=(1+.03*big+.018*fin)[:,None]
    sp_=np.maximum(noise(p,150)-2.35,0)*smooth(1.62,1.66,y);C=mix(C,[.33,.17,.11],np.clip(sp_*1.1,0,.4))
    C*=np.clip(1+h*520,.72,1.08)[:,None]
    hm=hairm(p,.007);C=mix(C,[.055,.045,.040],hm*.93)
    R=.50+.05*fin-.10*np.clip(g(0,1.645,.13,.03)+g(0,1.74,.11,.035),0,1)-.10*L+.12*hm
    im=lambda a,k:(lambda o:(o.__setitem__(cov,a),o)[1])(np.zeros((TH,TW,k)))
    def fill(I):
        K=cov.astype(np.float32);J=I.astype(np.float32);
        for s in(2,5,12,40,120):
            w=cv2.GaussianBlur(K,(0,0),s);B=cv2.GaussianBlur(J,(0,0),s);B=B/np.maximum(w,1e-6)[...,None]if B.ndim==3 else (B/np.maximum(w,1e-6))[...,None]
            miss=(K<.5)&(w>1e-3);J=J.reshape(TH,TW,-1);J[miss]=B[miss];K[miss]=1
        J[K<.5]=J[K>.5].mean(0);return J
    Hm=fill(im(h[:,None],1))[...,0]
    Ps=fill(P*cov[...,None]);pu=np.linalg.norm(np.gradient(Ps,axis=1),axis=-1);pv=np.linalg.norm(np.gradient(Ps,axis=0),axis=-1)
    pu=np.clip(cv2.GaussianBlur(pu.astype(np.float32),(0,0),3),2e-5,1e-3);pv=np.clip(cv2.GaussianBlur(pv.astype(np.float32),(0,0),3),2e-5,1e-3)
    sx=np.clip(np.gradient(Hm,axis=1)/pu,-1,1);sy=np.clip(np.gradient(Hm,axis=0)/pv,-1,1);e=cv2.erode(cov.astype(np.uint8),np.ones((5,5)));sx*=e;sy*=e
    nm=unit(np.stack([-sx,sy,np.ones_like(sx)],-1));nm=((nm*.5+.5)*255).round().astype(np.uint8)
    srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)
    Ci=(srgb(np.clip(fill(im(C,3)),0,1))*255).round().astype(np.uint8);Ri=np.clip(fill(im(R[:,None],1))[...,0],.2,1);rm=np.stack([0*Ri+1,Ri,0*Ri],-1);rm=(rm*255).astype(np.uint8)
    enc=lambda a,q,s=1:cv2.imencode('.webp',cv2.resize(a[...,::-1],None,fx=s,fy=s,interpolation=cv2.INTER_AREA) if s<1 else a[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()
    return enc(Ci,90),enc(nm,90),enc(rm,80,.5)
# ================= 髪 =================
class Scalp:
    def __init__(s):
        v,F,U,uv=human.headraw(2);m=human.tomesh(v,F,U,uv,'x');k=(samp(mask('ears'),m.UV)<.25)&(m.V[:,1]>1.53)
        # 口の中・まぶたの裏などは除く
        k&=~((np.abs(m.V[:,0])<.05)&(m.V[:,2]<.075)&(m.V[:,2]>-.02)&(m.V[:,1]<1.76))
        s.V=m.V[k];s.N=m.normals()[k];s.T=cKDTree(s.V)
        # 髪用にならした法線
        d,i=s.T.query(s.V,24);s.Ns=unit(s.N[i].mean(1))
    def proj(s,p):
        d,i=s.T.query(p,6);w=1/(d+4e-4);w/=w.sum(1,keepdims=True);n=unit((s.Ns[i]*w[...,None]).sum(1));q=(s.V[i]*w[...,None]).sum(1);h=((p-q)*n).sum(1);return p-n*h[:,None],n
def ribbons(paths,norms,width,gray,rng,mat='hair'):
    """paths (n,k,3)。断面が山形の細い帯"""
    n,k,_=paths.shape;T=unit(np.gradient(paths,axis=1));B=unit(np.cross(T,norms));Nn=np.cross(B,T);t=np.linspace(0,1,k)
    w=(width[:,None]*np.minimum(1,np.minimum(t*7+.25,(1-t)*3.2+.06)))[...,None]
    V=np.stack([paths-B*w/2-Nn*w*.22,paths+Nn*w*.06,paths+B*w/2-Nn*w*.22],2);N=np.stack([unit(Nn-B*.75),Nn,unit(Nn+B*.75)],2)
    uv=np.zeros((n,k,3,2));uv[...,0]=np.clip(gray,.02,.98)[:,None,None];uv[...,1]=.5
    g=gridF(k,3);F=(g[None]+np.arange(n)[:,None,None]*k*3).reshape(-1,3);m=Mesh(V.reshape(-1,3),F,uv.reshape(-1,2),mat);m.N=N.reshape(-1,3)
    a=m.V[m.F];fn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);bad=(fn*m.N[m.F[:,0]]).sum(1)<0;m.F[bad]=m.F[bad][:,::-1];return m
def field(p,n):
    """なでつけの向き。前から後ろへ、わきは後ろ下がり、えり足は下へ"""
    a=az(p);sg=np.sign(p[:,0]+1e-9);y=p[:,1]
    d=np.zeros_like(p);d[:,2]=-1
    top=smooth(1.755,1.785,y)
    part=smooth(-.012,.008,p[:,0]-.026)                               # 本人の左に分け目
    d[:,0]=top*((1-part)*-.42+part*.38)*smooth(-.09,.06,p[:,2])
    d[:,1]=-.30*(1-top)-1.25*smooth(118,150,a)-.55*smooth(-.055,-.085,p[:,2])
    d[:,0]-=sg*.35*smooth(130,160,a)*(y<1.70)
    fr=smooth(1.752,1.77,y)*smooth(.05,.075,p[:,2]);d[:,1]+=1.1*fr
    d-=n*(d*n).sum(1,keepdims=True);return unit(d)
def hair():
    S=Scalp();r=np.random.default_rng(5);out=[]
    ear=lambda p,e=0:(az(p)>88)&(az(p)<112)&(p[:,1]<1.702)
    m=(hairm(S.V,.001)>.5)&~ear(S.V);pool=np.where(m)[0]
    # 面積にそって根もとをえらぶ
    d,_=S.T.query(S.V[pool],7);ar=(d[:,1:].mean(1))**2
    def vol(p):   # 髪の厚み
        return .0022+smooth(1.752,1.80,p[:,1])*(.0065+.0070*np.clip(1-(p[:,0]/.062)**2,0,1)*smooth(-.10,-.02,p[:,2]))*(1-.55*smooth(.062,.085,p[:,2]))+.0030*smooth(1.70,1.74,p[:,1])-.0008*(az(p)>125)*(p[:,1]<1.65)
    def strands(n,k,lay,wid,len_mul,flat):
        i=r.choice(pool,n,p=ar/ar.sum());p,nn=S.proj(S.V[i]+r.normal(size=(n,3))*.0008);root=p.copy()
        top=smooth(1.74,1.785,p[:,1]);nape=smooth(1.70,1.62,p[:,1]) if 0 else 1-smooth(1.62,1.70,p[:,1]);L=(.034+.062*top-.016*nape)*len_mul*r.uniform(.75,1.2,n)
        jit=r.normal(size=(n,3))*.055*flat;P=[];Q=[];lift=lay*r.uniform(.72,1.0,n);wob=r.uniform(0,6.28,n)
        for j in range(k):
            t=j/(k-1);v=vol(p);h=v*lift*(np.sin(min(t*2.6,1)*np.pi/2)**.8)*(1-.35*smooth(.72,1,t));h=np.maximum(h,.0004)
            P.append(p+unit(nn+[0,.0,0])*h[:,None]);Q.append(nn);d=field(p,nn)+jit;d=unit(d-nn*(d*nn).sum(1,keepdims=True));sd=np.cross(d,nn);d=unit(d+sd*(.10*np.sin(t*5+wob))[:,None]*flat)
            p,nn=S.proj(p+d*(L/(k-1))[:,None])
        P=np.stack(P,1);Q=np.stack(Q,1);a=az(root);side=smooth(50,66,a)*(1-smooth(1.690,1.785,root[:,1]))
        gr=.05+.62*side*r.uniform(.15,1.2,n)+.10*(r.random(n)<.12)+.26*np.exp(-((a-34)/12)**2)*smooth(.03,.06,root[:,2])*r.random(n)+r.normal(0,.03,n)
        ok=(P[:,-1,1]>1.585)&~np.any([ear(P[:,j]) for j in range(k)],0);return ribbons(P[ok],Q[ok],(wid*r.uniform(.6,1.3,n))[ok],gr[ok],r)
    out.append(strands(2400,8,.45,.0042,1.0,.6));out.append(strands(4000,8,.85,.0023,1.05,.8));out.append(strands(3600,8,1.0,.0011,1.1,1.0));out.append(strands(150,11,.98,.0006,1.0,1.1))
    # 生えぎわの細い毛
    e=np.where((hairm(S.V,.001)>.5)&(S.V[:,1]-HL(az(S.V))<.006))[0];pool2,ar2=pool,ar
    pool=e;dd,_=S.T.query(S.V[e],7);ar=dd[:,1:].mean(1)**2;out.append(strands(2200,8,.55,.0008,.6,1.3));pool,ar=pool2,ar2
    # ---- 眉
    def patch(n,f,dirf,L,k,wid,gray,lift,seed=0):
        c=S.V[f(S.V)&(S.N[:,2]>-.2)];i=r.integers(0,len(c),n);p,nn=S.proj(c[i]+r.normal(size=(n,3))*.0007);root=p.copy();Ls=L*r.uniform(.7,1.2,n);P=[];Q=[];ji=r.normal(size=(n,3))*.22;li=r.uniform(.5,1.1,n)*lift
        for j in range(k):
            t=j/(k-1);P.append(p+nn*(np.sin(min(t*1.9,1.75))*li+.0002)[:,None]);Q.append(nn);d=dirf(root,p)+ji;d=unit(d-nn*(d*nn).sum(1,keepdims=True));p,nn=S.proj(p+d*(Ls/(k-1))[:,None])
        return ribbons(np.stack(P,1),np.stack(Q,1),wid*r.uniform(.7,1.3,n),np.clip(gray+r.normal(0,.16,n)*(r.random(n)<.5),0,1),r)
    by=lambda ax:np.interp(ax,[.010,.020,.035,.048,.058],[1.7020,1.7045,1.7105,1.7120,1.7065]);bw=lambda ax:np.interp(ax,[.008,.012,.022,.045,.060],[.0018,.0048,.0052,.0034,.0010])
    bf=lambda V:(np.abs(V[:,0])>.009)&(np.abs(V[:,0])<.059)&(np.abs(V[:,1]-by(np.abs(V[:,0])))<bw(np.abs(V[:,0])))&(V[:,2]>.05)
    bd=lambda o,p:np.stack([np.sign(o[:,0]),np.interp(np.abs(o[:,0]),[.01,.02,.04,.055],[1.6,.55,.0,-.55])-(o[:,1]-by(np.abs(o[:,0])))*120,0*o[:,0]],1)
    out.append(patch(900,bf,bd,.0095,6,.00085,.12,.0016))
    return join(out,'hair')
def hairtex():
    a=np.linspace(0,1,64)[:,None];c=np.array([26,20,17])*(1-a)+np.array([168,164,158])*a;im=np.repeat(c[None].round().astype(np.uint8),4,0);return cv2.imencode('.png',im[...,::-1])[1].tobytes()
