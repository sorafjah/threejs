/* ドラゴン（本気版・リアル）（Three.js グローバル THREE 用。r128 で確認）  2026-12-22
   Models.realDragon() で THREE.Group を返す。頭が +z、足もとが y=0、全長 約10、翼をひろげた幅 約12。
   約16万ポリゴン＋3Kテクスチャ。real-dragon/ フォルダの中のファイル（約14MB）をあとから読みこむので、
   先に GLTFLoader を読みこんでおく。読みこみ中は空の Group で、終わると表示される。
   読みこみ完了は d.userData.ready（Promise）で待てる。大きいので、ゲームでは1体だけ出すのがおすすめ。
   ※ 渓谷の中で見られるきれいな表示ページは real-dragon/index.html
   使い方：
     const d = Models.realDragon(); scene.add(d);
     毎フレーム d.userData.update(経過秒);
     d.userData.setMode('fly');      // 'stand' たつ／'walk' あるく（その場で足ぶみ）／'fly' とぶ
     d.userData.breath();            // ほのおを1回はく。はいている間 d.userData.breathing が true
     d.userData.setPalette('blue');  // 'red' 'blue' 'green' 'black'
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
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

  const DIR = new URL('real-dragon/', (document.currentScript && document.currentScript.src) || location.href).href;
  const FIRES = { red: ['#fff0b0', '#ff8a20', '#b81c04'], blue: ['#f4ffff', '#66c8ff', '#1450b8'], green: ['#f8ffc0', '#a4e030', '#2c7a10'], black: ['#ffe6ff', '#c050ff', '#4a10a0'] };
  const OLD = parseInt(T.REVISION, 10) < 152;
  Models.realDragon = function (o) {
    o = o || {};
    const g = new T.Group(), tl = new T.TextureLoader(), cache = {}; let rig = null, want = o.palette || 'red';
    const set = (k) => { want = k; if (!rig) return;
      const M = rig.mats, use = (q) => { if (want !== k) return; M.Skin.map = q[0]; M.Wings.map = M.Wings.emissiveMap = q[1]; M.Eyes.map = M.Eyes.emissiveMap = q[2]; };
      if (!cache[k]) cache[k] = Promise.all(['skin', 'wing', 'eye'].map((n) => new Promise((ok, ng) => tl.load(DIR + 'real-dragon-' + k + '-' + n + '.jpg', (t) => {
        const r = M.Skin.map; t.flipY = false; t.anisotropy = 8; if (OLD) t.encoding = r.encoding; else t.colorSpace = r.colorSpace; ok(t); }, undefined, ng))));
      cache[k].then(use).catch(() => { delete cache[k]; console.warn('ドラゴンの色を読みこめませんでした'); }); };
    motion(T, g, () => rig, set, { fire: (k) => FIRES[k] });
    g.userData.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('real-dragon.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(DIR + 'real-dragon.glb', (f) => {
        const bones = {}, mats = {};
        f.scene.traverse((x) => { if (x.isBone) bones[x.name] = x; if (x.isSkinnedMesh) { x.castShadow = x.receiveShadow = true; x.frustumCulled = false; mats[x.material.name] = x.material; } });
        // r128 で outputEncoding を指定していないページでは、画像の色をそのまま使う（o.srgb:true なら変えない）
        if (OLD && !o.srgb) Object.values(mats).forEach((m) => { [m.map, m.emissiveMap].forEach((t) => { if (t) { t.encoding = T.LinearEncoding; t.needsUpdate = true; } }); m.needsUpdate = true; });
        const rest = bones.hips.position.clone();
        cache.red = Promise.resolve([mats.Skin.map, mats.Wings.map, mats.Eyes.map]);
        rig = g.userData.rig = { bones, mats, mouth: f.scene.getObjectByName('Mouth'), clips: f.animations,
          applyPose(P) { for (const n in bones) { const r = P[n] || [0, 0, 0]; bones[n].rotation.set(r[0], r[1], r[2], 'ZYX'); } bones.hips.position.set(rest.x, rest.y + (P.y || 0), rest.z); } };
        rig.applyPose(POSES.stand(0)); g.add(f.scene); if (want !== 'red') set(want); ok(g);
      }, undefined, (e) => { console.error('ドラゴンを読みこめませんでした', e); ng(e); });
    });
    g.userData.ready.catch(() => {});
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
