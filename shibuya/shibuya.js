/* 渋谷の町（3Dモデルズの表示用。Models.shibuya()。先に GLTFLoader を読みこむ）
   建物：3D都市モデル（Project PLATEAU）東京23区（国土交通省、CC BY 4.0）を indigo-lab のベクトルタイル経由で加工／地面の高さ：国土地理院の標高データを加工（Mira190/blue-hour の terrain.json 経由）／道路・横断歩道：© OpenStreetMap contributors（ODbL） */
(function (root) {
  const T = root.THREE, Models = root.Models || (root.Models = {});
  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  Models.shibuya = () => {
    const g = new T.Group(), u = g.userData;
    u.view = { dist: 11, target: [0, 0.3, 0], dir: [0.5, 0.7, 0.75] }; u.update = () => {};
    const c = document.createElement('div'); c.textContent = '国土交通省 PLATEAU ／ 国土地理院 ／ © OpenStreetMap contributors の データを加工';
    c.style.cssText = 'position:fixed;left:8px;bottom:6px;font:11px "BIZ UDPGothic",sans-serif;color:#456;z-index:4;pointer-events:none'; document.body.appendChild(c); u.dispose = () => c.remove();
    new T.GLTFLoader().load(new URL('shibuya.glb?v=1', BASE).href, (f) => { const s = f.scene; s.scale.multiplyScalar(0.01); g.add(s); });
    return g;
  };
})(window);
