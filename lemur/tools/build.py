"""ワオキツネザルを作る（形・色・骨・動き・GLB）。
使い方: blender -b ../../trainer/tools/trainer.blend -P build.py
骨と人間の動きはトレーナーのもの（Quaternius Universal Animation Library と同じ名前と向き）を使い、
脚を LEG 倍に短くして、尻尾の骨 tail_01〜12 を足す。"""
import bpy,os,math,numpy as np
from mathutils import Vector,Matrix,Quaternion
HERE=os.path.dirname(os.path.abspath(__file__));LEG=.821;DZ=.995*(1-LEG)   # 脚と足を まるごと LEG 倍（足が床に沈まない）
NT=12;TRIS=13000;TEX=2048
arm=bpy.data.objects['Rig'];sc=bpy.context.scene
for o in [o for o in bpy.data.objects if o.type=='MESH']:bpy.data.objects.remove(o)
for c in(bpy.data.meshes,bpy.data.materials,bpy.data.images):
    for x in list(c):c.remove(x)
arm.animation_data.action=None
for pb in arm.pose.bones:pb.matrix_basis.identity()

# ---------- 骨 ----------
def tailcurve(n):
    """腰のうしろから、うしろ→上→先だけ外へ巻く「？」の形"""
    L=1.42;m=600;ang=[];p=np.array([.095,.845]);P=[p.copy()]
    for i in range(m):
        s=i/m;a=np.interp(s,[0,.12,.38,.62,.80,1],[-12,2,66,97,82,8]);P.append(P[-1]+np.array([math.cos(math.radians(a)),math.sin(math.radians(a))])*L/m)
    P=np.array(P);k=np.linspace(0,m,n);y=np.interp(k,range(m+1),P[:,0]);z=np.interp(k,range(m+1),P[:,1]);return np.stack([y*0,y,z],1)
bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT');eb=arm.data.edit_bones
for n in('headphones','hair_01','hair_02','hair_03','hair_04'):eb.remove(eb[n])
rolls={b.name:b.z_axis.copy() for b in eb}
for b in eb:b.use_connect=False
f=lambda z:z*LEG
new={}
for b in eb:
    h,t=b.head.copy(),b.tail.copy();n=b.name
    if n=='root':pass
    elif n[:5]=='thigh' or n[:4]in('calf','foot','ball'):h.z,t.z=f(h.z),f(t.z);h.y,t.y=-.001+(h.y+.001)*LEG,-.001+(t.y+.001)*LEG
    else:h.z-=DZ;t.z-=DZ
    new[n]=(h,t)
for n,(h,t) in new.items():
    b=eb[n];b.head,b.tail=h,t;b.align_roll(rolls[n])
C=tailcurve(NT+1)
for i in range(NT):
    b=eb.new(f'tail_{i+1:02d}');b.head,b.tail=C[i],C[i+1];b.parent=eb['pelvis'] if i==0 else eb[f'tail_{i:02d}'];b.use_connect=i>0
    d=(b.tail-b.head).normalized();b.align_roll(Vector((1,0,0)).cross(d))   # ローカルX＝左右の軸
bpy.ops.object.mode_set(mode='OBJECT')
B={b.name:(np.array(b.head_local),np.array(b.tail_local)) for b in arm.data.bones}

# ---------- 形（距離の式を足し合わせて なめらかにつなぐ） ----------
VX=.006;lo=np.array([-.93,-.40,-.03]);hi=np.array([.93,.30,1.86]);N=((hi-lo)/VX).astype(int)
F=np.full(N,1.,np.float32);ax=[lo[i]+VX*np.arange(N[i],dtype=np.float32) for i in range(3)]
def region(a,b,m=.07):
    s=[slice(max(0,int((a[i]-m-lo[i])/VX)),min(N[i],int((b[i]+m-lo[i])/VX)+2)) for i in range(3)]
    return tuple(s),np.meshgrid(*[ax[i][s[i]] for i in range(3)],indexing='ij',sparse=True)
def blend(s,d,k,sub=False):
    a=F[s]
    if sub:a,d=-a,d
    h=np.clip(.5+.5*(a-d)/k,0,1);r=a*(1-h)+d*h-k*h*(1-h);F[s]=-r if sub else r
