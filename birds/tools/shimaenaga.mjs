// シマエナガ：トリさん日和（sorafjah/kotori2）の js/bird.js を そのまま動かして、形・羽・動きを写しとる
import * as T from 'three';import path from 'node:path';import {Glb} from './glb.mjs';
import {ss,mix,mix3,trs,M,keys,frames,TAU,furTex,furBall,furMats,geo,paint,join} from './lib.mjs';
const SRC=process.env.KOTORI||'/home/user/sorafjah/kotori2';const {Bird}=await import(SRC+'/js/bird.js');
const D=Math.PI/180,bird=new Bird(new T.Scene(),1),a=bird.a,LAY=10,g=new Glb('Shimaenaga');g.tex(furTex());
const W=[.80,.785,.765],K=[.055,.045,.045],PK=[.50,.29,.25],s2=(p,q,x)=>p<q?ss(p,q,x):1-ss(q,p,x);
// もよう（bird.js の coat と同じ式）
const coat=p=>{const x=Math.abs(p.x),back=ss(.06,.24,p.y-.02+p.z*.06),st=s2(.145,.075,x+(p.z>.12?(p.z-.12)*.35:0))*back*s2(.42,.24,p.z),sc=ss(.10,.18,x)*s2(.40,.29,x)*ss(.10,.2,p.y)*ss(-.42,-.2,p.z)*s2(.30,.12,p.z);
  let c=mix3(W,PK,sc*.72);c=mix3(c,K,st);c=mix3(c,K,s2(-.30,-.5,p.z)*ss(0,.12,p.y)*.9);return mix3(c,PK.map(v=>v*1.25),s2(-.28,-.5,p.z)*s2(.02,-.12,p.y)*.35)};
const mats=furMats(g,LAY,.66),comb=new T.Vector3(0,-.28,-.75);
const body=furBall({layers:LAY,seg:24,comb,at:v=>{const k=v.z<-.2?mix(1,.52,ss(.2,1,-v.z)):1;return new T.Vector3(v.x*.385*k,v.y*.36*k,v.z*.48)},len:v=>.10*(v.z<-.75?.7:v.y<-.2?1.15:1),col:coat});
const head=furBall({layers:LAY,seg:24,comb,at:v=>new T.Vector3(v.x*.335,v.y*.31,v.z*.30),len:v=>{const e=Math.min(1,Math.hypot(Math.abs(v.x)-.60,v.y-.12,v.z-.78)/.55),b=Math.min(1,Math.hypot(v.x,v.y+.05,v.z-1)/.5);return .085*(.22+.78*Math.min(e,b))},col:()=>W.map(x=>x*1.02)});
const plain=g.mat({name:'feather',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.8}}),shiny=g.mat({name:'eye',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.3}});
const fm=(n,L)=>g.mesh(n,L.map((x,i)=>g.prim(x,mats[i])));
// ---- 立っている形 と 動き
const S0=()=>({x:0,y:0,z:0,yaw:0,pitch:0,v:13,bank:0,bankV:0,pitchV:0,om:0,flap:0,phase:0,load:1,tuck:0,thrust:0,down:0,skim:0});
// たたんだ羽：体の横の丸みにそって、前から後ろへ 屋根がわらのように重ねる（ゲームには とまる姿がないので ここで作る）
const surf=(y,z)=>{const k=z<-.1?mix(1,.60,ss(.1,.60,-z)):1;return .432*k*Math.sqrt(Math.max(.03,1-(y/(.44*k))**2-(z/.66)**2))};
const LAYOUT={ // [前後 はじめ,おわり], [高さ はじめ,おわり], [上下の傾き はじめ,おわり], 浮かせる量, しなり
  p:[[-.02,-.10],[-.085,-.03],[7,11],.010,-.42],s:[[.04,-.06],[-.075,.055],[5,3],.022,-.42],t:[[0,-.02],[.06,.13],[1,-3],.026,-.42],pc:[[.12,.06],[-.09,-.05],[3,6],.026,-.3],sc:[[.14,.07],[-.075,.07],[3,1],.032,-.3],
  lc:[[.17,.20],[.115,-.085],[-2,2],.040,-.3],m:[[.20,.215],[.09,-.05],[0,0],.044,-.3],sh:[[.17,.08],[.17,.13],[-4,-7],.044,-.3]};
