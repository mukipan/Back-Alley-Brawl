// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 第6章・第7章マップ集 (maps_ch67.js)
// Phase 4 Part 1：黒曜の火山島・鍛冶里バルカン・灼熱の熔岩洞・炎獄騎士イグニス＆伝説『星屑の剣』鍛造!!
// ============================================================================
(function () {
    'use strict';

    function buildForgeStardustDialog(s) {
        if (s.flags.vulcanus_clear) {
            return [
                { sp: null, name: '大鍛冶師ボルク', text: 'おおおおおおっ!! まさか俺とゴウが若い頃に手も足も出なかった東の『紅蓮の鍛冶神殿』――阿修羅鍛冶神ヴルカヌスまでブチのめしてきやがったか!!' },
                { sp: null, name: '大鍛冶師ボルク', text: 'ガハハハッ!! 親父のゴウも泣いて喜ぶぜ!! お前はもう俺たち鍛冶師一門の最高傑作だ、ブレイバー!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'へへっ、ボルク師匠と親父のおかげだぜ!! カインさんの誓いもちゃんと届けてきたからな!!' }
            ];
        }
        if (s.flags.vargos_defeated) {
            return [
                { sp: null, name: '大鍛冶師ボルク', text: 'ガハハハッ!! 俺とゴウの魂を込めた【星屑の剣】で、本当に魔王ヴァルゴスの300年の闇を断ち切ってきやがったか!! 鍛冶師としてこれ以上の誇りはねぇぜ!! ……腕に覚えがあるなら、火山島の東奥に眠る『紅蓮の鍛冶神殿』にも挑んでみな！' },
                { sp: 'braver', name: 'ブレイバー', text: 'ありがとうボルク師匠!! この星屑の剣は、一生の宝物だぜ!!' }
            ];
        }
        if (s.flags.stardust_forged) {
            return [
                { sp: null, name: '大鍛冶師ボルク', text: 'ガハハッ!! 俺とゴウの魂がこもった伝説の【星屑の剣】、バッチリ手に馴染んでるか？ そいつがあれば魔王ヴァルゴスの闇も必ず切り裂けるぜ!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'ありがとうボルク師匠!! 絶対に魔王ヴァルゴスを闇から解き放ってくるぜ!!' }
            ];
        }
        if (s.flags.has_star_ore) {
            return [
                { sp: null, name: '大鍛冶師ボルク', text: 'おおおおっ!! そいつは紛れもねぇ……灼熱の火口で眠っていた伝説の【星鉄の原石】じゃねぇか!! 四天王筆頭イグニスをぶっ倒して持ち帰るとはな!!' },
                { sp: 'braver', name: 'ブレイバー', text: 'ボルクさん!! これで俺の『星屑の剣』を鍛えてくれ!! 魔王ヴァルゴスと決着をつけるために!!' },
                { sp: null, name: '大鍛冶師ボルク', text: 'よっしゃぁ!! 俺の弟子・ゴウの息子のためだ、一生に一度の最高傑作を打ってやる!! みんな、ちょいと離れて見てな!!' },
                { action: 'cutscene', steps: [
                    { type: 'shake', frames: 14, mag: 5, sfx: 'crit' },
                    { type: 'player_emote', text: '🔥', frames: 26, wait: 14 },
                    { type: 'shake', frames: 18, mag: 7, sfx: 'secret' },
                    { type: 'player_emote', text: '✨', frames: 32, wait: 16 }
                ] },
                { sp: null, name: '大鍛冶師ボルク', text: 'カンッ!! カンッ!! ……ジュワァァァ!! 見たかこの星屑の輝きを!! 完成だ……伝説の聖剣【星屑の剣】!!' },
                { sp: null, name: 'システム', text: '⚔️ 伝説の聖剣【星屑の剣（攻+68・魔+20・会心+12%）】を鍛え上げ、ブレイバーが装備した!!' },
                { sp: 'ceres', name: 'セレス', text: 'すごい……剣身から本物の星明かりみたいな優しい光が溢れてるわ!!' },
                { sp: 'gald', name: 'ガルド', text: 'よくやったなブレイバー！ これで5つの聖印と伝説の星屑の剣、すべてが揃ったぜ!!' },
                { sp: 'mira', name: 'ミラ', text: '兄さんの仇・イグニスも討てた……残るは最北の『漆黒の魔王城』、魔王ヴァルゴスただ一人ね！' },
                { sp: 'gorosuke', name: 'ゴロスケ', text: 'コノ剣ナラ、先代勇者ヴァルゴスサマノ心ニ届クゴロ!! 決戦ノ準備ヲ整エヨウゴロ!!' },
                { action: 'forge_stardust_sword' }
            ];
        }
        return [
            { sp: null, name: '大鍛冶師ボルク', text: 'おう、あんたがアルカディアの鍛冶屋ゴウの息子・ブレイバーか!! 親父さんには昔、俺の工房でみっちり鍛冶を叩き込んでやったもんさ！ ガハハッ!!' },
            { sp: 'braver', name: 'ブレイバー', text: 'えっ、親父の師匠だったのか!? すげえ!! 実は魔王ヴァルゴスを倒すための『星屑の剣』を鍛えてほしくて来たんだ！' },
            { sp: null, name: '大鍛冶師ボルク', text: 'なるほどな……だが【星屑の剣】を打つには、北東の『灼熱の熔岩洞』の最奥・星鉄の火口にある【星鉄の原石】が必要だ！' },
            { sp: null, name: '大鍛冶師ボルク', text: 'しかも今は魔王軍の四天王筆頭『炎獄騎士イグニス』が火口を占拠してやがる。そいつをブチのめして原石を持ってきな！ そうすりゃ最高の聖剣を打ってやるぜ!!' },
            { sp: 'gald', name: 'ガルド', text: '……炎獄騎士イグニス。5年前、カインを討った張本人か……！ ミラ、俺たちの手で必ず決着をつけようぜ!!' },
            { sp: 'mira', name: 'ミラ', text: 'ええ……今度こそ逃げない！ みんな、北東の『灼熱の熔岩洞』へ行くわよ!!' }
        ];
    }

    const MAPS = {
        // =====================================================================
        // 【第6章】1. 黒曜の火山島（29×19：スターライト号桟橋 ⇄ 鍛冶里バルカン ⇄ 灼熱の熔岩洞）
        // =====================================================================
        field_ch6: {
            id: 'field_ch6',
            name: '黒曜の火山島（バルカン領）',
            bgm: 'volcano',
            encounter: 'field_ch6',
            encounterRate: 0.048, minEncounterSteps: 13,
            region: 'volcano',
            grid: [
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
                '^^^^^^......~~~~~....XXX..^^^',
                '^^^^^.......~~~~~...XXDXX..^^',
                '^^^^..WWWW..~~~~~....,,,...^^',
                '^^^^..WWDW..~~~~~...,,,,,..^^',
                '^^^...,,,,..~~Q~~..,,,,,,,.^^',
                '^^...,,,,,,,~~Q~~.,,,,,,,,,.^',
                '^^..,,,,,,,,..Q..,,,,,,,,,.^^',
                '^...,,,,.P..,,,,,..,,,.o.,,,,',
                '~~~~,,,,,,,,~~~~~,,,,,,,,,,,,',
                '~~~ZQQQQ,,,,~~~~~,,,,P,,,,..^',
                '~~~~....,,,,~~~~~,,,,,,,,..^^',
                '~~~~...,,,,,~~Q~~,,,,,,,,...^',
                '^^^^^..,,,,,~~Q~~,,,,,,,...^^',
                '^^^^^^..,,,,~~~~~,,,,,,...^^^',
                '^^^^^^^..,,,~~~~~,,,,,...^^^^',
                '^^^^^^^^.....~~~........^^^^^',
                '^^^^^^^^^^.............^^^^^^',
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 8,  y: 4, to: 'vulcan_village', tx: 13, ty: 15, dir: 'up' },
                { x: 22, y: 2, to: 'lava_cave_1f',   tx: 13, ty: 19, dir: 'up' },
                { x: 28, y: 8, to: 'field_ch6_east', tx: 1,  ty: 8,  dir: 'right' },
                { x: 28, y: 9, to: 'field_ch6_east', tx: 1,  ty: 9,  dir: 'right' }
            ],
            signs: [
                {
                    x: 9, y: 8, title: '🪧 火山島の道標',
                    text(s) {
                        if (s.flags.vargos_defeated) {
                            return '【道標】西の桟橋：スターライト号 ／ 北西：鍛冶里バルカン ／ 北東：灼熱の熔岩洞（討伐済） ／ 東の溶岩道：紅蓮の溶岩外縁（超危険神殿あり！）';
                        }
                        if (s.flags.ch6_boss_clear) {
                            return '【道標】西の桟橋：スターライト号 ／ 北西：鍛冶里バルカン ／ 北東：灼熱の熔岩洞（炎獄騎士イグニス討伐済！ 星鉄の火口も静穏に！）';
                        }
                        return '【道標】西の桟橋：スターライト号 ／ 北西：鍛冶里バルカン ／ 北東：灼熱の熔岩洞（炎獄騎士イグニス潜伏中！）';
                    }
                },
                { x: 21, y: 10, title: '🪧 鍛冶職人の注意書き', text: '⚠️【火傷注意】赤い溶岩に足を突っ込むと一瞬で黒焦げになります。必ず鉄橋を渡ってください！（※ちなみに溶岩で目玉焼きを焼こうとした新人は怒られました）' }
            ],
            chests: [
                { id: 'f6_c1', x: 25, y: 13, item: 'ygg_leaf',   msg: '火山岩陰の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'f6_c2', x: 11, y: 16, item: 'power_seed', msg: '南の火山台地から【ちからのたね（攻撃永久+3）】を発見した!!' },
                { id: 'f6_c3', x: 26, y: 6,  gold: 420,          msg: '東の岩陰の宝箱から【420G】を見つけた！' }
            ],
            pots: [
                { id: 'f6_p1', x: 18, y: 16, kind: 'pot', item: 'magic_water', msg: '耐熱ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_ch6_captain', name: '船長バルト', x: 5, y: 10, sprite: 'captain', dir: 'right', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '船長バルト', text: s.flags.vargos_defeated ? 'ガハハッ、イグニスも魔王ヴァルゴスもぶっ倒した英雄のお出ましだ!! さあ、どの大陸へ出航するんだブレイバー？' : (s.flags.stardust_forged ? 'おおっ、ついに伝説の【星屑の剣】ができたんだな!! よし、最北の『漆黒の魔王城』へいつでも出航できるぜ!!' : 'ふぅ、火山島は熱気がすげぇな！ 別の港へ出航するか、ブレイバー？') },
                            { action: 'open_ship_menu', fromPort: 'vulcan' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第6章】2. 鍛冶里バルカン（27×17・ルーラ登録対応・大鍛冶師ボルクの工房＆4施設）
        // =====================================================================
        vulcan_village: {
            id: 'vulcan_village',
            name: '鍛冶里バルカン',
            bgm: 'volcano',
            encounter: null,
            warpable: true,
            buildingLabels: [
                { x: 13.5, y: 1.4, text: '🔨 大鍛冶師の工房' },
                { x: 4.5,  y: 4.4, text: '🌙 火炉の寝屋' },
                { x: 22.5, y: 4.4, text: '🍖 マグマ酒場' },
                { x: 4.5,  y: 10.4, text: '⚔ 黒曜鍛冶屋' },
                { x: 22.5, y: 10.4, text: '⛪ 炎星の祈祷堂' }
            ],
            grid: [
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^',
                '^^~~~~~~~RRRRRRRRR~~~~~~~^^',
                '^^~~~~~~~WWWWWWWWW~~~~~~~^^',
                '^^~~~~~~~WWWWWWWWW~~~~~~~^^',
                '^^RRRR~~~WWWWDWWWW~~~RRRR^^',
                '^^WWWW...,,,,Q,,,,...WWWW^^',
                '^^WWWD.,,,,,,Q,,,,,,.DWWW^^',
                '^^.P..,,,,,,,,,,,,,,,..P.^^',
                '^^....,,,,~~,,,~~,,,,....^^',
                '^^....,,,,~~,,,~~,,,,....^^',
                '^^RRRR.,,,,,,o,,,,,,.RRRR^^',
                '^^WWWW.,,,,,,,,,,,,,.WWWW^^',
                '^^WWWD.,,,,,,,,,,,,,.DWWW^^',
                '^^.P..,,,,,,,,,,,,,,,..P.^^',
                '^^....,,,,,,,,,,,,,,,....^^',
                '^^....,,,,,,,,,,,,,,,....^^',
                '^^^^^^^^^^^^,,,^^^^^^^^^^^^'
            ],
            warps: [
                { x: 12, y: 16, to: 'field_ch6',     tx: 8,  ty: 5, dir: 'down' },
                { x: 13, y: 16, to: 'field_ch6',     tx: 8,  ty: 5, dir: 'down' },
                { x: 14, y: 16, to: 'field_ch6',     tx: 8,  ty: 5, dir: 'down' },
                { x: 13, y: 4,  to: 'vulcan_forge',  tx: 6,  ty: 8, dir: 'up' },
                { x: 5,  y: 6,  to: 'vulcan_inn',    tx: 6,  ty: 8, dir: 'up' },
                { x: 21, y: 6,  to: 'vulcan_eatery', tx: 6,  ty: 8, dir: 'up' },
                { x: 5,  y: 12, to: 'vulcan_shop',   tx: 6,  ty: 8, dir: 'up' },
                { x: 21, y: 12, to: 'vulcan_church', tx: 6,  ty: 8, dir: 'up' }
            ],
            signs: [
                { x: 3,  y: 7,  text: '【看板】『火炉の寝屋』 — 1泊 85G でポカポカ全回復！' },
                { x: 23, y: 7,  text: '【看板】『マグマ酒場』 — 溶岩焼きスペアリブ＆星鉄鍋！' },
                { x: 3,  y: 13, text: '【看板】『黒曜鍛冶屋』 — 炎帝のバトルアックス＆炎獄の黒曜メイル取扱！' },
                { x: 23, y: 13, text: '【看板】『炎星の祈祷堂』 — 冒険の記録・蘇生・治療' }
            ],
            pots: [
                { id: 'vv_p1', x: 6, y: 15, kind: 'pot', gold: 180, msg: '鍛冶里のツボから【180G】を見つけた！' }
            ],
            chests: [
                { id: 'vv_c1', x: 20, y: 15, medal: 1, msg: '溶鉱炉の裏から【小さなメダル】を発見した!!' }
            ],
            npcs: [
                {
                    id: 'npc_vv_smith1', name: '鍛冶見習いテツ', x: 10, y: 7, sprite: 'villager', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: 'テツ', text: 'すげぇぇぇ!! ボルク親方が打った【星屑の剣】で本当に魔王ヴァルゴスを倒しちまったんですね!! 俺も親方みたいな伝説の鍛冶師目指して精進します!!' }
                        ];
                        if (s.flags.stardust_forged) return [
                            { sp: null, name: 'テツ', text: 'すげぇ……ボルク親方が本当に伝説の【星屑の剣】を打ち上げちまった!! 勇者さん、魔王ヴァルゴスに絶対勝ってくれよな!!' }
                        ];
                        return [
                            { sp: null, name: 'テツ', text: 'ようこそ『鍛冶里バルカン』へ！ 北の中央にあるのが大鍛冶師ボルク親方の工房だぜ！ まずは親方に話を聞いてみな！' }
                        ];
                    }
                },
                {
                    id: 'npc_vv_guard', name: '火山警備兵', x: 16, y: 13, sprite: 'soldier', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '火山警備兵', text: 'イグニスも魔王ヴァルゴスも討伐してくれたおかげで、火山島にもすっかり平和が戻ったぜ!! あんたらはバルカン永遠の恩人だ!!' }
                        ];
                        if (s.flags.ch6_boss_clear) return [
                            { sp: null, name: '火山警備兵', text: 'おおっ!! 灼熱の熔岩洞で四天王筆頭『炎獄騎士イグニス』をぶっ倒してくれたんだってな!! おかげで火口も静穏を取り戻したぜ、ありがとな!!' }
                        ];
                        return [
                            { sp: null, name: '火山警備兵', text: '北東の『灼熱の熔岩洞』は溶岩の川が流れてて進めねぇ場所があるんだ。洞窟内の【冷却水門レバー】を引けば、溶岩が冷えて渡れるようになるぞ！' },
                            { sp: null, name: '火山警備兵', text: 'あ、奥の四天王『炎獄騎士イグニス』には氷魔法（ヒャド系）がよく効くらしい！ しっかり準備していけよ！' }
                        ];
                    }
                }
            ]
        },

        // 鍛冶里バルカン 屋内5施設
        vulcan_forge: {
            id: 'vulcan_forge', name: '大鍛冶師ボルクの工房', bgm: 'volcano', encounter: null,
            grid: [
                'WWWWWWWWWWWWW',
                'W_L___A___L_W',
                'W_M_______M_W',
                'W___________W',
                'W__H_____H__W',
                'W___________W',
                'W__M_____M__W',
                'W___________W',
                'W___________W',
                'WWWWWWEWWWWWW'
            ],
            warps: [{ x: 6, y: 9, to: 'vulcan_village', tx: 13, ty: 5, dir: 'down' }],
            furniture: [
                { x: 2, y: 1, kind: 'fireplace', msg: '1500度の業火が轟々と燃え盛る伝説の大溶鉱炉だ！' },
                { x: 10, y: 1, kind: 'fireplace', msg: '星鉄を鍛えるための特製炉だ。近くにいるだけで汗が噴き出す！' }
            ],
            pots: [{ id: 'vf_p1', x: 1, y: 8, kind: 'barrel', item: 'hi_herb', msg: '工房のタルから【上やくそう】を見つけた！' }],
            chests: [{ id: 'vf_c1', x: 11, y: 8, item: 'life_nut', msg: '工房の宝箱から【いのちのきのみ（最大HP永久+12）】を見つけた!!' }],
            npcs: [
                {
                    id: 'npc_master_bolk', name: '大鍛冶師ボルク', x: 6, y: 2, sprite: 'elder', dir: 'down', wander: false,
                    talk(s) { return buildForgeStardustDialog(s); }
                }
            ]
        },

        vulcan_inn: {
            id: 'vulcan_inn', name: '宿屋『火炉の寝屋』', bgm: 'volcano', encounter: null,
            grid: ['WWWWWWWWWWWWW','W_B___W_B___W','W___T_W___K_W','W_____W_____W','WWWW__W__WWWW','W___________W','W__CCC______W','W_________L_W','W___________W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'vulcan_village', tx: 5, ty: 7, dir: 'down' }],
            furniture: [{ x: 4, y: 2, kind: 'dresser', item: 'hi_herb', id: 'vinn_dr', msg: 'タンスから『上やくそう』を見つけた！' }],
            pots: [], chests: [],
            npcs: [{ id: 'npc_vinn_k', name: '火炉の宿の女将', x: 4, y: 5, sprite: 'innkeeper', wander: false, service: { type: 'inn', price: 85, greeting: 'いらっしゃい！ 火山温泉つきの客室、ひと晩【85G】でバッチリ全快するわよ！' } }]
        },

        vulcan_eatery: {
            id: 'vulcan_eatery', name: '食事処『マグマ酒場』', bgm: 'volcano', encounter: null,
            grid: ['WWWWWWWWWWWWW','W_L_________W','W_____CCCCC_W','W___________W','W__H_____H__W','W___________W','W__H_____H__W','W___________W','W___________W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'vulcan_village', tx: 21, ty: 7, dir: 'down' }],
            furniture: [{ x: 2, y: 1, kind: 'fireplace', msg: '溶岩プレートの上で分厚いスペアリブが豪快に焼けている！' }],
            pots: [{ id: 'veat_b', x: 1, y: 2, kind: 'barrel', item: 'magic_water', msg: 'タルから【まほうのせいすい】を見つけた！' }],
            npcs: [{ id: 'npc_v_chef', name: 'マグマ酒場の親父', x: 8, y: 1, sprite: 'chef', wander: false, service: { type: 'eatery', menuId: 'vulcan', greeting: 'おうっ！ 熔岩洞へ挑む前に腹いっぱい食って気合を入れな!!' } }],
            chests: []
        },

        vulcan_shop: {
            id: 'vulcan_shop', name: '黒曜鍛冶屋・道具店', bgm: 'volcano', encounter: null,
            grid: ['WWWWWWWWWWWWW','W_K___W___K_W','W_____W_____W','W_CCC_W_CCC_W','W___________W','W___________W','W___________W','W___________W','W___________W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'vulcan_village', tx: 5, ty: 13, dir: 'down' }],
            pots: [], chests: [],
            npcs: [
                { id: 'npc_vsh_eq', name: '黒曜武具職人', x: 3, y: 2, sprite: 'merchant', wander: false, service: { type: 'shop', title: '⚔️ 黒曜鍛冶屋', greeting: 'バルカン最高峰の武具を取り揃えてるぜ！', items: ['w_vulcan_axe', 'w_astral_sword', 'w_astral_rod', 'w_titan_fist', 'a_magma_mail', 'a_star_plate', 'a_astral_robe', 's_star_shield'] } },
                { id: 'npc_vsh_it', name: '火山道具屋', x: 9, y: 2, sprite: 'woman', wander: false, service: { type: 'shop', title: '🧪 火山道具店', greeting: 'せかいじゅの葉やまほうのせいすいは十分に持って行ってね！', items: ['hi_herb', 'antidote', 'magic_water', 'chimera_wing', 'ygg_leaf'] } },
                { id: 'npc_vmedal', name: 'メダル収集家', x: 10, y: 7, sprite: 'king', wander: false, service: { type: 'medal', greeting: 'ホッホッホ！ 小さなメダルが集まっておるかな？ 秘宝と交換しようぞ！' } }
            ]
        },

        vulcan_church: {
            id: 'vulcan_church', name: '炎星の祈祷堂', bgm: 'volcano', encounter: null,
            grid: ['WWWWWWWWWWWWW','W=====A=====W','W===========W','W==H=====H==W','W===========W','W==H=====H==W','W===========W','W==K=====K==W','W===========W','WWWWWWEWWWWWW'],
            warps: [{ x: 6, y: 9, to: 'vulcan_village', tx: 21, ty: 13, dir: 'down' }],
            npcs: [{ id: 'npc_vch_pr', name: '炎星の司祭', x: 6, y: 2, sprite: 'priest', wander: false, service: { type: 'church', greeting: '星と炎の加護があらんことを。冒険の記録を行いますか？' } }],
            chests: [], pots: []
        },

        // =====================================================================
        // 【第6章】3. 灼熱の熔岩洞 1F（27×21：冷却水門レバー＆溶岩架橋＋2連氷結クリスタル！）
        // =====================================================================
        lava_cave_1f: {
            id: 'lava_cave_1f',
            name: '灼熱の熔岩洞 1F',
            bgm: 'volcano',
            encounter: 'lava_cave_1f',
            encounterRate: 0.056, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::X:::::::::::::X:::::X',
                'X:::::X::::::S::::::X:::::X',
                'X:::::X:::::::::::::X:::::X',
                'XX~~~XXXXXXXXGXXXXXXXX~~~XX',
                'XX~~~XX:::::::::::::XX~~~XX',
                'X:::::::XX:::::::XX:::::::X',
                'X:::::::X:::::::::X:::::::X',
                'X::XXX::X::::P::::X::XXX::X',
                'X::X::::~~~~~~~~~~~::::X::X',
                'X::X::::~~~~~~~~~~~::::X::X',
                'X:::::::X:::::::::X:::::::X',
                'X::XXXXX:::::o:::::XXXXX::X',
                'X::X:::X:::::::::::X:::X::X',
                'X::X:::X::XX:::XX::X:::X::X',
                'X::X:::::::::::::::::::X::X',
                'X::XXXXXXX:::::::XXXXXXX::X',
                'X:::::X:::::::::::::X:::::X',
                'X:::::X::XX:::::XX::X:::::X',
                'X:::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXUXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 13, y: 20, to: 'field_ch6',    tx: 22, ty: 3,  dir: 'down' },
                { x: 13, y: 2,  to: 'lava_cave_b2', tx: 12, ty: 17, dir: 'up' }
            ],
            doors: [
                {
                    id: 'lava1_seal_gate', x: 13, y: 4,
                    reqFlag: 'lava1_crystals_solved',
                    lockedMsg: '業火の炎を纏う封印石扉だ……北の回廊にある【2つの氷結冷却クリスタル】を共鳴させて冷やし固めれば砕けそうだ！',
                    openMsg: 'すでに業火の封印は砕かれている！'
                }
            ],
            levers: [
                {
                    id: 'lc1_lever_west', x: 5, y: 13, name: '西の冷却水門レバー',
                    drainTiles: [
                        { x: 12, y: 9, tile: 'Q' }, { x: 13, y: 9, tile: 'Q' }, { x: 14, y: 9, tile: 'Q' },
                        { x: 12, y: 10, tile: 'Q' }, { x: 13, y: 10, tile: 'Q' }, { x: 14, y: 10, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 西の冷却水門を開放した！ ジュワァァッ!! 中央の溶岩川が冷え固まり、北の冷却回廊へ渡る鉄橋が現れた!!'
                },
                {
                    id: 'lc1_lever_east', x: 21, y: 13, name: '東の冷却水門レバー',
                    drainTiles: [
                        { x: 2, y: 4, tile: 'Q' }, { x: 3, y: 4, tile: 'Q' }, { x: 4, y: 4, tile: 'Q' },
                        { x: 2, y: 5, tile: 'Q' }, { x: 3, y: 5, tile: 'Q' }, { x: 4, y: 5, tile: 'Q' },
                        { x: 22, y: 4, tile: 'Q' }, { x: 23, y: 4, tile: 'Q' }, { x: 24, y: 4, tile: 'Q' },
                        { x: 22, y: 5, tile: 'Q' }, { x: 23, y: 5, tile: 'Q' }, { x: 24, y: 5, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 東の冷却水門を開放した！ ジュワァァッ!! 北西・北東の溶岩宝物庫へ渡る鉄橋が架かったぞ!!'
                }
            ],
            crystals: [
                {
                    id: 'lc1_cry_w', x: 4, y: 7, name: '西の冷却クリスタル', color: '#38bdf8',
                    flagKey: 'lava1_crystals_solved', doorId: 'lava1_seal_gate',
                    msg: '❄️ 西の冷却クリスタルが青白く輝き、業火の封印を冷やした!!',
                    completeMsg: '❄️ 東西2つの冷却クリスタルが共鳴!! 北の業火封印扉がパキーンと砕け散った!!'
                },
                {
                    id: 'lc1_cry_e', x: 22, y: 7, name: '東の冷却クリスタル', color: '#38bdf8',
                    flagKey: 'lava1_crystals_solved', doorId: 'lava1_seal_gate',
                    msg: '❄️ 東の冷却クリスタルが青白く輝き、業火の封印を冷やした!!',
                    completeMsg: '❄️ 東西2つの冷却クリスタルが共鳴!! 北の業火封印扉がパキーンと砕け散った!!'
                }
            ],
            signs: [
                {
                    x: 13, y: 8, title: '古代鍛冶師の石碑',
                    text: '【熔岩洞の石碑】『灼熱の溶岩を越え、二つの青い冷却クリスタルを共鳴させよ。さすれば星鉄の火口への道は開かれん。』'
                }
            ],
            chests: [
                { id: 'lc1_c_ring', x: 3,  y: 1,  item: 'acc_ignis_ring', msg: 'おおおおっ!! 北西溶岩宝物庫から【炎帝の紅玉リング（攻魔+10・特殊12%軽減）】を発見した!!' },
                { id: 'lc1_c_med',  x: 1,  y: 2,  medal: 1,               msg: '北西溶岩宝物庫から【小さなメダル】を発見した!!' },
                { id: 'lc1_c_nut',  x: 23, y: 1,  item: 'life_nut',       msg: '北東溶岩宝物庫から【いのちのきのみ（最大HP永久+12）】を発見した!!' },
                { id: 'lc1_c_ygg',  x: 25, y: 2,  item: 'ygg_leaf',       msg: '北東溶岩宝物庫から【せかいじゅの葉】を手に入れた!!' },
                { id: 'lc1_c_s1',   x: 2,  y: 17, item: 'magic_water',    msg: '南西の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'lc1_c_s2',   x: 24, y: 17, gold: 450,              msg: '南東の宝箱から【450G】を手に入れた！' }
            ],
            pots: [
                { id: 'lc1_p1', x: 1, y: 19, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 【第6章】4. 灼熱の熔岩洞 B2F・星鉄の火口（25×19：★四天王筆頭『炎獄騎士イグニス』＆星鉄の原石!!）
        // =====================================================================
        lava_cave_b2: {
            id: 'lava_cave_b2',
            name: '灼熱の熔岩洞 B2F・星鉄の火口',
            bgm: 'volcano',
            encounter: 'lava_cave_b2',
            encounterRate: 0.058, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X~~~~::::::AAA::::::~~~~X',
                'X~~~~:::::::::::::::~~~~X',
                'X::::::V:::::::::V::::::X',
                'X::~~::X::~~Q~~::X::~~::X',
                'X::~~:::::~~Q~~:::::~~::X',
                'X:::::XXXX::Q::XXXX:::::X',
                'X::X::::::QQQQQ::::::X::X',
                'X::X::XXXX:::::XXXX::X::X',
                'X:::::X:::::::::::X:::::X',
                'X:XXX:X::XX:::XX::X:XXX:X',
                'X:X:::X:::::o:::::X:::X:X',
                'X:X::XXXX:::::::XXXX::X:X',
                'X:::::::X:::::::X:::::::X',
                'X::~~~::X::XXX::X::~~~::X',
                'X::~~~:::::::::::::~~~::X',
                'X:::::XXXX:::::XXXX:::::X',
                'X:::::::::::::::::::::::X',
                'XXXXXXXXXXXXUXXXXXXXXXXXX'
            ],
            warps: [
                { x: 12, y: 18, to: 'lava_cave_1f', tx: 13, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'lc2_c1', x: 3,  y: 11, item: 'power_seed', msg: '西回廊の宝箱から【ちからのたね（攻撃永久+3）】を発見した!!' },
                { id: 'lc2_c2', x: 21, y: 11, medal: 1,           msg: '東回廊の宝箱から【小さなメダル】を発見した!!' },
                { id: 'lc2_c3', x: 2,  y: 6,  item: 'ygg_leaf',   msg: '火口縁の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'lc2_c4', x: 22, y: 6,  gold: 550,          msg: '火口縁の宝箱から【550G】を手に入れた!!' }
            ],
            pots: [
                { id: 'lc2_p1', x: 1, y: 17, kind: 'pot', item: 'magic_water', msg: 'ツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_boss_ignis', name: '炎獄騎士イグニス', x: 12, y: 3, sprite: 'boss_ignis', wander: false,
                    hideIfFlag: 'ch6_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '炎獄騎士イグニス', text: 'ほう……まさか四天王筆頭・この『炎獄騎士イグニス』の火口まで辿り着くとはな。しかもその顔は……5年前、俺の前から尻尾を巻いて逃げた臆病者の騎士と、カインの妹の小娘ではないか!!' },
                            { sp: 'gald', name: 'ガルド', text: '黙れイグニス!! カインが命を懸けて繋いでくれた命と約束――今日この場で、お前に倍にして返してやるぜ!!' },
                            { sp: 'mira', name: 'ミラ', text: '兄さんの仇……!! 今の私にはガルドも、ブレイバーも、大切な仲間がいる！ お前の業火ごと、絶対零度で凍らせてあげるわ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: '行くぞみんな!! 四天王最後の一人『炎獄騎士イグニス』をぶっ倒して、【星鉄の原石】を手に入れるんだ!!' },
                            { action: 'boss_battle', enemyId: 'boss_ignis', onWinFlag: 'ch6_boss_clear', afterWin: [
                                { sp: null, name: '炎獄騎士イグニス', text: 'ぐはっ……馬鹿な……この俺の炎獄が、あの時の臆病者と小娘たちの絆に押し負けるとは……!! 見事だ、カインも……誇りに思っているだろう……（ドォォン!!）' },
                                { sp: null, name: 'システム', text: '🔥 最後の伝説の鍵【炎獄の聖印】と、眩く輝く【☄️ 星鉄の原石】を手に入れた!!' },
                                { sp: 'mira', name: 'ミラ', text: '……やったわ、兄さん。やっと、ここまで来られたのよ……ありがとうガルド、みんな……！' },
                                { sp: 'gald', name: 'ガルド', text: 'ああ……これでカインも安らかに眠れるさ。さあブレイバー！ 鍛冶里バルカンの『大鍛冶師ボルクの工房』へ戻って、伝説の【星屑の剣】を鍛えてもらおうぜ!!' },
                                { action: 'complete_ch6_boss' }
                            ] }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第7章・最終章】5. 最北の暗黒海峡（魔王島：25×17・最終補給キャンプ＆魔王城正門！）
        // =====================================================================
        field_ch7: {
            id: 'field_ch7',
            name: '最北の暗黒海峡（魔王島）',
            bgm: 'demon_castle',
            encounter: null,
            warpable: true,
            region: 'demon',
            grid: [
                '^^^^^^^^^^^^^^^^^^^^^^^^^',
                '^^^^^^XXXXXXXXXXXXX^^^^^^',
                '^^^^^XXWWWWWWWWWWWXX^^^^^',
                '^^^^^XXWWWWWDWWWWWXX^^^^^',
                '^^^^....,,,,=,,,,....^^^^',
                '^^^...,,,,,===,,,,,...^^^',
                '^^...,,,,,,===,,,,,,...^^',
                '^^..,,,o,,,===,,,P,,...^^',
                '^...,,,,,,,===,,,,,,,,,,,',
                '^...,,,,,,,===,,,,,,,,,,,',
                '^^...,,,,,,===,,,,,,...^^',
                '~~~....,,,,===,,,,....~~~',
                '~~~~~...,,,===,,,...~~~~~',
                '~~~~~~~....===....~~~~~~~',
                '~~~~~~~~~~ZQQQ~~~~~~~~~~~',
                '~~~~~~~~~~~~~~~~~~~~~~~~~',
                '~~~~~~~~~~~~~~~~~~~~~~~~~'
            ],
            warps: [
                { x: 12, y: 3, to: 'demon_castle_1f', tx: 13, ty: 19, dir: 'up' },
                { x: 24, y: 8, to: 'field_ch7_east',  tx: 1,  ty: 8,  dir: 'right' },
                { x: 24, y: 9, to: 'field_ch7_east',  tx: 1,  ty: 9,  dir: 'right' }
            ],
            signs: [
                {
                    x: 17, y: 7,
                    title(s) { return s.flags.vargos_defeated ? '🪧 栄光の記念碑' : '🪧 決戦前の石碑'; },
                    text(s) {
                        if (s.flags.vargos_defeated) {
                            return '【漆黒の魔王城】かつて魔王ヴァルゴスが統べていた決戦の地。今は満天の星空が戻っている。なお、東の崖に開いた道の先は『境界の黒曜岬（終焉の境界聖域）』へ通じている……！';
                        }
                        return '【漆黒の魔王城】これより先、魔王ヴァルゴスが統べる最終決戦の地。西の『癒やしの泉』・祈祷師・補給商人で万全の準備を整えて挑め!!';
                    }
                }
            ],
            chests: [
                { id: 'f7_c1', x: 3,  y: 8, item: 'ygg_leaf',    msg: '決戦キャンプの補給箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'f7_c2', x: 21, y: 8, item: 'magic_water', msg: '補給箱から【まほうのせいすい】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_ch7_captain', name: '船長バルト', x: 13, y: 14, sprite: 'captain', dir: 'up', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '船長バルト', text: s.flags.vargos_defeated ? '暗黒海峡にも満天の星空が戻ったな……見事だったぜブレイバー!! さあ、どの大陸へ帰還するんだ？' : 'ここが最北の暗黒海峡『漆黒の魔王城』だ……！ 補給に戻るならいつでも船を出すぜ、ブレイバー！' },
                            { action: 'open_ship_menu', fromPort: 'demon' }
                        ];
                    }
                },
                {
                    id: 'npc_ch7_priest', name: '決戦の祈祷師', x: 8, y: 9, sprite: 'priest', dir: 'down', wander: false,
                    service: { type: 'church', greeting: '星屑の勇者よ、魔王城へ挑む前に必ず【冒険の記録】と蘇生を整えていきなさい！' }
                },
                {
                    id: 'npc_ch7_shop', name: '決戦補給商人', x: 16, y: 9, sprite: 'merchant', dir: 'down', wander: false,
                    service: { type: 'shop', title: '🧪 最終決戦・補給キャンプ', greeting: '魔王城の前まで出張してきたぜ！ 回復アイテムをありったけ積んでいきな!!', items: ['hi_herb', 'antidote', 'magic_water', 'chimera_wing', 'ygg_leaf'] }
                }
            ]
        },

        // =====================================================================
        // 【第7章】6. 漆黒の魔王城 1F・黒曜の大広間（27×21：深淵架橋レバー＋四闇の燭台＋伝説『光輝の鎧』!!）
        // =====================================================================
        demon_castle_1f: {
            id: 'demon_castle_1f',
            name: '漆黒の魔王城 1F・黒曜の大広間',
            bgm: 'demon_castle',
            encounter: 'demon_castle_1f',
            encounterRate: 0.056, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::X:::::===:::::X:::::X',
                'X:::::X:::::=U=:::::X:::::X',
                'X:::::X:::::===:::::X:::::X',
                'XXGXXXXXXXXXXGXXXXXXXXX:XXX',
                'X:::::X:::::===:::::X:::::X',
                'X::V::X:::::===:::::X::V::X',
                'X:::::X:::::===:::::X:::::X',
                'X~~~~~X:::~~~Q~~~:::X~~~~~X',
                'X~~~~~X:::~~~Q~~~:::X~~~~~X',
                'X:::::X:::~~~Q~~~:::X:::::X',
                'X::XXXX:::::===:::::XXXX::X',
                'X:::::X:::::===:::::X:::::X',
                'X::V:::::P::===::o:::::V::X',
                'X:::::X:::::===:::::X:::::X',
                'X::XXXX:::::===:::::XXXX::X',
                'X:::::X:::::===:::::X:::::X',
                'X::V::X:::XX===XX:::X::V::X',
                'X:::::::::::===:::::::::::X',
                'X:::::::::::===:::::::::::X',
                'XXXXXXXXXXXXXEXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 13, y: 20, to: 'field_ch7',       tx: 12, ty: 4,  dir: 'down' },
                { x: 13, y: 2,  to: 'demon_castle_2f', tx: 13, ty: 19, dir: 'up' }
            ],
            doors: [
                {
                    id: 'dc1_main_gate', x: 13, y: 4,
                    reqFlag: 'dc1_braziers_solved',
                    lockedMsg: '漆黒の封印扉が2階への階段を閉ざしている……東西の4つの暗黒燭台を正しい順番で灯せば開きそうだ！',
                    openMsg: 'すでに四闇の封印は解かれている！'
                },
                {
                    id: 'dc1_radiant_vault', x: 2, y: 4,
                    reqFlag: 'dc1_braziers_solved', autoOpenFlag: 'dc1_braziers_solved',
                    lockedMsg: '伝説の聖鎧が眠る宝物庫の封印扉だ……4つの暗黒燭台を正しい順番で灯せば同時に開くだろう！',
                    openMsg: 'すでに宝物庫の封印は解かれている！'
                }
            ],
            levers: [
                {
                    id: 'dc1_lever_w', x: 1, y: 12, name: '西翼の架橋レバー',
                    drainTiles: [
                        { x: 3, y: 8, tile: 'Q' }, { x: 3, y: 9, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 西翼の架橋レバーを引いた！ 西の深淵の裂け目に鉄橋が架かり、北西の燭台＆宝物庫前へ渡れるようになった!!'
                },
                {
                    id: 'dc1_lever_e', x: 25, y: 12, name: '東翼の架橋レバー',
                    drainTiles: [
                        { x: 23, y: 8, tile: 'Q' }, { x: 23, y: 9, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 東翼の架橋レバーを引いた！ 東の深淵の裂け目に鉄橋が架かり、北東の燭台へ渡れるようになった!!'
                }
            ],
            braziers: [
                { id: 'dc1_bz_se', x: 24, y: 16, name: '南東の暗黒燭台', stepIdx: 0, color: '#f97316', flagKey: 'dc1_braziers_solved', doorId: 'dc1_main_gate', progKey: 'dc1_bz_prog' },
                { id: 'dc1_bz_sw', x: 2,  y: 16, name: '南西の暗黒燭台', stepIdx: 1, color: '#38bdf8', flagKey: 'dc1_braziers_solved', doorId: 'dc1_main_gate', progKey: 'dc1_bz_prog' },
                { id: 'dc1_bz_ne', x: 24, y: 5,  name: '北東の暗黒燭台', stepIdx: 2, color: '#c084fc', flagKey: 'dc1_braziers_solved', doorId: 'dc1_main_gate', progKey: 'dc1_bz_prog' },
                { id: 'dc1_bz_nw', x: 4,  y: 5,  name: '北西の暗黒燭台', stepIdx: 3, color: '#fde047', flagKey: 'dc1_braziers_solved', doorId: 'dc1_main_gate', progKey: 'dc1_bz_prog' }
            ],
            signs: [
                {
                    x: 9, y: 13, title: '黒曜の石碑',
                    text: '【四闇の燭台】『東西の架橋レバーで北翼へ道を開き、四つの燭台を【①南東 ➔ ②南西 ➔ ③北東 ➔ ④北西】の順に灯せ！ さすれば2階への門と北西の伝説宝物庫が開かれん！』'
                }
            ],
            chests: [
                { id: 'dc1_c_radiant', x: 3,  y: 1,  item: 'a_radiant',   msg: 'おおおおおっ!! 北西の封印宝物庫から伝説の聖鎧【✨ 光輝の鎧（守+54・特殊25%軽減＆毎T HP+10）】を手に入れた!!' },
                { id: 'dc1_c_med',     x: 1,  y: 2,  medal: 1,            msg: '封印宝物庫から【小さなメダル】を発見した!!' },
                { id: 'dc1_c_ne1',     x: 24, y: 1,  item: 'ygg_leaf',    msg: '北東の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'dc1_c_ne2',     x: 22, y: 6,  item: 'life_nut',    msg: '北東回廊から【いのちのきのみ（最大HP永久+12）】を発見した!!' },
                { id: 'dc1_c_mw',      x: 1,  y: 18, item: 'magic_water', msg: '南西の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'dc1_c_g',       x: 25, y: 18, gold: 680,           msg: '南東の宝箱から【680G】を手に入れた！' }
            ],
            pots: [
                { id: 'dc1_p1', x: 11, y: 18, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 【第7章】7. 漆黒の魔王城 2F・境界の回廊（27×21：氷床＆太陽月パネル集大成＋中ボス『魔導宰相ネクロス』!!）
        // =====================================================================
        demon_castle_2f: {
            id: 'demon_castle_2f',
            name: '漆黒の魔王城 2F・境界の回廊',
            bgm: 'demon_castle',
            encounter: 'demon_castle_2f',
            encounterRate: 0.056, minEncounterSteps: 13,
            barrier: {
                flagKey: 'dc2_crystals_solved',
                doorX: 13, doorY: 4,
                bossX: 13, bossY: 3,
                label: '境界の暗黒結界'
            },
            onEnter(s) {
                if (s.flags.dc2_necros_intro || s.flags.dc2_crystals_solved || s.flags.ch7_necros_clear) return null;
                s.flags.dc2_necros_intro = true;
                return [
                    { sp: null, name: '魔導宰相ネクロス', text: 'ククク……ようこそ『境界の回廊』へ、星屑の勇者どもよ。我が主ヴァルゴス様の玉座へ行く前に、私が張った【境界の暗黒結界】を味わうがいい！' },
                    { sp: null, name: '魔導宰相ネクロス', text: 'この結界は、東西の奥に封じた【2つの境界クリスタル】を共鳴させぬ限り絶対に破れん！ 精々、氷床と太陽の試練に足掻くことだな!!' },
                    { sp: 'braver', name: 'ブレイバー', text: 'くそっ、あいつ結界を張って階段の前で待ち構えてやがる!! よしみんな、東西の2つのクリスタルを灯して、ネクロスの結界をぶち壊してやるぜ!!' }
                ];
            },
            grid: [
                                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::::X:::::::::X:::::::X',
                'X:::::::X::::U::::X:::::::X',
                'X:::::::XXXXX=XXXXX:::::::X',
                'XXXXX:XXXXXXXGXXXXXXXXGXXXX',
                'XiiiiiiiX::=====::X:::::::X',
                'XiiiiiViX::=====::X:::::::X',
                'XViiiiiVX::==P==::X:::::::X',
                'XiViiiiiX::=====::X:::P:::X',
                'XiiiiViiX::=====::X:::::::X',
                'XiiVViiiX::=====::X:::::::X',
                'X:::::::X::=====::X:::::::X',
                'X:::::::X:::===:::X:::::::X',
                'XXX:::XXXXX::=::XXXXX:::XXX',
                'X:::::::::::===:::::::::::X',
                'X::XX:::::::===:::::::XX::X',
                'X::::::X::o:===::::X::::::X',
                'X::XX::X::::===::::X::XX::X',
                'X:::::::::::===:::::::::::X',
                'X:::::::::::===:::::::::::X',
                'XXXXXXXXXXXXXSXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 13, y: 20, to: 'demon_castle_1f',     tx: 13, ty: 3,  dir: 'down' },
                { x: 13, y: 2,  to: 'demon_castle_throne', tx: 10, ty: 15, dir: 'up' }
            ],
            doors: [
                {
                    id: 'dc2_center_gate', x: 13, y: 4,
                    reqFlag: 'dc2_crystals_solved',
                    lockedMsg: '魔導宰相ネクロスが張った【境界の暗黒結界】が凄まじい魔力で道を塞いでいる……東西の2つの『境界クリスタル』を共鳴させて結界を破壊しよう！',
                    openMsg: 'ネクロスの暗黒結界はすでに粉々に砕け散っている！'
                },
                {
                    id: 'dc2_east_plate_gate', x: 22, y: 4,
                    reqFlag: 'dc2_plates_solved',
                    lockedMsg: '東翼の封印扉だ……手前の4枚の『太陽と月の床パネル』をすべて太陽☀️に揃えれば開きそうだ！',
                    openMsg: 'すでに東翼の封印は解かれている！'
                }
            ],
            plates: [
                { id: 'dc2_pl0', idx: 0, x: 20, y: 6,  group: 'dc2_sun', initLit: false, toggles: [0, 1],    solvedFlag: 'dc2_plates_solved', doorIds: ['dc2_east_plate_gate'], completeMsg: '☀️ 東翼のパネルがすべて太陽に揃い、北東の封印扉が開かれた!!' },
                { id: 'dc2_pl1', idx: 1, x: 24, y: 6,  group: 'dc2_sun', initLit: true,  toggles: [0, 1, 2], solvedFlag: 'dc2_plates_solved', doorIds: ['dc2_east_plate_gate'], completeMsg: '☀️ 東翼のパネルがすべて太陽に揃い、北東の封印扉が開かれた!!' },
                { id: 'dc2_pl2', idx: 2, x: 20, y: 10, group: 'dc2_sun', initLit: false, toggles: [1, 2, 3], solvedFlag: 'dc2_plates_solved', doorIds: ['dc2_east_plate_gate'], completeMsg: '☀️ 東翼のパネルがすべて太陽に揃い、北東の封印扉が開かれた!!' },
                { id: 'dc2_pl3', idx: 3, x: 24, y: 10, group: 'dc2_sun', initLit: false, toggles: [2, 3],    solvedFlag: 'dc2_plates_solved', doorIds: ['dc2_east_plate_gate'], completeMsg: '☀️ 東翼のパネルがすべて太陽に揃い、北東の封印扉が開かれた!!' }
            ],
            crystals: [
                {
                    id: 'dc2_cry_w', x: 4, y: 2, name: '西の境界クリスタル', color: '#38bdf8',
                    flagKey: 'dc2_crystals_solved', doorId: 'dc2_center_gate',
                    msg: '💎 西の境界クリスタルが蒼く共鳴した!!',
                    halfMsg: '💎 西の境界クリスタルが蒼く共鳴した!! 中央に張られたネクロスの【暗黒結界】に深いヒビが走った!!（あと1つで結界を破壊できる！）',
                    completeDialog: [
                        { sp: null, name: '西の境界クリスタル', text: '💎 西の境界クリスタルがまばゆく共鳴した!! 東西2つの星光が中央へ収束する!!' },
                        { action: 'cutscene', steps: [
                            { type: 'shake', frames: 18, mag: 7, sfx: 'crit' },
                            { type: 'player_emote', text: '✨', frames: 30, wait: 14 }
                        ] },
                        { sp: null, name: '魔導宰相ネクロス', text: 'なっ……バカな!! 私が張り巡らせた【境界の暗黒結界】が、2つのクリスタルに打ち砕かれただと……!?（パリーーーン!!）' },
                        { sp: 'braver', name: 'ブレイバー', text: 'やったぜ!! ネクロスの暗黒結界が粉々に砕け散った!! さあ中央へ突入して、あの魔導宰相をぶっ倒すぞ!!' }
                    ]
                },
                {
                    id: 'dc2_cry_e', x: 22, y: 2, name: '東の境界クリスタル', color: '#c084fc',
                    flagKey: 'dc2_crystals_solved', doorId: 'dc2_center_gate',
                    msg: '💎 東の境界クリスタルが紫に共鳴した!!',
                    halfMsg: '💎 東の境界クリスタルが紫に共鳴した!! 中央に張られたネクロスの【暗黒結界】に深いヒビが走った!!（あと1つで結界を破壊できる！）',
                    completeDialog: [
                        { sp: null, name: '東の境界クリスタル', text: '💎 東の境界クリスタルがまばゆく共鳴した!! 東西2つの星光が中央へ収束する!!' },
                        { action: 'cutscene', steps: [
                            { type: 'shake', frames: 18, mag: 7, sfx: 'crit' },
                            { type: 'player_emote', text: '✨', frames: 30, wait: 14 }
                        ] },
                        { sp: null, name: '魔導宰相ネクロス', text: 'なっ……バカな!! 私が張り巡らせた【境界の暗黒結界】が、2つのクリスタルに打ち砕かれただと……!?（パリーーーン!!）' },
                        { sp: 'braver', name: 'ブレイバー', text: 'やったぜ!! ネクロスの暗黒結界が粉々に砕け散った!! さあ中央へ突入して、あの魔導宰相をぶっ倒すぞ!!' }
                    ]
                }
            ],
            signs: [
                {
                    x: 13, y: 7, title: '境界回廊の石碑',
                    text: '【境界の暗黒結界】『魔導宰相ネクロスの結界を砕く鍵は、東西の試練の奥にある二つの境界クリスタルにあり。』'
                },
                {
                    x: 22, y: 8, title: '東翼の太陽石碑',
                    resetPlatesGroup: 'dc2_sun', solvedFlag: 'dc2_plates_solved',
                    text: '【太陽と月の試練】『4枚のパネルを全て太陽☀️に揃えよ！（調べると初期配置へリセットされる）』'
                }
            ],
            chests: [
                { id: 'dc2_c_nw', x: 1,  y: 1,  item: 'power_seed',  msg: '北西の宝箱から【ちからのたね（攻撃永久+3）】を発見した!!' },
                { id: 'dc2_c_ne', x: 25, y: 1,  item: 'ygg_leaf',    msg: '北東の宝箱から【せかいじゅの葉】を手に入れた!!' },
                { id: 'dc2_c_sw', x: 2,  y: 18, item: 'magic_water', msg: '南西の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'dc2_c_se', x: 24, y: 18, medal: 1,            msg: '南東の宝箱から最後の【小さなメダル】を発見した!!' }
            ],
            pots: [
                { id: 'dc2_p1', x: 16, y: 18, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_boss_necros', name: '魔導宰相ネクロス', x: 13, y: 3, sprite: 'boss_necros', wander: false,
                    hideIfFlag: 'ch7_necros_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '魔導宰相ネクロス', text: 'ククク……見事なものだ。私が張った【境界の暗黒結界】を東西2つのクリスタルで打ち砕き、ここまで辿り着くとはな……！' },
                            { sp: null, name: '魔導宰相ネクロス', text: 'だが300年前、先代勇者ヴァルゴス様を絶望の闇へ突き落とした『境界のオーブ』の呪いは我が手の中にある!! 貴様らに邪魔はさせん!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'お前が黒幕の宰相ネクロスか!! ヴァルゴスを苦しめ、世界を闇に沈めた罪――今ここで星屑の剣で断ち切ってやる!!' },
                            { sp: 'ceres', name: 'セレス', text: '気をつけて！ 闇の波動と呪いを使ってくるわ！ 光の魔法と回復で押し切りましょう!!' },
                            { action: 'boss_battle', enemyId: 'boss_necros', onWinFlag: 'ch7_necros_clear', afterWin: [
                                { sp: null, name: '魔導宰相ネクロス', text: 'グァァァッ……バカな……我が深淵の魔導が、星屑の光に呑まれるだと……!? ヴァルゴス様……あとは……（ドォォン!!）' },
                                { sp: null, name: 'システム', text: '✨ 魔導宰相ネクロスを撃破した!! 最上階『境界の玉座』への階段が開かれた!!' },
                                { sp: 'gald', name: 'ガルド', text: 'よしっ、ついに最後の一人だ!! 準備ができたら階段を登って、魔王ヴァルゴスとの決着をつけに行こうぜ!!' }
                            ] }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第7章・最終決戦】8. 漆黒の魔王城 最上階・境界の玉座（21×17：★魔王ヴァルゴス2連戦＆エンディング!!）
        // =====================================================================
        demon_castle_throne: {
            id: 'demon_castle_throne',
            name: '漆黒の魔王城 最上階・境界の玉座',
            bgm: 'demon_castle',
            encounter: null,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXX',
                'X~~~~::::AAA::::~~~~X',
                'X~~~~::::===::::~~~~X',
                'X::::V:::===:::V::::X',
                'X::::::::===::::::::X',
                'X::::V:::===:::V::::X',
                'X::::::::===::::::::X',
                'X::~~::::===::::~~::X',
                'X::~~::::===::::~~::X',
                'X::::::::===::::::::X',
                'X::::V:::===:::V::::X',
                'X:::::::o===::::::::X',
                'X::::::::===::::::::X',
                'X::::XX::===::XX::::X',
                'X::::::::===::::::::X',
                'X::::::::===::::::::X',
                'XXXXXXXXXXSXXXXXXXXXX'
            ],
            warps: [
                { x: 10, y: 16, to: 'demon_castle_2f', tx: 13, ty: 3, dir: 'down' }
            ],
            chests: [
                { id: 'dct_c_ring', x: 3,  y: 12, item: 'acc_boundary', msg: 'おおおおっ!! 玉座の間の秘宝【💍 境界の星紋リング（全能力極大＆特殊16%軽減＆毎T HP+8）】を手に入れた!!' },
                { id: 'dct_c_ygg',  x: 17, y: 12, item: 'ygg_leaf',     msg: '決戦前の宝箱から【せかいじゅの葉】を手に入れた!!' }
            ],
            pots: [],
            npcs: [
                // ★ラスボス：漆黒の魔王 ヴァルゴス → 真・滅界魔竜 ヴァルゴス（怒涛の2連戦＆感動のエンディング!!）
                {
                    id: 'npc_boss_vargos', name: '漆黒の魔王 ヴァルゴス', x: 10, y: 2, sprite: 'boss_vargos1', wander: false,
                    hideIfFlag: 'vargos_defeated',
                    talk(s) {
                        return [
                            { sp: 'vargos1_face', name: '漆黒の魔王 ヴァルゴス', text: '……ついに来たか、星屑の勇者ブレイバー。その手に握る『星屑の剣』……300年前、かつて俺が振るっていたあの光と寸分違わぬ輝きだ。' },
                            { sp: 'braver', name: 'ブレイバー', text: 'ヴァルゴス……俺は星屑の塔の記憶盤で、300年前の真実を全部見たぞ。あんたも昔は、この世界と大切な人を守りたかった勇者だったんだな。' },
                            { sp: 'vargos1_face', name: '漆黒の魔王 ヴァルゴス', text: '……フッ。ならば分かるだろう。光だけでは誰も守れぬ！ 裏切りと絶望の果てに、俺は境界の闇を選んだのだ。' },
                            { sp: 'vargos1_face', name: '漆黒の魔王 ヴァルゴス', text: 'お前の掲げる絆と光が本物なら――俺ごとこの闇を斬り伏せてみせろ!! 来い、星屑の勇者よ!!' },
                            { sp: 'ceres', name: 'セレス', text: 'ブレイバー、みんな一緒よ!! 私たちの光で、ヴァルゴスさんの300年の悲しみを解き放ちましょう!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 全力で行くぜ、先代勇者――漆黒の魔王ヴァルゴス!!' },
                            { action: 'boss_battle', enemyId: 'boss_vargos1', afterWin: [
                                { sp: 'vargos1_face', name: '漆黒の魔王 ヴァルゴス', text: 'ぐっ……見事だ、ブレイバー……お前の剣は、かつての俺よりも温かく、真っ直ぐだな……' },
                                { action: 'cutscene', steps: [
                                    { type: 'shake', frames: 18, mag: 8, sfx: 'encounter' },
                                    { type: 'player_emote', text: '❗', frames: 32, wait: 16 }
                                ] },
                                { sp: 'vargos2_face', name: '境界のオーブ（暴走）', text: 'グオオオオオッ!! 300年ノ怨念ト境界ノ闇ハ、マダ終ワラヌ……!! ヴァルゴスノ身ヲ糧ニ、滅界魔竜トシテ顕現セン!!' },
                                { sp: 'vargos2_face', name: '真・滅界魔竜 ヴァルゴス', text: 'グォォォォッ!! ブレイバーよ……今のうちに、この滅界の竜ごと俺を討て!! お前たちの光で、俺を終わらせてくれぇぇっ!!' },
                                { sp: 'ceres', name: 'セレス', text: 'みんな、私の星光の祈りを受け取って!! （✨ パーティ全員のHP・MPが大きく回復した!!）' },
                                { action: 'ceres_final_blessing' },
                                { sp: 'gorosuke', name: 'ゴロスケ', text: 'コレガ本当ノ最終決戦ゴロ!! 6人全員ノ絆ト『星屑ノ剣』デ、ヴァルゴスサマヲ救イ出スゴロォォ!!' },
                                { sp: 'braver', name: 'ブレイバー', text: '任せろヴァルゴス!! 今度こそ俺たちの光で、300年の闇を完全に打ち砕いてやる!! いくぞおおおっ!!' },
                                { action: 'boss_battle', enemyId: 'boss_vargos2', onWinFlag: 'vargos_defeated', afterWin: [
                                    { action: 'cutscene', steps: [
                                        { type: 'shake', frames: 20, mag: 7, sfx: 'secret' },
                                        { type: 'player_emote', text: '✨', frames: 36, wait: 18 }
                                    ] },
                                    { sp: 'vargos1_face', name: '先代勇者 ヴァルゴス', text: '……ああ……見事だ、ブレイバー。300年ぶりに……こんなに澄んだ星空が見えるよ……' },
                                    { sp: 'vargos1_face', name: '先代勇者 ヴァルゴス', text: 'ありがとう、若き星屑の勇者とその仲間たちよ。この世界は、もうお前たちに任せられるな。……さらばだ。いつか別の舞台（路地裏）で、また拳を交えよう……！' },
                                    { sp: 'ceres', name: 'セレス', text: '……ヴァルゴスさん、最後にとっても穏やかな笑顔だったわね……よかった……っ' },
                                    { sp: 'gald', name: 'ガルド', text: 'へっ、いい戦いだったぜ。カインも、先代勇者も、みんな胸を張って見送ってくれてるさ！' },
                                    { sp: 'pippin', name: 'ピピン', text: 'よっしゃぁぁ!! 魔王撃破だ!! 王都に戻ったら大宴会だな!! 孤児院のみんなにも自慢してやるぜ!!' },
                                    { sp: 'mira', name: 'ミラ', text: 'ふふっ……あなたたちと一緒に旅ができて本当によかったわ。ありがとう、みんな！' },
                                    { sp: 'gorosuke', name: 'ゴロスケ', text: '300年待ッテテ本当ニヨカッタゴロ!! ミンナ最高ノ仲間ゴロ!!' },
                                    { sp: 'braver', name: 'ブレイバー', text: 'ああ!! 俺たちの冒険は最高だった!! さあみんな、平和になったアルカディアへ帰ろうぜ!!' },
                                    { action: 'show_ending' }
                                ] }
                            ] }
                        ];
                    }
                },
                // ★クリア後やり込み：玉座に残る星屑の残響（いつでも真・滅界魔竜ヴァルゴスと再戦できる！）
                {
                    id: 'npc_vargos_rematch', name: '星屑の記憶結晶（再戦）', x: 10, y: 2, sprite: 'ghost', wander: false,
                    showIfFlag: 'vargos_defeated',
                    talk(s) {
                        return [
                            { sp: 'vargos1_face', name: 'ヴァルゴスの残響', text: 'おお、星屑の勇者ブレイバーよ。再び『真・滅界魔竜』の力と剣を交えに来たか？ ならば全力で相手をしよう!!' },
                            { action: 'boss_battle', enemyId: 'boss_vargos2', afterWin: [
                                { sp: 'vargos1_face', name: 'ヴァルゴスの残響', text: 'ハハハッ!! 見事な腕前だ！ 何度戦ってもお前たちの絆の輝きは色褪せぬな！' },
                                { action: 'show_ending' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    // =========================================================================
    // 第6章専用『なかまとはなす』
    // =========================================================================
    function getPartyTalkCh67(state) {
        const m = state.mapId;
        const postEnd = !!state.flags.vargos_defeated;

        if (m === 'demon_castle_throne') {
            if (postEnd) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '300年ぶりに満天の星空が戻った境界の玉座……ヴァルゴスさん、最後にとっても穏やかな笑顔だったわね♪' },
                    { sp: 'braver', name: 'ブレイバー', text: 'ああ！ 玉座の記憶結晶に話しかければいつでも『真・滅界魔竜ヴァルゴス』と再戦できるし、格闘本編でもヴァルゴスが使えるぜ！' }
                ];
            }
            return [
                { sp: 'braver', name: 'ブレイバー', text: 'ここが最上階『境界の玉座』……いよいよ魔王ヴァルゴスとの最終決戦だ!! 癒やしの泉で全回復して、全力で挑もうぜ!!' },
                { sp: 'ceres', name: 'セレス', text: 'ええ、私たちの光のすべてをヴァルゴスさんへ届けましょう!!' }
            ];
        }
        if (m === 'demon_castle_1f' || m === 'demon_castle_2f' || m === 'field_ch7') {
            if (postEnd) {
                return [
                    { sp: 'gald', name: 'ガルド', text: '魔王ヴァルゴスを解き放ったおかげで、魔王城の重苦しい闇もすっかり薄れたな！ ネクロスの結界をぶち壊して突入したのが懐かしいぜ！' },
                    { sp: 'mira', name: 'ミラ', text: '取り残した宝箱がないか見回るのもいいし、最上階の記憶結晶で腕試しするのも悪くないわね♪' }
                ];
            }
            return [
                { sp: 'gald', name: 'ガルド', text: 'さすが魔王城、並の魔物じゃねぇな！ だが【星屑の剣】と伝説の武具を揃えた今の俺たちなら絶対に突破できるぜ!!' },
                { sp: 'mira', name: 'ミラ', text: '1階には伝説の『光輝の鎧』が封じられているって気配がするわ！ 隅々まで探索していきましょう！' }
            ];
        }
        if (m === 'lava_cave_1f' || m === 'lava_cave_b2') {
            if (postEnd) {
                return [
                    { sp: 'gald', name: 'ガルド', text: 'イグニスとの因縁に決着をつけ、星鉄の原石を掘り出した熔岩洞だな！ あの時鍛えた【星屑の剣】が、本当に世界を救ってくれたぜ!!' },
                    { sp: 'mira', name: 'ミラ', text: 'ええ、兄さんの仇も討てて、世界にも平和が戻ったわ……ここへ来ると身の引き締まる思いがするわね。' }
                ];
            }
            if (state.flags.ch6_boss_clear) {
                return [
                    { sp: 'gald', name: 'ガルド', text: 'イグニスをぶっ倒して【星鉄の原石】も手に入れたぞ！ 早くバルカンの『大鍛冶師ボルクの工房』へ戻ろうぜ!!' }
                ];
            }
            return [
                { sp: 'mira', name: 'ミラ', text: 'イグニスは炎の使い手よ。私の氷魔法（ヒャド系）とセレスの回復、ガルドの守りを噛み合わせれば必ず勝てるわ！' },
                { sp: 'gorosuke', name: 'ゴロスケ', text: '冷却水門レバーデ溶岩ニ橋ヲ架ケテ進ムゴロ！ 疲レタラ中央ノ『癒ヤシノ泉』デ休ムゴロ!!' }
            ];
        }
        if (m === 'field_ch6' || m.startsWith('vulcan_')) {
            if (postEnd) {
                return [
                    { sp: 'braver', name: 'ブレイバー', text: 'ボルクの師匠が打ってくれた【星屑の剣】のおかげで、魔王ヴァルゴスの闇を断ち切ることができたぜ!! 感謝してもしきれねぇな！' },
                    { sp: 'pippin', name: 'ピピン', text: 'へへっ、せっかくバルカンに戻ってきたんだし、名物の星鉄鍋でも囲んで祝勝会しようぜ!!' }
                ];
            }
            if (state.flags.stardust_forged) {
                return [
                    { sp: 'braver', name: 'ブレイバー', text: '伝説の【星屑の剣】がついに完成したぜ!! あとは最北の『漆黒の魔王城』で魔王ヴァルゴスと決着をつけるだけだ!!' },
                    { sp: 'ceres', name: 'セレス', text: 'ええ！ 6人全員の絆で、必ず300年前の悲しみに終止符を打ちましょうね、ブレイバー♪' }
                ];
            }
            if (state.flags.has_star_ore) {
                return [
                    { sp: 'pippin', name: 'ピピン', text: 'すげえ輝く原石だぜ!! 早くバルカン中央北の『大鍛冶師ボルクの工房』へ持って行って【星屑の剣】を打ってもらおうぜ!!' }
                ];
            }
            return [
                { sp: 'braver', name: 'ブレイバー', text: 'ここが親父の師匠がいる『鍛冶里バルカン』か！ まずは中央北の『大鍛冶師の工房』でボルクさんの話を聞いて、北東の『灼熱の熔岩洞』を目指そうぜ！' },
                { sp: 'gald', name: 'ガルド', text: '……イグニスとの因縁に決着をつける時が来たな。しっかり装備と回復を整えてから行くぞ！' }
            ];
        }
        return null;
    }

    window.DQ_MAPS_CH67 = { MAPS, getPartyTalkCh67 };
})();
