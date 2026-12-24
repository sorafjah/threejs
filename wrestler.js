/* プロレスラー（ローポリ・骨入り）（Three.js グローバル THREE 用。r128 で確認）  2026-12-24
   Models.wrestler() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約2.0。
   約3,200ポリゴン。wrestler.glb を読みこむので、先に GLTFLoader を読みこんでおく。
   使い方：
     const w = Models.wrestler(); scene.add(w);
     毎フレーム w.userData.update(経過秒);
     w.userData.act('Lariat');   // 'Idle' かまえ／'Walk' あるく／'Lariat'／'Dropkick'／'Victory'
   読みこみ完了は w.userData.ready（Promise）。
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const URL_ = new URL('wrestler.glb?v=20261224e', (document.currentScript && document.currentScript.src) || location.href).href;
  Models.wrestler = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null;
    const play = (k, fade) => {
      const a = acts[k]; if (!a || (a === cur && a.isRunning())) return;
      a.reset().play(); if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Idle', 'かまえ'], ['Walk', 'あるく'], ['Lariat', 'ラリアット'], ['Dropkick', 'ドロップキック'], ['Victory', '勝利ポーズ']];
    u.act = (k) => play(k, 0.15);
    u.view = { dist: 6, target: [0, 1.0, 0.2], dir: [0.5, 0.2, 0.84] };
    u.update = (t) => { const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t; if (mixer) mixer.update(dt); };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('wrestler.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(URL_, (f) => {
        // 色を画像ふうの見た目にそろえる（outputEncoding を指定しないページ向け。o.srgb:true なら変えない）
        if (parseInt(T.REVISION, 10) < 152 && !o.srgb) f.scene.traverse((x) => {
          const c = x.isMesh && x.geometry.attributes.color; if (!c) return;
          const a = new Float32Array(c.count * 3), s = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
          const d = c.normalized ? (c.array instanceof Uint16Array ? 65535 : 255) : 1;   // r128 は getX が正規化を戻さない
          for (let i = 0; i < c.count; i++) { a[i * 3] = s(c.getX(i) / d); a[i * 3 + 1] = s(c.getY(i) / d); a[i * 3 + 2] = s(c.getZ(i) / d); }
          x.geometry.setAttribute('color', new T.BufferAttribute(a, 3));
        });
        f.scene.traverse((x) => { if (x.isMesh) x.frustumCulled = false; });
        mixer = new T.AnimationMixer(f.scene);
        f.animations.forEach((c) => {
          const a = acts[c.name] = mixer.clipAction(c);
          if (c.name !== 'Idle' && c.name !== 'Walk') { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
        });
        mixer.addEventListener('finished', () => play('Idle', 0.25));
        g.add(f.scene); play('Idle', 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('レスラーを読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
