// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 真・最終章 噴水陥没迷宮 (maps_kinoko_ex.js)
// ワンフロア・全36個すべて開封可能な大宝物迷宮『腐蝕の菌糸宝庫』
// 中央に眠る干からびた本体キノコ婆 ➔ 陽光で覚醒 ➔ 増殖キノコばぁ3体戦 ➔ 腐蝕の始祖菌母 マザー・キノコ婆 ➔ 真・最終エンディング!!
// ============================================================================
(function () {
    'use strict';

    const MAPS = {
        fountain_abyss_vault: {
            id: 'fountain_abyss_vault',
            name: '🍄 腐蝕の菌糸宝庫（噴水地下大空洞）',
            bgm: 'kinoko_vault',
            encounter: null,
            sporeMist: true,
            sunbeamCenter: { x: 15, y: 11 },
            onEnter(s) {
                if (s.flags.kinoko_vault_intro || s.flags.mother_kinoko_clear) return null;
                s.flags.kinoko_vault_intro = true;
                return [
                    { sp: 'braver', name: 'ブレイバー', text: 'うわああああっ!! アルカディアの噴水の下に、こんな途方もない大宝物庫が埋まってたのか!! 見渡す限り宝箱だらけだぜ!!' },
                    { sp: 'pippin', name: 'ピピン', text: 'おいおい、金貨もメダルも秘宝も取り放題じゃねぇか!! ……でも待てよ、真ん中の光の当たってる場所に、とんでもなくデカくて干からびた何かが眠ってねぇか……!?' },
                    { sp: 'ceres', name: 'セレス', text: 'ひゃっ……なんだか不気味な胞子の匂いがするわ……！ まずは周りの宝箱をしっかり集めて、準備が整ったら中央の正体を確かめましょう!!' }
                ];
            },
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X::::~~~:::::::::::::::~~~::::X',
                'X::::~~~:::::::::::::::~~~::::X',
                'X::::::::::~~:::::~~::::::::::X',
                'X::::::::::~:::::::~::::::::::X',
                'X::::::::::~:::::::~::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X::::::::::~:::::::~::::::::::X',
                'X::::::::::~:::::::~::::::::::X',
                'X::::::::::~~:::::~~::::::::::X',
                'X::::~~~:::::::::::::::~~~::::X',
                'X::::~~~:::::::::::::::~~~::::X',
                'X:::::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X::::::::::::::o::::::::::::::X',
                'X:::::::::::P:::::V:::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'X:::::::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXXXEXXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 15, y: 24, to: 'arcadia_town', tx: 16, ty: 13, dir: 'down' }
            ],
            signs: [
                {
                    x: 12, y: 21,
                    title: '🪧 古代王家・封印宝庫の記録碑',
                    text: '『【極秘封印記録】王都噴水の真下に築かれし初代王家の大宝物庫。だが遥か昔、財宝を狙って忍び込んだ一人の強欲なキノコ婆が、古代の呪菌を浴びて怪物化――王家総出で光を遮断し、噴水の下へ干からびるまで封印した。……決してこの宝庫へ太陽の光を差し込ませてはならぬ。』'
                }
            ],
            chests: [
                { id: 'fav_c01', x: 3, y: 2, gold: 15000, msg: '黄金箱から大量の硬貨【15,000G】を手に入れた!!' },
                { id: 'fav_c02', x: 6, y: 2, item: 'w_kinoko_parasol', msg: 'おおおおおっ!! 秘宝箱から怪異究極武器【🍄 キノコ婆の呪い毒傘（攻+148・魔+88・会心+28%）】を手に入れた!!' },
                { id: 'fav_c03', x: 9, y: 2, item: 'treasure_crown', msg: '眩しい宝箱から王家の至宝【👑 星屑の宝石王冠（売値25,000G）】を手に入れた!!' },
                { id: 'fav_c04', x: 12, y: 2, medal: 5, msg: '宝箱から山盛りの【小さなメダル ×5枚】を発見した!!' },
                { id: 'fav_c05', x: 18, y: 2, item: 'w_grand_halberd', msg: 'おおおおおっ!! 王家秘蔵箱から究極戟【👑 王家秘蔵の星龍戟（攻+154・守+20・会心+26%）】を手に入れた!!' },
                { id: 'fav_c06', x: 21, y: 2, item: 'treasure_goldbar', msg: '宝箱から眩しく輝く【王家の純金塊（売値15,000G）】を手に入れた!!' },
                { id: 'fav_c07', x: 24, y: 2, item: 'a_emperor_plate', msg: 'おおおおおっ!! 秘宝箱から究極神鎧【👑 アルカディア皇帝鎧（守+130・魔+36・特殊40%軽減・毎T HP+36）】を手に入れた!!' },
                { id: 'fav_c08', x: 27, y: 2, gold: 20000, msg: '黄金箱から大判小判の山【20,000G】を手に入れた!!' },
                { id: 'fav_c09', x: 2, y: 7, item: 'power_seed', msg: '宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'fav_c10', x: 2, y: 9, item: 'life_nut', msg: '宝箱から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'fav_c11', x: 2, y: 11, item: 's_divine_mirror', msg: 'おおおおおっ!! 秘宝箱から本作最強の盾【🛡️ 星光の神鏡盾（守+62・特殊34%軽減）】を手に入れた!!' },
                { id: 'fav_c12', x: 2, y: 13, item: 'guard_seed', msg: '宝箱から【まもりのたね（守備永久+3）】を手に入れた!!' },
                { id: 'fav_c13', x: 2, y: 15, gold: 10000, msg: '宝箱から金貨袋【10,000G】を手に入れた!!' },
                { id: 'fav_c14', x: 8, y: 7, item: 'magic_seed', msg: '宝箱から【まりょくのたね（魔力永久+3）】を手に入れた!!' },
                { id: 'fav_c15', x: 8, y: 9, item: 'elixir_drop', msg: '宝箱から究極の霊薬【せかいじゅのしずく（全員HP/MP全快）】を手に入れた!!' },
                { id: 'fav_c16', x: 8, y: 11, medal: 3, msg: '宝箱から【小さなメダル ×3枚】を発見した!!' },
                { id: 'fav_c17', x: 8, y: 13, item: 'treasure_chalice', msg: '宝箱から【古代の白銀聖杯（売値10,000G）】を手に入れた!!' },
                { id: 'fav_c18', x: 8, y: 15, item: 'speed_seed', msg: '宝箱から【すばやさのたね（素早さ永久+3）】を手に入れた!!' },
                { id: 'fav_c19', x: 22, y: 7, item: 'mystic_nut', msg: '宝箱から【ふしぎなきのみ（最大MP永久+10）】を手に入れた!!' },
                { id: 'fav_c20', x: 22, y: 9, item: 'elixir_drop', msg: '宝箱から究極の霊薬【せかいじゅのしずく（全員HP/MP全快）】を手に入れた!!' },
                { id: 'fav_c21', x: 22, y: 11, medal: 3, msg: '宝箱から【小さなメダル ×3枚】を発見した!!' },
                { id: 'fav_c22', x: 22, y: 13, item: 'treasure_chalice', msg: '宝箱から【古代の白銀聖杯（売値10,000G）】を手に入れた!!' },
                { id: 'fav_c23', x: 22, y: 15, item: 'power_seed', msg: '宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'fav_c24', x: 28, y: 7, item: 'life_nut', msg: '宝箱から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'fav_c25', x: 28, y: 9, item: 'magic_seed', msg: '宝箱から【まりょくのたね（魔力永久+3）】を手に入れた!!' },
                { id: 'fav_c26', x: 28, y: 11, item: 'acc_king_crest', msg: 'おおおおおっ!! 王家の秘宝箱から【👑 アルカディア王家の紋章（全能力+38・速+28・特殊32%軽減＆毎T HP+30）】を手に入れた!!' },
                { id: 'fav_c27', x: 28, y: 13, item: 'guard_seed', msg: '宝箱から【まもりのたね（守備永久+3）】を手に入れた!!' },
                { id: 'fav_c28', x: 28, y: 15, gold: 12000, msg: '宝箱からぎっしり詰まった金貨【12,000G】を手に入れた!!' },
                { id: 'fav_c29', x: 3, y: 19, item: 'ygg_leaf', msg: '宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fav_c30', x: 7, y: 19, item: 'treasure_goldbar', msg: '宝箱から【王家の純金塊（売値15,000G）】を手に入れた!!' },
                { id: 'fav_c31', x: 10, y: 19, gold: 8000, msg: '宝箱から銀貨と金貨【8,000G】を手に入れた!!' },
                { id: 'fav_c32', x: 20, y: 19, gold: 8000, msg: '宝箱から銀貨と金貨【8,000G】を手に入れた!!' },
                { id: 'fav_c33', x: 23, y: 19, item: 'treasure_crown', msg: '宝箱から王家の至宝【👑 星屑の宝石王冠（売値25,000G）】を手に入れた!!' },
                { id: 'fav_c34', x: 27, y: 19, item: 'ygg_leaf', msg: '宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'fav_c35', x: 5, y: 22, item: 'speed_seed', msg: '宝箱から【すばやさのたね（素早さ永久+3）】を手に入れた!!' },
                { id: 'fav_c36', x: 25, y: 22, gold: 50000, msg: 'おおおおおっ!! 隠し大金箱から超特大財宝【50,000G】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_boss_mother_kinoko', name: '干からびた巨大キノコ婆（本体）', x: 15, y: 11, sprite: 'boss_mother_kinoko_dry', wander: false,
                    hideIfFlag: 'mother_kinoko_clear',
                    talk(s) {
                        return [
                            { sp: 'braver', name: 'ブレイバー', text: 'こ、こいつ……王都の掲示板に出ていた『キノコ婆』の親玉か!? めちゃくちゃデカくて干からびてるぞ……！' },
                            { sp: null, name: 'システム', text: '☀️ その瞬間――陥没した噴水の天井から、まばゆい一筋の太陽光が干からびた巨大キノコ婆の頭上へ降り注いだ!!' },
                            { action: 'cutscene', steps: [
                                { type: 'shake', frames: 28, mag: 10, sfx: 'dark' },
                                { type: 'player_emote', text: '❗', frames: 36, wait: 16 }
                            ] },
                            { sp: null, name: '腐蝕の始祖菌母 マザー・キノコ婆', text: '……ギギギ……ムクムク……あぁぁぁ、光ヤ……!! 300年モ真っ暗ナ地下デ干カラビサセラレテタノニ……誰ヤ、噴水割ッテワシヲ起コシタンハァァァ!!' },
                            { sp: null, name: '腐蝕の始祖菌母 マザー・キノコ婆', text: '『それ私がしなあかんの？💢』……ワシガ本物ノ親玉ヤ!! 貯メ込ンダ胞子デ世界中ヲキノコ婆ダラケニシテヤルワァァ!! 増エロ、ワシノ分身ドモォォォ!!' },
                            { sp: 'ceres', name: 'セレス', text: 'きゃああっ!! 腐り果てた本体が命を宿して暴れ出したわ!! しかも胞子から『キノコ婆』が3体も一気に増殖して襲ってくる!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'くそっ、こいつが最後の最後の化け物か!! まずは増殖したキノコ婆3体をぶっ倒して、本体を叩くぞおおおっ!!' },
                            { action: 'boss_battle', enemies: ['kinokobaa_clone', 'kinokobaa_clone', 'kinokobaa_clone'], afterWin: [
                                { sp: null, name: '腐蝕の始祖菌母 マザー・キノコ婆', text: 'キィィィィィッ!! ヨクモワシノ可愛い分身ドモヲ3体トモシバキ倒シタナァァァ!!' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 28, mag: 12, sfx: 'crit' },
                                    { type: 'player_emote', text: '❗', frames: 34, wait: 16 }
                                ] },
                                { sp: null, name: '腐蝕の始祖菌母 マザー・キノコ婆', text: '『そんなん知らんし！💢』『自分でやりぃや！💢』――もう堪忍袋ノ緒ガ切レタワ!! 腐蝕ノ四本腕ト終末ノ胞子デ、ワシ本体ガ直々ニミンナまとめて菌糸ノ餌ニシテヤルワァァァ!!' },
                                { sp: 'ceres', name: 'セレス', text: 'すごい毒気と四本の腕……これが本当に最後の戦いよ!! 私の星光の祈りで全員を完全回復させるわ!!（✨ 全員のHP・MP・状態異常が完全回復した!!）' },
                                { action: 'true_final_blessing' },
                                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! アルカディアの平和を守るための真・最終決戦だ!! 6人全員の全力で『腐蝕の始祖菌母 マザー・キノコ婆』をぶち抜くぞおおおおおっ!!' },
                                { action: 'boss_battle', enemyId: 'boss_mother_kinoko', onWinFlag: 'mother_kinoko_clear', afterWin: [
                                    { action: 'cutscene', steps: [
                                        { type: 'shake', frames: 30, mag: 10, sfx: 'secret' },
                                        { type: 'player_emote', text: '✨', frames: 42, wait: 20 }
                                    ] },
                                    { sp: null, name: '腐蝕の始祖菌母 マザー・キノコ婆', text: 'ギャァァァァッ……『そんなん……聞いてへんわ……💢』……ワシノ……腐蝕ノ胞子ガ……星ノ光ニ浄化サレテ……イク……（ドォォォォン!!）' },
                                    { sp: 'ceres', name: 'セレス', text: '……やったわ!! 本体のキノコ婆が完全に消滅して、地下の胞子もきれいに晴れていくわ!!' },
                                    { sp: 'braver', name: 'ブレイバー', text: 'やったぁぁぁぁぁ!! これで今度こそ本当に、すべての災厄を終わらせたぞおおおっ!! さあ、平和な王都アルカディアへ帰ろうぜ、みんな!!' },
                                    { action: 'show_true_ending' }
                                ] }
                            ] }
                        ];
                    }
                },
                {
                    id: 'npc_kinoko_rematch', name: 'マザー・キノコ婆の胞子残響（再戦）', x: 15, y: 8, sprite: 'boss_mother_kinoko', wander: false,
                    showIfFlag: 'mother_kinoko_clear',
                    talk(s) {
                        return [
                            { sp: null, name: 'マザー・キノコ婆の残響', text: 'キィッ……『また私と戦わなあかんの？💢』……ええ度胸や、ほな最強の始祖菌母とモウ一勝負いったるわぁぁ!!' },
                            { action: 'boss_battle', enemyId: 'boss_mother_kinoko', afterWin: [
                                { sp: null, name: 'マザー・キノコ婆の残響', text: 'グハッ……『ほんま勘弁してぇな……💢』……あんたら、やっぱり世界最強の勇者やな……!!' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    function getPartyTalkKinokoEx(state) {
        const m = state.mapId;
        if (m !== 'fountain_abyss_vault') return null;
        if (state.flags.mother_kinoko_clear) {
            return [
                { sp: 'ceres', name: 'セレス', text: 'マザー・キノコ婆を倒して、ついに完全クリア100%を達成したわね!! まだ開けていない宝箱があれば全部回収していきましょう♪' },
                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 中央の残響に話しかければ、いつでもマザー・キノコ婆と再戦もできるぜ!!' }
            ];
        }
        return [
            { sp: 'pippin', name: 'ピピン', text: '見ろよブレイバー、一面に36個も宝箱が並んでるぜ!! 金銀財宝も最強の武器防具も取り放題だ!! 中央の干からびた親玉を起こす前に、ぜんぶ開けちまうのもアリだぜ!!' },
            { sp: 'ceres', name: 'セレス', text: '中央に眠っている巨大なキノコ婆……すごく危険な気配がするわ。癒やしの泉で万全にしてから近づきましょうね！' }
        ];
    }

    window.DQ_MAPS_KINOKO_EX = { MAPS, getPartyTalkKinokoEx };
})();
