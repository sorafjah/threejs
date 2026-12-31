/* メガネの女の子（パーカー・お団子・骨入り・動き10種類）（Three.js グローバル THREE 用。r128 で確認）  2026-12-31
   Models.meganeGirl() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.55（1 = 1m）。約5万ポリゴン。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.meganeGirl(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Squat');      // 'Idle_Loop' 立つ／'Walk_Loop' 歩く／'Jog_Fwd_Loop' 走る／'Dance_Loop' おどる／'Idle_Talking_Loop' 話す
                                   // 'Squat' スクワット／'WideSquat' ワイド／'SplitSquat' 'SplitSquat_R' 前後（左足前・右足前）／'Stretch' 横のばし
     p.userData.speed = 0.5;       // 速さ（0 で止まる）
     p.getObjectByName('Glasses').visible = false;   // メガネを外す
     Models.meganeGirl({ dim: 0.7 })  // 照明が強いページで 色をおさえる
   動きは trainer/trainer.glb の10種類を この子の骨に合わせて うつしたもの（スクワット3種と Stretch は自作、ほかは Quaternius の Universal Animation Library（CC0）から）。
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
    const play = (k, fade) => {
      want = k; const a = acts[k]; if (!a || a === cur) return;
      a.reset().play(); if (cur) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Idle_Loop', '立つ'], ['Walk_Loop', '歩く'], ['Jog_Fwd_Loop', '走る'], ['Dance_Loop', 'おどる'], ['Idle_Talking_Loop', '話す'], ['Squat', 'スクワット'], ['WideSquat', 'ワイド'], ['SplitSquat', '前後（左足前）'], ['SplitSquat_R', '前後（右足前）'], ['Stretch', '横のばし']];
    u.speed = 1;
    u.act = (k) => play(k, 0.3);
    u.current = () => cur;
    u.seek = (s) => { if (cur) { mixer.stopAllAction(); cur.reset().play(); cur.time = s; mixer.update(0); } };
    u.view = { dist: 3.4, target: [0, 0.8, 0], dir: [0.4, 0.12, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer && u.speed > 0) mixer.update(dt * u.speed);
    };
    u.ready = new Promise((ok, ng) => new T.GLTFLoader().load(new URL('megane-girl.glb?v=20261231b', BASE).href, ok, undefined, ng)).then((f) => {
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
      f.animations.forEach((c) => { acts[c.name] = mixer.clipAction(c); });
      g.add(f.scene); play(want, 0); mixer.update(0); return g;
    });
    u.ready.catch((e) => console.error('メガネの女の子を読みこめませんでした', e));
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
