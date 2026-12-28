"""黒スーツ一式。正面の参考画像から測った幅を、高さごとの断面として式で組み立てる"""
import numpy as np
from lib import *
from scipy.interpolate import RegularGridInterpolator
rng=np.random.default_rng(7)
# ---- なめらかな乱数（しわ用） 3D
_n=gaussian_filter(rng.normal(size=(40,40,40)),1.0,mode='wrap');_n/=_n.std()
_np=np.pad(_n,((0,1),)*3,mode='wrap')
def noise(p,f):
    q=(np.asarray(p)*f)%40.0;sh=q.shape[:-1]
    return RegularGridInterpolator((np.arange(41),)*3,_np)(q.reshape(-1,3)).reshape(sh)
# ================= 上着の胴 =================
W=sp([(.78,.214),(.83,.213),(.95,.197),(1.04,.184),(1.12,.176),(1.20,.181),(1.27,.192),(1.34,.202),(1.40,.2095),(1.44,.2130),(1.460,.2185),(1.4735,.2200),(1.484,.2115),(1.495,.188),(1.510,.154),(1.531,.113),(1.553,.0835),(1.58,.080)])
Fz=sp([(.78,.128),(.90,.130),(1.02,.127),(1.12,.121),(1.20,.125),(1.30,.133),(1.38,.124),(1.43,.104),(1.462,.082),(1.484,.062),(1.51,.050),(1.55,.046)])
Bz=sp([(.78,.137),(.88,.137),(.98,.122),(1.10,.099),(1.20,.108),(1.32,.127),(1.42,.121),(1.462,.106),(1.484,.092),(1.51,.085),(1.55,.075),(1.58,.070)])
Nx=sp([(.78,2.5),(1.1,2.5),(1.35,2.7),(1.45,2.6),(1.52,2.2),(1.58,2.0)])
Zc=sp([(.78,-.004),(1.1,.004),(1.3,-.002),(1.45,-.010),(1.55,-.018)])
def sect(phi,y,off=0.):
    n=Nx(y);s,c=np.sin(phi),np.cos(phi);e=2/n
    x=(W(y)+off)*np.sign(s)*np.abs(s)**e;d=np.where(c>0,Fz(y),Bz(y))+off
    return np.stack([x,y,Zc(y)+d*np.sign(c)*np.abs(c)**e],-1)
def phi_x(x,y):
    n=Nx(y);r=np.clip(np.abs(x)/W(y),0,1)**(n/2);return np.sign(x)*np.arcsin(np.clip(r,0,1))
def folds(P):
    """上着のしわ。ボタンから出る引きじわ、わき、背中"""
    x,y,z=P[...,0],P[...,1],P[...,2];ax=np.abs(x);fr=smooth(-.02,.05,z);bk=1-fr
    d=.0011*noise(P*[1,.6,1],11)
    dx,dy=ax-.0,y-1.145;r=np.hypot(dx,dy*1.0)+1e-6;a=np.arctan2(dy,dx+.02)
    d+=fr*.0026*np.cos(a*9+.8+noise(P,6)*.5)*np.exp(-((r-.055)/.05)**2)*smooth(.012,.05,r)*np.cos(a)**2
    # わきの下のたてじわ
    d+=fr*.0045*np.exp(-((ax-.168-(y-1.3)*.12)/.010)**2)*np.exp(-((y-1.30)/.075)**2)
    d-=fr*.0040*np.exp(-((ax-.150-(y-1.3)*.10)/.010)**2)*np.exp(-((y-1.30)/.07)**2)
    # 背中：わきから腰への斜めのしわ、腰の横じわ
    d+=bk*.0032*np.sin((y*1.0+ax*.9)*78+noise(P,5)*1.3)*np.exp(-((y-1.245)/.07)**2)*np.exp(-((ax-.155)/.045)**2)
    d+=bk*.0026*np.sin(y*88+ax*14+noise(P,5)*1.6)*np.exp(-((y-1.10)/.05)**2)*np.exp(-(ax/.13)**2)
    # すそのゆるい波
    d+=.0035*np.sin(np.arctan2(x,z)*5+.7)*(1-smooth(.80,1.0,y))
    return d
