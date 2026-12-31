/* メガネの女の子（パーカー・お団子・骨入り・動き18種類）（Three.js グローバル THREE 用。r128 で確認）  2026-12-31
   Models.meganeGirl() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.55（1 = 1m）。約5万ポリゴン。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.meganeGirl(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Squat');      // 'Idle_Loop' 立つ／'Walk_Loop' 歩く／'Jog_Fwd_Loop' 走る／'Dance_Loop' おどる／'Idle_Talking_Loop' 話す
                                   // 'Squat' スクワット／'WideSquat' ワイド／'SplitSquat' 'SplitSquat_R' 前後（左足前・右足前）／'Stretch' 横のばし
                                   // 'SwordIdle' 'Slash' 剣／'PistolIdle' 'Aim' 'AimUp' 'AimDown' 'Shoot' 'Reload' ピストル（小道具は u.props=false で消せる。GLB には入っていない）
     p.userData.speed = 0.5;       // 速さ（0 で止まる）
     p.getObjectByName('Glasses').visible = false;   // メガネを外す
     Models.meganeGirl({ dim: 0.7 })  // 照明が強いページで 色をおさえる
   動きは trainer/trainer.glb の10種類を この子の骨に合わせて うつしたもの（スクワット3種と Stretch は自作、ほかは Quaternius の Universal Animation Library（CC0）から）。
   剣とピストルの8種類は ojisan-game.glb から うつしたもの（もとは同じ Universal Animation Library）。
   骨の名前は Hips・Spine・Chest・Neck・Head・LeftUpperArm など、人型の標準の名前。 */
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  Models.meganeGirl = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null, want = 'Idle_Loop';
    const ONCE = ['Slash', 'Shoot', 'Reload'];
    const BACK = { Slash: 'SwordIdle', Shoot: 'Aim', Reload: 'PistolIdle' };   // 1回の動きのあとに戻る姿勢
    let sword = null, pistol = null;
    const props = (k) => {
      if (sword) sword.visible = /^(SwordIdle|Slash)$/.test(k) && u.props !== false;
      if (pistol) pistol.visible = /^(PistolIdle|Aim|AimUp|AimDown|Shoot|Reload)$/.test(k) && u.props !== false;
    };
    const play = (k, fade) => {
      want = k; const a = acts[k]; if (!a) return;
      props(k); if (a === cur && !ONCE.includes(k)) return;
      a.reset().play(); if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Idle_Loop', '立つ'], ['Walk_Loop', '歩く'], ['Jog_Fwd_Loop', '走る'], ['Dance_Loop', 'おどる'], ['Idle_Talking_Loop', '話す'], ['Squat', 'スクワット'], ['WideSquat', 'ワイド'], ['SplitSquat', '前後（左足前）'], ['SplitSquat_R', '前後（右足前）'], ['Stretch', '横のばし'],
      ['SwordIdle', '剣を構える'], ['Slash', '斬る'], ['PistolIdle', 'ピストルを持つ'], ['Aim', '正面に構える'], ['AimUp', '上に構える'], ['AimDown', '下に構える'], ['Shoot', '撃つ'], ['Reload', '弾を込める']];
    u.speed = 1;
    u.act = (k) => play(k, 0.3);
    u.current = () => cur;
    u.seek = (s) => { if (cur) { mixer.stopAllAction(); cur.reset().play(); cur.time = s; mixer.update(0); } };
    // たて長の画面では ボタンが上をふさぐので、少し下に小さめに映す
    const tall = root.innerHeight > root.innerWidth * 1.3;
    u.view = tall ? { dist: 5.0, target: [0, 1.4, 0], dir: [0.4, 0.12, 1] } : { dist: 3.4, target: [0, 0.8, 0], dir: [0.4, 0.12, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer && u.speed > 0) mixer.update(dt * u.speed);
    };
    u.ready = new Promise((ok, ng) => new T.GLTFLoader().load(new URL('megane-girl.glb?v=20261231c', BASE).href, ok, undefined, ng)).then((f) => {
      const done = new Set();
      f.scene.traverse((x) => {
        if (!x.isMesh) return;
        x.frustumCulled = false;
        const m = x.material; if (done.has(m)) return; done.add(m);
        if (m.metalness > 0.4) m.metalness = 0.4;   // 映りこみ用の画像がないページでも 金属が まっ黒に ならないようにする
        // r128 で outputEncoding を指定していないページでは、画面に出る色へ先に直す（o.srgb:true なら変えない）
        if (OLD && !o.srgb) { if (m.map) { m.map.encoding = T.LinearEncoding; m.map.needsUpdate = true; m.needsUpdate = true; } else m.color.convertLinearToSRGB(); }
        if (o.dim) m.color.multiplyScalar(o.dim);
        if (m.map) m.map.anisotropy = 4;
        // 顔と手は、強い照明でも 頬に かたい影が出ないように、色の一部を 自分で光らせて やわらげる
        if (/^(Skin|SkinPlain|Ear)$/.test(m.name)) { m.emissive.copy(m.color).multiplyScalar(0.62); if (m.map) m.emissiveMap = m.map; m.color.multiplyScalar(0.6); m.needsUpdate = true; }
      });
      mixer = new T.AnimationMixer(f.scene);
      f.animations.forEach((c) => {
        const a = acts[c.name] = mixer.clipAction(c);
        if (ONCE.includes(c.name)) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
      });
      mixer.addEventListener('finished', (e) => { if (e.action === cur) play(BACK[want] || 'Idle_Loop', 0.3); });
      // 剣とピストルは 右手の骨につける（GLB には入っていない。形は ojisan-game.js と同じで、体に合わせて少し小さくする）
      f.scene.updateMatrixWorld(true);
      const bone = (n) => f.scene.getObjectByName(n), at = (n) => bone(n).getWorldPosition(new T.Vector3());
      const hand = bone('RightHand');
      if (hand) {
        const P = at('RightHand');
        const X = at('RightMiddleProximal').sub(P).normalize();                                   // 指の向き
        const Y = at('RightIndexProximal').sub(at('RightLittleProximal')); Y.addScaledVector(X, -Y.dot(X)).normalize();   // 親指の向き
        const N = new T.Vector3().crossVectors(Y, X);                                             // 手のひら
        const Z = new T.Vector3().crossVectors(X, Y);
        const mat = (c) => new T.MeshLambertMaterial({ color: c });
        const box = (grp, w, h, d, x, y, c) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, 0); m.frustumCulled = false; grp.add(m); };
        const hold = (grp) => {
          grp.position.copy(P).addScaledVector(X, 0.05).addScaledVector(N, 0.022);
          grp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z));
          grp.scale.setScalar(0.82);
          f.scene.add(grp); hand.attach(grp); grp.visible = false; return grp;
        };
        const sw = new T.Group(), pi = new T.Group();
        box(sw, 0.032, 0.17, 0.028, 0, -0.005, 0x2b211c); box(sw, 0.05, 0.028, 0.04, 0, -0.1, 0x8d8f94);
        box(sw, 0.15, 0.022, 0.035, 0, 0.09, 0x8d8f94); box(sw, 0.042, 0.68, 0.009, 0, 0.44, 0xc9ced6);
        const tip = new T.Mesh(new T.ConeGeometry(0.021, 0.08, 4), mat(0xc9ced6)); tip.position.y = 0.82; tip.scale.z = 0.22; sw.add(tip);
        box(pi, 0.042, 0.11, 0.028, -0.005, -0.015, 0x1b1c1f); box(pi, 0.2, 0.04, 0.032, 0.05, 0.058, 0x3a3d42);
        box(pi, 0.014, 0.018, 0.018, 0.155, 0.058, 0x111111); box(pi, 0.06, 0.008, 0.012, 0.045, 0.004, 0x1b1c1f);
        box(pi, 0.008, 0.035, 0.012, 0.072, 0.022, 0x1b1c1f);
        sword = hold(sw); pistol = hold(pi);
      }
      g.add(f.scene); const w = want; cur = null; play(w, 0); mixer.update(0); return g;
    });
    u.ready.catch((e) => console.error('メガネの女の子を読みこめませんでした', e));
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
