/* 黒スーツのおじさん（ゲーム用・骨入り・動きつき）（Three.js グローバル THREE 用。r128 で確認）  2026-12-29
   Models.ojisanGame() で THREE.Group を返す。正面が +z、足もとが y=0、身長 約1.83（1 = 1m）。
   約1万8千ポリゴン、約2MB、素材1つ、画像は 1024px 2枚と 512px 1枚。先に GLTFLoader を読みこんでおく。
   使い方：
     const p = Models.ojisanGame(); scene.add(p);
     毎フレーム p.userData.update(経過秒);
     p.userData.act('Walk');   // 'Idle' 立つ／'Walk' 歩く／'Run' 走る／'Formal' 堂々と歩く／'Crouch' しゃがみ歩き
                             // 'Talk' 話す／'Sit' すわる（いすは自分で用意。u.stool=false で消せる）／'Dance' おどる
                             // 'SwordIdle' 'Slash' 剣／'PistolIdle' 'Aim' 'AimUp' 'AimDown' 'Shoot' 'Reload' ピストル（小道具は u.props=false で消せる）
                             // 'Jab' 'Cross' パンチ／'PickUp' 手をのばす／'Jump' ジャンプ（1回で Idle に戻る）／'Down' たおれる（そのまま）
     追加の動きは Quaternius の Universal Animation Library（CC0）から移したもの（ojisan/tools/retarget.py）。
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
  const SPEED = { Idle: 0, Walk: 1.25, Run: 3.5, Formal: 0.97, Crouch: 0.75, Talk: 0, Sit: 0, Jab: 0, Cross: 0, PickUp: 0, Jump: 0, Dance: 0, Down: 0,
    SwordIdle: 0, Slash: 0, PistolIdle: 0, Aim: 0, AimUp: 0, AimDown: 0, Shoot: 0, Reload: 0 };
  const STOOL = 0.46;
  const ONCE = ['Jab', 'Cross', 'PickUp', 'Jump', 'Down', 'Slash', 'Shoot', 'Reload'];
  const BACK = { Slash: 'SwordIdle', Shoot: 'Aim', Reload: 'PistolIdle' };   // 1回の動きのあとに戻る姿勢
  Models.ojisanGame = function (o) {
    o = o || {};
    const g = new T.Group(), u = g.userData, acts = {};
    let mixer = null, cur = null, last = null, want = 'Idle', stool = null, sword = null, pistol = null;
    const props = (k) => {
      if (stool) stool.visible = k === 'Sit' && u.stool !== false;
      if (sword) sword.visible = (k === 'SwordIdle' || k === 'Slash') && u.props !== false;
      if (pistol) pistol.visible = /^(Pistol|Aim|Shoot|Reload)/.test(k) && u.props !== false;
    };
    const play = (k, fade) => {
      if (!(k in SPEED)) return;
      want = k; u.moveSpeed = SPEED[k];
      props(k);
      const a = acts[k]; if (!a || (a === cur && !ONCE.includes(k))) return;
      a.reset().play(); if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); cur = a;
    };
    u.actions = [['Idle', '立つ'], ['Walk', '歩く'], ['Run', '走る'], ['Formal', '堂々と歩く'], ['Crouch', 'しゃがむ'], ['Sit', 'すわる'], ['Talk', '話す'],
      ['PickUp', '手をのばす'], ['Jab', 'ジャブ'], ['Cross', 'ストレート'], ['Jump', 'ジャンプ'], ['Dance', 'おどる'], ['Down', 'たおれる'],
      ['SwordIdle', '剣を構える'], ['Slash', '斬る'], ['PistolIdle', 'ピストルを持つ'], ['Aim', '正面に構える'], ['AimUp', '上に構える'], ['AimDown', '下に構える'], ['Shoot', '撃つ'], ['Reload', '弾を込める']];
    u.moveSpeed = 0;
    u.act = (k) => play(k, 0.25);
    // たて長の画面では ボタンが上をふさぐので、少し下に小さめに映す
    const tall = root.innerHeight > root.innerWidth * 1.3;
    u.view = tall ? { dist: 5.8, target: [0, 1.7, 0], dir: [0.45, 0.12, 1] } : { dist: 3.9, target: [0, 0.92, 0], dir: [0.45, 0.12, 1] };
    u.update = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
      if (mixer) mixer.update(dt);
    };
    u.ready = new Promise((ok, ng) => {
      if (!T.GLTFLoader) { console.error('ojisan-game.js を使うには GLTFLoader も読みこんでください'); return ng(new Error('GLTFLoader')); }
      new T.GLTFLoader().load(new URL('ojisan-game.glb?v=20261229e', BASE).href, (f) => {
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
        f.animations.forEach((c) => {
          const a = acts[c.name] = mixer.clipAction(c);
          if (ONCE.includes(c.name)) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; }
        });
        mixer.addEventListener('finished', () => { if (want !== 'Down') play(BACK[want] || 'Idle', 0.3); });
        stool = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, STOOL, 24), new T.MeshLambertMaterial({ color: 0x6b7280 }));
        stool.position.set(0, STOOL / 2, -0.28); stool.visible = false; g.add(stool);
        // 剣とピストルは 右手の骨につける（GLB には入っていない）
        f.scene.updateMatrixWorld(true);
        const hand = f.scene.getObjectByName('handR'), fing = f.scene.getObjectByName('fingR');
        if (hand && fing) {
          const P = hand.getWorldPosition(new T.Vector3());
          const X = fing.getWorldPosition(new T.Vector3()).sub(P).normalize();            // 指の向き
          const N = new T.Vector3(0.801, -0.356, -0.481); N.addScaledVector(X, -N.dot(X)).normalize();   // 手のひら
          const Y = new T.Vector3().crossVectors(X, N).normalize();                       // 親指の向き
          const Z = new T.Vector3().crossVectors(X, Y);
          const mat = (c) => new T.MeshLambertMaterial({ color: c });
          const box = (grp, w, h, d, x, y, c) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, 0); m.frustumCulled = false; grp.add(m); };
          const hold = (grp) => {
            grp.position.copy(P).addScaledVector(X, 0.07).addScaledVector(N, 0.028);
            grp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z));
            f.scene.add(grp); hand.attach(grp); grp.visible = false; return grp;
          };
          const s = new T.Group(), p = new T.Group();
          box(s, 0.032, 0.17, 0.028, 0, -0.005, 0x2b211c); box(s, 0.05, 0.028, 0.04, 0, -0.1, 0x8d8f94);
          box(s, 0.15, 0.022, 0.035, 0, 0.09, 0x8d8f94); box(s, 0.042, 0.68, 0.009, 0, 0.44, 0xc9ced6);
          const tip = new T.Mesh(new T.ConeGeometry(0.021, 0.08, 4), mat(0xc9ced6)); tip.position.y = 0.82; tip.scale.z = 0.22; s.add(tip);
          box(p, 0.042, 0.11, 0.028, -0.005, -0.015, 0x1b1c1f); box(p, 0.2, 0.04, 0.032, 0.05, 0.058, 0x3a3d42);
          box(p, 0.014, 0.018, 0.018, 0.155, 0.058, 0x111111); box(p, 0.06, 0.008, 0.012, 0.045, 0.004, 0x1b1c1f);
          box(p, 0.008, 0.035, 0.012, 0.072, 0.022, 0x1b1c1f);
          sword = hold(s); pistol = hold(p);
        }
        g.add(f.scene); const w = want; cur = null; play(w, 0); mixer.update(0); ok(g);
      }, undefined, (e) => { console.error('黒スーツのおじさん（ゲーム用）を読みこめませんでした', e); ng(e); });
    });
    u.ready.catch(() => {});
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