const foldOf=F=>{const[z,y,g0,h,b]=LAYOUT[F.k],t=F.t,y0=mix(...y,t),z0=mix(...z,t),an=mix(...g0,t)*D,L=F.L,lift=h+.0012*F.i%.0012+t*.004;const at=(y,z)=>new T.Vector3(surf(y,z),y,z),nr=(y,z)=>{const e=.01,p=at(y,z);return at(y+e,z).sub(p).cross(at(y,z+e).sub(p)).normalize().multiplyScalar(1)};
  const o=at(y0,z0),n0=nr(y0,z0);if(n0.x<0)n0.negate();o.addScaledVector(n0,lift);let e=new T.Vector3(0,y0+Math.sin(an)*L,z0-Math.cos(an)*L);e.x=Math.max(.05,surf(e.y*.8,Math.max(-.62,e.z)))+lift*.7;
  const ym=(y0+e.y)/2,zm=(z0+e.z)/2,n=nr(ym,zm);if(n.x<0)n.negate();const d=e.sub(o).addScaledVector(n,-b*L/2).normalize();n.addScaledVector(d,-n.dot(d)).normalize();if(F.s<0){o.x*=-1;d.x*=-1;n.x*=-1}const w=d.clone().cross(n);
  return[trs(new T.Matrix4().makeBasis(d,n,w).setPosition(o).scale(new T.Vector3(1,1,.85))),Math.atan(b/1.4)]};
const mixT=(A,B,k)=>({t:mix3(A.t,B.t,k),r:new T.Quaternion(...A.r).slerp(new T.Quaternion(...B.r),k).toArray(),s:mix3(A.s,B.s,k)});
const PIT=.42;   // 立つときの 体のおこし
const G={};       // 部品 → 節の番号
function pose(s,o){ // いまの bird から 全部の部品の 置きかたを読む
  bird.pose(s);if(o.eye!=null)bird.eyes.forEach(e=>e.scale.set(1,o.eye,1));bird.g.updateMatrixWorld(true);const m={};
  const B=bird.g.matrix.clone().multiply(new T.Matrix4().makeRotationFromEuler(bird.b.rotation));if(o.y)B.elements[13]+=o.y;m.Body=B;if(o.puff)m.Body=B.clone().multiply(new T.Matrix4().makeScale(o.puff,o.puff,o.puff));
  bird.head.updateMatrix();m.Head=bird.head.matrix.clone();if(o.head)m.Head.premultiply(M(o.head));
  bird.eyes.forEach((e,i)=>{e.updateMatrix();const shut=o.shut?1:.001,k='LR'[i],sg=i?-1:1;m['Eye'+k]=o.shut?e.matrix.clone().scale(new T.Vector3(.001,.001,.001)):e.matrix.clone();m['Lid'+k]=M([sg*.205,.085,.352],[-.05,sg*.52,0],[shut,shut,shut])});
  bird.feet.forEach((f,i)=>{const k='Foot'+'LR'[i];f.updateMatrix();m[k]=f.matrix.clone();if(o.foot!=null){const w=M([(i?-1:1)*.105,.155*1.35+Math.max(0,o.foot),.02+(o.footZ||0)],[o.footR||0,(i?-1:1)*.12,0],[1.15,1.35,1.15]);m[k]=m.Body.clone().invert().multiply(w)}});
  for(const F of bird.F){const i=F.i,p=new T.Vector3().fromArray(bird.O.array,i*3),d=new T.Vector3().fromArray(bird.Dd.array,i*3),w=new T.Vector3().fromArray(bird.S.array,i*3),L=d.length(),Wd=w.length();if(!(F.L0))F.L0=L;d.normalize();w.normalize();const n=w.clone().cross(d).normalize();w.copy(d).cross(n);
    m['f'+i]=new T.Matrix4().makeBasis(d,n,w).setPosition(p).scale(new T.Vector3(1,1,Wd/F.W));let tb=Math.atan(bird.K.array[i*4]/1.4);if(F.s&&o.fold){const[Z,q]=F.fo??=foldOf(F),r=mixT(trs(m['f'+i]),Z,o.fold);m['f'+i].compose(new T.Vector3(...r.t),new T.Quaternion(...r.r),new T.Vector3(...r.s));tb=mix(tb,q,o.fold)}m['t'+i]=M([.3*L,0,0],[0,0,tb])}
  const r={};for(const k in m)r[k]=trs(m[k]);return r}
