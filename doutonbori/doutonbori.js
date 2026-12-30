/* 道頓堀の町（Three.js グローバル THREE 用。r128 で確認）  2026-12-30
   Models.doutonbori() で THREE.Group を返す。100分の1の模型（1 = 100m、約8.1×5.6）。先に GLTFLoader と MeshoptDecoder を読みこんでおく。
   これは見るだけ用。ゲームに置くときは https://github.com/sorafjah/maps/tree/main/doutonbori の town.js を使う（1軒ずつ壊せる、当たり判定つき）
   建物・道：「3D都市モデル（Project PLATEAU）大阪市（2025年度）」（国土交通省）を加工して作成／地面：「地理院タイル」（国土地理院）を加工して作成／川・橋など：© OpenStreetMap contributors
*/
(function (root) {
  const T = root.THREE, Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  Models.doutonbori = () => {
    const g = new T.Group(), u = g.userData;
    u.view = { dist: 9.6, target: [0, 0.1, 0.1], dir: [-0.9, 0.62, 0.16] }; u.update = () => {};
    const c = document.createElement('div'); c.textContent = '国土交通省 PLATEAU ／ 国土地理院 ／ © OpenStreetMap contributors の データを加工';
    c.style.cssText = 'position:fixed;left:8px;bottom:6px;font:11px "BIZ UDPGothic",sans-serif;color:#456;z-index:4;pointer-events:none'; document.body.appendChild(c); u.dispose = () => c.remove();
    u.ready = new Promise((ok, ng) => {
      const L = new T.GLTFLoader(); L.setMeshoptDecoder(root.MeshoptDecoder);
      L.load(new URL('view.glb?v=20261230a', BASE).href, (f) => {
        const s = f.scene, seen = new Set(); s.scale.multiplyScalar(0.01); s.rotation.y = Math.PI; s.position.set(0.6, 0, -0.19);   // 川のある北側を手前に
        s.traverse((x) => { if (!x.isMesh || seen.has(x.material)) return; const o = x.material; seen.add(o); if (o.map) { o.color.setScalar(0.6); o.map.encoding = T.LinearEncoding; o.map.anisotropy = 4; o.map.needsUpdate = true; } else o.color.setRGB(0.27, 0.43, 0.40); o.needsUpdate = true; });
        g.add(s); ok(g);
      }, undefined, ng);
    });
    return g;
  };
})(window);
