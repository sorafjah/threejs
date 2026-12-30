/* ワオキツネザル（二足で立つ・人間と同じ動きができる・骨入り）（Three.js グローバル THREE 用。r128 で確認）  2026-12-30
   Models.lemur() で THREE.Group を返す。正面が +z、足もとが y=0（1 = 1m）。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.lemur(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Squat');      // 'Squat' スクワット／'WideSquat' ワイド／'SplitSquat' 'SplitSquat_R' 足を前後（左足前・右足前）／'Stretch' 横のばし
                                   // 'Idle_Loop' 立つ／'Walk_Loop' 歩く／'Jog_Fwd_Loop' 走る／'Dance_Loop' おどる／'Idle_Talking_Loop' 話す
     p.userData.speed = 0.5;       // 速さ（0 で止まる）
     p.userData.seek(1.7);         // その秒の姿勢を見せる
     Models.lemur({ dim: 0.7 })    // 照明が強いページで 色をおさえる
     await p.userData.addClips('UAL1_Standard.glb');   // Quaternius の人間の動きを足す。尻尾は 'Tail_Loop' が自動でいっしょに動く
   骨は トレーナー（trainer/）と同じ65本（Quaternius の Universal Animation Library と同じ名前と向き）に、尻尾 tail_01〜12 を足したもの。
   使い方の関数も Models.trainer() と同じ。作り方は tools/build.py。 */
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  const LEG = 0.821;   // 脚の長さの割合（tools/build.py と同じ）
  Models.lemur = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {}, noTail = {};
    let mixer = null, cur = null, last = null, want = 'Squat', tail = null, pelvisZ = 0, f0 = null;
    const play = (k, fade) => {
      want = k; const a = acts[k]; if (!a || a === cur) return;
      a.reset().play(); if (cur) a.crossFadeFrom(cur, fade, false); cur = a;
      if (!tail) return;
      if (noTail[k]) { if (!tail.isRunning()) tail.reset().play(); tail.setEffectiveWeight(1); } else tail.stop();
    };
    u.actions = [['Squat', 'スクワット'], ['WideSquat', 'ワイド'], ['SplitSquat', '前後（左足前）'], ['SplitSquat_R', '前後（右足前）'], ['Stretch', '横のばし'], ['Idle_Loop', '立つ'], ['Walk_Loop', '歩く'], ['Jog_Fwd_Loop', '走る'], ['Dance_Loop', 'おどる'], ['Idle_Talking_Loop', '話す']];
    u.speed = 1;
    u.act = (k) => play(k, 0.3);
    u.current = () => cur;
    u.seek = (s) => { if (cur) { mixer.stopAllAction(); cur.reset().play(); cur.time = s; if (tail && noTail[want]) tail.reset().play(); mixer.update(0); } };
    u.view = { dist: 4.4, target: [0, 0.82, 0], dir: [0.6, 0.12, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer && u.speed > 0) mixer.update(dt * u.speed);
    };
    const load = (url) => new Promise((ok, ng) => new T.GLTFLoader().load(url, ok, undefined, ng));
    u.addClips = async (url) => {
      await u.ready; const f = await load(url);
      const src = f.scene.getObjectByName('pelvis'), rest = src ? src.position.clone() : null;
      f.animations.forEach((c) => {
        if (acts[c.name]) return;
        // 骨の長さは このモデルのものを使う。位置の動きは 腰だけ残し、短い脚に合わせる
        // 無い骨（トレーナーの髪など）の動きは、残すと モデル全体が回ってしまうので捨てる
        c.tracks = c.tracks.filter((k) => f0.getObjectByName(k.name.split('.')[0]) && (k.name.endsWith('.quaternion') || k.name === 'pelvis.position' || k.name === 'root.position'));
        c.tracks.forEach((k) => {
          if (k.name !== 'pelvis.position' || !rest) return;
          for (let i = 0; i < k.values.length; i += 3) { k.values[i] *= LEG; k.values[i + 1] = rest.y + (k.values[i + 1] - rest.y) * LEG; k.values[i + 2] = pelvisZ + (k.values[i + 2] - rest.z) * LEG; }
        });
        noTail[c.name] = !c.tracks.some((k) => k.name.startsWith('tail_'));
        acts[c.name] = mixer.clipAction(c);
      });
      return f.animations.map((c) => c.name);
    };
    u.ready = load(new URL('lemur.glb?v=20261230b', BASE).href).then((f) => {
      f.scene.traverse((x) => {
        if (!x.isMesh) return;
        x.frustumCulled = false;
        const m = x.material;
        // r128 で outputEncoding を指定していないページでは、画像の色をそのまま出す（o.srgb:true なら変えない）
        if (OLD && !o.srgb && m.map) { m.map.encoding = T.LinearEncoding; m.map.needsUpdate = true; m.needsUpdate = true; }
        if (o.dim) m.color.multiplyScalar(o.dim);
        if (m.map) m.map.anisotropy = 4;
      });
      f0 = f.scene; pelvisZ = f.scene.getObjectByName('pelvis').position.z;
      mixer = new T.AnimationMixer(f.scene);
      f.animations.forEach((c) => { const a = mixer.clipAction(c); if (c.name === 'Tail_Loop') tail = a; else acts[c.name] = a; });
      g.add(f.scene); play(want, 0); mixer.update(0); return g;
    });
    u.ready.catch((e) => console.error('ワオキツネザルを読みこめませんでした', e));
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