def push(P,d,cen=True):
    """断面の外向き（水平＋上の面では上）に動かす"""
    N=gridN(P);s=np.sign((N*(P-np.array([0,1.18,0]))).sum(-1).mean());return P+N*s*d[...,None]
RX=sp([(1.17,-.004),(1.18,.000),(1.25,.0165),(1.35,.0395),(1.45,.063),(1.50,.0765),(1.53,.082),(1.56,.084)])   # 返り線
XL=sp([(.80,.125),(.806,.105),(.815,.088),(.83,.073),(.86,.055),(.90,.038),(.966,.020),(1.04,.003),(1.09,-.010),(1.14,-.018),(1.165,-.016)])
def xedge(y,side):
    lo=XL(y)+(0 if side>0 else .004*smooth(1.0,.9,y));hi=RX(y)
    return np.where(y<1.165,lo,np.where(y<1.195,lo*(1-smooth(1.165,1.195,y))+hi*smooth(1.165,1.195,y),hi))
TOPY=lambda phi:1.546+.010*np.exp(-((np.abs(phi)-1.45)/.5)**2)-.010*smooth(2.2,3.1,np.abs(phi))
def torso(side,nr=230):
    # 行：すそと肩をこまかく
    t=np.linspace(0,1,nr);t=np.concatenate([t[:1]+np.linspace(0,.02,8)[:-1],np.linspace(.02,.80,nr-70),np.linspace(.80,1,64)[1:]])
    knots=[0,.30,.62,1.0]
    y0=.802
    seg=[]
    def cols():
        eps=.0022
        return eps
    # 列のならび： [ふち … ダーツ … わき … 背中心]
    k1,k2,k3=34,26,40
    a=np.r_[np.linspace(0,1,k1)**1.0];b=np.linspace(0,1,k2);c=np.linspace(0,1,k3)
    Y=None;ph=np.zeros((len(t),k1+k2+k3+5));y=np.zeros_like(ph)
    y[:]=(y0+t*(1.55-y0))[:,None]
    for it in range(3):
        yy=y
        pe=phi_x(xedge(yy[:,0],side),yy[:,0]);R=W(yy[:,k1])
        dart=np.maximum(phi_x(.112+.0*yy[:,k1],yy[:,k1]),pe+.05+0*pe);dart=np.where(yy[:,0]>1.36,dart+0,dart)
        sidep=np.full(len(t),1.86);e=.0016/ .16
        back=np.pi+np.where((side>0),1,0)*.06*(1-smooth(.985,1.003,yy[:,-1]))
        cols_=[]
        L=lambda p,q,u:p[:,None]+(q-p)[:,None]*u[None]
        ph=np.concatenate([L(pe,dart-e,a),dart[:,None],L(dart+e,sidep-e,b),sidep[:,None],L(sidep+e,back-e,c),back[:,None]],1)
        top=TOPY(ph);y=y0+t[:,None]*(top-y0)
    P=sect(ph,y)
    d=folds(P*[side,1,1])
    d+=over(P,ph,side)
    d+=(.0030 if side>0 else 0)*np.exp(-((ph-np.pi)/.22)**2)*(1-smooth(.97,1.03,y))
    # 縫い目のみぞ
    iD,iS,iB=k1,k1+k2+1,ph.shape[1]-1
    gd=np.exp(-((np.arange(ph.shape[1])-iD)/.6)**2)[None]*smooth(1.040,1.052,y)*(1-smooth(1.30,1.33,y))
    gs=np.exp(-((np.arange(ph.shape[1])-iS)/.6)**2)[None]*(1-smooth(1.40,1.42,y))
    gb=np.exp(-((np.arange(ph.shape[1])-iB)/.6)**2)[None]*smooth(1.0,1.02,y)
    d-=.0013*np.maximum(np.maximum(gd,gs),gb)
    P=push(P,d);P[...,0]*=side
    return P
