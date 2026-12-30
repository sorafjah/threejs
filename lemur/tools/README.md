# ワオキツネザルの作り方（Blender 5.3 だけで動く）

1. `blender -b ../../trainer/tools/trainer.blend -P build.py` 形・色・骨・動きを作り、`lemur.blend` と `../lemur.glb` を書き出す（尻尾の動きは `anim.py`）
2. `blender -b lemur.blend -P check.py` 検査（くり返しのつながり、尻尾が床や体に当たらないか、足のすべり）
3. `blender -b lemur.blend -P thumb.py` 一覧の写真
4. `blender -b lemur.blend -P shot.py -- Squat 0,20,40 0,90 out.png` 見た目の確認

`build.py` の `LEG` は脚の短さ（変えたら `../lemur.js` の `LEG` も）、`TRIS` はポリゴン数、`tailcurve` は尻尾の形。
尻尾のゆれは `anim.py` の `side`（横）と `up`（上下）、動きごとの大きさは `AMP`。
