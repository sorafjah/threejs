/* 女性・男性（20代・骨入り）（Three.js グローバル THREE 用。r128 で確認）  2026-12-24
   Models.woman() / Models.man() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.6〜1.75。
   約34万ポリゴン＋画像つき、約11MB（大きいのでゲームでは重め）。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.woman(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Wave');   // 'Idle' 立つ／'Wave' 手をふる／'Walk' 歩く／'Bow' おじぎ
   ※ きれいな表示ページは woman/ と man/。3Dソフト用は woman/woman.glb, man/man.glb
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  function make(who, o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {}, faces = [];
    let mixer = null, cur = null, last = null, clock = 0;
    const play = (k, fade) => {
      const a = acts[k]; if (!a || (a === cur && a.isRunning())) return;
      a.reset().play(); if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Idle', '立つ'], ['Wave', '手をふる'], ['Walk', '歩く'], ['Bow', 'おじぎ']];
    u.act = (k) => play(k, 0.3);
    u.view = { dist: 4.0, target: [0, 0.88, 0], dir: [0.18, 0.08, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; clock += dt;
      if (mixer) mixer.update(dt);
      const x = (clock % 3.4) / 0.17, blink = x < 1 ? Math.sin(Math.PI * x) : 0;   // まばたき
      faces.forEach((m) => { m.morphTargetInfluences[0] = blink; if (m.morphTargetInfluences.length > 1) m.morphTargetInfluences[1] = 0.38; });
    };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('human.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL(who + '/' + who + '.glb', BASE).href, (f) => {
        const done = new Set();
        f.scene.traverse((x) => {
          if (!x.isMesh) return;
          x.frustumCulled = false;
          if (x.morphTargetInfluences) faces.push(x);
          const m = x.material, c = x.geometry.attributes.color;
          if (/^hair/.test(m.name)) m.side = T.DoubleSide;
          const gain = m.userData.gain || 1, dim = OLD ? 0.74 : 1;   // このページは光が強いので少しおさえる
          // r128 で outputEncoding を指定していないページでは、画像の色をそのまま使う（o.srgb:true なら変えない）
          const raw = OLD && !o.srgb;
          if (!done.has(m)) { done.add(m); m.color.multiplyScalar((raw ? Math.pow(gain, 1 / 2.2) : gain) * dim); if (raw && m.map) { m.map.encoding = T.LinearEncoding; m.map.needsUpdate = true; } m.needsUpdate = true; }
          if (raw && c && !done.has(c)) {
            done.add(c);
            const d = c.normalized ? (c.array instanceof Uint16Array ? 65535 : c.array instanceof Uint8Array ? 255 : 1) : 1;
            const a = new Float32Array(c.count * c.itemSize);
            for (let i = 0; i < c.count; i++) {
              a[i * c.itemSize] = srgb(c.getX(i) / d); a[i * c.itemSize + 1] = srgb(c.getY(i) / d); a[i * c.itemSize + 2] = srgb(c.getZ(i) / d);
              if (c.itemSize === 4) a[i * 4 + 3] = c.getW(i) / d;
            }
            const n = new T.BufferAttribute(a, c.itemSize); x.geometry.setAttribute('color', n); done.add(n);
          }
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => {
          const a = acts[c.name] = mixer.clipAction(c);
          if (c.name === 'Wave' || c.name === 'Bow') { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
        });
        mixer.addEventListener('finished', () => play('Idle', 0.35));
        g.add(f.scene); play('Idle', 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('人物を読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  }
  Models.woman = (o) => make('woman', o);
  Models.man = (o) => make('man', o);
})(typeof window !== 'undefined' ? window : globalThis);
