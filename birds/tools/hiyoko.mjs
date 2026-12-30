// ひよこ：ぴよひつじパンダ（sorafjah/piyo-line）の js/chick.js の部品を使い、draw() と同じ組み立てで写しとる
import * as T from 'three';import path from 'node:path';import {Glb} from './glb.mjs';
import {ss,mix,mix3,trs,M,keys,frames,TAU,furTex,furBall,furMats,geo} from './lib.mjs';
const C=await import((process.env.PIYO||'/home/user/sorafjah/piyo-line')+'/js/chick.js'),HR=C.HR,LAY=10,g=new Glb('Hiyoko');g.tex(furTex(256,24));
const c1=new T.Color('#ffd23c'),c2=c1.clone().multiply(new T.Color(1,.91,.70)),A3=c=>[c.r,c.g,c.b];
// 色（chick.js の fluff と同じ式。まわりの明るいふちは 毛先の色で近づける）
const col=(base,head)=>(_,d)=>{const low=1-ss(-.75,.35,d.y+(head?(1-ss(.1,.95,d.z))*.35:0));let c=mix3(base.map((x,i)=>x*[1,.93,.72][i]),mix3(base,[1,.93,.62],.30),low);if(head){const k=Math.min(...[1,-1].map(s=>d.distanceTo(new T.Vector3(.8*s,-.22,.62).normalize())));c=mix3(c,[1,.47,.33],.5*(1-ss(.10,.30,k)))}return c};
const comb=new T.Vector3(0,-.34,-.12),mats=furMats(g,LAY,.84),plain=g.mat({name:'skin',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.75}}),eyeM=g.mat({name:'eye',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.35}});
const fur=(n,o)=>g.mesh(n,furBall({layers:LAY,seg:20,uv:2,comb,...o}).map((x,i)=>g.prim(x,mats[i])));
const body=fur('Body',{at:v=>new T.Vector3(v.x*.30,v.y*.288,v.z*.324),len:()=>.046,col:col(A3(c1))});
const head=fur('Head',{at:v=>new T.Vector3(v.x*HR,v.y*HR*.97,v.z*HR*.98),len:d=>.046*mix(.12,1,ss(.16,.42,Math.hypot(Math.abs(d.x)-.612,d.y-.07,d.z-.787)))*mix(.25,1,ss(.16,.5,Math.hypot(d.x,d.y+.09,d.z-1))),col:col(A3(c1),1)});
const wing=fur('Wing',{seg:12,uv:1,at:v=>{const k=.5-.5*v.z;return new T.Vector3(v.x*.062,v.y*.095*(1-.35*k),v.z*.15-.085)},len:()=>.022,col:col(A3(c2))});
// chick.js の draw() と同じ 組み立て
const P0={y:0,yaw:0,pitch:0,roll:0,tum:0,sq:0,hy:0,hp:0,ht:0,tuck:0,wing:0,leg:0,phase:0,eye:0,open:0,peck:0,bob:0,lie:0,keep:1,blink:0,x:0};
const NX=(x,y,z)=>M([0,0,0],[x,y,z]),mul=(...m)=>m.reduce((a,b)=>a.multiply(b),new T.Matrix4());
function pose(o={}){const p={...P0,...o},tk=p.tuck,m={};
  m.Hiyoko=M([p.x,p.y,0],[0,p.yaw,0],[1+p.sq*.55,1-p.sq,1+p.sq*.55]);
  m.Body=mul(M([0,.413-.12*tk-.11*p.lie+p.bob,0]),M([0,0,0],[p.tum,0,0]),NX(p.pitch,0,p.roll));
  m.Head=mul(M([0,.30-.11*tk-.10*p.peck,.095+.03*tk+.10*p.peck]),NX(p.hp+p.peck*.75,p.hy,p.ht));
  m.BeakLower=mul(M([0,-.022,.215]),M([0,0,0],[p.open*.75,0,0]));
  ['EyesOpen','EyesHappy','EyesSleep','EyesSpin'].forEach((k,i)=>{const s=p.eye===i?1:.001;m[k]=M([0,0,0],[0,0,0],[s,s,s]);if(i===0&&p.blink&&p.eye===0)m[k]=M([0,HR*.07*.88,0],[0,0,0],[1,.12,1])});
  for(let k=0;k<2;k++){const d=k?1:-1,S=k?'L':'R',ph=p.phase+(k?Math.PI:0),l=Math.max(.02,1-tk);m['Wing'+S]=mul(M([d*.300,.05,.08]),NX(-.32+p.wing*.35,d*.16,d*(p.wing*1.25+.10)));
    m['Leg'+S]=mul(M([d*.105,-.25,.01]),M([0,0,0],[-p.pitch*p.keep-Math.sin(ph)*p.leg,0,0]),M([0,Math.max(0,Math.cos(ph))*p.leg*.055+tk*.09,0],[0,0,0],[1,l,Math.max(.4,l)]))}
  return Object.fromEntries(Object.keys(m).map(k=>[k,trs(m[k])]))}