def ell(c,r,k=.04,rot=None,sub=False):
    c,r=np.array(c,float),np.array(r,float);m=max(r);s,(X,Y,Z)=region(c-m,c+m);q=[X-c[0],Y-c[1],Z-c[2]]
    if rot is not None:R=np.array(rot.to_matrix()).T;q=[R[i][0]*q[0]+R[i][1]*q[1]+R[i][2]*q[2] for i in range(3)]
    k0=np.sqrt(sum((q[i]/r[i])**2 for i in range(3)));k1=np.sqrt(sum((q[i]/r[i]**2)**2 for i in range(3)));blend(s,k0*(k0-1)/np.maximum(k1,1e-6),k,sub)
def cap(a,b,ra,rb,k=.03):
    a,b=np.array(a,float),np.array(b,float);m=max(ra,rb);s,(X,Y,Z)=region(np.minimum(a,b)-m,np.maximum(a,b)+m);d=b-a
    t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/(d@d),0,1);blend(s,np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t),k)
both=lambda fn:[fn(s) for s in(1,-1)]
from mathutils import Euler
# 胴
ell((0,.022,.835),(.158,.135,.115));ell((0,-.004,.985),(.150,.128,.17),.06);ell((0,.012,1.18),(.150,.118,.15),.06)
cap((-.13,.05,1.255),(.13,.05,1.255),.068,.068,.05);cap((0,.02,1.26),(0,.0,1.44),.092,.10,.05)
for z,y,r in((1.27,-.085,.045),(1.215,-.098,.04),(1.15,-.10,.03)):cap((0,y+.03,z),(0,y-.018,z-.055),r,.008,.03)   # 胸の毛
# 腕と手
def limb(s):
    S='_l' if s>0 else '_r';u,e,h=B['upperarm'+S][0],B['lowerarm'+S][0],B['hand'+S][0]
    cap(u,e,.064,.050,.05);cap(e,h,.052,.036,.03);cap(e+[0,.02,0],e+[-s*.035,.075,-.005],.026,.006,.03)
    ell(h+[s*.047,.004,-.001],(.056,.042,.021),.02)
    for f_,r in(('index',.0125),('middle',.013),('ring',.0125),('pinky',.0115)):
        p=[B[f'{f_}_0{i}{S}'][0] for i in(1,2,3)]+[B[f'{f_}_04_leaf{S}'][0]];cap(h+(p[0]-h)*.6,p[0],r+.002,r+.001,.008)
        for i in range(3):cap(p[i],p[i+1],r+.001-.0006*i,r-.0006*i,.006)
    p=[B[f'thumb_0{i}{S}'][0] for i in(1,2,3)]+[B[f'thumb_04_leaf{S}'][0]]
    for i in range(3):cap(p[i],p[i+1],.0165-.001*i,.0155-.001*i,.008)
    # 脚と足
    t,c,a=B['thigh'+S][0],B['calf'+S][0],B['foot'+S][0];x=a[0]
    cap(t+[0,.01,-.01],c,.092,.060,.04);cap(c,a,.060,.040,.03);cap(c+(a-c)*.15+[0,.02,0],c+(a-c)*.5+[0,.012,0],.05,.036,.03)
    cap((x,.045,.041),(x+s*.004,-.075,.033),.038,.039,.03)
    for i,(dx,y,r) in enumerate(((-.022,-.150,.0170),(.004,-.160,.0175),(.029,-.151,.0165),(.049,-.135,.0150))):cap((x+s*dx*.7,-.077,.028),(x+s*dx,y,.019),.022,r,.010)
    cap((x-s*.022,-.030,.028),(x-s*.058,-.100,.021),.023,.018,.014)