def over(P,phi,side):
    x,y=np.abs(P[...,0])*0+P[...,0],P[...,1]
    return np.exp(-(np.maximum(x,0)/.05)**2)*(P[...,2]>0)*(1-smooth(1.17,1.24,y))*(.0036 if side>0 else -.0006)
def onphi(phi,y,side,off):
    """角度 phi と高さ y の位置で、上着の表面から off だけ浮かせた点（side=1 の座標で返す）"""
    phi,y=np.broadcast_arrays(np.asarray(phi,float),np.asarray(y,float));f=lambda a,b:sect(a,b)
    P=f(phi,y);e=2e-3;N=unit(np.cross(f(phi+e,y)-f(phi-e,y),f(phi,y+e)-f(phi,y-e)));N*=np.sign((N*(P-[0,1.18,0])).sum(-1))[...,None]
    d=folds(P*[side,1,1])+over(P,phi,side)
    return P+N*(d+off)[...,None]
def onfront(xy,side,off):
    xy=np.asarray(xy);return onphi(phi_x(xy[...,0],xy[...,1]),xy[...,1],side,off)
def walk(x0,y0,L):
    """正面 x0 から横に L だけ進んだ角度"""
    p=np.linspace(phi_x(x0,y0),2.6,400);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(sect(p,np.full(400,y0)),axis=0),axis=1))];return np.interp(L,l,p)
def bez(p,t):
    p=np.asarray(p,float);t=np.asarray(t)[:,None];n=len(p)
    from math import comb
    return sum(comb(n-1,i)*(1-t)**(n-1-i)*t**i*p[i] for i in range(n))
def poly(p,n):
    p=np.asarray(p,float);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.linspace(0,l[-1],n);return np.stack([np.interp(t,l,p[:,i]) for i in range(p.shape[1])],-1)
def lapel(side):
    """下襟：返り線から外へ折れた一枚"""
    n=90;m=22;y=np.linspace(1.172,1.530,n)
    ri=np.stack([RX(y)-.001,y],-1)
    # 外のふち：第一ボタン→ふくらみ→とがり→きざみ
    o1=bez([(.000,1.172),(.040,1.225),(.104,1.33),(.1435,1.462)],np.linspace(0,1,60));o2=poly([(.1435,1.462),(.1425,1.4645),(.1185,1.4785)],8)[1:]
    o3=poly([(.1185,1.4785),(.0815,1.5030)],24)[1:]
    ou=np.concatenate([o1,o2,o3]);ou=ou  # 角はそのまま
    ti=np.linspace(0,1,len(ou));yi=np.interp(ti,[0,.70,1],[1.172,1.44,1.503]);ri=np.stack([RX(yi)-.0005,yi],-1)
    u=np.linspace(0,1,m)
    xy=ri[:,None]*(1-u)[None,:,None]+ou[:,None]*u[None,:,None];w=np.linalg.norm(ou-ri,axis=1)[:,None]
    off=.0042+np.minimum(.0085,w*.16)*np.exp(-(u/.22)**2)[None]*smooth(0,.10,ti)[:,None]+.0012*np.sin(u*np.pi)[None]
    k0=smooth(0,.07,ti)[:,None];off=off*k0-.0035*(1-k0)
    # 返り線ぎわは内側へ巻き込む
    P=onfront(xy,1,off)
    roll=onfront(ri-np.array([.0035,0]),1,np.full(len(ri),.0005)*k0[:,0]-.0035*(1-k0[:,0]))
    P=np.concatenate([roll[:,None],P],1);P[...,0]*=side
    return shell(P,.0024,'suit',flip=side<0,edges='rtb')
