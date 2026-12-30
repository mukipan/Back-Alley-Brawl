// ============================================================================
// 深夜の路地裏かくれんぼ脱出!! — 病棟マップ・追跡者・新ボス『這い怨霊・ヨミバイ』・強化・14称号
// ============================================================================
(function () {
    'use strict';

    const TILE = 64; // 64px per grid tile (24 x 18 = 1536 x 1152 arena)

    // Map Legend:
    // '#' = Concrete Wall
    // 'B' = Hospital Bed / Exam Desk (solid obstacle, shorter visual so sightline feels authentic)
    // '.' = Walkable Corridor / Room Floor
    // 'L' = 404番 Hiding Locker (walkable spot you can hide inside!)
    // 'S' = SAYURI Spawn
    // 'E' = Emergency Exit Door (unlocks when all keys are collected!)
    // 'K' = Candidate Key Spawn Spot
    // 'I' = Candidate Item / BP Chart Spawn Spot
    // 'P' = Stalker / Boss Patrol & Spawn Node

    const STAGE_MAPS = [
        // STAGE 1: 停電の2階一般病棟（見通し良好・404ロッカー多め・HANAKO＆零号室）
        [
            '########################',
            '#S..I..#..K..P..#..L..E#',
            '#......#..B..B..#......#',
            '#..L.........#.........#',
            '###.####.###.#.####.####',
            '#..P...#...I...#...K...#',
            '#..B...#.......#...B...#',
            '#......L...P.......L...#',
            '#.####.###...###.####..#',
            '#..K...#.......#...I...#',
            '#......#..B.B..#.......#',
            '#..L...P.......P...L...#',
            '####.####.###.####.#####',
            '#..I...#...K...#...P...#',
            '#..B...#.......#...B...#',
            '#......L...I.......K...#',
            '#..P.......#.......L...#',
            '########################'
        ],
        // STAGE 2: 深夜のICU＆検査室（総看護師長が音に反応＋終盤に新ボス『這い怨霊・ヨミバイ』降臨！）
        [
            '########################',
            '#S...L.#..K..I..#..P..E#',
            '#..B...#........#..B...#',
            '#......P..####..L......#',
            '###.####..#K.#..####.###',
            '#..I......#..#......P..#',
            '#..B..##........##..B..#',
            '#..L..##..P..L..##..K..#',
            '#.###.....####.....###.#',
            '#.....##..#..#..##.....#',
            '#..P..##..I..P..##..I..#',
            '#..K......#..#......L..#',
            '###.####..####..####.###',
            '#..L...P........K...B..#',
            '#..B...#..I..P..#......#',
            '#......#..B..B..#..L...#',
            '#..K.......L.......I...#',
            '########################'
        ],
        // STAGE 3: 封鎖された地下霊安棟（新ボス『這い怨霊・ヨミバイ』常時徘徊＆赤色覚醒脱出!!）
        [
            '########################',
            '#S..L..#..K..P..#..L..E#',
            '#......#..B..B..#......#',
            '#.###......##......###.#',
            '#.#K#..P...##...I..#I#.#',
            '#...#..##......##..#...#',
            '#..L...##..P...##...L..#',
            '####.####..##..####.####',
            '#..P.......##.......K..#',
            '#..B..###..L...###..B..#',
            '#..I..#K#......#P#..I..#',
            '#.....#.#..##..#.#.....#',
            '###.###....##....###.###',
            '#..L...P...I...P....L..#',
            '#..B...###.##.###...B..#',
            '#..K.......##.......K..#',
            '#......L...P...I.......#',
            '########################'
        ]
    ];

    const STAGES = [
        {
            id: 0, num: 1,
            name: '停電の2階・一般病棟',
            sub: '基本のかくれんぼ脱出！非常口の鍵を3本集め、HANAKO＆零号室をかわして脱出せよ！',
            icon: '🔦',
            accent: '#38bdf8',
            floorTint: '#4b5b70',
            floorAlt: '#415064',
            wallTop: '#0b0f19',
            wallFace: '#7a8a9e',
            wallStripe: '#0ea5e9',
            wallTrim: '#cbd5e1',
            keysNeeded: 3,
            darknessAlpha: 0.74,
            stalkers: ['hanako', 'stretcher'],
            bossSpawnAtKeysLeft: -1, // No boss in Stage 1 (pure intro!)
            clearBP: 340
        },
        {
            id: 1, num: 2,
            name: '深夜のICU＆総回診廊下',
            sub: '足音に敏感な総看護師長が巡回！最後の鍵を取ると新ボス『這い怨霊・ヨミバイ』が降臨する!!',
            icon: '🩺',
            accent: '#f43f5e',
            floorTint: '#524969',
            floorAlt: '#473e5c',
            wallTop: '#100a18',
            wallFace: '#7e6f96',
            wallStripe: '#f43f5e',
            wallTrim: '#d8b4fe',
            keysNeeded: 4,
            darknessAlpha: 0.78,
            stalkers: ['hanako', 'stretcher', 'matron'],
            bossSpawnAtKeysLeft: 1, // YOMIBAI spawns when 1 key remains!
            clearBP: 580
        },
        {
            id: 2, num: 3,
            name: '封鎖された地下霊安棟・零',
            sub: '最終決戦！新ボス『這い怨霊・ヨミバイ』が常時徘徊＆全鍵回収で赤色コード覚醒!!',
            icon: '🚨',
            accent: '#ef4444',
            floorTint: '#59454e',
            floorAlt: '#4d3b43',
            wallTop: '#14080e',
            wallFace: '#8c6975',
            wallStripe: '#ef4444',
            wallTrim: '#fda4af',
            keysNeeded: 5,
            darknessAlpha: 0.81,
            stalkers: ['hanako', 'matron', 'stretcher'],
            bossSpawnAtKeysLeft: 99, // YOMIBAI stalks from start!
            clearBP: 960
        }
    ];

    const ENDLESS_CONFIG = {
        id: 99, num: 99,
        name: '♾️ 無限深夜回診・エンドレス脱出',
        sub: '1階突破ごとにBP倍率＆恐怖度UP！2階ごとに新ボス『這い怨霊・ヨミバイ』が出現する限界かくれんぼ！',
        icon: '♾️',
        accent: '#a855f7'
    };

    const STALKER_DEFS = {
        hanako: {
            id: 'hanako', charId: 'hanako', name: 'HANAKO',
            color: '#f43f5e',
            patrolSpd: 96, chaseSpd: 156,
            visionRange: 250, visionCos: 0.58, hearRange: 170,
            dmg: 1, desc: '怨念の血包丁でじわじわ迫る'
        },
        stretcher: {
            id: 'stretcher', charId: 'stretcher', name: '零号室',
            color: '#38bdf8',
            patrolSpd: 102, chaseSpd: 162, dashSpd: 310,
            visionRange: 300, visionCos: 0.78, hearRange: 155,
            dmg: 1, desc: '廊下で見つけるとサイレン猛突進!'
        },
        matron: {
            id: 'matron', charId: 'matron', name: '総看護師長',
            color: '#ec4899',
            patrolSpd: 108, chaseSpd: 168,
            visionRange: 240, visionCos: 0.52, hearRange: 310, // Acute hearing!
            dmg: 1, desc: '走る足音に即反応する恐怖の巡回'
        },
        yomibai: {
            id: 'yomibai', charId: 'yomibai', name: '這い怨霊・ヨミバイ',
            color: '#dc2626',
            isBoss: true,
            patrolSpd: 108, chaseSpd: 174,
            visionRange: 305, visionCos: 0.56, hearRange: 270,
            dmg: 2, desc: '6本の蒼白い腕で痙攣しながら這い寄り、絶叫探知＆影急襲を放つ怨霊クリーチャー!'
        }
    };

    const SHOP_UPGRADES = [
        {
            id: 'light', icon: '🔦', name: '高輝度LEDペンライト',
            desc: '懐中電灯の照射距離＆周囲視界が広がる',
            vals: [1.00, 1.14, 1.28, 1.44, 1.62],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 240, 520, 980, 1750]
        },
        {
            id: 'sneak', icon: '👟', name: '静音ナースシューズ',
            desc: '通常移動・忍び足・ダッシュ速度がアップ',
            vals: [1.00, 1.07, 1.15, 1.23, 1.32],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'flash', icon: '⚡', name: '閃光フラッシュ強化',
            desc: '敵を足止めする閃光の範囲＆スタン時間UP',
            vals: [2.8, 3.3, 3.9, 4.5, 5.2],
            fmt: (v) => `${v.toFixed(1)}秒`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'vital', icon: '💉', name: '夜勤タフネス＆耐性',
            desc: '最大ライフ(♥)＆404番ロッカー耐久時間(12秒➔最大20秒)UP',
            vals: [3, 3, 4, 4, 5],
            fmt: (v, lvIdx) => `♥×${v} / 隠れ${12 + (lvIdx || 0) * 2}秒`,
            costs: [0, 300, 680, 1300, 2200]
        },
        {
            id: 'bp', icon: '💰', name: '夜勤手当BP倍率',
            desc: '脱出クリア＆カルテ回収の獲得BP倍率UP',
            vals: [1.00, 1.20, 1.45, 1.75, 2.15],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 350, 800, 1500, 2600]
        }
    ];

    const TITLES = [
        { id: 'first_escape',  icon: '🔦', name: '深夜病棟の生還者',     cond: 'いずれかのステージを脱出クリアする',                   bonusBP: 300  },
        { id: 'stage2_clear',  icon: '🩺', name: '総回診のすり抜け名人', cond: 'ステージ2『深夜のICU＆総回診廊下』を脱出する',         bonusBP: 580  },
        { id: 'stage3_clear',  icon: '🚨', name: 'ヨミバイ完全突破!!', cond: 'ステージ3『地下霊安棟・零』を脱出クリアする',          bonusBP: 1200 },
        { id: 'all3_clear',    icon: '👑', name: '深夜病棟の完全制覇',   cond: '全3ステージをすべて脱出クリアする',                    bonusBP: 1300 },
        { id: 'no_damage',     icon: '✨', name: '完全ステルス看護師',   cond: 'ノーダメージでステージを脱出クリアする',               bonusBP: 650  },
        { id: 'speed_escape',  icon: '⚡', name: '定時ダッシュ脱出',     cond: '75秒以内にステージを脱出クリアする',                   bonusBP: 550  },
        { id: 'locker_5',      icon: '🚪', name: '404番の常連客',        cond: '404番ロッカーに累計5回隠れてやり過ごす',               bonusBP: 350  },
        { id: 'locker_close',  icon: '👁️', name: '404番と目が合った…',   cond: '404番ロッカーでギリギリまで隠れて脱出する',            bonusBP: 450  },
        { id: 'stun_10',       icon: '💥', name: '閃光フラッシュの達人', cond: '閃光フラッシュで追跡者を累計10体スタンさせる',         bonusBP: 450  },
        { id: 'stun_boss',     icon: '👻', name: '怨霊ヨミバイ撃退!!', cond: '新ボス『這い怨霊・ヨミバイ』に閃光フラッシュを直撃させる',     bonusBP: 600  },
        { id: 'charts_25',     icon: '📋', name: '極秘カルテ回収班',     cond: '病棟内のBPカルテを累計25枚回収する',                   bonusBP: 500  },
        { id: 'endless_3f',    icon: '♾️', name: '深夜回診3F突破',       cond: 'エンドレス脱出で3フロア以上突破する',                  bonusBP: 750  },
        { id: 'endless_6f',    icon: '🌙', name: '伝説の夜勤エース',     cond: 'エンドレス脱出で6フロア以上突破する',                  bonusBP: 1600 },
        { id: 'shop_max',      icon: '💰', name: '最強装備ナース',       cond: '夜勤装備強化のいずれかをLv.5(MAX)にする',              bonusBP: 800  }
    ];

    function getPlayerMods(upgrades) {
        const u = upgrades || {};
        const pick = (id) => {
            const def = SHOP_UPGRADES.find((x) => x.id === id);
            const lv = Math.max(1, Math.min(5, Number(u[id]) || 1));
            return def ? def.vals[lv - 1] : 1;
        };
        const vitalLv = Math.max(1, Math.min(5, Number(u.vital) || 1));
        return {
            lightMult: pick('light'),
            speedMult: pick('sneak'),
            flashStunSec: pick('flash'),
            maxHp: pick('vital'),
            lockerMaxSec: 12.0 + (vitalLv - 1) * 2.0,
            bpMult: pick('bp')
        };
    }

    window.SH_DATA = {
        TILE,
        STAGE_MAPS,
        STAGES,
        ENDLESS_CONFIG,
        STALKER_DEFS,
        SHOP_UPGRADES,
        TITLES,
        getPlayerMods
    };
})();
