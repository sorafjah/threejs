# シマエナガと ひよこの作り方（Node だけで動く）

1. `sorafjah/kotori2`、`sorafjah/piyo-line` と `three@0.169.0`（npm）を手もとに置く
2. `KOTORI=<kotori2の場所> THREE_DIR=<node_modules/threeの場所> node --import ./hook.mjs shimaenaga.mjs` → `../shimaenaga.glb`
3. `PIYO=<piyo-lineの場所> THREE_DIR=… node --import ./hook.mjs hiyoko.mjs` → `../hiyoko.glb`

- もとのゲームの形と動きの計算（`js/bird.js`、`js/chick.js`）をそのまま読みこんで写しとる。飛ぶ3つの動きはゲームの計算のまま
- シマエナガの「立つ・はねる・ぶるぶる・おひるね」と、たたんだ羽（`LAYOUT`）は、ゲームにないのでここで作った
- 毛は、同じ形をうすく10層かさね、1枚の絵の透明度を層ごとに違う高さで切っている（`lib.mjs` の `furBall` と `furMats`）
- 作り直したら `birds.js` の `?v=` と `viewer.html` の `birds.js?v=` を上げる
