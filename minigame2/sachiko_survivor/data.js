// ============================================================================
// タイムセール無双!! 爆買いサバイバー — ステージ・武器6種・永続強化・14称号
// ============================================================================
(function () {
    'use strict';

    const WORLD_SIZE = 2200; // 2200 x 2200 supermarket arena

    const STAGES = [
        {
            id: 0, num: 1,
            name: '朝市・商店街タイムセール',
            sub: '基本の特売会場！150秒耐えて『プチ・オメガ』を撃破せよ！',
            icon: '☀️',
            accent: '#f97316',
            floorA: '#1c1829', floorB: '#231e33',
            durationSec: 150,
            midBossAt: 75,
            midBossKind: 'kinoko',
            bossName: 'レジ隊長・プチオメガ',
            bossHp: 1150,
            enemyHpMult: 1.0,
            enemySpdMult: 1.0,
            spawnRate: 1.0,
            clearBP: 320
        },
        {
            id: 1, num: 2,
            name: '夕方・半額シール争奪戦',
            sub: 'ライバル主婦＆暴走カート急増！キノコばぁ乱入＆オメガMk-I襲来！',
            icon: '🌆',
            accent: '#ec4899',
            floorA: '#241428', floorB: '#2d1a33',
            durationSec: 180,
            midBossAt: 90,
            midBossKind: 'kinoko',
            bossName: 'メガマート・オメガ Mk-I',
            bossHp: 2100,
            enemyHpMult: 1.38,
            enemySpdMult: 1.12,
            spawnRate: 1.24,
            clearBP: 540
        },
        {
            id: 2, num: 3,
            name: '閉店5分前・総力タイムセール',
            sub: '最大決戦！超巨大レジロボ『メガマート・オメガ Ω』を完全撃破せよ！',
            icon: '🌙',
            accent: '#38bdf8',
            floorA: '#0f172a', floorB: '#162038',
            durationSec: 210,
            midBossAt: 105,
            midBossKind: 'kinoko',
            bossName: '超巨大レジロボ・メガマート・オメガ Ω',
            bossHp: 3400,
            enemyHpMult: 1.75,
            enemySpdMult: 1.22,
            spawnRate: 1.48,
            clearBP: 880
        }
    ];

    const ENDLESS_STAGE = {
        id: 99, num: 99,
        name: '深夜の棚卸し・無限サバイバル',
        sub: '60秒ごとに難易度＆BP倍率上昇！90秒ごとにボス襲来！',
        icon: '♾️',
        accent: '#a855f7',
        floorA: '#130b24', floorB: '#1b1133',
        durationSec: 99999,
        midBossAt: 90,
        midBossKind: 'kinoko',
        bossName: '深夜のメガマート・オメガ Ω',
        bossHp: 2200,
        enemyHpMult: 1.15,
        enemySpdMult: 1.06,
        spawnRate: 1.18,
        clearBP: 0
    };

    // 6 Iconic Sachiko Supermarket Weapons (Lv.1 .. Lv.5)
    const WEAPONS = [
        {
            id: 'leek', icon: '🥬', name: '長ネギブーメラン',
            color: '#4ade80',
            short: '最寄りの敵へ貫通＆戻ってくる回転長ネギ！',
            maxDesc: '★MAX: 4方向・超貫通メガ長ネギ乱舞!!',
            levels: [
                { count: 1, dmg: 26, cd: 1.05, spd: 440, rad: 18, desc: '回転長ネギを1本投擲' },
                { count: 2, dmg: 32, cd: 0.96, spd: 465, rad: 20, desc: '投擲数 2本 ／ 威力UP' },
                { count: 2, dmg: 42, cd: 0.85, spd: 495, rad: 22, desc: '回転高速化＆サイズ拡大' },
                { count: 3, dmg: 52, cd: 0.78, spd: 520, rad: 24, desc: '投擲数 3本 ／ 貫通強化' },
                { count: 4, dmg: 68, cd: 0.68, spd: 560, rad: 28, desc: '★MAX: 4本メガ長ネギ乱舞!!' }
            ]
        },
        {
            id: 'basket', icon: '🧺', name: '買い物カゴ・オービット',
            color: '#38bdf8',
            short: 'サチコの周囲を猛回転して敵を弾き飛ばすカゴバリア！',
            maxDesc: '★MAX: 6連高速ゴールド買い物カゴ鉄壁バリア!!',
            levels: [
                { count: 2, dmg: 18, rotSpd: 2.8, orbitR: 78, rad: 17, desc: '回転買い物カゴ×2を展開' },
                { count: 3, dmg: 24, rotSpd: 3.2, orbitR: 84, rad: 18, desc: 'カゴ×3 ／ 回転スピードUP' },
                { count: 4, dmg: 30, rotSpd: 3.6, orbitR: 92, rad: 19, desc: 'カゴ×4 ／ 範囲＆威力UP' },
                { count: 5, dmg: 38, rotSpd: 4.1, orbitR: 98, rad: 20, desc: 'カゴ×5 ／ ノックバック強化' },
                { count: 6, dmg: 50, rotSpd: 4.8, orbitR: 108, rad: 22, desc: '★MAX: 6連爆速ゴールドカゴ!!' }
            ]
        },
        {
            id: 'sticker', icon: '🏷️', name: '半額シール衝撃波',
            color: '#fde047',
            short: '周囲へ『50% OFF』波動！貼られた敵は6秒間被ダメ1.35倍＆鈍足！',
            maxDesc: '★MAX: 超広範囲『50% OFF』連続大セール波動!!',
            levels: [
                { dmg: 22, cd: 3.2, radius: 135, desc: '周囲へ半額シール波動を発動' },
                { dmg: 32, cd: 2.8, radius: 162, desc: '波動範囲拡大＆クール短縮' },
                { dmg: 44, cd: 2.45, radius: 190, desc: '威力UP＆広域半額デバフ' },
                { dmg: 58, cd: 2.1, radius: 218, desc: '超広範囲・高回転セール波' },
                { dmg: 80, cd: 1.75, radius: 255, desc: '★MAX: 全面半額大バーゲン波!!' }
            ]
        },
        {
            id: 'fish', icon: '🐟', name: '巨大冷凍ブリ・スラム',
            color: '#60a5fa',
            short: '敵の密集地帯に超重量・冷凍ブリを空から叩き落とす広範囲爆撃！',
            maxDesc: '★MAX: 極寒・大漁冷凍ブリ4連大爆撃!!',
            levels: [
                { count: 1, dmg: 54, cd: 2.5, aoe: 74, desc: '冷凍ブリを1本落下爆撃' },
                { count: 2, dmg: 66, cd: 2.3, aoe: 82, desc: '冷凍ブリ×2連落下' },
                { count: 2, dmg: 84, cd: 2.0, aoe: 94, desc: '爆風範囲＆氷結威力UP' },
                { count: 3, dmg: 102, cd: 1.8, aoe: 104, desc: '冷凍ブリ×3連落下爆撃' },
                { count: 4, dmg: 136, cd: 1.55, aoe: 118, desc: '★MAX: 大漁4連メガブリ爆撃!!' }
            ]
        },
        {
            id: 'flyer', icon: '🗞️', name: '特売チラシ手裏剣',
            color: '#fb7185',
            short: '移動方向へ高速貫通の特売チラシを扇状連射！',
            maxDesc: '★MAX: 7WAY超高速バーゲンチラシ連射!!',
            levels: [
                { count: 3, dmg: 17, cd: 0.92, spd: 540, pierce: 2, desc: '3WAY特売チラシを連射' },
                { count: 4, dmg: 22, cd: 0.84, spd: 575, pierce: 2, desc: '4WAY化＆発射レートUP' },
                { count: 5, dmg: 28, cd: 0.75, spd: 610, pierce: 3, desc: '5WAY＆貫通数+1' },
                { count: 6, dmg: 35, cd: 0.66, spd: 650, pierce: 4, desc: '6WAY超高速チラシ手裏剣' },
                { count: 7, dmg: 46, cd: 0.56, spd: 700, pierce: 5, desc: '★MAX: 7WAY特売マシンガン!!' }
            ]
        },
        {
            id: 'cart', icon: '🛒', name: '暴走カート・突貫召喚',
            color: '#fb923c',
            short: '無人の特売カートを召喚し、直線上すべての敵を轢き潰す！',
            maxDesc: '★MAX: 3方向・超大型ゴールドカート大突貫!!',
            levels: [
                { count: 1, dmg: 46, cd: 3.1, spd: 500, size: 28, desc: '暴走カート1台を突貫召喚' },
                { count: 1, dmg: 62, cd: 2.65, spd: 540, size: 32, desc: 'カート大型化＆威力UP' },
                { count: 2, dmg: 76, cd: 2.45, spd: 580, size: 34, desc: '暴走カート2台同時召喚!' },
                { count: 2, dmg: 96, cd: 2.1, spd: 620, size: 38, desc: '超重量＆クール短縮' },
                { count: 3, dmg: 128, cd: 1.8, spd: 680, size: 42, desc: '★MAX: 3台黄金カート軍団!!' }
            ]
        }
    ];

    // 4 In-Run Passive Upgrades
    const PASSIVES = [
        { id: 'might',  icon: '💪', name: '値切りパワー',     color: '#f43f5e', maxLv: 5, desc: '全武器のダメージ +16%' },
        { id: 'speed',  icon: '👟', name: 'タイムセール俊足', color: '#38bdf8', maxLv: 5, desc: '移動速度 +11%' },
        { id: 'magnet', icon: '🧲', name: 'お得マグネット',   color: '#a855f7', maxLv: 5, desc: '経験値＆コイン回収範囲 +35%' },
        { id: 'bento',  icon: '🍱', name: '見切り品お弁当',   color: '#4ade80', maxLv: 5, desc: '最大HP +24 ＆ 即座にHP35回復' }
    ];

    // Permanent BP Shop Upgrades (Lv.1 .. Lv.5)
    const SHOP_UPGRADES = [
        {
            id: 'atk', icon: '🥬', name: '特売アタック強化',
            desc: '全武器の基礎ダメージが永続アップ',
            vals: [1.00, 1.12, 1.25, 1.40, 1.60],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'hp', icon: '❤️', name: '主婦のタフネス',
            desc: '開始時の最大HP＆被弾後無敵がアップ',
            vals: [110, 135, 165, 200, 245],
            fmt: (v) => `HP ${v}`,
            costs: [0, 240, 520, 980, 1750]
        },
        {
            id: 'spd', icon: '👟', name: 'バーゲンダッシュ靴',
            desc: '移動速度＆暴走ラッシュチャージ効率UP',
            vals: [1.00, 1.08, 1.16, 1.25, 1.35],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 560, 1050, 1800]
        },
        {
            id: 'mag', icon: '🧲', name: '特売回収エコバッグ',
            desc: '経験値ジェム＆コインの吸引範囲拡大',
            vals: [78, 102, 130, 164, 205],
            fmt: (v) => `半径${v}`,
            costs: [0, 220, 480, 900, 1550]
        },
        {
            id: 'bp', icon: '💰', name: 'おつりBP倍率アップ',
            desc: '全ステージ＆エンドレスの獲得BP倍率UP',
            vals: [1.00, 1.20, 1.45, 1.75, 2.15],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 350, 800, 1500, 2600]
        }
    ];

    // 14 Titles & Instant Bonus BP
    const TITLES = [
        { id: 'first_clear',  icon: '🛍️', name: '朝市マスター',       cond: 'いずれかのステージをクリアする',                  bonusBP: 300  },
        { id: 'stage2_clear', icon: '🏷️', name: '半額シールハンター', cond: 'ステージ2『夕方・半額シール争奪戦』をクリア',      bonusBP: 550  },
        { id: 'stage3_clear', icon: '👑', name: '閉店間際の覇王',     cond: 'ステージ3『メガマート・オメガ Ω』を撃破クリア',   bonusBP: 1100 },
        { id: 'all3_clear',   icon: '🌟', name: '商店街の完全制覇',   cond: '全3ステージをすべてクリアする',                   bonusBP: 1200 },
        { id: 'kills_250',    icon: '💥', name: '特売無双250人斬り',  cond: '1プレイで敵を250体以上撃破する',                  bonusBP: 400  },
        { id: 'kills_600',    icon: '🔥', name: '伝説の爆買い無双',   cond: '1プレイで敵を600体以上撃破する',                  bonusBP: 900  },
        { id: 'total_2000',   icon: '🏆', name: '商店街の生き字引',   cond: '累計撃破数が2,000体を突破する',                   bonusBP: 1000 },
        { id: 'lv_14',        icon: '⚡', name: '買い物カゴ覚醒',     cond: '1プレイ中にレベル14以上に到達する',               bonusBP: 500  },
        { id: 'weapon_max',   icon: '🥬', name: '特売奥義MAX',        cond: 'いずれかの武器をLv.5（MAX）まで強化する',         bonusBP: 600  },
        { id: 'sticker_100',  icon: '🎯', name: '50% OFFの達人',      cond: '累計100体以上の敵に半額シールを貼る',             bonusBP: 500  },
        { id: 'rush_5',       icon: '🛒', name: '暴走カートドライバー', cond: '『閉店5分前ラッシュ』を累計5回発動する',         bonusBP: 450  },
        { id: 'endless_180',  icon: '♾️', name: '深夜の棚卸し3分耐久', cond: 'エンドレスモードで3分(180秒)以上生存する',        bonusBP: 700  },
        { id: 'endless_300',  icon: '🌙', name: '不眠不休の特売神',   cond: 'エンドレスモードで5分(300秒)以上生存する',        bonusBP: 1600 },
        { id: 'shop_max',     icon: '💰', name: 'お買い物プロ主婦',   cond: '永続強化のいずれかをLv.5(MAX)まで強化する',       bonusBP: 800  }
    ];

    function getPlayerStats(upgrades) {
        const u = upgrades || {};
        const pick = (id) => {
            const def = SHOP_UPGRADES.find((x) => x.id === id);
            const lv = Math.max(1, Math.min(5, Number(u[id]) || 1));
            return def ? def.vals[lv - 1] : 1;
        };
        return {
            atkMult: pick('atk'),
            maxHp: pick('hp'),
            spdMult: pick('spd'),
            magnetR: pick('mag'),
            bpMult: pick('bp')
        };
    }

    window.SS_DATA = {
        WORLD_SIZE,
        STAGES,
        ENDLESS_STAGE,
        WEAPONS,
        PASSIVES,
        SHOP_UPGRADES,
        TITLES,
        getPlayerStats
    };
})();