const BY=.60;     // 立つときの 体の高さ
function stand(o={}){ // 羽をたたんだ姿勢。sim は使わず 値を直接きめる
  Object.assign(a,{spread:0,up:0,el:-28*D,twist:-10*D,bendL:.12,bendR:.12,rollD:0,side:0,tailF:.02,tailP:.10,tailR:0,tailB:.02,bob:0,aoa:0,foot:1,puff:1,shake:0,bl:0,vp:PIT,hy:0,hp:-.7*PIT,hr:0},o.a);
  if(o.hp)a.hp+=o.hp;return pose(Object.assign(S0(),{pitch:PIT,bank:0}),{y:BY,foot:0,eye:1,fold:1,...o.o})}
const REST=stand();
// 節
G.Body=g.node('Body',null,REST.Body,{mesh:fm('Body',body)});G.Head=g.node('Head',G.Body,REST.Head);g.node('HeadFur',G.Head,trs(M([0,.03,.09])),{mesh:fm('Head',head)});
const bk=new T.ConeGeometry(.034,.082,14);bk.rotateX(Math.PI/2);bk.scale(1,1.15,1);g.node('Beak',G.Head,trs(M()),{mesh:g.mesh('Beak',[g.prim(join([1,-1].map(s=>geo(paint(bk.clone().translate(0,.012+s*.008,.425),'#2a2422')))),shiny)])});
{const e=join([geo(paint(new T.SphereGeometry(.041,20,14),'#0c0908'))]);for(const[i,k]of['EyeL','EyeR'].entries()){const s=i?-1:1,h=[geo(paint(new T.SphereGeometry(.0105,10,8).translate(s*.012+.006,.019,.031),'#ffffff')),geo(paint(new T.SphereGeometry(.005,8,6).translate(s*.012-.012,-.012,.0365),'#b9b2ae'))];G[k]=g.node(k,G.Head,REST[k],{mesh:g.mesh(k,[g.prim(join([e,...h]),shiny)])})}}
{const t=paint(new T.TorusGeometry(.036,.0085,8,16,Math.PI).rotateZ(Math.PI).translate(0,.012,0),'#1a1312'),m=g.mesh('Lid',[g.prim(geo(t),shiny)]);for(const k of['LidL','LidR'])G[k]=g.node(k,G.Head,REST[k],{mesh:m})}
{const c='#3a2f2c',q=[geo(paint(new T.CylinderGeometry(.013,.011,.16,8).translate(0,-.08,0),c))];for(const r of[-.45,0,.45,Math.PI]){const t=new T.CylinderGeometry(.011,.006,r>1?.055:.085,7).translate(0,r>1?-.027:-.042,0).rotateX(-1.45).rotateY(r).translate(0,-.150,0);q.push(geo(paint(t,c)))}const m=g.mesh('Foot',[g.prim(join(q),plain)]);for(const k of['FootL','FootR'])G[k]=g.node(k,G.Body,REST[k],{mesh:m})}
// 羽：1まいに 骨2本（つけ根と 先）
const wing=['WingL','WingR','Tail'];const joints=[],ibm=[],X={p:[],n:[],c:[],j:[],w:[],i:[]},mat4=r=>new T.Matrix4().compose(new T.Vector3(...r.t),new T.Quaternion(...r.r),new T.Vector3(...r.s)),B0=mat4(REST.Body);
const cnt={};for(const F of bird.F){const nm=(F.s>0?'WingL':F.s<0?'WingR':'Tail')+'_'+F.k,q=cnt[nm]=(cnt[nm]||0)+1,b=mat4(REST['f'+F.i]),t=mat4(REST['t'+F.i]),jb=joints.length;
  G['f'+F.i]=g.node(nm+q,G.Body,REST['f'+F.i]);G['t'+F.i]=g.node(nm+q+'_tip',G['f'+F.i],REST['t'+F.i]);joints.push(G['f'+F.i],G['t'+F.i]);
  const wb=B0.clone().multiply(b),wt=wb.clone().multiply(t),t0=M([.3*F.L0,0,0]);ibm.push(...wb.clone().invert().elements,...wt.clone().invert().elements);
  const col=new T.Color(F.c),c0=[col.r,col.g,col.b],sd=F.s||(F.t<0?-1:1),LN=8,CR=[-1,-.5,0,.5,1];
  for(const un of[0,1]){const o=X.p.length/3;for(let i=0;i<=LN;i++){const u=i/LN,wd=Math.min(1,.42+u*3)*(u>.74?Math.sqrt(Math.max(0,1-((u-.74)/.26)**2)):1);for(const s of CR){
        const v=new T.Vector3(u*F.L0,.055*(1-u*.6)*(1-Math.abs(s))*F.L0*.35,s*wd*.5*F.W),n=new T.Vector3(0,1,s*.35).normalize();if(un)n.negate();const k=ss(.1,.5,u);
        const A=wb.clone(),Q=wt.clone();const p=v.clone().applyMatrix4(A).multiplyScalar(1-k).add(v.clone().applyMatrix4(t0.clone().invert()).applyMatrix4(Q).multiplyScalar(k));n.transformDirection(k>.5?Q:A);
        let c=c0,e=s*sd;c=mix3(c,[.80,.77,.74],ss(.45,.8,e)*F.e);c=mix3(c,c.map(x=>x*.55),s==0?.5:0);c=mix3(c,c0.map(x=>x*1.25+.02),ss(.8,1,u)*.5);if(un)c=mix3(c,[.42,.39,.39],.5).map(x=>x*mix(.72,1,ss(.3,1,Math.abs(s))));
        X.p.push(...p);X.n.push(...n);X.c.push(...c.map(x=>Math.min(1,x)));X.j.push(jb,jb+1,0,0);X.w.push(1-k,k,0,0)}}
    for(let i=0;i<LN;i++)for(let j=0;j<4;j++){const k=o+i*5+j,q=[k,k+1,k+5,k+1,k+6,k+5];X.i.push(...(un?[q[0],q[2],q[1],q[3],q[5],q[4]]:q))}}}
{ // 三角の向きを 法線にそろえる
  const v=i=>new T.Vector3().fromArray(X.p,i*3);let bad=0,all=0;for(let i=0;i<X.i.length;i+=3){const[A,B,C]=X.i.slice(i,i+3),n=v(B).sub(v(A)).cross(v(C).sub(v(A)));if(n.length()<1e-9)continue;all++;if(n.dot(new T.Vector3().fromArray(X.n,A*3))<0)bad++}if(bad>all/2){for(let i=0;i<X.i.length;i+=3){const k=X.i[i+1];X.i[i+1]=X.i[i+2];X.i[i+2]=k}}console.log('羽の面',all,'うらがえし',Math.min(bad,all-bad))}
