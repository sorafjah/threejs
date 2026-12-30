/* シマエナガと ひよこ（毛つき・動きつき）（Three.js グローバル THREE 用。r128 で確認）  2026-12-30
   Models.shimaenaga() … シマエナガ（骨入り。羽は1まいずつ動く）  birds/shimaenaga.glb   もとは https://sorafjah.github.io/kotori2/ （トリさん日和）
   Models.hiyoko()     … ひよこ（部品ごとに動く）                  birds/hiyoko.glb       もとは https://sorafjah.github.io/piyo-line/ （ぴよひつじパンダ）
   どちらも THREE.Group を返す。正面が +z、足もとが y=0、高さは 約1。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.shimaenaga(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Fly');   // シマエナガ：'Stand' 'Hop' 'Shake' 'Sleep' 'Fly' はばたく 'Glide' すべる 'Swoop' 急降下
                              // ひよこ：'Stand' 'Walk' 'Peck' 'Flap' 'Sleep' 'Roll' 'Dizzy'
     Models.hiyoko({ dim: 0.6 })    // 照明が強いページで 色をおさえる
   読みこみ完了は p.userData.ready（Promise）。毛は glb の中に うすい層を重ねて入れてある（どのソフトでも そのまま見える）。
   新しい three（色の管理あり）では、色はそのまま使う。作り方は tools/README.md。 */
(function (root) {
  const T = root.THREE, Models = root.Models || (root.Models = {});
  const base = (document.currentScript && document.currentScript.src) || location.href;
  const old = parseInt(T.REVISION, 10) < 152, s = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const make = (file, dim, glow, list, view) => (o) => {
    o = o || {};
    const k = o.dim || dim, g = new T.Group(), u = g.userData, acts = {}; let mixer = null, cur = null, last = null, want = 'Stand';
    const play = (n, fade) => { want = n; const a = acts[n]; if (!a || (a === cur && a.isRunning())) return; a.reset().play(); if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a; };
    u.actions = list;
    u.act = (n) => play(n, 0.3);
    u.view = view;
    u.update = (t) => { const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; if (mixer) mixer.update(dt); };
    u.dispose = () => g.traverse((x) => { if (!x.isMesh) return; x.geometry.dispose(); if (x.material.map) x.material.map.dispose(); x.material.dispose(); });
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('birds.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL(file, base).href, (f) => {
        const cs = new Set(), ms = new Set();
        f.scene.traverse((x) => {
          if (!x.isMesh) return; x.frustumCulled = false;
          if (!x.material.alphaTest) x.castShadow = true; x.receiveShadow = true;
          // outputEncoding を指定しない古いページでも 同じ色に見えるようにする（o.srgb:true なら変えない）
          if (!old || o.srgb) return;
          const m = x.material, c = x.geometry.attributes.color;
          if (!ms.has(m)) { ms.add(m); if (m.map) m.map.encoding = T.LinearEncoding; m.color.setRGB(s(m.color.r), s(m.color.g), s(m.color.b)); if (glow && /^fur/.test(m.name)) m.emissive.fromArray(glow); }   // glow = かげの側も にごらないように 少し明るくする
          if (c && !cs.has(c)) { cs.add(c); for (let i = 0; i < c.count; i++) c.setXYZ(i, s(c.getX(i)) * k, s(c.getY(i)) * k, s(c.getZ(i)) * k); }
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => { acts[c.name] = mixer.clipAction(c); });
        g.add(f.scene); play(want, 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('鳥を読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
  Models.shimaenaga = make('shimaenaga.glb?v=20261230a', 0.77, null, [['Stand', 'きょろきょろ'], ['Hop', 'ぴょんぴょん'], ['Shake', 'ぶるぶる'], ['Sleep', 'おひるね'], ['Fly', 'はばたく'], ['Glide', 'すいーっ'], ['Swoop', '急降下']], { dist: 3.5, target: [0, 0.68, 0], dir: [0.5, 0.2, 0.84] });
  Models.hiyoko = make('hiyoko.glb?v=20261230a', 0.62, [0.21, 0.155, 0.03], [['Stand', 'きょろきょろ'], ['Walk', 'よちよち'], ['Peck', 'つんつん'], ['Flap', 'ぱたぱた'], ['Sleep', 'おひるね'], ['Roll', 'ころころ'], ['Dizzy', '目がまわる']], { dist: 2.7, target: [0, 0.52, 0], dir: [0.4, 0.2, 0.89] });
})(typeof window !== 'undefined' ? window : globalThis);
