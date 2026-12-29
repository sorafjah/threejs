"""剣とピストルの動きを ojisan-game.glb に追記する（retarget.py と fix_punch.py をかけたファイルに使う）。
使い方: python3 add_weapons.py ojisan-game.glb UAL1_Standard.glb out.glb"""
import os,sys
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'retarget.py')).read()
exec(_s.split('SPREAD=7')[0])          # 読みこみと retarget() などの部品を使う
def unit(v):return v/np.linalg.norm(v)
def frame(f,n):
    f=unit(f);n=unit(n-f*(n@f));return np.stack([f,n,np.cross(f,n)],1)
def palm(L):                           # 休めの姿勢の 指の向き と 手のひらの向き（おじさん）
    sg=1 if L=='L' else -1;f=unit(T.world(T.name['fing'+L])[0]-T.world(T.name['hand'+L])[0])
    n=np.array([-.801*sg,-.356,-.481]);return f,unit(n-f*(n@f))
def fk(q):
    W={}
    for i in order:
        par=T.par[i];pp,pr=W[par] if par in W else T.world(par)
        W[i]=(pp+pr.apply(T.local(i)[0]),pr*R.from_quat(q[i]))
    return W
def curl_axis(f,n):return unit(np.cross(f,n))
def hands(name,times,Q):
    tr,dur=tracks(name)
    for k,t in enumerate(times):
        pose=at(tr,t);c={};q={i:np.array(Q[i][k]) for i in order}
        sw={x:S.world(S.name[x],pose,c)[0] for x in('hand_l','hand_r')}
        # 両手で持つところ：左手首を 右手首との位置関係に合わせる
        rel=sw['hand_l']-sw['hand_r'];w=np.clip((.26-np.linalg.norm(rel))/.1,0,1)
        if w>0 and name.startswith('Pistol'):
            W=fk(q);a,fo,h,hr=(T.name[x] for x in('armL','foreL','handL','handR'))
            s=W[a][0];e=W[fo][0];cur=W[h][0];goal=cur+(W[hr][0]+rel-cur)*w
            l1=np.linalg.norm(e-s);l2=np.linalg.norm(cur-e)
            d=np.clip(np.linalg.norm(goal-s),abs(l1-l2)+1e-3,l1+l2-1e-3);u=unit(goal-s)
            side=(e-s)-u*((e-s)@u);side=unit(side)
            ca=(l1*l1+d*d-l2*l2)/(2*l1*d);ne=s+l1*(u*ca+side*np.sqrt(max(0,1-ca*ca)))
            def aim(v0,v1):
                v0,v1=unit(v0),unit(v1);ax=np.cross(v0,v1);sn=np.linalg.norm(ax)
                return R.from_rotvec(ax/max(sn,1e-9)*np.arctan2(sn,v0@v1))
            ra=aim(e-s,ne-s)*W[a][1];q[a]=(W[T.par[a]][1].inv()*ra).as_quat()
            W=fk(q);ng=s+u*d
            rf=aim(W[h][0]-W[fo][0],ng-W[fo][0])*W[fo][1];q[fo]=(W[T.par[fo]][1].inv()*rf).as_quat()
        for L,l,sg in(('L','_l',1),('R','_r',-1)):
            fo,h,fi=(T.name[x+L] for x in('fore','hand','fing'))
            sh=S.name['hand'+l];d=S.world(sh,pose,c)[1]*S.world(sh)[1].inv()
            fs=unit(S.world(S.name['middle_01'+l])[0]-S.world(sh)[0]);fn=d.apply(fs);pn=d.apply([0,-1,0])   # T字では 手のひらは下
            f0,n0=palm(L)
            D=R.from_matrix(frame(fn,pn)@frame(f0,n0).T)
            W=fk(q);u=unit(W[h][0]-W[fo][0]);rh=D*T.world(h)[1]
            # ねじれの半分は 前うでに分ける
            a0=(W[fo][1]*T.world(fo)[1].inv()).apply(n0);a0=unit(a0-u*(a0@u));a1=D.apply(n0);a1=unit(a1-u*(a1@u))
            th=np.arctan2(np.cross(a0,a1)@u,a0@a1)
            rf=R.from_rotvec(u*th*.5)*W[fo][1];q[fo]=(W[T.par[fo]][1].inv()*rf).as_quat()
            q[h]=(rf.inv()*rh).as_quat()
            rg=D*R.from_rotvec(curl_axis(f0,n0)*np.radians(125))*T.world(fi)[1];q[fi]=(rh.inv()*rg).as_quat()
        for i in order:Q[i][k]=q[i]
NEW=(('SwordIdle','Sword_Idle'),('Slash','Sword_Attack'),('PistolIdle','Idle_Loop'),('Aim','Pistol_Aim_Neutral'),
     ('AimUp','Pistol_Aim_Up'),('AimDown','Pistol_Aim_Down'),('Shoot','Pistol_Shoot'),('Reload','Pistol_Reload'))
tj['animations']=[a for a in tj['animations'] if a['name'] not in [n for n,_ in NEW]]
for new,src in NEW:
    times,Q,P=retarget(src,7 if src=='Idle_Loop' else 0)   # ピストルを持って立つは ふつうの立ちに銃を持たせる（元の Pistol_Idle は構えと同じ姿勢のため）
    if len(times)<2:times=np.array([0,1.]);Q={i:list(v)*2 for i,v in Q.items()};P=np.concatenate([P,P])
    hands(src,times,Q);add(new,times,Q,P)
while len(tb)%4:tb.append(0)
tj['buffers'][0]['byteLength']=len(tb)
js=json.dumps(tj,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4)
open(sys.argv[3],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(tb))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(tb),b'BIN\0')+tb)
print('ok',[a['name'] for a in tj['animations']],len(tb))