def ringpt(phi,y,off):return sect(phi,y,off)
def collar(side):
    """上襟：首の後ろから前のきざみまで"""
    n=70;s=np.linspace(0,1,n)          # 0=背中心 1=きざみ
    ph=np.interp(s,[0,.45,.72,1],[np.pi,2.2,1.45,1.05])
    yf=np.interp(s,[0,.35,.6,.75],[1.5665,1.567,1.565,1.556])
    fold=sect(ph,np.minimum(yf,1.553),.0035);fold[:,1]=yf
    outy=np.interp(s,[0,.35,.6,.75],[1.517,1.5165,1.514,1.505])
    outer=onphi(ph,outy,side,np.full(n,.0045))
    k=smooth(.60,.82,s)[:,None]
    t=np.clip((s-.6)/.4,0,1)
    fi=poly([(.085,1.556),(.0835,1.535),(.0790,1.504)],n);fo=poly([(.137,1.508),(.136,1.498),(.1310,1.4835)],n)
    idx=t*(n-1);g=lambda a:np.stack([np.interp(idx,np.arange(n),a[:,i]) for i in range(2)],-1)
    F2=onfront(g(fi),side,np.full(n,.0115));O2=onfront(g(fo),side,np.full(n,.0050))
    fold=fold*(1-k)+F2*k;outer=outer*(1-k)+O2*k
    sm=lambda a:np.stack([np.r_[gaussian_filter(a[:,i],2,mode='nearest')[:-4],a[-4:,i]] for i in range(3)],-1)
    fold=sm(fold);outer=sm(outer);fold[0,0]=0;outer[0,0]=0
    u=np.linspace(0,1,14)
    c=np.array([0,0,-.018]);P=fold[:,None]*(1-u)[None,:,None]+outer[:,None]*u[None,:,None]
    N=unit((outer+fold)/2*[1,0,1]-c*[1,0,1]);N[:,1]=.6;N=unit(N)
    P=P+N[:,None]*(.0060*np.sin(u**.62*np.pi))[None,:,None]*(1-.6*smooth(.7,1,s))[:,None,None]
    # 折り山から内側へ下りる台襟
    inn=fold-N*[.0062,0,.0062];st=[]
    for v in(1,.6,0.):
        q=inn.copy();q[:,1]-=.026*v;st.append(q)
    P=np.concatenate([np.stack(st,1),P],1);P[...,0]*=side
    return shell(P,.0024,'suit',flip=side>0,edges='rt',cols=6)
def flap(side,x0,cy,w,h,slope):
    U,Vv=np.meshgrid(np.linspace(-1,1,34),np.linspace(0,1,12),indexing='ij')
    L=(U+1)*w/2;r=.012
    dx=np.maximum(np.abs(U)*w/2-(w/2-r),0);lift=r-np.sqrt(np.maximum(r*r-dx*dx,0))
    y=cy+slope*L-Vv*(h-lift);ph=walk(x0,cy,L)
    P=onphi(ph,y,side,.0030+.0012*np.sin(Vv*np.pi)-.0032*(Vv<.01));P[...,0]*=side
    a=shell(P.transpose(1,0,2),.0022,'suit',flip=side>0)
    l=np.linspace(-.001,w+.001,30);p=onphi(walk(x0,cy,l),cy+.0025+slope*l,side,np.full(30,.0010));p[:,0]*=side
    return join([a,tube(p,(.0022,.0022),'suit',8)])
def breast(side):
    U,Vv=np.meshgrid(np.linspace(0,1,26),np.linspace(0,1,8),indexing='ij')
    P=onphi(walk(.098,1.33,U*.088),1.328+U*.010+Vv*.024,side,.0020+.0008*np.sin(np.pi*Vv));P[...,0]*=side
    return shell(P.transpose(1,0,2),.0020,'suit',flip=side<0)
