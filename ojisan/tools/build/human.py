import numpy as np, sys
from lib import *
import mh
from scipy.spatial import cKDTree
def catmull(V,F,UVi,UV):
    """四角形メッシュの細分割（1回）。戻り値は V, F4, UVi"""
    F=np.array(F);UVi=np.array(UVi);nv=len(V)
    fc=V[F].mean(1)
    E=np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2);Es=np.sort(E,1);ue,inv,cnt=np.unique(Es,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
    fi=np.repeat(np.arange(len(F)),4);ef=np.zeros((len(ue),3));np.add.at(ef,inv,fc[fi])
    mid=V[ue].mean(1);bd=cnt==1;ep=(V[ue].sum(1)+ef)/(2+cnt)[:,None];ep[bd]=mid[bd]
    n=np.zeros(nv);Q=np.zeros((nv,3));np.add.at(n,F.ravel(),1);np.add.at(Q,F.ravel(),np.repeat(fc,4,0))
    ne=np.zeros(nv);R=np.zeros((nv,3));np.add.at(ne,ue.ravel(),1);np.add.at(R,ue.ravel(),np.repeat(mid,2,0))
    n_=np.maximum(n,1)[:,None];Vn=(Q/n_+2*R/np.maximum(ne,1)[:,None]+(n_-3)*V)/n_
    bv=np.zeros(nv);br=np.zeros((nv,3));np.add.at(bv,ue[bd].ravel(),1);np.add.at(br,ue[bd].ravel(),np.repeat(mid[bd],2,0))
    m=bv>0;Vn[m]=(br[m]/bv[m][:,None]+V[m])/2
    V2=np.concatenate([Vn,ep,fc]);eo=nv;fo=nv+len(ue);e=inv.reshape(-1,4)
    F2=np.concatenate([np.stack([F[:,k],eo+e[:,k],fo+np.arange(len(F)),eo+e[:,(k-1)%4]],1) for k in range(4)])
    # UV は線形
    nu=len(UV);ufc=UV[UVi].mean(1);Eu=np.sort(np.stack([UVi,np.roll(UVi,-1,1)],-1).reshape(-1,2),1);uu,iu=np.unique(Eu,axis=0,return_inverse=True);iu=iu.ravel().reshape(-1,4)
    UV2=np.concatenate([UV,UV[uu].mean(1),ufc]);uo=nu;ufo=nu+len(uu)
    U2=np.concatenate([np.stack([UVi[:,k],uo+iu[:,k],ufo+np.arange(len(F)),uo+iu[:,(k-1)%4]],1) for k in range(4)])
    return V2,F2,U2,UV2
def tomesh(V,F,U,UV,mat):
    F=np.asarray(F);U=np.asarray(U);k,inv=np.unique(np.stack([F.ravel(),U.ravel()],1),axis=0,return_inverse=True);q=inv.reshape(-1,4)
    return Mesh(V[k[:,0]],np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]),UV[k[:,1]],mat)
V0,T,Fa,FTa,G=mh.make(mh.M)
S=1.095;TOP=1.803
def place(p):return p*S+np.array([0,TOP-.8925*S,-.052*S+.010])
J={}
def joint(n):
    if n not in J:J[n]=V0[np.unique(np.concatenate([Fa[k] for k in np.where(G=='joint-'+n)[0]]))].mean(0)
    return J[n]
def sub(mask,times,mat,V=None):
    V=V0 if V is None else V
    F=[Fa[i] for i in mask];U=[FTa[i] for i in mask]
    k,inv=np.unique(np.array(F),return_inverse=True);F=inv.reshape(-1,4);v=V[k];U=np.array(U)
    ku,iu=np.unique(U,return_inverse=True);U=iu.reshape(-1,4);uv=T[ku]
    for _ in range(times):v,F,U,uv=catmull(v,F,U,uv)
    return v,F,U,uv
cen=np.array([V0[f].mean(0) for f in Fa]);isb=G=='body'
def headraw(times=1):
    m=np.where(isb&(cen[:,1]>.585)&(np.abs(cen[:,0])<.15))[0]
    v,F,U,uv=sub(m,times,'skin');return place(v),F,U,uv
