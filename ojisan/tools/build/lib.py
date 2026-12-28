import numpy as np, json, struct
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import gaussian_filter
def sp(pts,axis=0):
    a=np.array(sorted(pts),float);f=PchipInterpolator(a[:,0],a[:,1]);lo,hi=a[0,0],a[-1,0]
    return lambda x:f(np.clip(x,lo,hi))
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def unit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
class Mesh:
    def __init__(s,V,F,UV=None,mat='x'):
        s.V=np.asarray(V,float);s.F=np.asarray(F,int);s.UV=np.zeros((len(s.V),2)) if UV is None else np.asarray(UV,float);s.mat=mat;s.N=None;s.AO=None;s.C=None
    def normals(s):
        if s.N is not None:return s.N
        a,b,c=(s.V[s.F[:,i]] for i in range(3));n=np.cross(b-a,c-a)
        # 同じ位置の頂点はまとめて平滑化（UVの切れ目で線が出ないように）
        k=np.round(s.V*2e5).astype(np.int64);_,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.ravel()
        N=np.zeros((inv.max()+1,3))
        e=[unit(b-a),unit(c-b),unit(a-c)];nu=unit(n)
        for i,(p,q) in enumerate(((e[0],-e[2]),(e[1],-e[0]),(e[2],-e[1]))):
            ang=np.arccos(np.clip((p*q).sum(1),-1,1));np.add.at(N,inv[s.F[:,i]],nu*ang[:,None])
        s.N=unit(N)[inv];return s.N
    def flip(s):s.F=s.F[:,::-1];s.N=None;return s
    def mirror(s):
        m=Mesh(s.V*[-1,1,1],s.F[:,::-1],s.UV*[-1,1],s.mat);return m
def join(ms,mat=None):
    V=[];F=[];U=[];N=[];o=0
    for m in ms:
        V.append(m.V);F.append(m.F+o);U.append(m.UV);N.append(m.normals());o+=len(m.V)
    r=Mesh(np.concatenate(V),np.concatenate(F),np.concatenate(U),mat or ms[0].mat);r.N=np.concatenate(N);return r
def gridF(nr,nc,wrap=False):
    r,c=np.meshgrid(np.arange(nr-1),np.arange(nc if wrap else nc-1),indexing='ij');d=(c+1)%nc
    a=r*nc+c;b=r*nc+d;e=(r+1)*nc+c;f=(r+1)*nc+d
    return np.concatenate([np.stack([a,b,f],-1).reshape(-1,3),np.stack([a,f,e],-1).reshape(-1,3)])
def gridUV(P):
    """行・列にそった実寸(m)をUVに"""
    du=np.linalg.norm(np.diff(P,axis=1),axis=-1);dv=np.linalg.norm(np.diff(P,axis=0),axis=-1)
    u=np.concatenate([np.zeros((P.shape[0],1)),np.cumsum(du,1)],1);v=np.concatenate([np.zeros((1,P.shape[1])),np.cumsum(dv,0)],0)
    u=u-u.mean(1,keepdims=True);return np.stack([u,v],-1)
def grid(P,mat,uv=None,flip=False):
    P=np.asarray(P);m=Mesh(P.reshape(-1,3),gridF(*P.shape[:2]),(gridUV(P) if uv is None else uv).reshape(-1,2),mat)
    return m.flip() if flip else m
def gridN(P):
    a=np.gradient(P,axis=1);b=np.gradient(P,axis=0);return unit(np.cross(a,b))
def shell(P,th,mat,flip=False,wrap=False,edges='tblr',bev=.0012,uv=None,inner=None,face='axis',cols=0):
    """厚みのある布：表・裏・ふち。th は表から内側への厚み。wrap=列方向が閉じた筒"""
    P=np.asarray(P,float)
    if wrap:
        Q=np.concatenate([P[:,-2:-1],P,P[:,1:2]],1);N=gridN(Q)[:,1:-1]
    else:N=gridN(P)
    # おもて向きを自動でそろえる
    c=P.mean(1,keepdims=True) if wrap else np.array([0,0,-.012])
    ref=(P-c)*[1,1 if wrap else 0,1] if face=='axis' else np.broadcast_to(np.asarray(face,float),P.shape)
    flip=bool(((N*ref).sum(-1)[:,cols:]).mean()<0)
    if flip:N=-N
    uv=gridUV(P) if uv is None else uv
    I=P-N*th
    out=[grid(P,mat,uv,flip)]
    if inner!=0:
        a,b=inner if inner else (0,len(I));out.append(grid(I[a:b],mat,uv[a:b],not flip))
    def rim(p,i,n,fl,u):
        # ふちを丸く
        d=unit(p[0]-p[1])
        mid=(p[0]+i[0])/2+d*min(bev,th*.5)
        g=np.stack([p[0],p[0]*.7+mid*.3+d*bev*.25+n[0]*0,mid,i[0]*.7+mid*.3+d*bev*.25,i[0]]);uu=np.stack([u]*5)+np.arange(5)[:,None,None]*[0,th/4]
        return grid(g,mat,uu,fl)
    if 't' in edges:out.append(rim(P[::-1],I[::-1],N[::-1],flip,uv[-1]))
    if 'b' in edges:out.append(rim(P,I,N,not flip,uv[0]))
    tr=lambda a:a.transpose(1,0,2)
    if not wrap:
        if 'r' in edges:out.append(rim(tr(P)[::-1],tr(I)[::-1],tr(N)[::-1],not flip,uv[:,-1]))
        if 'l' in edges:out.append(rim(tr(P),tr(I),tr(N),flip,uv[:,0]))
    return join(out,mat)
