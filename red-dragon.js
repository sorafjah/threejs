/* ドラゴン（ローポリ・骨入り）（Three.js グローバル THREE 用。r128 で確認）  2026-12-22
   Models.redDragon() で THREE.Group を返す。頭が +z、足もとが y=0、全長 約10、翼をひろげた幅 約12。
   約6,700ポリゴン。手や口の位置は d.userData.rig.bones / d.userData.rig.mouth
   使い方：
     const d = Models.redDragon(); scene.add(d);
     毎フレーム d.userData.update(経過秒);
     d.userData.setMode('fly');      // 'stand' たつ／'walk' あるく（その場で足ぶみ）／'fly' とぶ
     d.userData.breath();            // ほのおを1回はく。はいている間 d.userData.breathing が true
     d.userData.setPalette('blue');  // 'red' 'blue' 'green' 'black'
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
const PALETTES = {
  red:    { name:'あか',   main:'#c4291f', dark:'#6d1220', belly:'#f0b765', belly2:'#d9934a', memb:'#f08a3c', memb2:'#c94a28', horn:'#f3e3c3', spike:'#3d1420', eye:'#ffe14a', fire:['#fff3b0','#ff9a1f','#d8260f'] },
  blue:   { name:'あお',   main:'#2f86c9', dark:'#173f7d', belly:'#e4f4f7', belly2:'#b4dcea', memb:'#8fdcf0', memb2:'#4aa3da', horn:'#f4fbff', spike:'#d5f3ff', eye:'#fff27a', fire:['#ffffff','#9be8ff','#3a8be0'] },
  green:  { name:'みどり', main:'#3f8f3e', dark:'#1d5136', belly:'#eadf9a', belly2:'#c9bd6c', memb:'#c3cf4e', memb2:'#7fa13a', horn:'#e9dcc0', spike:'#7a4a26', eye:'#ff9d2e', fire:['#fbffc0','#b7ee3c','#3f9a2a'] },
  black:  { name:'くろ',   main:'#3b3550', dark:'#1d1a2b', belly:'#8d7fa8', belly2:'#6d6088', memb:'#8c3fb5', memb2:'#5a2684', horn:'#cfc6dc', spike:'#a566d6', eye:'#ff4f6d', fire:['#ffe9ff','#d873ff','#6a1fb0'] },
};
const KEYS = ['main','dark','belly','belly2','memb','memb2','horn','spike','eye','ink','tooth','mouth','claw'];
const FIXED = { ink:'#140d12', tooth:'#fffaf0', mouth:'#7d1f2e', claw:'#2b2227' };

function createDragon(THREE, palette = 'red') {
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  let seed = 7; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
  const lerp = (a,b,t) => a+(b-a)*t;

  // ---- 骨 ----
  const bones = [], B = {}, at = {};
  const bone = (name,p,parent) => { const b = new THREE.Bone(); b.name = name; at[name] = p.clone();
    b.position.copy(p); if (parent) { b.position.sub(at[parent]); B[parent].add(b); } B[name] = b; bones.push(b); };
  const C = [[0,.62,-6.6],[0,.5,-5.6],[0,.56,-4.6],[0,.82,-3.6],[0,1.2,-2.6],[0,1.58,-1.65],[0,1.8,-.7],[0,1.86,.2],[0,2.08,1.0],[0,2.66,1.62],[0,3.4,1.9],[0,4.1,2.08],[0,4.62,2.5]].map(a=>V(...a));
  const R = [.03,.09,.16,.25,.36,.5,.66,.72,.84,.56,.4,.33,.31];
  bone('hips',C[6]); bone('spine',C[7],'hips'); bone('chest',C[8],'spine');
  bone('neck1',C[9],'chest'); bone('neck2',C[10],'neck1'); bone('neck3',C[11],'neck2'); bone('head',C[12],'neck3');
  const HS = 1.3, H = (x,y,z) => V(x*HS,y*HS,z*HS).add(C[12]);
  bone('jaw',H(0,-.1,.02),'head');
  ['hips','tail1','tail2','tail3','tail4','tail5'].forEach((n,i,a)=>{ if(i) bone(n,C[6-i],a[i-1]); });
  const W = { sh:[.42,2.5,.75], el:[1.65,3.25,.1], wr:[3.05,3.75,.95] };
  const FT = [[6.3,3.75,-.1],[5.55,3.2,-2.3],[3.95,2.85,-3.5],[2.35,2.6,-3.35]];
  const LEG = {
    h:[[.5,1.6,-.75],[.86,1.02,-.2],[.88,.5,-.95],[.88,.13,-.68]],
    f:[[.56,1.75,1.05],[.86,1.02,.72],[.86,.3,1.12],[.86,.12,1.24]] };
  for (const [s,k] of [['R',1],['L',-1]]) {
    const m = a => V(a[0]*k,a[1],a[2]);
    bone('arm'+s,m(W.sh),'chest'); bone('fore'+s,m(W.el),'arm'+s); bone('hand'+s,m(W.wr),'fore'+s);
    FT.forEach((t,i)=>{ bone(`f${i}a${s}`,m(W.wr),'hand'+s); bone(`f${i}b${s}`,m(fingerPt(i,.5)),`f${i}a${s}`); });
    for (const [l,par] of [['h','hips'],['f','chest']]) { const L = LEG[l];
      bone(l+'Up'+s,m(L[0]),par); bone(l+'Lo'+s,m(L[1]),l+'Up'+s); bone(l+'Ft'+s,m(L[2]),l+'Lo'+s); }
  }
  function fingerPt(i,u) { const a=W.wr,b=FT[i],bow=[.42,.3,.24,.2][i]*Math.sin(Math.PI*u);
    return [lerp(a[0],b[0],u)+bow*(i<2?.2:.5), lerp(a[1],b[1],u)+bow, lerp(a[2],b[2],u)+(i==0?bow*.6:0)]; }

  // ---- 面 ----
  const idx = {}; bones.forEach((b,i)=>idx[b.name]=i);
  const mk = () => ({p:[],c:[],j:[],si:[],sw:[]});
  const body = mk(), memb = mk(), glow = mk();
  const vtx = (p,w) => ({p, w: typeof w==='string' ? [[w,1]] : w});
  const mixW = (a,b,t) => { const o={}; for(const [n,v] of a) o[n]=(o[n]||0)+v*(1-t); for(const [n,v] of b) o[n]=(o[n]||0)+v*t;
    const l=Object.entries(o).filter(e=>e[1]>.001).sort((x,y)=>y[1]-x[1]).slice(0,4); const s=l.reduce((q,e)=>q+e[1],0); return l.map(e=>[e[0],e[1]/s]); };
  const tri = (o,a,b,c,col,out,jit=.1) => {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)); if (n.lengthSq()<1e-12) return;
    if (out && n.dot(a.p.clone().add(b.p).add(c.p).multiplyScalar(1/3).sub(out))<0) [b,c]=[c,b];
    const j = 1+(rnd()-.5)*2*jit;
    for (const v of [a,b,c]) { o.p.push(v.p.x,v.p.y,v.p.z); o.c.push(KEYS.indexOf(col)); o.j.push(j);
      for (let i=0;i<4;i++) { o.si.push(v.w[i]?idx[v.w[i][0]]:0); o.sw.push(v.w[i]?v.w[i][1]:0); } }
  };
  const loft = (o,rings,col,jit) => {   // rings: {c, pts, w}
    const cf = typeof col==='function' ? col : ()=>col;
    for (let i=0;i<rings.length-1;i++) { const a=rings[i],b=rings[i+1],n=a.pts.length,mid=a.c.clone().lerp(b.c,.5);
      for (let j=0;j<n;j++) { const k=(j+1)%n,A=vtx(a.pts[j],a.w),A2=vtx(a.pts[k],a.w),D=vtx(b.pts[j],b.w),D2=vtx(b.pts[k],b.w),q=cf(i,j,n);
        if ((i+j)%2) { tri(o,A,A2,D,q,mid,jit); tri(o,A2,D2,D,q,mid,jit); } else { tri(o,A,A2,D2,q,mid,jit); tri(o,A,D2,D,q,mid,jit); } } }
    for (const [r,nb,i] of [[rings[0],rings[1],0],[rings.at(-1),rings.at(-2),rings.length-2]])
      for (let j=0;j<r.pts.length;j++) tri(o,vtx(r.c,r.w),vtx(r.pts[j],r.w),vtx(r.pts[(j+1)%r.pts.length],r.w),cf(i,j,r.pts.length),nb.c,jit);
  };
  // 点の列に沿った管。r は数値か [横,縦]
  const tube = (o,pts,rs,ws,col,n=6,ref=V(1,0,0),jit) => loft(o,pts.map((p,i)=>{
    const T = pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(i-1,0)]).normalize();
    const X = ref.clone().addScaledVector(T,-ref.dot(T)).normalize(), Y = T.clone().cross(X);
    const [rx,ry] = Array.isArray(rs[i])?rs[i]:[rs[i],rs[i]];
    return {c:p,w:Array.isArray(ws)?ws[i]:[[ws,1]],pts:Array.from({length:n},(_,j)=>{const a=(j+.5)/n*Math.PI*2;return p.clone().addScaledVector(X,Math.cos(a)*rx).addScaledVector(Y,Math.sin(a)*ry);})};
  }),col,jit);
  const spike = (o,base,tip,r,w,col,n=4,ref=V(1,0,0),flat=1) => { const d=tip.clone().sub(base);
    tube(o,[base,base.clone().addScaledVector(d,.55),tip],[[r*flat,r],[r*.55*flat,r*.55],.004],w,col,n,ref); };

  // 胴体・首・しっぽ
  const curve = new THREE.CatmullRomCurve3(C,false,'centripetal'), N = C.length-1;
  const own = ['tail5','tail4','tail3','tail2','tail1','hips','hips','spine','chest','neck1','neck2','neck3','head'];
  const spineW = s => { const k=Math.min(Math.floor(s),N-1),f=s-k;
    return f<.5 ? mixW([[own[k],1]],[[own[Math.max(k-1,0)],1]],.5-f) : mixW([[own[k],1]],[[own[Math.min(k+1,N)],1]],f-.5); };
  const rAt = s => { const k=Math.min(Math.floor(s),N-1),f=s-k,g=i=>R[Math.max(0,Math.min(N,i))];
    return .5*((2*g(k))+(-g(k-1)+g(k+1))*f+(2*g(k-1)-5*g(k)+4*g(k+1)-g(k+2))*f*f+(-g(k-1)+3*g(k)-3*g(k+1)+g(k+2))*f*f*f); };
  const frame = s => { const T=curve.getTangent(s/N); return {p:curve.getPoint(s/N),T,U:V(0,T.z,-T.y).normalize()}; };
  const SR = 40, SIDES = 12, rings=[];
  for (let i=0;i<=SR;i++) { const s=i/SR*N,{p,U}=frame(s),r=rAt(s),w=spineW(s),deep=s>6.4&&s<9?1.12:1, step=i%2?1:.955;
    rings.push({c:p,w,pts:Array.from({length:SIDES},(_,j)=>{const a=(j+.5)/SIDES*Math.PI*2,sn=Math.sin(a),b=sn<-.6?step:1;
      return p.clone().add(V(Math.cos(a)*r*.92*b,0,0)).addScaledVector(U,sn*r*deep*b*(sn>.9?1.08:1));})}); }
  loft(body,rings,(i,j)=>{ const a=Math.sin((j+1)/SIDES*Math.PI*2); return a<-.6?(i%2?'belly':'belly2'):a>.6?'dark':'main'; },.11);

  // 背びれ
  for (let s=.9;s<11.9;s+=(s<5?.42:.46)) { const {p,T,U}=frame(s),r=rAt(s),h=.13+.36*Math.sin(Math.PI*Math.min(1,s/11.5))**1.2;
    const b=p.clone().addScaledVector(U,r*.98), q=b.clone().addScaledVector(U,h).addScaledVector(T,-h*.75);
    tube(body,[b.clone().addScaledVector(U,-.1),b.clone().lerp(q,.5).addScaledVector(T,.04),q],[[.055,h*.52],[.035,h*.3],.004],[spineW(s),spineW(s),spineW(s)],'spike',4); }
  // しっぽの先のやいば
  { const t=C[0],z=(x,y,zz)=>vtx(V(x,t.y+y,t.z+zz),'tail5'),mid=V(0,t.y,t.z);
    const o=[[0,0,.28],[.44,0,-.02],[.2,0,-.3],[0,.02,-1.05],[-.2,0,-.3],[-.44,0,-.02]];
    for (const y of [.09,-.09]) for (let i=0;i<6;i++) tri(body,z(0,y,-.15),z(...o[i]),z(...o[(i+1)%6]),i%2?'spike':'dark',mid); }

  // 頭（上あご）
  const sec = (z,w,top,bot,ch=.6) => ({c:H(0,(top+bot)/2,z),w:[['head',1]],pts:[[w*ch*.55,top],[w*.92,lerp(top,bot,.32)],[w,lerp(top,bot,.68)],[w*.72,bot],[-w*.72,bot],[-w,lerp(top,bot,.68)],[-w*.92,lerp(top,bot,.32)],[-w*ch*.55,top]].map(q=>H(q[0],q[1],z))});
  const up = [sec(-.42,.2,.16,-.2),sec(-.22,.32,.3,-.24),sec(.02,.36,.36,-.2),sec(.24,.31,.33,-.09),sec(.42,.235,.2,-.08),sec(.72,.185,.13,-.08),sec(.98,.185,.17,-.09),sec(1.14,.15,.12,-.1),sec(1.22,.07,.02,-.08)];
  loft(body,up,(i,j)=>j===3?(i>2?'mouth':'belly2'):j===7||(i<4&&(j===0||j===6))?'dark':'main',.1);
  const jsec = (z,w,top,bot) => ({c:H(0,(top+bot)/2,z),w:[['jaw',1]],pts:[[w*.8,top],[w,lerp(top,bot,.4)],[w*.55,bot],[-w*.55,bot],[-w,lerp(top,bot,.4)],[-w*.8,top]].map(q=>H(q[0],q[1],z))});
  loft(body,[jsec(-.1,.24,-.12,-.3),jsec(.15,.25,-.105,-.32),jsec(.45,.19,-.1,-.25),jsec(.8,.145,-.1,-.21),jsec(1.05,.12,-.1,-.2),jsec(1.13,.05,-.11,-.16)],(i,j)=>j===5?'mouth':j===1||j===2||j===3?'belly':'main',.08);
  // 舌
  tube(body,[H(0,-.09,.2),H(0,-.07,.55),H(0,-.05,.85),H(0,-.07,1.0)],[[.09,.02],[.09,.025],[.06,.02],.005],'jaw','mouth',5);
  for (const k of [1,-1]) {
    // まゆ・目・鼻のあな
    tube(body,[H(.26*k,.3,-.02),H(.315*k,.29,.2),H(.2*k,.18,.5)],[.05,.075,.01],'head','dark',5);
    const e=H(.285*k,.16,.245),nx=V(k*.93,.12,.34).normalize(),ez=V(-k*.3,-.12,.95).normalize(),ey=nx.clone().cross(ez).normalize(); if(ey.y<0)ey.negate();
    const E=(a,b,c)=>e.clone().addScaledVector(ez,a*HS).addScaledVector(ey,b*HS).addScaledVector(nx,c*HS);
    const eye=[[-.12,.02],[-.05,.065],[.05,.05],[.12,-.02],[.03,-.06],[-.07,-.045]];
    eye.forEach((q,i)=>{const r=eye[(i+1)%6];tri(glow,vtx(E(0,0,.05),'head'),vtx(E(q[0],q[1],0),'head'),vtx(E(r[0],r[1],0),'head'),'eye',E(0,0,-.3),0);});
    const pu=[[0,.056],[.02,0],[0,-.056],[-.02,0]]; pu.forEach((q,i)=>{const r=pu[(i+1)%4];tri(body,vtx(E(0,0,.062),'head'),vtx(E(q[0],q[1],.03),'head'),vtx(E(r[0],r[1],.03),'head'),'ink',E(0,0,-.3),0);});
    spike(body,H(.1*k,.1,1.05),H(.135*k,.115,1.1),.035,'head','ink',5);
    // 角
    const horn=(pts,r,n=6)=>{const cv=new THREE.CatmullRomCurve3(pts.map(q=>H(q[0]*k,q[1],q[2]))),m=8;
      tube(body,cv.getPoints(m),Array.from({length:m+1},(_,i)=>Math.max(.006,r*HS*(1-i/m)*(i%2?1:.9))),'head','horn',n,undefined,.07);};
    horn([[.2,.26,-.12],[.36,.5,-.5],[.44,.62,-1.0],[.4,.92,-1.42]],.105);
    horn([[.29,.08,-.2],[.5,.12,-.5],[.6,.2,-.82]],.065,5);
    horn([[.27,-.1,-.16],[.42,-.16,-.38],[.48,-.14,-.6]],.05,5);
    horn([[0.03,.13,1.0],[.03,.24,1.04],[.02,.3,.99]],.05,5);
    // きば
    [[1.12,.12,.12],[.98,.165,.17],[.84,.165,.09],[.7,.165,.11],[.56,.18,.08],[.43,.2,.08]].forEach(([z,x,l])=>spike(body,H(x*k,-.06,z),H(x*.96*k,-.08-l,z+.01),.032,'head','tooth'));
    [[1.04,.095,.12],[.9,.11,.08],[.76,.12,.08],[.62,.14,.07]].forEach(([z,x,l])=>spike(body,H(x*k,-.12,z),H(x*1.04*k,-.1+l,z),.026,'jaw','tooth'));
    spike(body,H(0.05*k,-.2,.98),H(.06*k,-.36,.9),.04,'jaw','horn');
  }

  // 足・つばさ
  for (const [s,k] of [['R',1],['L',-1]]) {
    const m=a=>V(a[0]*k,a[1],a[2]);
    for (const l of ['h','f']) { const [a,b,c,d]=LEG[l].map(m), h=l==='h',u=l+'Up'+s,o=l+'Lo'+s,f=l+'Ft'+s;
      const pt=[a.clone().lerp(b,-.3),a,a.clone().lerp(b,.5),b,b.clone().lerp(c,.35),b.clone().lerp(c,.8),c,c.clone().lerp(d,.6),d];
      const r=h?[[.2,.3],[.4,.56],[.36,.45],[.24,.28],[.2,.25],[.13,.15],[.14,.16],[.15,.13],[.17,.1]]:[[.2,.24],[.3,.42],[.25,.32],[.18,.2],[.17,.19],[.13,.13],[.14,.14],[.15,.12],[.16,.09]];
      const w=[[[u,1]],[[u,1]],[[u,1]],[[u,.5],[o,.5]],[[o,1]],[[o,1]],[[o,.5],[f,.5]],[[f,1]],[[f,1]]];
      tube(body,pt,r,w,(i,j,n)=>i>5?'dark':'main',7);
      spike(body,b.clone().add(V(0,.02,h?.1:-.1)),b.clone().add(V(k*.05,.16,h?.3:-.38)),.1,u,'spike');
      for (const [ang,len] of [[-.55,.42],[0,.52],[.55,.42],[2.75,.26]]) { const D=V(Math.sin(ang)*k,0,Math.cos(ang)),g=q=>d.clone().addScaledVector(D,q);
        const p0=g(.02),p1=g(len*.6),p2=g(len); p0.y=.12;p1.y=.15;p2.y=.09;
        tube(body,[p0,p1,p2],[.1,.095,.06],f,'dark',5);
        const p3=g(len+.12),p4=g(len+.27);p3.y=.1;p4.y=.0; tube(body,[p2,p3,p4],[.062,.045,.004],f,'horn',4); } }
    const A='arm'+s,F='fore'+s,Hn='hand'+s,sh=m(W.sh),el=m(W.el),wr=m(W.wr),Y=V(0,1,0);
    tube(body,[sh.clone().lerp(el,-.22),sh,sh.clone().lerp(el,.45),el,el.clone().lerp(wr,.4),wr],[[.2,.2],[.3,.28],[.2,.19],[.15,.14],[.14,.12],[.12,.11]],[[['chest',.6],[A,.4]],[['chest',.3],[A,.7]],[[A,1]],[[A,.5],[F,.5]],[[F,1]],[[F,.5],[Hn,.5]]],'main',7,Y);
    tube(body,[wr,wr.clone().add(V(.12*k,.24,.2)),wr.clone().add(V(.1*k,.36,.5))],[.08,.055,.004],Hn,'horn',5);
    spike(body,el.clone(),el.clone().add(V(-.12*k,.3,-.28)),.09,A,'horn');
    const fw=(i,u)=>{const a=`f${i}a${s}`,b=`f${i}b${s}`,t=Math.max(0,Math.min(1,(u-.38)/.24));return u<.04?[[Hn,1]]:mixW([[a,1]],[[b,1]],t);};
    FT.forEach((_,i)=>{const M=8,us=Array.from({length:M+1},(_,q)=>q/M);
      tube(body,us.map(u=>m(fingerPt(i,u))),us.map(u=>lerp(i?.075:.1,.012,u**1.1)*(Math.abs(u-.5)<.01?1.25:1)),us.map(u=>fw(i,u)),'dark',5,Y);
      const t=m(fingerPt(i,.97)),d=t.clone().sub(m(fingerPt(i,.85))).normalize(); spike(body,t,t.clone().addScaledVector(d,.3).add(V(0,-.06,0)),.035,`f${i}b${s}`,'horn'); });
    // まく
    const edges=FT.map((_,i)=>({p:u=>m(fingerPt(i,u)),w:u=>fw(i,u)}));
    const te=m([1.4,2.3,-2.9]),bd=m([.4,1.95,-1.75]);
    edges.push({p:u=>el.clone().lerp(te,u).add(V(0,.16*Math.sin(Math.PI*u),0)),w:u=>mixW([[A,.5],[F,.5]],[[A,.85],['hips',.15]],u)});
    edges.push({p:u=>sh.clone().lerp(bd,u),w:u=>mixW([['chest',1]],[['hips',1]],u)});
    for (let e=0;e<edges.length-1;e++) { const a=edges[e],b=edges[e+1],Un=7,Vn=6,G=[];
      for (let i=0;i<=Un;i++) { G[i]=[]; for (let j=0;j<=Vn;j++) { const v=j/Vn,sn=Math.sin(Math.PI*v),u=i/Un*(1-.2*sn);
        G[i][j]=vtx(a.p(u).lerp(b.p(u),v).add(V(0,-.17*sn*u,0)),mixW(a.w(u),b.w(u),v)); } }
      for (let i=0;i<Un;i++) for (let j=0;j<Vn;j++) { const q=i<2||(i<4&&(j===0||j===Vn-1))?'memb2':'memb';
        const [x,y,z,w]=[G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]],fl=k>0;
        for (const t of ((i+j)%2?[[x,y,z],[x,z,w]]:[[x,y,w],[y,z,w]])) fl?tri(memb,t[0],t[2],t[1],q,null,.07):tri(memb,...t,q,null,.07); } }
  }

  // ---- メッシュ化 ----
  const object = new THREE.Group(); object.name='Dragon'; object.add(B.hips); object.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), parts=[];
  const build = (o,name,mat) => { const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));
    f('position',o.p,3); f('color',new Array(o.p.length).fill(1),3); g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(o.si,4)); f('skinWeight',o.sw,4);
    g.computeVertexNormals(); mat.name=name; const m=new THREE.SkinnedMesh(g,mat); m.name=name; m.castShadow=m.receiveShadow=true; m.frustumCulled=false;
    object.add(m); m.bind(skeleton,new THREE.Matrix4()); parts.push({o,m}); return m; };
  build(body,'Body',new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.08}));
  build(memb,'Wings',new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,side:THREE.DoubleSide}));
  const eyes=build(glow,'Eyes',new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,emissive:'#ffffff',emissiveIntensity:.7}));
  const setPalette = name => { const P={...PALETTES[name],...FIXED},cs=KEYS.map(k=>new THREE.Color(P[k]));
    for (const {o,m} of parts) { const a=m.geometry.attributes.color; o.c.forEach((c,i)=>{const q=cs[c],j=o.j[i];a.setXYZ(i,Math.min(1,q.r*j),Math.min(1,q.g*j),Math.min(1,q.b*j));}); a.needsUpdate=true; }
    eyes.material.emissive.set(P.eye); };
  setPalette(palette);

  // ---- 動き ---- ポーズは {骨名:[x,y,z]} と上下 y
  const rest = B.hips.position.clone(), names = bones.map(b=>b.name);
  const applyPose = P => { for (const b of bones) { const r=P[b.name]||[0,0,0]; b.rotation.set(r[0],r[1],r[2],'ZYX'); } B.hips.position.set(rest.x,rest.y+(P.y||0),rest.z); };
  const mouth = new THREE.Object3D(); mouth.name='Mouth'; mouth.position.copy(H(0,-.09,1.05)).sub(at.head); B.head.add(mouth);
  const triangles = parts.reduce((n,{o})=>n+o.p.length/9,0);
  return { object, bones:B, names, mouth, setPalette, applyPose, triangles };
}

const S=Math.sin, PI2=Math.PI*2;
function wing(P,raise,fold,tip=0,twist=0) { for (const [s,k] of [['R',1],['L',-1]]) {
  P['arm'+s]=[twist,.75*fold*k,raise*k]; P['fore'+s]=[0,-1.5*fold*k,tip*.6*k]; P['hand'+s]=[0,1.25*fold*k,tip*k];
  [1.1,.62,.24,0].forEach((a,i)=>{P[`f${i}a${s}`]=[0,a*fold*k,tip*.25*k];P[`f${i}b${s}`]=[0,.08*fold*k,tip*.5*k];}); } return P; }
// 周期（秒）
const LOOP = { stand:4, walk:1.7, fly:1.25 };
const POSES = {
  stand(t) { const a=t/LOOP.stand*PI2,b=S(a),P={y:-.02+.02*b};
    wing(P,.42+.05*S(a-.4),.42+.03*b,.12+.04*S(a-.8));
    P.chest=[-.02*b,0,0]; P.neck1=[-.04+.03*b,.05*S(a),0]; P.neck2=[.02*b,.08*S(a),0]; P.neck3=[.05,.1*S(a-.3),0]; P.head=[.1-.03*b,.12*S(a-.5),.04*S(a)]; P.jaw=[.06+.03*b,0,0];
    for(let i=1;i<6;i++) P['tail'+i]=[0,(.07+.03*i)*S(a-i*.55),0]; return P; },
  walk(t) { const a=t/LOOP.walk*PI2,P={y:-.05+.045*S(a*2)};
    wing(P,.3+.05*S(a*2),.78,.05); P.hips=[0,.06*S(a),.04*S(a)]; P.chest=[0,-.1*S(a),-.03*S(a)];
    P.neck1=[.18,-.02*S(a),0]; P.neck2=[.12+.04*S(a*2),.03*S(a),0]; P.neck3=[-.05,.04*S(a),0]; P.head=[-.14-.05*S(a*2),.03*S(a),0]; P.jaw=[.05,0,0];
    for(let i=1;i<6;i++) P['tail'+i]=[i<3?.05:0,.12*S(a-i*.6),0];
    for (const [n,ph] of [['hUpR',0],['fUpR',.25],['hUpL',.5],['fUpL',.75]]) { const l=n[0],s=n[3],q=a+ph*PI2,sw=Math.max(0,-Math.cos(q)),r=.36*S(q);
      const lift=l==='h'?.5*sw:-.75*sw; // 持ち上げ
      P[n]=[r-(l==='h'?.35*sw:-.1*sw),0,0]; P[l+'Lo'+s]=[lift,0,0]; P[l+'Ft'+s]=[-r-lift*.6+.5*sw,0,0]; } return P; },
  fly(t) { const a=t/LOOP.fly*PI2,b=S(a),up=Math.max(0,Math.cos(a)),P={y:-.24*S(a-.35)};
    wing(P,.18+.62*b,.1+.26*up,-.34*Math.cos(a)+.06,-.1*Math.cos(a));
    P.hips=[.06*S(a-.6),0,0]; P.neck1=[.52,0,0]; P.neck2=[.42-.04*b,0,0]; P.neck3=[.12-.04*b,0,0]; P.head=[-.92+.05*b,0,0]; P.jaw=[.05,0,0];
    for(let i=1;i<6;i++) P['tail'+i]=[(i<3?.13:-.02)+.07*S(a-i*.6),.05*S(a*1-i*.5),0];
    for (const s of ['R','L']) { P['hUp'+s]=[1.0+.05*b,0,0]; P['hLo'+s]=[.35,0,0]; P['hFt'+s]=[.75,0,0]; P['fUp'+s]=[.85,0,0]; P['fLo'+s]=[.75+.05*b,0,0]; P['fFt'+s]=[.7,0,0]; } return P; },
};
const FIRE = { len:3.4, from:.85, to:2.75 };
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
function addFire(P,t,flying) { // いまのポーズに「ほのお」を重ねる
  const pull=ss(0,.6,t)*(1-ss(.65,.9,t)),go=ss(.65,.95,t)*(1-ss(2.7,3.3,t)),sh=go*S(t*45)*.012,sw=go*S((t-.9)*2.6)*.16;
  const ad=(n,x,y=0)=>{const r=P[n]||[0,0,0];P[n]=[r[0]+x,r[1]+y,r[2]];};
  ad('neck1',-.22*pull+(flying?.02:.3)*go,sw*.5); ad('neck2',-.25*pull+(flying?0:.35)*go,sw); ad('neck3',-.1*pull+(flying?0:.2)*go,sw);
  ad('head',.35*pull-(flying?.02:.62)*go+sh,sw); ad('jaw',.12*pull+.62*go+sh); ad('chest',-.08*pull);
  if(!flying) for (const [s,k] of [['R',1],['L',-1]]) { const r=P['arm'+s]; P['arm'+s]=[r[0],r[1]-.2*k*go,r[2]+(.12*pull+.18*go)*k]; }
  return P; }
const blend = (A,B,t) => { const o={y:(A.y||0)*(1-t)+(B.y||0)*t}; for (const n of new Set([...Object.keys(A),...Object.keys(B)])) if(n!=='y'){const a=A[n]||[0,0,0],b=B[n]||[0,0,0];o[n]=a.map((v,i)=>v*(1-t)+b[i]*t);} return o; };


  // ---------- うごき・ほのお（update(経過秒) で動く）----------
  function motion(T, g, getRig, setColor, o) {
    const u = g.userData, N = 70, ps = [], V = () => new T.Vector3();
    const fm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), N);
    fm.name = 'Fire'; fm.frustumCulled = false; g.add(fm);
    for (let i = 0; i < N; i++) { ps.push({ a: 9, l: 1, p: V(), v: V(), s: 1 }); fm.setColorAt(i, new T.Color(1, 1, 1)); fm.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); }
    let last = null, clock = 0, prev = 'stand', mix = 1, fire = -1, pi = 0, emit = 0, mode = 'stand';
    const m1 = new T.Matrix4(), q = new T.Quaternion(), p = V(), f = V(), sc = V(), c = new T.Color(), inv = new T.Matrix4();
    let cols = o.fire('red').map((x) => new T.Color(x));
    u.setMode = (m) => { if (m !== mode && POSES[m]) { prev = mode; mode = m; mix = 0; } };
    u.setPalette = (k) => { setColor(k); cols = o.fire(k).map((x) => new T.Color(x)); };
    u.breath = () => { if (fire < 0) fire = 0; };
    u.actions = [['stand', 'たつ'], ['walk', 'あるく'], ['fly', 'とぶ'], ['fire', 'ほのお'], ['red', 'あか'], ['blue', 'あお'], ['green', 'みどり'], ['black', 'くろ']];
    u.act = (k) => { if (k === 'fire') u.breath(); else if (POSES[k]) u.setMode(k); else u.setPalette(k); };
    u.view = { dist: 17, target: [0, 2.3, -0.8], dir: [0.8, 0.22, 0.62] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; clock += dt; mix = Math.min(1, mix + dt / 0.8);
      const rig = getRig(); if (!rig) return;
      const k = mix * mix * (3 - 2 * mix), P = blend(POSES[prev](clock), POSES[mode](clock), k);
      if (fire >= 0) { fire += dt; addFire(P, fire, mode === 'fly'); if (fire > FIRE.len) fire = -1; }
      u.breathing = fire > FIRE.from && fire < FIRE.to;   // ほのおが出ている間 true（当たり判定用）
      rig.applyPose(P);
      if (u.breathing) {
        g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); m1.multiplyMatrices(inv, rig.mouth.matrixWorld); m1.decompose(p, q, sc); f.set(0, -0.1, 1).applyQuaternion(q); emit += dt * 45;
        while (emit > 1) { emit--; const e = ps[pi = (pi + 1) % N]; e.a = 0; e.l = 0.7 + Math.random() * 0.5; e.p.copy(p); e.v.copy(f).multiplyScalar(7.5 + Math.random() * 3); e.v.x += Math.random() - 0.5; e.v.y += Math.random() - 0.5; e.s = 0.5 + Math.random() * 0.6; }
      }
      ps.forEach((e, i) => { e.a += dt; const x = e.a / e.l; let s = 0; if (x < 1) { e.p.addScaledVector(e.v, dt); s = e.s * (x < 0.65 ? 0.14 + x * 1.15 : (1 - x) * 2.5); }
        m1.makeRotationY(e.a * 4 + i); m1.scale(sc.setScalar(s)); m1.setPosition(e.p); fm.setMatrixAt(i, m1); c.copy(cols[0]).lerp(cols[1], Math.min(1, x * 2.6)); if (x > 0.4) c.lerp(cols[2], Math.min(1, (x - 0.4) * 1.7)); fm.setColorAt(i, c); });
      fm.instanceMatrix.needsUpdate = true; fm.instanceColor.needsUpdate = true;
    };
    return u;
  }

  Models.redDragon = function (o) {
    const g = new T.Group(), rig = createDragon(T, 'red'); g.add(rig.object);
    rig.object.traverse((m) => { if (m.isSkinnedMesh) { if (parseInt(T.REVISION, 10) < 129) m.material.skinning = true; if (parseInt(T.REVISION, 10) < 152) m.material.color.setScalar(0.85); } });   // 古い Three.js 用
    motion(T, g, () => rig, rig.setPalette, { fire: (k) => PALETTES[k].fire }); g.userData.rig = rig;
    if (o && o.palette) g.userData.setPalette(o.palette);
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
