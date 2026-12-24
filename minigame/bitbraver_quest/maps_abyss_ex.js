// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 最終裏ダンジョン『終焉の境界聖域』 (maps_abyss_ex.js)
// Lv.50スタート適正・Lv.200育成対応・3大完全新作ギミック（暗闇＆星灯ビーコン／鏡写しの双子影／次元回転ブリッジ）
// セレスの星光と境界の起源エピソード ＋ 真・最終裏ボス『アビス・ノヴァ ➔ 終焉の境界神獣 ウロボロス＝オメガ』!!
// ============================================================================
(function () {
    'use strict';

    const MAPS = {
        field_ch7_east: {
            id: 'field_ch7_east',
            name: '境界の黒曜岬（魔王島東奥地）',
            bgm: 'demon_castle',
            encounter: 'demon_castle_1f',
            encounterRate: 0.048, minEncounterSteps: 13,
            region: 'demon',
            onEnter(s) {
                if (s.flags.abyss_ex_intro || s.flags.abyss_clear) return null;
                s.flags.abyss_ex_intro = true;
                return [
                    { sp: 'ceres', name: 'セレス', text: 'あっ……胸の奥の『星光の祈り』が、今までで一番強く共鳴しているわ……!! この東の岬の奥に、300年前の悲劇の元凶となった『境界の裂け目』そのものがあるのね……！' },
                    { sp: 'braver', name: 'ブレイバー', text: '魔王ヴァルゴスを闇に落とした境界の正体……その大元が『終焉の境界聖域』の奥に潜んでるってことか!!' },
                    { sp: 'ceres', name: 'セレス', text: 'ええ……私たちの一族が代々守り続けてきた使命の答えが、きっとここにあるわ。みんな、最後の最後まで力を貸して!!' },
                    { sp: 'braver', name: 'ブレイバー', text: 'もちろんだぜセレス!! 6人全員で、本当の終止符を打ちに行こうぜ!!' }
                ];
            },
            grid: [
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
                '^^^^^....~~~~~.....XXXXX..^^^',
                '^^^^.....~~~~~.....XXDXX...^^',
                '^^^..~~..~~~~~..P..,,,,,...^^',
                '^^...~~..~~~~~....,,,,,.....^',
                '^....,,,.QQQQQ....,,,,,.....^',
                '^....,,,.~~~~~....,,,,..~~..^',
                '^...,,,,.~~~~~....,,,,..~~..^',
                ',,,.,,,,.~~~~~..o.,,,,......^',
                ',,,.,,,,.QQQQQ....,,,,......^',
                '^...,,,,.~~~~~....,,,,......^',
                '^....,,,.~~~~~....,,,,..^^..^',
                '^........~~~~~....,,,,.^^^..^',
                '^^..~~~..~~~~~....,,,,..^..^^',
                '^^^.~~~..~~~~~..P.,,,,.....^^',
                '^^^^.....~~~~~....,,,.....^^^',
                '^^^^^^....~~~............^^^^',
                '^^^^^^^^...............^^^^^^',
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 0,  y: 8, to: 'field_ch7',   tx: 23, ty: 8,  dir: 'left' },
                { x: 0,  y: 9, to: 'field_ch7',   tx: 23, ty: 9,  dir: 'left' },
                { x: 21, y: 2, to: 'abyss_ex_1f', tx: 14, ty: 19, dir: 'up' }
            ],
            signs: [
                {
                    x: 16, y: 14,
                    title: '🪧 星光神殿・初代巫女の碑文',
                    text: '『……300年前、境界のオーブが暴走した真の原因は、魔王島東の裂け目に封印された太古の次元観測体【アビス・ノヴァ】の鼓動であった。我ら星光の巫女一族は、アルカディアと異世界（路地裏の彼方）が呑み込まれぬよう祈りの楔を打ち続けてきた。――もし再び裂け目が開く時あらば、星屑の勇者と共に聖域の奥へ進め。』'
                },
                {
                    x: 16, y: 3,
                    title: '☠️ 危険警告看板（終焉の境界聖域）',
                    prompt: '紫紅の亀裂が走る黒曜の石枠に、日蝕のドクロと恐ろしい警告文が刻まれている……よく見てみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        fullPosterKey: 'abyss_sanctuary_warn',
                        headline: '危険！立入厳禁 Lv.50未満 進入不可 終焉の境界聖域'
                    }
                }
            ],
            chests: [
                { id: 'f7e_c1', x: 25, y: 9,  item: 'ygg_leaf',    msg: '黒曜岬の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'f7e_c2', x: 4,  y: 12, item: 'magic_water', msg: '裂け目沿いの宝箱から【まほうのせいすい】を見つけた！' }
            ],
            pots: [
                { id: 'f7e_p1', x: 24, y: 14, kind: 'pot', item: 'hi_herb', msg: '黒曜のツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        abyss_ex_1f: {
            id: 'abyss_ex_1f',
            name: '🌑 終焉の境界聖域 1F・暗闇の星灯回廊',
            bgm: 'abyss_sanctuary',
            encounter: 'abyss_ex_1f',
            encounterRate: 0.064, minEncounterSteps: 9,
            darkness: true,
            abyssAura: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X~~~~~~~XXXXX~~~XXXXX~~~~~~~X',
                'X~~~~~~~XXXXX~~~XXXXX~~~~~~~X',
                'X~~~~~~~XXXXX~~~XXXXX~~~~~~~X',
                'X:::::::XXXXX:::XXXXX:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X::V:::::V::X:::::::X',
                'X:::X:::X:::::::::::X:::X:::X',
                'X:::X:::::::XX:XX:::::::X:::X',
                'X:::::::::::::::::::::::::::X',
                'X::XX:::::::X:::X:::::::XX::X',
                'X:::::::::::::P:::::::::::::X',
                'X::V::::::::::o::::::::::V::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXEXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'field_ch7_east', tx: 21, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'abyss_ex_2f',    tx: 14, ty: 19, dir: 'up' }
            ],
            starBeacons: [
                { id: 'abe1_bc1', x: 3, y: 10, name: '西の星灯ビーコン', lightMsg: '🌟 西の星灯ビーコンに火が灯った!! 闇が晴れ、北西の宝物庫へ渡る【幻影の星橋】が実体化した!!', bridgeTiles: [{ x: 3, y: 5 }, { x: 4, y: 5 }, { x: 5, y: 5 }, { x: 3, y: 6 }, { x: 4, y: 6 }, { x: 5, y: 6 }, { x: 3, y: 7 }, { x: 4, y: 7 }, { x: 5, y: 7 }] },
                { id: 'abe1_bc2', x: 25, y: 10, name: '東の星灯ビーコン', lightMsg: '🌟 東の星灯ビーコンに火が灯った!! 闇が晴れ、北東の宝物庫へ渡る【幻影の星橋】が実体化した!!', bridgeTiles: [{ x: 23, y: 5 }, { x: 24, y: 5 }, { x: 25, y: 5 }, { x: 23, y: 6 }, { x: 24, y: 6 }, { x: 25, y: 6 }, { x: 23, y: 7 }, { x: 24, y: 7 }, { x: 25, y: 7 }] },
                { id: 'abe1_bc3', x: 14, y: 9, name: '中央の星灯ビーコン', lightMsg: '🌟 中央の星灯ビーコンに火が灯った!! 闇の奥から2階へ続く【幻影の星橋】が実体化した!!', bridgeTiles: [{ x: 13, y: 5 }, { x: 14, y: 5 }, { x: 15, y: 5 }, { x: 13, y: 6 }, { x: 14, y: 6 }, { x: 15, y: 6 }, { x: 13, y: 7 }, { x: 14, y: 7 }, { x: 15, y: 7 }] }
            ],
            signs: [
                {
                    x: 14, y: 15, title: '星灯の刻碑',
                    text: '【深淵の暗闇と星灯】『境界の闇を払うは三つの星灯ビーコン。火を灯せば視界が開け、深淵の亀裂に隠されし幻影の星橋が実体化せん。』'
                }
            ],
            chests: [
                { id: 'abe1_c_cloak', x: 3,  y: 2,  item: 'a_omega_cloak', msg: 'おおおおおっ!! 北西宝物庫から真・最終神衣【🛡️ 永遠の境界神衣（守+124・魔+44・特殊42%軽減・毒無効＆毎T HP+40）】を手に入れた!!' },
                { id: 'abe1_c_ne1',   x: 24, y: 2,  item: 'power_seed',    msg: '北東宝物庫から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'abe1_c_ne2',   x: 26, y: 3,  medal: 1,              msg: '北東宝物庫から【小さなメダル】を発見した!!' },
                { id: 'abe1_c_sw',    x: 2,  y: 18, gold: 5500,            msg: '南西の宝箱から【5500G】を手に入れた!!' },
                { id: 'abe1_c_se',    x: 26, y: 18, item: 'ygg_leaf',      msg: '南東の宝箱から【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [
                { id: 'abe1_p1', x: 10, y: 18, kind: 'pot', item: 'magic_water', msg: 'ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        abyss_ex_2f: {
            id: 'abyss_ex_2f',
            name: '🌑 終焉の境界聖域 2F・鏡界の双影回廊',
            bgm: 'abyss_sanctuary',
            encounter: 'abyss_ex_2f',
            encounterRate: 0.064, minEncounterSteps: 9,
            abyssAura: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'XXX:XXXXXXXXXX:XXXXXXXXXX:XXX',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXGXXXXXXX~XXXXXXXXXXXXXX',
                'X::::::::::::X~X::::::::::::X',
                'X::::::::::::X~X::::::::::::X',
                'X:::::XX:::::X~X::::::::::::X',
                'X::::::::::::X~X:::::XX:::::X',
                'X::XX::::::::X~X::::::::::::X',
                'X::::::::::::X~X::::::::XX::X',
                'X::::::::::::X~X::::::::::::X',
                'X::::::::::::X~X::::::::::::X',
                'XXXXXX:XXXXXX~XXXXXXXXXXXXXXX',
                'X:::::::::P:::o:::::::::::::X',
                'X::V:::::::::::::::::::::V::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXSXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'abyss_ex_1f', tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'abyss_ex_3f', tx: 14, ty: 19, dir: 'up' }
            ],
            doors: [
                {
                    id: 'abe2_twin_gate', x: 6, y: 6,
                    reqFlag: 'abe2_twin_solved', autoOpenFlag: 'abe2_twin_solved',
                    lockedMsg: '鏡界の封印扉だ……左右反転して動く対岸の『自分の影』と息を合わせ、二つの双子紋章◈を同時に踏め。',
                    openMsg: 'すでに鏡界の封印扉は開かれている！'
                }
            ],
            mirrorTwin: {
                startX: 20, startY: 14,
                pads: [
                    {
                        playerX: 3, playerY: 8, twinX: 25, twinY: 8,
                        flagKey: 'abe2_twin_solved', doorId: 'abe2_twin_gate',
                        completeMsg: '✨ プレイヤーと鏡写しの影が二つの双子紋章を同時に踏んだ!! 3階と東西宝物庫へ続く封印扉が開かれた!!'
                    }
                ]
            },
            signs: [
                {
                    x: 10, y: 16, title: '鏡界の石碑',
                    resetTwin: true,
                    text: '【双子影の試練】『対岸の影は汝の歩みに左右反転して呼応する。壁を使って位置を整え、東西の紋章◈を同時に踏め。（調べると影が初期位置へ戻る）』'
                }
            ],
            chests: [
                { id: 'abe2_c_ring', x: 3,  y: 1,  item: 'acc_ouroboros', msg: 'おおおおおっ!! 北西宝物庫から究極秘宝【♾️ ウロボロスの無限輪（全能力+44・速+32・特殊36%軽減＆毎T HP+35）】を手に入れた!!' },
                { id: 'abe2_c_ne1',  x: 24, y: 1,  item: 'life_nut',      msg: '北東宝物庫から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'abe2_c_ne2',  x: 26, y: 2,  item: 'ygg_leaf',      msg: '北東宝物庫から【せかいじゅの葉】を手に入れた!!' },
                { id: 'abe2_c_sw',   x: 2,  y: 18, item: 'magic_water',   msg: '南西の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'abe2_c_se',   x: 26, y: 18, gold: 6500,            msg: '南東の宝箱から【6500G】を手に入れた!!' }
            ],
            pots: [
                { id: 'abe2_p1', x: 18, y: 18, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        abyss_ex_3f: {
            id: 'abyss_ex_3f',
            name: '🌑 終焉の境界聖域 3F・次元の回転回廊',
            bgm: 'abyss_sanctuary',
            encounter: 'abyss_ex_3f',
            encounterRate: 0.064, minEncounterSteps: 9,
            abyssAura: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X~~~~:::~~~~~:::~~~~~:::~~~~X',
                'X~~~~~~~~~~~~~~~~~~~~~~~~~~~X',
                'X~~~~~~~~~~~~~~~~~~~~~~~~~~~X',
                'X~~~~~~~~~~~~~~~~~~~~~~~~~~~X',
                'X~~~~~~~~~~~~~~~~~~~~~~~~~~~X',
                'X~~~~~~~~~~~~~~~~~~~~~~~~~~~X',
                'X~~~~:::~~~~~:::~~~~~:::~~~~X',
                'X~~~~:::~~~~~:::~~~~~:::~~~~X',
                'X~~~~:::::::~~~~~:::::::~~~~X',
                'X~~~~:::::::~~~~~:::::::~~~~X',
                'X~~~~~~~~~~~~~~~~~~~~~~~~~~~X',
                'X:::::::::::::::::::::::::::X',
                'X::V::::::::::o::::::::::V::X',
                'X:::::::::::::P:::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXSXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'abyss_ex_2f',     tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'abyss_ex_throne', tx: 11, ty: 17, dir: 'up' }
            ],
            rotBridges: [
                { id: 'abe3_rb1', cx: 14, cy: 14, initRot: 1, arms: [[0, -1], [0, -2], [0, 1], [0, 2], [-1, 0], [-2, 0]] },
                { id: 'abe3_rb2', cx: 6, cy: 8, initRot: 1, arms: [[0, -1], [0, -2], [0, 1], [0, 2]] },
                { id: 'abe3_rb3', cx: 14, cy: 8, initRot: 1, arms: [[0, -1], [0, -2], [0, 1], [0, 2]] },
                { id: 'abe3_rb4', cx: 22, cy: 8, initRot: 1, arms: [[0, -1], [0, -2], [0, 1], [0, 2]] }
            ],
            rotDials: [
                { id: 'abe3_dl1', x: 11, y: 16, bridgeId: 'abe3_rb1', name: '南の次元ダイヤル' },
                { id: 'abe3_dl2', x: 8, y: 13, bridgeId: 'abe3_rb2', name: '西の次元ダイヤル' },
                { id: 'abe3_dl3', x: 13, y: 11, bridgeId: 'abe3_rb3', name: '中央の次元ダイヤル' },
                { id: 'abe3_dl4', x: 20, y: 13, bridgeId: 'abe3_rb4', name: '東の次元ダイヤル' }
            ],
            signs: [
                {
                    x: 14, y: 18, title: '次元回転の刻碑',
                    text: '【次元回転ブリッジ】『各島の歯車ダイヤル⚙️を調べれば、対応する浮遊橋が90度回転する。橋を繋ぎ合わせ、終焉の境界座へ進め。』'
                }
            ],
            chests: [
                { id: 'abe3_c_twin', x: 3,  y: 2,  item: 'w_eclipse_twin', msg: 'おおおおおっ!! 北西宝物庫から究極神速双刃【🗡️ 境界断ちの双影刃（攻+146・速+44・会心+34%）】を手に入れた!!' },
                { id: 'abe3_c_med',  x: 6,  y: 2,  medal: 1,               msg: '北西宝物庫から【小さなメダル】を発見した!!' },
                { id: 'abe3_c_pow',  x: 22, y: 2,  item: 'power_seed',     msg: '北東宝物庫から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'abe3_c_life', x: 25, y: 2,  item: 'life_nut',       msg: '北東宝物庫から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'abe3_c_ygg',  x: 2,  y: 18, item: 'ygg_leaf',       msg: '南西の宝箱から【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [
                { id: 'abe3_p1', x: 26, y: 18, kind: 'pot', item: 'magic_water', msg: 'ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        abyss_ex_throne: {
            id: 'abyss_ex_throne',
            name: '🌑 終焉の境界聖域 最奥・終焉の境界座',
            bgm: 'abyss_sanctuary',
            encounter: null,
            abyssAura: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXX',
                'X~~~~X::::AAA::::X~~~~X',
                'X~~~~X:::::::::::X~~~~X',
                'X~~~~X:::::::::::X~~~~X',
                'X~~~~X:::::::::::X~~~~X',
                'XXXXXXXXXXX:XXXXXXXXXXX',
                'X:::::X:::::::::X:::::X',
                'X::V::::::V:V::::::V::X',
                'X:::::::::::::::::::::X',
                'X::~~:::XX:::XX:::~~::X',
                'X::~~:::::::::::::~~::X',
                'X::~~:::XX:::XX:::~~::X',
                'X::::::::::o::::::::::X',
                'X::V:::::::::::::::V::X',
                'X:::::XXX:::::XXX:::::X',
                'X:::::::::::::::::::::X',
                'X:::::X:::V:V:::X:::::X',
                'X:::::::::::::::::::::X',
                'XXXXXXXXXXXSXXXXXXXXXXX'
            ],
            warps: [
                { x: 11, y: 18, to: 'abyss_ex_3f', tx: 14, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'abet_c_sup1', x: 2,  y: 15, item: 'ygg_leaf',        msg: '最終決戦前の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'abet_c_sup2', x: 20, y: 15, item: 'magic_water',     msg: '最終決戦前の宝箱から【まほうのせいすい】を手に入れた!!' },
                { id: 'abet_c_sword', x: 8,  y: 2, item: 'w_arcadia_omega', reqFlag: 'abyss_clear', lockedMsg: '終焉の境界結界に守られて開かない！ まずはアビス・ノヴァとの決着をつけよう！', msg: 'おおおおおっ!! 境界座の黄金箱から本作最強の究極神剣【🌌 終焉の境界剣オメガ（攻+160・魔+62・会心+30%）】を手に入れた!!' },
                { id: 'abet_c_staff', x: 14, y: 2, item: 'w_celestia_ark',  reqFlag: 'abyss_clear', lockedMsg: '終焉の境界結界に守られて開かない！ まずはアビス・ノヴァとの決着をつけよう！', msg: 'おおおおおっ!! 境界座の黄金箱から星光巫女の究極聖杖【✨ 星光巫女の聖杖（魔+104・攻+56・回復+70%）】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_boss_abyss', name: '境界の深淵帝 アビス・ノヴァ', x: 11, y: 5, sprite: 'boss_abyss_nova', wander: false,
                    hideIfFlag: 'abyss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '境界の深淵帝 アビス・ノヴァ', text: '……ツィニ辿リ着イタカ、星光ノ巫女セレス、ソシテ星屑ノ勇者ブレイバーヨ。我ハ境界ノ裂ケ目ソノモノヨリ生マレシ深淵帝『アビス・ノヴァ』。' },
                            { sp: null, name: '境界の深淵帝 アビス・ノヴァ', text: '300年前ニ先代勇者ヴァルゴスヲ闇へ誘イ、コノ世界ト「路地裏ノ異世界」ヲ繋イダ境界ノ歪ミ――今コソスベテヲ無へ還シ、次元ヲ完全ニ閉鎖セン!!' },
                            { sp: 'ceres', name: 'セレス', text: 'させないわ、アビス・ノヴァ!! 私の一族が300年間守り続けてきた『星光の祈り』は、この世界も、向こう側の世界も、みんなの大切な笑顔も守るための光よ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'そうだ!! ヴァルゴスも、仲間たちも、俺たちがこれまで歩んできた冒険の全部――絶対に無になんて還させねぇ!! 行くぞみんな、最後の真・頂上決戦だ!!' },
                            { sp: null, name: '境界の深淵帝 アビス・ノヴァ', text: '愚カナ……ナラバ我が黒蝕ノ巨手デ、ソノ儚キ光ゴト握リ潰シテクレヨウ!!' },
                            { action: 'boss_battle', enemyId: 'boss_abyss1', afterWin: [
                                { sp: null, name: '境界の深淵帝 アビス・ノヴァ', text: 'グッ……バカナーー!! 我ガ深淵ノ法衣ガ裂ケ、次元ノ渦ニ呑マレテイク……!!' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 26, mag: 11, sfx: 'dark' },
                                    { type: 'player_emote', text: '❗', frames: 34, wait: 16 }
                                ] },
                                { sp: null, name: '終焉の境界神獣 ウロボロス＝オメガ', text: '――グォォォォォォッ!! 深淵ノ殻ハ砕ケ、次元ノ裂ケ目ソノモノガ真ノ姿ヲ現ス!! 我ハ紅蓮・虚無・星光ノ三頭ヲ統ベル永遠ノ輪廻『終焉の境界神獣 ウロボロス＝オメガ』!!' },
                                { sp: 'ceres', name: 'セレス', text: 'これが境界の真の姿……!! みんな、私の星光の祈りのすべてを込めるわ!! これで最後よ、絶対に勝ちましょう!!（✨ 全員のHP・MPが大きく回復した!!）' },
                                { action: 'ceres_final_blessing' },
                                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! アルカディアの未来も、6人の絆も、ぜんぶこの一撃に懸けるぜ!! いくぞおおおおおっ、ウロボロス＝オメガ!!' },
                                { action: 'boss_battle', enemyId: 'boss_abyss2', onWinFlag: 'abyss_clear', afterWin: [
                                    { action: 'cutscene', steps: [
                                        { type: 'shake', frames: 26, mag: 10, sfx: 'secret' },
                                        { type: 'player_emote', text: '✨', frames: 42, wait: 20 }
                                    ] },
                                    { sp: null, name: '終焉の境界神獣 ウロボロス＝オメガ', text: '……嗚呼……紅蓮モ、虚無モ、星光モ……スベテヲ超エル『人ノ絆』トイウ奇跡カ……' },
                                    { sp: null, name: '終焉の境界神獣 ウロボロス＝オメガ', text: '境界ノ裂ケ目ハ今、穏ヤカナ星ノ架ケ橋トシテ鎮マッタ。……アルカディアモ、路地裏ノ彼方ノ世界モ、コレカラハ貴様ラノ光ノ下デ永遠ニ輝キ続ケルダロウ……' },
                                    { sp: 'ceres', name: 'セレス', text: '……終わったのね、ブレイバー!! 300年続いた境界の災厄が、ついに完全に消えたわ……!!' },
                                    { sp: 'braver', name: 'ブレイバー', text: 'やったぁぁぁぁ!! 終焉の境界神獣『ウロボロス＝オメガ』を撃破したぞおおおっ!! 奥の境界座で秘宝を受け取ったら、アルカディア城の王様へ報告しに行こうぜ!!' },
                                    { action: 'complete_abyss' }
                                ] }
                            ] }
                        ];
                    }
                },
                {
                    id: 'npc_abyss_rematch', name: '終焉神獣の残響（再戦）', x: 11, y: 2, sprite: 'ghost', wander: false,
                    showIfFlag: 'abyss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '終焉神獣の残響', text: 'おお、次元と終焉を超えし最強の英雄たちよ。再び『終焉の境界神獣 ウロボロス＝オメガ』と刃を交えに来たか？ 望むところだ!!' },
                            { action: 'boss_battle', enemyId: 'boss_abyss2', afterWin: [
                                { sp: null, name: '終焉神獣の残響', text: '見事だ……何度輪廻を巡ろうとも、お前たちの星光の絆は決して色褪せぬな!!' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    function getPartyTalkAbyssEx(state) {
        const m = state.mapId;
        if (!m || (m !== 'field_ch7_east' && !m.startsWith('abyss_ex_'))) return null;
        const fp = state.party.slice(0, 4);
        const avgLv = fp.length ? (fp.reduce((a, h) => a + (h.lv || 1), 0) / fp.length) : 1;

        if (state.flags.abyss_clear) {
            if (!state.flags.fountain_sinkhole_open) {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'ウロボロス＝オメガを撃破して境界の災厄を鎮めたわね！ ルーラで王都へ戻って、アルカディア城の王様へ報告しに行きましょう♪' },
                    { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! アルカディア城2階の王の間で王様に報告しようぜ!!' }
                ];
            }
            return [
                { sp: 'ceres', name: 'セレス', text: 'ウロボロス＝オメガを打ち破ったあとに、まさか王都の噴水広場が陥没するなんて……！ 急いでアルカディア城下町の噴水広場へ向かいましょう！' }
            ];
        }
        if (m === 'field_ch7_east') {
            if (avgLv < 48) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '北東の『終焉の境界聖域』の看板に『Lv.50未満進入不可』って書いてあるわ……！ 紅蓮の鍛冶神殿などで十分に鍛えてから挑みましょう！' }
                ];
            }
            return [
                { sp: 'ceres', name: 'セレス', text: 'この黒曜岬の北東に『終焉の境界聖域』の入口があるわ……中央の泉でしっかり回復して、最後の試練へ挑みましょう！' },
                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 境界の謎、俺たちの手で全部解き明かしてやるぜ!!' }
            ];
        }
        if (m === 'abyss_ex_1f') {
            return [
                { sp: 'ceres', name: 'セレス', text: '1階は深い闇に包まれているわね……あちこちにある『星灯ビーコン🕯️』に火を灯せば視界が広がって、隠れていた幻影の星橋が渡れるようになるわ！' }
            ];
        }
        if (m === 'abyss_ex_2f') {
            return [
                { sp: 'braver', name: 'ブレイバー', text: '2階は対岸の『自分の影』が俺たちと左右反転して動く鏡界パズルだな！ 壁で影の位置をズラして、東西の紋章◈を同時に踏もうぜ！ やり直したい時は入口の石碑だ！' }
            ];
        }
        if (m === 'abyss_ex_3f') {
            return [
                { sp: 'braver', name: 'ブレイバー', text: '3階は歯車ダイヤル⚙️で空中の浮遊橋を90度ずつ回転させて繋ぐ回廊だな！ まずは南のダイヤルで中央と西・東へ橋を繋いで、それぞれのダイヤルを回そうぜ!!' }
            ];
        }
        return [
            { sp: 'ceres', name: 'セレス', text: 'いよいよ最奥『終焉の境界座』よ……目の前に『アビス・ノヴァ』が待っているわ。癒やしの泉で万全にして、私たちのすべてを懸けて挑みましょう!!' },
            { sp: 'braver', name: 'ブレイバー', text: 'ああ!! これまで出会ったみんなの想いを背負って、絶対に勝ち抜くぞおおおっ!!' }
        ];
    }

    window.DQ_MAPS_ABYSS_EX = { MAPS, getPartyTalkAbyssEx };
})();