both(limb)
# 頭
HZ=1.555
ell((0,.0,HZ),(.172,.165,.150),.05);both(lambda s:ell((s*.088,-.055,HZ-.062),(.092,.092,.080),.05))
cap((0,-.10,HZ-.052),(0,-.262,HZ-.080),.088,.047,.045);cap((0,-.08,HZ-.098),(0,-.215,HZ-.112),.062,.030,.02)
ell((0,-.302,HZ-.066),(.030,.022,.022),.012)
both(lambda s:ell((s*.078,-.108,HZ+.070),(.056,.046,.020),.03,Euler((0,s*.15,0))))   # まゆ
both(lambda s:[cap((s*.135,-.035,HZ-.055),(s*.215,.012,HZ-.092),.045,.006,.03),cap((s*.13,-.03,HZ-.09),(s*.185,.0,HZ-.150),.042,.006,.03),cap((s*.14,-.01,HZ-.01),(s*.215,.035,HZ-.035),.045,.006,.03)])   # ほおの毛
for x,y in((0,-.05),(.035,-.02),(-.035,-.02)):cap((x,y,HZ+.12),(x*1.5,y+.03,HZ+.178),.03,.005,.03)
def ear(s):
    c=np.array([s*.142,.030,HZ+.125]);r=Euler((-.10,s*.52,-s*.25));M=np.array(r.to_matrix())
    ell(c,(.068,.032,.098),.025,r)
    for a in(-60,-32,-6,22,50):   # ふちの毛
        d=M@np.array([math.sin(math.radians(a))*.066,.004,math.cos(math.radians(a))*.094]);cap(c+d*.72,c+d*1.32,.021,.004,.014)
    ell(c+M@np.array([0,-.040,.006]),(.044,.032,.070),.012,r,True)
both(ear)
s,(X,Y,Z)=region(lo,hi,0);F=np.maximum(F,-(Z-.0))   # 足のうらを平らに
import openvdb
g=openvdb.FloatGrid();g.background=1.;g.copyFromArray(F);V,Q=g.convertToQuads(0.)
V=V*VX+lo;me=bpy.data.meshes.new('Lemur');me.from_pydata(V.tolist(),[],Q.tolist());me.update()
body=bpy.data.objects.new('Lemur',me);sc.collection.objects.link(body)
def only(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
only(body)
# 内側に残った空洞などを捨てて、一番大きいかたまりだけにする
import bmesh
bm=bmesh.new();bm.from_mesh(me);seen=set();best=[]
for v in bm.verts:
    if v.index in seen:continue
    st=[v];seen.add(v.index);comp=[]
    while st:
        q=st.pop();comp.append(q)
        for e in q.link_edges:
            w=e.other_vert(q)
            if w.index not in seen:seen.add(w.index);st.append(w)
    if len(comp)>len(best):best=comp
keep=set(best);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS')
if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)
bm.to_mesh(me);bm.free()
m=body.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=2;bpy.ops.object.modifier_apply(modifier='s')
# 顔と手は細かく残す
vg=body.vertex_groups.new(name='dec');co=np.array([v.co for v in me.vertices])
w=np.ones(len(co));w[(co[:,2]>1.42)&(co[:,1]<.02)]=.35;w[abs(co[:,0])>.67]=.45
for val in np.unique(w):vg.add(np.where(w==val)[0].tolist(),float(val),'REPLACE')
nt=len(me.polygons)*2;m=body.modifiers.new('d','DECIMATE');m.ratio=TRIS/nt;m.vertex_group='dec';m.vertex_group_factor=1;m.use_symmetry=False;bpy.ops.object.modifier_apply(modifier='d');body.vertex_groups.clear()
print('BODY tris',sum(len(p.vertices)-2 for p in me.polygons))

# ---------- 骨の重み ----------
skip=[b for b in arm.data.bones if b.name in('root',) or 'leaf' in b.name or b.name.startswith('tail')]
for b in skip:b.use_deform=False
only(body);arm.select_set(True);bpy.context.view_layer.objects.active=arm;arm_scale=arm.scale.copy();arm.scale=(1,1,1);bpy.context.view_layer.update()
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for b in skip:b.use_deform=True
co=np.array([v.co for v in me.vertices]);names=[g.name for g in body.vertex_groups];W=np.zeros((len(co),len(names)))
for v in me.vertices:
    for g in v.groups:W[v.index,g.group]=g.weight