def button(c,n,r=.0098,mat='button',up=np.array([0,1.,0])):
    n=unit(np.asarray(n,float));a=unit(np.cross(up,n));b=np.cross(n,a);t=np.linspace(0,2*np.pi,33)
    prof=[(0.0,.0016),(.55,.0016),(.68,.0019),(.78,.0032),(.90,.0036),(.98,.0028),(1.0,.0012),(.96,-.002)]
    P=np.stack([c+ (a[None]*np.cos(t)[:,None]+b[None]*np.sin(t)[:,None])*r*q+n*h*(r/.0098) for q,h in prof])
    g=grid(P,mat);g=g if (g.normals()@n).mean()>0 else g.flip();ms=[g]
    for sx in(-1,1):
        for sy in(-1,1):
            ms.append(tube([c+(a*sx+b*sy)*r*.17+n*.0014,c+(a*sx+b*sy)*r*.17+n*.0019],.0011*(r/.0098),'hole',8))
    ms.append(tube([c+a*r*.17+b*r*.17+n*.0017,c+n*.0025,c-a*r*.17-b*r*.17+n*.0017],.0006,'thread',6));ms.append(tube([c-a*r*.17+b*r*.17+n*.0017,c+n*.0025,c+a*r*.17-b*r*.17+n*.0017],.0006,'thread',6))
    return ms
def bhole(x0,x1,y,side,off=.0008):
    x=np.linspace(x0,x1,12);p=onfront(np.stack([x*side*0+x,np.full(12,y)],-1),side,np.full(12,off));return tube(p,(.0011,.0009),'hole',6)
# ================= そで =================
CL=np.array([(.132,1.4085,-.013),(.181,1.4085,-.014),(.2175,1.368,-.015),(.254,1.304,-.015),(.327,1.165,-.012),(.394,1.057,.008),(.452,.957,.034)])
_l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(CL,axis=0),axis=1))];_cs=CubicSpline(_l/_l[-1],CL)
R1=sp([(0,.074),(.10,.0775),(.2,.0745),(.32,.0675),(.48,.0610),(.62,.0580),(.8,.0520),(1,.0455)])   # 正面から見た半径
R2=sp([(0,.082),(.12,.0865),(.25,.0815),(.4,.0725),(.6,.0640),(.8,.0580),(1,.0500)])
def frame(s):
    T=unit(_cs(s,1));ref=np.array([0,0,1.]);A=unit(ref-T*(T@ref)[:,None]);B=np.cross(A,T);return T,A,B   # A=前 B=外側
def sleeve(side,off=0,s0=0.,s1=1.,nr=170,nc=84,wr=True):
    s=np.linspace(s0,s1,nr);T,A,B=frame(s);c=_cs(s);t=np.linspace(0,2*np.pi,nc+1)
    # t=0:前 90:外 180:後ろ 270:内
    r1=(R1(s)+off)[:,None];r2=(R2(s)+off)[:,None];e=2/2.15
    P=c[:,None]+A[:,None]*(np.sign(np.cos(t))*np.abs(np.cos(t))**e*r2)[...,None]+B[:,None]*(np.sign(np.sin(t))*np.abs(np.sin(t))**e*r1)[...,None]
    if wr:
        S=s[:,None];d=np.zeros(P.shape[:2]);r=np.random.default_rng(21)
        Bout=lambda x:unit(x)
        # ひじ：内側（前寄り）に集まる斜めのしわ
        for k in range(15):
            sc=r.normal(.555,.115);tc=r.uniform(-1.2,1.4) if k%3 else r.uniform(2.4,4.6);sl=r.uniform(-.055,.055);w=r.uniform(.008,.015);am=r.uniform(.002,.0052)*np.exp(-((sc-.555)/.16)**2);wd=r.uniform(.55,1.15)
            dt=(t-tc+np.pi)%(2*np.pi)-np.pi;q=(S-sc-sl*dt-.012*dt**2*np.sign(sl))/w
            d+=am*np.exp(-(dt/wd)**2)[None]*(np.exp(-q**2)-.75*np.exp(-((q-1.7)/1.1)**2))
        # 上腕：わきから外へ流れるしわ
        for k in range(7):
            sc=r.uniform(.24,.42);tc=r.uniform(3.8,5.9);sl=r.choice([-1,1])*r.uniform(.05,.10);w=r.uniform(.010,.016);am=r.uniform(.002,.0040);dt=(t-tc+np.pi)%(2*np.pi)-np.pi;q=(S-sc-sl*dt)/w
            d+=am*np.exp(-(dt/.8)**2)[None]*(np.exp(-q**2)-.6*np.exp(-((q+1.6)/1.1)**2))
        # そで口に向かう浅い波
        d+=.0014*np.sin(S*62+np.cos(t)*1.6+.4)*smooth(.70,.80,s)[:,None]*(1-smooth(.93,.985,s))[:,None]
        d+=.0012*noise(P,12)*smooth(.12,.25,s)[:,None]
        # 袖山のふくらみと、縫い目のギャザー
        out=np.clip(np.sin(t),0,1)
        d+=.0105*np.exp(-((S-.135)/.060)**2)*out**1.5
        # 外そでの縫い目
        d-=.0014*np.exp(-(((t-3.75)*18))**2)[None]*smooth(.2,.25,s)[:,None]
        N=gridN(np.concatenate([P[:,-2:-1],P,P[:,1:2]],1))[:,1:-1];N*=np.sign((N*(P-c[:,None])).sum(-1).mean())
        P=P+N*d[...,None];P[:,-1]=P[:,0]
    P[...,0]*=side
    return P
