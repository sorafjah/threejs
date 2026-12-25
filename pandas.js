/* パンダ 2種（骨入り・動きつき）（Three.js グローバル THREE 用。r128 で確認）  2026-12-25
   Models.pandaReal()  … 本物より（頭身も体つきも本物ふう。約3万ポリゴン）  panda-real.glb
   Models.pandaAnime() … アニメ調（大きな頭と目。約1.8万ポリゴン）          panda-anime.glb
   どちらも THREE.Group を返す。正面が +z、足もとが y=0、すわった高さ 約1。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.pandaAnime(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Eat');   // 'Sit' すわる／'Walk' あるく（その場で）／'Eat' もぐもぐ／'Roll' でんぐりがえり（その場で）
                              // 'Back' あおむけ／'Swing' ブランコの足／'Sleep' おひるね
   読みこみ完了は p.userData.ready（Promise）。
   ※ 毛なみつき・りんかく線つきの表示は https://sorafjah.github.io/pandas2/ （ただただパンダ） */
(function (root) {
  const T = root.THREE, Models = root.Models || (root.Models = {});
  const base = (document.currentScript && document.currentScript.src) || location.href;
  const old = parseInt(T.REVISION, 10) < 152, s = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const make = (file) => (o) => {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {}; let mixer = null, cur = null, last = null, want = 'Sit';
    const play = (k, fade) => { want = k; const a = acts[k]; if (!a || (a === cur && a.isRunning())) return; a.reset().play(); if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a; };
    u.actions = [['Sit', 'すわる'], ['Eat', 'もぐもぐ'], ['Walk', 'あるく'], ['Roll', 'でんぐりがえり'], ['Back', 'あおむけ'], ['Swing', 'ぶらぶら'], ['Sleep', 'おひるね']];
    u.act = (k) => play(k, 0.35);
    u.view = { dist: 3.0, target: [0, 0.5, 0], dir: [0.45, 0.24, 0.86] };
    u.update = (t) => { const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; if (mixer) mixer.update(dt); };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('pandas.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL(file, base).href, (f) => {
        f.scene.traverse((x) => {
          if (!x.isMesh) return; x.frustumCulled = false; if (x.name === 'Body') x.castShadow = x.receiveShadow = true;
          // outputEncoding を指定しない古いページでも 同じ色に見えるようにする（o.srgb:true なら変えない）
          if (!old || o.srgb) return;
          const m = x.material, c = x.geometry.attributes.color;
          if (m.map) m.map.encoding = T.LinearEncoding;
          if (c && !c.userDone) { const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = s(c.getX(i)) * 0.87; a[i * 3 + 1] = s(c.getY(i)) * 0.87; a[i * 3 + 2] = s(c.getZ(i)) * 0.87; } const n = new T.BufferAttribute(a, 3); n.userDone = true; x.geometry.setAttribute('color', n); } else if (!c && !m.userData.done) { m.color.setRGB(s(m.color.r), s(m.color.g), s(m.color.b)); m.userData.done = true; }
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => { const a = acts[c.name] = mixer.clipAction(c); if (c.name === 'Roll') { a.setLoop(T.LoopRepeat, 2); a.clampWhenFinished = true; } });
        mixer.addEventListener('finished', () => play('Sit', 0.3));
        g.add(f.scene); play(want, 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('パンダを読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
  Models.pandaReal = make('panda-real.glb?v=20261225a');
  Models.pandaAnime = make('panda-anime.glb?v=20261225a');
})(typeof window !== 'undefined' ? window : globalThis);