const sk={p:new Float32Array(X.p),n:new Float32Array(X.n),c:new Float32Array(X.c),j:new Uint16Array(X.j),w:new Float32Array(X.w),i:new Uint16Array(X.i)};
g.j.skins=[{name:'Feathers',inverseBindMatrices:g.acc(new Float32Array(ibm),16),joints,skeleton:G.Body}];g.node('Feathers',null,null,{mesh:g.mesh('Feathers',[g.prim(sk,plain)]),skin:0});
const put=(n,fps,L)=>g.clip(n,fps,L.map(r=>Object.fromEntries(Object.keys(r).map(k=>[G[k],r[k]]))));
const blink=(t,L)=>{let e=1;for(const b of L){const d=Math.abs(t-b);if(d<.09)e=Math.min(e,Math.max(.08,d/.09))}return e};
// きょろきょろ
put('Stand',24,frames(6,24,t=>{const hy=keys(t,[[0,0],[.5,0],[.72,.75],[1.7,.75],[1.95,-.15],[2.5,-.15],[2.72,-.8],[3.7,-.8],[3.95,.1],[4.4,.1],[5.6,0]]),hr=keys(t,[[0,0],[1.1,0],[1.3,.3],[1.7,.3],[1.95,0],[4.1,0],[4.35,-.42],[5.2,-.42],[5.45,0]]);const br=Math.sin(t/6*TAU*3);
  return stand({a:{hy,hr,tailP:.10+.05*Math.sin(t/6*TAU*2)+.10*keys(t,[[0,0],[1.7,0],[1.85,1],[2.1,0],[3.7,0],[3.85,1],[4.1,0]]),vp:PIT+.012*br},o:{puff:1+.008*br,eye:blink(t,[.6,1.85,2.62,4.9,5.1])}})}));
