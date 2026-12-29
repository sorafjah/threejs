"""Quaternius Universal Animation Library (CC0) の動きを ojisan-game.glb の骨へ移して追記する。
使い方: python3 retarget.py ojisan-game.glb UAL1_Standard.glb out.glb"""
import sys,json,struct,numpy as np
from scipy.spatial.transform import Rotation as R, Slerp

def load(p):
    d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);o=20+n
    return j,bytearray(d[o+8:o+8+struct.unpack('<I',d[o:o+4])[0]])
def acc(j,b,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
    t={5126:np.float32,5123:np.uint16,5122:np.int16,5121:np.uint8,5120:np.int8}[a['componentType']];sz=np.dtype(t).itemsize
    st=v.get('byteStride',k*sz);off=v.get('byteOffset',0)+a.get('byteOffset',0)
    x=np.stack([np.frombuffer(b,t,k,off+st*q) for q in range(a['count'])]).astype(float)
    if a.get('normalized'):x/=np.iinfo(t).max
    return x
class Rig:
    def __init__(s,j):
        s.n=j['nodes'];s.name={x.get('name'):i for i,x in enumerate(s.n)};s.par={c:i for i,x in enumerate(s.n) for c in x.get('children',[])}
    def local(s,i):
        x=s.n[i];assert 'matrix' not in x
        return np.array(x.get('translation',[0,0,0]),float),R.from_quat(x.get('rotation',[0,0,0,1]))
    def world(s,i,pose={},cache=None):
        if cache is not None and i in cache:return cache[i]
        t,r=s.local(i);t,r=pose.get((i,'translation'),t),pose.get((i,'rotation'),r)
        if i in s.par:
            pt,pr=s.world(s.par[i],pose,cache);t,r=pt+pr.apply(t),pr*r
        if cache is not None:cache[i]=(t,r)
        return t,r

tj,tb=load(sys.argv[1]);sj,sb=load(sys.argv[2]);T=Rig(tj);S=Rig(sj)
M={'hips':'pelvis','spine':'spine_01','chest':'spine_03','neck':'neck_01','head':'Head'}
for L,l in(('L','_l'),('R','_r')):
    for a,b in(('clav','clavicle'),('arm','upperarm'),('fore','lowerarm'),('hand','hand'),('fing','middle_01'),('leg','thigh'),('shin','calf'),('foot','foot'),('toe','ball')):M[a+L]=b+l
# 休めの姿勢の向きの違い（相手は T字、おじさんは A字）をそろえる
AIM={}
for L,l in(('L','_l'),('R','_r')):
    for a,c,sa,sc in(('arm','fore','upperarm','lowerarm'),('fore','hand','lowerarm','hand'),('hand','fing','hand','middle_01'),('leg','shin','thigh','calf'),('shin','foot','calf','foot')):
        u=T.world(T.name[c+L])[0]-T.world(T.name[a+L])[0];v=S.world(S.name[sc+l])[0]-S.world(S.name[sa+l])[0]
        u/=np.linalg.norm(u);v/=np.linalg.norm(v);ax=np.cross(u,v);s=np.linalg.norm(ax)
        AIM[a+L]=R.from_rotvec(ax/max(s,1e-9)*np.arctan2(s,u@v))
    AIM['fing'+L]=AIM['hand'+L]
order=[];
def walk(i):
    order.append(i)
    for c in T.n[i].get('children',[]):walk(c)
walk(T.name['hips'])
leg=lambda rig,h,f:rig.world(rig.name[h])[0][1]-rig.world(rig.name[f])[0][1]
ratio=leg(T,'legL','footL')/leg(S,'thigh_l','foot_l')
anims={a['name']:a for a in sj['animations']}
def tracks(name):
    out={};dur=0
    for c in anims[name]['channels']:
        sm=anims[name]['samplers'][c['sampler']];t=acc(sj,sb,sm['input'])[:,0];v=acc(sj,sb,sm['output']);assert sm.get('interpolation','LINEAR')!='CUBICSPLINE'
        out[(c['target']['node'],c['target']['path'])]=(t,v);dur=max(dur,t[-1])
    return out,dur
def at(tr,t):
    pose={}
    for k,(x,v) in tr.items():
        u=np.clip(t,x[0],x[-1])
        if k[1]=='rotation':pose[k]=R.from_quat(v[0]) if len(x)<2 else Slerp(x,R.from_quat(v))(u)
        elif k[1]=='translation':pose[k]=np.array([np.interp(u,x,v[:,i]) for i in range(3)])
    return pose
def retarget(name,spread):
    tr,dur=tracks(name);n=int(round(dur*30))+1;times=np.linspace(0,dur,n);Q={i:[] for i in order};P=[]
    for t in times:
        pose=at(tr,t);cache={};tw={}
        hp=T.name['hips'];ht=T.world(hp)[0]+(S.world(S.name['pelvis'],pose,cache)[0]-S.world(S.name['pelvis'])[0])*ratio
        local={}
        for i in order:
            nm=T.n[i]['name'];par=T.par[i];pr=tw[par][1] if par in tw else T.world(par)[1]
            if nm in M:
                si=S.name[M[nm]];w=S.world(si,pose,cache)[1]*S.world(si)[1].inv()*AIM.get(nm,R.identity())*T.world(i)[1]
                # 上着の厚みのぶん、腕を少し外へ開く
                if nm[:-1] in('arm','fore','hand','fing'):w=R.from_euler('z',(spread if nm[-1]=='L' else -spread),degrees=True)*w
            elif nm.startswith('coat'):
                # 上着のすそ：前は前に出た脚に、後ろは後ろに引いた脚に ついていく
                L=nm[-1];hipsr=tw[hp][1]*T.world(hp)[1].inv();S_='_'+L.lower()
                d=hipsr.inv().apply(S.world(S.name['calf'+S_],pose,cache)[0]-S.world(S.name['thigh'+S_],pose,cache)[0])
                a=np.arctan2(d[2],-d[1])   # 前が＋
                if np.hypot(d[2],d[1])<.15:a=0
                k=np.clip(a,0,1.6)*.85 if nm[4]=='F' else np.clip(a,-.9,0)*.8
                w=hipsr*R.from_euler('x',-k)*T.world(i)[1]
            else:w=pr*T.local(i)[1]
            pos=ht if i==hp else tw[par][0]+pr.apply(T.local(i)[0])
            tw[i]=(pos,w);Q[i].append((pr.inv()*w).as_quat())
        P.append(T.world(T.par[hp])[1].inv().apply(ht-T.world(T.par[hp])[0]))
    return times,Q,np.array(P)
def join(parts):
    tt=[];off=0;Q=None;P=[]
    for t,q,p in parts:
        s=1 if tt else 0;tt+=list(t[s:]+off);off+=t[-1];P+=list(p[s:])
        if Q is None:Q={k:list(v) for k,v in q.items()}
        else:
            for k in Q:Q[k]+=q[k][s:]
    return np.array(tt),Q,np.array(P)
def put(x,typ,minmax=False):
    x=np.asarray(x,np.float32)
    while len(tb)%4:tb.append(0)
    tj['bufferViews'].append({'buffer':0,'byteOffset':len(tb),'byteLength':x.nbytes});tb.extend(x.tobytes())
    a={'bufferView':len(tj['bufferViews'])-1,'componentType':5126,'count':len(x),'type':typ}
    if minmax:a['min']=[float(x.min())];a['max']=[float(x.max())]
    tj['accessors'].append(a);return len(tj['accessors'])-1
def add(name,times,Q,P):
    ti=put(times,'SCALAR',True);sm=[];ch=[]
    def one(node,path,x,typ):
        sm.append({'input':ti,'output':put(x,typ),'interpolation':'LINEAR'});ch.append({'sampler':len(sm)-1,'target':{'node':node,'path':path}})
    for i in order:
        q=np.array(Q[i])
        for k in range(1,len(q)):
            if q[k]@q[k-1]<0:q[k]=-q[k]
        one(i,'rotation',q,'VEC4')
    one(T.name['hips'],'translation',P,'VEC3')
    tj['animations'].append({'name':name,'samplers':sm,'channels':ch})

SPREAD=7
for new,src in(('Formal','Walk_Formal_Loop'),('Talk','Idle_Talking_Loop'),('Sit','Sitting_Idle_Loop'),('Jab','Punch_Jab'),('Cross','Punch_Cross'),('PickUp','Interact'),('Crouch','Crouch_Fwd_Loop'),('Dance','Dance_Loop'),('Down','Death01')):
    add(new,*retarget(src,SPREAD))
add('Jump',*join([retarget(x,SPREAD) for x in('Jump_Start','Jump_Land')]))
while len(tb)%4:tb.append(0)
tj['buffers'][0]['byteLength']=len(tb)
js=json.dumps(tj,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4)
open(sys.argv[3],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(tb))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(tb),b'BIN\0')+tb)
print('ok',[a['name'] for a in tj['animations']],len(tb))

