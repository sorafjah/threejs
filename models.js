/* 3Dモデルズの 一覧データ。一覧(index.html)と 3D表示(viewer.html)が 両方これを読む。
   新しいモデルは いちばん上に足す（追加日の新しい順に並べて表示する）。足し方は CLAUDE.md。
   glb: ダウンロードできるファイル。写真は thumbs/<key>.jpg */
(function () {
  const M = () => window.Models;
  const L = [];
  const add = (key, name, date, desc, tags, glb, extra) => L.push(Object.assign({ key, name, date, desc, tags, glb, scale: 1, make: () => M()[key]() }, extra));

  add('shibuya', '渋谷の町', '2027-01-02', '実際の地図データから作った駅からセンター街のあたり。建物が1軒ずつ別の部品（看板はまだありません）', [], 'shibuya/shibuya.glb', { link: ['./shibuya/', '歩いて見る'], credit: 'shibuya/CREDITS.txt' });
  add('ojisanShirt', 'ワイシャツのおじさん', '2026-12-31', '第一ボタンを開けた白いワイシャツに眼鏡。動き21種類', ['うごく', '骨入り'], 'ojisan-shirt/ojisan-shirt.glb');
  add('jerseyBoy', '青ジャージの男性', '2026-12-31', '黒ぶちメガネに青いジャージの男性。アニメ調の顔と輪郭線', ['骨入り'], 'jersey-boy/jersey-boy.glb', { make: () => M().jerseyBoy({ dim: 0.67 }) });
  add('meganeGirl', 'パーカーの女性', '2026-12-31', 'お団子ヘアに丸メガネ、パーカーの女性。剣やピストルもふくむ動き18種類', ['うごく', '骨入り'], 'megane-girl/megane-girl.glb', { make: () => M().meganeGirl({ dim: 0.6 }) });
  add('shimaenaga', 'シマエナガ', '2026-12-30', 'まっ白でまんまるの小鳥。羽が1まいずつ動く。動き7種類', ['うごく', '骨入り'], 'birds/shimaenaga.glb', { link: ['https://sorafjah.github.io/kotori2/', 'ゲームで見る'] });
  add('hiyoko', 'ひよこ', '2026-12-30', 'ふわふわの黄色いひよこ。歩く・つつく・ころがるなど動き7種類', ['うごく'], 'birds/hiyoko.glb', { link: ['https://sorafjah.github.io/piyo-line/', 'アプリで見る'] });
  add('doutonbori', '道頓堀の町', '2026-12-30', '実際の地図データから作った戎橋のまわり。建物1,470軒が1軒ずつ別の部品（画像を貼らない白い町）', [], 'doutonbori/doutonbori.glb', { credit: 'doutonbori/CREDITS.txt', link: ['https://sorafjah.github.io/maps/doutonbori/', '空を飛んで見る'] });
  add('trainer', 'トレーナーの女性', '2026-12-29', 'スクワットやストレッチを見せる女性。動き10種類', ['うごく', '骨入り'], 'trainer/trainer.glb', { make: () => M().trainer({ dim: 0.7 }), link: ['./trainer/', '向きや速さを変えて見る'] });
  add('ojisanGame', '黒スーツのおじさん', '2026-12-29', '歩く・すわる・剣・ピストルなど動き21種類。ゲームで使える軽い版', ['うごく', '骨入り'], 'ojisan-game.glb');
  add('ojisan', '黒スーツのおじさん（リアル）', '2026-12-29', 'サングラスに黒手袋、きびしい顔の中年男性', [], 'ojisan/ojisan-3dsoft.glb', { link: ['./ojisan/', 'きれいに見る'] });
  add('sheepMoko', 'ひつじ もこ', '2026-12-25', 'まえの子に ついていくだけの、白いひつじ', ['うごく'], 'glb/sheep-moko.glb', { link: ['https://sorafjah.github.io/sheeps/', '毛つきで見る'] });
  add('sheepTaisho', 'ひつじ たいしょう', '2026-12-25', 'まるまった角の、いばりんぼうの大きなひつじ', ['うごく'], 'glb/sheep-taisho.glb', { link: ['https://sorafjah.github.io/sheeps/', '毛つきで見る'] });
  add('sheepPyon', 'こひつじ ぴょん', '2026-12-25', 'リボンをつけた、はねまわる子ひつじ', ['うごく'], 'glb/sheep-pyon.glb', { link: ['https://sorafjah.github.io/sheeps/', '毛つきで見る'] });
  add('sheepPokan', 'ひつじ ぽかん', '2026-12-25', 'ぎょろ目で舌を出した、まぬけなひつじ', ['うごく'], 'glb/sheep-pokan.glb', { link: ['https://sorafjah.github.io/sheeps/', '毛つきで見る'] });
  add('sheepWataame', 'ひつじ わたあめ', '2026-12-25', '毛をかりわすれて、もこもこのひつじ', ['うごく'], 'glb/sheep-wataame.glb', { link: ['https://sorafjah.github.io/sheeps/', '毛つきで見る'] });
  add('corgi', 'コーギー', '2026-12-25', '走る・おすわりができる牧羊犬', ['うごく'], 'glb/corgi.glb', { link: ['https://sorafjah.github.io/sheeps/', '毛つきで見る'] });
  add('pandaAnime', 'パンダ（アニメ調）', '2026-12-25', '大きな目の、ぬいぐるみみたいな子パンダ', ['うごく', '骨入り'], 'panda-anime.glb', { link: ['https://sorafjah.github.io/pandas2/?look=anime', 'アプリで見る'] });
  add('pandaReal', 'パンダ（本物より）', '2026-12-25', '笹をたべて、ころがって、ねるパンダ', ['うごく', '骨入り'], 'panda-real.glb', { link: ['https://sorafjah.github.io/pandas2/?look=real', '毛つきで見る'] });
  add('octopus', 'タコ', '2026-12-25', '8本の腕と吸盤がなめらかに動くタコ', ['うごく', '骨入り'], 'octopus.glb', { link: ['https://sorafjah.github.io/octopusy/', 'ゲームで見る'] });

  add('dancerRiko', 'ダンサー リコ', '2026-12-25', 'ポニーテールとヘッドホン。踊りの動き20種類', ['うごく', '骨入り', '表情'], 'dancer-riko.glb', { link: ['https://sorafjah.github.io/dance2/', 'ゲームで見る'] });
  add('dancerGaku', 'ダンサー ガク', '2026-12-25', '後ろかぶりのキャップ。踊りの動き20種類', ['うごく', '骨入り', '表情'], 'dancer-gaku.glb', { link: ['https://sorafjah.github.io/dance2/', 'ゲームで見る'] });
  add('shiba', 'おデブ柴犬', '2026-12-25', 'ふとまゆ・たれ目の、まるっこい柴犬', ['うごく', '骨入り'], 'shiba.glb', { link: ['./shiba/', 'きれいに見る'] });
  add('neko', 'ネコちん（本物より）', '2026-12-25', '毛づくろいやあくびをするネコ', ['うごく', '骨入り'], 'neko.glb', { link: ['./neko/', 'きれいに見る'] });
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
  window.MODEL_LIST = L;
})();
