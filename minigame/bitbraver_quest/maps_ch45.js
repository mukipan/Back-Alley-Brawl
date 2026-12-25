// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 第4章＆第5章 マップ・カットシーン・仲間会話 (maps_ch45.js)
// 第4章：白銀の雪原・雪山の隠れ里フロスト（宿/鍋処/店/教会/村長の家）・凍てつく古城（1F/2F）
//       ➔ 方向音痴の黒魔導士ミラとの衝撃の再会・ガルドとの涙の和解・氷雪の魔女フリージア決戦！
// 第5章：古代遺跡の谷・星見の観測キャンプ（宿/食堂/店/礼拝所）・眠れる星屑の塔（1F/2F/最上階）
//       ➔ 古代ゴーレム・ゴロスケ覚醒＆加入（全6人勢揃い！）・300年前の魔王ヴァルゴスの真実！
// ============================================================================
(function () {
    'use strict';

    function buildMiraRescueDialog() {
        return [
            { sp: 'mira', name: 'ミラ', text: 'くっ……氷狼とイエティに囲まれた!? 魔力が尽きかけているのに……っ!!' },
            // ★カットシーン：ガルドが凄まじい勢いでミラの前に飛び出し、身を挺して魔物から庇う!!
            { action: 'cutscene', steps: [
                { type: 'spawn_actor', id: 'cs_gald_shield', sprite: 'gald', x: 13, y: 18, dir: 'up' },
                { type: 'move', id: 'cs_gald_shield', path: [[13, 17], [13, 16], [13, 15], [13, 13]], dash: true, speed: 0.42 },
                { type: 'shake', frames: 12, mag: 6, sfx: 'guardBlock' },
                { type: 'emote', id: 'npc_mira_cornered', text: '❗', frames: 28, wait: 16 }
            ] },
            { sp: 'gald', name: 'ガルド', text: '下がってろ、ミラ!! 俺がこいつらを引き受ける!!' },
            { sp: 'mira', name: 'ミラ', text: 'ガルド……!? どうして私を庇うのよ！ 5年前、兄さんを置いて逃げたくせに!!' },
            { sp: 'gald', name: 'ガルド', text: '……お前の兄貴・カインはな、最期に俺の胸ぐらを掴んでこう言ったんだよ。『頼むガルド、お前だけは生きて帰って、妹のミラを守ってやってくれ』とな……!!' },
            { sp: 'mira', name: 'ミラ', text: '……えっ……兄さんが……そんな……っ' },
            { sp: 'braver', name: 'ブレイバー', text: '話の続きはこいつらをぶっ飛ばしてからだ!! 行くぜガルドさん、ミラ!! 俺たちも全力で加勢する!!' },
            { sp: 'mira', name: 'ミラ', text: '……わかったわ！ 兄さんの仇・魔王軍への怒り、私の紅蓮の黒魔法で焼き尽くしてあげる!!' },
            { action: 'mira_rescue_battle', enemies: ['icewolf', 'yeti'], afterWin: [
                { sp: 'mira', name: 'ミラ', text: '……ガルド。5年間ずっと、あなたを憎んでいて……ごめんなさい。兄さんの想いを背負って、一人で耐えてくれてたのね……' },
                { sp: 'gald', name: 'ガルド', text: '馬鹿野郎、謝るな。お前が無事に立派な魔導士になっただけで、カインも喜んでるさ。……さあ、涙を拭け。' },
                { sp: 'ceres', name: 'セレス', text: '（……よかったわね、ガルドさん、ミラさん……♪）' },
                { sp: 'pippin', name: 'ピピン', text: 'よっしゃ！ しんみりタイム終了だ！ ミラの姉ちゃん、あんたの炎魔法があれば氷の魔女フリージアも一発だぜ!!' },
                { sp: 'mira', name: 'ミラ', text: 'ええ、私もあなたたちと一緒に行くわ！ ただし、道案内だけは他の人に任せること……いいね？' },
                { sp: 'braver', name: 'ブレイバー', text: 'あはは、そこは任せろ!! ようこそ俺たちのパーティへ、ミラ!!' },
                { sp: null, name: 'システム', text: '🎉 黒魔導士【ミラ】が仲間になった!!（※5人以上になったため、メニューの「ステータス」から前衛4人・馬車の入れ替えができます！）' },
                { action: 'join_mira' }
            ] }
        ];
    }

    function buildGorosukeAwakenDialog() {
        return [
            { sp: 'braver', name: 'ブレイバー', text: 'おっ、この苔むした石像……手の上に小さな黄色い花を乗せてるぞ？ なんだか温かい気がするな。' },
            { action: 'cutscene', steps: [
                { type: 'shake', frames: 16, mag: 6, sfx: 'potPush' },
                { type: 'emote', id: 'npc_gorosuke_wake', text: '❗', frames: 30, sfx: 'magic', wait: 18 }
            ] },
            { sp: 'gorosuke', name: '謎の石巨人', text: 'ゴゴゴ……ムニャ……オハヨウゴザイマスゴロ！ 300年ブリノ目覚メゴロ！ ……アレ？ キミノ胸ニ【星屑ノアザ】ガアルゴロ!!' },
            { sp: 'ceres', name: 'セレス', text: 'わぁっ、石像がしゃべったわ!! しかもお花を大事そうに持ってて可愛い〜♪' },
            { sp: 'gorosuke', name: 'ゴロスケ', text: 'ワシハ古代ゴーレム『ゴロスケ』ゴロ！ 星屑ノ勇者サマヲ案内スルタメニ、ココデズットお花ヲ育テテ待ッテタゴロ！' },
            // ★カットシーン：ガーゴイルとインプが飛び降りてきて花壇を襲おうとする！
            { action: 'cutscene', steps: [
                { type: 'spawn_actor', id: 'cs_garg', sprite: 'mon_gargoyle', x: 10, y: 11, dir: 'up', sfx: 'encounter' },
                { type: 'spawn_actor', id: 'cs_imp',  sprite: 'mon_imp',      x: 14, y: 11, dir: 'up' },
                { type: 'shake', frames: 12, mag: 7 },
                { type: 'emote', id: 'npc_gorosuke_wake', text: '💢', frames: 28, wait: 16 }
            ] },
            { sp: null, name: '魔物たち', text: 'キシャアァ!! 古代兵器め、花ごと叩き壊してやる!!' },
            { sp: 'gorosuke', name: 'ゴロスケ', text: 'ダメゴロ!! ワシガ300年育テタお花ヲ踏ムナゴロォォ!! 勇者サマ、一緒ニヤッツケルゴロ!!' },
            { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 花壇は俺たちが守るぜ、ゴロスケ!!' },
            { action: 'gorosuke_wake_battle', enemies: ['gargoyle', 'imp'], afterWin: [
                { sp: 'gorosuke', name: 'ゴロスケ', text: 'お花、無事ダッタゴロ!! 勇者サマタチ、優シクテ強イゴロ！ ワシモ一緒ニ旅ニ連レテ行ッテホシイゴロ!!' },
                { sp: 'pippin', name: 'ピピン', text: 'すげえ怪力だったぜゴロスケ!! 頼もしすぎる助っ人だな!!' },
                { sp: 'mira', name: 'ミラ', text: '300年前の生き証人……この塔の最上階に、魔王ヴァルゴスの真実が眠っているのね。行きましょう！' },
                { sp: null, name: 'システム', text: '🎉 古代ゴーレム【ゴロスケ】が仲間になり、全6人のパーティが勢揃いした!!' },
                { action: 'join_gorosuke' }
            ] }
        ];
    }

    const MAPS = {
        // =====================================================================
        // 【第4章】1. 白銀の雪原（帆船桟橋 ⇄ 雪山の隠れ里フロスト ⇄ 凍てつく古城）
        // =====================================================================
        field_ch4: {
            id: 'field_ch4',
            name: '白銀の雪原（フロスト地方）',
            bgm: 'snow',
            encounter: 'field_ch4',
            encounterRate: 0.048, minEncounterSteps: 13,
            snowy: true,
            grid: [
                '^^^^^^^^^^^^^^^^,,^^^^^^^^^^^^^',
                '^^..XXX...###...,,.###....###^^',
                '^...XDX....##..##...##....##..^',
                '^...,,,....#..,,,,...#...##...^',
                '^..,,,,.......,,,,.......#....^',
                '^..,,,,..###..,,,,..##........^',
                '^...,,,,,,,..WWWW..,,,,.......^',
                '^....,,,,,,..WDW...,,,,..##...^',
                '^^....#......,,,,..,,,,..##..^^',
                '^^^..##......,,,,..,,,...#..^^^',
                '^^^^~~~......,,,,.....~~~..^^^^',
                '~~~~~~~....,,P,,,....~~~~~~~~~~',
                '~~~~~~~~~~~QQQQQ~~~~~~~~~~~~~~~',
                '~~~~~~~~~~~QQQQZ~~~~~~~~~~~~~~~',
                '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~'
            ],
            warps: [
                { x: 14, y: 7, to: 'frost_village',   tx: 15, ty: 19, dir: 'up' },
                { x: 5,  y: 2, to: 'frost_castle_1f', tx: 13, ty: 19, dir: 'up' },
                { x: 16, y: 0, to: 'field_ch4_north', tx: 14, ty: 17, dir: 'up' },
                { x: 17, y: 0, to: 'field_ch4_north', tx: 15, ty: 17, dir: 'up' }
            ],
            signs: [
                { x: 13, y: 11, text: '【道標】中央：雪山の隠れ里フロスト ／ 北西の雪峰：凍てつく古城 ／ 最北の雪道：極北の永久凍土（奥地に危険氷宮あり！） ／ 南の桟橋：スターライト号' }
            ],
            chests: [
                { id: 'f4_c1', x: 25, y: 5, item: 'hi_herb', msg: '雪に埋もれた宝箱から【上やくそう】を見つけた！' },
                { id: 'f4_c2', x: 20, y: 3, gold: 210,       msg: '凍った宝箱から【210G】を見つけた！' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_frost_captain', name: '船長バルト', x: 14, y: 13, sprite: 'captain', dir: 'up', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '船長バルト', text: s.flags.vargos_defeated ? 'おおブレイバー！ 魔王を倒したあとの雪山はオーロラが綺麗だな！ 別の大陸へ出航するか？' : 'ブルブルッ、さすがに北の雪山は冷えるな！ 別の大陸へ出航するか、ブレイバー？' },
                            { action: 'open_ship_menu', fromPort: 'frost' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第4章】2. 雪山の隠れ里フロスト（31×21：★ミラ方向音痴＆ガルド衝撃再会カットシーン!!）
        // =====================================================================
        frost_village: {
            id: 'frost_village',
            name: '雪山の隠れ里フロスト',
            bgm: 'snow',
            encounter: null,
            warpable: true,
            snowy: true,
            buildingLabels: [
                { x: 5.5,  y: 2.4,  text: '🌙 白銀の炉端宿' },
                { x: 25.5, y: 2.4,  text: '🍲 鍋処ユキダルマ' },
                { x: 5.5,  y: 11.4, text: '⚔ 雪里の武具道具店' },
                { x: 25.5, y: 11.4, text: '⛪ 雪花の礼拝堂' },
                { x: 15.5, y: 2.4,  text: '🏠 村長の家' }
            ],
            grid: [
                '###############################',
                '##...........................##',
                '##..RRRR.....RRRR......RRRR..##',
                '##..WWWW.....WWWW......WWWW..##',
                '##..WWWD.....WWWD......DWWW..##',
                '##...P.,,,,,,,P.,,,,,,,,P....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,..~~~~~..,,,,,....##',
                '##....,,,,,..~~~~~..,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##..RRRR.,,,,,,,,,,,,,.RRRR..##',
                '##..WWWW.,,,,,,,,,,,,,.WWWW..##',
                '##..WWWD.,,,,,,,,,,,,,.DWWW..##',
                '##...P.,,,,,,,,,,,,,,,,,.P...##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,..#...#..,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##############,,,##############'
            ],
            warps: [
                { x: 15, y: 20, to: 'field_ch4',         tx: 14, ty: 8, dir: 'down' },
                { x: 16, y: 20, to: 'field_ch4',         tx: 14, ty: 8, dir: 'down' },
                { x: 7,  y: 4,  to: 'frost_inn',         tx: 6,  ty: 8, dir: 'up' },
                { x: 16, y: 4,  to: 'frost_elder_house', tx: 5,  ty: 7, dir: 'up' },
                { x: 23, y: 4,  to: 'frost_eatery',      tx: 6,  ty: 8, dir: 'up' },
                { x: 7,  y: 13, to: 'frost_shop',        tx: 6,  ty: 8, dir: 'up' },
                { x: 23, y: 13, to: 'frost_church',      tx: 6,  ty: 8, dir: 'up' }
            ],
            onEnter(s) {
                if (!s.flags.mira_met_village && !s.flags.mira_joined) {
                    s.flags.mira_met_village = true;
                    window.DQ_ENGINE.addMemo('mira_chase', '【第4章】黒魔導士ミラは5年前に命を落とした騎士カインの妹だった！ 一人で北西の『凍てつく古城』へ向かってしまったミラを追いかけよう！');
                    return [
                        { sp: 'braver', name: 'ブレイバー', text: 'おおっ、雪化粧のきれいな里だな！ ……ん？ あそこで地図を逆さまに持ってる魔導士は……' },
                        // ★カットシーン①：黒魔導士ミラが真逆の南へ向かって自信満々に歩いてくる→激突→ガルドを見て硬直!!
                        { action: 'cutscene', steps: [
                            { type: 'spawn_actor', id: 'cs_mira', sprite: 'mira', x: 15, y: 14, dir: 'down' },
                            { type: 'move', id: 'cs_mira', path: [[15,15],[15,16],[15,17],[15,18]], speed: 0.18 },
                            { type: 'emote', id: 'cs_mira', text: '❓', frames: 26, sfx: 'blip', wait: 16 }
                        ] },
                        { sp: 'mira', name: '謎の黒魔導士', text: 'ふふん、凍てつく古城は北西……つまり真っ直ぐこっちね！（※完全に南の出口を指している） ……あら、ちょっと邪魔よ。' },
                        { sp: 'pippin', name: 'ピピン', text: 'おいおいお姉さん、そっち南だぜ!? 地図が上下逆さまだよ!!' },
                        { sp: 'mira', name: 'ミラ', text: 'なっ……ち、違うわよ！ 方位磁針が雪山の磁場で狂ってるだけよ!! ……って、あんたの後ろにいる大男は……' },
                        { action: 'cutscene', steps: [
                            { type: 'emote', id: 'cs_mira', text: '❗', frames: 32, sfx: 'cancel', wait: 18 },
                            { type: 'shake', frames: 8, mag: 5 }
                        ] },
                        { sp: 'gald', name: 'ガルド', text: '……ミラ、なのか……？ カインの妹の、ミラか……!!' },
                        { sp: 'mira', name: 'ミラ', text: '……ガルド!! 5年前、魔王軍の襲撃で兄さんを見捨てて逃げた臆病者が、よくも私の前に現れたわね!!' },
                        { sp: 'ceres', name: 'セレス', text: 'えっ!? 待ってくださいミラさん、ガルドさんはそんな人じゃ……！' },
                        { sp: 'mira', name: 'ミラ', text: '黙って！ 凍てつく古城の魔女フリージアは私一人で倒すわ！ 顔も見たくない、ついてこないで!!' },
                        // ★カットシーン②：ミラが『💢』を出して猛ダッシュ（一瞬また南へ行きかけて慌ててUターンして北西へ駆け去る!!）
                        { action: 'cutscene', steps: [
                            { type: 'emote', id: 'cs_mira', text: '💢', frames: 24, wait: 10 },
                            { type: 'move', id: 'cs_mira', path: [[16,18],[16,19],[16,18],[16,17],[16,16],[16,15],[15,15],[13,15],[11,15],[9,15]], dash: true, speed: 0.36 },
                            { type: 'remove_actor', id: 'cs_mira' },
                            { type: 'wait', frames: 12 }
                        ] },
                        { sp: 'braver', name: 'ブレイバー', text: '……一瞬また南に行きかけてたな。なあガルドさん、5年前に何があったんだ？' },
                        { sp: 'gald', name: 'ガルド', text: '……俺の部下だったカインが、魔王軍の炎獄騎士イグニスに討たれたんだ。あいつは最期に「ミラを頼む」と俺に託して……だが俺は何も言えねえまま逃げたと思われてる。' },
                        { sp: 'braver', name: 'ブレイバー', text: 'だったら今度こそ助けに行こうぜ!! ミラ一人じゃ四天王の城は危ない！ 支度を整えたら北西の『凍てつく古城』へ追いかけよう!!' }
                    ];
                }
                return null;
            },
            signs: [
                { x: 5,  y: 5,  text: '【看板】『白銀の炉端宿』 — ぽかぽか暖炉で全回復！ 1泊 60G' },
                { x: 14, y: 5,  text: '【表札】『フロスト村長の家』' },
                { x: 24, y: 5,  text: '【看板】『あったか鍋処ユキダルマ』 — 名物カニすき鍋＆星雪ポトフ！' },
                { x: 5,  y: 14, text: '【看板】『雪里の武具道具店』 — ほのおのつるぎ・吹雪のマント入荷！' },
                { x: 25, y: 14, text: '【看板】『雪花の礼拝堂』 — セーブ・蘇生・治療' }
            ],
            pots: [
                { id: 'fr_p1', x: 10, y: 2,  kind: 'pot', gold: 80,            msg: '雪をかぶったツボから 80G を見つけた！' },
                { id: 'fr_p2', x: 28, y: 18, kind: 'barrel', item: 'hi_herb',  msg: '雪国の保存タルから『上やくそう』を見つけた！' }
            ],
            chests: [
                { id: 'fr_c1', x: 2, y: 18, medal: 1, msg: '雪だるまの裏から【小さなメダル】を発見した!!' }
            ],
            npcs: [
                {
                    id: 'npc_fr_man', name: '雪里のきこり', x: 11, y: 9, sprite: 'villager2', wander: true, wanderR: 3,
                    talk(s) {
                        if (s.flags.seraphina_clear) return [
                            { sp: null, name: '雪里のきこり', text: 'すげぇなあんたら!! 北峠の奥の『零度の蒼鏡宮』まで制覇しちまったのか!! ミラ姉ちゃんも胸を張って帰ってきたぜ！' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '雪里のきこり', text: 'ガハハ!! うちのミラ姉ちゃんが魔王を倒す大英雄になっちまったか!! ……ま、帰り道で迷子にならなかったのはブレイバーくんたちのおかげだな！' }
                        ];
                        return [
                            { sp: null, name: '雪里のきこり', text: '黒魔導士のミラ姉ちゃん、魔力はとんでもねえ天才なんだけどな、昨日も村の隣のパン屋に行くつもりが雪山の頂上まで登っちまったんだぜ！ガハハ！' }
                        ];
                    }
                },
                {
                    id: 'npc_fr_girl', name: '雪遊びの少女', x: 19, y: 10, sprite: 'kid', wander: true, wanderR: 3,
                    talk(s) {
                        return [
                            { sp: null, name: '雪遊びの少女', text: s.flags.seraphina_clear ? 'わぁ、北の空のオーロラが前よりもっと温かく光ってるよ!! 蒼鏡の天使さんも安心したのかな♪' : (s.flags.vargos_defeated ? '魔王をやっつけた英雄のお兄ちゃんたちだー!! 雪だるまもみんな笑ってるよ♪' : (s.flags.ch4_boss_clear ? 'わーい、猛吹雪がやんでオーロラが綺麗に見えるよ!! ありがとうお兄ちゃんたち！' : '北西の『凍てつく古城』の魔物は、炎の魔法（メラ系）や『ほのおのつるぎ』に弱いんだって！')) }
                        ];
                    }
                }
            ]
        },

        // 【第4章】フロスト宿屋＆隠し倉庫 / 鍋処 / 店 / 教会 / 村長の家
        frost_inn: {
            id: 'frost_inn', name: '白銀の炉端宿', bgm: 'snow', encounter: null,
            grid: [
                'WWWWWWWWWWWWW',
                'W_B___W_B___W',
                'W___T_W___K_W',
                'W_____W_____W',
                'WWWW__W__WWWW',
                'W___________W',
                'W__CCC______W',
                'W_________L_W',
                'W___________W',
                'WWWWWWEWWWWWW'
            ],
            warps: [{ x: 6, y: 9, to: 'frost_village', tx: 7, ty: 5, dir: 'down' }],
            furniture: [
                { x: 4, y: 2, kind: 'dresser', item: 'magic_water', id: 'frinn_dr', msg: 'タンスから【まほうのせいすい】を見つけた！' },
                { x: 10, y: 7, kind: 'fireplace', msg: 'パチパチ燃える暖炉の火！ 凍えた指先までぽかぽかだ〜！' }
            ],
            pots: [
                {
                    id: 'frinn_sec_pot', x: 1, y: 3, kind: 'push_pot', pushDir: 'right',
                    revealWarp: { x: 1, y: 3, to: 'frost_inn_cellar', tx: 4, ty: 4, dir: 'up' },
                    msg: 'グググッ！ ツボを押し退けると床下に【隠し階段】が現れた!!'
                }
            ],
            npcs: [{ id: 'npc_frinn_k', name: '炉端宿の女将', x: 4, y: 5, sprite: 'innkeeper', wander: false, service: { type: 'inn', price: 60, greeting: '寒かったでしょう！ ひと晩【60G】で暖炉のそばでぐっすり全回復できますよ♪' } }],
            chests: []
        },

        frost_inn_cellar: {
            id: 'frost_inn_cellar', name: '白銀の炉端宿・氷室倉庫', bgm: 'dungeon', encounter: null,
            grid: ['XXXXXXXXX','X:::::::X','X:::::::X','X:::::::X','X:::::::X','XXXXUXXXX'],
            warps: [{ x: 4, y: 5, to: 'frost_inn', tx: 1, ty: 2, dir: 'up' }],
            chests: [
                { id: 'frinnc_1', x: 2, y: 2, medal: 1, msg: '氷室の宝箱から【小さなメダル】を発見した!!' },
                { id: 'frinnc_2', x: 6, y: 2, item: 'ygg_leaf', msg: '氷漬けで保存されていた【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [{ id: 'frinnc_p', x: 4, y: 2, kind: 'barrel', gold: 130, msg: '酒樽のスキマから 130G を見つけた！' }],
            npcs: []
        },

        frost_eatery: {
            id: 'frost_eatery', name: 'あったか鍋処『ユキダルマ』', bgm: 'snow', encounter: null,
            grid: [
                'WWWWWWWWWWWWW',
                'W_L_________W',
                'W_____CCCCC_W',
                'W___________W',
                'W__H_____H__W',
                'W___________W',
                'W__H_____H__W',
                'W___________W',
                'W___________W',
                'WWWWWWEWWWWWW'
            ],
            warps: [{ x: 6, y: 9, to: 'frost_village', tx: 23, ty: 5, dir: 'down' }],
            furniture: [{ x: 2, y: 1, kind: 'fireplace', msg: '湯気もうもうのカニすき鍋が煮えている！ あったまりそうだ〜！' }],
            pots: [{ id: 'freat_b', x: 1, y: 2, kind: 'barrel', item: 'hi_herb', msg: 'タルから『上やくそう』を見つけた！' }],
            npcs: [
                { id: 'npc_fr_chef', name: '鍋処の大将', x: 8, y: 1, sprite: 'chef', wander: false, service: { type: 'eatery', menuId: 'frost', greeting: 'へいらっしゃい！ 吹雪に負けないアツアツ鍋、食ってきな！' } },
                {
                    id: 'npc_fr_drunk', name: '雪山の猟師', x: 4, y: 5, sprite: 'drunk', wander: true, wanderR: 1,
                    talk(s) {
                        if (s.flags.seraphina_clear) return [{ sp: null, name: '雪山の猟師', text: '北の『零度の蒼鏡宮』の戦神まで打ち破ったとはな……！ あんたらの武勇伝を肴に、今夜は極上のカニすき鍋で乾杯だぜ!!' }];
                        if (s.flags.vargos_defeated) return [{ sp: null, name: '雪山の猟師', text: 'フリージアも魔王も倒しちまったか、すげぇな！ ……そういや最近、白銀の雪原の北に新しい峠道が開いたんだが、奥の氷宮はとんでもねぇ冷気だぜ！' }];
                        if (s.flags.ch4_boss_clear) return [{ sp: null, name: '雪山の猟師', text: 'あの氷雪の魔女フリージアを見事に撃破したんだってな!! 吹雪も止んで狩りがしやすくなったぜ、ありがとな！' }];
                        return [{ sp: null, name: '雪山の猟師', text: '氷雪の魔女フリージアは全体吹雪『ブリザードノヴァ』がえぐいぜ！ 魔法耐性の盾やマント、それに『スクルト』が頼りになるぞ！' }];
                    }
                }
            ],
            chests: []
        },

        frost_shop: {
            id: 'frost_shop', name: '雪里の武具・道具店', bgm: 'snow', encounter: null,
            grid: [
                'WWWWWWWWWWWWW',
                'W_K___W___K_W',
                'W_____W_____W',
                'W_CCC_W_CCC_W',
                'W___________W',
                'W___________W',
                'W___________W',
                'W___________W',
                'W___________W',
                'WWWWWWEWWWWWW'
            ],
            warps: [{ x: 6, y: 9, to: 'frost_village', tx: 7, ty: 14, dir: 'down' }],
            pots: [], chests: [],
            npcs: [
                { id: 'npc_frsh_eq', name: '雪里の武具職人', x: 3, y: 2, sprite: 'dad', wander: false, service: { type: 'shop', title: '⚔️ フロスト武具店', greeting: '炎を宿した剣や耐寒マント、氷の城にピッタリだぜ！', items: ['w_flame_blade', 'w_frost_axe', 'w_ruby_staff', 'w_steel_dagger', 'a_fur_mantle', 'a_mage_robe', 'a_steel_mail', 's_magic'] } },
                { id: 'npc_frsh_it', name: '雪里の道具屋', x: 9, y: 2, sprite: 'woman', wander: false, service: { type: 'shop', title: '🧪 フロスト道具店', greeting: '凍え対策に回復薬をどうぞ♪', items: ['herb', 'hi_herb', 'antidote', 'magic_water', 'chimera_wing', 'ygg_leaf'] } },
                { id: 'npc_frmedal', name: 'メダル収集家', x: 10, y: 7, sprite: 'king', wander: false, service: { type: 'medal', greeting: 'ホッホッホ！ 雪山でも小さなメダルを集めておるぞ！' } }
            ]
        },

        frost_church: {
            id: 'frost_church', name: '雪花の礼拝堂', bgm: 'snow', encounter: null,
            grid: [
                'WWWWWWWWWWWWW',
                'W=====A=====W',
                'W===========W',
                'W==H=====H==W',
                'W===========W',
                'W==H=====H==W',
                'W===========W',
                'W==K=====K==W',
                'W===========W',
                'WWWWWWEWWWWWW'
            ],
            warps: [{ x: 6, y: 9, to: 'frost_village', tx: 23, ty: 14, dir: 'down' }],
            npcs: [{ id: 'npc_frch_pr', name: '雪花の司祭', x: 6, y: 2, sprite: 'priest', wander: false, service: { type: 'church', greeting: '白銀の星々の加護があらんことを。冒険の書へ記録しますか？' } }],
            chests: [], pots: []
        },

        frost_elder_house: {
            id: 'frost_elder_house', name: 'フロスト村長の家', bgm: 'snow', encounter: null,
            grid: [
                'WWWWWWWWWWW',
                'W_L___B_T_W',
                'W_________W',
                'W__H___K__W',
                'W_________W',
                'W_________W',
                'W_________W',
                'W_________W',
                'WWWWWEWWWWW'
            ],
            warps: [{ x: 5, y: 8, to: 'frost_village', tx: 16, ty: 5, dir: 'down' }],
            furniture: [
                { x: 8, y: 1, kind: 'dresser', item: 'hi_herb', id: 'freld_dr', msg: 'タンスから『上やくそう』を見つけた！' },
                { x: 7, y: 3, kind: 'bookshelf', msg: '【ミラの魔法ノート】「兄さんの分まで強くなる。でも最近、星見の塔に眠る古代ゴーレムの噂も気になるわね。」' }
            ],
            npcs: [
                {
                    id: 'npc_fr_elder', name: 'フロスト村長', x: 4, y: 4, sprite: 'snow_eld', wander: true, wanderR: 1,
                    talk(s) {
                        if (s.flags.seraphina_clear) return [
                            { sp: null, name: 'フロスト村長', text: 'おおっ……300年前、初代氷の賢者が遺した『零度の蒼鏡宮』の天使セラフィナまで解き放ってくれたか！ ミラも本当に立派な大魔導士になったのう、感謝してもしきれんわい！' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: 'フロスト村長', text: 'おおブレイバー殿、魔王ヴァルゴス討伐お見事じゃった!! この雪里にも穏やかな春が来たようじゃ……もっとも、北の雪原の奥に古い氷宮が姿を見せたとの噂もあるゆえ、興味があれば調べてみてくれい。' }
                        ];
                        if (s.flags.ch4_boss_clear) return [
                            { sp: null, name: 'フロスト村長', text: 'おおっ、フリージアを倒して【白銀の聖印】を取り戻してくれたか！ ミラもガルド殿と和解できたようで、ワシも嬉しいぞい！ 次は南東の『古代遺跡の谷』へ帆を張るがよい！' }
                        ];
                        return [
                            { sp: null, name: 'フロスト村長', text: 'ミラは本当は優しい娘なんじゃ。5年前の兄の死をずっと抱えておってな……頼む、北西の『凍てつく古城』へ向かったあの子を追ってやってくれ！' }
                        ];
                    }
                }
            ],
            chests: [], pots: []
        },

        // =====================================================================
        // 【第4章】3. 凍てつく古城 1F（★ガルド庇い＆ミラ和解加入カットシーン＋隠しツボ部屋！）
        // =====================================================================
        frost_castle_1f: {
            id: 'frost_castle_1f',
            name: '凍てつく古城 1F',
            bgm: 'dungeon',
            encounter: 'frost_castle_1f',
            encounterRate: 0.056, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::X:::::::X',
                'X:::::::X::::S::::X:::::::X',
                'X:::::::X:::::::::X:::::::X',
                'XXXX:XXXXXXXXGXXXXXXXXX:XXX',
                'XiiiiiiiiX:::::::XiiiiViiiX',
                'XiiiiiViiX:::::::XiiiiiiiiX',
                'XiiiiiViVX:::P:::XiiiiViiiX',
                'XiiiiiiiiX:::::::XiiiiiiiVX',
                'XiiViiiiiX:::::::XiiiiiVViX',
                'XiiiViiViX:::::::XiiiVViiiX',
                'X::::::::X:::::::X::::::::X',
                'XXX:::::XX:::::::XX:::::XXX',
                'X:::::::::::::::::::::::::X',
                'X::XXXX:::::::::::::XXXX::X',
                'X::X::X:::::::::::::X::X::X',
                'X:::::XX:::::::::::XX:::::X',
                'X::o::::X:::::::::X:::::::X',
                'X::XXX:::::::::::::::XXX::X',
                'X:::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXUXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 13, y: 20, to: 'field_ch4',       tx: 5,  ty: 3,  dir: 'down' },
                { x: 13, y: 2,  to: 'frost_castle_2f', tx: 12, ty: 15, dir: 'up' }
            ],
            // ★中央広間へ踏み込んだ瞬間（または左右から回り込もうとした瞬間）にミラ救出イベントを自動発生！
            onStep(s, px, py) {
                if (!s.flags.mira_joined && ((py <= 16 && px >= 8 && px <= 18) || py <= 13)) {
                    return buildMiraRescueDialog();
                }
                return null;
            },
            doors: [
                {
                    id: 'fc1_ice_gate', x: 13, y: 4,
                    reqFlag: 'fc1_crystals_solved',
                    lockedMsg: '分厚い氷の封印扉が道を塞いでいる……西と東の『滑る氷床』を攻略し、奥にある2つの氷結クリスタルを共鳴させれば砕けそうだ！',
                    openMsg: 'すでに氷の封印扉は砕かれている！'
                }
            ],
            crystals: [
                {
                    id: 'fc1_cry_west', x: 3, y: 2, name: '西の氷結クリスタル', color: '#38bdf8',
                    flagKey: 'fc1_crystals_solved', doorId: 'fc1_ice_gate',
                    msg: '💎 西の氷結クリスタルが共鳴し、冷気の封印が弱まった!!',
                    completeMsg: '❄️ 東西2つの氷結クリスタルが共鳴!! 中央北の氷の封印扉がパリーンと砕け散った!!'
                },
                {
                    id: 'fc1_cry_east', x: 23, y: 2, name: '東の氷結クリスタル', color: '#38bdf8',
                    flagKey: 'fc1_crystals_solved', doorId: 'fc1_ice_gate',
                    msg: '💎 東の氷結クリスタルが共鳴し、冷気の封印が弱まった!!',
                    completeMsg: '❄️ 東西2つの氷結クリスタルが共鳴!! 中央北の氷の封印扉がパリーンと砕け散った!!'
                }
            ],
            signs: [
                {
                    x: 13, y: 7, title: '氷城の案内板',
                    text: '【滑る氷床の試練】『青い氷床に乗ると甲冑像や壁に当たるまで滑り続ける。東西の氷床を抜けて2つの氷結クリスタルに触れよ！』'
                }
            ],
            chests: [
                { id: 'fc1_c1',    x: 11, y: 5,  item: 'magic_water',   msg: '中央回廊の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'fc1_sec1',  x: 1,  y: 1,  item: 'acc_frost_bro', msg: '北西の氷結室から【雪結晶のブローチ（守+10・魔+12・特殊14%軽減）】を発見した!!' },
                { id: 'fc1_sec2',  x: 6,  y: 1,  item: 'life_nut',      msg: '北西の氷結室で【いのちのきのみ（最大HP永久+12）】を発見した!!' },
                { id: 'fc1_sec3',  x: 25, y: 1,  item: 'ygg_leaf',      msg: '北東の氷結室から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fc1_sec4',  x: 20, y: 1,  medal: 1,              msg: '北東の氷結室で【小さなメダル】を発見した!!' },
                { id: 'fc1_south', x: 24, y: 17, gold: 220,             msg: '南東の小部屋から【220G】を見つけた！' }
            ],
            pots: [
                { id: 'fc1_p1', x: 1,  y: 19, kind: 'pot', item: 'hi_herb',     msg: '凍ったツボから【上やくそう】を見つけた！' },
                { id: 'fc1_p2', x: 25, y: 19, kind: 'pot', item: 'magic_water', msg: 'ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: [
                // ★ミラ救出イベント（ミラ＋囲む氷狼＆イエティ！拡張マップ新座標対応！）
                {
                    id: 'npc_mira_cornered', name: '黒魔導士ミラ', x: 13, y: 14, sprite: 'mira', dir: 'up', wander: false,
                    hideIfFlag: 'mira_joined',
                    talk(s) { return buildMiraRescueDialog(); }
                },
                {
                    id: 'npc_fc_wolf', name: '襲いかかるアイスウルフ', x: 12, y: 14, sprite: 'mon_icewolf', wander: false,
                    hideIfFlag: 'mira_joined',
                    talk(s) { return buildMiraRescueDialog(); }
                },
                {
                    id: 'npc_fc_yeti', name: '襲いかかるスノーイエティ', x: 14, y: 14, sprite: 'mon_yeti', wander: false,
                    hideIfFlag: 'mira_joined',
                    talk(s) { return buildMiraRescueDialog(); }
                }
            ]
        },

        // =====================================================================
        // 【第4章】4. 凍てつく古城 2F・氷晶の玉座（25×17拡張版：氷の高速回廊＋ボス『フリージア』！）
        // =====================================================================
        frost_castle_2f: {
            id: 'frost_castle_2f',
            name: '凍てつく古城 2F・氷晶の玉座',
            bgm: 'dungeon',
            encounter: 'frost_castle_2f',
            encounterRate: 0.058, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X::::::::::AAA::::::::::X',
                'X::::::X:::::::::X::::::X',
                'X::::::X:::::::::X::::::X',
                'X::V:::X:::::::::X:::V::X',
                'X::::::XX:::::::XX::::::X',
                'X:iiiiiiX:::::::Xiiiiii:X',
                'X:iiiiiiX::XXX::Xiiiiii:X',
                'X:iiViii:::::::::iiiVii:X',
                'X:iiiiiiX:::::::Xiiiiii:X',
                'X:::::::X:::o:::X:::::::X',
                'X::XXXXX:::::::::XXXXX::X',
                'X::X:::X:::::::::X:::X::X',
                'X::::::XXX:::::XXX::::::X',
                'X:::::::::::::::::::::::X',
                'X:::::::::::::::::::::::X',
                'XXXXXXXXXXXXUXXXXXXXXXXXX'
            ],
            warps: [{ x: 12, y: 16, to: 'frost_castle_1f', tx: 13, ty: 3, dir: 'down' }],
            onEnter(s) {
                if (!s.flags.mira_joined) {
                    return [
                        { sp: 'mira', name: 'ミラ', text: 'はぁ、はぁ……ちょっと待ってよブレイバー、ガルド!! 1階で魔物を蹴散らして追いついたわよ!!' },
                        { sp: 'gald', name: 'ガルド', text: 'おっ、無事だったかミラ！ カインとの約束通り、お前の背中は俺が守るぜ！ 行くぞ、2階の魔女フリージアをぶっ倒す!!' },
                        { sp: null, name: 'システム', text: '🎉 黒魔導士【ミラ】が仲間になった!!（※メニューの「ステータス」から前衛4人・馬車の入れ替えができます！）' },
                        { action: 'join_mira' }
                    ];
                }
                return null;
            },
            chests: [
                { id: 'fc2_c1',   x: 2,  y: 2,  item: 'ygg_leaf',   msg: '北西の氷の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fc2_c2',   x: 22, y: 2,  medal: 1,           msg: '北東の氷晶宝箱から【小さなメダル】を発見した!!' },
                { id: 'fc2_c_pw', x: 1,  y: 10, item: 'power_seed', msg: '西回廊の宝箱から【ちからのたね（攻撃永久+3）】を発見した!!' },
                { id: 'fc2_c_g',  x: 23, y: 10, gold: 300,          msg: '東回廊の宝箱から【300G】を手に入れた！' }
            ],
            pots: [{ id: 'fc2_p1', x: 1, y: 15, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }],
            npcs: [
                {
                    id: 'npc_boss_freesia', name: '氷雪の魔女フリージア', x: 12, y: 3, sprite: 'boss_freesia', wander: false,
                    hideIfFlag: 'ch4_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '氷雪の魔女フリージア', text: 'あらあら、可愛いお客様たちね……四天王『氷雪の魔女フリージア』の氷晶玉座へようこそ。全員まとめて美しい氷の彫刻にしてあげるわ！' },
                            { sp: 'mira', name: 'ミラ', text: '凍てつく永遠なんて真っ平よ！ 私の紅蓮の炎とみんなの絆で、その氷ごと溶かし尽くしてあげる!!' },
                            { sp: 'gald', name: 'ガルド', text: '背中なら俺が預かるぜ、ミラ!! 行くぞブレイバー!!' },
                            { action: 'boss_battle', enemyId: 'boss_freesia', onWinFlag: 'ch4_boss_clear', afterWin: [
                                { sp: null, name: '氷雪の魔女フリージア', text: 'きゃあっ……こ、こんなに熱い炎と絆……私の氷が溶けてゆく……!!（パリーン!!）' },
                                { sp: null, name: 'システム', text: '❄️ 伝説の鍵【白銀の聖印】を手に入れた!! 雪山フロストの猛吹雪が静まり、オーロラが輝き始めた!!' },
                                { sp: 'mira', name: 'ミラ', text: 'やったわ……兄さん、見ててくれたかしら。ありがとうみんな、ありがとうガルド！' },
                                { sp: 'braver', name: 'ブレイバー', text: 'これで聖印は4つ!! 次は船長に頼んで、南東の『古代遺跡の谷』を目指そうぜ!!' },
                                { action: 'complete_ch4' }
                            ] }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第5章】5. 古代遺跡の谷（帆船桟橋 ⇄ 星見の観測キャンプ ⇄ 眠れる星屑の塔）
        // =====================================================================
        field_ch5: {
            id: 'field_ch5',
            name: '古代遺跡の谷',
            bgm: 'ruins',
            encounter: 'field_ch5',
            encounterRate: 0.050, minEncounterSteps: 13,
            grid: [
                '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
                '~~~~~^^^^^^^#####^^^^^^^^^^^^^^',
                '~~~~~^^....###......XXX.....^^^',
                '~~~~~^.....##......XXDXX.....^^',
                '~~~~~^....,,,,......:::......^^',
                '~~~~~^...,,,,,,.....,,,......^^',
                '~~~QQQQ..,,,,,,....,,,,....,,,,',
                '~~~ZQQQ..,,,,WWWW..,,,,..#.,,,,',
                '~~~QQQQ..,,,,WDW...,,,,..##..^^',
                '~~~~~^...,,,,.,,,..,,,...##..^^',
                '~~~~~^....,,,,,,P,,,,,....#..^^',
                '~~~~~^^.....,,,,,,,,,........^^',
                '~~~~~^^^......#####.........^^^',
                '~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^',
                '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~'
            ],
            warps: [
                { x: 14, y: 8,  to: 'ruins_camp',        tx: 13, ty: 15, dir: 'up' },
                { x: 21, y: 3,  to: 'stardust_tower_1f', tx: 12, ty: 17, dir: 'up' },
                { x: 30, y: 6,  to: 'field_ch5_east',    tx: 1,  ty: 8,  dir: 'right' },
                { x: 30, y: 7,  to: 'field_ch5_east',    tx: 1,  ty: 9,  dir: 'right' }
            ],
            signs: [
                { x: 16, y: 10, text: '【道標】西の桟橋：スターライト号 ／ 中央：星見の観測キャンプ ／ 北東：眠れる星屑の塔 ／ 東の細道：星墜の古代断崖（奥地に超危険神殿あり！）' }
            ],
            chests: [
                { id: 'f5_c1', x: 9,  y: 2,  item: 'magic_water', msg: '苔むした宝箱から【まほうのせいすい】を見つけた！' },
                { id: 'f5_c2', x: 26, y: 11, gold: 280,           msg: '古代石柱の陰から【280G】を見つけた！' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_ruins_captain', name: '船長バルト', x: 5, y: 7, sprite: 'captain', dir: 'right', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '船長バルト', text: s.flags.vargos_defeated ? '平和になっても古代遺跡のロマンは尽きねぇな！ 別の港へ出航するか、ブレイバー？' : 'すげえ雰囲気の古代遺跡だな……！ 別の港へ出航するか、ブレイバー？' },
                            { action: 'open_ship_menu', fromPort: 'ruins' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第5章】6. 星見の観測キャンプ（宿・食堂・古代武具店・礼拝所）
        // =====================================================================
        ruins_camp: {
            id: 'ruins_camp',
            name: '星見の観測キャンプ',
            bgm: 'ruins',
            encounter: null,
            warpable: true,
            buildingLabels: [
                { x: 5.5,  y: 2.4,  text: '⛺ 観測隊宿舎' },
                { x: 21.5, y: 2.4,  text: '🍲 キャンプ食堂' },
                { x: 5.5,  y: 9.4,  text: '⚔ 古代武具・道具' },
                { x: 21.5, y: 9.4,  text: '⛪ 星屑の祠' }
            ],
            grid: [
                '###########################',
                '##.......................##',
                '##..RRRR...........RRRR..##',
                '##..WWWW....F.F....WWWW..##',
                '##..WWWD...........DWWW..##',
                '##...P.,,,,,,,,,,,,,P....##',
                '##....,,,,,,,,,,,,,,,....##',
                '##....,,,,,..O..,,,,,....##',
                '##....,,,,,,,,,,,,,,,....##',
                '##..RRRR.,,,,,,,,,.RRRR..##',
                '##..WWWW.,,,,,,,,,.WWWW..##',
                '##..WWWD.,,,,,,,,,.DWWW..##',
                '##...P.,,,,,,,,,,,,,.P...##',
                '##....,,,,,,,,,,,,,,,....##',
                '##....,,,,,,,,,,,,,,,....##',
                '##....,,,,,,,,,,,,,,,....##',
                '############,,,############'
            ],
            warps: [
                { x: 13, y: 16, to: 'field_ch5',    tx: 14, ty: 9, dir: 'down' },
                { x: 14, y: 16, to: 'field_ch5',    tx: 14, ty: 9, dir: 'down' },
                { x: 7,  y: 4,  to: 'ruins_inn',    tx: 6,  ty: 8, dir: 'up' },
                { x: 19, y: 4,  to: 'ruins_eatery', tx: 6,  ty: 8, dir: 'up' },
                { x: 7,  y: 11, to: 'ruins_shop',   tx: 6,  ty: 8, dir: 'up' },
                { x: 19, y: 11, to: 'ruins_church', tx: 6,  ty: 8, dir: 'up' }
            ],
            signs: [
                { x: 5,  y: 5,  text: '【看板】『観測隊宿舎』 — 1泊 75G でHP・MP全回復！' },
                { x: 20, y: 5,  text: '【看板】『キャンプ食堂』 — ワイルドステーキ＆星見の香草シチュー！' },
                { x: 5,  y: 12, text: '【看板】『古代武具・道具班』 — 星光の聖剣・アストラルメイル発掘販売！' },
                { x: 21, y: 12, text: '【看板】『星屑の祠』 — 冒険の記録・蘇生・治療' }
            ],
            pots: [{ id: 'rc_p1', x: 13, y: 2, kind: 'pot', gold: 110, msg: '発掘用のツボから 110G を見つけた！' }],
            chests: [{ id: 'rc_c1', x: 24, y: 14, medal: 1, msg: 'キャンプの資材裏から【小さなメダル】を発見した!!' }],
            npcs: [
                {
                    id: 'npc_ruins_chief', name: '調査隊長エレナ', x: 13, y: 6, sprite: 'scholar_f', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.chrono_clear) return [
                            { sp: null, name: '調査隊長エレナ', text: '信じられないわ……東の『虚空の星暦神殿』の創世神機クロノ＝エターナルまで打ち破り、ゴロスケさんの出生の真実を解き明かしたなんて!! 古代文明研究の歴史が塗り替わったわ!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '調査隊長エレナ', text: 'おめでとうブレイバーくん!! 300年前の先代勇者ヴァルゴスさんの魂を本当に救い出したのね！ ……そうそう、谷の東の山脈に新しい道が崩れて『虚空の星暦神殿』へ通じたみたい。危険だけど調査の価値は絶大よ！' }
                        ];
                        if (s.flags.ch5_boss_clear) return [
                            { sp: null, name: '調査隊長エレナ', text: '300年前の先代勇者ヴァルゴスの真実……そしてブレイバーくん、あなたがその星屑の光を継ぐ者だったなんて！ 最後の聖印を求めて火山地帯『バルカン』へ向かうのね、応援しているわ！' }
                        ];
                        return [
                            { sp: null, name: '調査隊長エレナ', text: 'ようこそ『星見の観測キャンプ』へ！ 北東の『眠れる星屑の塔』には300年前の記憶盤と、生きた古代ゴーレムが眠っていると言われているわ。ぜひ調査してみて！' }
                        ];
                    }
                },
                {
                    id: 'npc_ruins_asst', name: '助手ケン', x: 11, y: 13, sprite: 'villager', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.chrono_clear) return [
                            { sp: null, name: '助手ケン', text: 'うわぁぁ、東の『虚空の星暦神殿』まで完全攻略したんですか!? しかもゴロスケさんが伝説の試作1号機だったなんて、学会が大騒ぎになりますよ!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '助手ケン', text: '魔王討伐おめでとうございます!! 今は谷の東に開いた道の奥にある『虚空の星暦神殿』を遠くから観測してるんですが、魔力反応が桁違いすぎて近づけません……！' }
                        ];
                        if (s.flags.ch5_boss_clear) return [
                            { sp: null, name: '助手ケン', text: 'すごい!! あの難関の星紋ワープ迷宮も守護者アストラルも突破されたんですね!! さすが勇者ブレイバーさんです！' }
                        ];
                        return [
                            { sp: null, name: '助手ケン', text: '星屑の塔の2階は『星盤スイッチで蒼（表）と紅（裏）が反転するワープ迷宮』になってるんです！ しかも【4つの星結晶（蒼→翠→紅→紫）】を正しい順番で灯さないとリセットされる難関パズルですよ！' }
                        ];
                    }
                }
            ]
        },

        ruins_inn: {
            id: 'ruins_inn', name: '観測隊宿舎', bgm: 'ruins', encounter: null,
            grid: ['WWWWWWWWWWWWW','W_B___W_B___W','W___T_W___K_W','W_____W_____W','WWWW__W__WWWW','W___________W','W__CCC______W','W_________L_W','W___________W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'ruins_camp', tx: 7, ty: 5, dir: 'down' }],
            furniture: [{ x: 4, y: 2, kind: 'dresser', item: 'hi_herb', id: 'rinn_dr', msg: 'ロッカーから『上やくそう』を見つけた！' }],
            pots: [], chests: [],
            npcs: [{ id: 'npc_rinn_k', name: '宿舎管理人', x: 4, y: 5, sprite: 'innkeeper', wander: false, service: { type: 'inn', price: 75, greeting: '調査お疲れさま！ ひと晩【75G】でバッチリ全回復できますよ！' } }]
        },

        ruins_eatery: {
            id: 'ruins_eatery', name: 'キャンプ食堂', bgm: 'ruins', encounter: null,
            grid: ['WWWWWWWWWWWWW','W_L_________W','W_____CCCCC_W','W___________W','W__H_____H__W','W___________W','W__H_____H__W','W___________W','W___________W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'ruins_camp', tx: 19, ty: 5, dir: 'down' }],
            furniture: [{ x: 2, y: 1, kind: 'fireplace', msg: '調査隊名物のワイルドステーキがジュージュー焼けている！' }],
            pots: [{ id: 'reat_b', x: 1, y: 2, kind: 'barrel', item: 'magic_water', msg: 'タルから【まほうのせいすい】を見つけた！' }],
            npcs: [{ id: 'npc_r_chef', name: 'キャンプ料理長', x: 8, y: 1, sprite: 'chef', wander: false, service: { type: 'eatery', menuId: 'ruins', greeting: '腹が減っちゃ塔も登れないぜ！ 豪快に食っていけ！' } }],
            chests: []
        },

        ruins_shop: {
            id: 'ruins_shop', name: '古代武具・道具班', bgm: 'ruins', encounter: null,
            grid: ['WWWWWWWWWWWWW','W_K___W___K_W','W_____W_____W','W_CCC_W_CCC_W','W___________W','W___________W','W___________W','W___________W','W___________W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'ruins_camp', tx: 7, ty: 12, dir: 'down' }],
            pots: [], chests: [],
            npcs: [
                { id: 'npc_rsh_eq', name: '古代武具鑑定士', x: 3, y: 2, sprite: 'merchant', wander: false, service: { type: 'shop', title: '⚔️ 古代武具班', greeting: '星銀や星鉄の古代武具を特別価格で譲るぜ！', items: ['w_astral_sword', 'w_meteor_dag', 'w_astral_rod', 'w_titan_fist', 'a_star_plate', 'a_astral_robe', 's_star_shield'] } },
                { id: 'npc_rsh_it', name: '補給班スタッフ', x: 9, y: 2, sprite: 'scholar_f', wander: false, service: { type: 'shop', title: '🧪 補給班', greeting: '最上階の試練に備えて万全の補給を！', items: ['herb', 'hi_herb', 'antidote', 'magic_water', 'chimera_wing', 'ygg_leaf'] } },
                { id: 'npc_rmedal', name: 'メダル収集家', x: 10, y: 7, sprite: 'king', wander: false, service: { type: 'medal', greeting: 'ホッホッホ！ 12枚・14枚の新秘宝も用意しておるぞ！' } }
            ]
        },

        ruins_church: {
            id: 'ruins_church', name: '星屑の祠', bgm: 'ruins', encounter: null,
            grid: ['WWWWWWWWWWWWW','W=====A=====W','W===========W','W==H=====H==W','W===========W','W==H=====H==W','W===========W','W==K=====K==W','W===========W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'ruins_camp', tx: 19, ty: 12, dir: 'down' }],
            npcs: [{ id: 'npc_rch_pr', name: '祠の守り人', x: 6, y: 2, sprite: 'priest', wander: false, service: { type: 'church', greeting: '星屑の導きがあらんことを。冒険の記録を行いますか？' } }],
            chests: [], pots: []
        },

        // =====================================================================
        // 【第5章】7. 眠れる星屑の塔 1F（★ゴロスケ覚醒＆花壇防衛カットシーン!! 全6人勢揃い!!）
        // =====================================================================
        stardust_tower_1f: {
            id: 'stardust_tower_1f',
            name: '眠れる星屑の塔 1F',
            bgm: 'temple',
            encounter: 'tower_1f',
            encounterRate: 0.056, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::X:::::::::::X:::::X',
                'X:::::X::XX:::XX::X:::U:X',
                'X:::::X:::::::::::X:::::X',
                'X::X:::::XXXXXXX:::::X::X',
                'X::X::X:::::::::::X::X::X',
                'X:::::X::XX:::XX::X:::::X',
                'X:XXX:X:::::::::::X:XXX:X',
                'X:X:::X:::V:::V:::X:::X:X',
                'X:X::::::F:::::F::::::X:X',
                'X:::::X:::::::::::X:::::X',
                'X::X::X:::::::::::X::X::X',
                'X::X:::::XX:::XX:::::X::X',
                'X:::::X:::::::::::X:::::X',
                'X::o::X::XXXXXXX::X:::::X',
                'X::XXXX:::::::::::XXXX::X',
                'X:::::::::::::::::::::::X',
                'X:::::::::::::::::::::::X',
                'XXXXXXXXXXXXSXXXXXXXXXXXX'
            ],
            warps: [
                { x: 12, y: 18, to: 'field_ch5',         tx: 21, ty: 4,  dir: 'down' },
                { x: 22, y: 2,  to: 'stardust_tower_2f', tx: 13, ty: 19, dir: 'up' }
            ],
            // ★中央の花壇広場へ入った瞬間（または脇道から2F階段へ向かおうとした瞬間）に星屑のアザが共鳴しゴロスケが自動覚醒！
            onStep(s, px, py) {
                if (!s.flags.gorosuke_joined && ((py <= 12 && px >= 7 && px <= 17) || py <= 4)) {
                    return buildGorosukeAwakenDialog();
                }
                return null;
            },
            chests: [
                { id: 'tw1_c1',    x: 2,  y: 1,  item: 'hi_herb',     msg: '北西の宝箱から【上やくそう】を手に入れた！' },
                { id: 'tw1_c2',    x: 21, y: 8,  item: 'power_seed',  msg: '東回廊の古代箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'tw1_c_med', x: 3,  y: 8,  medal: 1,            msg: '西回廊の隅で【小さなメダル】を発見した!!' },
                { id: 'tw1_c_g',   x: 22, y: 14, gold: 320,           msg: '南東の宝箱から【320G】を見つけた！' }
            ],
            pots: [
                { id: 'tw1_p1', x: 1,  y: 17, kind: 'pot', item: 'magic_water', msg: 'ツボから【まほうのせいすい】を見つけた！' },
                { id: 'tw1_p2', x: 23, y: 17, kind: 'pot', item: 'hi_herb',     msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_gorosuke_wake', name: '苔むした古代石像', x: 12, y: 9, sprite: 'gorosuke', dir: 'down', wander: false,
                    hideIfFlag: 'gorosuke_joined',
                    talk(s) { return buildGorosukeAwakenDialog(); }
                }
            ]
        },

        // =====================================================================
        // 【第5章】8. 眠れる星屑の塔 2F・星紋ワープの迷宮（27×21拡張版：4色ワープ迷宮＋3星結晶！）
        // =====================================================================
        stardust_tower_2f: {
            id: 'stardust_tower_2f',
            name: '眠れる星屑の塔 2F・星紋ワープの迷宮',
            bgm: 'temple',
            encounter: 'tower_2f',
            encounterRate: 0.052, minEncounterSteps: 14,
            phaseFlag: 'tower2f_phase_red',
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::XX:::::::XX:::::::X',
                'X:::::::XX:::U:::XX:::::::X',
                'X:::::::XX:::::::XX:::::::X',
                'X::V:V::XXXXXGXXXXX::V:V::X',
                'X:::::::XX:::::::XX:::::::X',
                'X:::::::XX:::::::XX:::::::X',
                'XXXXXXXXXX:::::::XXXXXXXXXX',
                'X:::::::XX:::::::XX:::::::X',
                'X:::::::XX::V:V::XX:::::::X',
                'X:::::::XX:::::::XX:::::::X',
                'X:::::::XX:::::o:XX:::::::X',
                'X::V:V::XX:::::::XX::V:V::X',
                'X:::::::XX:::::::XX:::::::X',
                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'XXXXXXXX:::::::::::XXXXXXXX',
                'XXXXXXXX:::::P:::::XXXXXXXX',
                'XXXXXXXX:::::::::::XXXXXXXX',
                'XXXXXXXX:::::::::::XXXXXXXX',
                'XXXXXXXX:::::::::::XXXXXXXX',
                'XXXXXXXXXXXXXSXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 13, y: 20, to: 'stardust_tower_1f',  tx: 21, ty: 2,  dir: 'left' },
                { x: 13, y: 2,  to: 'stardust_tower_top', tx: 10, ty: 13, dir: 'up' }
            ],
            onEnter(s) {
                if (!s.flags.gorosuke_joined) {
                    return [
                        { sp: 'gorosuke', name: 'ゴロスケ', text: 'ゴゴゴ……待ッテタゴロ、星屑ノ勇者サマ!! 1階ノ花壇デ目覚メテ追イカケテ来タゴロ!!' },
                        { sp: 'gorosuke', name: 'ゴロスケ', text: 'ワシハ古代ゴーレム『ゴロスケ』ゴロ！ 300年前ノ真実ヲ案内スルタメ、一緒ニ最上階ヘ行クゴロ!!' },
                        { sp: null, name: 'システム', text: '🎉 古代ゴーレム【ゴロスケ】が仲間になり、全6人のパーティが勢揃いした!!' },
                        { action: 'join_gorosuke' }
                    ];
                }
                return null;
            },
            doors: [
                {
                    id: 'tower_rune_gate_v2', x: 13, y: 4,
                    reqFlag: 'tower_maze_v2_solved',
                    lockedMsg: '星屑の光の壁が最上階への道を塞いでいる……迷宮の4つの星結晶を【蒼➔翠➔紅➔紫】の順に全て共鳴させれば開きそうだ！',
                    openMsg: 'すでに星紋の封印は解かれている！'
                }
            ],
            levers: [
                {
                    id: 'tw2_phase_lever_b', x: 6, y: 11, name: '西の星盤スイッチ',
                    toggleFlag: 'tower2f_phase_red',
                    onMsg: '🔴 西の星盤を反転させた！ 迷宮の全ワープ床が【紅の星位（裏ルート）】へ切り替わった!!',
                    offMsg: '🔵 西の星盤を反転させた！ 迷宮の全ワープ床が【蒼の星位（表ルート）】へ戻った!!'
                },
                {
                    id: 'tw2_phase_lever_d', x: 6, y: 3, name: '北西の星盤スイッチ',
                    toggleFlag: 'tower2f_phase_red',
                    onMsg: '🔴 北西の星盤を反転させた！ 迷宮の全ワープ床が【紅の星位（裏ルート）】へ切り替わった!!',
                    offMsg: '🔵 北西の星盤を反転させた！ 迷宮の全ワープ床が【蒼の星位（表ルート）】へ戻った!!'
                }
            ],
            warpPads: [
                // Room A (南入口) — 着地先は全て各部屋の中央安全マス（ワープ床と重ならないので1歩踏み直し不要！）
                { id: 'wp_a_l', x: 10, y: 17, toX: 4,  toY: 11, label: '西の間（紅結晶・星盤）',   redToX: 22, redToY: 11, redLabel: '東の間（蒼結晶）',       phaseFlag: 'tower2f_phase_red', badge: 'Ⅰ' },
                { id: 'wp_a_r', x: 16, y: 17, toX: 22, toY: 11, label: '東の間（蒼結晶）',         redToX: 13, redToY: 11, redLabel: '中央聖域（最上階扉）',   phaseFlag: 'tower2f_phase_red', badge: 'Ⅱ' },

                // Room B (西の間)
                { id: 'wp_b_s', x: 4,  y: 13, toX: 13, toY: 18, label: '南入口（石碑の間）',       color: 'silver', badge: '戻' },
                { id: 'wp_b_n', x: 2,  y: 9,  toX: 13, toY: 18, label: '南入口（蒼では罠！）',     redToX: 4,  redToY: 5,  redLabel: '北西の間（翠結晶・星盤）', phaseFlag: 'tower2f_phase_red', badge: 'Ⅰ' },

                // Room C (東の間)
                { id: 'wp_c_s', x: 22, y: 13, toX: 13, toY: 18, label: '南入口（石碑の間）',       redToX: 4,  redToY: 11, redLabel: '西の間（紅結晶・星盤）', phaseFlag: 'tower2f_phase_red', badge: 'Ⅰ' },
                { id: 'wp_c_n', x: 24, y: 9,  toX: 4,  toY: 11, label: '西の間（紅結晶・星盤）',   redToX: 13, redToY: 18, redLabel: '南入口（紅では罠！）',   phaseFlag: 'tower2f_phase_red', badge: 'Ⅱ' },

                // Room D (北西の間)
                { id: 'wp_d_s', x: 2,  y: 5,  toX: 4,  toY: 11, label: '西の間（紅結晶・星盤）',   redToX: 22, redToY: 11, redLabel: '東の間（蒼結晶）',       phaseFlag: 'tower2f_phase_red', badge: 'Ⅰ' },
                { id: 'wp_d_e', x: 7,  y: 5,  toX: 22, toY: 5,  label: '北東の間（紫結晶）',       redToX: 13, redToY: 18, redLabel: '南入口（紅では罠！）',   phaseFlag: 'tower2f_phase_red', badge: 'Ⅱ' },

                // Room E (北東の間)
                { id: 'wp_e_s', x: 24, y: 5,  toX: 22, toY: 11, label: '東の間（蒼結晶）',         redToX: 13, redToY: 18, redLabel: '南入口（石碑の間）',     phaseFlag: 'tower2f_phase_red', badge: 'Ⅰ' },
                { id: 'wp_e_w', x: 19, y: 5,  toX: 4,  toY: 5,  label: '北西の間（翠結晶・星盤）', redToX: 13, redToY: 11, redLabel: '中央聖域（最上階扉）',   phaseFlag: 'tower2f_phase_red', badge: 'Ⅱ' },

                // Room F (中央聖域)
                { id: 'wp_f_s', x: 11, y: 11, toX: 13, toY: 18, label: '南入口（石碑の間）',       color: 'silver', badge: '戻' }
            ],
            crystals: [
                {
                    id: 'tw2_ord_0_blue', orderIdx: 0, x: 22, y: 9, name: '① 蒼の星結晶（青）', color: '#38bdf8',
                    flagKey: 'tower_maze_v2_solved', doorId: 'tower_rune_gate_v2',
                    msg: '🔵 1番目【蒼の星結晶】が鮮やかに輝いた!!（次は『翠（緑）』を探そう！）',
                    wrongMsg: 'ガラン……共鳴の順番が違うようだ！ すべての星結晶の光が消えてしまった。（順番は【①蒼➔②翠➔③紅➔④紫】だ！）'
                },
                {
                    id: 'tw2_ord_1_green', orderIdx: 1, x: 4, y: 2, name: '② 翠の星結晶（緑）', color: '#4ade80',
                    flagKey: 'tower_maze_v2_solved', doorId: 'tower_rune_gate_v2',
                    msg: '🟢 2番目【翠の星結晶】が鮮やかに輝いた!!（次は『紅（赤）』を探そう！）',
                    wrongMsg: 'ガラン……共鳴の順番が違うようだ！ すべての星結晶の光が消えてしまった。（順番は【①蒼➔②翠➔③紅➔④紫】だ！）'
                },
                {
                    id: 'tw2_ord_2_red', orderIdx: 2, x: 4, y: 9, name: '③ 紅の星結晶（赤）', color: '#fb7185',
                    flagKey: 'tower_maze_v2_solved', doorId: 'tower_rune_gate_v2',
                    msg: '🔴 3番目【紅の星結晶】が鮮やかに輝いた!!（最後は『紫』を探そう！）',
                    wrongMsg: 'ガラン……共鳴の順番が違うようだ！ すべての星結晶の光が消えてしまった。（順番は【①蒼➔②翠➔③紅➔④紫】だ！）'
                },
                {
                    id: 'tw2_ord_3_purple', orderIdx: 3, x: 22, y: 2, name: '④ 紫の星結晶（紫）', color: '#c084fc',
                    flagKey: 'tower_maze_v2_solved', doorId: 'tower_rune_gate_v2',
                    msg: '🟣 4番目【紫の星結晶】がまばゆい星光を放った!!',
                    completeMsg: '✨ 四つの星結晶【蒼➔翠➔紅➔紫】が完全に共鳴!! 中央聖域の最上階ゲートが解放された!!（紅の星位で入口の右ワープから中央聖域へ飛ぼう！）',
                    wrongMsg: 'ガラン……共鳴の順番が違うようだ！ すべての星結晶の光が消えてしまった。（順番は【①蒼➔②翠➔③紅➔④紫】だ！）'
                }
            ],
            signs: [
                {
                    x: 13, y: 16, title: '星紋の石碑（迷宮の掟）',
                    text: '【星紋反転の迷宮】『迷宮の星盤スイッチを切り替えると、全ての星紋ワープが【蒼（表）】と【紅（裏）】へ行き先を変える！ 4つの星結晶を【①蒼（青）➔ ②翠（緑）➔ ③紅（赤）➔ ④紫】の順番で灯し、中央聖域への扉を開け！（順番を誤ると全て消灯するぞ！）』'
                }
            ],
            chests: [
                { id: 'tw2_sec1', x: 1,  y: 1,  item: 'acc_star_core', msg: '北西宝物室から【星屑のコア腕輪（全能力UP＆毎T HP+6）】を発見した!!' },
                { id: 'tw2_sec2', x: 7,  y: 1,  medal: 1,              msg: '北西宝物室から【小さなメダル】を発見した!!' },
                { id: 'tw2_c1',   x: 19, y: 1,  item: 'ygg_leaf',      msg: '北東星室の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'tw2_c_ln', x: 25, y: 1,  item: 'life_nut',      msg: '北東星室から【いのちのきのみ（最大HP永久+12）】を発見した!!' },
                { id: 'tw2_c_mw', x: 6,  y: 8,  item: 'magic_water',   msg: '西の間の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'tw2_c_g',  x: 20, y: 8,  gold: 380,             msg: '東の間の宝箱から【380G】を見つけた！' }
            ],
            pots: [
                { id: 'tw2_p1', x: 9, y: 19, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 【第5章】9. 眠れる星屑の塔 最上階（21×15拡張版：★星穹の守護者 アストラル＆300年前の真実!!）
        // =====================================================================
                stardust_tower_top: {
            id: 'stardust_tower_top',
            name: '眠れる星屑の塔 最上階・星屑の記憶盤',
            bgm: 'ruins',
            encounter: null,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXX',
                'X::::::::AAA::::::::X',
                'X::V:::::::::::::V::X',
                'X:::::::::::::::::::X',
                'X:::::N:::::::N:::::X',
                'X:::::::::::::::::::X',
                'X::V:::::::::::::V::X',
                'X:::::XX:::::XX:::::X',
                'X:::::::::::::::::::X',
                'X::N:::::::::::::N::X',
                'X:::::::::o:::::::::X',
                'X:::::XX:::::XX:::::X',
                'X:::::::::::::::::::X',
                'X:::::::::::::::::::X',
                'XXXXXXXXXXSXXXXXXXXXX'
            ],
            warps: [{ x: 10, y: 14, to: 'stardust_tower_2f', tx: 13, ty: 3, dir: 'down' }],
            chests: [
                { id: 'twt_c1', x: 2,  y: 12, medal: 1,           msg: '最上階の宝箱から【小さなメダル】を見つけた!!' },
                { id: 'twt_c2', x: 18, y: 12, item: 'magic_water',msg: '宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'twt_c3', x: 2,  y: 4,  item: 'ygg_leaf',   msg: '星屑の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'twt_c4', x: 18, y: 4,  item: 'power_seed', msg: '星屑の宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_boss_astral', name: '星穹の守護者 アストラル', x: 10, y: 3, sprite: 'boss_astral_guardian', wander: false,
                    hideIfFlag: 'ch5_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '星穹の守護者 アストラル', text: 'ゴゴゴ……我ハ星穹ノ守護者『アストラル』！ 星屑ノ継承者ヨ、コレヨリ先ハ300年前ノ真実ヲ宿ス記憶盤……3基ノ星光ビットト我ガ試練ヲ超エ、ソノ資格ヲ示セ!!' },
                            { sp: 'gorosuke', name: 'ゴロスケ', text: 'コイツハ試練ノ洞窟ニイタ鉄甲型トハ別格ノ『星穹型・古代守護機』ゴロ!! 雷ト闇ノ魔法ガヨク効クゴロ！ ミンナデ全力勝負ゴロ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'すげえ星屑のオーラだ……よしっ!! 6人の絆を見せてやる!! 行くぜ、星穹の守護者アストラル!!' },
                            { action: 'boss_battle', enemyId: 'boss_astral', onWinFlag: 'ch5_boss_clear', afterWin: [
                                { sp: null, name: '星穹の守護者 アストラル', text: '……見事ナリ、若キ星屑ノ勇者ヨ。記憶盤ヲ解放シ、【星屑ノ聖印】ヲ授ケヨウ……' },
                                { sp: null, name: 'システム', text: '🌟 伝説の鍵【星屑の聖印】を手に入れた!! 最上階の祭壇から300年前の光の映像が浮かび上がった!!' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 14, mag: 5, sfx: 'light' },
                                    { type: 'player_emote', text: '❗', frames: 32, wait: 18 }
                                ] },
                                { sp: null, name: '300年前の記憶盤', text: '『……かつて漆黒の魔王ヴァルゴスは、星屑の剣を振るってアルカディアを救った【先代勇者】だった。』' },
                                { sp: null, name: '300年前の記憶盤', text: '『だが平和の訪れ直後、権力に目が眩んだ裏切り者たちによって最愛の王妃を奪われ……絶望したヴァルゴスは境界のオーブの闇へ墜ちたのだ。』' },
                                { sp: 'ceres', name: 'セレス', text: 'そんな……魔王ヴァルゴスが、かつて世界を守った先代勇者だったなんて……' },
                                { sp: 'gorosuke', name: 'ゴロスケ', text: 'ソシテ勇者サマノ胸ノ星ノアザ……キミハ先代勇者ノ【光ノ意志】ヲ継イデ生マレタ星屑ノ子ゴロ……！' },
                                { sp: 'braver', name: 'ブレイバー', text: '……そうか。ヴァルゴスも昔は誰かを守りたかった勇者だったんだな。だからこそ、俺が星屑の剣を鍛え上げて、あいつを闇から解き放ってみせる!!' },
                                { sp: 'gald', name: 'ガルド', text: 'よく言ったブレイバー!! 次はいよいよ伝説の星屑の剣を鍛える『鍛冶里バルカン』、そして決戦の地『漆黒の魔王城』だ!!（最終Phase 4へ続く!!）' },
                                { action: 'complete_ch5' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    // =========================================================================
    // 6人勢揃い対応『なかまとはなす』（第4・5章専用掛け合い！）
    // =========================================================================
    function getPartyTalkCh45(state) {
        const m = state.mapId;
        const hasMira = state.party.some((h) => h.id === 'mira');
        const hasGoro = state.party.some((h) => h.id === 'gorosuke');
        const postEnd = !!state.flags.vargos_defeated;

        if (m === 'field_ch4' || m.startsWith('frost_')) {
            if (postEnd) {
                if (state.flags.seraphina_clear) {
                    return [
                        { sp: 'mira', name: 'ミラ', text: '魔王ヴァルゴスも、ご先祖様が遺した蒼鏡の戦神セラフィナも、みんな温かな光の中へ送り出せたわね……兄さんもきっと誇りに思ってくれてるわ♪' },
                        { sp: 'gald', name: 'ガルド', text: 'ああ、カインも先代勇者も胸を張って見守ってくれてるさ！ さあ、フロスト名物のカニすき鍋で乾杯といこうぜ!!' }
                    ];
                }
                return [
                    { sp: 'mira', name: 'ミラ', text: '平和になったフロストの夜空は、オーロラがいっそう綺麗ね♪ ……そういえば最近、北の山脈の雪崩が崩れて新しい雪道が開いたって聞いたわよ？' },
                    { sp: 'braver', name: 'ブレイバー', text: 'おおっ、白銀の雪原の北側か!! 魔王を倒したあとの腕試しに行ってみるのも面白そうだな!!' }
                ];
            }
            if (!hasMira) {
                return [
                    { sp: 'gald', name: 'ガルド', text: 'ミラは昔から負けず嫌いでな……一人で北西の『凍てつく古城』へ突っ込んじまった。急いで追うぞブレイバー！' },
                    { sp: 'pippin', name: 'ピピン', text: '方向音痴だし、途中で迷子になってなきゃいいけどな……まあ古城の1階で合流できるはずだぜ！' }
                ];
            }
            if (!state.flags.ch4_boss_clear) {
                return [
                    { sp: 'mira', name: 'ミラ', text: 'フリージアの氷魔法には私の『メラミ』と『イオラ』が抜群に効くわ！ 魔力かくせいしてから撃てば一撃で大ダメージよ♪' },
                    { sp: 'gald', name: 'ガルド', text: 'ガハハ、頼もしいじゃねえか！ ……あ、ちなみに凍てつく城だから「コオリ」つきそうだな！' },
                    { sp: 'mira', name: 'ミラ', text: '……ガルド、今すぐ燃やしてもいいかしら？' }
                ];
            }
            return [
                { sp: 'mira', name: 'ミラ', text: '吹雪が晴れてオーロラが見えたわね……兄さんもきっと安心してるわ。さあ、船で南東の『古代遺跡の谷』へ行きましょう！' }
            ];
        }

        if (m === 'field_ch5' || m.startsWith('ruins_') || m.startsWith('stardust_tower')) {
            if (postEnd) {
                if (state.flags.chrono_clear) {
                    return [
                        { sp: 'gorosuke', name: 'ゴロスケ', text: 'ヴァルゴスサマヲ救イ出シテ、東ノ星暦神殿デワシノ生マレタ意味マデ見ツケラレタゴロ!! 300年待ッテテ本当ニヨカッタゴロ!!' },
                        { sp: 'braver', name: 'ブレイバー', text: 'へへっ、俺たち6人は永遠の仲間だぜ、ゴロスケ!!' }
                    ];
                }
                return [
                    { sp: 'gorosuke', name: 'ゴロスケ', text: '300年ノ悲シミヲ終ワラセテ、ヴァルゴスサマニモ満天ノ星空ヲ見セテアゲラレタゴロ!! ……デモ、東ノ山脈ノ向コウカラ、不思議ナ星暦ノ共鳴ガ聴コエルゴロ？' },
                    { sp: 'braver', name: 'ブレイバー', text: '東の山脈の道か！ 平和になった今、ゴロスケの気になるその奥地も探検しに行こうぜ!!' }
                ];
            }
            if (!hasGoro) {
                return [
                    { sp: 'mira', name: 'ミラ', text: 'すごい魔力の反応……北東の『眠れる星屑の塔』の中に、古代の石巨人が眠っているみたいよ！' },
                    { sp: 'ceres', name: 'セレス', text: '塔の中は強い魔物が多いわ。馬車のメンバーも活用して、万全の態勢で登りましょうね♪' }
                ];
            }
            if (!state.flags.ch5_boss_clear) {
                return [
                    { sp: 'gorosuke', name: 'ゴロスケ', text: 'ミンナト一緒ニ歩クノ、トッテモ楽シイゴロ!! 2階ノ『星紋ワープ迷宮』ハ、星盤スイッチデ【蒼（表）ト紅（裏）】ヲ切リ替エテ、【蒼➔翠➔紅➔紫】ノ順番ニ4ツノ星結晶ヲ灯スゴロ！' },
                    { sp: 'pippin', name: 'ピピン', text: 'おおっナイス記憶力ゴロスケ!! さすが300年生きてるだけあるぜ!!' }
                ];
            }
            return [
                { sp: 'gorosuke', name: 'ゴロスケ', text: '勇者サマ、ワシハ最後マデ一緒ニ戦ウゴロ！ 魔王ヴァルゴスヲ闇カラ救ウゴロ!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 6人全員揃った俺たちなら、どんな強敵にも負けないぜ!!' }
            ];
        }
        return null;
    }

    window.DQ_MAPS_CH45 = { MAPS, getPartyTalkCh45 };
})();