const R=pose(),G={},N=(k,p,mesh)=>G[k]=g.node(k,p,R[k],mesh!=null?{mesh}:{}),pm=(n,q,mt=plain)=>g.mesh(n,[g.prim(geo(q),mt)]);
N('Hiyoko',null);N('Body',G.Hiyoko,body);N('Head',G.Body,head);g.node('BeakUpper',G.Head,trs(M([0,-.018,.222])),{mesh:pm('BeakUpper',C.beak(false))});N('BeakLower',G.Head,pm('BeakLower',C.beak(true)));
N('EyesOpen',G.Head,pm('EyesOpen',C.eyesOpen(),eyeM));N('EyesHappy',G.Head,pm('EyesHappy',C.eyesArc(true),eyeM));N('EyesSleep',G.Head,pm('EyesSleep',C.eyesArc(false),eyeM));N('EyesSpin',G.Head,pm('EyesSpin',C.eyesSpin(),eyeM));
{const t=C.tuftG(),c=t.attributes.color;for(let i=0;i<c.count;i++)c.setXYZ(i,...A3(c1));g.node('Tuft',G.Head,trs(M()),{mesh:pm('Tuft',t)})}
const lg=pm('Leg',C.leg());for(const s of'LR'){N('Wing'+s,G.Body,wing);N('Leg'+s,G.Body,lg)}
const put=(n,fps,sec,fn)=>g.clip(n,fps,frames(sec,fps,t=>fn(t>=sec-1e-6?0:t)).map(o=>{const r=pose(o);return Object.fromEntries(Object.keys(r).map(k=>[G[k],r[k]]))}));
const sin=(t,n,L,p=0)=>Math.sin(t/L*TAU*n+p),near=(t,L)=>L.some(b=>Math.abs(t-b)<.06)?1:0,chirp=(t,b)=>t>b&&t<b+.34?Math.abs(Math.sin((t-b)/.34*TAU)):0;
put('Stand',24,6,t=>{const op=chirp(t,1.6)+chirp(t,4.3);return{hy:keys(t,[[0,0],[.5,0],[.85,.7],[2.1,.7],[2.5,-.1],[3,-.1],[3.35,-.75],[4.8,-.75],[5.2,0]]),ht:keys(t,[[0,0],[1,0],[1.3,.22],[2.1,.22],[2.5,0],[3.6,0],[3.9,-.25],[4.8,-.25],[5.2,0]]),hp:-.05-.16*op,open:op,sq:.012*sin(t,3,6),blink:near(t,[.7,2.3,3.2,5.4])}});
put('Walk',30,.8,t=>{const ph=t/.8*TAU;return{phase:ph,leg:.65,roll:Math.sin(ph)*.17,bob:Math.abs(Math.sin(ph))*.026,pitch:.075,hp:-.06,hy:-Math.sin(ph)*.08}});
put('Peck',30,2.4,t=>{const f=t%.6/.6,on=t<1.8,pk=on?keys(f,[[0,.1],[.18,1],[.30,.72],[.42,1],[.62,1],[.86,.1],[1,.1]]):keys(t,[[1.8,.1],[2,0],[2.25,0],[2.4,.1]]);return{peck:pk,pitch:.5*pk,hp:on?0:-.12*keys(t,[[1.8,0],[2,1],[2.25,1],[2.4,0]]),blink:near(t,[2.1])}});
put('Flap',30,1.2,t=>{const u=t%.6/.6,air=u>.2&&u<.85?Math.sin((u-.2)/.65*Math.PI):0,sq=keys(u,[[0,.0],[.14,.16],[.26,-.05],[.8,-.02],[.9,.17],[1,0]]);return{y:.42*air,sq,wing:.8+.6*Math.sin(t/1.2*TAU*7),hp:-.25,eye:1,leg:.25*Math.min(1,air*3),open:.6*air}});
put('Sleep',12,4,t=>({tuck:1,eye:2,hp:.32+.06*sin(t,1,4),ht:.16,sq:.05*sin(t,1,4)}));
put('Roll',30,2.4,t=>{const a=keys(t,[[0,0],[.25,0],[1.9,1],[2.4,1]]),k=keys(t,[[0,0],[.25,1],[1.8,1],[2.1,0]]);return{tuck:k,lie:.3*k,eye:t>.2&&t<1.95?3:0,keep:0,tum:a*TAU*2,sq:keys(t,[[0,0],[.15,.12],[.3,0],[1.95,0],[2.1,.12],[2.3,0]]),blink:near(t,[2.25])}});
put('Dizzy',24,3,t=>({eye:3,roll:sin(t,2,3)*.2,hy:sin(t,2,3,.6)*.3,ht:Math.cos(t/3*TAU*2)*.35,leg:.5,phase:t/3*TAU*4,wing:.35+.1*sin(t,8,3),x:.10*sin(t,1,3),yaw:.35*sin(t,1,3,1)}));
g.save(path.resolve(import.meta.dirname,'../hiyoko.glb'));
