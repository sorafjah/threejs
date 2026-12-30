// 毛の層と、動きをまとめる道具
import * as T from 'three';
import {png} from './glb.mjs';
export const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
export const mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
export const trs=m=>{const t=new T.Vector3(),r=new T.Quaternion(),s=new T.Vector3();m.decompose(t,r,s);return{t:t.toArray(),r:r.toArray(),s:s.toArray()}};
export const M=(t=[0,0,0],e=[0,0,0],s=[1,1,1],o='YXZ')=>new T.Matrix4().compose(new T.Vector3(...t),new T.Quaternion().setFromEuler(new T.Euler(...e,o)),new T.Vector3(...s));
// くり返しの動き：[時間,値] を なめらかにつなぐ
export const keys=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<=k[i][0])return mix(k[i-1][1],k[i][1],ss(k[i-1][0],k[i][0],t));return k.at(-1)[1]};
export const frames=(sec,fps,fn)=>Array.from({length:Math.round(sec*fps)+1},(_,i)=>fn(i/fps));
let seed=7;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// 毛1本ずつの絵。透明度 = その場所に毛がある高さ。層ごとに 切る高さを変えると 先が細い毛になる
export function furTex(N=256,C=32){const d=new Uint8Array(N*N*4),q=Array.from({length:C*C},()=>({x:(rnd()-.5)*.5,y:(rnd()-.5)*.5,h:.35+.65*rnd(),c:rnd()})),P=N/C;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/P,v=(y+.5)/P;let a=0,c=.5;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=Math.floor(u)+i,Y=Math.floor(v)+j,s=q[((Y+C)%C)*C+(X+C)%C],r=Math.hypot(u-X-.5-s.x,v-Y-.5-s.y),k=Math.min(s.h,s.h*(1-r/.66)/.82);if(k>a){a=k;c=s.c}}
    const o=(y*N+x)*4,l=236+Math.round(19*c);d[o]=d[o+1]=d[o+2]=l;d[o+3]=Math.round(a*255)}return png(N,N,d)}
// 球を6面に分けて作る（どこも同じ細かさで毛がはえる）。at(向き)→位置, len(向き)→毛の長さ, col(位置,向き)→色, comb = 毛の流れ
export function furBall({at,len,col,comb,seg=22,uv=2,layers=10}){const P=[],N=[],U=[],C=[],I=[],D=[];const F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],V=T.Vector3;
  for(const f of F){const n=new V(...f),a=new V(f[1],f[2],f[0]),b=n.clone().cross(a),o=P.length;for(let j=0;j<=seg;j++)for(let i=0;i<=seg;i++){const s=i/seg*2-1,t=j/seg*2-1,d=n.clone().addScaledVector(a,Math.tan(s*Math.PI/4)).addScaledVector(b,Math.tan(t*Math.PI/4)).normalize();const p=at(d);
      const e1=a.clone().addScaledVector(d,-a.dot(d)).normalize(),e2=d.clone().cross(e1),h=.004,q=(k,l)=>at(d.clone().addScaledVector(e1,k).addScaledVector(e2,l).normalize());
      const nn=q(h,0).sub(q(-h,0)).cross(q(0,h).sub(q(0,-h))).normalize();P.push(p);N.push(nn);D.push(d);U.push((s+1)/2*uv,(t+1)/2*uv);C.push(...col(p,d))}
    for(let j=0;j<seg;j++)for(let i=0;i<seg;i++){const k=o+j*(seg+1)+i;I.push(k,k+1,k+seg+2,k,k+seg+2,k+seg+1)}}
  const sh={n:new Float32Array(N.flatMap(v=>v.toArray())),uv:new Float32Array(U),c:new Float32Array(C),i:new Uint16Array(I)},out=[];
  for(let l=0;l<=layers;l++){const s=l/layers;out.push({s,p:new Float32Array(P.flatMap((p,i)=>{const n=N[i],c=comb.clone();c.addScaledVector(n,-c.dot(n)*.6);return p.clone().addScaledVector(n.clone().addScaledVector(c,s).normalize(),len(D[i])*s).toArray()})),...sh})}
  // 面の表うらを たしかめる
  const a=P[I[0]],b=P[I[1]],c=P[I[2]];if(b.clone().sub(a).cross(c.clone().sub(a)).dot(N[I[0]])<0)throw Error('うらがえし');return out}
export const furMats=(g,layers,ao)=>Array.from({length:layers+1},(_,l)=>{const s=l/layers,k=mix(ao,1,s);return g.mat({name:'fur'+l,pbrMetallicRoughness:{baseColorTexture:{index:0},baseColorFactor:[k,k,k,1],metallicFactor:0,roughnessFactor:1},...(l?{alphaMode:'MASK',alphaCutoff:Math.max(.06,s*.97)}:{})})});
export function geo(g){g=g.clone();const n=g.attributes.position.count;return{p:new Float32Array(g.attributes.position.array),n:new Float32Array(g.attributes.normal.array),c:new Float32Array(g.attributes.color.array),i:new Uint16Array(g.index?g.index.array:Array.from({length:n},(_,i)=>i))}}
export function paint(g,hex){const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
export function join(gs){const o={p:[],n:[],c:[],i:[]};for(const x of gs){const k=o.p.length/3;o.p.push(...x.p);o.n.push(...x.n);o.c.push(...x.c);for(const i of x.i)o.i.push(i+k)}return{p:new Float32Array(o.p),n:new Float32Array(o.n),c:new Float32Array(o.c),i:new Uint16Array(o.i)}}
