/* 黒服の男（スーツ・サングラス・二丁の銃、骨入り）（Three.js グローバル THREE 用。r128 で確認）  2026-12-25
   Models.suitMan() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.8。
   約3万ポリゴン、約1.5MB。先に GLTFLoader を読みこんでおく。ゲーム「黒服の夜」の主人公。
   使い方：
     const p = Models.suitMan(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Dodge');   // 'Idle' 立つ／'Run' 走る／'Shoot' 撃つ／'Dodge' よける／'Kick' パンチ・けり／'Flip' 宙返り／'Pose' 決めポーズ
     Models.suitMan({ guns: false })   // 銃なし
   ※ 3Dソフト用は suit-man.glb（動きも入っています）
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  Models.suitMan = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null;
    const play = (k, fade) => {
      const a = acts[k]; if (!a || (a === cur && a.isRunning() && a.loop !== T.LoopOnce)) return;
      const same = a === cur;
      a.reset().play(); if (cur && !same) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Idle', '立つ'], ['Run', '走る'], ['Shoot', '撃つ'], ['Dodge', 'よける'], ['Kick', 'パンチ・けり'], ['Flip', '宙返り'], ['Pose', '決めポーズ']];
    u.act = (k) => play(k, 0.12);
    u.view = { dist: 5.6, target: [0, 1.25, 0], dir: [0.5, 0.12, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer) mixer.update(dt);
    };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('suit-man.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL('suit-man.glb?v=20261225a', BASE).href, (f) => {
        const done = new Set();
        f.scene.traverse((x) => {
          if (/^gun/.test(x.name) && o.guns === false) x.visible = false;
          if (!x.isMesh) return;
          x.frustumCulled = false;
          const c = x.geometry.attributes.color, m = x.material;
          // 映りこみ用の画像がないページでも 金属が まっ黒に ならないようにする
          if (!done.has(m)) { done.add(m); m.side = T.DoubleSide; if (m.metalness > 0.4) m.metalness = 0.4; }
          // r128 で outputEncoding を指定していないページでは、画面に出る色へ先に直す（o.srgb:true なら変えない）
          if (OLD && !o.srgb && c && !done.has(c.array)) {
            done.add(c.array);
            for (let i = 0; i < c.array.length; i++) c.array[i] = srgb(c.array[i]);
            c.needsUpdate = true;
          }
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => {
          const a = acts[c.name] = mixer.clipAction(c);
          if (c.name !== 'Idle' && c.name !== 'Run') { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
        });
        mixer.addEventListener('finished', (e) => { if (e.action === cur) play('Idle', 0.3); });
        g.add(f.scene); play('Idle', 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('黒服の男を読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
