// ============================================================================
// BACK ALLEY DERBY — Racecourse Geometry, Full-Gate JRA Brackets (8〜18頭),
// KI Chaos Species Generator, Parimutuel Odds & Close-Finish Physics Engine
// ============================================================================
(function () {
    'use strict';

    // Official JRA 8-Bracket Colors (枠番 1枠〜8枠)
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

    // Official JRA 8-Bracket allocation for 8 to 18 runners (外枠から順に2頭・3頭を割り当て)
    function buildWakuAssignment(totalRunners) {
        const n = Math.max(2, Math.min(18, totalRunners || 8));
        if (n <= 8) {
            return Array.from({ length: n }, (_, i) => WAKU_COLORS[i]);
        }
        const counts = [1, 1, 1, 1, 1, 1, 1, 1];
        let rem = n - 8;
        // First pass: add 1 from bracket 8 down to 1 (up to 16 runners = 2 per bracket)
        for (let b = 7; b >= 0 && rem > 0; b--) {
            counts[b]++;
            rem--;
        }
        // Second pass: for 17-18 runners, add 3rd horse to bracket 8 then bracket 7
        for (let b = 7; b >= 0 && rem > 0; b--) {
            counts[b]++;
            rem--;
        }
        const out = [];
        for (let b = 0; b < 8; b++) {
            for (let k = 0; k < counts[b]; k++) {
                out.push(WAKU_COLORS[b]);
            }
        }
        return out;
    }

    // 3D Oval Track Constants (1 world unit = 1 meter, circumference ≈ 1600m)
    const STRAIGHT_LEN = 360;
    const CORNER_R = 140;
    const ARC_LEN = Math.PI * CORNER_R;
    const LAP_LEN = STRAIGHT_LEN * 2 + ARC_LEN * 2;
    const FINISH_S = 310;
    let activeTrackW = 36;
    function calcTrackWidthForField(n) {
        const cnt = Math.max(8, Math.min(18, Number(n) || 8));
        // 8頭=36m, 10頭=42m, 12頭=48m, 14頭=54m, 16頭=60m, 18頭=66m (広々とした大競馬場!)
        return 36 + (cnt - 8) * 3.0;
    }
    function getTrackWidth() { return activeTrackW; }
    function setTrackWidth(w) { activeTrackW = Math.max(32, Math.min(72, Number(w) || 36)); }

    function normS(s) {
        let m = s % LAP_LEN;
        if (m < 0) m += LAP_LEN;
        return m;
    }

    function sampleTrack(s, laneNorm, courseId) {
        const ms = normS(s);
        let cx, cz, tx, tz, nx, nz, curv = 0, section = 'home';
        const s1 = STRAIGHT_LEN;
        const s2 = STRAIGHT_LEN + ARC_LEN;
        const s3 = STRAIGHT_LEN * 2 + ARC_LEN;

        if (ms < s1) {
            cx = -180 + ms; cz = 0;
            tx = 1; tz = 0; nx = 0; nz = -1;
            section = 'home';
        } else if (ms < s2) {
            const ang = -Math.PI * 0.5 + (ms - s1) / CORNER_R;
            cx = 180 + CORNER_R * Math.cos(ang);
            cz = CORNER_R + CORNER_R * Math.sin(ang);
            tx = -Math.sin(ang); tz = Math.cos(ang);
            nx = Math.cos(ang); nz = Math.sin(ang);
            curv = 1;
            section = (ms - s1) < ARC_LEN * 0.5 ? 'c1' : 'c2';
        } else if (ms < s3) {
            const u = ms - s2;
            cx = 180 - u; cz = CORNER_R * 2;
            tx = -1; tz = 0; nx = 0; nz = 1;
            section = 'back';
        } else {
            const ang = Math.PI * 0.5 + (ms - s3) / CORNER_R;
            cx = -180 + CORNER_R * Math.cos(ang);
            cz = CORNER_R + CORNER_R * Math.sin(ang);
            tx = -Math.sin(ang); tz = Math.cos(ang);
            nx = Math.cos(ang); nz = Math.sin(ang);
            curv = 1;
            section = (ms - s3) < ARC_LEN * 0.5 ? 'c3' : 'c4';
        }

        let cy = 0;
        if (section === 'home' && ms > 90 && ms < 305) {
            const hillH = courseId === 'nakayama' ? 3.2 : (courseId === 'tokyo' ? 2.1 : 0.6);
            const p = (ms - 90) / 215;
            cy = Math.sin(p * Math.PI) * hillH;
        } else if (section === 'c3' && courseId === 'kyoto') {
            cy = 2.4 * Math.sin(((ms - s3) / (ARC_LEN * 0.5)) * Math.PI);
        }

        const lat = (laneNorm !== undefined ? laneNorm : 0.5) * activeTrackW;
        return {
            x: cx + nx * lat, y: cy, z: cz + nz * lat,
            cx, cz, tx, tz, nx, nz, curv, section, ms
        };
    }

    function distToS(raceDist, horseDist) {
        return normS(FINISH_S - (raceDist - horseDist));
    }

    // Cool thoroughbred names (48)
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
        'グレンノシップウ', 'シッコクノコウテイ', 'テンライノハシャ', 'セイリュウオー',
        'ギャラクシーロード', 'アポロニアス', 'レジェンドブレイク', 'オーロラクラウン'
    ];

    // Funny thoroughbred names (44)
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

    // KI (Chaos Grand Prix) — 24 Hilarious Non-Horse Species with Dramatically Varied Sizes!
    const KI_SPECIES = [
        // --- 極小・小型組 (sizeScale 0.62〜0.86) ---
        {
            id: 'shiba', label: '柴犬', icon: '🐕', riderTag: '爆走チビ柴', agePrefix: '犬', sizeScale: 0.62,
            weightRange: [8, 13],
            names: ['サンポダイスキ', 'シバイヌエクスプレス', 'マテガデキナイ', 'オヤツクレルノ', 'マキオノイナズマ', 'モフモフダッシュ']
        },
        {
            id: 'baby', label: '赤ちゃん', icon: '👶', riderTag: '音速ハイハイ', agePrefix: '歳', sizeScale: 0.64,
            weightRange: [7, 11],
            names: ['マッハハイハイ', 'オシャブリジェット', 'ミルクノジカン', 'オムツノキセキ', 'ママニナイショデ', 'ヨチヨチインパクト']
        },
        {
            id: 'penguin', label: 'ペンギン', icon: '🐧', riderTag: '腹滑り最速王', agePrefix: '氷', sizeScale: 0.68,
            weightRange: [12, 26],
            names: ['ハラスベリターボ', 'ナンキョクノホシ', 'ファーストペンギン', 'ツルツルエクスプレス', 'コオリノスプリンター', 'ヨチヨチドリフト']
        },
        {
            id: 'tortoise', label: 'ジェット亀', icon: '🐢', riderTag: '2連ロケット甲羅', agePrefix: '亀', sizeScale: 0.72,
            weightRange: [22, 48],
            names: ['ウサギニカッタカメ', 'ジェットコウラ', 'ノロマジャナイモン', 'ターボリクガメ', 'マンネンノイナズマ', 'ニトロカメサン']
        },
        {
            id: 'chicken', label: 'マッチョ鶏', icon: '🐓', riderTag: '路地裏の筋肉鶏', agePrefix: '鶏', sizeScale: 0.80,
            weightRange: [5, 14],
            names: ['コケコッコーオー', 'プロテインチキン', 'ササミパワー', 'アサノメザマシ', 'トサカインパクト', 'ムネニクダッシュ']
        },
        {
            id: 'toilet', label: '暴走トイレ', icon: '🚽', riderTag: '水圧ジェット便器', agePrefix: '便', sizeScale: 0.86,
            weightRange: [38, 55],
            names: ['ウォシュレットターボ', 'ベンザアッタカイ', 'ミズノイキオイ', 'ナガシワスレ注意', 'キセキノトウキ', 'ジェットスイセン']
        },
        // --- 中型・人間＆亜人組 (sizeScale 0.90〜1.06) ---
        {
            id: 'ninja', label: '忍者', icon: '🥷', riderTag: 'ガチ両手後ろ走り', agePrefix: '忍', sizeScale: 0.90,
            weightRange: [54, 68],
            names: ['シノビノカゼ', 'ナルトバシリ', 'ブンシンノジュツ', 'カゲヌイダッシュ', 'シュリケンジェット', 'イガノスプリンター']
        },
        {
            id: 'runner', label: 'ランナー', icon: '🏃', riderTag: '陸上ガチ勢', agePrefix: '走', sizeScale: 0.92,
            weightRange: [56, 72],
            names: ['ボルトモビックリ', 'ゼンリョクスプリンター', 'ハコネノエース', 'アシガハヤイヒト', 'キュウビョウダイ', 'マラソンダマシイ']
        },
        {
            id: 'granny', label: '爆走バア', icon: '👵', riderTag: 'ターボ歩行器ドリフト', agePrefix: '婆', sizeScale: 0.92,
            weightRange: [44, 58],
            names: ['シルバーカーターボ', 'タイムセールイチバン', 'ネンキンノキセキ', 'ショワノイナズマ', 'オバアチャンハヤイ', 'ハングクハンター']
        },
        {
            id: 'salaryman', label: 'サラリーマン', icon: '💼', riderTag: '終電ダッシュ課長', agePrefix: '社', sizeScale: 0.94,
            weightRange: [64, 84],
            names: ['シュウデンダッシュ', 'テイジタイシャノオニ', 'ユウキュウキュウカ', 'ザンギョウゼロ', 'カチョウノホンキ', 'ツウキンカイソクオウ']
        },
        {
            id: 'zombie', label: 'ゾンビ', icon: '🧟', riderTag: '蘇りし腐敗走者', agePrefix: '屍', sizeScale: 0.94,
            weightRange: [48, 68],
            names: ['ヤキンアケノゾンビ', 'アンデッドダッシュ', 'ハカバノスプリンター', 'ウメキゴエジェット', 'リビングデッドラン', 'ネブソクノカバネ']
        },
        {
            id: 'sushi', label: '寿司大将', icon: '🍣', riderTag: '特上桶ダッシュ出前', agePrefix: '鮨', sizeScale: 0.96,
            weightRange: [68, 86],
            names: ['ヘイオマチダッシュ', 'オオトロエクスプレス', 'デマエサンブン', 'ワサビキイテル', 'ツキジノイナズマ', 'トクジョウニギリ']
        },
        {
            id: 'hermit', label: '仙人', icon: '🧙', riderTag: '筋斗雲300年仙人', agePrefix: '仙', sizeScale: 1.00,
            weightRange: [52, 65],
            names: ['キントウンノカゼ', 'センネンノサトリ', 'ヒゲガナガイセンニン', 'クモノウエノハシャ', 'トウゲンキョウダッシュ', 'タケヤブノケンジャ']
        },
        {
            id: 'ufo', label: 'UFOグレイ', icon: '👽', riderTag: '未確認低空円盤', agePrefix: '宇', sizeScale: 1.02,
            weightRange: [120, 260],
            names: ['ミカクニンヒコウ', 'エリアゴジュウイチ', 'グレイノキユウジツ', 'エンバンエクスプレス', 'ワープキンシ', 'ウチュウジンサンセン']
        },
        {
            id: 'zebra', label: 'シマウマ', icon: '🦓', riderTag: 'サバンナ縞馬', agePrefix: '縞', sizeScale: 1.02,
            weightRange: [320, 410],
            names: ['ゼブラストライプ', 'シマシマエクスプレス', 'バーコードスプリンター', 'モノクロシップウ', 'オウダンホドウノホシ', 'サバンナファントム']
        },
        {
            id: 'lion', label: 'ライオン', icon: '🦁', riderTag: '百獣の王', agePrefix: '獅', sizeScale: 1.08,
            weightRange: [185, 250],
            names: ['レオエンペラー', 'ヒャクジュウノイナズマ', 'キングオブサバンナ', 'ガオウブレイカー', 'タテガミサンダー', 'ニクショクノキセキ']
        },
        // --- 大型・超巨大組 (sizeScale 1.15〜1.60!) ---
        {
            id: 'ostrich', label: 'ダチョウ', icon: '🐦', riderTag: '最速飛べない巨鳥', agePrefix: '鳥', sizeScale: 1.14,
            weightRange: [95, 135],
            names: ['ダチョウノホンキ', 'トベナイケドハヤイ', 'サバクノチョウソク', 'オオトリスプリント', 'ニソクノイナズマ', 'クチバシエクスプレス']
        },
        {
            id: 'creature', label: 'クリーチャー', icon: '👾', riderTag: '未確認多眼生命体', agePrefix: '謎', sizeScale: 1.18,
            weightRange: [180, 440],
            names: ['エイリアンゼロゼロ', 'ミカクニンダッシュ', 'ショクシュノカゼ', 'シンエンノケモノ', 'ネオキメラエックス', 'ウチュウカラノシシャ']
        },
        {
            id: 'sumo', label: '横綱力士', icon: '🫃', riderTag: 'どすこい猛突進', agePrefix: '関', sizeScale: 1.24,
            weightRange: [165, 225],
            names: ['ドスコイインパクト', 'ヨコヅナエクスプレス', 'ハッケヨイノコッタ', 'チャンコオカワリ', 'ツッパリサンダー', 'オオスモウノホシ']
        },
        {
            id: 'gorilla', label: 'ゴリラ', icon: '🦍', riderTag: '銀背ナックル爆走', agePrefix: '剛', sizeScale: 1.30,
            weightRange: [190, 260],
            names: ['ウホウホインパクト', 'ドラミングサンダー', 'シルバーバックオウ', 'バナナハオヤツ', 'アクリョクゴヒャク', 'ジャングルノハオウ']
        },
        {
            id: 'giraffe', label: 'キリン', icon: '🦒', riderTag: '超高層キリン', agePrefix: '首', sizeScale: 1.44,
            weightRange: [780, 1050],
            names: ['クビヲナガクシテ', 'タカイトコロガスキ', 'キリンノミハル', 'スカイスクレイパー', 'ハナサキハジメ', 'ジラフインパクト']
        },
        {
            id: 'elephant', label: 'ゾウ', icon: '🐘', riderTag: '超重戦車エレファント', agePrefix: '象', sizeScale: 1.54,
            weightRange: [3800, 5200],
            names: ['パオーンエクスプレス', 'ハナガナガイデス', 'エレファントタンク', 'タイタンパオーン', 'ジヒビキノハオウ', 'ゾウサンノホンキ']
        },
        {
            id: 'robot', label: '昭和ロボ', icon: '🤖', riderTag: '超合金ロケット巨神', agePrefix: '機', sizeScale: 1.56,
            weightRange: [18000, 32000],
            names: ['チョウゴウキンダッシュ', 'ロケットパンチカイ', 'ショウワノキョジン', 'マッハロボゼロワン', 'テツジンエクスプレス', 'ネンリョウギリギリ']
        },
        {
            id: 'trex', label: 'ティラノ', icon: '🦖', riderTag: '白亜紀の超暴君', agePrefix: '竜', sizeScale: 1.60,
            weightRange: [5400, 7200],
            names: ['ジュラシックインパクト', 'ティラノザダッシュ', 'ハクアキノハオウ', 'テガミジカイケドハヤイ', 'キョウリュウエクスプレス', 'レクストルネード']
        }
    ];

    const JOCKEYS = [
        '竹ユタカ', 'ルメーロ', '河田ユウガ', '縦山タケシ', '福長ユウイチ',
        'デムーラ', '戸先ケイタ', '池添ケン', '岩田ミライ', '松山コウ',
        '坂井リュウ', '鮫島カツ', 'モレイラ風', '川須エイジ', '横山ノリ',
        '浜中スグル', '藤岡ユウ', '北村ユウ'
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
        { main: '#1e3a8a', sub: '#f59e0b', pat: 'chevron' },
        { main: '#991b1b', sub: '#38bdf8', pat: 'stars' },
        { main: '#065f46', sub: '#fb923c', pat: 'halves' }
    ];

    const COURSES = [
        { id: 'tokyo',    name: '東京路地裏競馬場', short: '東京', hillNote: '長い直線・緩やかな上り坂', surfBias: 'turf' },
        { id: 'nakayama', name: '中山ネオン競馬場', short: '中山', hillNote: 'ゴール前の名物急坂・パワー重視', surfBias: 'turf' },
        { id: 'kyoto',    name: '京都鴨川競馬場',   short: '京都', hillNote: '3角下り坂・スピード決戦', surfBias: 'turf' },
        { id: 'hanshin',  name: '阪神ダート特設場', short: '阪神', hillNote: 'タフな砂馬場・パワー勝負', surfBias: 'dirt' }
    ];

    const RACE_TITLES = {
        KI:   ['路地裏K-1グランプリ', '異種大爆走記念', 'カオス・オールスター賞', '世紀末ダービーK1', '全生物スプリント記念', 'アニマル＆怪人カップ'],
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
        { lv: 4, label: '絶好調', sym: '↑↑', color: '#facc15', mult: 1.036, physMult: 1.0065 },
        { lv: 3, label: '好調',   sym: '↑',  color: '#4ade80', mult: 1.018, physMult: 1.0032 },
        { lv: 2, label: '普通',   sym: '→',  color: '#cbd5e1', mult: 1.000, physMult: 1.0000 },
        { lv: 1, label: 'やや不調', sym: '↘', color: '#fb923c', mult: 0.982, physMult: 0.9968 },
        { lv: 0, label: '不調',   sym: '↓',  color: '#f87171', mult: 0.964, physMult: 0.9935 }
    ];

    const STYLES = ['逃げ', '先行', '差し', '追込'];
    const APT_RATING_MULT = { '◎': 1.042, '○': 1.014, '△': 0.978, '×': 0.935 };
    // Calibrated physical multipliers for realistic 0.5〜3.5 length competitive finishes!
    const APT_PHYS_MULT   = { '◎': 1.0062, '○': 1.0020, '△': 0.9965, '×': 0.9905 };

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

    function pickFieldSize(grade, surface) {
        const maxFull = surface === 'dirt' ? 16 : 18;
        let pool;
        if (grade === 'GI') {
            pool = surface === 'dirt'
                ? [{ v: 12, weight: 12 }, { v: 14, weight: 24 }, { v: 16, weight: 64 }]
                : [{ v: 14, weight: 14 }, { v: 16, weight: 28 }, { v: 18, weight: 58 }];
        } else if (grade === 'KI') {
            return 8; // K1（異種カオス戦）は8ゲート固定！
        } else if (grade === 'GII' || grade === 'GIII') {
            pool = surface === 'dirt'
                ? [{ v: 10, weight: 20 }, { v: 12, weight: 32 }, { v: 14, weight: 26 }, { v: 16, weight: 22 }]
                : [{ v: 10, weight: 15 }, { v: 12, weight: 26 }, { v: 14, weight: 24 }, { v: 16, weight: 20 }, { v: 18, weight: 15 }];
        } else {
            pool = [{ v: 8, weight: 28 }, { v: 10, weight: 30 }, { v: 12, weight: 24 }, { v: 14, weight: 12 }, { v: 16, weight: 6 }];
        }
        const chosen = pickWeighted(pool).v;
        return Math.min(maxFull, chosen);
    }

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

        const aptMult = (APT_RATING_MULT[surfApt] || 1) * (APT_RATING_MULT[distApt] || 1);
        const condMult = h.condition.mult;
        const gateBonus = (h.gateNum <= Math.ceil(race.fieldSize * 0.35) && distCat !== 'long') ? 1.005 : 1.0;
        return raw * aptMult * condMult * gateBonus;
    }

    function generateRace(raceNum, forcedGrade) {
        const num = raceNum || 1;
        let grade = forcedGrade;
        if (!grade) {
            if (num % 12 === 11) grade = 'GI';
            else {
                const r = Math.random();
                if (r < 0.15) grade = 'KI';
                else if (r < 0.34) grade = 'GI';
                else if (r < 0.56) grade = 'GII';
                else if (r < 0.78) grade = 'GIII';
                else grade = 'OP';
            }
        }
        const isKI = (grade === 'KI');
        const course = COURSES[Math.floor(Math.random() * COURSES.length)];
        const surface = course.surfBias === 'dirt'
            ? (Math.random() < 0.78 ? 'dirt' : 'turf')
            : (Math.random() < 0.78 ? 'turf' : 'dirt');
        const distObj = DISTANCES[Math.floor(Math.random() * DISTANCES.length)];
        let weather = pickWeighted(WEATHERS);
        if ((grade === 'GI' || grade === 'KI') && Math.random() < 0.32) {
            weather = WEATHERS[2];
        }

        const fieldSize = pickFieldSize(grade, surface);
        const maxFull = isKI ? 8 : (surface === 'dirt' ? 16 : 18);
        const isFullGate = (!isKI && fieldSize === maxFull);
        const trackWidth = calcTrackWidthForField(fieldSize);
        setTrackWidth(trackWidth);

        const titlePool = RACE_TITLES[grade] || RACE_TITLES.OP;
        const raceName = titlePool[Math.floor(Math.random() * titlePool.length)];
        const gradeBoost = (grade === 'GI' || grade === 'KI') ? 8 : (grade === 'GII' ? 5 : (grade === 'GIII' ? 2 : 0));

        const race = {
            raceNum: num,
            grade,
            isKI,
            name: raceName,
            course,
            surface,
            surfaceLabel: surface === 'turf' ? '芝' : 'ダート',
            distance: distObj.meters,
            distCat: distObj.cat,
            distLabel: distObj.label,
            weather,
            fieldSize,
            isFullGate,
            trackWidth,
            hasKeita: false,
            horses: []
        };

        const wakuAssign = buildWakuAssignment(fieldSize);

        // ギャンブル兄やん enters ~42% of standard races & ~45% of KI races (sometimes pure horses / pure creatures!)
        const keitaAppears = Math.random() < (isKI ? 0.45 : 0.42);
        const keitaIdx = keitaAppears ? Math.floor(Math.random() * fieldSize) : -1;
        race.hasKeita = keitaAppears;

        // Prepare names & jockeys for standard thoroughbreds
        const nonKeitaCount = fieldSize - (keitaAppears ? 1 : 0);
        const funnyCnt = Math.min(nonKeitaCount, Math.max(2, Math.round(nonKeitaCount * 0.34)));
        const coolCnt = nonKeitaCount - funnyCnt;
        const pickedHorseNames = shuffle([
            ...shuffle(COOL_NAMES).slice(0, coolCnt).map((n) => ({ name: n, isFunny: false })),
            ...shuffle(FUNNY_NAMES).slice(0, funnyCnt).map((n) => ({ name: n, isFunny: true }))
        ]);
        const pickedJockeys = shuffle(JOCKEYS);
        const pickedSilks = shuffle(SILK_PALETTES);

        // Prepare KI species & unique names
        const kiSpeciesOrder = shuffle(KI_SPECIES).concat(shuffle(KI_SPECIES));
        const usedKiNames = new Set();

        let rivalPtr = 0;

        for (let i = 0; i < fieldSize; i++) {
            const waku = wakuAssign[i];
            const isKeita = (i === keitaIdx);

            // Equal realistic tier distribution across ALL runners
            const archetypeRoll = Math.random();
            let tierBase;
            if (archetypeRoll < 0.24) tierBase = randInt(76, 86) + gradeBoost;
            else if (archetypeRoll < 0.72) tierBase = randInt(65, 78) + gradeBoost;
            else tierBase = randInt(56, 68) + gradeBoost;

            const style = STYLES[Math.floor(Math.random() * 4)];
            const spSkew = style === '逃げ' ? 5 : (style === '追込' ? -2 : 2);
            const buSkew = style === '追込' ? 9 : (style === '差し' ? 5 : (style === '逃げ' ? -4 : 0));
            const stSkew = distObj.cat === 'long' ? 4 : 0;
            const gtSkew = style === '逃げ' ? 6 : (style === '追込' ? -3 : 0);

            const mkStat = (skew) => clamp(Math.round(tierBase + skew + randInt(-10, 10)), 45, 99);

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

            let species = 'horse';
            let speciesLabel = '';
            let speciesIcon = '';
            let sizeScale = 1.0;
            let coat, silk, jockey, horseName, isFunny, ageStr, weightKg;

            if (isKeita) {
                species = 'keita';
                speciesLabel = '馬人';
                speciesIcon = '🐎';
                horseName = 'ギャンブル兄やん';
                isFunny = true;
                jockey = '本人騎乗(馬人)';
                coat = COATS[0];
                silk = { main: '#15803d', sub: '#fde047', pat: 'fuji' };
                ageStr = '兄32';
                weightKg = 548;
                sizeScale = 1.04;
            } else if (isKI) {
                const sp = kiSpeciesOrder[rivalPtr % kiSpeciesOrder.length];
                species = sp.id;
                speciesLabel = sp.label;
                speciesIcon = sp.icon;
                sizeScale = sp.sizeScale || 1.0;
                // Pick unique name from species pool
                const avail = sp.names.filter((n) => !usedKiNames.has(n));
                const baseNm = avail.length > 0
                    ? avail[Math.floor(Math.random() * avail.length)]
                    : `${sp.names[Math.floor(Math.random() * sp.names.length)]}${randInt(2, 9)}`;
                usedKiNames.add(baseNm);
                horseName = baseNm;
                isFunny = true;
                jockey = sp.riderTag;
                coat = pickWeighted(COATS);
                silk = pickedSilks[rivalPtr % pickedSilks.length];
                ageStr = `${sp.agePrefix}${randInt(2, 99)}`;
                weightKg = randInt(sp.weightRange[0], sp.weightRange[1]);
                rivalPtr++;
            } else {
                const nm = pickedHorseNames[rivalPtr % pickedHorseNames.length];
                horseName = nm.name;
                isFunny = nm.isFunny;
                jockey = pickedJockeys[rivalPtr % pickedJockeys.length];
                coat = pickWeighted(COATS);
                silk = pickedSilks[rivalPtr % pickedSilks.length];
                ageStr = Math.random() < 0.5 ? `牡${randInt(3, 6)}` : `牝${randInt(3, 5)}`;
                weightKg = randInt(442, 536);
                sizeScale = 0.96 + ((weightKg - 442) / 94) * 0.10;
                rivalPtr++;
            }

            const horse = {
                id: i + 1,
                gateNum: i + 1,
                wakuNum: waku.num,
                waku,
                name: horseName,
                species,
                speciesLabel,
                speciesIcon,
                sizeScale,
                isKeita,
                isFunny,
                jockey,
                coat,
                silk,
                hasBlinkers: species === 'horse' && Math.random() < 0.22,
                hasHood: species === 'horse' && Math.random() < 0.18,
                blaze: species === 'horse' && Math.random() < 0.55,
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
                age: ageStr,
                weightKg,
                weightDiff: randInt(-8, 10)
            };
            horse.trueRating = evaluateHorsePower(horse, race);
            race.horses.push(horse);
        }

        // Realistic Parimutuel Odds scaled to fieldSize (8〜18 runners!)
        const ratings = race.horses.map((h) => h.trueRating);
        const maxR = Math.max(...ratings);
        const temp = fieldSize >= 14 ? 4.8 : 4.4;
        const rawScores = race.horses.map((h) => {
            const publicNoise = (Math.random() - 0.5) * 3.8;
            return Math.exp(((h.trueRating + publicNoise) - maxR) / temp);
        });
        const sumScore = rawScores.reduce((a, b) => a + b, 0);

        const RETURN_RATE = 0.85;
        const maxOddsCap = fieldSize >= 16 ? 260.0 : 185.0;
        race.horses.forEach((h, idx) => {
            const p = rawScores[idx] / sumScore;
            h.winProb = p;
            let rawOdds = RETURN_RATE / Math.max(0.0032, p);
            rawOdds = clamp(rawOdds, 1.3, maxOddsCap);
            h.winOdds = rawOdds < 10 ? Math.round(rawOdds * 10) / 10 : Math.round(rawOdds * 2) / 2;

            const pPlace = clamp(p * (2.45 + (fieldSize - 8) * 0.04) + 0.05, 0.025, 0.85);
            const pLow = clamp(Math.round((RETURN_RATE * 0.72 / pPlace) * 10) / 10, 1.1, 45.0);
            const pHigh = clamp(Math.round((pLow * (1.35 + (1 - p) * 0.55)) * 10) / 10, pLow + 0.1, 75.0);
            h.placeOddsLow = pLow;
            h.placeOddsHigh = pHigh;

            h.recentForm = [0, 1, 2].map(() => {
                const expectedPos = clamp(Math.round(1 + (1 - p * (fieldSize * 0.28)) * (fieldSize * 0.72) + (Math.random() - 0.5) * (fieldSize * 0.55)), 1, fieldSize);
                return expectedPos;
            });
        });

        const byPop = race.horses.slice().sort((a, b) => a.winOdds - b.winOdds);
        const marks = ['◎', '○', '▲', '△', '☆'];
        byPop.forEach((h, idx) => {
            h.popularity = idx + 1;
            h.mark = marks[idx] || '';
        });

        const frontCount = race.horses.filter((h) => h.style === '逃げ').length;
        const stalkCount = race.horses.filter((h) => h.style === '先行').length;
        const frontRatio = frontCount / fieldSize;
        race.expectedPace = (frontRatio >= 0.25 || (frontCount >= 2 && stalkCount / fieldSize >= 0.35))
            ? 'ハイ'
            : (frontCount === 0 || (frontCount === 1 && stalkCount <= Math.floor(fieldSize * 0.2))) ? 'スロー' : 'ミドル';

        return race;
    }

    // Harville probability-based multi-horse ticket odds calculator (scales naturally up to 18-horse trifecta!)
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
            return clamp(Math.round((RETURN_RATE / Math.max(0.0008, p)) * 10) / 10, 2.2, 999.0);
        }
        if (type === 'quinella' && picks.length === 2) {
            const h1 = byGate(picks[0]), h2 = byGate(picks[1]);
            if (!h1 || !h2 || h1 === h2) return 0;
            const p12 = h1.winProb * (h2.winProb / Math.max(0.02, 1 - h1.winProb));
            const p21 = h2.winProb * (h1.winProb / Math.max(0.02, 1 - h2.winProb));
            return clamp(Math.round((RETURN_RATE / Math.max(0.0014, p12 + p21)) * 10) / 10, 1.6, 580.0);
        }
        if (type === 'wide' && picks.length === 2) {
            const h1 = byGate(picks[0]), h2 = byGate(picks[1]);
            if (!h1 || !h2 || h1 === h2) return 0;
            const p12 = h1.winProb * (h2.winProb / Math.max(0.02, 1 - h1.winProb));
            const p21 = h2.winProb * (h1.winProb / Math.max(0.02, 1 - h2.winProb));
            const pWide = clamp((p12 + p21) * 2.65 + 0.012, 0.005, 0.72);
            return clamp(Math.round((RETURN_RATE / pWide) * 10) / 10, 1.2, 160.0);
        }
        if (type === 'trifecta' && picks.length === 3) {
            const h1 = byGate(picks[0]), h2 = byGate(picks[1]), h3 = byGate(picks[2]);
            if (!h1 || !h2 || !h3 || h1 === h2 || h2 === h3 || h1 === h3) return 0;
            const p = h1.winProb
                * (h2.winProb / Math.max(0.02, 1 - h1.winProb))
                * (h3.winProb / Math.max(0.02, 1 - h1.winProb - h2.winProb));
            return clamp(Math.round((RETURN_RATE / Math.max(0.00018, p)) * 10) / 10, 5.0, 4800.0);
        }
        return 0;
    }

    function formatMargin(metersBehind) {
        if (metersBehind <= 0.001) return '---';
        const lengths = metersBehind / 2.4;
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
    // Realistic Tight-Pack & Thrilling Close-Finish Physics Engine!
    // =========================================================================
    function createRaceSim(race) {
        if (race && race.trackWidth) setTrackWidth(race.trackWidth);
        const targetSec = race.distance <= 1200 ? 19.5 : (race.distance <= 1600 ? 22.5 : (race.distance <= 2000 ? 25.0 : 27.5));
        const baseSpeedMps = race.distance / targetSec;
        const N = race.horses.length;

        const paceCode = race.expectedPace;
        const paceEarlyMod = paceCode === 'ハイ' ? 1.018 : (paceCode === 'スロー' ? 0.985 : 1.0);
        const paceDrainMod = paceCode === 'ハイ' ? 1.15 : (paceCode === 'スロー' ? 0.87 : 1.0);

        // 毎回展開が単調にならないよう4パターンのレース展開を自然抽選！
        // duel(42%: 1位vs2〜3位の白熱一騎打ち＆後続は見やすく離れる)
        // stretched(26%: 縦長の展開勝負・馬群スッキリ)
        // tight_pack(18%: 時には横一線の大混戦)
        // runaway(14%: 時には大逃げ・圧勝で差が広がる)
        const flowRoll = Math.random();
        const raceProfile = flowRoll < 0.42 ? 'duel'
            : (flowRoll < 0.68 ? 'stretched'
            : (flowRoll < 0.86 ? 'tight_pack' : 'runaway'));
        const spreadMul = raceProfile === 'tight_pack' ? 0.62
            : (raceProfile === 'stretched' ? 1.18
            : (raceProfile === 'runaway' ? 1.08 : 0.96));

        const runners = race.horses.map((h, idx) => {
            const surfApt = race.surface === 'turf' ? h.turfApt : h.dirtApt;
            const distApt = h.distApts[race.distCat] || '○';
            const aptPhys = (APT_PHYS_MULT[surfApt] || 1) * (APT_PHYS_MULT[distApt] || 1);
            const condPhys = h.condition.physMult || 1.0;

            const dailyLuck = 0.984 + Math.random() * 0.032;

            const breakRoll = Math.random();
            const badBreakThresh = clamp((74 - h.gate) * 0.004 + 0.045, 0.025, 0.18);
            let startDelay = 0;
            let startEvent = null;
            if (breakRoll < badBreakThresh) {
                startDelay = 0.14 + Math.random() * 0.22;
                startEvent = '出遅れ';
            } else if (breakRoll > 0.88 && h.gate >= 72) {
                startEvent = '好スタート';
            }

            const willPull = (Math.random() < 0.075 && h.style !== '追込');

            const startLane = 0.05 + (idx / Math.max(1, N - 1)) * 0.90;
            const cruiseLane = h.style === '逃げ' ? (0.06 + Math.random() * 0.18)
                : (h.style === '先行' ? (0.16 + Math.random() * 0.30)
                : (h.style === '差し' ? (0.34 + Math.random() * 0.36)
                : (0.52 + Math.random() * 0.42)));

            // 馬群がゴチャっと一塊にならない自然な縦の間隔（展開パターンで変動）
            const idealGap = (h.style === '逃げ' ? 0
                : (h.style === '先行' ? (4.2 + Math.random() * 5.5)
                : (h.style === '差し' ? (10.5 + Math.random() * 7.5)
                : (17.5 + Math.random() * 8.5)))) * spreadMul;

            return {
                horse: h,
                gateNum: h.gateNum,
                dist: 0,
                prevDist: 0,
                speed: 0,
                lane: startLane,
                targetLane: cruiseLane,
                idealGap,
                stamina: 100,
                maxStamina: 100,
                stridePhase: Math.random() * Math.PI * 2,
                aptPhys,
                condPhys,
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
                behindWinnerMeters: 0,
                noisePhase: Math.random() * 100,
                profBonus: 0,
                isDuelist: false
            };
        });

        // 実力＋当日の気配で公平に上位勢を抽出し、レース展開ごとのメリハリを付与（特定馬への贔屓ゼロ！）
        const rankedContenders = runners.slice().sort((a, b) => {
            const sa = a.horse.trueRating * (0.93 + (a.dailyLuck - 0.984) * 4.4);
            const sb = b.horse.trueRating * (0.93 + (b.dailyLuck - 0.984) * 4.4);
            return sb - sa;
        });
        let duelistCount = 0;
        if (raceProfile === 'duel') {
            duelistCount = Math.random() < 0.72 ? 2 : 3;
            for (let k = 0; k < duelistCount && k < N; k++) {
                rankedContenders[k].isDuelist = true;
                rankedContenders[k].profBonus = 0.017 + (Math.random() - 0.5) * 0.004;
                rankedContenders[k].idealGap = Math.min(rankedContenders[k].idealGap, 11.5);
            }
            for (let k = duelistCount; k < N; k++) {
                rankedContenders[k].profBonus = -0.008 - (k / Math.max(1, N)) * 0.014;
            }
        } else if (raceProfile === 'runaway') {
            rankedContenders[0].profBonus = 0.032 + Math.random() * 0.014;
            for (let k = 1; k < N; k++) {
                rankedContenders[k].profBonus = -0.005 - (k / Math.max(1, N)) * 0.012;
            }
        } else if (raceProfile === 'stretched') {
            for (let k = 0; k < N; k++) {
                rankedContenders[k].profBonus = 0.009 - (k / Math.max(1, N - 1)) * 0.024;
            }
        } else {
            // tight_pack: 5〜6頭が横一線で雪崩れ込む大混戦！
            duelistCount = Math.min(6, N);
            for (let k = 0; k < duelistCount; k++) {
                rankedContenders[k].isDuelist = true;
                rankedContenders[k].profBonus = 0.010 + (Math.random() - 0.5) * 0.005;
                rankedContenders[k].idealGap = Math.min(rankedContenders[k].idealGap, 9.0);
            }
            for (let k = duelistCount; k < N; k++) {
                rankedContenders[k].profBonus = -0.005 - (k / Math.max(1, N)) * 0.010;
            }
        }

        const sim = {
            race,
            runners,
            baseSpeedMps,
            paceCode,
            time: 0,
            gateOpenTime: 0,
            phase: 'gate',
            commentary: `${race.course.short}${race.raceNum}R ${race.grade}『${race.name}』（${race.surfaceLabel}${race.distance}m・${race.fieldSize}頭${race.isFullGate ? 'フルゲート' : ''}） ゲートイン完了！`,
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
                    if (sim.time >= 1.2) {
                        sim.phase = 'racing';
                        sim.gateOpenTime = sim.time;
                        sim.setCommentary(race.isKI
                            ? `ゲートが開きました!! 異種${race.fieldSize}体が入り乱れて一斉スタート!!`
                            : `ゲートが開きました!! ${race.fieldSize}頭が一斉に飛び出します!!`);
                        if (window.GD_AUDIO) {
                            window.GD_AUDIO.playGateOpen();
                            window.GD_AUDIO.startCrowdRoar();
                        }
                    }
                    return;
                }

                const raceElapsed = sim.time - sim.gateOpenTime;
                const D = race.distance;

                let leaderDist = 0;
                let duelLeadDist = 0;
                for (let i = 0; i < runners.length; i++) {
                    if (runners[i].dist > leaderDist) leaderDist = runners[i].dist;
                    if (runners[i].isDuelist && runners[i].dist > duelLeadDist) duelLeadDist = runners[i].dist;
                }
                if (duelLeadDist <= 0) duelLeadDist = leaderDist;
                const remLeader = D - leaderDist;

                // VTRは残り155m〜ゴール通過の白熱シーンを濃密に録画！
                if (!sim.recordingVtr && remLeader <= 155) {
                    sim.recordingVtr = true;
                }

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
                    const gapBehindLeader = Math.max(0, leaderDist - r.dist);

                    // 1. Dynamic Pattern-Based Pacing + Authentic Final-Stretch Spurt!
                    let styleMult = 1.0;
                    if (frac < 0.24) {
                        if (st === '逃げ') styleMult = 1.028 * paceEarlyMod;
                        else if (st === '先行') styleMult = 1.010 * paceEarlyMod;
                        else if (st === '差し') styleMult = 0.988;
                        else styleMult = 0.974;
                        if (r.startEvent === '好スタート' && frac < 0.12) styleMult += 0.015;
                    } else if (frac < 0.60) {
                        const packGain = raceProfile === 'tight_pack' ? 0.0018 : 0.0010;
                        const gapErr = gapBehindLeader - r.idealGap;
                        styleMult = 1.0 + clamp(gapErr * packGain, -0.018, 0.018);
                        if (st === '逃げ' && paceCode === 'スロー') styleMult -= 0.005;

                        if (r.willPull && frac > 0.26 && frac < 0.54) {
                            r.pulling = true;
                            styleMult += 0.015;
                        } else {
                            r.pulling = false;
                        }
                    } else {
                        // Final 600m Home-Stretch Spurt (上がり3ハロン勝負!!)
                        r.pulling = false;
                        const burstNorm = (h.burst - 68) / 32;
                        const spurtSurge = burstNorm * 0.020;
                        if (st === '逃げ') styleMult = 0.996 + spurtSurge * 0.65;
                        else if (st === '先行') styleMult = 1.004 + spurtSurge * 0.85;
                        else if (st === '差し') styleMult = 1.019 + spurtSurge * 1.12;
                        else styleMult = 1.030 + spurtSurge * 1.26;

                        styleMult += r.profBonus;

                        // 一騎打ち(duel)または横一線(tight_pack)時、上位勢が白熱の叩き合いを展開！
                        if ((raceProfile === 'duel' || raceProfile === 'tight_pack') && r.isDuelist && rem > 28 && !r.finished) {
                            const dg = duelLeadDist - r.dist;
                            if (dg > 0.4) {
                                styleMult += Math.min(0.044, (dg - 0.4) * 0.0085);
                            } else if (dg <= 0.01 && duelistCount >= 2) {
                                let secondDuelD = -1;
                                for (let j = 0; j < runners.length; j++) {
                                    if (j !== i && runners[j].isDuelist && runners[j].dist > secondDuelD) {
                                        secondDuelD = runners[j].dist;
                                    }
                                }
                                if (secondDuelD >= 0 && (r.dist - secondDuelD) > 1.4) {
                                    styleMult -= Math.min(0.024, (r.dist - secondDuelD - 1.4) * 0.0055);
                                }
                            }
                        }

                        if (rem <= 540 && !r.finished) {
                            r.spurting = true;
                            r.whipPhase += dt * 11;
                        }
                    }

                    // 2. Calibrated Speed, Aptitude, Weather & Hill Power
                    const speedFactor = 0.985 + ((h.speed - 50) / 50) * 0.030;
                    const trackS = distToS(D, r.dist);
                    const onHill = (trackS > 110 && trackS < 290 && (race.course.id === 'nakayama' || race.course.id === 'tokyo'));
                    const badGroundPenalty = (race.weather.condIdx * 0.006 + (race.surface === 'dirt' ? 0.005 : 0) + (onHill ? 0.009 : 0))
                        * (1.30 - (h.power / 100));

                    // 3. Stamina drain & final-stretch fatigue
                    const effort = Math.max(0.85, styleMult);
                    const stamStatSave = 1.22 - (h.stamina / 122);
                    const distLoad = race.distance / 1780;
                    const drainRate = (3.35 * distLoad * stamStatSave * (r.pulling ? 1.48 : 1.0) * (frac < 0.64 ? paceDrainMod : 1.06) * effort)
                        / r.aptPhys;
                    if (!r.finished) {
                        r.stamina = Math.max(0, r.stamina - drainRate * dt);
                    }
                    let fatiguePenalty = 0;
                    if (r.stamina < 15) {
                        r.tired = true;
                        fatiguePenalty = (15 - r.stamina) * 0.0032;
                    } else {
                        r.tired = false;
                    }

                    // 4. Thrilling Neck-and-Neck Guts Duel in the final 300m!
                    let gutsBoost = 0;
                    if (rem < 300 && rem > 0 && !r.finished) {
                        let contested = false;
                        for (let j = 0; j < runners.length; j++) {
                            if (i !== j && Math.abs(runners[j].dist - r.dist) < 3.6) { contested = true; break; }
                        }
                        if (contested) {
                            gutsBoost = ((h.guts - 50) / 50) * 0.017 + 0.005;
                        }
                    }

                    // 5. Organic stride fluctuation
                    const wave = Math.sin(sim.time * 2.1 + r.noisePhase) * 0.008;

                    let targetSpeed;
                    if (r.finished) {
                        targetSpeed = baseSpeedMps * Math.max(0.28, 0.92 - (raceElapsed - r.finishTime) * 0.22);
                    } else {
                        targetSpeed = baseSpeedMps * styleMult * speedFactor * r.aptPhys * r.condPhys * r.dailyLuck
                            * (1 - badGroundPenalty - fatiguePenalty + gutsBoost + wave);
                    }

                    const accelRate = raceElapsed - r.startDelay < 1.2 ? 4.0 : 4.8;
                    r.speed += (targetSpeed - r.speed) * Math.min(1, dt * accelRate);
                    r.dist += r.speed * dt;
                    r.stridePhase += (r.speed / baseSpeedMps) * dt * 15.8;

                    // 6. Tactical lane fan-out on final corner & home stretch (supports up to 18 wide!)
                    if (frac > 0.65 && !r.finished) {
                        if (st === '追込') r.targetLane = clamp(0.62 + ((i % 4) / 3) * 0.32, 0.58, 0.95);
                        else if (st === '差し') r.targetLane = clamp(0.40 + ((i % 4) / 3) * 0.42, 0.36, 0.86);
                        else if (st === '先行') r.targetLane = clamp(0.18 + ((i % 4) / 3) * 0.34, 0.14, 0.56);
                        else r.targetLane = clamp(0.06 + ((i % 3) / 2) * 0.18, 0.05, 0.26);
                    }
                    for (let j = 0; j < runners.length; j++) {
                        if (i === j) continue;
                        const o = runners[j];
                        if (Math.abs(o.dist - r.dist) < 4.5 && Math.abs(o.lane - r.lane) < 0.11) {
                            const push = r.lane >= o.lane ? 0.16 : -0.16;
                            r.targetLane = clamp(r.targetLane + push * dt * 3.2, 0.05, 0.95);
                        }
                    }
                    r.lane += (r.targetLane - r.lane) * Math.min(1, dt * 1.45);

                    // 7. Sub-frame finish crossing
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

                if (window.GD_AUDIO) {
                    const exc = clamp((leaderDist - D * 0.52) / (D * 0.48), 0, 1);
                    window.GD_AUDIO.updateCrowdRoar(sim.winnerTime !== null ? Math.max(0.3, 1 - (raceElapsed - sim.winnerTime) * 0.35) : exc);
                }

                // Live Broadcast Commentary
                const sorted = sim.getLiveOrder();
                const top1 = sorted[0], top2 = sorted[1], top3 = sorted[2];
                const tagName = (rn) => rn.horse.speciesLabel ? `${rn.horse.speciesLabel}・${rn.horse.name}` : rn.horse.name;

                if (!sim.announced.break && raceElapsed > 1.3) {
                    sim.announced.break = true;
                    const lateOnes = runners.filter((x) => x.startEvent === '出遅れ');
                    if (lateOnes.length > 0) {
                        sim.setCommentary(`おっと、${lateOnes[0].gateNum}番${lateOnes[0].horse.name}がやや出遅れ！ 先手を取ったのは${top1.gateNum}番${tagName(top1)}！`);
                    } else {
                        sim.setCommentary(`好スタートを切ったのは${top1.gateNum}番${tagName(top1)}！ 2番手に${top2.gateNum}番${tagName(top2)}が続きます！`);
                    }
                }
                if (!sim.announced.mid && leaderDist >= D * 0.42) {
                    sim.announced.mid = true;
                    const keitaR = runners.find((x) => x.horse.isKeita);
                    const extra = keitaR
                        ? `、ギャンブル兄やんは現在${sorted.indexOf(keitaR) + 1}番手！`
                        : `、一団となって勝負所へ向かいます！`;
                    sim.setCommentary(`向正面を通過、ペースは${paceCode}！ 先頭は${top1.gateNum}番${tagName(top1)}${extra}`);
                }
                if (!sim.announced.c4 && remLeader <= 580) {
                    sim.announced.c4 = true;
                    sim.setCommentary(`第4コーナーをカーブして最後の直線へ!! 先頭${top1.gateNum}番${top1.horse.name}、外から${top2.gateNum}番・${top3.gateNum}番が一気に迫る!!`);
                }
                if (!sim.announced.last200 && remLeader <= 220) {
                    sim.announced.last200 = true;
                    const gap = top1.dist - top2.dist;
                    if (gap < 2.6) {
                        sim.setCommentary(`残り200m!! ${top1.gateNum}番${top1.horse.name}と${top2.gateNum}番${top2.horse.name}の激しい叩き合い!! ${top3.gateNum}番もすぐ後ろだ!!`);
                    } else {
                        sim.setCommentary(`残り200m!! ${top1.gateNum}番${top1.horse.name}が先頭！ 後続が必死に追い上げる!!`);
                    }
                }
                if (!sim.announced.goal && sim.finishOrder.length >= 1) {
                    sim.announced.goal = true;
                    const w = sim.finishOrder[0];
                    const closeCheck = (sorted[1] && (w.dist - sorted[1].dist) < 2.2);
                    sim.setCommentary(closeCheck
                        ? `わずかに出たか!? 際どい勝負を制したのは${w.gateNum}番 ${tagName(w)}!!`
                        : `ゴールイン!! 制したのは${w.gateNum}番 ${tagName(w)}!!`);
                }

                // Record VTR frame snapshot
                if (sim.recordingVtr && sim.vtrFrames.length < 380) {
                    sim.vtrFrames.push({
                        time: raceElapsed,
                        leaderDist,
                        runners: runners.map((r) => ({
                            gateNum: r.gateNum,
                            dist: r.dist,
                            lane: r.lane,
                            speed: r.speed,
                            stridePhase: r.stridePhase,
                            kakuhenActive: false,
                            spurting: r.spurting,
                            tired: r.tired,
                            whipPhase: r.whipPhase
                        }))
                    });
                }

                if (sim.winnerTime !== null && (sim.finishOrder.length >= N || (raceElapsed - sim.winnerTime) >= 2.4)) {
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
                    sim.photoFinishTriggered = (sim.finishOrder[1].behindWinnerMeters < 2.6);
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
        KI_SPECIES,
        buildWakuAssignment,
        STRAIGHT_LEN,
        CORNER_R,
        ARC_LEN,
        LAP_LEN,
        FINISH_S,
        getTrackWidth,
        setTrackWidth,
        calcTrackWidthForField,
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
