// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 超やり込み裏ダンジョン『紅蓮の鍛冶神殿』 (maps_vulcan_ex.js)
// Lv.45スタート適正・Lv.99育成対応・3大完全新作ギミック（溶岩タイド／星鉄鍛造クラフト／龍頭火炎砲＆耐熱シールド柱）
// 親父ゴウ・ボルク・亡きカインを繋ぐエピソード ＋ 2形態鍛冶神ボス『ヴルカヌス ➔ 紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ』!!
// ============================================================================
(function () {
    'use strict';

    const MAPS = {
        field_ch6_east: {
            id: 'field_ch6_east',
            name: '紅蓮の溶岩外縁（火山島東奥地）',
            bgm: 'volcano',
            encounter: 'field_ch6',
            encounterRate: 0.048, minEncounterSteps: 13,
            region: 'volcano',
            onEnter(s) {
                if (s.flags.vulcan_ex_intro || s.flags.vulcanus_clear) return null;
                s.flags.vulcan_ex_intro = true;
                const hasGald = s.party.some((h) => h.id === 'gald');
                const hasMira = s.party.some((h) => h.id === 'mira');
                const lines = [
                    { sp: 'braver', name: 'ブレイバー', text: 'すげぇ熱気と……奥から金床を打ち鳴らすような地鳴りが響いてくるぞ!! ここが親父とボルク師匠が昔挑んだっていう『紅蓮の鍛冶神殿』の入口か!!' }
                ];
                if (hasGald) {
                    lines.push({ sp: 'gald', name: 'ガルド', text: '……おいブレイバー、間違いねぇ。5年前、カインが生前に「最強の星鉄を求めて東の鍛冶神殿へ行った」って話してた場所だ……！' });
                }
                if (hasMira) {
                    lines.push({ sp: 'mira', name: 'ミラ', text: '兄さんがここに……？ ならなおさら、奥で何が待っているのか見届けなきゃね！' });
                }
                lines.push({ sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 親父の鍛冶魂とカインさんの想いが残る『紅蓮の鍛冶神殿』、俺たち全員で挑んでやろうぜ!!' });
                return lines;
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
                { x: 0,  y: 8, to: 'field_ch6',    tx: 27, ty: 8,  dir: 'left' },
                { x: 0,  y: 9, to: 'field_ch6',    tx: 27, ty: 9,  dir: 'left' },
                { x: 21, y: 2, to: 'vulcan_ex_1f', tx: 14, ty: 19, dir: 'up' }
            ],
            signs: [
                {
                    x: 16, y: 14,
                    title: '🪧 若き日のゴウ＆ボルクの落書き碑',
                    text: '『【鍛冶修行の記録】俺（ゴウ）とボルクで東の鍛冶神殿の入口まで来たが、あまりの熱気と番人の迫力に今日は撤退！ いつか俺の息子か弟子が星鉄の源流を制覇する日が来るといいな！ ――ゴウ＆ボルク』'
                },
                {
                    x: 16, y: 3,
                    title: '☠️ 危険警告看板（紅蓮の鍛冶神殿）',
                    prompt: '黒焦げの鉄板に燃え上がるドクロと交差した鍛冶槌、そして恐ろしい警告文が焼き付けられている……よく見てみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        fullPosterKey: 'crimson_forge_warn',
                        headline: '危険！立入厳禁 Lv.45未満 進入不可 紅蓮の鍛冶神殿'
                    }
                }
            ],
            chests: [
                { id: 'f6e_c1', x: 25, y: 9,  item: 'ygg_leaf',    msg: '溶岩外縁の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'f6e_c2', x: 4,  y: 12, item: 'magic_water', msg: '黒曜岩陰の宝箱から【まほうのせいすい】を見つけた！' }
            ],
            pots: [
                { id: 'f6e_p1', x: 24, y: 14, kind: 'pot', item: 'hi_herb', msg: '耐熱ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        vulcan_ex_1f: {
            id: 'vulcan_ex_1f',
            name: '🔥 紅蓮の鍛冶神殿 1F・灼熱の潮汐回廊',
            bgm: 'crimson_forge',
            encounter: 'vulcan_ex_1f',
            encounterRate: 0.064, minEncounterSteps: 9,
            forgeEmbers: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X::::::X:::::::::::::X::::::X',
                'X::::::X::::::U::::::X::::::X',
                'X::::::X:::::::::::::X::::::X',
                'X::::::X:::::::::::::X::::::X',
                'X:::~~~~~~XX:::::XX~~~~~~:::X',
                'X:::~~~~~~XX:::::XX~~~~~~:::X',
                'X:::~~~~~~XX:::::XX~~~~~~:::X',
                'X:::~~~~~~XX:::::XX~~~~~~:::X',
                'X:::::::XX:::::::::XX:::::::X',
                'X:::::::XX::V:::V::XX:::::::X',
                'X:::::::XX:::::::::XX:::::::X',
                'X~~~~:::XX:::::::::XX:::~~~~X',
                'X~~~~:::XX:::::::::XX:::~~~~X',
                'X~~~~:::XX:::::::::XX:::~~~~X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::P:::::::::::::X',
                'X::V::::::::::o::::::::::V::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXEXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'field_ch6_east', tx: 21, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'vulcan_ex_2f',   tx: 14, ty: 19, dir: 'up' }
            ],
            lavaTides: [
                { x: 5, y: 12, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 6, y: 12, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 7, y: 12, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 5, y: 13, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 6, y: 13, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 7, y: 13, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 5, y: 14, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 6, y: 14, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 7, y: 14, period: 8, floodLen: 2, phase: 0, safeX: 6, safeY: 15 },
                { x: 1, y: 6, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 2, y: 6, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 3, y: 6, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 1, y: 7, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 2, y: 7, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 3, y: 7, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 1, y: 8, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 2, y: 8, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 3, y: 8, period: 8, floodLen: 2, phase: 4, safeX: 2, safeY: 9 },
                { x: 12, y: 12, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 13, y: 12, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 14, y: 12, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 15, y: 12, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 16, y: 12, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 12, y: 13, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 13, y: 13, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 14, y: 13, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 15, y: 13, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 16, y: 13, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 12, y: 14, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 13, y: 14, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 14, y: 14, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 15, y: 14, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 16, y: 14, period: 8, floodLen: 2, phase: 2, safeX: 14, safeY: 15 },
                { x: 12, y: 5, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 13, y: 5, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 14, y: 5, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 15, y: 5, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 16, y: 5, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 12, y: 6, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 13, y: 6, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 14, y: 6, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 15, y: 6, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 16, y: 6, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 12, y: 7, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 13, y: 7, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 14, y: 7, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 15, y: 7, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 16, y: 7, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 12, y: 8, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 13, y: 8, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 14, y: 8, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 15, y: 8, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 16, y: 8, period: 9, floodLen: 2, phase: 5, safeX: 14, safeY: 9 },
                { x: 21, y: 12, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 22, y: 12, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 23, y: 12, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 21, y: 13, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 22, y: 13, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 23, y: 13, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 21, y: 14, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 22, y: 14, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 23, y: 14, period: 8, floodLen: 2, phase: 1, safeX: 22, safeY: 15 },
                { x: 25, y: 6, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 26, y: 6, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 27, y: 6, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 25, y: 7, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 26, y: 7, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 27, y: 7, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 25, y: 8, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 26, y: 8, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 },
                { x: 27, y: 8, period: 8, floodLen: 2, phase: 5, safeX: 26, safeY: 9 }
            ],
            signs: [
                {
                    x: 14, y: 16, title: '潮汐の刻碑',
                    text: '【灼熱の潮汐】『低い溶岩床は歩数とともに満ち引きを繰り返す。床に刻まれた残り歩数が尽きる前に高台の石床へ渡り切れ。』'
                }
            ],
            chests: [
                { id: 've1_c_aegis', x: 3,  y: 2,  item: 'a_vulcan_aegis', msg: 'おおおおおっ!! 北西高台の秘宝箱から究極神鎧【🛡️ ヴルカヌスの不滅神鎧（守+102・魔+32・特殊38%軽減・毒無効＆毎T HP+30）】を手に入れた!!' },
                { id: 've1_c_ne1',   x: 24, y: 2,  item: 'power_seed',     msg: '北東高台の宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 've1_c_ne2',   x: 26, y: 3,  medal: 1,               msg: '北東高台の宝箱から【小さなメダル】を発見した!!' },
                { id: 've1_c_sw',    x: 2,  y: 18, gold: 3800,             msg: '南西の宝箱から【3800G】を手に入れた!!' },
                { id: 've1_c_se',    x: 26, y: 18, item: 'ygg_leaf',       msg: '南東の宝箱から【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [
                { id: 've1_p1', x: 10, y: 18, kind: 'pot', item: 'magic_water', msg: '耐熱ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        vulcan_ex_2f: {
            id: 'vulcan_ex_2f',
            name: '🔥 紅蓮の鍛冶神殿 2F・原初の神炉回廊',
            bgm: 'crimson_forge',
            encounter: 'vulcan_ex_2f',
            encounterRate: 0.064, minEncounterSteps: 9,
            forgeEmbers: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'XXXGXXXXXXXXXXGXXXXXXXXXXGXXX',
                'X:::::::::::::::::::::::::::X',
                'X::~~~~~:::X:::::X:::~~~~~::X',
                'X::~~~~~:::X:::::X:::~~~~~::X',
                'X::::::::::X:::::X::::::::::X',
                'X::::::X:::::::::::::X::::::X',
                'X::::::X:::XX:::XX:::X::::::X',
                'X::::::X:::::::::::::X::::::X',
                'X::XX::::::X::P::X::::::XX::X',
                'X:::::::::::::::::::::::::::X',
                'X::::::::::X:::::X::::::::::X',
                'X::::::XXXXX:::::XXXXX::::::X',
                'X:::::::::::::o:::::::::::::X',
                'X::V:::::::::::::::::::::V::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXSXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'vulcan_ex_1f', tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'vulcan_ex_3f', tx: 14, ty: 19, dir: 'up' }
            ],
            doors: [
                {
                    id: 've2_forge_gate', x: 14, y: 4,
                    reqFlag: 've2_forge_solved', autoOpenFlag: 've2_forge_solved',
                    lockedMsg: '原初の封印扉だ……西の『溶鉱炉🔥』で赤熱星鉄を取り、中央の『神の金床🔨』で鍛え、東の『冷却槽💧』で焼き入れて【星鉄の楔】を3本完成させよ。',
                    openMsg: 'すでに3本の星鉄の楔で封印は解かれている！'
                },
                {
                    id: 've2_west_gate', x: 3, y: 4,
                    reqFlag: 've2_forge_solved', autoOpenFlag: 've2_forge_solved',
                    lockedMsg: '北西宝物庫の封印扉だ……【星鉄の楔】を3本鍛造すれば開かれる。',
                    openMsg: 'すでに北西宝物庫の封印は解かれている！'
                },
                {
                    id: 've2_east_gate', x: 25, y: 4,
                    reqFlag: 've2_forge_solved', autoOpenFlag: 've2_forge_solved',
                    lockedMsg: '北東宝物庫の封印扉だ……【星鉄の楔】を3本鍛造すれば開かれる。',
                    openMsg: 'すでに北東宝物庫の封印は解かれている！'
                }
            ],
            forgeStations: [
                { id: 've2_furn',   x: 3,  y: 14, kind: 'furnace', name: '原初の溶鉱炉', maxHeat: 26, needWedges: 3 },
                { id: 've2_anvil',  x: 14, y: 9,  kind: 'anvil',   name: '神の金床',     bonusHeat: 16, needWedges: 3 },
                { id: 've2_quench', x: 25, y: 14, kind: 'quench',  name: '聖水の冷却槽', needWedges: 3 }
            ],
            signs: [
                {
                    x: 14, y: 12, title: '鍛造の刻碑',
                    text: '【星鉄鍛造の試練】『西の炉🔥より赤熱の星鉄を取り、冷めぬうちに中央の金床🔨で打ち、東の冷却槽💧へ浸して焼き入れよ。三本の楔が揃う時、神炉の門は開かれん。』'
                }
            ],
            chests: [
                { id: 've2_c_rod',  x: 3,  y: 1,  item: 'w_prometheus_rod', msg: 'おおおおおっ!! 北西宝物庫から究極神杖【✨ 創炎の賢者杖（魔+82・攻+48・回復+55%）】を手に入れた!!' },
                { id: 've2_c_ne1',  x: 24, y: 1,  item: 'life_nut',         msg: '北東宝物庫から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 've2_c_ne2',  x: 26, y: 2,  item: 'ygg_leaf',         msg: '北東宝物庫から【せかいじゅの葉】を手に入れた!!' },
                { id: 've2_c_sw',   x: 1,  y: 19, item: 'magic_water',      msg: '南西の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 've2_c_se',   x: 27, y: 19, gold: 4200,               msg: '南東の宝箱から【4200G】を手に入れた!!' }
            ],
            pots: [
                { id: 've2_p1', x: 18, y: 18, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        vulcan_ex_3f: {
            id: 'vulcan_ex_3f',
            name: '🔥 紅蓮の鍛冶神殿 3F・業火の試練回廊',
            bgm: 'crimson_forge',
            encounter: 'vulcan_ex_3f',
            encounterRate: 0.064, minEncounterSteps: 9,
            forgeEmbers: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::X:::XX:::::::::XX:::X:::X',
                'X:::X:::::::::::::::::::X:::X',
                'X:::X:::XX:::::::::XX:::X:::X',
                'X:::::::XX:::::::::XX:::::::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::XX:::::::::XX:::::::X',
                'X:::::::XX:::::::::XX:::::::X',
                'X:::::::::::::::::::::::::::X',
                'X::XX:::::::::::::::::::XX::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXX:::::::X:::X:::::::XXXXX',
                'X:::::::::::::P:::::::::::::X',
                'X::V:::::::::::::::::::::V::X',
                'X:::::::::::::o:::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXSXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'vulcan_ex_2f',     tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'vulcan_ex_throne', tx: 11, ty: 17, dir: 'up' }
            ],
            flameJets: [
                { id: 'fj_w', x: 1, y: 11, dir: 'right', range: 10, period: 150, activeLen: 52, phase: 0 },
                { id: 'fj_e', x: 27, y: 11, dir: 'left', range: 10, period: 150, activeLen: 52, phase: 75 },
                { id: 'fj_m', x: 6, y: 8, dir: 'right', range: 16, period: 145, activeLen: 52, phase: 35 },
                { id: 'fj_n', x: 22, y: 5, dir: 'left', range: 16, period: 145, activeLen: 52, phase: 105 }
            ],
            shieldPillars: [
                { id: 'sp_w', x: 5, y: 13, minX: 5, maxX: 5, minY: 11, maxY: 13 },
                { id: 'sp_e', x: 23, y: 13, minX: 23, maxX: 23, minY: 11, maxY: 13 },
                { id: 'sp_m', x: 11, y: 10, minX: 11, maxX: 11, minY: 8, maxY: 10 },
                { id: 'sp_n', x: 17, y: 7, minX: 17, maxX: 17, minY: 5, maxY: 7 }
            ],
            signs: [
                {
                    x: 14, y: 15, title: '⚔️ 亡き騎士カインの刻印碑',
                    text: '『……王国騎士カイン、ここに至る。鍛冶巨神ヴルカヌスの炎に俺の剣は届かなかったが、いつか俺の親友ガルドと妹ミラ、そして新しき勇者が必ずこの神炉を超えてくれると信じる。――我が魂の戦斧を北西の宝壇に託す。』'
                }
            ],
            chests: [
                { id: 've3_c_axe',  x: 2,  y: 2,  item: 'w_kain_axe',  msg: 'おおおおおっ!! 北西宝壇から亡き親友の魂を継ぐ究極戦斧【🪓 誓いの星鉄戦斧（攻+138・守+24・会心+24%）】を手に入れた!!' },
                { id: 've3_c_med',  x: 6,  y: 2,  medal: 1,            msg: '北西宝壇から【小さなメダル】を発見した!!' },
                { id: 've3_c_pow',  x: 22, y: 2,  item: 'power_seed',  msg: '北東宝壇から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 've3_c_life', x: 26, y: 2,  item: 'life_nut',    msg: '北東宝壇から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 've3_c_ygg',  x: 2,  y: 18, item: 'ygg_leaf',    msg: '南西の宝箱から【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [
                { id: 've3_p1', x: 26, y: 18, kind: 'pot', item: 'magic_water', msg: '耐熱ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        vulcan_ex_throne: {
            id: 'vulcan_ex_throne',
            name: '🔥 紅蓮の鍛冶神殿 最奥・創炎の神炉座',
            bgm: 'crimson_forge',
            encounter: null,
            forgeEmbers: true,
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
                { x: 11, y: 18, to: 'vulcan_ex_3f', tx: 14, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'vet_c_sup1', x: 2,  y: 15, item: 'ygg_leaf',        msg: '決戦前の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'vet_c_sup2', x: 20, y: 15, item: 'magic_water',     msg: '決戦前の宝箱から【まほうのせいすい】を手に入れた!!' },
                { id: 'vet_c_sword', x: 8,  y: 2, item: 'w_solaris_blade', reqFlag: 'vulcanus_clear', lockedMsg: '創炎の鍛冶結界に守られて開かない！ まずは鍛冶巨神ヴルカヌスとの決着をつけよう！', msg: 'おおおおおっ!! 神炉座の黄金箱からアルカディア最強神剣【🔥 創炎の神剣ソラリス（攻+132・魔+48・会心+26%）】を手に入れた!!' },
                { id: 'vet_c_ring',  x: 14, y: 2, item: 'acc_forge_core',  reqFlag: 'vulcanus_clear', lockedMsg: '創炎の鍛冶結界に守られて開かない！ まずは鍛冶巨神ヴルカヌスとの決着をつけよう！', msg: 'おおおおおっ!! 神炉座の黄金箱から最高峰の秘宝【💍 創炎神の炉心リング（全能力+34・速+24・特殊32%軽減＆毎T HP+26）】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_boss_vulcanus', name: '紅蓮の鍛冶巨神 ヴルカヌス', x: 11, y: 5, sprite: 'boss_vulcanus1', wander: false,
                    hideIfFlag: 'vulcanus_clear',
                    talk(s) {
                        const hasGald = s.party.some((h) => h.id === 'gald');
                        const hasMira = s.party.some((h) => h.id === 'mira');
                        const intro = [
                            { sp: null, name: '紅蓮の鍛冶巨神 ヴルカヌス', text: 'ガァァァッ……よくぞ原初の神炉座まで辿り着いたな、若き星屑の勇者よ！ 我は星鉄の源流を司る鍛冶巨神『ヴルカヌス』!!' },
                            { sp: null, name: '紅蓮の鍛冶巨神 ヴルカヌス', text: 'かつて若き鍛冶屋ゴウとボルクが挑み、そして5年前には誇り高き騎士カインが「いつか俺の友が必ずここを超える」と誓いを遺していったこの神炉……' }
                        ];
                        if (hasGald) {
                            intro.push({ sp: 'gald', name: 'ガルド', text: 'カイン……お前、ここまで来て俺たちのことを信じて待っててくれたんだな……!! ヴルカヌス、俺がカインの誓いを果たして見せるぜ!!' });
                        }
                        if (hasMira) {
                            intro.push({ sp: 'mira', name: 'ミラ', text: '兄さんの想い、そしてガルドやみんなの絆――その熱さがあなたの神炉の炎に負けないこと、今ここで証明してあげるわ!!' });
                        }
                        intro.push(
                            { sp: 'braver', name: 'ブレイバー', text: '親父とボルク師匠の鍛冶魂、そしてカインさんの誓い――全部俺たちが背負って超えてみせるぜ!! 行くぞ鍛冶巨神ヴルカヌス!!' },
                            { sp: null, name: '紅蓮の鍛冶巨神 ヴルカヌス', text: 'ガハハハ!! 良い目だ!! ならば我が赤熱の剛槌と金床の盾で、貴様らの魂に焼きを入れてくれよう!! かかってこい!!' },
                            { action: 'boss_battle', enemyId: 'boss_vulcanus1', afterWin: [
                                { sp: null, name: '紅蓮の鍛冶巨神 ヴルカヌス', text: 'グオオオッ……!! 見事だ、我が黒曜の巨鎧を打ち砕くとは!! 魂の温度が最高潮に達したぞ……!!' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 24, mag: 10, sfx: 'crit' },
                                    { type: 'player_emote', text: '❗', frames: 32, wait: 16 }
                                ] },
                                { sp: null, name: '紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ', text: '――双煙突、全開放!! 四本の剛腕に双槌・溶岩大剣・星鉄の火ばさみを宿せし真の姿――『紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ』推参!!' },
                                { sp: null, name: '紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ', text: 'ゴウの息子よ、カインの友よ!! これぞ神話の頂点たる阿修羅の鍛造!! 貴様らのすべてを懸けて受け止めてみせよォォォ!!' },
                                { sp: 'ceres', name: 'セレス', text: 'すさまじい熱波と四本の腕……!! みんな、私の星光の祈りで全快近くまで癒やすわ！ 全員で阿修羅鍛冶神を打ち破りましょう!!（✨ 全員のHP・MPが大きく回復した!!）' },
                                { action: 'ceres_final_blessing' },
                                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! アルカディア最強の頂点決戦だ!! 俺たちの魂がどれほど熱いか、その四本の腕に叩き込んでやるぜ!! 行くぞおおおおっ!!' },
                                { action: 'boss_battle', enemyId: 'boss_vulcanus2', onWinFlag: 'vulcanus_clear', afterWin: [
                                    { action: 'cutscene', steps: [
                                        { type: 'shake', frames: 24, mag: 9, sfx: 'secret' },
                                        { type: 'player_emote', text: '✨', frames: 38, wait: 18 }
                                    ] },
                                    { sp: null, name: '紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ', text: 'ガハハハハ……!! 完敗だ!! まさかこの阿修羅鍛冶神の炉炎を真正面から打ち負かすとは……!!' },
                                    { sp: null, name: '紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ', text: 'ゴウよ、ボルクよ、そして誇り高き騎士カインよ――お前たちが託した未来は、どんな星鉄よりも強く、温かく、眩しい『最強の魂』として完成したぞ!!' },
                                    { sp: 'gald', name: 'ガルド', text: '……見たかカイン。俺たち、約束を果たしたぜ……!!' },
                                    { sp: null, name: '紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ', text: '奥の神炉壇に遺した『創炎の神剣ソラリス』と『創炎神の炉心リング』を受け取るがいい!! さらばだ、新しき時代の最強の英雄たちよ!!' },
                                    { sp: 'braver', name: 'ブレイバー', text: 'やったぁぁぁ!! 阿修羅鍛冶神ヴルカヌス＝アシュラを撃破したぞおおおっ!! 親父やボルク師匠にも報告しに行こうぜ!!' },
                                    { action: 'complete_vulcanus' }
                                ] }
                            ] }
                        );
                        return intro;
                    }
                },
                {
                    id: 'npc_vulcanus_rematch', name: '阿修羅鍛冶神の残響（再戦）', x: 11, y: 2, sprite: 'ghost', wander: false,
                    showIfFlag: 'vulcanus_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '阿修羅鍛冶神の残響', text: 'ガハハッ!! 再び『紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ』と魂を打ち合わせに来たか!! 望むところだ、全力でかかってこい!!' },
                            { action: 'boss_battle', enemyId: 'boss_vulcanus2', afterWin: [
                                { sp: null, name: '阿修羅鍛冶神の残響', text: 'ガハハハ!! 何度打ち合っても清々しい最高の一撃だ!! またいつでも鍛え合いに来いよ!!' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    function getPartyTalkVulcanEx(state) {
        const m = state.mapId;
        if (!m || (m !== 'field_ch6_east' && !m.startsWith('vulcan_ex_'))) return null;
        const fp = state.party.slice(0, 4);
        const avgLv = fp.length ? (fp.reduce((a, h) => a + (h.lv || 1), 0) / fp.length) : 1;
        const hasGald = state.party.some((h) => h.id === 'gald');
        const hasMira = state.party.some((h) => h.id === 'mira');

        if (state.flags.vulcanus_clear) {
            const lines = [];
            if (hasGald) lines.push({ sp: 'gald', name: 'ガルド', text: '阿修羅鍛冶神ヴルカヌスまでぶっ倒して、カインとの約束を完全に果たせたぜ……胸のつかえが全部スッと晴れた気分だ！' });
            else lines.push({ sp: 'ceres', name: 'セレス', text: '紅蓮の阿修羅鍛冶神まで打ち破るなんて、本当にすごいわブレイバー♪' });
            lines.push({ sp: 'braver', name: 'ブレイバー', text: 'おうっ!! アルカディアの親父やバルカンのボルク師匠にも報告しに行こうぜ!! オリハルコンキングでLv.99を目指すのも最高だな!!' });
            return lines;
        }
        if (m === 'field_ch6_east') {
            if (avgLv < 43) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '北東の『紅蓮の鍛冶神殿』の看板に『Lv.45未満進入不可』って書いてあるわ……！ まずは星暦神殿などで十分に鍛えてから挑みましょう！' }
                ];
            }
            return [
                { sp: 'braver', name: 'ブレイバー', text: 'この溶岩外縁の北東に、親父とボルク師匠も挑んだ『紅蓮の鍛冶神殿』があるぞ！ 中央の泉で回復して乗り込もうぜ!!' },
                hasGald ? { sp: 'gald', name: 'ガルド', text: 'カインが遺した想いが待ってるんだ……絶対に最奥まで辿り着くぞ!!' } : { sp: 'ceres', name: 'セレス', text: 'すごい熱気ね……準備万端で進みましょう！' }
            ];
        }
        if (avgLv < 43) {
            return [
                { sp: 'ceres', name: 'セレス', text: 'きゃっ……ここの魔物、今までのどの秘境よりも桁違いに強いわ!! 無理せずLv.45以上まで鍛えてから挑戦しましょう……っ!!' }
            ];
        }
        if (m === 'vulcan_ex_1f') {
            return [
                { sp: 'braver', name: 'ブレイバー', text: '1階は歩数ごとに溶岩が満ち引きする潮汐回廊だな！ 床の残り歩数を見ながら、満ち潮になる前に高台の石床へ駆け抜けようぜ!!' }
            ];
        }
        if (m === 'vulcan_ex_2f') {
            return [
                { sp: 'braver', name: 'ブレイバー', text: '2階は西の溶鉱炉🔥から赤熱星鉄を取って、冷める前に中央の金床🔨で打ち、東の冷却槽💧で焼き入れる鍛造試練だな！ 3本仕上げて封印扉を開こうぜ!!' }
            ];
        }
        if (m === 'vulcan_ex_3f') {
            const lines = [
                { sp: 'braver', name: 'ブレイバー', text: '3階は龍頭砲台の火炎ジェットが飛んでくるぞ！ 点線のレール上にある『🛡️黒曜の耐熱シールド柱』を炎の射線へ押し込めば、完全に遮断できるぜ!!' }
            ];
            if (hasMira) lines.push({ sp: 'mira', name: 'ミラ', text: '入口の刻印碑……兄さんが残してくれた想いを胸に、最奥の鍛冶巨神へ挑みましょう！' });
            return lines;
        }
        return [
            { sp: 'ceres', name: 'セレス', text: '最奥『創炎の神炉座』よ……目の前に『紅蓮の鍛冶巨神 ヴルカヌス』が待っているわ。物理攻撃に反撃する【🔥反撃】の構えに気をつけて、全力で挑みましょう!!' },
            { sp: 'braver', name: 'ブレイバー', text: 'ああ!! 癒やしの泉で全快にして、親父とカインさんの誓いを叩き込んでやるぜ!!' }
        ];
    }

    window.DQ_MAPS_VULCAN_EX = { MAPS, getPartyTalkVulcanEx };
})();
