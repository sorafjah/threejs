/* 黒スーツのおじさん（リアル）（Three.js グローバル THREE 用。r128 で確認）  2026-12-29
   Models.ojisan() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.83。骨と動きはなし。
   約54万ポリゴン（大きいのでゲームでは重め）。先に GLTFLoader と MeshoptDecoder を読みこんでおく。
   ※ きれいな表示ページは ojisan/。3Dソフト用は ojisan/ojisan-3dsoft.glb
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  Models.ojisan = () => {
    const g = new T.Group(), u = g.userData;
    u.view = { dist: 4.0, target: [0, 0.92, 0], dir: [0.18, 0.08, 1] };
    u.update = () => {};
    u.ready = new Promise((ok, ng) => {
      const L = new T.GLTFLoader();
      L.setMeshoptDecoder(root.MeshoptDecoder);
      L.load(new URL('ojisan/ojisan.glb', BASE).href, (f) => {
        const done = new Set();
        f.scene.traverse((x) => {
          if (!x.isMesh) return;
          x.frustumCulled = false;
          // このページは outputEncoding を指定しないので、色を画面の色に直す
          const m = x.material, c = x.geometry.attributes.color;
          if (!done.has(m)) { done.add(m); const k = m.color; k.setRGB(srgb(k.r), srgb(k.g), srgb(k.b)).multiplyScalar(0.9); if (m.map) { m.map.encoding = T.LinearEncoding; m.map.needsUpdate = true; } m.needsUpdate = true; }
          if (c) {
            const d = c.normalized ? (c.array instanceof Uint16Array ? 65535 : c.array instanceof Uint8Array ? 255 : 1) : 1;
            const a = new Float32Array(c.count * c.itemSize);
            for (let i = 0; i < c.count; i++) {
              a[i * c.itemSize] = srgb(c.getX(i) / d); a[i * c.itemSize + 1] = srgb(c.getY(i) / d); a[i * c.itemSize + 2] = srgb(c.getZ(i) / d);
              if (c.itemSize === 4) a[i * 4 + 3] = c.getW(i) / d;
            }
            x.geometry.setAttribute('color', new T.BufferAttribute(a, c.itemSize));
          }
        });
        g.add(f.scene); ok(g);
      }, undefined, (e) => { console.error('おじさんを読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
