"""Jab・Cross の手首をまっすぐにして こぶしを握らせる（retarget.py のあとに使う）。
使い方: python fix_punch.py ojisan-game.glb   （ファイルを書きかえる。numpy だけで動く）"""
import sys,json,struct,numpy as np
p=sys.argv[1];CURL=float(sys.argv[2]) if len(sys.argv)>2 else 130;SIZE=float(sys.argv[3]) if len(sys.argv)>3 else 1.;d=bytearray(open(p,'rb').read());n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);base=28+n
N=j['nodes'];name={x.get('name'):i for i,x in enumerate(N)};par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def view(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and 'byteStride' not in v
    k={'VEC3':3,'VEC4':4}[a['type']];return np.frombuffer(d,'<f4',a['count']*k,base+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
def mat(q):
    x,y,z,w=np.array(q,float)/np.linalg.norm(q)
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def quat(m):
    K=np.array([[m[0,0]-m[1,1]-m[2,2],0,0,0],[m[0,1]+m[1,0],m[1,1]-m[0,0]-m[2,2],0,0],[m[0,2]+m[2,0],m[1,2]+m[2,1],m[2,2]-m[0,0]-m[1,1],0],[m[2,1]-m[1,2],m[0,2]-m[2,0],m[1,0]-m[0,1],m[0,0]+m[1,1]+m[2,2]]])/3
    return np.linalg.eigh(K)[1][:,-1]      # eigh は下三角を読む
def unit(v):return v/np.linalg.norm(v)
def turn(a,t):
    a=unit(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def frame(f,n_):
    f=unit(f);n_=unit(n_-f*(n_@f));return np.stack([f,n_,np.cross(f,n_)],1)
def rest(i):
    m=mat(N[i].get('rotation',[0,0,0,1]));t=np.array(N[i].get('translation',[0,0,0]),float)
    if i in par:
        pm,pt=rest(par[i]);return pm@m,pt+pm@t
    return m,t
add=bytearray()
for an in j['animations']:
    if an['name'] not in('Jab','Cross'):continue
    tr={(c['target']['node'],c['target']['path']):view(an['samplers'][c['sampler']]['output']) for c in an['channels']}
    frames=len(tr[(name['hips'],'rotation')])
    for k in range(frames):
        def world(i):
            q=tr.get((i,'rotation'));m=mat(q[k]) if q is not None else mat(N[i].get('rotation',[0,0,0,1]))
            return world(par[i])@m if i in par else m
        for s,sg in(('L',1),('R',-1)):
            arm,fore,hand,fing=(name[x+s] for x in('arm','fore','hand','fing'))
            f0=unit(rest(fing)[1]-rest(hand)[1]);n0=np.array([-.801*sg,-.356,-.481]);n0=unit(n0-f0*(n0@f0))   # 休めの手のひらの向き
            Wa=world(arm);Wf=world(fore)
            ua=unit(Wa@rest(arm)[0].T@(rest(fore)[1]-rest(arm)[1]));u=unit(Wf@rest(fore)[0].T@(rest(hand)[1]-rest(fore)[1]))
            e=np.clip((ua@u-.3)/.65,0,1);e=e*e*(3-2*e)                  # ひじが のびるほど 1
            nt=unit(np.array([-sg*(1-e),-e-.05,0.]));nt=unit(nt-u*(nt@u))   # かまえ=内向き、打つ=下向き
            nc=Wf@rest(fore)[0].T@n0;nc=unit(nc-u*(nc@u));th=np.arctan2(np.cross(nc,nt)@u,nc@nt)
            Wf=turn(u,th*.6)@Wf                                          # ねじれは 前うでにも分ける
            D=frame(u,nt)@frame(f0,n0).T
            Wh=D@rest(hand)[0];Wg=D@turn(np.cross(f0,n0),np.radians(CURL))@rest(fing)[0]
            for node,m in((fore,Wa.T@Wf),(hand,Wf.T@Wh),(fing,Wh.T@Wg)):
                q=quat(m);prev=tr[(node,'rotation')][k-1] if k else q
                tr[(node,'rotation')][k]=q if q@prev>=0 else -q
    if SIZE!=1:      # 指の骨が1本なので、少し縮めて こぶしを小さくまとめる
        ti=an['samplers'][0]['input'];x=np.tile(np.array([SIZE]*3,'<f4'),(frames,1))
        for s_ in('L','R'):
            blen=j['buffers'][0]['byteLength'];blob=x.tobytes()
            j['bufferViews'].append({'buffer':0,'byteOffset':blen,'byteLength':len(blob)});j['accessors'].append({'bufferView':len(j['bufferViews'])-1,'componentType':5126,'count':frames,'type':'VEC3'})
            an['samplers'].append({'input':ti,'output':len(j['accessors'])-1,'interpolation':'LINEAR'});an['channels'].append({'sampler':len(an['samplers'])-1,'target':{'node':name['fing'+s_],'path':'scale'}})
            add.extend(blob);j['buffers'][0]['byteLength']=blen+len(blob)
    print(an['name'],frames,'frames fixed')
js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4)
b=d[base:]+add
open(p,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(b))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b)
