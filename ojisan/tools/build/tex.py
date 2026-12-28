"""布と革のくり返し模様（法線）"""
import numpy as np, cv2
from lib import unit
from scipy.ndimage import gaussian_filter
def enc(h,k,q=88):
    sx=(np.roll(h,-1,1)-np.roll(h,1,1))/2*k;sy=(np.roll(h,-1,0)-np.roll(h,1,0))/2*k;n=unit(np.stack([-sx,sy,np.ones_like(h)],-1));return cv2.imencode('.webp',((n*.5+.5)*255).round().astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()
def wool(n=512,t=64):
    """斜めの綾織り。糸の太さむらつき"""
    r=np.random.default_rng(1);y,x=np.mgrid[0:n,0:n];c=n/t
    u=x/c;v=y/c;row=np.floor(v).astype(int)
    a=((u-row*.5)%2)-1;warp=np.maximum(np.cos(a*np.pi/2),0)**.6;weft=np.sqrt(np.maximum(np.cos((v%1-.5)*np.pi),0))
    slub=gaussian_filter(r.normal(size=(n,n)),(1.2,14),mode='wrap')+gaussian_filter(r.normal(size=(n,n)),(14,1.2),mode='wrap');slub/=slub.std()
    f=gaussian_filter(r.normal(size=(n,n)),.8,mode='wrap');f/=f.std()
    return enc(warp*weft*(1+.18*slub)+.10*f+.10*slub,1.5)
def weave(n=256,t=64):
    y,x=np.mgrid[0:n,0:n];c=n/t;u=x/c;v=y/c;p=(np.floor(u)+np.floor(v))%2;a=np.cos((u%1-.5)*np.pi);b=np.cos((v%1-.5)*np.pi);return enc(np.where(p==0,a**.5*(.6+.4*b),b**.5*(.6+.4*a)),.8)
def satin(n=256,t=64):
    y,x=np.mgrid[0:n,0:n];c=n/t;return enc(np.cos((x+y)/c*2*np.pi)*.5,.55)
def leather(n=512,k=900):
    r=np.random.default_rng(3);p=r.random((k,2))*n;from scipy.spatial import cKDTree
    q=np.concatenate([p+[a*n,b*n] for a in(-1,0,1) for b in(-1,0,1)]);y,x=np.mgrid[0:n,0:n];d,_=cKDTree(q).query(np.stack([x,y],-1).reshape(-1,2),2);e=(d[:,1]-d[:,0]).reshape(n,n);h=1-np.exp(-(e/4.5)**1.3);return enc(gaussian_filter(h,1,mode='wrap'),2.6)
