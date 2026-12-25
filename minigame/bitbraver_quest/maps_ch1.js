// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 第1章 拡張マップ・多層お城・門番解放イベント集 (maps_ch1.js)
// タイル凡例:
//   . = 草原 / , = 石畳・土道 / # = 木 / ~ = 水・お堀(バルコニーは青空) / ^ = 山
//   W = 壁 / R = 屋根 / _ = 木床 / = = 大理石(カーペット) / : = 洞窟床 / X = 洞窟岩壁
//   D = 扉 / E = 出口マット / S = 下り階段 / U = 上り階段 / Q = 石橋
//   I = 井戸 / F = 花壇 / O = 噴水 / M = 武器ラック / V = 甲冑像 / J = バルコニー柵
//   B = ベッド / K = 本棚 / T = タンス / L = 暖炉 / C = カウンター / H = テーブル / P = 看板 / A = 玉座・祭壇 / G = 封印石扉
// ============================================================================
(function () {
    'use strict';

    const MAPS = {
        // =====================================================================
        // 1. 王都アルカディア城下町（33×23 拡張版：お堀＆石橋・噴水広場・東西街区・全6建物＋井戸）
        // =====================================================================
        arcadia_town: {
            id: 'arcadia_town',
            name: '王都アルカディア城下町',
            bgm: 'town',
            encounter: null,
            warpable: true,
            region: 'town',
            buildingLabels: [
                { x: 16.0, y: 0.45, text: '🏰 アルカディア城' },
                { x: 4.5,  y: 4.4,  text: '🌙 宿屋' },
                { x: 28.5, y: 4.4,  text: '🍖 食事処' },
                { x: 4.5,  y: 10.4, text: '⚔ 武具・道具' },
                { x: 28.5, y: 10.4, text: '⛪ 教会' },
                { x: 4.5,  y: 16.4, text: '🔨 鍛冶屋ゴウ' },
                { x: 28.5, y: 16.4, text: '🏠 民家' }
            ],
            grid: [
                '##########WWWWWWWWWWWWW##########',
                '##########W=====D=====W##########',
                '####~~~~~~~~~~~QQQ~~~~~~~~~~~####',
                '##..,,,,,,,,,,,QQQ,,,,,,,,,,,..##',
                '##RRRR.,,,,,,,,,,,,,,,,,,,,RRRR##',
                '##WWWW.,....F.....F.......,WWWW##',
                '##WWWD.,...I,,,,,,,,......,DWWW##',
                '##.P..,,,,,,,,,,,,,,,,,,,,,,,P.##',
                '##....,,,,,,,..FF..,,,,,,,,....##',
                '##....,,,,,,.,,,,,,.,,,,,,,....##',
                '##RRRR.,,,,,.,F,,F,.,,,,,,,RRRR##',
                '##WWWW.,,,,,.,,O,,,.,,,,,,,WWWW##',
                '##WWWD.,,,,,.,F,,F,.,,,,,,,DWWW##',
                '##.P..,,,,,,.,,,,,,.,,,,,,,,,P.##',
                '##....,,,,,,,..FF..,,,,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,,,....##',
                '##RRRR.,,,,,,,,,,,,,,,,,,,,RRRR##',
                '##WWWW.,,,,,,......,,,,,,,,WWWW##',
                '##WWWD.,,,,,,..FF..,,,,,,,,DWWW##',
                '##.P..,,,,,,,,....,,,,,,,,,,,P.##',
                '##FFFF.,,,,,,,,,,,,,,,,,,,,FFFF##',
                '##.....,,,,,,,,,..,,,,,,,,,....##',
                '###############,,################'
            ],
            warps: [
                { x: 16, y: 1,  to: 'arcadia_castle_hall', tx: 10, ty: 13, dir: 'up' },
                { x: 16, y: 11, to: 'fountain_abyss_vault', tx: 15, ty: 22, dir: 'up', reqFlag: 'fountain_sinkhole_open' },
                { x: 5,  y: 6,  to: 'arcadia_inn',         tx: 6,  ty: 8,  dir: 'up' },
                { x: 27, y: 6,  to: 'arcadia_eatery',      tx: 6,  ty: 8,  dir: 'up' },
                { x: 5,  y: 12, to: 'arcadia_shop',        tx: 6,  ty: 8,  dir: 'up' },
                { x: 27, y: 12, to: 'arcadia_church',      tx: 6,  ty: 8,  dir: 'up' },
                { x: 5,  y: 18, to: 'arcadia_home',        tx: 5,  ty: 7,  dir: 'up' },
                { x: 27, y: 18, to: 'arcadia_house2',      tx: 5,  ty: 7,  dir: 'up' },
                { x: 15, y: 22, to: 'field_ch1',           tx: 7,  ty: 4,  dir: 'down' },
                { x: 16, y: 22, to: 'field_ch1',           tx: 7,  ty: 4,  dir: 'down' }
            ],
            signs: [
                { x: 3,  y: 7,  text: '【看板】『星見の寝屋（宿屋）』 — 旅の疲れを癒やす羽毛ベッド！ 1泊 20G' },
                { x: 29, y: 7,  text: '【看板】『満腹酒場ブレイズ（食事処）』 — 名物星屑シチュー＆激辛カレー！' },
                { x: 3,  y: 13, text: '【看板】『王都 武器防具・道具店』 — 冒険の支度＆小さなメダル交換所' },
                { x: 29, y: 13, text: '【看板】『星光の教会』 — お祈り（セーブ）・蘇生・毒治療' },
                { x: 3,  y: 19, text: '【表札】『鍛冶屋ゴウ（ブレイバーの家）』' },
                { x: 29, y: 19, text: '【表札】『城下町の民家』' },
                { x: 11, y: 6,  kind: 'well', to: 'arcadia_well', tx: 5, ty: 7, text: '古びた井戸だ……おや？ 中へ降りるハシゴがついている！ 降りてみた！' }
            ],
            npcs: [
                {
                    id: 'npc_villager_a', name: '村人A', x: 13, y: 12, sprite: 'villager', wander: true, wanderR: 3,
                    talk(s) {
                        if (s.flags.mother_kinoko_clear) return [
                            { sp: null, name: '村人A', text: '噴水の下にとんでもねぇ巨大ゾンビキノコ婆が眠ってたなんてな!! それをぶっ倒して完全クリアしちまうブレイバー、マジで神だぜ!!' }
                        ];
                        if (s.flags.fountain_sinkhole_open) return [
                            { sp: null, name: '村人A', text: 'うわあああっ大変だブレイバー!! 俺がいつものんびりうろついてた噴水広場が、大地震でドカーンと陥没して巨大な地下迷宮が出てきやがったぞ!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '村人A', text: 'おおおおっ!! 本当に魔王ヴァルゴスを倒して世界を救っちまったのかよブレイバー!! 俺も記念に噴水広場で10周くらいうろついて祝うぜ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'ははっ、平和になっても相変わらずだな！' }
                        ];
                        if (s.flags.ch1_boss_clear) return [
                            { sp: null, name: '村人A', text: 'おおっ！ 試練の洞窟のガーディアンを倒したんだってな！ 俺も今朝スライムに睨まれて0.2秒で逃げ帰ったところだぜ！' },
                            { sp: 'ceres', name: 'セレス', text: 'それ、全然自慢になってないと思いますけど……！' }
                        ];
                        return [
                            { sp: null, name: '村人A', text: 'よっブレイバー！ お前も立派な冒険者っぽくなってきたな！ ちなみに俺の特技は「噴水広場で絶妙にそれっぽくうろつくこと」だ！' },
                            { sp: 'braver', name: 'ブレイバー', text: 'なんの自慢だよそれ！！ でも確かに落ち着く景色だよな！' }
                        ];
                    }
                },
                {
                    id: 'npc_guard_gate', name: '王城の門番', x: 14, y: 3, sprite: 'soldier', wander: false,
                    talk(s) {
                        if (s.flags.mother_kinoko_clear) return [
                            { sp: null, name: '王城の門番', text: '敬礼!! 魔王も裏秘境も噴水地下の巨大キノコ婆もすべて制覇された真の英雄ブレイバー殿!! 永遠の栄光を!!' }
                        ];
                        if (s.flags.fountain_sinkhole_open) return [
                            { sp: null, name: '王城の門番', text: 'ブレイバー殿!! 城下町中央の噴水広場が陥没して巨大な地下迷宮が現れました!! 真ん中の階段から降りられるようです、どうか頼みます!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '王城の門番', text: '敬礼!! アルカディアを救った伝説の星屑の勇者ブレイバー殿、お帰りなさいませ!! 王様も2階の王の間で大変喜んでおられますぞ!!' }
                        ];
                        if (!s.flags.king_talked) return [
                            { sp: null, name: '王城の門番', text: '大変だブレイバー！ 昨夜、漆黒の魔王ヴァルゴスの軍勢が城を襲い、『境界のオーブ』を奪っていった！ 王様が2階の王の間でお呼びだ、急いでくれ！' }
                        ];
                        if (s.flags.ch1_boss_clear) return [
                            { sp: null, name: '王城の門番', text: 'おおっ【太陽の聖印】を手に入れたのか！ 王様も大喜びされるぞ！ それと城の東翼の武器庫の隊長が、お前を探していた気がするな……' }
                        ];
                        return [
                            { sp: null, name: '王城の門番', text: 'お城の中は大広間から2階の王の間、左右の翼には武器庫や書庫もある。気をつけて行ってこいよ！' }
                        ];
                    }
                },
                {
                    id: 'npc_old_man_well', name: '井戸端の物知りじいさん', x: 13, y: 6, sprite: 'elder', wander: true, wanderR: 2,
                    talk(s) {
                        if (!s.flags.learned_well_tip) {
                            s.flags.learned_well_tip = true;
                            window.DQ_ENGINE.addMemo('well_tip', '【噂】井戸端の老人が昔、町の井戸に『かわのたて』を落としたらしい。');
                        }
                        if (!s.flags.learned_cave_pass) {
                            s.flags.learned_cave_pass = true;
                            window.DQ_ENGINE.addMemo('cave_pass', '【重要】試練の洞窟の石扉を開く合言葉は『ほしくずのひかり』！（井戸端の老人より）');
                            return [
                                { sp: null, name: '物知りじいさん', text: 'ほっほっほ…お前さん、東の『試練の洞窟』へ行くつもりじゃな？ 入口の石扉は合言葉を唱えねば開かんぞ。' },
                                { sp: null, name: '物知りじいさん', text: '合言葉は【ほしくずのひかり】じゃ！ 忘れぬようにのう。' },
                                { sp: null, name: '物知りじいさん', text: 'そういえばワシの若い頃、この井戸に『かわのたて』を落としてしまってのう…今でも底に沈んどるかのう。' }
                            ];
                        }
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '物知りじいさん', text: 'ほっほっほ……あの『ほしくずのひかり』を頼りに旅立った若者が、本当に世界を救う伝説になるとはのう！ ワシも長生きしてよかったわい！' }
                        ];
                        if (s.flags.ch1_boss_clear) return [
                            { sp: null, name: '物知りじいさん', text: 'ほっほっほ、見事に『試練の洞窟』を突破したそうじゃな！ これからも世界中を巡って立派な勇者になるのじゃぞ！' }
                        ];
                        return [
                            { sp: null, name: '物知りじいさん', text: '忘れるでないぞ！ 試練の洞窟の合言葉は【ほしくずのひかり】じゃ！' }
                        ];
                    }
                },
                {
                    id: 'npc_housewife', name: '噴水広場の主婦', x: 19, y: 11, sprite: 'woman', wander: true, wanderR: 3,
                    talk(s) {
                        return [
                            { sp: null, name: '町の主婦', text: 'ちょっと聞いた？ 教会のセレスちゃん、ゆうべ遅くまでロウソクつけて何か縫い物してたんですって！ 絶対ブレイバーくんへの……あらヤダ、本人じゃないの♪' },
                            { sp: 'braver', name: 'ブレイバー', text: 'え？ セレスが裁縫？ 破れた雑巾でも直してたのかな？' },
                            { sp: null, name: '町の主婦', text: '……この子の鈍感さ、魔王の鎧より硬いわね……（ため息）' }
                        ];
                    }
                },
                {
                    id: 'npc_kid', name: '元気な少年', x: 11, y: 15, sprite: 'kid', wander: true, wanderR: 3,
                    talk(s) {
                        return [
                            { sp: null, name: '元気な少年', text: 'ねえねえ！ 『満腹酒場ブレイズ』の女将さんの激辛カレー、食べると辛すぎて足が速くなるんだって！ ぼくも大人になったら挑戦するんだ！' }
                        ];
                    }
                },
                {
                    id: 'npc_bard', name: '噴水前の吟遊詩人', x: 16, y: 13, sprite: 'merchant', wander: true, wanderR: 2,
                    talk(s) {
                        return [
                            { sp: null, name: '吟遊詩人', text: '♪星降る夜に生まれし勇者〜……おっと、新しい歌の練習中さ。アルカディア城の屋上バルコニーから眺める王都の景色は最高らしいぜ。普段は門番が厳しくて入れないけどな！' }
                        ];
                    }
                },
                {
                    id: 'npc_town_knight', name: '見回りの騎士', x: 22, y: 15, sprite: 'knight', wander: true, wanderR: 3,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '見回りの騎士', text: 'ブレイバー殿、セレス様、魔王討伐のご偉業お見事でした!! 平和が戻った城下町の警備も、これまで以上に張り切っておりますぞ！' }
                        ];
                        if (s.flags.ceres_joined) return [
                            { sp: null, name: '見回りの騎士', text: 'おお、セレス様もご一緒でしたか！ 町の東側には食事処と『星光の教会』がある。旅の合間にいつでも立ち寄ってくれ！' }
                        ];
                        return [
                            { sp: null, name: '見回りの騎士', text: '町の東側には食事処と『星光の教会』がある。セレス様はたいてい教会で祈っておられるぞ。' }
                        ];
                    }
                }
            ],
            pots: [
                { id: 'town_pot1', x: 8,  y: 4,  kind: 'barrel', item: 'herb', msg: 'タルの中に『やくそう』が入っていた！' },
                { id: 'town_pot2', x: 24, y: 16, kind: 'pot',    gold: 25,     msg: 'ツボの中から 25G を見つけた！' }
            ],
            chests: []
        },

        // =====================================================================
        // 2A. アルカディア城 1F・大広間（左右に武器庫・書庫厨房／上に王の間／左上に門番付きバルコニー！）
        // =====================================================================
        arcadia_castle_hall: {
            id: 'arcadia_castle_hall',
            name: 'アルカディア城 1F・大広間',
            bgm: 'castle',
            encounter: null,
            region: 'castle',
            grid: [
                'WWWWWWWWWWWWWWWWWWWWW',
                'W===W===========W===W',
                'W==UW=====U=====W===W',
                'WWW=W===========W===W',
                'W=======W===W====V==W',
                'W===================W',
                'W===================W',
                'E===================E',
                'W===================W',
                'W===================W',
                'W==V====W===W====V==W',
                'W===================W',
                'W===================W',
                'W===================W',
                'WWWWWWWWWWEWWWWWWWWWW'
            ],
            warps: [
                { x: 10, y: 14, to: 'arcadia_town',          tx: 16, ty: 2,  dir: 'down' },
                { x: 10, y: 2,  to: 'arcadia_castle_throne', tx: 8,  ty: 10, dir: 'up' },
                { x: 20, y: 7,  to: 'arcadia_castle_armory', tx: 1,  ty: 6,  dir: 'right' },
                { x: 0,  y: 7,  to: 'arcadia_castle_study',  tx: 15, ty: 6,  dir: 'left' },
                { x: 3,  y: 2,  to: 'arcadia_castle_balcony',tx: 7,  ty: 7,  dir: 'up' }
            ],
            furniture: [
                { x: 17, y: 4,  kind: 'statue', msg: '古の英雄を象った甲冑像だ。左の通路は書庫・厨房、右の通路は騎士団武器庫へ続いている。' }
            ],
            pots: [
                { id: 'hall_pot1', x: 19, y: 2, kind: 'pot', gold: 30, msg: '大広間の隅のツボから 30G を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_hall_guide', name: '王城の案内兵', x: 8, y: 12, sprite: 'soldier', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '王城の案内兵', text: 'ようこそアルカディア城へ！ 正面の階段を上れば『2F 王の間』、右の通路は『騎士団武器庫』、左の通路は『王立書庫・厨房』となっております！' }
                        ];
                    }
                },
                {
                    id: 'npc_hall_maid', name: 'お城の侍女', x: 13, y: 9, sprite: 'maid', wander: true, wanderR: 3,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: 'お城の侍女', text: 'キャーッ、世界を救ったブレイバー様たちだわ!! お城もすっかりピカピカになって、厨房では祝勝会用の特製スープを仕込んでますのよ♪' }
                        ];
                        return [
                            { sp: null, name: 'お城の侍女', text: 'ふう、大広間のお掃除も一苦労ですわ！ 昨夜の襲撃で石像にホコリがついちゃって……あ、左の厨房でコック長が美味しいスープを仕込んでますよ♪' }
                        ];
                    }
                },
                {
                    id: 'npc_hall_knight', name: '巡回中の騎士', x: 7, y: 6, sprite: 'knight', wander: true, wanderR: 3,
                    talk(s) {
                        return [
                            { sp: null, name: '巡回中の騎士', text: '右翼の武器庫には、騎士団自慢の武具と『禁断の宝物殿』がある。……まあ、宝物殿は隊長が厳しいから並の者には通してもらえんがな！' }
                        ];
                    }
                },
                // ★門番ギミック①：セレス加入前は屋上バルコニー階段を封鎖 → セレス加入後にどいてくれる！
                {
                    id: 'npc_balcony_guard_block', name: 'バルコニー門番', x: 3, y: 3, sprite: 'soldier', wander: false,
                    hideIfFlag: 'ceres_joined',
                    talk(s) {
                        return [
                            { sp: null, name: 'バルコニー門番', text: '止まれ！ この階段の上は王族と神殿の巫女様専用の『屋上バルコニー』だ。今は一般の者を通すわけにはいかん！' }
                        ];
                    }
                },
                {
                    id: 'npc_balcony_guard_open', name: 'バルコニー門番', x: 2, y: 4, sprite: 'soldier', wander: false,
                    showIfFlag: 'ceres_joined',
                    talk(s) {
                        return [
                            { sp: null, name: 'バルコニー門番', text: 'おっ、神殿の巫女セレス様もご一緒でしたか！ 失礼しました、どうぞ『屋上バルコニー』へお上がりください！' },
                            { sp: 'ceres', name: 'セレス', text: 'ありがとうございます♪ ねえブレイバー、少しだけ上からの景色を見ていかない？' }
                        ];
                    }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 2B. アルカディア城 2F・王の間（国王＆大臣）
        // =====================================================================
        arcadia_castle_throne: {
            id: 'arcadia_castle_throne',
            name: 'アルカディア城 2F・王の間',
            bgm: 'castle',
            encounter: null,
            region: 'castle',
            grid: [
                'WWWWWWWWWWWWWWWWW',
                'W=======A=======W',
                'W===============W',
                'W==V=========V==W',
                'W===============W',
                'W==W=========W==W',
                'W===============W',
                'W==V=========V==W',
                'W===============W',
                'W==K=========K==W',
                'W===============W',
                'W=======S=======W',
                'WWWWWWWWWWWWWWWWW'
            ],
            warps: [
                { x: 8, y: 11, to: 'arcadia_castle_hall', tx: 10, ty: 3, dir: 'down' }
            ],
            furniture: [
                { x: 3,  y: 9, kind: 'bookshelf', msg: '【王室書庫】『アルカディア建国史』——300年前、星屑の剣を振るった勇者が闇を封じ、世界と異界を分かつ「境界のオーブ」を王家に託した。' },
                { x: 13, y: 9, kind: 'bookshelf', msg: '【王室書庫】『アルカディア王家伝承』——「境界のオーブは、心正しき巫女の祈りと勇者の魂に共鳴する。」' }
            ],
            pots: [
                { id: 'castle_pot_norm', x: 2, y: 2, kind: 'pot', gold: 40, msg: '王の間のツボから 40G を見つけた！（王様ごめん、旅費にします！）' }
            ],
            npcs: [
                {
                    id: 'npc_king', name: 'アルカディア国王', x: 8, y: 2, sprite: 'king', wander: false,
                    talk(s) {
                        if (s.flags.mother_kinoko_clear) {
                            s.flags.king_talked = true;
                            return [
                                { sp: null, name: 'アルカディア国王', text: 'おおおおおっ!! 噴水地下に300年間封印されていた最凶の怪異『腐蝕の始祖菌母 マザー・キノコ婆』まで完全に討伐してくれたか!!' },
                                { sp: null, name: 'アルカディア国王', text: '星屑の勇者ブレイバー、そして6人の英雄たちよ……そなたたちの偉業は100%の完全伝説として、アルカディアと異世界の彼方まで永遠に語り継がれるであろう!! 本当にありがとう!!' }
                            ];
                        }
                        if (s.flags.abyss_clear && !s.flags.fountain_sinkhole_open) {
                            s.flags.king_talked = true;
                            return [
                                { sp: 'braver', name: 'ブレイバー', text: '王様!! 魔王島のさらに奥『終焉の境界聖域』で、境界の元凶『ウロボロス＝オメガ』を打ち倒してきました!!' },
                                { sp: null, name: 'アルカディア国王', text: 'おおおっ!! ついに300年の境界の謎まで完全に終わらせてくれたか!! これぞ真の平和の訪れじゃ、盛大な祝賀の宴を――' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 32, mag: 11, sfx: 'crit' },
                                    { type: 'player_emote', text: '❗', frames: 34, wait: 16 },
                                    { type: 'shake', frames: 24, mag: 8, sfx: 'dark' }
                                ] },
                                { sp: null, name: 'アルカディア国王', text: 'ぐわっ!? な、何という凄まじい大地震じゃ!! 城全体が揺れておるぞ!!' },
                                { sp: null, name: '伝令の兵士', text: '陛下、大変です!! 今の大地震で、城下町の中央にある『噴水広場』一帯が大きく陥没し、地下から見たこともない巨大な迷宮が口を開けました!!' },
                                { sp: null, name: '伝令の兵士', text: 'しかも陥没した穴の奥から、眩い金銀財宝の輝きと一緒に、身の毛もよだつ毒々しい胞子の気配が立ち昇っています!!' },
                                { sp: 'ceres', name: 'セレス', text: '噴水広場が陥没して地下迷宮が……!? ブレイバー、急いで外に出て噴水広場へ向かいましょう!!' },
                                { sp: null, name: 'アルカディア国王', text: 'すまぬブレイバー!! これが本当の最後の危機に違いない……急ぎ城を出て、陥没した噴水広場の地下迷宮を調査してくれ!!' },
                                { action: 'open_fountain_sinkhole' }
                            ];
                        }
                        if (s.flags.fountain_sinkhole_open) {
                            s.flags.king_talked = true;
                            return [
                                { sp: null, name: 'アルカディア国王', text: '急いでくれブレイバー!! 城を出て城下町の中央――陥没した『噴水広場』の穴から地下迷宮へ降り、胞子の元凶を突き止めてくれ!!' }
                            ];
                        }
                        if (s.flags.vargos_defeated) {
                            s.flags.king_talked = true;
                            const allEx = !!(s.flags.anubis_ra_clear && s.flags.seraphina_clear && s.flags.chrono_clear && s.flags.vulcanus_clear && s.flags.abyss_clear);
                            if (allEx) {
                                return [
                                    { sp: null, name: 'アルカディア国王', text: 'おおおっ!! 魔王ヴァルゴスの魂を救ったばかりか、砂漠・極北・虚空・紅蓮・そして終焉の境界聖域――五大秘境すべての神々を打ち破り、真の完全制覇を成し遂げたと聞いたぞ!!' },
                                    { sp: null, name: 'アルカディア国王', text: 'ブレイバー、そして6人の英雄たちよ……そなたたちの名は、アルカディア永遠の伝説として語り継がれるであろう!! 心より感謝するぞ!!' }
                                ];
                            }
                            return [
                                { sp: null, name: 'アルカディア国王', text: 'よくぞ戻った、星屑の勇者ブレイバーと仲間たちよ!! 300年前の悲劇に終止符を打ち、アルカディアに満天の星空を取り戻してくれたこと、国民一同心より感謝するぞ!!' },
                                { sp: null, name: 'アルカディア国王', text: 'なお、世界の果て――サハラの南、フロストの北、古代遺跡の東には、魔王城を超える未知の秘境がまだ眠っているとの報告もある。さらなる高みを目指すなら、ぜひ挑んでみるがよい！' }
                            ];
                        }
                        if (!s.flags.king_talked) {
                            s.flags.king_talked = true;
                            s.gold += 100;
                            if (s.flags.ch1_boss_clear && !s.flags.ch1_reported) {
                                s.flags.ch1_reported = true;
                                s.gold += 250;
                                s.chapter = Math.max(s.chapter, 2);
                                window.DQ_ENGINE.syncMeta();
                                window.DQ_ENGINE.addMemo('ch2_next', '【第1章クリア！】王様から支度金と褒美（計350G）を授かった！ お城の武器庫の門番も通してくれるはずだ！');
                                return [
                                    { sp: null, name: 'アルカディア国王', text: 'おお、ブレイバーにセレス！ 昨夜、魔王ヴァルゴスに『境界のオーブ』を奪われ、そなたらに頼もうとしておったのじゃが……' },
                                    { sp: null, name: 'アルカディア国王', text: 'なんと、すでに東の『試練の洞窟』を突破して【太陽の聖印】を持ち帰ったと申すか!! なんという行動力じゃ!!' },
                                    { sp: 'ceres', name: 'セレス', text: 'ふふっ、ブレイバーが先に飛び出しちゃったんです♪ でも無事に聖印を持ち帰れてよかったです！' },
                                    { sp: null, name: 'アルカディア国王', text: '見事じゃ!! 支度金と褒美をあわせて【350G】を授けよう！ 次の聖印がある東の『霧の港町ポルト』へ向け、武器庫の宝も持っていくがよい！' }
                                ];
                            }
                            window.DQ_ENGINE.addMemo('ch1_main', s.flags.ceres_joined
                                ? '【第1章目的】セレスと共に、東の『試練の洞窟』で【太陽の聖印】を手に入れよう！'
                                : '【第1章目的】城下町の『星光の教会』でセレスと合流し、東の『試練の洞窟』で【太陽の聖印】を手に入れよう！');
                            const lastKingLine = s.flags.ceres_joined
                                ? 'うむ、頼もしい！ すでに神殿の娘『セレス』とも合流しておるのか、実に心強いぞ！ まずは支度金として【100G】を授けよう。共に東の『試練の洞窟』から【太陽の聖印】を持ち帰るのじゃ！'
                                : 'うむ、頼もしい！ まずは支度金として【100G】を授けよう。それと、神殿の娘『セレス』が城下町の『星光の教会』でそなたを待っておる。まずは教会へ向かい、共に東の『試練の洞窟』から【太陽の聖印】を持ち帰るのじゃ！';
                            return [
                                { sp: null, name: 'アルカディア国王', text: 'おお、よく来てくれたブレイバーよ！ 昨夜、封印されていたはずの『漆黒の魔王 ヴァルゴス』が復活し、王家の秘宝『境界のオーブ』を奪って去ったのじゃ！' },
                                { sp: null, name: 'アルカディア国王', text: 'このままではアルカディア全土が闇に呑まれてしまう……どうか魔王を討ち、オーブを取り戻してほしいのじゃ！' },
                                { sp: 'braver', name: 'ブレイバー', text: '任せてください王様！ 鍛冶屋の親父に鍛えてもらったこの腕、今こそ世界のために振るってみせます！' },
                                { sp: null, name: 'アルカディア国王', text: lastKingLine }
                            ];
                        }
                        if (s.flags.ch1_boss_clear && !s.flags.ch1_reported) {
                            s.flags.ch1_reported = true;
                            s.gold += 250;
                            s.chapter = Math.max(s.chapter, 2);
                            window.DQ_ENGINE.syncMeta();
                            window.DQ_ENGINE.addMemo('ch2_next', '【第1章クリア！】王様から250Gを授かった！ お城の武器庫の門番も通してくれるはずだ！');
                            return [
                                { sp: null, name: 'アルカディア国王', text: 'おおおっ!! 見事に試練の番人を打ち倒し、【太陽の聖印】を持ち帰ったか!! 素晴らしいぞ、ブレイバー、セレス！' },
                                { sp: 'ceres', name: 'セレス', text: 'ありがとうございます、王様！ ブレイバーが前に出て守ってくれたおかげです♪' },
                                { sp: 'braver', name: 'ブレイバー', text: 'へへっ、セレスの回復魔法があってこそだぜ！ それで王様、次の聖印はどこに？' },
                                { sp: null, name: 'アルカディア国王', text: '次は東の関所を越えた先『霧の港町ポルト』じゃ。褒美として【250G】を授けよう！ 1階・東翼の武器庫奥にある【禁断の宝物殿】の立入も許可したゆえ、しっかり支度を整えておくのじゃぞ！' }
                            ];
                        }
                        if (s.flags.ch1_reported) return [
                            { sp: null, name: 'アルカディア国王', text: 'よくぞ第1章を突破した！ 東の関所はもう通れるはずじゃ。霧の樹海を越え、『霧の港町ポルト』で2つ目の聖印を探して参れ！' }
                        ];
                        if (s.flags.ceres_joined) {
                            return [
                                {
                                    sp: null, name: 'アルカディア国王',
                                    text: s.flags.learned_cave_pass
                                        ? 'セレスと共に東の『試練の洞窟』を目指すがよい！ 合言葉もわかったのなら、きっと【太陽の聖印】を持ち帰れるはずじゃ。'
                                        : 'セレスと共に東の『試練の洞窟』を目指すがよい。洞窟の合言葉は城下町の井戸端にいる老人が知っておるはずじゃ。'
                                }
                            ];
                        }
                        return [
                            { sp: null, name: 'アルカディア国王', text: 'まずは城下町の『星光の教会』でセレスと合流し、東の『試練の洞窟』を目指すがよい。洞窟の合言葉は井戸端の老人が知っておるはずじゃ。' }
                        ];
                    }
                },
                {
                    id: 'npc_minister', name: '大臣', x: 6, y: 3, sprite: 'minister', wander: false,
                    talk(s) {
                        if (s.flags.mother_kinoko_clear) return [
                            { sp: null, name: '大臣', text: '噴水の下の巨大キノコ婆まで討伐されるとは……!! 達成率100%の偉業、歴史書に金文字で刻んでおきますぞ!!' }
                        ];
                        if (s.flags.fountain_sinkhole_open) return [
                            { sp: null, name: '大臣', text: 'ひぃぃっ、今の大地震でまた玉座の後ろに隠れてしまいました!! ブレイバー殿、どうか城下町の陥没した噴水広場を調べてくだされ!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '大臣', text: 'おおおっブレイバー殿!! 魔王ヴァルゴスを討伐されたとは、私が最初から見込んでいた通りですぞ!! ……え？ 玉座の後ろに隠れていた件？ いやあ、あれは戦略的撤退でしてなハハハ！' },
                            { sp: 'braver', name: 'ブレイバー', text: 'ははっ、平和になった証拠だな、大臣！' }
                        ];
                        return [
                            { sp: null, name: '大臣', text: 'おおブレイバー殿！ 実は昨夜、魔王が襲ってきた時、私は怖すぎて玉座の後ろに隠れておりました……あ、これ王様には内緒にしてくだされよ！' },
                            { sp: 'braver', name: 'ブレイバー', text: 'いや、今すぐ隣で王様が全部聞いてると思うけどな……' }
                        ];
                    }
                },
                {
                    id: 'npc_throne_guard_l', name: '近衛騎士', x: 5, y: 6, sprite: 'knight', wander: false,
                    talk(s) { return [{ sp: null, name: '近衛騎士', text: '陛下のお命、我ら近衛騎士団が命に代えてもお守りする！' }]; }
                },
                {
                    id: 'npc_throne_guard_r', name: '近衛騎士', x: 11, y: 6, sprite: 'knight', wander: false,
                    talk(s) { return [{ sp: null, name: '近衛騎士', text: '1階左の王立書庫は古い文献が多くてな。歴史好きの学者たちが入り浸っているぞ。' }]; }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 2C. アルカディア城 1F東翼・騎士団武器庫＆兵舎（門番ギミック② → 王家禁断の宝物殿！）
        // =====================================================================
        arcadia_castle_armory: {
            id: 'arcadia_castle_armory',
            name: 'アルカディア城 1F東翼・騎士団武器庫',
            bgm: 'castle',
            encounter: null,
            region: 'castle',
            grid: [
                'WWWWWWWWWWWWWWWWW',
                'W_M_M_M_W===S===W',
                'W_______W=======W',
                'W_______WWW=WWWWW',
                'W__M_M__W===W===W',
                'W_______W=======W',
                'E_______________W',
                'W_______________W',
                'W__V_______V____W',
                'W_______W__B_B__W',
                'W__H____W_______W',
                'W_______W___T___W',
                'WWWWWWWWWWWWWWWWW'
            ],
            warps: [
                { x: 0,  y: 6, to: 'arcadia_castle_hall',  tx: 19, ty: 7, dir: 'left' },
                { x: 12, y: 1, to: 'arcadia_castle_vault', tx: 6,  ty: 7, dir: 'up' }
            ],
            furniture: [
                { x: 2, y: 1, kind: 'weapon_rack', msg: '手入れの行き届いた鉄の剣と槍がズラリと並んでいる！ 騎士団の誇りを感じるな。' },
                { x: 4, y: 1, kind: 'weapon_rack', msg: '訓練用の木剣が並んでいる。素振りの跡がびっしりだ。' },
                { x: 12, y: 11, kind: 'dresser', item: 'herb', id: 'armory_dr1', msg: '兵舎のタンスから予備の『やくそう』を見つけた！' },
                { x: 11, y: 9, kind: 'bed', msg: 'ピンとシーツが張られた騎士団のベッドだ。少しもシワがない！' }
            ],
            pots: [
                { id: 'armory_b1', x: 1, y: 11, kind: 'barrel', item: 'antidote', msg: '武器庫のタルから『どくけしそう』を見つけた！' },
                { id: 'armory_b2', x: 15, y: 7, kind: 'barrel', gold: 35, msg: '兵舎のタルから 35G を見つけた！' }
            ],
            chests: [
                { id: 'armory_c1', x: 6, y: 10, item: 'hi_herb', msg: '武器庫の補給箱から【上やくそう】を手に入れた！' }
            ],
            npcs: [
                {
                    id: 'npc_armory_trainer', name: '熱血剣術教官', x: 5, y: 7, sprite: 'knight', wander: true, wanderR: 2,
                    talk(s) {
                        return [
                            { sp: null, name: '剣術教官', text: 'うおおおっ!! 素振り1000本!! お前、ブレイバーだな！ なかなかいい目をしている！ 武器防具は惜しまず良いものを揃えろよ!!' }
                        ];
                    }
                },
                {
                    id: 'npc_armory_rookie', name: '新米兵士', x: 10, y: 10, sprite: 'soldier', wander: true, wanderR: 1,
                    talk(s) {
                        return [
                            { sp: null, name: '新米兵士', text: 'はぁはぁ……教官の素振り1000本、腕がパンパンですよ……ちなみに北の階段の先は『王家禁断の宝物殿』なんですけど、隊長が怖くて近づけません！' }
                        ];
                    }
                },
                // ★門番ギミック②：第1章ボス撃破前は階段を塞いでいる → 太陽の聖印獲得後に横にどいて通してくれる！
                {
                    id: 'npc_vault_guard_block', name: '武器庫隊長', x: 11, y: 3, sprite: 'knight', wander: false,
                    hideIfFlag: 'ch1_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '武器庫隊長', text: '止まれ！ この先は王家秘蔵の武具が眠る『禁断の宝物殿』だ！ 『試練の洞窟』を制した程の真の勇者でなければ、一歩たりとも通さんぞ！' }
                        ];
                    }
                },
                {
                    id: 'npc_vault_guard_open', name: '武器庫隊長', x: 13, y: 2, sprite: 'knight', wander: false,
                    showIfFlag: 'ch1_boss_clear',
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '武器庫隊長', text: 'お見事だったぞブレイバー殿!! 王家の秘宝を託した甲斐があったというものだ！ これからも騎士団の誇りとして胸を張ってくれ!!' }
                        ];
                        return [
                            { sp: null, name: '武器庫隊長', text: 'おおっ!! その輝きは【太陽の聖印】……見事に試練の洞窟を制したか!!' },
                            { sp: null, name: '武器庫隊長', text: '約束通り道を開けよう！ 奥の『王家禁断の宝物殿』に眠る秘宝、すべて魔王討伐のために役立ててくれ!!' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 2D. アルカディア城・王家禁断の宝物殿（武器庫の門番がどくと進める隠しエリア！）
        // =====================================================================
        arcadia_castle_vault: {
            id: 'arcadia_castle_vault',
            name: 'アルカディア城・王家禁断の宝物殿',
            bgm: 'dungeon',
            encounter: null,
            region: 'castle',
            grid: [
                'WWWWWWWWWWWWW',
                'W==V==K==V==W',
                'W===========W',
                'W===========W',
                'W==V=====V==W',
                'W===========W',
                'W===========W',
                'W=====U=====W',
                'WWWWWWWWWWWWW'
            ],
            warps: [
                { x: 6, y: 7, to: 'arcadia_castle_armory', tx: 11, ty: 2, dir: 'down' }
            ],
            furniture: [
                { x: 6, y: 1, kind: 'bookshelf', msg: '【封印された王家極秘記録】『先代勇者ヴァルゴスはかつて王国最高の英雄だった。しかし愛する王妃を謀略で失った日、彼は境界のオーブの闇に手を伸ばした……』' }
            ],
            chests: [
                { id: 'vault_c1', x: 2,  y: 2, item: 's_iron',     msg: 'おおっ!! 宝物殿の宝箱から【てつのたて（守備+14）】を手に入れた!!' },
                { id: 'vault_c2', x: 6,  y: 2, item: 'power_seed', msg: '輝く【ちからのたね（攻撃力永久+3）】を手に入れた!!' },
                { id: 'vault_c3', x: 10, y: 2, medal: 1,           msg: '王家秘蔵の【小さなメダル】を手に入れた!!' }
            ],
            pots: [
                { id: 'vault_p1', x: 2, y: 6, kind: 'pot', gold: 150, msg: '豪華なツボの中から【150G】を見つけた!!' }
            ],
            npcs: []
        },

        // =====================================================================
        // 2E. アルカディア城 1F西翼・王立書庫＆厨房（隠しツボ → 秘密の地下宝物庫！）
        // =====================================================================
        arcadia_castle_study: {
            id: 'arcadia_castle_study',
            name: 'アルカディア城 1F西翼・王立書庫＆厨房',
            bgm: 'castle',
            encounter: null,
            region: 'castle',
            grid: [
                'WWWWWWWWWWWWWWWWW',
                'W_K_K_K_W_L_____W',
                'W_______W_______W',
                'W_______W__CCC__W',
                'W_K_K_K_W_______W',
                'W_______W_______W',
                'W_______________E',
                'W_______________W',
                'W__H_H____H_H___W',
                'W_______________W',
                'W__K_K__________W',
                'W_______________W',
                'WWWWWWWWWWWWWWWWW'
            ],
            warps: [
                { x: 16, y: 6, to: 'arcadia_castle_hall', tx: 1, ty: 7, dir: 'right' }
            ],
            furniture: [
                { x: 2, y: 1, kind: 'bookshelf', msg: '【王立書庫・地理書】『アルカディア王国の東には霧の港町ポルト、さらに海を渡れば熱砂のサハラと雪山フロストが広がる。』' },
                { x: 4, y: 1, kind: 'bookshelf', msg: '【王立書庫・古文書】『非常時に備え、この書庫の北西隅に地下宝物庫への抜け道が隠されているという……』' },
                { x: 6, y: 1, kind: 'bookshelf', msg: '【王立書庫・魔物生態学】『稀に現れる銀色のスライムは恐ろしく硬く逃げ足も速いが、倒せば莫大な経験値を得られる！』' },
                { x: 10, y: 1, kind: 'fireplace', msg: '王城の大かまどだ！ 香ばしいローストビーフの匂いが漂っている！' }
            ],
            pots: [
                {
                    id: 'castle_secret_pot', x: 1, y: 2, kind: 'push_pot', pushDir: 'right',
                    revealWarp: { x: 1, y: 2, to: 'arcadia_castle_cellar', tx: 5, ty: 6, dir: 'up' },
                    msg: 'おや？ このツボ、妙に軽い……グググッ！ ツボを横に押すと、なんと下から【隠し階段】が現れた!!'
                },
                { id: 'study_b1', x: 14, y: 1, kind: 'barrel', item: 'herb', msg: '厨房のタルから新鮮な『やくそう』を見つけた！' },
                { id: 'study_b2', x: 15, y: 11, kind: 'barrel', gold: 28, msg: '食材倉庫のタルの陰から 28G を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_scholar', name: '王立書庫の学者', x: 4, y: 5, sprite: 'elder', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '王立書庫の学者', text: 'おおブレイバーくん!! 300年前の先代勇者ヴァルゴス様の真実と、きみたちの大冒険――今、ワシが歴史書にぜんぶ書き残しておるところじゃぞ!!' }
                        ];
                        if (s.flags.ch5_boss_clear) return [
                            { sp: null, name: '王立書庫の学者', text: 'なんと、星屑の塔で300年前の記憶盤を見つけたのか!! 境界のオーブの謎がついに解けたのじゃな……素晴らしい発見じゃ！' }
                        ];
                        return [
                            { sp: null, name: '王立書庫の学者', text: 'むむむ、300年前の『境界のオーブ』の記述が見つからんのう……おっブレイバーくんか！ 本棚の書物は自由に読んで構わんぞい！' }
                        ];
                    }
                },
                {
                    id: 'npc_castle_chef', name: '王宮コック長', x: 12, y: 2, sprite: 'chef', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '王宮コック長', text: 'ボンジュール！ 王様用の特製シチューを仕込み中さ！ 町で食事がしたくなったら、弟子のリナがやってる『満腹酒場ブレイズ』に行ってやってくれよな！' }
                        ];
                    }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 2F. 王城の秘密の地下宝物庫（西翼書庫のツボを押すと行ける！帰還は安全な (1,3) へ！）
        // =====================================================================
        arcadia_castle_cellar: {
            id: 'arcadia_castle_cellar',
            name: '王城・秘密の地下宝物庫',
            bgm: 'dungeon',
            encounter: null,
            region: 'castle',
            grid: [
                'XXXXXXXXXXX',
                'X:::::::::X',
                'X:::::::::X',
                'X::X:::X::X',
                'X:::::::::X',
                'X:::::::::X',
                'X:::::::::X',
                'XXXXXUXXXXX'
            ],
            warps: [
                { x: 5, y: 7, to: 'arcadia_castle_study', tx: 1, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'cc_chest1', x: 2, y: 2, item: 'w_royal_dagger',  msg: 'おおっ！ 秘密の宝箱から【王家の古びた短剣（攻撃+19・素早さ+4）】を見つけた!!' },
                { id: 'cc_chest2', x: 5, y: 2, medal: 1,                msg: 'キラキラ光る【小さなメダル】を見つけた！' },
                { id: 'cc_chest3', x: 8, y: 2, item: 'acc_silver_ring', msg: '美しい【銀のまもり指輪（守備+7・魔力+5）】を手に入れた!!' }
            ],
            pots: [
                { id: 'cc_pot1', x: 2, y: 5, kind: 'barrel', item: 'magic_water', msg: '古びたタルの中から【まほうのせいすい】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_secret_ghost', name: '先代宝物庫番の幽霊', x: 5, y: 4, sprite: 'ghost', wander: true, wanderR: 2,
                    talk(s) {
                        return [
                            { sp: null, name: '宝物庫番の幽霊', text: 'おおっ、よくぞ抜け道を見つけたな！ 300年ぶりに誰か来てくれて嬉しいぞい！ ……ところでワシ、幽霊なのに腰が痛いんじゃが、湿布貼れるかのう？' },
                            { sp: 'braver', name: 'ブレイバー', text: '透けてるから湿布が床に落ちると思うぜ、じいさん……！' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 2G. アルカディア城・屋上バルコニー（セレス加入後に門番がどいて解放される絶景テラス！）
        // =====================================================================
        arcadia_castle_balcony: {
            id: 'arcadia_castle_balcony',
            name: 'アルカディア城・屋上バルコニー',
            bgm: 'town',
            encounter: null,
            region: 'castle',
            grid: [
                '~~~~~~~~~~~~~~~',
                '~JJJJJJJJJJJJJ~',
                '~J=F=======F=J~',
                '~J===========J~',
                '~J===========J~',
                '~J=F=======F=J~',
                '~J===========J~',
                '~J=====S=====J~',
                '~WWWWWWWWWWWWW~'
            ],
            warps: [
                { x: 7, y: 7, to: 'arcadia_castle_hall', tx: 3, ty: 4, dir: 'down' }
            ],
            chests: [
                { id: 'balc_c1', x: 11, y: 3, item: 'ygg_leaf', msg: 'バルコニーの片隅の宝箱から秘宝【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [
                { id: 'balc_p1', x: 3, y: 4, kind: 'pot', medal: 1, msg: '花壇脇のツボの中から【小さなメダル】を見つけた!!' }
            ],
            npcs: [
                {
                    id: 'npc_balc_view', name: '星見の侍女', x: 6, y: 3, sprite: 'maid', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '星見の侍女', text: 'まあ、本当に魔王を倒してお二人で戻ってこられたんですね!! 約束通り、お城特製のランチバスケットをお持ちしましょうか♪' },
                            { sp: 'braver', name: 'ブレイバー', text: 'おおっ、気が利くなぁ!! セレス、平和になった町を見ながらメシ食おうぜ!!' },
                            { sp: 'ceres', name: 'セレス', text: 'ええっ、約束ちゃんと覚えててくれたのね……ふふっ、嬉しいわ♪' }
                        ];
                        return [
                            { sp: null, name: '星見の侍女', text: 'まあセレス様、ブレイバー様！ ここからはアルカディアの町が一望できて風が気持ちいいでしょう？ 恋人同士で来ると幸せになれるって噂なんですよ♪' },
                            { sp: 'ceres', name: 'セレス', text: 'こ、恋人だなんてっ!! 私たちはただの幼馴染よっ///' },
                            { sp: 'braver', name: 'ブレイバー', text: 'おー、ほんといい風だな！ 魔王を倒したらまたここでメシでも食おうぜ！' },
                            { sp: 'ceres', name: 'セレス', text: '（……もう、ブレイバーったら……でも、ちょっと嬉しいかも♪）' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 3. 宿屋『星見の寝屋』（一泊20Gで全回復＋隠し階段！戻り座標を安全な (1,2) に修正！）
        // =====================================================================
        arcadia_inn: {
            id: 'arcadia_inn',
            name: '宿屋『星見の寝屋』',
            bgm: 'town',
            encounter: null,
            region: 'town',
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
            warps: [
                { x: 6, y: 9, to: 'arcadia_town', tx: 5, ty: 7, dir: 'down' }
            ],
            furniture: [
                { x: 4,  y: 2, kind: 'dresser', item: 'herb', id: 'inn_dr1', msg: '客室のタンスを開けた！ 中から『やくそう』と「いびき防止マクラの説明書」を見つけた！' },
                { x: 10, y: 2, kind: 'bookshelf', msg: '【宿泊客の落書き帳】「ここの羽毛ベッド最高！ でも隣の部屋のおじさんのイビキがドラゴン級で全然眠れなかった……」' },
                { x: 2,  y: 1, kind: 'bed', msg: 'ふっかふかの羽毛ベッドだ！ お金を払って泊まれば朝までぐっすり眠れそう。' },
                { x: 8,  y: 1, kind: 'bed', msg: '誰かの布団だ。おや、枕の下に「明日こそ筋トレする！」と書いた紙がある…（3日連続で書いてある）' },
                { x: 10, y: 7, kind: 'fireplace', msg: 'パチパチと暖炉の火が暖かい。心までホッとするなあ。' }
            ],
            pots: [
                {
                    id: 'inn_secret_pot', x: 1, y: 3, kind: 'push_pot', pushDir: 'right',
                    revealWarp: { x: 1, y: 3, to: 'arcadia_inn_cellar', tx: 4, ty: 4, dir: 'up' },
                    msg: 'んっ！？ このツボの下からヒヤッとした風が……グググッ！ ツボを押し退けると【隠し階段】が現れた!!'
                },
                { id: 'inn_pot2', x: 11, y: 5, kind: 'pot', gold: 18, msg: '廊下のツボから 18G を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_innkeeper', name: '宿屋の女将', x: 4, y: 5, sprite: 'innkeeper', wander: false,
                    service: { type: 'inn', price: 20, greeting: 'いらっしゃいませ『星見の寝屋』へ！ ひと晩【20G】で体力も魔力もバッチリ全回復しますよ♪ お泊まりになりますか？' }
                },
                {
                    id: 'npc_snore_guest', name: '旅の商人', x: 9, y: 6, sprite: 'merchant', wander: true, wanderR: 2,
                    talk(s) {
                        return [
                            { sp: null, name: '旅の商人', text: 'ふぁ〜あ、よく寝た！ ちなみに昨夜「ドラゴンの咆哮みたいなイビキが聞こえた」って苦情が来たらしいが……ハハハ、俺のことじゃないといいんだがな！ガハハ！' }
                        ];
                    }
                }
            ],
            chests: []
        },

        // 宿屋の隠し地下小部屋（戻り先をツボのない (1, 2) へ修正！）
        arcadia_inn_cellar: {
            id: 'arcadia_inn_cellar',
            name: '星見の寝屋・秘密の床下倉庫',
            bgm: 'dungeon',
            encounter: null,
            region: 'town',
            grid: [
                'XXXXXXXXX',
                'X:::::::X',
                'X:::::::X',
                'X:::::::X',
                'X:::::::X',
                'XXXXUXXXX'
            ],
            warps: [
                { x: 4, y: 5, to: 'arcadia_inn', tx: 1, ty: 2, dir: 'up' }
            ],
            chests: [
                { id: 'inn_c1', x: 2, y: 2, medal: 1,        msg: '床下倉庫の宝箱から【小さなメダル】を発見した!!' },
                { id: 'inn_c2', x: 6, y: 2, item: 'hi_herb', msg: '貯蔵されていた【上やくそう】を見つけた！' }
            ],
            pots: [
                { id: 'inn_cp1', x: 4, y: 2, kind: 'barrel', gold: 65, msg: 'へそくりタルだ!! 「女将には内緒のへそくり 65G」を手に入れた！（ごめん亭主！）' }
            ],
            npcs: []
        },

        // =====================================================================
        // 4. 食事処『満腹酒場ブレイズ』
        // =====================================================================
        arcadia_eatery: {
            id: 'arcadia_eatery',
            name: '食事処『満腹酒場ブレイズ』',
            bgm: 'town',
            encounter: null,
            region: 'town',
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
            warps: [
                { x: 6, y: 9, to: 'arcadia_town', tx: 27, ty: 7, dir: 'down' }
            ],
            furniture: [
                { x: 2, y: 1, kind: 'fireplace', msg: '大鍋で「星屑シチュー」がグツグツ煮えている！ めちゃくちゃ良い匂いがして腹が減ってきた……！' },
                { x: 3, y: 4, kind: 'table', msg: '食べかけの焼き鳥の串が山積みだ。「串の数だけ男は強くなる」と誰かが書いている。' }
            ],
            pots: [
                { id: 'eat_barrel1', x: 1,  y: 2, kind: 'barrel', item: 'antidote', msg: 'タルの中から『どくけしそう』を見つけた！' },
                { id: 'eat_barrel2', x: 11, y: 8, kind: 'barrel', gold: 22,         msg: '酒樽のスキマから 22G を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_chef', name: '酒場の女将リナ', x: 8, y: 1, sprite: 'chef', wander: false,
                    service: { type: 'eatery', menuId: 'arcadia', greeting: 'いらっしゃい『満腹酒場ブレイズ』へ！ 腹が減っちゃ魔王も倒せないよ！ 何を食べていくかい？' }
                },
                {
                    id: 'npc_drunk', name: 'ほろ酔いの常連客', x: 4, y: 5, sprite: 'drunk', wander: true, wanderR: 2,
                    talk(s) {
                        return [
                            { sp: null, name: 'ほろ酔い常連客', text: 'うい〜っ！ 聞いてくれよ勇者クン！ きのう東の洞窟でミミックに噛まれてよぉ、ケツのポケットの財布ごと持ってかれたんだぜ〜！' },
                            { sp: null, name: 'ほろ酔い常連客', text: '洞窟の奥の宝箱には気をつけろよな〜ガハハ！' }
                        ];
                    }
                },
                {
                    id: 'npc_info_broker', name: '酒場の情報屋', x: 10, y: 5, sprite: 'rogue', wander: false,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '酒場の情報屋', text: 'ククク……まさか魔王ヴァルゴスまで討ち果たすとはな。あんたらに教えることなんざもうねえ……と思いきや、サハラ南・フロスト北・古代遺跡の東に、魔王すら恐れた超危険秘境があるらしいぜ。腕に覚えがあるなら行ってみな！' }
                        ];
                        if (s.flags.ch1_boss_clear) return [
                            { sp: null, name: '酒場の情報屋', text: 'ククク……鉄甲ガーディアンを見事に撃破したそうだな！ これからも敵の弱点属性と『防御』のタイミングを見極めれば、どんな強敵にも勝てるぜ！' }
                        ];
                        if (!s.flags.learned_boss_weak) {
                            s.flags.learned_boss_weak = true;
                            window.DQ_ENGINE.addMemo('boss1_weak', '【噂】試練の洞窟の番人『鉄甲ガーディアン』は分厚い金属鎧を纏っているらしい。');
                        }
                        return [
                            { sp: null, name: '酒場の情報屋', text: 'ククク…いい情報をタダでやろう。試練の洞窟の番人『鉄甲ガーディアン』は分厚い金属鎧を纏っている。' },
                            { sp: null, name: '酒場の情報屋', text: '金属鎧には雷がよく通るって話だぜ。それに奴が力を溜めだしたら、まともに食らわないよう気をつけな。' }
                        ];
                    }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 5. 王都・武器防具＆道具屋＋小さなメダル交換所
        // =====================================================================
        arcadia_shop: {
            id: 'arcadia_shop',
            name: '王都 武器防具・道具店',
            bgm: 'town',
            encounter: null,
            region: 'town',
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
            warps: [
                { x: 6, y: 9, to: 'arcadia_town', tx: 5, ty: 13, dir: 'down' }
            ],
            furniture: [
                { x: 2,  y: 1, kind: 'bookshelf', msg: '【武器カタログ】『銅の剣・鉄の大剣・革の鎧・鎖帷子など各種取り揃え！』' },
                { x: 10, y: 1, kind: 'bookshelf', msg: '【道具ガイド】『森や洞窟では毒に注意！ どくけしそうを携帯しよう。』' }
            ],
            pots: [
                { id: 'shop_pot1', x: 1, y: 7, kind: 'pot', item: 'herb', msg: '試供品の『やくそう』を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_equip_shop', name: '武器防具屋の親父', x: 3, y: 2, sprite: 'merchant', wander: false,
                    service: {
                        type: 'shop', title: '⚔️ 王都・武器防具屋',
                        greeting: 'いらっしゃい！ 魔王軍に負けない頑丈な武具を揃えてるぜ！',
                        items: ['w_copper', 'w_prayer_rod', 'w_iron_broad', 'a_leather', 'a_chain', 's_leather', 's_iron']
                    }
                },
                {
                    id: 'npc_item_shop', name: '道具屋のお姉さん', x: 9, y: 2, sprite: 'woman', wander: false,
                    service: {
                        type: 'shop', title: '🧪 王都・道具屋',
                        greeting: '旅の必需品はお任せください♪ やくそうは多めに持つと安心ですよ！',
                        items: ['herb', 'hi_herb', 'antidote', 'magic_water', 'chimera_wing', 'ygg_leaf']
                    }
                },
                {
                    id: 'npc_medal_king', name: '小さなメダル愛好家', x: 10, y: 7, sprite: 'king', wander: false,
                    service: { type: 'medal', greeting: 'ホッホッホ！ 世界中に散らばる『小さなメダル』を集めておるのじゃ！ 見つけたらレア品と交換しようぞ！' }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 6. 星光の教会（★王様と会話後に入るとセレスが自動で駆け寄って仲間加入イベント発生!!）
        // =====================================================================
        arcadia_church: {
            id: 'arcadia_church',
            name: '星光の教会',
            bgm: 'town',
            encounter: null,
            region: 'town',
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
            warps: [
                { x: 6, y: 9, to: 'arcadia_town', tx: 27, ty: 13, dir: 'down' }
            ],
            onEnter(s) {
                // ★王様と話した後に教会へ入れば、セレスから自動で話しかけて物語がスムーズに進行！
                if (s.flags.king_talked && !s.flags.ceres_joined) {
                    return [
                        { sp: 'ceres', name: 'セレス', text: 'あっ、ブレイバー!! 待ってたわ！ 王様から話は聞いたのね！' },
                        { sp: 'ceres', name: 'セレス', text: '私も『境界のオーブ』の声を聞ける巫女として、一緒に行くわ！ ほら、早く準備しましょ！' },
                        { sp: 'braver', name: 'ブレイバー', text: 'おおっ、セレスがいてくれるなら百人力だな！ よろしく頼むぜ！' },
                        { sp: 'ceres', name: 'セレス', text: 'あ、それと……ほら、これ！ べ、別に徹夜して縫ったわけじゃないんだから！ 余った布で作っただけよ、はいっ！' },
                        { sp: null, name: 'システム', text: '✨『セレスのお守り（守備+4・素早さ+3）』を受け取り、ブレイバーが装備した！' },
                        { sp: 'braver', name: 'ブレイバー', text: 'うおお、めっちゃ精巧な刺繍じゃん！ ありがとうセレス、いい魔除けになりそうだぜ！' },
                        { sp: 'ceres', name: 'セレス', text: '（……やっぱり気づかないのね、この鈍感勇者っ！） もうっ、行くわよ！ 井戸端のおじいさんから『試練の洞窟』の合言葉を聞きましょ！' },
                        { sp: null, name: 'システム', text: '🎉 僧侶【セレス】が仲間になった！' },
                        { action: 'join_ceres' }
                    ];
                }
                return null;
            },
            furniture: [
                { x: 3, y: 7, kind: 'bookshelf', msg: '【聖典】『境界のオーブは清らかな祈りに応える。巫女セレスの祈りが勇者の刃を導くだろう。』' },
                { x: 9, y: 7, kind: 'bookshelf', msg: '【セレスの日記（うっかり置き忘れ）】「…ブレイバーって本当に無鉄砲なんだから！ でも困ってる人を放っておけないところが、ちょっとだけ…いや、かなり好きかも///」 ……しまった、見なかったことにしよう！！' }
            ],
            pots: [
                { id: 'church_pot', x: 11, y: 2, kind: 'pot', item: 'magic_water', msg: '教会の清めのツボから【まほうのせいすい】を分けてもらった！' }
            ],
            npcs: [
                {
                    id: 'npc_priest', name: '神父様', x: 6, y: 2, sprite: 'priest', wander: false,
                    service: { type: 'church', greeting: '星々の導きがあらんことを。冒険の書に記録（セーブ）や、仲間の治療を行いますか？' }
                },
                {
                    id: 'npc_ceres_join', name: 'セレス', x: 6, y: 5, sprite: 'ceres', wander: false,
                    hideIfFlag: 'ceres_joined',
                    talk(s) {
                        if (!s.flags.king_talked) {
                            return [
                                { sp: 'ceres', name: 'セレス', text: 'あっ、ブレイバー！ 昨夜の魔王襲撃、大変だったわね……まずは北のアルカディア城（2階の王の間）へ行って、王様のお話を聞いてきて！' },
                                { sp: 'ceres', name: 'セレス', text: '王様のお話を聞いて戻ってきたら、私もすぐ一緒に行くから、ここで待ってるわね！' }
                            ];
                        }
                        return MAPS.arcadia_church.onEnter(s);
                    }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 7. 鍛冶屋『ブレイバーの家』＆ 7B. 城下町の民家
        // =====================================================================
        arcadia_home: {
            id: 'arcadia_home',
            name: '鍛冶屋ゴウ（ブレイバーの家）',
            bgm: 'town',
            encounter: null,
            region: 'town',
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
            warps: [
                { x: 5, y: 8, to: 'arcadia_town', tx: 5, ty: 19, dir: 'down' }
            ],
            furniture: [
                { x: 8, y: 1, kind: 'dresser', item: 'herb', id: 'home_dr1', msg: '自分のタンスから非常用の『やくそう』を取り出した！' },
                { x: 6, y: 1, kind: 'bed', msg: '17年間寝てきた馴染みのベッドだ。' },
                { x: 7, y: 3, kind: 'bookshelf', msg: '【親父の古い日記】『17年前の星が降る夜、境界の神殿の前で泣いていた赤ん坊を拾った。胸に小さな星のアザがあったから、名は「ブレイバー」と付けた。いつか大きく羽ばたいてくれよな。』' },
                { x: 2, y: 1, kind: 'fireplace', msg: '剣を鍛える炉が赤々と燃えている。鉄と炭の匂いが実家そのものだ。' }
            ],
            pots: [
                { id: 'home_pot1', x: 1, y: 2, kind: 'pot', gold: 30, msg: '炉の横のツボに『お小遣い 30G』が入っていた！ 親父ありがとう！' }
            ],
            npcs: [
                {
                    id: 'npc_dad', name: '鍛冶屋の親父ゴウ', x: 4, y: 4, sprite: 'dad', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vulcanus_clear) return [
                            { sp: null, name: '親父ゴウ', text: 'うおおおおっブレイバー!! ボルクと俺が若い頃に尻尾を巻いて逃げ帰った『紅蓮の鍛冶神殿』――阿修羅鍛冶神ヴルカヌスを本当に倒しちまったのか!!' },
                            { sp: null, name: '親父ゴウ', text: 'ガハハハ……!! 俺の自慢の息子だ!! もう鉄くずどころじゃねぇ、大泣きしてもいいかブレイバー!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'ははっ、親父とボルク師匠の落書き碑、ちゃんと見つけたぜ!! 俺の鍛冶魂は親父譲りだからな!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '親父ゴウ', text: 'ガハハハ……!! 帰ってきたかブレイバー!! ボルク師匠と打った星屑の剣で、本当に世界を救っちまうとはな……!! ちくしょう、また目から鉄くずが止まらねぇぜ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'ただいま、親父!! 親父に鍛えてもらったおかげで最後までやり切れたぜ!!' }
                        ];
                        if (s.flags.stardust_forged) return [
                            { sp: null, name: '親父ゴウ', text: 'おおっ……その剣は!! ボルク師匠のところで【星屑の剣】を打ち上げてきたのか!! さすが俺の息子だ、魔王ヴァルゴスに負けんなよ!!' }
                        ];
                        if (s.flags.ch1_boss_clear) return [
                            { sp: null, name: '親父ゴウ', text: 'ガハハハ!! さすが俺の息子だ！ 試練の洞窟を突破しやがったか！ セレス嬢ちゃんを泣かせるんじゃねえぞ！' },
                            { sp: 'ceres', name: 'セレス', text: 'も、もうおじさんったら、やめてくださいよぅ///' }
                        ];
                        return [
                            { sp: null, name: '親父ゴウ', text: 'おうブレイバー！ ついに王様から魔王討伐の命を受けたってな！ 泣くなよ俺、目から鉄くずが入っただけだぜ……！' },
                            { sp: 'braver', name: 'ブレイバー', text: '親父、絶対に魔王を倒して帰ってくるからな！' },
                            { sp: null, name: '親父ゴウ', text: 'おう！ 無茶だけはするなよ。困ったら宿屋や酒場でゆっくり休んでいけ！' }
                        ];
                    }
                }
            ],
            chests: []
        },

        arcadia_house2: {
            id: 'arcadia_house2',
            name: '城下町の民家',
            bgm: 'town',
            encounter: null,
            region: 'town',
            grid: [
                'WWWWWWWWWWW',
                'W_B___T_K_W',
                'W_________W',
                'W___H_____W',
                'W_________W',
                'W_________W',
                'W_________W',
                'W_________W',
                'WWWWWEWWWWW'
            ],
            warps: [
                { x: 5, y: 8, to: 'arcadia_town', tx: 27, ty: 19, dir: 'down' }
            ],
            furniture: [
                { x: 6, y: 1, kind: 'dresser', item: 'antidote', id: 'h2_dr1', msg: '他人の家のタンスを開けた！ 『どくけしそう』を見つけた！（住人「おいっ！勇者特権かよ！」）' },
                { x: 8, y: 1, kind: 'bookshelf', msg: '【小説『魔王様のお引っ越し』】「ツボを勝手に割る勇者が多すぎて、今月のツボ代が赤字です……」と書いてある。' }
            ],
            pots: [
                { id: 'h2_pot1', x: 9, y: 6, kind: 'pot', gold: 15, msg: 'ツボの中から 15G を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_pot_victim', name: 'ツボを愛する男', x: 4, y: 4, sprite: 'villager2', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: 'ツボを愛する男', text: '本当に魔王を倒しちまったか……!! 約束通り、俺んちのツボとタンスを漁った件は水に流してやるぜ！ 世界を救ってくれてありがとな、勇者!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'へへっ、これからもツボは大事にな！' }
                        ];
                        return [
                            { sp: null, name: 'ツボを愛する男', text: 'おい勇者！ お前、他人の家に入って当たり前みたいにタンスとツボを漁ってるだろ！？ ……まあ、魔王を倒してくれるなら許してやるけどさ！！' },
                            { sp: 'braver', name: 'ブレイバー', text: 'ハハッ、冒険者のたしなみだからな！（悪びれない笑顔）' }
                        ];
                    }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 8. 王都の井戸の底（ツボ押しは安全に左(4,3)へ動き、上(5,2)の隠し通路が開く！）
        // =====================================================================
        arcadia_well: {
            id: 'arcadia_well',
            name: '王都・古井戸の底',
            bgm: 'dungeon',
            encounter: null,
            region: 'town',
            grid: [
                'XXXXXXXXXXX',
                'X::::X::::X',
                'X::::X::::X',
                'X:::::~~~~X',
                'X:::::~~~~X',
                'X:::::::::X',
                'X:::::::::X',
                'X:::::::::X',
                'XXXXXUXXXXX'
            ],
            warps: [
                { x: 5, y: 8, to: 'arcadia_town', tx: 12, ty: 6, dir: 'right' }
            ],
            chests: [
                { id: 'well_c1', x: 2, y: 2, item: 's_leather', msg: 'おおっ！ 井戸の底で【かわのたて（守備+7）】を発見した!!' },
                { id: 'well_c2', x: 8, y: 1, medal: 1,          msg: '隠し通路の奥で【小さなメダル】を見つけた!!' }
            ],
            pots: [
                {
                    id: 'well_secret_pot', x: 5, y: 3, kind: 'push_pot', pushDir: 'left',
                    revealOpenTile: { x: 5, y: 2, tile: ':' },
                    msg: 'グググッ！ 井戸の底のツボを押し退けると、壁のひび割れが崩れて右奥への【隠し通路】が開いた!!'
                }
            ],
            npcs: [
                {
                    id: 'npc_well_man', name: '井戸に住む仙人(?)', x: 3, y: 6, sprite: 'elder', wander: true, wanderR: 2,
                    talk(s) {
                        return [
                            { sp: null, name: '井戸の仙人', text: 'ふぉっふぉっふぉ！ 家賃タダだからここに住んで30年じゃ！ ただし雨の日はちょっと水没するのが玉に瑕じゃな！' },
                            { sp: 'braver', name: 'ブレイバー', text: 'いや、それ致命的じゃないか!? 風邪ひくなよじいさん！' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 9. 始まりの草原フィールド（東関所のワープなしDを撤去！）
        // =====================================================================
        field_ch1: {
            id: 'field_ch1',
            name: '始まりの草原（アルカディア領）',
            bgm: 'field',
            encounter: 'field_ch1',
            encounterRate: 0.044, minEncounterSteps: 13,
            region: 'field',
            grid: [
                '^^^^^^^^^^^^^^^^^,,^^^^^^^^^^^^^^^^^^',
                '^^^^^....###.....,,.....###......^^^^',
                '^^^^..WWW........,,.........XXX..#^^^',
                '^^^^..WDW........,,.........XDX..#^^^',
                '^^^...,,,,.......,,........,,,,...##^',
                '^^...,,,,,,,.....,,.......,,,,,,...#^',
                '^^..,,F,,,,,,....,,......,,,,,F,,..#^',
                '^....,,,,,,,,....,,......,,,,,,,,...^',
                '^...,,,,..,,,....,,......,,,..,,,,..^',
                '^..,,,..~~~,,,,,,..,,,,,,~~~..,,,,..^',
                '^..,,,..~~~,,,,,,,,,,,,,,~~~..,,,,.##',
                ',,,,,,,,QQQ,,,,,,,,,,,,,,QQQ,,,,,,,,,',
                ',,,,,,,,QQQ,,,,,,,,,,,,,,QQQ,,,,,,###',
                '^..,,,..~~~.....,,,,.....~~~..,,,,.##',
                '^..,,,..~~~..P..,,,,..o..~~~..,,,,..^',
                '^...,,..~~~.....,,,,.....~~~..,,,...^',
                '^...,,..~~~.....,,,,.....~~~..,,,..F^',
                '^....,,,......F.,,,,.F......,,,,....^',
                '^^....,,,,,.....,,,,......,,,,,....#^',
                '^^..P..,,,,,,...,,,,....,,,,,,..P.##^',
                '^^^.....,,,,,...,,,,....,,,,,....##^^',
                '^^^^^....##.....,,,,.....##.....^^^^^',
                '^^^^^^^^^^^^^^^^^,,^^^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 7,  y: 3,  to: 'arcadia_town',    tx: 16, ty: 21, dir: 'up' },
                { x: 29, y: 3,  to: 'cave_b1',         tx: 12, ty: 17, dir: 'up' },
                { x: 36, y: 11, to: 'field_ch2',       tx: 1,  ty: 7,  dir: 'right' },
                { x: 17, y: 0,  to: 'field_ch1_north', tx: 13, ty: 19, dir: 'up' },
                { x: 18, y: 0,  to: 'field_ch1_north', tx: 14, ty: 19, dir: 'up' },
                { x: 17, y: 22, to: 'field_ch1_south', tx: 15, ty: 1,  dir: 'down' },
                { x: 18, y: 22, to: 'field_ch1_south', tx: 16, ty: 1,  dir: 'down' },
                { x: 0,  y: 11, to: 'field_ch1_west',  tx: 27, ty: 10, dir: 'left' },
                { x: 0,  y: 12, to: 'field_ch1_west',  tx: 27, ty: 11, dir: 'left' }
            ],
            // ★教会に寄らず『試練の洞窟』の前まで来た場合、セレスが全力で追いかけて合流してくれるイベント！
            onStep(s, px, py) {
                if (!s.flags.ceres_joined && px === 29 && py === 4) {
                    const talkTip = !s.flags.king_talked
                        ? 'ちなみに、お城の王様に挨拶しておくと旅の支度金（100G）ももらえるし、洞窟の石扉の合言葉は王都の井戸端で聞けるわよ♪'
                        : (!s.flags.learned_cave_pass
                            ? 'あ、そうそう！ 洞窟の奥の石扉には合言葉がいるらしいから、まだなら王都の井戸端のおじいさんに聞いてから進みましょ！'
                            : '合言葉『ほしくずのひかり』もバッチリね！ さあ、2人で『試練の洞窟』へ挑みましょ♪');
                    const openingLine = s.flags.king_talked
                        ? 'はぁ、はぁ……ちょっとブレイバー!! もう、教会でずっと待ってたのに置いていくなんてひどいわっ!!'
                        : 'はぁ、はぁ……ちょっとブレイバー!! 王様がお城で待ってるのに、そのまま洞窟まで来ちゃうなんて無鉄砲すぎるわよっ!!';
                    const reasonLine = s.flags.king_talked
                        ? '当たり前よ！ あなた一人で『試練の洞窟』に突っ込んだら心配でしょうがないんだから！ 私も『境界のオーブ』の声を聞ける巫女として一緒に行くわよ！'
                        : '当たり前よ！ 王様からは東の洞窟で【太陽の聖印】を取ってきてほしいって大事な依頼が出てるの！ あなた一人で行かせられないから、私も巫女として一緒に行くわよ！';
                    return [
                        { action: 'cutscene', steps: [
                            { type: 'face_player', dir: 'down' },
                            { type: 'player_emote', text: '❗', frames: 26, sfx: 'blip', wait: 10 },
                            { type: 'spawn_actor', id: 'ceres_chase', sprite: 'ceres', x: 26, y: 8, dir: 'right' },
                            { type: 'emote', id: 'ceres_chase', text: '💦', frames: 36 },
                            { type: 'move', id: 'ceres_chase', path: [[28, 8], [28, 6], [29, 6], [29, 5]], dash: true, speed: 0.28 },
                            { type: 'face_actor', id: 'ceres_chase', dir: 'up' },
                            { type: 'emote', id: 'ceres_chase', text: '💢', frames: 30, wait: 10 }
                        ] },
                        { sp: 'ceres', name: 'セレス', text: openingLine },
                        { sp: 'braver', name: 'ブレイバー', text: 'うわっ、セレス!? ここまで走って追いかけてきてくれたのか!?' },
                        { sp: 'ceres', name: 'セレス', text: reasonLine },
                        { sp: 'ceres', name: 'セレス', text: 'あ、それと……ほら、これ！ べ、別に徹夜して縫ったわけじゃないんだから！ 余った布で作っただけよ、はいっ！' },
                        { sp: null, name: 'システム', text: '✨『セレスのお守り（守備+4・素早さ+3）』を受け取り、ブレイバーが装備した！' },
                        { sp: 'braver', name: 'ブレイバー', text: 'うおお、めっちゃ精巧な刺繍じゃん！ ありがとうセレス、いい魔除けになりそうだぜ！' },
                        { sp: 'ceres', name: 'セレス', text: `（……やっぱり気づかないのね、この鈍感勇者っ！） もうっ、行くわよ！ ${talkTip}` },
                        { action: 'cutscene', steps: [
                            { type: 'move', id: 'ceres_chase', path: [[29, 4]], speed: 0.24 },
                            { type: 'remove_actor', id: 'ceres_chase' }
                        ] },
                        { sp: null, name: 'システム', text: '🎉 僧侶【セレス】が仲間になった！' },
                        { action: 'join_ceres' }
                    ];
                }
                return null;
            },
            signs: [
                {
                    x: 13, y: 14,
                    title: '🪧 尋ね人の張り紙（看板）',
                    prompt: '街道沿いの大きな木の看板に、村人の似顔絵入りの張り紙が画びょうで留められている……！',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        badge: '🪧 尋 ね 人（アルカディア村・町内会）',
                        headline: 'きのこ婆をさがしています。',
                        portraitKey: 'kinokobaa',
                        portraitCaption: '似顔絵（近所の方のスケッチ）',
                        body: '【名前】キノコ婆（アルカディア西通り在住の村人）\n【特徴】立派なキノコ頭のおばあちゃん。いつも関西弁でブツブツ世話を焼いてくれる、少し口うるさいけれどご近所の名物おばあちゃんです。\n【いなくなった日】つい先日、「ちょっとそこまで行ってくるわ」と出かけたきり、ある日ふっと姿を消してしまいました。\n\n村のみんなが帰りを待っています。お見かけになった方は、ぜひご一報ください。',
                        footer: '連絡先：アルカディア町内会（ささやかなお礼をご用意しています）'
                    }
                },
                {
                    x: 4, y: 19,
                    title: '🪧 スライム自治会のお知らせ',
                    text: '【お願い】最近、勇者様のレベル上げで毎日50匹ほど倒されており深刻な人手不足です。せめて倒す前に『ぬすむ』だけはやめてください。（スライム自治会長 ぷるお）'
                },
                {
                    x: 32, y: 19,
                    title: '🪧 アルカディア四方道標',
                    text: '【道標】北西：王都アルカディア ／ 北：風見の高原（Lv4〜7） ／ 北東：試練の洞窟 ／ 西：ささやきの小道（その先は危険!） ／ 南：星見の湖畔（メタル噂あり!） ／ 東の関所：霧の樹海（第2章）'
                }
            ],
            npcs: [
                {
                    id: 'npc_field_farmer', name: '道に迷った農夫', x: 16, y: 9, sprite: 'villager2', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '農夫', text: 'おおっ、世界を救った勇者ブレイバーさんじゃないか!! 平和になって街道も安心して歩けるようになったよ！ ありがとうな!!' }
                        ];
                        if (s.flags.forest_lord_clear) return [
                            { sp: null, name: '農夫', text: 'ええっ!? あの恐ろしい『禁断の魔獣の森』の主・呪樹王ヴェルダロスを倒しちまったのか!? あんたら本当にバケモノじみた強さだな!!' }
                        ];
                        return [
                            { sp: null, name: '農夫', text: 'おおっ冒険者さん！ 最近は四方八方に街道が開拓されてな！ 西の『ささやきの小道』、南の『星見の湖畔』、北の『風見の高原』とレベル上げスポットがいっぱいあるんだぞ！' },
                            { sp: null, name: '農夫', text: '……ただし！ 西の小道のもっと奥にある『禁断の魔獣の森』だけは絶対に近寄るなよ！ あそこはLv.15以上ないと一瞬で消し飛ばされる魔境だぞ!!' }
                        ];
                    }
                },
                {
                    id: 'npc_east_gate_block', name: '東関所の騎士', x: 34, y: 11, sprite: 'soldier', wander: false,
                    hideIfFlag: 'ch1_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '東関所の騎士', text: 'すまないが、この先の『霧の樹海』は魔物が溢れていて危険だ。北東の『試練の洞窟』で【太陽の聖印】を手に入れてくるまでは通せないぞ！' }
                        ];
                    }
                },
                {
                    id: 'npc_east_gate_open', name: '東関所の騎士', x: 34, y: 10, sprite: 'soldier', wander: false,
                    showIfFlag: 'ch1_boss_clear',
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '東関所の騎士', text: '敬礼!! この関所を越えて旅立ったあんたらが、まさか本当に魔王を倒して帰ってくるとはな！ いつでも自由に通行してくれ、英雄たち!!' }
                        ];
                        return [
                            { sp: null, name: '東関所の騎士', text: 'おおっ!! 【太陽の聖印】の輝き、確かに見届けた!! 東の『霧の樹海』へ通すぞ！' },
                            { sp: null, name: '東関所の騎士', text: '樹海を抜けた先が『霧の港町ポルト』だ。気をつけて行ってこいよ、勇者ブレイバー!!' }
                        ];
                    }
                }
            ],
            chests: [
                { id: 'field_c1',     x: 3,  y: 7,  item: 'herb',        msg: '草原の宝箱から【やくそう】を見つけた！' },
                { id: 'field_c2',     x: 32, y: 6,  gold: 55,            msg: '岩陰の宝箱から【55G】を見つけた！' },
                { id: 'field_c_east', x: 33, y: 16, item: 'antidote',    msg: '花畑の隅の宝箱から【どくけしそう】を見つけた！' },
                { id: 'field_c_west', x: 3,  y: 16, item: 'magic_water', msg: '西の川辺の宝箱から【まほうのせいすい】を見つけた！' }
            ],
            pots: [
                { id: 'field_p1', x: 20, y: 14, kind: 'pot', item: 'herb', msg: '癒やしの泉の横のツボから【やくそう】を見つけた！' }
            ]
        },

        // =====================================================================
        // 9B. 北の新エリア『風見の高原』（29×21・Lv4〜7育成＋崖ジョーク＆ミミック看板＋隠し洞穴）
        // =====================================================================
        field_ch1_north: {
            id: 'field_ch1_north',
            name: '風見の高原（アルカディア北領）',
            bgm: 'field',
            encounter: 'field_ch1_north',
            encounterRate: 0.052, minEncounterSteps: 11,
            region: 'field',
            grid: [
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
                '^^^^....,,,.....,,,......^^^^',
                '^^^...,,F,,,...,,V,,......^^^',
                '^^...,,,..,,,.,,,..,,P....#^^',
                '^^..,,,....,,,,,.....,,,..#^^',
                '^...,,..^^..,,,..^^...,,...#^',
                '^..,,,.^^^^.,o,.^^^^..,,,..#^',
                '^..,,,..^^..,,,..^^...,,,..#^',
                '^...,,,,...,,,,,...,,,,,...#^',
                '^^...,,,,,,..P..,,,,,,....##^',
                '^^.^^^^...,,,,,,,...###...##^',
                '^.^...^,,,,.....,,,,..##...#^',
                '^.^...^,,,..###..,,,...#...#^',
                '^.^...^,,,..#.#..,,,...##..#^',
                '^..^^^^,,,...,,,...,,,.....#^',
                '^..##..,,,,.,,,,.,,,,..P...#^',
                '^^..##...,,,,,,,,,....###..^^',
                '^^^..###....,,,......###..^^^',
                '^^^^...#....,,,.....##...^^^^',
                '^^^^^.......,,,.........^^^^^',
                '^^^^^^^^^^^^^,,^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 13, y: 20, to: 'field_ch1', tx: 17, ty: 1, dir: 'down' },
                { x: 14, y: 20, to: 'field_ch1', tx: 18, ty: 1, dir: 'down' }
            ],
            signs: [
                {
                    x: 21, y: 3,
                    title: '🪧 絶景ポイントの看板',
                    text: '【アルカディア観光協会】ここは見晴らし抜群の『風見の崖』！ ※崖から飛び降りても王都へワープしません。普通にケガしますのでおやめください。'
                },
                {
                    x: 13, y: 9,
                    title: '🪧 冒険者の落書き看板',
                    text: '『俺は今日ここでLv.10まで上げるぜ!!』——3日前の熱血冒険者 ／ （下の殴り書き）『やくそう切れた帰る』——2時間後の同じ冒険者'
                },
                {
                    x: 23, y: 15,
                    title: '🪧 ミミック消費者センター',
                    prompt: '怪しげな注意書きがびっしり書かれた看板がある……読んでみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        badge: '📦 宝箱に関するご注意',
                        headline: 'ミミック被害 急増中!!',
                        body: '【ミミック消費者センター調べ】\nこの高原の東側にある2つの宝箱のうち、\nなんと『50％』は本物のミミックです!!\n\n残り50％は豪華なお宝です。\n開ける前に心の準備とHP回復をお忘れなく！\n\n※噛まれても当センターは責任を負いかねます。',
                        footer: '安心と信頼のミミック消費者センター（年中無休）'
                    }
                }
            ],
            chests: [
                { id: 'fn_c_real',   x: 25, y: 12, item: 'hi_herb',    msg: '当たり!! 宝箱から【上やくそう】を手に入れた！' },
                { id: 'fn_c_mimic',  x: 25, y: 14, mimic: true,        msg: 'ハズレ!! 看板の通り【ミミック】が飛び出してきた!!' },
                { id: 'fn_c_top',    x: 6,  y: 2,  gold: 130,          msg: '北西の崖の宝箱から【130G】を見つけた！' },
                { id: 'fn_c_sec1',   x: 4,  y: 11, item: 'power_seed', msg: '隠し岩穴の宝箱から【ちからのたね（攻撃永久+3）】を発見した!!' },
                { id: 'fn_c_sec2',   x: 4,  y: 13, medal: 1,           msg: '隠し岩穴から【小さなメダル】を発見した!!' }
            ],
            pots: [
                {
                    id: 'fn_secret_pot', x: 7, y: 12, kind: 'push_pot', pushDir: 'down',
                    revealOpenTile: { x: 6, y: 12, tile: '.' },
                    msg: 'グググッ！ 崖際のツボを押し退けると、岩壁が崩れて西の隠し岩穴へ入れるようになった!!'
                }
            ],
            npcs: [
                {
                    id: 'npc_north_scout', name: '高原の見張り番', x: 16, y: 5, sprite: 'soldier', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '見張り番', text: 'おお、よくここまで登ってきたな！ ここ『風見の高原』はがいこつ戦士やゴブリンが出るから、試練の洞窟に挑む前の腕試しにちょうどいいぞ。疲れたら中央の【癒やしの泉】で休んでいけ！' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 9C. 西の新エリア『ささやきの小道』（29×21・Lv2〜5育成＋3段階警告看板→禁断の魔獣の森！）
        // =====================================================================
        field_ch1_west: {
            id: 'field_ch1_west',
            name: 'ささやきの小道（西の林道）',
            bgm: 'field',
            encounter: 'field_ch1_west',
            encounterRate: 0.048, minEncounterSteps: 12,
            region: 'field',
            grid: [
                '#############################',
                '###....###.......###.....####',
                '##..F.....#######.....F....##',
                '##....##..#.....#..##......##',
                '#...##....#.....#....##.....#',
                '#..##.....#######.....##....#',
                '#..#......,,,,,,,......#....#',
                '#..#..P...,,...,,......#..F.#',
                '#....,,,..,,...,,..,,,......#',
                '##..P,,,..,,,o,,,..,,,.P...##',
                ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
                ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
                '##....,,,..,,,,,..,,,......##',
                '#..P..,,,..,,.,,..,,,..##...#',
                '#....,,,...,,.,,...,,,..##..#',
                '#..##..,,,,..F..,,,,....#...#',
                '#..#.....,,,,,,,,,.....##...#',
                '##..F..###..,,,..###..F....##',
                '##.....#....,,,....#.......##',
                '###.......,,,,,,,........####',
                '#############################'
            ],
            warps: [
                { x: 28, y: 10, to: 'field_ch1',              tx: 1,  ty: 11, dir: 'right' },
                { x: 28, y: 11, to: 'field_ch1',              tx: 1,  ty: 12, dir: 'right' },
                { x: 0,  y: 10, to: 'field_ch1_abyss_forest', tx: 27, ty: 10, dir: 'left' },
                { x: 0,  y: 11, to: 'field_ch1_abyss_forest', tx: 27, ty: 11, dir: 'left' }
            ],
            signs: [
                {
                    x: 23, y: 9,
                    title: '🪧 西への警告看板（第1段階）',
                    text: '⚠️【注意】この道のずっと西は『禁断の魔獣の森』に繋がっています！ 序盤の勇者さんは絶対に踏み込まないでください！（アルカディア警備隊）'
                },
                {
                    x: 6, y: 7,
                    title: '🪧 キノコ組合の看板',
                    text: '【お知らせ】この辺りの『キノコ坊主』は食用ではありません。食べると3日間『毒』状態になります。（※なお、行方不明の村人・キノコ婆さんとは別人ですので間違えて採集しないようご注意ください）'
                },
                {
                    x: 3, y: 13,
                    title: '🪧 西への警告看板（第2段階）',
                    text: '⚠️⚠️【マジで注意】本当にやめておけって!! この先の森はLv.15未満だと1ターンで全滅するぞ!! どうしても行くなら『逃げる』コマンドを信じろ！（看板設置係より）'
                },
                {
                    x: 4, y: 9,
                    title: '🪧 ☠️ 最終警告ボード',
                    prompt: 'ドクロマークが殴り書きされたボロボロの警告看板が立っている……見てみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        badge: '☠️ 立 入 厳 禁 ☠️',
                        headline: 'この先『禁断の魔獣の森』!!',
                        body: 'ここまで警告を読んでまだ西へ行くのか!?\nわかった、もう止めない!!\n\n【出現するヤバい奴ら】\n・漆黒の魔狼フェンリル（HP 285）\n・暴走タイタンゴーレム（HP 390）\n・深淵の古竜ワイバーン（HP 440）\n・稀に『はぐれメタルキング（EXP 980!）』\n\n※中のお宝は超豪華だが、命の保証は一切なし！\n　まずは『にげる』で宝箱だけ狙うのもアリだぞ！',
                        footer: '追伸：遺書用紙は王都の道具屋で売ってます（看板係）'
                    }
                }
            ],
            chests: [
                { id: 'fw_c1',   x: 25, y: 17, item: 'herb',       msg: '林の隅の宝箱から【やくそう】を見つけた！' },
                { id: 'fw_c2',   x: 5,  y: 18, gold: 90,           msg: '南西の木陰から【90G】を見つけた！' },
                { id: 'fw_sec1', x: 12, y: 3,  item: 'life_nut',   msg: '隠し空き地の宝箱から【いのちのきのみ（最大HP永久+12）】を発見した!!' },
                { id: 'fw_sec2', x: 14, y: 3,  item: 'ygg_leaf',   msg: '隠し空き地の宝箱から【せかいじゅの葉】を発見した!!' }
            ],
            pots: [
                {
                    id: 'fw_secret_pot', x: 13, y: 6, kind: 'push_pot', pushDir: 'right',
                    revealOpenTile: { x: 13, y: 5, tile: '.' },
                    msg: 'グググッ！ ツボを押し退けると、北の茂みの奥に秘密の抜け道が現れた!!'
                }
            ],
            npcs: [
                {
                    id: 'npc_west_woodcutter', name: '震える木こり', x: 10, y: 10, sprite: 'villager', wander: false,
                    talk(s) {
                        if (s.flags.forest_lord_clear) return [
                            { sp: null, name: '木こり', text: 'おおっ!! 西の『禁断の魔獣の森』の主、呪樹王ヴェルダロスを倒してくれたのか!! おかげでこっちまで流れてきてた不気味な胞子がピタッと止まったぜ、感謝するよ!!' }
                        ];
                        return [
                            { sp: null, name: '木こり', text: 'ガクガク……さっき西の『禁断の魔獣の森』をちょっと覗いたら、紫のキノコを生やした化け物や真っ黒なワイバーンと目が合っちまったんだ……!! 俺はもう二度とあっちへは行かねぇぞ!!' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 9D. 極西の超危険エリア『禁断の魔獣の森』（29×21・Lv15+推奨／凶悪魔獣＆はぐれメタルキング＆黒翼竜！）
        // =====================================================================
        field_ch1_abyss_forest: {
            id: 'field_ch1_abyss_forest',
            name: '☠ 禁断の魔獣の森（超危険区域）',
            bgm: 'dungeon',
            encounter: 'field_ch1_abyss_forest',
            encounterRate: 0.068, minEncounterSteps: 9,
            darkForest: true,
            region: 'cave',
            grid: [
                '#############################',
                '###.....###...###.........###',
                '##..AAA..#.....#..#####....##',
                '##.......#.....#..#...#....##',
                '##.......#.....#..#...#....##',
                '####V,V####...#####...###.###',
                '##...,,,.....,,,.....,,,...##',
                '#...,,,,,...,,,,,...,,,,,...#',
                '#..,,,.###..,,,,,..###.,,,..#',
                '#..,,,..#..,,,P,,,..#..,,,.##',
                '#..,,,.....,,,,,,,.....,,,,,,',
                '#..,,,.....,,,,,,,.....,,,,,,',
                '#..,,,..#..,,,,,,,..#..,,,.##',
                '#..,,,.###..,,,,,..###.,,,..#',
                '#...,,,,,...,,o,,...,,,,,...#',
                '##...,,,.....,,,.....,,,...##',
                '##..###..P...,,,...P..###..##',
                '##..#....,,,.....,,,....#..##',
                '##..#...,,,,,...,,,,,...#..##',
                '###......,,,.....,,,......###',
                '#############################'
            ],
            warps: [
                { x: 28, y: 10, to: 'field_ch1_west', tx: 1, ty: 10, dir: 'right' },
                { x: 28, y: 11, to: 'field_ch1_west', tx: 1, ty: 11, dir: 'right' }
            ],
            signs: [
                {
                    x: 14, y: 9,
                    title: '🪧 魔獣の森・生存者ボード',
                    text: '【今月の無事帰還者：2名】 1人目：歴戦の騎士団長 ／ 2人目：森に入って1歩目で全力ダッシュで引き返した賢い勇者'
                },
                {
                    x: 19, y: 16,
                    title: '🪧 先人の置き手紙看板',
                    text: '『よし！ 雑魚から逃げまくって宝箱だけ回収する作戦、大成功だぜ!! ……ん？ なんか紫のキノコを生やした巨大な木が動き出したんだが！？』——文字はここで途切れている。'
                },
                {
                    x: 9, y: 16,
                    title: '🪧 最奥の警告碑',
                    text(s) {
                        if (s.flags.forest_lord_clear) {
                            return '✨【北西の祭壇】かつて森を支配していた『古森の呪樹王 ヴェルダロス』は、勇者たちの手によって討伐された。祭壇の封印も解かれている！';
                        }
                        return '☠️【北西の祭壇】この奥に『古森の呪樹王 ヴェルダロス』が鎮座している。倒さぬ限り祭壇の秘宝は手に入らぬ。十分に鍛え、炎の魔法を備えて挑むべし！';
                    }
                }
            ],
            chests: [
                { id: 'af_c1',    x: 20, y: 3,  item: 'ygg_leaf',    msg: '魔獣の森の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'af_c2',    x: 12, y: 2,  item: 'power_seed',  msg: 'おおっ!! 宝箱から【ちからのたね（攻撃永久+3）】を手に入れた!!' },
                { id: 'af_c3',    x: 23, y: 18, gold: 500,           msg: '豪華な宝箱からなんと【500G】を手に入れた!!' },
                { id: 'af_c4',    x: 6,  y: 18, item: 'life_nut',    msg: '宝箱から【いのちのきのみ（最大HP永久+12）】を手に入れた!!' },
                { id: 'af_c_med', x: 3,  y: 2,  medal: 1,              reqFlag: 'forest_lord_clear', lockedMsg: '古森の呪樹王ヴェルダロスの呪いのツタが絡みついて開かない！ まずはヴェルダロスを倒そう！', msg: '呪樹王の祭壇脇で【小さなメダル】を発見した!!' },
                { id: 'af_c_sw',  x: 7,  y: 2,  item: 'w_flame_blade', reqFlag: 'forest_lord_clear', lockedMsg: '古森の呪樹王ヴェルダロスの呪いのツタが絡みついて開かない！ まずはヴェルダロスを倒そう！', msg: 'おおおおっ!! 祭壇の宝箱から【ほのおのつるぎ】を発見した!!' }
            ],
            pots: [
                { id: 'af_p1', x: 25, y: 2, kind: 'pot', item: 'magic_water', msg: '森のツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_boss_forest_lord', name: '古森の呪樹王 ヴェルダロス', x: 5, y: 5, sprite: 'boss_verdallos', wander: false,
                    hideIfFlag: 'forest_lord_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '古森の呪樹王 ヴェルダロス', text: 'ギギギ……禁断の魔獣の森の最奥まで踏み込むとは愚かな人間どもめ!! 我が呪いの巨根と紫胞子の糧となるがよい!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'うわっ、巨大な呪いの木が道を塞いでやがる!! こいつを倒さないと奥の宝物も取れねぇな……行くぞみんな、全力勝負だ!!' },
                            { action: 'boss_battle', enemyId: 'boss_forest_lord', onWinFlag: 'forest_lord_clear', afterWin: [
                                { sp: null, name: '古森の呪樹王 ヴェルダロス', text: 'ギィィ……見事だ、若き勇者よ……この古森の呪い、ついに解かれたか……（ドサッ!!）' },
                                { sp: null, name: 'システム', text: '🏆 『古森の呪樹王 ヴェルダロス』を撃破した!! 祭壇を塞いでいた呪いのツタが消え、奥の宝箱を回収できるようになった!!' },
                                { sp: 'braver', name: 'ブレイバー', text: 'やったぜ!! 禁断の魔獣の森を制覇したぞ!! さあ奥のお宝を回収しようぜ!!' }
                            ] }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 9E. 南の新エリア『星見の湖畔』（31×21・Lv3〜6＆メタルスライム好スポット＋釣り看板＋跳ね橋小島）
        // =====================================================================
        field_ch1_south: {
            id: 'field_ch1_south',
            name: '星見の湖畔（アルカディア南領）',
            bgm: 'field',
            encounter: 'field_ch1_south',
            encounterRate: 0.050, minEncounterSteps: 11,
            region: 'field',
            grid: [
                '^^^^^^^^^^^^^^^,,^^^^^^^^^^^^^^',
                '^^^^^....##....,,...##....^^^^^',
                '^^^....F......,,,,.....F....^^^',
                '^^...,,,,,...,,,,,,..,,,,,...^^',
                '^^..,,,..P..,,,,,,,..P..,,,..^^',
                '^..,,,....,,,,,,,,,,,....,,,..^',
                '^..,,,..~~~~~~~~~~~~~~~..,,,..^',
                '^..,,,.~~~~~~~~~~~~~~~~~.,,,..^',
                '^..,,,.~~~~.........~~~~.,,,..^',
                '^..,,,.~~~~..F...F..~~~~.,,,..^',
                '^..,,,.~~~~....A....~~~~.,,,..^',
                '^..,,,.~~~~.........~~~~.,,,..^',
                '^..,,,.~~~~..F...F..~~~~.,,,..^',
                '^..,,,.~~~~~~~~~~~~~~~~~.,,,..^',
                '^..,,,.QQQ~~~~~~~~~~~~~~.,,,..^',
                '^..,,,..~~~~~~~~~~~~~~~..,,,..^',
                '^...,,,,...P..,,,..o...,,,,...^',
                '^^...,,,,,,,.,,,,,,,.,,,,,,..^^',
                '^^^....F....,,,,,,,....F....^^^',
                '^^^^^.......,,,,,,,.......^^^^^',
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 15, y: 0, to: 'field_ch1', tx: 17, ty: 21, dir: 'up' },
                { x: 16, y: 0, to: 'field_ch1', tx: 18, ty: 21, dir: 'up' }
            ],
            levers: [
                {
                    id: 'fs_lake_bridge_lever', x: 26, y: 10, name: '湖畔の跳ね橋レバー',
                    drainTiles: [
                        { x: 20, y: 10, tile: 'Q' }, { x: 21, y: 10, tile: 'Q' },
                        { x: 22, y: 10, tile: 'Q' }, { x: 23, y: 10, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 跳ね橋レバーを引いた！ ギギギッ……東岸から中央の『星見の小島』へ木橋が架かったぞ!!'
                }
            ],
            signs: [
                {
                    x: 9, y: 4,
                    title: '🪧 湖畔の釣り記録ボード',
                    prompt: '星見の湖の釣りランキングが書かれた大きな看板がある……見てみますか？',
                    viewLabel: '📋 看板を見る',
                    poster: {
                        badge: '🎣 星見の湖 釣り大会公式記録',
                        headline: '歴代大物ランキング!!',
                        body: '🥇 第1位：伝説のヌシ 180cm（老漁師ゲンゾウ）\n🥈 第2位：巨大な長靴 42cm（ブレイバー ※幼少期）\n🥉 第3位：びしょ濡れスライム 35cm（セレス）\n\n【係員コメント】\nブレイバーくん、長靴を釣ってドヤ顔していたのをみんな覚えていますよ。',
                        footer: '星見の湖畔・釣り愛好会'
                    }
                },
                {
                    x: 21, y: 4,
                    title: '🪧 メタル目撃情報の看板',
                    text: '✨【耳より情報】この星見の湖畔には銀色に輝く『メタルスライム』がよく水を飲みに来るらしい！ 逃げられる前に会心の一撃や連続攻撃を狙え!!'
                },
                {
                    x: 11, y: 16,
                    title: '🪧 湖の精霊アンケート',
                    text: '『あなたが湖に落としたのは【金の斧】ですか？【銀の斧】ですか？ それとも【ひのきの剣】ですか？ ……※嘘をつくと湖の底に引きずり込みます（湖の精霊より）』'
                }
            ],
            chests: [
                { id: 'fs_c_pier',   x: 2,  y: 14, item: 'hi_herb',     msg: '西の釣り場近くの宝箱から【上やくそう】を手に入れた！' },
                { id: 'fs_c_isl1',   x: 13, y: 10, medal: 1,            msg: '星見の小島の宝箱から【小さなメダル】を発見した!!' },
                { id: 'fs_c_isl2',   x: 17, y: 10, item: 'acc_courage', msg: 'おおっ!! 星見の小島から【勇気のリング（攻撃+6・会心UP）】を発見した!!' },
                { id: 'fs_c_isl3',   x: 15, y: 12, item: 'magic_water', msg: '星見の小島の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'fs_c_south',  x: 26, y: 17, gold: 110,           msg: '南東の湖畔の宝箱から【110G】を見つけた！' }
            ],
            pots: [
                { id: 'fs_p1', x: 7, y: 18, kind: 'pot', item: 'antidote', msg: '湖畔のツボから【どくけしそう】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_lake_angler', name: 'のんびり釣り人', x: 9, y: 14, sprite: 'villager2', dir: 'right', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '釣り人', text: 'おお、いい風だなあ……東の岸辺にあるレバーを引くと、湖の真ん中の『星見の小島』へ渡れる木橋が降りてくるらしいぜ。お宝が眠ってるって噂だ！' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 10. ダンジョン①『試練の洞窟』B1F（★25×19拡張版：三炎の燭台パズル＆癒やしの泉！）
        // =====================================================================
                cave_b1: {
            id: 'cave_b1',
            name: '試練の洞窟 B1F',
            bgm: 'dungeon',
            encounter: 'cave_b1',
            encounterRate: 0.056, minEncounterSteps: 13,
            region: 'cave',
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::X:::::::::::::::::X',
                'X:::::X:::XX:XX:::::::S:X',
                'X:::::X:::::::::::::::::X',
                'XXXXXXXXXXXXGXXXXXXXXXXXX',
                'X:::::::::::::::::::::::X',
                'X::XXXXX::XXXXX::XXXXX::X',
                'X::X:::X:::::::::X:::X::X',
                'X::X:::X::XXXXX::X:::X::X',
                'X::X::::::X:::X::::::X::X',
                'X::Xo::XXXX:::XXXX:::X::X',
                'X:::::::::P:::::::::::::X',
                'XXXXXXXXXXXXGXXXXXXXXXXXX',
                'X::::::X:::::::::X::::::X',
                'X::XX::X::XXXXX::X::XX::X',
                'X:::::::::::::::::::::::X',
                'X::XXXXXXX:::::XXXXXXX::X',
                'X:::::::::::::::::::::::X',
                'XXXXXXXXXXXXUXXXXXXXXXXXX'
            ],
            warps: [
                { x: 12, y: 18, to: 'field_ch1', tx: 29, ty: 4,  dir: 'down' },
                { x: 22, y: 2,  to: 'cave_b2',   tx: 4,  ty: 15, dir: 'up' }
            ],
            onEnter(s) {
                if (!s.flags.ceres_joined) {
                    return [
                        { sp: 'ceres', name: 'セレス', text: 'はぁ、はぁ……ちょっとブレイバー!! もう、私を置いて洞窟に入っちゃうなんてひどいわっ!!' },
                        { sp: 'braver', name: 'ブレイバー', text: 'うわっ、セレス!? 追いかけてきてくれたのか！' },
                        { sp: 'ceres', name: 'セレス', text: '当たり前よ！ ほら、これもお守りよ！ 私も一緒に行くから、2人で奥まで進みましょ！' },
                        { sp: null, name: 'システム', text: '✨『セレスのお守り（守備+4・素早さ+3）』を受け取り、ブレイバーが装備した！' },
                        { sp: null, name: 'システム', text: '🎉 僧侶【セレス】が仲間になった！' },
                        { action: 'join_ceres' }
                    ];
                }
                return null;
            },
            doors: [
                {
                    id: 'cave_pass_door', x: 12, y: 12,
                    reqFlag: 'learned_cave_pass',
                    lockedMsg: '巨大な石扉に古代文字が刻まれている……『聖印を望む者、合言葉を唱えよ』。王都アルカディアで聞き込みをして合言葉を調べよう！',
                    openMsg: 'ブレイバー「【ほしくずのひかり】!!」 ……ゴゴゴゴッ!! 石扉が光り輝き、奥への道が開かれた!!'
                },
                {
                    id: 'cave_brazier_door', x: 12, y: 4,
                    reqFlag: 'cave_braziers_solved',
                    lockedMsg: '三炎の紋章が刻まれた封印石扉だ……このフロアにある3つの燭台を正しい順番で灯せば開きそうだ！',
                    openMsg: 'すでに三炎の封印は解かれている！'
                }
            ],
            braziers: [
                { id: 'cb1_bz_red',   x: 4,  y: 7, name: '朱炎の燭台（西）', stepIdx: 0, color: '#ef4444', flagKey: 'cave_braziers_solved', doorId: 'cave_brazier_door', progKey: 'cave_bz_prog' },
                { id: 'cb1_bz_green', x: 12, y: 9, name: '碧炎の燭台（中）', stepIdx: 1, color: '#22c55e', flagKey: 'cave_braziers_solved', doorId: 'cave_brazier_door', progKey: 'cave_bz_prog' },
                { id: 'cb1_bz_gold',  x: 20, y: 7, name: '金炎の燭台（東）', stepIdx: 2, color: '#facc15', flagKey: 'cave_braziers_solved', doorId: 'cave_brazier_door', progKey: 'cave_bz_prog' }
            ],
            signs: [
                {
                    x: 10, y: 11, title: '古代の石碑',
                    text: '【三炎の試練】『太陽は朱に燃え（西）、大地は碧に息づき（中央）、栄光は金に輝く（東）——朱➔碧➔金の順に三つの燭台へ炎を灯せ！』'
                }
            ],
            chests: [
                { id: 'cb1_c1',         x: 2,  y: 13, item: 'hi_herb',     msg: '宝箱から【上やくそう】を手に入れた！' },
                { id: 'cb1_mimic',      x: 22, y: 13, mimic: true,         msg: 'おおっと！ 宝箱だと思ったら【ミミック】だった!!' },
                { id: 'cb1_c_east',     x: 22, y: 10, item: 'magic_water', msg: '東の回廊の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'cb1_secret_nut', x: 2,  y: 1,  item: 'life_nut',    msg: '隠し部屋の宝箱から【いのちのきのみ（最大HP永久+12）】を発見した!!' },
                { id: 'cb1_secret_g',   x: 4,  y: 1,  gold: 100,           msg: '隠し部屋の宝箱から【100G】を発見した!!' }
            ],
            pots: [
                { id: 'cb1_pot1', x: 22, y: 17, kind: 'pot', item: 'antidote', msg: 'ツボの中から【どくけしそう】を見つけた！' },
                {
                    id: 'cb1_secret_pot', x: 7, y: 2, kind: 'push_pot', pushDir: 'right',
                    revealOpenTile: { x: 6, y: 2, tile: ':' },
                    msg: 'グググッ！ ツボを右へ押し退けると、左隣の岩壁が崩れて隠し宝物室へ入れるようになった!!'
                }
            ],
            npcs: [
                {
                    id: 'npc_cave_adventurer', name: 'へたり込んだ冒険者', x: 8, y: 17, sprite: 'villager', wander: false,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '冒険者', text: 'す、すげぇ……ここで出会ったあんたらが魔王ヴァルゴスまで倒しちまうとはな!! 俺もへたり込んでないで修行し直すぜ!!' }
                        ];
                        if (s.flags.ch1_boss_clear) return [
                            { sp: null, name: '冒険者', text: 'おおっ、最奥の『鉄甲ガーディアン』を倒したのか!? あんたらすげぇ実力だな!!' }
                        ];
                        return [
                            { sp: null, name: '冒険者', text: 'はぁはぁ…この洞窟、奥がめちゃくちゃ広いんだぜ！ 石扉の先には【三つの燭台の謎】と【癒やしの泉】があったぞ。あ、東側の宝箱に化けてたミミックには気をつけろよ！' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 11. ダンジョン①『試練の洞窟』B2F（25×17拡張版：地下水脈＆石橋＋ボス『鉄甲ガーディアン』）
        // =====================================================================
        cave_b2: {
            id: 'cave_b2',
            name: '試練の洞窟 B2F・聖印の祭壇',
            bgm: 'dungeon',
            encounter: 'cave_b2',
            encounterRate: 0.058, minEncounterSteps: 13,
            region: 'cave',
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X::::::::::AAA::::::::::X',
                'X::::::X:::::::::X::::::X',
                'X::::::X:::::::::X::::::X',
                'X::XX::X::~~Q~~::X::XX::X',
                'X:::::::::~~Q~~:::::::::X',
                'X::XXXXX::~~Q~~::XXXXX::X',
                'X::X::::::::Q::::::::X::X',
                'X::X::XXXX:::::XXXX::X::X',
                'X:::::X:::::::::::X:::::X',
                'X:XXX:X::XXXXXXX::X:XXX:X',
                'X:X:::X:::::o:::::X:::X:X',
                'X:X::XXXX:::::::XXXX::X:X',
                'X::::::::::XXX::::::::::X',
                'X::::XXXX:::::::XXXX::::X',
                'X:::::::::::::::::::::::X',
                'XXXXUXXXXXXXXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 4, y: 16, to: 'cave_b1', tx: 21, ty: 2, dir: 'left' }
            ],
            chests: [
                { id: 'cb2_c1',    x: 3,  y: 11, item: 'magic_water', msg: '西回廊の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'cb2_c2',    x: 21, y: 11, medal: 1,            msg: '東回廊でキラキラ光る【小さなメダル】を見つけた!!' },
                { id: 'cb2_c3',    x: 22, y: 2,  gold: 160,           msg: '北東の宝箱から【160G】を見つけた！' },
                { id: 'cb2_c_str', x: 2,  y: 2,  item: 'power_seed',  msg: '北西の奥地で【ちからのたね（攻撃永久+3）】を発見した!!' }
            ],
            pots: [
                { id: 'cb2_pot1', x: 1, y: 15, kind: 'pot', item: 'hi_herb', msg: 'ツボの中から【上やくそう】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_boss_guardian', name: '鉄甲ガーディアン', x: 12, y: 3, sprite: 'boss_guardian', wander: false,
                    hideIfFlag: 'ch1_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '鉄甲ガーディアン', text: 'ゴゴゴゴ……我が名は試練の番人『鉄甲ガーディアン』！ 【太陽の聖印】を望むなら、その剣と覚悟を我に示してみせよ!!' },
                            { sp: 'ceres', name: 'セレス', text: '来るわブレイバー！ 気を引き締めて行きましょう!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 行くぜ、鉄甲ガーディアン!!' },
                            { action: 'boss_battle', enemyId: 'boss_guardian', onWinFlag: 'ch1_boss_clear', afterWin: [
                                { sp: null, name: '鉄甲ガーディアン', text: '……見事だ、星屑の光を継ぐ若き勇者よ。その絆と勇気、しかと見届けた……【太陽の聖印】を託そう。' },
                                { sp: null, name: 'システム', text: '☀️ 伝説の鍵【太陽の聖印】を手に入れた!!' },
                                { sp: 'ceres', name: 'セレス', text: 'やったわブレイバー!! 私たち、本当に勝ったのね！' },
                                { sp: 'braver', name: 'ブレイバー', text: 'へへっ、セレスのお守りのおかげかもな！ よーし、王様へ報告に戻ろうぜ！' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    // =========================================================================
    // ドラクエ名物『なかまとはなす』動的会話テーブル（お城各翼＆バルコニー対応！）
    // =========================================================================
    function getPartyTalk(state) {
        const hasCeres = state.party.some((h) => h.id === 'ceres');
        if (!hasCeres) {
            if (!state.flags.king_talked) {
                return [
                    { sp: 'braver', name: 'ブレイバー', text: 'まずは北の『アルカディア城』の2階、王の間で王様の話を聞かなきゃな！' }
                ];
            }
            return [
                { sp: 'braver', name: 'ブレイバー', text: '王様から『星光の教会』でセレスが待ってるって聞いたな。城下町の東側にある教会へ行こう！' }
            ];
        }

        const m = state.mapId;
        const postEnd = !!state.flags.vargos_defeated;
        const frontParty = state.party.slice(0, 4);
        const avgLv = frontParty.length ? (frontParty.reduce((acc, h) => acc + (h.lv || 1), 0) / frontParty.length) : 1;
        const hasGald = state.party.some((h) => h.id === 'gald');
        const hasPippin = state.party.some((h) => h.id === 'pippin');
        const hasMira = state.party.some((h) => h.id === 'mira');
        const hasGoro = state.party.some((h) => h.id === 'gorosuke');
        const allExClear = !!(state.flags.anubis_ra_clear && state.flags.seraphina_clear && state.flags.chrono_clear);

        // ★禁断の魔獣の森＆ささやきの小道はレベル・討伐連動を優先
        if (m === 'field_ch1_abyss_forest') {
            if (state.flags.forest_lord_clear) {
                const lines = [
                    { sp: 'ceres', name: 'セレス', text: '古森の呪樹王ヴェルダロスを倒したおかげで、なんだか森の空気が少し穏やかになった気がするわね♪' }
                ];
                if (hasMira) {
                    lines.push({ sp: 'mira', name: 'ミラ', text: '今の私たちならこの森の魔物なんて相手にならないわ。はぐれメタルキング探しにはちょうどいいかもね！' });
                } else {
                    lines.push({ sp: 'braver', name: 'ブレイバー', text: 'おうっ！ 昔はビビってたこの森も、今じゃ俺たちの庭みたいなもんだぜ！ はぐれメタルキングでも探していくか！' });
                }
                return lines;
            }
            if (avgLv >= 26) {
                const lines = [
                    { sp: 'ceres', name: 'セレス', text: 'ふふっ、初めて来た時はあんなに怖かった禁断の魔獣の森だけど、今の私たちなら余裕で渡り合えるわね♪' }
                ];
                if (hasGald) {
                    lines.push({ sp: 'gald', name: 'ガルド', text: 'おう、ここまで鍛え上げた俺たちなら、北西の祭壇にいる『古森の呪樹王 ヴェルダロス』も正面からブチのめしてやれるぜ!!' });
                }
                lines.push({ sp: 'braver', name: 'ブレイバー', text: 'よしっ、準備は万端だ！ 呪樹王ヴェルダロスに決着をつけて、奥のお宝も全部いただきだぜ!!' });
                return lines;
            }
            if (avgLv >= 17) {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'ずいぶん強くなったわね、ブレイバー！ 今の私たちなら、この森の魔物ともしっかり戦えるはずよ！' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ！ 油断したら危ない強敵ばかりだけど、北西の祭壇の『古森の呪樹王 ヴェルダロス』にも挑めるレベルだぜ！ 癒やしの泉も使いながら攻略しよう！' }
                ];
            }
            return [
                { sp: 'ceres', name: 'セレス', text: 'ひゃっ……ブ、ブレイバー！ この森、魔物の気配が桁違いよ!! 序盤のうちは本当に危ないから、無理せず逃げましょう……っ!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'うおお、空気がビリビリするぜ!! でも強くなってから絶対リベンジして、最奥の呪樹王もぶっ倒してやる!!' }
            ];
        }
        if (m === 'field_ch1_west') {
            if (state.flags.forest_lord_clear) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '昔は西の警告看板を見てドキドキしてたのに、もう『禁断の魔獣の森』まで制覇しちゃったのね♪ 私たち、本当に強くなったわね！' }
                ];
            }
            if (avgLv >= 17) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '警告看板がたくさん立ってるけど、今の私たちなら西の『禁断の魔獣の森』にも挑めるくらい強くなったわね！' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ！ 腕試しに『禁断の魔獣の森』へ乗り込んでみるのもアリだな！' }
                ];
            }
            return [
                { sp: 'ceres', name: 'セレス', text: '西の方へ行くほど怖い警告看板が増えてるわね……！ でもこの辺りは程よい強さだから、レベル上げにはぴったりよ♪' }
            ];
        }

        // ★最終章：ウロボロス撃破後（王への報告）＆噴水陥没発生中＆完全クリア後の最優先会話！
        if (state.flags.mother_kinoko_clear) {
            return [
                { sp: 'ceres', name: 'セレス', text: '噴水地下のマザー・キノコ婆まで打ち倒して、ついに本当の100%完全クリアね!! ブレイバー、長い旅を一緒に歩けて本当に幸せだったわ♪' },
                { sp: 'braver', name: 'ブレイバー', text: 'へへっ、俺たちの伝説はここから『BACK ALLEY BRAWL』の本編へも続いていくんだぜ!! ありがとうみんな!!' }
            ];
        }
        if (state.flags.fountain_sinkhole_open) {
            return [
                { sp: 'ceres', name: 'セレス', text: '大変よブレイバー!! 大地震でアルカディア城下町の中央にある『噴水広場』が陥没して、巨大な地下迷宮が出現したわ!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'よしっ、城下町の噴水広場にある陥没穴から地下へ降りて、最後の異変の正体を突き止めるぞ!!' }
            ];
        }
        if (state.flags.abyss_clear) {
            return [
                { sp: 'ceres', name: 'セレス', text: '『終焉の境界聖域』のウロボロス＝オメガを倒したわね！ さあ、アルカディア城の2階・王の間へ行って、王様に報告しましょう♪' },
                { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! アルカディア城の王様に報告しに行くぜ!!' }
            ];
        }

        // ★エンディング後（魔王ヴァルゴス討伐後）の第1章エリア専用会話！
        if (postEnd) {
            if (m === 'arcadia_castle_balcony') {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'わぁ……魔王ヴァルゴスを解き放ったあとで見るアルカディアの町並み、前よりもっと輝いて見えるわね♪' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ！ 俺たちの約束どおり、この町もみんなも守り抜いたんだな！ これからは好きなだけここでのんびり風にあたろうぜ！' }
                ];
            }
            if (m.startsWith('arcadia_castle')) {
                const lines = [
                    { sp: 'ceres', name: 'セレス', text: '王様から旅立ちを託されたこのお城へ、本当に世界を救って帰ってこられたのね……なんだか胸がいっぱいだわ♪' }
                ];
                if (hasGald) lines.push({ sp: 'gald', name: 'ガルド', text: 'へっ、元王国騎士としてもこれ以上ない凱旋だな！ 騎士団の連中もみんな俺たちに敬礼してたぜ！' });
                return lines;
            }
            if (m === 'arcadia_eatery') {
                const lines = [
                    { sp: 'braver', name: 'ブレイバー', text: '魔王討伐のお祝いに、今日は星屑シチューも激辛カレーも全部おかわり自由だぜ!!' }
                ];
                if (hasPippin) lines.push({ sp: 'pippin', name: 'ピピン', text: 'よっしゃぁ!! 世界を救った英雄の大宴会だな!! じゃんじゃん持ってきてくれよ女将さん!!' });
                else lines.push({ sp: 'ceres', name: 'セレス', text: 'ふふっ、もう平和なんだから食べ過ぎないようにね、ブレイバー♪' });
                return lines;
            }
            if (m === 'arcadia_inn' || m === 'arcadia_inn_cellar') {
                return [
                    { sp: 'ceres', name: 'セレス', text: '長い旅の疲れも、平和になったアルカディアの宿屋ならぐっすり癒やせるわね♪ ……あ、もちろん部屋は別々でお願いしますからねっ！？' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ははっ、魔王を倒してもセレスは変わらないなぁ！' }
                ];
            }
            if (m === 'arcadia_well') {
                return [
                    { sp: 'ceres', name: 'セレス', text: '旅立ちの日に見つけたこの井戸の秘密基地、懐かしいわね♪ 今じゃもう立派な伝説の勇者たちなのにね！' }
                ];
            }
            if (m === 'cave_b1' || m === 'cave_b2') {
                return [
                    { sp: 'ceres', name: 'セレス', text: '初めての試練だった『試練の洞窟』ね……鉄甲ガーディアンにドキドキしてた頃がまるで昨日のことみたいだわ♪' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ！ あの時から比べたら、俺たち6人とも見違えるほど強くなったよな!!' }
                ];
            }
            if (m === 'field_ch1_south') {
                return [
                    { sp: 'ceres', name: 'セレス', text: '平和になった星見の湖、とっても穏やかね♪ ……ふふっ、魔王を倒した英雄になっても、釣り2位の『巨大な長靴』は永遠に残るみたいよ？' },
                    { sp: 'braver', name: 'ブレイバー', text: 'うわっ、それはもう許してくれよ〜!! いつか180cm超えのヌシを釣って塗り替えてやる!!' }
                ];
            }
            if (m === 'field_ch1_north' || m === 'field_ch1') {
                const lines = [
                    { sp: 'ceres', name: 'セレス', text: 'すべてが始まったこの草原も、澄んだ青空と星明かりが戻って本当に気持ちいいわね♪' }
                ];
                if (allExClear) {
                    lines.push({ sp: 'braver', name: 'ブレイバー', text: '魔王ヴァルゴスだけじゃなく、砂漠・極北・虚空の三大秘境まで全部制覇しちまったな！ 俺たちの冒険は最高の伝説だぜ!!' });
                } else {
                    const hints = [];
                    if (!state.flags.anubis_ra_clear) hints.push('サハラ南の奥地');
                    if (!state.flags.seraphina_clear) hints.push('フロスト北の山越え');
                    if (!state.flags.chrono_clear) hints.push('古代遺跡の谷の東');
                    lines.push({ sp: 'braver', name: 'ブレイバー', text: `世界は平和になったけど、まだ${hints.join('や')}に見たことのない強敵が眠ってるらしいぜ！ まだまだ冒険は終わらねぇな!!` });
                }
                return lines;
            }
            // arcadia_town, arcadia_home, arcadia_shop, arcadia_church 等
            const lines = [
                { sp: 'ceres', name: 'セレス', text: '本当に魔王ヴァルゴスを救って、アルカディアに平和を取り戻したのね！ 町の人の笑顔を見るだけで幸せだわ♪' }
            ];
            if (allExClear && hasGoro) {
                lines.push({ sp: 'gorosuke', name: 'ゴロスケ', text: '三大裏秘境マデ完全制覇シテ、モウコノ世界ニ敵ナシゴロ!! ミンナ最高ノ仲間ゴロ!!' });
            } else {
                lines.push({ sp: 'braver', name: 'ブレイバー', text: 'へへっ、6人全員の絆のおかげだぜ!! ちなみに格闘本編の『BACK ALLEY BRAWL』でも魔王ヴァルゴスが使えるはずだ！ まだまだ世界中の秘境も遊び尽くそうぜ!!' });
            }
            return lines;
        }

        if (m === 'arcadia_castle_balcony') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'わぁ……こうして上から見ると、私たちが育ったアルカディアの町って本当に綺麗なところね。' },
                { sp: 'braver', name: 'ブレイバー', text: 'ああ！ この町も、みんなも、絶対に魔王ヴァルゴスから守り抜こうぜ！' },
                { sp: 'ceres', name: 'セレス', text: 'ええ、約束よ！ ……ねえブレイバー、たまにはこうして二人でのんびり風にあたるのも悪くないわね♪' }
            ];
        }
        if (m === 'arcadia_castle_armory' || m === 'arcadia_castle_vault') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'すごい武器の数ね……騎士団の人たちが毎日ここで鍛えているんだわ。' },
                { sp: 'braver', name: 'ブレイバー', text: 'おっ、宝物殿の門番、実力を認められたら通してくれるって言ってたな！' }
            ];
        }
        if (m === 'arcadia_castle_study') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'お城の書庫と厨房が隣り合わせなんて面白い造りね。古い本を読んでいたら、お腹が空いてきちゃったわ♪' }
            ];
        }
        if (m === 'arcadia_castle_hall' || m === 'arcadia_castle_throne') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'アルカディア城は広いわね。2階の王の間だけじゃなく、左右の翼や屋上バルコニーも探検してみましょう！' }
            ];
        }
        if (m === 'arcadia_inn' || m === 'arcadia_inn_cellar') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'ここの宿屋のベッド、すごく気持ちよさそうね♪ あ、ブレイバー、まさか部屋が別々じゃないとか言い出さないわよね！？' },
                { sp: 'braver', name: 'ブレイバー', text: 'え？ ツインベッドだから普通に隣で寝ればいいじゃん。俺、寝相めっちゃいいぜ！' },
                { sp: 'ceres', name: 'セレス', text: 'そ、そういう問題じゃないのよっ！！（真っ赤）' }
            ];
        }
        if (m === 'arcadia_eatery') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'わぁ、星屑シチューのいい匂い〜！ 女将さんの激辛カレーも気になるけど、食べたら本当に火を噴きそうね♪' },
                { sp: 'braver', name: 'ブレイバー', text: '俺は腹が減ると力が出ないタイプだからな！ ガッツリ食ってこうぜ！' }
            ];
        }
        if (m === 'arcadia_well') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'きゃっ、井戸の中ってちょっとヒンヤリするのね…でもこんな所があるなんて、秘密基地みたいでワクワクするわ！' }
            ];
        }
        if (m === 'arcadia_castle_cellar') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'すごいわブレイバー！ お城にこんな秘密の地下室があったなんて！ これなら魔王軍にも負けないわ！' }
            ];
        }
        if (m === 'field_ch1_south') {
            return [
                { sp: 'ceres', name: 'セレス', text: 'わぁ、星見の湖ってキラキラして綺麗〜♪ ……ふふっ、ブレイバー、釣りランキング2位の『巨大な長靴』って懐かしいわね！' },
                { sp: 'braver', name: 'ブレイバー', text: 'うわっ、あの看板まだ残ってたのかよ!! あの長靴、めちゃくちゃ引いたんだってば!!' }
            ];
        }
        if (m === 'field_ch1_north') {
            return [
                { sp: 'ceres', name: 'セレス', text: '風見の高原は涼しくて気持ちいいわね！ 強い魔物も出るけど、中央の癒やしの泉があるから安心して鍛えられるわ♪' }
            ];
        }
        if (m === 'cave_b1' || m === 'cave_b2') {
            if (state.flags.ch1_boss_clear) {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'やったわねブレイバー！ 【太陽の聖印】も手に入ったし、アルカディア城の王様へ報告に戻りましょう♪' }
                ];
            }
            return [
                { sp: 'ceres', name: 'セレス', text: '洞窟の中は手強い魔物が多いわね。HPが減ったら私の『ホイミ』に任せて！' },
                { sp: 'braver', name: 'ブレイバー', text: 'おう！ 気を引き締めて奥まで進もうぜ！' }
            ];
        }
        if (state.flags.ch1_reported) {
            return [
                { sp: 'ceres', name: 'セレス', text: '第1章クリアおめでとう、ブレイバー！ 城の東翼の『禁断の宝物殿』も入れるようになったみたいよ♪' },
                { sp: 'braver', name: 'ブレイバー', text: 'おう！ 今のうちにしっかり腕を磨いて、次の冒険に備えようぜ！' }
            ];
        }
        if (state.flags.ch1_boss_clear) {
            return [
                { sp: 'ceres', name: 'セレス', text: '【太陽の聖印】を手に入れたわ！ 早くアルカディア城の王様に報告しましょ♪' }
            ];
        }
        if (!state.flags.learned_cave_pass) {
            return [
                { sp: 'ceres', name: 'セレス', text: 'ねえブレイバー、試練の洞窟の石扉を開けるには『合言葉』がいるみたい。町の井戸端にいる物知りおじいさんに話を聞いてみましょう！' }
            ];
        }
        return [
            { sp: 'ceres', name: 'セレス', text: '合言葉『ほしくずのひかり』も分かったし、準備ができたら町の南から草原に出て、北東の『試練の洞窟』を目指しましょう！' }
        ];
    }

    window.DQ_MAPS_CH1 = { MAPS, getPartyTalk };
})();