# ================= ズボン =================
cx=sp([(.075,.156),(.244,.144),(.424,.138),(.56,.124),(.695,.108),(.786,.094),(.86,.045),(.93,.0),(1.06,.0)])
wx=sp([(.075,.0500),(.244,.0565),(.424,.0600),(.56,.0690),(.695,.0860),(.786,.0985),(.86,.148),(.93,.186),(1.0,.170),(1.08,.158)])
lz=sp([(.075,-.036),(.25,-.032),(.424,-.014),(.6,-.006),(.786,-.002),(1.06,.004)])
lf=sp([(.075,.066),(.25,.064),(.424,.068),(.6,.084),(.74,.100),(.82,.111),(.95,.108),(1.06,.103)])
lb=sp([(.075,.068),(.25,.072),(.424,.070),(.6,.086),(.74,.106),(.82,.122),(.90,.124),(1.0,.098),(1.06,.094)])
def hemy(t):return .100-.018*(-np.cos(t))        # 後ろを少し長く
def trouser(side,nr=250,nc=112,off=0,wr=True,ytop=1.078):
    t=np.linspace(0,2*np.pi,nc+1);v=np.linspace(0,1,nr)[:,None]    # 0=前 90=外
    y=hemy(t)[None]*(1-v)+ytop*v;n=2.15;e=2/n
    X=(wx(y)+off)*np.sign(np.sin(t))*np.abs(np.sin(t))**e;f=np.where(np.cos(t)>0,lf(y),lb(y))+off
    x=cx(y)+X;z=lz(y)+f*np.sign(np.cos(t))*np.abs(np.cos(t))**e
    # 股から上は中心の面でとじる
    k=.012;xm=np.where(y>.74,k*np.logaddexp(0,(x+.004)/k)-.0,x);x=np.where(y>.74,x*(1-smooth(.74,.80,y))+np.maximum(xm-.0035,0)*smooth(.74,.80,y),x)
    P=np.stack([x,y,z],-1)
    if wr:
        r=np.random.default_rng(int(12+side));d=np.zeros(P.shape[:2]);Y=y
        def crease(yc,tc,sl,w,am,wd,b=.7):
            dt=(t-tc+np.pi)%(2*np.pi)-np.pi;q=(Y-yc-sl*dt)/w
            return am*np.exp(-(dt/wd)**2)[None]*(np.exp(-q**2)-b*np.exp(-((q-1.7)/1.1)**2))
        for k in range(13):       # すそのたまり
            d+=crease(r.uniform(.125,.27),r.uniform(0,6.28),r.uniform(-.02,.02),r.uniform(.009,.016),r.uniform(.0016,.0040),r.uniform(.5,1.1))
        for k in range(12):       # ひざ
            tc=r.uniform(2.3,4.4) if k%2 else r.uniform(-1.6,1.6);d+=crease(r.normal(.45,.05),tc,r.uniform(-.03,.03),r.uniform(.009,.017),r.uniform(.0014,.0036),r.uniform(.5,.95))
        for k in range(6):        # 股から外へ
            d+=crease(r.uniform(.70,.80),r.uniform(5.0,6.0),r.uniform(.04,.08),r.uniform(.010,.016),r.uniform(.0018,.0036),r.uniform(.6,.9))
        for k in range(5):        # おしりの下
            d+=crease(r.uniform(.68,.77),r.uniform(2.6,4.0),r.uniform(-.04,.02),r.uniform(.011,.018),r.uniform(.0018,.0034),r.uniform(.6,.9))
        d+=.0014*noise(P,9)
        # 前と後ろの折り目
        cr=lambda tc,w:np.exp(-np.abs((t-tc+np.pi)%(2*np.pi)-np.pi)/w)[None]
        d+=.0040*(cr(0,.09)+cr(np.pi,.10)*.8)*(1-smooth(.62,.80,Y))
        d-=.0013*(np.exp(-(((t-np.pi/2)*16))**2))[None]          # わきの縫い目
        d*=np.where(Y>.80,.35,1.)*1.0
        d*=smooth(-.002,.02,Y-hemy(t)[None])*.8+.2
        N=gridN(np.concatenate([P[:,-2:-1],P,P[:,1:2]],1))[:,1:-1];cc=np.stack([cx(y),y,lz(y)],-1);N*=np.sign((N*(P-cc)).sum(-1).mean())
        lim=smooth(.0,.012,x)*(Y>.78)+(Y<=.78);P=P+N*(d*lim)[...,None];P[:,-1]=P[:,0]
        P[...,0]=np.where(Y>.80,np.maximum(P[...,0],0),P[...,0])
    P[...,0]*=side;return P
