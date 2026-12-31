/* 青いジャージの男の子（メガネ・骨入り）（Three.js グローバル THREE 用。r128 で確認）  2026-12-31
   Models.jerseyBoy() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.75（1 = 1m）。約4.4万ポリゴン。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.jerseyBoy(); scene.add(p);
     p.getObjectByName('Glasses').visible = false;   // メガネを外す（頭の骨についている）
     p.getObjectByName('Outline').visible = false;   // 黒い輪郭線を消す（約2.4万ポリゴンになる）
     Models.jerseyBoy({ dim: 0.7 })  // 照明が強いページで 色をおさえる
   動きは入っていない（Aポーズ）。骨の名前は Hips・Spine・Chest・Neck・Head・LeftUpperArm など、人型の標準の名前（megane-girl と同じ）。 */
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const OLD = parseInt(T.REVISION, 10) < 152;
  Models.jerseyBoy = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData;
    // たて長の画面では ボタンが上をふさぐので、少し下に小さめに映す
    const tall = root.innerHeight > root.innerWidth * 1.3;
    u.view = tall ? { dist: 3.7, target: [0, 0.92, 0], dir: [0.4, 0.12, 1] } : { dist: 3.8, target: [0, 0.88, 0], dir: [0.4, 0.12, 1] };
    u.ready = new Promise((ok, ng) => new T.GLTFLoader().load(new URL('jersey-boy.glb?v=20261231a', BASE).href, ok, undefined, ng)).then((f) => {
      const done = new Set();
      f.scene.traverse((x) => {
        if (!x.isMesh) return;
        x.frustumCulled = false;
        const m = x.material; if (done.has(m)) return; done.add(m);
        // r128 で outputEncoding を指定していないページでは、画面に出る色へ先に直す（o.srgb:true なら変えない）
        if (OLD && !o.srgb) {
          if (m.map) { [m.map, m.emissiveMap].forEach((t) => { if (t) { t.encoding = T.LinearEncoding; t.needsUpdate = true; } }); m.needsUpdate = true; } else m.color.convertLinearToSRGB();
        }
        if (o.dim) m.color.multiplyScalar(o.dim);
        if (m.map) m.map.anisotropy = 4;
      });
      g.add(f.scene); return g;
    });
    u.ready.catch((e) => console.error('ジャージの男の子を読みこめませんでした', e));
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
