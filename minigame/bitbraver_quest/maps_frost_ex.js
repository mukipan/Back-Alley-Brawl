// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 超やり込み裏ダンジョン『零度の蒼鏡宮』 (maps_frost_ex.js)
// Lv.35スタート適正・Lv.99育成対応・3大完全新作ギミック（薄氷＆落とし穴／光線ミラー／氷塊倉庫番＆氷トゲ罠）
// ミラ＆ゴロスケ新エピソード ＋ 2形態裏ボス『セラフィナ・ゼロ ➔ 蒼鏡の戦神 セラフィナ＝アルテマ』!!
// ============================================================================
(function () {
    'use strict';

    const MAPS = {
        // =====================================================================
        // 0. 極北の永久凍土（フロスト北峠：29×19 — 白銀の雪原の北拡張エリア！）
        // =====================================================================
        field_ch4_north: {
            id: 'field_ch4_north',
            name: '極北の永久凍土（フロスト北峠）',
            bgm: 'snow',
            encounter: 'field_ch4',
            encounterRate: 0.048, minEncounterSteps: 13,
            snowy: true,
            region: 'snow',
            onEnter(s) {
                if (s.flags.frost_ex_intro || s.flags.seraphina_clear) return null;
                s.flags.frost_ex_intro = true;
                const hasMira = s.party.some((h) => h.id === 'mira');
                const hasGoro = s.party.some((h) => h.id === 'gorosuke');
                const lines = [
                    { sp: 'ceres', name: 'セレス', text: 'うっ……北の山脈を越えた途端、肌を刺すような冷気と不思議な鐘みたいな音が響いてくるわ……！' }
                ];
                if (hasMira) {
                    lines.push({ sp: 'mira', name: 'ミラ', text: '……間違いないわ。この魔力は、私の先祖――300年前の『初代氷の賢者』の古文書に記されていた禁忌の氷宮……『零度の蒼鏡宮』よ！' });
                }
                if (hasGoro) {
                    lines.push({ sp: 'gorosuke', name: 'ゴロスケ', text: 'ワシノ記憶回路モ震エテルゴロ……!! 300年前、ヴァルゴスサマガ「モシ自分ガ闇ニ堕チタ時ハ、コノ星ゴト凍ラセテ止メテクレ」ト託シタ『最終抑止ノ天使』ガ目覚メテシマッタゴロ……!!' });
                }
                lines.push({ sp: 'braver', name: 'ブレイバー', text: '世界ごと凍らせる抑止装置だと!? ……北西の端にあるらしい『零度の蒼鏡宮』へ行って、そいつを止めてやろうぜ!!' });
                return lines;
            },
            grid: [
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
                '^^.XXXXX............#....^^^^',
                '^^.XXDXX...P.......###....^^^',
                '^^...,,,,,,........##......^^',
                '^....,,,,,,...^............^^',
                '^..#..,,,,...^^^...#....#...^',
                '^..##..,,,,...^...##...##...^',
                '^...#...,,,,.......#....P...^',
                '^........,,,,..o............^',
                '^...^.....,,,,.....#........^',
                '^..^^^....,,,,,...###.......^',
                '^...^.....,,,,,...##....^...^',
                '^.........,,,,,........^^^..^',
                '^^..#.....,,,,,...#.....^..^^',
                '^^..##....,,,,,..##........^^',
                '^^^.......,,,,,............^^',
                '^^^^....^..,,,,.....#....^^^^',
                '^^^^^......,,,,....##...^^^^^',
                '^^^^^^^^^^^^^^,,^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 14, y: 18, to: 'field_ch4',   tx: 16, ty: 1,  dir: 'down' },
                { x: 15, y: 18, to: 'field_ch4',   tx: 17, ty: 1,  dir: 'down' },
                { x: 5,  y: 2,  to: 'frost_ex_1f', tx: 14, ty: 19, dir: 'up' }
            ],
            signs: [
                {
                    x: 24, y: 7,
                    title: '🪧 凍りついた調査隊のメモ',
                    text: '【極北峠・調査記録】この峠の最北西に、300年前の雪崩で埋もれていた『零度の蒼鏡宮』が姿を現した。中央の湧き水で体を温めることはできるが、奥の氷宮は魔王城すら霞む極寒の魔境だ。半端な覚悟で近づくな！'
                },
                {
                    x: 11, y: 2,
                    title: '☠️ 危険警告看板（零度の蒼鏡宮）',
                    prompt: '氷柱の張り付いた木板に、砕けた氷のドクロと恐ろしい警告文が刻まれている……よく見てみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        fullPosterKey: 'frost_palace_warn',
                        headline: '危険！立入厳禁 Lv.35未満 進入不可 零度の蒼鏡宮'
                    }
                }
            ],
            chests: [
                { id: 'f4n_c1', x: 26, y: 11, item: 'ygg_leaf',    msg: '極北の雪原の宝箱から【せかいじゅの葉】を見つけた!!' },
                { id: 'f4n_c2', x: 25, y: 15, item: 'magic_water', msg: '雪陰の宝箱から【まほうのせいすい】を見つけた！' }
            ],
            pots: [
                { id: 'f4n_p1', x: 3, y: 13, kind: 'pot', item: 'hi_herb', msg: '凍ったツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 1. 零度の蒼鏡宮 1F・薄氷の亀裂回廊（29×21 — ★新ギミック①：崩れる薄氷＆地下氷牢落とし穴!!）
        // =====================================================================
        frost_ex_1f: {
            id: 'frost_ex_1f',
            name: '❄️ 零度の蒼鏡宮 1F・薄氷の亀裂回廊',
            bgm: 'frost_palace',
            encounter: 'frost_ex_1f',
            encounterRate: 0.065, minEncounterSteps: 9,
            auroraSnow: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::::::XX:XX:::::::::::X',
                'X~~:::~~XXXX:::::XXXX~~:::~~X',
                'X~~:::~~~~X:::::::X~~~~:::~~X',
                'X~~:::~~~~~~:::::~~~~~~:::~~X',
                'X~~:::~~~~~~:::::~~~~~~:::~~X',
                'X~~:::~~~~~~:::::~~~~~~:::~~X',
                'X~~:::~~~~~~:::::~~~~~~:::~~X',
                'X~~:::~~~~~~:::::~~~~~~:::~~X',
                'X~~:::~~~~X:::::::X~~~~:::~~X',
                'X:::::::XXXX:::::XXXX:::::::X',
                'X:::::::::::::o:::::::::::::X',
                'X::V:::::::::::::::V::::::::X',
                'X::::::X::::::P::::::X::::::X',
                'X::S:::X:::::::::::::X::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXEXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'field_ch4_north', tx: 5,  ty: 3,  dir: 'down' },
                { x: 3,  y: 18, to: 'frost_ex_b1',     tx: 12, ty: 16, dir: 'up' },
                { x: 14, y: 2,  to: 'frost_ex_2f',     tx: 14, ty: 19, dir: 'up' }
            ],
            thinIce: [
                { x: 3, y: 6, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 6, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 6, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 3, y: 7, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 7, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 7, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 3, y: 8, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 8, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 8, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 3, y: 9, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 9, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 9, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 3, y: 10, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 10, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 10, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 3, y: 11, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 11, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 11, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 3, y: 12, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 12, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 12, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 3, y: 13, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 4, y: 13, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 5, y: 13, fallTo: 'frost_ex_b1', tx: 3, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 西の薄氷が砕け、封印された地下氷牢の西独房へ落下した!!' },
                { x: 12, y: 8, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 13, y: 8, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 14, y: 8, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 15, y: 8, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 16, y: 8, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 12, y: 9, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 13, y: 9, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 14, y: 9, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 15, y: 9, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 16, y: 9, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 12, y: 10, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 13, y: 10, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 14, y: 10, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 15, y: 10, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 16, y: 10, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 12, y: 11, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 13, y: 11, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 14, y: 11, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 15, y: 11, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 16, y: 11, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 12, y: 12, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 13, y: 12, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 14, y: 12, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 15, y: 12, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 16, y: 12, fallTo: 'frost_ex_b1', tx: 12, ty: 6, dir: 'down', msg: '❄️ ガシャーン!! 薄氷が砕けて地下氷牢の中央広間へ落下した!!' },
                { x: 23, y: 6, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 6, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 6, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 23, y: 7, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 7, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 7, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 23, y: 8, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 8, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 8, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 23, y: 9, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 9, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 9, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 23, y: 10, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 10, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 10, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 23, y: 11, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 11, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 11, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 23, y: 12, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 12, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 12, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 23, y: 13, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 24, y: 13, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' },
                { x: 25, y: 13, fallTo: 'frost_ex_b1', tx: 21, ty: 6, dir: 'up', msg: '❄️ ガシャーン!! 東の薄氷が砕け、封印された地下氷牢の書庫へ落下した!!' }
            ],
            signs: [
                {
                    x: 14, y: 17, title: '薄氷の刻碑',
                    text: '【亀裂の薄氷】『薄氷は一度踏めばヒビが入り、離れれば砕け落ちる。砕けた穴に踏み込めば、下の地下氷牢へと落ちるだろう……だが、落ちた先にしか辿り着けぬ記憶と秘宝もまた眠っている。』'
                }
            ],
            chests: [
                { id: 'fe1_c_nw', x: 2,  y: 2,  item: 'power_seed', msg: '北西の氷壇から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'fe1_c_ne', x: 26, y: 2,  item: 'life_nut',   msg: '北東の氷壇から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'fe1_c_sw', x: 1,  y: 15, item: 'ygg_leaf',   msg: '南西の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fe1_c_se', x: 27, y: 15, gold: 1600,         msg: '南東の氷箱から【1600G】を手に入れた!!' }
            ],
            pots: [
                { id: 'fe1_p1', x: 26, y: 18, kind: 'pot', item: 'magic_water', msg: '氷のツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 2. 零度の蒼鏡宮 B1F・封印された地下氷牢（25×19 — ★300年前の古日記＆蒼鏡のイージス盾!!）
        // =====================================================================
        frost_ex_b1: {
            id: 'frost_ex_b1',
            name: '❄️ 零度の蒼鏡宮 B1F・封印された地下氷牢',
            bgm: 'frost_palace',
            encounter: 'frost_ex_b1',
            encounterRate: 0.064, minEncounterSteps: 9,
            auroraSnow: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::X:::::::::::X:::::X',
                'X:::::X:::::::::::X::P::X',
                'X:::::X:::V:::V:::X:::::X',
                'X:::::X:::::::::::X:::::X',
                'X:::::X:::::::::::X:::::X',
                'X:::::X:::::::::::X:::::X',
                'X:::::X::XX:::XX::X:::::X',
                'X:::::X:::::::::::X:::::X',
                'X:::::X:::::o:::::X:::::X',
                'X:::::X:::::::::::X:::::X',
                'X:::::X:::::::::::X:::::X',
                'XXXXXXX:::::::::::XXXXXXX',
                'XXXXXXX:::::::::::XXXXXXX',
                'XXXXXXX::V:::::V::XXXXXXX',
                'XXXXXXX:::::::::::XXXXXXX',
                'XXXXXXX:::::::::::XXXXXXX',
                'XXXXXXXXXXXXUXXXXXXXXXXXX',
                'XXXXXXXXXXXXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 12, y: 17, to: 'frost_ex_1f', tx: 4, ty: 18, dir: 'right' }
            ],
            warpPads: [
                { id: 'feb1_w_ret', x: 3,  y: 10, toX: 9,  toY: 13, color: 'cyan',   badge: '戻', label: '地下氷牢・中央広間' },
                { id: 'feb1_e_ret', x: 21, y: 10, toX: 15, toY: 13, color: 'silver', badge: '戻', label: '地下氷牢・中央広間' }
            ],
            signs: [
                {
                    x: 21, y: 2, title: '📖 初代氷の賢者の古日記（300年前）',
                    text: '『……勇者ヴァルゴス様は、境界の闇に蝕まれ始めた自らの手を震わせながら私に頼んだ。「もし俺が人の心を失い世界を滅ぼす魔王と化したら、星ごと絶対零度で凍らせてでも止めてくれ」と。私は泣きながら蒼鏡の熾天使【セラフィナ・ゼロ】を創り上げた。……願わくば、いつの日か彼女を起動させずに済む未来の勇者が現れんことを。』'
                }
            ],
            chests: [
                { id: 'feb1_c_aegis', x: 2,  y: 2,  item: 's_mirror_aegis', msg: 'おおおおっ!! 西独房の秘宝箱から究極の盾【🛡️ 蒼鏡のイージス盾（守+44・特殊28%軽減）】を手に入れた!!' },
                { id: 'feb1_c_med',   x: 5,  y: 3,  medal: 1,               msg: '西独房の宝箱から【小さなメダル】を発見した!!' },
                { id: 'feb1_c_ygg',   x: 22, y: 3,  item: 'ygg_leaf',       msg: '東書庫の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'feb1_c_life',  x: 12, y: 2,  item: 'life_nut',       msg: '中央広間最奥の宝箱から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' }
            ],
            pots: [
                { id: 'feb1_p1', x: 8,  y: 15, kind: 'pot', item: 'magic_water', msg: '氷牢のツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 3. 零度の蒼鏡宮 2F・蒼鏡のオーロラ回廊（29×21 — ★新ギミック②：リアルタイム光線反射ミラーパズル!!）
        // =====================================================================
        frost_ex_2f: {
            id: 'frost_ex_2f',
            name: '❄️ 零度の蒼鏡宮 2F・蒼鏡のオーロラ回廊',
            bgm: 'frost_palace',
            encounter: 'frost_ex_2f',
            encounterRate: 0.065, minEncounterSteps: 9,
            auroraSnow: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'XXXGXXXXXXXXXXGXXXXXXXXXXGXXX',
                'X:::::::::::X:::X:::::::::::X',
                'X:::::::::::X:::X:::::::::::X',
                'X::V::::::::X:::X:::::::::::X',
                'X:::::::::::X:::X:::::::::::X',
                'X:::::V:::::X:::X::::::::V::X',
                'X:::::::::::X:P:X:::::::::::X',
                'X::V::::::::X:::X::::::::V::X',
                'X:::::::::::X:::X:::::::::::X',
                'X:::::::::::X:::X:::::::::::X',
                'X:::::::::::X:::X:::::::::::X',
                'X:::::::::::X:::X:::::::::::X',
                'XXXXX:::XXXX:::::XXXX:::XXXXX',
                'X:::::::::::::o:::::::::::::X',
                'X::XX:::::::::::::::::::XX::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXSXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'frost_ex_1f', tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'frost_ex_3f', tx: 14, ty: 19, dir: 'up' }
            ],
            doors: [
                {
                    id: 'fe2_center_gate', x: 14, y: 4,
                    reqFlag: 'fe2_lasers_solved', autoOpenFlag: 'fe2_lasers_solved',
                    lockedMsg: '蒼鏡の封印扉が3階への階段を閉ざしている……東西それぞれのオーロラ光線を氷の鏡で反射させ、2つの受光プリズムへ同時に届けよ。',
                    openMsg: 'すでに蒼鏡の封印は解かれている！'
                },
                {
                    id: 'fe2_west_gate', x: 3, y: 4,
                    reqFlag: 'fe2_lasers_solved', autoOpenFlag: 'fe2_lasers_solved',
                    lockedMsg: '北西の秘宝庫の封印扉だ……東西2つの受光プリズムへオーロラ光線を届けよ。',
                    openMsg: 'すでに北西宝物庫の封印は解かれている！'
                },
                {
                    id: 'fe2_east_gate', x: 25, y: 4,
                    reqFlag: 'fe2_lasers_solved', autoOpenFlag: 'fe2_lasers_solved',
                    lockedMsg: '北東の秘宝庫の封印扉だ……東西2つの受光プリズムへオーロラ光線を届けよ。',
                    openMsg: 'すでに北東宝物庫の封印は解かれている！'
                }
            ],
            laserSources: [
                { id: 'fe2_src_w', x: 1,  y: 14, dir: 'right', color: '#38bdf8' },
                { id: 'fe2_src_e', x: 27, y: 14, dir: 'left',  color: '#c084fc' }
            ],
            mirrors: [
                // 西ホール（5枚の回転ミラー・初期状態は未開通）
                { id: 'fe2_mw1', x: 4,  y: 14, orient: '\\' },
                { id: 'fe2_mw2', x: 4,  y: 8,  orient: '\\' },
                { id: 'fe2_mw3', x: 8,  y: 8,  orient: '/' },
                { id: 'fe2_mw4', x: 8,  y: 12, orient: '/' },
                { id: 'fe2_mw5', x: 10, y: 12, orient: '\\' },
                // 東ホール（5枚の回転ミラー・初期状態は未開通）
                { id: 'fe2_me1', x: 24, y: 14, orient: '/' },
                { id: 'fe2_me2', x: 24, y: 7,  orient: '/' },
                { id: 'fe2_me3', x: 19, y: 7,  orient: '\\' },
                { id: 'fe2_me4', x: 19, y: 12, orient: '/' },
                { id: 'fe2_me5', x: 22, y: 12, orient: '\\' }
            ],
            laserTargets: [
                {
                    id: 'fe2_tg_w', x: 10, y: 6, name: '西の受光プリズム',
                    flagKey: 'fe2_lasers_solved', doorId: 'fe2_center_gate',
                    completeMsg: '🌈 東西2条のオーロラ光線が受光プリズムを完全に貫いた!! 3階への門と東西の秘宝庫が一斉に開かれた!!'
                },
                {
                    id: 'fe2_tg_e', x: 22, y: 6, name: '東の受光プリズム',
                    flagKey: 'fe2_lasers_solved', doorId: 'fe2_west_gate',
                    completeMsg: '🌈 東西2条のオーロラ光線が受光プリズムを完全に貫いた!! 3階への門と東西の秘宝庫が一斉に開かれた!!'
                }
            ],
            signs: [
                {
                    x: 14, y: 10, title: '蒼鏡の石碑',
                    text: '【光線反射の試練】『氷の鏡を調べれば角度が90度変わる。東西二つの発射台より放たれるオーロラ光線を、それぞれの受光プリズムへ同時に導け。』'
                }
            ],
            chests: [
                { id: 'fe2_c_armor', x: 3,  y: 1,  item: 'a_aurora_robe', msg: 'おおおおおっ!! 北西秘宝庫から究極の聖鎧【🌌 蒼鏡のオーロラ聖鎧（守+72・魔+22・特殊30%軽減＆毎T HP+18）】を手に入れた!!' },
                { id: 'fe2_c_ne1',   x: 24, y: 1,  item: 'ygg_leaf',      msg: '北東秘宝庫から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fe2_c_ne2',   x: 26, y: 2,  medal: 1,              msg: '北東秘宝庫から【小さなメダル】を発見した!!' },
                { id: 'fe2_c_sw',    x: 1,  y: 19, item: 'magic_water',   msg: '南西の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'fe2_c_se',    x: 27, y: 19, gold: 2000,            msg: '南東の宝箱から【2000G】を手に入れた!!' }
            ],
            pots: [
                { id: 'fe2_p1', x: 17, y: 18, kind: 'pot', item: 'hi_herb', msg: '氷のツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 4. 零度の蒼鏡宮 3F・凍土の歯車回廊（29×21 — ★新ギミック③：氷塊倉庫番＆周期・氷トゲ罠!!）
        // =====================================================================
        frost_ex_3f: {
            id: 'frost_ex_3f',
            name: '❄️ 零度の蒼鏡宮 3F・凍土の歯車回廊',
            bgm: 'frost_palace',
            encounter: 'frost_ex_3f',
            encounterRate: 0.065, minEncounterSteps: 9,
            auroraSnow: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'XXXXXXXXXXXXX:::XXXXXXXXXXXXX',
                'XXXXXXXXXXXXXX:XXXXXXXXXXXXXX',
                'X::::::XXXXXXXGXXXXXXX::::::X',
                'X::::::XX:::X:::X:::XX::::::X',
                'X::::::XX:::::::::::XX::::::X',
                'X::::::XX::X:::::X::XX::::::X',
                'X::o:::XX:::::::::::XX::::::X',
                'X::::::XX:::::X:::::XX::::::X',
                'X::::::XX:::::::::::XX::::::X',
                'X::::::XXXXXXX:XXXXXXX::::::X',
                'X::::::::::P:::::V::::::::::X',
                'XXX:::XXXXX:::::::XXXXX:::XXX',
                'X::::::X:::::::::::::X::::::X',
                'X::XX:::::::::::::::::::XX::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXSXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'frost_ex_2f',      tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'frost_ex_sanctum', tx: 11, ty: 17, dir: 'up' }
            ],
            doors: [
                {
                    id: 'fe3_soko_gate', x: 14, y: 6,
                    reqFlag: 'fe3_blocks_solved', autoOpenFlag: 'fe3_blocks_solved',
                    lockedMsg: '凍土の封印扉だ……この部屋の2つの『氷塊ブロック』を押して、奥の2つの光る台座へ収めよ。',
                    openMsg: 'すでに凍土の封印扉は開かれている！'
                }
            ],
            pushBlocks: [
                { id: 'fe3_blk1', x: 12, y: 10 },
                { id: 'fe3_blk2', x: 16, y: 10 }
            ],
            blockTargets: [
                { id: 'fe3_bt1', x: 10, y: 7, flagKey: 'fe3_blocks_solved', doorId: 'fe3_soko_gate', completeMsg: '✨ 2つの氷塊が台座にぴったり収まり、最奥『蒼鏡の聖域』へ続く封印扉が開かれた!!' },
                { id: 'fe3_bt2', x: 18, y: 7, flagKey: 'fe3_blocks_solved', doorId: 'fe3_soko_gate', completeMsg: '✨ 2つの氷塊が台座にぴったり収まり、最奥『蒼鏡の聖域』へ続く封印扉が開かれた!!' }
            ],
            spikeTraps: [
                { x: 11, y: 17, period: 140, activeLen: 42, phase: 70, dmgPct: 0.14 },
                { x: 11, y: 16, period: 140, activeLen: 42, phase: 0, dmgPct: 0.14 },
                { x: 12, y: 17, period: 140, activeLen: 42, phase: 0, dmgPct: 0.14 },
                { x: 12, y: 16, period: 140, activeLen: 42, phase: 70, dmgPct: 0.14 },
                { x: 13, y: 17, period: 140, activeLen: 42, phase: 70, dmgPct: 0.14 },
                { x: 13, y: 16, period: 140, activeLen: 42, phase: 0, dmgPct: 0.14 },
                { x: 14, y: 17, period: 140, activeLen: 42, phase: 0, dmgPct: 0.14 },
                { x: 14, y: 16, period: 140, activeLen: 42, phase: 70, dmgPct: 0.14 },
                { x: 15, y: 17, period: 140, activeLen: 42, phase: 70, dmgPct: 0.14 },
                { x: 15, y: 16, period: 140, activeLen: 42, phase: 0, dmgPct: 0.14 },
                { x: 16, y: 17, period: 140, activeLen: 42, phase: 0, dmgPct: 0.14 },
                { x: 16, y: 16, period: 140, activeLen: 42, phase: 70, dmgPct: 0.14 },
                { x: 17, y: 17, period: 140, activeLen: 42, phase: 70, dmgPct: 0.14 },
                { x: 17, y: 16, period: 140, activeLen: 42, phase: 0, dmgPct: 0.14 },
                { x: 23, y: 13, period: 130, activeLen: 40, phase: 0, dmgPct: 0.15 },
                { x: 24, y: 13, period: 130, activeLen: 40, phase: 0, dmgPct: 0.15 },
                { x: 25, y: 13, period: 130, activeLen: 40, phase: 0, dmgPct: 0.15 },
                { x: 23, y: 11, period: 130, activeLen: 40, phase: 45, dmgPct: 0.15 },
                { x: 24, y: 11, period: 130, activeLen: 40, phase: 45, dmgPct: 0.15 },
                { x: 25, y: 11, period: 130, activeLen: 40, phase: 45, dmgPct: 0.15 },
                { x: 23, y: 9, period: 130, activeLen: 40, phase: 90, dmgPct: 0.15 },
                { x: 24, y: 9, period: 130, activeLen: 40, phase: 90, dmgPct: 0.15 },
                { x: 25, y: 9, period: 130, activeLen: 40, phase: 90, dmgPct: 0.15 },
                { x: 13, y: 4, period: 120, activeLen: 38, phase: 0, dmgPct: 0.16 },
                { x: 14, y: 4, period: 120, activeLen: 38, phase: 0, dmgPct: 0.16 },
                { x: 15, y: 4, period: 120, activeLen: 38, phase: 0, dmgPct: 0.16 }
            ],
            signs: [
                {
                    x: 11, y: 14, title: '凍土の石碑',
                    resetBlocks: true,
                    text: '【氷塊の試練】『二つの氷塊ブロックを押し、北の二つの台座へ収めよ。（調べると氷塊が初期位置へ戻る）』'
                }
            ],
            chests: [
                { id: 'fe3_c_rod',  x: 3,  y: 7,  item: 'w_aurora_rod', msg: 'おおおおおっ!! 西小部屋の宝箱から究極の魔杖【❄️ 蒼鏡のオーロラ大杖（魔+64＆回復+45%）】を手に入れた!!' },
                { id: 'fe3_c_pow',  x: 24, y: 7,  item: 'power_seed',   msg: '氷トゲの奥の宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'fe3_c_life', x: 26, y: 7,  item: 'life_nut',     msg: '氷トゲの奥の宝箱から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'fe3_c_ygg',  x: 2,  y: 18, item: 'ygg_leaf',     msg: '南西の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fe3_c_mw',   x: 26, y: 18, item: 'magic_water',  msg: '南東の宝箱から【まほうのせいすい】を手に入れた！' }
            ],
            pots: [
                { id: 'fe3_p1', x: 2, y: 12, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 5. 零度の蒼鏡宮 最奥・蒼鏡の聖域（23×19 — ★セラフィナ2連戦＆感動エピソード＆裏最強報酬!!）
        // =====================================================================
        frost_ex_sanctum: {
            id: 'frost_ex_sanctum',
            name: '❄️ 零度の蒼鏡宮 最奥・蒼鏡の聖域',
            bgm: 'frost_palace',
            encounter: null,
            auroraSnow: true,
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
                { x: 11, y: 18, to: 'frost_ex_3f', tx: 14, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'fes_c_sup1', x: 2,  y: 15, item: 'ygg_leaf',        msg: '決戦前の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fes_c_sup2', x: 20, y: 15, item: 'magic_water',     msg: '決戦前の宝箱から【まほうのせいすい】を手に入れた!!' },
                // ★セラフィナ第2形態撃破後のみ獲得できる裏最強報酬2種（1マス通路＋reqFlagの二重ガード！）
                { id: 'fes_c_lance', x: 8,  y: 2, item: 'w_zero_lance',    reqFlag: 'seraphina_clear', lockedMsg: '蒼鏡の絶対零度結界に守られて開かない！ まずはセラフィナとの決着をつけよう！', msg: 'おおおおおっ!! 聖域の黄金箱から蒼鏡究極槍【⚔️ 零度の星晶ハルバード（攻+96・魔+26・会心+18%）】を手に入れた!!' },
                { id: 'fes_c_wing',  x: 14, y: 2, item: 'acc_seraph_wing', reqFlag: 'seraphina_clear', lockedMsg: '蒼鏡の絶対零度結界に守られて開かない！ まずはセラフィナとの決着をつけよう！', msg: 'おおおおおっ!! 聖域の黄金箱から最強の証【👼 熾天使の六翼ブローチ（全能力+20・速+14・特殊24%軽減＆毎T HP+16）】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                // ★1マス通路 (11,5) を完全に塞ぐ：セラフィナ第1形態 ➔ 覚醒カットシーン ➔ 第2形態・戦神アルテマ!!
                {
                    id: 'npc_boss_seraphina', name: '零度の蒼鏡熾天使 セラフィナ・ゼロ', x: 11, y: 5, sprite: 'boss_seraphina1', wander: false,
                    hideIfFlag: 'seraphina_clear',
                    talk(s) {
                        const hasMira = s.party.some((h) => h.id === 'mira');
                        const hasGoro = s.party.some((h) => h.id === 'gorosuke');
                        const intro = [
                            { sp: null, name: '零度の蒼鏡熾天使 セラフィナ・ゼロ', text: '……300年ノ静寂ヲ越エ、蒼鏡ノ聖域マデ辿リ着イタ人間タチヨ。我ハ初代氷ノ賢者ト先代勇者ヴァルゴスガ遺セシ最終抑止装置『セラフィナ・ゼロ』。' },
                            { sp: null, name: '零度の蒼鏡熾天使 セラフィナ・ゼロ', text: '境界ノ揺ラギヲ検知セリ……再び悲劇ト闇ガ世界ヲ覆ウ前ニ、コノ星スベテヲ永遠ノ絶対零度デ凍結・保護スルノガ、我ニ課セラレタ哀シキ使命ナリ。' }
                        ];
                        if (hasMira) {
                            intro.push({ sp: 'mira', name: 'ミラ', text: '待って、セラフィナ!! 私は300年前にあなたを創った初代氷の賢者の末裔よ！ 地下氷牢のご先祖様の日記も読んだわ――ご先祖様も、本当はあなたに世界を凍らせてほしくなんかなかったの!!' });
                        }
                        if (hasGoro) {
                            intro.push({ sp: 'gorosuke', name: 'ゴロスケ', text: 'ソウダゴロ!! ヴァルゴスサマノ300年ノ闇モ、モウ俺タチガ星屑ノ光デ救イ出シタゴロ!! 世界ヲ凍ラセル必要ハナイゴロ!!' });
                        }
                        intro.push(
                            { sp: 'braver', name: 'ブレイバー', text: '凍らせた永遠なんて誰も望んじゃいねぇ!! 俺たちの未来は、俺たち自身の力で守り抜いてみせるぜ!!' },
                            { sp: null, name: '零度の蒼鏡熾天使 セラフィナ・ゼロ', text: '……ナラバ証明シテミセヨ、若キ星屑ノ勇者ヨ。ソノ光ガ闇ニ屈セヌ本物デアルコトヲ、我が蒼鏡ノ翼ヲモッテ測ロウ!!' },
                            { action: 'boss_battle', enemyId: 'boss_seraphina1', afterWin: [
                                { sp: null, name: '零度の蒼鏡熾天使 セラフィナ・ゼロ', text: '……嗚呼……何ト温カク、真っ直グナ光ダ……300年間、我ヲ縛リ続ケテヰタ「抑止ノ氷鎖」ガ、今砕ケ散ッテイグ……' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 20, mag: 8, sfx: 'secret' },
                                    { type: 'player_emote', text: '❗', frames: 32, wait: 16 }
                                ] },
                                { sp: null, name: '蒼鏡の戦神 セラフィナ＝アルテマ', text: '――抑止ノ鎖ハ解カレタ。今コノ瞬間、我ハ悲シキ氷ノ人形デハナイ……純粋ナル『蒼鏡の戦神 セラフィナ＝アルテマ』トシテ覚醒セン!!' },
                                { sp: null, name: '蒼鏡の戦神 セラフィナ＝アルテマ', text: '星屑ノ勇者トソノ仲間タチヨ!! コノ星ノ未来ヲ託スニ相応シキ最強ノ魂カ――戦神ノ全開放ノ翼ト六本ノ聖剣デ、最後ノ祝福（試練）ヲ授ケヨウ!!' },
                                { sp: 'ceres', name: 'セレス', text: 'なんて神々しい光……!! みんな、私の祈りで傷を癒やすわ！ 全力で戦神セラフィナの想いに応えましょう!!（✨ 全員のHP・MPが大きく回復した!!）' },
                                { action: 'ceres_final_blessing' },
                                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 望むところだ戦神セラフィナ!! 俺たちの全力、その身に刻み込んでやるぜ!! 行くぞおおおっ!!' },
                                { action: 'boss_battle', enemyId: 'boss_seraphina2', onWinFlag: 'seraphina_clear', afterWin: [
                                    { action: 'cutscene', steps: [
                                        { type: 'shake', frames: 20, mag: 7, sfx: 'secret' },
                                        { type: 'player_emote', text: '✨', frames: 36, wait: 18 }
                                    ] },
                                    { sp: null, name: '蒼鏡の戦神 セラフィナ＝アルテマ', text: '……見事ダッタ、星屑ノ勇者ブレイバー、ソシテ優シキ仲間タチヨ。初代賢者様トヴァルゴス様ガ夢見タ未来ハ、確カニココニ在ッタノダナ……' },
                                    { sp: null, name: '蒼鏡の戦神 セラフィナ＝アルテマ', text: 'モウ、コノ星ヲ凍ラセル必要ハナイ。奥ノ祭壇ニ遺シタ我が槍ト六翼ノ証ヲ授ケヨウ。……アリガトウ。300年ノ孤独ガ、ヨウヤク温カナ光ニ溶ケテユク……' },
                                    { sp: 'ceres', name: 'セレス', text: '……セラフィナ、最後に涙みたいに綺麗なオーロラを残して眠りについたわね……どうか安らかに。' },
                                    { sp: 'braver', name: 'ブレイバー', text: 'ああ、俺たちが絶対にこの世界を守り続けるからな。……よし、奥の祭壇でセラフィナが託してくれた秘宝を受け取ろうぜ！' },
                                    { action: 'complete_seraphina' }
                                ] }
                            ] }
                        );
                        return intro;
                    }
                },
                // ★撃破後の再戦結晶（奥の祭壇中央 (11,2) — 左右の宝箱を塞がない！）
                {
                    id: 'npc_seraphina_rematch', name: '蒼鏡の戦神結晶（再戦）', x: 11, y: 2, sprite: 'ghost', wander: false,
                    showIfFlag: 'seraphina_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '戦神セラフィナの残響', text: 'おお、新しき時代の最強の勇者たちよ。再び『蒼鏡の戦神 セラフィナ＝アルテマ』と刃を交えに来たか？ ならば全力の祝福を授けよう!!' },
                            { action: 'boss_battle', enemyId: 'boss_seraphina2', afterWin: [
                                { sp: null, name: '戦神セラフィナの残響', text: 'ふふ……何度戦っても揺るがぬ、眩しき絆の光だ。またいつでも挑みに来るがいい！' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    function getPartyTalkFrostEx(state) {
        const m = state.mapId;
        if (!m || (m !== 'field_ch4_north' && !m.startsWith('frost_ex_'))) return null;
        const fp = state.party.slice(0, 4);
        const avgLv = fp.length ? (fp.reduce((a, h) => a + (h.lv || 1), 0) / fp.length) : 1;
        const hasMira = state.party.some((h) => h.id === 'mira');
        const hasGoro = state.party.some((h) => h.id === 'gorosuke');

        if (state.flags.seraphina_clear) {
            const lines = [
                { sp: 'ceres', name: 'セレス', text: '蒼鏡の戦神セラフィナの哀しい使命を解き放ってあげられて、本当によかったわね……オーロラもどこか優しく見えるわ♪' }
            ];
            if (hasMira) {
                lines.push({ sp: 'mira', name: 'ミラ', text: '300年前のご先祖様も、きっと喜んでくれてるわ。……ねぇ、もっと腕試ししたくなったら最奥の結晶で戦神セラフィナと再戦できるわよ！' });
            } else {
                lines.push({ sp: 'braver', name: 'ブレイバー', text: 'おうっ！ レベル99目指してダイヤモンドキングを狩るのもよし、戦神セラフィナと再戦するのも最高だぜ!!' });
            }
            return lines;
        }
        if (m === 'field_ch4_north') {
            if (avgLv < 33) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '北西の『零度の蒼鏡宮』の看板に『Lv.35未満進入不可』って書いてあるわ……！ まずは十分にレベルを上げてから挑みましょう！' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ、ここは極北の超危険エリアだな！ しっかり鍛えてから乗り込もうぜ！' }
                ];
            }
            return [
                { sp: 'braver', name: 'ブレイバー', text: 'この北峠の最北西に『零度の蒼鏡宮』があるぞ！ 300年前の抑止天使セラフィナ・ゼロを止めに行くぞみんな!!' },
                { sp: 'ceres', name: 'セレス', text: '中央の泉でいつでも回復できるから、万全の状態で挑みましょうね！' }
            ];
        }
        if (avgLv < 33) {
            return [
                { sp: 'ceres', name: 'セレス', text: 'ひゃっ……この氷宮の魔物、滅砂の迷宮よりもっと強いわ!! 無理せず引き返してLv.35以上まで鍛えましょう……っ!!' }
            ];
        }
        if (m === 'frost_ex_sanctum') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'ここが最奥『蒼鏡の聖域』……目の前に『セラフィナ・ゼロ』が待っているわ。魔法を跳ね返す【🪞反射】バリアに気をつけて、物理攻撃も混ぜて戦いましょう!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'よしっ、癒やしの泉で全快にして、300年の孤独に終止符を打ってやるぜ!!' }
            ];
        }
        if (m === 'frost_ex_1f' || m === 'frost_ex_b1') {
            const lines = [
                { sp: 'braver', name: 'ブレイバー', text: 'この階の薄氷、1回踏むとヒビが入って、離れると穴になるんだな！ 落ちた先の地下氷牢にも何か隠されてそうだぜ！' }
            ];
            if (hasMira) lines.push({ sp: 'mira', name: 'ミラ', text: '地下氷牢の東側から、ご先祖様の魔力の気配を感じるわ……わざと落ちて探してみる価値がありそうね！' });
            return lines;
        }
        if (m === 'frost_ex_2f') {
            return [
                { sp: 'mira', name: 'ミラ', text: 'オーロラ光線を氷の鏡で曲げて、東西2つの受光プリズムへ同時に当てる仕組みね！ 鏡を調べるたびに光線がリアルタイムに動くから、じっくり道筋を組み立ててみて！' }
            ];
        }
        const lines = [
            { sp: 'braver', name: 'ブレイバー', text: '3階は飛び出す氷トゲ罠と氷塊ブロック押しの仕掛けだな！ トゲは黄色く点滅した直後に飛び出すから、リズムを見て駆け抜けようぜ!!' }
        ];
        if (hasGoro) lines.push({ sp: 'gorosuke', name: 'ゴロスケ', text: '氷塊ブロックヲ押シ間違エテモ、入口ノ石碑ヲ調ベレバ元ニ戻ルゴロ!! 焦ラズ挑ムゴロ!!' });
        return lines;
    }

    window.DQ_MAPS_FROST_EX = { MAPS, getPartyTalkFrostEx };
})();