def fasteners():
    ms=[]
    f=lambda x,y,o:onfront(np.array([[x,y]]),1 if x>=-.02 else -1,np.array([o]))[0]
    ms+=button(f(.0035,1.150,.0010),[.05,0,1]);ms+=[bhole(.004,.020,1.150,1)]
    q=onfront(np.array([[.024,1.040]]),-1,np.array([.0010]))[0]*[-1,1,1];ms+=button(q,[-.12,0,1])       # 二つ目（右身ごろ、留めない）
    ms+=[bhole(.018,.034,1.040,1)]
    p=onfront(np.linspace([.110,1.452],[.124,1.459],10),1,np.full(10,.0082));ms+=[tube(p,(.0009,.0007),'thread',6)]
    for sd in(1,-1):                                                              # 袖口のボタン
        for k in range(3):
            s=np.array([.925+.021*k]);T,A,B=frame(s);t=np.radians(150);c=_cs(s)[0]+A[0]*np.cos(t)*(R2(s)[0]+.001)+B[0]*np.sin(t)*(R1(s)[0]+.001);n=A[0]*np.cos(t)+B[0]*np.sin(t)
            for b in button(c,n,.0062):
                ms.append(b if sd>0 else b.mirror())
    return ms
def suit():
    out={}
    J=[]
    for s in(1,-1):
        P=torso(s);J.append(shell(P,.0026,'suit',flip=s<0,edges='lbtr'))
    Lp=[lapel(1),lapel(-1)];Co=[collar(1),collar(-1)]
    Po=[flap(s,.112,1.056,.092,.047,.03) for s in(1,-1)]+[breast(1)]
    Sl=[shell(sleeve(s),.0026,'suit',flip=s<0,wrap=True,edges='t',inner=(140,170)) for s in(1,-1)]
    out['Jacket']=join(J);out['Lapels']=join(Lp);out['Collar']=join(Co);out['Pockets']=join(Po);out['Sleeves']=join(Sl)
    out['Trousers']=join([shell(trouser(s),.0026,'suit2',flip=s<0,wrap=True,edges='b',inner=(0,24)) for s in(1,-1)])
    return out