# ---- わきの重みづけ直し：胴の布が腕に引っぱられて ひれのように出るのを おさえる
def fix_armpit(p):
    d=bytearray(open(p,'rb').read());n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);base=28+n
    names=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']];chest=names.index('chest');moved=0
    for m in j['meshes']:
        for pr in m['primitives']:
            def info(k):
                a=j['accessors'][pr['attributes'][k]];v=j['bufferViews'][a['bufferView']]
                t={5126:'<f4',5123:'<u2',5121:'u1'}[a['componentType']];c={'VEC3':3,'VEC4':4}[a['type']]
                return t,c,base+v.get('byteOffset',0)+a.get('byteOffset',0),v.get('byteStride',c*np.dtype(t).itemsize),a['count']
            P,J,W=info('POSITION'),info('JOINTS_0'),info('WEIGHTS_0')
            for i in range(P[4]):
                g=lambda f:np.frombuffer(d,f[0],f[1],f[2]+f[3]*i).copy()
                x,y,z=g(P);jo=g(J);w=g(W);sc=1.0 if W[0]=='<f4' else float(np.iinfo(W[0]).max);w=w/sc
                side='L' if x>0 else 'R';arm=names.index('arm'+side)
                if not((jo==arm)&(w>0)).any() or not(1.05<y<1.43):continue
                axis=np.interp(y,[1.2,1.435],[.305,.188]);keep=np.clip((abs(x)-axis+.10)/.065,0,1);keep=keep*keep*(3-2*keep)
                keep=1-(1-keep)*min(1,(1.43-y)/.05)
                if keep>.999:continue
                acc_={}
                for a,b in zip(jo,w):
                    if b>0:acc_[int(a)]=acc_.get(int(a),0)+float(b)
                t=acc_[arm]*(1-keep);acc_[arm]-=t;acc_[chest]=acc_.get(chest,0)+t
                top=sorted(acc_.items(),key=lambda q:-q[1])[:4];s=sum(q[1] for q in top)
                nj=np.zeros(4,J[0]);nw=np.zeros(4)
                for k,(a,b) in enumerate(top):nj[k]=a;nw[k]=b/s
                if W[0]!='<f4':
                    nw=np.round(nw*sc);nw[0]+=sc-nw.sum()
                d[J[2]+J[3]*i:J[2]+J[3]*i+nj.nbytes]=nj.tobytes();b=nw.astype(W[0]).tobytes();d[W[2]+W[3]*i:W[2]+W[3]*i+len(b)]=b;moved+=1
    open(p,'wb').write(d);print('armpit',moved)
fix_armpit(sys.argv[3])