print('unweighted',int((W.sum(1)<1e-5).sum()))
ix={n:i for i,n in enumerate(names)}
ramp=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
h=ramp(co[:,2]+.25*np.maximum(0,abs(co[:,0])-.09)-.25*np.minimum(0,co[:,1]+.08),1.375,1.455)*(abs(co[:,0])<.3)
W*=(1-h)[:,None];W[:,ix['Head']]+=h
adj=[[] for _ in co]
for e in me.edges:a,b=e.vertices;adj[a].append(b);adj[b].append(a)
torso=(abs(co[:,0])<.27)&(co[:,2]>.70)&(co[:,2]<1.40)
for it in range(4):   # わき・股をなめらかに
    W2=W.copy()
    for i in np.where(torso)[0]:W2[i]=.5*W[i]+.5*W[adj[i]].mean(0)
    W=W2
k=np.argsort(-W,1)[:,4:];np.put_along_axis(W,k,0,1);W/=np.maximum(W.sum(1,keepdims=True),1e-9)
body.vertex_groups.clear()
for n,i in ix.items():
    j=np.where(W[:,i]>.004)[0]
    if len(j):
        g=body.vertex_groups.new(name=n)
        for q in j:g.add([int(q)],float(W[q,i]),'REPLACE')

# ---------- 尻尾と目 ----------
STR=25   # 白黒の本数（根もと白、先は黒）
def tail():
    n=STR*3+1;P=tailcurve(n);S=12;vs=[];fs=[];u=np.linspace(0,1,n)
    T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]
    r=np.interp(u,[0,.08,.3,.7,.92,1],[.046,.050,.056,.066,.064,.05])
    for i in range(n):
        q=r[i]*(1+.10*(0 if i%3==0 else 1)-.05)*(1 if i<n-2 else (.86 if i==n-2 else .55));X=np.array([1,0,0]);Y=np.cross(T[i],X)
        for j in range(S):a=2*math.pi*(j+.5*(i%2))/S;vs.append(P[i]+q*(math.cos(a)*X+math.sin(a)*Y))
    for i in range(n-1):
        for j in range(S):
            a,b,c,d=i*S+j,i*S+(j+1)%S,(i+1)*S+(j+1)%S,(i+1)*S+j
            fs+=([(a,b,c),(a,c,d)] if i%2 else [(a,b,d),(b,c,d)])
    e=len(vs);vs.append(P[-1]+T[-1]*.045);fs+=[((n-1)*S+j,(n-1)*S+(j+1)%S,e) for j in range(S)]
    m=bpy.data.meshes.new('Tail');m.from_pydata([tuple(v) for v in vs],[],fs);o=bpy.data.objects.new('Tail',m);sc.collection.objects.link(o)
    us=np.append(np.repeat(u,S),1.);pos=us*NT-.5
    gs=[o.vertex_groups.new(name=f'tail_{i+1:02d}') for i in range(NT)]
    for v in range(len(vs)):
        a=int(np.clip(math.floor(pos[v]),0,NT-1));b=min(a+1,NT-1);t=np.clip(pos[v]-a,0,1);t=t*t*(3-2*t)
        if a==b:gs[a].add([v],1,'REPLACE')
        else:gs[a].add([v],1-t,'REPLACE');gs[b].add([v],t,'REPLACE')
    # アトラスの右はしの帯に まっすぐ敷く
    uv=m.uv_layers.new(name='UVMap');ang=np.append(np.tile(np.arange(S),n),0)
    for p in m.polygons:
        js=[(ang[m.loops[l].vertex_index]+.5*((m.loops[l].vertex_index//S)%2)) for l in p.loop_indices]
        for l,j in zip(p.loop_indices,js):
            if max(js)-min(js)>S/2 and j<S/2:j+=S
            v=m.loops[l].vertex_index
            uv.data[l].uv=(.895+.095*j/(S+.5),.01+.90*us[v]*.98+(.012 if v==e else 0))
    return o
EYE=[];ER=.047
def eye(s):
    global EYE
    c=np.array([s*.082,-.118,HZ+.014]);d=np.array([s*.40,-1,.03]);d/=np.linalg.norm(d);EYE.append((c,d))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=ER,location=(0,0,0));o=bpy.context.object;m=o.data;q=Vector(d).to_track_quat('Z','Y')
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<-.012],context='VERTS');bm.to_mesh(m);bm.free()
    uv=m.uv_layers[0];x0=.918 if s>0 else .966
    for l in m.loops:
        p=m.vertices[l.vertex_index].co;R=math.hypot(p.x,p.y) or 1;t=math.atan2(R,p.z)/2.0*.021;uv.data[l.index].uv=(x0+p.x/R*t,.955+p.y/R*t)
    m.transform(Matrix.Translation(c)@q.to_matrix().to_4x4());g=o.vertex_groups.new(name='Head');g.add(list(range(len(m.vertices))),1,'REPLACE');return o
# からだのUV：頭を大きめに
only(body);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=0);bpy.ops.object.mode_set(mode='OBJECT');me=body.data
me.uv_layers[0].name='UVMap';uv=me.uv_layers[0]
for p in me.polygons:
    c=p.center;s_=2.1 if c.z>1.43 and c.y<.06 else (1.25 if c.z>1.43 or abs(c.x)>.67 else 1.)
    for l in p.loop_indices:uv.data[l].uv*=s_
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT') if bpy.ops.uv.select_all.poll() else None
bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0025);bpy.ops.object.mode_set(mode='OBJECT');me=body.data;uv=me.uv_layers[0]
a=np.zeros(len(uv.data)*2,np.float32);uv.data.foreach_get('uv',a);a=a.reshape(-1,2);a-=a.min(0);a*=np.array([.88/a[:,0].max(),.995/a[:,1].max()]);a+=.0025;uv.data.foreach_set('uv',a.ravel().astype(np.float32));me.update()
tl=tail();eyes=both(eye)

