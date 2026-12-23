// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 超やり込み裏ダンジョン『虚空の星暦神殿』 (maps_astral_ex.js)
// Lv.40スタート適正・Lv.99育成対応・3大完全新作ギミック（翡翠⇄深紅 位相切替／星流コンベア＆重力反転／巡回ドローン潜入）
// ゴロスケ原型エピソード ＋ 2形態神ボス『クロノ・オメガ ➔ 虚空星神 クロノ＝エターナル』!!
// ============================================================================
(function () {
    'use strict';

    const MAPS = {
        // =====================================================================
        // 0. 星墜の古代断崖（遺跡東奥地：29×19 — 古代遺跡の谷の東拡張エリア！）
        // =====================================================================
        field_ch5_east: {
            id: 'field_ch5_east',
            name: '星墜の古代断崖（遺跡東奥地）',
            bgm: 'ruins',
            encounter: 'field_ch5',
            encounterRate: 0.050, minEncounterSteps: 13,
            region: 'ruins',
            onEnter(s) {
                if (s.flags.astral_ex_intro || s.flags.chrono_clear) return null;
                s.flags.astral_ex_intro = true;
                const hasGoro = s.party.some((h) => h.id === 'gorosuke');
                const hasGald = s.party.some((h) => h.id === 'gald');
                const lines = [];
                if (hasGoro) {
                    lines.push(
                        { sp: 'gorosuke', name: 'ゴロスケ', text: 'ビビビッ……!! こ、コノ東ノ断崖カラ、ワシノ中ノ古代コアガ激シク共鳴シテルゴロ!!' },
                        { sp: 'gorosuke', name: 'ゴロスケ', text: '思イ出シタゴロ……コノ奥ニアル『虚空の星暦神殿』ハ、数千年前ニワシガ【試作1号機】トシテ生マレタ場所ゴロ……!!' }
                    );
                } else {
                    lines.push({ sp: 'ceres', name: 'セレス', text: 'すごい星屑の魔力……東の山脈の奥に、今まで隠されていた古代神殿が姿を現しているわ！' });
                }
                if (hasGald) {
                    lines.push({ sp: 'gald', name: 'ガルド', text: 'ゴロスケの故郷だと!? だが奥からとんでもねぇ殺気とプレッシャーが漂ってきやがる……半端な相手じゃねぇぞ！' });
                }
                lines.push({ sp: 'braver', name: 'ブレイバー', text: 'よしっ、東の奥にある『虚空の星暦神殿』へ乗り込んで、ゴロスケのルーツと古代文明の謎を確かめに行こうぜ!!' });
                return lines;
            },
            grid: [
                '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
                '^^^^^^^#####^^^^^^^~~~~~~~~~~',
                '^^^....####.......XXXXX...^^^',
                '^^.....###........XXDXX....^^',
                '^..#...##.........,,,,,.....^',
                '^..##............,,,,P......^',
                '^................,,,,....#..^',
                '^......^^^......,,,,....##..^',
                ',,....,,,,,.....,,,,....#...^',
                ',,....,,,,,..o..,,,,........^',
                '^.....,,,,,.....,,,,...^....^',
                '^..#..,,,,......,,,,..^^^...^',
                '^..##..,,,,....,,,,,...^....^',
                '^^......,,,,..,,,,,.........^',
                '^^..^....,,,,,,,,,....#....^^',
                '^^^...^....,,P,,.....##...^^^',
                '^^^^........,,,......#...^^^^',
                '^^^^^^..................^^^^^',
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 0,  y: 8, to: 'field_ch5',    tx: 29, ty: 6,  dir: 'left' },
                { x: 0,  y: 9, to: 'field_ch5',    tx: 29, ty: 7,  dir: 'left' },
                { x: 20, y: 3, to: 'astral_ex_1f', tx: 14, ty: 19, dir: 'up' }
            ],
            signs: [
                {
                    x: 13, y: 15,
                    title: '🪧 星見の観測隊・極秘日誌',
                    text: '【東断崖・観測記録】星屑の塔のさらに東、星が墜ちた断崖の果てに『虚空の星暦神殿』を発見した。中央の湧き水までは安全だが、北東の警告看板の先は星暦を司る神機が支配する超危険領域だ。Lv.40未満の者は命を落とす前に引き返せ！'
                },
                {
                    x: 21, y: 5,
                    title: '☠️ 危険警告看板（虚空の星暦神殿）',
                    prompt: '黒曜の石板に砕けた天球儀とドクロの紋章、そして恐ろしい警告文が刻まれている……よく見てみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        fullPosterKey: 'astral_ark_warn',
                        headline: '危険！立入厳禁 Lv.40未満 進入不可 虚空の星暦神殿'
                    }
                }
            ],
            chests: [
                { id: 'f5e_c1', x: 26, y: 10, item: 'ygg_leaf',    msg: '星墜断崖の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'f5e_c2', x: 7,  y: 15, item: 'magic_water', msg: '古代石の陰から【まほうのせいすい】を見つけた！' }
            ],
            pots: [
                { id: 'f5e_p1', x: 10, y: 3, kind: 'pot', item: 'hi_herb', msg: '古代のツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 1. 虚空の星暦神殿 1F・双暦の位相回廊（29×21 — ★新ギミック①：翡翠⇄深紅 位相壁スイッチ!!）
        // =====================================================================
        astral_ex_1f: {
            id: 'astral_ex_1f',
            name: '🌌 虚空の星暦神殿 1F・双暦の位相回廊',
            bgm: 'astral_ark',
            encounter: 'astral_ex_1f',
            encounterRate: 0.064, minEncounterSteps: 9,
            cosmicAura: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'XXX::XXXX:::::::::::XXXX::XXX',
                'X:::::::XX:::::::::XX:::::::X',
                'X:::::::XXXX:::::XXXX:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X::V::::X::V:::::V::X::::V::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'XXX::XXXXXXX:::::XXXXXXX::XXX',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::P:::::::::::::X',
                'X::V:::::::::::::::::::::V::X',
                'X:::::::::::::o:::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXEXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'field_ch5_east', tx: 20, ty: 4,  dir: 'down' },
                { x: 14, y: 2,  to: 'astral_ex_2f',   tx: 14, ty: 19, dir: 'up' }
            ],
            phaseWalls: [
                { x: 3, y: 13, color: 'crimson' },
                { x: 4, y: 13, color: 'crimson' },
                { x: 3, y: 4, color: 'emerald' },
                { x: 4, y: 4, color: 'emerald' },
                { x: 8, y: 9, color: 'emerald' },
                { x: 12, y: 13, color: 'emerald' },
                { x: 13, y: 13, color: 'emerald' },
                { x: 14, y: 13, color: 'emerald' },
                { x: 15, y: 13, color: 'emerald' },
                { x: 16, y: 13, color: 'emerald' },
                { x: 24, y: 13, color: 'emerald' },
                { x: 25, y: 13, color: 'emerald' },
                { x: 24, y: 4, color: 'crimson' },
                { x: 25, y: 4, color: 'crimson' },
                { x: 20, y: 9, color: 'crimson' },
                { x: 12, y: 6, color: 'crimson' },
                { x: 13, y: 6, color: 'crimson' },
                { x: 14, y: 6, color: 'crimson' },
                { x: 15, y: 6, color: 'crimson' },
                { x: 16, y: 6, color: 'crimson' }
            ],
            phaseSwitches: [
                { x: 4, y: 9, name: '西翼の位相盤' },
                { x: 24, y: 9, name: '東翼の位相盤' },
                { x: 6, y: 2, name: '北西の位相盤' },
                { x: 17, y: 3, name: '北広間の位相盤' }
            ],
            signs: [
                {
                    x: 14, y: 15, title: '双暦の刻碑',
                    text: '【双暦の位相】『位相盤に触れるたび、翡翠（緑）と深紅（赤）の結界は実体と透過を入れ替える。位相を切り替え、星暦の階を登れ。』'
                }
            ],
            chests: [
                { id: 'ae1_c_mantle', x: 2,  y: 2,  item: 'a_chrono_mantle', msg: 'おおおおおっ!! 北西宝物庫から究極の鎧【✨ 星暦の万象鎧（守+86・魔+26・特殊34%軽減・毒無効＆毎T HP+24）】を手に入れた!!' },
                { id: 'ae1_c_ne1',    x: 26, y: 2,  item: 'power_seed',      msg: '北東宝物庫から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'ae1_c_ne2',    x: 22, y: 2,  medal: 1,                msg: '北東宝物庫から【小さなメダル】を発見した!!' },
                { id: 'ae1_c_sw',     x: 2,  y: 18, gold: 2600,              msg: '南西の宝箱から【2600G】を手に入れた!!' },
                { id: 'ae1_c_se',     x: 26, y: 18, item: 'ygg_leaf',        msg: '南東の宝箱から【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [
                { id: 'ae1_p1', x: 10, y: 18, kind: 'pot', item: 'magic_water', msg: '星暦のツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 2. 虚空の星暦神殿 2F・星流の重力回廊（29×21 — ★新ギミック②：星流コンベア床＆重力反転装置!!）
        // =====================================================================
        astral_ex_2f: {
            id: 'astral_ex_2f',
            name: '🌌 虚空の星暦神殿 2F・星流の重力回廊',
            bgm: 'astral_ark',
            encounter: 'astral_ex_2f',
            encounterRate: 0.064, minEncounterSteps: 9,
            cosmicAura: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::XXXX:::::XXXX:::::::X',
                'X:::::::XXXX:::::XXXX:::::::X',
                'XXX:::XXXXXX:::::XXXXXX:::XXX',
                'XXX:::XXXXXX:::::XXXXXX:::XXX',
                'XXX:::XXXXXX:::::XXXXXX:::XXX',
                'XXX:::XXX:::::::::::XXX:::XXX',
                'XXX:::XXX:::::::::::XXX:::XXX',
                'XXX:::XXX:::::::::::XXX:::XXX',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::P:::::::::::::X',
                'X::V:::::::::::::::::::::V::X',
                'X:::::::::::::o:::::::::::::X',
                'X::XX:::::::::::::::::::XX::X',
                'X:::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXSXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 14, y: 20, to: 'astral_ex_1f', tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'astral_ex_3f', tx: 14, ty: 19, dir: 'up' }
            ],
            conveyors: [
                { x: 3, y: 7, dir: 'up' },
                { x: 4, y: 7, dir: 'up' },
                { x: 5, y: 7, dir: 'up' },
                { x: 3, y: 8, dir: 'up' },
                { x: 4, y: 8, dir: 'up' },
                { x: 5, y: 8, dir: 'up' },
                { x: 3, y: 9, dir: 'up' },
                { x: 4, y: 9, dir: 'up' },
                { x: 5, y: 9, dir: 'up' },
                { x: 3, y: 10, dir: 'up' },
                { x: 4, y: 10, dir: 'up' },
                { x: 5, y: 10, dir: 'up' },
                { x: 3, y: 11, dir: 'up' },
                { x: 4, y: 11, dir: 'up' },
                { x: 5, y: 11, dir: 'up' },
                { x: 3, y: 12, dir: 'up' },
                { x: 4, y: 12, dir: 'up' },
                { x: 5, y: 12, dir: 'up' },
                { x: 12, y: 5, dir: 'down' },
                { x: 13, y: 5, dir: 'down' },
                { x: 14, y: 5, dir: 'down' },
                { x: 15, y: 5, dir: 'down' },
                { x: 16, y: 5, dir: 'down' },
                { x: 12, y: 6, dir: 'down' },
                { x: 13, y: 6, dir: 'down' },
                { x: 14, y: 6, dir: 'down' },
                { x: 15, y: 6, dir: 'down' },
                { x: 16, y: 6, dir: 'down' },
                { x: 12, y: 7, dir: 'down' },
                { x: 13, y: 7, dir: 'down' },
                { x: 14, y: 7, dir: 'down' },
                { x: 15, y: 7, dir: 'down' },
                { x: 16, y: 7, dir: 'down' },
                { x: 12, y: 8, dir: 'down' },
                { x: 13, y: 8, dir: 'down' },
                { x: 14, y: 8, dir: 'down' },
                { x: 15, y: 8, dir: 'down' },
                { x: 16, y: 8, dir: 'down' },
                { x: 12, y: 9, dir: 'down' },
                { x: 13, y: 9, dir: 'down' },
                { x: 14, y: 9, dir: 'down' },
                { x: 15, y: 9, dir: 'down' },
                { x: 16, y: 9, dir: 'down' },
                { x: 23, y: 7, dir: 'down' },
                { x: 24, y: 7, dir: 'down' },
                { x: 25, y: 7, dir: 'down' },
                { x: 23, y: 8, dir: 'down' },
                { x: 24, y: 8, dir: 'down' },
                { x: 25, y: 8, dir: 'down' },
                { x: 23, y: 9, dir: 'down' },
                { x: 24, y: 9, dir: 'down' },
                { x: 25, y: 9, dir: 'down' },
                { x: 23, y: 10, dir: 'down' },
                { x: 24, y: 10, dir: 'down' },
                { x: 25, y: 10, dir: 'down' },
                { x: 23, y: 11, dir: 'down' },
                { x: 24, y: 11, dir: 'down' },
                { x: 25, y: 11, dir: 'down' },
                { x: 23, y: 12, dir: 'down' },
                { x: 24, y: 12, dir: 'down' },
                { x: 25, y: 12, dir: 'down' }
            ],
            gravitySwitches: [
                { x: 4, y: 3, name: '北西の重力反転装置' },
                { x: 18, y: 3, name: '北広間の重力反転装置' },
                { x: 24, y: 3, name: '北東の重力反転装置' }
            ],
            signs: [
                {
                    x: 14, y: 14, title: '星流の刻碑',
                    text: '【星流と重力】『光の矢印が描かれし星流ベルトは、歩む者を流れの向きへと運ぶ。重力反転装置に触れれば、全ての流れは逆転する。』'
                }
            ],
            chests: [
                { id: 'ae2_c_dagger', x: 26, y: 2,  item: 'w_eternal_dagger', msg: 'おおおおおっ!! 北東秘宝庫から神速究極双剣【🌠 エターナル・ダガー（攻+98・速+32・会心+28%）】を手に入れた!!' },
                { id: 'ae2_c_life',   x: 22, y: 2,  item: 'life_nut',         msg: '北東秘宝庫から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'ae2_c_nw',     x: 2,  y: 2,  item: 'ygg_leaf',         msg: '北西制御室の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'ae2_c_sw',     x: 2,  y: 18, item: 'magic_water',      msg: '南西の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'ae2_c_se',     x: 26, y: 18, gold: 3000,               msg: '南東の宝箱から【3000G】を手に入れた!!' }
            ],
            pots: [
                { id: 'ae2_p1', x: 18, y: 18, kind: 'pot', item: 'hi_herb', msg: '星暦のツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 3. 虚空の星暦神殿 3F・星穹の監視回廊（29×21 — ★新ギミック③：巡回防衛ドローン＆赤色スキャナー潜入!!）
        // =====================================================================
        astral_ex_3f: {
            id: 'astral_ex_3f',
            name: '🌌 虚空の星暦神殿 3F・星穹の監視回廊',
            bgm: 'astral_ark',
            encounter: 'astral_ex_3f',
            encounterRate: 0.062, minEncounterSteps: 9,
            cosmicAura: true,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::::X:::::::X',
                'X:::::::X:::::U:::::X:::::::X',
                'X:::::::X:::::::::::X:::::::X',
                'X:::X:::XX:::::::::XX:::X:::X',
                'X:::X::::::V:::::V::::::X:::X',
                'X:::X:::::::::::::::::::X:::X',
                'X::::::XX:::::::::::XX::::::X',
                'X::::::XX:::V:::V:::XX::::::X',
                'X:::::::::::::::::::::::::::X',
                'X::XX:::::XX:::::XX:::::XX::X',
                'X:::::::::::::::::::::::::::X',
                'X::XX:::::XX:::::XX:::::XX::X',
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
                { x: 14, y: 20, to: 'astral_ex_2f',     tx: 14, ty: 3,  dir: 'down' },
                { x: 14, y: 2,  to: 'astral_ex_throne', tx: 11, ty: 17, dir: 'up' }
            ],
            patrolDrones: [
                { id: 'dr_w', path: [{ x: 2, y: 11 }, { x: 8, y: 11 }], stepFrames: 26, scanRange: 3, resetX: 14, resetY: 18 },
                { id: 'dr_e', path: [{ x: 26, y: 11 }, { x: 20, y: 11 }], stepFrames: 26, scanRange: 3, resetX: 14, resetY: 18 },
                { id: 'dr_n1', path: [{ x: 8, y: 6 }, { x: 20, y: 6 }], stepFrames: 22, scanRange: 3, resetX: 14, resetY: 18 },
                { id: 'dr_n2', path: [{ x: 20, y: 9 }, { x: 8, y: 9 }], stepFrames: 22, scanRange: 3, resetX: 14, resetY: 18 }
            ],
            signs: [
                {
                    x: 14, y: 15, title: '💾 古代星暦端末【試作1号機ログ】',
                    text: '『【機密記録：UNIT-01 “ゴロスケ”】星暦守護機・試作1号機は異常な自己学習を起こし、戦闘任務より「人間との会話」「星を眺める行為」を優先したため【心を持ちすぎた欠陥機】として廃棄処分とした。――後に300年前、先代勇者ヴァルゴスなる人間がこの機体を拾い修復した記録あり。なお、最奥の完成最終機【クロノ・オメガ】は現在、境界異常を検知し星暦初期化プロトコルへ移行中。』'
                }
            ],
            chests: [
                { id: 'ae3_c_fist', x: 2,  y: 2,  item: 'w_proto_fist', msg: 'おおおおおっ!! 北西試作庫からゴロスケ覚醒の究極兵器【⚙️ プロト・ルーン鉄拳（攻+118・守+18・会心+18%）】を手に入れた!!' },
                { id: 'ae3_c_med',  x: 6,  y: 2,  medal: 1,             msg: '北西試作庫から【小さなメダル】を発見した!!' },
                { id: 'ae3_c_pow',  x: 22, y: 2,  item: 'power_seed',   msg: '北東監視庫から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'ae3_c_life', x: 26, y: 2,  item: 'life_nut',     msg: '北東監視庫から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'ae3_c_ygg',  x: 2,  y: 18, item: 'ygg_leaf',     msg: '南西の宝箱から【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [
                { id: 'ae3_p1', x: 26, y: 18, kind: 'pot', item: 'magic_water', msg: 'ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 4. 虚空の星暦神殿 最奥・創星の玉座（23×19 — ★クロノ2連戦＆ゴロスケ魂の決戦＆裏最強報酬2種!!）
        // =====================================================================
        astral_ex_throne: {
            id: 'astral_ex_throne',
            name: '🌌 虚空の星暦神殿 最奥・創星の玉座',
            bgm: 'astral_ark',
            encounter: null,
            cosmicAura: true,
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
                { x: 11, y: 18, to: 'astral_ex_3f', tx: 14, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'aet_c_sup1', x: 2,  y: 15, item: 'ygg_leaf',       msg: '決戦前の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'aet_c_sup2', x: 20, y: 15, item: 'magic_water',    msg: '決戦前の宝箱から【まほうのせいすい】を手に入れた!!' },
                // ★虚空星神撃破後のみ獲得できる裏最強報酬2種（1マス通路＋reqFlagの二重ガード！）
                { id: 'aet_c_sword', x: 8,  y: 2, item: 'w_chrono_sword',  reqFlag: 'chrono_clear', lockedMsg: '創世の星暦結界に守られて開かない！ まずはクロノ・オメガとの決着をつけよう！', msg: 'おおおおおっ!! 創星の黄金箱からアルカディア最強の剣【🌌 星暦の創世剣（攻+112・魔+40・会心+22%）】を手に入れた!!' },
                { id: 'aet_c_ring',  x: 14, y: 2, item: 'acc_chrono_ring', reqFlag: 'chrono_clear', lockedMsg: '創世の星暦結界に守られて開かない！ まずはクロノ・オメガとの決着をつけよう！', msg: 'おおおおおっ!! 創星の黄金箱から究極の秘宝【⏳ 永遠の星暦リング（全能力+26・速+18・特殊28%軽減＆毎T HP+20）】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                // ★1マス通路 (11,5) を完全に塞ぐ：クロノ・オメガ（第1形態）➔ 虚空星神クロノ＝エターナル（第2形態）!!
                {
                    id: 'npc_boss_chrono', name: '星暦の審判機 クロノ・オメガ', x: 11, y: 5, sprite: 'boss_chrono_omega1', wander: false,
                    hideIfFlag: 'chrono_clear',
                    talk(s) {
                        const hasGoro = s.party.some((h) => h.id === 'gorosuke');
                        const hasPip  = s.party.some((h) => h.id === 'pippin');
                        const hasGald = s.party.some((h) => h.id === 'gald');
                        const intro = [
                            { sp: null, name: '星暦の審判機 クロノ・オメガ', text: 'ゴゴゴ……星暦観測完了。境界ノ歪ミヲ検知セリ。古代星暦文明ノ最終審判機『クロノ・オメガ』、コレヨリコノ世界ヲ星暦ゼロへ巻キ戻シ創リ直ス!!' }
                        ];
                        if (hasGoro) {
                            intro.push(
                                { sp: null, name: '星暦の審判機 クロノ・オメガ', text: '……オヤ？ 貴様ハ数千年前ニ廃棄サレタ【試作1号機】デハナイカ。人間ノ「心」ナドトイウ不合理ナバグヲ抱エタ欠陥機ガ、ナゼマダ動イテイル？' },
                                { sp: 'gorosuke', name: 'ゴロスケ', text: '黙ルゴロ!! ヴァルゴスサマモ、ブレイバータチモ、ワシノ心ヲ欠陥ダナンテ一度モ言ワナカッタゴロ!! 仲間ト笑イ合ウコノ心コソ、オ前ノ冷タイ演算ニハ絶対作レナイ最強ノ力ゴロォォ!!' }
                            );
                        }
                        if (hasGald) {
                            intro.push({ sp: 'gald', name: 'ガルド', text: 'いいぞゴロスケ!! 俺たちの相棒を欠陥機呼ばわりした報い、てめぇのデカい天球儀ごと叩き割って思い知らせてやるぜ!!' });
                        }
                        if (hasPip) {
                            intro.push({ sp: 'pippin', name: 'ピピン', text: '世界を巻き戻すだなんて冗談じゃねぇぜ!! 俺たちが歩んできた冒険、全部そのまま未来へ持っていくんだ!!' });
                        }
                        intro.push(
                            { sp: 'braver', name: 'ブレイバー', text: 'ゴロスケは俺たちの最高の仲間だ!! 誰にもこの世界をリセットなんてさせねぇ!! 行くぞみんな、最終審判機クロノ・オメガをぶち抜くぜ!!' },
                            { action: 'boss_battle', enemyId: 'boss_chrono1', afterWin: [
                                { sp: null, name: '星暦の審判機 クロノ・オメガ', text: 'ガガガ……バカナ……青銅ノ外殻ガ……試作1号機ト人間ドモノ『心』ガ、我ガ星暦演算ヲ上回ッタダト……!?' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 22, mag: 9, sfx: 'secret' },
                                    { type: 'player_emote', text: '❗', frames: 32, wait: 16 }
                                ] },
                                { sp: null, name: '虚空星神 クロノ＝エターナル', text: '――ナラバ、青銅ノ殻ヲ脱ギ捨テ、黄道十二宮ノ全銀河ヲ顕現サセヨウ!! 我ハ創世ノ神『虚空星神 クロノ＝エターナル』!!' },
                                { sp: null, name: '虚空星神 クロノ＝エターナル', text: '星屑ノ勇者ヨ、ソシテ心ヲ得タ試作1号機ヨ!! 貴様ラノ絆ガ『創世ノ神』スラ超エル奇跡カドウカ、コノ砂時計ノ大剣デ見届ケテヤロウ!!' },
                                { sp: 'ceres', name: 'セレス', text: '圧倒的な銀河の圧力……でも負けないわ!! みんな、私の星光の祈りを受け取って!!（✨ 全員のHP・MPが大きく回復した!!）' },
                                { action: 'ceres_final_blessing' },
                                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 神様だろうが何だろうが関係ねぇ!! 6人全員の絆で、星暦の未来を俺たちの手で掴み取るぜ!! いくぞおおおおっ!!' },
                                { action: 'boss_battle', enemyId: 'boss_chrono2', onWinFlag: 'chrono_clear', afterWin: [
                                    { action: 'cutscene', steps: [
                                        { type: 'shake', frames: 22, mag: 8, sfx: 'secret' },
                                        { type: 'player_emote', text: '✨', frames: 38, wait: 18 }
                                    ] },
                                    { sp: null, name: '虚空星神 クロノ＝エターナル', text: '……見事ナリ。星暦演算ニハ決シテ導キ出セヌ「奇跡」ヲ、貴様ラハ確カニ証明シテミセタ……' },
                                    { sp: null, name: '虚空星神 クロノ＝エターナル', text: '試作1号機――イヤ、『ゴロスケ』ヨ。オ前ハ欠陥機デハナカッタ。コノ星暦文明ガ生ミ出シタ、最初ニシテ最高ノ傑作ダッタノダナ……' },
                                    { sp: 'gorosuke', name: 'ゴロスケ', text: '……ウゥッ……石ノ目カラ星ノ涙ガ出ソウゴロ……アリガトウ、兄貴分（クロノ）……!!' },
                                    { sp: null, name: '虚空星神 クロノ＝エターナル', text: '世界ノ初期化ハ永久ニ中止スル。奥ノ祭壇ニ遺シタ『星暦の創世剣』ト『永遠の星暦リング』ヲ授ケヨウ……サア、貴様ラ自身ノ星暦ヲ刻ミ続ケルガヨイ!!' },
                                    { sp: 'braver', name: 'ブレイバー', text: 'やったぁぁぁ!! 虚空星神クロノ＝エターナルを撃破したぞおおおっ!! さあ奥の祭壇で究極の秘宝を受け取ろうぜ!!' },
                                    { action: 'complete_chrono' }
                                ] }
                            ] }
                        );
                        return intro;
                    }
                },
                // ★撃破後の再戦結晶（奥の祭壇中央 (11,2) — 左右の宝箱を塞がない！）
                {
                    id: 'npc_chrono_rematch', name: '虚空星神の残響（再戦）', x: 11, y: 2, sprite: 'ghost', wander: false,
                    showIfFlag: 'chrono_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '虚空星神クロノの残響', text: 'おお、創世を超えし星屑の勇者たちよ。再び『虚空星神 クロノ＝エターナル』と星暦を懸けて刃を交えに来たか？ 望むところだ!!' },
                            { action: 'boss_battle', enemyId: 'boss_chrono2', afterWin: [
                                { sp: null, name: '虚空星神クロノの残響', text: '見事だ……何度時を巻き戻しても、お前たちの心の輝きは揺るがぬな！' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    function getPartyTalkAstralEx(state) {
        const m = state.mapId;
        if (!m || (m !== 'field_ch5_east' && !m.startsWith('astral_ex_'))) return null;
        const fp = state.party.slice(0, 4);
        const avgLv = fp.length ? (fp.reduce((a, h) => a + (h.lv || 1), 0) / fp.length) : 1;
        const hasGoro = state.party.some((h) => h.id === 'gorosuke');
        const hasGald = state.party.some((h) => h.id === 'gald');

        if (state.flags.chrono_clear) {
            const lines = [];
            if (hasGoro) lines.push({ sp: 'gorosuke', name: 'ゴロスケ', text: 'クロノニ「最高ノ傑作」ッテ言ッテモラエテ、ワシ本当ニ嬉シイゴロ!! ミンナト旅シテ本当ニヨカッタゴロ!!' });
            else lines.push({ sp: 'ceres', name: 'セレス', text: '虚空星神クロノ＝エターナルまで打ち破るなんて、もう私たちは本当の伝説ね♪' });
            lines.push({ sp: 'braver', name: 'ブレイバー', text: 'おうっ!! スターダストキングでLv.99を目指すのもよし、最奥の残響で虚空星神と再戦するのも最高だぜ!!' });
            return lines;
        }
        if (m === 'field_ch5_east') {
            if (avgLv < 38) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '北東の『虚空の星暦神殿』の看板に『Lv.40未満進入不可』って書いてあるわ……！ まずは零度の蒼鏡宮などでしっかり鍛えてから挑みましょう！' }
                ];
            }
            if (state.flags.vargos_defeated) {
                return [
                    { sp: 'braver', name: 'ブレイバー', text: '魔王ヴァルゴスを救った平和な世界に、まだこんな未知の神殿が残っていたとはな！ 中央の泉で回復したら『虚空の星暦神殿』へ乗り込もうぜ!!' },
                    hasGoro ? { sp: 'gorosuke', name: 'ゴロスケ', text: 'ワシガ生マレタ神殿……ヴァルゴスサマニモ胸ヲ張レルヨウ、ミンナト一緒ニ真実ヲ確カメニ行クゴロ!!' } : { sp: 'ceres', name: 'セレス', text: 'すごい星屑の魔力ね……気を引き締めて進みましょう！' }
                ];
            }
            return [
                { sp: 'braver', name: 'ブレイバー', text: 'この東断崖の奥に『虚空の星暦神殿』がそびえ立ってるぞ！ 中央の泉で回復したら、いざ乗り込もうぜ!!' },
                hasGoro ? { sp: 'gorosuke', name: 'ゴロスケ', text: 'ワシガ生マレタ神殿……何ガ待ッテイテモ、ミンナト一緒ナラ怖クナイゴロ!!' } : { sp: 'ceres', name: 'セレス', text: 'すごい星屑の魔力ね……気を引き締めて進みましょう！' }
            ];
        }
        if (avgLv < 38) {
            return [
                { sp: 'ceres', name: 'セレス', text: 'きゃっ……ここの魔物、蒼鏡宮よりもさらに一段強いわ!! 無理せずLv.40以上まで鍛えてから挑戦しましょう……っ!!' }
            ];
        }
        if (m === 'astral_ex_1f') {
            return [
                { sp: 'braver', name: 'ブレイバー', text: '1階は緑と赤の結界壁が丸い位相盤で切り替わるんだな！ 色を切り替えながら東西の宝物庫と北の階段を目指そうぜ！' }
            ];
        }
        if (m === 'astral_ex_2f') {
            return [
                { sp: 'braver', name: 'ブレイバー', text: '2階は乗ると運ばれる星流ベルトと、流れを逆転させる重力反転装置か！ うまく逆流させて東の宝物庫と北の階段へ乗り込もうぜ！' }
            ];
        }
        if (m === 'astral_ex_3f') {
            const lines = [
                { sp: 'braver', name: 'ブレイバー', text: '3階は赤いスキャナーを照らす巡回ドローンだらけだ!! 柱や壁の物陰に隠れながらタイミングよくすり抜けようぜ！' }
            ];
            if (hasGald) lines.push({ sp: 'gald', name: 'ガルド', text: '入口の古代端末にゴロスケの出生記録が残ってるぞ！ しっかり読んでから最奥へ向かおうぜ！' });
            return lines;
        }
        return [
            { sp: 'ceres', name: 'セレス', text: 'いよいよ最奥『創星の玉座』よ……目の前に『クロノ・オメガ』が待っているわ。癒やしの泉で万全にして、全力の総力戦で挑みましょう!!' },
            { sp: 'braver', name: 'ブレイバー', text: 'ああ!! ゴロスケのためにも、この世界のためにも、絶対に勝つぞおおおっ!!' }
        ];
    }

    window.DQ_MAPS_ASTRAL_EX = { MAPS, getPartyTalkAstralEx };
})();
