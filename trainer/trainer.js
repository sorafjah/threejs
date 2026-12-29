/* 運動のお手本を見せる女性トレーナー（骨入り・動きつき）（Three.js グローバル THREE 用。r128 で確認）  2026-12-29
   Models.trainer() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.7（1 = 1m、靴と髪を含む）。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.trainer(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Squat');      // 'Squat' スクワット／'WideSquat' ワイドスクワット／'SplitSquat' 'SplitSquat_R' 足を前後にするスクワット（左足前・右足前）／'Stretch' 体を横にたおすストレッチ
                                   // 'Idle_Loop' 立つ／'Walk_Loop' 歩く／'Jog_Fwd_Loop' 走る／'Dance_Loop' おどる／'Idle_Talking_Loop' 話す
     p.userData.speed = 0.5;       // 速さ（0 で止まる）
     p.userData.seek(1.7);         // その秒の姿勢を見せる
     Models.trainer({ dim: 0.7 })  // 照明が強いページで 色をおさえる
     await p.userData.addClips('UAL1_Standard.glb');   // Quaternius の動きを足す（骨の名前と向きは同じ。脚と腕の長さは ちがうので、腰の高さだけ 合わせて読みこむ）
   骨は Quaternius の Universal Animation Library（CC0）と同じ65本に、髪 hair_01〜04 と headphones を足したもの。
   スクワット3種と Stretch は自作、ほかの動きは Universal Animation Library から。 */
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  Models.trainer = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null, want = 'Squat';
    const play = (k, fade) => {
      want = k; const a = acts[k]; if (!a || a === cur) return;
      a.reset().play(); if (cur) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Squat', 'スクワット'], ['WideSquat', 'ワイド'], ['SplitSquat', '前後（左足前）'], ['SplitSquat_R', '前後（右足前）'], ['Stretch', '横のばし'], ['Idle_Loop', '立つ'], ['Walk_Loop', '歩く'], ['Jog_Fwd_Loop', '走る'], ['Dance_Loop', 'おどる'], ['Idle_Talking_Loop', '話す']];
    u.speed = 1;
    u.act = (k) => play(k, 0.3);
    u.current = () => cur;
    u.seek = (s) => { if (cur) { mixer.stopAllAction(); cur.reset().play(); cur.time = s; mixer.update(0); } };
    u.view = { dist: 4.4, target: [0, 0.88, 0], dir: [0.45, 0.12, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer && u.speed > 0) mixer.update(dt * u.speed);
    };
    const load = (url) => new Promise((ok, ng) => new T.GLTFLoader().load(url, ok, undefined, ng));
    u.addClips = async (url) => {
      await u.ready; const f = await load(url);
      f.animations.forEach((c) => {
        if (acts[c.name]) return;
        // 骨の長さは このモデルのものを使う。位置の動きは 腰だけ残し、脚の長さに合わせる
        c.tracks = c.tracks.filter((k) => !k.name.endsWith('.position') || k.name === 'pelvis.position' || k.name === 'root.position');
        c.tracks.forEach((k) => { if (k.name === 'pelvis.position') for (let i = 2; i < k.values.length; i += 3) k.values[i] = 0.104 + (k.values[i] - 0.104) * 1.0758; });
        acts[c.name] = mixer.clipAction(c);
      });
      return f.animations.map((c) => c.name);
    };
    u.ready = load(new URL('trainer.glb?v=20261229h', BASE).href).then((f) => {
      f.scene.traverse((x) => {
        if (!x.isMesh) return;
        x.frustumCulled = false;
        const m = x.material;
        // r128 で outputEncoding を指定していないページでは、画像の色をそのまま出す（o.srgb:true なら変えない）
        if (OLD && !o.srgb && m.map) { m.map.encoding = T.LinearEncoding; m.map.needsUpdate = true; m.needsUpdate = true; }
        if (o.dim) m.color.multiplyScalar(o.dim);   // 照明が強いページで 色がとばないように おさえる
        if (m.map) m.map.anisotropy = 4;
      });
      mixer = new T.AnimationMixer(f.scene);
      f.animations.forEach((c) => { acts[c.name] = mixer.clipAction(c); });
      g.add(f.scene); play(want, 0); mixer.update(0); return g;
    });
    u.ready.catch((e) => console.error('トレーナーを読みこめませんでした', e));
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