# ---------- 色（画像の1点ずつ、体のどこかを見て塗る） ----------
def raster(o,rgbpos,mask,tag,k):
    m=o.data;m.calc_loop_triangles();u=m.uv_layers['UVMap'].data
    for t in m.loop_triangles:
        p=np.array([u[l].uv for l in t.loops])*TEX-.5;q=np.array([m.vertices[v].co for v in t.vertices]);a,b=np.floor(p.min(0)).astype(int)-1,np.ceil(p.max(0)).astype(int)+2
        a=np.clip(a,0,TEX);b=np.clip(b,0,TEX);d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
        if abs(d)<1e-9 or (b<=a).any():continue
        x,y=np.meshgrid(np.arange(a[0],b[0]),np.arange(a[1],b[1]));w1=((x-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(y-p[0,1]))/d;w2=((p[1,0]-p[0,0])*(y-p[0,1])-(x-p[0,0])*(p[1,1]-p[0,1]))/d;w0=1-w1-w2
        i=(w0>-.02)&(w1>-.02)&(w2>-.02);yy,xx=y[i],x[i];rgbpos[yy,xx]=w0[i][:,None]*q[0]+w1[i][:,None]*q[1]+w2[i][:,None]*q[2];mask[yy,xx]=True;tag[yy,xx]=k
POS=np.zeros((TEX,TEX,3));MK=np.zeros((TEX,TEX),bool);TAG=np.zeros((TEX,TEX),np.uint8)
raster(body,POS,MK,TAG,1);raster(eyes[0],POS,MK,TAG,3);raster(eyes[1],POS,MK,TAG,4)
rng=np.random.default_rng(3);LAT=rng.random((64,64,64))
def noise(p,fr):
    q=p*np.array(fr);i=np.floor(q).astype(int);f=q-i;f=f*f*(3-2*f);r=0
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1):r=r+LAT[(i[...,0]+dx)%64,(i[...,1]+dy)%64,(i[...,2]+dz)%64]*(f[...,0] if dx else 1-f[...,0])*(f[...,1] if dy else 1-f[...,1])*(f[...,2] if dz else 1-f[...,2])
    return r
