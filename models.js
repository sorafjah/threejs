/* 3Dモデルズの 一覧データ。一覧(index.html)と 3D表示(viewer.html)が 両方これを読む。
   新しいモデルは いちばん上に足す（追加日の新しい順に並べて表示する）。足し方は CLAUDE.md。
   glb: ダウンロードできるファイル。写真は thumbs/<key>.jpg */
(function () {
  const M = () => window.Models;
  const chara = (k) => (pal) => window.NEW_CHARS[k].create(pal);
  const L = [];
  const add = (key, name, date, desc, tags, glb, extra) => L.push(Object.assign({ key, name, date, desc, tags, glb, fixed: true, orig: false, scale: 1, make: () => M()[key]() }, extra));

  add('pandaAnime', 'パンダ（アニメ調）', '2026-12-25', '大きな目の、ぬいぐるみみたいな子パンダ', ['うごく', '骨入り'], 'panda-anime.glb', { link: ['https://sorafjah.github.io/pandas2/?look=anime', 'アプリで見る'] });
  add('pandaReal', 'パンダ（本物より）', '2026-12-25', '笹をたべて、ころがって、ねるパンダ', ['うごく', '骨入り'], 'panda-real.glb', { link: ['https://sorafjah.github.io/pandas2/?look=real', '毛つきで見る'] });
  add('octopus', 'タコ', '2026-12-25', '8本の腕と吸盤がなめらかに動くタコ', ['うごく', '骨入り'], 'octopus.glb', { link: ['https://sorafjah.github.io/octopusy/', 'ゲームで見る'] });

  // 食べもの・台所道具（ゲーム「ジュワッ！食堂」から。foods.js）
  add('omurice', 'オムライス', '2026-12-25', '切ると とろっと開く', ['うごく', '食べもの'], 'glb/omurice.glb');
  add('steakPlate', 'ステーキ', '2026-12-25', '切り口は ミディアムレア', ['食べもの'], 'glb/steakPlate.glb');
  add('chahan', 'チャーハン', '2026-12-25', 'お米を ひとつぶずつ 並べた', ['食べもの'], 'glb/chahan.glb');
  [['negi', '長ねぎ'], ['ninjin', 'にんじん'], ['kyuuri', 'きゅうり'], ['tomato', 'トマト'], ['kiwi', 'キウイ'], ['renkon', 'れんこん'], ['tamanegi', '紫たまねぎ'], ['tamago', 'ゆでたまご'], ['futomaki', '太巻き'], ['rollcake', 'ロールケーキ'], ['suika', 'すいか'], ['orange', 'オレンジ'], ['chashu', 'チャーシュー'], ['frenchPan', 'フランスパン'], ['piyoame', 'ぴよこ飴', 'どこを切っても ひよこの顔']]
    .forEach(([k, n, d]) => add(k, n, '2026-12-25', d || '輪切りにできる', ['うごく', '食べもの', '軽い'], 'glb/' + k + '.glb'));
  add('wok', '中華なべ', '2026-12-25', '木の持ち手の 鉄なべ', ['道具', '軽い'], 'glb/wok.glb');
  add('fryingPan', 'フライパン', '2026-12-25', '黒いフライパン', ['道具', '軽い'], 'glb/fryingPan.glb');
  add('knife', '包丁', '2026-12-25', '三徳包丁', ['道具', '軽い'], 'glb/knife.glb');
  add('dancerRiko', 'ダンサー リコ', '2026-12-25', 'ポニーテールとヘッドホン。踊りの動き20種類', ['うごく', '骨入り', '表情'], 'dancer-riko.glb', { link: ['https://sorafjah.github.io/dance2/', 'ゲームで見る'] });
  add('dancerGaku', 'ダンサー ガク', '2026-12-25', '後ろかぶりのキャップ。踊りの動き20種類', ['うごく', '骨入り', '表情'], 'dancer-gaku.glb', { link: ['https://sorafjah.github.io/dance2/', 'ゲームで見る'] });
  add('shiba', 'おデブ柴犬', '2026-12-25', 'ふとまゆ・たれ目の、まるっこい柴犬', ['うごく', '骨入り'], null, { link: ['./shiba/', 'きれいに見る'] });
  add('neko', 'ネコちん（本物より）', '2026-12-25', '毛づくろいやあくびをするネコ', ['うごく', '骨入り'], null, { link: ['./neko/', 'きれいに見る'] });
  add('suitMan', '黒服の男', '2026-12-25', 'スーツにサングラス、二丁の銃', ['うごく', '骨入り'], 'suit-man.glb', { link: ['https://sorafjah.github.io/suits/', 'ゲームで見る'] });
  add('woman', '女性（20代）', '2026-12-24', '髪や服まで作りこんだ人物', ['うごく', '骨入り'], 'woman/woman.glb', { link: ['./woman/', 'きれいに見る'] });
  add('man', '男性（20代）', '2026-12-24', '髪や服まで作りこんだ人物', ['うごく', '骨入り'], 'man/man.glb', { link: ['./man/', 'きれいに見る'] });
  add('wrestler', 'プロレスラー（ローポリ）', '2026-12-24', 'カクカクした筋肉のレスラー', ['うごく', '骨入り', '軽い'], 'wrestler.glb');
  add('realDragon', 'ドラゴン（本気版）', '2026-12-22', 'うろこと翼の質感があるドラゴン', ['うごく', '骨入り'], 'real-dragon/real-dragon.glb', { link: ['./real-dragon/', '渓谷で見る'] });
  add('redDragon', 'ドラゴン（ローポリ）', '2026-12-22', '赤いローポリのドラゴン', ['うごく', '骨入り'], 'red-dragon.glb');
  add('figureSkaterGirl', 'フィギュアスケーター（女子）', '2026-12-15', 'ジャンプやスピンができる', ['うごく', '骨入り'], 'glb/figureSkaterGirl.glb');
  add('figureSkaterBoy', 'フィギュアスケーター（男子）', '2026-12-15', 'ジャンプやスピンができる', ['うごく', '骨入り'], 'glb/figureSkaterBoy.glb', { make: () => M().figureSkaterBoy({ palette: 1 }) });
  add('skater', 'メカ戦士', '2026-12-13', 'インラインスケートとバズーカ、光るソード', ['うごく'], 'glb/skater.glb');
  add('iceDragon', '氷のドラゴン', '2026-12-13', '氷のトゲと氷のブレス', ['うごく'], 'glb/iceDragon.glb');
  add('tankBot', 'キャタピラロボ（緑）', '2026-12-13', 'キャタピラで走って3本ツメでつかむ', ['うごく'], 'glb/tankBot.glb');
  add('dragon', 'ドラゴン（ひをふく）', '2026-12-13', '火をふいて飛ぶドラゴン', ['うごく'], 'glb/dragon.glb');
  add('mech', 'タンク型ロボ', '2026-12-13', '戦車のような足のロボ', ['うごく'], 'glb/mech.glb');
  add('crayfish', 'ザリガニ', '2026-12-13', '大きなはさみのザリガニ', ['うごく'], 'glb/crayfish.glb');
  add('excavator', 'パワーショベル', '2026-12-13', '腕が動くショベルカー', ['うごく'], 'glb/excavator.glb');
  [['ball', 'まんまる'], ['egg', 'たまご'], ['gourd', 'ひょうたん'], ['worm', 'いもむし'], ['cube', 'しかく'], ['rabbit', 'うさぎ'], ['car', 'くるま'], ['pudding', 'プリン'], ['bear', 'くま'], ['penguin', 'ペンギン'], ['donut', 'ドーナツ']]
    .forEach(([k, n]) => add(k, n, '2026-11-15', 'パステル色のかわいいキャラ（6色）', ['色がえ', '軽い'], 'glb/' + k + '.glb', { fixed: false, scale: 1.7, make: chara(k) }));
  [['chick', 'ひよこ', 1], ['panda', 'パンダ', 1], ['dog', 'いぬロボ', 0.9], ['cat', 'ネコ', 1.3]]
    .forEach(([k, n, s]) => add(k, n, '2026-07-28', 'はじめに作ったキャラ（色がえできる）', ['色がえ', '軽い'], 'glb/' + k + '.glb', { fixed: false, orig: true, scale: s, make: chara(k) }));
  window.MODEL_LIST = L;
})();
