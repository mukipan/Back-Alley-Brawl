// ============================================================================
// タナカの定時退社ディフェンス!! v2 — 上位幹部敵＋新ビジネス怪獣BOSS3体・完全バランス調整版
// ============================================================================
(function () {
    'use strict';

    const COLS = 14;
    const ROWS = 8;
    const TILE = 60; // 840 x 480 tactical office grid

    // 8 Authentic Main-Game Defender Units (Lv.1 -> Lv.2 -> Lv.3)
    const UNITS = [
        {
            id: 'tanaka', charId: 'tanaka', name: 'タナカ', role: '万能・連射', icon: '💼',
            cost: 60, upgCosts: [70, 130],
            range: 155, atk: 24, rate: 1.55,
            kind: 'shot', projCol: '#38bdf8', projSpd: 480,
            accent: '#38bdf8',
            desc: '名刺＆高速書類弾で安定処理！コスパ最強の主力。'
        },
        {
            id: 'ryuji', charId: 'ryuji', name: '龍', role: '近接・高火力', icon: '🥊',
            cost: 90, upgCosts: [100, 175],
            range: 102, atk: 54, rate: 1.70,
            kind: 'melee', projCol: '#60a5fa', knockback: 16,
            accent: '#60a5fa',
            desc: '超至近距離の鬼ラッシュ＆少し押し戻し！曲がり角に最適。'
        },
        {
            id: 'sayuri', charId: 'sayuri', name: 'SAYURI', role: '減速・点滴', icon: '💉',
            cost: 100, upgCosts: [110, 185],
            range: 175, atk: 18, rate: 1.20,
            kind: 'slow', projCol: '#f472b6', projSpd: 420, slowFactor: 0.52, slowSec: 2.6,
            accent: '#f472b6',
            desc: '麻酔点滴で敵の移動速度を48%ダウン！ボス戦の必須サポーター。'
        },
        {
            id: 'masaki', charId: 'masaki', name: 'マサキ', role: '超長射程', icon: '⚾',
            cost: 115, upgCosts: [125, 210],
            range: 290, atk: 68, rate: 0.78,
            kind: 'sniper', projCol: '#f87171', projSpd: 720, critChance: 0.28,
            accent: '#ef4444',
            desc: '165km/h剛速球で画面奥まで狙撃！高確率で1.9倍クリティカル。'
        },
        {
            id: 'karin', charId: 'karin', name: 'カリン', role: '連鎖バウンド', icon: '🍜',
            cost: 120, upgCosts: [130, 220],
            range: 175, atk: 30, rate: 1.35,
            kind: 'chain', projCol: '#fb7185', projSpd: 500, bounces: 3,
            accent: '#f43f5e',
            desc: '熱々ラーメン丼が敵から敵へ最大3〜4体バウンドする集団キラー！'
        },
        {
            id: 'sachiko', charId: 'sachiko', name: 'サチコ', role: '加速＆金策', icon: '🛍️',
            cost: 125, upgCosts: [135, 225],
            range: 150, atk: 20, rate: 1.15,
            kind: 'support', projCol: '#ec4899', projSpd: 440, auraRateBonus: 0.25, goldBonus: 0.35,
            accent: '#ec4899',
            desc: '周囲の味方の攻撃速度+25%＋範囲内の撃破報酬(資金)が+35%！'
        },
        {
            id: 'gensan', charId: 'gensan', name: '鉄鍋の源さん', role: '範囲爆発', icon: '🍳',
            cost: 150, upgCosts: [160, 260],
            range: 165, atk: 58, rate: 0.72,
            kind: 'bomb', projCol: '#fb923c', projSpd: 360, splashR: 78, burnDps: 16,
            accent: '#f97316',
            desc: '激辛鉄鍋ボムで範囲爆発＆継続炎上！密集ウェーブを一掃!!'
        },
        {
            id: 'vulcan', charId: 'vulcan', name: 'バルカン', role: '貫通レーザー', icon: '🌋',
            cost: 215, upgCosts: [230, 360],
            range: 235, atk: 112, rate: 0.65,
            kind: 'laser', projCol: '#facc15', pierce: true,
            accent: '#facc15',
            desc: '最強決戦兵器！直線上の敵すべてを焼き払う極太マグマ貫通砲!!'
        }
    ];

    // 11 Enemy Types across 3 Clear Tiers (Simulation-Verified Balance!):
    // - Mobs & Mid: memo, phone, error98, locker404, matron
    // - Upper-Tier Elites (`isElite: true`, former bosses!): incho, gigapump, maou
    // - Brand-New Original Business-Monster TRUE BOSSES (`isBoss: true`!):
    //     1) boss_copier   : 📠 複合機キメラ・ペーパージャム
    //     2) boss_hydra    : 📊 暴走KPI魔獣・ノルマ・ヒドラ
    //     3) boss_overtime : 🕒 終電喰らいの残業魔神・オーバータイム・ロード
    const ENEMIES = {
        memo: {
            id: 'memo', name: '急ぎの企画書', isCustomMob: true, mobKind: 'memo',
            hp: 75, speed: 94, reward: 10, dmg: 1, r: 16, color: '#fef08a'
        },
        phone: {
            id: 'phone', name: 'クレーム電話', isCustomMob: true, mobKind: 'phone',
            hp: 150, speed: 68, reward: 13, dmg: 1, r: 18, color: '#f87171'
        },
        error98: {
            id: 'error98', charId: 'error98', name: 'エラー98（緊急バグ）',
            hp: 230, speed: 102, reward: 17, dmg: 1, r: 20, color: '#38bdf8'
        },
        locker404: {
            id: 'locker404', charId: 'locker404', name: '404番（山積み残業）',
            hp: 580, speed: 46, reward: 25, dmg: 2, r: 23, color: '#e11d48'
        },
        matron: {
            id: 'matron', charId: 'matron', name: '総看護師長（鬼監査）',
            hp: 420, speed: 86, reward: 24, dmg: 2, r: 21, color: '#ec4899'
        },

        // ★ 上位敵（幹部級・元ボス勢）
        incho: {
            id: 'incho', charId: 'incho', name: '【幹部】成金役員', isElite: true,
            hp: 1350, speed: 52, reward: 48, dmg: 3, r: 25, color: '#facc15'
        },
        gigapump: {
            id: 'gigapump', charId: 'gigapump', name: '【幹部】ギガ・パワハラ部長', isElite: true,
            hp: 2450, speed: 44, reward: 68, dmg: 4, r: 27, color: '#fb923c'
        },
        maou: {
            id: 'maou', charId: 'maou', name: '【大幹部】魔王ブラック社長', isElite: true,
            hp: 4200, speed: 42, reward: 100, dmg: 5, r: 29, color: '#c084fc'
        },

        // 👹 真・オリジナル ビジネス怪獣BOSS（3体）
        boss_copier: {
            id: 'boss_copier', name: '📠 複合機キメラ・ペーパージャム',
            isCustomBoss: true, bossKind: 'copier', isBoss: true,
            hp: 11800, speed: 41, reward: 220, dmg: 8, r: 34, color: '#ef4444',
            skillCd: 6.0, titleTag: '無限印刷怪獣'
        },
        boss_hydra: {
            id: 'boss_hydra', name: '📊 暴走KPI魔獣・ノルマ・ヒドラ',
            isCustomBoss: true, bossKind: 'hydra', isBoss: true,
            hp: 17500, speed: 40, reward: 320, dmg: 10, r: 36, color: '#f97316',
            skillCd: 7.0, titleTag: '右肩上がり三頭魔獣'
        },
        boss_overtime: {
            id: 'boss_overtime', name: '🕒 残業魔神・オーバータイム・ロード',
            isCustomBoss: true, bossKind: 'overtime', isBoss: true,
            hp: 34000, speed: 38, reward: 500, dmg: 15, r: 38, color: '#c084fc',
            skillCd: 7.5, titleTag: '終電喰らいの漆黒魔神'
        }
    };

    const STAGES = [
        {
            id: 0, num: 1,
            name: '本社3F・一般オフィス',
            sub: '上位敵『成金役員』らを撃退し、最終波のビジネス怪獣『📠 複合機キメラ・ペーパージャム』を倒せ！',
            icon: '🏢', accent: '#38bdf8',
            floorA: '#1e293b', floorB: '#172033', pathCol: '#334155',
            startGold: 210, wavesCount: 10, clearBP: 420,
            bossPreview: '📠 複合機キメラ・ペーパージャム',
            paths: [
                [[0, 1], [3, 1], [3, 6], [7, 6], [7, 1], [11, 1], [11, 6], [13, 6]]
            ],
            pads: [
                [1, 2], [2, 2], [2, 4], [4, 2], [4, 4], [5, 5],
                [6, 3], [6, 5], [8, 2], [8, 4], [9, 2], [10, 3], [10, 5], [12, 4]
            ]
        },
        {
            id: 1, num: 2,
            name: '深夜の会議室＆サーバー室',
            sub: '2ルート合流！上位敵『パワハラ部長＆魔王社長』の猛攻を耐え、新BOSS『📊 ノルマ・ヒドラ』を粉砕せよ！',
            icon: '🖥️', accent: '#f97316',
            floorA: '#1f1930', floorB: '#171224', pathCol: '#35284c',
            startGold: 240, wavesCount: 12, clearBP: 720,
            bossPreview: '📊 暴走KPI魔獣・ノルマ・ヒドラ',
            paths: [
                [[0, 1], [5, 1], [5, 3], [9, 3], [9, 1], [12, 1], [12, 4], [13, 4]],
                [[0, 6], [5, 6], [5, 4], [9, 4], [9, 6], [12, 6], [12, 4], [13, 4]]
            ],
            pads: [
                [1, 2], [2, 2], [3, 2], [1, 5], [3, 5], [4, 3],
                [6, 2], [6, 5], [7, 2], [7, 5], [8, 2], [8, 5], [10, 2], [10, 5], [11, 3]
            ]
        },
        {
            id: 2, num: 3,
            name: '最上階・ブラック社長室',
            sub: '最終決戦15波！幹部総動員の果てに現れる終電喰らいの真BOSS『🕒 オーバータイム・ロード』を撃破せよ!!',
            icon: '🕒', accent: '#c084fc',
            floorA: '#23131e', floorB: '#180c15', pathCol: '#3d1c2e',
            startGold: 270, wavesCount: 15, clearBP: 1200,
            bossPreview: '🕒 残業魔神・オーバータイム・ロード',
            paths: [
                [[0, 2], [2, 2], [2, 6], [5, 6], [5, 1], [8, 1], [8, 6], [11, 6], [11, 2], [13, 2]],
                [[0, 5], [2, 5], [2, 6], [5, 6], [5, 1], [8, 1], [8, 6], [11, 6], [11, 2], [13, 2]]
            ],
            pads: [
                [1, 1], [1, 3], [3, 2], [3, 4], [4, 3], [4, 5],
                [6, 2], [6, 4], [7, 3], [7, 5], [9, 2], [9, 4], [10, 3], [10, 5], [12, 3], [12, 5]
            ]
        }
    ];

    // Simulation-Tuned Wave Generator (Upper-Tier Elites mid-late + True Business-Monster Bosses!)
    function buildWaveQueue(stageId, waveNum, isEndless) {
        const q = [];
        let hpMult, bossHpMult;
        if (isEndless) {
            hpMult = 1.0 + (waveNum - 1) * 0.14 + Math.pow(Math.max(0, waveNum - 8), 1.38) * 0.085;
            bossHpMult = (waveNum <= 10)
                ? 0.65 * Math.pow(1.16, Math.floor(waveNum / 5))
                : 0.95 * Math.pow(1.28, (waveNum - 10) / 5.0);
        } else {
            hpMult = 1.0 + (stageId || 0) * 0.18 + (waveNum - 1) * 0.12 + Math.max(0, waveNum - 8) * 0.08;
            bossHpMult = 1.0;
        }
        const spdMult = 1.0 + Math.min(0.30, (waveNum - 1) * 0.015);

        const pushGrp = (typeId, count, interval, pathIdx) => {
            const isB = !!(ENEMIES[typeId] && ENEMIES[typeId].isBoss);
            for (let i = 0; i < count; i++) {
                q.push({ typeId, delay: i === 0 ? 0.35 : interval, hpMult: isB ? bossHpMult : hpMult, spdMult, pathIdx });
            }
        };

        if (waveNum === 1) {
            pushGrp('memo', 6, 0.90, 0);
            pushGrp('phone', 3, 1.00, 0);
        } else if (waveNum === 2) {
            pushGrp('memo', 6, 0.78, 0);
            pushGrp('phone', 5, 0.88, 1);
        } else if (waveNum === 3) {
            pushGrp('phone', 6, 0.82, 0);
            pushGrp('error98', 5, 0.82, 1);
        } else if (waveNum === 4) {
            pushGrp('memo', 7, 0.62, 0);
            pushGrp('locker404', 3, 1.45, 1);
            pushGrp('error98', 4, 0.75, 0);
        } else {
            const baseCnt = Math.min(16, 6 + Math.floor(waveNum * 0.85));
            pushGrp('memo', Math.ceil(baseCnt * 0.40), Math.max(0.36, 0.74 - waveNum * 0.02), 0);
            pushGrp('phone', Math.ceil(baseCnt * 0.32), Math.max(0.42, 0.78 - waveNum * 0.02), 1);
            pushGrp('error98', Math.ceil(baseCnt * 0.34), Math.max(0.42, 0.76 - waveNum * 0.02), 0);
            if (waveNum >= 5) pushGrp('locker404', Math.min(5, Math.floor(waveNum * 0.35)), 1.35, 0);
            if (waveNum >= 6) pushGrp('matron', Math.min(6, Math.floor((waveNum - 3) * 0.50)), 1.00, 1);
        }

        // Upper-Tier Elites (former bosses `incho`, `gigapump`, `maou`)!
        let hasElite = false;
        if (isEndless) {
            if (waveNum >= 4 && waveNum % 2 === 0) { hasElite = true; pushGrp('incho', 1 + Math.floor(waveNum / 10), 2.0, 0); }
            if (waveNum >= 7 && waveNum % 3 === 0) { hasElite = true; pushGrp('gigapump', 1 + Math.floor(waveNum / 14), 2.2, 1); }
            if (waveNum >= 11 && waveNum % 3 === 2) { hasElite = true; pushGrp('maou', 1 + Math.floor(waveNum / 16), 2.4, 0); }
        } else {
            if (stageId === 0) {
                if (waveNum === 6 || waveNum === 8) { hasElite = true; pushGrp('incho', 1, 2.0, 0); }
                if (waveNum === 9) { hasElite = true; pushGrp('incho', 1, 1.8, 0); pushGrp('gigapump', 1, 2.2, 0); }
            } else if (stageId === 1) {
                if (waveNum === 5 || waveNum === 7) { hasElite = true; pushGrp('incho', 1, 2.0, 0); }
                if (waveNum === 8 || waveNum === 10) { hasElite = true; pushGrp('gigapump', 1, 2.0, 1); }
                if (waveNum === 11) { hasElite = true; pushGrp('incho', 1, 1.8, 0); pushGrp('gigapump', 1, 2.0, 1); pushGrp('maou', 1, 2.4, 0); }
            } else if (stageId === 2) {
                if (waveNum === 5 || waveNum === 7) { hasElite = true; pushGrp('incho', 1, 1.8, 0); }
                if (waveNum === 8 || waveNum === 10) { hasElite = true; pushGrp('gigapump', 1, 1.8, 1); }
                if (waveNum === 11 || waveNum === 13) { hasElite = true; pushGrp('maou', 1, 2.2, 0); pushGrp('incho', 1, 2.0, 1); }
                if (waveNum === 14) { hasElite = true; pushGrp('maou', 1, 2.0, 0); pushGrp('gigapump', 2, 2.2, 1); }
            }
        }

        // Brand-New Original Business-Monster TRUE BOSSES!
        let hasBoss = false;
        let bossName = '';
        if (isEndless) {
            if (waveNum % 5 === 0) {
                hasBoss = true;
                const cyc = (waveNum / 5) % 3;
                const bid = cyc === 1 ? 'boss_copier' : (cyc === 2 ? 'boss_hydra' : 'boss_overtime');
                bossName = ENEMIES[bid].name;
                pushGrp(bid, 1, 2.5, 0);
                if (waveNum >= 15) pushGrp('maou', 1, 2.0, 1);
            }
        } else {
            if (stageId === 0 && waveNum === 10) {
                hasBoss = true; bossName = ENEMIES.boss_copier.name;
                pushGrp('incho', 1, 2.0, 0);
                pushGrp('boss_copier', 1, 2.6, 0);
            } else if (stageId === 1 && waveNum === 12) {
                hasBoss = true; bossName = ENEMIES.boss_hydra.name;
                pushGrp('gigapump', 1, 2.0, 1);
                pushGrp('boss_hydra', 1, 2.8, 0);
            } else if (stageId === 2 && waveNum === 15) {
                hasBoss = true; bossName = ENEMIES.boss_overtime.name;
                pushGrp('maou', 1, 2.2, 1);
                pushGrp('boss_overtime', 1, 3.0, 0);
            }
        }
        return { queue: q, hasBoss, hasElite, bossName };
    }

    const SHOP_UPGRADES = [
        {
            id: 'gold', icon: '💴', name: '初期社内予算UP',
            desc: 'ゲーム開始時の初期配置資金が増加する',
            vals: [0, 45, 95, 155, 230],
            fmt: (v) => `+${v}G`,
            costs: [0, 240, 520, 980, 1750]
        },
        {
            id: 'atk', icon: '⚔️', name: '全社員チーム火力UP',
            desc: '配置する全本編キャラの攻撃力がアップ',
            vals: [1.00, 1.14, 1.30, 1.48, 1.70],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'rate', icon: '⚡', name: '定時ダッシュ回転率',
            desc: '全ユニットの攻撃速度＆射程がアップ',
            vals: [1.00, 1.09, 1.19, 1.30, 1.44],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'gate', icon: '🚪', name: '18:00改札セキュリティ',
            desc: '定時退社ゲートの最大耐久(♥)＆有給スタンプ威力UP',
            vals: [15, 18, 22, 26, 32],
            fmt: (v) => `♥${v}`,
            costs: [0, 240, 540, 1000, 1800]
        },
        {
            id: 'bp', icon: '💰', name: '定時退社ボーナスBP',
            desc: 'クリア＆エンドレスの獲得BP倍率UP',
            vals: [1.00, 1.20, 1.45, 1.75, 2.15],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 350, 800, 1500, 2600]
        }
    ];

    const TITLES = [
        { id: 'first_clear',    icon: '💼', name: '華麗なる定時退社!!',     cond: 'いずれかのオフィスステージをクリアする',                 bonusBP: 300  },
        { id: 'stage2_clear',   icon: '📊', name: 'ノルマ・ヒドラ討伐!!',   cond: 'ステージ2の新BOSS『ノルマ・ヒドラ』を撃破する',          bonusBP: 620  },
        { id: 'stage3_clear',   icon: '🕒', name: '残業魔神を完全撃破!!',   cond: 'ステージ3の真BOSS『オーバータイム・ロード』を撃破する',  bonusBP: 1400 },
        { id: 'all3_clear',     icon: '👑', name: '最強のワークライフ神',   cond: '全3オフィスステージをすべてクリアする',                  bonusBP: 1500 },
        { id: 'perfect_gate',   icon: '✨', name: '残業ゼロ完璧退社!!',     cond: '改札ダメージ0でステージをクリアする',                    bonusBP: 650  },
        { id: 'unit_lv3',       icon: '⭐', name: 'エース社員育成!!',       cond: '味方ユニットをLv.3(MAX)まで強化する',                    bonusBP: 350  },
        { id: 'place_vulcan',   icon: '🌋', name: '決戦兵器バルカン投入',   cond: 'バルカンをオフィスへ配置する',                           bonusBP: 400  },
        { id: 'stamp_use',      icon: '💮', name: '強制有給スタンプ発動',   cond: '必殺『有給休暇スタンプ!!』を発動する',                   bonusBP: 350  },
        { id: 'kills_100',      icon: '📄', name: 'タスク処理マシーン',     cond: '累計100体以上の残業タスクを撃破する',                    bonusBP: 450  },
        { id: 'kills_400',      icon: '🏆', name: '伝説の残業バスター',     cond: '累計400体以上の残業タスクを撃破する',                    bonusBP: 1000 },
        { id: 'elite_10',       icon: '👔', name: 'ブラック幹部ハンター',   cond: '上位敵（役員・部長・魔王社長）を累計10体撃破する',       bonusBP: 550  },
        { id: 'boss_5',         icon: '📠', name: 'ビジネス怪獣スレイヤー', cond: '真ビジネス怪獣BOSSを累計5体以上撃破する',                bonusBP: 750  },
        { id: 'sachiko_buff',   icon: '🛍️', name: '半額ブースト経営術',     cond: 'サチコを配置して味方ユニットを強化する',                 bonusBP: 350  },
        { id: 'endless_10',     icon: '♾️', name: '無限残業10波突破!!',     cond: 'エンドレス残業地獄でWave 10以上を突破する',              bonusBP: 750  },
        { id: 'endless_20',     icon: '🌙', name: '不滅の定時死守王',       cond: 'エンドレス残業地獄でWave 20以上を突破する',              bonusBP: 1800 },
        { id: 'fast_clear',     icon: '⏩', name: '倍速テキパキ退社',       cond: '2倍速を使ってステージをクリアする',                      bonusBP: 400  },
        { id: 'beat_copier',    icon: '🖨️', name: '紙詰まり修理マイスター', cond: '新BOSS『複合機キメラ・ペーパージャム』を撃破する',       bonusBP: 400  },
        { id: 'shop_max',       icon: '🔧', name: 'ホワイト企業化達成!!',   cond: '永続強化のいずれかをLv.5(MAX)にする',                    bonusBP: 800  }
    ];

    function getMods(upgrades) {
        const u = upgrades || {};
        const pick = (id) => {
            const def = SHOP_UPGRADES.find((x) => x.id === id);
            const lv = Math.max(1, Math.min(5, Number(u[id]) || 1));
            return def ? def.vals[lv - 1] : 1;
        };
        return {
            bonusGold: pick('gold'),
            atkMult:   pick('atk'),
            rateMult:  pick('rate'),
            maxGateHp: pick('gate'),
            bpMult:    pick('bp')
        };
    }

    window.TD_DATA = {
        COLS, ROWS, TILE,
        UNITS,
        ENEMIES,
        STAGES,
        SHOP_UPGRADES,
        TITLES,
        buildWaveQueue,
        getMods
    };
})();
