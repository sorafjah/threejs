/* ローラーソード戦士（Three.js r128 グローバル THREE 用）
   Models.skater() で THREE.Group を返す（fly-models.js のあとに読み込む）。
   ・インラインスケートで「歩かずに」すべって動く（左右もスーッと平行移動）
   ・左肩にバズーカ、右手に光るソード、背中にバーニア（ジャンプで炎が出て飛ぶ）
   ・身長 約2.1、足元が y=0、正面は +z

   使い方（プレビュー）：
     const hero = Models.skater(); scene.add(hero);
     毎フレーム hero.userData.update(経過秒);   // 何もしなければ自動デモ

   使い方（ゲーム）：
     hero.userData.mode = 'game';        // 自動デモを止める（位置の移動はゲーム側で）
     hero.userData.input.speed  = 0〜1;  // 前へすべる強さ（キックの動き）
     hero.userData.input.strafe = -1〜1; // 左右に動く向き（体を傾ける。-1が左、+1が右）
     hero.userData.input.air    = true;  // 空中（足をたたむ）
     hero.userData.input.boost  = 0〜1;  // バーニアの炎の強さ
     hero.userData.slash();              // ソードでたたっ斬る
     hero.userData.parts.muzzle          // バズーカの砲口（弾を出す位置に使える）
     hero.userData.parts.swordTip        // ソードの先
*/
(function (root) {
  const T = root.THREE;
  const Models = root.Models || (root.Models = {});

  const M = (color, o) =>
    new T.MeshStandardMaterial(Object.assign({ color, flatShading: true, roughness: 0.5, metalness: 0.25 }, o || {}));
  const glowM = (color, k) =>
    new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k || 1.6, flatShading: true, roughness: 0.3 });
  // 光るもの（明るい背景でも白飛びしないよう、ふつうの半透明）
  const addM = (color, op) =>
    new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false });

  function mesh(geo, mat, x, y, z, parent) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(m);
    return m;
  }
  const box = (w, h, d, mat, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, p);
  // z方向に伸びる筒
  function tubeZ(r1, r2, len, mat, x, y, z, p, sides) {
    const g = new T.CylinderGeometry(r2, r1, len, sides || 8);
    g.rotateX(Math.PI / 2);
    return mesh(g, mat, x, y, z, p);
  }
  // y方向の筒
  const cylY = (r1, r2, len, mat, x, y, z, p, sides) => mesh(new T.CylinderGeometry(r1, r2, len, sides || 7), mat, x, y, z, p);
  const grp = (x, y, z, p) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (p) p.add(g); return g; };

  function skater() {
    // ---------- 色 ----------
    const C = {
      white: M(0xe9edf3), navy: M(0x1c2333, { metalness: 0.1, roughness: 0.75 }), dark: M(0x2b3446),
      red: M(0xff4d2e), gold: M(0xffc23a, { metalness: 0.6, roughness: 0.35 }), metal: M(0x8a94a6, { metalness: 0.7, roughness: 0.35 }),
      rubber: M(0x15171c, { metalness: 0, roughness: 0.9 }), hub: M(0x38e8ff, { metalness: 0.3 }),
      eye: glowM(0x38e8ff, 2.0), core: glowM(0x38e8ff, 1.4),
    };

    const g = new T.Group();
    const rig = grp(0, 0, 0, g);         // 体全体（傾き・デモの移動）
    const hips = grp(0, 1.05, 0, rig);

    // ---------- 腰 ----------
    box(0.36, 0.16, 0.24, C.navy, 0, 0, 0, hips);
    box(0.40, 0.08, 0.27, C.white, 0, 0.05, 0, hips);
    box(0.10, 0.10, 0.04, C.red, 0, 0.0, 0.14, hips);                          // バックル
    [-1, 1].forEach((s) => { const p = box(0.12, 0.2, 0.2, C.white, s * 0.22, -0.06, 0, hips); p.rotation.z = s * 0.15; });  // 腰アーマー

    // ---------- 脚（2ボーンIK） ----------
    const L1 = 0.46, L2 = 0.46;
    const legs = [-1, 1].map((s) => {
      const hip = grp(s * 0.12, -0.05, 0, hips);
      hip.rotation.order = 'ZXY';
      cylY(0.085, 0.07, L1, C.navy, 0, -L1 / 2, 0, hip);
      box(0.15, 0.28, 0.16, C.white, 0, -0.2, 0.02, hip);                     // ももアーマー
      const knee = grp(0, -L1, 0, hip);
      box(0.13, 0.12, 0.08, C.red, 0, 0, 0.07, knee);                          // ひざ
      cylY(0.07, 0.055, L2, C.navy, 0, -L2 / 2, 0, knee);
      const shin = box(0.15, 0.32, 0.16, C.white, 0, -0.24, 0.025, knee);       // すねアーマー
      shin.rotation.x = -0.05;
      box(0.04, 0.2, 0.02, C.red, s * -0.04, -0.22, 0.11, knee);               // ライン
      const ankle = grp(0, -L2, 0, knee);
      // インラインスケート
      box(0.15, 0.17, 0.30, C.dark, 0, -0.035, 0.04, ankle);                   // ブーツ
      box(0.16, 0.07, 0.14, C.white, 0, 0.06, -0.03, ankle);                   // カフ
      box(0.155, 0.04, 0.12, C.red, 0, 0.0, 0.17, ankle);                       // つま先
      box(0.045, 0.05, 0.42, C.metal, 0, -0.15, 0.04, ankle);                  // フレーム
      const wheels = [];
      for (let i = 0; i < 4; i++) {
        const wz = 0.04 + (i - 1.5) * 0.115;
        const wg = grp(0, -0.185, wz, ankle);
        const w = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.035, 10), C.rubber);
        w.rotation.z = Math.PI / 2; wg.add(w);
        const hb = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.04, 6), C.hub);
        hb.rotation.z = Math.PI / 2; wg.add(hb);
        box(0.042, 0.075, 0.012, C.hub, 0, 0, 0, wg);                           // 回ってるのが見える模様
        wheels.push(wg);
      }
      return { s, hip, knee, ankle, wheels };
    });

    // ---------- 上半身 ----------
    const torso = grp(0, 0.08, 0, hips);
    cylY(0.17, 0.15, 0.26, C.navy, 0, 0.14, 0, torso, 8);                      // おなか
    [0.08, 0.16].forEach((y) => box(0.24, 0.05, 0.05, C.white, 0, y, 0.14, torso));   // 腹筋プレート
    const chest = box(0.56, 0.32, 0.32, C.white, 0, 0.42, 0.0, torso);
    chest.scale.set(1, 1, 1);
    box(0.42, 0.18, 0.06, C.white, 0, 0.36, 0.17, torso).rotation.x = 0.25;   // むねの張り出し
    box(0.14, 0.10, 0.05, C.core, 0, 0.42, 0.2, torso);                        // 光るコア
    [-1, 1].forEach((s) => {
      const v = box(0.16, 0.05, 0.04, C.red, s * 0.13, 0.5, 0.17, torso);       // むねの赤いライン
      v.rotation.z = s * -0.35;
    });
    box(0.3, 0.06, 0.26, C.dark, 0, 0.6, -0.01, torso);                        // えり

    // ---------- 頭 ----------
    const head = grp(0, 0.66, 0.02, torso);
    cylY(0.06, 0.07, 0.1, C.navy, 0, 0.0, 0, head, 6);                         // 首
    const helm = mesh(new T.CylinderGeometry(0.15, 0.14, 0.26, 8), C.white, 0, 0.15, 0, head);
    helm.scale.z = 1.12;
    box(0.27, 0.06, 0.25, C.white, 0, 0.29, -0.01, head);                      // ヘルメット上
    box(0.24, 0.075, 0.06, C.dark, 0, 0.16, 0.135, head);                       // 顔の黒
    const visor = box(0.22, 0.04, 0.04, C.eye, 0, 0.17, 0.165, head);          // 光る目
    box(0.08, 0.06, 0.05, C.white, 0, 0.08, 0.14, head);                        // マスク
    [-1, 1].forEach((s) => {
      box(0.04, 0.12, 0.12, C.dark, s * 0.155, 0.15, -0.01, head);              // 耳
      const fin = box(0.025, 0.2, 0.05, C.gold, s * 0.07, 0.37, 0.1, head);     // V字アンテナ
      fin.rotation.z = s * -0.7;
      const back = box(0.03, 0.08, 0.22, C.red, s * 0.06, 0.32, -0.06, head);   // とさか
      back.rotation.x = 0.2;
    });
    box(0.06, 0.06, 0.05, C.red, 0, 0.3, 0.13, head);

    // ---------- 背中のバーニア ----------
    const pack = grp(0, 0.38, -0.2, torso);
    box(0.42, 0.42, 0.16, C.dark, 0, 0, -0.04, pack);
    box(0.3, 0.3, 0.06, C.white, 0, 0.03, -0.14, pack);
    [-1, 1].forEach((s) => {                                                    // 小さい羽
      const w = box(0.05, 0.26, 0.2, C.white, s * 0.27, 0.06, -0.08, pack);
      w.rotation.z = s * -0.55;
      box(0.051, 0.06, 0.2, C.red, s * 0.31, 0.15, -0.08, pack).rotation.z = s * -0.55;
    });
    const flames = [], nozzles = [];
    [-1, 1].forEach((s) => {
      const nz = grp(s * 0.13, -0.2, -0.14, pack);
      nz.rotation.x = 0.45;
      cylY(0.065, 0.09, 0.14, C.metal, 0, -0.05, 0, nz, 8);
      cylY(0.095, 0.095, 0.03, C.red, 0, 0.03, 0, nz, 8);
      const fl = grp(0, -0.13, 0, nz);
      const mk = (r, len, col, op) => {
        const geo = new T.ConeGeometry(r, len, 10, 1, true);
        geo.rotateX(Math.PI);
        geo.translate(0, -len / 2, 0);
        const m = new T.Mesh(geo, addM(col, op));
        fl.add(m);
        return m;
      };
      mk(0.12, 0.9, 0xff3d10, 0.5);
      mk(0.085, 0.65, 0xff9a10, 0.75);
      mk(0.045, 0.4, 0xffe066, 0.95);
      fl.add(new T.Mesh(new T.SphereGeometry(0.085, 8, 6), addM(0xffc030, 0.85)));
      fl.visible = false;
      flames.push(fl);
      nozzles.push(nz);
    });
    const boostLight = new T.PointLight(0xff8a30, 0, 4, 2);
    boostLight.position.set(0, -0.4, -0.3);
    pack.add(boostLight);

    // ---------- 左肩のバズーカ ----------
    const baz = grp(-0.36, 0.7, -0.04, torso);
    baz.rotation.x = -0.06;
    tubeZ(0.1, 0.1, 1.15, C.dark, 0, 0, 0.12, baz, 10);
    tubeZ(0.13, 0.13, 0.14, C.white, 0, 0, 0.66, baz, 10);                    // 砲口
    tubeZ(0.07, 0.07, 0.15, C.rubber, 0, 0, 0.67, baz, 10);                   // 砲口の中
    tubeZ(0.1, 0.15, 0.16, C.white, 0, 0, -0.5, baz, 10);                     // うしろ（ラッパ）
    [-0.2, 0.25].forEach((z) => tubeZ(0.115, 0.115, 0.06, C.red, 0, 0, z, baz, 10));
    box(0.06, 0.08, 0.22, C.metal, -0.1, 0.1, 0.18, baz);                       // スコープ
    box(0.03, 0.03, 0.03, C.eye, -0.1, 0.11, 0.3, baz);
    box(0.08, 0.16, 0.12, C.dark, 0, -0.12, 0.0, baz);                          // マウント
    box(0.06, 0.14, 0.08, C.gold, 0, -0.05, 0.3, baz);                          // マガジン
    const muzzle = grp(0, 0, 0.75, baz);
    // たすき（ベルト）
    const strap = box(0.05, 0.62, 0.03, C.dark, 0.02, 0.42, 0.17, torso);
    strap.rotation.z = 0.75;

    // ---------- 腕 ----------
    function arm(s) {
      const sh = grp(s * 0.36, 0.5, 0, torso);
      const pad = box(0.2, 0.14, 0.24, C.white, s * 0.04, 0.04, 0, sh);         // 肩アーマー
      pad.rotation.z = s * -0.3;
      box(0.21, 0.04, 0.245, C.red, s * 0.07, -0.02, 0, sh).rotation.z = s * -0.3;
      cylY(0.065, 0.055, 0.3, C.navy, 0, -0.16, 0, sh);
      const el = grp(0, -0.3, 0, sh);
      box(0.12, 0.26, 0.13, C.white, 0, -0.14, 0, el);                         // ガントレット
      box(0.125, 0.05, 0.135, C.red, 0, -0.06, 0, el);
      const hand = grp(0, -0.3, 0, el);
      box(0.09, 0.1, 0.1, C.dark, 0, -0.03, 0, hand);
      return { sh, el, hand };
    }
    const armR = arm(1), armL = arm(-1);

    // ---------- 光るソード（右手） ----------
    const sword = grp(0, -0.05, 0, armR.hand);
    tubeZ(0.03, 0.03, 0.2, C.dark, 0, 0, 0, sword, 6);                         // つか
    box(0.06, 0.06, 0.05, C.gold, 0, 0, -0.12, sword);                           // つかがしら
    box(0.22, 0.05, 0.05, C.gold, 0, 0, 0.12, sword);                            // つば
    box(0.05, 0.05, 0.05, C.core, 0, 0, 0.12, sword);
    const BL = 1.0;
    const blade = grp(0, 0, 0.15, sword);
    const bCore = box(0.03, 0.06, BL, glowM(0xd8fbff, 1.2), 0, 0, BL / 2, blade);
    const bGlow1 = box(0.07, 0.12, BL + 0.03, addM(0x18dcff, 0.5), 0, 0, BL / 2, blade);
    const bGlow2 = box(0.12, 0.2, BL + 0.08, addM(0x00a8ff, 0.2), 0, 0, BL / 2, blade);
    const tipG = new T.ConeGeometry(0.045, 0.1, 4); tipG.rotateX(Math.PI / 2);
    mesh(tipG, glowM(0xd8fbff, 1.2), 0, 0, BL + 0.05, blade);
    const swordTip = grp(0, 0, BL + 0.08, blade);
    const swordLight = new T.PointLight(0x38e8ff, 1.2, 3, 2);
    swordLight.position.set(0, 0, BL * 0.5);
    blade.add(swordLight);

    // 斬撃の軌跡
    const trailMat = addM(0x30d8ff, 0);
    trailMat.side = T.DoubleSide;
    const trail = new T.Mesh(new T.RingGeometry(0.85, 1.35, 24, 1, -0.3, Math.PI * 0.85), trailMat);
    trail.position.set(0.25, 1.55, 0.3);
    trail.rotation.set(0, Math.PI / 2 - 0.25, 0);
    rig.add(trail);

    // 火の粉
    const embers = [];
    const emG = new T.BoxGeometry(0.05, 0.05, 0.05);
    for (let i = 0; i < 28; i++) {
      const e = new T.Mesh(emG, addM(i % 2 ? 0xff7a10 : 0xffc030, 0.95));
      e.visible = false;
      g.add(e);
      embers.push({ m: e, v: new T.Vector3(), life: 0 });
    }

    // ---------- 状態 ----------
    const input = { speed: 0, strafe: 0, air: false, boost: 0 };
    const st = { speed: 0, strafe: 0, air: 0, boost: 0, stroke: 0, slashT: -1, crouch: 0 };
    let lastT = null, emberAcc = 0, emIdx = 0;

    g.userData.mode = 'demo';
    g.userData.demoJump = 1.2;            // デモのジャンプの高さ
    g.userData.input = input;
    g.userData.parts = { rig, hips, torso, head, armR, armL, sword, baz, muzzle, swordTip, flames, nozzles };
    g.userData.slash = () => { if (st.slashT < 0 || st.slashT > 0.55) st.slashT = 0; };
    g.userData.view = { dist: 6.2, target: [0, 1.15, 0], title: 'ローラーソード戦士', groundY: 0, dir: [0.75, 0.25, 0.75] };

    // 自動デモ用の動作
    let demoAct = null, demoT0 = 0;
    const DEMO = ['skate', 'side', 'jump', 'slash'];
    g.userData.actions = [['skate', 'すべる'], ['side', 'よこ移動'], ['jump', 'ジャンプ'], ['slash', 'きる']];
    g.userData.act = (name) => { g.userData.mode = 'demo'; demoAct = name; demoT0 = null; };

    const v3 = new T.Vector3();
    function solveLeg(L, tx, ty, tz) {
      const hx = hips.position.x + L.s * 0.12, hy = hips.position.y - 0.05, hz = hips.position.z;
      const dx = tx - hx, dy = ty - hy, dz = tz - hz;
      const roll = Math.atan2(dx, -dy);
      const vlen = Math.sqrt(dx * dx + dy * dy);
      let D = Math.sqrt(vlen * vlen + dz * dz);
      D = Math.min(D, L1 + L2 - 0.002);
      const a = Math.atan2(dz, vlen);
      const gam = Math.acos(Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)));
      const del = Math.acos(Math.min(1, (L2 * L2 + D * D - L1 * L1) / (2 * L2 * D)));
      L.hip.rotation.set(-(a + gam), 0, roll);
      L.knee.rotation.x = gam + del;
      L.ankle.rotation.set(a - del, 0, -roll);
    }

    function demo(t, dt) {
      // 何もボタンを押していなければ順番に
      if (demoT0 === null) demoT0 = t;
      let u = t - demoT0;
      const dur = { skate: 3.2, side: 4.2, jump: 2.9, slash: 1.6 };
      if (!demoAct) { demoAct = 'skate'; demoT0 = t; u = 0; }
      if (u > dur[demoAct]) {
        demoAct = DEMO[(DEMO.indexOf(demoAct) + 1) % DEMO.length];
        demoT0 = t; u = 0;
      }
      input.air = false; input.boost = 0; input.strafe = 0; input.speed = 0;
      let x = rig.position.x * Math.pow(0.2, dt), y = 0;
      if (demoAct === 'skate') { input.speed = 1; }
      else if (demoAct === 'side') {
        const w = (Math.PI * 2) / 4.2;
        x = 1.3 * Math.sin(w * u);
        input.strafe = Math.max(-1, Math.min(1, Math.cos(w * u) * 1.6));
        input.speed = 0;                                 // 足は動かさずスーッと
      } else if (demoAct === 'jump') {
        if (u < 0.25) { st.crouch = Math.sin((u / 0.25) * Math.PI) * 0.18; }
        else if (u < 2.45) {
          const k = u - 0.25;
          const H = g.userData.demoJump;
          if (k < 0.75) y = H * (1 - Math.pow(1 - k / 0.75, 2));
          else if (k < 1.35) y = H + Math.sin((k - 0.75) * 9) * 0.05;
          else y = H * Math.pow(1 - (k - 1.35) / 0.85, 1.6);
          input.air = y > 0.15;
          input.boost = k < 0.75 ? 1 : k < 1.35 ? 0.55 : 0.35;
          if (k > 0.9 && k < 0.95) g.userData.slash();  // 空中で一振り
        } else { st.crouch = Math.sin(Math.min(1, (u - 2.45) / 0.35) * Math.PI) * 0.2; }
      } else if (demoAct === 'slash') {
        input.speed = 0.4;
        if (u > 0.2 && u < 0.25) g.userData.slash();
      }
      rig.position.x = x;
      rig.position.y = y;
    }

    g.userData.update = (t) => {
      const dt = lastT === null ? 0 : Math.min(1 / 30, Math.max(0, t - lastT));
      lastT = t;
      if (g.userData.mode === 'demo') demo(t, dt);
      else st.crouch *= Math.pow(0.02, dt);

      // なめらかに追いかける
      const ease = (cur, tgt, k) => cur + (tgt - cur) * (1 - Math.pow(k, dt));
      st.speed = ease(st.speed, input.speed, 0.05);
      st.strafe = ease(st.strafe, input.strafe, 0.03);
      st.air = ease(st.air, input.air ? 1 : 0, 0.002);
      st.boost = ease(st.boost, input.boost, 0.001);

      // キックのリズム
      st.stroke += dt * (0.7 + 0.35 * st.speed) * (st.speed > 0.02 ? 1 : 0);
      const ph = st.stroke * Math.PI * 2;
      const sp = st.speed * (1 - st.air);

      // 体の傾き（左右移動で傾く）
      rig.rotation.z = -st.strafe * 0.32;
      rig.rotation.y = st.strafe * 0.18;
      const breath = Math.sin(t * 2.2) * 0.012;
      hips.position.set(-Math.sin(ph) * 0.07 * sp, 1.05 - st.crouch - 0.04 * sp + breath + st.air * 0.05, 0);
      hips.rotation.y = Math.sin(ph) * 0.12 * sp;
      torso.rotation.x = 0.22 + 0.12 * sp + 0.15 * st.crouch + st.air * 0.08;
      torso.rotation.y = -hips.rotation.y * 0.6;
      torso.rotation.z = st.strafe * 0.12;
      head.rotation.x = -torso.rotation.x * 0.7;
      head.rotation.z = -torso.rotation.z * 0.5;

      // 脚
      legs.forEach((L, i) => {
        const p = ph + i * Math.PI;                      // 左右交互
        const push = Math.max(0, Math.sin(p));           // 横うしろへ蹴る
        const lift = Math.max(0, -Math.sin(p)) * Math.max(0, Math.cos(p - 0.3));
        let tx = L.s * (0.16 + 0.26 * push * sp);
        let tz = 0.05 - 0.18 * push * sp + 0.06 * Math.cos(p) * sp;
        let ty = 0.24 + 0.1 * lift * sp;
        // 空中は足をたたむ
        tx = tx * (1 - st.air) + L.s * 0.15 * st.air;
        ty = ty * (1 - st.air) + (0.24 + 0.32 + i * 0.06) * st.air;
        tz = tz * (1 - st.air) + (-0.12 + i * 0.12) * st.air;
        solveLeg(L, tx, ty, tz);
        const spin = dt * (2 + 14 * st.speed + 8 * Math.abs(st.strafe)) * (1 - st.air);
        L.wheels.forEach((w) => { w.rotation.x += spin; });
      });

      // 腕（バランス）
      const sw = Math.sin(ph) * sp;
      armL.sh.rotation.set(-0.25 + sw * 0.6, 0, -0.35 - 0.25 * Math.abs(st.strafe) - st.air * 0.4);
      armL.el.rotation.x = -0.55 - 0.3 * st.air;
      armL.hand.rotation.set(0, 0, 0);
      // 右手：ソード（ふだんは構え）
      let shx = -0.45 - sw * 0.35, shz = 0.32 + st.air * 0.2, elx = -0.95, hx = -0.15, ty0 = 0;
      let trailOp = 0;
      if (st.slashT >= 0) {
        st.slashT += dt;
        const s = st.slashT;
        const sm = (a) => a * a * (3 - 2 * a);
        if (s < 0.16) { const k = sm(s / 0.16); shx = -0.45 + (-2.7 + 0.45) * k; shz = 0.32 - 0.1 * k; elx = -0.95 + 0.65 * k; hx = -0.15 + 0.3 * k; ty0 = 0.35 * k; }
        else if (s < 0.32) { const k = sm((s - 0.16) / 0.16); shx = -2.7 + 2.5 * k; shz = 0.22 - 0.55 * k; elx = -0.3 - 0.1 * k; hx = 0.15 + 0.3 * k; ty0 = 0.35 - 0.8 * k; trailOp = 0.35; }
        else if (s < 0.75) { const k = sm((s - 0.32) / 0.43); shx = -0.2 - 0.25 * k; shz = -0.33 + 0.65 * k; elx = -0.4 - 0.55 * k; hx = 0.45 - 0.6 * k; ty0 = -0.45 * (1 - k); trailOp = 0.35 * Math.max(0, 1 - (s - 0.32) / 0.2); }
        else st.slashT = -1;
      }
      armR.sh.rotation.set(shx, 0, shz);
      armR.el.rotation.x = elx;
      armR.hand.rotation.x = hx;
      torso.rotation.y += ty0;
      trail.material.opacity = trailOp;
      trail.visible = trailOp > 0.01;

      // ソードの光ゆらぎ
      const fl = 1 + Math.sin(t * 31) * 0.06 + Math.sin(t * 17) * 0.05;
      bGlow1.scale.set(fl, fl, 1);
      bGlow2.scale.set(fl * 1.05, fl * 1.05, 1);
      bGlow2.material.opacity = 0.18 + 0.06 * Math.sin(t * 9);
      swordLight.intensity = 1.0 + 0.3 * fl;
      visor.material.emissiveIntensity = 1.8 + 0.4 * Math.sin(t * 3);

      // バーニアの炎
      const b = st.boost;
      flames.forEach((f, i) => {
        f.visible = b > 0.03;
        const fk = 0.85 + Math.random() * 0.3;
        f.scale.set(0.7 + 0.4 * b, (0.35 + 1.1 * b) * fk, 0.7 + 0.4 * b);
      });
      boostLight.intensity = b * 3 * (0.8 + Math.random() * 0.4);

      // 火の粉
      emberAcc += dt * 60 * b;
      g.updateMatrixWorld(true);
      while (emberAcc > 1) {
        emberAcc -= 1;
        const e = embers[emIdx++ % embers.length];
        const nz = nozzles[emIdx % 2];
        nz.localToWorld(v3.set((Math.random() - 0.5) * 0.08, -0.2, (Math.random() - 0.5) * 0.08));
        g.worldToLocal(v3);
        e.m.position.copy(v3);
        e.v.set((Math.random() - 0.5) * 1.2, -2.5 - Math.random() * 2, -1 - Math.random());
        e.life = 0.35 + Math.random() * 0.2;
        e.m.visible = true;
      }
      embers.forEach((e) => {
        if (e.life <= 0) return;
        e.life -= dt;
        e.m.position.addScaledVector(e.v, dt);
        if (e.m.position.y < 0.03) { e.m.position.y = 0.03; e.v.y *= -0.3; e.v.x *= 1.5; e.v.z *= 1.5; }
        e.m.scale.setScalar(Math.max(0.01, e.life * 2.2));
        if (e.life <= 0) e.m.visible = false;
      });
    };
    g.userData.update(0);
    return g;
  }

  Models.skater = skater;
})(typeof window !== 'undefined' ? window : globalThis);
