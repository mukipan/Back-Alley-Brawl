// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 超やり込み裏ダンジョン『滅砂の禁忌迷宮』 (maps_desert_ex.js)
// Lv.30スタート適正・全3層迷宮・新雑魚モンスター6種＋プラチナキング＋裏ボス『冥砂の太陽神王 アヌビス・ラー』!!
// ============================================================================
(function () {
    'use strict';

    const MAPS = {
        // =====================================================================
        // 0. 熱砂の大砂丘・南砂漠（29×19：サハラ南拡張エリア！ 最南西の端に警告看板＆滅砂の禁忌迷宮入口！）
        // =====================================================================
        field_ch3_south: {
            id: 'field_ch3_south',
            name: '熱砂の大砂丘（サハラ南奥地）',
            bgm: 'desert',
            encounter: 'field_ch3',
            encounterRate: 0.046, minEncounterSteps: 14,
            region: 'desert',
            grid: [
                '^^^^^^^^^^^^^^,,^^^^^^^^^^^^^',
                '^^^^^........,,,,.......^^^^^',
                '^^^....^....,,,,,...#....^^^^',
                '^^....^^^...,,,,...###....^^^',
                '^..........,,,,,...#~#.....^^',
                '^..^......,,,,,.....#....#..^',
                '^..^^....,,,,,..^........#..^',
                '^.......,,,,,..^^^..P.......^',
                '^..#...,,,,,....^.....^.....^',
                '^..##..,,,,...........^^....^',
                '^...#..,,,,....o...........^^',
                '^......,,,,.........#......^^',
                '^..^...,,,,,.......##.....^^^',
                '^..^^...,,,,,.....###....^^^^',
                '^.XXXXX..,,,,,...........^^^^',
                '^.XXDXX...,,,,....^.....^^^^^',
                '^...,,,,,.,,P....^^^...^^^^^^',
                '^....,,,,,,,..........^^^^^^^',
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 14, y: 0,  to: 'field_ch3',    tx: 13, ty: 13, dir: 'up' },
                { x: 15, y: 0,  to: 'field_ch3',    tx: 14, ty: 13, dir: 'up' },
                { x: 4,  y: 15, to: 'desert_ex_1f', tx: 14, ty: 19, dir: 'up' }
            ],
            signs: [
                {
                    x: 20, y: 7,
                    title: '🪧 砂漠の旅人のメモ看板',
                    text: '【南砂漠の記録】この大砂丘のいちばん南西の端に、昔から誰も近づかぬ禁忌の遺跡がある。中央のオアシス泉で体を休めるのはいいが、南西の警告看板の先へは実力が足りぬうちは絶対に入るなよ！'
                },
                {
                    x: 12, y: 16,
                    title: '☠️ 危険警告看板（滅砂の禁忌迷宮）',
                    prompt: '古びた木板に赤いドクロの紋章と恐ろしい警告文が釘打ちされている……よく見てみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        fullPosterKey: 'desert_labyrinth_warn',
                        headline: '危険！立入厳禁 Lv.30未満 進入不可 滅砂の禁忌迷宮'
                    }
                }
            ],
            chests: [
                { id: 'f3s_c1', x: 24, y: 3,  item: 'magic_water', msg: '東オアシスの木陰から【まほうのせいすい】を見つけた！' },
                { id: 'f3s_c2', x: 22, y: 12, gold: 320,           msg: '砂丘に埋もれた宝箱から【320G】を見つけた！' }
            ],
            pots: [
                { id: 'f3s_p1', x: 5, y: 3, kind: 'pot', item: 'hi_herb', msg: '砂漠のツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 1. 滅砂の禁忌迷宮 1F・流砂の迷路（29×21：分岐迷路＋2本の砂橋レバー＋3つの古代オベリスク結晶！）
        // =====================================================================
        desert_ex_1f: {
            id: 'desert_ex_1f',
            name: '☠ 滅砂の禁忌迷宮 1F・流砂の迷路',
            bgm: 'desert_labyrinth',
            encounter: 'desert_ex_1f',
            encounterRate: 0.060, minEncounterSteps: 11,
            sandstorm: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::S:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'XXX~~~XXXXXXXXGXXXXXXXX~~~XXX',
                'XXX~~~XX:::::::::::::XX~~~XXX',
                'X:::::::XX::XXXXX::XX:::::::X',
                'X::XXXX::X:::::::::X::XXXX::X',
                'X::X::X::X::XX:XX::X::X::X::X',
                'X:::::X:::::X:::X:::::X:::::X',
                'X:XXX:XXXXX:X:::X:XXXXX:XXX:X',
                'X:X:::::::X:::::::X:::::::X:X',
                'X:X:XXXXX:XXXX:XXXX:XXXXX:X:X',
                'X:X:X:::X:::::::::::X:::X:X:X',
                'X:::X::::::XX:::XX::::::X:::X',
                'X:::X:::X:::::o:::::X:::X:::X',
                'X:::X::XXXX:::::::XXXX::X:::X',
                'X:::X:::::X::XXX::X:::::X:::X',
                'X::::::XX:::::::::::XX::::::X',
                'X:::::::::::XX:XX:::::::::::X',
                'XXXXXXXXXXXXXXUXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'field_ch3_south', tx: 4, ty: 16, dir: 'down' },
                { x: 14, y: 2,  to: 'desert_ex_2f', tx: 14, ty: 19, dir: 'up' }
            ],
            doors: [
                {
                    id: 'de1_seal_gate', x: 14, y: 4,
                    reqFlag: 'de1_crystals_solved',
                    lockedMsg: '冥砂の重厚な封印扉が道を塞いでいる……この迷宮のどこかに眠る【3つの古代オベリスク結晶】をすべて共鳴させよ。',
                    openMsg: 'すでに冥砂の封印扉は開かれている！'
                }
            ],
            levers: [
                {
                    id: 'de1_lev_w', x: 2, y: 17, name: '南西の流砂レバー',
                    drainTiles: [
                        { x: 3, y: 4, tile: 'Q' }, { x: 4, y: 4, tile: 'Q' }, { x: 5, y: 4, tile: 'Q' },
                        { x: 3, y: 5, tile: 'Q' }, { x: 4, y: 5, tile: 'Q' }, { x: 5, y: 5, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 南西のレバーを引き倒した！ どこかの流砂に古代の石橋がせり上がる音が響いた!!'
                },
                {
                    id: 'de1_lev_e', x: 26, y: 17, name: '南東の流砂レバー',
                    drainTiles: [
                        { x: 23, y: 4, tile: 'Q' }, { x: 24, y: 4, tile: 'Q' }, { x: 25, y: 4, tile: 'Q' },
                        { x: 23, y: 5, tile: 'Q' }, { x: 24, y: 5, tile: 'Q' }, { x: 25, y: 5, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 南東のレバーを引き倒した！ どこかの流砂に古代の石橋がせり上がる音が響いた!!'
                }
            ],
            crystals: [
                {
                    id: 'de1_cry_nw', x: 4, y: 2, name: '北西のオベリスク結晶', color: '#f59e0b',
                    flagKey: 'de1_crystals_solved', doorId: 'de1_seal_gate',
                    msg: '✨ 北西のオベリスク結晶が黄金に共鳴した!!',
                    completeMsg: '🌟 3つのオベリスク結晶がすべて共鳴!! 中央北の封印扉が轟音とともに開かれた!!'
                },
                {
                    id: 'de1_cry_ne', x: 24, y: 2, name: '北東のオベリスク結晶', color: '#38bdf8',
                    flagKey: 'de1_crystals_solved', doorId: 'de1_seal_gate',
                    msg: '✨ 北東のオベリスク結晶が蒼く共鳴した!!',
                    completeMsg: '🌟 3つのオベリスク結晶がすべて共鳴!! 中央北の封印扉が轟音とともに開かれた!!'
                },
                {
                    id: 'de1_cry_sw', x: 6, y: 14, name: '中層のオベリスク結晶', color: '#c084fc',
                    flagKey: 'de1_crystals_solved', doorId: 'de1_seal_gate',
                    msg: '✨ 中層のオベリスク結晶が紫に共鳴した!!',
                    completeMsg: '🌟 3つのオベリスク結晶がすべて共鳴!! 中央北の封印扉が轟音とともに開かれた!!'
                }
            ],
            chests: [
                { id: 'de1_c_nw',    x: 1,  y: 1,  item: 'power_seed',  msg: '北西奥地の宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'de1_c_ne',    x: 27, y: 1,  item: 'life_nut',    msg: '北東奥地の宝箱から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'de1_c_e_in',  x: 22, y: 14, item: 'ygg_leaf',    msg: '東小部屋の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'de1_c_mimic', x: 4,  y: 8,  mimic: true,         msg: 'うわっ!! 迷宮の罠宝箱【ミミック】が飛び出してきた!!' },
                { id: 'de1_c_gold',  x: 24, y: 8,  gold: 950,           msg: '迷宮の黄金宝箱から【950G】を手に入れた!!' },
                { id: 'de1_c_med',   x: 14, y: 9,  medal: 1,            msg: '中央回廊の宝箱から【小さなメダル】を発見した!!' }
            ],
            pots: [
                { id: 'de1_p1', x: 1,  y: 19, kind: 'pot', item: 'magic_water', msg: '砂まみれのツボから【まほうのせいすい】を見つけた！' },
                { id: 'de1_p2', x: 27, y: 19, kind: 'pot', item: 'hi_herb',     msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 2. 滅砂の禁忌迷宮 B2F・冥砂の反転回廊（29×21：西ワープ罠迷宮＆東5連太陽月クロス＋2結晶！）
        // =====================================================================
        desert_ex_2f: {
            id: 'desert_ex_2f',
            name: '☠ 滅砂の禁忌迷宮 B2F・冥砂の反転回廊',
            bgm: 'desert_labyrinth',
            encounter: 'desert_ex_2f',
            encounterRate: 0.062, minEncounterSteps: 11,
            sandstorm: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::::X:::::::X:::::::::X',
                'X:::::::::X:::S:::X:::::::::X',
                'X:::::::::X:::::::X:::::::::X',
                'XXXXXXXXXXXXXXGXXXXXXXXGXXXXX',
                'XXXXXXXXXXX:::::::X:::::::::X',
                'X:::::::::X:::::::X:::::::::X',
                'X:::::::::X:::P:::X:::::::::X',
                'X:::::::::X:::::::X:::::::::X',
                'X:::::::::X:::::::X:::::::::X',
                'XXXXXXXXXXX:::::::X:::::::::X',
                'X:::::::::X:::::::X:::::::::X',
                'X:::::::::X:::::::X:::::::::X',
                'X:::::::::X:::::::X:::::::::X',
                'X:::::::::::::o:::::::::::::X',
                'X:::::::::X:::::::X::::P::::X',
                'XXXXXXXXXXX:::::::XXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXUXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'desert_ex_1f', tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'desert_ex_3f', tx: 12, ty: 17, dir: 'up' }
            ],
            doors: [
                {
                    id: 'de2_center_gate', x: 14, y: 4,
                    reqFlag: 'de2_crystals_solved',
                    lockedMsg: '太陽神王の冥殿へ続く封印扉だ……東西2つの【冥砂の鍵結晶】を共鳴させよ。',
                    openMsg: 'すでに冥殿への封印扉は開かれている！'
                },
                {
                    id: 'de2_east_gate', x: 23, y: 4,
                    reqFlag: 'de2_plates_solved',
                    lockedMsg: '東翼の封印扉が閉ざされている……5枚の『太陽と月のパネル』をすべて太陽☀️に揃えよ。',
                    openMsg: 'すでに東翼の封印は解かれている！'
                }
            ],
            warpPads: [
                // 西翼・ワープ罠迷宮（外れを踏むと戻される！正解ルートでW1 -> W2 -> W3(鍵結晶)へ！）
                { id: 'de2_w1_trap', x: 2, y: 12, toX: 14, toY: 18, color: 'purple', badge: 'Ⅰ', label: '入口ホール（罠ワープ！）' },
                { id: 'de2_w1_ok',   x: 7, y: 12, toX: 5,  toY: 9,  color: 'gold',   badge: 'Ⅱ', label: '西翼・中層の間' },

                { id: 'de2_w2_ok',   x: 2, y: 7,  toX: 5,  toY: 3,  color: 'cyan',   badge: 'Ⅰ', label: '西翼・最奥の間（鍵結晶）' },
                { id: 'de2_w2_t1',   x: 5, y: 7,  toX: 5,  toY: 14, color: 'purple', badge: 'Ⅱ', label: '西翼・入口（戻された！）' },
                { id: 'de2_w2_t2',   x: 8, y: 7,  toX: 14, toY: 18, color: 'gold',   badge: 'Ⅲ', label: '入口ホール（罠ワープ！）' },

                { id: 'de2_w3_ret',  x: 8, y: 3,  toX: 14, toY: 18, color: 'silver', badge: '戻', label: '入口ホール' }
            ],
            plates: [
                // 東翼・5連太陽と月のクロスパズル（最短3手・ヒントなし・石碑でリセット可能）
                { id: 'de2_pl0', idx: 0, x: 21, y: 8,  group: 'de2_sun5', initLit: false, toggles: [0, 1, 2], solvedFlag: 'de2_plates_solved', doorIds: ['de2_east_gate'], completeMsg: '☀️ 5枚のパネルすべてが太陽に揃い、北東の封印扉が開かれた!!' },
                { id: 'de2_pl1', idx: 1, x: 25, y: 8,  group: 'de2_sun5', initLit: true,  toggles: [1, 0, 3], solvedFlag: 'de2_plates_solved', doorIds: ['de2_east_gate'], completeMsg: '☀️ 5枚のパネルすべてが太陽に揃い、北東の封印扉が開かれた!!' },
                { id: 'de2_pl2', idx: 2, x: 21, y: 12, group: 'de2_sun5', initLit: true,  toggles: [2, 0, 4], solvedFlag: 'de2_plates_solved', doorIds: ['de2_east_gate'], completeMsg: '☀️ 5枚のパネルすべてが太陽に揃い、北東の封印扉が開かれた!!' },
                { id: 'de2_pl3', idx: 3, x: 25, y: 12, group: 'de2_sun5', initLit: false, toggles: [3, 1, 4], solvedFlag: 'de2_plates_solved', doorIds: ['de2_east_gate'], completeMsg: '☀️ 5枚のパネルすべてが太陽に揃い、北東の封印扉が開かれた!!' },
                { id: 'de2_pl4', idx: 4, x: 23, y: 10, group: 'de2_sun5', initLit: false, toggles: [4, 2, 3], solvedFlag: 'de2_plates_solved', doorIds: ['de2_east_gate'], completeMsg: '☀️ 5枚のパネルすべてが太陽に揃い、北東の封印扉が開かれた!!' }
            ],
            crystals: [
                {
                    id: 'de2_cry_w', x: 5, y: 2, name: '西の冥砂鍵結晶', color: '#38bdf8',
                    flagKey: 'de2_crystals_solved', doorId: 'de2_center_gate',
                    msg: '💎 西の冥砂鍵結晶が蒼く共鳴した!!',
                    completeMsg: '🌟 東西の冥砂鍵結晶が完全に共鳴!! 最奥『太陽神王の冥殿』への扉が開かれた!!'
                },
                {
                    id: 'de2_cry_e', x: 23, y: 2, name: '東の冥砂鍵結晶', color: '#f59e0b',
                    flagKey: 'de2_crystals_solved', doorId: 'de2_center_gate',
                    msg: '💎 東の冥砂鍵結晶が黄金に共鳴した!!',
                    completeMsg: '🌟 東西の冥砂鍵結晶が完全に共鳴!! 最奥『太陽神王の冥殿』への扉が開かれた!!'
                }
            ],
            signs: [
                {
                    x: 14, y: 7, title: '冥砂の石碑',
                    text: '【滅砂の試練】『西の幻惑ワープと東の五連太陽盤を越え、東西二つの冥砂鍵結晶を共鳴させよ。』'
                },
                {
                    x: 23, y: 15, title: '五連太陽の石碑',
                    resetPlatesGroup: 'de2_sun5', solvedFlag: 'de2_plates_solved',
                    text: '【五連太陽の試練】『5枚のパネルを全て太陽☀️に揃えよ。（調べると初期配置へリセットされる）』'
                }
            ],
            chests: [
                { id: 'de2_c_w2',  x: 1,  y: 9,  item: 'ygg_leaf',    msg: '西翼中層の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'de2_c_w3',  x: 2,  y: 1,  item: 'life_nut',    msg: '西翼最奥の宝箱から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'de2_c_e1',  x: 20, y: 1,  item: 'power_seed',  msg: '東翼最奥の宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'de2_c_e2',  x: 26, y: 1,  medal: 1,            msg: '東翼最奥の宝箱から【小さなメダル】を発見した!!' },
                { id: 'de2_c_sw',  x: 2,  y: 17, gold: 1200,          msg: '南西の宝箱から【1200G】を手に入れた!!' },
                { id: 'de2_c_se',  x: 26, y: 17, item: 'magic_water', msg: '南東の宝箱から【まほうのせいすい】を手に入れた！' }
            ],
            pots: [
                { id: 'de2_p1', x: 11, y: 18, kind: 'pot', item: 'ygg_leaf', msg: '黄金のツボから【せかいじゅの葉】を見つけた!!' }
            ],
            npcs: []
        },

        // =====================================================================
        // 3. 滅砂の禁忌迷宮 最奥・太陽神王の冥殿（25×19：★超裏ボス『冥砂の太陽神王 アヌビス・ラー』!!）
        // =====================================================================
        desert_ex_3f: {
            id: 'desert_ex_3f',
            name: '☠ 滅砂の禁忌迷宮 最奥・太陽神王の冥殿',
            bgm: 'desert_labyrinth',
            encounter: 'desert_ex_3f',
            encounterRate: 0.045, minEncounterSteps: 14,
            sandstorm: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X~~~~~X::::AAA::::X~~~~~X',
                'X~~~~~X:::::::::::X~~~~~X',
                'X~~~~~X:::::::::::X~~~~~X',
                'XXXXXXXXXXXX:XXXXXXXXXXXX',
                'X:::::X:::::::::::X:::::X',
                'X::V:::::::V:V:::::::V::X',
                'X:::::::::::::::::::::::X',
                'X::~~~:::XX:::XX:::~~~::X',
                'X::~~~:::::::::::::~~~::X',
                'X::~~~:::XX:::XX:::~~~::X',
                'X:::::::::::o:::::::::::X',
                'X::V:::::::::::::::V::::X',
                'X:::::XXXX:::::XXXX:::::X',
                'X::X::X:::::::::::X::X::X',
                'X:::::X:::V:::V:::X:::::X',
                'X:::::::::::::::::::::::X',
                'X:::::::::::::::::::::::X',
                'XXXXXXXXXXXXUXXXXXXXXXXXX'
            ],
            warps: [
                { x: 12, y: 18, to: 'desert_ex_2f', tx: 14, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'de3_c_sup1', x: 2,  y: 14, item: 'ygg_leaf',    msg: '決戦前の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'de3_c_sup2', x: 22, y: 14, item: 'magic_water', msg: '決戦前の宝箱から【まほうのせいすい】を手に入れた!!' },
                // ★裏ボス撃破後のみ獲得できる裏最強装備2種（1マス通路＋reqFlagの二重ガード！）
                { id: 'de3_c_excal', x: 9,  y: 2, item: 'w_solar_excalibur', reqFlag: 'anubis_ra_clear', lockedMsg: '太陽神王の黄金結界に守られて開かない！ アヌビス・ラーを撃破しよう！', msg: 'おおおおおっ!! 神殿最奥の黄金箱から裏最強の聖剣【⚔️ 太陽神の聖剣（攻+86・魔+28・会心+16%）】を手に入れた!!' },
                { id: 'de3_c_crown', x: 15, y: 2, item: 'acc_anubis_crown',  reqFlag: 'anubis_ra_clear', lockedMsg: '太陽神王の黄金結界に守られて開かない！ アヌビス・ラーを撃破しよう！', msg: 'おおおおおっ!! 神殿最奥の黄金箱から裏最強の秘宝【👑 冥砂神の王冠（全能力+16・特殊20%軽減＆毎T HP+14）】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                // ★1マス通路 (12,4) を完全に塞ぐ超裏ボス：冥砂の太陽神王 アヌビス・ラー！
                {
                    id: 'npc_boss_anubis_ra', name: '冥砂の太陽神王 アヌビス・ラー', x: 12, y: 4, sprite: 'boss_anubis_ra', wander: false,
                    hideIfFlag: 'anubis_ra_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '冥砂の太陽神王 アヌビス・ラー', text: 'ゴゴゴ……禁忌の警告を押し切り、滅砂の最奥まで辿り着いた勇者よ。我が名は太陽と冥砂を統べる古の神王『アヌビス・ラー』!!' },
                            { sp: null, name: '冥砂の太陽神王 アヌビス・ラー', text: '魔王ヴァルゴスすら踏み入れなかった禁忌の冥殿……その魂が真の王者に値するか、我が『魂の天秤』と『太陽輪の裁き』で試してくれよう!!' },
                            { sp: 'mira', name: 'ミラ', text: 'す、すごい魔力……魔王城の連中とは次元が違うわ!! 氷と闇の魔法、それに馬車の仲間も総動員して挑みましょう!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! ここまで鍛え上げた俺たちの全力、見せてやるぜ!! 行くぞ、冥砂の太陽神王アヌビス・ラー!!' },
                            { action: 'boss_battle', enemyId: 'boss_anubis_ra', onWinFlag: 'anubis_ra_clear', afterWin: [
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 20, mag: 8, sfx: 'secret' },
                                    { type: 'player_emote', text: '✨', frames: 36, wait: 18 }
                                ] },
                                { sp: null, name: '冥砂の太陽神王 アヌビス・ラー', text: '……見事なり、星屑の勇者よ。お前たちの魂は、黄金の太陽よりも重く、強く輝いていた……！' },
                                { sp: null, name: '冥砂の太陽神王 アヌビス・ラー', text: '奥に封じし我が秘宝『太陽神の聖剣』と『冥砂神の王冠』を授けよう。真の最強の証として受け取るがよい!!' },
                                { sp: null, name: 'システム', text: '🏆 超裏ボス『冥砂の太陽神王 アヌビス・ラー』を撃破した!! 奥の黄金宝箱から裏最強装備を獲得しよう!!' },
                                { sp: 'braver', name: 'ブレイバー', text: 'やったぁぁぁ!! 滅砂の禁忌迷宮を完全制覇したぞおおおっ!!' },
                                { action: 'complete_anubis_ra' }
                            ] }
                        ];
                    }
                },
                // ★撃破後の再戦クリスタル（奥の祭壇中央 (12,2) に配置し、左右の宝箱を塞がない！）
                {
                    id: 'npc_anubis_rematch', name: '太陽神王の残響（再戦）', x: 12, y: 2, sprite: 'ghost', wander: false,
                    showIfFlag: 'anubis_ra_clear',
                    talk(s) {
                        return [
                            { sp: null, name: 'アヌビス・ラーの残響', text: 'ほう、再び我が『太陽輪の裁き』に挑みに来たか、真の勇者よ。よかろう、全力で相手をしてやろう!!' },
                            { action: 'boss_battle', enemyId: 'boss_anubis_ra', afterWin: [
                                { sp: null, name: 'アヌビス・ラーの残響', text: '見事だ……何度戦おうとも、お前たちの魂の輝きに曇りはないな！' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    function getPartyTalkDesertEx(state) {
        const m = state.mapId;
        if (m === 'field_ch3_south') {
            const fp = state.party.slice(0, 4);
            const avg = fp.length ? (fp.reduce((a, h) => a + (h.lv || 1), 0) / fp.length) : 1;
            if (state.flags.anubis_ra_clear) {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'この南砂漠の端にある『滅砂の禁忌迷宮』まで完全制覇しちゃうなんて、本当にすごいわねブレイバー♪' }
                ];
            }
            if (avg < 28) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '南西の端に、なんだかものすごく不気味な遺跡と警告看板が見えるわね……！ 看板を読んで、無理そうなら強くなってから挑みましょう！' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ！ とりあえず南西の端まで見に行って、警告看板をチェックしてみるか！' }
                ];
            }
            return [
                { sp: 'braver', name: 'ブレイバー', text: 'この大砂丘の南西の端にあるのが、超危険エリア『滅砂の禁忌迷宮』だな！ 今の俺たちなら十分に挑めるはずだぜ!!' },
                { sp: 'ceres', name: 'セレス', text: 'ええ！ 中央の癒やしの泉で回復もできるし、万全の状態で乗り込みましょう!!' }
            ];
        }
        if (!m || !m.startsWith('desert_ex_')) return null;
        const frontParty = state.party.slice(0, 4);
        const avgLv = frontParty.length ? (frontParty.reduce((acc, h) => acc + (h.lv || 1), 0) / frontParty.length) : 1;
        const hasGald = state.party.some((h) => h.id === 'gald');
        const hasPippin = state.party.some((h) => h.id === 'pippin');
        const hasMira = state.party.some((h) => h.id === 'mira');
        const hasGoro = state.party.some((h) => h.id === 'gorosuke');

        if (state.flags.anubis_ra_clear) {
            const lines = [];
            if (hasGald) lines.push({ sp: 'gald', name: 'ガルド', text: 'まさかあの太陽神王アヌビス・ラーまでブチのめすとはな……俺たち、もう世界最強のパーティだぜ!!' });
            if (hasPippin) lines.push({ sp: 'pippin', name: 'ピピン', text: 'へへっ、奥で手に入れた裏最強装備がヤバすぎるぜ!! また腕試ししたくなったら奥の残響と再戦しようぜ!!' });
            if (lines.length === 0) lines.push({ sp: 'braver', name: 'ブレイバー', text: 'やったぜ!! 太陽神王アヌビス・ラーを撃破して、滅砂の禁忌迷宮を完全制覇だ!!' });
            return lines;
        }
        if (avgLv < 28) {
            return [
                { sp: 'ceres', name: 'セレス', text: 'きゃあっ……ブ、ブレイバー！ 看板に『Lv.30未満進入不可』って書いてあった通り、ここの魔物すっごく強いわ!! 無理せず引き返して鍛えましょう……っ!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'うわっ、マジで別次元の強さだな!! まずは逃げ切って、Lv.30以上まで鍛えてからリベンジしようぜ!!' }
            ];
        }
        if (m === 'desert_ex_3f') {
            if (avgLv >= 38) {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'ここまで鍛え上げた今の私たちなら、最奥の『冥砂の太陽神王アヌビス・ラー』にも必ず勝てるわ!!' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ!! 癒やしの泉で全快にして、太陽神王との頂上決戦に決着をつけてやるぜ!!' }
                ];
            }
            return [
                { sp: 'ceres', name: 'セレス', text: 'いよいよ最奥よ……この先に『冥砂の太陽神王アヌビス・ラー』が待っているわ。癒やしの泉で万全にして、馬車の入れ替えも活かして挑みましょう!!' }
            ];
        }
        if (avgLv >= 38) {
            const lines = [];
            if (hasMira) lines.push({ sp: 'mira', name: 'ミラ', text: 'ずいぶん強くなったわね！ 禁忌迷宮の魔物たちとも堂々と渡り合えてるわ。この調子で最奥のアヌビス・ラーを倒しに行きましょう！' });
            else lines.push({ sp: 'ceres', name: 'セレス', text: '禁忌迷宮の魔物たちともすっかり互角以上に戦えるようになったわね！ 最奥の太陽神王まであと一歩よ♪' });
            lines.push({ sp: 'braver', name: 'ブレイバー', text: 'おうっ！ ここまで鍛えた俺たちの力、最奥の神王に見せつけてやろうぜ!!' });
            return lines;
        }
        const lines = [];
        if (hasMira) {
            lines.push({ sp: 'mira', name: 'ミラ', text: 'さすが『Lv.30未満進入不可』の禁忌迷宮……雑魚魔物まで本気で手強いわ！ でも経験値も破格だし、プラチナキングを狙って鍛えるには最高の場所ね！' });
        } else {
            lines.push({ sp: 'ceres', name: 'セレス', text: 'さすが『Lv.30未満進入不可』の禁忌迷宮、どの魔物も手強いわね！ しっかり回復しながらプラチナキングも狙って鍛えていきましょう！' });
        }
        if (hasGoro) {
            lines.push({ sp: 'gorosuke', name: 'ゴロスケ', text: '前衛ガピンチニナッタラ『🐴 いれかえ』デワシヲ出スゴロ!! 鉄壁ノ守リデ耐エ抜クゴロ!!' });
        }
        return lines;
    }

    window.DQ_MAPS_DESERT_EX = { MAPS, getPartyTalkDesertEx };
})();