def orient(m):
    a,b,c=(m.V[m.F[:,i]]-m.V.mean(0) for i in range(3))
    return m if (np.cross(a,b)*c).sum()>=0 else m.flip()
def tube(path,rad,mat,n=10,closed=False,cap=True,up=None):
    """線にそった管。rad は数か (k,) か (k,2)"""
    path=np.asarray(path,float);k=len(path);r=np.asarray(rad,float);r=np.broadcast_to(r.reshape(-1,1) if (r.ndim==1 and not isinstance(rad,tuple)) else r,(k,2))
    T=unit(np.gradient(path,axis=0)) if not closed else unit(np.roll(path,-1,0)-np.roll(path,1,0))
    a=np.array([0,0,1.]) if up is None else np.asarray(up,float)
    if np.ndim(a)==1 and up is None and abs(T[0]@a)>.9:a=np.array([1.,0,0])
    A=[];x=None
    for i in range(k):
        ref=a[i] if a.ndim==2 else (a if x is None or up is not None else x)
        x=unit(ref-T[i]*(ref@T[i]));A.append(x)
    A=np.array(A);B=np.cross(T,A);t=np.linspace(0,2*np.pi,n+1)
    P=path[:,None]+A[:,None]*np.cos(t)[None,:,None]*r[:,0,None,None]+B[:,None]*np.sin(t)[None,:,None]*r[:,1,None,None]
    if closed:P=np.concatenate([P,P[:1]],0)
    m=[grid(P,mat)]
    if cap and not closed:
        for i,f in((0,False),(-1,True)):
            c=P[i].mean(0);g=np.stack([P[i],c+(P[i]-c)*.55+ (-T[i] if i==0 else T[i])*r[i].min()*.35,np.repeat((c+(-T[i] if i==0 else T[i])*r[i].min()*.42)[None],n+1,0)]);m.append(grid(g,mat,None,not f))
    return orient(join(m,mat))
def box(c,ax,ay,az,h,mat,b=.18,n=6):
    """角の丸い箱（超楕円体）"""
    t=np.linspace(-np.pi/2,np.pi/2,n*2+1);p=np.linspace(-np.pi,np.pi,n*4+1)
    s=lambda v,e:np.sign(v)*np.abs(v)**e
    T,Q=np.meshgrid(t,p,indexing='ij');x=s(np.cos(T),b)*s(np.cos(Q),b)*h[0];y=s(np.sin(T),b)*h[1];z=s(np.cos(T),b)*s(np.sin(Q),b)*h[2]
    P=np.asarray(c)+x[...,None]*np.asarray(ax)+y[...,None]*np.asarray(ay)+z[...,None]*np.asarray(az)
    return orient(grid(P,mat,None,True))
