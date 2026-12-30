// ============================================================================
// タイムセール無双!! 爆買いサバイバー v2
// スーパー売場レイアウト・本編人型キャラ軍団・新ボス『極安大帝・レジ皇帝』・武器6種・14称号
// ============================================================================
(function () {
    'use strict';

    const WORLD_SIZE = 2200; // 2200 x 2200 Japanese Supermarket Arena

    // 広々としたスーパー内「陳列ゴンドラ＆特売ワゴン」島配置（中央 1100,1100 は広く開放！）
    const SUPERMARKET_ISLANDS = [
        // 北側通路：青果・鮮魚・半額お惣菜
        { id: 'produce', x: 520,  y: 470,  w: 230, h: 86, theme: 'produce', label: '🥬 採れたて青果',     pop: '本日特売' },
        { id: 'fish',    x: 1100, y: 470,  w: 250, h: 86, theme: 'fish',    label: '🐟 鮮魚・精肉',       pop: '半額!!'   },
        { id: 'deli',    x: 1680, y: 470,  w: 230, h: 86, theme: 'deli',    label: '🍱 半額お惣菜',       pop: '50% OFF'  },
        // 左右サイド通路：縦型ドリンク＆お菓子ゴンドラ
        { id: 'drink',   x: 450,  y: 1100, w: 90,  h: 240, theme: 'drink',  label: '🥤 飲料',             pop: '特売'     },
        { id: 'snack',   x: 1750, y: 1100, w: 90,  h: 240, theme: 'snack',  label: '🍪 お菓子',           pop: '大特価'   },
        // 南側レジ前通路：特売ワゴン＆冷凍ケース
        { id: 'wagonL',  x: 560,  y: 1690, w: 210, h: 84, theme: 'wagon',   label: '🏷️ 見切りワゴン',     pop: '半額!!'   },
        { id: 'frozen',  x: 1100, y: 1690, w: 250, h: 86, theme: 'frozen',  label: '🧊 冷凍食品コーナー', pop: '爆安!!'   },
        { id: 'wagonR',  x: 1640, y: 1690, w: 210, h: 84, theme: 'wagon',   label: '🛍️ タイムセール台',   pop: '50% OFF'  }
    ];

    // 本編から参戦する人型エネミー定義（ビジュアル100%保持）
    const HUMANOID_ENEMIES = {
        ume:        { charId: 'ume',       name: 'ウメ婆',           r: 20, drawScale: 0.42, hp: 36,  spd: 108, dmg: 9,  xp: 5,  ranged: false, elite: false, bpBonus: 0.08 },
        kinokobaa:  { charId: 'kinokobaa', name: 'キノコばぁ',       r: 20, drawScale: 0.42, hp: 44,  spd: 104, dmg: 10, xp: 6,  ranged: false, elite: false, bpBonus: 0.09 },
        tanaka:     { charId: 'tanaka',    name: '残業戦士・タナカ', r: 19, drawScale: 0.41, hp: 34,  spd: 132, dmg: 10, xp: 7,  ranged: false, elite: false, bpBonus: 0.09 },
        gensan:     { charId: 'gensan',    name: '鉄鍋の源さん',     r: 22, drawScale: 0.44, hp: 72,  spd: 92,  dmg: 13, xp: 9,  ranged: false, elite: false, bpBonus: 0.10 },
        mira:       { charId: 'mira',      name: 'バズ姫・ミラ',     r: 19, drawScale: 0.41, hp: 48,  spd: 94,  dmg: 10, xp: 9,  ranged: true,  elite: false, bpBonus: 0.11, bulletCol: '#f472b6' },
        totonoi:    { charId: 'totonoi',   name: 'トトノイ親方',     r: 22, drawScale: 0.44, hp: 82,  spd: 98,  dmg: 14, xp: 10, ranged: false, elite: false, bpBonus: 0.11 },
        incho:      { charId: 'incho',     name: '成金院長',         r: 22, drawScale: 0.44, hp: 76,  spd: 86,  dmg: 12, xp: 12, ranged: true,  elite: false, bpBonus: 0.42, bulletCol: '#facc15' },
        gigapump:   { charId: 'gigapump',  name: 'ギガ・パンプ',     r: 26, drawScale: 0.50, hp: 155, spd: 78,  dmg: 17, xp: 18, ranged: false, elite: true,  bpBonus: 0.25 },
        // 中ボス枠（本編強キャラの巨大オーラ版）
        mid_kinoko: { charId: 'kinokobaa', name: '巨大・激おこキノコばぁ', r: 34, drawScale: 0.62, hp: 620, spd: 100, dmg: 18, xp: 40, ranged: false, elite: true, bpBonus: 1.0 },
        mid_matron: { charId: 'matron',    name: '特売巡回・総看護師長',   r: 34, drawScale: 0.60, hp: 760, spd: 104, dmg: 19, xp: 45, ranged: true,  elite: true, bpBonus: 1.0, bulletCol: '#ef4444' }
    };

    const STAGES = [
        {
            id: 0, num: 1,
            name: '朝市・商店街スーパー特売',
            sub: '明るい朝のスーパー売場！ウメ婆＆キノコばぁ軍団を蹴散らし新ボス『レジ皇帝』に挑め！',
            icon: '☀️',
            accent: '#f97316',
            floorA: '#dbd5c5', floorB: '#cfc8b4', aisleLine: 'rgba(180, 83, 9, 0.16)',
            ambientTint: 'rgba(255, 250, 235, 0.04)',
            durationSec: 150,
            midBossAt: 75,
            midBossKind: 'mid_kinoko',
            bossTier: 1,
            bossName: 'レジ皇帝・巡回モード',
            bossHp: 980,
            enemyHpMult: 1.0,
            enemySpdMult: 1.0,
            spawnRate: 1.0,
            clearBP: 340
        },
        {
            id: 1, num: 2,
            name: '夕方・半額シール争奪戦',
            sub: '夕方の大混雑スーパー！タナカ・ミラ・成金院長も参戦！総看護師長＆本気レジ皇帝を撃破せよ！',
            icon: '🌆',
            accent: '#ec4899',
            floorA: '#d5c2ae', floorB: '#c8b29b', aisleLine: 'rgba(190, 18, 60, 0.16)',
            ambientTint: 'rgba(251, 146, 60, 0.08)',
            durationSec: 180,
            midBossAt: 90,
            midBossKind: 'mid_matron',
            bossTier: 2,
            bossName: 'レジ皇帝・本気仕入れモード',
            bossHp: 2250,
            enemyHpMult: 1.36,
            enemySpdMult: 1.10,
            spawnRate: 1.22,
            clearBP: 560
        },
        {
            id: 2, num: 3,
            name: '閉店5分前・総力タイムセール',
            sub: '最終決戦！全本編キャラ総出の特売戦争！伝説の超店長『極安大帝・レジ皇帝』完全体を倒せ！',
            icon: '🌙',
            accent: '#38bdf8',
            floorA: '#c6bed4', floorB: '#b8aec8', aisleLine: 'rgba(220, 38, 38, 0.18)',
            ambientTint: 'rgba(225, 29, 72, 0.07)',
            durationSec: 210,
            midBossAt: 105,
            midBossKind: 'mid_matron',
            bossTier: 3,
            bossName: '極安大帝・レジ皇帝（完全体）',
            bossHp: 4100,
            enemyHpMult: 1.72,
            enemySpdMult: 1.20,
            spawnRate: 1.44,
            clearBP: 920
        }
    ];

    const ENDLESS_STAGE = {
        id: 99, num: 99,
        name: '深夜の棚卸し・無限サバイバル',
        sub: '深夜スーパーで60秒ごとに難易度＆BP倍率上昇！90秒ごとに強敵＆レジ皇帝が襲来！',
        icon: '♾️',
        accent: '#a855f7',
        floorA: '#b8c4d4', floorB: '#aab7c9', aisleLine: 'rgba(30, 58, 138, 0.20)',
        ambientTint: 'rgba(30, 41, 59, 0.16)',
        durationSec: 99999,
        midBossAt: 90,
        midBossKind: 'mid_kinoko',
        bossTier: 3,
        bossName: '極安大帝・レジ皇帝（深夜覚醒）',
        bossHp: 2400,
        enemyHpMult: 1.14,
        enemySpdMult: 1.05,
        spawnRate: 1.16,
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
                { count: 2, dmg: 18, rotSpd: 2.8, orbitR: 80, rad: 17, desc: '回転買い物カゴ×2を展開' },
                { count: 3, dmg: 24, rotSpd: 3.2, orbitR: 86, rad: 18, desc: 'カゴ×3 ／ 回転スピードUP' },
                { count: 4, dmg: 30, rotSpd: 3.6, orbitR: 94, rad: 19, desc: 'カゴ×4 ／ 範囲＆威力UP' },
                { count: 5, dmg: 38, rotSpd: 4.1, orbitR: 100, rad: 20, desc: 'カゴ×5 ／ ノックバック強化' },
                { count: 6, dmg: 50, rotSpd: 4.8, orbitR: 110, rad: 22, desc: '★MAX: 6連爆速ゴールドカゴ!!' }
            ]
        },
        {
            id: 'sticker', icon: '🏷️', name: '半額シール衝撃波',
            color: '#fde047',
            short: '周囲へ『50% OFF』波動！貼られた敵は6秒間被ダメ1.35倍＆鈍足！',
            maxDesc: '★MAX: 超広範囲『50% OFF』連続大セール波動!!',
            levels: [
                { dmg: 22, cd: 3.2, radius: 138, desc: '周囲へ半額シール波動を発動' },
                { dmg: 32, cd: 2.8, radius: 165, desc: '波動範囲拡大＆クール短縮' },
                { dmg: 44, cd: 2.45, radius: 194, desc: '威力UP＆広域半額デバフ' },
                { dmg: 58, cd: 2.1, radius: 222, desc: '超広範囲・高回転セール波' },
                { dmg: 80, cd: 1.75, radius: 258, desc: '★MAX: 全面半額大バーゲン波!!' }
            ]
        },
        {
            id: 'fish', icon: '🐟', name: '巨大冷凍ブリ・スラム',
            color: '#60a5fa',
            short: '敵の密集地帯に超重量・冷凍ブリを空から叩き落とす広範囲爆撃！',
            maxDesc: '★MAX: 極寒・大漁冷凍ブリ4連大爆撃!!',
            levels: [
                { count: 1, dmg: 54, cd: 2.5, aoe: 76, desc: '冷凍ブリを1本落下爆撃' },
                { count: 2, dmg: 66, cd: 2.3, aoe: 84, desc: '冷凍ブリ×2連落下' },
                { count: 2, dmg: 84, cd: 2.0, aoe: 96, desc: '爆風範囲＆氷結威力UP' },
                { count: 3, dmg: 102, cd: 1.8, aoe: 106, desc: '冷凍ブリ×3連落下爆撃' },
                { count: 4, dmg: 136, cd: 1.55, aoe: 120, desc: '★MAX: 大漁4連メガブリ爆撃!!' }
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

    const PASSIVES = [
        { id: 'might',  icon: '💪', name: '値切りパワー',     color: '#f43f5e', maxLv: 5, desc: '全武器のダメージ +16%' },
        { id: 'speed',  icon: '👟', name: 'タイムセール俊足', color: '#38bdf8', maxLv: 5, desc: '移動速度 +11%' },
        { id: 'magnet', icon: '🧲', name: 'お得マグネット',   color: '#a855f7', maxLv: 5, desc: '経験値＆コイン回収範囲 +35%' },
        { id: 'bento',  icon: '🍱', name: '見切り品お弁当',   color: '#4ade80', maxLv: 5, desc: '最大HP +24 ＆ 即座にHP35回復' }
    ];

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

    const TITLES = [
        { id: 'first_clear',  icon: '🛍️', name: '朝市マスター',         cond: 'いずれかのステージをクリアする',                       bonusBP: 300  },
        { id: 'stage2_clear', icon: '🏷️', name: '半額シールハンター',   cond: 'ステージ2『夕方・半額シール争奪戦』をクリア',           bonusBP: 550  },
        { id: 'stage3_clear', icon: '👑', name: 'レジ皇帝を討ちし主婦', cond: 'ステージ3『極安大帝・レジ皇帝（完全体）』を撃破クリア', bonusBP: 1100 },
        { id: 'all3_clear',   icon: '🌟', name: '商店街スーパー完全制覇', cond: '全3ステージをすべてクリアする',                       bonusBP: 1200 },
        { id: 'kills_250',    icon: '💥', name: '特売無双250人斬り',    cond: '1プレイで敵を250体以上撃破する',                       bonusBP: 400  },
        { id: 'kills_600',    icon: '🔥', name: '伝説の爆買い無双',     cond: '1プレイで敵を600体以上撃破する',                       bonusBP: 900  },
        { id: 'total_2000',   icon: '🏆', name: '商店街の生き字引',     cond: '累計撃破数が2,000体を突破する',                        bonusBP: 1000 },
        { id: 'lv_14',        icon: '⚡', name: '買い物カゴ覚醒',       cond: '1プレイ中にレベル14以上に到達する',                    bonusBP: 500  },
        { id: 'weapon_max',   icon: '🥬', name: '特売奥義MAX',          cond: 'いずれかの武器をLv.5（MAX）まで強化する',              bonusBP: 600  },
        { id: 'sticker_100',  icon: '🎯', name: '50% OFFの達人',        cond: '累計100体以上の敵に半額シールを貼る',                  bonusBP: 500  },
        { id: 'rush_5',       icon: '🛒', name: '暴走カートドライバー', cond: '『閉店5分前ラッシュ』を累計5回発動する',               bonusBP: 450  },
        { id: 'endless_180',  icon: '♾️', name: '深夜の棚卸し3分耐久',  cond: 'エンドレスモードで3分(180秒)以上生存する',             bonusBP: 700  },
        { id: 'endless_300',  icon: '🌙', name: '不眠不休の特売神',     cond: 'エンドレスモードで5分(300秒)以上生存する',             bonusBP: 1600 },
        { id: 'shop_max',     icon: '💰', name: 'お買い物プロ主婦',     cond: '永続強化のいずれかをLv.5(MAX)まで強化する',            bonusBP: 800  }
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
        SUPERMARKET_ISLANDS,
        HUMANOID_ENEMIES,
        STAGES,
        ENDLESS_STAGE,
        WEAPONS,
        PASSIVES,
        SHOP_UPGRADES,
        TITLES,
        getPlayerStats
    };
})();
