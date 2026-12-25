/* ひつじたち（動きつき）と 牧羊犬（Three.js グローバル THREE 用。r128 で確認）  2026-12-25
   Models.sheepMoko() / sheepTaisho() / sheepPokan() / sheepPyon() / sheepWataame() … ひつじ5ひき   glb/sheep-*.glb
   Models.corgi() … コーギー   glb/corgi.glb
   どれも THREE.Group を返す。正面が +z、足もとが y=0、ひつじの高さは 約1。先に GLTFLoader を読みこんでおく。
   使い方：
     const s = Models.sheepMoko(); scene.add(s);
     毎フレーム s.userData.update(経過秒);
     s.userData.act('Baa');   // ひつじ：'Stand' 'Walk' 'Eat' 'Baa' 'Jump' 'Sleep' 'Flop'（あおむけ）  コーギー：'Stand' 'Run' 'Sit'
   読みこみ完了は s.userData.ready（Promise）。骨は使わず、頭や足などの部品がそれぞれ動く作り。
   ※ 毛なみつきの表示は https://sorafjah.github.io/sheeps/ （ただただひつじ） */
(function (root) {
  const T = root.THREE, Models = root.Models || (root.Models = {});
  const base = (document.currentScript && document.currentScript.src) || location.href;
  const old = parseInt(T.REVISION, 10) < 152, s = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const SHEEP = [['Stand', 'きょろきょろ'], ['Walk', 'あるく'], ['Eat', 'もぐもぐ'], ['Baa', 'めぇ〜'], ['Jump', 'ジャンプ'], ['Sleep', 'おひるね'], ['Flop', 'おきられない']], DOG = [['Stand', 'まつ'], ['Run', 'はしる'], ['Sit', 'おすわり']];
  const make = (file, list, view) => (o) => {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {}; let mixer = null, cur = null, last = null, want = 'Stand';
    const play = (k, fade) => { want = k; const a = acts[k]; if (!a || (a === cur && a.isRunning())) return; a.reset().play(); if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a; };
    u.actions = list;
    u.act = (k) => play(k, 0.3);
    u.view = view;
    u.update = (t) => { const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; if (mixer) mixer.update(dt); };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('sheeps.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL(file, base).href, (f) => {
        f.scene.traverse((x) => {
          if (!x.isMesh) return; x.frustumCulled = false; x.castShadow = x.receiveShadow = true;
          // outputEncoding を指定しない古いページでも 同じ色に見えるようにする（o.srgb:true なら変えない）
          if (!old || o.srgb) return;
          const m = x.material, c = x.geometry.attributes.color;
          if (m.map) m.map.encoding = T.LinearEncoding;
          if (c && !c.userDone) { const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = s(c.getX(i)) * 0.74; a[i * 3 + 1] = s(c.getY(i)) * 0.74; a[i * 3 + 2] = s(c.getZ(i)) * 0.74; } const n = new T.BufferAttribute(a, 3); n.userDone = true; x.geometry.setAttribute('color', n); } else if (!c && !m.userData.done) { m.color.setRGB(s(m.color.r), s(m.color.g), s(m.color.b)); m.userData.done = true; }
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => { const a = acts[c.name] = mixer.clipAction(c); });
        g.add(f.scene); play(want, 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('ひつじを読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
  const V = (dist, y) => ({ dist, target: [0, y, 0.05], dir: [0.42, 0.26, 0.87] }), F = (n) => 'glb/' + n + '.glb?v=20261225a';
  Models.sheepMoko = make(F('sheep-moko'), SHEEP, V(2.9, 0.5));
  Models.sheepTaisho = make(F('sheep-taisho'), SHEEP, V(3.5, 0.6));
  Models.sheepPokan = make(F('sheep-pokan'), SHEEP, V(2.9, 0.5));
  Models.sheepPyon = make(F('sheep-pyon'), SHEEP, V(2.5, 0.45));
  Models.sheepWataame = make(F('sheep-wataame'), SHEEP, V(3.9, 0.6));
  Models.corgi = make(F('corgi'), DOG, V(2.2, 0.35));
})(typeof window !== 'undefined' ? window : globalThis);