def pad4(b,f=b'\0'):return b+f*((4-len(b)%4)%4)
def write_glb(path,meshes,mats,images):
    """meshes: [(name,Mesh)]  mats: {name:gltf material dict}  images:[(name,bytes,mime)]"""
    bins=b'';views=[];acc=[];
    def addv(a,tgt=None):
        nonlocal bins
        d=a.tobytes();v={'buffer':0,'byteOffset':len(bins),'byteLength':len(d)}
        if tgt:v['target']=tgt
        views.append(v);bins=pad4(bins+d);return len(views)-1
    def adda(a,ct,ty,tgt,mm=False,norm=False):
        i=addv(a,tgt);d={'bufferView':i,'componentType':ct,'count':len(a) if ty!='SCALAR' else a.size,'type':ty}
        if mm:d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
        if norm:d['normalized']=True
        acc.append(d);return len(acc)-1
    mn=list(mats);gm=[];nodes=[]
    for name,m in meshes:
        at={'POSITION':adda(m.V.astype('<f4'),5126,'VEC3',34962,True),'NORMAL':adda(m.normals().astype('<f4'),5126,'VEC3',34962),'TEXCOORD_0':adda(m.UV.astype('<f4'),5126,'VEC2',34962)}
        if m.AO is not None or m.C is not None:
            c=np.ones((len(m.V),4)) if m.C is None else np.c_[m.C,np.ones(len(m.V))]
            if m.AO is not None:c[:,:3]*=m.AO[:,None]
            at['COLOR_0']=adda((np.clip(c,0,1)*255).round().astype(np.uint8),5121,'VEC4',34962,False,True)
        ix=adda(m.F.astype('<u4').ravel(),5125,'SCALAR',34963)
        gm.append({'name':name,'primitives':[{'attributes':at,'indices':ix,'material':mn.index(m.mat)}]});nodes.append({'name':name,'mesh':len(gm)-1})
    imgs=[];tex=[]
    for n,b,mime in images:
        imgs.append({'name':n,'mimeType':mime,'bufferView':addv(np.frombuffer(b,np.uint8))});tex.append({'sampler':0,'source':len(imgs)-1,'name':n})
    root={'name':'KurofukuOjisan','children':list(range(1,len(nodes)+1))}
    J={'asset':{'version':'2.0','generator':'ojisan build'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[root]+nodes,'meshes':gm,'materials':[dict(name=k,**v) for k,v in mats.items()],
       'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(bins)}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]}
    if imgs:J['images']=imgs;J['textures']=tex
    ext=set(e for v in mats.values() for e in v.get('extensions',{}));
    for v in mats.values():
        for x in json.dumps(v).split('"'):
            if x=='KHR_texture_transform':ext.add(x)
    if ext:J['extensionsUsed']=sorted(ext)
    j=pad4(json.dumps(J,separators=(',',':')).encode(),b' ')
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(bins))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(bins),0x4E4942)+bins)

def bake_ao(meshes,rays=56,far=.45):
    """すき間の暗さ。全部品をまとめて光線で調べ、頂点に持たせる"""
    import trimesh
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    fl=Mesh([[-3,0,-3],[3,0,-3],[3,0,3],[-3,0,3]],[[0,2,1],[0,3,2]]);V=[];F=[];o=0
    for _,m in [q for q in meshes if q[0]!='Hair']+[('f',fl)]:V.append(m.V);F.append(m.F+o);o+=len(m.V)
    R=RayMeshIntersector(trimesh.Trimesh(np.concatenate(V),np.concatenate(F),process=False));r=np.random.default_rng(2)
    u=(np.arange(rays)+.5)/rays;ph=np.arange(rays)*2.399963;D=np.stack([np.sqrt(u)*np.cos(ph),np.sqrt(u)*np.sin(ph),np.sqrt(1-u)],-1)
    for k,m in meshes:
        N=m.normals();a=unit(np.cross(N,np.where(np.abs(N[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]])));b=np.cross(N,a);n=len(N);acc=np.zeros(n)
        rot=r.uniform(0,6.28,n)
        for d in D:
            x=d[0]*np.cos(rot)-d[1]*np.sin(rot);y=d[0]*np.sin(rot)+d[1]*np.cos(rot);w=a*x[:,None]+b*y[:,None]+N*d[2];O=m.V+N*.0009
            t=R._scene.run(O.astype(np.float32),w.astype(np.float32),query='DISTANCE');acc+=np.clip(np.where(t>50,1,t/far),0,1)**.7
        m.AO=.03+.97*acc/rays
        if k not in('Hair','Head'):          # となり同士でならす
            _,iv=np.unique(np.round(m.V*1e5).astype(np.int64),axis=0,return_inverse=True);iv=iv.ravel();e=np.concatenate([m.F[:,[0,1]],m.F[:,[1,2]],m.F[:,[2,0]]]);x=iv[e[:,0]];y=iv[e[:,1]];K=iv.max()+1
            c=np.bincount(iv,minlength=K);A=np.bincount(iv,m.AO,minlength=K)/c;d=np.bincount(x,minlength=K)+np.bincount(y,minlength=K)
            for _ in range(4):A=.4*A+.6*(np.bincount(x,A[y],minlength=K)+np.bincount(y,A[x],minlength=K))/np.maximum(d,1)
            m.AO=A[iv]
        if k=='Hair':m.AO=.35+.65*m.AO