C_=lambda h:np.array([int(h[i:i+2],16) for i in(0,2,4)])/255
BACK,GREY,LIMB,WHITE,FACE,BLACK,CROWN,SKIN,PINK=map(C_,('86796c','9b9289','b9b3aa','f1ece2','f8f4ec','1f1c1d','5d5550','2d292a','b9a39a'))
IMG=np.tile(LIMB,(TEX,TEX,1)).astype(float)
def paint(p):
    x,y,z=np.abs(p[:,0]),p[:,1],p[:,2];n1=noise(p,(22,22,22))-.5;out=np.tile(GREY,(len(p),1));st=ramp
    def mix(c,w):
        nonlocal out;w=np.clip(w,0,1)[:,None];out=out*(1-w)+c*w
    head=z>1.40;hz=z-HZ
    # 胴：背中は茶色っぽい灰色、おなかは白
    mix(BACK,st(y+n1*.03,-.01,.07));mix(WHITE,st(-y+n1*.05-.12*np.maximum(0,x-.09)*4,.005,.05)*(x<.25))
    limb=st(x,.11,.28)*(z>1.1);mix(LIMB,limb);mix(WHITE,limb*st(-(z-1.273)+n1*.03,.012,.035))       # 腕の下側は白
    leg=st(-z,-.80,-.68);mix(LIMB,leg);mix(WHITE,leg*st(.089-x+n1*.03,.012,.045)*(z>.09))
    # 頭
    H=np.tile(FACE,(len(p),1))
    def hm(c,w):
        nonlocal H;w=np.clip(w,0,1)[:,None];H=H*(1-w)+c*w
    back=st(y+n1*.03+.25*np.maximum(0,hz),.035,.085);hm(GREY,back*st(hz,-.16,-.05))
    crown=st(hz+n1*.025-.55*x-.10*np.maximum(0,-y-.05)*3,.055,.125);hm(CROWN,crown)
    ear=(x>.095)&(hz>.075)&(x*.95+hz>.215);e=ear*1.;hm(FACE,e);
    ex,ey,ez=x-.142,y-.03,hz-.125;inn=st(-np.sqrt(((ex*.86-ez*.5)/.050)**2+((ex*.5+ez*.86)/.076)**2),-1.0,-.72)*(y<.028)*e;hm(PINK,inn*.75)
    front=st(-y,.03,.06)
    pat=np.sqrt(((x-.083-.10*(hz-.02))/.060)**2+((hz-.012)/.064)**2);tip=np.sqrt(((x-.055)/.034)**2+((hz+.045)/.050)**2)   # 目のまわりの黒
    hm(BLACK,front*np.maximum(st(-pat+n1*.12,-1.10,-.98),st(-tip+n1*.12,-1.10,-.95)))
    hm(BLACK*1.4,st(-y+n1*.012+.25*np.minimum(0,hz+.10),.212,.236))         # 鼻づら
    ml=hz+.108-.028*st(-y,.10,.28)+.022*st(y,-.20,-.13)*0;hm(BLACK,.9*(st(-np.abs(hz+.104-.05*np.maximum(0,-.19-y)-.35*np.maximum(0,y+.20)-9*np.maximum(0,y+.185)**2),-.006,-.0025))*(y<-.128)*(y>-.275))   # 口
    hw=st(z+.25*np.maximum(0,-y-.08),1.375,1.42)[:,None];out=out*(1-hw)+H*hw
    # 手足の黒い皮ふ
    mix(SKIN,st(x+n1*.012,.700,.722));mix(SKIN,st(-y+n1*.02,.030,.058)*(z<.11));mix(SKIN,(z<.012)*1.)
    # 毛の流れ
    armz=(st(x,.12,.27)*(z>1.1));hd=z>1.42
    a=noise(p,(230,230,34))*.6+noise(p,(110,110,16))*.4;b=noise(p,(30,230,230))*.6+noise(p,(15,110,110))*.4;c=noise(p,(190,40,190))*.6+noise(p,(95,20,95))*.4
    fur=np.where(hd,c,a)*(1-armz)+b*armz-.5;skin=np.maximum(st(x,.70,.722),st(-y,.030,.058)*(z<.11));nose=st(-y,.268,.282)*(hz>-.105)*(hz<-.02)
    out=out*(1+fur*.42*(1-.75*skin)*(1-nose*.8))[:,None];mix(BLACK*.75,nose);return out
