// ============================================================================
// BACK ALLEY DERBY — Racecourse Geometry, Horse Generator, Odds & Physics Sim
// 3Dオーバルコース座標系・ランダム名馬＆ネタ馬生成・ケンタウロス『ギャンブル兄やん』・
// パリミュチュエル式オッズ計算・リアル展開物理エンジン・VTR録画＆写真判定着差算出
// ============================================================================
(function () {
    'use strict';

    // Official JRA 8-Gate Colors (枠番カラー)
    const WAKU_COLORS = [
        { num: 1, name: '白', bg: '#f8fafc', fg: '#0f172a', border: '#cbd5e1', cap: '#f8fafc', capRim: '#94a3b8' },
        { num: 2, name: '黒', bg: '#18181b', fg: '#f8fafc', border: '#52525b', cap: '#18181b', capRim: '#71717a' },
        { num: 3, name: '赤', bg: '#dc2626', fg: '#ffffff', border: '#fca5a5', cap: '#dc2626', capRim: '#991b1b' },
        { num: 4, name: '青', bg: '#2563eb', fg: '#ffffff', border: '#93c5fd', cap: '#2563eb', capRim: '#1e40af' },
        { num: 5, name: '黄', bg: '#eab308', fg: '#0f172a', border: '#fef08a', cap: '#facc15', capRim: '#a16207' },
        { num: 6, name: '緑', bg: '#16a34a', fg: '#ffffff', border: '#86efac', cap: '#16a34a', capRim: '#166534' },
        { num: 7, name: '橙', bg: '#ea580c', fg: '#ffffff', border: '#fdba74', cap: '#f97316', capRim: '#9a3412' },
        { num: 8, name: '桃', bg: '#db2777', fg: '#ffffff', border: '#f9a8d4', cap: '#ec4899', capRim: '#9d174d' }
    ];

    // 3D Oval Track Constants (1 world unit = 1 meter, circumference ≈ 1600m)
    const STRAIGHT_LEN = 360;
    const CORNER_R = 140;
    const ARC_LEN = Math.PI * CORNER_R;
    const LAP_LEN = STRAIGHT_LEN * 2 + ARC_LEN * 2; // ≈ 1599.65m
    const FINISH_S = 310; // Home stretch finish line at x = +130, z = 0
    const TRACK_W = 28;

    function normS(s) {
        let m = s % LAP_LEN;
        if (m < 0) m += LAP_LEN;
        return m;
    }

    // Returns 3D point, tangent, outward normal, curvature, and elevation on the oval track
    function sampleTrack(s, laneNorm, courseId) {
        const ms = normS(s);
        let cx, cz, tx, tz, nx, nz, curv = 0, section = 'home';
        const s1 = STRAIGHT_LEN;
        const s2 = STRAIGHT_LEN + ARC_LEN;
        const s3 = STRAIGHT_LEN * 2 + ARC_LEN;

        if (ms < s1) {
            cx = -180 + ms;
            cz = 0;
            tx = 1; tz = 0;
            nx = 0; nz = -1;
            section = 'home';
        } else if (ms < s2) {
            const ang = -Math.PI * 0.5 + (ms - s1) / CORNER_R;
            cx = 180 + CORNER_R * Math.cos(ang);
            cz = CORNER_R + CORNER_R * Math.sin(ang);
            tx = -Math.sin(ang);
            tz = Math.cos(ang);
            nx = Math.cos(ang);
            nz = Math.sin(ang);
            curv = 1;
            section = (ms - s1) < ARC_LEN * 0.5 ? 'c1' : 'c2';
        } else if (ms < s3) {
            const u = ms - s2;
            cx = 180 - u;
            cz = CORNER_R * 2;
            tx = -1; tz = 0;
            nx = 0; nz = 1;
            section = 'back';
        } else {
            const ang = Math.PI * 0.5 + (ms - s3) / CORNER_R;
            cx = -180 + CORNER_R * Math.cos(ang);
            cz = CORNER_R + CORNER_R * Math.sin(ang);
            tx = -Math.sin(ang);
            tz = Math.cos(ang);
            nx = Math.cos(ang);
            nz = Math.sin(ang);
            curv = 1;
            section = (ms - s3) < ARC_LEN * 0.5 ? 'c3' : 'c4';
        }

        // Realistic gentle home-stretch hill on Nakayama / Tokyo
        let cy = 0;
        if (section === 'home' && ms > 90 && ms < 305) {
            const hillH = courseId === 'nakayama' ? 3.2 : (courseId === 'tokyo' ? 2.1 : 0.6);
            const p = (ms - 90) / 215;
            cy = Math.sin(p * Math.PI) * hillH;
        } else if (section === 'c3' && courseId === 'kyoto') {
            cy = 2.4 * Math.sin(((ms - s3) / (ARC_LEN * 0.5)) * Math.PI);
        }

        const lat = (laneNorm !== undefined ? laneNorm : 0.5) * TRACK_W;
        return {
            x: cx + nx * lat,
            y: cy,
            z: cz + nz * lat,
            cx, cz, tx, tz, nx, nz, curv, section, ms
        };
    }

    function distToS(raceDist, horseDist) {
        return normS(FINISH_S - (raceDist - horseDist));
    }

    // Cool thoroughbred names (44)
    const COOL_NAMES = [
        'スターダストインパクト', 'クリムゾンエンペラー', 'シルヴァーファントム', 'アストラルクライ',
        'ゴールドソヴリン', 'ミッドナイトシャドウ', 'エクリプスロード', 'ヴァルキリーウイング',
        'ブレイジングソウル', 'ノーブルレガシー', 'ロイヤルフェニックス', 'クロノスブレイカー',
        'シュヴァリエドール', 'アルカディアスター', 'オメガストライド', 'プラチナヴェール',
        'レグルスインパクト', 'ミラージュランサー', 'ディヴァインフォース', 'メテオドライブ',
        'スカーレットクイーン', 'ヴァイオレットムーン', 'サファイアブレード', 'ゼファーレジェンド',
        'インペリアルノヴァ', 'サンダーボルトキング', 'エターナルグローリー', 'タイタンブレス',
        'ファントムギャロップ', 'アークエンジェル', 'グランプリファング', 'ベルベットサンダー',
        'ルミナスオーラ', 'サイレントテンペスト', 'ブレイヴハーツ', 'ネビュラチェイサー',
        'ダスクモナーク', 'フレアディスティニー', 'ソウキュウノハオウ', 'ハクギンノリュウセイ',
        'グレンノシップウ', 'シッコクノコウテイ', 'テンライノハシャ', 'セイリュウオー'
    ];

    // Hilarious / quirky / Back-Alley-flavored horse names (44)
    const FUNNY_NAMES = [
        'オヤツハサンビャクエン', 'ヨフカシノアケボノ', 'キュウリョウビマエ', 'ハシレバマニアウ',
        'オカアサンニナイショ', 'カツドンオカワリ', 'ネボウノイナズマ', 'ツウキンカイソク',
        'サウナデトトノウ', 'ラーメンカタメコイメ', 'ザイタクキンム', 'ゼンリョクデヤスミタイ',
        'タンショウイッテンガイ', 'オサイフスッカラカン', 'マケテモウマイサケ', 'ハンガクシールネライ',
        'ヤキンアケノキセキ', 'オトナノジジョウ', 'キョウコソカテル', 'ウマナミノウンメイ',
        'トウサンノヘソクリ', 'キンニクハウラギラナイ', 'ソレワタシガヤルノ', 'ニンジンダイスキ',
        'モウイチドヤラセテ', 'オチツケオレノウマ', 'ジブンデヤリイヤ', 'シメキリギリギリ',
        'ミソシルアツアツ', 'アスカラホンキダス', 'ワリカンデヨロシク', 'カエリミチマヨッタ',
        'トナリノシバフ', 'ゲツヨウビガツライ', 'ゴハンオカワリ', 'ポイントニバイデー',
        'ネムケトノタタカイ', 'コンビニノカエリ', 'チョットダケヨ', 'キセキノイチマンエン',
        'ハヤオキハサンモン', 'キノコバアノオツカイ', 'ニコミハンバーグナベ', 'テイジタイシャノユメ'
    ];

    const JOCKEYS = [
        '竹ユタカ', 'ルメーロ', '河田ユウガ', '縦山タケシ', '福長ユウイチ',
        'デムーラ', '戸先ケイタ', '池添ケン', '岩田ミライ', '松山コウ',
        '坂井リュウ', '鮫島カツ', 'モレイラ風', '川須エイジ'
    ];

    const COATS = [
        { id: 'bay',       label: '鹿毛',     body: '#8b4513', shade: '#5c280a', hi: '#b5672c', mane: '#181412', sock: '#f5f0e6', dapple: false, weight: 28 },
        { id: 'darkbay',   label: '黒鹿毛',   body: '#4a2511', shade: '#241007', hi: '#733e20', mane: '#0f0c0a', sock: '#e7dfd5', dapple: false, weight: 22 },
        { id: 'chestnut',  label: '栗毛',     body: '#b45309', shade: '#78350f', hi: '#d97706', mane: '#92400e', sock: '#fef3c7', dapple: false, weight: 18 },
        { id: 'gray',      label: '芦毛',     body: '#cbd5e1', shade: '#64748b', hi: '#f8fafc', mane: '#94a3b8', sock: '#f1f5f9', dapple: true,  weight: 14 },
        { id: 'black',     label: '青毛',     body: '#27272a', shade: '#09090b', hi: '#52525b', mane: '#09090b', sock: '#d4d4d8', dapple: false, weight: 10 },
        { id: 'flaxen',    label: '尾花栗毛', body: '#c25e0e', shade: '#7c2d12', hi: '#ea580c', mane: '#fde68a', sock: '#fef9c3', dapple: false, weight: 5 },
        { id: 'white',     label: '白毛',     body: '#f8fafc', shade: '#cbd5e1', hi: '#ffffff', mane: '#f1f5f9', sock: '#ffffff', dapple: false, weight: 3 }
    ];

    const SILK_PALETTES = [
        { main: '#dc2626', sub: '#fef08a', pat: 'sash' },
        { main: '#2563eb', sub: '#ffffff', pat: 'stripes' },
        { main: '#16a34a', sub: '#fde047', pat: 'diamonds' },
        { main: '#7c3aed', sub: '#f472b6', pat: 'chevron' },
        { main: '#0f172a', sub: '#38bdf8', pat: 'stars' },
        { main: '#f97316', sub: '#18181b', pat: 'halves' },
        { main: '#ec4899', sub: '#ffffff', pat: 'sash' },
        { main: '#0d9488', sub: '#fef08a', pat: 'stripes' },
        { main: '#eab308', sub: '#dc2626', pat: 'diamonds' },
        { main: '#1e3a8a', sub: '#f59e0b', pat: 'chevron' }
    ];

    const COURSES = [
        { id: 'tokyo',    name: '東京路地裏競馬場', short: '東京', hillNote: '長い直線・緩やかな上り坂', surfBias: 'turf' },
        { id: 'nakayama', name: '中山ネオン競馬場', short: '中山', hillNote: 'ゴール前の名物急坂・パワー重視', surfBias: 'turf' },
        { id: 'kyoto',    name: '京都鴨川競馬場',   short: '京都', hillNote: '3角下り坂・スピード決戦', surfBias: 'turf' },
        { id: 'hanshin',  name: '阪神ダート特設場', short: '阪神', hillNote: 'タフな砂馬場・パワー勝負', surfBias: 'dirt' }
    ];

    const RACE_TITLES = {
        GI:   ['路地裏ダービー', '有馬路地記念', '天皇賞・路地裏', 'ジャパン路地カップ', '宝塚ネオン記念', '路地裏グランプリ'],
        GII:  ['路地裏記念', 'ネオンオールカマー', '鴨川大賞典', '裏通りゴールドC'],
        GIII: ['路地裏スプリントS', 'サウナムーン賞', 'アルカディア杯', '夜明けマイルS'],
        OP:   ['路地裏特別', '黄昏ステークス', '満月オープン', '裏路地ハンデ']
    };

    const DISTANCES = [
        { meters: 1200, cat: 'short',  label: '短距離' },
        { meters: 1600, cat: 'mile',   label: 'マイル' },
        { meters: 2000, cat: 'mid',    label: '中距離' },
        { meters: 2400, cat: 'long',   label: '長距離' }
    ];

    const WEATHERS = [
        { id: 'sunny',  label: '晴',   icon: '☀️', cond: '良',   condIdx: 0, weight: 46 },
        { id: 'cloudy', label: '曇',   icon: '⛅', cond: '稍重', condIdx: 1, weight: 26 },
        { id: 'sunset', label: '夕晴', icon: '🌇', cond: '良',   condIdx: 0, weight: 12 },
        { id: 'rain',   label: '雨',   icon: '🌧️', cond: '重',   condIdx: 2, weight: 11 },
        { id: 'storm',  label: '豪雨', icon: '⛈️', cond: '不良', condIdx: 3, weight: 5 }
    ];

    const CONDITIONS = [
        { lv: 4, label: '絶好調', sym: '↑↑', color: '#facc15', mult: 1.042 },
        { lv: 3, label: '好調',   sym: '↑',  color: '#4ade80', mult: 1.020 },
        { lv: 2, label: '普通',   sym: '→',  color: '#cbd5e1', mult: 1.000 },
        { lv: 1, label: 'やや不調', sym: '↘', color: '#fb923c', mult: 0.980 },
        { lv: 0, label: '不調',   sym: '↓',  color: '#f87171', mult: 0.958 }
    ];

    const STYLES = ['逃げ', '先行', '差し', '追込'];
    const APT_VALS = ['◎', '○', '△', '×'];
    const APT_MULT = { '◎': 1.045, '○': 1.015, '△': 0.975, '×': 0.930 };

    function pickWeighted(arr) {
        const sum = arr.reduce((a, b) => a + (b.weight || 1), 0);
        let r = Math.random() * sum;
        for (let i = 0; i < arr.length; i++) {
            r -= (arr[i].weight || 1);
            if (r <= 0) return arr[i];
        }
        return arr[arr.length - 1];
    }

    function randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function clamp(v, lo, hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    function statRank(v) {
        if (v >= 92) return 'S';
        if (v >= 82) return 'A';
        if (v >= 72) return 'B';
        if (v >= 62) return 'C';
        return 'D';
    }

    function pickApt(biasGood) {
        const r = Math.random();
        if (biasGood) {
            if (r < 0.42) return '◎';
            if (r < 0.80) return '○';
            if (r < 0.95) return '△';
            return '×';
        }
        if (r < 0.24) return '◎';
        if (r < 0.58) return '○';
        if (r < 0.84) return '△';
        return '×';
    }

    // Evaluate true expected performance score for odds & newspaper prediction
    function evaluateHorsePower(h, race) {
        const distCat = race.distCat;
        const surfApt = race.surface === 'turf' ? h.turfApt : h.dirtApt;
        const distApt = h.distApts[distCat] || '○';
        const wSpeed = distCat === 'short' ? 0.34 : (distCat === 'mile' ? 0.29 : (distCat === 'mid' ? 0.24 : 0.20));
        const wStam  = distCat === 'short' ? 0.11 : (distCat === 'mile' ? 0.17 : (distCat === 'mid' ? 0.25 : 0.32));
        const wBurst = 0.22;
        const wPower = (race.surface === 'dirt' ? 0.20 : 0.12) + race.weather.condIdx * 0.03 + (race.course.id === 'nakayama' ? 0.04 : 0);
        const wGuts  = 0.11;
        const wGate  = distCat === 'short' ? 0.08 : 0.04;

        let raw = h.speed * wSpeed + h.stamina * wStam + h.burst * wBurst + h.power * wPower + h.guts * wGuts + h.gate * wGate;
        raw /= (wSpeed + wStam + wBurst + wPower + wGuts + wGate);

        const aptMult = (APT_MULT[surfApt] || 1) * (APT_MULT[distApt] || 1);
        const condMult = h.condition.mult;
        // Slight gate advantage on inner rail for short/mid
        const gateBonus = (h.gateNum <= 4 && distCat !== 'long') ? 1.006 : 1.0;
        return raw * aptMult * condMult * gateBonus;
    }

    function generateRace(raceNum, forcedGrade) {
        const num = raceNum || 1;
        let grade = forcedGrade;
        if (!grade) {
            if (num % 12 === 11) grade = 'GI';
            else {
                const r = Math.random();
                grade = r < 0.22 ? 'GI' : (r < 0.48 ? 'GII' : (r < 0.75 ? 'GIII' : 'OP'));
            }
        }
        const course = COURSES[Math.floor(Math.random() * COURSES.length)];
        const surface = course.surfBias === 'dirt'
            ? (Math.random() < 0.78 ? 'dirt' : 'turf')
            : (Math.random() < 0.78 ? 'turf' : 'dirt');
        const distObj = DISTANCES[Math.floor(Math.random() * DISTANCES.length)];
        let weather = pickWeighted(WEATHERS);
        if (grade === 'GI' && Math.random() < 0.35) {
            weather = WEATHERS[2]; // Dramatic Golden Sunset GI!
        }

        const titlePool = RACE_TITLES[grade] || RACE_TITLES.OP;
        const raceName = titlePool[Math.floor(Math.random() * titlePool.length)];
        const gradeBoost = grade === 'GI' ? 9 : (grade === 'GII' ? 5 : (grade === 'GIII' ? 2 : 0));

        const race = {
            raceNum: num,
            grade,
            name: raceName,
            course,
            surface,
            surfaceLabel: surface === 'turf' ? '芝' : 'ダート',
            distance: distObj.meters,
            distCat: distObj.cat,
            distLabel: distObj.label,
            weather,
            horses: []
        };

        // Pick 7 distinct rival names: mix of 4-5 cool + 2-3 funny
        const funnyCnt = Math.random() < 0.5 ? 3 : 2;
        const coolCnt = 7 - funnyCnt;
        const pickedNames = shuffle([
            ...shuffle(COOL_NAMES).slice(0, coolCnt).map((n) => ({ name: n, isFunny: false })),
            ...shuffle(FUNNY_NAMES).slice(0, funnyCnt).map((n) => ({ name: n, isFunny: true }))
        ]);
        const pickedJockeys = shuffle(JOCKEYS).slice(0, 7);
        const pickedSilks = shuffle(SILK_PALETTES).slice(0, 7);

        // Random gate for ギャンブル兄やん (0..7)
        const keitaIdx = Math.floor(Math.random() * 8);
        let rivalPtr = 0;

        for (let i = 0; i < 8; i++) {
            const waku = WAKU_COLORS[i];
            const isKeita = (i === keitaIdx);

            // Create diverse archetypes equally for all 8 runners (including ギャンブル兄やん)
            let tierBase;
            const archetypeRoll = Math.random();
            if (archetypeRoll < 0.22) tierBase = randInt(76, 86) + gradeBoost;
            else if (archetypeRoll < 0.68) tierBase = randInt(64, 77) + gradeBoost;
            else tierBase = randInt(54, 67) + gradeBoost;

            const style = STYLES[Math.floor(Math.random() * 4)];

            // Style-influenced stat skew
            const spSkew = style === '逃げ' ? 6 : (style === '追込' ? -2 : 2);
            const buSkew = style === '追込' ? 10 : (style === '差し' ? 6 : (style === '逃げ' ? -5 : 0));
            const stSkew = distObj.cat === 'long' ? 4 : 0;
            const gtSkew = style === '逃げ' ? 7 : (style === '追込' ? -4 : 0);

            const mkStat = (skew) => clamp(Math.round(tierBase + skew + randInt(-12, 12)), 42, 99);

            const turfApt = surface === 'turf' ? pickApt(Math.random() < 0.68) : pickApt(Math.random() < 0.35);
            const dirtApt = surface === 'dirt' ? pickApt(Math.random() < 0.68) : pickApt(Math.random() < 0.35);
            const distApts = {
                short: pickApt(distObj.cat === 'short' && Math.random() < 0.65),
                mile:  pickApt(distObj.cat === 'mile'  && Math.random() < 0.65),
                mid:   pickApt(distObj.cat === 'mid'   && Math.random() < 0.65),
                long:  pickApt(distObj.cat === 'long'  && Math.random() < 0.65)
            };

            const condition = CONDITIONS[pickWeighted([
                { idx: 0, weight: 16 }, { idx: 1, weight: 28 }, { idx: 2, weight: 34 },
                { idx: 3, weight: 15 }, { idx: 4, weight: 7 }
            ]).idx];

            let coat, silk, jockey, horseName, isFunny;
            if (isKeita) {
                horseName = 'ギャンブル兄やん';
                isFunny = true;
                jockey = '本人騎乗(馬人)';
                coat = COATS[0]; // Authentic bay centaur coat
                silk = { main: '#15803d', sub: '#fde047', pat: 'fuji' };
            } else {
                const nm = pickedNames[rivalPtr];
                horseName = nm.name;
                isFunny = nm.isFunny;
                jockey = pickedJockeys[rivalPtr];
                coat = pickWeighted(COATS);
                silk = pickedSilks[rivalPtr];
                rivalPtr++;
            }

            const horse = {
                id: i + 1,
                gateNum: i + 1,
                waku,
                name: horseName,
                isKeita,
                isFunny,
                jockey,
                coat,
                silk,
                hasBlinkers: !isKeita && Math.random() < 0.22,
                hasHood: !isKeita && Math.random() < 0.18,
                blaze: !isKeita && Math.random() < 0.55,
                style,
                speed:   mkStat(spSkew),
                stamina: mkStat(stSkew),
                burst:   mkStat(buSkew),
                power:   mkStat(surface === 'dirt' ? 4 : 0),
                guts:    mkStat(0),
                gate:    mkStat(gtSkew),
                turfApt,
                dirtApt,
                distApts,
                condition,
                age: isKeita ? '兄32' : (Math.random() < 0.5 ? `牡${randInt(3, 6)}` : `牝${randInt(3, 5)}`),
                weightKg: isKeita ? 548 : randInt(442, 536),
                weightDiff: randInt(-8, 10)
            };
            horse.trueRating = evaluateHorsePower(horse, race);
            race.horses.push(horse);
        }

        // Compute realistic Parimutuel Odds with slight public betting noise (favorite bias + longshot drift)
        const ratings = race.horses.map((h) => h.trueRating);
        const maxR = Math.max(...ratings);
        const rawScores = race.horses.map((h) => {
            // Softmax temperature ~ 4.4 gives realistic 1.5x favorite to 80x+ longshot spread
            const publicNoise = (Math.random() - 0.5) * 3.8;
            return Math.exp(((h.trueRating + publicNoise) - maxR) / 4.4);
        });
        const sumScore = rawScores.reduce((a, b) => a + b, 0);

        const RETURN_RATE = 0.85; // Generous 85% payout pool (JRA is 80%)
        race.horses.forEach((h, idx) => {
            const p = rawScores[idx] / sumScore;
            h.winProb = p;
            let rawOdds = RETURN_RATE / Math.max(0.0045, p);
            rawOdds = clamp(rawOdds, 1.2, 185.0);
            h.winOdds = rawOdds < 10 ? Math.round(rawOdds * 10) / 10 : Math.round(rawOdds * 2) / 2;

            // Place (複勝) odds range (top 3 of 8)
            const pPlace = clamp(p * 2.55 + 0.08, 0.04, 0.86);
            const pLow = clamp(Math.round((RETURN_RATE * 0.72 / pPlace) * 10) / 10, 1.1, 35.0);
            const pHigh = clamp(Math.round((pLow * (1.35 + (1 - p) * 0.5)) * 10) / 10, pLow + 0.1, 60.0);
            h.placeOddsLow = pLow;
            h.placeOddsHigh = pHigh;

            // Coherent recent 3-race form
            h.recentForm = [0, 1, 2].map(() => {
                const expectedPos = clamp(Math.round(1 + (1 - p * 2.2) * 5.5 + (Math.random() - 0.5) * 4.5), 1, 8);
                return expectedPos;
            });
        });

        // Popularity rank (1番人気〜8番人気) & Newspaper marks (◎○▲△☆)
        const byPop = race.horses.slice().sort((a, b) => a.winOdds - b.winOdds);
        const marks = ['◎', '○', '▲', '△', '☆', '', '', ''];
        byPop.forEach((h, idx) => {
            h.popularity = idx + 1;
            h.mark = marks[idx];
        });

        // Predicted pace based on number of 逃げ/先行 horses
        const frontCount = race.horses.filter((h) => h.style === '逃げ').length;
        const stalkCount = race.horses.filter((h) => h.style === '先行').length;
        race.expectedPace = (frontCount >= 3 || (frontCount >= 2 && stalkCount >= 3))
            ? 'ハイ'
            : (frontCount === 0 || (frontCount === 1 && stalkCount <= 1)) ? 'スロー' : 'ミドル';

        return race;
    }

    // Harville probability-based multi-horse ticket odds calculator
    function calcComboOdds(race, type, picks) {
        const byGate = (g) => race.horses.find((h) => h.gateNum === Number(g));
        const RETURN_RATE = 0.85;
        if (type === 'win') {
            const h = byGate(picks[0]);
            return h ? h.winOdds : 0;
        }
        if (type === 'place') {
            const h = byGate(picks[0]);
            return h ? Math.round(((h.placeOddsLow + h.placeOddsHigh) * 0.5) * 10) / 10 : 0;
        }
        if (type === 'exacta' && picks.length === 2) {
            const h1 = byGate(picks[0]), h2 = byGate(picks[1]);
            if (!h1 || !h2 || h1 === h2) return 0;
            const p = h1.winProb * (h2.winProb / Math.max(0.02, 1 - h1.winProb));
            return clamp(Math.round((RETURN_RATE / Math.max(0.0012, p)) * 10) / 10, 2.2, 680.0);
        }
        if (type === 'quinella' && picks.length === 2) {
            const h1 = byGate(picks[0]), h2 = byGate(picks[1]);
            if (!h1 || !h2 || h1 === h2) return 0;
            const p12 = h1.winProb * (h2.winProb / Math.max(0.02, 1 - h1.winProb));
            const p21 = h2.winProb * (h1.winProb / Math.max(0.02, 1 - h2.winProb));
            return clamp(Math.round((RETURN_RATE / Math.max(0.002, p12 + p21)) * 10) / 10, 1.6, 380.0);
        }
        if (type === 'wide' && picks.length === 2) {
            const h1 = byGate(picks[0]), h2 = byGate(picks[1]);
            if (!h1 || !h2 || h1 === h2) return 0;
            const p12 = h1.winProb * (h2.winProb / Math.max(0.02, 1 - h1.winProb));
            const p21 = h2.winProb * (h1.winProb / Math.max(0.02, 1 - h2.winProb));
            const pWide = clamp((p12 + p21) * 2.65 + 0.015, 0.008, 0.72);
            return clamp(Math.round((RETURN_RATE / pWide) * 10) / 10, 1.2, 110.0);
        }
        if (type === 'trifecta' && picks.length === 3) {
            const h1 = byGate(picks[0]), h2 = byGate(picks[1]), h3 = byGate(picks[2]);
            if (!h1 || !h2 || !h3 || h1 === h2 || h2 === h3 || h1 === h3) return 0;
            const p = h1.winProb
                * (h2.winProb / Math.max(0.02, 1 - h1.winProb))
                * (h3.winProb / Math.max(0.02, 1 - h1.winProb - h2.winProb));
            return clamp(Math.round((RETURN_RATE / Math.max(0.00035, p)) * 10) / 10, 4.5, 2500.0);
        }
        return 0;
    }

    // Authentic Japanese margin names (ハナ / アタマ / クビ / 1/2馬身 ...)
    function formatMargin(metersBehind) {
        if (metersBehind <= 0.001) return '---';
        const lengths = metersBehind / 2.4; // 1 horse length ≈ 2.4m
        if (lengths < 0.08) return 'ハナ';
        if (lengths < 0.18) return 'アタマ';
        if (lengths < 0.34) return 'クビ';
        if (lengths < 0.62) return '1/2馬身';
        if (lengths < 0.88) return '3/4馬身';
        if (lengths < 1.15) return '1馬身';
        if (lengths < 1.42) return '1 1/4馬身';
        if (lengths < 1.68) return '1 1/2馬身';
        if (lengths < 1.92) return '1 3/4馬身';
        if (lengths < 2.25) return '2馬身';
        if (lengths < 2.75) return '2 1/2馬身';
        if (lengths < 3.4)  return '3馬身';
        if (lengths < 4.5)  return '4馬身';
        if (lengths < 6.0)  return '5馬身';
        if (lengths < 8.5)  return '7馬身';
        return '大差';
    }

    // =========================================================================
    // Live Real-Time Race Simulation Engine (60fps + VTR Snapshot Recorder)
    // =========================================================================
    function createRaceSim(race) {
        // Duration pacing: ~21s (1200m) to ~28s (2400m) in visual race time so it's thrilling & snappy!
        const targetSec = race.distance <= 1200 ? 19.5 : (race.distance <= 1600 ? 22.5 : (race.distance <= 2000 ? 25.0 : 27.5));
        const baseSpeedMps = race.distance / targetSec;

        // Pace multiplier based on number of 逃げ/先行
        const paceCode = race.expectedPace;
        const paceEarlyMod = paceCode === 'ハイ' ? 1.038 : (paceCode === 'スロー' ? 0.962 : 1.0);
        const paceDrainMod = paceCode === 'ハイ' ? 1.18 : (paceCode === 'スロー' ? 0.84 : 1.0);

        const runners = race.horses.map((h, idx) => {
            const surfApt = race.surface === 'turf' ? h.turfApt : h.dirtApt;
            const distApt = h.distApts[race.distCat] || '○';
            const aptFactor = (APT_MULT[surfApt] || 1) * (APT_MULT[distApt] || 1);
            const condFactor = h.condition.mult;

            // Hidden daily luck factor (~±3.4% total speed variance so upsets happen realistically!)
            const dailyLuck = 0.966 + Math.random() * 0.068;

            // Gate break roll
            const breakRoll = Math.random();
            const badBreakThresh = clamp((75 - h.gate) * 0.005 + 0.06, 0.03, 0.24);
            let startDelay = 0;
            let startEvent = null;
            if (breakRoll < badBreakThresh) {
                startDelay = 0.30 + Math.random() * 0.38;
                startEvent = '出遅れ';
            } else if (breakRoll > 0.87 && h.gate >= 72) {
                startEvent = '好スタート';
            }

            // Mid-race pulling (掛かり) roll — completely identical rules for all 8 runners
            const willPull = (Math.random() < 0.08 && h.style !== '追込');

            // Target lane per style
            const startLane = 0.09 + (idx / 7) * 0.82;
            const cruiseLane = h.style === '逃げ' ? (0.09 + Math.random() * 0.14)
                : (h.style === '先行' ? (0.14 + Math.random() * 0.26)
                : (h.style === '差し' ? (0.28 + Math.random() * 0.36)
                : (0.45 + Math.random() * 0.42)));

            return {
                horse: h,
                gateNum: h.gateNum,
                dist: 0,
                prevDist: 0,
                speed: 0,
                lane: startLane,
                targetLane: cruiseLane,
                stamina: 100,
                maxStamina: 100,
                stridePhase: Math.random() * Math.PI * 2,
                aptFactor,
                condFactor,
                dailyLuck,
                startDelay,
                startEvent,
                kakuhenActive: false,
                willPull,
                pulling: false,
                spurting: false,
                tired: false,
                whipPhase: 0,
                finished: false,
                finishTime: null,
                finishOrder: 0,
                marginMeters: 0,
                photoDist: 0,
                noisePhase: Math.random() * 100
            };
        });

        const sim = {
            race,
            runners,
            baseSpeedMps,
            paceCode,
            time: 0,
            gateOpenTime: 0,
            phase: 'gate', // 'gate' -> 'racing' -> 'finished'
            commentary: `${race.course.short}${race.raceNum}R ${race.grade}『${race.name}』（${race.surfaceLabel}${race.distance}m・${race.weather.cond}） ゲートイン完了！`,
            commentaryLog: [],
            announced: {},
            vtrFrames: [],
            recordingVtr: false,
            winnerTime: null,
            finishOrder: [],
            photoFinishTriggered: false,
            flashFrames: 0,
            step(dt) {
                sim.time += dt;
                if (sim.flashFrames > 0) sim.flashFrames--;

                if (sim.phase === 'gate') {
                    // Brief gate tension pause (1.6s after fanfare/gate open command)
                    if (sim.time >= 1.2) {
                        sim.phase = 'racing';
                        sim.gateOpenTime = sim.time;
                        sim.setCommentary('ゲートが開きました!! 各馬一斉に飛び出します!!');
                        if (window.GD_AUDIO) {
                            window.GD_AUDIO.playGateOpen();
                            window.GD_AUDIO.startCrowdRoar();
                        }
                    }
                    return;
                }

                const raceElapsed = sim.time - sim.gateOpenTime;
                const D = race.distance;

                // Determine current leader distance for tactical AI
                let leaderDist = 0;
                for (let i = 0; i < runners.length; i++) {
                    if (runners[i].dist > leaderDist) leaderDist = runners[i].dist;
                }
                const remLeader = D - leaderDist;

                // Start VTR recording at last 260m!
                if (!sim.recordingVtr && remLeader <= 265) {
                    sim.recordingVtr = true;
                }

                // Update each horse
                for (let i = 0; i < runners.length; i++) {
                    const r = runners[i];
                    const h = r.horse;
                    r.prevDist = r.dist;

                    if (raceElapsed < r.startDelay) {
                        r.speed = 0;
                        continue;
                    }

                    const frac = clamp(r.dist / D, 0, 1.15);
                    const rem = D - r.dist;
                    const st = h.style;

                    // 1. Style pacing curve
                    let styleMult = 1.0;
                    if (frac < 0.25) {
                        // Early phase
                        if (st === '逃げ') styleMult = 1.062 * paceEarlyMod;
                        else if (st === '先行') styleMult = 1.028 * paceEarlyMod;
                        else if (st === '差し') styleMult = 0.976;
                        else styleMult = 0.944;
                        if (r.startEvent === '好スタート' && frac < 0.12) styleMult += 0.04;
                    } else if (frac < 0.68) {
                        // Mid-race cruising
                        if (st === '逃げ') styleMult = 1.012 * (paceCode === 'スロー' ? 0.985 : 1.01);
                        else if (st === '先行') styleMult = 1.004;
                        else if (st === '差し') styleMult = 0.996;
                        else styleMult = 0.986;

                        // Pulling event
                        if (r.willPull && frac > 0.22 && frac < 0.56) {
                            r.pulling = true;
                            styleMult += 0.036;
                        } else {
                            r.pulling = false;
                        }
                    } else {
                        // Final 600m / Home stretch spurt!
                        r.pulling = false;
                        const burstFactor = ((h.burst - 65) / 35) * 0.068;
                        if (st === '逃げ') styleMult = 0.988 + burstFactor * 0.65;
                        else if (st === '先行') styleMult = 1.006 + burstFactor * 0.85;
                        else if (st === '差し') styleMult = 1.036 + burstFactor * 1.18;
                        else styleMult = 1.058 + burstFactor * 1.38;

                        if (rem <= 520 && !r.finished) {
                            r.spurting = true;
                            r.whipPhase += dt * 11;
                        }
                    }

                    // (全8頭完全平等条件：特定馬の専用ブーストなし)

                    // 3. Speed stat & aptitude & weather/hill power impact
                    const speedFactor = 0.92 + ((h.speed - 50) / 50) * 0.14;
                    const trackS = distToS(D, r.dist);
                    const onHill = (trackS > 110 && trackS < 290 && (race.course.id === 'nakayama' || race.course.id === 'tokyo'));
                    const badGroundPenalty = (race.weather.condIdx * 0.015 + (race.surface === 'dirt' ? 0.014 : 0) + (onHill ? 0.022 : 0))
                        * (1.35 - (h.power / 100));

                    // 4. Stamina drain & fatigue
                    const effort = Math.max(0.75, styleMult);
                    const stamStatSave = 1.24 - (h.stamina / 118);
                    const distLoad = race.distance / 1750;
                    const drainRate = (3.45 * distLoad * stamStatSave * (r.pulling ? 1.55 : 1.0) * (frac < 0.65 ? paceDrainMod : 1.08) * effort)
                        / (r.aptFactor);
                    if (!r.finished) {
                        r.stamina = Math.max(0, r.stamina - drainRate * dt);
                    }
                    let fatiguePenalty = 0;
                    if (r.stamina < 16) {
                        r.tired = true;
                        fatiguePenalty = (16 - r.stamina) * 0.0068;
                    } else {
                        r.tired = false;
                    }

                    // 5. Guts head-to-head surge in final 240m!
                    let gutsBoost = 0;
                    if (rem < 240 && rem > 0 && !r.finished) {
                        let contested = false;
                        for (let j = 0; j < runners.length; j++) {
                            if (i !== j && Math.abs(runners[j].dist - r.dist) < 4.2) { contested = true; break; }
                        }
                        if (contested) {
                            gutsBoost = ((h.guts - 55) / 45) * 0.032;
                        }
                    }

                    // 6. Micro stride wave for organic realism
                    const wave = Math.sin(sim.time * 1.9 + r.noisePhase) * 0.012;

                    // 7. Post-finish deceleration runout
                    let targetSpeed;
                    if (r.finished) {
                        targetSpeed = baseSpeedMps * Math.max(0.28, 0.92 - (raceElapsed - r.finishTime) * 0.22);
                    } else {
                        targetSpeed = baseSpeedMps * styleMult * speedFactor * r.aptFactor * r.condFactor * r.dailyLuck
                            * (1 - badGroundPenalty - fatiguePenalty + gutsBoost + wave);
                    }

                    // Smooth acceleration from gate
                    const accelRate = raceElapsed - r.startDelay < 1.2 ? 3.8 : 4.5;
                    r.speed += (targetSpeed - r.speed) * Math.min(1, dt * accelRate);
                    r.dist += r.speed * dt;
                    r.stridePhase += (r.speed / baseSpeedMps) * dt * 15.8;

                    // 8. Tactical lane AI (tuck in early, fan out on 4th corner & final stretch!)
                    if (frac > 0.66 && !r.finished) {
                        if (st === '追込') r.targetLane = clamp(0.68 + (i % 3) * 0.09, 0.62, 0.92);
                        else if (st === '差し') r.targetLane = clamp(0.46 + (i % 3) * 0.12, 0.42, 0.84);
                        else if (st === '先行') r.targetLane = clamp(0.22 + (i % 3) * 0.11, 0.18, 0.56);
                        else r.targetLane = clamp(0.10 + (i % 2) * 0.08, 0.08, 0.24);
                    }
                    // Gentle collision avoidance so horses don't overlap on the same spot
                    for (let j = 0; j < runners.length; j++) {
                        if (i === j) continue;
                        const o = runners[j];
                        if (Math.abs(o.dist - r.dist) < 3.6 && Math.abs(o.lane - r.lane) < 0.085) {
                            const push = r.lane >= o.lane ? 0.12 : -0.12;
                            r.targetLane = clamp(r.targetLane + push * dt * 2.5, 0.07, 0.93);
                        }
                    }
                    r.lane += (r.targetLane - r.lane) * Math.min(1, dt * 1.45);

                    // 9. Exact sub-frame finish line crossing!
                    if (!r.finished && r.dist >= D) {
                        const overshoot = r.dist - D;
                        const seg = Math.max(0.0001, r.dist - r.prevDist);
                        const fracBack = overshoot / seg;
                        r.finished = true;
                        r.finishTime = raceElapsed - fracBack * dt;
                        sim.finishOrder.push(r);
                        if (sim.winnerTime === null) {
                            sim.winnerTime = r.finishTime;
                            sim.flashFrames = 14;
                            if (window.GD_AUDIO) window.GD_AUDIO.playShutter();
                        }
                    }
                }

                // Dynamic crowd excitement swell
                if (window.GD_AUDIO) {
                    const exc = clamp((leaderDist - D * 0.55) / (D * 0.45), 0, 1);
                    window.GD_AUDIO.updateCrowdRoar(sim.winnerTime !== null ? Math.max(0.3, 1 - (raceElapsed - sim.winnerTime) * 0.35) : exc);
                }

                // Live Broadcast Commentary Milestones
                const sorted = sim.getLiveOrder();
                const top1 = sorted[0], top2 = sorted[1], top3 = sorted[2];
                if (!sim.announced.break && raceElapsed > 1.3) {
                    sim.announced.break = true;
                    const lateOnes = runners.filter((x) => x.startEvent === '出遅れ' || x.startEvent === '大出遅れ');
                    if (lateOnes.length > 0) {
                        sim.setCommentary(`おっと、${lateOnes[0].gateNum}番${lateOnes[0].horse.name}が痛恨の${lateOnes[0].startEvent}!! 先手を取ったのは${top1.gateNum}番${top1.horse.name}！`);
                    } else {
                        sim.setCommentary(`好スタートを切ったのは${top1.gateNum}番${top1.horse.name}！ 2番手に${top2.gateNum}番${top2.horse.name}が続きます！`);
                    }
                }
                if (!sim.announced.mid && leaderDist >= D * 0.42) {
                    sim.announced.mid = true;
                    const keitaR = runners.find((x) => x.horse.isKeita);
                    const kPos = sorted.indexOf(keitaR) + 1;
                    sim.setCommentary(`向正面を通過、ペースは${paceCode}！ 先頭は${top1.gateNum}番${top1.horse.name}、注目のギャンブル兄やんは現在${kPos}番手！`);
                }
                if (!sim.announced.c4 && remLeader <= 580) {
                    sim.announced.c4 = true;
                    sim.setCommentary(`第4コーナーをカーブして、いよいよ最後の直線へ!! 先頭${top1.gateNum}番${top1.horse.name}に${top2.gateNum}番${top2.horse.name}が迫る!!`);
                }
                if (!sim.announced.last200 && remLeader <= 220) {
                    sim.announced.last200 = true;
                    const gap = top1.dist - top2.dist;
                    if (gap < 2.2) {
                        sim.setCommentary(`残り200m!! ${top1.gateNum}番${top1.horse.name}と${top2.gateNum}番${top2.horse.name}の激しい叩き合い!! 外から${top3.gateNum}番も伸びてきた!!`);
                    } else {
                        sim.setCommentary(`残り200m!! ${top1.gateNum}番${top1.horse.name}がリードを広げる!! 粘り切れるか!?`);
                    }
                }
                if (!sim.announced.goal && sim.finishOrder.length >= 1) {
                    sim.announced.goal = true;
                    const w = sim.finishOrder[0];
                    sim.setCommentary(`ゴールイン!! 制したのは${w.gateNum}番 ${w.horse.name}!!` + (w.horse.isKeita ? ' まさかの人馬一体大爆走!!' : ''));
                }

                // Record VTR frame snapshot (last 265m through finish runout)
                if (sim.recordingVtr && sim.vtrFrames.length < 360) {
                    sim.vtrFrames.push({
                        time: raceElapsed,
                        leaderDist,
                        runners: runners.map((r) => ({
                            gateNum: r.gateNum,
                            dist: r.dist,
                            lane: r.lane,
                            speed: r.speed,
                            stridePhase: r.stridePhase,
                            kakuhenActive: r.kakuhenActive,
                            spurting: r.spurting,
                            tired: r.tired,
                            whipPhase: r.whipPhase
                        }))
                    });
                }

                // Finish race once all 8 horses cross (or 2.4s after winner)
                if (sim.winnerTime !== null && (sim.finishOrder.length >= 8 || (raceElapsed - sim.winnerTime) >= 2.3)) {
                    // Ensure all runners have final finishTime/order
                    const remaining = runners.filter((r) => !r.finished).sort((a, b) => b.dist - a.dist);
                    remaining.forEach((r) => {
                        r.finished = true;
                        r.finishTime = raceElapsed + Math.max(0.05, (D - r.dist) / Math.max(8, r.speed));
                        sim.finishOrder.push(r);
                    });
                    sim.finishOrder.sort((a, b) => a.finishTime - b.finishTime);
                    const winT = sim.finishOrder[0].finishTime;
                    sim.finishOrder.forEach((r, idx) => {
                        r.finishOrder = idx + 1;
                        if (idx === 0) {
                            r.marginMeters = 0;
                            r.marginText = '1着';
                        } else {
                            const prev = sim.finishOrder[idx - 1];
                            const dtDiff = Math.max(0.001, r.finishTime - prev.finishTime);
                            r.marginMeters = dtDiff * baseSpeedMps;
                            r.marginText = formatMargin(r.marginMeters);
                        }
                        r.behindWinnerMeters = Math.max(0, (r.finishTime - winT) * baseSpeedMps);
                    });
                    sim.photoFinishTriggered = (sim.finishOrder[1].behindWinnerMeters < 2.2);
                    sim.phase = 'finished';
                    if (window.GD_AUDIO) window.GD_AUDIO.stopCrowdRoar();
                }
            },
            setCommentary(msg) {
                sim.commentary = msg;
                sim.commentaryLog.push({ t: sim.time, msg });
            },
            getLiveOrder() {
                return runners.slice().sort((a, b) => {
                    if (a.finished && b.finished) return a.finishTime - b.finishTime;
                    if (a.finished) return -1;
                    if (b.finished) return 1;
                    return b.dist - a.dist;
                });
            }
        };

        return sim;
    }

    // Evaluate all tickets against official finishOrder
    function evaluateTickets(race, tickets, finishOrder) {
        const g1 = finishOrder[0].gateNum;
        const g2 = finishOrder[1].gateNum;
        const g3 = finishOrder[2].gateNum;
        const top3 = [g1, g2, g3];
        let totalBet = 0;
        let totalPayout = 0;
        let maxOddsHit = 0;

        const details = tickets.map((tk) => {
            totalBet += tk.amount;
            let won = false;
            let appliedOdds = tk.odds;
            const p = tk.picks.map(Number);

            if (tk.type === 'win') {
                won = (p[0] === g1);
            } else if (tk.type === 'place') {
                won = top3.includes(p[0]);
                // Place payout smoothly interpolates between low & high depending on upsets
                if (won) {
                    const h = race.horses.find((x) => x.gateNum === p[0]);
                    const upsetBonus = (finishOrder[0].horse.popularity >= 4 ? 0.65 : 0.35);
                    appliedOdds = h ? Math.round((h.placeOddsLow + (h.placeOddsHigh - h.placeOddsLow) * upsetBonus) * 10) / 10 : tk.odds;
                }
            } else if (tk.type === 'quinella') {
                won = (p[0] === g1 && p[1] === g2) || (p[0] === g2 && p[1] === g1);
            } else if (tk.type === 'exacta') {
                won = (p[0] === g1 && p[1] === g2);
            } else if (tk.type === 'wide') {
                won = top3.includes(p[0]) && top3.includes(p[1]);
            } else if (tk.type === 'trifecta') {
                won = (p[0] === g1 && p[1] === g2 && p[2] === g3);
            }

            const payout = won ? Math.round(tk.amount * appliedOdds) : 0;
            if (won) {
                totalPayout += payout;
                if (appliedOdds > maxOddsHit) maxOddsHit = appliedOdds;
            }
            return Object.assign({}, tk, { won, appliedOdds, payout });
        });

        return { totalBet, totalPayout, netProfit: totalPayout - totalBet, maxOddsHit, details };
    }

    window.GD_SIM = {
        WAKU_COLORS,
        STRAIGHT_LEN,
        CORNER_R,
        ARC_LEN,
        LAP_LEN,
        FINISH_S,
        TRACK_W,
        normS,
        sampleTrack,
        distToS,
        statRank,
        generateRace,
        calcComboOdds,
        formatMargin,
        createRaceSim,
        evaluateTickets
    };
})();