// ぴょんぴょん
put('Hop',30,frames(1.2,30,t=>{const u=(t%.6)/.6,air=u>.22&&u<.82?Math.sin((u-.22)/.6*Math.PI):0,sq=keys(u,[[0,0],[.16,1],[.26,0],[.8,0],[.9,.8],[1,0]]);return stand({a:{vp:PIT-.10*sq+.12*air,hy:.3*Math.sin(t/1.2*TAU),spread:.10*air,el:(-28+10*air)*D,tailP:.10-.22*air+.12*sq},hp:-.08*air,o:{y:BY-.07*sq+.24*air,foot:.24*air,footZ:-.03*air,footR:.5*air,fold:1-.3*air}})}));
// ぶるぶる（毛をふくらませて）
put('Shake',30,frames(2.4,30,t=>{const e=keys(t,[[0,0],[.45,.0],[.65,1],[1.35,1],[1.7,0],[2.4,0]]),f=keys(t,[[0,0],[.45,1],[1.4,1],[1.9,0]]),w=Math.sin(t*TAU*7.5);return stand({a:{shake:e*w,spread:.12*f,el:(-28+9*f+5*e*w)*D,hy:.2*e*Math.sin(t*TAU*7.5+1),tailF:.02+.5*f,tailR:.25*e*w},o:{puff:1+.07*f,shut:t>.6&&t<1.5,fold:1-.35*f}})}));
// おひるね（まんまるに ふくらんで、頭をうずめる）
put('Sleep',12,frames(4,12,t=>{const b=Math.sin(t/4*TAU);return stand({a:{vp:PIT-.16+.02*b,hr:.10,hy:.12,tailP:.02},hp:-.34+.05*b,o:{y:BY-.085,puff:1.07+.018*b,head:[0,-.045,-.05],shut:1}})}));
// ---- 飛ぶ：ゲームの動きの計算を回して、くり返しが落ち着いてから写す
function fly(name,sec,fps,fn,warm=4){Object.assign(a,{shake:0,hy:0,hp:0,hr:0});for(const k in a)if(k.endsWith('V'))a[k]=0;a.vp=undefined;const st=1/120,run=t=>{bird.gest={k:null,t:1e9,u:0};a.blinkT=1e9;a.bl=0;const q=fn(((t%sec)+sec)%sec);bird.sim(st,Object.assign(S0(),q));return q};
  let q;for(let i=0;i<sec*warm*120;i++)q=run(i*st);const L=[],n=Math.round(sec*fps);for(let f=0;f<=n;f++){q=fn((f/fps)%sec);L.push(pose(Object.assign(S0(),q),{eye:q.eye??1}));const N=Math.round(120/fps);for(let i=0;i<N;i++)run(f/fps+i*st)}
  const A=L[0].f3?.t,B=L[n].f3?.t;console.log(name,'つなぎめ',Math.hypot(...A.map((x,i)=>x-B[i])).toFixed(4));L[n]=L[0];put(name,fps,L)}
const FH=1.05;
fly('Fly',.4,30,t=>{const ph=t/.4;return{y:FH,flap:1,phase:ph,down:ph<.46?Math.sin(ph/.46*Math.PI):0,pitch:.10,v:13}},20);
const LG=4;fly('Glide',LG,15,t=>{const w=TAU/LG,b=.34*Math.sin(w*t);return{y:FH+.10*Math.sin(w*t*2),yaw:-.30*Math.sin(w*t-1.57),bank:b,bankV:.34*w*Math.cos(w*t),om:.35*Math.tan(b),pitch:.04+.05*Math.cos(w*t*2),load:1+.12*Math.sin(w*t*2),v:14,eye:blink(t,[1.1,3.0])}});
const LS=3.6;fly('Swoop',LS,15,t=>{const P=x=>keys(((x%LS)+LS)%LS,[[0,.05],[.7,-.95],[1.5,-.95],[2.35,.55],[2.8,.5],[LS,.05]]),pv=(P(t+.02)-P(t-.02))/.04;return{y:FH+keys(t,[[0,.35],[.5,.35],[1.75,-.35],[2.8,.45],[LS,.35]]),pitch:P(t),pitchV:pv,tuck:keys(t,[[0,0],[.35,0],[.85,1],[1.4,1],[1.8,0]]),load:1+keys(t,[[0,0],[.3,-.6],[1,-.2],[1.5,0],[1.9,2.1],[2.4,1],[2.9,-.3],[LS,0]]),v:keys(t,[[0,12],[.6,14],[1.6,26],[2.6,17],[LS,12]])}});
g.save(path.resolve(import.meta.dirname,'../shimaenaga.glb'));
