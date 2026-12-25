/* ダンサー リコ・ガク（骨入り・顔つき・踊りの動き20種類）（Three.js グローバル THREE 用。r128 で確認）  2026-12-25
   Models.dancerRiko() / Models.dancerGaku() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.8。
   約1万5千ポリゴン。先に GLTFLoader を読みこんでおく。ダンスゲーム「オドリバ」の主人公。
   使い方：
     const p = Models.dancerRiko(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Kick');        // 動きの名前は下の ACTS
     p.userData.face(1);            // 0 ふつう／1 にっこり／2 ウインク／3 キリッ
     Models.dancerRiko({ outline: false })   // ふちどりなし
   動きは 1拍 = 0.5秒（テンポ120）。別の曲に合わせるときは p.userData.speed = テンポ / 120;
   ※ 3Dソフト用は dancer-riko.glb / dancer-gaku.glb（動きも入っています）
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const REV = parseInt(T.REVISION, 10), OLD = REV < 152;
  const LOOP = ['Groove', 'Step', 'Knees', 'Wave', 'Pump'];
  const ACTS = [['Groove', 'ゆったり'], ['Step', 'ステップ'], ['Knees', 'もも上げ'], ['Wave', '手をふる'], ['Pump', 'こぶし'], ['Lunge', 'ランジ'], ['Point', 'ポイント'], ['Kick', 'キック'], ['Turn', 'ターン'], ['Star', 'ジャンプ'], ['Fist', 'つき上げ'], ['Fever', 'フィーバー'], ['Squat', 'スクワット'], ['Floor', '床タッチ'], ['LowLunge', '低いランジ'], ['Clap', '手びょうし'], ['Dab', 'ダブ'], ['Spin', 'スピン'], ['Backflip', '宙返り'], ['Pose', '決めポーズ']];
  const MAIN = ['Step', 'Wave', 'Kick', 'Turn', 'Star', 'Floor', 'Spin', 'Backflip', 'Pose'];   // 3D表示のボタンに出すもの
  let ramp = null;
  const toonRamp = () => {
    if (ramp) return ramp;
    ramp = new T.DataTexture(new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
    ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true; return ramp;
  };
  function make(name, o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null, base = 'Groove', faceTex = null, faceNo = 0;
    const play = (k, fade) => {
      const a = acts[k]; if (!a || (a === cur && a.loop !== T.LoopOnce && a.isRunning())) return;
      const same = a === cur; a.reset().play(); if (cur && !same) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = ACTS.filter((a) => MAIN.includes(a[0])); u.allActions = ACTS; u.speed = 1;
    u.act = (k) => { if (LOOP.includes(k)) base = k; play(k, 0.09); };
    u.face = (i) => { faceNo = i; if (faceTex) faceTex.offset.set(i % 2 * 0.5, i > 1 ? 0.5 : 0); };
    u.view = { dist: 4.9, target: [0, 1.0, 0], dir: [0.35, 0.12, 1] };
    u.update = (t) => { const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; if (mixer) mixer.update(dt * u.speed); };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('dancer.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL('dancer-' + name + '.glb?v=20261225a', BASE).href, (f) => {
        const raw = OLD && !o.srgb, line = 0x180a2b, ms = [];
        f.scene.traverse((x) => { if (x.isSkinnedMesh) ms.push(x); });
        ms.forEach((x) => {
          x.frustumCulled = false;
          const m = x.material, p = { color: m.color, map: m.map, gradientMap: toonRamp() };
          // r128 で outputEncoding を指定していないページでは、画面に出る色へ先に直す（o.srgb:true なら変えない）
          // 明かりが強い表示ページに合わせて、少し おさえる
          if (raw) { p.color = m.color.clone().convertLinearToSRGB().multiplyScalar(0.74); if (m.map) m.map.encoding = T.LinearEncoding; }
          if (m.map) { faceTex = m.map; u.face(faceNo); }
          x.material = new T.MeshToonMaterial(p); if (REV < 129) x.material.skinning = true;
          if (o.outline === false) return;
          const om = new T.MeshBasicMaterial({ color: line, side: T.BackSide }); if (REV < 129) om.skinning = true;
          om.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.0065;'); };
          const l = new T.SkinnedMesh(x.geometry, om); l.bind(x.skeleton, x.bindMatrix); l.frustumCulled = false; x.parent.add(l);
        });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => { const a = acts[c.name] = mixer.clipAction(c); if (!LOOP.includes(c.name)) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; } });
        mixer.addEventListener('finished', (e) => { if (e.action === cur && cur !== acts.Pose) play(base, 0.2); });
        g.add(f.scene); play('Groove', 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('ダンサーを読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  }
  Models.dancerRiko = (o) => make('riko', o);
  Models.dancerGaku = (o) => make('gaku', o);
})(typeof window !== 'undefined' ? window : globalThis);
