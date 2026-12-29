// ============================================================================
// 3分厳守!! ママチャリ爆走デリバリー — 全3ステージ設定・ママチャリ強化・称号＆ボーナスBP
// ============================================================================
(function () {
    'use strict';

    // 全3ステージ定義（昼の商店街 ➔ 夕方の病院前 ➔ 深夜の路地裏）
    const STAGES = [
        {
            id: 0,
            num: 1,
            name: '昼の商店街ロード',
            sub: '特売カート＆激おこキノコばぁを切り抜けろ！',
            timeIcon: '☀️',
            theme: 'day',
            difficulty: '★★☆☆☆',
            length: 1650,
            targetDeliveries: 5,
            baseSpeed: 285,
            maxSpeed: 395,
            spawnIntervalBase: 1.08,
            spawnIntervalMin: 0.64,
            clearBonusBP: 250,
            deliveryBaseBP: 65,
            vipChance: 0.25,
            bossId: 'kinokobaa',
            bossName: '激おこキノコばぁ軍団',
            bossQuote: 'そんなん知らんし!! 通さへんわよ!!💢',
            bossStartRatio: 0.64,
            hazards: ['crate', 'cart', 'kinoko', 'manhole'],
            customers: [
                { id: 'ryuji',  name: '龍',           order: '激辛チャーシュー麺' },
                { id: 'takeshi',name: 'B-PAN',        order: '大盛スタミナ丼' },
                { id: 'gensan', name: '鉄鍋の源さん', order: '特製ラー油補充' },
                { id: 'aiki',   name: 'AIKI',         order: '煮込みハンバーグ麺' }
            ],
            vipCustomers: [
                { id: 'incho',  name: '成金院長',     order: '👑 黄金フカヒレ麺' }
            ]
        },
        {
            id: 1,
            num: 2,
            name: '夕暮れの病院通り',
            sub: '逆走ストレッチャー＆高圧マンホール蒸気の猛攻！',
            timeIcon: '🌇',
            theme: 'sunset',
            difficulty: '★★★★☆',
            length: 2250,
            targetDeliveries: 7,
            baseSpeed: 325,
            maxSpeed: 450,
            spawnIntervalBase: 0.94,
            spawnIntervalMin: 0.54,
            clearBonusBP: 450,
            deliveryBaseBP: 95,
            vipChance: 0.32,
            bossId: 'stretcher',
            bossName: '暴走零号室＆地下蒸気隊',
            bossQuote: '緊急搬送!! どけェェェ!!🛏️💨',
            bossStartRatio: 0.62,
            hazards: ['stretcher', 'manhole', 'vending', 'crate', 'kinoko'],
            customers: [
                { id: 'sayuri',  name: 'SAYURI',           order: '夜勤前カフェラテ麺' },
                { id: 'ume',     name: 'ウメ婆',           order: 'やわらか特製うどん' },
                { id: 'totonoi', name: 'トトノイ親方',     order: 'サウナ飯・激熱担々麺' },
                { id: 'keita',   name: 'ギャンブル兄やん', order: '必勝カツカレー麺' }
            ],
            vipCustomers: [
                { id: 'incho',   name: '成金院長',         order: '👑 院長室特上コース' }
            ]
        },
        {
            id: 2,
            num: 3,
            name: '深夜のネオン路地裏',
            sub: '赤信号レーザー＆全怪人総出のガチ最速決戦!!',
            timeIcon: '🌃',
            theme: 'night',
            difficulty: '★★★★★',
            length: 2900,
            targetDeliveries: 9,
            baseSpeed: 360,
            maxSpeed: 505,
            spawnIntervalBase: 0.84,
            spawnIntervalMin: 0.45,
            clearBonusBP: 800,
            deliveryBaseBP: 130,
            vipChance: 0.40,
            bossId: 'traffic',
            bossName: 'トラフィック＆魔王ラセツ関所',
            bossQuote: '赤信号違反ハ許サヌ!! 雷撃処刑ダ!!🚦⚡',
            bossStartRatio: 0.58,
            hazards: ['traffic', 'stretcher', 'manhole', 'vending', 'kinoko', 'cart'],
            customers: [
                { id: 'ryuji',   name: '龍',               order: '深夜の背脂マシマシ' },
                { id: 'slotjack',name: 'スロット・ジャック', order: '777ラッキー中華そば' },
                { id: 'keita',   name: 'ギャンブル兄やん', order: '万馬券祝賀ラーメン' },
                { id: 'totonoi', name: 'トトノイ親方',     order: 'ととのい極辛味噌' }
            ],
            vipCustomers: [
                { id: 'incho',   name: '成金院長',         order: '👑 深夜のVIP黄金麺' },
                { id: 'maou',    name: '魔王ラセツ',       order: '👑 地獄の獄炎極辛麺' }
            ]
        }
    ];

    // ママチャリ強化定義（Lv.1〜Lv.5）
    const UPGRADES = [
        {
            id: 'speed',
            icon: '🚲',
            name: 'ペダル加速',
            desc: '巡航速度・全開ブースト力＆3分タイマー余裕がUP',
            maxLv: 5,
            costs: [0, 300, 700, 1400, 2500],
            effectText(lv) {
                const pct = (lv - 1) * 8;
                const boostBonus = (lv - 1) * 5;
                return lv === 1 ? '標準ギア (+0%)' : `速度 +${pct}% ／ ブースト +${boostBonus}%`;
            }
        },
        {
            id: 'jump',
            icon: '🛞',
            name: 'ウィリー跳躍',
            desc: 'ジャンプ高度・滞空・ジャスト回避判定＆急降下応答がUP',
            maxLv: 5,
            costs: [0, 300, 700, 1400, 2500],
            effectText(lv) {
                const jPct = (lv - 1) * 7;
                const jdMs = (lv - 1) * 12;
                return lv === 1 ? '標準サスペンション' : `跳躍 +${jPct}% ／ 回避枠 +${jdMs}%`;
            }
        },
        {
            id: 'stability',
            icon: '🍜',
            name: 'おかもち安定',
            desc: '衝突時のスープこぼれ大幅軽減＆配達時の熱々回復量UP',
            maxLv: 5,
            costs: [0, 300, 700, 1400, 2500],
            effectText(lv) {
                const cut = (lv - 1) * 14;
                return lv === 1 ? '標準おかもち (耐性0%)' : `こぼれ軽減 -${cut}% ／ 回復強化`;
            }
        }
    ];

    // 特定スコア・実績達成の称号＆初回ボーナスBP（全10種）
    const TITLES = [
        { id: 'st1_clear',  icon: '🚲', name: '見習い出前娘',         cond: 'ステージ1「昼の商店街」をクリア',           bonusBP: 300  },
        { id: 'st2_clear',  icon: '🌇', name: '病院通りの疾風',       cond: 'ステージ2「夕暮れの病院通り」をクリア',     bonusBP: 600  },
        { id: 'all_clear',  icon: '👑', name: '3分厳守の伝説',        cond: '全3ステージを完全制覇',                     bonusBP: 1500 },
        { id: 'jd_5',       icon: '⚡', name: 'ジャスト回避の達人',   cond: '1ランでジャスト回避を5回達成',              bonusBP: 400  },
        { id: 'no_spill',   icon: '🍜', name: 'こぼさぬ神業',         cond: '1度も衝突せずステージクリア（熱々S評価）',   bonusBP: 1000 },
        { id: 'combo_10',   icon: '🔥', name: '音速10コンボ',         cond: '1ランで最大10コンボを達成',                 bonusBP: 700  },
        { id: 'score_5k',   icon: '🥉', name: '快走デリバラー',       cond: '1ランでスコア 5,000点 を達成',              bonusBP: 500  },
        { id: 'score_12k',  icon: '🥈', name: '爆速おかもちマスター', cond: '1ランでスコア 12,000点 を達成',             bonusBP: 1000 },
        { id: 'score_25k',  icon: '🥇', name: '路地裏の出前神',       cond: '1ランでスコア 25,000点 を達成',             bonusBP: 2000 },
        { id: 'full_tune',    icon: '🔧', name: '魔改造ママチャリ',     cond: 'ママチャリ強化3項目をすべてLv.5にする',         bonusBP: 2000 },
        { id: 'endless_2k',   icon: '♾️', name: '無限のペダル',         cond: 'エンドレスモードで走行距離 2,000m 到達',        bonusBP: 800  },
        { id: 'endless_5k',   icon: '🌪️', name: '永遠の3分厳守',        cond: 'エンドレスモードで走行距離 5,000m 到達',        bonusBP: 1800 },
        { id: 'endless_15del',icon: '🍜', name: '底なしの胃袋キラー',   cond: 'エンドレスモードで1ラン 15軒配達達成',          bonusBP: 2400 }
    ];

    // エンドレスモード定義（1,200mごとに時間帯＆ゾーン循環＋ボス妨害ウェーブ＋報酬倍率UP!）
    const ENDLESS_CONFIG = {
        zoneLength: 1200,
        bossStartRatio: 0.65,
        deliveryInterval: 310,
        getZoneTemplate(zoneNum) {
            const z = Math.max(1, Math.floor(Number(zoneNum) || 1));
            const base = STAGES[(z - 1) % STAGES.length];
            const loop = Math.floor((z - 1) / STAGES.length) + 1;
            const bpMult = Number((1.0 + (z - 1) * 0.22).toFixed(2));
            const baseSpeed = Math.min(540, 305 + (z - 1) * 26);
            const maxSpeed  = Math.min(605, 390 + (z - 1) * 28);
            const spawnBase = Math.max(0.46, 0.98 - (z - 1) * 0.075);
            const spawnMin  = Math.max(0.36, 0.60 - (z - 1) * 0.035);
            const vipChance = Math.min(0.62, 0.28 + (z - 1) * 0.05);
            return Object.assign({}, base, {
                isEndless: true,
                zoneNum: z,
                loopNum: loop,
                name: `ZONE ${z}：${base.name}${loop > 1 ? ` (${loop}周目)` : ''}`,
                baseSpeed,
                maxSpeed,
                spawnIntervalBase: spawnBase,
                spawnIntervalMin: spawnMin,
                deliveryBaseBP: Math.round(75 * bpMult),
                zoneClearBonusBP: Math.round(140 * bpMult),
                bpMult,
                vipChance
            });
        }
    };

    function getBikeStats(upg) {
        const s = Math.max(1, Math.min(5, Number(upg && upg.speed) || 1));
        const j = Math.max(1, Math.min(5, Number(upg && upg.jump) || 1));
        const b = Math.max(1, Math.min(5, Number(upg && upg.stability) || 1));
        return {
            speedMult:      1.0 + (s - 1) * 0.075,
            boostMult:      1.38 + (s - 1) * 0.055,
            timerDrainMult: 1.0 - (s - 1) * 0.05,
            jumpVel:        560 + (j - 1) * 34,
            gravity:        1520 - (j - 1) * 45,
            justDodgeZone:  46 + (j - 1) * 7,
            spillDamage:    Math.round(30 * (1 - (b - 1) * 0.14)), // Lv1:30 -> Lv5:13!
            deliverHeal:    12 + (b - 1) * 4.5,
            invulnDur:      1.15 + (b - 1) * 0.12
        };
    }

    window.KD_DATA = {
        STAGES,
        UPGRADES,
        TITLES,
        ENDLESS_CONFIG,
        getBikeStats
    };
})();
