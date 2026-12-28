"""MakeHuman(CC0)の基本メッシュとモーフを読み、中年男性の頭と手を取り出す"""
import numpy as np, gzip, os, json
D='/tmp/mhsrc/mpfb2/src/mpfb/data/'
def load_obj(p):
    V=[];T=[];F=[];FT=[];G=[];g=''
    for l in open(p):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):T.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):
            q=[x.split('/') for x in l.split()[1:]]
            F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 for a in q]);G.append(g)
    return np.array(V),np.array(T),F,FT,np.array(G)
def target(V,name,w):
    if w==0:return
    p=D+'targets/'+name+'.target.gz'
    for l in gzip.open(p,'rt'):
        s=l.split()
        if len(s)==4 and s[0][0]!='#': V[int(s[0])]+=w*np.array([float(x) for x in s[1:]])
def make(morph):
    V,T,F,FT,G=load_obj(D+'3dobjs/base.obj')
    for k,w in morph.items():
        if '@' in k:                      # 左右両方
            target(V,k.replace('@','l-'),w);target(V,k.replace('@','r-'),w)
        else: target(V,k,w)
    return V*0.1,T,F,FT,G
old=.62; yng=1-old
M={}
for r,w in(('caucasian',.62),('asian',.2),('african',.18)):
    M[f'macrodetails/{r}-male-old']=w*old; M[f'macrodetails/{r}-male-young']=w*yng
for a,w in(('old',old),('young',yng)):
    M[f'macrodetails/universal-male-{a}-maxmuscle-averageweight']=w*.55
    M[f'macrodetails/universal-male-{a}-averagemuscle-averageweight']=w*.25
    M[f'macrodetails/universal-male-{a}-averagemuscle-maxweight']=w*.2
# 顔の個性（オリジナル）：角ばったあご、太めの鼻、深いほうれい線
M.update({'head/head-square':.28,'head/head-oval':.25,'head/head-rectangular':.1,'chin/chin-width-incr':.55,'chin/chin-bones-incr':.45,
 'chin/chin-prominent-incr':.25,'chin/chin-cleft-incr':.35,'nose/nose-scale-horiz-incr':.35,'nose/nose-hump-incr':.35,'nose/nose-volume-incr':.3,
 'nose/nose-point-width-incr':.3,'mouth/mouth-angles-down':.5,'mouth/mouth-laugh-lines-in':.6,'mouth/mouth-scale-horiz-incr':.25,
 'mouth/mouth-lowerlip-volume-decr':.35,'mouth/mouth-upperlip-volume-decr':.5,'cheek/@cheek-bones-incr':.45,'cheek/@cheek-volume-decr':.25,
 'eyebrows/eyebrows-angle-down':.7,'eyebrows/eyebrows-trans-down':.5,'eyebrows/eyebrows-trans-forward':.4,'eyes/@eye-bag-incr':.5,
 'eyes/@eye-height2-decr':.35,'forehead/forehead-temple-decr':.2,'neck/neck-scale-horiz-incr':.4,'neck/neck-scale-depth-incr':.3,'head/head-age-incr':.35})
if __name__=='__main__':
    V,T,F,FT,G=make(M)
    b=np.unique(np.concatenate([F[i] for i in np.where(G=='body')[0]]))
    print('body',V[b].min(0),V[b].max(0)); print(sorted(set(G))[:5],len(b))
    def j(n):
        i=np.where(G=='joint-'+n)[0];return V[np.unique(np.concatenate([F[k] for k in i]))].mean(0)
    for n in('neck','head','head-2','l-shoulder','l-elbow','l-hand','l-hand-3','l-finger-3-1','l-finger-3-4','l-finger-1-1','l-finger-1-4','l-eye','ground'):
        try:print(n,j(n).round(3))
        except Exception as e:print(n,e)
    for g in set(G):
        if not g.startswith('joint'):
            v=V[np.unique(np.concatenate([F[k] for k in np.where(G==g)[0]]))];print(g,(G==g).sum(),v.min(0).round(3),v.max(0).round(3))
