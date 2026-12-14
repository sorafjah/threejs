/* キャタピラロボ（Three.js r128 グローバル THREE 用）  2026-12-13 イラスト版
   Models.tankBot() で THREE.Group を返す。
   ・下：オリーブ色の戦車の車体。キャタピラは「うしろの歯車（起動輪）・前の誘導輪・転輪4つ」に
     まきついた形で、1枚1枚の板が本当に回る。左右べつべつに動くので、その場で回転もできる
   ・上：人型ロボ（光る水色のバイザー、大きな肩、ピストンの見える腕、3本ツメのクロー）。腰から上が回る
   ・正面は +z、足元が y=0。全長 約3、高さ 約3.3

   使い方（プレビュー）：
     const bot = Models.tankBot(); scene.add(bot);
     毎フレーム bot.userData.update(経過秒);   // 何もしなければ自動デモ

   使い方（ゲーム）：
     bot.userData.mode = 'game';        // 自動デモを止める（車体の移動・回転はゲーム側で）
     bot.userData.input.move = -1〜1;   // 前進・後退（キャタピラの回る速さ）
     bot.userData.input.turn = -1〜1;   // 旋回（+1 で左まわり。左右のキャタピラが逆に回る）
     bot.userData.input.waist = 角度;   // 上半身の向き（ラジアン、0が正面）
     bot.userData.input.grab = 0〜1;    // クローを閉じる（1で閉じる）
     bot.userData.drive(左の進んだ距離, 右の進んだ距離);  // 実際に動いた距離でキャタピラを回したいとき
     bot.userData.speed                // input.move=1 のときの前進速さ（m/秒）。ゲームで車体を動かす目安
     bot.userData.parts.clawL / clawR  // クローの先（つかむ位置）
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});

  const M = (color, o) =>
    new T.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.62, metalness: 0.3 }, o || {}));
  const glowM = (color) => new T.MeshBasicMaterial({ color });

  function mesh(geo, mat, x, y, z, p) { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (p) p.add(m); return m; }
  const box = (w, h, d, mat, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, p);
  const grp = (x, y, z, p) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (p) p.add(g); return g; };
  const rot = (m, x, y, z) => { m.rotation.set(x || 0, y || 0, z || 0); return m; };
  function discX(r, w, mat, x, y, z, p, sides) { const g = new T.CylinderGeometry(r, r, w, sides || 12); g.rotateZ(Math.PI / 2); return mesh(g, mat, x, y, z, p); }
  function cylY(r1, r2, h, mat, x, y, z, p, sides) { return mesh(new T.CylinderGeometry(r1, r2, h, sides || 10), mat, x, y, z, p); }
  function rod(a, b, r, mat, p, sides) {
    const d = new T.Vector3().subVectors(b, a);
    const m = mesh(new T.CylinderGeometry(r, r, d.length(), sides || 6), mat, 0, 0, 0, p);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  function hose(pts, r, mat, p) {
    const curve = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(q[0], q[1], q[2])));
    return mesh(new T.TubeGeometry(curve, 12, r, 5, false), mat, 0, 0, 0, p);
  }
  // いくつかの箱をくっつけて1つの形にする（キャタピラの板用）
  function merge(geos) {
    const pos = [], nor = [];
    geos.forEach((g) => {
      const n = g.index ? g.toNonIndexed() : g;
      pos.push(...n.attributes.position.array);
      nor.push(...n.attributes.normal.array);
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    return out;
  }
  const bx = (w, h, d, x, y, z, ry) => { const g = new T.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };

  // 円（車輪）をまとめて外側からまくベルトの道すじ（z,y 平面の凸包）
  function beltPath(circles, off) {
    const pts = [];
    circles.forEach((c) => { for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([c.z + (c.r + off) * Math.cos(a), c.y + (c.r + off) * Math.sin(a)]); } });
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    pts.forEach((p) => { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    const poly = lo.slice(0, -1).concat(up.slice(0, -1));          // 反時計まわり（下の辺は +z へ進む）
    const cum = [0];
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const P = cum[poly.length];
    function at(s, out) {
      s = ((s % P) + P) % P;
      let lo2 = 0, hi = poly.length;
      while (hi - lo2 > 1) { const m = (lo2 + hi) >> 1; if (cum[m] <= s) lo2 = m; else hi = m; }
      const a = poly[lo2], b = poly[(lo2 + 1) % poly.length], k = (s - cum[lo2]) / (cum[lo2 + 1] - cum[lo2]);
      // 角度はとなりの辺となめらかにつなぐ
      const pa = poly[(lo2 - 1 + poly.length) % poly.length], pb = poly[(lo2 + 2) % poly.length];
      const t0 = Math.atan2(b[1] - pa[1], b[0] - pa[0]), t1 = Math.atan2(pb[1] - a[1], pb[0] - a[0]);
      let dt = t1 - t0; while (dt > Math.PI) dt -= 2 * Math.PI; while (dt < -Math.PI) dt += 2 * Math.PI;
      out.z = a[0] + (b[0] - a[0]) * k; out.y = a[1] + (b[1] - a[1]) * k; out.ang = t0 + dt * k;
      return out;
    }
    return { P, at, poly };
  }

  function tankBot() {
    const C = {
      olive: M(0x66735a), oliveD: M(0x4f5a46), oliveL: M(0x7a866b),
      metal: M(0x6a6e72, { metalness: 0.6, roughness: 0.45 }), chrome: M(0xb4b9be, { metalness: 0.85, roughness: 0.25 }),
      dark: M(0x2c2f31, { metalness: 0.4, roughness: 0.6 }), rubber: M(0x1c1d1e, { metalness: 0.1, roughness: 0.9 }),
      steel: M(0x3d4042, { metalness: 0.65, roughness: 0.5 }), red: M(0x8a3a2c, { roughness: 0.7, metalness: 0.1 }),
      cyan: glowM(0x6ff8ff), amber: glowM(0xffc060), white: glowM(0xfff6e0), orange: glowM(0xff9a30),
    };
    const g = new T.Group();
    const body = grp(0, 0, 0, g);           // 車体＋上半身（ゆれる）
    const under = grp(0, 0, 0, g);          // キャタピラまわり（地面につく）

    // ================= キャタピラ =================
    const TX = 0.82, TW = 0.4;
    const SPR = { z: -1.2, y: 0.56, r: 0.27 }, IDL = { z: 1.22, y: 0.52, r: 0.24 };
    const RW = [-0.72, -0.24, 0.24, 0.72].map((z) => ({ z, y: 0.29, r: 0.2 }));
    const path = beltPath([SPR, IDL].concat(RW), 0.035);
    const N = Math.round(path.P / 0.165);
    // 板1枚（外がわが -y、進む向きが z）
    const linkGeo = merge([
      bx(TW, 0.045, 0.13, 0, 0, 0),                                   // 板
      bx(0.19, 0.035, 0.035, 0.085, -0.035, 0, 0.45),                 // くの字の滑り止め
      bx(0.19, 0.035, 0.035, -0.085, -0.035, 0, -0.45),
      bx(0.06, 0.06, 0.07, 0, 0.045, 0),                              // 内がわのガイド
      bx(TW + 0.04, 0.03, 0.03, 0, 0.0, 0.07),                        // ピン
    ]);
    const tracks = [1, -1].map((side) => {
      const im = new T.InstancedMesh(linkGeo, C.steel, N);
      im.position.x = side * TX;
      under.add(im);
      return { side, im, d: 0, wheels: [] };
    });
    // 車輪
    function roadWheel(r, p) {
      const w = grp(0, 0, 0, p);
      discX(r, 0.13, C.rubber, 0, 0, 0, w, 14);
      discX(r * 0.82, 0.15, C.olive, 0, 0, 0, w, 14);
      discX(r * 0.3, 0.18, C.metal, 0, 0, 0, w, 8);
      for (let b = 0; b < 6; b++) { const a = (b / 6) * Math.PI * 2; discX(0.022, 0.17, C.dark, 0, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, w, 6); }
      return w;
    }
    function sprocket(r, p) {
      const w = grp(0, 0, 0, p);
      discX(r * 0.9, 0.16, C.olive, 0, 0, 0, w, 16);
      discX(r * 0.35, 0.2, C.metal, 0, 0, 0, w, 8);
      for (let b = 0; b < 12; b++) {                                   // 歯
        const a = (b / 12) * Math.PI * 2;
        [-1, 1].forEach((k) => rot(box(0.05, 0.1, 0.06, C.metal, k * 0.07, Math.cos(a) * r, Math.sin(a) * r, w), -a, 0, 0));
      }
      for (let b = 0; b < 6; b++) { const a = (b / 6) * Math.PI * 2 + 0.3; discX(0.035, 0.18, C.dark, 0, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, w, 6); }
      return w;
    }
    tracks.forEach((tr) => {
      const s = tr.side, x = s * TX;
      const sp = sprocket(SPR.r, under); sp.position.set(x, SPR.y, SPR.z); tr.wheels.push({ w: sp, r: SPR.r });
      const id = roadWheel(IDL.r, under); id.position.set(x, IDL.y, IDL.z); tr.wheels.push({ w: id, r: IDL.r });
      RW.forEach((c) => { const w = roadWheel(c.r, under); w.position.set(x, c.y, c.z); tr.wheels.push({ w, r: c.r }); });
      // 上の戻りローラー
      [-0.45, 0.45].forEach((z) => { const w = grp(x, 0.0, z, under); discX(0.07, 0.12, C.metal, 0, 0, 0, w, 10); w.position.y = path.at(0, {}).y; tr.wheels.push({ w, r: 0.07 }); });
      // 転輪をつなぐサスペンションのうで（内がわ）
      [[-0.72, -0.24], [0.24, 0.72]].forEach(([a, b]) => {
        const arm = box(0.06, 0.07, Math.abs(b - a) + 0.1, C.oliveD, x - s * 0.13, 0.36, (a + b) / 2, under);
        arm.rotation.x = 0.0;
        discX(0.07, 0.1, C.metal, x - s * 0.13, 0.44, (a + b) / 2, under, 8);
      });
    });
    // 戻りローラーの高さ：上の辺の下側にふれる位置
    {
      const pTop = { z: 0, y: 0, ang: 0 };
      let best = -1;
      for (let s = 0; s < path.P; s += 0.01) { path.at(s, pTop); if (Math.abs(pTop.z) < 0.02 && pTop.y > best) best = pTop.y; }
      tracks.forEach((tr) => tr.wheels.slice(-2).forEach(({ w }) => { w.position.y = best - 0.035 - 0.07 - 0.03; }));
    }
    const tmpP = { z: 0, y: 0, ang: 0 }, mtx = new T.Matrix4();
    function placeTrack(tr) {
      for (let i = 0; i < N; i++) {
        path.at((i * path.P) / N - tr.d, tmpP);
        mtx.makeRotationX(Math.atan2(-Math.sin(tmpP.ang), Math.cos(tmpP.ang)));
        mtx.setPosition(0, tmpP.y, tmpP.z);
        tr.im.setMatrixAt(i, mtx);
      }
      tr.im.instanceMatrix.needsUpdate = true;
      tr.wheels.forEach(({ w, r }) => { w.rotation.x = tr.d / (r + 0.035); });
    }

    // ---- キャタピラの内がわの板（車輪のうしろをふさぐ）と、車体の下の板 ----
    {
      const inner = beltPath([SPR, IDL].concat(RW), -0.06);
      const sh = new T.Shape();
      inner.poly.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
      const pg = new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false });
      pg.translate(0, 0, -0.08); pg.rotateY(-Math.PI / 2);
      [1, -1].forEach((s) => {
        mesh(pg, C.oliveD, s * 0.7, 0, 0, under);
        // 板の上に補強のリブ
        [-0.96, -0.48, 0, 0.48, 0.96].forEach((z) => box(0.05, 0.2, 0.07, C.dark, s * 0.78, 0.55, z, under));
        box(0.05, 0.06, 2.5, C.dark, s * 0.78, 0.2, 0.0, under);
      });
      box(1.3, 0.34, 2.3, C.oliveD, 0, 0.36, -0.1, under);                                 // 下の板
    }

    // ================= 車体 =================
    const hull = grp(0, 0, 0, body);
    // 横から見た形（前がななめ）を左右にのばす
    const prof = new T.Shape();
    [[-1.42, 0.52], [1.2, 0.52], [1.5, 0.74], [1.42, 0.98], [-1.28, 0.98], [-1.48, 0.86]].forEach(([z, y], i) => (i ? prof.lineTo(z, y) : prof.moveTo(z, y)));
    const hg = new T.ExtrudeGeometry(prof, { depth: 1.24, bevelEnabled: false });
    hg.translate(0, 0, -0.62); hg.rotateY(-Math.PI / 2);
    mesh(hg, C.olive, 0, 0, 0, hull);
    // キャタピラの上のフェンダー（左右）
    [1, -1].forEach((s) => {
      const f = new T.Shape();
      [[-1.5, 0.9], [1.4, 0.9], [1.62, 0.78], [1.62, 0.84], [1.42, 1.0], [-1.45, 1.0]].forEach(([z, y], i) => (i ? f.lineTo(z, y) : f.moveTo(z, y)));
      const fg = new T.ExtrudeGeometry(f, { depth: 0.5, bevelEnabled: false });
      fg.translate(0, 0, -0.25); fg.rotateY(-Math.PI / 2);
      mesh(fg, C.oliveL, s * 0.86, 0, 0, hull);
      box(0.08, 0.2, 2.6, C.olive, s * 1.08, 0.82, -0.02, hull);                       // 横のスカート
      [-0.9, -0.1, 0.7].forEach((z) => box(0.05, 0.05, 0.5, C.oliveD, s * 1.12, 0.82, z, hull));
      // 横の装甲ボックス（イラストの左右の箱）
      box(0.42, 0.34, 0.62, C.olive, s * 0.85, 1.17, 0.55, hull);
      box(0.44, 0.05, 0.64, C.oliveD, s * 0.85, 1.36, 0.55, hull);
      [-1, 1].forEach((k) => box(0.03, 0.03, 0.66, C.oliveD, s * 0.85 + k * 0.12, 1.36, 0.55, hull).rotation.y = k * 0.5);   // X の板
      // ライト（前）
      const lp = grp(s * 0.72, 1.02, 1.42, hull);
      box(0.36, 0.16, 0.14, C.oliveD, 0, 0, 0, lp);
      discX(0.045, 0.02, C.amber, -0.07, 0, 0.075, lp, 10).rotation.set(0, Math.PI / 2, 0);
      discX(0.045, 0.02, C.white, 0.07, 0, 0.075, lp, 10).rotation.set(0, Math.PI / 2, 0);
      // けん引フック
      const hook = mesh(new T.TorusGeometry(0.07, 0.02, 6, 10), C.metal, s * 0.38, 0.6, 1.47, hull);
      hook.rotation.y = Math.PI / 2;
    });
    // 甲板の部品
    box(1.2, 0.05, 0.5, C.oliveD, 0, 1.0, 1.05, hull);                                   // ハッチ
    [-1, 1].forEach((k) => rot(box(0.03, 0.03, 0.62, C.olive, 0, 1.03, 1.05, hull), 0, k * 0.8, 0));
    box(0.18, 0.04, 0.05, C.metal, 0.35, 1.04, 0.9, hull);                               // とって
    rot(box(1.24, 0.12, 0.14, C.oliveD, 0, 0.62, 1.38, hull), 0.6, 0, 0);               // 前の下の板
    // エンジン（うしろ左）
    const eng = grp(0.42, 1.12, -0.95, hull);
    box(0.62, 0.28, 0.6, C.metal, 0, 0, 0, eng);
    for (let i = 0; i < 6; i++) box(0.5, 0.02, 0.03, C.dark, 0, 0.145, -0.22 + i * 0.09, eng);   // グリル
    discX(0.12, 0.6, C.metal, 0, 0.0, 0.36, eng, 10);
    const exh = grp(0.22, 0.1, -0.22, eng);                                               // 排気管
    cylY(0.05, 0.05, 0.4, C.dark, 0, 0.2, 0, exh, 8);
    rot(cylY(0.05, 0.05, 0.14, C.dark, 0, 0.42, -0.04, exh, 8), -0.9, 0, 0);
    const exhTip = grp(0, 0.45, -0.12, exh);
    box(0.5, 0.2, 0.4, C.olive, -0.62, 1.1, -1.0, hull);                                  // うしろの箱
    for (let i = 0; i < 4; i++) box(0.36, 0.02, 0.03, C.dark, -0.62, 1.205, -1.12 + i * 0.08, hull);

    // ================= 上半身（腰から上が回る） =================
    const ring = grp(0, 0.98, -0.05, body);
    cylY(0.55, 0.6, 0.1, C.metal, 0, 0.05, 0, ring, 18);
    const waist = grp(0, 0.1, 0, ring);
    waist.scale.setScalar(1.12);
    cylY(0.42, 0.48, 0.14, C.oliveD, 0, 0.07, 0, waist, 12);
    // 腰（左右のドラム）
    box(0.5, 0.34, 0.46, C.olive, 0, 0.32, 0, waist);
    [-1, 1].forEach((s) => {
      discX(0.24, 0.22, C.metal, s * 0.36, 0.32, 0, waist, 14);
      discX(0.12, 0.25, C.dark, s * 0.36, 0.32, 0, waist, 10);
      box(0.12, 0.28, 0.3, C.oliveD, s * 0.22, 0.14, 0.05, waist).rotation.z = s * 0.3;   // 支え
    });
    // 背骨（ピストンとホース）
    cylY(0.12, 0.12, 0.5, C.chrome, 0, 0.72, 0, waist, 10);
    [-1, 1].forEach((s) => {
      rod(new T.Vector3(s * 0.16, 0.5, 0.08), new T.Vector3(s * 0.14, 1.0, 0.06), 0.045, C.metal, waist);
      rod(new T.Vector3(s * 0.16, 0.65, 0.08), new T.Vector3(s * 0.14, 0.95, 0.06), 0.026, C.chrome, waist);
    });
    hose([[0.1, 0.5, 0.18], [0.16, 0.75, 0.24], [0.12, 1.0, 0.2]], 0.025, C.red, waist);
    hose([[-0.1, 0.5, 0.18], [-0.16, 0.75, 0.22], [-0.1, 1.0, 0.18]], 0.022, C.dark, waist);
    box(0.4, 0.22, 0.34, C.olive, 0, 0.62, 0.02, waist);                                 // おなかの装甲
    box(0.3, 0.06, 0.3, C.oliveD, 0, 0.75, 0.04, waist);

    // むね
    const chest = grp(0, 1.02, 0, waist);
    box(1.12, 0.72, 0.72, C.olive, 0, 0.34, -0.04, chest);
    rot(box(0.62, 0.5, 0.16, C.olive, -0.28, 0.4, 0.31, chest), 0.08, -0.32, 0);         // 胸の装甲（V字）
    rot(box(0.62, 0.5, 0.16, C.olive, 0.28, 0.4, 0.31, chest), 0.08, 0.32, 0);
    rot(box(0.7, 0.16, 0.2, C.oliveD, 0, 0.08, 0.2, chest), -0.4, 0, 0);                 // 胸の下
    box(0.16, 0.13, 0.05, C.dark, 0.22, 0.2, 0.36, chest);                                // 六角形の通気口
    for (let i = 0; i < 4; i++) rot(box(0.13, 0.015, 0.02, C.metal, 0.22, 0.15 + i * 0.03, 0.39, chest), 0, 0, 0.5);
    [-1, 1].forEach((s) => {
      box(0.16, 0.14, 0.04, C.dark, s * 0.3, 0.62, 0.22, chest);                         // えりの横の通気口
      for (let i = 0; i < 4; i++) box(0.14, 0.015, 0.02, C.metal, s * 0.3, 0.58 + i * 0.028, 0.245, chest);
    });
    box(0.44, 0.12, 0.36, C.oliveD, 0, 0.66, 0.0, chest);                                 // えり
    box(0.9, 0.6, 0.24, C.oliveD, 0, 0.36, -0.48, chest);                                  // 背中
    rod(new T.Vector3(0.32, 0.6, -0.45), new T.Vector3(0.36, 1.35, -0.5), 0.012, C.dark, chest);   // アンテナ
    box(0.05, 0.08, 0.05, C.dark, 0.32, 0.62, -0.45, chest);

    // 首と頭
    const neck = grp(0, 0.72, 0.06, chest);
    cylY(0.07, 0.08, 0.2, C.chrome, 0, 0.08, 0, neck, 8);
    hose([[0.08, 0.0, 0.06], [0.12, 0.12, 0.12], [0.06, 0.24, 0.08]], 0.018, C.dark, neck);
    rod(new T.Vector3(-0.08, 0.0, 0.05), new T.Vector3(-0.06, 0.2, 0.06), 0.022, C.metal, neck);
    const head = grp(0, 0.24, 0.0, neck);
    head.scale.setScalar(1.18);
    box(0.36, 0.26, 0.42, C.olive, 0, 0.14, 0, head);
    const dome = mesh(new T.SphereGeometry(0.21, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), C.olive, 0, 0.26, -0.02, head);
    dome.scale.set(0.88, 0.55, 1.02);
    box(0.34, 0.1, 0.08, C.dark, 0, 0.16, 0.2, head);                                     // バイザーの黒
    box(0.24, 0.035, 0.03, C.cyan, 0, 0.16, 0.245, head);                                 // 光るバイザー
    box(0.08, 0.03, 0.06, C.cyan, 0, 0.36, 0.08, head);                                   // 頭の上のランプ
    rot(box(0.16, 0.12, 0.12, C.oliveD, 0, 0.0, 0.18, head), 0.3, 0, 0);                  // あご
    [-1, 1].forEach((s) => {
      discX(0.09, 0.06, C.metal, s * 0.2, 0.15, -0.02, head, 12);                          // 耳
      discX(0.04, 0.07, C.dark, s * 0.2, 0.15, -0.02, head, 8);
    });
    discX(0.022, 0.02, C.orange, -0.17, 0.06, 0.18, head, 8);
    rod(new T.Vector3(0.2, 0.2, -0.05), new T.Vector3(0.22, 0.62, -0.08), 0.01, C.dark, head);   // 頭のアンテナ

    // ================= 腕とクロー =================
    function arm(s) {
      const sh = grp(s * 0.74, 0.5, -0.02, chest);
      discX(0.27, 0.26, C.metal, 0, 0, 0, sh, 16);                                           // 肩の丸い関節
      discX(0.17, 0.3, C.olive, 0, 0, 0, sh, 12);
      box(0.2, 0.03, 0.02, C.dark, s * 0.112, 0, 0, sh).rotation.x = 0.7;                 // ネジのみぞ
      const pad = grp(s * 0.2, 0.14, 0, sh);                                              // 大きな肩アーマー
      box(0.52, 0.54, 0.62, C.olive, 0, 0, 0, pad);
      box(0.54, 0.08, 0.64, C.oliveD, 0, -0.23, 0, pad);
      rot(box(0.28, 0.1, 0.62, C.olive, -s * 0.14, 0.29, 0, pad), 0, 0, s * 0.5);
      box(0.03, 0.12, 0.03, C.metal, s * 0.04, 0.27, -0.12, pad);                          // とって
      box(0.03, 0.12, 0.03, C.metal, s * 0.04, 0.27, 0.12, pad);
      box(0.03, 0.03, 0.27, C.metal, s * 0.04, 0.33, 0, pad);
      box(0.02, 0.14, 0.16, C.dark, s * 0.18, 0.0, 0.05, pad);
      // 上腕
      const up = grp(s * 0.06, -0.1, 0, sh);
      box(0.38, 0.54, 0.44, C.olive, 0, -0.3, 0, up);
      box(0.4, 0.1, 0.46, C.oliveD, 0, -0.08, 0, up);
      rod(new T.Vector3(0, -0.1, 0.26), new T.Vector3(0, -0.52, 0.26), 0.045, C.chrome, up);
      // ひじ
      const el = grp(0, -0.6, 0, up);
      [-1, 1].forEach((k) => { discX(0.17, 0.08, C.metal, k * 0.22, 0, 0, el, 14); discX(0.07, 0.09, C.dark, k * 0.26, 0, 0, el, 8); });
      cylY(0.13, 0.13, 0.3, C.dark, 0, 0, 0, el).rotation.z = Math.PI / 2;
      // 前腕（ピストンが見える）
      box(0.4, 0.58, 0.4, C.olive, 0, -0.34, -0.03, el);
      box(0.42, 0.12, 0.42, C.oliveD, 0, -0.12, -0.03, el);
      [-1, 1].forEach((k) => {
        rod(new T.Vector3(k * 0.12, -0.08, 0.22), new T.Vector3(k * 0.12, -0.55, 0.22), 0.05, C.metal, el);
        rod(new T.Vector3(k * 0.12, -0.25, 0.22), new T.Vector3(k * 0.12, -0.6, 0.22), 0.03, C.chrome, el);
      });
      hose([[s * 0.2, 0.05, -0.05], [s * 0.28, -0.2, -0.14], [s * 0.22, -0.5, -0.1]], 0.03, C.red, el);
      // 手首
      const wr = grp(0, -0.7, 0, el);
      discX(0.14, 0.32, C.metal, 0, 0, 0, wr, 12);
      box(0.36, 0.24, 0.34, C.olive, 0, -0.14, 0, wr);                                       // てのひら
      box(0.38, 0.06, 0.36, C.oliveD, 0, -0.03, 0, wr);
      // クロー：内がわに2本、外がわに1本（親指）。指はくの字。手のひらは横向き。太くて大きい
      const hand = grp(0, 0, 0, wr);
      hand.rotation.y = -s * Math.PI / 2;  // 2本の側（ローカル +z）を内がわへ
      const fingers = [];
      function finger(x, z, dir) {
        const f = grp(x, -0.24, z, hand);
        discX(0.07, 0.12, C.metal, 0, 0, 0, f, 8);
        box(0.13, 0.32, 0.13, C.olive, 0, -0.16, 0, f);
        box(0.15, 0.06, 0.15, C.oliveD, 0, -0.05, 0, f);
        const f2 = grp(0, -0.32, 0, f);
        discX(0.06, 0.12, C.metal, 0, 0, 0, f2, 8);
        box(0.12, 0.3, 0.12, C.metal, 0, -0.14, 0, f2);
        for (let t = 0; t < 4; t++) box(0.1, 0.045, 0.05, C.dark, 0, -0.06 - t * 0.065, -dir * 0.085, f2);   // ギザギザ
        box(0.08, 0.1, 0.1, C.dark, 0, -0.3, -dir * 0.02, f2);                                // 先のツメ
        fingers.push({ f, f2, dir });
      }
      finger(-0.11, 0.1, 1); finger(0.11, 0.1, 1); finger(0, -0.1, -1);
      const tip = grp(0, -0.85, 0, wr);
      return { sh, up, el, wr, fingers, tip };
    }
    const armL = arm(1), armR = arm(-1);   // +x が左

    // ================= 排気のけむり =================
    const smoke = [];
    for (let i = 0; i < 14; i++) {
      const m = mesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0x8a8d90, transparent: true, opacity: 0, flatShading: true, depthWrite: false }), 0, 0, 0, g);
      m.visible = false;
      smoke.push({ m, v: new T.Vector3(), age: 0, life: 0, alive: false });
    }

    // ================= 状態と動き =================
    const input = { move: 0, turn: 0, waist: 0, grab: 0 };
    const st = { move: 0, turn: 0, waist: 0, grab: 0, pitch: 0, prevMove: 0, smokeAcc: 0 };
    let lastT = null, demoAct = null, demoT0 = null;
    const SPEED = 1.6;
    g.userData.mode = 'demo';
    g.userData.input = input;
    g.userData.speed = SPEED;
    g.userData.parts = { body, under, waist, chest, head, armL, armR, clawL: armL.tip, clawR: armR.tip, tracks, eng };
    g.userData.view = { dist: 10.5, target: [0, 1.6, 0], title: 'キャタピラロボ', groundY: 0, dir: [0.75, 0.35, 0.8] };
    g.userData.actions = [['go', 'すすむ'], ['spin', 'その場で回る'], ['back', 'さがる'], ['grab', 'つかむ']];
    g.userData.act = (name) => { g.userData.mode = 'demo'; demoAct = name; demoT0 = null; };
    let manual = false;
    g.userData.drive = (dl, dr) => { manual = true; tracks[0].d += dl; tracks[1].d += dr; };

    const DEMO = ['go', 'spin', 'back', 'grab'];
    const DUR = { go: 3.5, spin: 3.2, back: 2.4, grab: 3.2 };
    function demo(t) {
      if (!demoAct) demoAct = 'go';
      if (demoT0 === null) demoT0 = t;
      let u = t - demoT0;
      if (u > DUR[demoAct]) { demoAct = DEMO[(DEMO.indexOf(demoAct) + 1) % DEMO.length]; demoT0 = t; u = 0; }
      input.move = 0; input.turn = 0; input.grab = 0; input.waist = 0;
      const ramp = Math.min(1, u / 0.4) * Math.min(1, (DUR[demoAct] - u) / 0.4);
      if (demoAct === 'go') { input.move = ramp; input.waist = Math.sin(u * 1.2) * 0.25; }
      else if (demoAct === 'spin') { input.turn = ramp; }
      else if (demoAct === 'back') { input.move = -0.7 * ramp; }
      else if (demoAct === 'grab') { input.waist = Math.sin(u * 1.6) * 0.6; input.grab = u > 0.8 && u < 2.4 ? 1 : 0; }
    }

    g.userData.update = (t) => {
      const dt = lastT === null ? 0 : Math.min(1 / 30, Math.max(0, t - lastT));
      lastT = t;
      if (g.userData.mode === 'demo') demo(t);
      const ease = (c, v, k) => c + (v - c) * (1 - Math.pow(k, dt));
      st.move = ease(st.move, input.move, 0.02);
      st.turn = ease(st.turn, input.turn, 0.02);
      st.waist = ease(st.waist, input.waist, 0.05);
      st.grab = ease(st.grab, input.grab, 0.0005);

      // キャタピラ（左 = +x、右 = -x）。左まわりは右が前、左が後ろ
      if (!manual) {
        tracks[0].d += (st.move - st.turn * 0.8) * SPEED * dt;
        tracks[1].d += (st.move + st.turn * 0.8) * SPEED * dt;
      }
      manual = false;
      tracks.forEach(placeTrack);
      // デモでは、その場回転を本当に回して見せる
      if (g.userData.mode === 'demo') g.rotation.y += st.turn * 0.8 * SPEED * dt / TX;

      // 車体のゆれ（動き出しで後ろにしずむ、走るとこまかく振動）
      const acc = (st.move - st.prevMove) / Math.max(dt, 1e-3);
      st.prevMove = st.move;
      st.pitch = ease(st.pitch, -acc * 0.03, 0.01);
      const act = Math.min(1, Math.abs(st.move) + Math.abs(st.turn));
      body.rotation.x = st.pitch + Math.sin(t * 40) * 0.003 * act;
      body.position.y = Math.sin(t * 33) * 0.006 * act;
      body.rotation.z = st.turn * 0.02;

      // 上半身
      waist.rotation.y = st.waist;
      chest.rotation.y = st.waist * 0.25;
      head.rotation.y = Math.sin(t * 0.7) * 0.2 - st.waist * 0.3;
      head.rotation.x = 0.08 + st.grab * 0.25;
      const br = Math.sin(t * 1.5) * 0.03;
      // 左うで（+x）：前にのばす／右うで（-x）：まげて前
      // ひじを外に張る（肩で外へひらき、ひじで手を少し内にもどす）
      armL.sh.rotation.set(-0.55 - st.grab * 0.35 + br, 0, 0.42);
      armL.el.rotation.set(-0.75 + st.grab * 0.35, 0, -0.32);
      armL.wr.rotation.x = 0.35 - st.grab * 0.3;
      armR.sh.rotation.set(-0.35 - st.grab * 0.5 - br, 0, -0.45);
      armR.el.rotation.set(-1.15 + st.grab * 0.5, 0, 0.32);
      armR.wr.rotation.x = 0.5 - st.grab * 0.2;
      // クロー開閉
      const open = 0.7 * (1 - st.grab) + 0.05;
      [armL, armR].forEach((a) => a.fingers.forEach(({ f, f2, dir }) => {
        f.rotation.x = dir * open;
        f2.rotation.x = -dir * (0.85 + 0.35 * st.grab);   // くの字に曲げる
      }));

      // 排気のけむり
      body.updateMatrixWorld(true);
      st.smokeAcc += dt * (2 + 10 * act);
      while (st.smokeAcc > 1) {
        st.smokeAcc -= 1;
        const p = smoke.find((q) => !q.alive);
        if (!p) break;
        exhTip.getWorldPosition(p.m.position);
        g.worldToLocal(p.m.position);
        p.v.set((Math.random() - 0.5) * 0.2, 0.6 + Math.random() * 0.3, -0.3 - 0.4 * act);
        p.alive = true; p.age = 0; p.life = 1.2 + Math.random() * 0.6; p.m.visible = true;
      }
      smoke.forEach((p) => {
        if (!p.alive) return;
        p.age += dt;
        const k = p.age / p.life;
        if (k >= 1) { p.alive = false; p.m.visible = false; return; }
        p.m.position.addScaledVector(p.v, dt);
        p.m.scale.setScalar(0.05 + k * 0.22);
        p.m.material.opacity = (1 - k) * 0.4;
      });
    };
    g.userData.update(0);
    return g;
  }

  Models.tankBot = tankBot;
})(typeof window !== 'undefined' ? window : globalThis);


/* ---- かるくする仕組み（2026-12-14 追加）----
   モデルを作ったあと、いっしょに動く部品どうしを1つにまとめて、描く回数（ドローコール）をへらす。
   見た目と動きはそのまま。動く部品・userData.parts で使う部品はまとめない。
   もとのまま使いたいとき： Models.xxx.raw() */
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});
  if (!Models.__lite) {
    const list = (o) => { const a = []; o.traverse((n) => a.push(n)); return a; };
    function snap(n) {
      const m = n.material && !Array.isArray(n.material) ? n.material : null;
      return [n.position.x, n.position.y, n.position.z, n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w,
        n.scale.x, n.scale.y, n.scale.z, n.visible ? 1 : 0, n.material ? (m ? m.uuid : 'arr') : '', n.geometry ? n.geometry.uuid : '',
        m && m.color ? m.color.getHex() : 0, m && m.emissive ? m.emissive.getHex() : 0, m && m.emissiveIntensity !== undefined ? m.emissiveIntensity : 0,
        m ? m.opacity : 0, m && m.visible === false ? 0 : 1];
    }
    // 色だけちがう材質は、色を頂点にうつして1つにまとめる
    const SIMPLE = { MeshStandardMaterial: 1, MeshBasicMaterial: 1, MeshLambertMaterial: 1, MeshPhongMaterial: 1 };
    function matSig(m) {
      if (!SIMPLE[m.type] || m.map || m.alphaMap || m.envMap || m.emissiveMap || m.normalMap || m.wireframe) return 'u' + m.uuid;
      return [m.type, m.flatShading, m.roughness, m.metalness, m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, m.transparent, m.opacity,
        m.side, m.depthWrite, m.depthTest, m.blending, m.fog, m.shininess, m.specular ? m.specular.getHex() : '', m.toneMapped].join(',');
    }
    function analyze(make, args) {
      const keepR = Math.random;
      let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      let p;
      try { p = make.apply(null, args); } finally { Math.random = keepR; }
      const nodes = list(p), base = nodes.map(snap), moved = new Set();
      const ud = p.userData || {};
      const check = () => nodes.forEach((n, i) => {
        if (moved.has(i)) return;
        const s = snap(n), b = base[i];
        for (let k = 0; k < s.length; k++) {
          if (typeof s[k] === 'number' ? Math.abs(s[k] - b[k]) > 1e-5 : s[k] !== b[k]) { moved.add(i); return; }
        }
      });
      let t = 0;
      const run = (sec, each) => { for (let k = 0; k < sec * 20; k++) { t += 0.05; if (each) each(k); if (ud.update) ud.update(t); check(); } };
      if (ud.update) {
        run(14);
        if ('fire' in ud) { ud.fire = true; run(3); ud.fire = false; run(1); ud.fire = null; }
        if ('mouthOpen' in ud) { ud.mouthOpen = true; run(1); ud.mouthOpen = false; run(1); }
        (ud.actions || []).forEach(([a]) => { ud.act(a); run(5); });
        if (ud.input) {
          ud.mode = 'game';
          const inp = ud.input, keys = Object.keys(inp);
          run(8, (k) => {
            if (k % 10) return;
            keys.forEach((key) => { const v = inp[key]; inp[key] = typeof v === 'boolean' ? Math.random() < 0.5 : Math.random() * 2 - 1; });
            if (ud.slash && k % 40 === 0) ud.slash();
            if (ud.drive) ud.drive(Math.random(), Math.random());
          });
        }
      }
      if (list(p).length !== nodes.length) return null;                     // 動いているあいだに部品がふえる・へるモデルは さわらない
      const keep = new Set();
      const mark = (v, d) => {
        if (!v || d > 3) return;
        if (v.isObject3D) { const i = nodes.indexOf(v); if (i >= 0) keep.add(i); return; }
        if (Array.isArray(v)) v.forEach((x) => mark(x, d + 1));
        else if (typeof v === 'object' && v.constructor === Object) Object.values(v).forEach((x) => mark(x, d + 1));
      };
      Object.keys(ud).forEach((k) => { if (k !== 'update' && k !== 'view') mark(ud[k], 0); });
      return { n: nodes.length, moved, keep };
    }
    const m4 = new T.Matrix4();
    function merge(items, strict) {
      const geos = items.map(({ mesh, mat }) => {
        const g = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone());
        g.applyMatrix4(mat);
        const c = (!strict && mesh.material.color) || new T.Color(1, 1, 1);
        const has = mesh.material.vertexColors && g.attributes.color;
        const ca = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < g.attributes.position.count; i++) {
          ca[i * 3] = c.r * (has ? g.attributes.color.getX(i) : 1);
          ca[i * 3 + 1] = c.g * (has ? g.attributes.color.getY(i) : 1);
          ca[i * 3 + 2] = c.b * (has ? g.attributes.color.getZ(i) : 1);
        }
        g.setAttribute('color', new T.BufferAttribute(ca, 3));
        Object.keys(g.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal' && k !== 'color' && k !== 'uv') g.deleteAttribute(k); });
        if (g.attributes.uv && !mesh.material.map) g.deleteAttribute('uv');
        if (mat.determinant() < 0) {                                          // 鏡うつしの部品は 面のむきを もどす
          Object.values(g.attributes).forEach((a) => {
            const s = a.itemSize, arr = a.array;
            for (let i = 0; i < a.count; i += 3) for (let c = 0; c < s; c++) { const x = arr[(i + 1) * s + c]; arr[(i + 1) * s + c] = arr[(i + 2) * s + c]; arr[(i + 2) * s + c] = x; }
          });
        }
        return g;
      });
      const out = new T.BufferGeometry();
      Object.keys(geos[0].attributes).forEach((name) => {
        const s = geos[0].attributes[name].itemSize;
        let n = 0; geos.forEach((g) => { n += g.attributes[name].array.length; });
        const arr = new Float32Array(n);
        let o = 0; geos.forEach((g) => { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; });
        out.setAttribute(name, new T.BufferAttribute(arr, s));
      });
      geos.forEach((g) => g.dispose());
      return out;
    }
    function apply(obj, plan, strict) {
      const nodes = list(obj);
      if (!plan || nodes.length !== plan.n) return 0;
      obj.updateMatrixWorld(true);
      const idx = new Map(nodes.map((n, i) => [n, i]));
      const boundary = (n) => n === obj || plan.moved.has(idx.get(n)) || plan.keep.has(idx.get(n));
      const groups = new Map();
      nodes.forEach((n, i) => {
        if (!n.isMesh || n.isSkinnedMesh || n.isInstancedMesh || n.children.length || !n.visible || Array.isArray(n.material)) return;
        if (plan.moved.has(i) || plan.keep.has(i) || n.renderOrder || n.onBeforeRender !== T.Object3D.prototype.onBeforeRender) return;
        let r = n.parent;
        while (!boundary(r)) r = r.parent;
        const ms = strict ? 'u' + n.material.uuid : matSig(n.material);
        const sig = Object.keys(n.geometry.attributes).filter((k) => k !== 'color' && (k !== 'uv' || n.material.map)).sort().join(',');
        const key = idx.get(r) + '|' + ms + '|' + sig;
        if (!groups.has(key)) groups.set(key, { r, ms, items: [] });
        m4.copy(r.matrixWorld).invert().multiply(n.matrixWorld);
        groups.get(key).items.push({ mesh: n, mat: m4.clone() });
      });
      let saved = 0;
      const mats = new Map();
      groups.forEach(({ r, ms, items }) => {
        if (items.length < 2) return;
        if (strict) mats.set(ms, items[0].mesh.material);
        if (!mats.has(ms)) { const mm = items[0].mesh.material.clone(); if (mm.color) mm.color.setRGB(1, 1, 1); mm.vertexColors = true; mats.set(ms, mm); }
        const m = new T.Mesh(merge(items, strict), mats.get(ms));
        m.name = 'lite';
        r.add(m);
        items.forEach(({ mesh }) => mesh.parent.remove(mesh));
        saved += items.length - 1;
      });
      return saved;
    }
    // 動かない かざりを まとめる（材質はそのまま。ゲームのしょうがいぶつ用）
    Models.__mergeStatic = (obj, keepObjs) => {
      try {
        const nodes = list(obj), keep = new Set();
        (keepObjs || []).forEach((k) => list(k).forEach((n) => keep.add(nodes.indexOf(n))));
        return apply(obj, { n: nodes.length, moved: new Set(), keep }, true);
      } catch (e) { return 0; }
    };
    Models.__lite = function (make) {
      if (!make || make.raw) return make;
      let plan;
      const f = function () {
        const obj = make.apply(this, arguments);
        try {
          if (plan === undefined) plan = analyze(make, arguments);
          apply(obj, plan);
        } catch (e) { console.warn('かるくする仕組みを とばしました', e); }
        return obj;
      };
      f.raw = make;
      return f;
    };
  }
  ['tankBot'].forEach((k) => { if (Models[k]) Models[k] = Models.__lite(Models[k]); });
})(typeof window !== 'undefined' ? window : globalThis);