i=MK&(TAG==1);P=POS[i];IMG[i]=np.concatenate([paint(q) for q in np.array_split(P,16)])
for k,(c,d) in zip((3,4),EYE):
    i=TAG==k;q=(POS[i]-c)/ER;a=np.degrees(np.arccos(np.clip(q@d,-1,1)));col=np.tile(C_('f0962a'),(len(q),1))
    col=np.where(a[:,None]<30,C_('ffb84a')*1.,col);w=ramp(a,28,50)[:,None];col=C_('ffc04d')*(1-w)+C_('d9731a')*w
    col=np.where((a<31)[:,None],C_('120d0d'),col);col=np.where((a>54)[:,None],C_('1a1414'),col)
    up=np.array([0,0,1.]);g=d*.86+up*.30+np.array([-.26,0,0]);g/=np.linalg.norm(g);col=np.where((np.degrees(np.arccos(np.clip(q@g,-1,1)))<11)[:,None],1.,col);IMG[i]=col
# 尻尾の帯
yy,xx=np.mgrid[0:TEX,0:TEX]/TEX;i=(xx>.886)&(yy<.925);s=(yy-.01)/(.90*.98);j=(xx-.895)/.095
t=s*STR;pp=np.stack([j*7.,s*8,j*0],-1);t=t+(noise(np.stack([j*60,s*2,j*0],-1),(1,1,1))-.5)*.22;st_=np.floor(np.clip(t,0,STR-1e-3)).astype(int);col=np.where((st_%2==0)[...,None],BLACK*1.15,WHITE)
col=np.where((s*STR<1.6)[...,None],GREY,col);col=np.where((s*STR>STR-1.6)[...,None],BLACK*1.15,col);fu=noise(np.stack([j*75,s*110,j*0],-1),(1,1,1))-.5;col=col*(1+.34*fu)[...,None];IMG[i]=col[i];MK|=i
# すき間をまわりの色で埋める
for _ in range(10):
    for d,ax_ in((1,0),(-1,0),(1,1),(-1,1)):
        r=np.roll(MK,d,ax_)&~MK;IMG[r]=np.roll(IMG,d,ax_)[r];MK=MK|r
im=bpy.data.images.new('lemur',TEX,TEX);px=np.ones((TEX,TEX,4),np.float32);px[...,:3]=np.clip(IMG,0,1);im.pixels.foreach_set(px.ravel());im.update();im.pack()
mt=bpy.data.materials.new('Lemur');mt.use_nodes=True;nt=mt.node_tree;bs=nt.nodes['Principled BSDF'];bs.inputs['Roughness'].default_value=.8;bs.inputs['Metallic'].default_value=0;tx=nt.nodes.new('ShaderNodeTexImage');tx.image=im;nt.links.new(tx.outputs[0],bs.inputs['Base Color'])
for o in(body,tl,*eyes):
    o.data.materials.clear();o.data.materials.append(mt)
    for p in o.data.polygons:p.material_index=0;p.use_smooth=True
only(body)
for o in(tl,*eyes):
    for l in o.data.uv_layers:l.name='UVMap'
    o.select_set(True)
bpy.ops.object.join()
me=body.data;hg=body.vertex_groups['Head'].index;HC=Vector((0,.01,1.40))   # 頭を少し大きく
for v in me.vertices:
    w=sum(g.weight for g in v.groups if g.group==hg);v.co=HC+(v.co-HC)*(1+.13*w)
me.update();arm.scale=arm_scale;print('TOTAL tris',sum(len(p.vertices)-2 for p in me.polygons))

# ---------- 動き ----------
exec(open(os.path.join(HERE,'anim.py'),encoding='utf8').read())
for pb in arm.pose.bones:pb.matrix_basis.identity()
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'lemur.blend'),compress=True)
only(body);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'..','lemur.glb'),export_format='GLB',use_selection=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_step=2,export_optimize_animation_size=True,export_optimize_animation_keep_anim_armature=False,export_image_format='JPEG',export_image_quality=86,export_def_bones=False,export_yup=True,export_tangents=False,export_skins=True,export_all_influences=False)
print('DONE')
