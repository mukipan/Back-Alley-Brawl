// ============================================================================
// 路地裏パワフル甲子園!! — 本編キャラ9人オーダー・球種・魔球・対戦チーム・14称号
// ============================================================================
(function () {
    'use strict';

    // 球種マスタ（dx: 横変化(-左/+右), dy: 縦落ち(+下), spdRatio: 球速比, color: 軌道色）
    const PITCH_TYPES = {
        straight: { id: 'straight', name: 'ストレート',   short: '直球',   dx:  0.00, dy:  0.02, spdRatio: 1.00, color: '#ffffff', icon: '⚾' },
        slider:   { id: 'slider',   name: 'スライダー',   short: 'スラ',   dx: -0.58, dy:  0.14, spdRatio: 0.87, color: '#38bdf8', icon: '↙️' },
        curve:    { id: 'curve',    name: 'カーブ',       short: 'カーブ', dx: -0.34, dy:  0.62, spdRatio: 0.74, color: '#a855f7', icon: '⤵️' },
        fork:     { id: 'fork',     name: 'フォーク',     short: 'フォーク', dx:  0.00, dy:  0.76, spdRatio: 0.85, color: '#4ade80', icon: '⬇️' },
        shoot:    { id: 'shoot',    name: 'シュート',     short: 'シュート', dx:  0.54, dy:  0.12, spdRatio: 0.90, color: '#fb923c', icon: '↘️' },
        // 各エース固有の必殺魔球！
        magic_fire: {
            id: 'magic_fire', name: '165km/h 炎魔球', short: '🔥炎魔球',
            dx: 0.00, dy: -0.14, spdRatio: 1.12, color: '#ef4444', icon: '🔥', isMagic: true, magicFx: 'fire'
        },
        magic_spore: {
            id: 'magic_spore', name: '胞子ナックル', short: '🍄胞子球',
            dx: 0.36, dy: 0.68, spdRatio: 0.72, color: '#c084fc', icon: '🍄', isMagic: true, magicFx: 'spore'
        },
        magic_warp: {
            id: 'magic_warp', name: 'フリーズワープ球', short: '💻ワープ球',
            dx: -0.66, dy: 0.44, spdRatio: 0.94, color: '#38bdf8', icon: '💻', isMagic: true, magicFx: 'warp'
        },
        magic_magma: {
            id: 'magic_magma', name: '172km/h マグマ豪球', short: '🌋マグマ球',
            dx: 0.24, dy: -0.10, spdRatio: 1.16, color: '#f97316', icon: '🌋', isMagic: true, magicFx: 'magma'
        }
    };

    // 本編キャラクター選手データ（全キャラ本編の描画ビジュアルを100%使用！）
    // meet/power/speed: 1..100, fastKmh: 投球最高球速, pitches: 所持球種
    const PLAYERS = {
        masaki:    { id: 'masaki',    name: '剛速球・マサキ', pos: '投', bat: 'R', meet: 84, power: 92, speed: 80, fastKmh: 165, pitches: ['straight', 'slider', 'fork', 'curve', 'magic_fire'],  accent: '#ef4444' },
        karin:     { id: 'karin',     name: 'カリン',         pos: '中', bat: 'L', meet: 82, power: 68, speed: 96, fastKmh: 138, pitches: ['straight', 'slider', 'curve'], accent: '#f43f5e' },
        melo:      { id: 'melo',      name: 'メロ',           pos: '二', bat: 'L', meet: 88, power: 66, speed: 84, fastKmh: 132, pitches: ['straight', 'curve', 'fork'],   accent: '#f472b6' },
        ryuji:     { id: 'ryuji',     name: '龍',             pos: '左', bat: 'R', meet: 82, power: 86, speed: 86, fastKmh: 148, pitches: ['straight', 'slider', 'fork'],  accent: '#38bdf8' },
        takeshi:   { id: 'takeshi',   name: 'B-PAN',          pos: '一', bat: 'R', meet: 74, power: 96, speed: 70, fastKmh: 146, pitches: ['straight', 'shoot', 'fork'],   accent: '#ef4444' },
        sachiko:   { id: 'sachiko',   name: 'サチコ',         pos: '三', bat: 'R', meet: 86, power: 84, speed: 76, fastKmh: 136, pitches: ['straight', 'slider', 'fork'],  accent: '#ec4899' },
        aiki:      { id: 'aiki',      name: 'AIKI',           pos: '右', bat: 'L', meet: 78, power: 82, speed: 82, fastKmh: 142, pitches: ['straight', 'curve', 'shoot'],  accent: '#c084fc' },
        gensan:    { id: 'gensan',    name: '鉄鍋の源さん',   pos: '捕', bat: 'R', meet: 76, power: 85, speed: 62, fastKmh: 140, pitches: ['straight', 'fork', 'shoot'],   accent: '#f97316' },
        tanaka:    { id: 'tanaka',    name: 'タナカ',         pos: '遊', bat: 'R', meet: 80, power: 70, speed: 82, fastKmh: 138, pitches: ['straight', 'slider', 'fork'],  accent: '#94a3b8' },

        // ライバル軍団の選手たち（全員本編キャラ！）
        kinokobaa: { id: 'kinokobaa', name: 'キノコばぁ',     pos: '投', bat: 'L', meet: 76, power: 72, speed: 74, fastKmh: 132, pitches: ['straight', 'curve', 'fork', 'slider', 'magic_spore'], accent: '#a855f7' },
        ume:       { id: 'ume',       name: 'ウメ婆',         pos: '中', bat: 'R', meet: 78, power: 68, speed: 76, fastKmh: 126, pitches: ['straight', 'curve', 'fork'], accent: '#84cc16' },
        totonoi:   { id: 'totonoi',   name: 'トトノイ親方',   pos: '一', bat: 'R', meet: 72, power: 84, speed: 64, fastKmh: 140, pitches: ['straight', 'fork', 'shoot'], accent: '#f59e0b' },
        sayuri:    { id: 'sayuri',    name: 'SAYURI',         pos: '二', bat: 'L', meet: 80, power: 68, speed: 82, fastKmh: 134, pitches: ['straight', 'slider', 'curve'], accent: '#f472b6' },
        keita:     { id: 'keita',     name: 'ギャンブル兄やん', pos: '遊', bat: 'R', meet: 74, power: 78, speed: 92, fastKmh: 142, pitches: ['straight', 'slider', 'shoot'], accent: '#10b981' },
        incho:     { id: 'incho',     name: '成金院長',       pos: '三', bat: 'R', meet: 76, power: 80, speed: 66, fastKmh: 136, pitches: ['straight', 'curve', 'fork'], accent: '#facc15' },
        slotjack:  { id: 'slotjack',  name: 'スロットジャック', pos: '右', bat: 'R', meet: 74, power: 82, speed: 74, fastKmh: 144, pitches: ['straight', 'slider', 'fork'], accent: '#fde047' },

        error98:   { id: 'error98',   name: 'エラー98',       pos: '投', bat: 'R', meet: 82, power: 80, speed: 78, fastKmh: 154, pitches: ['straight', 'slider', 'fork', 'shoot', 'magic_warp'], accent: '#38bdf8' },
        hanako:    { id: 'hanako',    name: 'HANAKO',         pos: '左', bat: 'L', meet: 80, power: 78, speed: 84, fastKmh: 140, pitches: ['straight', 'curve', 'fork'], accent: '#f43f5e' },
        matron:    { id: 'matron',    name: '総看護師長',     pos: '捕', bat: 'R', meet: 86, power: 84, speed: 72, fastKmh: 148, pitches: ['straight', 'slider', 'fork'], accent: '#ec4899' },

        vulcan:    { id: 'vulcan',    name: 'バルカン・マッスル', pos: '投', bat: 'R', meet: 84, power: 98, speed: 76, fastKmh: 172, pitches: ['straight', 'shoot', 'fork', 'slider', 'magic_magma'], accent: '#f97316' },
        gigapump:  { id: 'gigapump',  name: 'ギガ・パンプ',   pos: '一', bat: 'R', meet: 78, power: 96, speed: 68, fastKmh: 158, pitches: ['straight', 'shoot', 'fork'], accent: '#fb923c' },
        gallo:       { id: 'gallo',       name: 'Chickenleg',         pos: '中', bat: 'R', meet: 82, power: 88, speed: 88, fastKmh: 150, pitches: ['straight', 'slider', 'fork'], accent: '#facc15' },
        musashi:     { id: 'musashi',     name: '零式・ムサシ',       pos: '三', bat: 'R', meet: 94, power: 90, speed: 90, fastKmh: 156, pitches: ['straight', 'slider', 'fork'], accent: '#22d3ee' },

        // 自由編成＆ランダム用の追加本編キャラ選手たち（計30名・全キャラ本編ビジュアル！）
        mira:        { id: 'mira',        name: 'バズ姫・ミラ',       pos: '右', bat: 'L', meet: 84, power: 70, speed: 90, fastKmh: 136, pitches: ['straight', 'slider', 'curve'], accent: '#f472b6' },
        matryona:    { id: 'matryona',    name: 'マトリョーナ',       pos: '二', bat: 'R', meet: 82, power: 76, speed: 78, fastKmh: 138, pitches: ['straight', 'curve', 'fork'],   accent: '#fb7185' },
        kanibbean:   { id: 'kanibbean',   name: 'カニビアン',         pos: '一', bat: 'R', meet: 76, power: 90, speed: 72, fastKmh: 148, pitches: ['straight', 'shoot', 'fork'],   accent: '#ef4444' },
        kouramaru:   { id: 'kouramaru',   name: '甲羅丸',             pos: '捕', bat: 'R', meet: 78, power: 84, speed: 68, fastKmh: 144, pitches: ['straight', 'fork', 'shoot'],   accent: '#22c55e' },
        mofumofu:    { id: 'mofumofu',    name: 'モフモフ様',         pos: '中', bat: 'L', meet: 86, power: 78, speed: 84, fastKmh: 142, pitches: ['straight', 'curve', 'slider'], accent: '#f9a8d4' },
        locker404:   { id: 'locker404',   name: '404番',              pos: '捕', bat: 'R', meet: 76, power: 88, speed: 62, fastKmh: 146, pitches: ['straight', 'fork', 'slider'],  accent: '#e11d48' },
        circusjoker: { id: 'circusjoker', name: 'サーカス・ジョーカー', pos: '遊', bat: 'L', meet: 86, power: 82, speed: 88, fastKmh: 150, pitches: ['straight', 'curve', 'fork', 'slider'], accent: '#a855f7' }
    };

    const PLAYER_TEAM = {
        id: 'rojiura',
        name: '路地裏高校ナイン',
        short: '路地裏',
        color: '#ef4444',
        aceId: 'masaki',
        lineup: ['karin', 'melo', 'ryuji', 'masaki', 'takeshi', 'sachiko', 'aiki', 'gensan', 'tanaka']
    };

    const RIVAL_TEAMS = [
        {
            id: 0, num: 1,
            name: '商店街シニア連合',
            short: '商店街',
            icon: '☀️',
            skyTheme: 'day',
            accent: '#a855f7',
            sub: '1回戦！エース『キノコばぁ』の揺れ落ちる魔球【胞子ナックル】を打ち崩せ！',
            aceId: 'kinokobaa',
            aiSkill: 0.42,
            winBP: 340,
            lineup: ['keita', 'sayuri', 'ume', 'totonoi', 'incho', 'slotjack', 'mofumofu', 'kouramaru', 'kinokobaa']
        },
        {
            id: 1, num: 2,
            name: '電脳バグ学園',
            short: '電脳校',
            icon: '🌆',
            skyTheme: 'sunset',
            accent: '#38bdf8',
            sub: '準決勝！エース『エラー98』の瞬間移動魔球【フリーズワープ球】＆総看護師長が立ち塞がる！',
            aceId: 'error98',
            aiSkill: 0.62,
            winBP: 580,
            lineup: ['sayuri', 'hanako', 'matron', 'error98', 'slotjack', 'locker404', 'mira', 'matryona', 'circusjoker']
        },
        {
            id: 2, num: 3,
            name: '筋肉帝国オールスターズ',
            short: '筋肉帝',
            icon: '🌙',
            skyTheme: 'night',
            accent: '#f97316',
            sub: '甲子園決勝ナイター！172km/h【マグマ豪球】を投げる『バルカン・マッスル』＆最強打線との総力戦！',
            aceId: 'vulcan',
            aiSkill: 0.80,
            winBP: 960,
            lineup: ['gallo', 'musashi', 'vulcan', 'gigapump', 'kanibbean', 'matron', 'totonoi', 'incho', 'keita']
        }
    ];

    const LOCKON_MODES = [
        { id: 'semi',   label: '⚡ セミオート',   desc: '指移動＋投球へ緩やかに吸い付き（スマホおすすめ）', assist: 0.56 },
        { id: 'manual', label: '🎯 マニュアル',   desc: '吸い付きなしの完全パワプロ風ガチ操作',             assist: 0.00 },
        { id: 'auto',   label: '👆 タイミング専念', desc: 'カーソル自動追尾・タイミング＆強振読みに集中',    assist: 0.96 }
    ];

    const SHOP_UPGRADES = [
        {
            id: 'meet', icon: '🎯', name: 'ミート特訓（千本ノック）',
            desc: 'ミートカーソルの広さ＆芯の当たりやすさUP',
            vals: [1.00, 1.10, 1.22, 1.35, 1.50],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'power', icon: '💪', name: 'パワー筋トレ（金属バット）',
            desc: '打球の飛距離＆ホームラン率が大幅アップ',
            vals: [1.00, 1.10, 1.22, 1.35, 1.50],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 280, 620, 1200, 2000]
        },
        {
            id: 'pitch', icon: '🔥', name: '剛速球＆魔球のキレ',
            desc: '投手時の球速・変化量・ナイスピッチ幅UP',
            vals: [1.00, 1.08, 1.18, 1.28, 1.40],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 260, 580, 1100, 1900]
        },
        {
            id: 'speed', icon: '👟', name: '走塁＆守備ダッシュ',
            desc: 'チーム全員の走塁速度＆守備範囲アップ',
            vals: [1.00, 1.08, 1.16, 1.25, 1.35],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 240, 520, 980, 1750]
        },
        {
            id: 'bp', icon: '💰', name: '甲子園スポンサーBP倍率',
            desc: '試合勝利・本塁打・ダービーの獲得BP倍率UP',
            vals: [1.00, 1.20, 1.45, 1.75, 2.15],
            fmt: (v) => `×${v.toFixed(2)}`,
            costs: [0, 350, 800, 1500, 2600]
        }
    ];

    const TITLES = [
        { id: 'first_win',    icon: '⚾', name: '路地裏球児デビュー',   cond: 'いずれかの対戦チームに勝利する',                     bonusBP: 300  },
        { id: 'beat_r2',      icon: '💻', name: 'バグ魔球クラッシャー', cond: '準決勝『電脳バグ学園』に勝利する',                   bonusBP: 550  },
        { id: 'koshien_champ',icon: '👑', name: '路地裏甲子園・優勝!!', cond: '決勝『筋肉帝国オールスターズ』に勝利する',           bonusBP: 1200 },
        { id: 'all3_win',     icon: '🌟', name: '全国完全制覇ナイン',   cond: '全3ライバルチームすべてに勝利する',                  bonusBP: 1400 },
        { id: 'first_hr',     icon: '💥', name: '初アーチ!!',           cond: '試合またはダービーでホームランを1本打つ',            bonusBP: 250  },
        { id: 'hr_145m',      icon: '🚀', name: '場外特大弾145m!!',     cond: '推定飛距離145m以上の特大ホームランを打つ',           bonusBP: 650  },
        { id: 'hr_total_15',  icon: '🔥', name: '路地裏のホームラン王', cond: '累計15本以上のホームランを放つ',                     bonusBP: 900  },
        { id: 'strikeout_5',  icon: '⚡', name: '奪三振ショー',         cond: '1試合で5奪三振以上を記録する',                       bonusBP: 500  },
        { id: 'shutout_win',  icon: '🛡️', name: '完封エース・マサキ',   cond: '相手を0点に抑えて試合に勝利する',                    bonusBP: 800  },
        { id: 'sayonara',     icon: '😭', name: '劇的サヨナラ勝ち!!',   cond: '最終回裏のサヨナラ打で試合に勝利する',               bonusBP: 900  },
        { id: 'nine_inning',  icon: '🏟️', name: '本格9イニング完投',    cond: '9回制の試合に勝利する',                              bonusBP: 1100 },
        { id: 'derby_5',      icon: '🎯', name: 'ダービー5本超え',      cond: 'ホームランダービー（10球）で5本以上打つ',            bonusBP: 550  },
        { id: 'derby_8',      icon: '🏆', name: '伝説のダービーキング', cond: 'ホームランダービー（10球）で8本以上打つ',            bonusBP: 1300 },
        { id: 'shop_max',     icon: '💰', name: '甲子園常連の強豪校',   cond: 'チーム強化のいずれかをLv.5(MAX)にする',              bonusBP: 800  }
    ];

    function getTeamMods(upgrades) {
        const u = upgrades || {};
        const pick = (id) => {
            const def = SHOP_UPGRADES.find((x) => x.id === id);
            const lv = Math.max(1, Math.min(5, Number(u[id]) || 1));
            return def ? def.vals[lv - 1] : 1;
        };
        return {
            meetMult:  pick('meet'),
            powerMult: pick('power'),
            pitchMult: pick('pitch'),
            speedMult: pick('speed'),
            bpMult:    pick('bp')
        };
    }

    function shuffleIds(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    // Build guaranteed NON-OVERLAPPING 9-player rosters for Ally & Rival!
    function buildMatchRosters(teamMode, customLineup, customAceId, rivalTemplate) {
        const allIds = Object.keys(PLAYERS);
        let allyLineup = [];
        let allyAceId = PLAYER_TEAM.aceId;

        if (teamMode === 'random') {
            allyLineup = shuffleIds(allIds).slice(0, 9);
            // Pick fastest pitcher (or masaki if present) as starting ace!
            if (allyLineup.includes('masaki')) allyAceId = 'masaki';
            else allyAceId = allyLineup.slice().sort((a, b) => (PLAYERS[b].fastKmh || 0) - (PLAYERS[a].fastKmh || 0))[0];
        } else if (teamMode === 'custom' && Array.isArray(customLineup) && customLineup.length === 9) {
            const seen = new Set();
            customLineup.forEach((id) => {
                if (PLAYERS[id] && !seen.has(id)) { seen.add(id); allyLineup.push(id); }
            });
            for (let i = 0; i < PLAYER_TEAM.lineup.length && allyLineup.length < 9; i++) {
                const id = PLAYER_TEAM.lineup[i];
                if (!seen.has(id)) { seen.add(id); allyLineup.push(id); }
            }
            allyAceId = (customAceId && allyLineup.includes(customAceId))
                ? customAceId
                : (allyLineup.includes('masaki') ? 'masaki' : allyLineup.slice().sort((a, b) => (PLAYERS[b].fastKmh || 0) - (PLAYERS[a].fastKmh || 0))[0]);
        } else {
            allyLineup = PLAYER_TEAM.lineup.slice(0, 9);
            allyAceId = PLAYER_TEAM.aceId;
        }

        const allySet = new Set(allyLineup);

        // Build Rival 9-player lineup STRICTLY excluding every character in `allySet`!
        const rivalLineup = [];
        const rivalSet = new Set();
        const tryAddRival = (id) => {
            if (!id || !PLAYERS[id] || allySet.has(id) || rivalSet.has(id) || rivalLineup.length >= 9) return;
            rivalSet.add(id);
            rivalLineup.push(id);
        };

        // 1) Rival's signature lineup (skipping anyone who is on the player's team)
        (rivalTemplate.lineup || []).forEach(tryAddRival);
        tryAddRival(rivalTemplate.aceId);

        // 2) Fill remaining slots up to 9 from unused characters (stronger pool for higher rounds)
        const remaining = shuffleIds(allIds.filter((id) => !allySet.has(id) && !rivalSet.has(id)));
        if (rivalTemplate.id >= 2) {
            remaining.sort((a, b) => ((PLAYERS[b].power + PLAYERS[b].meet) - (PLAYERS[a].power + PLAYERS[a].meet)));
        }
        for (let i = 0; i < remaining.length && rivalLineup.length < 9; i++) {
            tryAddRival(remaining[i]);
        }

        // Rival's ace: signature ace if available on rival team, else fastest pitcher in rivalLineup!
        const rivalAceId = rivalSet.has(rivalTemplate.aceId)
            ? rivalTemplate.aceId
            : rivalLineup.slice().sort((a, b) => (PLAYERS[b].fastKmh || 0) - (PLAYERS[a].fastKmh || 0))[0];

        return {
            allyTeam: Object.assign({}, PLAYER_TEAM, { lineup: allyLineup, aceId: allyAceId }),
            rivalTeam: Object.assign({}, rivalTemplate, { lineup: rivalLineup, aceId: rivalAceId })
        };
    }

    window.MBB_DATA = {
        PITCH_TYPES,
        PLAYERS,
        PLAYER_TEAM,
        RIVAL_TEAMS,
        LOCKON_MODES,
        SHOP_UPGRADES,
        TITLES,
        getTeamMods,
        buildMatchRosters
    };
})();
