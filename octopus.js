/* タコ（骨入り・動きつき）（Three.js グローバル THREE 用。r128 で確認）  2026-12-25
   Models.octopus() で THREE.Group を返す。正面が +z、高さ 約2.4、足を広げると 幅 約5。
   約4万6千ポリゴン、約1.8MB。先に GLTFLoader を読みこんでおく。ゲーム「タコ、とぶ。」の主人公。
   使い方：
     const p = Models.octopus(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('swim');   // 'idle' すわる／'swim' およぐ／'reach' ためて のびる／'dance' おどる
   骨の名前：body（からだ）, mantle（あたま）, arm0_0〜arm7_7（8本の腕に 8つずつ）, eyeL/eyeR（目玉）, lidL/lidR（まぶた）
   ※ 3Dソフト用は octopus.glb（動きも入っています）
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  Models.octopus = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null, want = 'idle';
    const play = (k, fade) => {
      want = k; const a = acts[k]; if (!a || a === cur) return;
      a.reset().play(); if (cur) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['idle', 'すわる'], ['swim', 'およぐ'], ['reach', 'ためて のびる'], ['dance', 'おどる']];
    u.act = (k) => play(k, 0.35);
    u.view = { dist: 8.6, target: [0, 1.15, 0], dir: [0.35, 0.28, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer) mixer.update(dt);
    };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('octopus.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL('octopus.glb?v=20261225a', BASE).href, (f) => {
        const done = new Set();
        f.scene.traverse((x) => {
          if (!x.isMesh) return;
          x.frustumCulled = false;
          const c = x.geometry.attributes.color;
          // r128 で outputEncoding を指定していないページでは、画面に出る色へ先に直す（o.srgb:true なら変えない）
          if (OLD && !o.srgb && c && !done.has(c.array)) {
            done.add(c.array);
            const m = c.normalized ? 65535 : 1;
            for (let i = 0; i < c.array.length; i++) if (i % 4 !== 3) c.array[i] = srgb(c.array[i] / m) * m;
            c.needsUpdate = true;
          }
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => { acts[c.name] = mixer.clipAction(c); });
        g.add(f.scene); const w = want; cur = null; play(w, 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('タコを読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
