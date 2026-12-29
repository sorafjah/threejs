/* 黒スーツのおじさん（ゲーム用・骨入り・動きつき）（Three.js グローバル THREE 用。r128 で確認）  2026-12-29
   Models.ojisanGame() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.83（1 = 1m）。
   約1万8千ポリゴン、約1.3MB、素材1つ、画像は 1024px 2枚と 512px 1枚。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.ojisanGame(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Walk');   // 'Idle' 立つ／'Walk' 歩く／'Run' 走る
   動きは その場で足ぶみする形。足がすべらない速さは 歩く 1.25、走る 3.5（1秒あたり）。
     p.position.z += p.userData.moveSpeed * dt;   // 今の動きに合った速さ
   骨の名前：hips, spine, chest, neck, head, clav/arm/fore/hand/fing + L・R, leg/shin/foot/toe + L・R, coatF/coatB + L・R（上着のすそ）
   ※ 3Dソフト用は ojisan-game.glb（動きも入っています）。飾って見る用の細かい版は ojisan.js
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  const SPEED = { Idle: 0, Walk: 1.25, Run: 3.5 };
  Models.ojisanGame = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null, want = 'Idle';
    const play = (k, fade) => {
      if (!(k in SPEED)) return;
      want = k; u.moveSpeed = SPEED[k];
      const a = acts[k]; if (!a || a === cur) return;
      a.reset().play(); if (cur) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Idle', '立つ'], ['Walk', '歩く'], ['Run', '走る']];
    u.moveSpeed = 0;
    u.act = (k) => play(k, 0.25);
    u.view = { dist: 3.9, target: [0, 0.92, 0], dir: [0.45, 0.12, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer) mixer.update(dt);
    };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('ojisan-game.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL('ojisan-game.glb?v=20261229b', BASE).href, (f) => {
        f.scene.traverse((x) => {
          if (!x.isMesh) return;
          x.frustumCulled = false;
          const m = x.material;
          // 映りこみ用の画像がないページでも ネクタイピンが まっ黒に ならないようにする
          m.metalness = 0.4;
          // r128 で outputEncoding を指定していないページでは、画像の色をそのまま出す（o.srgb:true なら変えない）
          if (OLD && !o.srgb && m.map) { m.map.encoding = T.LinearEncoding; m.map.needsUpdate = true; m.needsUpdate = true; }
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => { acts[c.name] = mixer.clipAction(c); });
        g.add(f.scene); const w = want; cur = null; play(w, 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('黒スーツのおじさん（ゲーム用）を読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
