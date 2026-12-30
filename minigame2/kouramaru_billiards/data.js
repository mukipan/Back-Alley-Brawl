// ============================================================================
// 路地裏シェル・ビリヤード!! — テーブル仕様・30キャラランナー・4ハスラー・8トリックショット
// ============================================================================
(function () {
    'use strict';

    // Canonical Horizontal Pool Table Coordinates (880 x 480)
    // Automatically rotates 90° vertically on Portrait Mobile while keeping characters UPRIGHT!
    const TABLE = {
        W: 880,
        H: 480,
        RAIL: 46,
        MIN_X: 46,
        MAX_X: 834,
        MIN_Y: 46,
        MAX_Y: 434,
        BALL_R: 19,
        CORNER_POCKET_R: 28,
        SIDE_POCKET_R: 25,
        FOOT_SPOT_X: 642,
        FOOT_SPOT_Y: 240,
        HEAD_SPOT_X: 238,
        HEAD_SPOT_Y: 240
    };

    const POCKETS = [
        { x: TABLE.MIN_X + 4, y: TABLE.MIN_Y + 4, r: TABLE.CORNER_POCKET_R, corner: true },
        { x: TABLE.W * 0.5,   y: TABLE.MIN_Y - 3, r: TABLE.SIDE_POCKET_R,   corner: false },
        { x: TABLE.MAX_X - 4, y: TABLE.MIN_Y + 4, r: TABLE.CORNER_POCKET_R, corner: true },
        { x: TABLE.MIN_X + 4, y: TABLE.MAX_Y - 4, r: TABLE.CORNER_POCKET_R, corner: true },
        { x: TABLE.W * 0.5,   y: TABLE.MAX_Y + 3, r: TABLE.SIDE_POCKET_R,   corner: false },
        { x: TABLE.MAX_X - 4, y: TABLE.MAX_Y - 4, r: TABLE.CORNER_POCKET_R, corner: true }
    ];

    // Official Pool Ball Colors (1..9)
    const BALL_STYLES = {
        0: { num: 0, color: '#f8fafc', ring: '#4ade80', text: '#052e16', stripe: false, label: 'CUE' },
        1: { num: 1, color: '#facc15', ring: '#fef08a', text: '#09090b', stripe: false },
        2: { num: 2, color: '#2563eb', ring: '#93c5fd', text: '#ffffff', stripe: false },
        3: { num: 3, color: '#dc2626', ring: '#fca5a5', text: '#ffffff', stripe: false },
        4: { num: 4, color: '#7e22ce', ring: '#d8b4fe', text: '#ffffff', stripe: false },
        5: { num: 5, color: '#ea580c', ring: '#fdba74', text: '#ffffff', stripe: false },
        6: { num: 6, color: '#16a34a', ring: '#86efac', text: '#ffffff', stripe: false },
        7: { num: 7, color: '#881337', ring: '#fda4af', text: '#ffffff', stripe: false },
        8: { num: 8, color: '#18181b', ring: '#94a3b8', text: '#ffffff', stripe: false },
        9: { num: 9, color: '#eab308', ring: '#fef08a', text: '#09090b', stripe: true  }
    };

    // Full Main-Game Character Pool (Randomly assigned to object balls 1..9 every rack!)
    // Excludes `kouramaru` who is ALWAYS the Cue Ball (0)!
    const RUNNER_POOL = [
        { id: 'ryuji',       name: '龍' },
        { id: 'takeshi',     name: 'B-PAN' },
        { id: 'aiki',        name: 'AIKI' },
        { id: 'sayuri',      name: 'SAYURI' },
        { id: 'karin',       name: 'カリン' },
        { id: 'melo',        name: 'メロ' },
        { id: 'sachiko',     name: 'サチコ' },
        { id: 'masaki',      name: 'マサキ' },
        { id: 'ume',         name: 'ウメ婆' },
        { id: 'gensan',      name: '鉄鍋の源さん' },
        { id: 'tanaka',      name: 'タナカ' },
        { id: 'mira',        name: 'バズ姫・ミラ' },
        { id: 'kinokobaa',   name: 'キノコばぁ' },
        { id: 'hanako',      name: 'HANAKO' },
        { id: 'keita',       name: 'ギャンブル兄やん' },
        { id: 'totonoi',     name: 'トトノイ親方' },
        { id: 'stretcher',   name: '零号室' },
        { id: 'matron',      name: '総看護師長' },
        { id: 'slotjack',    name: 'スロットジャック' },
        { id: 'incho',       name: '成金院長' },
        { id: 'gallo',       name: 'Chickenleg' },
        { id: 'gigapump',    name: 'ギガ・パンプ' },
        { id: 'musashi',     name: '零式・ムサシ' },
        { id: 'matryona',    name: 'マトリョーナ' },
        { id: 'kanibbean',   name: 'カニビアン' },
        { id: 'mofumofu',    name: 'モフモフ様' },
        { id: 'error98',     name: 'エラー98' },
        { id: 'locker404',   name: '404番' },
        { id: 'circusjoker', name: 'ジョーカー' },
        { id: 'vulcan',      name: 'バルカン' }
    ];

    // 4 Rival Back-Alley Pool Hustlers (Nine-Ball Match Mode!)
    const HUSTLERS = [
        {
            id: 0, num: 1, charId: 'keita',
            name: 'ギャンブル兄やん',
            title: '路地裏バーの常連ハスラー',
            icon: '🏇',
            feltA: '#14532d', feltB: '#0f3f22',
            accent: '#4ade80',
            aiSkill: 0.42,
            winBP: 340,
            quote: '万馬券の勘で9番をぶち抜いてやるぜ！'
        },
        {
            id: 1, num: 2, charId: 'incho',
            name: '成金院長',
            title: '黄金キューを振るうVIP紳士',
            icon: '💰',
            feltA: '#134e4a', feltB: '#0d3b38',
            accent: '#facc15',
            aiSkill: 0.60,
            winBP: 560,
            quote: '優雅に札束…いや9番を頂戴するとしようか。'
        },
        {
            id: 2, num: 3, charId: 'circusjoker',
            name: 'サーカス・ジョーカー',
            title: '曲芸バンクショットの魔術師',
            icon: '🃏',
            feltA: '#3b0764', feltB: '#260542',
            accent: '#c084fc',
            aiSkill: 0.74,
            winBP: 820,
            quote: 'ククク…盤上の道化どもを全員ポケットへ踊らせてやるよ！'
        },
        {
            id: 3, num: 4, charId: 'musashi',
            name: '零式・ムサシ',
            title: '一刀両断の精密ハスラー王',
            icon: '⚔️',
            feltA: '#172554', feltB: '#0f172a',
            accent: '#38bdf8',
            aiSkill: 0.86,
            winBP: 1180,
            quote: '1ミリの狂いもなし。その甲羅ごと斬り裂いてやろう。'
        }
    ];

    // 8 Handcrafted 1-Player Trick Shot Puzzles (甲羅トリックショット)
    // All coords are in canonical table space (x: 46..834, y: 46..434)
    const TRICK_STAGES = [
        {
            id: 0, num: 1, name: '入門：ストレート＆コーナー', shots: 2, clearBP: 220,
            desc: '基本の2球クリア！1番と9番をそれぞれコーナーポケットへ走らせよう！',
            cue: { x: 240, y: 240 },
            balls: [
                { num: 1, x: 520, y: 170 },
                { num: 9, x: 660, y: 315 }
            ]
        },
        {
            id: 1, num: 2, name: 'サイドポケット連撃', shots: 3, clearBP: 280,
            desc: '上下のサイドポケットを狙って3人をテンポよく流し込め！',
            cue: { x: 200, y: 240 },
            balls: [
                { num: 1, x: 420, y: 145 },
                { num: 2, x: 465, y: 335 },
                { num: 9, x: 685, y: 135 }
            ]
        },
        {
            id: 2, num: 3, name: '一撃コンビネーション!!', shots: 2, clearBP: 340,
            desc: '1番を当てて9番をコーナーへ弾き飛ばす爽快コンビショット！',
            cue: { x: 230, y: 240 },
            balls: [
                { num: 1, x: 560, y: 210 },
                { num: 2, x: 430, y: 350 },
                { num: 9, x: 742, y: 112 }
            ]
        },
        {
            id: 3, num: 4, name: '壁反射・バンクショット', shots: 2, clearBP: 400,
            desc: '真ん中に邪魔なガード役が立ち塞がる！上クッション反射で1番を撃ち抜け！',
            cue: { x: 210, y: 330 },
            balls: [
                { num: 1, x: 615, y: 165 },
                { num: 8, x: 430, y: 245 }, // Blocker (also needs potting or clean clear!)
                { num: 9, x: 735, y: 345 }
            ]
        },
        {
            id: 4, num: 5, name: '引き球コントロール試験', shots: 3, clearBP: 460,
            desc: '打点パネルで下側（引き球）を狙って手球を戻し、連続ポケットを決めろ！',
            cue: { x: 260, y: 150 },
            balls: [
                { num: 1, x: 735, y: 110 },
                { num: 2, x: 205, y: 355 },
                { num: 9, x: 735, y: 365 }
            ]
        },
        {
            id: 5, num: 6, name: '路地裏クラスター崩し', shots: 3, clearBP: 540,
            desc: '密集した4人のキャラを強ショットで一気に吹き飛ばして複数ポケットを狙え！',
            cue: { x: 210, y: 240 },
            balls: [
                { num: 1, x: 610, y: 240 },
                { num: 2, x: 652, y: 214 },
                { num: 3, x: 652, y: 266 },
                { num: 9, x: 694, y: 240 }
            ]
        },
        {
            id: 6, num: 7, name: '四隅スナイプ4連発', shots: 4, clearBP: 650,
            desc: 'テーブルの四隅に待機する4人の本編キャラを4球以内で全員ポケットせよ！',
            cue: { x: 440, y: 240 },
            balls: [
                { num: 1, x: 165, y: 130 },
                { num: 2, x: 715, y: 130 },
                { num: 3, x: 165, y: 350 },
                { num: 9, x: 715, y: 350 }
            ]
        },
        {
            id: 7, num: 8, name: '伝説の甲羅ブレイク最終試練', shots: 4, clearBP: 900,
            desc: '6人の本編キャラをわずか4ショットで全員ポケットへ沈める究極トリック！',
            cue: { x: 215, y: 240 },
            balls: [
                { num: 1, x: 560, y: 240 },
                { num: 2, x: 604, y: 212 },
                { num: 3, x: 604, y: 268 },
                { num: 4, x: 730, y: 118 },
                { num: 5, x: 730, y: 362 },
                { num: 9, x: 652, y: 240 }
            ]
        }
    ];

    const SHOP_UPGRADES = [
        {
            id: 'guide', icon: '🎯', name: '甲羅照準ガイド延長',
            desc: '的球の飛び出し予測線＆クッション反射ガイドが長くなる',
            vals: [1.00, 1.35, 1.75, 2.25, 2.85],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 240, 520, 980, 1750]
        },
        {
            id: 'power', icon: '💥', name: 'スーパー甲羅ブレイク',
            desc: '最大ショット初速＆ブレイク時の吹き飛ばし力UP',
            vals: [1.00, 1.08, 1.16, 1.24, 1.34],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'spin', icon: '🌀', name: '超スピン＆引き球制御',
            desc: '押し球・引き球・左右ひねりの効きが大幅アップ',
            vals: [1.00, 1.18, 1.38, 1.60, 1.88],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 240, 540, 1000, 1800]
        },
        {
            id: 'skill', icon: '🔥', name: '甲羅ターボ充填効率',
            desc: '必殺『甲羅ターボ』ゲージの溜まりやすさ＆衝撃波UP',
            vals: [1.00, 1.20, 1.45, 1.75, 2.10],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 600, 1150, 2000]
        },
        {
            id: 'bp', icon: '💰', name: 'ハスラー賞金BP倍率',
            desc: '対戦勝利＆トリッククリアの獲得BP倍率UP',
            vals: [1.00, 1.20, 1.45, 1.75, 2.15],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 350, 800, 1500, 2600]
        }
    ];

    const TITLES = [
        { id: 'first_win',    icon: '🎱', name: '路地裏ハスラー見習い', cond: 'ナインボール対戦で1勝する',                         bonusBP: 300  },
        { id: 'beat_h2',      icon: '💰', name: '黄金キュー撃破!!',     cond: '成金院長にナインボールで勝利する',                  bonusBP: 500  },
        { id: 'beat_h3',      icon: '🃏', name: '道化の曲芸破り',       cond: 'サーカス・ジョーカーに勝利する',                    bonusBP: 750  },
        { id: 'beat_h4',      icon: '⚔️', name: '路地裏ビリヤード王!!', cond: '最強ハスラー『零式・ムサシ』に勝利する',            bonusBP: 1300 },
        { id: 'all_hustlers', icon: '👑', name: '全4ハスラー完全制覇',  cond: '4人すべてのハスラーに勝利する',                     bonusBP: 1500 },
        { id: 'early_9',      icon: '⚡', name: '9番一撃コンビ勝利!!',  cond: '盤面に他の球が残った状態で9番を沈めて勝利する',     bonusBP: 650  },
        { id: 'double_pot',   icon: '✨', name: '1ショット2人同時落とし', cond: '1回のショットで2キャラ以上同時にポケットする',    bonusBP: 550  },
        { id: 'runout_3',     icon: '🔥', name: '3連続ポケットの名手',  cond: 'ミスなく3回連続でポケットを成功させる',             bonusBP: 500  },
        { id: 'turbo_pot',    icon: '🐢', name: '甲羅ターボの破壊神',   cond: '必殺『甲羅ターボ』ショットでポケットを決める',      bonusBP: 400  },
        { id: 'pots_30',      icon: '🛍️', name: 'ポケット累計30人',     cond: '通算30キャラ以上をポケットへ沈める',                bonusBP: 450  },
        { id: 'pots_100',     icon: '🏆', name: '伝説のシェルストライカー', cond: '通算100キャラ以上をポケットへ沈める',           bonusBP: 1100 },
        { id: 'trick_1',      icon: '🎯', name: 'トリックショット入門', cond: '1人用トリックショットを1ステージクリアする',        bonusBP: 300  },
        { id: 'trick_4',      icon: '🌟', name: '曲芸甲羅の達人',       cond: 'トリックショットを4ステージ以上クリアする',         bonusBP: 700  },
        { id: 'trick_all',    icon: '💎', name: '全8トリック完全制覇!!', cond: 'トリックショット全8ステージをクリアする',          bonusBP: 1600 },
        { id: 'no_foul_win',  icon: '✨', name: 'ノーファウル完璧勝利', cond: 'ファウル0回でナインボール対戦に勝利する',           bonusBP: 600  },
        { id: 'shop_max',     icon: '🔧', name: '最強カスタム甲羅',     cond: '甲羅カスタム強化のいずれかをLv.5(MAX)にする',       bonusBP: 800  }
    ];

    function getMods(upgrades) {
        const u = upgrades || {};
        const pick = (id) => {
            const def = SHOP_UPGRADES.find((x) => x.id === id);
            const lv = Math.max(1, Math.min(5, Number(u[id]) || 1));
            return def ? def.vals[lv - 1] : 1;
        };
        return {
            guideMult: pick('guide'),
            powerMult: pick('power'),
            spinMult:  pick('spin'),
            skillMult: pick('skill'),
            bpMult:    pick('bp')
        };
    }

    window.KB_DATA = {
        TABLE,
        POCKETS,
        BALL_STYLES,
        RUNNER_POOL,
        HUSTLERS,
        TRICK_STAGES,
        SHOP_UPGRADES,
        TITLES,
        getMods
    };
})();
