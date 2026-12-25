// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — 第2章＆第3章 マップ・イベント・仲間会話 (maps_ch23.js)
// 第2章：霧の樹海・霧の港町ポルト（宿/酒場/店/教会/漁師の家/床下）・水没の古神殿（3連鐘ギミック＆魔海将クラーケス）
//       ➔ 元騎士ガルド加入＆帆船入手！
// 第3章：熱砂の砂漠・熱砂のバザール・サハラ（宿/食堂/店/教会/孤児院）・盗賊王のピラミッド（砂嵐の魔人ザハーク）
//       ➔ お守りスリ大騒動＆義賊ピピン加入！
// ============================================================================
(function () {
    'use strict';

    function buildPierRescueDialog() {
        return [
            { sp: null, name: '桟橋の魔物たち', text: 'ギシャアァァ!! カチャカチャ!!' },
            { sp: 'gald', name: 'ガルド', text: 'おおっ、遅かったじゃねえかブレイバー、セレス!! まあ俺が1人でギリギリ食い止めてたところだ！' },
            { sp: 'braver', name: 'ブレイバー', text: '待たせたなガルドさん!! ガルドさんが速すぎたんだって!! 今すぐ加勢するぜ!!' },
            { sp: 'ceres', name: 'セレス', text: 'トムくんも船長さんも下がっていて！ 私たち3人で一気に片付けましょう!!' },
            { sp: 'gald', name: 'ガルド', text: 'よし来た!! 行くぞ野郎ども、海へ叩き返してやろうぜ!!' },
            { action: 'gald_rescue_battle', enemies: ['crab', 'eye'], afterWin: [
                { sp: null, name: '少年トム', text: 'やったぁぁ!! ガルドおじちゃん、お兄ちゃん、お姉ちゃん、すっごく強かったよ!!' },
                { sp: null, name: '船長バルト', text: '助かったぜガルド!! さすが元王国騎士団副長『鉄壁のガルド』だな!!' },
                { sp: 'gald', name: 'ガルド', text: 'フッ……やっぱりこの大剣を握って誰かを守る方が、酒場でくすぶってるよりずっと俺らしいやな！' },
                { sp: 'braver', name: 'ブレイバー', text: 'すげえ一撃だったぜガルドさん!! やっぱりあんたは本物の騎士だ!!' },
                { sp: 'gald', name: 'ガルド', text: 'ガハハッ！ 乗せ上手な勇者クンだぜ！ よーし、決めた！ 俺もあんたたちの旅に付き合ってやるよ！ まずは北の『水没の古神殿』でタコ野郎をシメに行くぞ!!' },
                { sp: 'ceres', name: 'セレス', text: 'わぁ、心強いわ！ よろしくお願いします、ガルドさん♪' },
                { sp: null, name: 'システム', text: '🎉 元王国騎士【ガルド】が正式に仲間になった!!' },
                { action: 'join_gald' }
            ] }
        ];
    }

    const MAPS = {
        // =====================================================================
        // 【第2章】1. 霧の樹海（始まりの草原 ⇄ 霧の港町ポルト ⇄ 水没の古神殿）
        // =====================================================================
        field_ch2: {
            id: 'field_ch2',
            name: '霧の樹海（東の街道）',
            bgm: 'field',
            encounter: 'field_ch2',
            encounterRate: 0.048, minEncounterSteps: 13,
            misty: true,
            grid: [
                '^^^^^^^^^^^^^^^#####~~~~~~~~~~~',
                '^^^^....###....####~~XXXX~~~~~~',
                '^^^...######....##~~XXDXX~~~~~~',
                '^^...##....##....#~~~:::~~~~~~~',
                '^...##..F...##.......,,,~~~~~~~',
                '^...#..,,,...##.....,,,,..#~~~~',
                '^...#..,,,....#....,,,,...##~~~',
                ',,,,,,,...,,,,....,,,,.....#~~~',
                '^...#.....,,,,,,,,,,,,,...WW~~~',
                '^...##.....##.....,,,,,...DW~~~',
                '^^...##....##.....,,,,,...WW~~~',
                '^^^...###..##.....,,,,....##~~~',
                '^^^^....######...,,,,....###~~~',
                '^^^^^......####.,P..#...####~~~',
                '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 0,  y: 7, to: 'field_ch1',        tx: 35, ty: 11, dir: 'left' },
                { x: 26, y: 9, to: 'porto_town',       tx: 1,  ty: 10, dir: 'right' },
                { x: 22, y: 2, to: 'sunken_temple_1f', tx: 13, ty: 17, dir: 'up' }
            ],
            // ★酒場に寄らず『水没の古神殿』の前まで来た場合、噂を聞きつけたガルドが追いかけて合流！
            onStep(s, px, py) {
                if (!s.flags.gald_joined && px === 22 && py === 3) {
                    const introGald = s.flags.gald_pier_event
                        ? 'おいおいブレイバー、セレス!! 桟橋の魔物も片付けて追いかけてきたぜ！ まさか俺を置いて『水没の古神殿』へ乗り込むつもりじゃねえだろうな？'
                        : 'おい待てブレイバー、セレス!! 港で噂を聞いて追いかけてきたぜ！ 元王国騎士の俺を差し置いて、2人だけで『水没の古神殿』へ突っ込むつもりか!?';
                    return [
                        { action: 'cutscene', steps: [
                            { type: 'face_player', dir: 'down' },
                            { type: 'player_emote', text: '❗', frames: 26, sfx: 'blip', wait: 10 },
                            { type: 'spawn_actor', id: 'gald_chase', sprite: 'gald', x: 19, y: 7, dir: 'right' },
                            { type: 'move', id: 'gald_chase', path: [[20, 7], [21, 7], [21, 6], [21, 5], [22, 5], [22, 4]], dash: true, speed: 0.30 },
                            { type: 'face_actor', id: 'gald_chase', dir: 'up' },
                            { type: 'emote', id: 'gald_chase', text: '💢', frames: 28, wait: 10 }
                        ] },
                        { sp: 'gald', name: 'ガルド', text: introGald },
                        { sp: 'braver', name: 'ブレイバー', text: 'うわっ、ガルドさん!? ここまで追いかけてきてくれたのか!!' },
                        { sp: 'gald', name: 'ガルド', text: 'ガハハッ！ 酒場でくすぶってたら船長に怒鳴られちまってな！ やっぱり大剣を握って誰かを守る方が俺らしいや……って、おい!! 神殿から魔物が飛び出してきたぞ!!' },
                        { sp: 'ceres', name: 'セレス', text: 'きゃっ、神殿の番人たちです!! ガルドさん、ブレイバー、3人で迎え撃ちましょう!!' },
                        { action: 'gald_rescue_battle', enemies: ['crab', 'eye'], afterWin: [
                            { sp: 'gald', name: 'ガルド', text: 'ガハハッ!! どうだ、この『鉄壁のガルド』の腕前はまだまだ現役だろ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'すげえ頼もしさだぜガルドさん!! 一緒に『水没の古神殿』の魔海将クラーケスをぶっ倒そうぜ!!' },
                            { sp: 'ceres', name: 'セレス', text: 'よろしくお願いします、ガルドさん♪' },
                            { sp: null, name: 'システム', text: '🎉 元王国騎士【ガルド】が正式に仲間になった!!' },
                            { action: 'join_gald' }
                        ] }
                    ];
                }
                return null;
            },
            signs: [
                { x: 17, y: 13, text: '【道標】西：王都アルカディア領 ／ 東：霧の港町ポルト ／ 北東の岬：水没の古神殿' }
            ],
            chests: [
                { id: 'f2_c1', x: 8,  y: 4, item: 'hi_herb',     msg: '樹海の茂みの宝箱から【上やくそう】を見つけた！' },
                { id: 'f2_c2', x: 16, y: 12, gold: 95,           msg: '霧に隠れた宝箱から【95G】を見つけた！' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_f2_traveler', name: '霧に迷った行商人', x: 11, y: 8, sprite: 'merchant', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '行商人', text: 'おおっ、魔王を倒した英雄ブレイバーさんたち!! ガルドさんもすっかり昔の輝きを取り戻したし、今はどの大陸へも安全に商売に行けるよ、ありがとう!!' }
                        ];
                        if (s.flags.ch2_boss_clear) return [
                            { sp: null, name: '行商人', text: 'おおっ、あんたらとガルドさんのおかげで港の濃霧が晴れて船が出せるようになったよ!! これで商売も大繁盛だ、感謝するぜ!!' }
                        ];
                        return [
                            { sp: null, name: '行商人', text: 'ううっ、この霧のせいで港町ポルトの船が全部止まっちまったんだ！ 酒場にいる大男『ガルド』さんがいれば、魔物なんか一発なのに……あのおっちゃん、最近ずっと飲んだくれてるんだよな。' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第2章】2. 霧の港町ポルト（31×21：桟橋・大帆船・宿屋・酒場・店・教会・漁師の家）
        // =====================================================================
        porto_town: {
            id: 'porto_town',
            name: '霧の港町ポルト',
            bgm: 'port',
            encounter: null,
            warpable: true,
            mistyUntilFlag: 'ch2_boss_clear',
            buildingLabels: [
                { x: 5.5,  y: 2.4,  text: '🌙 潮風の寝屋' },
                { x: 16.5, y: 2.4,  text: '🍖 酒場 錨と潮風' },
                { x: 5.5,  y: 12.4, text: '⚔ 港の武具・道具店' },
                { x: 16.5, y: 12.4, text: '⛪ 海辺の礼拝堂' },
                { x: 5.5,  y: 17.4, text: '🐟 老漁師の家' }
            ],
            grid: [
                '######################~~~~~~~~~',
                '##....................~~~~~~~~~',
                '##..RRRR......RRRR....~~~~~~~~~',
                '##..WWWW......WWWW....~~~~~~~~~',
                '##..WWWD......WWWD....~~~~~~~~~',
                '##...P.,,,,,,,,P.,....~~~~~~~~~',
                '##....,,,,,,,,,,,,....QQQQQQ~~~',
                '##....,,,,F..F,,,,....QQQQQZ~~~',
                '##....,,,,,,,,,,,,....QQQQQQ~~~',
                '##....,,,,,,,,,,,,....~~~~~~~~~',
                ',,,,,,,,,,,,,,,,,,....~~~~~~~~~',
                '##....,,,,,,,,,,,,....~~~~~~~~~',
                '##..RRRR......RRRR....~~~~~~~~~',
                '##..WWWW......WWWW....~~~~~~~~~',
                '##..WWWD......WWWD....~~~~~~~~~',
                '##...P.,,,,,,,,P.,....~~~~~~~~~',
                '##....,,,,,,,,,,,,....~~~~~~~~~',
                '##..RRRR..F..F....,...~~~~~~~~~',
                '##..WWWW..............~~~~~~~~~',
                '##..WWWD.,,,,,,,,,....~~~~~~~~~',
                '######################~~~~~~~~~'
            ],
            warps: [
                { x: 0,  y: 10, to: 'field_ch2',    tx: 25, ty: 9, dir: 'left' },
                { x: 7,  y: 4,  to: 'porto_inn',    tx: 6,  ty: 8, dir: 'up' },
                { x: 17, y: 4,  to: 'porto_eatery', tx: 6,  ty: 8, dir: 'up' },
                { x: 7,  y: 14, to: 'porto_shop',   tx: 6,  ty: 8, dir: 'up' },
                { x: 17, y: 14, to: 'porto_church', tx: 6,  ty: 8, dir: 'up' },
                { x: 7,  y: 19, to: 'porto_house',  tx: 5,  ty: 7, dir: 'up' }
            ],
            signs: [
                { x: 5,  y: 5,  text: '【看板】『潮風の寝屋（宿屋）』 — 潮騒を聴きながら快眠！ 1泊 30G' },
                { x: 15, y: 5,  text: '【看板】『港の酒場 錨と潮風』 — 濃厚ブイヤベース＆イカスミパエリア！' },
                { x: 5,  y: 15, text: '【看板】『港の船具・武具道具店』 — カットラス・珊瑚の祈杖など入荷！' },
                { x: 15, y: 15, text: '【看板】『海辺の礼拝堂』 — 航海の安全を祈る教会（セーブ・治療）' }
            ],
            pots: [
                { id: 'porto_b1', x: 20, y: 2,  kind: 'barrel', item: 'herb', msg: '波止場のタルから『やくそう』を見つけた！' },
                { id: 'porto_b2', x: 20, y: 17, kind: 'barrel', gold: 45,     msg: '積荷のタルの陰から 45G を見つけた！' }
            ],
            chests: [
                { id: 'porto_c1', x: 2, y: 1, medal: 1, msg: '町外れの草陰で【小さなメダル】を見つけた!!' }
            ],
            npcs: [
                {
                    id: 'npc_porto_captain', name: '大帆船の船長バルト', x: 25, y: 7, sprite: 'captain', dir: 'left', wander: false,
                    talk(s) {
                        if (s.flags.gald_pier_event && !s.flags.gald_joined) {
                            return buildPierRescueDialog();
                        }
                        if (!s.flags.ch2_boss_clear) {
                            return [
                                { sp: null, name: '船長バルト', text: 'くそっ、北の『水没の古神殿』に住みついた四天王『魔海将クラーケス』のせいで、海じゅう濃霧だらけだ！ これじゃ南の砂漠大陸へ船を出せねえ！' },
                                { sp: null, name: '船長バルト', text: '酒場で飲んだくれてる元王国騎士の『ガルド』が手伝ってくれりゃ心強いんだがな……あいつ、5年前の事件から剣を置いちまったんだ。' }
                            ];
                        }
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '船長バルト', text: 'ガハハハ!! 世界を救った英雄たちを乗せて海を駆けられるたぁ、船乗り冥利に尽きるぜ!! さあブレイバー、次はどの大陸へ出航するんだ？' },
                            { action: 'open_ship_menu', fromPort: 'porto' }
                        ];
                        return [
                            { sp: null, name: '船長バルト', text: 'ガハハハ!! 見事にクラーケスをぶっ倒して霧を晴らしてくれたな!! 約束通り、俺の大帆船『スターライト号』を自由に使ってくれ!!' },
                            { action: 'open_ship_menu', fromPort: 'porto' }
                        ];
                    }
                },
                // ★桟橋魔物襲撃イベント中の出現キャラ（ヤドカリガニ・目玉コウモリ・立ちはだかるガルド・少年トム！）
                {
                    id: 'npc_pier_monster1', name: '暴れるヤドカリガニ', x: 22, y: 7, sprite: 'mon_crab', wander: false,
                    showIfFlag: 'gald_pier_event', hideIfFlag: 'gald_joined',
                    talk(s) { return buildPierRescueDialog(); }
                },
                {
                    id: 'npc_pier_monster2', name: '襲いかかる目玉コウモリ', x: 23, y: 6, sprite: 'mon_eye', wander: false,
                    showIfFlag: 'gald_pier_event', hideIfFlag: 'gald_joined',
                    talk(s) { return buildPierRescueDialog(); }
                },
                {
                    id: 'npc_pier_gald', name: '元騎士ガルド', x: 24, y: 7, sprite: 'gald', dir: 'left', wander: false,
                    showIfFlag: 'gald_pier_event', hideIfFlag: 'gald_joined',
                    talk(s) { return buildPierRescueDialog(); }
                },
                {
                    id: 'npc_pier_tom', name: '港の少年トム', x: 24, y: 8, sprite: 'kid', dir: 'left', wander: false,
                    showIfFlag: 'gald_pier_event', hideIfFlag: 'gald_joined',
                    talk(s) { return buildPierRescueDialog(); }
                },
                {
                    id: 'npc_porto_sailor1', name: '陽気な船乗り', x: 12, y: 8, sprite: 'sailor', wander: true, wanderR: 3,
                    talk(s) {
                        if (s.flags.gald_pier_event && !s.flags.gald_joined) return [
                            { sp: null, name: '船乗り', text: 'うわぁ大変だ!! 東の桟橋に魔物が上がってきやがった!! ガルドが猛スピードで突っ込んでいったぞ、あんたらも急いで加勢してくれ!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '船乗り', text: 'おおおおっ、魔王を倒した英雄ブレイバー!! おかげで七つの海はすっかり平和だぜ！ カモメとの睨めっこもやっと初勝利したしな!!' }
                        ];
                        if (s.flags.ch2_boss_clear) return [
                            { sp: null, name: '船乗り', text: 'うおお、霧が晴れて海がキラキラだ!! 桟橋の船長に話しかければ、南の『熱砂の砂漠・サハラ』へ出航できるぜ!!' }
                        ];
                        return [
                            { sp: null, name: '船乗り', text: 'あんた、王都から来た冒険者か？ 霧のせいで仕事がなくて暇だから、さっきからカモメと睨めっこしてるんだ。3連敗中だぜ！' }
                        ];
                    }
                },
                {
                    id: 'npc_porto_kid', name: '港の少年トム', x: 14, y: 10, sprite: 'kid', wander: true, wanderR: 3,
                    visible: (s) => !s.flags.gald_pier_event || !!s.flags.gald_joined,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '少年トム', text: 'うわぁぁ、魔王を倒したブレイバーお兄ちゃんとガルドおじちゃんだ!! ぼく、絶対に騎士団に入って世界を守るんだ!!' },
                            { sp: 'gald', name: 'ガルド', text: 'ガハハッ！ いい根性だボウズ！ 大きくなったら俺が直々に稽古をつけてやるぜ!!' }
                        ];
                        if (s.flags.gald_joined) return [
                            { sp: null, name: '少年トム', text: 'ガルドのおじちゃん、やっぱりすっごくカッコよかった!! ぼくも大きくなったら騎士団に入るんだ!!' },
                            { sp: 'gald', name: 'ガルド', text: 'ガハハッ！ だったらまずはダジャレの腕から磨けよな、ボウズ！' }
                        ];
                        return [
                            { sp: null, name: '少年トム', text: 'ねえねえ！ 酒場にいるガルドおじちゃんね、いつも「さむいダジャレ」ばっかり言うけど、ほんとはすごく優しいんだよ！' }
                        ];
                    }
                },
                {
                    id: 'npc_porto_woman', name: '港町の奥さん', x: 10, y: 16, sprite: 'woman', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.gald_pier_event && !s.flags.gald_joined) return [
                            { sp: null, name: '港町の奥さん', text: 'きゃあっ、東の桟橋に魔物が出たの!? ガルドさんが凄い勢いで走っていったわ、お願い助けてあげて!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '港町の奥さん', text: 'あらブレイバーさんたち!! 世界を救ってくださってありがとう!! ポルトの市場も毎日大賑わいなのよ♪' }
                        ];
                        if (s.flags.ch2_boss_clear) return [
                            { sp: null, name: '港町の奥さん', text: '霧が晴れて洗濯物がよく乾くようになったわ！ 水没神殿の魔物を退治してくれてありがとうね♪' }
                        ];
                        return [
                            { sp: null, name: '港町の奥さん', text: '南の端に住んでる老漁師さん、昔『水没の古神殿』の扉の歌を知ってるって自慢してたわよ。酔っ払うといつも歌い出すの。' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第2章】3. 港町ポルト 宿屋『潮風の寝屋』＆隠し床下
        // =====================================================================
        porto_inn: {
            id: 'porto_inn',
            name: '宿屋『潮風の寝屋』',
            bgm: 'port',
            encounter: null,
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
                { x: 6, y: 9, to: 'porto_town', tx: 7, ty: 5, dir: 'down' }
            ],
            furniture: [
                { x: 4,  y: 2, kind: 'dresser', item: 'antidote', id: 'pinn_dr1', msg: '客室のタンスから『どくけしそう』を見つけた！' },
                { x: 10, y: 2, kind: 'bookshelf', msg: '【航海日誌】『南の砂漠大陸サハラには、悪徳領主から民を守る若き義賊がいるという……』' },
                { x: 2,  y: 1, kind: 'bed', msg: '波の音が心地よく聞こえるハンモック風のベッドだ。' }
            ],
            pots: [
                {
                    id: 'pinn_secret_pot', x: 11, y: 3, kind: 'push_pot', pushDir: 'left',
                    revealWarp: { x: 11, y: 3, to: 'porto_inn_cellar', tx: 4, ty: 4, dir: 'up' },
                    msg: 'グググッ！ ツボを横に押すと、なんと床下への【隠し階段】が現れた!!'
                }
            ],
            npcs: [
                {
                    id: 'npc_pinn_keep', name: '潮風宿の女将', x: 4, y: 5, sprite: 'innkeeper', wander: false,
                    service: { type: 'inn', price: 30, greeting: 'いらっしゃい『潮風の寝屋』へ！ ひと晩【30G】で旅の疲れも潮風と一緒に吹き飛びますよ♪' }
                }
            ],
            chests: []
        },

        porto_inn_cellar: {
            id: 'porto_inn_cellar',
            name: '潮風の寝屋・密輸(?)倉庫',
            bgm: 'dungeon',
            encounter: null,
            grid: [
                'XXXXXXXXX',
                'X:::::::X',
                'X:::::::X',
                'X:::::::X',
                'X:::::::X',
                'XXXXUXXXX'
            ],
            warps: [
                { x: 4, y: 5, to: 'porto_inn', tx: 11, ty: 2, dir: 'up' }
            ],
            chests: [
                { id: 'pinnc_1', x: 2, y: 2, medal: 1, msg: '倉庫の宝箱から【小さなメダル】を発見した!!' },
                { id: 'pinnc_2', x: 6, y: 2, item: 'magic_water', msg: '宝箱から【まほうのせいすい】を手に入れた！' }
            ],
            pots: [
                { id: 'pinnc_p1', x: 4, y: 2, kind: 'barrel', gold: 90, msg: '船長が隠していた酒代 90G を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 【第2章】4. 港の酒場・食事処『錨と潮風』（★元騎士ガルド加入イベント!!）
        // =====================================================================
        porto_eatery: {
            id: 'porto_eatery',
            name: '港の酒場『錨と潮風』',
            bgm: 'port',
            encounter: null,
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
                { x: 6, y: 9, to: 'porto_town', tx: 17, ty: 5, dir: 'down' }
            ],
            furniture: [
                { x: 2, y: 1, kind: 'fireplace', msg: '大鍋で魚介のブイヤベースがぐつぐつ煮込まれている！ 最高にいい匂いだ！' }
            ],
            pots: [
                { id: 'peat_b1', x: 1, y: 2, kind: 'barrel', item: 'hi_herb', msg: '酒樽のそばで『上やくそう』を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_porto_chef', name: '酒場のマスター', x: 8, y: 1, sprite: 'chef', wander: false,
                    service: { type: 'eatery', menuId: 'porto', greeting: 'ようこそ『錨と潮風』へ！ とれたて海鮮とガルドお気に入りのステーキ、食っていきな！' }
                },
                {
                    id: 'npc_gald_join', name: '元騎士ガルド', x: 4, y: 5, sprite: 'gald', wander: false,
                    visible: (s) => !s.flags.gald_pier_event && !s.flags.gald_joined,
                    talk(s) {
                        return [
                            { sp: 'gald', name: 'ガルド', text: 'ふぁ〜あ……なんだ坊主、俺に用か？ 港の霧が濃くて「キリ」がないってな！ ガハハハ!!' },
                            { sp: 'ceres', name: 'セレス', text: '……あっ、今一瞬だけ気温が下がった気がしますわ……' },
                            { sp: 'braver', name: 'ブレイバー', text: 'あんたが元王国騎士団副長『鉄壁のガルド』さんだな！ 俺たちと一緒に『水没の古神殿』の魔海将クラーケスを倒してくれないか！' },
                            { sp: 'gald', name: 'ガルド', text: '……チッ、昔の肩書きで呼ぶなよ。俺は5年前に部下を守れなかった落ちこぼれだ。騎士の剣なんかもうとっくに……' },
                            // ★カットシーン①：酒場の扉がバンッと開き、少年トムが実際に駆け込んでくる!!
                            { action: 'cutscene', steps: [
                                { type: 'spawn_actor', id: 'cs_tom', sprite: 'kid', x: 6, y: 9, dir: 'up', sfx: 'door' },
                                { type: 'move', id: 'cs_tom', path: [[6, 8], [6, 7], [6, 6]], speed: 0.22 },
                                { type: 'face_actor', id: 'cs_tom', dir: 'left' },
                                { type: 'face_actor', id: 'npc_gald_join', dir: 'right' },
                                { type: 'emote', id: 'cs_tom', text: '❗', frames: 30, wait: 18, sfx: 'blip' }
                            ] },
                            { sp: null, name: '少年トム', text: 'はぁっ、はぁっ……たいへんだぁぁ!! 東の桟橋に巨大な魔物が上がってきて、船長さんやみんなが襲われてるよぉ!! 助けてガルドおじちゃん!!' },
                            { sp: 'gald', name: 'ガルド', text: '……ッ!! ちっ、しょうがねえな!! 坊主、嬢ちゃん、遅れて来い!! 俺が先に桟橋で食い止める!!' },
                            // ★カットシーン②：ガルドが凄まじいスピード（残像付き猛ダッシュ!!）で先に飛び出し、トムが慌てて追いかける!!
                            { action: 'cutscene', steps: [
                                { type: 'emote', id: 'npc_gald_join', text: '💢', frames: 20, wait: 12 },
                                { type: 'move', id: 'npc_gald_join', path: [[5, 5], [6, 5], [6, 6], [6, 7], [6, 8], [6, 9]], dash: true, speed: 0.42 },
                                { type: 'remove_actor', id: 'npc_gald_join', sfx: 'door' },
                                { type: 'wait', frames: 12 },
                                { type: 'face_actor', id: 'cs_tom', dir: 'down' },
                                { type: 'emote', id: 'cs_tom', text: '💦', frames: 24, wait: 14 }
                            ] },
                            { sp: null, name: '少年トム', text: 'うわっ、はやっ!! 待ってよガルドおじちゃん!! お兄ちゃんたちも早く東の桟橋へ来てー!!' },
                            { action: 'cutscene', steps: [
                                { type: 'move', id: 'cs_tom', path: [[6, 7], [6, 8], [6, 9]], speed: 0.24 },
                                { type: 'remove_actor', id: 'cs_tom', sfx: 'door' },
                                { type: 'wait', frames: 10 }
                            ] },
                            { sp: 'braver', name: 'ブレイバー', text: 'うわっ、ガルドさんめちゃくちゃ速ぇ!! 置いてかれたぞ!! 俺たちも急いで港の東の桟橋へ追いかけようぜ、セレス!!' },
                            { sp: 'ceres', name: 'セレス', text: 'ええ、急ぎましょう!! 酒場を出て東（右）の桟橋へ行くわよ!!' },
                            { action: 'start_gald_pier_chase' }
                        ];
                    }
                },
                {
                    id: 'npc_porto_sailor_bar', name: 'ベテラン船乗り', x: 10, y: 5, sprite: 'sailor', wander: true, wanderR: 1,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: 'ベテラン船乗り', text: 'ガハハッ！ 魔王まで倒して帰ってくるとは、酒の肴に最高の武勇伝だぜ！ 今日はとことん飲んでいきな!!' }
                        ];
                        if (s.flags.ch2_boss_clear) return [
                            { sp: null, name: 'ベテラン船乗り', text: '水没神殿のクラーケスをぶっ倒してくれたそうだな！ おかげで港の連中もみんな活気が戻ったぜ！' }
                        ];
                        return [
                            { sp: null, name: 'ベテラン船乗り', text: '水没神殿の魔物は水に棲むヤツばかりだ。雷の呪文（デイン系）がバチバチに効くから覚えておきな！' }
                        ];
                    }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 【第2章】5. 港町ポルト 武器防具・道具店 / 教会 / 老漁師の家
        // =====================================================================
        porto_shop: {
            id: 'porto_shop',
            name: '港の武具・道具店',
            bgm: 'port',
            encounter: null,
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
                { x: 6, y: 9, to: 'porto_town', tx: 7, ty: 15, dir: 'down' }
            ],
            pots: [
                { id: 'pshop_p1', x: 11, y: 7, kind: 'pot', gold: 30, msg: 'ツボの中から 30G を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_pshop_eq', name: '港の武器防具屋', x: 3, y: 2, sprite: 'merchant', wander: false,
                    service: {
                        type: 'shop', title: '⚔️ ポルト武具店',
                        greeting: '海賊も愛用するキレ味抜群の武具だよ！ ガルド用の鉄装備もあるぜ！',
                        items: ['w_cutlass', 'w_coral_rod', 'w_iron_broad', 'a_sailor_coat', 'a_chain', 's_iron']
                    }
                },
                {
                    id: 'npc_pshop_it', name: '港の道具屋', x: 9, y: 2, sprite: 'woman', wander: false,
                    service: {
                        type: 'shop', title: '🧪 ポルト道具店',
                        greeting: '水没神殿へ行くなら上やくそうとせいすいがおすすめよ♪',
                        items: ['herb', 'hi_herb', 'antidote', 'magic_water', 'chimera_wing', 'ygg_leaf']
                    }
                },
                {
                    id: 'npc_pmedal', name: 'メダル収集家', x: 10, y: 7, sprite: 'king', wander: false,
                    service: { type: 'medal', greeting: 'ホッホッホ！ 港町でも小さなメダルを集めておるぞ！' }
                }
            ],
            chests: []
        },

        porto_church: {
            id: 'porto_church',
            name: '海辺の礼拝堂',
            bgm: 'port',
            encounter: null,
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
                { x: 6, y: 9, to: 'porto_town', tx: 17, ty: 15, dir: 'down' }
            ],
            furniture: [
                { x: 3, y: 7, kind: 'bookshelf', msg: '【騎士団の記録】『5年前の戦いで、副長ガルドは若き騎士の遺言に従い、生き残った妹を守るため退却を選んだ……』' }
            ],
            npcs: [
                {
                    id: 'npc_pchurch_pr', name: '海辺の神父様', x: 6, y: 2, sprite: 'priest', wander: false,
                    service: { type: 'church', greeting: '海の彼方まで星々の導きがあらんことを。冒険の記録や治療を行いますか？' }
                }
            ],
            chests: [], pots: []
        },

        porto_house: {
            id: 'porto_house',
            name: '老漁師の家',
            bgm: 'port',
            encounter: null,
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
                { x: 5, y: 8, to: 'porto_town', tx: 7, ty: 19, dir: 'down' }
            ],
            furniture: [
                { x: 8, y: 1, kind: 'dresser', item: 'magic_water', id: 'phouse_dr', msg: 'タンスの中から【まほうのせいすい】を見つけた！' },
                { x: 7, y: 3, kind: 'bookshelf', msg: '【ポルト古謡『海神の三鐘』】「♪蒼き海より生まれ（青）、黄金の陽を浴び（金）、白き波へ還る（白）——三つの鐘が響くとき、古神殿の水門は開かれん♪」' }
            ],
            npcs: [
                {
                    id: 'npc_old_fisher', name: '老漁師ゲンゾウ', x: 4, y: 4, sprite: 'elder', wander: true, wanderR: 2,
                    talk(s) {
                        if (!s.flags.learned_bell_song) {
                            s.flags.learned_bell_song = true;
                            window.DQ_ENGINE.addMemo('bell_song', '【古神殿の唄】水没の古神殿の鐘は『青（左）➔ 金（右）➔ 白（中央）』の順で鳴らすと水門が開く！');
                        }
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '老漁師ゲンゾウ', text: 'おおっ、世界を救った勇者ブレイバーじゃないか!! 霧も闇も晴れて、海も湖も最高の釣り日和じゃよ！ 今度また星見の湖で釣り勝負しようのう、ガハハ！' }
                        ];
                        if (s.flags.ch2_boss_clear) return [
                            { sp: null, name: '老漁師ゲンゾウ', text: '見事に古い漁師唄で水門を開け、クラーケスを退治してくれたか！ ありがとうよ、これでワシもまた漁に出られるわい！' }
                        ];
                        return [
                            { sp: null, name: '老漁師ゲンゾウ', text: 'おおっ、水没の古神殿へ行くのかい！ あそこの水門を開くには、3つの鐘を古い漁師唄の順番で鳴らすんじゃ！' },
                            { sp: null, name: '老漁師ゲンゾウ', text: '「♪蒼き海（左の青）➔ 黄金の陽（右の金）➔ 白き波（中央の白）♪」じゃよ！ しっかり覚えときな！' }
                        ];
                    }
                }
            ],
            chests: [], pots: []
        },

        // =====================================================================
        // 【第2章】6. 水没の古神殿 1F（★3連鐘水門ギミック＆隠しツボ部屋！）
        // =====================================================================
        sunken_temple_1f: {
            id: 'sunken_temple_1f',
            name: '水没の古神殿 1F',
            bgm: 'temple',
            encounter: 'temple_1f',
            encounterRate: 0.056, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::X:::::::::::::X:::::X',
                'X:::::X::::::S::::::X:::::X',
                'X:::::X:::::::::::::X:::::X',
                'XXX~~XXXXXXXXGXXXXXXXX~~XXX',
                'XXX~~XX:::::::::::::XX~~XXX',
                'X:::::::N::::N::::N:::::::X',
                'X::X:::::::::P:::::::::X::X',
                'X::X::XXXXX:::::XXXXX::X::X',
                'XXXXXXXXXXX~~~~~XXXXXXXXXXX',
                'X:::::::::X~~~~~X:::::::::X',
                'X::XXXXX::X:::::X::XXXXX::X',
                'X::X:::X:::::::::::X:::X::X',
                'X::X::::::XX:o:XX::::::X::X',
                'X::XXXXX::X:::::X::XXXXX::X',
                'X:::::::::X:::::X:::::::::X',
                'X::XXXXXXX:::::::XXXXXXX::X',
                'X:::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXUXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 13, y: 18, to: 'field_ch2',        tx: 22, ty: 3,  dir: 'down' },
                { x: 13, y: 2,  to: 'sunken_temple_b2', tx: 12, ty: 15, dir: 'up' }
            ],
            onEnter(s) {
                if (!s.flags.gald_joined) {
                    return [
                        { sp: 'gald', name: 'ガルド', text: 'おいおいブレイバー、セレス!! 俺を置いて神殿の中まで入っちまうとは水くさいじゃねえか!!' },
                        { sp: 'gald', name: 'ガルド', text: 'ガハハッ、ここから先は元王国騎士『鉄壁のガルド』に背中を任せな！ 行くぞ!!' },
                        { sp: null, name: 'システム', text: '🎉 元王国騎士【ガルド】が正式に仲間になった!!' },
                        { action: 'join_gald' }
                    ];
                }
                return null;
            },
            doors: [
                {
                    id: 'temple_water_gate', x: 13, y: 4,
                    reqFlag: 'temple_bells_solved',
                    lockedMsg: '巨大な水門が堅く閉ざされている……手前の3つの共鳴の鐘（左・中央・右）を正しい順番で鳴らせば開きそうだ！',
                    openMsg: 'すでに水門は開かれている！'
                }
            ],
            levers: [
                {
                    id: 'st1_lever_west', x: 4, y: 13, name: '西の水門レバー',
                    drainTiles: [
                        { x: 12, y: 9, tile: ':' }, { x: 13, y: 9, tile: ':' }, { x: 14, y: 9, tile: ':' },
                        { x: 12, y: 10, tile: ':' }, { x: 13, y: 10, tile: ':' }, { x: 14, y: 10, tile: ':' }
                    ],
                    msg: 'ガチャン!! 西の水門レバーを引き倒した！ ゴゴゴッ……中央の水路から水が引き、北の『三鐘の間』へ渡れるようになった!!'
                },
                {
                    id: 'st1_lever_east', x: 22, y: 13, name: '東の排水レバー',
                    drainTiles: [
                        { x: 3, y: 4, tile: ':' }, { x: 4, y: 4, tile: ':' }, { x: 3, y: 5, tile: ':' }, { x: 4, y: 5, tile: ':' },
                        { x: 22, y: 4, tile: ':' }, { x: 23, y: 4, tile: ':' }, { x: 22, y: 5, tile: ':' }, { x: 23, y: 5, tile: ':' }
                    ],
                    msg: 'ガチャン!! 東の排水レバーを引き倒した！ 北西・北東の水没宝物庫の水が完全に引き、中へ入れるようになった!!'
                }
            ],
            bells: [
                { id: 'blue',  x: 8,  y: 6, name: '蒼き海の鐘（青）', stepIdx: 0 },
                { id: 'white', x: 13, y: 6, name: '白き波の鐘（白）', stepIdx: 2 },
                { id: 'gold',  x: 18, y: 6, name: '黄金の陽の鐘（金）', stepIdx: 1 }
            ],
            signs: [
                {
                    x: 13, y: 7, title: '海神の石碑',
                    text: '『蒼き海（左）➔ 黄金の陽（右）➔ 白き波（中央）——三つの鐘が順に響くとき、深淵への水門は開かれん。また、南の東西にある水門レバーは神殿の水位を操る』'
                }
            ],
            chests: [
                { id: 'st1_c1',    x: 2,  y: 1,  item: 'hi_herb',       msg: '北西宝物庫から【上やくそう】を手に入れた！' },
                { id: 'st1_c_ygg', x: 4,  y: 1,  item: 'ygg_leaf',      msg: '北西宝物庫から秘宝【せかいじゅの葉】を手に入れた!!' },
                { id: 'st1_c2',    x: 24, y: 1,  item: 'acc_mist_ring', msg: 'おおっ！ 北東宝物庫から【霧除けのリング（守備+6・魔力+7）】を手に入れた!!' },
                { id: 'st1_c3',    x: 22, y: 1,  medal: 1,              msg: '北東宝物庫で【小さなメダル】を発見した!!' },
                { id: 'st1_c4',    x: 1,  y: 10, gold: 140,             msg: '西の行き止まりの宝箱から【140G】を見つけた！' }
            ],
            pots: [
                { id: 'st1_p1', x: 25, y: 15, kind: 'pot', item: 'magic_water', msg: '珊瑚のツボから【まほうのせいすい】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 【第2章】7. 水没の古神殿 B2F・深淵の間（25×17拡張版：深淵水門＋ボス『魔海将クラーケス』！）
        // =====================================================================
        sunken_temple_b2: {
            id: 'sunken_temple_b2',
            name: '水没の古神殿 B2F・深淵の間',
            bgm: 'temple',
            encounter: 'temple_b2',
            encounterRate: 0.058, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X~~~~::::::AAA::::::~~~~X',
                'X~~~~:::::::::::::::~~~~X',
                'X::::::X:::::::::X::::::X',
                'X::~~::X::~~Q~~::XX~~~XXX',
                'X::~~:::::~~Q~~:::X~~~::X',
                'X:::::XXXX::Q::XXXX~~~::X',
                'X::X:::::::::::::::~~~::X',
                'X::X::XXXXX:::XXXXX~~~::X',
                'X::X::X:::::::::::X~~~::X',
                'X:::::X:::XX:XX:::X~~~XXX',
                'X:X:::X:::::o:::::X:::X:X',
                'X:X::XXXX:::::::XXXX::X:X',
                'X::::::::::XXX::::::::::X',
                'X::::XXXX:::::::XXXX::::X',
                'X:::::::::::::::::::::::X',
                'XXXXXXXXXXXXUXXXXXXXXXXXX'
            ],
            warps: [
                { x: 12, y: 16, to: 'sunken_temple_1f', tx: 13, ty: 3, dir: 'down' }
            ],
            levers: [
                {
                    id: 'st2_lever_island', x: 3, y: 11, name: '深淵の水門レバー',
                    drainTiles: [
                        { x: 19, y: 7, tile: 'Q' }, { x: 20, y: 7, tile: 'Q' }, { x: 21, y: 7, tile: 'Q' }
                    ],
                    msg: 'ガチャン!! 深淵のレバーを引いた！ 東の深淵水路から石橋がせり上がり、宝物島へ渡れるようになった!!'
                }
            ],
            chests: [
                { id: 'st2_c1',    x: 22, y: 5, item: 'ygg_leaf', msg: '宝物島から秘宝【せかいじゅの葉】を手に入れた!!' },
                { id: 'st2_c2',    x: 23, y: 9, gold: 240,        msg: '宝物島の宝箱から【240G】を手に入れた！' },
                { id: 'st2_c_med', x: 22, y: 9, medal: 1,         msg: '宝物島の宝箱から【小さなメダル】を発見した!!' },
                { id: 'st2_c_w',   x: 1,  y: 6, item: 'hi_herb',  msg: '西の宝箱から【上やくそう】を手に入れた！' }
            ],
            pots: [
                { id: 'st2_p1', x: 1, y: 15, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_boss_krakes', name: '魔海将クラーケス', x: 12, y: 3, sprite: 'boss_krakes', wander: false,
                    hideIfFlag: 'ch2_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '魔海将クラーケス', text: 'グォォォ……魔王軍四天王のひとり『魔海将クラーケス』様の神殿に踏み込むとは愚かな人間どもめ!!' },
                            { sp: 'gald', name: 'ガルド', text: 'へっ、いい出汁が出そうなデカいタコだな！ 港町の霧、今すぐ晴らしてもらうぜ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: '行くぞみんな!! 四天王だろうがぶっ倒して【蒼海の聖印】を手に入れる!!' },
                            { action: 'boss_battle', enemyId: 'boss_krakes', onWinFlag: 'ch2_boss_clear', afterWin: [
                                { sp: null, name: '魔海将クラーケス', text: 'グワァァァ……こ、この俺が……小僧どもに……!!（ドォォン!!）' },
                                { sp: null, name: 'システム', text: '🌊 伝説の鍵【蒼海の聖印】を手に入れた!! 港町ポルトを覆っていた濃い霧が晴れ渡った!!' },
                                { sp: 'ceres', name: 'セレス', text: 'やったわ!! これで港の船も出せるようになるわね♪' },
                                { sp: 'gald', name: 'ガルド', text: 'ガハハッ!! よーし、ポルトの桟橋に戻って船長に南の砂漠大陸『サハラ』へ船を出してもらおうぜ!!' },
                                { action: 'complete_ch2' }
                            ] }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第3章】8. 熱砂の砂漠（帆船桟橋 ⇄ バザール・サハラ ⇄ 盗賊王のピラミッド）
        // =====================================================================
        field_ch3: {
            id: 'field_ch3',
            name: '熱砂の砂漠（サハラ大陸）',
            bgm: 'desert',
            encounter: 'field_ch3',
            encounterRate: 0.048, minEncounterSteps: 13,
            grid: [
                '^^^^^^^^^^^^^^^^^^^^^~~~~~~~~~~',
                '^^^...^....#..~..#...~~~~~~~~~~',
                '^^....^...##.~~~.##..QQQQQ~~~~~',
                '^..XX.....#...~...#..QQQQZ~~~~~',
                '^.XXDX...............QQQQQ~~~~~',
                '^..,,,........^......,,,~~~~~~~',
                '^..,,,,..^...^^^....,,,,..^~~~~',
                '^...,,,,.....WWWW..,,,,...#~~~~',
                '^....,,,,,,..WDW..,,,,....#~~~~',
                '^.....,,,,,..,,,,.,,,....~~#~~~',
                '^^....^...,,,,,,,,,,.....~~~#~~',
                '^^...^^^....,,,,,..#....~~~~~~~',
                '^^^.........,,,P..###..~~~~~~~~',
                '^^^^....^....,,....##..~~~~~~~~',
                '^^^^^^^^^^^^^,,^^^^^^^^^^^^^^^^'
            ],
            warps: [
                { x: 14, y: 8,  to: 'sahara_town',     tx: 15, ty: 19, dir: 'up' },
                { x: 4,  y: 4,  to: 'pyramid_1f',      tx: 13, ty: 17, dir: 'up' },
                { x: 13, y: 14, to: 'field_ch3_south', tx: 14, ty: 1,  dir: 'down' },
                { x: 14, y: 14, to: 'field_ch3_south', tx: 15, ty: 1,  dir: 'down' }
            ],
            // ★孤児院に寄らず『盗賊王のピラミッド』の前まで来た場合、ピピンが魔物に追われながら駆けつけて合流！
            onStep(s, px, py) {
                if (!s.flags.pippin_joined && px === 4 && py === 5) {
                    const hadChase = !!s.flags.pippin_chase_start;
                    const firstLine = hadChase
                        ? 'うわわっ、待ってくれ勇者の兄ちゃんたち!! さっきバザールでスっちまったお守りと財布、返しに来たんだ――って後ろから領主の魔物が追っかけてきたぁ!!'
                        : 'うわわっ、そこの強そうな兄ちゃんたち助けてくれ!! 孤児院のチビたちの薬代を悪徳領主から取り返そうとしたら、ピラミッドの魔物までけしかけられたんだ!!';
                    const secondLine = hadChase
                        ? '悪ぃな！ 孤児院のチビたちの薬代を悪徳領主から分捕るつもりで間違えちまったんだ！ ほら、一文も手をつけてないから全部返すぜ!!'
                        : '俺はサハラの義賊少年『ピピン』だ！ ……くそっ、追っ手がすぐ後ろまで来た!! 借りっぱなしは性分じゃねえ、一緒に戦わせてくれ!!';
                    return [
                        { action: 'cutscene', steps: [
                            { type: 'face_player', dir: 'down' },
                            { type: 'player_emote', text: '❗', frames: 26, sfx: 'blip', wait: 8 },
                            { type: 'spawn_actor', id: 'pip_chase', sprite: 'pippin', x: 9, y: 9, dir: 'left' },
                            { type: 'emote', id: 'pip_chase', text: '💦', frames: 34 },
                            { type: 'move', id: 'pip_chase', path: [[8, 9], [7, 9], [6, 9], [6, 8], [5, 8], [5, 7], [4, 7], [4, 6]], dash: true, speed: 0.34 },
                            { type: 'face_actor', id: 'pip_chase', dir: 'up' },
                            { type: 'spawn_actor', id: 'pip_m1', sprite: 'mon_scorpion', x: 5, y: 7, dir: 'up', sfx: 'encounter' },
                            { type: 'spawn_actor', id: 'pip_m2', sprite: 'mon_mummy',    x: 3, y: 7, dir: 'up' },
                            { type: 'shake', frames: 10, mag: 5, wait: 10 }
                        ] },
                        { sp: 'pippin', name: 'ピピン', text: firstLine },
                        { sp: 'pippin', name: 'ピピン', text: secondLine },
                        { sp: 'ceres', name: 'セレス', text: 'まあ、孤児院の子供たちのために……！ ブレイバー、ガルドさん、この子を助けましょう!!' },
                        { sp: 'braver', name: 'ブレイバー', text: 'おうっ!! 悪徳領主の手先も魔物も、まとめてぶっ飛ばしてやるぜ!!' },
                        { action: 'pippin_defense_battle', enemies: ['scorpion', 'mummy'], afterWin: [
                            { sp: 'pippin', name: 'ピピン', text: 'へへっ、俺たちの圧勝だな!! ……なあブレイバー、このピラミッドの奥に町を苦しめてる黒幕『砂嵐の魔人ザハーク』がいるんだ！' },
                            { sp: 'pippin', name: 'ピピン', text: 'お詫びと恩返しだ！ 俺もあんたらのパーティに入れてくれよ！ 罠解除も『ぬすむ』も、大怪盗ピピン様にお任せだぜ!!' },
                            { sp: 'braver', name: 'ブレイバー', text: 'よしっ、頼りにしてるぜピピン!! 4人揃ってピラミッドへ突入だ!!' },
                            { sp: null, name: 'システム', text: '🎉 義賊の少年【ピピン】が仲間になった!!' },
                            { action: 'join_pippin' }
                        ] }
                    ];
                }
                return null;
            },
            signs: [
                { x: 15, y: 12, text: '【道標】中央：熱砂のバザール・サハラ ／ 北東の桟橋：ポルト行き帆船 ／ 北西の砂丘：盗賊王のピラミッド ／ 南の道：熱砂の大砂丘（奥地に危険遺跡あり！）' }
            ],
            chests: [
                { id: 'f3_c1', x: 15, y: 1,  item: 'hi_herb',     msg: 'オアシスの木陰で【上やくそう】を見つけた！' },
                { id: 'f3_c2', x: 9,  y: 12, gold: 140,           msg: '砂に埋もれた宝箱から【140G】を見つけた！' }
            ],
            pots: [],
            npcs: [
                {
                    id: 'npc_sahara_captain', name: '船長バルト', x: 24, y: 3, sprite: 'captain', wander: false,
                    talk(s) {
                        return [
                            { sp: null, name: '船長バルト', text: s.flags.vargos_defeated ? 'ガハハ、世界を救った英雄たちのお出ましだ!! サハラの次はどの大陸へ出航するんだ？' : 'おうブレイバー！ ポルト港へ戻るか、それとも他の航路へ出航するか？' },
                            { action: 'open_ship_menu', fromPort: 'sahara' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第3章】9. 熱砂のバザール・サハラ（31×21：オアシス広場・宿・食堂・店・教会・孤児院！）
        // =====================================================================
        sahara_town: {
            id: 'sahara_town',
            name: '熱砂のバザール・サハラ',
            bgm: 'desert',
            encounter: null,
            warpable: true,
            buildingLabels: [
                { x: 5.5,  y: 2.4,  text: '🌙 オアシスの宿' },
                { x: 25.5, y: 2.4,  text: '🍖 食堂 砂の薔薇' },
                { x: 5.5,  y: 11.4, text: '⚔ バザール武具店' },
                { x: 25.5, y: 11.4, text: '⛪ 星祈堂' },
                { x: 25.5, y: 16.4, text: '💛 砂漠の孤児院' }
            ],
            grid: [
                '###############################',
                '##...........................##',
                '##..RRRR...............RRRR..##',
                '##..WWWW....#..~~~..#..WWWW..##',
                '##..WWWD....#.~~~~~.#..DWWW..##',
                '##...P.,,,,,,,~~~~~,,,,,,P...##',
                '##....,,,,,,,,.~~~.,,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,,..#,,,#..,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##..RRRR.,,,,,,,,,,,,,.RRRR..##',
                '##..WWWW.,,,,,,,,,,,,,.WWWW..##',
                '##..WWWD.,,,,,,,,,,,,,.DWWW..##',
                '##...P.,,,,,,,,,,,,,,,,,.P...##',
                '##....,,,,,,,,,,,,,,,,,,,....##',
                '##....,,,,,,..#...#....RRRR..##',
                '##....,,,,,,...........WWWW..##',
                '##....,,,,,,...........DWWW..##',
                '##....,,,,,,,,,,,,,,,...P....##',
                '##############,,,##############'
            ],
            warps: [
                { x: 15, y: 20, to: 'field_ch3',        tx: 14, ty: 9, dir: 'down' },
                { x: 16, y: 20, to: 'field_ch3',        tx: 14, ty: 9, dir: 'down' },
                { x: 7,  y: 4,  to: 'sahara_inn',       tx: 6,  ty: 8, dir: 'up' },
                { x: 23, y: 4,  to: 'sahara_eatery',    tx: 6,  ty: 8, dir: 'up' },
                { x: 7,  y: 13, to: 'sahara_shop',      tx: 6,  ty: 8, dir: 'up' },
                { x: 23, y: 13, to: 'sahara_church',    tx: 6,  ty: 8, dir: 'up' },
                { x: 23, y: 18, to: 'sahara_orphanage', tx: 5,  ty: 7, dir: 'up' }
            ],
            onEnter(s) {
                if (!s.flags.pippin_chase_start && !s.flags.pippin_joined) {
                    s.flags.pippin_chase_start = true;
                    window.DQ_ENGINE.addMemo('pippin_chase', '【第3章騒動】バザールに入った瞬間、赤いバンダナの盗賊少年にセレスのお守りをスられた！ 町で聞き込んで追いかけよう！');
                    return [
                        { sp: 'braver', name: 'ブレイバー', text: 'おおーっ!! ここが熱砂のバザール・サハラか！ 活気があってすげえ町だな……' },
                        // ★カットシーン①：赤いバンダナの少年（ピピン）がバザール奥から猛ダッシュで駆け寄り、ブレイバーにドンッと激突!!
                        { action: 'cutscene', steps: [
                            { type: 'spawn_actor', id: 'cs_pippin', sprite: 'pippin', x: 8, y: 15, dir: 'right' },
                            { type: 'move', id: 'cs_pippin', path: [[9,15],[10,15],[11,15],[12,15],[13,15],[13,16],[13,17],[14,17],[15,17],[15,18]], dash: true, speed: 0.34 },
                            { type: 'face_actor', id: 'cs_pippin', dir: 'down' },
                            { type: 'shake', frames: 12, mag: 7, sfx: 'hit' },
                            { type: 'player_emote', text: '❗', frames: 32, wait: 10 },
                            { type: 'emote', id: 'cs_pippin', text: '✨', frames: 28, sfx: 'chest', wait: 16 }
                        ] },
                        { sp: 'braver', name: 'ブレイバー', text: 'うわっ!! ぶつかった!! ……おい大丈夫か!?' },
                        { sp: 'pippin', name: '謎の少年', text: 'おっと悪ぃな兄ちゃん！ ……って、へへっ、腰にピカピカのお守りと財布がぶら下がってるじゃねえか！ ちょっと借りてくぜー!! アバヨ!!' },
                        // ★カットシーン②：ピピンが『♪』を出しながら残像つき超高速ダッシュで東のバザール奥へ逃走!!
                        { action: 'cutscene', steps: [
                            { type: 'emote', id: 'cs_pippin', text: '♪', frames: 24, sfx: 'blip', wait: 8 },
                            { type: 'move', id: 'cs_pippin', path: [[16,18],[17,18],[17,17],[17,16],[17,15],[18,15],[19,15],[20,15],[21,15],[21,14],[21,13],[21,12],[21,11],[21,10]], dash: true, speed: 0.44 },
                            { type: 'remove_actor', id: 'cs_pippin' },
                            { type: 'face_player', dir: 'right' },
                            { type: 'wait', frames: 10 },
                            { type: 'face_player', dir: 'up' },
                            { type: 'player_emote', text: '💢', frames: 30, wait: 16 }
                        ] },
                        { sp: 'ceres', name: 'セレス', text: 'きゃあっ!! ブレイバー、腰につけてた私のお守りと財布が盗まれたわ!! あ、あれは私が徹夜して縫った……じゃなくて大事な魔除けなのよっ!!' },
                        { sp: 'braver', name: 'ブレイバー', text: 'しまった、めちゃくちゃ足が速え!! バザールの奥へ逃げちまったぞ!!' },
                        { sp: 'gald', name: 'ガルド', text: 'ガハハハ!! ブレイバーの鈍感さより手が速え小僧だな！ よーし、バザールの連中に話を聞いて、赤いバンダナの盗賊を追い詰めようぜ!!' }
                    ];
                }
                return null;
            },
            signs: [
                { x: 5,  y: 5,  text: '【看板】『オアシスの宿』 — 砂漠の旅を癒やす涼しい寝屋！ 1泊 45G' },
                { x: 25, y: 5,  text: '【看板】『オアシス食堂 砂の薔薇』 — シシカバブ＆王宮クスクス御膳！' },
                { x: 5,  y: 14, text: '【看板】『サハラ・バザール武具店』 — 熱砂の曲刀・はがねのよろい入荷！' },
                { x: 25, y: 14, text: '【看板】『砂漠の星祈堂』 — セーブ・蘇生・毒治療' },
                { x: 24, y: 19, text: '【表札】『砂漠の孤児院』' }
            ],
            pots: [
                { id: 'sah_p1', x: 10, y: 2,  kind: 'pot', gold: 55,           msg: 'オアシス横のツボから 55G を見つけた！' },
                { id: 'sah_p2', x: 3,  y: 18, kind: 'barrel', item: 'hi_herb', msg: '木箱の裏のタルから『上やくそう』を見つけた！' }
            ],
            chests: [
                { id: 'sah_c1', x: 28, y: 1, medal: 1, msg: 'ヤシの木陰で【小さなメダル】を見つけた!!' }
            ],
            npcs: [
                {
                    id: 'npc_sah_merch1', name: 'バザールの露店商', x: 12, y: 9, sprite: 'desert_m', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.anubis_ra_clear) return [
                            { sp: null, name: '露店商', text: 'ひょえーっ!! 南の禁忌迷宮の太陽神王までブチのめしたのかよ!! ピピン坊主も勇者様も、もうサハラ一の伝説だぜ!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '露店商', text: 'おおっピピン坊主、魔王ヴァルゴスまで倒しちまったんだってな!! サハラのバザールじゃ毎日あんたらの話題で持ちきりだぜ!!' }
                        ];
                        if (s.flags.ch3_boss_clear) return [
                            { sp: null, name: '露店商', text: '見事に魔人ザハークをぶっ飛ばしてくれたな!! おかげで砂嵐も止んで、バザールの商売も絶好調だぜ!!' }
                        ];
                        if (s.flags.pippin_joined) return [
                            { sp: null, name: '露店商', text: 'おおっピピン坊主、勇者様と一緒なのか！ 悪徳領主と魔人ザハークをぶっ飛ばしてくれよな!!' }
                        ];
                        return [
                            { sp: null, name: '露店商', text: '赤いバンダナの少年だって？ そりゃ義賊の『ピピン』だな！ いつも悪徳領主の屋敷から金品を盗んじゃ、町の南東にある『砂漠の孤児院』へ薬を届けてるんだぜ。' }
                        ];
                    }
                },
                {
                    id: 'npc_sah_dancer', name: 'オアシスの踊り子', x: 18, y: 8, sprite: 'dancer', wander: true, wanderR: 3,
                    talk(s) {
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '踊り子', text: 'おかえりなさい、世界を救った英雄さんたち♪ ピピンくんもすっかり立派になって、孤児院の子たちが自慢してたわよ♪' }
                        ];
                        if (s.flags.ch3_boss_clear) return [
                            { sp: null, name: '踊り子', text: '魔人ザハークを倒してくれてありがとう♪ 砂嵐が収まって、今夜はオアシスでお祝いの舞を踊るのよ！' }
                        ];
                        if (s.flags.pippin_joined) return [
                            { sp: null, name: '踊り子', text: 'まあ、ピピンくんと一緒に旅をしてくれているのね♪ あの子、孤児院のみんなのためにずっと頑張ってたのよ。よろしくね！' }
                        ];
                        return [
                            { sp: null, name: '踊り子', text: 'ようこそサハラへ♪ ピピンくん、悪い子じゃないのよ。さっきも南東の孤児院の方へ走っていくのを見たわ！' }
                        ];
                    }
                },
                {
                    id: 'npc_sah_guard', name: '砂漠の門番', x: 15, y: 15, sprite: 'soldier', wander: true, wanderR: 2,
                    talk(s) {
                        if (s.flags.anubis_ra_clear) return [
                            { sp: null, name: '砂漠の門番', text: 'ザハークどころか南の『滅砂の禁忌迷宮』のアヌビス・ラーまで倒しちまうとは……俺は一生あんたらについていくぜ!!' }
                        ];
                        if (s.flags.vargos_defeated) return [
                            { sp: null, name: '砂漠の門番', text: '魔王討伐おめでとう!! 平和になったサハラだが、南へ延びる道の奥にある『滅砂の禁忌迷宮』だけは今でも超危険区域だ。腕試しに行くなら気をつけな！' }
                        ];
                        if (s.flags.ch3_boss_clear) return [
                            { sp: null, name: '砂漠の門番', text: '北西のピラミッドの魔人ザハークを倒してくれたんだってな!! おかげで砂漠の警備もぐっと楽になったぜ、ありがとう!!' }
                        ];
                        return [
                            { sp: null, name: '砂漠の門番', text: '北西の『盗賊王のピラミッド』には四天王『砂嵐の魔人ザハーク』が居座っている。奴には氷魔法（ヒャド系）がよく効くらしいぜ！' }
                        ];
                    }
                }
            ]
        },

        // =====================================================================
        // 【第3章】10. サハラ宿屋 / 食事処 / 武具道具店 / 教会 / 砂漠の孤児院（★ピピン加入!!）
        // =====================================================================
        sahara_inn: {
            id: 'sahara_inn',
            name: '宿屋『オアシスの宿』',
            bgm: 'desert',
            encounter: null,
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
                { x: 6, y: 9, to: 'sahara_town', tx: 7, ty: 5, dir: 'down' }
            ],
            furniture: [
                { x: 4,  y: 2, kind: 'dresser', item: 'magic_water', id: 'sinn_dr', msg: 'タンスから【まほうのせいすい】を見つけた！' },
                { x: 10, y: 2, kind: 'bookshelf', msg: '【砂漠の伝承】『北の雪山フロストには、凄腕だがとんでもない方向音痴の黒魔導士がいるらしい……』' }
            ],
            pots: [
                { id: 'sinn_p1', x: 11, y: 5, kind: 'pot', gold: 60, msg: 'ツボの中から 60G を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_sinn_keep', name: 'オアシス宿の女将', x: 4, y: 5, sprite: 'dancer', wander: false,
                    service: { type: 'inn', price: 45, greeting: 'いらっしゃいませ『オアシスの宿』へ♪ ひと晩【45G】で砂漠の疲れをすっきり癒やしますよ！' }
                }
            ],
            chests: []
        },

        sahara_eatery: {
            id: 'sahara_eatery',
            name: 'オアシス食堂『砂の薔薇』',
            bgm: 'desert',
            encounter: null,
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
                { x: 6, y: 9, to: 'sahara_town', tx: 23, ty: 5, dir: 'down' }
            ],
            furniture: [
                { x: 2, y: 1, kind: 'fireplace', msg: '香ばしいスパイスとシシカバブの煙が食欲をそそる!!' }
            ],
            pots: [
                { id: 'seat_b1', x: 1, y: 2, kind: 'barrel', item: 'antidote', msg: 'タルから『どくけしそう』を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_sah_chef', name: '砂漠の料理長', x: 8, y: 1, sprite: 'desert_m', wander: false,
                    service: { type: 'eatery', menuId: 'sahara', greeting: 'ようこそ『砂の薔薇』へ！ スパイス満点の砂漠メシで精をつけていきな！' }
                },
                {
                    id: 'npc_sah_drunk', name: '砂漠のトレジャーハンター', x: 4, y: 5, sprite: 'drunk', wander: true, wanderR: 1,
                    talk(s) {
                        if (s.flags.anubis_ra_clear) return [
                            { sp: null, name: 'ハンター', text: '南の禁忌迷宮の秘宝『太陽神の聖剣』まで手に入れたんだってな!? あんたらこそ世界一のトレジャーハンターだぜ、乾杯だ!!' }
                        ];
                        if (s.flags.ch3_boss_clear) return [
                            { sp: null, name: 'ハンター', text: 'ピラミッドを制覇したのか、やるじゃねえか!! 腕に自信があるなら、サハラ南の大砂丘の奥に眠る『滅砂の禁忌迷宮』ってヤバい遺跡も狙ってみな！' }
                        ];
                        return [
                            { sp: null, name: 'ハンター', text: 'ピラミッドの1階中央には『太陽と月の床パネル』があってな！ 全部を太陽に揃えると王の間への扉と隠し宝物庫が同時に開くらしいぜ！ やり直したい時は中央の石碑を調べればいいんだとよ！' }
                        ];
                    }
                }
            ],
            chests: []
        },

        sahara_shop: {
            id: 'sahara_shop',
            name: 'サハラ・バザール武具道具店',
            bgm: 'desert',
            encounter: null,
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
                { x: 6, y: 9, to: 'sahara_town', tx: 7, ty: 14, dir: 'down' }
            ],
            pots: [], chests: [],
            npcs: [
                {
                    id: 'npc_sshop_eq', name: '砂漠の武器防具屋', x: 3, y: 2, sprite: 'desert_m', wander: false,
                    service: {
                        type: 'shop', title: '⚔️ バザール武具店',
                        greeting: 'いい品揃ってるよ！ 曲刀に双短剣、はがねのよろいまで何でもござれ！',
                        items: ['w_scimitar', 'w_steel_dagger', 'w_sun_staff', 'w_steel_sword', 'a_rogue_vest', 'a_desert_robe', 'a_steel_mail', 's_magic']
                    }
                },
                {
                    id: 'npc_sshop_it', name: 'バザール道具屋', x: 9, y: 2, sprite: 'dancer', wander: false,
                    service: {
                        type: 'shop', title: '🧪 バザール道具店',
                        greeting: 'ピラミッドへ挑むなら『せかいじゅの葉』もあると安心よ♪',
                        items: ['herb', 'hi_herb', 'antidote', 'magic_water', 'chimera_wing', 'ygg_leaf']
                    }
                },
                {
                    id: 'npc_smedal', name: '砂漠のメダル王', x: 10, y: 7, sprite: 'king', wander: false,
                    service: { type: 'medal', greeting: 'ホッホッホ！ 小さなメダルを10枚集めれば極上の護符を授けようぞ！' }
                }
            ]
        },

        sahara_church: {
            id: 'sahara_church',
            name: '砂漠の星祈堂',
            bgm: 'desert',
            encounter: null,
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
                { x: 6, y: 9, to: 'sahara_town', tx: 23, ty: 14, dir: 'down' }
            ],
            npcs: [
                {
                    id: 'npc_schurch_pr', name: '星祈堂の司祭', x: 6, y: 2, sprite: 'priest', wander: false,
                    service: { type: 'church', greeting: '砂漠の夜空に輝く星々の祝福を。冒険の書へ記録しますか？' }
                }
            ],
            chests: [], pots: []
        },

        // ★砂漠の孤児院（義賊ピピンとの人情劇＆魔人手下との防衛戦 ➔ ピピン正式加入!!）
        sahara_orphanage: {
            id: 'sahara_orphanage',
            name: '砂漠の孤児院',
            bgm: 'town',
            encounter: null,
            grid: [
                'WWWWWWWWWWW',
                'W_B__K__B_W',
                'W_________W',
                'W__H___H__W',
                'W_________W',
                'W_________W',
                'W_________W',
                'W_________W',
                'WWWWWEWWWWW'
            ],
            warps: [
                { x: 5, y: 8, to: 'sahara_town', tx: 23, ty: 19, dir: 'down' }
            ],
            furniture: [
                { x: 5, y: 1, kind: 'bookshelf', msg: '子供たちのクレヨン絵が挟まっている。「ぴぴんおにいちゃん、いつもくすりありがとう！」' }
            ],
            pots: [
                { id: 'orph_p1', x: 9, y: 6, kind: 'pot', item: 'herb', msg: 'ツボから『やくそう』を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_pippin_join', name: '盗賊少年ピピン', x: 5, y: 4, sprite: 'pippin', wander: false,
                    hideIfFlag: 'pippin_joined',
                    talk(s) {
                        return [
                            { sp: 'braver', name: 'ブレイバー', text: '見つけたぞ、赤いバンダナの泥棒!! セレスのお守りを返してもらおうか!!' },
                            { sp: 'pippin', name: 'ピピン', text: 'うわっ、もう追いつかれた!? ……って、あんたら悪徳領主の手先じゃなかったのか!!' },
                            { sp: 'pippin', name: 'ピピン', text: 'やっべ、悪い悪い！ はい、お守りと財布、一文も手をつけてないから返すぜ！ 俺、孤児院のチビたちの薬代を悪徳領主から分捕るつもりで間違えちまったんだ……！' },
                            { sp: 'ceres', name: 'セレス', text: 'まあ……あなた、この子たちのために薬を……？ なら私が治癒魔法でみんなを診てあげるわ！' },
                            // ★カットシーン：孤児院の扉がバンッと開き、悪徳領主の配下＆サソリ・ミイラが乱入してくる!!
                            { action: 'cutscene', steps: [
                                { type: 'spawn_actor', id: 'cs_hench', sprite: 'rogue', x: 5, y: 8, dir: 'up', sfx: 'door' },
                                { type: 'move', id: 'cs_hench', path: [[5, 7], [5, 6]], speed: 0.22 },
                                { type: 'spawn_actor', id: 'cs_mon1', sprite: 'mon_scorpion', x: 4, y: 7, dir: 'up', sfx: 'encounter' },
                                { type: 'spawn_actor', id: 'cs_mon2', sprite: 'mon_mummy', x: 6, y: 7, dir: 'up' },
                                { type: 'shake', frames: 10, mag: 5 },
                                { type: 'face_player', dir: 'down' },
                                { type: 'emote', id: 'npc_pippin_join', text: '❗', frames: 28, wait: 16 }
                            ] },
                            { sp: null, name: '悪徳領主の配下', text: '「ヒヒヒ!! 見つけたぞ小僧!! 魔人ザハーク様から借りた魔物で、孤児院ごと潰してくれるわ!!」' },
                            { sp: 'pippin', name: 'ピピン', text: 'くそっ、領主のヤロウ、魔物まで連れてきやがった!! 借りっぱなしは性分じゃねえ……勇者の兄ちゃん、一緒に戦わせてくれ!!' },
                            { sp: 'gald', name: 'ガルド', text: 'いい度胸だ小僧!! まとめて叩き出してやろうぜ!!' },
                            { action: 'pippin_defense_battle', enemies: ['scorpion', 'mummy'], afterWin: [
                                { action: 'cutscene', steps: [
                                    { type: 'spawn_actor', id: 'cs_hench2', sprite: 'rogue', x: 5, y: 6, dir: 'up' },
                                    { type: 'emote', id: 'cs_hench2', text: '💦', frames: 24, sfx: 'cancel', wait: 14 }
                                ] },
                                { sp: null, name: '悪徳領主の配下', text: '「ひぃっ!! 魔物がやられただと!? お、覚えてろよ小僧どもぉぉ!!」' },
                                { action: 'cutscene', steps: [
                                    { type: 'move', id: 'cs_hench2', path: [[5, 7], [5, 8]], dash: true, speed: 0.38 },
                                    { type: 'remove_actor', id: 'cs_hench2', sfx: 'door' },
                                    { type: 'wait', frames: 10 }
                                ] },
                                { sp: null, name: '孤児院の子供', text: '「わーい!! ピピンお兄ちゃん、お姉ちゃんたち、ありがとう!!」' },
                                { sp: 'pippin', name: 'ピピン', text: 'へへっ、俺たちの圧勝だな!! ……なあブレイバー、この町を苦しめてる黒幕『砂嵐の魔人ザハーク』が北西のピラミッドにいるんだ。' },
                                { sp: 'pippin', name: 'ピピン', text: 'お詫びと恩返しだ！ 俺もあんたらのパーティに入れてくれよ！ 罠解除も『ぬすむ』も、大怪盗ピピン様にお任せだぜ!!' },
                                { sp: 'braver', name: 'ブレイバー', text: 'おおっ、大歓迎だぜピピン!! これで4人パーティ勢揃いだ!!' },
                                { sp: null, name: 'システム', text: '🎉 義賊の少年【ピピン】が仲間になった!!' },
                                { action: 'join_pippin' }
                            ] }
                        ];
                    }
                },
                {
                    id: 'npc_orph_kid1', name: '孤児院の女の子', x: 3, y: 5, sprite: 'kid', wander: true, wanderR: 1,
                    talk(s) {
                        return [
                            { sp: null, name: '孤児院の女の子', text: s.flags.vargos_defeated ? 'ピピンお兄ちゃん、本当に魔王を倒して世界を救ったんだって!! 孤児院のみんなのヒーローだよ!!' : (s.flags.ch3_boss_clear ? 'ザハークがいなくなって、サハラに笑顔が戻ったよ！ みんなありがとう!!' : 'ピピンお兄ちゃん、いつもかっこよくて優しいんだよ♪') }
                        ];
                    }
                }
            ],
            chests: []
        },

        // =====================================================================
        // 【第3章】11. 盗賊王のピラミッド 1F（隠しツボ部屋＆ミミック罠！）
        // =====================================================================
        pyramid_1f: {
            id: 'pyramid_1f',
            name: '盗賊王のピラミッド 1F',
            bgm: 'temple',
            encounter: 'pyramid_1f',
            encounterRate: 0.058, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXXXX',
                'X:::::X:::::::::::::::::::X',
                'X:::::X::XXXX:::XXXX:::S::X',
                'X:::::X:::::::::::::::::::X',
                'XXXXXXXXXXXXXGXXXXXXXXXXXXX',
                'X:::::X:::::::::::::X:::::X',
                'X:::::X:::::::::::::X:::::X',
                'X:::::G:::::::::::::X:::::X',
                'X:::::X::::::V::::::X:::::X',
                'X:::::X:::::::::::::X:::::X',
                'X:::::X::::::P::::::X:::::X',
                'X:::::X:::::::::::::X:::::X',
                'XXXXXXX::XXX:::XXX::XX:::XX',
                'X::::::::X:::::::X::::::::X',
                'X::XXXX::X:::o:::X::XXXX::X',
                'X::X::X:::::::::::::X::X::X',
                'X:::::XXXX:::::::XXXX:::::X',
                'X:::::::::::::::::::::::::X',
                'XXXXXXXXXXXXXUXXXXXXXXXXXXX'
            ],
            warps: [
                { x: 13, y: 18, to: 'field_ch3',  tx: 4,  ty: 5,  dir: 'down' },
                { x: 23, y: 2,  to: 'pyramid_b2', tx: 12, ty: 15, dir: 'up' }
            ],
            onEnter(s) {
                if (!s.flags.pippin_joined) {
                    return [
                        { sp: 'pippin', name: 'ピピン', text: 'おいおい勇者の兄ちゃんたち、早いって!! 俺もピラミッドの案内役＆恩返しで着いてきたぜ!!' },
                        { sp: 'pippin', name: 'ピピン', text: 'お守りもちゃんと返すからな！ 罠解除も『ぬすむ』も、大怪盗ピピン様にお任せだぜ!!' },
                        { sp: null, name: 'システム', text: '🎉 義賊の少年【ピピン】が仲間になった!!' },
                        { action: 'join_pippin' }
                    ];
                }
                return null;
            },
            doors: [
                {
                    id: 'pyr1_sun_gate', x: 13, y: 4,
                    reqFlag: 'pyr1_plates_solved',
                    lockedMsg: '黄金の太陽扉が固く閉じている……中央の4枚の『太陽と月の床パネル』をすべて太陽☀️に揃えれば開きそうだ！',
                    openMsg: 'すでに黄金の太陽扉は開かれている！'
                },
                {
                    id: 'pyr1_vault_gate', x: 6, y: 7,
                    reqFlag: 'pyr1_plates_solved',
                    lockedMsg: '西の宝物庫の封印扉だ……太陽と月の床パネルをすべて太陽☀️に揃えれば開くだろう！',
                    openMsg: 'すでに宝物庫の封印は解かれている！'
                }
            ],
            plates: [
                { id: 'pyr_pl0', idx: 0, x: 10, y: 7,  group: 'pyr1_sun', initLit: false, toggles: [0, 1],    solvedFlag: 'pyr1_plates_solved', doorIds: ['pyr1_sun_gate', 'pyr1_vault_gate'], completeMsg: 'ゴゴゴゴッ!! 北の黄金扉と西の王家宝物庫が同時に開かれたぞ!!' },
                { id: 'pyr_pl1', idx: 1, x: 16, y: 7,  group: 'pyr1_sun', initLit: true,  toggles: [0, 1, 2], solvedFlag: 'pyr1_plates_solved', doorIds: ['pyr1_sun_gate', 'pyr1_vault_gate'], completeMsg: 'ゴゴゴゴッ!! 北の黄金扉と西の王家宝物庫が同時に開かれたぞ!!' },
                { id: 'pyr_pl2', idx: 2, x: 10, y: 11, group: 'pyr1_sun', initLit: false, toggles: [1, 2, 3], solvedFlag: 'pyr1_plates_solved', doorIds: ['pyr1_sun_gate', 'pyr1_vault_gate'], completeMsg: 'ゴゴゴゴッ!! 北の黄金扉と西の王家宝物庫が同時に開かれたぞ!!' },
                { id: 'pyr_pl3', idx: 3, x: 16, y: 11, group: 'pyr1_sun', initLit: false, toggles: [2, 3],    solvedFlag: 'pyr1_plates_solved', doorIds: ['pyr1_sun_gate', 'pyr1_vault_gate'], completeMsg: 'ゴゴゴゴッ!! 北の黄金扉と西の王家宝物庫が同時に開かれたぞ!!' }
            ],
            signs: [
                {
                    x: 13, y: 10, title: '太陽の石碑',
                    resetPlatesGroup: 'pyr1_sun', solvedFlag: 'pyr1_plates_solved',
                    text: '【太陽と月の試練】『四隅のパネルを踏むと連動して☀️と🌙が反転する。全てを太陽☀️に揃えよ！（調べると初期配置へリセットされる）』'
                }
            ],
            chests: [
                { id: 'pyr1_c1',     x: 23, y: 6,  item: 'hi_herb',      msg: '東回廊の宝箱から【上やくそう】を手に入れた！' },
                { id: 'pyr1_mimic',  x: 23, y: 9,  mimic: true,          msg: 'うわっ!! 宝箱だと思ったら【ミミック】だった!!' },
                { id: 'pyr1_c_n',    x: 13, y: 1,  item: 'magic_water',  msg: '北回廊の宝箱から【まほうのせいすい】を手に入れた！' },
                { id: 'pyr1_sec1',   x: 2,  y: 6,  item: 'power_seed',   msg: '西宝物庫から【ちからのたね（攻撃永久+3）】を発見した!!' },
                { id: 'pyr1_sec2',   x: 4,  y: 6,  medal: 1,             msg: '西宝物庫から【小さなメダル】を発見した!!' },
                { id: 'pyr1_sec3',   x: 2,  y: 10, item: 'acc_oasis_am', msg: 'おおっ!! 宝物庫の奥から【オアシスの護符（守+7・毎T HP回復）】を発見した!!' }
            ],
            pots: [
                { id: 'pyr1_p1', x: 1,  y: 17, kind: 'pot', item: 'magic_water', msg: 'ツボから【まほうのせいすい】を見つけた！' },
                { id: 'pyr1_p2', x: 25, y: 17, kind: 'pot', gold: 120,           msg: 'ツボの中から【120G】を見つけた！' }
            ],
            npcs: []
        },

        // =====================================================================
        // 【第3章】12. 盗賊王のピラミッド・王の間（25×17拡張版：スフィンクス選択試練＋ボス『ザハーク』！）
        // =====================================================================
        pyramid_b2: {
            id: 'pyramid_b2',
            name: '盗賊王のピラミッド・王の間',
            bgm: 'temple',
            encounter: 'pyramid_b2',
            encounterRate: 0.058, minEncounterSteps: 13,
            grid: [
                'XXXXXXXXXXXXXXXXXXXXXXXXX',
                'X::::::::::AAA::::::::::X',
                'X::::::X:::::::::X::::::X',
                'X::::::X:::::::::X::::::X',
                'X::V:::X:::::::::X:::V::X',
                'XXXXXXXXXX:::::XXX::::::X',
                'X:::::X:::::::::::X:::::X',
                'X:::::G:::::::::::X:::::X',
                'X:::::X::XX:::XX::X:::::X',
                'X:::::X:::::::::::X:::::X',
                'XXXXXXX:::::::::::X:::::X',
                'X:::::::::::P:::::::::::X',
                'X::XXXXX:::::::::XXXXX::X',
                'X::X:::X::::o::::X:::X::X',
                'X::::::XXX:::::XXX::::::X',
                'X:::::::::::::::::::::::X',
                'XXXXXXXXXXXXUXXXXXXXXXXXX'
            ],
            warps: [
                { x: 12, y: 16, to: 'pyramid_1f', tx: 22, ty: 2, dir: 'left' }
            ],
            doors: [
                {
                    id: 'pyr2_sphinx_vault', x: 6, y: 7,
                    reqFlag: 'pyr2_sphinx_solved',
                    lockedMsg: '王の宝物庫の封印扉だ……手前の三体のスフィンクス像の試練に正解すれば開きそうだ！',
                    openMsg: 'すでに王の宝物庫は開かれている！'
                }
            ],
            riddles: [
                {
                    id: 'sph_west', group: 'pyr2_sphinx', x: 9, y: 9, name: '西の守護像（沈む太陽）', badge: '西', color: '#facc15',
                    correct: true, flagKey: 'pyr2_sphinx_solved', doorId: 'pyr2_sphinx_vault',
                    winMsg: '『見事ナリ……太陽ハ西ニ沈ム。真実ヲ見抜イタ勇者ヨ、王ノ宝物庫ヲ開コウ!!』'
                },
                {
                    id: 'sph_mid', group: 'pyr2_sphinx', x: 12, y: 9, name: '中央の守護像（真昼の太陽）', badge: '中', color: '#fb923c',
                    correct: false, ambush: ['mummy', 'scorpion'],
                    failMsg: '『不正解ダ……真昼デハナイ！ 愚カ者ニハ罰ヲ与エヨウ!!』 像から砂漠の番人が飛び出した!!'
                },
                {
                    id: 'sph_east', group: 'pyr2_sphinx', x: 15, y: 9, name: '東の守護像（昇る太陽）', badge: '東', color: '#38bdf8',
                    correct: false, ambush: ['mummy', 'cactus'],
                    failMsg: '『不正解ダ……昇ル方角デハナイ！ 番人ヨ、侵入者ヲ討テ!!』 像から魔物が襲いかかってきた!!'
                }
            ],
            signs: [
                {
                    x: 12, y: 11, title: 'スフィンクスの石碑',
                    text: '【王の選択試練】『三体の像のうち真実を宿すは一体のみ。「太陽が沈みゆく方角」を司る像を調べよ。誤れば番人が目を覚ます！』'
                }
            ],
            chests: [
                { id: 'pyr2_c1',    x: 2,  y: 6,  item: 'ygg_leaf', msg: '王の宝物庫から【せかいじゅの葉】を手に入れた!!' },
                { id: 'pyr2_c2',    x: 4,  y: 6,  medal: 1,         msg: '黄金の宝箱から【小さなメダル】を発見した!!' },
                { id: 'pyr2_c_nut', x: 2,  y: 9,  item: 'life_nut', msg: '王の宝物庫から【いのちのきのみ（最大HP永久+12）】を発見した!!' },
                { id: 'pyr2_c_e',   x: 22, y: 6,  gold: 260,        msg: '東回廊の宝箱から【260G】を手に入れた！' }
            ],
            pots: [
                { id: 'pyr2_p1', x: 1, y: 15, kind: 'pot', item: 'hi_herb', msg: 'ツボから【上やくそう】を見つけた！' }
            ],
            npcs: [
                {
                    id: 'npc_boss_zahak', name: '砂嵐の魔人ザハーク', x: 12, y: 3, sprite: 'boss_zahak', wander: false,
                    hideIfFlag: 'ch3_boss_clear',
                    talk(s) {
                        return [
                            { sp: null, name: '砂嵐の魔人ザハーク', text: 'ハハハハ!! 四天王『砂嵐の魔人ザハーク』の玉座へようこそ!! 孤児院もサハラの宝も、すべて我が双曲刀で切り刻んでくれるわ!!' },
                            { sp: 'pippin', name: 'ピピン', text: 'てめぇのせいで町の連中も孤児院のチビたちも泣いてんだ!! 今日で年貢の納め時だぜ、ザハーク!!' },
                            { sp: 'gald', name: 'ガルド', text: 'いくぞ野郎ども、そしてセレス!! 4人の力、こいつに叩き込んでやろうぜ!!' },
                            { action: 'boss_battle', enemyId: 'boss_zahak', onWinFlag: 'ch3_boss_clear', afterWin: [
                                { sp: null, name: '砂嵐の魔人ザハーク', text: 'バ、バカな……我が砂嵐が……4人の絆に吹き飛ばされただと……!!（ドォォン!!）' },
                                { sp: null, name: 'システム', text: '🏜 伝説の鍵【黄砂の聖印】を手に入れた!! 熱砂のサハラに平和が戻った!!' },
                                { sp: 'pippin', name: 'ピピン', text: 'やったぁぁ!! ざまあみろザハーク!! これで孤児院のみんなも安心して暮らせるぜ!!' },
                                { sp: 'ceres', name: 'セレス', text: 'ふふっ、4人になって本当に頼もしくなったわね♪ 次はいよいよ北の雪山『フロスト』へ向かうのかしら？' },
                                { sp: 'braver', name: 'ブレイバー', text: 'ああ!! 聖印ももう3つ集まったぞ！ 次の旅（Phase 3：雪山の隠れ里フロスト＆黒魔導士ミラ・古代ゴーレムゴロスケ編）も絶対に乗り越えて、魔王ヴァルゴスを倒すぞ!!' },
                                { action: 'complete_ch3' }
                            ] }
                        ];
                    }
                }
            ]
        }
    };

    // =========================================================================
    // 4人パーティ対応『なかまとはなす』（ブレイバー・セレス・ガルド・ピピンの掛け合い！）
    // =========================================================================
    function getPartyTalkCh23(state) {
        const hasGald = state.party.some((h) => h.id === 'gald');
        const hasPippin = state.party.some((h) => h.id === 'pippin');
        const m = state.mapId;
        const postEnd = !!state.flags.vargos_defeated;

        if (m === 'field_ch2') {
            if (postEnd) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '魔王ヴァルゴスを倒したおかげで、樹海の霧もどこか穏やかになった気がするわね♪' },
                    ...(hasGald ? [{ sp: 'gald', name: 'ガルド', text: 'ああ、ここで俺と合流して海へ出たのが懐かしいぜ！ いい旅だったなブレイバー！' }] : [])
                ];
            }
            return [
                { sp: 'ceres', name: 'セレス', text: 'すごい霧ね……でも東へ進めば港町ポルトに着くはずよ！' },
                ...(hasGald ? [{ sp: 'gald', name: 'ガルド', text: 'この樹海はヤドカリや目玉コウモリがうろついてる。雷魔法が効くからガンガン使ってけ！' }] : [])
            ];
        }
        if (m.startsWith('porto_')) {
            if (postEnd) {
                return [
                    { sp: 'gald', name: 'ガルド', text: '魔王をブチのめして帰ってきたポルト港の潮風は格別だな!! よーし、今夜はイカスミパエリアもステーキも俺のおごりだ！（……半分な！）' },
                    { sp: 'ceres', name: 'セレス', text: 'ふふっ、世界を救ってもガルドさんは変わらないわね♪ 港のみんなもすっかり笑顔よ！' }
                ];
            }
            if (state.flags.gald_pier_event && !hasGald) {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'ガルドさん、すごい速さで東の桟橋へ飛び出していったわね！ 急いで追いかけて加勢しましょう！' },
                    { sp: 'braver', name: 'ブレイバー', text: 'おう！ 港町の東（右側）にある桟橋の魔物に突っ込むぜ!!' }
                ];
            }
            if (!hasGald) {
                return [
                    { sp: 'ceres', name: 'セレス', text: '霧の港町ポルトに着いたわね。酒場に元王国騎士のガルドさんがいるみたい、話を聞きに行きましょう！' }
                ];
            }
            if (!state.flags.ch2_boss_clear) {
                return [
                    { sp: 'gald', name: 'ガルド', text: '北東の岬にある『水没の古神殿』でクラーケスを倒せば、この霧も晴れて船が出せるぜ！ まずは町の老漁師に神殿の話を聞いてみるのも手だな。' },
                    { sp: 'ceres', name: 'セレス', text: 'ガルドさんがいてくれると本当に安心感があるわね♪' },
                    { sp: 'gald', name: 'ガルド', text: 'おっ、照れるじゃねえか！ よーし、今夜はイカスミパエリアおごってやるぞ！（割り勘でな！）' }
                ];
            }
            return [
                { sp: 'gald', name: 'ガルド', text: '霧が晴れたポルト港はやっぱり最高だな！ 桟橋の船長に話せば、いつでも南の砂漠『サハラ』へ出航できるぜ！' }
            ];
        }
        if (m.startsWith('sunken_temple')) {
            if (postEnd || state.flags.ch2_boss_clear) {
                return [
                    { sp: 'gald', name: 'ガルド', text: '魔海将クラーケスをぶっ倒した古神殿だな！ ' + (postEnd ? '魔王まで倒した今の俺たちからすりゃ懐かしい思い出だぜ！' : '水門も開いたし、取り残した宝箱がないか見回っていこうぜ！') },
                    { sp: 'ceres', name: 'セレス', text: 'ふふっ、3つの鐘を鳴らした時の音がまだ耳に残ってるわね♪' }
                ];
            }
            return [
                { sp: 'gald', name: 'ガルド', text: '足元が濡れてて滑るな。3つの鐘は老漁師の唄の通り『青➔金➔白』だっけな！' },
                { sp: 'ceres', name: 'セレス', text: '水没神殿の魔物にはブレイバーの雷呪文がよく効くわ。MPが減ったら私の『いのりの歌』を使ってね♪' }
            ];
        }
        if (m === 'field_ch3' || m.startsWith('sahara_')) {
            if (postEnd) {
                if (state.flags.anubis_ra_clear) {
                    return [
                        { sp: 'pippin', name: 'ピピン', text: '魔王ヴァルゴスどころか南の『滅砂の禁忌迷宮』の太陽神王までぶっ倒しちまったぜ!! 孤児院のみんなも俺たちの武勇伝に目をキラキラさせてたな!!' },
                        { sp: 'ceres', name: 'セレス', text: '平和になったサハラのオアシス、本当に活気が戻って嬉しいわね♪' }
                    ];
                }
                return [
                    { sp: 'pippin', name: 'ピピン', text: '魔王撃破の凱旋だぜ!! 孤児院のみんなにも大自慢してきたところだ！ ……そういやサハラの南へ続く道の奥に、とんでもねぇ禁忌迷宮があるって噂を聞いたぜ？' },
                    { sp: 'gald', name: 'ガルド', text: 'おう、平和になった今だからこそ、腕試しに南の大砂丘の奥を覗いてみるのも面白そうだな!!' }
                ];
            }
            if (!hasPippin) {
                return [
                    { sp: 'ceres', name: 'セレス', text: 'もうっ、許せないわあの泥棒少年っ!! 絶対にお守りを取り返すわよブレイバー!!' },
                    { sp: 'gald', name: 'ガルド', text: 'ハハッ、セレス嬢ちゃんがあんなにムキになるなんて、よっぽど想いのこもったお守りなんだろうな〜？' },
                    { sp: 'braver', name: 'ブレイバー', text: 'そうそう、守備+4も上がるしめっちゃ実用的なんだよな！' },
                    { sp: 'ceres', name: 'セレス', text: '……ブレイバー、あなたって人はもうっ!!' }
                ];
            }
            if (!state.flags.ch3_boss_clear) {
                return [
                    { sp: 'pippin', name: 'ピピン', text: 'へへっ、俺の『ぬすむ』と『双牙連撃』で敵をかき回してやるぜ！ 北西のピラミッドにいるザハークをぶっ飛ばしに行こう!!' },
                    { sp: 'gald', name: 'ガルド', text: 'おう、頼もしい小僧だ！ 砂漠の魔物は手強いから、バザールで装備を整えてから挑もうぜ！' }
                ];
            }
            return [
                { sp: 'pippin', name: 'ピピン', text: 'ザハークを倒して【黄砂の聖印】ゲットだぜ!! 孤児院のみんなも笑顔になって最高だ!!' },
                { sp: 'ceres', name: 'セレス', text: 'さあ、聖印も3つ揃ったわ！ 次の目的地『雪山の隠れ里フロスト』へ向け、しっかり備えましょうね♪' }
            ];
        }
        if (m.startsWith('pyramid_')) {
            if (postEnd || state.flags.ch3_boss_clear) {
                return [
                    { sp: 'pippin', name: 'ピピン', text: 'ザハークをぶっ飛ばした盗賊王のピラミッドだな！ ' + (postEnd ? '魔王まで倒した俺たちには、ここももう楽勝の散歩コースだぜ!!' : '太陽と月のパネルもスフィンクスも突破したし、お宝の取り忘れがないかチェックしようぜ！') }
                ];
            }
            return [
                { sp: 'pippin', name: 'ピピン', text: 'うおお、盗賊王のピラミッドだ!! お宝の匂いがプンプンするぜ……って、ミミックの罠には気をつけろよな！' },
                { sp: 'gald', name: 'ガルド', text: 'ザハークは砂嵐の魔人だ。セレスの『ヒャド』系や俺の『渾身斬り』、ブレイバーの『星屑斬り』で押し切るぞ！' }
            ];
        }
        return null;
    }

    window.DQ_MAPS_CH23 = { MAPS, getPartyTalkCh23 };
})();
