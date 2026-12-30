// ============================================================================
// 路地裏UFOキャッチャー!! 3D — 6機種・全38種本編キャラ景品・強化・20称号
// ============================================================================
(function () {
    'use strict';

    const CAB = {
        minX: -3.55, maxX: 3.55,   // Width = 7.10
        minZ: -2.45, maxZ: 2.45,   // Depth = 4.90
        floorY: 0.0,
        railY: 6.15,
        dropFloorY: -1.65,
        // Front-Left Drop Chute for pile, kinoko & vip machines
        chuteMaxX: -1.35,
        chuteMinZ: 0.35,
        // Bridge Bars (`bridge`): tightened authentic spacing (z = ±0.66, clear gap = 1.10 vs d=1.56!)
        barZ: 0.66,
        barY: 1.65,
        barR: 0.11,
        // D-Ring Shelf (`ring`): back shelf dropping off at z = -0.35 (ring stays dead-center in crane Z range!)
        ringShelfEdgeZ: -0.35,
        ringShelfY: 1.65,
        ringStartZ: -1.45,
        // Takoyaki Machine (`takoyaki`)
        takoBowlX: -2.05,
        takoBowlZ: 0.10,
        takoBowlR: 1.18,
        takoGrillX: 1.32,
        takoGrillZ: 0.05,
        takoGrillY: 1.02
    };

    const RARITIES = {
        N:   { id: 'N',   label: 'N',   name: '3Dぬいぐるみ',    color: '#38bdf8', hex: 0x38bdf8, bg: '#0c4a6e', bgHex: 0x0c4a6e, border: '#7dd3fc', sellBP: 35,  firstBP: 70  },
        R:   { id: 'R',   label: 'R',   name: '特大マスコット',  color: '#4ade80', hex: 0x4ade80, bg: '#14532d', bgHex: 0x14532d, border: '#86efac', sellBP: 65,  firstBP: 130 },
        SR:  { id: 'SR',  label: 'SR',  name: '3DアクスタBOX',   color: '#c084fc', hex: 0xc084fc, bg: '#581c87', bgHex: 0x581c87, border: '#e879f9', sellBP: 120, firstBP: 240 },
        SSR: { id: 'SSR', label: 'SSR', name: '24K純金像',       color: '#facc15', hex: 0xfacc15, bg: '#78350f', bgHex: 0x78350f, border: '#fef08a', sellBP: 260, firstBP: 520 }
    };

    const PRIZES = [
        // N (10種)
        { id: 'p_ryuji',     charId: 'ryuji',     name: '龍 3Dぬいぐるみ',           rarity: 'N',   shape: 'plush', r: 0.56, mass: 1.0,  desc: '路地裏の喧嘩屋・龍のふっくら3Dマスコット。少し照れている。' },
        { id: 'p_takeshi',   charId: 'takeshi',   name: 'B-PAN グローブぬい',        rarity: 'N',   shape: 'plush', r: 0.56, mass: 1.05, desc: '赤いグローブがチャームポイントのもっちりぬいぐるみ。' },
        { id: 'p_aiki',      charId: 'aiki',      name: 'AIKI ふわもちぬい',         rarity: 'N',   shape: 'plush', r: 0.56, mass: 1.0,  desc: 'スマホと煮込み鍋を大切そうに抱えた人気プライズ。' },
        { id: 'p_sayuri',    charId: 'sayuri',    name: 'SAYURI ナースぬい',         rarity: 'N',   shape: 'plush', r: 0.54, mass: 0.95, desc: '聴診器まで細かく再現された癒し系ナースマスコット。' },
        { id: 'p_karin',     charId: 'karin',     name: 'カリン 出前マスコット',     rarity: 'N',   shape: 'plush', r: 0.54, mass: 0.95, desc: '熱々ラーメンのおかもちを落とさないバランス設計。' },
        { id: 'p_melo',      charId: 'melo',      name: 'メロ 推し活ぬい',           rarity: 'N',   shape: 'plush', r: 0.54, mass: 0.95, desc: 'ライブ会場のペンライトみたいに光りそうな爆レス仕様。' },
        { id: 'p_ume',       charId: 'ume',       name: 'ウメ婆 湯呑みぬい',         rarity: 'N',   shape: 'plush', r: 0.56, mass: 1.05, desc: 'なぜか一番下に沈みがちだが頑丈な昭和クオリティ。' },
        { id: 'p_gensan',    charId: 'gensan',    name: '鉄鍋の源さん 屋台ぬい',     rarity: 'N',   shape: 'plush', r: 0.58, mass: 1.10, desc: 'ほんのり激辛ラー油の香りがするとかしないとか。' },
        { id: 'p_tanaka',    charId: 'tanaka',    name: '残業戦士・タナカぬい',      rarity: 'N',   shape: 'plush', r: 0.55, mass: 1.00, desc: '定時退社を夢見る社畜マスコット。栄養ドリンク付き。' },
        { id: 'p_mira',      charId: 'mira',      name: 'バズ姫・ミラ 配信ぬい',     rarity: 'N',   shape: 'plush', r: 0.55, mass: 0.96, desc: '100万再生を狙うインフルエンサー仕様の映えプライズ。' },

        // R (10種)
        { id: 'p_sachiko',   charId: 'sachiko',   name: 'サチコ 半額シールぬい',     rarity: 'R',   shape: 'plush', r: 0.60, mass: 1.12, desc: 'タグに『50% OFF』シールが貼られているお買い得景品。' },
        { id: 'p_masaki',    charId: 'masaki',    name: 'マサキ 剛速球マスコット',   rarity: 'R',   shape: 'plush', r: 0.60, mass: 1.12, desc: '泥だらけユニフォームと金属バットが凛々しい限定版。' },
        { id: 'p_kinokobaa', charId: 'kinokobaa', name: '激おこキノコばぁぬい',      rarity: 'R',   shape: 'plush', r: 0.60, mass: 1.15, desc: '掴むと『なんでなん？💢』と文句を言いそうな迫力。' },
        { id: 'p_hanako',    charId: 'hanako',    name: 'HANAKO ホラーマスコット',   rarity: 'R',   shape: 'plush', r: 0.58, mass: 1.05, desc: '夜中に筐体の中で移動している噂がある怪奇プライズ。' },
        { id: 'p_keita',     charId: 'keita',     name: 'ギャンブル兄やん 馬ぬい',   rarity: 'R',   shape: 'plush', r: 0.60, mass: 1.14, desc: '万馬券の御利益があるかもしれない勝負師マスコット。' },
        { id: 'p_kouramaru', charId: 'kouramaru', name: '甲羅丸 まんまるクッション', rarity: 'R',   shape: 'plush', r: 0.62, mass: 1.22, desc: 'つるつる甲羅で少し滑りやすいが抱き心地は最高級。' },
        { id: 'p_totonoi',   charId: 'totonoi',   name: 'トトノイ親方 熱波ぬい',     rarity: 'R',   shape: 'plush', r: 0.61, mass: 1.18, desc: 'サウナハットとタオルを巻いた極上ととのいクッション。' },
        { id: 'p_stretcher', charId: 'stretcher', name: '零号室 ストレッチャーぬい', rarity: 'R',   shape: 'plush', r: 0.60, mass: 1.16, desc: 'なぜか高速で転がり落ちやすい深夜病棟の異色プライズ。' },
        { id: 'p_matryona',  charId: 'matryona',  name: 'マトリョーナ 入れ子ぬい',   rarity: 'R',   shape: 'plush', r: 0.59, mass: 1.12, desc: '開けても開けても中から小さいぬいぐるみが出てくるらしい。' },
        { id: 'p_kanibbean', charId: 'kanibbean', name: 'カニビアン 大砲ぬい',       rarity: 'R',   shape: 'plush', r: 0.61, mass: 1.20, desc: '大きなハサミがアームに引っ掛かりやすい海賊カニぬい。' },

        // SR (10種) — Boxed height 0.72 x depth 1.56 for authentic Bridge & Ring balance!
        { id: 'p_box_mofu',     charId: 'mofumofu',    name: 'モフモフ様 限定アクスタ',   rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.30, desc: '店長モフモフ様の自画自賛アクスタ。背面の印刷は検閲済。' },
        { id: 'p_box_matron',   charId: 'matron',      name: '総看護師長 厳格アクスタ',   rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.32, desc: '角に爪を掛けて傾けると落としやすい本格プライズ箱。' },
        { id: 'p_box_slot',     charId: 'slotjack',    name: 'スロットジャック 777BOX',   rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.34, desc: '箱を振るとジャラジャラとメダルの音が鳴る豪華仕様。' },
        { id: 'p_box_incho',    charId: 'incho',       name: '成金院長 札束アクスタ',     rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.36, desc: '中身はほぼレプリカ札束だが換金レートは極めて高い。' },
        { id: 'p_box_gallo',    charId: 'gallo',       name: 'Chickenleg プロテインBOX',  rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.38, desc: 'ずっしり重い筋肉鶏モデル。押し込み攻略も有効！' },
        { id: 'p_box_giga',     charId: 'gigapump',    name: 'ギガ・パンプ 鉄アレイBOX',  rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.42, desc: '見た目通りの重量級ボックス。重心をずらして落とせ！' },
        { id: 'p_box_error98',  charId: 'error98',     name: 'エラー98 電脳アクスタ',     rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.30, desc: '光の角度でブルースクリーンが反射するレトロPC仕様。' },
        { id: 'p_box_locker',   charId: 'locker404',   name: '404番 怪奇ロッカーBOX',     rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.36, desc: '絶対に開けてはいけない封鎖コインロッカーの立体模型。' },
        { id: 'p_box_joker',    charId: 'circusjoker', name: 'サーカス・ジョーカーBOX',   rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.32, desc: '不気味な笑みが光る限定コレクターズアクリルスタンド。' },
        { id: 'p_box_eldorado', charId: 'eldorado',    name: '黄金海賊王・エルドラドBOX', rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.38, desc: '七つの海の財宝を詰め込んだ豪華海賊パッケージ仕様！' },
        { id: 'p_aiki_pants',   charId: 'aiki_pants',  name: '🍓 AIKI パンツ一丁フィギュア', rarity: 'SR', shape: 'box', w: 1.22, h: 0.72, d: 1.56, mass: 1.26, desc: '魔界サウナ村で鎧が砕けたAIKI！イチゴ柄ボクサーパンツ＆出目金MAXを完全再現!!' },

        // SSR (6種)
        { id: 'p_ssr_mofu',      charId: 'mofumofu',  name: '【純金】モフモフ様 黄金像', rarity: 'SSR', shape: 'gold', r: 0.62, mass: 1.38, desc: '店長が秘蔵していた24K純金モフモフ像！取ると背中が裂けるほど激怒する!!' },
        { id: 'p_ssr_vulcan',    charId: 'vulcan',    name: '【純金】バルカン黄金神像',  rarity: 'SSR', shape: 'gold', r: 0.64, mass: 1.45, desc: '灼熱の輝きを放つ最高級3Dトロフィー。1体で大量BPを獲得！' },
        { id: 'p_ssr_musashi',   charId: 'musashi',   name: '【純金】零式ムサシ秘宝像',  rarity: 'SSR', shape: 'gold', r: 0.62, mass: 1.40, desc: '二刀流の刃まで純金仕立ての超プレミアム3D像。' },
        { id: 'p_ssr_maou',      charId: 'maou',      name: '【純金】魔王ラセツ 覇王像', rarity: 'SSR', shape: 'gold', r: 0.66, mass: 1.50, desc: 'ゲーセン最深部に君臨する伝説のラスボス全身24K純金像!!' },
        { id: 'p_ssr_hakuryu',   charId: 'hakuryu',   name: '【純金】白龍 神獣トロフィー', rarity: 'SSR', shape: 'gold', r: 0.63, mass: 1.42, desc: '神々しい龍気まで黄金彫刻で再現された特注プライズ！' },
        { id: 'p_ssr_amaterasu', charId: 'amaterasu', name: '【純金】アマテラス 太陽神像', rarity: 'SSR', shape: 'gold', r: 0.64, mass: 1.44, desc: 'まばゆい後光が輝く最高峰の24K純金像!!' },
        { id: 'p_aiki_kiss',     charId: 'aiki_kiss', name: '💋 AIKI＆姫 愛のキス像',     rarity: 'SSR', shape: 'diorama', r: 0.66, mass: 1.42, desc: '魔界サウナ村クリア記念！黄金鎧のAIKIと美しき姫が愛のキスを交わすフルカラー豪華ジオラマ像!!' }
    ];

    // 全6種 ゲームセンター定番＋名物オリジナル筐体！
    const MACHINES = [
        {
            id: 'pile', num: 1,
            name: '定番・3Dわしづかみ山積み台',
            short: '🧸 山積み',
            icon: '🧸',
            costBP: 30,
            accent: '#38bdf8',
            accentHex: 0x38bdf8,
            desc: '3本爪でぬいぐるみの山を豪快キャッチ！左右視点で狙いを定めて左手前へ運べ！',
            guardH: 0.95,
            mode: 'pile',
            clawProngs: 3,
            assistMax: 4,
            poolRarities: { N: 0.56, R: 0.30, SR: 0.11, SSR: 0.03 }
        },
        {
            id: 'bridge', num: 2,
            name: '本格・3D橋渡しスライド台',
            short: '📦 橋渡し',
            icon: '📦',
            costBP: 60,
            accent: '#c084fc',
            accentHex: 0xc084fc,
            desc: '水平に置かれた箱を角掛け＆途中止め押し込みで3〜5手かけて少しずつ傾けて落とす本格実機台！',
            guardH: 0.0,
            mode: 'bridge',
            barMode: true,
            clawProngs: 2,
            assistMax: 4,
            poolRarities: { N: 0.0, R: 0.16, SR: 0.68, SSR: 0.16 }
        },
        {
            id: 'takoyaki', num: 3,
            name: '🐙 たこ焼きピンポン一発台',
            short: '🐙 たこ焼き',
            icon: '🐙',
            costBP: 50,
            accent: '#fb923c',
            accentHex: 0xfb923c,
            desc: '左ボウルからピンポン玉をすくい、たこ焼き器の赤く光る当たり穴へ入れれば景品1発GET!!',
            guardH: 0.0,
            mode: 'takoyaki',
            clawProngs: 3,
            assistMax: 4,
            poolRarities: { N: 0.0, R: 0.18, SR: 0.54, SSR: 0.28 }
        },
        {
            id: 'ring', num: 4,
            name: '💍 Dリング・ペラ輪引っ掛け台',
            short: '💍 リング',
            icon: '💍',
            costBP: 70,
            accent: '#f472b6',
            accentHex: 0xf472b6,
            desc: '全景品Dリング付き！箱を押しても動かない！手前の黄色いリングの穴へ爪を通して手前へ引きずり落とせ！（約3手）',
            guardH: 0.0,
            mode: 'ring',
            clawProngs: 2,
            assistMax: 4,
            poolRarities: { N: 0.0, R: 0.10, SR: 0.62, SSR: 0.28 }
        },
        {
            id: 'kinoko', num: 5,
            name: '🍄 キノコ婆 逃走キャッチ台',
            short: '🍄 キノコ婆',
            icon: '🍄',
            costBP: 50,
            accent: '#a855f7',
            accentHex: 0xa855f7,
            desc: '12体のキノコばぁが筐体中をうじゃうじゃ大暴走!! 逃げ回る群れを先読みキャッチ！黄金キノコばぁはSSR/SR確定!!',
            guardH: 0.72,
            mode: 'kinoko',
            clawProngs: 3,
            assistMax: 4,
            poolRarities: { N: 0.0, R: 0.34, SR: 0.42, SSR: 0.24 }
        },
        {
            id: 'vip', num: 6,
            name: '激レア・3D黄金VIP台',
            short: '👑 黄金VIP',
            icon: '👑',
            costBP: 100,
            accent: '#facc15',
            accentHex: 0xfacc15,
            desc: 'SR＆24K純金SSRがズラリ！高めの透明ガードを越えて超プレミアム純金像を奪取せよ！',
            guardH: 1.38,
            mode: 'vip',
            clawProngs: 3,
            assistMax: 3,
            poolRarities: { N: 0.0, R: 0.20, SR: 0.38, SSR: 0.42 }
        }
    ];

    const SHOP_UPGRADES = [
        {
            id: 'grip', icon: '💪', name: '3Dアーム握力カスタム',
            desc: '景品やキノコばぁを持ち上げる力・Dリング引き寄せ力UP',
            vals: [1.00, 1.15, 1.32, 1.50, 1.72],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'claw', icon: '🔧', name: 'ワイド開閉アーム',
            desc: '爪の開き幅・橋渡し角掛け＆ピンポン玉すくい個数UP',
            vals: [1.00, 1.09, 1.18, 1.28, 1.38],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 240, 520, 980, 1750]
        },
        {
            id: 'motor', icon: '⚡', name: 'ハイスピード3Dモーター',
            desc: '横・奥行き移動＆昇降スピードが快適アップ',
            vals: [1.00, 1.12, 1.24, 1.38, 1.52],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 220, 480, 900, 1600]
        },
        {
            id: 'luck', icon: '✨', name: '激レア補充コネクション',
            desc: '台にSR＆24K純金SSRが出現する確率UP',
            vals: [1.00, 1.22, 1.48, 1.78, 2.15],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 300, 680, 1300, 2200]
        },
        {
            id: 'bp', icon: '💰', name: '景品買取レートUP',
            desc: '獲得景品の買取BP＆図鑑初登録ボーナス倍率UP',
            vals: [1.00, 1.20, 1.45, 1.75, 2.15],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 350, 800, 1500, 2600]
        }
    ];

    const TITLES = [
        { id: 'first_get',    icon: '🧸', name: '初プライズGET!!',       cond: 'UFOキャッチャーで景品を1個獲得する',              bonusBP: 250  },
        { id: 'get_10',       icon: '🛍️', name: 'ゲーセン常連客',         cond: '累計10個以上の景品を獲得する',                    bonusBP: 400  },
        { id: 'get_30',       icon: '🏆', name: 'クレーン荒らしの伝説',   cond: '累計30個以上の景品を獲得する',                    bonusBP: 900  },
        { id: 'bridge_win',   icon: '📦', name: '3D橋渡しマスター',       cond: '本格・3D橋渡し台で景品を落とす',                  bonusBP: 450  },
        { id: 'takoyaki_win', icon: '🐙', name: 'たこ焼き一発大当たり!!', cond: 'たこ焼きピンポン台で当たり穴に入れてGETする',     bonusBP: 500  },
        { id: 'ring_win',     icon: '💍', name: 'ペラ輪スナイパー!!',     cond: 'Dリング・ペラ輪台でリングに通して落とす',         bonusBP: 550  },
        { id: 'kinoko_win',   icon: '🍄', name: '逃走キノコばぁ捕獲!!',   cond: 'キノコ婆 逃走キャッチ台でキノコばぁを捕獲する',   bonusBP: 550  },
        { id: 'vip_win',      icon: '👑', name: 'VIP台の攻略王',          cond: '激レア・3D黄金VIP台で景品を獲得する',             bonusBP: 600  },
        { id: 'poke_mofu',    icon: '🐰', name: 'モフモフ店長ツンツン!!', cond: '後ろのモフモフ店長を5回以上タップして話しかける', bonusBP: 300  },
        { id: 'double_get',   icon: '✨', name: '奇跡の2個同時GET!!',     cond: '1回のプレイで景品を2個以上同時に落とす',          bonusBP: 750  },
        { id: 'streak_3',     icon: '🔥', name: '連続GETで店長真っ青',    cond: '3回連続で景品を獲得する',                         bonusBP: 600  },
        { id: 'zipper_break', icon: '😱', name: '背中を見るなッ!!',       cond: '店長モフモフ様のチャックが破れるほど荒稼ぎする',  bonusBP: 500  },
        { id: 'first_ssr',    icon: '🌟', name: '純金フィギュア発掘!!',   cond: 'SSR 24K純金フィギュアを1種獲得する',              bonusBP: 650  },
        { id: 'dex_8',        icon: '📖', name: 'プライズコレクター',     cond: '景品図鑑を8種以上登録する',                       bonusBP: 500  },
        { id: 'dex_16',       icon: '📚', name: '路地裏ゲーセン博士',     cond: '景品図鑑を16種以上登録する',                      bonusBP: 1000 },
        { id: 'dex_24',       icon: '🏅', name: '3Dプライズ収集王',       cond: '景品図鑑を24種以上登録する',                      bonusBP: 1800 },
        { id: 'aiki_duo',     icon: '💋', name: 'AIKI伝説コレクター!!',   cond: 'AIKIパンツ一丁＆姫キス像の両方を獲得する',        bonusBP: 650  },
        { id: 'dex_36',       icon: '💎', name: '全38種コンプリート神!!', cond: '全38種の景品図鑑を完全コンプリートする',          bonusBP: 3800 },
        { id: 'assist_win',   icon: '💪', name: '鉄爪アシスト一撃必殺',   cond: '店長アシスト発動中に景品を獲得する',              bonusBP: 350  },
        { id: 'shop_max',     icon: '🔧', name: 'プロクレーナー',         cond: 'アーム強化のいずれかをLv.5(MAX)にする',           bonusBP: 800  }
    ];

    function getCraneMods(upgrades) {
        const u = upgrades || {};
        const pick = (id) => {
            const def = SHOP_UPGRADES.find((x) => x.id === id);
            const lv = Math.max(1, Math.min(5, Number(u[id]) || 1));
            return def ? def.vals[lv - 1] : 1;
        };
        return {
            gripMult:  pick('grip'),
            clawMult:  pick('claw'),
            motorMult: pick('motor'),
            luckMult:  pick('luck'),
            bpMult:    pick('bp')
        };
    }

    window.MC_DATA = {
        CAB,
        RARITIES,
        PRIZES,
        MACHINES,
        SHOP_UPGRADES,
        TITLES,
        getCraneMods
    };
})();
