// ============================================================================
// ドットクエスト!! — インタラクティブ階層ワールドマップ＆踏破マップ (world_map.js)
// ・十字キー / WASD / ドラッグでスムーズにマップ移動
// ・Level 0: アルカディア大陸 全体マップ（王都〜魔王城まで全14拠点・未踏破は黒塗り＆？？？表示）
// ・Level 1: 王都アルカディア城下町マップ / 始まりの草原 / 試練の洞窟構造マップ
// ・Level 2: アルカディア城 内部構造マップ（大広間・東西翼・王の間・バルコニー・宝物殿）
// ・Level 3: 各部屋・各階層の拡大詳細マップ（踏破タイル＆現在地ピン表示）
// ============================================================================
(function () {
    'use strict';

    const WORLD_W = 1240;
    const WORLD_H = 820;
    const VIEW_W = 768;
    const VIEW_H = 304;

    // 全体マップ上の全14拠点（第1章〜第7章：王都アルカディアから最北の漆黒の魔王城まで！）
    const WORLD_NODES = [
        {
            id: 'node_arcadia', name: '王都アルカディア', icon: '🏰', x: 350, y: 470, r: 120,
            maps: ['arcadia_town', 'arcadia_castle_hall', 'arcadia_castle_throne', 'arcadia_castle_armory', 'arcadia_castle_vault', 'arcadia_castle_study', 'arcadia_castle_cellar', 'arcadia_castle_balcony', 'arcadia_inn', 'arcadia_inn_cellar', 'arcadia_eatery', 'arcadia_shop', 'arcadia_church', 'arcadia_home', 'arcadia_house2', 'arcadia_well', 'fountain_abyss_vault'],
            drill: { level: 'town', id: 'arcadia_town', label: '王都アルカディア' }
        },
        {
            id: 'node_field1', name: '始まりの草原・周辺', icon: '🌿', x: 470, y: 535, r: 105,
            maps: ['field_ch1', 'field_ch1_north', 'field_ch1_west', 'field_ch1_abyss_forest', 'field_ch1_south'],
            drill: { level: 'field1', id: 'field1_region', label: '🌿 アルカディア大草原' }
        },
        {
            id: 'node_cave1', name: '試練の洞窟', icon: '🕳', x: 565, y: 445, r: 95,
            maps: ['cave_b1', 'cave_b2'],
            drill: { level: 'dungeon', id: 'trial_cave', label: '試練の洞窟' }
        },
        // 第2章・第3章エリア（タップで詳細＆内部構造へドリルダウン可能！未踏破は真っ黒＋？？？）
        {
            id: 'node_field2', name: '霧の樹海', icon: '🌲', x: 655, y: 515, r: 92,
            maps: ['field_ch2'],
            drill: { level: 'room', id: 'field_ch2', label: '🌲 霧の樹海' }
        },
        {
            id: 'node_porto', name: '霧の港町ポルト', icon: '⚓', x: 775, y: 500, r: 105,
            maps: ['porto_town', 'porto_inn', 'porto_inn_cellar', 'porto_eatery', 'porto_shop', 'porto_church', 'porto_house'],
            drill: { level: 'porto', id: 'porto_town', label: '⚓ 霧の港町ポルト' }
        },
        {
            id: 'node_temple2', name: '水没の古神殿', icon: '🌊', x: 930, y: 465, r: 96,
            maps: ['sunken_temple_1f', 'sunken_temple_b2'],
            drill: { level: 'temple', id: 'sunken_temple', label: '🌊 水没の古神殿' }
        },
        {
            id: 'node_field3', name: '熱砂の砂漠', icon: '🌵', x: 325, y: 650, r: 96,
            maps: ['field_ch3'],
            drill: { level: 'room', id: 'field_ch3', label: '🌵 熱砂の砂漠' }
        },
        {
            id: 'node_sahara', name: '熱砂のバザール・サハラ', icon: '🏜', x: 225, y: 675, r: 105,
            maps: ['sahara_town', 'sahara_inn', 'sahara_eatery', 'sahara_shop', 'sahara_church', 'sahara_orphanage'],
            drill: { level: 'sahara', id: 'sahara_town', label: '🏜 熱砂のバザール・サハラ' }
        },
        {
            id: 'node_pyramid', name: '盗賊王のピラミッド', icon: '🔺', x: 120, y: 720, r: 96,
            maps: ['pyramid_1f', 'pyramid_b2'],
            drill: { level: 'pyramid', id: 'pyramid', label: '🔺 盗賊王のピラミッド' }
        },
        {
            id: 'node_desert_ex', name: '☠ 南砂漠・滅砂の禁忌迷宮', icon: '☠️', x: 310, y: 760, r: 102,
            maps: ['field_ch3_south', 'desert_ex_1f', 'desert_ex_2f', 'desert_ex_3f'],
            drill: { level: 'desert_ex', id: 'desert_ex', label: '☠ 南砂漠・滅砂の禁忌迷宮' }
        },
        {
            id: 'node_field4', name: '白銀の雪原', icon: '🏔', x: 255, y: 315, r: 92,
            maps: ['field_ch4'],
            drill: { level: 'room', id: 'field_ch4', label: '🏔 白銀の雪原' }
        },
        {
            id: 'node_frost', name: '雪山の隠れ里フロスト', icon: '❄️', x: 205, y: 255, r: 105,
            maps: ['frost_village', 'frost_inn', 'frost_inn_cellar', 'frost_eatery', 'frost_shop', 'frost_church', 'frost_elder_house'],
            drill: { level: 'frost', id: 'frost_village', label: '❄️ 雪山の隠れ里フロスト' }
        },
        {
            id: 'node_icecast', name: '凍てつく古城', icon: '🧊', x: 145, y: 150, r: 96,
            maps: ['frost_castle_1f', 'frost_castle_2f'],
            drill: { level: 'icecastle', id: 'frost_castle', label: '🧊 凍てつく古城' }
        },
        {
            id: 'node_frost_ex', name: '❄️ 極北峠・零度の蒼鏡宮', icon: '🪞', x: 315, y: 110, r: 102,
            maps: ['field_ch4_north', 'frost_ex_1f', 'frost_ex_b1', 'frost_ex_2f', 'frost_ex_3f', 'frost_ex_sanctum'],
            drill: { level: 'frost_ex', id: 'frost_ex', label: '❄️ 極北峠・零度の蒼鏡宮（Lv35+）' }
        },
        {
            id: 'node_ruins', name: '古代遺跡の谷・キャンプ', icon: '🏛', x: 860, y: 675, r: 108,
            maps: ['field_ch5', 'ruins_camp', 'ruins_inn', 'ruins_eatery', 'ruins_shop', 'ruins_church'],
            drill: { level: 'ruins', id: 'ruins_camp', label: '🏛 星見の観測キャンプ' }
        },
        {
            id: 'node_tower', name: '眠れる星屑の塔', icon: '🗼', x: 1025, y: 695, r: 98,
            maps: ['stardust_tower_1f', 'stardust_tower_2f', 'stardust_tower_top'],
            drill: { level: 'tower', id: 'stardust_tower', label: '🗼 眠れる星屑の塔' }
        },
        {
            id: 'node_astral_ex', name: '🌌 星墜断崖・虚空の星暦神殿', icon: '⏳', x: 1125, y: 560, r: 98,
            maps: ['field_ch5_east', 'astral_ex_1f', 'astral_ex_2f', 'astral_ex_3f', 'astral_ex_throne'],
            drill: { level: 'astral_ex', id: 'astral_ex', label: '🌌 星墜断崖・虚空の星暦神殿（Lv40+）' }
        },
        {
            id: 'node_vulcan', name: '鍛冶里バルカン', icon: '🔥', x: 545, y: 715, r: 104,
            maps: ['field_ch6', 'vulcan_village', 'vulcan_forge', 'vulcan_inn', 'vulcan_eatery', 'vulcan_shop', 'vulcan_church'],
            drill: { level: 'vulcan', id: 'vulcan_village', label: '🔥 鍛冶里バルカン' }
        },
        {
            id: 'node_lava', name: '灼熱の熔岩洞', icon: '🌋', x: 665, y: 740, r: 98,
            maps: ['lava_cave_1f', 'lava_cave_b2'],
            drill: { level: 'lava', id: 'lava_cave', label: '🌋 灼熱の熔岩洞' }
        },
        {
            id: 'node_vulcan_ex', name: '🔥 溶岩外縁・紅蓮の鍛冶神殿', icon: '🔨', x: 760, y: 760, r: 96,
            maps: ['field_ch6_east', 'vulcan_ex_1f', 'vulcan_ex_2f', 'vulcan_ex_3f', 'vulcan_ex_throne'],
            drill: { level: 'vulcan_ex', id: 'vulcan_ex', label: '🔥 溶岩外縁・紅蓮の鍛冶神殿（Lv45+）' }
        },
        {
            id: 'node_maou', name: '漆黒の魔王城', icon: '👹', x: 630, y: 135, r: 125,
            maps: ['field_ch7', 'demon_castle_1f', 'demon_castle_2f', 'demon_castle_throne'],
            drill: { level: 'demon', id: 'demon_castle', label: '👹 漆黒の魔王城' }
        },
        {
            id: 'node_abyss_ex', name: '🌑 黒曜岬・終焉の境界聖域', icon: '♾️', x: 845, y: 125, r: 104,
            maps: ['field_ch7_east', 'abyss_ex_1f', 'abyss_ex_2f', 'abyss_ex_3f', 'abyss_ex_throne'],
            drill: { level: 'abyss_ex', id: 'abyss_ex', label: '🌑 黒曜岬・終焉の境界聖域（Lv50+）' }
        }
    ];

    // 王都アルカディア城下町上のタップ可能な建物・施設ホットスポット（タイル座標）
    const TOWN_HOTSPOTS = [
        {
            id: 'hs_castle', label: 'アルカディア城', icon: '🏰',
            tx: 10, ty: 0, tw: 13, th: 2.5,
            maps: ['arcadia_castle_hall', 'arcadia_castle_throne', 'arcadia_castle_armory', 'arcadia_castle_vault', 'arcadia_castle_study', 'arcadia_castle_cellar', 'arcadia_castle_balcony'],
            drill: { level: 'castle', id: 'arcadia_castle', label: 'アルカディア城' }
        },
        {
            id: 'hs_inn', label: '宿屋『星見の寝屋』', icon: '🌙',
            tx: 2, ty: 4, tw: 4, th: 3,
            maps: ['arcadia_inn', 'arcadia_inn_cellar'],
            drill: { level: 'inn', id: 'arcadia_inn_group', label: '宿屋『星見の寝屋』' }
        },
        {
            id: 'hs_eatery', label: '食事処ブレイズ', icon: '🍖',
            tx: 27, ty: 4, tw: 4, th: 3,
            maps: ['arcadia_eatery'],
            drill: { level: 'room', id: 'arcadia_eatery', label: '食事処ブレイズ' }
        },
        {
            id: 'hs_shop', label: '武器防具・道具店', icon: '⚔',
            tx: 2, ty: 10, tw: 4, th: 3,
            maps: ['arcadia_shop'],
            drill: { level: 'room', id: 'arcadia_shop', label: '武器防具・道具店' }
        },
        {
            id: 'hs_church', label: '星光の教会', icon: '⛪',
            tx: 27, ty: 10, tw: 4, th: 3,
            maps: ['arcadia_church'],
            drill: { level: 'room', id: 'arcadia_church', label: '星光の教会' }
        },
        {
            id: 'hs_home', label: '鍛冶屋ゴウ', icon: '🔨',
            tx: 2, ty: 16, tw: 4, th: 3,
            maps: ['arcadia_home'],
            drill: { level: 'room', id: 'arcadia_home', label: '鍛冶屋ゴウ' }
        },
        {
            id: 'hs_house2', label: '城下町の民家', icon: '🏠',
            tx: 27, ty: 16, tw: 4, th: 3,
            maps: ['arcadia_house2'],
            drill: { level: 'room', id: 'arcadia_house2', label: '城下町の民家' }
        },
        {
            id: 'hs_well', label: '王都の古井戸', icon: '🕳',
            tx: 10.2, ty: 5.2, tw: 2.6, th: 2.2,
            maps: ['arcadia_well'],
            drill: { level: 'room', id: 'arcadia_well', label:,
        {
            id: 'hs_kvault', label: '噴水陥没迷宮', icon: '🍄',
            tx: 15, ty: 10, tw: 3, th: 3,
            maps: ['fountain_abyss_vault'],
            drill: { level: 'room', id: 'fountain_abyss_vault', label: '🍄 腐蝕の菌糸宝庫' }
        }
 '王都・古井戸の底' }
        }
    ];

    // アルカディア城 内部構造レイアウト（空間的な繋がりをそのまま表示！）
    const CASTLE_LAYOUT = {
        w: 1040, h: 660,
        rooms: [
            { id: 'arcadia_castle_balcony', label: '🌤 屋上バルコニー',        x: 60,  y: 44,  w: 240, h: 150 },
            { id: 'arcadia_castle_throne',  label: '👑 2F・王の間',           x: 380, y: 28,  w: 280, h: 190 },
            { id: 'arcadia_castle_vault',   label: '💎 王家禁断の宝物殿',      x: 730, y: 44,  w: 250, h: 155 },
            { id: 'arcadia_castle_study',   label: '📚 1F西翼・書庫＆厨房',    x: 42,  y: 265, w: 276, h: 185 },
            { id: 'arcadia_castle_hall',    label: '🏛 1F・大広間（玄関）',    x: 362, y: 258, w: 316, h: 205 },
            { id: 'arcadia_castle_armory',  label: '⚔ 1F東翼・騎士団武器庫',  x: 722, y: 265, w: 276, h: 185 },
            { id: 'arcadia_castle_cellar',  label: '🗝 秘密の地下宝物庫',      x: 74,  y: 492, w: 220, h: 132 }
        ],
        links: [
            { from: 'arcadia_castle_hall',   to: 'arcadia_castle_throne',  x1: 520, y1: 258, x2: 520, y2: 218, lbl: '2F階段' },
            { from: 'arcadia_castle_hall',   to: 'arcadia_castle_balcony', x1: 398, y1: 258, x2: 215, y2: 194, lbl: '屋上階段' },
            { from: 'arcadia_castle_hall',   to: 'arcadia_castle_study',   x1: 362, y1: 360, x2: 318, y2: 360, lbl: '西通路' },
            { from: 'arcadia_castle_hall',   to: 'arcadia_castle_armory',  x1: 678, y1: 360, x2: 722, y2: 360, lbl: '東通路' },
            { from: 'arcadia_castle_armory', to: 'arcadia_castle_vault',   x1: 855, y1: 265, x2: 855, y2: 199, lbl: '宝物殿階段' },
            { from: 'arcadia_castle_study',  to: 'arcadia_castle_cellar',  x1: 180, y1: 450, x2: 180, y2: 492, lbl: '隠し階段', secret: true }
        ]
    };

    const FIELD1_LAYOUT = {
        w: 1120, h: 660,
        rooms: [
            { id: 'field_ch1_north',        label: '⛰ 風見の高原（北・Lv4〜7）',      x: 500, y: 26,  w: 270, h: 175 },
            { id: 'field_ch1_abyss_forest', label: '☠ 禁断の魔獣の森（極西・超危険!）', x: 24,  y: 235, w: 220, h: 185 },
            { id: 'field_ch1_west',         label: '🌲 ささやきの小道（西・Lv2〜5）',   x: 270, y: 235, w: 220, h: 185 },
            { id: 'field_ch1',              label: '🌿 始まりの草原（中央）',           x: 520, y: 235, w: 280, h: 185 },
            { id: 'field_ch1_south',        label: '🌊 星見の湖畔（南・Lv3〜6）',       x: 500, y: 454, w: 270, h: 175 }
        ],
        links: [
            { from: 'field_ch1',      to: 'field_ch1_north',        x1: 635, y1: 235, x2: 635, y2: 201, lbl: '北の山道' },
            { from: 'field_ch1',      to: 'field_ch1_south',        x1: 635, y1: 420, x2: 635, y2: 454, lbl: '南の湖畔道' },
            { from: 'field_ch1',      to: 'field_ch1_west',         x1: 520, y1: 326, x2: 490, y2: 326, lbl: '西の小道' },
            { from: 'field_ch1_west', to: 'field_ch1_abyss_forest', x1: 270, y1: 326, x2: 244, y2: 326, lbl: '禁断の境界', secret: true }
        ]
    };

    const CAVE_LAYOUT = {
        w: 840, h: 420,
        rooms: [
            { id: 'cave_b1', label: '🕳 試練の洞窟 B1F',          x: 42,  y: 56, w: 330, h: 270 },
            { id: 'cave_b2', label: '☀️ B2F・聖印の祭壇',          x: 468, y: 56, w: 330, h: 270 }
        ],
        links: [
            { from: 'cave_b1', to: 'cave_b2', x1: 372, y1: 190, x2: 468, y2: 190, lbl: 'B2F下り階段' }
        ]
    };

    const INN_LAYOUT = {
        w: 780, h: 380,
        rooms: [
            { id: 'arcadia_inn',        label: '🌙 宿屋 1F（星見の寝屋）', x: 50,  y: 52, w: 310, h: 250 },
            { id: 'arcadia_inn_cellar', label: '🗝 秘密の床下倉庫',        x: 440, y: 80, w: 280, h: 200 }
        ],
        links: [
            { from: 'arcadia_inn', to: 'arcadia_inn_cellar', x1: 360, y1: 175, x2: 440, y2: 175, lbl: '隠し階段', secret: true }
        ]
    };


    const PORTO_HOTSPOTS = [
        { id: 'ph_inn',    label: '潮風の寝屋',   icon: '🌙', tx: 4,  ty: 2,  tw: 4, th: 3, maps: ['porto_inn', 'porto_inn_cellar'], drill: { level: 'pinn', id: 'porto_inn_group', label: '🌙 潮風の寝屋' } },
        { id: 'ph_eatery', label: '酒場 錨と潮風',icon: '🍖', tx: 14, ty: 2,  tw: 4, th: 3, maps: ['porto_eatery'], drill: { level: 'room', id: 'porto_eatery', label: '🍖 酒場 錨と潮風' } },
        { id: 'ph_shop',   label: '港の武具道具店',icon: '⚔', tx: 4,  ty: 12, tw: 4, th: 3, maps: ['porto_shop'],   drill: { level: 'room', id: 'porto_shop',   label: '⚔ 港の武具道具店' } },
        { id: 'ph_church', label: '海辺の礼拝堂', icon: '⛪', tx: 14, ty: 12, tw: 4, th: 3, maps: ['porto_church'], drill: { level: 'room', id: 'porto_church', label: '⛪ 海辺の礼拝堂' } },
        { id: 'ph_house',  label: '老漁師の家',   icon: '🐟', tx: 4,  ty: 17, tw: 4, th: 3, maps: ['porto_house'],  drill: { level: 'room', id: 'porto_house',  label: '🐟 老漁師の家' } }
    ];

    const SAHARA_HOTSPOTS = [
        { id: 'sh_inn',    label: 'オアシスの宿',  icon: '🌙', tx: 4,  ty: 2,  tw: 4, th: 3, maps: ['sahara_inn'],       drill: { level: 'room', id: 'sahara_inn',       label: '🌙 オアシスの宿' } },
        { id: 'sh_eatery', label: '食堂 砂の薔薇', icon: '🍖', tx: 23, ty: 2,  tw: 4, th: 3, maps: ['sahara_eatery'],    drill: { level: 'room', id: 'sahara_eatery',    label: '🍖 食堂 砂の薔薇' } },
        { id: 'sh_shop',   label: 'バザール武具店',icon: '⚔', tx: 4,  ty: 11, tw: 4, th: 3, maps: ['sahara_shop'],      drill: { level: 'room', id: 'sahara_shop',      label: '⚔ バザール武具店' } },
        { id: 'sh_church', label: '砂漠の星祈堂',  icon: '⛪', tx: 23, ty: 11, tw: 4, th: 3, maps: ['sahara_church'],    drill: { level: 'room', id: 'sahara_church',    label: '⛪ 砂漠の星祈堂' } },
        { id: 'sh_orph',   label: '砂漠の孤児院',  icon: '💛', tx: 23, ty: 16, tw: 4, th: 3, maps: ['sahara_orphanage'], drill: { level: 'room', id: 'sahara_orphanage', label: '💛 砂漠の孤児院' } }
    ];

    const TEMPLE_LAYOUT = {
        w: 840, h: 420,
        rooms: [
            { id: 'sunken_temple_1f', label: '🌊 水没の古神殿 1F（三鐘の間）', x: 42,  y: 56, w: 330, h: 270 },
            { id: 'sunken_temple_b2', label: '🐙 B2F・深淵の間',              x: 468, y: 56, w: 330, h: 270 }
        ],
        links: [{ from: 'sunken_temple_1f', to: 'sunken_temple_b2', x1: 372, y1: 190, x2: 468, y2: 190, lbl: '水門階段' }]
    };

    const PYRAMID_LAYOUT = {
        w: 840, h: 420,
        rooms: [
            { id: 'pyramid_1f', label: '🔺 盗賊王のピラミッド 1F', x: 42,  y: 56, w: 330, h: 270 },
            { id: 'pyramid_b2', label: '👑 王の間（最奥）',        x: 468, y: 56, w: 330, h: 270 }
        ],
        links: [{ from: 'pyramid_1f', to: 'pyramid_b2', x1: 372, y1: 190, x2: 468, y2: 190, lbl: '地下階段' }]
    };

    const PINN_LAYOUT = {
        w: 780, h: 380,
        rooms: [
            { id: 'porto_inn',        label: '🌙 潮風の寝屋 1F',  x: 50,  y: 52, w: 310, h: 250 },
            { id: 'porto_inn_cellar', label: '🗝 密輸(?)倉庫',   x: 440, y: 80, w: 280, h: 200 }
        ],
        links: [{ from: 'porto_inn', to: 'porto_inn_cellar', x1: 360, y1: 175, x2: 440, y2: 175, lbl: '隠し階段', secret: true }]
    };


    const FROST_HOTSPOTS = [
        { id: 'fh_inn',    label: '白銀の炉端宿',   icon: '🌙', tx: 4,  ty: 2,  tw: 4, th: 3, maps: ['frost_inn', 'frost_inn_cellar'], drill: { level: 'finn', id: 'frost_inn_group', label: '🌙 白銀の炉端宿' } },
        { id: 'fh_elder',  label: '村長の家',       icon: '🏠', tx: 13, ty: 2,  tw: 4, th: 3, maps: ['frost_elder_house'], drill: { level: 'room', id: 'frost_elder_house', label: '🏠 村長の家' } },
        { id: 'fh_eatery', label: '鍋処ユキダルマ', icon: '🍲', tx: 23, ty: 2,  tw: 4, th: 3, maps: ['frost_eatery'],      drill: { level: 'room', id: 'frost_eatery',      label: '🍲 鍋処ユキダルマ' } },
        { id: 'fh_shop',   label: '雪里の武具店',   icon: '⚔', tx: 4,  ty: 11, tw: 4, th: 3, maps: ['frost_shop'],        drill: { level: 'room', id: 'frost_shop',        label: '⚔ 雪里の武具店' } },
        { id: 'fh_church', label: '雪花の礼拝堂',   icon: '⛪', tx: 23, ty: 11, tw: 4, th: 3, maps: ['frost_church'],      drill: { level: 'room', id: 'frost_church',      label: '⛪ 雪花の礼拝堂' } }
    ];

    const VULCAN_HOTSPOTS = [
        { id: 'vh_forge',  label: '大鍛冶師の工房', icon: '🔨', tx: 9,  ty: 1,  tw: 9, th: 4, maps: ['vulcan_forge'],  drill: { level: 'room', id: 'vulcan_forge',  label: '🔨 大鍛冶師の工房' } },
        { id: 'vh_inn',    label: '火炉の寝屋',     icon: '🌙', tx: 2,  ty: 4,  tw: 4, th: 3, maps: ['vulcan_inn'],    drill: { level: 'room', id: 'vulcan_inn',    label: '🌙 火炉の寝屋' } },
        { id: 'vh_eatery', label: 'マグマ酒場',     icon: '🍖', tx: 21, ty: 4,  tw: 4, th: 3, maps: ['vulcan_eatery'], drill: { level: 'room', id: 'vulcan_eatery', label: '🍖 マグマ酒場' } },
        { id: 'vh_shop',   label: '黒曜鍛冶屋',     icon: '⚔',  tx: 2,  ty: 10, tw: 4, th: 3, maps: ['vulcan_shop'],   drill: { level: 'room', id: 'vulcan_shop',   label: '⚔ 黒曜鍛冶屋' } },
        { id: 'vh_church', label: '炎星の祈祷堂',   icon: '⛪', tx: 21, ty: 10, tw: 4, th: 3, maps: ['vulcan_church'], drill: { level: 'room', id: 'vulcan_church', label: '⛪ 炎星の祈祷堂' } }
    ];

    const LAVA_LAYOUT = {
        w: 840, h: 420,
        rooms: [
            { id: 'lava_cave_1f', label: '🌋 灼熱の熔岩洞 1F',        x: 42,  y: 56, w: 330, h: 270 },
            { id: 'lava_cave_b2', label: '🔥 B2F・星鉄の火口',         x: 468, y: 56, w: 330, h: 270 }
        ],
        links: [{ from: 'lava_cave_1f', to: 'lava_cave_b2', x1: 372, y1: 190, x2: 468, y2: 190, lbl: '火口下り階段' }]
    };

    const ABYSS_EX_LAYOUT = {
        w: 1120, h: 500,
        rooms: [
            { id: 'field_ch7_east',  label: '🌑 境界の黒曜岬',        x: 24,  y: 138, w: 220, h: 215 },
            { id: 'abyss_ex_1f',     label: '🕯️ 1F・暗闇の星灯回廊',  x: 286, y: 44,  w: 230, h: 200 },
            { id: 'abyss_ex_2f',     label: '🪞 2F・鏡界の双影回廊',  x: 286, y: 274, w: 230, h: 200 },
            { id: 'abyss_ex_3f',     label: '⚙️ 3F・次元の回転回廊',  x: 560, y: 138, w: 235, h: 215 },
            { id: 'abyss_ex_throne', label: '♾️ 最奥・終焉の境界座',  x: 842, y: 138, w: 245, h: 215 }
        ],
        links: [
            { from: 'field_ch7_east', to: 'abyss_ex_1f',     x1: 244, y1: 210, x2: 286, y2: 150, lbl: '聖域正門' },
            { from: 'abyss_ex_1f',    to: 'abyss_ex_2f',     x1: 401, y1: 244, x2: 401, y2: 274, lbl: '2F階段' },
            { from: 'abyss_ex_2f',    to: 'abyss_ex_3f',     x1: 516, y1: 350, x2: 560, y2: 270, lbl: '3F階段' },
            { from: 'abyss_ex_3f',    to: 'abyss_ex_throne', x1: 795, y1: 246, x2: 842, y2: 246, lbl: '境界座へ' }
        ]
    };

    const VULCAN_EX_LAYOUT = {
        w: 1120, h: 500,
        rooms: [
            { id: 'field_ch6_east',   label: '🌋 紅蓮の溶岩外縁',       x: 24,  y: 138, w: 220, h: 215 },
            { id: 'vulcan_ex_1f',     label: '🌊 1F・灼熱の潮汐回廊',   x: 286, y: 44,  w: 230, h: 200 },
            { id: 'vulcan_ex_2f',     label: '🔨 2F・原初の神炉回廊',   x: 286, y: 274, w: 230, h: 200 },
            { id: 'vulcan_ex_3f',     label: '🐉 3F・業火の試練回廊',   x: 560, y: 138, w: 235, h: 215 },
            { id: 'vulcan_ex_throne', label: '👑 最奥・創炎の神炉座',   x: 842, y: 138, w: 245, h: 215 }
        ],
        links: [
            { from: 'field_ch6_east', to: 'vulcan_ex_1f',     x1: 244, y1: 210, x2: 286, y2: 150, lbl: '神殿正門' },
            { from: 'vulcan_ex_1f',   to: 'vulcan_ex_2f',     x1: 401, y1: 244, x2: 401, y2: 274, lbl: '2F階段' },
            { from: 'vulcan_ex_2f',   to: 'vulcan_ex_3f',     x1: 516, y1: 350, x2: 560, y2: 270, lbl: '3F階段' },
            { from: 'vulcan_ex_3f',   to: 'vulcan_ex_throne', x1: 795, y1: 246, x2: 842, y2: 246, lbl: '神炉座へ' }
        ]
    };

    const ASTRAL_EX_LAYOUT = {
        w: 1120, h: 500,
        rooms: [
            { id: 'field_ch5_east',   label: '🪨 星墜の古代断崖',       x: 24,  y: 138, w: 220, h: 215 },
            { id: 'astral_ex_1f',     label: '🟢 1F・双暦の位相回廊',   x: 286, y: 44,  w: 230, h: 200 },
            { id: 'astral_ex_2f',     label: '🔄 2F・星流の重力回廊',   x: 286, y: 274, w: 230, h: 200 },
            { id: 'astral_ex_3f',     label: '🚨 3F・星穹の監視回廊',   x: 560, y: 138, w: 235, h: 215 },
            { id: 'astral_ex_throne', label: '👑 最奥・創星の玉座',     x: 842, y: 138, w: 245, h: 215 }
        ],
        links: [
            { from: 'field_ch5_east', to: 'astral_ex_1f',     x1: 244, y1: 210, x2: 286, y2: 150, lbl: '神殿正門' },
            { from: 'astral_ex_1f',   to: 'astral_ex_2f',     x1: 401, y1: 244, x2: 401, y2: 274, lbl: '2F階段' },
            { from: 'astral_ex_2f',   to: 'astral_ex_3f',     x1: 516, y1: 350, x2: 560, y2: 270, lbl: '3F階段' },
            { from: 'astral_ex_3f',   to: 'astral_ex_throne', x1: 795, y1: 246, x2: 842, y2: 246, lbl: '創星玉座' }
        ]
    };

    const FROST_EX_LAYOUT = {
        w: 1120, h: 520,
        rooms: [
            { id: 'field_ch4_north',  label: '🏔 極北の永久凍土',        x: 24,  y: 44,  w: 230, h: 205 },
            { id: 'frost_ex_1f',      label: '❄️ 1F・薄氷の亀裂回廊',    x: 298, y: 44,  w: 230, h: 205 },
            { id: 'frost_ex_b1',      label: '📖 B1F・封印された地下氷牢', x: 298, y: 288, w: 230, h: 205 },
            { id: 'frost_ex_2f',      label: '🌈 2F・蒼鏡のオーロラ回廊', x: 572, y: 44,  w: 230, h: 205 },
            { id: 'frost_ex_3f',      label: '⚙️ 3F・凍土の歯車回廊',    x: 572, y: 288, w: 230, h: 205 },
            { id: 'frost_ex_sanctum', label: '👑 最奥・蒼鏡の聖域',      x: 846, y: 166, w: 240, h: 215 }
        ],
        links: [
            { from: 'field_ch4_north', to: 'frost_ex_1f',      x1: 254, y1: 146, x2: 298, y2: 146, lbl: '氷宮正門' },
            { from: 'frost_ex_1f',     to: 'frost_ex_b1',      x1: 413, y1: 249, x2: 413, y2: 288, lbl: '薄氷落下' },
            { from: 'frost_ex_1f',     to: 'frost_ex_2f',      x1: 528, y1: 146, x2: 572, y2: 146, lbl: '2F階段' },
            { from: 'frost_ex_2f',     to: 'frost_ex_3f',      x1: 687, y1: 249, x2: 687, y2: 288, lbl: '3F階段' },
            { from: 'frost_ex_3f',     to: 'frost_ex_sanctum', x1: 802, y1: 350, x2: 846, y2: 290, lbl: '聖域へ' }
        ]
    };

    const DESERT_EX_LAYOUT = {
        w: 1120, h: 430,
        rooms: [
            { id: 'field_ch3_south', label: '🏜 熱砂の大砂丘（南奥地）', x: 24,  y: 66, w: 230, h: 260 },
            { id: 'desert_ex_1f',    label: '☠ 1F・流砂の迷路',         x: 298, y: 66, w: 230, h: 260 },
            { id: 'desert_ex_2f',    label: '☀️ B2F・冥砂の反転回廊',    x: 572, y: 66, w: 230, h: 260 },
            { id: 'desert_ex_3f',    label: '👑 最奥・太陽神王の冥殿',    x: 846, y: 66, w: 240, h: 260 }
        ],
        links: [
            { from: 'field_ch3_south', to: 'desert_ex_1f', x1: 254, y1: 196, x2: 298, y2: 196, lbl: '迷宮入口' },
            { from: 'desert_ex_1f',    to: 'desert_ex_2f', x1: 528, y1: 196, x2: 572, y2: 196, lbl: 'B2F階段' },
            { from: 'desert_ex_2f',    to: 'desert_ex_3f', x1: 802, y1: 196, x2: 846, y2: 196, lbl: '冥殿へ' }
        ]
    };

    const DEMON_LAYOUT = {
        w: 1120, h: 430,
        rooms: [
            { id: 'field_ch7',           label: '🌑 暗黒海峡（魔王島）',     x: 24,  y: 66, w: 230, h: 260 },
            { id: 'demon_castle_1f',     label: '🏰 魔王城 1F・大広間',      x: 298, y: 66, w: 230, h: 260 },
            { id: 'demon_castle_2f',     label: '⚡ 2F・境界の回廊',         x: 572, y: 66, w: 230, h: 260 },
            { id: 'demon_castle_throne', label: '👑 最上階・境界の玉座',     x: 846, y: 66, w: 240, h: 260 }
        ],
        links: [
            { from: 'field_ch7',       to: 'demon_castle_1f',     x1: 254, y1: 196, x2: 298, y2: 196, lbl: '正門' },
            { from: 'demon_castle_1f', to: 'demon_castle_2f',     x1: 528, y1: 196, x2: 572, y2: 196, lbl: '2F階段' },
            { from: 'demon_castle_2f', to: 'demon_castle_throne', x1: 802, y1: 196, x2: 846, y2: 196, lbl: '玉座へ' }
        ]
    };

    const RUINS_HOTSPOTS = [
        { id: 'rh_inn',    label: '観測隊宿舎',     icon: '⛺', tx: 4,  ty: 2,  tw: 4, th: 3, maps: ['ruins_inn'],    drill: { level: 'room', id: 'ruins_inn',    label: '⛺ 観測隊宿舎' } },
        { id: 'rh_eatery', label: 'キャンプ食堂',   icon: '🍲', tx: 19, ty: 2,  tw: 4, th: 3, maps: ['ruins_eatery'], drill: { level: 'room', id: 'ruins_eatery', label: '🍲 キャンプ食堂' } },
        { id: 'rh_shop',   label: '古代武具班',     icon: '⚔', tx: 4,  ty: 9,  tw: 4, th: 3, maps: ['ruins_shop'],   drill: { level: 'room', id: 'ruins_shop',   label: '⚔ 古代武具班' } },
        { id: 'rh_church', label: '星屑の祠',       icon: '⛪', tx: 19, ty: 9,  tw: 4, th: 3, maps: ['ruins_church'], drill: { level: 'room', id: 'ruins_church', label: '⛪ 星屑の祠' } }
    ];

    const ICECASTLE_LAYOUT = {
        w: 840, h: 420,
        rooms: [
            { id: 'frost_castle_1f', label: '🧊 凍てつく古城 1F',          x: 42,  y: 56, w: 330, h: 270 },
            { id: 'frost_castle_2f', label: '❄️ 2F・氷晶の玉座',           x: 468, y: 56, w: 330, h: 270 }
        ],
        links: [{ from: 'frost_castle_1f', to: 'frost_castle_2f', x1: 372, y1: 190, x2: 468, y2: 190, lbl: '氷の階段' }]
    };

    const FINN_LAYOUT = {
        w: 780, h: 380,
        rooms: [
            { id: 'frost_inn',        label: '🌙 白銀の炉端宿 1F', x: 50,  y: 52, w: 310, h: 250 },
            { id: 'frost_inn_cellar', label: '🗝 氷室倉庫',       x: 440, y: 80, w: 280, h: 200 }
        ],
        links: [{ from: 'frost_inn', to: 'frost_inn_cellar', x1: 360, y1: 175, x2: 440, y2: 175, lbl: '隠し階段', secret: true }]
    };

    const TOWER_LAYOUT = {
        w: 1020, h: 440,
        rooms: [
            { id: 'stardust_tower_1f',  label: '🗼 星屑の塔 1F',          x: 34,  y: 66, w: 280, h: 260 },
            { id: 'stardust_tower_2f',  label: '✨ 2F・星紋ワープの迷宮',        x: 370, y: 66, w: 280, h: 260 },
            { id: 'stardust_tower_top', label: '🌟 最上階・星屑の記憶盤',   x: 706, y: 66, w: 280, h: 260 }
        ],
        links: [
            { from: 'stardust_tower_1f', to: 'stardust_tower_2f',  x1: 314, y1: 196, x2: 370, y2: 196, lbl: '2F階段' },
            { from: 'stardust_tower_2f', to: 'stardust_tower_top', x1: 650, y1: 196, x2: 706, y2: 196, lbl: '最上階' }
        ]
    };

    // =========================================================================
    // 1. PRE-RENDERED CRISP PIXEL-ART WORLD CONTINENT CANVAS (OFFSCREEN CACHED)
    // =========================================================================
    let worldBgCanvas = null;

    function buildWorldContinentCanvas() {
        if (worldBgCanvas) return worldBgCanvas;
        const cv = document.createElement('canvas');
        cv.width = WORLD_W;
        cv.height = WORLD_H;
        const c = cv.getContext('2d');
        c.imageSmoothingEnabled = false;

        // 1. Deep retro RPG ocean
        c.fillStyle = '#0e4c85';
        c.fillRect(0, 0, WORLD_W, WORLD_H);
        // Ocean waves pattern
        c.fillStyle = '#1b64a6';
        for (let y = 12; y < WORLD_H; y += 24) {
            for (let x = ((y / 24) % 2) * 28; x < WORLD_W; x += 56) {
                c.fillRect(x, y, 18, 4);
                c.fillRect(x + 6, y + 4, 6, 3);
            }
        }

        // Helper for chunky pixel-stepped land masses
        function drawLandBlob(points, fill, coast) {
            c.save();
            c.beginPath();
            points.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
            c.closePath();
            c.lineWidth = 14; c.strokeStyle = coast; c.lineJoin = 'round'; c.stroke();
            c.fillStyle = fill; c.fill();
            c.restore();
        }

        // Main Central Arcadia Continent (Lush green meadow)
        drawLandBlob([
            [180, 360], [320, 320], [520, 330], [720, 370], [830, 460],
            [805, 580], [640, 610], [440, 615], [270, 585], [160, 490]
        ], '#43943c', '#7dd3fc');

        // North-West Snow Region (Chapter 4 Frost)
        drawLandBlob([
            [90, 95], [270, 85], [355, 200], [315, 340], [165, 345], [85, 240]
        ], '#cbd5e1', '#bae6fd');

        // South-West Desert Continent (Chapter 3 Sahara)
        drawLandBlob([
            [65, 585], [340, 575], [395, 685], [340, 775], [95, 780], [50, 680]
        ], '#d9a45b', '#7dd3fc');

        // South Volcanic Island (Chapter 6 Vulcan)
        drawLandBlob([
            [475, 650], [725, 655], [760, 765], [645, 795], [470, 775], [445, 710]
        ], '#57463e', '#7dd3fc');

        // South-East Ancient Ruins Island (Chapter 5 Ruins)
        drawLandBlob([
            [800, 615], [1075, 600], [1125, 715], [1040, 780], [820, 765], [780, 685]
        ], '#4d7c49', '#7dd3fc');

        // East Sunken Temple Reef (Chapter 2)
        drawLandBlob([
            [895, 425], [975, 430], [985, 505], [900, 515]
        ], '#389683', '#7dd3fc');

        // Far-North Dark Demon Lord Continent (Chapter 7 Vargos)
        drawLandBlob([
            [455, 55], [820, 50], [865, 165], [790, 235], [510, 238], [435, 155]
        ], '#2e1638', '#4c1d95');

        // Rainbow Bridge sea channel hint (between Arcadia north & Demon continent)
        c.fillStyle = 'rgba(250, 204, 21, 0.25)';
        c.fillRect(614, 235, 18, 105);

        // Roads in Arcadia Chapter 1 region
        c.strokeStyle = '#d4b282'; c.lineWidth = 12; c.lineCap = 'round';
        c.beginPath();
        c.moveTo(350, 470); c.lineTo(470, 535); c.lineTo(565, 445);
        c.moveTo(470, 535); c.lineTo(760, 500);
        c.stroke();

        // Decorative pixel forests, mountains, river & castles on continent
        const drawTree = (tx, ty, col = '#236628') => {
            c.fillStyle = '#143d18'; c.fillRect(tx - 9, ty - 10, 18, 14);
            c.fillStyle = col; c.fillRect(tx - 7, ty - 12, 14, 12);
            c.fillStyle = '#6b4226'; c.fillRect(tx - 3, ty + 2, 6, 6);
        };
        const drawMtn = (mx, my, col = '#6b5b4e', cap = '#e2e8f0') => {
            c.fillStyle = '#29221d';
            c.beginPath(); c.moveTo(mx - 18, my + 12); c.lineTo(mx, my - 16); c.lineTo(mx + 18, my + 12); c.closePath(); c.fill();
            c.fillStyle = col;
            c.beginPath(); c.moveTo(mx - 15, my + 10); c.lineTo(mx, my - 13); c.lineTo(mx + 15, my + 10); c.closePath(); c.fill();
            c.fillStyle = cap;
            c.beginPath(); c.moveTo(mx - 5, my - 4); c.lineTo(mx, my - 13); c.lineTo(mx + 5, my - 4); c.closePath(); c.fill();
        };

        // Arcadia forests & northern mountain ridge
        [[255,410],[285,430],[230,480],[290,530],[410,415],[450,430],[510,395],[415,575],[535,565],[640,490],[670,455],[695,535]].forEach(([x,y]) => drawTree(x, y));
        [[300,350],[360,342],[430,348],[495,355],[585,378],[635,392],[530,415]].forEach(([x,y]) => drawMtn(x, y));
        // Snow peaks
        [[145,195],[215,175],[285,220],[135,280]].forEach(([x,y]) => drawMtn(x, y, '#94a3b8', '#ffffff'));
        // Volcano peaks
        [[595,705],[655,690],[700,725]].forEach(([x,y]) => drawMtn(x, y, '#451a03', '#f97316'));
        // Demon continent spires
        [[520,125],[570,165],[710,120],[765,165]].forEach(([x,y]) => drawMtn(x, y, '#1e1026', '#dc2626'));

        // Tiny iconic pixel Castle illustration at Arcadia
        c.fillStyle = '#e2e8f0'; c.fillRect(334, 444, 32, 22);
        c.fillStyle = '#2563eb'; c.fillRect(332, 438, 10, 8); c.fillRect(358, 438, 10, 8); c.fillRect(344, 432, 12, 12);
        c.fillStyle = '#78350f'; c.fillRect(346, 456, 8, 10);

        // Tiny Demon Lord Castle illustration at far north
        c.fillStyle = '#1e1b2e'; c.fillRect(606, 106, 48, 32);
        c.fillStyle = '#991b1b'; c.fillRect(604, 94, 12, 16); c.fillRect(644, 94, 12, 16); c.fillRect(622, 86, 16, 20);
        c.fillStyle = '#facc15'; c.fillRect(627, 122, 6, 12);

        worldBgCanvas = cv;
        return cv;
    }

    // =========================================================================
    // 2. TILE MAP MINI-CANVAS RENDERER (WITH FOG OF WAR!)
    // =========================================================================
    function getMapTileColor(ch, map) {
        if (ch === '.' || ch === 'F') return '#44943e';
        if (ch === ',' || ch === 'Q') return '#cca87b';
        if (ch === '_' || ch === '=') return '#8f6038';
        if (ch === ':') return '#5c524a';
        if (ch === 'i') return '#7dd3fc';
        if (ch === 'o') return '#2dd4bf';
        if (ch === '~') return map.id === 'fountain_abyss_vault' ? '#365314' : (map.id.startsWith('astral_ex_') ? '#1e1042' : (map.id.startsWith('frost_ex_') ? '#0c2342' : (map.id.startsWith('desert_ex_') ? '#92400e' : ((map.id.startsWith('demon_castle') || map.id.startsWith('abyss_ex_') || map.id === 'field_ch7_east') ? '#581c87' : ((map.id.startsWith('lava_cave') || map.id === 'vulcan_village' || map.id === 'field_ch6_east' || map.id.startsWith('vulcan_ex_')) ? '#ea580c' : (map.id === 'arcadia_castle_balcony' ? '#38bdf8' : '#1d75c2'))))));
        if (ch === '#' || ch === '^') return '#1c4f24';
        if (ch === 'R') return '#b91c1c';
        if (ch === 'W' || ch === 'X' || ch === 'J') return '#334155';
        if (ch === 'D' || ch === 'E' || ch === 'S' || ch === 'U') return '#38bdf8';
        if (ch === 'G') return '#f43f5e';
        if (ch === 'O' || ch === 'I') return '#7dd3fc';
        if (ch === 'C' || ch === 'H' || ch === 'B' || ch === 'K' || ch === 'T' || ch === 'M' || ch === 'V' || ch === 'A') return '#b45309';
        return '#475569';
    }

    function drawExploredTileMap(c, mapId, ox, oy, cell, state, getTileCharFn, allMaps, npcRuntime, isNpcActiveFn, frameCount, usePixelArt) {
        const map = allMaps[mapId];
        if (!map) return;
        const rows = map.grid, H = rows.length, W = rows[0].length;
        const exploredSet = new Set((state.explored && state.explored[mapId]) || []);
        const PX = window.DQ_PIXEL;

        c.imageSmoothingEnabled = false;
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const px = ox + x * cell, py = oy + y * cell;
                if (!exploredSet.has(x + ',' + y)) {
                    c.fillStyle = '#04060d';
                    c.fillRect(px, py, cell, cell);
                    continue;
                }
                const ch = getTileCharFn(map, x, y);
                if (usePixelArt && PX && cell >= 14) {
                    PX.drawPixelTile(c, ch, map, x, y, cell, frameCount);
                } else {
                    c.fillStyle = getMapTileColor(ch, map);
                    c.fillRect(px, py, cell, cell);
                }
            }
        }

        // Unopened chests in explored tiles
        if (map.chests) {
            map.chests.forEach((ch) => {
                if (!state.openedChests[ch.id] && exploredSet.has(ch.x + ',' + ch.y)) {
                    c.fillStyle = '#fde047';
                    c.strokeStyle = '#18181b'; c.lineWidth = 1.2;
                    c.fillRect(ox + ch.x * cell + 2, oy + ch.y * cell + 2, Math.max(4, cell - 4), Math.max(4, cell - 4));
                    c.strokeRect(ox + ch.x * cell + 2, oy + ch.y * cell + 2, Math.max(4, cell - 4), Math.max(4, cell - 4));
                }
            });
        }

        // NPCs if this is the active map
        if (state.mapId === mapId && npcRuntime) {
            npcRuntime.forEach((rt) => {
                if (!isNpcActiveFn(rt.def)) return;
                if (!exploredSet.has(Math.round(rt.x) + ',' + Math.round(rt.y))) return;
                c.fillStyle = '#4ade80';
                c.strokeStyle = '#052e16'; c.lineWidth = 1;
                c.beginPath();
                c.arc(ox + (rt.x + 0.5) * cell, oy + (rt.y + 0.5) * cell, Math.max(2.5, cell * 0.24), 0, Math.PI * 2);
                c.fill(); c.stroke();
            });
        }

        // Pulsing Current Location Marker if player is in this map!
        if (state.mapId === mapId) {
            const cx = ox + (state.px + 0.5) * cell;
            const cy = oy + (state.py + 0.5) * cell;
            drawPlayerPin(c, cx, cy, frameCount, cell >= 18);
        }
    }

    function drawPlayerPin(c, x, y, frameCount, showLabel) {
        const pulse = 1 + Math.sin(frameCount * 0.16) * 0.22;
        c.save();
        // Outer glow ring
        c.strokeStyle = '#fde047';
        c.lineWidth = 2.5;
        c.globalAlpha = 0.85;
        c.beginPath(); c.arc(x, y, 10 * pulse, 0, Math.PI * 2); c.stroke();
        c.globalAlpha = 1;
        // Red-white pin core
        c.fillStyle = '#ef4444'; c.strokeStyle = '#ffffff'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(x, y, 6.5, 0, Math.PI * 2); c.fill(); c.stroke();
        if (showLabel) {
            c.font = '900 10px "Hiragino Kaku Gothic ProN", sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'bottom';
            const txt = '📍現在地';
            const tw = c.measureText(txt).width + 10;
            c.fillStyle = 'rgba(153, 27, 27, 0.92)';
            c.strokeStyle = '#fef08a'; c.lineWidth = 1.5;
            c.beginPath(); c.roundRect(x - tw * 0.5, y - 27, tw, 16, 4); c.fill(); c.stroke();
            c.fillStyle = '#fef08a';
            c.fillText(txt, x, y - 13);
        }
        c.restore();
    }

    // =========================================================================
    // 3. INTERACTIVE VIEWER STATE & NAVIGATION STACK
    // =========================================================================
    const mv = {
        active: false,
        stack: [], // [{ level: 'world'|'town'|'castle'|'dungeon'|'inn'|'room', id, label }]
        camX: 0, camY: 0,
        contentW: WORLD_W, contentH: WORLD_H,
        hotspots: [], // [{ x, y, w, h, visited, label, drill, hint }]
        statusMsg: '',
        dragging: false,
        dragStartX: 0, dragStartY: 0, dragCamX: 0, dragCamY: 0, dragMoved: 0,
        padDirs: { up: false, down: false, left: false, right: false },
        ctxRef: null,
        deps: null
    };

    function isAnyMapVisited(mapIds, state) {
        const v = (state && state.visitedMaps) || {};
        return mapIds.some((id) => !!v[id] || state.mapId === id);
    }

    function currentNode() {
        return mv.stack[mv.stack.length - 1] || { level: 'world', id: 'world', label: '全体マップ' };
    }

    function clampCam() {
        const maxX = Math.max(0, mv.contentW - VIEW_W);
        const maxY = Math.max(0, mv.contentH - VIEW_H);
        mv.camX = Math.max(0, Math.min(maxX, mv.camX));
        mv.camY = Math.max(0, Math.min(maxY, mv.camY));
    }

    function centerCamOn(wx, wy) {
        mv.camX = Math.round(wx - VIEW_W * 0.5);
        mv.camY = Math.round(wy - VIEW_H * 0.5);
        clampCam();
    }

    function computeContentSizeAndCenter() {
        const cur = currentNode();
        const { state, allMaps } = mv.deps;
        if (cur.level === 'world') {
            mv.contentW = WORLD_W; mv.contentH = WORLD_H;
            const pNode = WORLD_NODES.find((n) => n.maps.includes(state.mapId)) || WORLD_NODES[0];
            centerCamOn(pNode.x, pNode.y);
        } else if (cur.level === 'town' || cur.level === 'porto' || cur.level === 'sahara' || cur.level === 'frost' || cur.level === 'ruins' || cur.level === 'vulcan') {
            const m = allMaps[cur.id];
            const hsList = cur.level === 'porto' ? PORTO_HOTSPOTS : (cur.level === 'sahara' ? SAHARA_HOTSPOTS : (cur.level === 'frost' ? FROST_HOTSPOTS : (cur.level === 'ruins' ? RUINS_HOTSPOTS : (cur.level === 'vulcan' ? VULCAN_HOTSPOTS : TOWN_HOTSPOTS))));
            const cell = 24;
            mv.contentW = Math.max(VIEW_W, m.grid[0].length * cell + 40);
            mv.contentH = Math.max(VIEW_H, m.grid.length * cell + 40);
            if (state.mapId === cur.id) {
                centerCamOn(20 + state.px * cell, 20 + state.py * cell);
            } else {
                const hs = hsList.find((h) => h.maps.includes(state.mapId));
                if (hs) centerCamOn(20 + (hs.tx + hs.tw * 0.5) * cell, 20 + (hs.ty + hs.th * 0.5) * cell);
                else centerCamOn(mv.contentW * 0.5, mv.contentH * 0.5);
            }
        } else if (cur.level === 'temple' || cur.level === 'pyramid' || cur.level === 'pinn' || cur.level === 'icecastle' || cur.level === 'finn' || cur.level === 'tower' || cur.level === 'lava' || cur.level === 'demon' || cur.level === 'desert_ex' || cur.level === 'frost_ex' || cur.level === 'astral_ex' || cur.level === 'vulcan_ex' || cur.level === 'abyss_ex') {
            const lay = cur.level === 'temple' ? TEMPLE_LAYOUT : (cur.level === 'pyramid' ? PYRAMID_LAYOUT : (cur.level === 'pinn' ? PINN_LAYOUT : (cur.level === 'icecastle' ? ICECASTLE_LAYOUT : (cur.level === 'finn' ? FINN_LAYOUT : (cur.level === 'lava' ? LAVA_LAYOUT : (cur.level === 'demon' ? DEMON_LAYOUT : (cur.level === 'desert_ex' ? DESERT_EX_LAYOUT : (cur.level === 'frost_ex' ? FROST_EX_LAYOUT : (cur.level === 'astral_ex' ? ASTRAL_EX_LAYOUT : (cur.level === 'vulcan_ex' ? VULCAN_EX_LAYOUT : (cur.level === 'abyss_ex' ? ABYSS_EX_LAYOUT : TOWER_LAYOUT)))))))))));
            mv.contentW = lay.w; mv.contentH = lay.h;
            const rm = lay.rooms.find((r) => r.id === state.mapId) || lay.rooms[0];
            centerCamOn(rm.x + rm.w * 0.5, rm.y + rm.h * 0.5);
        } else if (cur.level === 'castle') {
            mv.contentW = CASTLE_LAYOUT.w; mv.contentH = CASTLE_LAYOUT.h;
            const rm = CASTLE_LAYOUT.rooms.find((r) => r.id === state.mapId) || CASTLE_LAYOUT.rooms[4];
            centerCamOn(rm.x + rm.w * 0.5, rm.y + rm.h * 0.5);
        } else if (cur.level === 'field1') {
            mv.contentW = FIELD1_LAYOUT.w; mv.contentH = FIELD1_LAYOUT.h;
            const rm = FIELD1_LAYOUT.rooms.find((r) => r.id === state.mapId) || FIELD1_LAYOUT.rooms[3];
            centerCamOn(rm.x + rm.w * 0.5, rm.y + rm.h * 0.5);
        } else if (cur.level === 'dungeon') {
            mv.contentW = CAVE_LAYOUT.w; mv.contentH = CAVE_LAYOUT.h;
            const rm = CAVE_LAYOUT.rooms.find((r) => r.id === state.mapId) || CAVE_LAYOUT.rooms[0];
            centerCamOn(rm.x + rm.w * 0.5, rm.y + rm.h * 0.5);
        } else if (cur.level === 'inn') {
            mv.contentW = INN_LAYOUT.w; mv.contentH = INN_LAYOUT.h;
            const rm = INN_LAYOUT.rooms.find((r) => r.id === state.mapId) || INN_LAYOUT.rooms[0];
            centerCamOn(rm.x + rm.w * 0.5, rm.y + rm.h * 0.5);
        } else if (cur.level === 'room') {
            const m = allMaps[cur.id];
            const cell = 26;
            mv.contentW = Math.max(VIEW_W, m.grid[0].length * cell + 48);
            mv.contentH = Math.max(VIEW_H, m.grid.length * cell + 48);
            if (state.mapId === cur.id) centerCamOn(24 + state.px * cell, 24 + state.py * cell);
            else centerCamOn(mv.contentW * 0.5, mv.contentH * 0.5);
        }
    }

    function updateHeaderUI() {
        const bc = document.getElementById('wm-breadcrumbs');
        const st = document.getElementById('wm-status');
        const backBtn = document.getElementById('wm-back-btn');
        if (bc) {
            bc.innerHTML = mv.stack.map((item, idx) => {
                const isLast = idx === mv.stack.length - 1;
                return `<button type="button" class="tab-btn ${isLast ? 'active' : ''}" onclick="DQ_MAP_VIEWER.popTo(${idx})">${item.label}</button>`;
            }).join('<span style="color:#64748b;font-weight:900;">▶</span>');
        }
        if (backBtn) backBtn.disabled = (mv.stack.length <= 1);
        if (st && mv.deps) {
            const curMap = mv.deps.allMaps[mv.deps.state.mapId];
            const visCnt = WORLD_NODES.filter((nd) => isAnyMapVisited(nd.maps, mv.deps.state)).length;
            const progTxt = visCnt >= WORLD_NODES.length
                ? `🌟 全${WORLD_NODES.length}エリア踏破・世界の雲が完全に晴れた！`
                : `🗺 踏破エリア：${visCnt}/${WORLD_NODES.length}`;
            st.textContent = mv.statusMsg || `${progTxt} ／ 📍 現在地：${curMap ? curMap.name : ''} ／ タップで詳細へ`;
        }
    }

    function mountMapDOM(bodyEl) {
        bodyEl.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:6px;height:100%;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                    <div id="wm-breadcrumbs" style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;"></div>
                    <div style="display:flex;gap:5px;">
                        <button type="button" class="dq-btn sm" id="wm-back-btn" onclick="DQ_MAP_VIEWER.goBack()">◀ 1つ戻る</button>
                        <button type="button" class="dq-btn gold sm" onclick="DQ_MAP_VIEWER.focusCurrent()">📍 現在地へ</button>
                    </div>
                </div>
                <div style="position:relative;flex:1;min-height:140px;background:#04060d;border:2px solid #475569;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;">
                    <canvas id="wm-canvas" width="${VIEW_W}" height="${VIEW_H}" style="width:100%;height:100%;display:block;cursor:grab;touch-action:none;"></canvas>
                    <div id="wm-dpad-zone" style="position:absolute;left:8px;bottom:8px;display:grid;grid-template-columns:repeat(3,30px);grid-template-rows:repeat(3,30px);gap:2px;opacity:0.88;touch-action:none;">
                        <div></div><button type="button" class="pad-btn" id="wmp-up" style="font-size:11px;">▲</button><div></div>
                        <button type="button" class="pad-btn" id="wmp-left" style="font-size:11px;">◀</button><div></div><button type="button" class="pad-btn" id="wmp-right" style="font-size:11px;">▶</button>
                        <div></div><button type="button" class="pad-btn" id="wmp-down" style="font-size:11px;">▼</button><div></div>
                    </div>
                </div>
                <div id="wm-status" style="font-size:11px;color:#cbd5e1;background:#0f172a;border:1px solid #334155;border-radius:6px;padding:4px 9px;"></div>
            </div>`;

        const cv = document.getElementById('wm-canvas');
        mv.ctxRef = cv.getContext('2d');

        // Pointer drag + tap drill-down!
        const getLocal = (ev) => {
            const rect = cv.getBoundingClientRect();
            return {
                x: (ev.clientX - rect.left) * (VIEW_W / rect.width),
                y: (ev.clientY - rect.top) * (VIEW_H / rect.height)
            };
        };
        cv.addEventListener('pointerdown', (ev) => {
            ev.preventDefault();
            cv.setPointerCapture(ev.pointerId);
            const pt = getLocal(ev);
            mv.dragging = true;
            mv.dragStartX = pt.x; mv.dragStartY = pt.y;
            mv.dragCamX = mv.camX; mv.dragCamY = mv.camY;
            mv.dragMoved = 0;
            cv.style.cursor = 'grabbing';
        });
        cv.addEventListener('pointermove', (ev) => {
            if (!mv.dragging) return;
            const pt = getLocal(ev);
            const dx = pt.x - mv.dragStartX, dy = pt.y - mv.dragStartY;
            mv.dragMoved = Math.max(mv.dragMoved, Math.hypot(dx, dy));
            mv.camX = mv.dragCamX - dx;
            mv.camY = mv.dragCamY - dy;
            clampCam();
        });
        const endDrag = (ev) => {
            if (!mv.dragging) return;
            mv.dragging = false;
            cv.style.cursor = 'grab';
            if (mv.dragMoved < 9) {
                const pt = getLocal(ev);
                handleMapTap(pt.x + mv.camX, pt.y + mv.camY);
            }
        };
        cv.addEventListener('pointerup', endDrag);
        cv.addEventListener('pointercancel', endDrag);

        // Mini D-pad inside map viewport (slide-responsive continuous touch/pointer tracking)
        const wmZone = document.getElementById('wm-dpad-zone');
        if (wmZone) {
            const wmBtns = {
                up: document.getElementById('wmp-up'), down: document.getElementById('wmp-down'),
                left: document.getElementById('wmp-left'), right: document.getElementById('wmp-right')
            };
            let wmPid = null;
            const setWmDirs = (dx, dy) => {
                const dist = Math.hypot(dx, dy);
                const on = dist >= 8;
                const next = {
                    right: on && dx > 6, left: on && dx < -6,
                    down: on && dy > 6, up: on && dy < -6
                };
                ['up', 'down', 'left', 'right'].forEach((d) => {
                    mv.padDirs[d] = !!next[d];
                    if (wmBtns[d]) wmBtns[d].classList.toggle('active', !!next[d]);
                });
            };
            const clearWmDirs = () => {
                ['up', 'down', 'left', 'right'].forEach((d) => {
                    mv.padDirs[d] = false;
                    if (wmBtns[d]) wmBtns[d].classList.remove('active');
                });
            };
            const updateWmPt = (cx0, cy0) => {
                const r = wmZone.getBoundingClientRect();
                setWmDirs(cx0 - (r.left + r.width * 0.5), cy0 - (r.top + r.height * 0.5));
            };
            wmZone.addEventListener('pointerdown', (e) => {
                e.preventDefault(); wmPid = e.pointerId;
                try { wmZone.setPointerCapture(e.pointerId); } catch (_) {}
                updateWmPt(e.clientX, e.clientY);
            });
            wmZone.addEventListener('pointermove', (e) => {
                if (wmPid === null || e.pointerId !== wmPid) return;
                e.preventDefault(); updateWmPt(e.clientX, e.clientY);
            });
            const endWm = (e) => { if (wmPid === null || e.pointerId !== wmPid) return; wmPid = null; clearWmDirs(); };
            wmZone.addEventListener('pointerup', endWm);
            wmZone.addEventListener('pointercancel', endWm);
        }
    }

    function handleMapTap(wx, wy) {
        if (!mv.active || !mv.deps) return;
        for (let i = 0; i < mv.hotspots.length; i++) {
            const h = mv.hotspots[i];
            if (wx >= h.x && wx <= h.x + h.w && wy >= h.y && wy <= h.y + h.h) {
                if (!h.visited) {
                    mv.deps.audio.cancel();
                    mv.statusMsg = '🔒 ？？？ — まだ訪れたことがない未踏破エリアです。実際に足を運ぶとマップに記録されます！';
                    updateHeaderUI();
                    return;
                }
                if (h.drill) {
                    mv.deps.audio.confirm();
                    mv.statusMsg = '';
                    mv.stack.push(h.drill);
                    computeContentSizeAndCenter();
                    updateHeaderUI();
                    return;
                }
            }
        }
    }

    function drawMultiRoomLayout(c, layout, titleText, frameCount) {
        const { state, allMaps, getTileChar, npcRuntime, isNpcActive } = mv.deps;
        // Blueprint background
        c.fillStyle = '#080e1e';
        c.fillRect(0, 0, layout.w, layout.h);
        c.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        c.lineWidth = 1;
        for (let x = 0; x < layout.w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, layout.h); c.stroke(); }
        for (let y = 0; y < layout.h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(layout.w, y); c.stroke(); }

        // Connecting corridor / staircase lines
        layout.links.forEach((lk) => {
            const v1 = isAnyMapVisited([lk.from], state);
            const v2 = isAnyMapVisited([lk.to], state);
            if (lk.secret && !v2) return; // 隠し部屋への線は発見するまで非表示！
            c.save();
            c.strokeStyle = (v1 && v2) ? '#38bdf8' : '#334155';
            c.lineWidth = 4;
            if (!v2) c.setLineDash([6, 6]);
            c.beginPath(); c.moveTo(lk.x1, lk.y1); c.lineTo(lk.x2, lk.y2); c.stroke();
            c.setLineDash([]);
            if (v1 && v2) {
                const mx = (lk.x1 + lk.x2) * 0.5, my = (lk.y1 + lk.y2) * 0.5;
                c.font = '900 10px "Hiragino Kaku Gothic ProN", sans-serif';
                c.textAlign = 'center'; c.textBaseline = 'middle';
                const tw = c.measureText(lk.lbl).width + 10;
                c.fillStyle = '#0f172a'; c.strokeStyle = '#38bdf8'; c.lineWidth = 1.4;
                c.beginPath(); c.roundRect(mx - tw * 0.5, my - 9, tw, 18, 4); c.fill(); c.stroke();
                c.fillStyle = '#bae6fd'; c.fillText(lk.lbl, mx, my);
            }
            c.restore();
        });

        // Each Room Panel (Explored tile map inside OR pitch-black ？？？ if unvisited!)
        mv.hotspots = [];
        layout.rooms.forEach((rm) => {
            const visited = isAnyMapVisited([rm.id], state);
            const isHere = (state.mapId === rm.id);
            const m = allMaps[rm.id];

            c.save();
            c.fillStyle = visited ? '#0c1428' : '#03050a';
            c.strokeStyle = isHere ? '#fde047' : (visited ? '#38bdf8' : '#1e293b');
            c.lineWidth = isHere ? 3.5 : 2;
            c.beginPath(); c.roundRect(rm.x, rm.y, rm.w, rm.h, 10); c.fill(); c.stroke();

            if (!visited) {
                // 未踏破ルーム：真っ黒＋？？？表示！
                c.fillStyle = '#020408';
                c.fillRect(rm.x + 6, rm.y + 6, rm.w - 12, rm.h - 12);
                c.font = '900 18px "Hiragino Kaku Gothic ProN", sans-serif';
                c.textAlign = 'center'; c.textBaseline = 'middle';
                c.fillStyle = '#475569';
                c.fillText('？？？', rm.x + rm.w * 0.5, rm.y + rm.h * 0.5 - 6);
                c.font = '700 10px "Hiragino Kaku Gothic ProN", sans-serif';
                c.fillStyle = '#334155';
                c.fillText('未探索', rm.x + rm.w * 0.5, rm.y + rm.h * 0.5 + 14);
            } else if (m) {
                // 部屋名ヘッダー
                c.font = '900 12px "Hiragino Kaku Gothic ProN", sans-serif';
                c.textAlign = 'left'; c.textBaseline = 'top';
                c.fillStyle = isHere ? '#fde047' : '#e2e8f0';
                c.fillText(rm.label + (isHere ? ' ★現在地' : ''), rm.x + 10, rm.y + 7);

                // 実際の部屋タイルマップを枠内にフィット描画（未踏破マスは黒塗り！）
                const mw = m.grid[0].length, mh = m.grid.length;
                const innerW = rm.w - 18, innerH = rm.h - 32;
                const cell = Math.max(5, Math.min(Math.floor(innerW / mw), Math.floor(innerH / mh), 15));
                const ox = rm.x + Math.floor((rm.w - mw * cell) * 0.5);
                const oy = rm.y + 26 + Math.floor((innerH - mh * cell) * 0.5);
                drawExploredTileMap(c, rm.id, ox, oy, cell, state, getTileChar, allMaps, npcRuntime, isNpcActive, frameCount, false);
            }
            c.restore();

            mv.hotspots.push({
                x: rm.x, y: rm.y, w: rm.w, h: rm.h,
                visited,
                label: visited ? rm.label : '？？？',
                drill: visited ? { level: 'room', id: rm.id, label: rm.label } : null
            });
        });
    }

    function renderCurrentMap(frameCount) {
        if (!mv.active || !mv.ctxRef || !mv.deps) return;
        const c = mv.ctxRef;
        const { state, allMaps, getTileChar, npcRuntime, isNpcActive } = mv.deps;
        const cur = currentNode();

        c.fillStyle = '#04060d';
        c.fillRect(0, 0, VIEW_W, VIEW_H);

        c.save();
        c.translate(-Math.round(mv.camX), -Math.round(mv.camY));
        mv.hotspots = [];

        if (cur.level === 'world') {
            // === LEVEL 0: アルカディア大陸 全体マップ（Fog of War 黒塗り＋？？？！） ===
            const bg = buildWorldContinentCanvas();
            c.drawImage(bg, 0, 0);

            // Cached Fog of War overlay canvas (★全エリア踏破で黒い雲・靄を完全消去!!)
            const visFlags = WORLD_NODES.map((nd) => isAnyMapVisited(nd.maps, state));
            const allWorldVisited = visFlags.every(Boolean);
            const visSig = visFlags.map((v) => v ? '1' : '0').join('');
            if (!allWorldVisited) {
                if (!mv._fogCv || mv._fogSig !== visSig) {
                    mv._fogSig = visSig;
                    if (!mv._fogCv) {
                        mv._fogCv = document.createElement('canvas');
                        mv._fogCv.width = WORLD_W; mv._fogCv.height = WORLD_H;
                    }
                    const fc = mv._fogCv.getContext('2d');
                    fc.globalCompositeOperation = 'source-over';
                    fc.clearRect(0, 0, WORLD_W, WORLD_H);
                    fc.fillStyle = '#04060d';
                    fc.fillRect(0, 0, WORLD_W, WORLD_H);
                    fc.globalCompositeOperation = 'destination-out';
                    WORLD_NODES.forEach((nd, idxN) => {
                        if (!visFlags[idxN]) return;
                        const g = fc.createRadialGradient(nd.x, nd.y, nd.r * 0.88, nd.x, nd.y, nd.r * 1.52);
                        g.addColorStop(0, 'rgba(0,0,0,1)');
                        g.addColorStop(0.75, 'rgba(0,0,0,0.92)');
                        g.addColorStop(1, 'rgba(0,0,0,0)');
                        fc.fillStyle = g;
                        fc.beginPath(); fc.arc(nd.x, nd.y, nd.r * 1.52, 0, Math.PI * 2); fc.fill();
                    });
                }
                c.drawImage(mv._fogCv, 0, 0);
            } else {
                mv._fogSig = visSig;
            }

            // Draw Landmark Pins & Labels (Visited = bright clickable badge / Unvisited = dark ？？？)
            WORLD_NODES.forEach((nd) => {
                const visited = isAnyMapVisited(nd.maps, state);
                const isHere = nd.maps.includes(state.mapId);
                c.save();
                if (!visited) {
                    // 未踏破エリア：黒塗り上に『？？？』ラベル
                    c.fillStyle = '#0a0f1e';
                    c.strokeStyle = '#334155'; c.lineWidth = 1.5;
                    c.beginPath(); c.roundRect(nd.x - 36, nd.y - 13, 72, 26, 7); c.fill(); c.stroke();
                    c.font = '900 12px "Hiragino Kaku Gothic ProN", sans-serif';
                    c.textAlign = 'center'; c.textBaseline = 'middle';
                    c.fillStyle = '#64748b';
                    c.fillText('？？？', nd.x, nd.y);
                    mv.hotspots.push({ x: nd.x - 42, y: nd.y - 20, w: 84, h: 40, visited: false, label: '？？？', drill: null });
                } else {
                    // 訪問済みエリア：タップで詳細マップへドリルダウン！
                    const pulse = isHere ? (1 + Math.sin(frameCount * 0.15) * 0.12) : 1;
                    c.fillStyle = isHere ? 'rgba(250, 204, 21, 0.28)' : 'rgba(56, 189, 248, 0.20)';
                    c.strokeStyle = isHere ? '#fde047' : '#38bdf8'; c.lineWidth = 2.2;
                    c.beginPath(); c.arc(nd.x, nd.y, 24 * pulse, 0, Math.PI * 2); c.fill(); c.stroke();

                    c.font = '18px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                    c.fillText(nd.icon, nd.x, nd.y);

                    const lbl = `${nd.name} ▸`;
                    c.font = '900 12px "Hiragino Kaku Gothic ProN", sans-serif';
                    const tw = c.measureText(lbl).width + 16;
                    c.fillStyle = isHere ? 'rgba(30, 58, 138, 0.96)' : 'rgba(8, 12, 26, 0.92)';
                    c.strokeStyle = isHere ? '#fde047' : '#93c5fd'; c.lineWidth = 1.8;
                    c.beginPath(); c.roundRect(nd.x - tw * 0.5, nd.y + 24, tw, 22, 6); c.fill(); c.stroke();
                    c.fillStyle = isHere ? '#fef08a' : '#f8fafc';
                    c.fillText(lbl, nd.x, nd.y + 35);

                    if (isHere) drawPlayerPin(c, nd.x, nd.y - 22, frameCount, true);

                    mv.hotspots.push({
                        x: nd.x - Math.max(36, tw * 0.5), y: nd.y - 28,
                        w: Math.max(72, tw), h: 78,
                        visited: true, label: nd.name, drill: nd.drill
                    });
                }
                c.restore();
            });
        } else if (cur.level === 'town' || cur.level === 'porto' || cur.level === 'sahara' || cur.level === 'frost' || cur.level === 'ruins' || cur.level === 'vulcan') {
            const m = allMaps[cur.id];
            const hsList = cur.level === 'porto' ? PORTO_HOTSPOTS : (cur.level === 'sahara' ? SAHARA_HOTSPOTS : (cur.level === 'frost' ? FROST_HOTSPOTS : (cur.level === 'ruins' ? RUINS_HOTSPOTS : (cur.level === 'vulcan' ? VULCAN_HOTSPOTS : TOWN_HOTSPOTS))));
            const cell = 24;
            const ox = Math.max(20, Math.floor((mv.contentW - m.grid[0].length * cell) * 0.5));
            const oy = Math.max(20, Math.floor((mv.contentH - m.grid.length * cell) * 0.5));
            const exploredSet = new Set((state.explored && state.explored[cur.id]) || []);
            drawExploredTileMap(c, cur.id, ox, oy, cell, state, getTileChar, allMaps, npcRuntime, isNpcActive, frameCount, true);

            hsList.forEach((hs) => {
                const bx = ox + hs.tx * cell, by = oy + hs.ty * cell, bw = hs.tw * cell, bh = hs.th * cell;
                const visited = isAnyMapVisited(hs.maps, state);
                const isHere = hs.maps.includes(state.mapId);
                // Check if exterior of building is even explored in town
                const cxTile = Math.floor(hs.tx + hs.tw * 0.5), cyTile = Math.floor(hs.ty + hs.th * 0.5);
                const extSeen = visited || exploredSet.has(cxTile + ',' + cyTile) || exploredSet.has(cxTile + ',' + (cyTile + 1));
                if (!extSeen) return;

                c.save();
                c.strokeStyle = isHere ? '#fde047' : (visited ? '#38bdf8' : '#475569');
                c.lineWidth = isHere ? 3 : 2;
                c.fillStyle = isHere ? 'rgba(250, 204, 21, 0.16)' : (visited ? 'rgba(56, 189, 248, 0.12)' : 'rgba(4, 6, 13, 0.72)');
                c.beginPath(); c.roundRect(bx, by, bw, bh, 6); c.fill(); c.stroke();

                const lbl = visited ? `${hs.icon} ${hs.label} ▸` : '？？？';
                c.font = '900 11px "Hiragino Kaku Gothic ProN", sans-serif';
                c.textAlign = 'center'; c.textBaseline = 'middle';
                const tw = c.measureText(lbl).width + 12;
                const lx = bx + bw * 0.5, ly = by + bh * 0.5;
                c.fillStyle = visited ? (isHere ? 'rgba(30, 58, 138, 0.95)' : 'rgba(8, 12, 26, 0.90)') : 'rgba(4, 6, 13, 0.94)';
                c.strokeStyle = isHere ? '#fde047' : (visited ? '#93c5fd' : '#475569'); c.lineWidth = 1.4;
                c.beginPath(); c.roundRect(lx - tw * 0.5, ly - 10, tw, 20, 5); c.fill(); c.stroke();
                c.fillStyle = visited ? (isHere ? '#fef08a' : '#f8fafc') : '#64748b';
                c.fillText(lbl, lx, ly);

                if (isHere) drawPlayerPin(c, lx, by - 4, frameCount, true);
                c.restore();

                mv.hotspots.push({ x: bx, y: by, w: bw, h: bh, visited, label: lbl, drill: hs.drill });
            });
        } else if (cur.level === 'castle') {
            drawMultiRoomLayout(c, CASTLE_LAYOUT, 'アルカディア城 内部構造', frameCount);
        } else if (cur.level === 'field1') {
            drawMultiRoomLayout(c, FIELD1_LAYOUT, 'アルカディア大草原 周辺マップ', frameCount);
        } else if (cur.level === 'dungeon') {
            drawMultiRoomLayout(c, CAVE_LAYOUT, '試練の洞窟 構造', frameCount);
        } else if (cur.level === 'inn') {
            drawMultiRoomLayout(c, INN_LAYOUT, '宿屋『星見の寝屋』構造', frameCount);
        } else if (cur.level === 'pinn') {
            drawMultiRoomLayout(c, PINN_LAYOUT, '宿屋『潮風の寝屋』構造', frameCount);
        } else if (cur.level === 'temple') {
            drawMultiRoomLayout(c, TEMPLE_LAYOUT, '水没の古神殿 構造', frameCount);
        } else if (cur.level === 'pyramid') {
            drawMultiRoomLayout(c, PYRAMID_LAYOUT, '盗賊王のピラミッド 構造', frameCount);
        } else if (cur.level === 'icecastle') {
            drawMultiRoomLayout(c, ICECASTLE_LAYOUT, '凍てつく古城 構造', frameCount);
        } else if (cur.level === 'finn') {
            drawMultiRoomLayout(c, FINN_LAYOUT, '白銀の炉端宿 構造', frameCount);
        } else if (cur.level === 'tower') {
            drawMultiRoomLayout(c, TOWER_LAYOUT, '眠れる星屑の塔 構造', frameCount);
        } else if (cur.level === 'lava') {
            drawMultiRoomLayout(c, LAVA_LAYOUT, '灼熱の熔岩洞 構造', frameCount);
        } else if (cur.level === 'demon') {
            drawMultiRoomLayout(c, DEMON_LAYOUT, '漆黒の魔王城 構造', frameCount);
        } else if (cur.level === 'desert_ex') {
            drawMultiRoomLayout(c, DESERT_EX_LAYOUT, '☠ 滅砂の禁忌迷宮 構造', frameCount);
        } else if (cur.level === 'frost_ex') {
            drawMultiRoomLayout(c, FROST_EX_LAYOUT, '❄️ 極北峠・零度の蒼鏡宮 構造', frameCount);
        } else if (cur.level === 'astral_ex') {
            drawMultiRoomLayout(c, ASTRAL_EX_LAYOUT, '🌌 星墜断崖・虚空の星暦神殿 構造', frameCount);
        } else if (cur.level === 'vulcan_ex') {
            drawMultiRoomLayout(c, VULCAN_EX_LAYOUT, '🔥 溶岩外縁・紅蓮の鍛冶神殿 構造', frameCount);
        } else if (cur.level === 'abyss_ex') {
            drawMultiRoomLayout(c, ABYSS_EX_LAYOUT, '🌑 黒曜岬・終焉の境界聖域 構造', frameCount);
        } else if (cur.level === 'room') {
            // === LEVEL 2/3: 部屋・草原・ダンジョン階層の拡大詳細マップ ===
            const m = allMaps[cur.id];
            if (m) {
                const cell = 26;
                const ox = Math.max(24, Math.floor((mv.contentW - m.grid[0].length * cell) * 0.5));
                const oy = Math.max(24, Math.floor((mv.contentH - m.grid.length * cell) * 0.5));
                drawExploredTileMap(c, cur.id, ox, oy, cell, state, getTileChar, allMaps, npcRuntime, isNpcActive, frameCount, true);
            }
        }

        c.restore();

        // Subtle viewport edge scroll arrows when off-screen content exists!
        c.save();
        c.font = '900 16px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = 'rgba(253, 224, 71, 0.80)';
        if (mv.camX > 4) c.fillText('◀', 14, VIEW_H * 0.5);
        if (mv.camX < mv.contentW - VIEW_W - 4) c.fillText('▶', VIEW_W - 14, VIEW_H * 0.5);
        if (mv.camY > 4) c.fillText('▲', VIEW_W * 0.5, 14);
        if (mv.camY < mv.contentH - VIEW_H - 4) c.fillText('▼', VIEW_W * 0.5, VIEW_H - 14);
        c.restore();
    }

    // =========================================================================
    // 4. PUBLIC API (CALLED BY ENGINE.JS)
    // =========================================================================
    window.DQ_MAP_VIEWER = {
        open(bodyEl, deps) {
            mv.deps = deps;
            mv.active = true;
            mv.statusMsg = '';
            mv.padDirs = { up: false, down: false, left: false, right: false };
            // Always start at Level 0 (アルカディア大陸 全体マップ) centered on player's current region!
            mv.stack = [{ level: 'world', id: 'world', label: '🌍 全体マップ' }];
            mountMapDOM(bodyEl);
            computeContentSizeAndCenter();
            updateHeaderUI();
            renderCurrentMap(0);
        },
        close() {
            mv.active = false;
            mv.dragging = false;
            mv.padDirs = { up: false, down: false, left: false, right: false };
        },
        isActive() { return mv.active; },
        popTo(idx) {
            if (!mv.active || idx < 0 || idx >= mv.stack.length) return;
            mv.deps.audio.blip();
            mv.stack = mv.stack.slice(0, idx + 1);
            mv.statusMsg = '';
            computeContentSizeAndCenter();
            updateHeaderUI();
        },
        goBack() {
            if (!mv.active || mv.stack.length <= 1) return;
            mv.deps.audio.cancel();
            mv.stack.pop();
            mv.statusMsg = '';
            computeContentSizeAndCenter();
            updateHeaderUI();
        },
        focusCurrent() {
            if (!mv.active || !mv.deps) return;
            mv.deps.audio.blip();
            const mapId = mv.deps.state.mapId;
            const cur = currentNode();
            // If already viewing world/area containing player, center camera; if clicked again, jump right into player's exact room!
            if (cur.level === 'room' && cur.id === mapId) {
                computeContentSizeAndCenter();
                return;
            }
            // Build full breadcrumb path directly to current player location!
            const path = [{ level: 'world', id: 'world', label: '🌍 全体マップ' }];
            if (mapId === 'field_ch1' || mapId === 'field_ch1_north' || mapId === 'field_ch1_west' || mapId === 'field_ch1_abyss_forest' || mapId === 'field_ch1_south') {
                path.push({ level: 'field1', id: 'field1_region', label: '🌿 アルカディア大草原' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'field_ch2' || mapId === 'field_ch3' || mapId === 'field_ch4' || mapId === 'field_ch5' || mapId === 'field_ch6') {
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'sunken_temple_1f' || mapId === 'sunken_temple_b2') {
                path.push({ level: 'temple', id: 'sunken_temple', label: '🌊 水没の古神殿' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'frost_castle_1f' || mapId === 'frost_castle_2f') {
                path.push({ level: 'icecastle', id: 'frost_castle', label: '🧊 凍てつく古城' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'field_ch7' || mapId.startsWith('demon_castle')) {
                path.push({ level: 'demon', id: 'demon_castle', label: '👹 漆黒の魔王城' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId.startsWith('lava_cave')) {
                path.push({ level: 'lava', id: 'lava_cave', label: '🌋 灼熱の熔岩洞' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'vulcan_village') {
                path.push({ level: 'vulcan', id: 'vulcan_village', label: '🔥 鍛冶里バルカン' });
            } else if (mapId.startsWith('vulcan_')) {
                path.push({ level: 'vulcan', id: 'vulcan_village', label: '🔥 鍛冶里バルカン' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId.startsWith('stardust_tower')) {
                path.push({ level: 'tower', id: 'stardust_tower', label: '🗼 眠れる星屑の塔' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'frost_village') {
                path.push({ level: 'frost', id: 'frost_village', label: '❄️ 雪山の隠れ里フロスト' });
            } else if (mapId.startsWith('frost_')) {
                path.push({ level: 'frost', id: 'frost_village', label: '❄️ 雪山の隠れ里フロスト' });
                if (mapId === 'frost_inn' || mapId === 'frost_inn_cellar') path.push({ level: 'finn', id: 'frost_inn_group', label: '🌙 白銀の炉端宿' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'ruins_camp') {
                path.push({ level: 'ruins', id: 'ruins_camp', label: '🏛 星見の観測キャンプ' });
            } else if (mapId.startsWith('ruins_')) {
                path.push({ level: 'ruins', id: 'ruins_camp', label: '🏛 星見の観測キャンプ' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'field_ch7_east' || mapId.startsWith('abyss_ex_')) {
                path.push({ level: 'abyss_ex', id: 'abyss_ex', label: '🌑 黒曜岬・終焉の境界聖域（Lv50+）' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'field_ch6_east' || mapId.startsWith('vulcan_ex_')) {
                path.push({ level: 'vulcan_ex', id: 'vulcan_ex', label: '🔥 溶岩外縁・紅蓮の鍛冶神殿（Lv45+）' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'field_ch5_east' || mapId.startsWith('astral_ex_')) {
                path.push({ level: 'astral_ex', id: 'astral_ex', label: '🌌 星墜断崖・虚空の星暦神殿（Lv40+）' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'field_ch4_north' || mapId.startsWith('frost_ex_')) {
                path.push({ level: 'frost_ex', id: 'frost_ex', label: '❄️ 極北峠・零度の蒼鏡宮（Lv35+）' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'field_ch3_south' || mapId.startsWith('desert_ex_')) {
                path.push({ level: 'desert_ex', id: 'desert_ex', label: '☠ 滅砂の禁忌迷宮（Lv30+）' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'pyramid_1f' || mapId === 'pyramid_b2') {
                path.push({ level: 'pyramid', id: 'pyramid', label: '🔺 盗賊王のピラミッド' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'porto_town') {
                path.push({ level: 'porto', id: 'porto_town', label: '⚓ 霧の港町ポルト' });
            } else if (mapId.startsWith('porto_')) {
                path.push({ level: 'porto', id: 'porto_town', label: '⚓ 霧の港町ポルト' });
                if (mapId === 'porto_inn' || mapId === 'porto_inn_cellar') path.push({ level: 'pinn', id: 'porto_inn_group', label: '🌙 潮風の寝屋' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'sahara_town') {
                path.push({ level: 'sahara', id: 'sahara_town', label: '🏜 熱砂のバザール・サハラ' });
            } else if (mapId.startsWith('sahara_')) {
                path.push({ level: 'sahara', id: 'sahara_town', label: '🏜 熱砂のバザール・サハラ' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'cave_b1' || mapId === 'cave_b2') {
                path.push({ level: 'dungeon', id: 'trial_cave', label: '🕳 試練の洞窟' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId.startsWith('arcadia_castle')) {
                path.push({ level: 'town', id: 'arcadia_town', label: '🏘 王都アルカディア' });
                path.push({ level: 'castle', id: 'arcadia_castle', label: '🏰 アルカディア城' });
                if (cur.level === 'castle') path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mapId === 'arcadia_town') {
                path.push({ level: 'town', id: 'arcadia_town', label: '🏘 王都アルカディア' });
            } else if (mapId === 'arcadia_inn' || mapId === 'arcadia_inn_cellar') {
                path.push({ level: 'town', id: 'arcadia_town', label: '🏘 王都アルカディア' });
                path.push({ level: 'inn', id: 'arcadia_inn_group', label: '🌙 宿屋' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            } else if (mv.deps.allMaps[mapId]) {
                path.push({ level: 'town', id: 'arcadia_town', label: '🏘 王都アルカディア' });
                path.push({ level: 'room', id: mapId, label: mv.deps.allMaps[mapId].name });
            }
            mv.stack = path;
            mv.statusMsg = '';
            computeContentSizeAndCenter();
            updateHeaderUI();
        },
        tick(keys, touchDirs, frameCount) {
            if (!mv.active) return;
            const spd = 7.5;
            let dx = 0, dy = 0;
            if (keys.ArrowLeft  || keys.KeyA || touchDirs.left  || mv.padDirs.left)  dx -= spd;
            if (keys.ArrowRight || keys.KeyD || touchDirs.right || mv.padDirs.right) dx += spd;
            if (keys.ArrowUp    || keys.KeyW || touchDirs.up    || mv.padDirs.up)    dy -= spd;
            if (keys.ArrowDown  || keys.KeyS || touchDirs.down  || mv.padDirs.down)  dy += spd;
            if (dx !== 0 || dy !== 0) {
                mv.camX += dx;
                mv.camY += dy;
                clampCam();
            }
            renderCurrentMap(frameCount);
        }
    };
})();
