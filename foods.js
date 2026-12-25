/* 食べものと台所道具の3Dモデル（Three.js グローバル THREE 用。r128 で確認）
   画像ファイルは使わず、形も模様もぜんぶコードで作っている。
   使い方：
     const m = Models.steakPlate(); scene.add(m);
     毎フレーム m.userData.update(経過秒);  m.userData.act('cut');
   切れる食べもの（negi / ninjin / kyuuri / tomato …）は act('cut') でスライスされる。
   sRGB出力（outputEncoding = sRGBEncoding）で使うときは、先に Foods.linear = true にする。 */
(function (root) {
  'use strict';
  const T = root.THREE, M = root.Models || (root.Models = {}), F = root.Foods = root.Foods || {};
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  if (F.linear === undefined) F.linear = false;
  const col = F.col = (h) => { const c = new T.Color(h); return F.linear ? c.convertSRGBToLinear() : c; };
  let seed = 7;
  const rnd = F.rnd = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = F.noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const fbm = F.fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 5, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 9) * .15;
  // 色の段々 [[値,色],...]
  const ramp = F.ramp = (stops) => { const st = stops.map((s) => [s[0], new T.Color(s[1])]); return (v, out) => { out = out || new T.Color(); if (v <= st[0][0]) return out.copy(st[0][1]); for (let i = 1; i < st.length; i++) if (v <= st[i][0]) return out.copy(st[i - 1][1]).lerp(st[i][1], (v - st[i - 1][0]) / (st[i][0] - st[i - 1][0])); return out.copy(st[st.length - 1][1]); }; };
  const canvas = F.canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; fn(c.getContext('2d'), w, c.height); return c; };
  const tex = F.tex = (c, rep) => { const t = new T.CanvasTexture(c); if (F.linear) t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const std = F.std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: col(c), roughness: .6, metalness: 0 }, o));
  const shiny = F.shiny = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: col(c), roughness: .35, metalness: 0, clearcoat: .7, clearcoatRoughness: .2 }, o));
  const mesh = (g, m, cast) => { const o = new T.Mesh(g, m); o.castShadow = cast !== false; o.receiveShadow = true; return o; };
  F.shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

  /* ───────── 切れる食べもの ─────────
     x軸が長い向き。r(u) が太さ、side(u,θ) が皮の色、cap が断面の絵 */
  const disc = (S, fn) => canvas(S, S, (g) => { g.translate(S / 2, S / 2); g.scale(S / 2, S / 2); fn(g); });
  const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
  const speck = (g, n, c, a, r0, r1, s) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const t = rnd() * TAU, r = Math.sqrt(lerp(r0 * r0, r1 * r1, rnd())); g.globalAlpha = a * rnd(); g.beginPath(); g.arc(Math.cos(t) * r, Math.sin(t) * r, s * (.5 + rnd()), 0, TAU); g.fill(); } g.globalAlpha = 1; };
  const rays = (g, n, r0, r1, c, w, a) => { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = a; for (let i = 0; i < n; i++) { const t = (i + rnd() * .5) / n * TAU; g.beginPath(); g.moveTo(Math.cos(t) * r0, Math.sin(t) * r0); g.lineTo(Math.cos(t) * r1, Math.sin(t) * r1); g.stroke(); } g.globalAlpha = 1; };
  const ball = (R, p) => (u) => R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 2)), p || .5);
  const D = F.defs = {
    negi: { name: '長ねぎ', L: 3.7, crisp: .8, rough: .38, r: (u) => .235 + .03 * Math.sin(u * 3) + .025 * smooth(.06, 0, u), side: (u, a, R) => R(smooth(.25, .75, 1 - u) + (noise(a * 5, u * 2) - .5) * .12), ramp: ramp([[0, '#2f7a3a'], [.35, '#6fae4c'], [.6, '#cfe6a0'], [.8, '#f6f7e6'], [1, '#fffef6']]),
      cap: (g) => { circ(g, 0, 0, 1, '#eaf5cf'); for (let i = 0; i < 6; i++) { circ(g, .02 * i, 0, .93 - i * .15, i % 2 ? '#dcedb4' : '#fbfdf0'); g.strokeStyle = 'rgba(140,175,90,.75)'; g.lineWidth = .03; g.beginPath(); g.arc(.02 * i, 0, .93 - i * .15, 0, TAU); g.stroke(); } circ(g, .1, 0, .12, '#a9c86c'); }, tint: .55 },
    ninjin: { name: 'にんじん', L: 3.1, crisp: 1, rough: .5, r: (u) => lerp(.17, .47, Math.pow(u, .7)) * (u < .04 ? .6 + u * 10 : 1) * (1 + .02 * Math.sin(u * 60)), side: (u, a, R) => R(noise(u * 40, a * 2) * .8 + .1), ramp: ramp([[0, '#d9661a'], [.6, '#f07f24'], [1, '#f79a3c']]),
      cap: (g) => { circ(g, 0, 0, 1, '#ef7a1f'); circ(g, 0, 0, .93, '#fb9433'); rays(g, 46, .45, .9, '#ffb35c', .02, .55); g.fillStyle = '#ffb648'; g.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * TAU, r = .4 + .07 * Math.sin(t * 6); g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.fill(); rays(g, 22, .06, .34, '#ffd27a', .025, .8); } },
    kyuuri: { name: 'きゅうり', L: 3.3, crisp: 1, rough: .35, r: (u) => .3 * Math.pow(Math.sin(clamp(u, .015, .985) * PI), .22), disp: (u, a) => 1 + .05 * Math.pow(noise(u * 34, a * 3.2), 4) * 3, side: (u, a, R) => R(noise(u * 3, a * 4) * .7 + .15 * Math.sin(a * 9)), ramp: ramp([[0, '#1d4f22'], [.5, '#2f7031'], [1, '#5b9a45']]),
      cap: (g) => { circ(g, 0, 0, 1, '#3c7d35'); circ(g, 0, 0, .94, '#d3ebaa'); circ(g, 0, 0, .74, '#e9f6cd'); for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * TAU / 3); g.fillStyle = '#c8e39a'; g.beginPath(); g.ellipse(0, -.36, .3, .27, 0, 0, TAU); g.fill(); for (let i = 0; i < 7; i++) { const t = -PI * .95 + i * .3; g.fillStyle = '#fbfae0'; g.save(); g.translate(Math.cos(t) * .27, -.33 + Math.sin(t) * .22); g.rotate(t); g.beginPath(); g.ellipse(0, 0, .085, .035, 0, 0, TAU); g.fill(); g.restore(); } g.restore(); } } },
    tomato: { name: 'トマト', L: 1.35, crisp: .15, rough: .18, r: ball(.76, .46), disp: (u, a) => 1 + .03 * Math.cos(a * 5) * smooth(.4, 1, Math.abs(u * 2 - 1)), side: (u, a, R) => R(noise(u * 4, a) * .5 + .5 * (1 - u)), ramp: ramp([[0, '#d8261b'], [1, '#ef4a2a']]),
      cap: (g) => { circ(g, 0, 0, 1, '#d5261b'); circ(g, 0, 0, .93, '#ee5a42'); for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * TAU / 5 + .2); g.fillStyle = '#c92a18'; g.beginPath(); g.ellipse(0, -.53, .27, .25, 0, 0, TAU); g.fill(); g.fillStyle = '#e8642a'; g.beginPath(); g.ellipse(0, -.53, .22, .2, 0, 0, TAU); g.fill(); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; g.fillStyle = '#ffe3a0'; g.beginPath(); g.ellipse(Math.cos(t) * .15, -.53 + Math.sin(t) * .13, .042, .026, t, 0, TAU); g.fill(); } g.restore(); } circ(g, 0, 0, .15, '#f7a48c'); } },
    kiwi: { name: 'キウイ', L: 1.5, crisp: .1, rough: .95, r: ball(.56, .42), side: (u, a, R) => R(noise(u * 30, a * 14)), ramp: ramp([[0, '#5f4322'], [1, '#93703f']]),
      cap: (g) => { circ(g, 0, 0, 1, '#8a6a3c'); circ(g, 0, 0, .95, '#7fb52c'); circ(g, 0, 0, .8, '#98c93a'); rays(g, 60, .2, .9, '#cfe87a', .022, .6); g.fillStyle = '#f7f6d4'; g.beginPath(); g.ellipse(0, 0, .26, .19, 0, 0, TAU); g.fill(); for (let i = 0; i < 46; i++) { const t = i / 46 * TAU, r = .4 + (i % 3) * .06; g.fillStyle = '#1d1a14'; g.save(); g.translate(Math.cos(t) * r, Math.sin(t) * r); g.rotate(t); g.beginPath(); g.ellipse(0, 0, .042, .02, 0, 0, TAU); g.fill(); g.restore(); } } },
    renkon: { name: 'れんこん', L: 2.4, crisp: 1, rough: .55, r: (u) => .56 * Math.pow(Math.sin(clamp(u, .04, .96) * PI), .3), side: (u, a, R) => R(noise(u * 20, a * 5)), ramp: ramp([[0, '#c9a77a'], [1, '#ecd9b8']]),
      cap: (g) => { circ(g, 0, 0, 1, '#d8bd92'); circ(g, 0, 0, .94, '#f8eedb'); const hole = (x, y, r) => { circ(g, x, y, r + .035, '#e0cba6'); circ(g, x, y, r, '#5d4a34'); circ(g, x + .02, y + .03, r * .8, '#3c2f22'); }; for (let k = 0; k < 8; k++) { const t = k / 8 * TAU; hole(Math.cos(t) * .58, Math.sin(t) * .58, k % 2 ? .15 : .18); } hole(0, 0, .09); hole(.2, .16, .05); } },
    tamanegi: { name: '紫たまねぎ', L: 1.35, crisp: .9, rough: .25, r: ball(.68, .48), side: (u, a, R) => R(.5 + .5 * Math.sin(a * 22 + noise(u * 3, a) * 3)), ramp: ramp([[0, '#6d1d4d'], [1, '#a83f78']]),
      cap: (g) => { circ(g, 0, 0, 1, '#7a2457'); for (let i = 0; i < 8; i++) { const r = .96 - i * .118; circ(g, 0, 0, r, '#b45a92'); circ(g, 0, 0, r - .025, i % 2 ? '#f4deec' : '#fdf3f9'); } } },
    tamago: { name: 'ゆでたまご', L: 1.3, crisp: 0, rough: .22, r: (u) => .47 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 2.1)), .48) * (1 + .1 * (u - .5)), side: (u, a, R) => R(noise(u * 3, a)), ramp: ramp([[0, '#f6f1e6'], [1, '#fffdf7']]), nv: 5, pick: (u) => Math.min(4, Math.floor(Math.abs(u * 2 - 1) * 5.6)),
      cap: (g, v) => { circ(g, 0, 0, 1, '#fffdf6'); const r = [.64, .6, .5, .3, 0][v]; if (r) { circ(g, .02, 0, r, '#f0a024'); circ(g, .02, 0, r * .93, '#ffb52e'); circ(g, .02, 0, r * .62, '#ff9412'); circ(g, -.1, -.12, r * .2, '#ffc65a'); } } },
    futomaki: { name: '太巻き', L: 3, crisp: .25, rough: .8, r: () => .56, side: (u, a, R) => R(noise(u * 50, a * 20)), ramp: ramp([[0, '#0f1a14'], [1, '#26352b']]),
      cap: (g) => { circ(g, 0, 0, 1, '#16211a'); circ(g, 0, 0, .94, '#f3efe4'); for (let i = 0; i < 260; i++) { const t = rnd() * TAU, r = Math.sqrt(rnd()) * .9; g.save(); g.translate(Math.cos(t) * r, Math.sin(t) * r); g.rotate(rnd() * PI); g.fillStyle = rnd() < .5 ? '#fffdf6' : '#e6dfcf'; g.beginPath(); g.ellipse(0, 0, .075, .034, 0, 0, TAU); g.fill(); g.restore(); } const b = (x, y, w, h, c, d) => { g.fillStyle = d; g.fillRect(x - .015, y - .015, w + .03, h + .03); g.fillStyle = c; g.fillRect(x, y, w, h); }; b(-.42, -.34, .4, .34, '#ffd34d', '#e0a51f'); b(.03, -.36, .34, .34, '#ff8d6b', '#e2603f'); b(-.38, .06, .3, .3, '#9ccb55', '#5b9433'); b(-.02, .04, .2, .34, '#ff6f86', '#d94c66'); b(.22, .04, .2, .3, '#7a4c2c', '#54311a'); } },
    rollcake: { name: 'ロールケーキ', L: 2.8, crisp: 0, rough: .9, r: () => .68, side: (u, a, R) => R(noise(u * 14, a * 6) * .7 + noise(u * 60, a * 30) * .3), ramp: ramp([[0, '#b86f33'], [1, '#dda05a']]),
      cap: (g) => { circ(g, 0, 0, 1, '#c98445'); circ(g, 0, 0, .95, '#ffe6a6'); speck(g, 260, '#e9bd6a', .8, 0, .95, .014); g.strokeStyle = '#fffaf0'; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 90; i++) { const t = i / 90 * TAU * 1.35 + 2.2, r = .1 + i / 90 * .72; g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } g.lineWidth = .17; g.stroke(); circ(g, 0, 0, .27, '#fffaf0'); circ(g, .02, .02, .17, '#e8324a'); circ(g, .02, .02, .1, '#ff8b93'); } },
    suika: { name: 'すいか', L: 2.1, crisp: .7, rough: .3, r: ball(1.02, .47), side: (u, a, R) => R(smooth(.3, .62, .5 + .5 * Math.sin(a * 9 + (noise(u * 9, a * 2) - .5) * 3.4))), ramp: ramp([[0, '#143d1d'], [.5, '#2c6a2e'], [1, '#79ad4f']]),
      cap: (g) => { circ(g, 0, 0, 1, '#2a5f2c'); circ(g, 0, 0, .965, '#d9ecb6'); circ(g, 0, 0, .9, '#f7c0a8'); circ(g, 0, 0, .86, '#ea3b3b'); circ(g, 0, 0, .5, '#f04a45'); speck(g, 300, '#ff8d84', .5, 0, .84, .016); for (let k = 0; k < 30; k++) { const t = k / 30 * TAU + (k % 2) * .06, r = .46 + (k % 3) * .11; g.save(); g.translate(Math.cos(t) * r, Math.sin(t) * r); g.rotate(t); g.fillStyle = '#231512'; g.beginPath(); g.ellipse(0, 0, .042, .024, 0, 0, TAU); g.fill(); g.restore(); } } },
    orange: { name: 'オレンジ', L: 1.3, crisp: .2, rough: .45, r: ball(.67, .5), side: (u, a, R) => R(noise(u * 40, a * 20)), ramp: ramp([[0, '#ef8411'], [1, '#ffa42c']]),
      cap: (g) => { circ(g, 0, 0, 1, '#f58a12'); circ(g, 0, 0, .95, '#fff0cf'); for (let k = 0; k < 10; k++) { g.save(); g.rotate(k * TAU / 10); g.fillStyle = '#ffa024'; g.beginPath(); g.moveTo(0, -.1); g.quadraticCurveTo(.13, -.4, .235, -.72); g.quadraticCurveTo(0, -.95, -.235, -.72); g.quadraticCurveTo(-.13, -.4, 0, -.1); g.fill(); g.strokeStyle = '#ffc56a'; g.lineWidth = .02; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * .02, -.3); g.lineTo(i * .07, -.76); g.stroke(); } g.restore(); } } },
    chashu: { name: 'チャーシュー', L: 2.4, crisp: 0, rough: .28, r: () => .56, sy: .86, disp: (u, a) => 1 + .04 * Math.sin(u * 40) + .05 * noise(a * 2, u * 5), side: (u, a, R) => R(noise(u * 9, a * 3) * .8 + .2 * Math.sin(u * 80)), ramp: ramp([[0, '#4c1f0f'], [.5, '#7b3a1c'], [1, '#a9602f']]),
      cap: (g) => { circ(g, 0, 0, 1, '#5e2a14'); circ(g, 0, 0, .93, '#c98f72'); circ(g, 0, 0, .86, '#dcae93'); g.lineCap = 'round'; const sw = (r, a0, a1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a0, a1); g.stroke(); }; sw(.72, .3, 3.6, .13, '#f7e6d3'); sw(.5, 2.6, 6.4, .12, '#f7e6d3'); sw(.27, .2, 4, .09, '#f7e6d3'); speck(g, 200, '#a9674b', .5, 0, .85, .02); } },
    pan: { name: 'フランスパン', L: 3.5, crisp: .6, bread: 1, rough: .85, r: (u) => .46 * Math.pow(Math.sin(clamp(u, .01, .99) * PI), .35), sy: .8, disp: (u, a) => 1 + .09 * smooth(.6, 1, Math.cos(a)) * Math.sin(u * 30 + Math.sin(a) * 3), side: (u, a, R) => R(noise(u * 12, a * 4) * .5 + .5 * smooth(-.2, 1, Math.cos(a)) * (.5 + .5 * Math.sin(u * 30 + Math.sin(a) * 3))), ramp: ramp([[0, '#9a5520'], [.5, '#c98436'], [1, '#f0c98a']]),
      cap: (g) => { circ(g, 0, 0, 1, '#a9642a'); circ(g, 0, 0, .92, '#fbf0d3'); for (let i = 0; i < 70; i++) { const t = rnd() * TAU, r = Math.sqrt(rnd()) * .82; g.fillStyle = '#e3cb9b'; g.beginPath(); g.ellipse(Math.cos(t) * r, Math.sin(t) * r, .02 + rnd() * .07, .015 + rnd() * .04, t, 0, TAU); g.fill(); } } },
    piyoame: { name: 'ぴよこ飴', L: 3.2, crisp: 1.3, rough: .12, r: () => .4, side: (u, a, R) => R(Math.floor((a / TAU + 1) * 12) % 2), ramp: ramp([[0, '#ff6f8f'], [1, '#fff6f0']]),
      cap: (g) => { circ(g, 0, 0, 1, '#ff6f8f'); circ(g, 0, 0, .88, '#fffaf2'); circ(g, 0, .04, .68, '#ffd93b'); circ(g, -.24, -.06, .085, '#2a211c'); circ(g, .24, -.06, .085, '#2a211c'); circ(g, -.22, -.09, .03, '#fff'); circ(g, .26, -.09, .03, '#fff'); circ(g, -.42, .16, .1, '#ff9fae'); circ(g, .42, .16, .1, '#ff9fae'); g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(-.12, .08); g.lineTo(.12, .08); g.lineTo(0, .24); g.fill(); g.strokeStyle = '#ffb400'; g.lineWidth = .06; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.07, -.72); g.lineTo(0, -.6); g.lineTo(.08, -.74); g.stroke(); } },
  };
  const _c = new T.Color();
  F.prep = (d) => {   // 材質を1回だけ作る
    if (d.mats && d.lin === F.linear) return d;
    d.lin = F.linear; const n = d.nv || 1, caps = [];
    for (let v = 0; v < n; v++) caps.push(new T.MeshStandardMaterial({ map: d.capTex ? d.capTex(v) : tex(disc(d.capS || 256, (g) => d.cap(g, v))), roughness: d.crisp > .5 ? .32 : .42, vertexColors: true, side: T.DoubleSide }));
    d.mats = [d.sideMat ? d.sideMat() : new T.MeshStandardMaterial({ vertexColors: true, roughness: d.rough }), ...caps];
    return d;
  };
  const sect = (d, u, a, out) => { if (d.sect) return d.sect(u, a, out); const r = d.r(u) * (d.disp ? d.disp(u, a) : 1); out[0] = Math.cos(a) * r * (d.sy || 1); out[1] = Math.sin(a) * r; };
  // a〜b（0〜L）の部分の形。x は a〜b の真ん中が 0
  F.piece = (d, a, b) => {
    F.prep(d);
    const NT = d.nt || 32, NS = clamp(Math.ceil((b - a) / d.L * (d.ns || 44)), 1, 80), mid = (a + b) / 2, P = [], C = [], U = [], I = [], o = [0, 0], g = new T.BufferGeometry();
    for (let i = 0; i <= NS; i++) { const x = lerp(a, b, i / NS), u = x / d.L; for (let j = 0; j <= NT; j++) { const th = j / NT * TAU; sect(d, u, th, o); P.push(x - mid, o[0], o[1]); if (d.sideCol) d.sideCol(u, th, _c, o); else d.side(u, th, (v) => d.ramp(v, _c)); if (F.linear) _c.convertSRGBToLinear(); C.push(_c.r, _c.g, _c.b); U.push(x * .5, o[1] * .5 + (o[0] > 0 ? .5 : 0)); } }
    const w = NT + 1;
    for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) { const q = i * w + j; I.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    const nSide = I.length; g.addGroup(0, nSide, 0);
    const end = (x, sgn) => {
      const u = x / d.L, k = P.length / 3, st = I.length; let R = 0, Rz = 0; for (let j = 0; j < NT; j++) { sect(d, u, j / NT * TAU, o); R = Math.max(R, Math.abs(o[0])); Rz = Math.max(Rz, Math.abs(o[1])); }
      if (R < .015) return;
      _c.setRGB(1, 1, 1); if (d.tint) { const s = new T.Color(); d.side(u, 0, (v) => d.ramp(v, s)); _c.lerp(s, d.tint); } if (F.linear) _c.convertSRGBToLinear();
      P.push(x - mid, 0, 0); U.push(.5, .5); C.push(_c.r, _c.g, _c.b);
      for (let j = 0; j <= NT; j++) { sect(d, u, j / NT * TAU, o); P.push(x - mid, o[0], o[1]); U.push(.5 + .492 * o[1] / Rz, .5 + .492 * o[0] / R); C.push(_c.r, _c.g, _c.b); }
      for (let j = 0; j < NT; j++) sgn > 0 ? I.push(k, k + 1 + j, k + 2 + j) : I.push(k, k + 2 + j, k + 1 + j);
      g.addGroup(st, I.length - st, 1 + (d.pick ? d.pick(u) : 0));
    };
    end(a, -1); end(b, 1);
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const n = g.attributes.normal.array; for (let i = 0; i <= NS; i++) { const p = i * w * 3, q = (i * w + NT) * 3; for (let k = 0; k < 3; k++) n[p + k] = n[q + k] = (n[p + k] + n[q + k]) / 2; }
    const m = mesh(g, d.mats); let R = 0, Rz = 0; for (const x of [a, mid, b]) for (let j = 0; j < 8; j++) { sect(d, x / d.L, j / 8 * TAU, o); R = Math.max(R, Math.abs(o[0])); Rz = Math.max(Rz, Math.abs(o[1])); }
    m.userData.r = R; m.userData.rz = Rz; m.userData.a = a; m.userData.b = b; return m;
  };

  /* ───────── ステーキ（熱の伝わり方の計算結果から色を作る）───────── */
  F.meat = ramp([[20, '#8e1f2c'], [46, '#a3202c'], [52, '#bb2d35'], [57, '#cc4b4a'], [62, '#c97a70'], [67, '#aa7c6b'], [74, '#85634e'], [90, '#6b4f3a']]);
  F.crust = ramp([[0, '#94705a'], [.25, '#9a6234'], [.55, '#6f3a1b'], [1, '#43200f'], [1.45, '#1f110a'], [2, '#0b0807']]);
  F.newSteak = (o) => {   // o: {Tm:Float32Array 下→上, bot, top, edge} … bot/top は焼き目の濃さ
    const N = 24, st = Object.assign({ Tm: new Float32Array(N).fill(20), bot: 0, top: 0, wet: 0 }, o);
    const L = 2.7, th = .44;
    const wz = (u) => .82 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 3.2)), .5) * (1 + .13 * Math.sin(u * 5 + .6)) + .001;
    const sup = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p), c2 = new T.Color();
    const d = {
      name: 'ステーキ', L, crisp: 0, meat: 1, rough: .5, nt: 72, ns: 76, st,
      sect: (u, a, out) => { const w = wz(u), e = Math.min(1, w / .3); out[0] = sup(Math.cos(a), .42) * th / 2 * (.35 + .65 * e) * (1 + .1 * (noise(u * 7, Math.sin(a) * 2) - .5)); out[1] = sup(Math.sin(a), .75) * w; },
      sideCol: (u, a, c, o) => {
        const y = clamp(o[0] / th + .5, 0, 1), z = o[1], x = u * L, n = fbm(x * 5, z * 5 + (o[0] > 0 ? 30 : 0));
        F.meat(st.Tm[Math.round(y * (N - 1))], c);
        const fat = smooth(-.58, -.74, z / wz(.5) + (noise(x * 3, 1) - .5) * .22); if (fat > 0) c.lerp(c2.set('#f4e3c6'), fat * .95);
        const mar = noise(x * 6 + noise(z * 5, x) * 2, z * 11); if (mar > .74) c.lerp(c2.set('#f0d3bd'), (mar - .74) * 1.8);
        const m = lerp(st.bot * smooth(.3, .02, y), st.top * smooth(.7, .98, y), y > .5 ? 1 : 0), mm = Math.max(0, m * (.55 + n * .95)) * (1 - fat * .35);
        if (mm > .02) { F.crust(mm, c2); c.lerp(c2, smooth(0, .28, mm)); }
        c.multiplyScalar(.9 + noise(x * 24, z * 24) * .2);
      },
      sideMat: () => new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .46, clearcoat: .35, clearcoatRoughness: .3 }),
      capTex: () => tex(canvas(384, 128, (g, W, H) => {
        const im = g.createImageData(W, H), c = new T.Color();
        for (let y = 0; y < H; y++) { const v = 1 - y / (H - 1); for (let x = 0; x < W; x++) {
          const n = noise(x * .035, y * .12) * .05, q = clamp((v + n - .025) * (N - 1), 0, N - 1), i = Math.floor(q); F.meat(lerp(st.Tm[i], st.Tm[Math.min(N - 1, i + 1)], q - i), c);
          const f = noise(x * .06 + noise(y * .1, x * .02) * 4, y * .13); if (f > .7) c.lerp(c2.set('#f3d9c4'), (f - .7) * 1.7);
          c.multiplyScalar(.93 + .14 * noise(x * .5, y * .16));
          const eb = v * H, et = (1 - v) * H, t1 = 3 + 3 * noise(x * .1, 3), t2 = 3 + 3 * noise(x * .1, 8);
          if (eb < t1 && st.bot > .05) c.lerp(F.crust(st.bot, c2), .85 * (1 - eb / t1)); if (et < t2 && st.top > .05) c.lerp(F.crust(st.top, c2), .85 * (1 - et / t2));
          if (x < W * .09) c.lerp(c2.set('#f4e3c6'), .85 * smooth(W * .09, W * .05, x + n * 200));
          const k = (y * W + x) * 4; im.data[k] = c.r * 255; im.data[k + 1] = c.g * 255; im.data[k + 2] = c.b * 255; im.data[k + 3] = 255; } }
        g.putImageData(im, 0, 0);
      })),
    };
    return d;
  };
  F.cookedSteak = () => { const N = 24, Tm = new Float32Array(N); for (let i = 0; i < N; i++) { const e = Math.min(i, N - 1 - i) / (N / 2); Tm[i] = 51 + 40 * Math.exp(-e * 6.5); } return F.newSteak({ Tm, bot: .95, top: 1.05 }); };

  /* ───────── 道具 ───────── */
  const woodTex = F.woodTex = (a, b, w, h) => canvas(w || 512, h || 256, (g, W, H) => { const im = g.createImageData(W, H), A = new T.Color(a), B = new T.Color(b); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = noise(x * .008 + 3, y * .05) * 7 + noise(x * .02, y * .4) * .7, t = .5 + .5 * Math.sin(n * TAU * .55), s = t * .7 + noise(x * .05, y * 1.2) * .3, k = (y * W + x) * 4; im.data[k] = lerp(A.r, B.r, s) * 255; im.data[k + 1] = lerp(A.g, B.g, s) * 255; im.data[k + 2] = lerp(A.b, B.b, s) * 255; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); });
  const lathe = F.lathe = (pts, m, seg) => mesh(new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg || 72), m);
  F.board = (w, d) => {
    const g = new T.Group(), s = new T.Shape(), r = .22, x = w / 2, y = d / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    const geo = new T.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 8 });
    const t = tex(woodTex('#b98350', '#e2b57e', 512, 512), [1 / w, 1 / d]); t.offset.set(.5, .5);
    const m = mesh(geo, new T.MeshStandardMaterial({ map: t, roughness: .62 })); m.rotation.x = -PI / 2; m.position.y = -.235; g.add(m); return g;   // 上の面が y=0
  };
  M.knife = () => {   // 刃は z 方向（先が -z）、刃先が y=0
    const g = new T.Group(), s = new T.Shape();
    s.moveTo(1.0, .02); s.quadraticCurveTo(-.6, -.02, -1.75, .2); s.quadraticCurveTo(-1.62, .5, -1.1, .66); s.lineTo(1.0, .68); s.closePath();
    const blade = mesh(new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 18 }), new T.MeshStandardMaterial({ color: col('#eef2f6'), metalness: .72, roughness: .26 }));
    blade.rotation.y = -PI / 2; blade.position.x = .011;
    const e = new T.Shape(); e.moveTo(1.0, .02); e.quadraticCurveTo(-.6, -.02, -1.75, .2); e.lineTo(-1.6, .27); e.quadraticCurveTo(-.6, .1, 1.0, .13); e.closePath();
    const edge = mesh(new T.ExtrudeGeometry(e, { depth: .05, bevelEnabled: false, curveSegments: 18 }), new T.MeshStandardMaterial({ color: col('#f6f9fc'), metalness: .8, roughness: .38 })); edge.rotation.y = -PI / 2; edge.position.x = .025;
    const hs = new T.Shape(); hs.moveTo(.98, .3); hs.lineTo(1.1, .28); hs.quadraticCurveTo(1.8, .3, 2.35, .2); hs.quadraticCurveTo(2.55, .24, 2.5, .46); hs.quadraticCurveTo(2.45, .66, 2.2, .64); hs.lineTo(.98, .69); hs.closePath();
    const han = mesh(new T.ExtrudeGeometry(hs, { depth: .13, bevelEnabled: true, bevelSize: .035, bevelThickness: .045, bevelSegments: 4, curveSegments: 12 }), new T.MeshStandardMaterial({ map: tex(woodTex('#2a1710', '#4d2c1b', 256, 128), [.5, 1]), roughness: .42 })); han.rotation.y = -PI / 2; han.position.x = .065;
    g.add(blade, edge, han);
    for (const z of [1.35, 1.75, 2.15]) for (const sx of [-1, 1]) { const r = mesh(new T.SphereGeometry(.05, 12, 8), std('#d9c08a', { metalness: .9, roughness: .3 })); r.scale.x = .35; r.position.set(sx * .112, .47, z); g.add(r); }
    g.userData.view = { dist: 6.5, target: [0, .3, .3], dir: [.9, .45, .3] }; return g;
  };
  F.WOK = { R: 2.35, rim: 1.85 }; F.WOK.phi = Math.asin(F.WOK.rim / F.WOK.R); F.WOK.h = F.WOK.R * (1 - Math.cos(F.WOK.phi));
  M.wok = () => {   // 内側の底が y=0。内側は半径 R の球の一部
    const g = new T.Group(), W = F.WOK, p = [], n = 22;
    for (let i = 0; i <= n; i++) { const a = W.phi * i / n; p.push([Math.sin(a) * W.R, W.R - Math.cos(a) * W.R]); }
    p.push([W.rim + .03, W.h + .035], [W.rim + .07, W.h + .02], [W.rim + .06, W.h - .04]);
    for (let i = n; i >= 0; i--) { const a = W.phi * i / n; p.push([Math.sin(a) * (W.R + .06), W.R - Math.cos(a) * (W.R + .06)]); }
    const bt = canvas(512, 256, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, v = 120 + 90 * noise(x * .12, y * .1) * noise(x * .03, y * .03 + 5) + 30 * noise(x * .5, y * .5); im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } c.putImageData(im, 0, 0); });
    const iron = new T.MeshStandardMaterial({ color: col('#4a4d54'), metalness: .75, roughness: .5, roughnessMap: new T.CanvasTexture(bt), side: T.DoubleSide });
    g.add(lathe(p, iron, 96));
    const hb = mesh(new T.CylinderGeometry(.1, .13, .7, 16), std('#5b5e66', { metalness: .85, roughness: .4 })), hw = mesh(new T.CylinderGeometry(.16, .125, 1.6, 20), new T.MeshStandardMaterial({ map: tex(woodTex('#5d3a20', '#93633a', 256, 128), [1, 1]), roughness: .5 })), hg = new T.Group();
    hb.position.y = .3; hw.position.y = 1.3; hg.add(hb, hw); hg.position.set(W.rim * Math.cos(.95), W.h - .06, W.rim * Math.sin(.95)); hg.rotation.set(0, 0, 0); hg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(.95), .28, Math.sin(.95)).normalize()); g.add(hg);
    g.userData.view = { dist: 8.5, target: [.2, .4, .3], dir: [.3, .7, .75] }; return g;
  };
  F.PAN = { r: 1.62, rim: 1.95, h: .42 };
  M.fryingPan = () => {
    const g = new T.Group(), P = F.PAN, m = new T.MeshStandardMaterial({ color: col('#2b2c30'), metalness: .35, roughness: .42, side: T.DoubleSide });
    g.add(lathe([[0, 0], [P.r * .5, .002], [P.r, .012], [P.r + .12, .05], [P.rim - .04, P.h - .05], [P.rim, P.h], [P.rim + .05, P.h], [P.rim + .03, P.h - .07], [P.r + .18, -.02], [P.r, -.07], [0, -.07]], m, 96));
    const ring = lathe([[P.rim - .005, P.h - .012], [P.rim + .05, P.h + .008], [P.rim + .06, P.h - .02]], std('#c9ced6', { metalness: .95, roughness: .25 }), 96); g.add(ring);
    const hg = new T.Group(), a = mesh(new T.CylinderGeometry(.09, .13, .5, 14), std('#aab0b8', { metalness: .9, roughness: .3 })), b = mesh(new T.CylinderGeometry(.14, .11, 1.9, 18), std('#1c1c20', { roughness: .55 })); a.position.y = .2; b.position.y = 1.35; b.scale.z = a.scale.z = .6; hg.add(a, b);
    hg.position.set(P.rim * .62, P.h - .08, P.rim * .78); hg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(.62, .16, .78).normalize()); g.add(hg);
    g.userData.view = { dist: 8.5, target: [.3, .2, .4], dir: [.3, .75, .7] }; return g;
  };
  F.plate = (r, color, rim, sx) => { const g = new T.Group(), m = shiny(color, { roughness: .28 }); const p = lathe([[0, .05], [r * .62, .05], [r * .72, .075], [r * .97, .2], [r, .215], [r * 1.01, .2], [r * .75, .03], [r * .6, 0], [0, 0]], m, 96); g.add(p); if (rim) { const q = lathe([[r * .925, .187], [r * .962, .205]], new T.MeshStandardMaterial({ color: col(rim), roughness: .3, side: T.DoubleSide }), 96); q.castShadow = false; g.add(q); } g.scale.x = sx || 1; return g; };
  F.bowl = (r, m) => { const p = [], n = 16; for (let i = 0; i <= n; i++) { const a = i / n * 1.35; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } p.push([r * 1.04, r * .8]); for (let i = n; i >= 0; i--) { const a = i / n * 1.35; p.push([Math.sin(a) * (r + .04) + .001, r - Math.cos(a) * (r + .04)]); } m.side = T.DoubleSide; return lathe(p, m, 64); };

  /* ───────── 米つぶ ───────── */
  F.grainGeo = () => { const g = new T.SphereGeometry(1, 7, 6); g.scale(.092, .042, .045); return g; };
  F.chunkGeo = (s, j) => { const g = new T.IcosahedronGeometry(s, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (hash(Math.round(p.getX(i) * 90), Math.round(p.getY(i) * 90 + p.getZ(i) * 170)) - .5) * j; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .55, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  F.negiGeo = () => { const g = new T.TorusGeometry(.062, .024, 5, 10); g.scale(1, 1, 1.5); return g; };
  F.cubeGeo = () => { const g = new T.BoxGeometry(.15, .12, .15); return g; };
  // [geo, matrix, color] を1つの形にまとめる
  F.merge = (list, material) => {
    let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni), v = new T.Vector3(), nm = new T.Matrix3(); let a = 0, b = 0;
    for (const [g, m, c] of list) { const p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (a + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); C[(a + i) * 3] = c.r; C[(a + i) * 3 + 1] = c.g; C[(a + i) * 3 + 2] = c.b; } const k = g.index ? g.index.count : p.count; for (let i = 0; i < k; i++) I[b + i] = a + (g.index ? g.index.getX(i) : i); a += p.count; b += k; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return mesh(g, material || new T.MeshStandardMaterial({ vertexColors: true, roughness: .42 }));
  };
  // 山の形にそって粒をならべる。surf(x,z)→y / inside(x,z) / items: [{geo,color}]（色は変換ずみ）
  F.pile = (surf, A, B, items, layers) => {
    const list = [], q = new T.Quaternion(), q2 = new T.Quaternion(), up = new T.Vector3(0, 1, 0), n = new T.Vector3(), one = new T.Vector3(1, 1, 1), e = .02;
    items.forEach((it, i) => { const t = i * 2.39996, r = Math.sqrt((i + .5) / items.length) * .985, x = Math.cos(t) * r * A, z = Math.sin(t) * r * B, y = surf(x, z); n.set(surf(x - e, z) - surf(x + e, z), 2 * e, surf(x, z - e) - surf(x, z + e)).normalize(); if (n.y < .18) { n.y = .18; n.normalize(); } q.setFromUnitVectors(up, n); q2.setFromEuler(new T.Euler((rnd() - .5) * .9, rnd() * TAU, (rnd() - .5) * .9)); q.multiply(q2); list.push([it.geo, new T.Matrix4().compose(new T.Vector3(x + (rnd() - .5) * .05, y + (rnd() - .5) * .04, z + (rnd() - .5) * .05), q, one), it.color]); });
    return F.merge(list);
  };
  const solid = (surf, A, B, c) => { const g = new T.CircleGeometry(1, 48), p = g.attributes.position; const N = 14, S = 48, P = [], I = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const t = j / S * TAU, r = i / N, x = Math.cos(t) * r * A * .97, z = Math.sin(t) * r * B * .97; P.push(x, surf(x, z) - .05, z); } for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const q = i * (S + 1) + j; I.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setIndex(I); o.computeVertexNormals(); return mesh(o, std(c, { roughness: .7, side: T.DoubleSide })); };
  F.domeY = (x, z) => .05 + .86 * Math.pow(Math.max(0, 1 - (x * x + z * z) / (1.22 * 1.22)), .5);
  F.chahanDome = (colors) => {   // colors: {rice:[Color], egg, negi, meat} 変換ずみの色
    const g = new T.Group(), G = { r: F.grainGeo(), e: F.chunkGeo(.1, .6), n: F.negiGeo(), m: F.cubeGeo() }, items = [], pick = (a) => a[Math.floor(rnd() * a.length)];
    for (let i = 0; i < 950; i++) { const v = rnd(); items.push(v < .09 ? { geo: G.e, color: pick(colors.egg) } : v < .15 && colors.negi.length ? { geo: G.n, color: pick(colors.negi) } : v < .205 && colors.meat.length ? { geo: G.m, color: pick(colors.meat) } : { geo: G.r, color: pick(colors.rice) }); }
    g.add(solid(F.domeY, 1.22, 1.22, '#c98f3a'), F.pile(F.domeY, 1.22, 1.22, items)); return g;
  };
  const many = (n, a, b) => { const o = []; for (let i = 0; i < n; i++) o.push(col(a).lerp(col(b), rnd())); return o; };
  M.chahan = () => {
    const g = new T.Group(); g.add(F.plate(2.05, '#fbfaf6', '#c23b2c'), F.chahanDome({ rice: many(12, '#ffdf94', '#dfa446'), egg: many(6, '#ffc02a', '#f79f14'), negi: many(6, '#5fa544', '#c4dd8c'), meat: many(6, '#a35a38', '#d99a78') }), F.beni());
    g.userData.view = { dist: 6.6, target: [0, .4, 0], dir: [.25, .62, .75] }; return g;
  };
  F.beni = () => { const l = [], b = new T.BoxGeometry(.22, .03, .03); for (let i = 0; i < 46; i++) l.push([b, new T.Matrix4().compose(new T.Vector3(1.38 + (rnd() - .5) * .3, .09 + rnd() * .13, .62 + (rnd() - .5) * .3), new T.Quaternion().setFromEuler(new T.Euler(rnd() * .8, rnd() * 6, rnd() * .8)), new T.Vector3(1, 1, 1)), col('#e0304a').lerp(col('#ff6b78'), rnd())]); return F.merge(l); };

  /* ───────── オムライス ───────── */
  const OM = F.OM = { A: 1.42, B: .92, H: .6, LA: 1.32 };
  F.moundY = (x, z) => .05 + OM.H * Math.pow(Math.max(0, 1 - (x / OM.A) ** 2 - (z / OM.B) ** 2), .55);
  F.omClosed = (a, s, o) => { const k = Math.max(0, 1 - a * a), w = .72 * Math.pow(k, .42), h = .46 * Math.pow(k, .5), t = s * 1.95; o[0] = a * OM.LA; o[2] = Math.sin(t) * w * (Math.abs(s) > .8 ? 1 - (Math.abs(s) - .8) * .8 : 1); const base = .5 - .3 * a * a * a * a; o[1] = base + .16 + h * Math.cos(t) * (Math.cos(t) < 0 ? .45 : 1); return o; };
  F.eggCol = ramp([[0, '#f27200'], [.35, '#f78c02'], [.7, '#f9a80f'], [1, '#f6bd38'], [1.4, '#d99a34'], [1.9, '#96581f']]);
  F.ketchupRice = () => { const g = new T.Group(), G = F.grainGeo(), items = [], c = many(10, '#e8642a', '#f58d43'), pea = new T.SphereGeometry(.07, 8, 6), pc = col('#5fa93c'), ch = F.chunkGeo(.09, .5), cc = col('#e9b98c'); for (let i = 0; i < 900; i++) { const v = rnd(); items.push(v < .03 ? { geo: pea, color: pc } : v < .07 ? { geo: ch, color: cc } : { geo: G, color: c[i % 10] }); } g.add(solid(F.moundY, OM.A, OM.B, '#c9501f'), F.pile(F.moundY, OM.A, OM.B, items)); return g; };
  // うすく焼けた皮（s=-1..1 の筒）と、中のとろとろ。open[] は場所ごとの開きぐあい 0..1
  F.omelette = (cook) => {
    cook = cook === undefined ? .55 : cook; const run = clamp(1.25 - cook, 0, 1);   // とろとろ度
    const g = new T.Group(), NA = 56, NS = 22, NI = 44;
    const grid = (nx, ny, m) => { const P = new Float32Array((nx + 1) * (ny + 1) * 3), C = new Float32Array(P.length), I = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = i * (ny + 1) + j; I.push(q, q + 1, q + ny + 1, q + 1, q + ny + 2, q + ny + 1); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('color', new T.BufferAttribute(C, 3)); b.setIndex(I); const o = mesh(b, m); o.frustumCulled = false; return o; };
    const skinM = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .38, clearcoat: .45, clearcoatRoughness: .3, side: T.DoubleSide }), inM = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: lerp(.42, .16, run), clearcoat: lerp(.2, 1, run), clearcoatRoughness: .12, side: T.DoubleSide });
    const L = grid(NA, NS, skinM), R = grid(NA, NS, skinM), In = grid(NA, NI, inM); g.add(L, R, In);
    const c = new T.Color(), setC = (o, i, v, w) => { F.eggCol(v, c); if (w) c.lerp(new T.Color('#ffe7a0'), w); if (F.linear) c.convertSRGBToLinear(); c.toArray(o.geometry.attributes.color.array, i * 3); };
    for (const [o, sg] of [[L, -1], [R, 1]]) for (let i = 0; i <= NA; i++) for (let j = 0; j <= NS; j++) { const x = i / NA * 3, z = j / NS * sg; setC(o, i * (NS + 1) + j, .78 + cook * .22 + (fbm(x * 4, z * 5) - .5) * .5 + Math.max(0, cook - 1) * .9, 0); }
    for (let i = 0; i <= NA; i++) for (let j = 0; j <= NI; j++) { const n = fbm(i * .32, j * .32 + 4); setC(In, i * (NI + 1) + j, lerp(.05, .75, smooth(.35, .7, n + cook * .15)) + cook * .15, smooth(.6, .78, n) * .5); }
    const o3 = [0, 0, 0], u = g.userData; u.open = new Float32Array(NA + 1); u.cook = cook; u.run = run; u.jig = 0; u.slit = new Float32Array(NA + 1);
    const ez = (v) => v * v * (3 - 2 * v), NZ = new Float32Array((NA + 1) * (NI + 1)); for (let i = 0; i <= NA; i++) for (let j = 0; j <= NI; j++) NZ[i * (NI + 1) + j] = fbm(i * .32, j * .32 + 4);
    // 開いたあとの面の高さ（ケチャップをかけるときにも使う）
    u.surfY = (x, z) => { const a = clamp(x / (OM.A * 1.03), -1, 1), i = clamp(Math.round((a + 1) / 2 * NA), 0, NA), W = halfW(a); if (Math.abs(z) > W) return F.moundY(x, z) + .02; return F.moundY(x, z) + .15; };
    const halfW = (a) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), 2.6)), .5) * (OM.B + lerp(-.12, .16, run)) * (1 + .1 * run * (noise(a * 7, 2) - .4));
    u.halfW = halfW;
    u.rebuild = (t) => {
      const jx = u.jig * Math.sin((t || 0) * 26);
      for (const [o, sg] of [[L, -1], [R, 1]]) { const P = o.geometry.attributes.position.array; for (let i = 0; i <= NA; i++) { const a = i / NA * 2 - 1, e0 = u.open[i], W = halfW(a); for (let j = 0; j <= NS; j++) { const s = j / NS, k = (i * (NS + 1) + j) * 3; F.omClosed(a, s * sg, o3); const e = ez(clamp(e0 * 1.35 - s * .35, 0, 1)), z1 = sg * W * lerp(1.05, .5, s), x1 = a * OM.A * 1.0; o3[1] += jx * .05 * (1 - s); o3[2] += sg * u.slit[i] * .06 * (1 - s) * (1 - s);
        P[k] = lerp(o3[0], x1, e); P[k + 2] = lerp(o3[2], z1, e); P[k + 1] = lerp(o3[1] - u.slit[i] * .05 * Math.pow(1 - s, 6), F.moundY(x1, z1 * .985) + .035 - .02 * (1 - s), e) + Math.sin(e * PI) * .2 * (1 - s); } } o.geometry.attributes.position.needsUpdate = true; o.geometry.computeVertexNormals(); }
      const P = In.geometry.attributes.position.array; for (let i = 0; i <= NA; i++) { const a = i / NA * 2 - 1, e0 = u.open[i], W = halfW(a); for (let j = 0; j <= NI; j++) { const s = j / NI * 2 - 1, k = (i * (NI + 1) + j) * 3; F.omClosed(a * .97, s * .8, o3); o3[2] *= .8; o3[1] = lerp(.72 - .3 * a * a, o3[1], .82) - .03; const e = ez(clamp(e0 * 1.12 - (1 - Math.abs(s)) * .12, 0, 1)), hem = 1 + .07 * run * Math.sin(i * .9 + Math.sin(i * .37) * 3) * Math.abs(s), x1 = a * OM.A * 1.015, z1 = s * W * hem, n = NZ[k / 3]; const cu = (n - .42) * lerp(.24, .34, cook) * (1 - s * s * .6);
        P[k] = lerp(o3[0], x1, e); P[k + 2] = lerp(o3[2], z1, e); P[k + 1] = lerp(o3[1], F.moundY(x1, z1 * .97) + .055 + .1 * Math.pow(Math.max(0, 1 - s * s * s * s), .5) + cu * .8, e) + Math.sin(e * PI) * .08 + jx * .03 * (1 - s * s); } } In.geometry.attributes.position.needsUpdate = true; In.geometry.computeVertexNormals();
      In.visible = u.open.some((v) => v > .001) || u.slit.some((v) => v > 0);
    };
    u.rebuild(0); return g;
  };
  M.omurice = () => {
    const g = new T.Group(), om = F.omelette(.5), u = g.userData; g.add(F.plate(2.0, '#fbfaf6', '#2f5d8c', 1.12), F.ketchupRice(), om);
    let from = 0, to = 1, st = null, last = 0; const set = (v) => { for (let i = 0; i < om.userData.open.length; i++) om.userData.open[i] = clamp(v * 1.6 - i / om.userData.open.length * .6, 0, 1); om.userData.rebuild(last); };
    set(1); u.actions = [['open', 'とろっと割る'], ['close', 'もどす']]; u.act = (k) => { from = k === 'open' ? 0 : 1; to = 1 - from; st = last; }; u.update = (t) => { last = t; if (st !== null) { const v = clamp((t - st) / 1.3, 0, 1); set(lerp(from, to, v)); if (v >= 1) st = null; } };
    u.view = { dist: 6.8, target: [0, .4, 0], dir: [.2, .66, .72] }; return g;
  };
  // 切り分けたステーキを皿にならべる。cuts は切れ目（0..L）
  F.steakFan = (d, cuts) => {
    const g = new T.Group(), e = [0, ...cuts, d.L].sort((a, b) => a - b), n = e.length - 1; let x = 0; const w = [];
    for (let i = 0; i < n; i++) { const t = e[i + 1] - e[i], thin = t < .5, ph = thin ? 1.0 : 0; const m = F.piece(d, e[i], e[i + 1]), h = m.userData.r; const sp = thin ? Math.max(.2, t * .62 + .1) : t + .06; m.rotation.z = ph; m.position.set(x + sp / 2, thin ? h * Math.abs(Math.cos(ph)) + t / 2 * Math.sin(ph) + .02 : h, 0); x += sp; w.push(m); g.add(m); }
    for (const m of w) m.position.x -= x / 2; const s = Math.min(1, 3 / x); g.scale.setScalar(s); return g;
  };
  M.steakPlate = () => {
    const g = new T.Group(), d = F.cookedSteak(), c = []; for (let i = 0; i < 9; i++) c.push(.55 + i * .2); const f = F.steakFan(d, c); f.position.y = .07; f.rotation.y = .25; g.add(F.plate(2.1, '#2b2d33', '#8f7a4a'), f, F.garnish());
    g.userData.view = { dist: 6.4, target: [0, .3, 0], dir: [-.25, .7, .68] }; return g;
  };
  F.garnish = () => {   // クレソンと、くし形ポテト
    const g = new T.Group(), l = [], leaf = new T.SphereGeometry(.13, 10, 6); leaf.scale(1, .25, .85); for (let i = 0; i < 26; i++) l.push([leaf, new T.Matrix4().compose(new T.Vector3(.95 + (rnd() - .5) * .55, .14 + rnd() * .22, -1.02 + (rnd() - .5) * .38), new T.Quaternion().setFromEuler(new T.Euler(rnd() - .5, rnd() * 6, rnd() - .5)), new T.Vector3(1, 1, 1).multiplyScalar(.7 + rnd() * .5)), col('#2f7a2c').lerp(col('#6fb33e'), rnd())]); g.add(F.merge(l, std('#ffffff', { vertexColors: true, roughness: .5 })));
    for (let i = 0; i < 4; i++) { const s = mesh(new T.CylinderGeometry(.24, .24, .62, 14, 1, false, 0, PI * .62), std('#e8b04e', { roughness: .6 })); s.rotation.set(PI / 2, 0, .5 + i * .5); s.position.set(-1.05 + i * .33, .2, -1.08 - (i % 2) * .12); s.scale.x = .8; g.add(s); } return F.shadow(g);
  };
  const cuttable = (k) => () => {   // 切れ目を入れて、たおれる
    const g = new T.Group(), d = D[k], u = g.userData, R = Math.max(d.r(.5) * (d.sy || 1), d.r(.8)), n = d.L > 2 ? 9 : 5, th = d.L > 2 ? .13 : .14, ps = []; let st = null, last = 0, cut = true;
    const body = F.piece(d, 0, d.L - n * th); g.add(body); for (let i = 0; i < n; i++) { const p = F.piece(d, d.L - (i + 1) * th, d.L - i * th); ps.push(p); g.add(p); }
    const set = (v) => { const ext = n * .3 * v; body.position.set((d.L - n * th) / 2 - d.L / 2 - ext * .4, R, 0); ps.forEach((p, i) => { const e = smooth(0, 1, v * (1 + n * .12) - (i) * .12), h = p.userData.r, ph = -1.12 * e, x0 = d.L / 2 - (i + .5) * th; p.rotation.z = ph; p.position.set(x0 - ext * .4 + e * (.22 + (n - 1 - i) * .2 + h * .35), lerp(R, h * Math.cos(ph) + th / 2 * Math.abs(Math.sin(ph)), e), 0); }); };
    set(1); u.actions = [['cut', '切る'], ['join', 'もどす']]; u.act = (a) => { cut = a === 'cut'; st = last; }; u.update = (t) => { last = t; if (st !== null) { const v = clamp((t - st) / .9, 0, 1); set(cut ? v : 1 - v); if (v >= 1) st = null; } };
    u.view = { dist: Math.max(4.6, d.L * 1.75 + 1) + Math.max(0, R - .7) * 5, target: [.25, .25, 0], dir: [.35, .5, .8] }; return g;
  };
  F.CUT_KEYS = Object.keys(D); for (const k of F.CUT_KEYS) M[k === 'pan' ? 'frenchPan' : k] = cuttable(k);
  // きれいな映りこみのない画面では、金属を明るく見せる
  for (const k of ['knife', 'wok', 'fryingPan', 'chahan', 'omurice', 'steakPlate', ...F.CUT_KEYS.map((q) => (q === 'pan' ? 'frenchPan' : q))]) { const f = M[k]; M[k] = () => { const g = f(); if (!F.linear) g.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) { if (m.userData.dim) continue; m.userData.dim = 1; if (m.metalness > .2) m.metalness = .15; m.color.multiplyScalar(.74); } }); return g; }; }
  F.eggGeo = () => { const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * PI; p.push(new T.Vector2(Math.sin(t) * .36 * (1 + .09 * Math.cos(t)), -Math.cos(t) * .47)); } return new T.LatheGeometry(p, 32); };
})(typeof window !== 'undefined' ? window : globalThis);
