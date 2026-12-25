# 3Dモデルズ（https://sorafjah.github.io/threejs/）

- `index.html` … 一覧（写真つきカード、新しい順）
- `viewer.html#<key>` … 3D表示
- `models.js` … 一覧データ。2つのページが共通で読む

## モデルを足すとき
1. モデルの `.js` を置き、`viewer.html` の `<script>` に足す（`index.html` には足さない）
2. `models.js` のいちばん上に `add(key, 名前, 追加日, 短い説明, タグ, 保存できるglbかnull)` を足す
3. 写真 `thumbs/<key>.jpg`（480×360、背景 #e9ebf1、全身が入る、20KBくらいまで）を置く
4. 保存できる `.glb` があれば、`index.html` の `SIZES`（と、動きが入っていれば `ANIM`）にも足す
