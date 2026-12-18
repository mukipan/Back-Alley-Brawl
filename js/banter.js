'use strict';
/**
 * BACK ALLEY BRAWL 2D — Phase 3: 試合前掛け合い ＆ 勝利セリフエンジン (js/banter.js)
 * - 特定マッチ限定の専用掛け合い（15組以上＋病院スタッフ同士の身内掛け合い）
 * - 全43キャラ対応の個性別 試合前セリフ＆勝利セリフ
 * - Canvas上へのスタイリッシュな非ブロッキング掛け合い吹き出し描画（操作を止めない設計）
 */
(function (root) {
    const HOSPITAL_STAFF_IDS = new Set([
        'incho', 'matron', 'sayuri', 'stretcher', 'roentgen', 'drskull', 'aiki'
    ]);

    // 特定マッチ限定の専用掛け合い（順不同で自動マッチング）
    const SPECIAL_MATCHUP_BANTER = [
        {
            a: 'ryuji', b: 'takeshi',
            lineA: 'たけし…今夜の路地裏、決着をつけようぜ！',
            lineB: '上等だ龍！俺の拳が先に沈めるぜ！'
        },
        {
            a: 'chronos', b: 'cinemanoir',
            lineA: '時を止める私に、フィルムの逆再生が通じるかな？',
            lineB: '止めた刻すら、2秒前に巻き戻してお目にかける。'
        },
        {
            a: 'bitbraver', b: 'error98',
            lineA: 'バグの気配…！この世界のシステム異常は僕が討つ！',
            lineB: '[!] 勇者.exe は応答していません。強制終了します。'
        },
        {
            a: 'mofumofu', b: 'kouramaru',
            lineA: 'わぁ♪ 固そうな甲羅だね〜！（…中、見せて？）',
            lineB: 'お前の背中の方がヤバいだろ！俺の殻は絶対に割らせん！'
        },
        {
            a: 'hellshred', b: 'aiki',
            lineA: '爆音LIVEの始まりだ！電話なんか切って拳を上げろ!!',
            lineB: 'ちょっと待って、今サウナの店長から着信が…うるさいな！'
        },
        {
            a: 'kurogane', b: 'musashi',
            lineA: '機密兵器『零式』か…現場の火力で叩き潰してやる！',
            lineB: '銃弾も戦車砲も、我が二刀の次元斬の前では無力。'
        },
        {
            a: 'azazel', b: 'father',
            lineA: '黙示録の使徒よ…神も悪魔も、終末の審判に跪け。',
            lineB: '堕天の翼よ。我が背後の悪魔と天上の神が裁きを下す！'
        },
        {
            a: 'maou', b: 'ryuji',
            lineA: 'よくぞ辿り着いたな小僧…路地裏ごと灰にしてくれる！',
            lineB: '魔王だろうが関係ねぇ！俺のデニムと拳は燃え尽きねぇぜ！'
        },
        {
            a: 'dragon', b: 'maou',
            lineA: 'グォォォッ!! 魔王の玉座、古龍の紅蓮で焼き尽くす！',
            lineB: '面白い…翼ある獣よ、我が黒雷で地に叩き落としてやる！'
        },
        {
            a: 'totonoi', b: 'aiki',
            lineA: 'おうAIKI！今日は極上のロウリュでととのわせてやるぜ！',
            lineB: 'いや、うちのサウナ店長の方が熱いんで呼びますね（ポチッ）'
        },
        {
            a: 'gallo', b: 'gigapump',
            lineA: 'コケッ!! 200kgスクワットの前じゃお前の筋肉もヒヨコだぜ！',
            lineB: 'フハハ！殴られるほど俺のパンプは巨大化するぞ鶏野郎！'
        },
        {
            a: 'sayuri', b: 'matron',
            lineA: '師長！今日の夜勤シフト、さすがに無茶すぎます!!',
            lineB: '口答えはインシデント扱いよ。絶対指導で叩き直してあげる！'
        },
        {
            a: 'gensan', b: 'bacteria',
            lineA: '衛生管理は命だ！激辛ラー油と強火の中華鍋で完全除菌してやる！',
            lineB: 'ギチギチ…高温耐性株へ変異開始…コロニー増殖…！'
        },
        {
            a: 'locker404', b: 'hanako',
            lineA: '…404番ロッカー、空きアリ。怪異同士、中へ入ルカ？',
            lineB: 'ウフフ…呪いのテレビと包丁、ロッカーごと祟ってあげる…'
        },
        {
            a: 'incho', b: 'slotjack',
            lineA: 'フハハ！そのスロット機ごと現金一括で買い取ってやろう！',
            lineB: 'ガチャン！777揃えば院長の資産も全額ジャックポットだぜ！'
        },
        {
            a: 'karin', b: 'gensan',
            lineA: '源さん!! 出前3分で戻ってきたよ！今日こそ時給アップの昇給戦だ!!',
            lineB: 'おうカリン！俺の中華鍋から1本取れたら時給100円上げてやらぁ!!'
        },
        {
            a: 'karin', b: 'ume',
            lineA: 'ウメ婆ちゃん危ないよ！ママチャリ全開だから道あけて〜!!',
            lineB: 'ほっほっほ、この暴走ウォーカーにスピード勝負を挑むとはいい度胸じゃ！'
        },
        {
            a: 'sachiko', b: 'incho',
            lineA: 'ちょっと院長！初診料が高すぎるわよ、今すぐ半額シール貼ってあげる!!',
            lineB: 'な、なにィ!? 現金一括のワシに半額シールだと!? 絶対に貼らせるな!!'
        },
        {
            a: 'sachiko', b: 'ume',
            lineA: 'ウメさん、最後の半額パックは私が先に見つけたんだからね!!',
            lineB: '甘い甘い！タイムセール歴60年のワシに勝てると思っとるのかい！'
        },
        {
            a: 'tanaka', b: 'error98',
            lineA: 'ふざけるな!! 6時間かけて作った未保存のExcelデータを返せぇぇっ!!',
            lineB: '[!] 報告書_最終_確定版(2).xls は完全に削除されました。[OK]'
        },
        {
            a: 'tanaka', b: 'matron',
            lineA: '師長…夜勤明けの顔ですね。お互い残業続きの激務同士、手短に終わらせましょう…',
            lineB: 'あらタナカさん、労基より先に私の絶対指導が飛ぶわよ！覚悟しなさい！'
        },
        {
            a: 'tanaka', b: 'traffic',
            lineA: 'たのむ青になってくれ！ここで信号待ちしたら終電に間に合わないんだ!!',
            lineB: '問答無用の強制赤信号！駆け込み乗車は罰金雷撃の対象だ！'
        },
        {
            a: 'melo', b: 'hellshred',
            lineA: 'ライブハウスはメロのステージだよ☆ メタルに負けない推しコール見せてあげる!!',
            lineB: '上等だアイドル!! 爆音ギターリフとサイリウム、どっちが会場を揺らすか勝負だ!!'
        },
        {
            a: 'melo', b: 'mira',
            lineA: 'ミラちゃん！SNSのいいねより現場の爆レスが最強なんだからね☆',
            lineB: 'ウケるw 現場より100万再生っしょ！コラボ配信しながらバズらせたげる♡'
        },
        {
            a: 'mira', b: 'cinemanoir',
            lineA: 'えっ白黒映画!? 令和は縦長スマホ動画が正義なんだよ〜、撮っちゃうね📸',
            lineB: '縦長画面だと…!? 銀幕の美学への冒涜だ！フィルムに焼き付けてくれよう！'
        },
        {
            a: 'mira', b: 'mofumofu',
            lineA: 'きゃ〜ご当地キャラだ♡ ツーショ撮ろっ！（あれ、背中にチャック映ってない!?）',
            lineB: 'モフッ!! ダメッ、ソノ写真ハ ゼッタイニ 投稿スルナァァァ!!'
        },
        {
            a: 'mira', b: 'aiki',
            lineA: 'ちょっとAIKI！今インスタライブ中だからサウナの電話ちょっと静かにしてくれる？',
            lineB: 'え、あ、すいません店長ちょっと映り込んでるみたいなんで一旦切ります！'
        },
        {
            a: 'kokuryu', b: 'ryuji',
            lineA: 'よくここまで這い上がったな龍…そのデニムに恥じない拳、俺にぶつけてみろ!!',
            lineB: '師匠…あんたの背中をずっと追ってきたんだ！今夜ここで超えてみせるぜ!!'
        },
        {
            a: 'kokuryu', b: 'maou',
            lineA: '魔王だろうが化け物だろうが関係ない。この路地裏の頂点は俺一人だ。',
            lineB: 'ククク…生身の人間風情が、我が黒雷の前でどこまで立っていられるかな！'
        },
        {
            a: 'kokuryu', b: 'takeshi',
            lineA: '龍の好敵手か。その拳の重み、先代帝王の俺が直々に測ってやろう。',
            lineB: '伝説の黒龍さんか…胸を借りるつもりはねぇ、一発ブチ込ませてもらうぜ！'
        },
        {
            a: 'masaki', b: 'kouramaru',
            lineA: 'おおっ、すっげぇ丸くて硬そうなボールだな！165km/hでかっ飛ばしてやるぜ!!',
            lineB: 'ボールじゃねぇ!! 俺の鉄壁の甲羅をバットで叩くなぁぁっ!!'
        },
        {
            a: 'masaki', b: 'ryuji',
            lineA: '甲子園の土を懸けて全力投球だ！路地裏の先輩、真っ向勝負お願いします!!',
            lineB: 'いい目をしてるじゃねぇか球児！その剛速球、俺の拳で打ち返してやるぜ！'
        },
        {
            a: 'masaki', b: 'hellshred',
            lineA: '応援団のブラスバンドに負けない爆音だな！気合い入れてホームラン打つぜ!!',
            lineB: 'ハハッ！甲子園の応援歌より俺の地獄リフの方が熱いぜ、かかってこい球児!!'
        },
        {
            a: 'drgenom', b: 'incho',
            lineA: 'ククク…拝金主義の院長か。あんたの脂肪細胞、キメラの素材に丁度いいな。',
            lineB: '無免許のモグリめ!! 保健所と警備員を呼ぶ前に札束で叩き潰してくれる!!'
        },
        {
            a: 'drgenom', b: 'matron',
            lineA: 'ほう…あらゆる攻撃を跳ね返す肉体か。ぜひ解剖して仕組みを調べたいな。',
            lineB: '不審者発見!! しかも謎の化け物ペットの院内持ち込みは重大な規定違反よ!!'
        },
        {
            a: 'drgenom', b: 'tyrant',
            lineA: '素晴らしい異形だ…キメラ0号の強化パーツとしてサンプルを少し頂こう。',
            lineB: 'キェェェ…解剖ナドサセルカ…鮮魚ノ如ク暴レテヤル!!'
        },
        {
            a: 'drgenom', b: 'bacteria',
            lineA: '未知の病原体コロニーか！キメラ0号に投与したら面白い進化をしそうだ…',
            lineB: 'ギチギチ…闇医者モ合成獣モ、丸ゴト感染支配シテヤル…！'
        },
        {
            a: 'matryona', b: 'gigapump',
            lineA: 'ウフフ…殴られるほどデカくなるの？私は脱皮するほど小さくて速くなるわよ♪',
            lineB: 'なんだと!? 俺の巨大パンプアップ vs 極小高速ドール…筋肉で潰してやる!!'
        },
        {
            a: 'matryona', b: 'mofumofu',
            lineA: 'あら可愛い着ぐるみ♪ パカッと開けて中身を見てあげましょうか？',
            lineB: 'モフッ!! 自分ダケ パカパカ開ケテテヨ!! コッチノ チャックニ 触ルナァァ!!'
        },
        {
            a: 'mokugyo', b: 'father',
            lineA: 'ヨハネ神父！神だ悪魔だ言う前に、俺の爆音木魚ビートで煩悩を浄化しな!!',
            lineB: '騒がしい異教の僧侶よ…その木魚ごと天上の光と魔爪で沈黙させてくれよう。'
        },
        {
            a: 'mokugyo', b: 'hellshred',
            lineA: 'お前のギターリフも熱いが、俺の108連打・除夜の鐘ドロップの方が重低音だぜ!!',
            lineB: 'ハハッ！ファンキー坊主かよ!! メタル vs 爆音読経、どっちが魂を揺らすか勝負だ!!'
        },
        {
            a: 'manhole', b: 'traffic',
            lineA: '地上の信号機野郎か！俺が管理してる地下の配管とマンホールの底力を見せてやるぜ！',
            lineB: '道路の下に無断で穴を開けるな!! 強制赤信号・違反切符を切ってやる!!'
        },
        {
            a: 'senju', b: 'mokugyo',
            lineA: '……木魚を打ち鳴らす騒がしき僧よ。真の慈悲と法力、千の手にて教え諭そう。',
            lineB: 'うわぁぁ本物の千手観音様!? ご、ご利益ありそうだけど俺のビートで一発浄化してみせるぜ!!'
        },
        {
            a: 'senju', b: 'kokuryu',
            lineA: '黒き龍よ。無傷の極みに達せし拳、我が千の掌で受け止めよう。',
            lineB: 'まさかこの路地裏に黄金の巨像が降臨するとはな…面白い、仏だろうと正面から打ち砕く!!'
        },
        {
            a: 'senju', b: 'father',
            lineA: '神と悪魔を背負う者よ……万象は巡り、やがて大合掌の内に帰結する。',
            lineB: '異教の千手巨像か……天上の神と背後の悪魔、総力を挙げて迎え撃とう！'
        },
        {
            a: 'senju', b: 'maou',
            lineA: '傲慢なる魔王よ。その黒雷も煩悩の塵に過ぎぬ。静かに解脱せよ。',
            lineB: 'フハハハ!! 金色の仏像風情が我に説法とは笑わせる！灰にしてくれるわ!!'
        },
        {
            a: 'senju', b: 'ryuji',
            lineA: '黒龍を無傷で越えし若き修羅よ……そなたの魂、我が千手にて試させてもらおう。',
            lineB: 'デカすぎんだろ千手観音!! ビビってなんかいられねぇ、俺の拳でぶち抜いてやるぜ!!'
        },
        {
            a: 'manhole', b: 'kouramaru',
            lineA: 'おおっ、丸くて丈夫そうな蓋だな！俺の鉄マンホールと硬さ比べしようぜ！',
            lineB: '蓋じゃねぇ甲羅だ!! 下水道のワニに噛ませるなよ、絶対に割らせんからな!!'
        },
        {
            a: 'kanibbean', b: 'manhole',
            lineA: 'ワニを連れてるだと!? 宿敵フックワニ海賊団の残党か、甲板ごと沈めてやるぜ!!',
            lineB: '人違いだカニ船長!! 俺のは下水道ワニだ、鉄蓋でまとめて叩き返してやる!!'
        },
        {
            a: 'kanibbean', b: 'kouramaru',
            lineA: 'ガハハ！見事な甲羅じゃねぇか！俺のカニ甲羅とどっちが硬いか海賊流で勝負だ!!',
            lineB: '海賊ガニだと!? 亀の甲羅がハサミなんかに負けるか、鉄壁の守りを見せてやる!!'
        },
        {
            a: 'kanibbean', b: 'kraken',
            lineA: 'クラーケン野郎!! 俺の愛船を沈めようとした借りを4本腕と大砲で返してやるぜ!!',
            lineB: 'ゴボボ…紅ガニ船長カ…ドラム缶ノ中へ引キズリ込ンデ丸茹デニシテヤル…！'
        },
        {
            a: 'kanibbean', b: 'incho',
            lineA: 'ガハハ！金貨と札束の匂いがプンプンするぜ！その財宝、紅海賊団が頂いていく!!',
            lineB: 'な、なにィ!? 巨大カニ海賊だと!? 保健所より先に現金一括で茹でガニにしてやろう!!'
        },
        {
            a: 'kanibbean', b: 'slotjack',
            lineA: 'ジャラジャラ金貨を吐き出すだと!? お宝マシンごと俺の船へ積み込んでやるぜ!!',
            lineB: 'ガチャン！777揃えてカニ海賊団の財宝も丸ごとジャックポットで回収だぜ!!'
        },
        {
            a: 'zeta00', b: 'error98',
            lineA: '……[受信信号：未知ノ電算機異常ヲ検知。検体回収ヲ優先]……',
            lineB: '[!] UNIDENTIFIED_FLYING_OBJECT.SYS が不正な処理を実行しました。'
        },
        {
            a: 'zeta00', b: 'drgenom',
            lineA: '……[受信信号：原始的ナ遺伝子結合体ヲ確認。比較標本トシテ回収]……',
            lineB: 'おぉっ本物の異星人か!! キメラ0号どころじゃない、解剖させてもらうぞ!!'
        },
        {
            a: 'zeta00', b: 'chronos',
            lineA: '……[受信信号：局所的時間停止現象ヲ観測。解析プロトコル開始]……',
            lineB: '宇宙の果てからの来訪者か…だが、時の鎖からは円盤ごと逃れられんぞ。'
        },
        {
            a: 'zeta00', b: 'kanibbean',
            lineA: '……[受信信号：甲殻類変異体ヲ確認。牧場検体（牛）ト入レ替エ収容]……',
            lineB: 'なんだてめぇ宇宙人だと!? 俺の愛船をビームで吸い上げたらタダじゃおかねぇぞ!!'
        },
        {
            a: 'zeta00', b: 'kokuryu',
            lineA: '……[受信信号：地球人類ノ特異個体ヲ捕捉。完全誘拐ヲ試行]……',
            lineB: '空飛ぶ円盤に宇宙人か…上等だ、路地裏の拳が宇宙に届くか試してやろう!!'
        },
        {
            a: 'zeta00', b: 'abyss',
            lineA: '……[警告：事象ノ地平線ヲ検知。マザーシップ航行座標ヲ緊急補正]……',
            lineB: 'チッポケナ円盤ヨ…星々ノ如ク、闇ノ底へ飲ミ込ンデヤロウ……'
        }
    ];

    // キャラ固有の汎用イントロセリフ
    const CHAR_INTRO_LINES = {
        ryuji: '路地裏のプライド、見せてやるぜ！',
        takeshi: 'ガードの上からブチ抜いてやるよ！',
        aiki: 'あ、もしもし？今からちょっと喧嘩するんで折り返します。',
        sayuri: 'お注射の時間ですよ？暴れると痛くしますからね♪',
        hanako: '……うしろ、気をつけてね……？',
        keita: '今日の本命は俺だ！万馬券クラスの蹴り、食らいな！',
        ume: '最近の若いもんは軟弱じゃのう…杖でシメてやろうか！',
        tyrant: 'キェェェ…鮮魚ノ如ク、暴レテヤル…！',
        gallo: 'コケコッコー!! 筋肉とバーベルは裏切らねぇぜ！',
        incho: 'フハハ！札束の重み、その顔面に刻み込んでやろう！',
        gensan: 'へいお待ち！地獄の激辛中華鍋、味わってきな！',
        baby: 'バブゥッ!!（錆びた包丁をガチャガチャ鳴らしている）',
        kraken: 'ゴボボ…ドラム缶の暗がりへ引きずり込んでやる…！',
        drskull: 'カカカッ！解剖学の実習台になってもらおうか！',
        totonoi: 'さぁ、極上の熱波と水風呂でととのう時間だぜ！',
        stretcher: 'ピーポー…救急搬送開始。画面端まで直行だ。',
        bacteria: 'ジュルル…感染拡大…全システムを侵食スル…',
        roentgen: '動かないでください。骨格まで透視して差し上げます。',
        traffic: '信号ルール厳守！赤信号で動いたら即・罰金雷撃だ！',
        slotjack: 'ジャラジャラ〜！今夜の運試し、リールを回せ!!',
        pulserobo: '除細動システム起動。360ジュール、充電完了。',
        phantom: '……姿が消えた時、お前の敗北は決まる……',
        doppel: '僕と影、2人分の時間差攻撃を見切れるかな？',
        gigapump: 'さぁ殴ってこい！ダメージが俺の筋肉を巨大化させる！',
        dragon: 'グォォォッ!! 空を制する古龍の業火を味わえ！',
        chronos: 'チクタク…お前の時間はここで終わりだ。',
        vending: 'ガコンッ！つめた〜い氷結か、あったか〜い火傷か選べ！',
        maou: 'フハハハ！我が前に立つ愚か者よ、奈落へ沈め！',
        venus: '濃硫酸の嵐と惑星重力に耐えられるかしら？',
        abyss: 'すべての光も拳も、事象の地平線へ飲み込まれよ。',
        helios: '6000℃の太陽フレアの前で、燃え尽きるがいい！',
        locker404: 'ガタッ…404番ロッカー開扉…覗クナ…',
        azazel: '終末の審判を下す。堕天の翼から逃れる術はない。',
        kurogane: '整列ッ！戦場の現実ってやつを叩き込んでやる！',
        bitbraver: 'ぼうけんの はじまりだ！ レベルをあげて うちたおす！',
        hellshred: 'ボリュームMAX!! 地獄のギターリフで吹き飛べ!!',
        error98: '[!] ERROR_98.EXE 起動。システムを強制終了します。',
        cinemanoir: 'さぁ、カメラを回そうか。名場面の幕開けだ。',
        mofumofu: 'みんな〜♪ モフモフ様だよ！（※背中のチャックは見ないでね）',
        kouramaru: '鉄壁の甲羅に死角なし！……ぜ、絶対に割るなよ!?',
        musashi: '機密プロトコル『零式』起動。一閃にて断つ。',
        father: '祈るがいい。神の聖光と悪魔の黒爪が同時に降り注ぐ。',
        matron: 'あら、ずいぶん元気ね？師長の絶対指導、受けてみなさい！',
        karin: 'へいお待ち!! 麺がのびる前に3分で片付けるよっ！',
        sachiko: '特売の邪魔するヤツは誰だろうと半額シール貼ってやるわよ!!',
        tanaka: 'すみません…今日中に退社したいので、手早く終わらせてもらえますか…',
        melo: 'みんなの視線、全部メロにちょうだい☆ 爆レスLIVE開演だよ〜!!',
        mira: 'やっほー♡ 今日のバズ動画の撮れ高、バッチリ頼むね📸',
        kokuryu: '小細工は要らん。路地裏の伝説とは何か、その身に刻んでやろう。',
        masaki: '九回裏ツーアウト満塁のつもりで全力投球だ！プレイボール!!',
        drgenom: 'ククク…麻酔なしでオペ開始だ。行け、キメラ0号!!',
        matryona: 'パカッと開けてみない？中からもっと速い私が出てくるわよ♪',
        mokugyo: 'YO! 煩悩まみれの顔してんぜ！俺の木魚ビートで一発浄化してやる!!',
        manhole: '足元に気をつけな！地下迷宮のマンホールから俺とワニが飛び出すぜ!!',
        kanibbean: 'ガハハハ!! 紅海賊団の船長様のお通りだ！お宝もプライドも全部奪ってやるぜ!!',
        zeta00: '……（無言のまま真っ黒な瞳でこちらを見つめ、上空から低い無線ノイズが響く）……',
        senju: '……迷える衆生よ。我が千の掌と六道法具にて、静かに解脱へ導こう……',
        smiledummy: 'にこにこ♪ いっぱい練習してね！'
    };

    // キャラ固有の勝利セリフ
    const CHAR_VICTORY_LINES = {
        ryuji: '「へっ、これが路地裏の流儀だ。またいつでも相手してやるぜ！」',
        takeshi: '「ガードが甘ぇんだよ！ジムで出直してきな！」',
        aiki: '「お疲れっしたー！あ、はい店長、今終わりました！」',
        sayuri: '「はい、お大事にどうぞ♪ 次の検診も待ってますね！」',
        hanako: '「……まだ終わらないよ……次も、呼ぶからね……」',
        keita: '「大穴的中ッ!! さぁ、祝勝会は焼肉だぜ！」',
        ume: '「ほっほっほ、まだまだ若いもんには負けんよ！」',
        tyrant: '「ビチビチッ…新鮮ナ勝利ダ…！」',
        gallo: '「コケッ!! 明日もスクワット1000回だぜ!!」',
        incho: '「フハハハ！治療費は1000万円、現金一括で頼むぞ！」',
        gensan: '「お粗末さま！熱いうちに食うのが一番だろ？」',
        baby: '「バブッ!!（満足げにおしゃぶりをくわえ直した）」',
        kraken: '「ゴボボ…イカスミまみれにしてやったぜ…」',
        drskull: '「カカカッ！実に美しい骨格だったぞ！」',
        totonoi: '「どうだ、完全に『ととのった』だろ？最高だぜ！」',
        stretcher: '「搬送完了。安静にしておけ。」',
        bacteria: '「コロニー増殖完了…次ノ宿主ヲ探索中…」',
        roentgen: '「異常所見多数。しっかり休養してくださいね。」',
        traffic: '「違反切符を切っておいたぞ！安全運転を心がけろ！」',
        slotjack: '「777 JACKPOT!! 今日の引きは最高だぜ！」',
        pulserobo: '「対象ノ無力化ヲ確認。バイタル安定。」',
        phantom: '「……見えない恐怖に勝てる者などいない……」',
        doppel: '「拍手喝采！影との二重奏、楽しんでもらえたかい？」',
        gigapump: '「最高にパンプしたぜ!! プロテインをくれ!!」',
        dragon: '「グォォォッ!! 焦土の覇者はこの古龍なり！」',
        chronos: '「……そして時は動き出し、お前の敗北だけが残る。」',
        vending: '「ガコンッ！お買い上げありがとうございました！」',
        maou: '「フハハハ！塵芥め、魔王の足元にひれ伏せ！」',
        venus: '「美しさと重力の前では、誰も立っていられないのよ。」',
        abyss: '「すべては静寂の闇へ還った……」',
        helios: '「太陽に挑んだ勇気だけは褒めてやろう。」',
        locker404: '「ガチャン…404番ロッカー、施錠完了…」',
        azazel: '「審判は下った。これが終末の定めだ。」',
        kurogane: '「作戦完了！根性叩き直してやったぞ、休め！」',
        bitbraver: '「やったね！ けいけんち と ゴールド を てにいれた！」',
        hellshred: '「サンキュー路地裏!! アンコールはいつでも歓迎だぜ!!」',
        error98: '「対象データは正常に削除されました。[OK]」',
        cinemanoir: '「……そして、幕は下りた。実に見事な名演だったよ。」',
        mofumofu: '「えへへ♪ 応援ありがとね！（ジジジ…チャック閉めなきゃ）」',
        kouramaru: '「ふぅ…甲羅さえ無傷なら余裕だぜ！（※割れてたら見ないでくれ〜！）」',
        musashi: '「斬るべきものは斬った。プロトコル終了。」',
        father: '「神の慈悲と悪魔の裁き、しかと受け取ったか。」',
        matron: '「ふぅ…さて、次の病棟ラウンドへ行くわよ！」',
        karin: '「まいどあり〜!! 2分48秒で配達完了！熱々のうちに食べてね♪」',
        sachiko: '「はいお買い上げ〜！アンタも今日から50% OFFの見切り品よ！」',
        tanaka: '「ふぅ…これでやっと定時退社……いや、もう24時回ってるじゃないか!!」',
        melo: '「アンコールありがと〜☆ 今日のチェキ会も絶対来てね♡」',
        mira: '「はい神回確定〜♡ 100万いいねありがとう、また次のライブでね📸」',
        kokuryu: '「まだまだ甘いな…だが悪くない拳だ。何度でも挑んでこい。」',
        masaki: '「よっしゃぁぁっ!! 逆転サヨナラ勝利だ!! 次の試合も全力疾走!!」',
        drgenom: '「フフフ…素晴らしい臨床データだ。キメラ0号もご満悦のようだな。」',
        matryona: '「ウフフ♪ あなたも私の中に入れてコレクションしてあげましょうか？」',
        mokugyo: '「喝ッ!! これで108の煩悩もスッキリ浄化だな、サンキュー!!」',
        manhole: '「へっ、地下配管の詰まりも相手の勢いもバッチリ解消だぜ！」',
        kanibbean: '「ガハハハ!! 大勝利だ野郎ども、今夜は金貨の山で宴だぁぁっ!!」',
        zeta00: '「[LOG: ZETA-00] 生体サンプル回収完了。……余剰検体（牛）ヲ現地ニ残置シ撤収スル。」',
        senju: '「……すべては大慈悲の大合掌の内。安らかに眠るがよい……」',
        smiledummy: '「にこにこ♪」'
    };

    const banterState = {
        active: false,
        timer: 0,
        maxTimer: 118,
        p1Id: null,
        p2Id: null,
        p1Name: '',
        p2Name: '',
        p1Line: '',
        p2Line: '',
        isSpecial: false
    };

    function resolveMatchupBanter(id1, id2) {
        if (!id1 || !id2) return null;
        if (id2 === 'smiledummy' || id1 === 'smiledummy') return null;

        // 1. 専用マッチアップ掛け合い
        for (let i = 0; i < SPECIAL_MATCHUP_BANTER.length; i++) {
            const m = SPECIAL_MATCHUP_BANTER[i];
            if (m.a === id1 && m.b === id2) {
                return { p1Line: m.lineA, p2Line: m.lineB, isSpecial: true };
            }
            if (m.a === id2 && m.b === id1) {
                return { p1Line: m.lineB, p2Line: m.lineA, isSpecial: true };
            }
        }

        // 2. 病院スタッフ同士の身内掛け合い
        if (id1 !== id2 && HOSPITAL_STAFF_IDS.has(id1) && HOSPITAL_STAFF_IDS.has(id2)) {
            const n1 = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[id1]) || id1;
            const n2 = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[id2]) || id2;
            return {
                p1Line: `${n2}さん、今は勤務中じゃ…いや、ここで決着をつけましょう！`,
                p2Line: `院内のルールは実力勝負よ、${n1}！申し送り前に片付けるわ！`,
                isSpecial: true
            };
        }

        // 3. 同キャラ対決
        if (id1 === id2) {
            return {
                p1Line: 'なんだと…俺の偽物か!? 本物の実力を見せてやる！',
                p2Line: 'フッ、偽物はお前の方だ。鏡合わせの決着といこうぜ！',
                isSpecial: true
            };
        }

        // 4. 汎用キャラ別イントロ掛け合い
        return {
            p1Line: CHAR_INTRO_LINES[id1] || 'さぁ、全力で来い！',
            p2Line: CHAR_INTRO_LINES[id2] || '容赦はしないぞ！',
            isSpecial: false
        };
    }

    function startPreMatchBanter(p1Id, p2Id) {
        const res = resolveMatchupBanter(p1Id, p2Id);
        if (!res) {
            clearPreMatchBanter();
            return;
        }
        banterState.active = true;
        banterState.maxTimer = res.isSpecial ? 132 : 108;
        banterState.timer = banterState.maxTimer;
        banterState.p1Id = p1Id;
        banterState.p2Id = p2Id;
        banterState.p1Name = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[p1Id]) || p1Id;
        banterState.p2Name = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[p2Id]) || p2Id;
        banterState.p1Line = res.p1Line;
        banterState.p2Line = res.p2Line;
        banterState.isSpecial = !!res.isSpecial;
    }

    function clearPreMatchBanter() {
        banterState.active = false;
        banterState.timer = 0;
    }

    function tickPreMatchBanter() {
        if (!banterState.active) return;
        banterState.timer--;
        if (banterState.timer <= 0) {
            banterState.active = false;
            banterState.timer = 0;
        }
    }

    function getVictoryQuote(winnerId, loserId) {
        if (!winnerId) return '';
        if (winnerId === 'kouramaru' && typeof player1 !== 'undefined' && player1 && player1.id === 'kouramaru' && player1.customState && player1.customState.shellBroken) {
            return '「か、勝ったけど…お願いだから早く甲羅を返してくれ〜!!（赤面）」';
        }
        if (winnerId === 'error98' && loserId === 'bitbraver') {
            return '「[!] 勇者データ.sav の破損を確認。ブルースクリーン完了。」';
        }
        if (winnerId === 'bitbraver' && loserId === 'error98') {
            return '「やった！ システムバグ『エラー98』を かんぜんに しゅうふくした！」';
        }
        if (winnerId === 'chronos' && loserId === 'cinemanoir') {
            return '「巻き戻しなど無駄だ。真の時の支配者は私だ。」';
        }
        if (winnerId === 'cinemanoir' && loserId === 'chronos') {
            return '「時を止めても、フィルムを焼き切れば物語は終わるのさ。THE END。」';
        }
        if (winnerId === 'mofumofu' && loserId === 'kouramaru') {
            return '「わぁ〜甲羅の中って人間だったんだね♪（※こっちの中身はヒミツだよ）」';
        }
        if (winnerId === 'kouramaru' && loserId === 'mofumofu') {
            return '「な、なんだあの背中のチャックは!? 俺のふんどしよりよっぽど危険だろ!!」';
        }
        return CHAR_VICTORY_LINES[winnerId] || '「勝負ありだ！またいつでも相手になってやるぜ！」';
    }

    // Canvasへ掛け合い吹き出しを描画（HUDの下・操作の邪魔にならない位置）
    function drawPreMatchBanter(ctx) {
        if (!banterState.active || banterState.timer <= 0) return;
        if (typeof gameState !== 'undefined' && gameState !== 'playing') return;
        const elapsed = banterState.maxTimer - banterState.timer;
        const fadeIn = Math.min(1, elapsed / 10);
        const fadeOut = banterState.timer < 16 ? (banterState.timer / 16) : 1;
        const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
        if (alpha <= 0.02) return;

        const vw = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
        ctx.save();
        ctx.globalAlpha = alpha;

        // 掛け合いカード描画ヘルパー
        const drawBubble = (x, y, w, h, speaker, line, borderCol, accentBg, isRight) => {
            ctx.save();
            ctx.fillStyle = 'rgba(9, 12, 22, 0.90)';
            ctx.strokeStyle = borderCol;
            ctx.lineWidth = banterState.isSpecial ? 2.4 : 1.8;
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, 10);
            ctx.fill();
            ctx.stroke();

            // 名前バッジ
            ctx.fillStyle = accentBg;
            const tagW = Math.min(w - 16, Math.max(82, speaker.length * 11 + 20));
            const tagX = isRight ? (x + w - tagW - 8) : (x + 8);
            ctx.beginPath();
            ctx.roundRect(tagX, y - 10, tagW, 18, 6);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(speaker, tagX + tagW * 0.5, y - 1);

            // セリフ本文（長ければ自動2行折り返し）
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 12px "Noto Sans JP", sans-serif';
            ctx.textAlign = isRight ? 'right' : 'left';
            const textX = isRight ? (x + w - 12) : (x + 12);
            const maxChars = 25;
            if (line.length > maxChars) {
                const splitAt = Math.min(maxChars, Math.ceil(line.length * 0.54));
                const l1 = line.slice(0, splitAt);
                const l2 = line.slice(splitAt);
                ctx.fillText(l1, textX, y + 21, w - 24);
                ctx.fillText(l2, textX, y + 38, w - 24);
            } else {
                ctx.fillText(line, textX, y + 29, w - 24);
            }
            ctx.restore();
        };

        const boxW = 360;
        const boxH = 50;
        const topY = 98;
        const slideL = (1 - fadeIn) * -32;
        const slideR = (1 - fadeIn) * 32;

        // P1（左）は最初から表示、P2（右）は14フレーム遅れて返答する掛け合いテンポ！
        drawBubble(28 + slideL, topY, boxW, boxH, banterState.p1Name, banterState.p1Line, '#38bdf8', '#0284c7', false);

        if (elapsed >= 14) {
            const p2Fade = Math.min(1, (elapsed - 14) / 10);
            ctx.save();
            ctx.globalAlpha = alpha * p2Fade;
            drawBubble(vw - 28 - boxW + slideR * (1 - p2Fade), topY + 58, boxW, boxH, banterState.p2Name, banterState.p2Line, '#fb7185', '#be123c', true);
            ctx.restore();
        }

        if (banterState.isSpecial) {
            ctx.fillStyle = '#fde047';
            ctx.font = '900 10px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡ SPECIAL MATCHUP ⚡', vw * 0.5, topY - 4);
        }

        ctx.restore();
    }

    root.BABBanter = {
        startPreMatchBanter,
        clearPreMatchBanter,
        tickPreMatchBanter,
        drawPreMatchBanter,
        getVictoryQuote,
        resolveMatchupBanter
    };
    root.startPreMatchBanter = startPreMatchBanter;
    root.clearPreMatchBanter = clearPreMatchBanter;
    root.tickPreMatchBanter = tickPreMatchBanter;
    root.drawPreMatchBanter = drawPreMatchBanter;
    root.getVictoryQuote = getVictoryQuote;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
