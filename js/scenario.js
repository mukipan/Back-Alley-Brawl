'use strict';
/**
 * BACK ALLEY BRAWL 2D — シナリオモード＆必須キャラ解放システム (js/scenario.js)
 * - テーマ別短編ストーリー（全5話・操作キャラ固定・前後ノベル風会話ダイアログ＆スキップ対応）
 * - 必須キャラ解放制：シナリオごとに設定されたキーキャラが全て解放されると自動解禁＆解禁通知モーダル表示！
 * - 第1弾『神々の襲来 ― 高天原フェス大戦 ―』：
 *   必須キャラ：神父・爆レス天使メロ・アザゼル・DJ和尚モクギョ（4体）
 *   全5話クリア報酬：ボスキャラ『降臨神・アマテラス』プレイアブル解放＋専用称号＋1,500 BP！
 */
(function (root) {
    const SCENARIO_LIST = [
        {
            id: 'gods_invasion',
            episodeTag: 'SCENARIO 01',
            title: '神々の襲来 ― 高天原フェス大戦 ―',
            subtitle: '真夜中の路地裏に太陽神が降臨!? 神・仏・堕天使が入り乱れる神域ライブ決戦！',
            icon: '☀️',
            themeColor: 'amber',
            requiredChars: ['father', 'melo', 'azazel', 'mokugyo'],
            rewardCharId: 'amaterasu',
            rewardCharTitle: '降臨神',
            rewardBp: 1500,
            rewardTitle: '神域のライブクラッシャー',
            episodes: [
                {
                    num: 1,
                    title: '真夜中の朝焼け',
                    playerId: 'father',
                    opponentId: 'melo',
                    stage: 'alley',
                    aiRate: 0.56,
                    bpReward: 220,
                    summary: '深夜2時の路地裏が突然真っ昼間のように発光！謎の「神ライブ電波」で暴走したメロを神父が鎮める。',
                    preDialogue: [
                        { side: 'left',  charId: 'father', text: '……おかしいな。まだ深夜2時だというのに、路地裏の空が朝焼けのように光っている。' },
                        { side: 'right', charId: 'melo',   text: 'うわぁぁっ!! なんか頭の中に『声出せーッ!!』って神様のスーパーコールが響いて止まんないよぉ!!' },
                        { side: 'left',  charId: 'father', text: 'お嬢さん、その極太サイリウムの輝き……ただのライブ熱狂ではない。強大な“神気”に当てられているな！' },
                        { side: 'right', charId: 'melo',   text: 'わかんないけどテンションMAX!! 神父さんも一緒にオタ芸コールしよーっ!!' },
                        { side: 'left',  charId: 'father', text: 'やれやれ……まずは熱を冷まさせてもらおう。懺悔の時間だ！' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'melo',   text: 'はぁっ……はぁっ……あれ？ メロ、なんでこんな夜中に全力コールしてたんだろ……？' },
                        { side: 'left',  charId: 'father', text: '正気に戻ったか。どうやら路地裏の奥に、とんでもない光の発生源が降りてきたらしい。' },
                        { side: 'left',  charId: 'father', text: '……この気配、ただの悪魔ではない。急いで奥を確認せねばな。' }
                    ]
                },
                {
                    num: 2,
                    title: '神か仏か、現場の流儀',
                    playerId: 'mokugyo',
                    opponentId: 'father',
                    stage: 'alley',
                    aiRate: 0.64,
                    bpReward: 260,
                    summary: '異変の現場で鉢合わせたDJ和尚と神父。「神の啓示だ」「いや煩悩フェスだ」と宗派のプライドを懸けて激突！',
                    preDialogue: [
                        { side: 'left',  charId: 'mokugyo', text: 'YO! 深夜の路地裏がド派手に光ってると思ったら……あんた、教会の神父さんじゃねぇか！' },
                        { side: 'right', charId: 'father',  text: 'ほう、煩悩をビートで叩き潰す噂のDJ和尚か。下がっていろ、この異常な光は天上の“神の試練”だ。' },
                        { side: 'left',  charId: 'mokugyo', text: 'ハッ、耳を澄ましな神父！ この爆音ベースと紙吹雪……どう聴いても巨大な“煩悩野外フェス”だぜ!!' },
                        { side: 'right', charId: 'father',  text: '神の降臨を煩悩呼ばわりとは聞き捨てならんな。どちらの解釈が正しいか、拳で祈りを捧げ合おう！' },
                        { side: 'left',  charId: 'mokugyo', text: '望むところだ!! 俺の木魚ビートで神父の硬い頭も一発浄化してやるぜ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'father',  text: 'ぐっ……見事なリズムと拳だ。確かに、この光からは荘厳さだけでなく“お祭り騒ぎの熱気”を感じるな。' },
                        { side: 'left',  charId: 'mokugyo', text: 'だろ？ 神様だろうが何だろうが、路地裏で無許可フェスを開くなら俺たちが止めに行くしかねぇ！' },
                        { side: 'right', charId: 'father',  text: '……よかろう、ここは神仏共同戦線だ。背中と現場は任せたぞ、和尚！' }
                    ]
                },
                {
                    num: 3,
                    title: '堕天からの忠告',
                    playerId: 'mokugyo',
                    opponentId: 'azazel',
                    stage: 'alley',
                    aiRate: 0.72,
                    bpReward: 300,
                    summary: '路地裏の奥へ進む2人の前にアザゼルが降臨。「本物の太陽神が降りてきたぞ」と実力を試す前哨戦！',
                    preDialogue: [
                        { side: 'right', charId: 'azazel',  text: 'ククク……愚かな人間どもがノコノコとやって来たな。その先に誰が居座っているか分かっているのか？' },
                        { side: 'left',  charId: 'mokugyo', text: 'うおっ、終末の堕天使アザゼル!? まさか今回の異変、お前の仕業かよ!!' },
                        { side: 'right', charId: 'azazel',  text: '勘違いするな。俺ですら眩しすぎて避難してきたところだ。……“高天原の太陽神”が現代のライブ文化にハマって降りてきやがった。' },
                        { side: 'left',  charId: 'mokugyo', text: '太陽神がライブ文化にハマったぁ!? 意味わかんねぇけど面白くなってきたぜ!!' },
                        { side: 'right', charId: 'azazel',  text: '俺すら越えられんようでは太陽の光に灰にされるだけだ。まずはここで覚悟を見せてもらおう！' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'azazel',  text: '……ふん、悪くないビートだ。神父が背中を預けるだけのことはあるな。' },
                        { side: 'left',  charId: 'mokugyo', text: 'へっ、サンキューな堕天使さん！ で、その太陽神はどこにいるんだ？' },
                        { side: 'right', charId: 'azazel',  text: 'この先だ。ただし門番代わりに、とんでもない“仏の巨像”まで引き寄せられているぞ……気をつけな。' }
                    ]
                },
                {
                    num: 4,
                    title: '神域の門番',
                    playerId: 'mokugyo',
                    opponentId: 'senju',
                    stage: 'livehouse',
                    aiRate: 0.78,
                    bpReward: 360,
                    summary: '黄金の鳥居と照明が並ぶライブ空間の最奥。太陽神の神気に呼応した千手観音が和尚の魂を試す！',
                    preDialogue: [
                        { side: 'left',  charId: 'mokugyo', text: 'うわぁぁっ!! マジで本物の千手観音様が立ちはだかってるじゃねぇか!!' },
                        { side: 'right', charId: 'senju',   text: '……騒がしき木魚の僧よ。太陽神の強烈な光と歓声が、この路地裏の境界を揺るがしている。' },
                        { side: 'left',  charId: 'mokugyo', text: '観音様！ 俺はあの暴走フェスを止めに来たんです、ここを通してください!!' },
                        { side: 'right', charId: 'senju',   text: '神々の襲来を鎮めるには、生半可な法力では足りぬ。……我が千の掌を越え、その資格を証明してみせよ！' },
                        { side: 'left',  charId: 'mokugyo', text: '上等だ!! 仏の道もライブの魂も、全部この木魚ビートに込めてぶち抜いてみせるぜ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'senju',   text: '……見事なり。そなたの煩悩なきリズム、たしかに神の光を照らし返す力がある。' },
                        { side: 'left',  charId: 'mokugyo', text: 'ぜぇっ……ぜぇっ……ありがとうございます、観音様！ これで大手を振ってメインステージへ乗り込めるぜ!!' },
                        { side: 'right', charId: 'senju',   text: '行け、若き僧よ。……すでに太陽の歌姫は、マイクを握り待ち構えているぞ。' }
                    ]
                },
                {
                    num: 5,
                    title: '天照大降臨',
                    playerId: 'mokugyo',
                    opponentId: 'amaterasu',
                    stage: 'livehouse',
                    aiRate: 0.85,
                    bossHpMult: 1.10,
                    bpReward: 1500,
                    summary: 'ついに降臨神・アマテラスと直接対決！朝焼けLEDとペンライトの海と化した路地裏で、神域ライブ決戦の幕が上がる！',
                    preDialogue: [
                        { side: 'right', charId: 'amaterasu', text: 'あーっはっは!! ようこそ“高天原アリーナ”へ!! 路地裏のみんな、声出しは足りてるーっ!? ' },
                        { side: 'left',  charId: 'mokugyo',   text: '出たな太陽神アマテラス!! 真夜中に朝焼け起こして路地裏丸ごとライブ会場にするとは、とんでもねぇ神様だぜ!!' },
                        { side: 'right', charId: 'amaterasu', text: 'だって神社で黙って拝まれるだけじゃ退屈でしょ？ 現代の信仰は“ライブの熱狂とペンライト”が一番なのよ！' },
                        { side: 'left',  charId: 'mokugyo',   text: 'ノリは嫌いじゃねぇが、近所迷惑と神域暴走は別問題だ！ 神父と観音様から預かった想いを乗せて――俺のビートでアンコール終わらせてやる!!' },
                        { side: 'right', charId: 'amaterasu', text: '面白いじゃない、ファンキーな和尚さん♪ じゃあ特等席で浴びせてあげる――太陽神の本気ライブ、開演よ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'amaterasu', text: 'きゃっ……ちょっと待って、あたしの日輪ライブを正面からノリ切ったの、アンタが初めてかも!!' },
                        { side: 'left',  charId: 'mokugyo',   text: 'ふぅっ……最高に熱いステージだったぜ、太陽神さんよ。……そろそろ真夜中の朝焼け、閉幕にしてくれるか？' },
                        { side: 'right', charId: 'amaterasu', text: 'ふふっ、いいわよ。今日は最高の対バンだったし、路地裏ってこんなに面白い連中がいるのね！' },
                        { side: 'right', charId: 'amaterasu', text: '気に入ったわ♪ これからはあたしもいつでも参戦してあげる――次の神々が降りてくる前に、また遊ぼうね！' }
                    ]
                }
            ]
        },
        {
            id: 'midnight_ward',
            episodeTag: 'SCENARIO 02',
            title: '深夜病棟・インシデント24時',
            subtitle: '深夜2時の総合病院で全病棟封鎖！暴走医療機器と怪異、そして禁忌の執刀医に夜勤ナースが挑む！',
            icon: '🏥',
            themeColor: 'emerald',
            requiredChars: ['sayuri', 'incho', 'roentgen', 'pulserobo'],
            rewardCharId: 'drpest',
            rewardCharTitle: '終末執刀医',
            rewardBp: 1800,
            rewardTitle: 'コード・ブラック制圧者',
            episodes: [
                {
                    num: 1,
                    title: '深夜のナースコール',
                    playerId: 'sayuri',
                    opponentId: 'stretcher',
                    stage: 'hospital',
                    aiRate: 0.54,
                    bpReward: 220,
                    summary: '深夜2時の病棟で404号室のナースコールが鳴り止まない！無人ストレッチャー『零号室』が廊下を暴走開始！',
                    preDialogue: [
                        { side: 'left',  charId: 'sayuri',    text: '……ふぅ、やっと申し送りが終わったのに。もう深夜2時よ、誰かしらナースコール連打してるのは。' },
                        { side: 'right', charId: 'stretcher', text: 'ピーポー……ピーポー……全病棟封鎖、『コード・ブラック』発令。強制搬送を開始する。' },
                        { side: 'left',  charId: 'sayuri',    text: 'ちょ、ちょっと待って！ 誰も乗ってないストレッチャーがこっちに突っ込んでくるんだけど!? ' },
                        { side: 'right', charId: 'stretcher', text: '対象を確認。壁まで直行搬送する。安静にしていろ。' },
                        { side: 'left',  charId: 'sayuri',    text: '夜勤中に暴走なんて許さないんだから！ 点滴棒で止めてみせるわよ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'stretcher', text: 'ガコン……警告……最上階の禁忌手術室より、異常信号を検知……' },
                        { side: 'left',  charId: 'sayuri',    text: 'はぁっ……なんとかブレーキかけたわ。でも全病棟のシャッターが閉まってる……！' },
                        { side: 'left',  charId: 'sayuri',    text: '最上階で何が起きてるの？ 検体室の方も騒がしいわね、急いで見に行かなきゃ！' }
                    ]
                },
                {
                    num: 2,
                    title: '検体漏洩パニック',
                    playerId: 'sayuri',
                    opponentId: 'bacteria',
                    stage: 'hospital',
                    aiRate: 0.60,
                    bpReward: 250,
                    summary: '検査室の扉が破られ、未知の病原体コロニーが院内へ流出！感染拡大を防ぐためSAYURIが迎え撃つ！',
                    preDialogue: [
                        { side: 'left',  charId: 'sayuri',   text: 'うわぁっ、検査室の培養ケースが全部割れてる!! なによこの緑色のネバネバした塊は!!' },
                        { side: 'right', charId: 'bacteria', text: 'ジュルル……封鎖解除……宿主発見……全病棟へ感染拡大ヲ開始スル……' },
                        { side: 'left',  charId: 'sayuri',   text: '院内感染なんて起こしたら師長に何を言われるか分かったもんじゃないわ!!' },
                        { side: 'left',  charId: 'sayuri',   text: '特大注射器の消毒薬、たっぷりお見舞いしてあげるんだから♪' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'bacteria', text: 'ギチギチ……高濃度消毒薬ヲ検知……コロニー一時休眠……' },
                        { side: 'left',  charId: 'sayuri',   text: 'ふぅ、これで培養ケースへ戻せたわ。……でも、ただの事故じゃない。誰かがわざと検体を開放してる……！' }
                    ]
                },
                {
                    num: 3,
                    title: '暴走する診断機器',
                    playerId: 'sayuri',
                    opponentId: 'roentgen',
                    stage: 'hospital',
                    aiRate: 0.66,
                    bpReward: 280,
                    summary: '怪電波に当てられ暴走したDr.レントゲンが廊下を封鎖！「全員の骨格を透視してやる！」とX線照射！',
                    preDialogue: [
                        { side: 'right', charId: 'roentgen', text: '動かないでください……最上階からの緊急指令により、全職員の強制フルスキャンを実施します。' },
                        { side: 'left',  charId: 'sayuri',   text: 'レントゲン先生まで様子がおかしい!? こんな深夜に高出力X線を撃ちまくらないでください!!' },
                        { side: 'right', charId: 'roentgen', text: '異論は認めません。骨格の隅々まで異常所見を炙り出して差し上げましょう……照射開始!!' },
                        { side: 'left',  charId: 'sayuri',   text: 'こうなったら正気に戻すしかないわね！ 先生、ちょっと痛くしますよっ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'roentgen', text: 'ぐっ……ハッ!? 私としたことが、妙な無影灯の信号に意識を乗っ取られていたのか……' },
                        { side: 'left',  charId: 'sayuri',   text: 'よかった、戻りましたね先生！ 患者さんたちの避難誘導をお願いします！' },
                        { side: 'right', charId: 'roentgen', text: 'ええ、任せてください。……あちらの暗がりから、さらに嫌な霊気が近づいています。パルス・ロボも起動しておきましたよ！' }
                    ]
                },
                {
                    num: 4,
                    title: '呪われた深夜病棟',
                    playerId: 'pulserobo',
                    opponentId: 'hanako',
                    stage: 'hospital',
                    aiRate: 0.72,
                    bpReward: 310,
                    summary: '停電した3階病棟で怪異HANAKOが出現！院内防衛モードのパルス・ロボが360J除細動ショックで立ち向かう！',
                    preDialogue: [
                        { side: 'left',  charId: 'pulserobo', text: 'ピピッ……深夜病棟防衛プロトコル起動。前方ニ未登録ノ心肺停止個体ヲ検知。' },
                        { side: 'right', charId: 'hanako',    text: 'ウフフ……停電した病院って大好き……鉄の箱も、呪いのテレビで壊してあげる……' },
                        { side: 'left',  charId: 'pulserobo', text: '脈拍ゼロ、異常霊波ヲ確認。……直チニ 360ジュール除細動ショック デ蘇生・除霊ヲ実行スル！' },
                        { side: 'right', charId: 'hanako',    text: 'やめてよビリビリするの嫌い……うしろ、気をつけてね……!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'hanako',    text: 'きゃぁっ……ビリビリしたぁ……もぅ知らない、上の階の“カラスのお医者さん”の方が怖いんだから……' },
                        { side: 'left',  charId: 'pulserobo', text: '怪異ノ鎮静化ヲ確認。……『カラスノ医師』ノ情報ヲ記録。上層階へ進軍ヲ継続スル。' }
                    ]
                },
                {
                    num: 5,
                    title: '倫理規定違反の来訪者',
                    playerId: 'incho',
                    opponentId: 'drgenom',
                    stage: 'hospital',
                    aiRate: 0.76,
                    bpReward: 340,
                    summary: '騒ぎに乗じてキメラ0号を連れ込んだ無免許の闇医者Dr.ゲノム！病院の威信（と資産）を懸けて成金院長が激怒！',
                    preDialogue: [
                        { side: 'right', charId: 'drgenom', text: 'ククク……コード・ブラックのおかげで警備が手薄だな。最上階の“古の執刀医”の検体、俺が先に頂くとしよう。' },
                        { side: 'left',  charId: 'incho',   text: '待ちたまえ無免許のモグリめ!! ワシのピカピカな病院に、得体の知れん化け物ペットを土足で連れ込むとは何事だ!!' },
                        { side: 'right', charId: 'drgenom', text: 'ほう、拝金主義の成金院長か。ちょうどいい、キメラ0号の夜食になってもらおうか！' },
                        { side: 'left',  charId: 'incho',   text: 'フハハハ!! 修理費も慰謝料も現金一括で請求してやる！ 1000万円札束の重み、思い知るがいい!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'drgenom', text: 'ちっ……札束で殴られてここまで痛いとはな……だが忠告してやる、最上階にいる“ドクター・ペスト”は俺の比じゃないぞ。' },
                        { side: 'left',  charId: 'incho',   text: 'フン、無許可でワシの手術室を使う不届き者め！ SAYURI君、あとは任せたぞ！（ワシは金庫を守らねばならん！）' }
                    ]
                },
                {
                    num: 6,
                    title: '総回診の門番',
                    playerId: 'sayuri',
                    opponentId: 'drskull',
                    stage: 'hospital',
                    aiRate: 0.80,
                    bpReward: 380,
                    summary: '禁忌手術室の扉前で待ち受ける解剖学のDr.スカル。「あの伝説の執刀医に挑む資格があるか、骨身で試そう！」',
                    preDialogue: [
                        { side: 'left',  charId: 'sayuri',  text: 'やっと最上階の手術室前まで来たわ……って、スカル先生!? どうしてそこに立ってるんですか！' },
                        { side: 'right', charId: 'drskull', text: 'カカカッ！ よくここまで辿り着いたなナースSAYURI。この扉の奥に、古の『終末執刀医』が封印されていたのだ。' },
                        { side: 'left',  charId: 'sayuri',  text: 'そんな危ない人、うちの病院に封印しないでくださいよ!! 早く通してください、コード・ブラックを解除します！' },
                        { side: 'right', charId: 'drskull', text: '生半可な腕では即座に全摘出されてしまうぞ！ まずはこの私と解剖学の実習勝負だ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'drskull', text: 'カカカ……見事な手さばきだ。これならあのペストマスクの怪物とも渡り合えるかもしれん。' },
                        { side: 'left',  charId: 'sayuri',  text: 'ありがとうございますスカル先生！ さあ、今夜最後の緊急オペを終わらせてみせるわ!!' }
                    ]
                },
                {
                    num: 7,
                    title: 'コード・ブラック終焉',
                    playerId: 'sayuri',
                    opponentId: 'drpest',
                    stage: 'hospital',
                    aiRate: 0.86,
                    bossHpMult: 1.12,
                    bpReward: 1800,
                    summary: '無影灯が眩しく照らす禁忌手術室！4本の手術アームと疫病カラスを従えた終末執刀医『ドクター・ペスト』と最終決戦！',
                    preDialogue: [
                        { side: 'right', charId: 'drpest', text: '……カァ、カァ……ようやく新しい患者が来たか。この病棟はすでに腐りきっている――私が全員、美しく“全摘出”してやろう。' },
                        { side: 'left',  charId: 'sayuri', text: 'あなたがコード・ブラックの黒幕『ドクター・ペスト』ね!! 勝手に全病棟を封鎖して、夜勤シフトを滅茶苦茶にしてくれたわね!!' },
                        { side: 'right', charId: 'drpest', text: 'ククク……古い医術も最新の手術アームも、すべてはこの私が極めた。ナース風情の点滴棒が、我が疫病カラスと骨鋸に届くかな？' },
                        { side: 'left',  charId: 'sayuri', text: 'ナースを甘く見ないで!! 患者さんもこの病院の朝も、私が絶対に守り抜いてみせるんだから!!' },
                        { side: 'right', charId: 'drpest', text: 'いい威勢だ……それでは『パンデミック・オペ』、執刀開始だ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'drpest', text: '……見事な応急処置だ、ナースよ。私の6本アームと疫病カラスを真正面から捌き切るとは……' },
                        { side: 'left',  charId: 'sayuri', text: 'ふぅっ……はぁっ……これでコード・ブラック解除完了!! もう二度と勝手に病棟を封鎖しないでよね！' },
                        { side: 'right', charId: 'drpest', text: 'ククク……実に興味深い医療チームだ。しばらくは大人しく、君たちの戦いに手を貸してやるとしよう。' },
                        { side: 'right', charId: 'matron', text: 'あら、お疲れさまSAYURI♪ 騒動を片付けたのは褒めてあげるけど――今回の『インシデント報告書』、朝8時までに提出よ？' },
                        { side: 'left',  charId: 'sayuri', text: 'ええぇぇっ!? 師長、そっちの方がペスト先生より怖いですぅぅぅ!!' }
                    ]
                }
            ]
        },
        {
            id: 'shopping_wars',
            episodeTag: 'SCENARIO 03',
            title: '商店街・大特売ウォーズ',
            subtitle: '突如現れた超巨大メガモールが『全品定価3倍・タイムセール禁止』を布告！商店街の日常を守る庶民連合が立ち上がる！',
            icon: '🛒',
            themeColor: 'sky',
            requiredChars: ['gensan', 'karin', 'sachiko', 'tanaka'],
            rewardCharId: 'megamart',
            rewardCharTitle: '超巨大レジロボ',
            rewardBp: 1800,
            rewardTitle: '商店街の守護者',
            episodes: [
                {
                    num: 1,
                    title: '出前ルート封鎖!?',
                    playerId: 'karin',
                    opponentId: 'traffic',
                    stage: 'alley',
                    aiRate: 0.56,
                    bpReward: 220,
                    summary: 'メガモールの強制交通規制で商店街の出前ルートが完全封鎖！3分厳守のためカリンが強行突破に挑む！',
                    preDialogue: [
                        { side: 'left',  charId: 'karin',   text: 'へいお待ち〜!! って、あれ!? 商店街の入口が全部『赤信号』になって塞がれてるんだけど!!' },
                        { side: 'right', charId: 'traffic', text: '止まれ！ これより先、メガモール建設区域につき出前自転車の通行を全面禁止する！' },
                        { side: 'left',  charId: 'karin',   text: 'ええっ!? 源さんの熱々ラーメン、あと2分で届けないと麺がのびちゃうよ!!' },
                        { side: 'right', charId: 'traffic', text: '言い訳無用！ 違反者は強制赤信号・罰金雷撃の対象だ!!' },
                        { side: 'left',  charId: 'karin',   text: 'そんな無茶なルール認めないっ！ ママチャリ＆おかもちで強行突破するよぉ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'traffic', text: 'ぐっ……青信号へ強制切替を確認……だが気をつけろ、通り中の自販機までモールに書き換えられたぞ……' },
                        { side: 'left',  charId: 'karin',   text: 'ふぅ、なんとか通れた！ ……って、あっちの自販機からすごい煙が出てる!? ' }
                    ]
                },
                {
                    num: 2,
                    title: '定価3倍の罠',
                    playerId: 'karin',
                    opponentId: 'vending',
                    stage: 'alley',
                    aiRate: 0.62,
                    bpReward: 250,
                    summary: 'モールの電波で1本450円（定価3倍）に値上げされた暴走自販機！お釣りを返さず氷結缶を乱射してくる！',
                    preDialogue: [
                        { side: 'left',  charId: 'karin',   text: '喉乾いたしお茶でも買おうかな……って、1本450円!? しかもお釣りが出ないんだけど!!' },
                        { side: 'right', charId: 'vending', text: 'ガコンッ!! メガマート標準価格ニ改定完了!! 全品定価3倍、文句アル客ハ氷結缶デ制裁スル!!' },
                        { side: 'left',  charId: 'karin',   text: 'うわぁっ、冷たい缶と熱い缶を同時に投げてきた!! 商店街の良心価格を返してよっ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'vending', text: 'ガコン……設定リセット……130円ニ復旧……オ買イ上ゲアリガトウゴザイマシタ……' },
                        { side: 'left',  charId: 'karin',   text: 'よし、元の値段に戻った！ みんなにも『タイムセール禁止令』のこと早く知らせなきゃ！' }
                    ]
                },
                {
                    num: 3,
                    title: 'タイムセールの誇り',
                    playerId: 'sachiko',
                    opponentId: 'ume',
                    stage: 'alley',
                    aiRate: 0.68,
                    bpReward: 280,
                    summary: '最後の半額パックを巡りサチコとウメ婆が一触即発！「敵はメガモールだ！」と拳で語り合い共闘へ！',
                    preDialogue: [
                        { side: 'left',  charId: 'sachiko', text: 'ちょっと聞いてよウメさん!! 新しく出来たメガモールが『半額シール禁止』なんて言い出したのよ!!' },
                        { side: 'right', charId: 'ume',     text: 'ほっほっほ、それは大問題じゃのう……じゃが、その前にカゴに入っておる最後の半額マグロはワシのものじゃ！' },
                        { side: 'left',  charId: 'sachiko', text: 'なっ、私が先に長ネギで押さえたんだからね!! 商店街の主婦の意地、見せてあげるわよ!!' },
                        { side: 'right', charId: 'ume',     text: 'いい度胸じゃサチコ！ モールへ殴り込む前の肩慣らし、付き合ってやろうかのう!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'ume',     text: 'ほっほっほ……相変わらず冷凍ブリの振りが鋭いのう！ これなら巨大モールにも負けんじゃろう。' },
                        { side: 'left',  charId: 'sachiko', text: 'ふぅっ……半額マグロは半分こよウメさん！ さあ、商店街の特売文化を潰そうとする元凶をシメに行くわよ！' }
                    ]
                },
                {
                    num: 4,
                    title: '終電前の逆ギレ',
                    playerId: 'tanaka',
                    opponentId: 'slotjack',
                    stage: 'alley',
                    aiRate: 0.74,
                    bpReward: 310,
                    summary: 'メガモール入口で悪徳ポイントガチャを押し付けるスロット・ジャック！残業帰りのタナカがついに24時ブチギレ！',
                    preDialogue: [
                        { side: 'left',  charId: 'tanaka',   text: 'はぁ……今日も23時55分退社か……せめて商店街の半額弁当を買って帰ろうと思ったら、なんだこのド派手なビルは……' },
                        { side: 'right', charId: 'slotjack', text: 'ジャラジャラ〜!! メガマート会員登録料10万円！ 払わなきゃ帰宅させねぇぜサラリーマン!!' },
                        { side: 'left',  charId: 'tanaka',   text: '……今、なんて言いました？ 商店街の半額弁当を奪った上に、終電前の私から10万円を巻き上げると……？' },
                        { side: 'left',  charId: 'tanaka',   text: '……もう限界だ!! 今夜こそ有給ブチギレ残業モードで、そのリールごと強制退社させてやる!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'slotjack', text: 'ガチャン……大ハズレだぁ……悪かったよ、俺もモールのロボット店長に雇われただけなんだ……' },
                        { side: 'left',  charId: 'tanaka',   text: 'ふぅっ……少しスッキリしました。……あちらの屋台通り、源さんの店まで撤去されかけていますよ！ 急ぎましょう！' }
                    ]
                },
                {
                    num: 5,
                    title: '屋台の意地と中華鍋',
                    playerId: 'gensan',
                    opponentId: 'keita',
                    stage: 'alley',
                    aiRate: 0.79,
                    bpReward: 350,
                    summary: 'モールの用心棒として雇われたギャンブル兄やん（ケイタ）が屋台前へ出現！源さんの灼熱中華鍋が火を吹く！',
                    preDialogue: [
                        { side: 'right', charId: 'keita',  text: 'わりぃな源さん！ メガモールから『万馬券10枚分の報酬』で屋台の立ち退きを頼まれちまってよ！' },
                        { side: 'left',  charId: 'gensan', text: 'ふざけるなケイタ!! 30年守り続けた商店街の屋台を、カネの力ごときで畳めるかよ!!' },
                        { side: 'right', charId: 'keita',  text: 'そう言うと思ってたぜ！ 俺のサラブレッド脚力と源さんの中華鍋、どっちが強ぇか一勝負だ!!' },
                        { side: 'left',  charId: 'gensan', text: '望むところだ!! 激辛ラー油と強火の鉄鍋で、根性ごと炒め直してやらぁ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'keita',  text: 'あちちっ……参ったぜ源さん！ やっぱ商店街のメシは最高だな、用心棒は今すぐ辞めてやらぁ！' },
                        { side: 'left',  charId: 'gensan', text: 'へっ、そうこなくっちゃな！ ……おう、地面が揺れてやがる。奥からメガモールの『親玉』が転がってきやがったぞ!!' }
                    ]
                },
                {
                    num: 6,
                    title: '商店街を守れ！',
                    playerId: 'gensan',
                    opponentId: 'megamart',
                    stage: 'alley',
                    aiRate: 0.86,
                    bossHpMult: 1.14,
                    bpReward: 1800,
                    summary: '商店街を丸ごと買い占める超巨大レジロボ『メガマート・オメガ』が出撃！源さん＆商店街連合の魂を懸けた最終決戦！',
                    preDialogue: [
                        { side: 'right', charId: 'megamart', text: 'ピッ!! イラッシャイマセ!! 非効率ナ商店街及ビ屋台ノ即時撤去ヲ執行シマス。全品定価3倍、割引ハ一切禁止デス。' },
                        { side: 'left',  charId: 'gensan',   text: '出たな巨大レジロボめ!! カリンもサチコさんもタナカも、みんなが笑って通えるこの商店街を潰させるかよ!!' },
                        { side: 'right', charId: 'megamart', text: '警告：定価3倍バーコード砲・照準完了。貴殿ノ中華鍋モ自動ドアプレスデ強制精算シマス。' },
                        { side: 'left',  charId: 'gensan',   text: '上等だ!! 商店街の底力と人情の味――この灼熱中華鍋でテメェのレジ画面に叩き込んでやらぁ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'megamart', text: 'ピピッ……システム損傷……『商店街ノ人情価格』ニ勝テマセン……全品定価3倍プラン、完全撤回シマス……' },
                        { side: 'left',  charId: 'gensan',   text: 'はぁっ……はぁっ……へっ、どうだ！ 商売ってのは数字だけじゃねぇ、人と人の熱気なんだよ！' },
                        { side: 'right', charId: 'megamart', text: 'チーン♪ 学習完了……私モ商店街ノ一員トシテ、『大特売タイムセール』専門レジロボニ生まれ変わリマス！' },
                        { side: 'left',  charId: 'karin',    text: 'やったぁ源さん!! それじゃあ今夜は商店街みんなで打ち上げだ〜！ ラーメン大盛り半額サービスねっ♪' },
                        { side: 'left',  charId: 'gensan',   text: 'おいカリン、勝手に半額にするな!! ……ま、今夜だけは特別に大盤振る舞いだ!!' }
                    ]
                }
            ]
        },
        {
            id: 'cyber_bug_war',
            episodeTag: 'SCENARIO 04',
            title: '電脳バグ大戦 ― 1998年の亡霊 ―',
            subtitle: '街じゅうのスマホとPCが一斉フリーズ！現実世界が1998年のデスクトップ空間へ飲み込まれる中、8bit勇者が起動する！',
            icon: '💻',
            themeColor: 'indigo',
            requiredChars: ['bitbraver', 'error98', 'mira', 'cinemanoir'],
            rewardCharId: 'bsodzero',
            rewardCharTitle: '終末の電脳神',
            rewardBp: 1900,
            rewardTitle: 'システム完全修復者',
            episodes: [
                {
                    num: 1,
                    title: '生配信がバグった!?',
                    playerId: 'mira',
                    opponentId: 'doppel',
                    stage: 'alley',
                    aiRate: 0.56,
                    bpReward: 220,
                    summary: 'バズ姫・ミラの生配信中に画面が突然グリッチ崩壊！画面の向こうから影分身バグ『ドッペル』が飛び出してきた！',
                    preDialogue: [
                        { side: 'left',  charId: 'mira',   text: 'やっほー♡ 今日は路地裏から100万人記念ライブ……って、えっ!? スマホ画面が真っ青にフリーズしたんだけど!!' },
                        { side: 'right', charId: 'doppel', text: 'フフフ……1998年のシステムエラーが現実へ漏れ出したのさ。君のバズ動画、僕の影分身で乗っ取ってあげよう！' },
                        { side: 'left',  charId: 'mira',   text: 'ちょっと何そのキモい影コピー!? せっかくの映え配信が台無しじゃん!!' },
                        { side: 'right', charId: 'doppel', text: 'さぁ、本物とバグ複製、どちらが主役か二重奏で決めようじゃないか！' },
                        { side: 'left',  charId: 'mira',   text: '上等っ！ リングライト自撮り棒でバグごと無加工晒しにしてあげるわよ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'doppel', text: 'お見事……だが、もう街じゅうの空間が『1998年のデスクトップ』へ書き換わり始めているぞ……' },
                        { side: 'left',  charId: 'mira',   text: 'うそ、地面がタスクバーに変わってる!? ……あっ、ポケットの古いゲームカセットが勝手に光り出した!!' }
                    ]
                },
                {
                    num: 2,
                    title: '8bit勇者、起動！',
                    playerId: 'bitbraver',
                    opponentId: 'locker404',
                    stage: 'desktop',
                    aiRate: 0.62,
                    bpReward: 260,
                    summary: '異世界の8bitカセットから飛び出した『ドット・ブレイバー』！電脳空間の入口を塞ぐ404怪異ロッカーをこじ開ける！',
                    preDialogue: [
                        { side: 'left',  charId: 'bitbraver', text: 'ピポッ!! ボクは 8bitの ゆうしゃ ドット・ブレイバー！ このせかいの バグを しゅうふく するために とびだしてきたよ！' },
                        { side: 'right', charId: 'locker404', text: 'ガタッ……ERROR 404 NOT FOUND……コノ先ノ フォルダハ 存在シナイ……中へ 入ルカ？' },
                        { side: 'left',  charId: 'bitbraver', text: 'うわっ、リンクぎれの かいぶつ ロッカーだ！ でも コマンドせんたく すれば こわくない！' },
                        { side: 'left',  charId: 'bitbraver', text: 'いくよ！ たたかう ▶ ドットソード で 404の とびらを こじあけるんだ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'locker404', text: 'ガチャン……404ゲート 解放……最深部ニ『0x000000』ノ 亡霊ガ 待ッテイル……' },
                        { side: 'left',  charId: 'bitbraver', text: 'やったね！ けいけんちを てにいれた！ ……あれ？ なにか 白黒の えいがみたいな ひとが あるいてきたよ？' }
                    ]
                },
                {
                    num: 3,
                    title: '白黒銀幕の干渉',
                    playerId: 'bitbraver',
                    opponentId: 'cinemanoir',
                    stage: 'desktop',
                    aiRate: 0.68,
                    bpReward: 290,
                    summary: 'デジタル侵食を嫌う無声映画の怪人『シネマ・ノワール』が乱入！「電子の亡霊もドット絵もまとめてフィルムに焼き付ける！」',
                    preDialogue: [
                        { side: 'right', charId: 'cinemanoir', text: '……不愉快だな。街全体が安っぽい青白いウィンドウとバグ画面に塗り替えられるとは、銀幕の美学への冒涜だ。' },
                        { side: 'left',  charId: 'bitbraver',  text: 'あっ、ちがうよ！ ボクも このバグを とめに きたんだ！ いっしょに おくへ いこうよ！' },
                        { side: 'right', charId: 'cinemanoir', text: 'ほう、8bitの小僧が主役を張る気か？ ならば私の逆再生フィルムを破ってみせろ、実力を見極めてやろう！' },
                        { side: 'left',  charId: 'bitbraver',  text: 'わかった！ レトロどうし ほんきで しょうぶだ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'cinemanoir', text: '……見事なアクションシーンだったよ、小さな勇者。フィルムはここまでだ、主役の座は君に譲ろう。' },
                        { side: 'left',  charId: 'bitbraver',  text: 'ありがとう 白黒のおじさん！ ……あっ、タスクバーの とけいが『00:98』で とまっちゃった!!' }
                    ]
                },
                {
                    num: 4,
                    title: '止まったシステム時計',
                    playerId: 'bitbraver',
                    opponentId: 'chronos',
                    stage: 'desktop',
                    aiRate: 0.74,
                    bpReward: 320,
                    summary: 'PCのシステム時計が2000年問題ばりに暴走！古時計クロノスが時空をフリーズさせて勇者の行く手を阻む！',
                    preDialogue: [
                        { side: 'right', charId: 'chronos',   text: 'チクタク……システムクロックは『1998年』で永久に停止した。未来など不要だ、このまま時を凍らせてくれよう。' },
                        { side: 'left',  charId: 'bitbraver', text: 'うわぁっ、とけいの かいじんが じかんを とめようと してる！ このままだと せかいが ずっと フリーズしちゃうよ！' },
                        { side: 'right', charId: 'chronos',   text: '8bitの秒針ごときで、我がタイムストップを抜けられるかな？ 12時の鐘を鳴らそう！' },
                        { side: 'left',  charId: 'bitbraver', text: 'セーブデータを まもるためにも ぜったいに まけないんだから!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'chronos',   text: 'ぐっ……針が再び動き出したか……面白い、この先の“システム最深部”へ進むがいい。' },
                        { side: 'left',  charId: 'bitbraver', text: 'ふぅ、とけいが なおったよ！ ……って、こんどは うえから ミドリいろの ビームが ふってきた!? ' }
                    ]
                },
                {
                    num: 5,
                    title: '宇宙からの違法アクセス',
                    playerId: 'bitbraver',
                    opponentId: 'zeta00',
                    stage: 'desktop',
                    aiRate: 0.80,
                    bpReward: 360,
                    summary: '異常な電脳ノイズを宇宙から検知した観測者グレイ（ZETA-00）が違法アクセス乱入！UFOと降ってくる牛をかわして突破せよ！',
                    preDialogue: [
                        { side: 'right', charId: 'zeta00',    text: '……[受信信号：地球電算網ニ大規模ナ異常信号ヲ検知。未知ノ8bit生命体ヲ標本トシテ回収スル]……' },
                        { side: 'left',  charId: 'bitbraver', text: 'えぇっ!? うちゅうじんと そらとぶえんばんまで データの なかに はいってきちゃったの!? ' },
                        { side: 'left',  charId: 'bitbraver', text: 'しかも なんか ウシさんまで おっこちてくるし！ ボクは ひょうほんじゃ ないよ、ゆうしゃ だよ!!' },
                        { side: 'right', charId: 'zeta00',    text: '……[プロトコル実行：トラクタービーム照準ロック完了]……' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'zeta00',    text: '……[警告：前方セクターニ致死的ナ青色電脳神『BSOD-ZERO』ヲ観測。標本回収ヲ中断シ離脱スル]……' },
                        { side: 'left',  charId: 'bitbraver', text: 'うちゅうじんも にげちゃうくらいの ラスボスが いるんだね……！ よし、さいしゅうけっせん いくぞ!!' }
                    ]
                },
                {
                    num: 6,
                    title: '強制終了を阻止せよ',
                    playerId: 'bitbraver',
                    opponentId: 'bsodzero',
                    stage: 'desktop',
                    aiRate: 0.87,
                    bossHpMult: 1.14,
                    bpReward: 1900,
                    summary: 'エラー98すら生み出した最深部の終末電脳神『ブルースクリーン・ゼロ』が顕現！世界の完全フォーマットを阻止せよ！',
                    preDialogue: [
                        { side: 'right', charId: 'bsodzero',  text: ':(  FATAL EXCEPTION 0x000000……現実世界ノ不整合ヲ検知。全人類ト路地裏ヲ『ごみ箱』へ移動シ、完全フォーマットヲ実行スル。' },
                        { side: 'left',  charId: 'bitbraver', text: 'きみが 1998ねんの ぼうれい『ブルースクリーン・ゼロ』だね！ みんなの だいじな まちを かってに さくじょ させないよ!!' },
                        { side: 'right', charId: 'bsodzero',  text: '……旧世代ノ8bitプログラム風情ガ、我ガ巨大カーソル翼ト永遠ノ砂時計ニ抗エルカ？ 応答ナシ、強制終了ヲ開始スル！' },
                        { side: 'left',  charId: 'bitbraver', text: 'どんな バグだって ゆうしゃの けんが ぜんぶ デバッグ してみせる！ いくよ、さいごの コマンドせんたくだ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'bsodzero',  text: ':(  ……EXCEPTION RESOLVED……異常コード 0x000000 ノ完全修復ヲ確認。システムヲ正常再起動シマス……' },
                        { side: 'left',  charId: 'bitbraver', text: 'やったぁぁっ!! ブルースクリーンが はれて、いつもの ろじうらに もどったよ!!' },
                        { side: 'right', charId: 'bsodzero',  text: '……8bit勇者ヨ、貴殿ノパッチ処理ヲ認メヨウ。今後ハ我モ管理権限トシテ、貴殿ラノパーティへ参加スル。' },
                        { side: 'left',  charId: 'mira',      text: 'きゃーっスマホ復活した!! しかもさっきのバグ大戦、なぜか全部録画されてて1000万再生バズってるんだけどぉ〜♡' },
                        { side: 'right', charId: 'error98',   text: '[!] SYSTEM_RESTORED.EXE は正常に完了しました。[OK]' }
                    ]
                }
            ]
        },
        {
            id: 'muscle_volcano',
            episodeTag: 'SCENARIO 05',
            title: '地下迷宮と灼熱の筋肉源泉',
            subtitle: '筋肉ジムの地下で太古の超高温マグマ源泉が噴出！ジム勢・サウナ勢・海賊・軍人まで地下迷宮へ大集合する熱血カオス編！',
            icon: '🌋',
            themeColor: 'orange',
            requiredChars: ['aiki', 'totonoi', 'gigapump', 'manhole'],
            rewardCharId: 'vulcan',
            rewardCharTitle: '灼熱の筋肉火山神',
            rewardBp: 2000,
            rewardTitle: '筋肉火山制覇王',
            episodes: [
                {
                    num: 1,
                    title: 'ジムの床が抜けた！',
                    playerId: 'takeshi',
                    opponentId: 'gallo',
                    stage: 'gym',
                    aiRate: 0.56,
                    bpReward: 220,
                    summary: '200kgスクワットの振動で筋肉ジムの床が突然陥没！誰のせいで抜けたのか、たけしとガロが拳で語り合う！',
                    preDialogue: [
                        { side: 'left',  charId: 'takeshi', text: 'おいガロ!! てめぇ200kgバーベル担いでドスドス跳ねるから、ジムの床がぶち抜けたじゃねぇか!!' },
                        { side: 'right', charId: 'gallo',   text: 'コケッ!? 俺のスクワットのせいじゃねぇ、さっきから床の下がサウナみたいにグラグラ揺れてたんだぜ!!' },
                        { side: 'left',  charId: 'takeshi', text: 'うるせぇ、大穴から湯気とプロテインの焦げた匂いが上がってきてるぞ！ とりあえず一発殴って目を覚まさせてやる!!' },
                        { side: 'right', charId: 'gallo',   text: '上等だB-PAN!! 俺の200kg脚力とてめぇのデンプシー、どっちが本物かここで決めようぜ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'gallo',   text: 'コケッ……悪くない拳だぜたけし！ ……って見ろよ、床の穴の下から誰かよじ登ってきたぞ!!' },
                        { side: 'left',  charId: 'takeshi', text: 'なんだぁ？ 鉄のマンホールとワニを連れた配管工だと!? こっちの現場に何の用だ!!' }
                    ]
                },
                {
                    num: 2,
                    title: '地下の配管トラブル',
                    playerId: 'takeshi',
                    opponentId: 'manhole',
                    stage: 'alley',
                    aiRate: 0.62,
                    bpReward: 260,
                    summary: '床の穴の底でワニを連れた配管工『マンホール・ジャック』と遭遇！「やべぇマグマ源泉を掘っちまった！」',
                    preDialogue: [
                        { side: 'right', charId: 'manhole', text: 'うわぁっ、ジムの真下に出ちまったか!! 悪い兄ちゃん、配管修理してたらヤバい超高温マグマ源泉を掘り当てちまってよ!!' },
                        { side: 'left',  charId: 'takeshi', text: '犯人はてめぇかよ!! おかげで俺のジムの床は大穴だらけだ、責任とって今すぐ埋め直せ!!' },
                        { side: 'right', charId: 'manhole', text: 'そうは言っても地下迷宮の奥からトンデモねぇ熱波と筋肉の雄叫びが響いてるんだ！ 足手まといは通せねぇぜ!!' },
                        { side: 'left',  charId: 'takeshi', text: '誰が足手まといだ!! その鉄蓋ごと俺のボディブローでへこませてやるよ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'manhole', text: 'ぐはっ……いいパンチじゃねぇか！ よし分かった、地下源泉の地図をやるよ。奥はもうサウナどころの暑さじゃねぇぞ！' },
                        { side: 'left',  charId: 'takeshi', text: 'サウナだと……？ あの熱波に喜んで突っ込んでいきそうな連中が、ちょうどこっちへ走ってきやがったぞ！' }
                    ]
                },
                {
                    num: 3,
                    title: '異常熱波とサウナ店長',
                    playerId: 'aiki',
                    opponentId: 'totonoi',
                    stage: 'gym',
                    aiRate: 0.68,
                    bpReward: 290,
                    summary: 'サウナ店長から緊急着信を受けたAIKIが地下へ急行！異常熱波に興奮したトトノイ親方と灼熱ロウリュ対決！',
                    preDialogue: [
                        { side: 'left',  charId: 'aiki',    text: 'あ、はい店長！ ジムの地下から100℃超えのロウリュ蒸気が噴き出してる件ですよね、今現場に着きました！' },
                        { side: 'right', charId: 'totonoi', text: 'ガハハハ!! AIKIじゃねぇか!! 聞いてくれ、この地下のマグマ源泉……史上最高の『ととのいスポット』を見つけたぜ!!' },
                        { side: 'left',  charId: 'aiki',    text: 'いや親方、温度が高すぎて店のボイラーがパンク寸前なんですよ!! 店長も『今すぐ止めてこい』って怒鳴ってますって!!' },
                        { side: 'right', charId: 'totonoi', text: '野暮なこと言うな！ まずは俺の熱波アウフグースと極冷水風呂を浴びてから出直してきな!!' },
                        { side: 'left',  charId: 'aiki',    text: 'もう話が通じない……！ すいません店長、親方ごと電話召喚で鎮めますね（ポチッ）!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'totonoi', text: 'ふぅっ……最高にととのったぜAIKI！ 確かに、この熱波はただの温泉じゃねぇ……奥で何か“デカい筋肉”が燃えてやがるな！' },
                        { side: 'left',  charId: 'aiki',    text: 'うわっ、地下水道の方から真っ赤に茹で上がったデカいカニが叫びながら突っ込んできたんですけど!? ' }
                    ]
                },
                {
                    num: 4,
                    title: '地下水道の大海賊',
                    playerId: 'aiki',
                    opponentId: 'kanibbean',
                    stage: 'alley',
                    aiRate: 0.74,
                    bpReward: 320,
                    summary: 'マグマの熱湯で茹で上がりかけた紅海賊団の大船長『カニビアン』がブチギレ乱入！4本腕の猛攻を捌き切れ！',
                    preDialogue: [
                        { side: 'right', charId: 'kanibbean', text: 'あちぃぃぃっ!! 誰だ地下水道にマグマを流し込んだ野郎は!! 俺の愛船の周りが完全に『カニ鍋』になっちまったじゃねぇか!!' },
                        { side: 'left',  charId: 'aiki',      text: 'うわっ、めちゃくちゃ美味しそうな匂いのカニ海賊だ……じゃなくて、僕じゃなくて地下のマグマのせいですって!!' },
                        { side: 'right', charId: 'kanibbean', text: '問答無用!! 4本腕のカトラスと二丁フリントロックで、てめぇらを海の藻屑にしてやるぜ!!' },
                        { side: 'left',  charId: 'aiki',      text: 'ええい、煮込みハンバーグ鍋と生き埋めで落ち着いてくださいよぉっ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'kanibbean', text: 'ぜぇっ……はぁっ……俺の甲羅をこれ以上茹でられる前に、奥の元凶をぶっ飛ばしてくれよな……！' },
                        { side: 'left',  charId: 'aiki',      text: 'はい、任せといてください……って、この先の熱気はさすがに僕じゃキツい！ ギガ・パンプさん、出番ですよ!!' }
                    ]
                },
                {
                    num: 5,
                    title: '鉄壁の甲羅と軍の介入',
                    playerId: 'gigapump',
                    opponentId: 'kouramaru',
                    stage: 'alley',
                    aiRate: 0.78,
                    bpReward: 350,
                    summary: '地下迷宮の最奥への扉を塞ぐ亀戦士『甲羅丸』！「奥の化け物は絶対に起こすな！」と鉄壁防御で止めてくる！',
                    preDialogue: [
                        { side: 'left',  charId: 'gigapump',  text: 'フハハハ!! 素晴らしい熱気と重力だ!! この地下源泉で俺の筋肉はさらに2倍パンプアップするぞ!!' },
                        { side: 'right', charId: 'kouramaru', text: '待て筋肉ダルマ!! この先は1万年間封印されていたマグマ源泉だ、誰も通すわけにはいかん!!' },
                        { side: 'left',  charId: 'gigapump',  text: 'ほう、頑丈そうな甲羅だな亀戦士！ 俺のフルパンプ・ラリアットでその甲羅ごと吹き飛ばしてやるぜ!!' },
                        { side: 'right', charId: 'kouramaru', text: '絶対に割らせるかぁぁっ!! 鉄壁の殻こもりガードで跳ね返してやる!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'kouramaru', text: 'ぐっ……なんて馬鹿力だ、甲羅にヒビが入ったぞ……だがこの先には軍の封鎖部隊まで展開している、気をつけろ！' },
                        { side: 'left',  charId: 'gigapump',  text: '軍隊だろうが戦車だろうが関係ねぇ！ 殴られるほど俺の筋肉はデカくなるだけだ!!' }
                    ]
                },
                {
                    num: 6,
                    title: '地下制圧作戦',
                    playerId: 'gigapump',
                    opponentId: 'kurogane',
                    stage: 'alley',
                    aiRate: 0.82,
                    bpReward: 390,
                    summary: '異常熱源を封鎖しに降下した鬼軍曹クロガネ部隊！「民間人は退避しろ！」の制圧射撃を巨大パンプ筋肉で真っ向突破！',
                    preDialogue: [
                        { side: 'right', charId: 'kurogane', text: '止まれ民間人!! 地下マグマ源泉の異常熱量を検知し、我が部隊が現場を完全封鎖する！ 今すぐ撤収しろ!!' },
                        { side: 'left',  charId: 'gigapump', text: 'フハハハ!! 軍曹さんよ、その戦車砲じゃ奥の“筋肉の匂い”は止められねぇぜ!! 俺が直々にパンプ勝負で鎮めてやる!!' },
                        { side: 'right', charId: 'kurogane', text: '貴様、プロテインで頭まで筋肉になったか!? ならば現場の火力で根性叩き直してやる、整列ッ!!' },
                        { side: 'left',  charId: 'gigapump', text: '望むところだ!! 1000kgダンベルと軍隊の火力、どっちが熱いか試そうぜ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'kurogane', text: 'ぐっ……砲撃を筋肉で弾き返すとは化け物め……わかった、最深部の鎮圧は貴様に一任する！ 必ず生きて戻れ!!' },
                        { side: 'left',  charId: 'gigapump', text: '任せろ軍曹!! さあ、いよいよ1万年眠っていた伝説の筋肉源泉――正面突破だぁぁっ!!' }
                    ]
                },
                {
                    num: 7,
                    title: '筋肉火山、噴火!!',
                    playerId: 'gigapump',
                    opponentId: 'vulcan',
                    stage: 'gym',
                    aiRate: 0.87,
                    bossHpMult: 1.15,
                    bpReward: 2000,
                    summary: 'マグマ源泉の底で1万年間パンプアップし続けた灼熱の筋肉火山神『バルカン・マッスル』が目覚める！漢と漢の頂上決戦！',
                    preDialogue: [
                        { side: 'right', charId: 'vulcan',   text: 'グォォォォッ!! 1万年の地下パンプアップがついに仕上がったぞ!! 地上よ、我が1000トン溶岩ダンベルと極熱ロウリュを拝め!!' },
                        { side: 'left',  charId: 'gigapump', text: 'おおぉぉっ!! なんて美しい大胸筋と肩のサウナストーン火口だ!! だがこの街のジムもサウナも、お前に焼き払わせるわけにはいかねぇ!!' },
                        { side: 'right', charId: 'vulcan',   text: 'フハハハ!! 面白い筋肉だ小僧!! 殴られるほど膨れ上がるその肉体、我がマグマ溶岩波でどこまで耐えられるか試してやろう!!' },
                        { side: 'left',  charId: 'gigapump', text: '最高に燃えてきたぜ火山神!! 1万年の歴史vs俺のプロテイン魂――フルパンプ頂上決戦、いくぞぉぉっ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'vulcan',   text: 'グハッ……!! 見事だ、地上の筋肉戦士よ!! 1万年間鍛え上げた我が黒曜石の大胸筋を、正面から打ち抜くとは……!!' },
                        { side: 'left',  charId: 'gigapump', text: 'ぜぇっ……はぁっ……お前も史上最高のトレーニングパートナーだったぜ、バルカン!!' },
                        { side: 'right', charId: 'vulcan',   text: 'フハハハ!! 気に入ったぞ！ 噴火は止めてやろう。代わりに地上のジムとやらで、お前と毎日合同トレといこうじゃないか!!' },
                        { side: 'left',  charId: 'totonoi',  text: 'おう火山神さん!! その肩のサウナストーン、うちのサウナ室でもぜひロウリュさせてくれよな!!' },
                        { side: 'right', charId: 'manhole',  text: 'やれやれ、おかげでジムの床の修理代は全部俺持ちかよ……ま、全員無事で何よりだぜ！' }
                    ]
                }
            ]
        },
        {
            id: 'alley_legend_final',
            episodeTag: 'SCENARIO 06 (FINAL)',
            title: '路地裏の伝説 ― 龍と始まりの番長 ―',
            subtitle: '神・怪異・電脳・火山の騒動を越えた路地裏で頂上決戦が開幕！龍が相棒と師匠を超え、すべての始まり『白龍』と拳を交える王道最終章！',
            icon: '🐉',
            themeColor: 'silver',
            requiredChars: ['ryuji', 'musashi', 'hellshred', 'kokuryu'],
            rewardCharId: 'hakuryu',
            rewardCharTitle: '始まりの路地裏伝説',
            rewardBp: 2500,
            rewardTitle: '真・路地裏の伝説',
            episodes: [
                {
                    num: 1,
                    title: 'いつもの夜、いつもの拳',
                    playerId: 'ryuji',
                    opponentId: 'takeshi',
                    stage: 'alley',
                    aiRate: 0.58,
                    bpReward: 240,
                    summary: 'すべての騒動が落ち着いた静かな夜。真・路地裏頂上決戦の噂を聞きつけ、龍と相棒たけしが本気のスパーリングを始める！',
                    preDialogue: [
                        { side: 'left',  charId: 'ryuji',   text: 'ふぅ……神様だの病院騒動だの巨大レジロボだの、ここ最近マジで濃い毎日だったな、たけし。' },
                        { side: 'right', charId: 'takeshi', text: 'まったくだぜ龍！ ……だが聞いてるか？ 今夜、路地裏の“始まりの番長”が帰ってくるって噂が街じゅうに流れてやがる。' },
                        { side: 'left',  charId: 'ryuji',   text: '始まりの番長……黒龍のじいさんより前の初代ってことか？ そりゃ血が騒ぐじゃねぇか!!' },
                        { side: 'right', charId: 'takeshi', text: 'へっ、そう言うと思ったぜ！ まずはいつもの通り、俺の拳で肩慣らしといこうや相棒!!' },
                        { side: 'left',  charId: 'ryuji',   text: '上等だたけし！ 今夜の路地裏、一番熱い拳で始めるぜ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'takeshi', text: 'ぐはっ……相変わらず頭突きとソバットが重てぇな！ お前なら今夜のメンツ全員ぶち抜けるぜ！' },
                        { side: 'left',  charId: 'ryuji',   text: 'サンキュ、たけし！ ……おっ、さっそく路地裏の奥から白球の風切り音が飛んできたぞ!!' }
                    ]
                },
                {
                    num: 2,
                    title: '爆音と熱球の前哨戦',
                    playerId: 'ryuji',
                    opponentId: 'masaki',
                    stage: 'alley',
                    aiRate: 0.64,
                    bpReward: 270,
                    summary: '最強決定戦の噂を聞きつけた泥だらけの高校球児・マサキが参戦！165km/hの剛速球とフルスイングに龍が真っ向勝負！',
                    preDialogue: [
                        { side: 'right', charId: 'masaki', text: 'おぉっ、あなたが路地裏の龍さんですね!! 最強の番長を決める夜だって聞いて、部活帰りにすっ飛んできました!!' },
                        { side: 'left',  charId: 'ryuji',  text: 'おいおい泥だらけの球児まで参戦かよ！ いい目をしてるじゃねぇか、俺の拳で165キロを打ち返してやるぜ！' },
                        { side: 'right', charId: 'masaki', text: '甲子園より熱い勝負にしましょう!! いくぞぉぉっ、渾身の剛速球ストレートだ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'masaki', text: 'うわぁっ、俺の剛速球を素手で弾き返すなんて……龍さん、マジでカッコよすぎます!! 頂点まで突っ走ってください!!' },
                        { side: 'left',  charId: 'ryuji',  text: 'おう、甲子園がんばれよ！ ……次はライブハウスの方からすげぇ爆音ギターが鳴り響いてやがるな！' }
                    ]
                },
                {
                    num: 3,
                    title: 'ライブハウスの洗礼',
                    playerId: 'ryuji',
                    opponentId: 'hellshred',
                    stage: 'livehouse',
                    aiRate: 0.70,
                    bpReward: 300,
                    summary: '爆音エレキギターが唸るライブハウスで、ヘル・シュレッドが路地裏の魂を懸けた殴り合いを仕掛けてくる！',
                    preDialogue: [
                        { side: 'right', charId: 'hellshred', text: 'イェァァァ!! 待ちかねたぜ龍!! “始まりの男”に会う前に、俺の爆音メタルリフを全身で浴びていきな!!' },
                        { side: 'left',  charId: 'ryuji',     text: 'へっ、いいビートじゃねぇかヘル・シュレッド！ 俺の拳とデニムの魂も、お前の爆音に負ける気はしねぇぜ!!' },
                        { side: 'right', charId: 'hellshred', text: '最高だぜ!! ステージがぶっ壊れるまで、魂のデスボイス＆殴り合いだぁぁっ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'hellshred', text: 'ハハッ……俺のギターを素手で黙らせやがった！ 最高のライブだったぜ龍、奥の通りは怪人連中がうろついてるから気をつけな！' },
                        { side: 'left',  charId: 'ryuji',     text: 'おう、最高に熱くなったぜ！ さあ路地裏のさらに奥へ踏み込むとするか！' }
                    ]
                },
                {
                    num: 4,
                    title: '怪異の着ぐるみと入れ子',
                    playerId: 'ryuji',
                    opponentId: 'matryona',
                    stage: 'alley',
                    aiRate: 0.75,
                    bpReward: 330,
                    summary: '裏通りの闇に潜む入れ子怪人マトリョーナが立ち塞がる！割れるほど速くなるトリッキーな猛攻を気合いで見切れ！',
                    preDialogue: [
                        { side: 'right', charId: 'matryona', text: 'ウフフ……路地裏の奥へ進みたいの？ でもね、ここから先は人外の怪人たちの縄張りなのよ……私を割らずに通れるかしら？' },
                        { side: 'left',  charId: 'ryuji',    text: '叩けば叩くほど小さくなって速くなる厄介な入れ子人形か……！ だが俺の喧嘩に逃げ道はねぇ！' },
                        { side: 'right', charId: 'matryona', text: 'さあ、特大外殻から極小スピード人形まで、ぜんぶ相手してもらうわよ♪' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'matryona', text: 'きゃっ……最後の極小ボディまで見切られちゃうなんて……いいわ、奥の剣豪さんに会ってきなさい。' },
                        { side: 'left',  charId: 'ryuji',    text: 'ふぅっ、目が回りそうだったぜ……！ ……おっと、空気が一気に張り詰めたな。あの冷たい斬撃の気配は……！' }
                    ]
                },
                {
                    num: 5,
                    title: '機密剣豪との再戦',
                    playerId: 'ryuji',
                    opponentId: 'musashi',
                    stage: 'alley',
                    aiRate: 0.80,
                    bpReward: 370,
                    summary: '次元斬を操る究極の機密剣豪『零式・ムサシ』が立ち塞がる！「お前の拳が“あの男”に届くか、我が二刀で試す！」',
                    preDialogue: [
                        { side: 'right', charId: 'musashi', text: '……待っていたぞ、龍。この先に待つ“始まりの伝説”は、生半可な拳では一歩も近づけぬ領域にいる。' },
                        { side: 'left',  charId: 'ryuji',   text: 'ムサシ……お前まで俺のテスト役かよ！ ちょうどいい、次元斬も居合も全部見切って先へ進んでやるぜ！' },
                        { side: 'right', charId: 'musashi', text: '言葉は不要。機密プロトコル全開――お前の覚悟、この二刀で切り刻んで確かめよう！' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'musashi', text: '……見事だ。機密データを遥かに上回る拳の冴え……お前ならば、魔王も黒龍も、そして初代すら超えられるかもしれん。' },
                        { side: 'left',  charId: 'ryuji',   text: 'サンキュ、ムサシ！ ……おいおい、空が真っ赤に染まりやがった。次は人外の王様のお出ましかよ!!' }
                    ]
                },
                {
                    num: 6,
                    title: '魔王と古龍の咆哮',
                    playerId: 'ryuji',
                    opponentId: 'maou',
                    stage: 'alley',
                    aiRate: 0.84,
                    bpReward: 420,
                    summary: '路地裏の覇権を巡り、人外の王『魔王ラセツ』が立ち塞がる！神も悪魔も関係ねぇ、生身の拳とデニムの意地で打ち砕け！',
                    preDialogue: [
                        { side: 'right', charId: 'maou',  text: 'クカカカ!! 人間風情が路地裏の頂点を目指すとは笑わせる!! まずはこの魔王ラセツを倒してからほざくがいい!!' },
                        { side: 'left',  charId: 'ryuji', text: 'デカいツノだろうが暗黒炎だろうが関係ねぇ!! この路地裏で一番強いのは、いつだって生身の拳なんだよ!!' },
                        { side: 'right', charId: 'maou',  text: 'ほざけ小僧!! 貴様のデニムごと、我が魔王拳と地獄の炎で灰にしてくれるわ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'maou',  text: 'グォォ……バカナ……生身の人間一人の拳に、この魔王ラセツが膝をつかされるとは……！' },
                        { side: 'left',  charId: 'ryuji', text: 'はぁっ……はぁっ……これで残り2人だ。……出てきてくれよ師匠、あんたがそこにいるのは分かってるぜ!!' }
                    ]
                },
                {
                    num: 7,
                    title: '師匠超えの夜',
                    playerId: 'ryuji',
                    opponentId: 'kokuryu',
                    stage: 'alley',
                    aiRate: 0.87,
                    bpReward: 500,
                    summary: 'ついに師匠・黒龍との魂の師弟決戦！「俺の黒金龍を超えたなら――路地裏の“初代”に会ってこい、龍!!」',
                    preDialogue: [
                        { side: 'right', charId: 'kokuryu', text: '……よくぞここまで辿り着いたな、龍。たけしもムサシも魔王すら越えて、随分と良い面構えになったじゃねぇか。' },
                        { side: 'left',  charId: 'ryuji',   text: 'あんたの背中を追いかけて、ここまで殴り続けてきたんだ黒龍!! 今夜こそ、師匠を正面から超えてみせるぜ!!' },
                        { side: 'right', charId: 'kokuryu', text: 'フッ……口だけじゃねぇってとこを見せてもらおうか。俺を超えた先には、俺に拳を教えた“始まりの男”が待ってるぜ!!' },
                        { side: 'left',  charId: 'ryuji',   text: '望むところだ!! 龍vs黒龍――路地裏の魂を懸けた全力勝負、いくぞぉぉっ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'kokuryu', text: '……ガハハッ!! 見事だ龍、俺の完敗だ！ 俺の双龍すら正面から受け止めて返しやがったな……' },
                        { side: 'left',  charId: 'ryuji',   text: 'ぜぇっ……はぁっ……あんたの拳、マジで死ぬほど重かったぜ、黒龍……！' },
                        { side: 'right', charId: 'kokuryu', text: 'さあ、振り返りな。……真っ白な長ランを翻して、すべての始まりである初代番長『白龍』が今、降りてきたぜ!!' }
                    ]
                },
                {
                    num: 8,
                    title: '伝説の継承者',
                    playerId: 'ryuji',
                    opponentId: 'hakuryu',
                    stage: 'alley',
                    aiRate: 0.90,
                    bossHpMult: 1.18,
                    bpReward: 2500,
                    summary: '黒龍のさらに先代、すべての始まりである伝説の男『白龍』が純白の長ランを翻して降臨！武器も魔力もない、純粋な拳と拳の最終決戦！',
                    preDialogue: [
                        { side: 'right', charId: 'hakuryu', text: '……久しぶりだな、この路地裏の夜風も。黒龍を正面から越えた若造がいると聞いてな――お前が『龍』か。' },
                        { side: 'left',  charId: 'ryuji',   text: 'あんたが黒龍のさらに先代……始まりの路地裏伝説『白龍』か!! 立ってるだけで空気がビリビリ震えてやがる……！' },
                        { side: 'right', charId: 'hakuryu', text: '神も悪魔も、機械も怪異も関係ない。この路地裏で最後に物を言うのは――己の拳二つと、折れない心だけだ。' },
                        { side: 'left',  charId: 'ryuji',   text: 'へっ、そいつは俺もまったく同感だぜ初代!! 俺の全部をあんたにぶつけて、この路地裏の伝説を継いでみせる!!' },
                        { side: 'right', charId: 'hakuryu', text: 'いい目だ。……来い、龍！ 白銀の見切りと昇龍の極意、全身全霊で相手をしてやろう!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'hakuryu', text: '……ハッ、見事だ龍！ 俺の『白龍天翔乱舞』を真正面から殴り抜ける男が、この時代に現れるとはな……' },
                        { side: 'left',  charId: 'ryuji',   text: 'はぁっ……はぁっ……マジで強すぎたぜ、初代……もう拳がボロボロだ……！' },
                        { side: 'right', charId: 'hakuryu', text: 'フッ、もう俺が心配する必要はないな。今日からこの路地裏の伝説は、お前たちの時代だ――だが、たまには俺も拳を混ぜさせてもらうぞ？' },
                        { side: 'right', charId: 'kokuryu', text: 'フハハッ、初代と龍が揃って並ぶなんざ圧巻だな！ 今夜は路地裏じゅうの連中で朝まで宴だぜ！' },
                        { side: 'left',  charId: 'takeshi', text: 'やったな龍!! これでマジのマジで路地裏最強だ!! ……さあ、次のケンカもまだまだこれからだぜ!!' }
                    ]
                }
            ]
        },
        {
            id: 'aiki_gaiden',
            episodeTag: 'SCENARIO 07 (GAIDEN)',
            title: 'AIKI外伝 ― 路地裏の黒歴史回避録 ―',
            subtitle: '芸人挫折、山の旧友、サウナ元カノとの泥沼修羅場、パンパンの二重手術、そして怪しげな店へ――AIKIの波乱万丈な人生と全必殺技の原点が今、明かされる！',
            icon: '📱',
            themeColor: 'rose',
            requiredChars: ['aiki'],
            rewardCharId: 'brokerleak',
            rewardCharTitle: '闇店舗の個人情報怪人',
            rewardBp: 2000,
            rewardTitle: '黒歴史を超えし者',
            rewardExtraLabel: '🔥 AIKI専用強化『修羅場メンタル』解禁',
            episodes: [
                {
                    num: 1,
                    title: 'スベり続けた舞台と、バイト生活',
                    playerId: 'aiki',
                    opponentId: 'sanpachi',
                    rewardCharId: 'sanpachi',
                    stage: 'livehouse',
                    aiRate: 0.56,
                    bpReward: 250,
                    summary: '吉本興業で芸人を目指すが全く花開かず、バイトで食いつなぐ日々。漫才劇場の鬼審査員『サンパチ・ショウ』に「人生そのものがスベってる」と烙印を押され乱闘へ！',
                    preDialogue: [
                        { side: 'left',  charId: 'aiki',     text: 'ふぅ……今月もバイト代ギリギリだ。吉本に入って芸人で一発当てるはずが、オーディション落ちっぱなしだし……' },
                        { side: 'right', charId: 'sanpachi', text: '次のエントリー、AIKI!! 制限時間1分、はいスタート――って、最初の挨拶からすでに空気がマイナス20℃だぞ!!' },
                        { side: 'left',  charId: 'aiki',     text: 'ちょ、まだボケてもないのに赤ランプ点滅させないでくださいよ!! 今から渾身のエピソードトーク入るんで!!' },
                        { side: 'right', charId: 'sanpachi', text: 'ブブー!! 聞かなくても分かる、お前は芸人の才能ゼロ、人生ごとスベり倒してる!! 極太ハリセンで強制退場だ!!' },
                        { side: 'left',  charId: 'aiki',     text: 'そこまで言われる筋合いはねぇ!! バイト先の賄いで鍛えた煮込みハンバーグ鍋、食らわせてやるよ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'sanpachi', text: 'ぐはっ……ネタより拳の方がよっぽどキレがあるじゃねぇか……！ だが審査員に手を出した時点で劇場は永久出禁だ!!' },
                        { side: 'left',  charId: 'aiki',     text: 'はぁっ……はぁっ……マジかよ、これで芸人の夢も完全に終わりか……。' },
                        { side: 'left',  charId: 'aiki',     text: 'しゃあない、切り替えてバイトで食いつないでいくしかないな……って、帰りにニュース速報が鳴ってる？' }
                    ]
                },
                {
                    num: 2,
                    title: '数日前の旧友と、山のニュース',
                    playerId: 'aiki',
                    opponentId: 'yamakage',
                    rewardCharId: 'yamakage',
                    stage: 'alley',
                    aiRate: 0.64,
                    bpReward: 280,
                    summary: 'バイト帰りの夜、ニュース速報で「高校の同級生が同じ同級生の彼女をアヤメて山に隠していた」と知る。数日前に会っていた戦慄の直後、路地裏に『ヤマカゲ』が立ち塞がる！',
                    preDialogue: [
                        { side: 'left',  charId: 'aiki',     text: 'えっ……嘘だろ……。今ニュースで流れた名前、高校の同級生じゃんか……しかも同じ同級生の彼女をアヤメて山に隠してたって……!?' },
                        { side: 'left',  charId: 'aiki',     text: '待てよ、俺つい数日前にそいつと普通に会って飯食ってたよな……!? 急に背中がゾクゾクしてきた……！' },
                        { side: 'right', charId: 'yamakage', text: '……よぉ、AIKI。久しぶりだな……って言っても、つい数日前に会ったばかりだよな。山のニュース、見たか？' },
                        { side: 'left',  charId: 'aiki',     text: 'うわぁぁっ!! なんで目線がテレビ風の黒モザイクになってんだよ!! しかも泥だらけのスコップ持ってこっち来んな!!' },
                        { side: 'right', charId: 'yamakage', text: '……お前、数日前のこと誰かに喋るつもりじゃないだろうな？ 規制線の向こう側へ、一緒に来てもらおうか……' },
                        { side: 'left',  charId: 'aiki',     text: '誰が行くかぁぁっ!! パニックだ、こうなったらトラウマごと路地裏に叩き伏せてやる!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'yamakage', text: '……フッ……お前の記憶の中には、しっかり俺とスコップが刻まれたみたいだな……またニュースで会おうぜ……' },
                        { side: 'left',  charId: 'aiki',     text: 'ぜぇっ……ぜぇっ……怖すぎた……もう山とか穴掘りとか一生トラウマだわ……（※これが後に『悪友召喚・穴掘り生き埋め』の原点となる）' },
                        { side: 'left',  charId: 'aiki',     text: 'こんな日はサウナで汗流して忘れたいな……って、そういえば長年付き合ってたサウナの彼女と大喧嘩したばっかりだった……！' }
                    ]
                },
                {
                    num: 3,
                    title: 'サウナ備品と、腹いせの密告電話',
                    playerId: 'aiki',
                    opponentId: 'unko',
                    rewardCharId: 'unko',
                    stage: 'gym',
                    aiRate: 0.72,
                    bpReward: 320,
                    summary: '目と鼻が大きく素敵な顔立ちのサウナ社員の元カノ『UNKO』と喧嘩別れしたAIKI。横流し備品を盾に脅すも決裂し、腹いせに上司へ電話して突撃！泥沼の修羅場バトルが開幕！',
                    preDialogue: [
                        { side: 'left',  charId: 'aiki', text: '長年付き合ってたUNKOとあんな喧嘩別れするなんてな……。目と鼻が大きくて素敵な顔してたのに、ムカつくから彼女が俺に横流ししてたサウナ店の備品、全部抱えて店に来てやったぜ！' },
                        { side: 'right', charId: 'unko', text: 'ちょっとAIKI!! あんた何しにうちの店まで来たの!? しかもその袋に入ってるの、私がこっそり渡してた店の木桶と業務用シャンプーじゃない!!' },
                        { side: 'left',  charId: 'aiki', text: 'おっ、気づいたか。上司に怒られたくなければ、俺と別れないでくれよな？ 嫌なら今すぐ上司に電話して『備品を返しに来ました』ってチクるぞ！' },
                        { side: 'right', charId: 'unko', text: 'はぁ!? そんな最低な脅しに乗るわけないでしょ!! ……って、ちょっと待って今お店の電話が鳴ってるんだけど……あんた本当に上司へ電話したの!? ' },
                        { side: 'left',  charId: 'aiki', text: 'あ、もしもし店長ですか？ 今から備品をお返ししますね！（ポチッ）――うわっ、UNKOの目と鼻が怒りでどんどんデカくなってる!!' },
                        { side: 'right', charId: 'unko', text: '絶対に許さない!! 店のタオルも木桶も、怒りの鼻息ロウリュごと全部あんたにぶつけてやるから覚悟しなさい!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'unko', text: 'はぁっ……はぁっ……怒りすぎて目と鼻がパンパンじゃない!! もうあんたの顔なんか二度と見たくない、さっさと出てって!!' },
                        { side: 'left',  charId: 'aiki', text: 'うわ、店長からも「わざわざ返却ありがとう、また連絡して」って番号交換されちまった……（※こうして『電話召喚・サウナ店長』のホットラインが開通した）' },
                        { side: 'left',  charId: 'aiki', text: '……にしてもフラれて悔しいな。UNKOみたいに目をもっとデカくしたら、俺も女性にモテまくるんじゃね？ よし、明日から病院で相談だ!!' }
                    ]
                },
                {
                    num: 4,
                    title: 'モテへの執念、パンパンの術後',
                    playerId: 'aiki',
                    opponentId: 'drkirameki',
                    rewardCharId: 'drkirameki',
                    stage: 'hospital',
                    aiRate: 0.78,
                    bpReward: 360,
                    summary: '女性にモテたくて眼瞼下垂の診断を受け、目を大きくする手術を決行！しかし数日間目がパンパンに腫れ上がり、ナルシスト美容医『Dr.キラメキ』とクレーム大乱闘へ！',
                    preDialogue: [
                        { side: 'left',  charId: 'aiki',       text: 'おいDr.キラメキ!! 説明と全然違うじゃねぇか!! モテたくて眼瞼下垂の診断まで受けて手術したのに、数日間ずっと目がパンパンに出目金状態なんだぞ!!' },
                        { side: 'right', charId: 'drkirameki', text: 'おやAIKI君、落ち着きたまえ✨ 術後数日パンパンに腫れるのは美しいダウンタイムの証――むしろ今が一番インパクトのある黄金比だよ♪' },
                        { side: 'left',  charId: 'aiki',       text: 'どこが黄金比だ!! 鏡を見るたび自分が金魚にしか見えなくて外も歩けねぇよ!! 今すぐ元に戻せ、いやモテる顔にやり直せ!!' },
                        { side: 'right', charId: 'drkirameki', text: 'フッ、素人のクレームは一切受け付けない主義でね。そんなに不満なら、私の黄金プッシャーと美容レーザーで追加施術してあげよう✨' },
                        { side: 'left',  charId: 'aiki',       text: 'くそっ、怒りと腫れで目の奥が熱くなってきた……!! このパンパンの瞳に溜まった怨念、お前にぶつけてやる!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'drkirameki', text: 'なっ……腫れ上がった瞳から極太のビームが出ただと!? す、素晴らしい症例だ、学会で発表させてくれ……（バタン）' },
                        { side: 'left',  charId: 'aiki',       text: 'はぁっ……はぁっ……なんだ今のビーム!? 殴られて目が腫れるほど威力が上がるのかよ……（※こうして必殺『出目金・眼球ビーム』が覚醒した）' },
                        { side: 'left',  charId: 'aiki',       text: '……おっ、一週間たってようやく腫れも引いてきたな！ よーし、今度こそモテ期を掴みに、夜の街へ繰り出すぞ!!' }
                    ]
                },
                {
                    num: 5,
                    title: '怪しげな店と、流出したマイナンバー',
                    playerId: 'aiki',
                    opponentId: 'brokerleak',
                    stage: 'desktop',
                    aiRate: 0.86,
                    bossHpMult: 1.12,
                    bpReward: 2000,
                    summary: '目の腫れも引き、夜の怪しげな店へ入店したAIKI。言われるがままマイナンバーカードを提出した瞬間、個人情報が闇ウェブへ流出する絶体絶命の最終決戦が始まる！',
                    preDialogue: [
                        { side: 'left',  charId: 'aiki',       text: 'よし、目もパッチリ落ち着いたし、今夜こそ人生逆転だ！ 路地裏の奥に妙にネオンがギラついた怪しげな店があるな……「本人確認のみで特別案内」？ よし入ってみよう！' },
                        { side: 'right', charId: 'brokerleak', text: 'ククク……いらっしゃいませAIKI様。受付にてご提出いただいたマイナンバーカード、たった今スキャン完了いたしましたよ♪' },
                        { side: 'left',  charId: 'aiki',       text: 'えっ……ちょ、待てよ!! なんで急に周りの景色が怪しいデータ空間に変わったんだ!? さっきのカード返せよ!!' },
                        { side: 'right', charId: 'brokerleak', text: 'お返しできませんねぇ。あなたのプロフィールも連絡先もID情報も、これから世界中のダークウェブと迷惑業者へ高値で拡散させていただきますので♪' },
                        { side: 'left',  charId: 'aiki',       text: 'ふざけるなぁぁっ!! 芸人の夢も破れて、同級生のニュースに震えて、元カノとは修羅場になって、目までパンパンに腫らした俺から――これ以上なにを奪う気だ!!' },
                        { side: 'right', charId: 'brokerleak', text: 'なんと素晴らしい黒歴史の詰め合わせ……闇市場でも特級品ですね！ さあ、個人情報ごと消えていただきましょう!!' },
                        { side: 'left',  charId: 'aiki',       text: '上等だ!! 生き埋めも、サウナ店長も、出目金ビームも全部ぶち込んで――俺の個人情報、今ここで取り返してやる!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'brokerleak', text: 'グハァッ……!! 個人情報リーダーが完全に粉砕された……バカな、なぜここまでの修羅場を潜り抜けてまだ立っていられる……!!' },
                        { side: 'left',  charId: 'aiki',       text: 'ぜぇっ……ぜぇっ……やったぞ!! これでカードもデータも取り返して、俺の黒歴史ループもついに完全終了だ!!' },
                        { side: 'left',  charId: 'aiki',       text: '……ん？ なんだよスマホが急にバイブ鳴り止まなくなったぞ？ 通知99件!? 知らない番号から着信が殺到してるんだけど!? ' },
                        { side: 'left',  charId: 'aiki',       text: 'あ、もしもし？ いや怪しい投資の話とか結構なんで!! ……えっ、ちょっと待ってサウナ店の店長!? なんで俺の新しい番号まで知ってるんすかぁぁぁっ!!' },
                        { side: 'right', charId: 'unko',       text: '（※こうしてAIKIの個人情報は結局ちょっとだけ流出しつつも、どんな逆境にも折れない最強の『修羅場メンタル』が覚醒したのだった――完）' }
                    ]
                }
            ]
        },
        {
            id: 'cursed_circus',
            episodeTag: 'SCENARIO 08',
            title: '真夜中の呪いサーカス ― 閉園しない遊園地 ―',
            subtitle: '深夜の路地裏に突如出現した赤白の巨大サーカステント！道化師・着ぐるみ・人形師が入り乱れ、永遠に終わらない狂気のショーを閉園させろ！',
            icon: '🎪',
            themeColor: 'crimson',
            requiredChars: ['circusjoker', 'puppetmaestro', 'doppel', 'mofumofu'],
            rewardCharId: 'ringmaster',
            rewardCharTitle: '闇のサーカス団長',
            rewardBp: 2200,
            rewardTitle: '呪いサーカス閉園者',
            episodes: [
                {
                    num: 1,
                    title: '真夜中の開演ベル',
                    playerId: 'doppel',
                    opponentId: 'baby',
                    stage: 'alley',
                    aiRate: 0.58,
                    bpReward: 240,
                    summary: '真夜中の路地裏に突如現れた巨大なサーカステント。入口で怪しい音楽に当てられ暴走するベイビーゾンビをドッペルが華麗に止める！',
                    preDialogue: [
                        { side: 'left',  charId: 'doppel', text: 'おや……見慣れた路地裏に、いつの間にか真っ赤な巨大サーカステントが建っているじゃないか。' },
                        { side: 'right', charId: 'baby',   text: 'バブゥッ!!（サーカスの爆音オルゴールに興奮して、錆びた包丁を振り回している!!）' },
                        { side: 'left',  charId: 'doppel', text: 'おっと危ない！ テントから漏れる妙な魔力で、街の連中まで強制的に観客にされ始めているようだね。' },
                        { side: 'left',  charId: 'doppel', text: '仕方がない、僕と影の二重奏でまずは入口の子守唄を聴かせてあげよう！' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'baby',   text: 'バブ……（落ち着いておしゃぶりをくわえ、テントの奥を指差した）' },
                        { side: 'left',  charId: 'doppel', text: 'ふぅ、おとなしくなったね。さて――このテントの中で、一体誰がショーを仕切っているのか見に行こうか。' }
                    ]
                },
                {
                    num: 2,
                    title: '着ぐるみの中身は誰？',
                    playerId: 'mofumofu',
                    opponentId: 'matryona',
                    stage: 'livehouse',
                    aiRate: 0.65,
                    bpReward: 270,
                    summary: 'テント内の見世物ステージへ迷い込んだモフモフ様！入れ子怪人マトリョーナと「中身ネタ」を巡る仁義なきパニック戦！',
                    preDialogue: [
                        { side: 'left',  charId: 'mofumofu', text: 'わぁ〜♪ サーカスだぁ！ モフモフ様もご当地キャラ代表で遊びに来たよ！（…あれ、出口が消えてる!?）' },
                        { side: 'right', charId: 'matryona', text: 'ウフフ♪ ようこそ真夜中のサーカスへ！ 団長から『可愛い着ぐるみが来たら中身を展示品にしなさい』って頼まれてるの♪' },
                        { side: 'left',  charId: 'mofumofu', text: 'モフッ!? ゼッタイニ ダメッ!! セナカノ チャックニ 触ッタラ 許サナイカラナァァ!!' },
                        { side: 'right', charId: 'matryona', text: 'あら怖いわねぇ♪ でも私、叩かれるほど小さくなって速くなるのよ――さあパカッと開けてあげるわ！' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'matryona', text: 'きゃっ……最後の極小ボディまで押し切られちゃうなんて……いいわ、奥のメインリングへ行きなさい。' },
                        { side: 'left',  charId: 'mofumofu', text: 'ぜぇっ……はぁっ……危うく中身を見られるところだったよ……！ あっ、あっちからサーカス玉の音が聞こえる！' }
                    ]
                },
                {
                    num: 3,
                    title: 'カオス玉乗りステージ',
                    playerId: 'doppel',
                    opponentId: 'circusjoker',
                    stage: 'livehouse',
                    aiRate: 0.72,
                    bpReward: 310,
                    summary: 'メインリングで暴れ回る玉乗り道化師サーカス・ジョーカー！正気を取り戻させるため、ドッペルが道化師同士のプライドを懸けて激突！',
                    preDialogue: [
                        { side: 'right', charId: 'circusjoker', text: 'クルクル〜♪ ようこそメインリングへ！ 団長の命令で、今夜のショーは朝まで絶対閉園しないぜ!!' },
                        { side: 'left',  charId: 'doppel',      text: 'やれやれ、玉乗りピエロくんまで団長のノリに当てられているのかい？ そのランダム爆弾、路地裏が吹っ飛ぶ前に止めさせてもらうよ！' },
                        { side: 'right', charId: 'circusjoker', text: 'ハハッ、シルクハットの影道化師か！ 俺の風船とびっくり箱、影分身ごと吹き飛ばしてやるぜ!!' },
                        { side: 'left',  charId: 'doppel',      text: '望むところだ！ どちらが真のエンターテイナーか、この舞台で決めようじゃないか！' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'circusjoker', text: 'いててっ……ハッ!? 俺、団長の鞭と催眠ベルにいいように使われてたのかよ!!' },
                        { side: 'left',  charId: 'doppel',      text: '目が覚めたかい、相棒。……どうやら奥では腹話術師まで操り糸で暴走しているらしい。一緒に行こう！' },
                        { side: 'right', charId: 'circusjoker', text: 'おう上等だ!! 勝手に俺を前座扱いした団長、この玉乗りでぶん殴りに行くぜ!!' }
                    ]
                },
                {
                    num: 4,
                    title: '操られた人形師',
                    playerId: 'circusjoker',
                    opponentId: 'puppetmaestro',
                    stage: 'livehouse',
                    aiRate: 0.77,
                    bpReward: 340,
                    summary: '呪いの腹話術師パペット・マエストロが立ち塞がる！操り糸と木彫り人形ギニョールの猛攻を、カオス道化師の予測不能技で断ち切れ！',
                    preDialogue: [
                        { side: 'right', charId: 'puppetmaestro', text: 'ククク……裏切り者のピエロか。団長のショーを邪魔する者は、私の糸で永遠のマリオネットにしてやろう。' },
                        { side: 'left',  charId: 'circusjoker',   text: 'おっと不気味な人形師さん！ よく見ろよ、お前だって団長の巨大な糸に操られてるんじゃねぇのか!? ' },
                        { side: 'right', charId: 'puppetmaestro', text: '黙れ……行けギニョール、この騒がしい道化師を糸でぐるぐる巻きにしてしまえ!!' },
                        { side: 'left',  charId: 'circusjoker',   text: '糸で操れると思うなよ！ 何が出るかわからない俺のカオス・ジャグリング、味わいやがれ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'puppetmaestro', text: 'ぐっ……操り糸が断ち切られたか……。なるほど、団長リングマスターは我々全員を“永遠の演目”に閉じ込める気だったのだな。' },
                        { side: 'left',  charId: 'circusjoker',   text: 'だろ？ さぁ正気に戻ったんなら手を貸しな！ ……って、楽屋の奥から嫌な冷気が流れてきたぞ？' }
                    ]
                },
                {
                    num: 5,
                    title: '呪われた楽屋の怪異',
                    playerId: 'puppetmaestro',
                    opponentId: 'hanako',
                    stage: 'alley',
                    aiRate: 0.81,
                    bpReward: 380,
                    summary: '団長室へ続く楽屋裏で、サーカスの呪いに引き寄せられた怪異HANAKOが出現！パペット・マエストロが呪い対呪いの人形劇で迎え撃つ！',
                    preDialogue: [
                        { side: 'left',  charId: 'puppetmaestro', text: '団長室の扉はこの先だが……なるほど、テントの負の魔力に本物の怨霊まで引き寄せられているな。' },
                        { side: 'right', charId: 'hanako',        text: 'ウフフ……暗くて賑やかなサーカスって大好き……カタカタ鳴る木のお人形、あたしのテレビの中に入れてあげる……' },
                        { side: 'left',  charId: 'puppetmaestro', text: 'フッ、我が愛人形ギニョールに手を出すとはいい度胸だ。――お前の呪いと私の操り糸、どちらが格上か教えてやろう！' },
                        { side: 'right', charId: 'hanako',        text: 'うしろ、気をつけてね……!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'hanako',        text: 'きゃぁっ……糸が絡まって動けない……もう知らない、奥の赤いコートのおじさんの方が暑苦しいんだから……' },
                        { side: 'left',  charId: 'puppetmaestro', text: '道は開けたぞ、サーカス・ジョーカー。……さあ、いよいよこの狂ったサーカスを閉園させる時間だ！' }
                    ]
                },
                {
                    num: 6,
                    title: '閉園しない遊園地',
                    playerId: 'circusjoker',
                    opponentId: 'ringmaster',
                    stage: 'livehouse',
                    aiRate: 0.87,
                    bossHpMult: 1.14,
                    bpReward: 2200,
                    summary: '真紅の燕尾服と燃える火の輪を携え、闇の団長『リングマスター』がついに降臨！炎のライオンとサーカス象の猛攻を越え、真夜中のサーカスを閉園させろ！',
                    preDialogue: [
                        { side: 'right', charId: 'ringmaster',  text: 'レディース＆ジェントルメン!! よくぞメインステージまで這い上がってきたな、反逆者のピエロどもよ!!' },
                        { side: 'left',  charId: 'circusjoker', text: '出たな闇の団長リングマスター!! 街じゅうを巻き込んで終わらないショーを続けるなんて、笑いもジョークも通じねぇ暴君だぜ!!' },
                        { side: 'right', charId: 'ringmaster',  text: 'フハハハ!! 恐怖と熱狂こそが至高のエンターテインメントだ！ 燃える火の輪をくぐり抜ける炎のライオンとサーカス象の前で、ひれ伏すがいい!!' },
                        { side: 'left',  charId: 'circusjoker', text: 'ドッペルもモフモフ様もマエストロもみんな待ってるんだ――今夜のフィナーレは俺が奪う!! 閉園のベルを鳴らしてやるぜ!!' },
                        { side: 'right', charId: 'ringmaster',  text: '素晴らしい威勢だ!! では最終演目『グランドサーカス』――開演だぁぁっ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'ringmaster',  text: 'グハァッ……!! 我が燃える火の輪と炎獣大行進を、玉乗りとランダム爆弾で真っ向から打ち破るとは……!!' },
                        { side: 'left',  charId: 'circusjoker', text: 'はぁっ……はぁっ……へっ、どうだ団長!! これで真夜中の呪いサーカスは完全閉園だぜ!!' },
                        { side: 'right', charId: 'ringmaster',  text: 'フハハ……見事だ、これほど熱い主役が路地裏にいるとはな。……よかろう、今夜は潔く幕を下ろしてやろう。' },
                        { side: 'right', charId: 'ringmaster',  text: 'だが忘れるな――お前たちが望むなら、いつでもこの団長も“最高のゲスト”として参戦してやろうぞ!!' },
                        { side: 'left',  charId: 'mofumofu',    text: 'やったぁ〜!! テントが消えて元の路地裏に戻ったよ♪ ……あっ、でも団長さんの火の輪、ちょっとカッコよかったかも！' }
                    ]
                }
            ]
        },
        {
            id: 'golden_ticket_heist',
            episodeTag: 'SCENARIO 09',
            title: '黄金の万馬券争奪戦 ― 路地裏カジノ＆海賊団 ―',
            subtitle: '奇跡の賞金10億円「黄金の万馬券」を巡り、ギャンブラー・カジノ女帝・海賊団・成金院長が大乱闘！最後に現れたのは、伝説の純金海賊王だった!!',
            icon: '🏴‍☠️',
            themeColor: 'gold',
            requiredChars: ['kanibbean', 'roulettequeen', 'keita', 'slotjack'],
            rewardCharId: 'eldorado',
            rewardCharTitle: '財宝の黄金海賊王',
            rewardBp: 2400,
            rewardTitle: '黄金郷の覇者',
            episodes: [
                {
                    num: 1,
                    title: '伝説の万馬券、強奪事件！',
                    playerId: 'keita',
                    opponentId: 'incho',
                    stage: 'alley',
                    aiRate: 0.58,
                    bpReward: 250,
                    summary: 'ギャンブル兄やんがついに賞金10億円の『黄金の万馬券』を的中!! ところが成金院長が「VIPコレクションにする」と札束パワーで強奪を仕掛けてくる！',
                    preDialogue: [
                        { side: 'left',  charId: 'keita', text: 'うおおぉぉっ!! 当たった!! ついに大穴10000倍――賞金10億円の『黄金の万馬券』を引き当てちまったぜぇぇっ!!' },
                        { side: 'right', charId: 'incho', text: 'ほぉ〜、それは実に見事な紙切れじゃな！ 庶民には分不相応じゃ、ワシが特別に10万円で買い取ってやろう!!' },
                        { side: 'left',  charId: 'keita', text: '10億円を10万円で買い取るってふざけんな成金院長!! 絶対に渡すかぁぁっ!!' },
                        { side: 'right', charId: 'incho', text: '交渉決裂か、ならば札束ビンタで強制回収じゃ!! かかってこいギャンブル小僧!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'incho', text: 'ぐはっ……札束タワーが崩された……！ 覚えておれ、裏カジノと海賊連中にもう噂が回っておるぞ!!' },
                        { side: 'left',  charId: 'keita', text: 'はぁっ……はぁっ……やべぇ、大声で叫びすぎて路地裏の悪党ども全員にバレちまったか!? 急いで換金しに行くぜ!!' }
                    ]
                },
                {
                    num: 2,
                    title: '海賊船長の横取り宣言！',
                    playerId: 'kanibbean',
                    opponentId: 'kouramaru',
                    stage: 'alley',
                    aiRate: 0.65,
                    bpReward: 280,
                    summary: '10億円の万馬券の噂を聞きつけたカニビアン船長が横取りに出撃！路地裏の交差点で甲羅丸と「甲殻類No.1」のプライドを懸けた寄り道バトルへ！',
                    preDialogue: [
                        { side: 'left',  charId: 'kanibbean', text: 'ガハハハ!! 10億円の黄金チケットだと!? そいつは俺たち海賊団の財宝に決まってらぁ!! 今すぐ奪いに行くぜ!!' },
                        { side: 'right', charId: 'kouramaru', text: 'おい待てカニ野郎!! 路地裏で暴れて商店街の連中に迷惑かけるんじゃねぇ、俺の鉄壁甲羅が通さねぇぞ!!' },
                        { side: 'left',  charId: 'kanibbean', text: 'ほう、甲羅自慢のカメ野郎か！ カニのハサミとカメの甲羅、どっちが硬ぇか試してから宝を頂きに行くぜ!!' },
                        { side: 'right', charId: 'kouramaru', text: '望むところだ!! 俺の甲羅ガードをぶち破れるもんならやってみな!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'kouramaru', text: 'ぐわっ……甲羅にヒビが……！ くそっ、お宝のチケットは地下カジノの方へ逃げたぞ……' },
                        { side: 'left',  charId: 'kanibbean', text: '地下カジノだと!? よーし野郎ども、次はカジノテーブルごと略奪しに突撃だぁぁっ!!' }
                    ]
                },
                {
                    num: 3,
                    title: 'VIPカジノの紅女帝',
                    playerId: 'slotjack',
                    opponentId: 'roulettequeen',
                    stage: 'livehouse',
                    aiRate: 0.72,
                    bpReward: 320,
                    summary: '逃げ込んだ地下の秘密カジノで、黄金の万馬券は『今夜のジャックポット賞品』として押収されてしまう！スロット・ジャックが777の意地で女帝へ挑む！',
                    preDialogue: [
                        { side: 'right', charId: 'roulettequeen', text: 'フフ…ようこそVIPカジノへ。ギャンブル兄やんから預かった10億円チケット、今夜の特等賞品としてテーブルに飾らせてもらったわ♪' },
                        { side: 'left',  charId: 'slotjack',      text: 'ガチャン!! ちょっと待て女帝さんよぉ！ 俺の相棒ギャンブル兄やんの万馬券を勝手に賞品にするとはいい度胸だな!!' },
                        { side: 'right', charId: 'roulettequeen', text: 'あら、騒がしいスロットマシンさん。取り返したければ、私の黄金ルーレットに勝って『00』を止めなさいな♪' },
                        { side: 'left',  charId: 'slotjack',      text: '上等だ!! 777大当たりの確変ラッシュで、お前のルーレットをぶち壊して取り返してやるぜ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'roulettequeen', text: 'ふぅ…なかなかの大当たりラッシュね、少し見直したわ。……あら？ 入口のドアがハサミでこじ開けられた音がしたわよ？' },
                        { side: 'left',  charId: 'slotjack',      text: 'ガチャン!? カニ海賊団まで乗り込んで来やがったぞ!! こうなったら総力戦だ!!' }
                    ]
                },
                {
                    num: 4,
                    title: 'カジノvs海賊団・大博打！',
                    playerId: 'roulettequeen',
                    opponentId: 'kanibbean',
                    stage: 'livehouse',
                    aiRate: 0.77,
                    bpReward: 350,
                    summary: 'VIPカジノへ乱入したカニビアン船長！店の誇りと黄金の万馬券を賭け、ルーレット・クイーンが真っ向から大博打勝負を受ける！',
                    preDialogue: [
                        { side: 'right', charId: 'kanibbean',     text: 'ガハハハ!! 見つけたぜ黄金の万馬券!! カジノの女帝よ、チップもチケットも丸ごと俺の船へ積み込んでやるぜ!!' },
                        { side: 'left',  charId: 'roulettequeen', text: 'お行儀の悪い海賊船長ね。ここはVIPルーム――お宝が欲しければ、私のルーレットとチップで勝負して奪いなさい♪' },
                        { side: 'right', charId: 'kanibbean',     text: '面白ぇ!! 海賊流のオールイン勝負だ、俺の必殺カニバサミ＆大砲を止められるかな!? ' },
                        { side: 'left',  charId: 'roulettequeen', text: 'ノー・モア・ベット！ あなたのその威勢、私のブーメラン盤で綺麗に刈り取ってあげるわ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'kanibbean',     text: 'くそっ、女帝めやりやがる……!! ……ん？ なんだ、地下カジノの排水溝から潮の匂いと凄まじい地響きがするぞ!? ' },
                        { side: 'left',  charId: 'roulettequeen', text: 'これは……黄金の万馬券の魔力に、海の底からとんでもない大物が呼び寄せられたようね……！' }
                    ]
                },
                {
                    num: 5,
                    title: '深海からの刺客クラーケン',
                    playerId: 'kanibbean',
                    opponentId: 'kraken',
                    stage: 'alley',
                    aiRate: 0.82,
                    bpReward: 390,
                    summary: '黄金の匂いを嗅ぎつけた深海の怪物ダスト・クラーケンが襲来！カニビアン船長が海の男としての誇りを懸け、巨大な触手軍団を迎え撃つ！',
                    preDialogue: [
                        { side: 'right', charId: 'kraken',    text: 'グォォォォッ!!（地下水道を突き破り、巨大な触手で黄金の万馬券を狙って襲いかかる!!）' },
                        { side: 'left',  charId: 'kanibbean', text: 'おいおい、俺たちの海賊争奪戦に深海のタコ怪物まで乱入かよ!!' },
                        { side: 'left',  charId: 'kanibbean', text: '女帝さん、ギャンブル兄やん、ここは俺に任せな！ 海の怪物を黙らせるのは、海賊船長である俺の仕事だぜ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'kraken',    text: 'ギィィ……（墨を吐きながら深海へと撤退していく……だがその背後から、眩しすぎる純金の光が差し込んだ！）' },
                        { side: 'left',  charId: 'kanibbean', text: 'なっ……なんだあの純金の海賊船と、噛みつく巨大な宝箱は!? 伝説に語られる『黄金海賊王・エルドラド』が本物だったのかよ!!' }
                    ]
                },
                {
                    num: 6,
                    title: '黄金海賊王・エルドラド降臨！',
                    playerId: 'roulettequeen',
                    opponentId: 'eldorado',
                    stage: 'livehouse',
                    aiRate: 0.88,
                    bossHpMult: 1.15,
                    bpReward: 2400,
                    summary: '純金の鎧と巨大宝箱ミミックを背負う伝説の王『黄金海賊王・エルドラド』が降臨！万馬券もカジノの全財宝も賭けた、究極のオールイン決戦が今始まる！',
                    preDialogue: [
                        { side: 'right', charId: 'eldorado',      text: 'ガハハハ!! 10億円の黄金万馬券にVIPカジノの財宝――実に見事な宝の山ではないか!! すべてこのエルドラドが頂戴するぞ!!' },
                        { side: 'left',  charId: 'roulettequeen', text: 'あら、ずいぶん派手な純金鎧の海賊王さんね。でも残念――このカジノの財宝も、彼らが必死に守った万馬券も、タダでは渡さないわ！' },
                        { side: 'right', charId: 'eldorado',      text: '面白い女帝よ!! ならば我が黄金キャノンと巨大宝箱ミミック、そして金貨の大津波を前にどこまで踊れるか見せてみよ!!' },
                        { side: 'left',  charId: 'keita',         text: '頼んだぜ女帝さん!! 俺の10億円万馬券と路地裏みんなのプライド、全部あんたにオールインだぁぁっ!!' },
                        { side: 'left',  charId: 'roulettequeen', text: 'フフ、最高の賭け金ね。――ノー・モア・ベット！ 伝説の黄金海賊王、ここで破産させてあげるわ!!' }
                    ],
                    postDialogue: [
                        { side: 'right', charId: 'eldorado',      text: 'グハァッ……!! 我が純金鎧と巨大宝箱ミミックを真正面から打ち砕くとは……!! 見事だ、路地裏の女帝と海賊どもよ!!' },
                        { side: 'left',  charId: 'roulettequeen', text: 'ふぅ……チェックメイトよ、海賊王さん。これでおとなしく帰ってもらえるかしら？' },
                        { side: 'right', charId: 'eldorado',      text: 'ガハハハ!! 敗北を認めよう！ だがこれほど熱い戦いは100年ぶりだ――お前たちの路地裏、実に気に入ったぞ!!' },
                        { side: 'left',  charId: 'keita',         text: 'やったぁぁっ!! 黄金の万馬券、ついに守り抜いたぞ!! さあ今夜はみんなで10億円の祝杯だ――って、あれっ!? ' },
                        { side: 'left',  charId: 'slotjack',      text: 'ガチャン……兄やん、よく見ろよその馬券……『有効期限：昨日の夕方まで』って書いてあるぜ……!!' },
                        { side: 'left',  charId: 'keita',         text: 'な、なんだってぇぇぇぇっ!? 俺の10億円がただの綺麗な紙切れにぃぃぃっ!!（※路地裏の賑やかな夜はこうして幕を閉じた）' }
                    ]
                }
            ]
        }
    ];

    // 永続セーブ対象（progression.jsから読み書きされる）
    const defaultScenarioProgress = () => ({
        notifiedUnlocks: {},
        clearedStages: {},
        completed: {}
    });

    if (typeof root.scenarioProgress === 'undefined' || !root.scenarioProgress) {
        root.scenarioProgress = defaultScenarioProgress();
    }

    // 実行中のシナリオ状態
    const activeRun = {
        scenarioId: null,
        modalSelectedScenarioId: null,
        episodeIdx: 0,
        dialogueMode: null, // 'pre' | 'post' | null
        dialogueLines: [],
        dialogueCursor: 0,
        onDialogueFinish: null,
        onRewardModalClose: null,
        pendingUnlockModalId: null
    };

    function getProgress() {
        if (!root.scenarioProgress || typeof root.scenarioProgress !== 'object') {
            root.scenarioProgress = defaultScenarioProgress();
        }
        if (!root.scenarioProgress.notifiedUnlocks) root.scenarioProgress.notifiedUnlocks = {};
        if (!root.scenarioProgress.clearedStages) root.scenarioProgress.clearedStages = {};
        if (!root.scenarioProgress.completed) root.scenarioProgress.completed = {};
        return root.scenarioProgress;
    }

    function resetScenarioProgress() {
        root.scenarioProgress = defaultScenarioProgress();
        activeRun.scenarioId = null;
        activeRun.modalSelectedScenarioId = null;
        activeRun.episodeIdx = 0;
        activeRun.dialogueMode = null;
        activeRun.pendingUnlockModalId = null;
    }

    function getScenarioById(id) {
        return SCENARIO_LIST.find(s => s.id === id) || null;
    }

    function isCharOwned(charId) {
        return !!(
            (typeof vsUnlocked !== 'undefined' && vsUnlocked && vsUnlocked[charId]) ||
            (typeof challengeUnlocked !== 'undefined' && challengeUnlocked && challengeUnlocked[charId])
        );
    }

    function getScenarioReqStatus(scen) {
        const reqs = Array.isArray(scen && scen.requiredChars) ? scen.requiredChars : [];
        const owned = reqs.filter(cid => isCharOwned(cid));
        return {
            total: reqs.length,
            ownedCount: owned.length,
            missing: reqs.filter(cid => !isCharOwned(cid)),
            unlocked: owned.length >= reqs.length
        };
    }

    function isScenarioUnlocked(scenId) {
        const scen = getScenarioById(scenId);
        if (!scen) return false;
        return getScenarioReqStatus(scen).unlocked;
    }

    function isScenarioCompleted(scenId) {
        const p = getProgress();
        return !!(p.completed && p.completed[scenId]);
    }

    function getClearedEpisodeCount(scenId) {
        const p = getProgress();
        return Number((p.clearedStages && p.clearedStages[scenId]) || 0);
    }

    function getCharName(cid) {
        if (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[cid]) return CHAR_DISPLAY_NAMES[cid];
        if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(cid)) {
            const def = BABCharRegistry.get(cid);
            if (def && def.name) return def.name;
        }
        return String(cid || '').toUpperCase();
    }

    function renderMiniPortrait(canvasEl, charId, unlocked) {
        if (!canvasEl || !canvasEl.getContext) return;
        const c = canvasEl.getContext('2d');
        const size = canvasEl.width || 56;
        c.clearRect(0, 0, size, size);
        if (!unlocked) {
            c.save();
            const g = c.createRadialGradient(size * 0.5, size * 0.45, 4, size * 0.5, size * 0.5, size * 0.65);
            g.addColorStop(0, '#3f3f46');
            g.addColorStop(1, '#09090b');
            c.fillStyle = g;
            c.fillRect(0, 0, size, size);
            c.fillStyle = '#facc15';
            c.font = `900 ${Math.round(size * 0.46)}px sans-serif`;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText('?', size * 0.5, size * 0.52);
            c.restore();
            return;
        }
        try {
            if (typeof Fighter === 'function') {
                const f = new Fighter(charId, true);
                f.x = 0;
                f.y = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
                f.facing = 1;
                f.state = 'idle';
                if (typeof drawHudFighterPortrait === 'function') {
                    drawHudFighterPortrait(c, f, 2, 2, size - 4, true);
                    return;
                }
                if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(charId)) {
                    BABCharRegistry.drawPortrait(c, f, 2, 2, size - 4, true);
                    return;
                }
            }
        } catch (e) {}
        c.fillStyle = '#27272a';
        c.fillRect(0, 0, size, size);
        c.fillStyle = '#fde047';
        c.font = '900 11px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(getCharName(charId).slice(0, 4), size * 0.5, size * 0.5);
    }

    // ホーム画面の『📜 シナリオモード』ボタン表示を更新（全シナリオ統合表示）
    function refreshHomeScenarioButton() {
        const btn = document.getElementById('btn-home-scenario');
        const badge = document.getElementById('home-scenario-badge');
        const sub = document.getElementById('home-scenario-sub');
        const newTag = document.getElementById('home-scenario-new');
        if (!btn) return;

        const totalScen = SCENARIO_LIST.length;
        let unlockedCount = 0;
        let completedCount = 0;
        let hasBrandNew = false;
        let nextPlayable = null;

        SCENARIO_LIST.forEach(s => {
            const st = getScenarioReqStatus(s);
            const done = isScenarioCompleted(s.id);
            const cl = getClearedEpisodeCount(s.id);
            if (st.unlocked) unlockedCount++;
            if (done) completedCount++;
            if (st.unlocked && !done && cl === 0) hasBrandNew = true;
            if (st.unlocked && !done && !nextPlayable) nextPlayable = s;
        });

        if (completedCount >= totalScen && totalScen > 0) {
            if (badge) {
                badge.textContent = `👑 全${totalScen}編制覇済`;
                badge.className = 'px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/80 text-amber-200 font-black text-[10px] whitespace-nowrap flex-shrink-0';
            }
            if (sub) sub.textContent = `全${totalScen}シナリオ完全制覇！いつでも再挑戦できます`;
            if (newTag) newTag.classList.add('hidden');
        } else if (nextPlayable) {
            const cl = getClearedEpisodeCount(nextPlayable.id);
            const tot = nextPlayable.episodes.length;
            if (badge) {
                badge.textContent = `📜 解禁 ${unlockedCount}/${totalScen} (制覇 ${completedCount})`;
                badge.className = 'px-2 py-0.5 rounded-full bg-amber-500/30 border border-amber-300 text-amber-100 font-black text-[10px] whitespace-nowrap flex-shrink-0';
            }
            if (sub) sub.textContent = `${nextPlayable.icon} ${nextPlayable.title} (${cl}/${tot}話) 挑戦可能！`;
            if (newTag) newTag.classList.toggle('hidden', !hasBrandNew);
        } else {
            const closest = SCENARIO_LIST.slice().sort((a, b) => {
                const sa = getScenarioReqStatus(a);
                const sb = getScenarioReqStatus(b);
                return (sb.ownedCount / Math.max(1, sb.total)) - (sa.ownedCount / Math.max(1, sa.total));
            })[0];
            const cst = closest ? getScenarioReqStatus(closest) : { ownedCount: 0, total: 4 };
            if (badge) {
                badge.textContent = `🔒 解禁 0/${totalScen} (${cst.ownedCount}/${cst.total})`;
                badge.className = 'px-2 py-0.5 rounded-full bg-zinc-800/90 border border-zinc-600 text-zinc-300 font-black text-[10px] whitespace-nowrap flex-shrink-0';
            }
            if (sub) sub.textContent = `全${totalScen}シナリオ収録！必須キャラを集めてストーリー解禁`;
            if (newTag) newTag.classList.add('hidden');
        }
    }

    // 必須キャラ集結チェック → 初回解放時に専用モーダル通知！
    function checkScenarioUnlocks(opts) {
        const o = opts || {};
        const p = getProgress();
        const newlyList = [];

        for (let i = 0; i < SCENARIO_LIST.length; i++) {
            const scen = SCENARIO_LIST[i];
            const st = getScenarioReqStatus(scen);
            if (st.unlocked && !p.notifiedUnlocks[scen.id]) {
                p.notifiedUnlocks[scen.id] = true;
                newlyList.push(scen.id);
            }
        }
        if (newlyList.length > 0 && typeof saveGameProgress === 'function') {
            saveGameProgress();
        }

        refreshHomeScenarioButton();

        const targetId = newlyList[0] || null;
        if (newlyList.length > 0) {
            if (o.deferModal) {
                activeRun.pendingUnlockModalId = newlyList.length > 1 ? newlyList : targetId;
            } else {
                showScenarioUnlockModal(newlyList.length > 1 ? newlyList : targetId);
            }
        } else if (!o.deferModal && activeRun.pendingUnlockModalId) {
            const pend = activeRun.pendingUnlockModalId;
            activeRun.pendingUnlockModalId = null;
            showScenarioUnlockModal(pend);
        }
        return targetId;
    }

    function showScenarioUnlockModal(scenIdOrList) {
        const modal = document.getElementById('scenario-unlock-modal');
        if (!modal) return;
        const titleEl = document.getElementById('scenario-unlock-title');
        const descEl = document.getElementById('scenario-unlock-desc');
        if (Array.isArray(scenIdOrList)) {
            activeRun.lastUnlockedSingleId = null;
            const list = scenIdOrList.map(id => getScenarioById(id)).filter(Boolean);
            if (list.length === 0) return;
            if (titleEl) titleEl.textContent = `📜 ${list.length}つのシナリオが同時解放!!`;
            if (descEl) {
                const titles = list.map(s => `${s.icon}『${s.title}』`).join(' ／ ');
                descEl.textContent = `必須キャラクターが揃い、${titles} が解放されました！シナリオモードから挑戦できます！`;
            }
        } else {
            const scen = getScenarioById(scenIdOrList);
            if (!scen) return;
            activeRun.lastUnlockedSingleId = scen.id;
            if (titleEl) titleEl.textContent = `${scen.icon} ${scen.title}`;
            if (descEl) {
                const names = scen.requiredChars.map(cid => `『${getCharName(cid)}』`).join('・');
                descEl.textContent = scen.requiredChars.length === 1
                    ? `必須キャラクター ${names} が解放され、シナリオが解禁されました！シナリオモードから今すぐ挑戦できます！`
                    : `必須キャラクター ${names} が全て揃いました！シナリオモードから今すぐ挑戦できます！`;
            }
        }
        if (typeof sfx !== 'undefined' && sfx) {
            try { sfx.init(); sfx.superFlash(); } catch (_) {}
        }
        modal.classList.remove('hidden');
    }

    function closeScenarioUnlockModal() {
        const modal = document.getElementById('scenario-unlock-modal');
        if (modal) modal.classList.add('hidden');
    }

    function jumpToUnlockedScenario() {
        const focusId = activeRun.lastUnlockedSingleId || null;
        closeScenarioUnlockModal();
        openScenarioModal(focusId);
    }

    function getScenarioThemeCardClass(themeColor, unlocked) {
        if (!unlocked) return 'border-zinc-700/80 bg-zinc-900/90';
        if (themeColor === 'emerald') return 'border-emerald-400/80 bg-gradient-to-br from-emerald-950/65 via-zinc-950/95 to-teal-950/45';
        if (themeColor === 'sky') return 'border-sky-400/80 bg-gradient-to-br from-sky-950/65 via-zinc-950/95 to-amber-950/45';
        if (themeColor === 'indigo') return 'border-blue-400/85 bg-gradient-to-br from-blue-950/75 via-zinc-950/95 to-indigo-950/55';
        if (themeColor === 'orange') return 'border-orange-400/85 bg-gradient-to-br from-orange-950/75 via-zinc-950/95 to-red-950/55';
        if (themeColor === 'silver') return 'border-sky-200/90 bg-gradient-to-br from-slate-800/80 via-zinc-950/95 to-sky-950/65';
        if (themeColor === 'rose') return 'border-rose-400/90 bg-gradient-to-br from-rose-950/75 via-zinc-950/95 to-fuchsia-950/55';
        if (themeColor === 'crimson') return 'border-red-400/90 bg-gradient-to-br from-red-950/80 via-zinc-950/95 to-amber-950/55';
        if (themeColor === 'gold') return 'border-yellow-300/95 bg-gradient-to-br from-amber-900/75 via-zinc-950/95 to-yellow-950/60';
        return 'border-amber-400/80 bg-gradient-to-br from-amber-950/60 via-zinc-950/95 to-rose-950/40';
    }

    function selectTheme(scenId) {
        if (!getScenarioById(scenId)) return;
        if (typeof sfx !== 'undefined' && sfx) {
            try { sfx.init(); sfx.block(); } catch (_) {}
        }
        activeRun.modalSelectedScenarioId = scenId;
        renderScenarioModalContent();
        const body = document.getElementById('scenario-modal-body');
        if (body) body.scrollTop = 0;
    }

    function backToThemeList() {
        if (typeof sfx !== 'undefined' && sfx) {
            try { sfx.init(); sfx.block(); } catch (_) {}
        }
        activeRun.modalSelectedScenarioId = null;
        renderScenarioModalContent();
        const body = document.getElementById('scenario-modal-body');
        if (body) body.scrollTop = 0;
    }

    // シナリオ選択モーダル描画（第1段階：テーマ＆必須キャラ一覧 ／ 第2段階：選択中テーマのシナリオ各話画面）
    function renderScenarioModalContent() {
        const body = document.getElementById('scenario-modal-body');
        if (!body) return;

        const backBtn = document.getElementById('scenario-modal-back-btn');
        const kickerEl = document.getElementById('scenario-modal-kicker');
        const titleEl = document.getElementById('scenario-modal-title');

        const selectedScen = activeRun.modalSelectedScenarioId ? getScenarioById(activeRun.modalSelectedScenarioId) : null;
        const portraitJobs = [];

        // =====================================================================
        // 第1段階：テーマ選択画面（テーマ名・進捗・必須キャラだけをコンパクト一覧表示）
        // =====================================================================
        if (!selectedScen) {
            if (backBtn) backBtn.classList.add('hidden');
            if (kickerEl) kickerEl.textContent = `SCENARIO MODE — 全${SCENARIO_LIST.length}テーマ`;
            if (titleEl) titleEl.textContent = '📜 シナリオモード（テーマを選択してください）';

            let html = `
            <div class="text-[11px] sm:text-xs font-bold text-amber-200/90 bg-zinc-900/80 border border-amber-500/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                <span>💡 遊びたいテーマを選ぶと、そのテーマのストーリー＆各話画面が開きます。</span>
                <span class="text-zinc-400 text-[10px]">※未解放テーマもタップで解放ヒント確認可</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">`;

            SCENARIO_LIST.forEach(scen => {
                const st = getScenarioReqStatus(scen);
                const cleared = getClearedEpisodeCount(scen.id);
                const done = isScenarioCompleted(scen.id);
                const cardCls = getScenarioThemeCardClass(scen.themeColor, st.unlocked);
                const rewardOwned = isCharOwned(scen.rewardCharId);

                html += `
                <button type="button" onclick="BABScenario.selectTheme('${scen.id}')" class="w-full text-left rounded-2xl border-2 ${cardCls} hover:brightness-110 active:scale-[0.99] transition-all p-3 shadow-xl flex flex-col justify-between gap-2.5 cursor-pointer">
                    <div class="space-y-1">
                        <div class="flex items-center justify-between gap-1.5 flex-wrap">
                            <span class="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/70 text-[9.5px] font-black text-amber-300 tracking-wider">${scen.episodeTag}</span>
                            ${done
                                ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400 text-[9.5px] font-black text-emerald-200">👑 ALL CLEAR</span>'
                                : (st.unlocked
                                    ? `<span class="px-2 py-0.5 rounded-full bg-sky-500/25 border border-sky-400 text-[9.5px] font-black text-sky-200">✨ ${cleared}/${scen.episodes.length}話</span>`
                                    : `<span class="px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-600 text-[9.5px] font-black text-zinc-300">🔒 ${st.ownedCount}/${st.total}体</span>`)}
                        </div>
                        <div class="text-sm sm:text-base font-black text-amber-100 leading-snug">${scen.icon} ${scen.title}</div>
                        <div class="text-[10px] font-bold text-zinc-300 flex items-center gap-1.5 flex-wrap">
                            <span>🎁 報酬: <span class="text-white font-black">${rewardOwned ? '✅' : '🔓'}${getCharName(scen.rewardCharId)}</span></span>
                            <span class="text-amber-300/90">+${scen.rewardBp}BP</span>
                            ${scen.rewardExtraLabel ? `<span class="text-rose-300 font-black">＋専用強化</span>` : ''}
                        </div>
                    </div>

                    <!-- 必須キャラ（コンパクト一覧） -->
                    <div class="rounded-xl bg-black/45 border border-zinc-800/90 p-2 space-y-1.5">
                        <div class="flex items-center justify-between gap-1 text-[9.5px] font-black ${st.unlocked ? 'text-emerald-300' : 'text-amber-300'}">
                            <span>${st.unlocked ? '✅ 必須キャラ解放済' : `🔑 必須キャラ (${st.ownedCount}/${st.total})`}</span>
                            <span class="${st.unlocked ? 'text-amber-300' : 'text-zinc-400'}">${st.unlocked ? '開く ▶' : '詳細を見る ▶'}</span>
                        </div>
                        <div class="flex items-center gap-1.5 flex-wrap">`;

                scen.requiredChars.forEach((cid, idx) => {
                    const owned = isCharOwned(cid);
                    const cvId = `scen-theme-req-cv-${scen.id}-${idx}`;
                    portraitJobs.push({ cvId, charId: cid, unlocked: owned });
                    html += `
                            <div class="flex items-center gap-1.5 rounded-lg border ${owned ? 'border-emerald-500/60 bg-emerald-950/35' : 'border-zinc-700/80 bg-zinc-950/85'} px-1.5 py-1 min-w-0">
                                <canvas id="${cvId}" width="32" height="32" class="w-7 h-7 rounded-md border ${owned ? 'border-emerald-400/70' : 'border-zinc-700'} bg-zinc-900 flex-shrink-0"></canvas>
                                <span class="text-[10px] font-black ${owned ? 'text-white' : 'text-zinc-400'} whitespace-nowrap">${owned ? getCharName(cid) : '？？？'}</span>
                            </div>`;
                });

                html += `
                        </div>
                    </div>
                </button>`;
            });

            html += `</div>`;
            body.innerHTML = html;

            portraitJobs.forEach(job => {
                const cv = document.getElementById(job.cvId);
                if (cv) renderMiniPortrait(cv, job.charId, job.unlocked);
            });
            return;
        }

        // =====================================================================
        // 第2段階：選択中テーマのシナリオ画面（各話出撃・必須キャラ詳細・報酬）
        // =====================================================================
        const scen = selectedScen;
        const st = getScenarioReqStatus(scen);
        const cleared = getClearedEpisodeCount(scen.id);
        const done = isScenarioCompleted(scen.id);
        const rewardOwned = isCharOwned(scen.rewardCharId);
        const cardCls = getScenarioThemeCardClass(scen.themeColor, st.unlocked);

        if (backBtn) backBtn.classList.remove('hidden');
        if (kickerEl) kickerEl.textContent = scen.episodeTag;
        if (titleEl) titleEl.textContent = `${scen.icon} ${scen.title}`;

        let html = `
        <div class="rounded-2xl border-2 ${cardCls} p-3.5 sm:p-4 shadow-xl space-y-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/70 text-[10px] font-black text-amber-300 tracking-wider">${scen.episodeTag}</span>
                        ${done
                            ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400 text-[10px] font-black text-emerald-200">👑 ALL CLEAR</span>'
                            : (st.unlocked
                                ? `<span class="px-2 py-0.5 rounded-full bg-sky-500/25 border border-sky-400 text-[10px] font-black text-sky-200">✨ 解放済 (${cleared}/${scen.episodes.length}話)</span>`
                                : `<span class="px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-600 text-[10px] font-black text-zinc-300">🔒 未解放 (${st.ownedCount}/${st.total}体)</span>`)}
                    </div>
                    <h3 class="text-base sm:text-lg font-black text-amber-200 mt-1">${scen.icon} ${scen.title}</h3>
                    <p class="text-[11px] sm:text-xs text-zinc-300 font-bold leading-relaxed mt-0.5">${scen.subtitle}</p>
                </div>
                <div class="flex-shrink-0 rounded-xl bg-black/50 border border-amber-400/40 px-2.5 py-2 text-right">
                    <div class="text-[9px] font-black text-amber-300 tracking-wider">クリア報酬</div>
                    <div class="text-[11px] font-black text-white mt-0.5">${rewardOwned ? '✅' : '🔓'} ${getCharName(scen.rewardCharId)}</div>
                    <div class="text-[10px] font-bold text-amber-200/90">🏅 ${scen.rewardTitle} / +${scen.rewardBp}BP</div>
                    ${scen.rewardExtraLabel ? `<div class="text-[9.5px] font-black ${done ? 'text-emerald-300' : 'text-rose-300'} mt-0.5">${done ? '✅ ' : ''}${scen.rewardExtraLabel}</div>` : ''}
                    ${(scen.id === 'aiki_gaiden' && done) ? (() => {
                        const shOn = (typeof aikiShurabaMentalEnabled === 'undefined' || !!aikiShurabaMentalEnabled);
                        return `<div class="mt-1.5 flex justify-end"><button type="button" onclick="toggleAikiShurabaMental()" class="px-2.5 py-1 rounded-lg font-black text-[10px] cursor-pointer active:scale-95 transition-all ${shOn ? 'bg-gradient-to-r from-rose-500 to-amber-400 text-black shadow' : 'bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300'}">${shOn ? '🔥 修羅場メンタル: ON' : '⚪ 修羅場メンタル: OFF'}</button></div>`;
                    })() : ''}
                </div>
            </div>

            <!-- 必須キャラ解放状況 -->
            <div class="rounded-xl bg-black/45 border border-zinc-800 p-2.5">
                <div class="flex items-center justify-between gap-2 mb-2">
                    <span class="text-[10px] sm:text-[11px] font-black ${st.unlocked ? 'text-emerald-300' : 'text-amber-300'}">
                        ${st.unlocked ? (st.total === 1 ? '✅ 必須キャラクター解放済！シナリオ挑戦可能' : '✅ 必須キャラクター全員集結！シナリオ解放中') : (st.total === 1 ? '🔑 解放条件：以下の必須キャラを解放すると即解禁！' : `🔑 解放条件：以下の必須キャラ${st.total}体が揃うと解禁（あと ${st.total - st.ownedCount} 体）`)}
                    </span>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        `;

        scen.requiredChars.forEach((cid, idx) => {
            const owned = isCharOwned(cid);
            const cvId = `scen-req-cv-${scen.id}-${idx}`;
            const hint = (typeof getCharUnlockRequirementText === 'function') ? getCharUnlockRequirementText(cid) : 'チャレンジ等で解放';
            portraitJobs.push({ cvId, charId: cid, unlocked: owned });
            html += `
                    <div class="rounded-xl border ${owned ? 'border-emerald-500/60 bg-emerald-950/30' : 'border-zinc-700/80 bg-zinc-950/80'} p-2 flex items-center gap-2 min-w-0">
                        <canvas id="${cvId}" width="44" height="44" class="w-10 h-10 rounded-lg border ${owned ? 'border-emerald-400/70' : 'border-zinc-700'} flex-shrink-0 bg-zinc-900"></canvas>
                        <div class="min-w-0 flex-1">
                            <div class="text-[11px] font-black ${owned ? 'text-white' : 'text-zinc-400'} truncate">${owned ? getCharName(cid) : '？？？'}</div>
                            <div class="text-[9.5px] font-bold ${owned ? 'text-emerald-300' : 'text-amber-300/90'} leading-tight mt-0.5 line-clamp-2">${owned ? '✓ 解放済' : hint}</div>
                        </div>
                    </div>
            `;
        });

        html += `
                </div>
            </div>
        `;

        if (!st.unlocked) {
            html += `
            <div class="rounded-xl bg-zinc-950/80 border border-dashed border-zinc-700 p-3 text-center">
                <p class="text-xs font-black text-zinc-300">🔒 必須キャラ${st.total === 1 ? 'を' : st.total + '体を'}解放すると、全${scen.episodes.length}話のストーリーが出現します！</p>
                <p class="text-[10px] font-bold text-zinc-400 mt-1">※噂ボード（🚨）で各隠し乱入キャラの出現条件を確認できます。</p>
            </div>
            `;
        } else {
            html += `<div class="space-y-2">`;
            scen.episodes.forEach((ep, epIdx) => {
                const isEpCleared = epIdx < cleared;
                const isNextPlayable = epIdx === Math.min(cleared, scen.episodes.length - 1);
                const isEpLocked = epIdx > cleared;
                const pName = getCharName(ep.playerId);
                const isHiddenEpOpp = ((ep.opponentId === scen.rewardCharId || (ep.rewardCharId && !isCharOwned(ep.rewardCharId))) && !isEpCleared && !isNextPlayable);
                const eName = isHiddenEpOpp ? '？？？' : getCharName(ep.opponentId);
                const isBossEp = epIdx === scen.episodes.length - 1;
                const epRewardTag = ep.rewardCharId
                    ? (isCharOwned(ep.rewardCharId)
                        ? `<span class="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/60 text-[9px] font-black text-emerald-300">✅ ${getCharName(ep.rewardCharId)}解放済</span>`
                        : `<span class="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-400/60 text-[9px] font-black text-amber-200">🔓 撃破解放</span>`)
                    : '';

                html += `
                <div class="rounded-xl border ${isEpLocked ? 'border-zinc-800 bg-zinc-950/60 opacity-60' : (isBossEp ? 'border-amber-400/80 bg-gradient-to-r from-rose-950/75 via-amber-950/65 to-zinc-950/90' : 'border-zinc-700/80 bg-zinc-900/85')} p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-[10px] font-black text-amber-200">${isBossEp ? 'FINAL' : `第${ep.num}話`}</span>
                            <span class="text-xs sm:text-sm font-black text-white truncate">${ep.title}</span>
                            ${isEpCleared ? '<span class="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400 text-[9.5px] font-black text-emerald-200">CLEAR ✓</span>' : ''}
                            ${(!isEpCleared && isNextPlayable) ? '<span class="px-1.5 py-0.5 rounded bg-rose-500/30 border border-rose-400 text-[9.5px] font-black text-rose-200 animate-pulse">NEXT</span>' : ''}
                            ${epRewardTag}
                        </div>
                        <div class="text-[10.5px] font-extrabold text-amber-200/95 mt-1">
                            操作：<span class="text-sky-300">${pName}</span>　VS　<span class="text-rose-300">${eName}</span>
                        </div>
                        <p class="text-[10px] text-zinc-300/90 font-bold mt-0.5 leading-snug">${ep.summary}</p>
                    </div>
                    <div class="flex-shrink-0 flex items-center justify-end">
                        ${isEpLocked
                            ? '<span class="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-[11px] font-black text-zinc-500">🔒 前話クリアで解放</span>'
                            : `<button type="button" onclick="BABScenario.startEpisode('${scen.id}', ${epIdx})" class="px-3.5 py-2 rounded-xl ${isBossEp ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-black' : 'bg-gradient-to-r from-amber-500 to-orange-500 text-black'} font-black text-xs shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap">▶ ${isEpCleared ? 'もう一度遊ぶ' : '出撃する'}</button>`}
                    </div>
                </div>
                `;
            });
            html += `</div>`;
        }

        html += `</div>`;
        body.innerHTML = html;

        portraitJobs.forEach(job => {
            const cv = document.getElementById(job.cvId);
            if (cv) renderMiniPortrait(cv, job.charId, job.unlocked);
        });
    }

    // 全シナリオ共通：クリア報酬獲得ポップアップ表示（キャラポートレート・BP・称号・特別強化・次話解禁）
    function showScenarioRewardModal(cfg, onClose) {
        const modal = document.getElementById('scenario-reward-modal');
        if (!modal) {
            if (typeof onClose === 'function') onClose();
            return;
        }
        activeRun.onRewardModalClose = typeof onClose === 'function' ? onClose : null;

        const kickerEl = document.getElementById('scenario-reward-kicker');
        const titleEl = document.getElementById('scenario-reward-title');
        const subEl = document.getElementById('scenario-reward-subtitle');
        const listEl = document.getElementById('scenario-reward-list');
        const okBtn = document.getElementById('btn-scenario-reward-ok');

        if (kickerEl) kickerEl.textContent = cfg.isFinal ? '👑 SCENARIO ALL CLEAR REWARDS!!' : `🎉 第${cfg.epNum}話 CLEAR REWARDS!!`;
        if (titleEl) titleEl.textContent = cfg.title || 'シナリオクリア報酬';
        if (subEl) subEl.textContent = cfg.subtitle || '以下の報酬を獲得しました！';
        if (okBtn) okBtn.textContent = cfg.isFinal ? '👑 報酬を確認して次へ ▶' : '✨ 報酬を受け取って次へ ▶';

        const portraitJobs = [];
        let rowsHtml = '';

        // 1. キャラクター解放報酬（最終話ボス or 各話報酬キャラ）
        if (cfg.charRewardId) {
            const cName = getCharName(cfg.charRewardId);
            const cRole = cfg.charRewardRole || '新プレイアブルキャラ';
            const cvId = 'scen-reward-char-cv';
            portraitJobs.push({ cvId, charId: cfg.charRewardId });
            rowsHtml += `
            <div class="rounded-2xl border-2 ${cfg.charNewlyUnlocked ? 'border-amber-300 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-zinc-900/90' : 'border-emerald-500/60 bg-emerald-950/35'} p-3 flex items-center gap-3 shadow-lg">
                <canvas id="${cvId}" width="64" height="64" class="w-16 h-16 rounded-xl border-2 ${cfg.charNewlyUnlocked ? 'border-amber-300' : 'border-emerald-400'} bg-zinc-950 flex-shrink-0"></canvas>
                <div class="min-w-0 flex-1 text-left">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="px-2 py-0.5 rounded-full ${cfg.charNewlyUnlocked ? 'bg-amber-400 text-black' : 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/60'} text-[9.5px] font-black">${cfg.charNewlyUnlocked ? '🔓 NEW PLAYABLE!!' : '✅ 解放済キャラ'}</span>
                        <span class="text-[10px] font-bold text-amber-200">${cRole}</span>
                    </div>
                    <div class="text-base font-black text-white mt-0.5 truncate">${cName}</div>
                    <div class="text-[10px] font-bold text-zinc-300 mt-0.5">${cfg.charNewlyUnlocked ? '全モード（フリー対戦・チャレンジ・サバイバル・練習）で使用可能になりました！' : 'すでにプレイアブル解放済みです！'}</div>
                </div>
            </div>`;
        }

        // 2. 獲得BP
        if (cfg.bp > 0) {
            const totalBpText = (typeof brawlPoints === 'number') ? `（現在所持：${brawlPoints.toLocaleString()} BP）` : '';
            rowsHtml += `
            <div class="rounded-2xl border border-amber-400/60 bg-zinc-900/90 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="text-2xl leading-none flex-shrink-0">💰</span>
                    <div class="min-w-0">
                        <div class="text-[10px] font-black text-amber-300">BRAWL POINTS 獲得</div>
                        <div class="text-sm font-black text-white">+${cfg.bp.toLocaleString()} BP</div>
                        ${totalBpText ? `<div class="text-[10px] font-bold text-zinc-400">${totalBpText}</div>` : ''}
                    </div>
                </div>
                <span class="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/60 text-[10px] font-black text-amber-200 whitespace-nowrap">GET!</span>
            </div>`;
        }

        // 3. 獲得称号（最終話クリア時）
        if (cfg.titleReward) {
            rowsHtml += `
            <div class="rounded-2xl border border-sky-400/60 bg-sky-950/35 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="text-2xl leading-none flex-shrink-0">🏅</span>
                    <div class="min-w-0">
                        <div class="text-[10px] font-black text-sky-300">${cfg.isFirstComplete ? '新称号を獲得＆装備!!' : 'クリア記念称号'}</div>
                        <div class="text-sm font-black text-white truncate">『${cfg.titleReward}』</div>
                    </div>
                </div>
                <span class="px-2 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/60 text-[10px] font-black text-sky-200 whitespace-nowrap">TITLE</span>
            </div>`;
        }

        // 4. 特別パッシブ特典（例：AIKI専用強化『修羅場メンタル』）
        if (cfg.extraRewardLabel) {
            rowsHtml += `
            <div class="rounded-2xl border-2 border-rose-400/80 bg-gradient-to-r from-rose-950/75 to-amber-950/55 px-3.5 py-3 text-left space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-black text-rose-200">${cfg.extraRewardLabel}</span>
                    <span class="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black whitespace-nowrap">SPECIAL</span>
                </div>
                <p class="text-[10.5px] font-bold text-zinc-200 leading-snug">総合Lv+20(最大Lv.120)・ゲージ効率+15%・特盛5倍デミグラス鍋・目の腫れLv.1開始（※フリー対戦除く）。<br><span class="text-amber-200">💡 道場・強化／キャラ図鑑／シナリオ画面からいつでもON/OFF切替できます！</span></p>
            </div>`;
        }

        // 5. 次話解放（最終話以外）
        if (cfg.nextEpTitle) {
            rowsHtml += `
            <div class="rounded-2xl border border-emerald-400/50 bg-emerald-950/30 px-3.5 py-2 flex items-center gap-2.5 text-left">
                <span class="text-xl leading-none flex-shrink-0">📖</span>
                <div class="min-w-0">
                    <div class="text-[10px] font-black text-emerald-300">NEXT STORY UNLOCKED</div>
                    <div class="text-xs font-black text-white truncate">${cfg.nextEpTitle} が解放されました！</div>
                </div>
            </div>`;
        }

        if (listEl) listEl.innerHTML = rowsHtml;

        portraitJobs.forEach(job => {
            const cv = document.getElementById(job.cvId);
            if (cv) renderMiniPortrait(cv, job.charId, true);
        });

        if (typeof sfx !== 'undefined' && sfx) {
            try { sfx.init(); sfx.superFlash(); } catch (_) {}
        }
        modal.classList.remove('hidden');
    }

    function closeRewardModal(silent) {
        const modal = document.getElementById('scenario-reward-modal');
        if (modal) modal.classList.add('hidden');
        const cb = activeRun.onRewardModalClose;
        activeRun.onRewardModalClose = null;
        if (!silent && typeof cb === 'function') cb();
    }

    function refreshScenarioModal() {
        const modal = document.getElementById('scenario-modal');
        if (modal && !modal.classList.contains('hidden')) {
            renderScenarioModalContent();
        }
    }

    function openScenarioModal(focusScenarioId) {
        if (typeof sfx !== 'undefined' && sfx) {
            try { sfx.init(); sfx.whoosh(); } catch (_) {}
        }
        activeRun.modalSelectedScenarioId = (typeof focusScenarioId === 'string' && getScenarioById(focusScenarioId)) ? focusScenarioId : null;
        closeScenarioUnlockModal();
        renderScenarioModalContent();
        const body = document.getElementById('scenario-modal-body');
        if (body) body.scrollTop = 0;
        const modal = document.getElementById('scenario-modal');
        if (modal) modal.classList.remove('hidden');
    }

    function closeScenarioModal() {
        const modal = document.getElementById('scenario-modal');
        if (modal) modal.classList.add('hidden');
    }

    // ノベル風会話ダイアログ（試合前／試合後）
    function renderCurrentDialogueStep() {
        const overlay = document.getElementById('scenario-dialogue-overlay');
        if (!overlay) return;
        const lines = activeRun.dialogueLines || [];
        const line = lines[activeRun.dialogueCursor];
        if (!line) {
            finishDialogue();
            return;
        }
        const scen = getScenarioById(activeRun.scenarioId);
        const ep = scen && scen.episodes[activeRun.episodeIdx];

        const epTagEl = document.getElementById('scen-dlg-ep-tag');
        const progEl = document.getElementById('scen-dlg-progress');
        const speakerEl = document.getElementById('scen-dlg-speaker');
        const textEl = document.getElementById('scen-dlg-text');
        const nextBtn = document.getElementById('scen-dlg-next-btn');

        const leftWrap = document.getElementById('scen-dlg-left-wrap');
        const rightWrap = document.getElementById('scen-dlg-right-wrap');
        const leftCv = document.getElementById('scen-dlg-left-cv');
        const rightCv = document.getElementById('scen-dlg-right-cv');
        const leftName = document.getElementById('scen-dlg-left-name');
        const rightName = document.getElementById('scen-dlg-right-name');

        if (epTagEl && ep) {
            const phaseLabel = activeRun.dialogueMode === 'post' ? '決着後' : '開戦前';
            epTagEl.textContent = `📜 ${ep.num === scen.episodes.length ? 'FINAL' : `第${ep.num}話`}『${ep.title}』・${phaseLabel}`;
        }
        if (progEl) progEl.textContent = `${activeRun.dialogueCursor + 1} / ${lines.length}`;
        if (speakerEl) speakerEl.textContent = getCharName(line.charId);
        if (textEl) textEl.textContent = line.text;

        const isLast = activeRun.dialogueCursor >= lines.length - 1;
        if (nextBtn) {
            nextBtn.textContent = isLast
                ? (activeRun.dialogueMode === 'pre' ? '⚔️ バトル開始!! ▶' : '✨ 次へ進む ▶')
                : '次へ ▶';
        }

        if (ep) {
            const leftChar = (line.side === 'left' && line.charId) ? line.charId : ep.playerId;
            const rightChar = (line.side === 'right' && line.charId) ? line.charId : ep.opponentId;
            if (leftCv) renderMiniPortrait(leftCv, leftChar, true);
            if (rightCv) renderMiniPortrait(rightCv, rightChar, true);
            if (leftName) leftName.textContent = getCharName(leftChar);
            if (rightName) rightName.textContent = getCharName(rightChar);
        }

        if (leftWrap && rightWrap) {
            const leftActive = line.side === 'left';
            leftWrap.style.opacity = leftActive ? '1' : '0.42';
            leftWrap.style.transform = leftActive ? 'scale(1.06)' : 'scale(0.94)';
            rightWrap.style.opacity = leftActive ? '0.42' : '1';
            rightWrap.style.transform = leftActive ? 'scale(0.94)' : 'scale(1.06)';
        }
    }

    function openDialogue(mode, lines, onDone) {
        activeRun.dialogueMode = mode;
        activeRun.dialogueLines = Array.isArray(lines) ? lines : [];
        activeRun.dialogueCursor = 0;
        activeRun.onDialogueFinish = typeof onDone === 'function' ? onDone : null;

        const overlay = document.getElementById('scenario-dialogue-overlay');
        if (!overlay || activeRun.dialogueLines.length === 0) {
            finishDialogue();
            return;
        }
        overlay.classList.remove('hidden');
        renderCurrentDialogueStep();
    }

    function advanceDialogue() {
        if (typeof sfx !== 'undefined' && sfx) {
            try { sfx.init(); sfx.block(); } catch (_) {}
        }
        activeRun.dialogueCursor++;
        if (activeRun.dialogueCursor >= (activeRun.dialogueLines || []).length) {
            finishDialogue();
        } else {
            renderCurrentDialogueStep();
        }
    }

    function skipDialogue() {
        if (typeof sfx !== 'undefined' && sfx) {
            try { sfx.init(); sfx.whoosh(); } catch (_) {}
        }
        finishDialogue();
    }

    function hideDialogueOverlay() {
        const overlay = document.getElementById('scenario-dialogue-overlay');
        if (overlay) overlay.classList.add('hidden');
        activeRun.dialogueMode = null;
    }

    function finishDialogue() {
        const cb = activeRun.onDialogueFinish;
        activeRun.onDialogueFinish = null;
        hideDialogueOverlay();
        if (cb) cb();
    }

    // エピソード開始（開戦前会話 → バトル起動）
    function startEpisode(scenId, epIdx, skipPreDialogue) {
        const scen = getScenarioById(scenId);
        if (!scen) return;
        const ep = scen.episodes[epIdx];
        if (!ep) return;

        activeRun.scenarioId = scenId;
        activeRun.episodeIdx = epIdx;

        closeScenarioModal();
        closeScenarioUnlockModal();
        if (typeof hideMatchResultOverlay === 'function') hideMatchResultOverlay();

        const launchBattle = () => {
            gameMode = 'scenario';
            selectedP1Id = ep.playerId;
            selectedP2Id = ep.opponentId;
            if (typeof launchMatchCore === 'function') {
                launchMatchCore();
            }
        };

        if (skipPreDialogue) {
            launchBattle();
        } else {
            openDialogue('pre', ep.preDialogue, launchBattle);
        }
    }

    function getActiveEpisode() {
        const scen = getScenarioById(activeRun.scenarioId);
        if (!scen) return null;
        return scen.episodes[activeRun.episodeIdx] || null;
    }

    function getActiveScenario() {
        return getScenarioById(activeRun.scenarioId);
    }

    // シナリオ戦闘終了フック（main.js の handleRoundEnd から呼ばれる）
    function onMatchEnd(p1Won) {
        const scen = getActiveScenario();
        const ep = getActiveEpisode();
        if (!scen || !ep) return false;

        if (p1Won) {
            const p = getProgress();
            const isFinal = activeRun.episodeIdx >= scen.episodes.length - 1;
            const prevCleared = Number(p.clearedStages[scen.id] || 0);
            const nextCleared = Math.max(prevCleared, activeRun.episodeIdx + 1);
            p.clearedStages[scen.id] = nextCleared;

            let newlyUnlockedBoss = false;
            let newlyUnlockedEpChar = false;
            let firstComplete = false;
            let bp = ep.bpReward || 240;
            if (ep.rewardCharId) {
                newlyUnlockedEpChar = !isCharOwned(ep.rewardCharId);
                if (typeof challengeUnlocked !== 'undefined') challengeUnlocked[ep.rewardCharId] = true;
                if (typeof vsUnlocked !== 'undefined') vsUnlocked[ep.rewardCharId] = true;
            }
            if (isFinal) {
                firstComplete = !p.completed[scen.id];
                p.completed[scen.id] = true;
                if (scen.rewardCharId) {
                    newlyUnlockedBoss = !isCharOwned(scen.rewardCharId);
                    if (typeof challengeUnlocked !== 'undefined') challengeUnlocked[scen.rewardCharId] = true;
                    if (typeof vsUnlocked !== 'undefined') vsUnlocked[scen.rewardCharId] = true;
                }
                if (firstComplete && scen.rewardTitle && typeof currentPlayerTitle !== 'undefined') {
                    currentPlayerTitle = scen.rewardTitle;
                }
                bp = firstComplete ? (scen.rewardBp || 1500) : 500;
            }

            if (typeof awardBP === 'function') {
                awardBP(bp, isFinal ? 'SCENARIO FINAL CLEAR' : `SCENARIO EP.${ep.num} CLEAR`);
            }
            if (typeof checkTrophies === 'function') checkTrophies();
            if (typeof updateTitleUnlockStatus === 'function') updateTitleUnlockStatus();
            if (typeof saveGameProgress === 'function') saveGameProgress();
            refreshHomeScenarioButton();

            const bossName = getCharName(scen.rewardCharId);
            const epRewardName = ep.rewardCharId ? getCharName(ep.rewardCharId) : '';
            const scenIcon = scen.icon || '🏆';
            const bossRole = scen.rewardCharTitle || 'ボスキャラ';
            const extraClearLine = (isFinal && firstComplete && scen.rewardExtraLabel) ? `\n${scen.rewardExtraLabel}!!` : '';
            bannerMessage = isFinal
                ? (newlyUnlockedBoss
                    ? `${scenIcon} シナリオ『${scen.title}』完全制覇!! (+${bp}BP)\n🔓『${bossName}』プレイアブル解放!!${extraClearLine}`
                    : `${scenIcon} シナリオ『${scen.title}』制覇!! (+${bp}BP)${extraClearLine}`)
                : (newlyUnlockedEpChar
                    ? `📜 第${ep.num}話『${ep.title}』クリア!! (+${bp}BP)\n🔓『${epRewardName}』プレイアブル解放!!`
                    : `📜 第${ep.num}話『${ep.title}』クリア!! (+${bp}BP)`);
            bannerTimer = 210;

            setTimeout(() => {
                if (typeof gameState !== 'undefined' && gameState !== 'ko') return;
                openDialogue('post', ep.postDialogue, () => {
                    const nextEp = !isFinal ? scen.episodes[activeRun.episodeIdx + 1] : null;
                    const nextEpLabel = nextEp ? `${nextEp.num === scen.episodes.length ? '最終話' : `第${nextEp.num}話`}『${nextEp.title}』` : '';
                    const openResultOverlay = () => {
                        if (typeof showMatchResultOverlay === 'function') {
                            showMatchResultOverlay({
                                kicker: isFinal ? 'SCENARIO ALL CLEAR!!' : `SCENARIO EP.${ep.num} CLEAR`,
                                kickerTone: 'amber',
                                title: isFinal
                                    ? `${scenIcon}『${scen.title}』完全制覇!!`
                                    : `📜 第${ep.num}話『${ep.title}』クリア!!`,
                                sub: isFinal
                                    ? (newlyUnlockedBoss || (firstComplete && scen.rewardExtraLabel)
                                        ? `${newlyUnlockedBoss ? `🔓 ${bossRole}『${bossName}』プレイアブル解放！／` : ''}称号『${scen.rewardTitle}』＆ +${bp} BP獲得！${scen.rewardExtraLabel ? `\n${scen.rewardExtraLabel}！` : ''}`
                                        : `🏆 最終話クリア！ (+${bp} BP獲得！)`)
                                    : (newlyUnlockedEpChar
                                        ? `🔓 新キャラ『${epRewardName}』プレイアブル解放！＆ 次の物語が解放されました！ (+${bp} BP獲得！)`
                                        : `✨ 次の物語が解放されました！ (+${bp} BP獲得！)`),
                                scenarioNextEpIdx: nextEp ? (activeRun.episodeIdx + 1) : null,
                                scenarioNextTitle: nextEpLabel,
                                rematchType: 'scenario',
                                rematchLabel: `🔁 第${ep.num}話をもう1戦`,
                                hideSelectToScenario: true,
                                victoryQuote: (typeof getVictoryQuote === 'function') ? getVictoryQuote(ep.playerId, ep.opponentId) : ''
                            });
                        }
                    };
                    showScenarioRewardModal({
                        isFinal,
                        isFirstComplete: firstComplete,
                        epNum: ep.num,
                        title: isFinal ? `${scenIcon}『${scen.title}』完全制覇!!` : `${scenIcon} 第${ep.num}話『${ep.title}』クリア！`,
                        subtitle: isFinal ? 'シナリオ全話クリアの豪華報酬を獲得しました！' : 'エピソードクリア報酬を獲得しました！',
                        charRewardId: isFinal ? scen.rewardCharId : (ep.rewardCharId || null),
                        charRewardRole: isFinal ? (scen.rewardCharTitle || 'シナリオボス') : 'シナリオ限定キャラ',
                        charNewlyUnlocked: isFinal ? newlyUnlockedBoss : newlyUnlockedEpChar,
                        bp,
                        titleReward: isFinal ? (scen.rewardTitle || '') : '',
                        extraRewardLabel: isFinal ? (scen.rewardExtraLabel || '') : '',
                        nextEpTitle: nextEpLabel
                    }, openResultOverlay);
                });
            }, 1350);
        } else {
            if (typeof awardBP === 'function') awardBP(45, 'SCENARIO FIGHT BONUS');
            bannerMessage = `💀 第${ep.num}話 敗北… 道場で強化して再挑戦しよう！`;
            bannerTimer = 180;
            if (typeof scheduleMatchResultOverlay === 'function') {
                scheduleMatchResultOverlay({
                    kicker: `SCENARIO EP.${ep.num} DEFEAT`,
                    kickerTone: 'rose',
                    title: `💀 第${ep.num}話『${ep.title}』敗北…`,
                    sub: '💪 道場で操作キャラを強化して再挑戦するか、即リマッチできます！',
                    showDojo: true,
                    rematchType: 'scenario',
                    rematchLabel: `🔁 第${ep.num}話に再挑戦`,
                    hideSelectToScenario: true,
                    victoryQuote: (typeof getVictoryQuote === 'function') ? getVictoryQuote(ep.opponentId, ep.playerId) : ''
                }, 1500);
            }
        }
        return true;
    }

    function nextEpisodeFromOverlay() {
        const scen = getActiveScenario();
        if (!scen) return;
        const nextIdx = activeRun.episodeIdx + 1;
        if (nextIdx < scen.episodes.length) {
            startEpisode(scen.id, nextIdx, false);
        }
    }

    function rematchCurrentEpisode() {
        const scen = getActiveScenario();
        if (!scen) return;
        startEpisode(scen.id, activeRun.episodeIdx, true);
    }

    function returnToScenarioList() {
        const prevScenId = activeRun.scenarioId || null;
        if (typeof returnToTitle === 'function') returnToTitle();
        openScenarioModal(prevScenId);
    }

    root.BABScenario = {
        list: SCENARIO_LIST,
        getProgress,
        resetScenarioProgress,
        isScenarioUnlocked,
        isScenarioCompleted,
        getClearedEpisodeCount,
        getActiveEpisode,
        getActiveScenario,
        refreshHomeScenarioButton,
        checkScenarioUnlocks,
        openScenarioModal,
        closeScenarioModal,
        selectTheme,
        backToThemeList,
        showScenarioUnlockModal,
        closeScenarioUnlockModal,
        jumpToUnlockedScenario,
        showScenarioRewardModal,
        closeRewardModal,
        refreshScenarioModal,
        startEpisode,
        advanceDialogue,
        skipDialogue,
        hideDialogueOverlay,
        onMatchEnd,
        nextEpisodeFromOverlay,
        rematchCurrentEpisode,
        returnToScenarioList
    };
})(typeof window !== 'undefined' ? window : globalThis);
