import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from lib import *
import suit,human,acc,face,tex
def pbr(c,r,m=0,**k):return dict({'pbrMetallicRoughness':{'baseColorFactor':list(c)+[1],'metallicFactor':m,'roughnessFactor':r}},**k)
D={'doubleSided':True}
mats={'suit':pbr((.0105,.0108,.0122),.80,**D),'suit2':pbr((.0100,.0103,.0117),.82,**D),'skin':pbr((.6,.38,.28),.5),'shirt':pbr((.80,.81,.82),.7,**D),'tie':pbr((.012,.012,.014),.42,**D),
 'silver':pbr((.78,.78,.8),.22,1),'leather':pbr((.012,.012,.012),.4,**D),'glove':pbr((.012,.012,.013),.50,**D),'shoe':pbr((.007,.007,.008),.40,**D),'sole':pbr((.010,.010,.010),.6),'lace':pbr((.012,.012,.013),.7),
 'thread':pbr((.02,.02,.022),.8),'button':pbr((.018,.018,.020),.3),'hole':pbr((.003,.003,.003),.9),'frame':pbr((.02,.02,.022),.28,.8),'pad':pbr((.3,.3,.3),.3),'lens':pbr((.004,.004,.005),.06,**D),'eye':pbr((.75,.72,.68),.2),'iris':pbr((.10,.06,.035),.2)}
P=suit.suit();M=[(k,v) for k,v in P.items()]
h,ou=face.head();M.append(('Head',h))
T=face.paint(h,ou)
parts=[];parts+=suit.fasteners();parts+=[acc.shirt(),acc.scollar(1),acc.scollar(-1),acc.cuff(1),acc.cuff(-1)];parts+=list(acc.tie());parts+=list(acc.belt())
g=acc.glove();parts+=[g,g.mirror()]
for s in(1,-1):
    for q in acc.shoe(s):parts+=q
a,b,c=acc.glasses(h);parts+=a+b+c;parts+=acc.eyes()
parts.append(face.hair())
by={}
for p in parts:by.setdefault(p.mat,[]).append(p)
names={'shirt':'Shirt','tie':'Tie','silver':'Metal','hair':'Hair','leather':'Belt','glove':'Gloves','shoe':'Shoes','sole':'Soles','lace':'Laces','frame':'GlassesFrame','lens':'GlassesLens'}
for k,q in by.items():M.append((names.get(k,k.capitalize()),join(q,k)))
imgs=[('skin',T[0],'image/webp'),('skin_n',T[1],'image/webp'),('skin_r',T[2],'image/webp'),('wool_n',tex.wool(),'image/webp'),('weave_n',tex.weave(),'image/webp'),('satin_n',tex.satin(),'image/webp'),('leather_n',tex.leather(),'image/webp'),('hair',face.hairtex(),'image/png')]
def nt(i,s,sc):return {'index':i,'scale':sc,'extensions':{'KHR_texture_transform':{'scale':[s,s]}}}
mats['skin']=pbr((1,1,1),1,normalTexture={'index':1,'scale':1.});mats['skin']['pbrMetallicRoughness'].update(baseColorTexture={'index':0},metallicRoughnessTexture={'index':2})
sheen=lambda c,r:{'KHR_materials_sheen':{'sheenColorFactor':[c,c,c*1.06],'sheenRoughnessFactor':r}}
for k in('suit','suit2'):mats[k].update(normalTexture=nt(3,14,.55),extensions=sheen(.022,.5))
mats['shirt']['normalTexture']=nt(4,30,.25);mats['tie']['normalTexture']=nt(5,28,.35);mats['glove']['normalTexture']=nt(6,55,.30);mats['shoe']['normalTexture']=nt(6,14,.10);mats['leather']['normalTexture']=nt(6,14,.5)
mats['shoe']['extensions']={'KHR_materials_clearcoat':{'clearcoatFactor':.35,'clearcoatRoughnessFactor':.16}}
mats['hair']=pbr((1,1,1),.42,**D);mats['hair']['pbrMetallicRoughness']['baseColorTexture']={'index':7}
# 頭まわりを少しだけ大きく（参考画像の頭身に合わせる）
for k,m in M:
    if k in('Head','Hair','GlassesFrame','GlassesLens','Pad','Eye','Iris') or k=='Hole':
        c=np.array([0,1.515,-.012]);w=smooth(1.53,1.60,m.V[:,1])
        if k=='Hole':w=w*(m.V[:,1]>1.6)
        n=m.normals();m.V=c+(m.V-c)*(1+w[:,None]*[.085,.022,.045]);m.N=n
if '--fast' not in sys.argv:
    import time;t0=time.time();bake_ao(M);print('ao',round(time.time()-t0))
write_glb('web/model/raw.glb',M,mats,imgs);print({k:len(m.F) for k,m in M},sum(len(m.F) for _,m in M))
