'use strict';
(function () {
    // 4つの時間帯（約240秒＝4分で朝→昼→夕→夜中がシームレスに一巡！）
    const TIME_CYCLE_SEC = 240;
    const TIME_PHASES = [
        { id: 'morning', label: '🌅 朝マズメ', short: '🌅朝', biteBonus: 1.22, rareBonus: 1.15, phantomBonus: 1.10, desc: '食いつきUP！魚の活性が高い絶好の朝時間' },
        { id: 'day',     label: '☀️ 真昼',     short: '☀️昼', biteBonus: 1.00, rareBonus: 1.00, phantomBonus: 0.90, desc: '見通しが良く魚影を狙いやすい穏やかな日中' },
        { id: 'evening', label: '🌇 夕マズメ', short: '🌇夕', biteBonus: 1.28, rareBonus: 1.25, phantomBonus: 1.25, desc: '大物・レア魚の回遊が増える黄金の夕暮れ' },
        { id: 'night',   label: '🌙 真夜中',   short: '🌙夜', biteBonus: 0.95, rareBonus: 1.38, phantomBonus: 1.75, desc: '深海魚・幻の魚・路地裏の怪しい珍品が出やすい深夜' }
    ];

    // 4つの釣り場（順番に航路解放、フリー釣行で自由に行き来可能）
    const SPOTS = [
        {
            id: 'canal', idx: 0, name: '路地裏の夕凪運河', short: '路地裏運河',
            unlockCost: 0, rank: '★☆☆☆', maxDepthM: 22, castMaxM: 22,
            theme: 'canal', bgDesc: '路地裏の裏手を流れる運河。入門向けだが稀に珍品や迷子の大物も…',
            pierStyle: 'concrete',
            // グレード抽選確率: normal / mid / rare / legend / joke / stray_high / phantom
            weights: { normal: 54, mid: 20, rare: 4.5, legend: 1.5, joke: 16, stray_high: 2.8, phantom: 1.2 }
        },
        {
            id: 'pier', idx: 1, name: '深夜の湾岸ネオン埠頭', short: '湾岸埠頭',
            unlockCost: 650, rank: '★★☆☆', maxDepthM: 34, castMaxM: 30,
            theme: 'pier', bgDesc: '港の工業灯が揺れる埠頭。スズキやタチウオ、沈没珍品が狙える',
            pierStyle: 'wood_pier',
            weights: { normal: 34, mid: 34, rare: 12, legend: 3.5, joke: 12, stray_high: 3.0, phantom: 1.5 }
        },
        {
            id: 'reef', idx: 2, name: '紅海賊の黄金サンゴ礁', short: '黄金サンゴ礁',
            unlockCost: 2200, rank: '★★★☆', maxDepthM: 48, castMaxM: 38,
            theme: 'reef', bgDesc: 'カニビアン海賊団の縄張り。マグロやサメが跳ねるが並魚も普通に釣れる',
            pierStyle: 'pirate_deck',
            weights: { normal: 22, mid: 26, rare: 28, legend: 9.0, joke: 9.5, stray_high: 3.2, phantom: 2.3 }
        },
        {
            id: 'trench', idx: 3, name: '深淵のクラーケン海溝', short: 'クラーケン海溝',
            unlockCost: 5800, rank: '★★★★', maxDepthM: 68, castMaxM: 46,
            theme: 'trench', bgDesc: '底知れぬ深海海域。伝説の主や幻の古代魚が潜む最終決戦場',
            pierStyle: 'pirate_deck',
            weights: { normal: 18, mid: 18, rare: 28, legend: 21.0, joke: 9.0, stray_high: 2.0, phantom: 4.0 }
        }
    ];

    // 装備4種（船長ゴールドで永続強化・Lv.1〜Lv.8）
    const GEAR_UPGRADES = [
        { id: 'rod',   icon: '🎣', name: '海賊ロッド（竿のしなり＆いなし力）', maxLv: 8, baseCost: 180, stepCost: 220, desc: '逆スティックいなし時のスタミナ削り＆テンション軽減UP' },
        { id: 'reel',  icon: '⚙️', name: '紅の巻き上げリール（巻取速度）',     maxLv: 8, baseCost: 180, stepCost: 220, desc: '糸を巻くスピード＆沸騰ゲージ上昇率UP' },
        { id: 'line',  icon: '🧵', name: '極太ハリスライン（耐久＆最大長）',   maxLv: 8, baseCost: 160, stepCost: 200, desc: '赤い危険ゾーンでの切れにくさ＆出せる糸の最大m増加' },
        { id: 'sense', icon: '👁️', name: '大船長の魚眼（アワセ猶予＆飛距離）', maxLv: 8, baseCost: 150, stepCost: 190, desc: 'アワセ受付時間延長・ゲージ速度安定・大物サイズUP' }
    ];

    // ルアー／エサ（買い切り解放・いつでも切替可能）
    const LURES = [
        { id: 'worm',   icon: '🪱', name: '路地裏ミミズ',       cost: 0,    biteMult: 1.00, rareMult: 1.00, jokeMult: 1.00, desc: '万能な基本エサ。並魚も珍品もバランス良く掛かる' },
        { id: 'shrimp', icon: '🦐', name: '活きオキアミ特盛',   cost: 420,  biteMult: 1.24, rareMult: 1.22, jokeMult: 0.90, desc: '食いつき速度UP＆中〜大物のヒット率が上昇！' },
        { id: 'lure',   icon: '🐟', name: '紅海賊ミノー（銀）', cost: 1400, biteMult: 1.15, rareMult: 1.55, jokeMult: 0.70, desc: '大型肉食魚・伝説の主が好むリアル系ルアー' },
        { id: 'gold',   icon: '👑', name: '黄金ドクロジグ',     cost: 3600, biteMult: 1.28, rareMult: 1.85, jokeMult: 1.35, desc: '幻の魚・伝説の主・レア路地裏ネタの全てを引き寄せる至宝！' }
    ];

    // 全30種（リアル魚24種＋路地裏ネタ枠6種）
    // bodyType: 'fusiform' | 'bream' | 'flat' | 'ribbon' | 'tuna' | 'marlin' | 'shark' | 'squid' | 'deep' | 'coelacanth' | 'dragonfish' | 'joke'
    // power: 魚の暴れ強さ / stamina: 体力 / speed: 走り速度 / switchRate: 方向転換頻度
    const SPECIES = [
        // --- 運河・ノーマル魚 (6種) ---
        {
            id: 'aji', name: 'マアジ', title: '銀鱗の回遊魚', spot: 0, tier: 'normal', shadow: 1,
            minCm: 18, maxCm: 36, gold: 45, bp: 8, power: 0.78, stamina: 38, speed: 1.0, switchRate: 0.45,
            bodyType: 'fusiform', pal: ['#3b6978', '#cbd5e1', '#f8fafc', '#fde047'],
            prefTime: ['morning', 'evening'], desc: '銀色の側線とゼイゴが美しい定番の回遊魚。夕凪運河でもよく群れている。'
        },
        {
            id: 'saba', name: 'マサバ', title: '蒼波の弾丸', spot: 0, tier: 'normal', shadow: 1,
            minCm: 26, maxCm: 48, gold: 65, bp: 10, power: 0.92, stamina: 48, speed: 1.18, switchRate: 0.55,
            bodyType: 'fusiform', pal: ['#1e3a8a', '#60a5fa', '#f1f5f9', '#0f172a'], stripe: 'mackerel',
            prefTime: ['morning', 'day'], desc: '背中の青い波模様が特徴。小柄ながら横に鋭く走るスピードファイター。'
        },
        {
            id: 'kasago', name: 'カサゴ', title: '岩陰の赤鬼', spot: 0, tier: 'normal', shadow: 1,
            minCm: 18, maxCm: 34, gold: 75, bp: 12, power: 0.88, stamina: 44, speed: 0.90, switchRate: 0.40,
            bodyType: 'bream', pal: ['#991b1b', '#ef4444', '#fca5a5', '#450a0a'], stripe: 'mottled',
            prefTime: ['evening', 'night'], desc: 'ゴツゴツした赤い体と大きな胸ビレを持つ根魚。夜の護岸際によく潜む。'
        },
        {
            id: 'kurodai', name: 'クロダイ（チヌ）', title: '運河の銀狼', spot: 0, tier: 'mid', shadow: 2,
            minCm: 32, maxCm: 58, gold: 135, bp: 20, power: 1.12, stamina: 68, speed: 1.08, switchRate: 0.62,
            bodyType: 'bream', pal: ['#334155', '#94a3b8', '#e2e8f0', '#1e293b'], stripe: 'bars',
            prefTime: ['morning', 'evening'], desc: '警戒心が強く引きも力強い運河の王者。絶妙なキャスト距離が鍵になる。'
        },
        {
            id: 'unagi', name: '大ウナギ', title: '泥底の黒蛇', spot: 0, tier: 'mid', shadow: 2,
            minCm: 55, maxCm: 110, gold: 165, bp: 24, power: 1.16, stamina: 74, speed: 1.04, switchRate: 0.72,
            bodyType: 'ribbon', pal: ['#1c1917', '#57534e', '#fef3c7', '#292524'],
            prefTime: ['night'], desc: '夜間に動き出す極太の天然ウナギ。クネクネと左右へ切り返して抵抗する。'
        },
        {
            id: 'canal_king', name: 'ヌシ・黄金大ナマズ', title: '運河の主・金泥の怪物', spot: 0, tier: 'legend', shadow: 4, isBossFish: true,
            minCm: 135, maxCm: 215, gold: 460, bp: 75, power: 1.52, stamina: 130, speed: 1.15, switchRate: 0.76,
            bodyType: 'deep', pal: ['#a16207', '#eab308', '#fef08a', '#451a03'],
            prefTime: ['evening', 'night'], desc: '路地裏運河の底に50年棲み着く巨大な黄金ナマズ。強烈な突っ込みで糸を試す！'
        },

        // --- 埠頭・中〜上級魚 (6種) ---
        {
            id: 'suzuki', name: 'スズキ（シーバス）', title: '銀鱗の夜盗', spot: 1, tier: 'mid', shadow: 2,
            minCm: 48, maxCm: 92, gold: 185, bp: 26, power: 1.25, stamina: 84, speed: 1.22, switchRate: 0.70,
            bodyType: 'fusiform', pal: ['#475569', '#cbd5e1', '#ffffff', '#64748b'],
            prefTime: ['evening', 'night'], desc: '港湾埠頭の常夜灯の下で小魚を狙う銀色のハンター。エラ洗いの急反転に注意！'
        },
        {
            id: 'tachiuo', name: 'タチウオ', title: '銀閃の妖刀', spot: 1, tier: 'mid', shadow: 2,
            minCm: 80, maxCm: 155, gold: 210, bp: 30, power: 1.28, stamina: 88, speed: 1.28, switchRate: 0.78,
            bodyType: 'ribbon', pal: ['#64748b', '#e2e8f0', '#ffffff', '#ef4444'],
            prefTime: ['evening', 'night'], desc: '日本刀のように銀色に輝く細長い体。鋭い歯と縦横無尽のダッシュが厄介。'
        },
        {
            id: 'aoriika', name: 'アオリイカ', title: '透明な海の忍者', spot: 1, tier: 'mid', shadow: 2,
            minCm: 28, maxCm: 54, gold: 235, bp: 32, power: 1.20, stamina: 82, speed: 1.32, switchRate: 0.82,
            bodyType: 'squid', pal: ['#9a3412', '#f59e0b', '#fef3c7', '#0ea5e9'],
            prefTime: ['morning', 'night'], desc: 'ジェット噴射で一気に沖へ逃げるイカの王様。引きの波を見極めろ。'
        },
        {
            id: 'hirame', name: '大ヒラメ', title: '砂底の座布団', spot: 1, tier: 'rare', shadow: 3,
            minCm: 58, maxCm: 108, gold: 320, bp: 46, power: 1.46, stamina: 112, speed: 1.10, switchRate: 0.58,
            bodyType: 'flat', pal: ['#57534e', '#a8a29e', '#f5f5f4', '#292524'], stripe: 'spots',
            prefTime: ['morning', 'day'], desc: '砂に身を潜める巨大な平目。海底に張り付くような重い引きが特徴。'
        },
        {
            id: 'madai', name: '大マダイ', title: '桜色の海の王', spot: 1, tier: 'rare', shadow: 3,
            minCm: 50, maxCm: 95, gold: 360, bp: 52, power: 1.50, stamina: 118, speed: 1.18, switchRate: 0.68,
            bodyType: 'bream', pal: ['#be123c', '#fb7185', '#fff1f2', '#38bdf8'], stripe: 'dots',
            prefTime: ['morning', 'evening'], desc: '鮮やかな桜色に青い斑点が輝く縁起物。三段引きと呼ばれる強烈な突っ込み！'
        },
        {
            id: 'pier_king', name: 'ヌシ・鉄甲大クエ', title: '埠頭の主・海底の重戦車', spot: 1, tier: 'legend', shadow: 4, isBossFish: true,
            minCm: 120, maxCm: 195, gold: 780, bp: 120, power: 1.85, stamina: 168, speed: 1.16, switchRate: 0.72,
            bodyType: 'bream', pal: ['#1e293b', '#475569', '#cbd5e1', '#78350f'], stripe: 'bars',
            prefTime: ['night'], desc: '埠頭の橋脚下に君臨する超重量級の大クエ。並のラインでは一撃でブチ切られる！'
        },

        // --- サンゴ礁・大型回遊魚＆サメ (5種) ---
        {
            id: 'gt', name: 'ロウニンアジ（GT）', title: 'サンゴ礁の暴君', spot: 2, tier: 'rare', shadow: 3,
            minCm: 90, maxCm: 160, gold: 520, bp: 74, power: 1.88, stamina: 162, speed: 1.38, switchRate: 0.86,
            bodyType: 'tuna', pal: ['#334155', '#94a3b8', '#f8fafc', '#1e293b'],
            prefTime: ['morning', 'day'], desc: '圧倒的な瞬発力でサンゴ礁を暴れ回る巨大トレバリー。逆スティック捌きが必須！'
        },
        {
            id: 'maguro', name: 'クロマグロ', title: '蒼海の黒いダイヤ', spot: 2, tier: 'rare', shadow: 3, isBossFish: true,
            minCm: 150, maxCm: 265, gold: 740, bp: 110, power: 2.08, stamina: 196, speed: 1.48, switchRate: 0.84,
            bodyType: 'tuna', pal: ['#0f172a', '#2563eb', '#e2e8f0', '#facc15'],
            prefTime: ['morning', 'evening'], desc: '時速80kmで外洋を駆ける海の弾丸。凄まじいファーストランを耐え切れ！'
        },
        {
            id: 'kajiki', name: 'クロカジキ', title: '海原の蒼き剣豪', spot: 2, tier: 'rare', shadow: 3, isBossFish: true,
            minCm: 210, maxCm: 360, gold: 860, bp: 130, power: 2.18, stamina: 205, speed: 1.56, switchRate: 0.92,
            bodyType: 'marlin', pal: ['#1e3a8a', '#38bdf8', '#f8fafc', '#0284c7'],
            prefTime: ['day', 'evening'], desc: '鋭い吻（ふん）と大きな背ビレを翻す大物。左右への急旋回でラインを軋ませる！'
        },
        {
            id: 'hammerhead', name: 'アカシュモクザメ', title: '紅海のハンマーヘッド', spot: 2, tier: 'legend', shadow: 4, isBossFish: true,
            minCm: 230, maxCm: 390, gold: 1080, bp: 165, power: 2.34, stamina: 230, speed: 1.42, switchRate: 0.88,
            bodyType: 'shark', pal: ['#3f3f46', '#71717a', '#f4f4f5', '#ef4444'],
            prefTime: ['evening', 'night'], desc: 'T字の頭部を持つ獰猛なサメ。沸騰覚醒を絡めて押し切りたい強敵！'
        },
        {
            id: 'reef_king', name: 'ヌシ・ホホジロザメ', title: 'サンゴ礁の主・白き死神', spot: 2, tier: 'legend', shadow: 4, isBossFish: true,
            minCm: 380, maxCm: 560, gold: 1480, bp: 230, power: 2.55, stamina: 265, speed: 1.46, switchRate: 0.92,
            bodyType: 'shark', pal: ['#1e293b', '#64748b', '#ffffff', '#dc2626'],
            prefTime: ['morning', 'evening'], desc: '海賊すら恐れおののく海の頂点捕食者。凄絶な首振りでラインを削り取る！'
        },

        // --- 深淵海溝・深海魚＆伝説の主 (4種) ---
        {
            id: 'chochin', name: '巨大チョウチンアンコウ', title: '深淵の誘蛾灯', spot: 3, tier: 'rare', shadow: 3,
            minCm: 70, maxCm: 145, gold: 760, bp: 115, power: 2.05, stamina: 195, speed: 1.15, switchRate: 0.72,
            bodyType: 'deep', pal: ['#1e1b4b', '#312e81', '#6366f1', '#fde047'],
            prefTime: ['night'], desc: '額の発光体と鋭い牙を持つ深海の怪魚。重い一撃で竿を限界まで曲げる。'
        },
        {
            id: 'ryugu', name: 'リュウグウノツカイ', title: '深海の紅冠竜魚', spot: 3, tier: 'legend', shadow: 4, isBossFish: true,
            minCm: 340, maxCm: 580, gold: 1580, bp: 245, power: 2.48, stamina: 258, speed: 1.38, switchRate: 0.95,
            bodyType: 'ribbon', pal: ['#94a3b8', '#f8fafc', '#ffffff', '#ef4444'],
            prefTime: ['evening', 'night'], desc: '銀白の帯状の体と真っ赤な長い背ビレが神秘的な伝説の深海魚。'
        },
        {
            id: 'daiouika', name: 'ダイオウイカ', title: '海溝の深紅クラーケン', spot: 3, tier: 'legend', shadow: 4, isBossFish: true,
            minCm: 420, maxCm: 720, gold: 1850, bp: 290, power: 2.72, stamina: 290, speed: 1.50, switchRate: 0.98,
            bodyType: 'squid', pal: ['#7f1d1d', '#dc2626', '#fecaca', '#fde047'],
            prefTime: ['night'], desc: '海溝最深部から浮上する規格外の超巨大イカ。強力なジェット噴射が連続する！'
        },
        {
            id: 'trench_king', name: 'ヌシ・太古メガロドン', title: '海溝の絶対主・生ける絶滅巨鮫', spot: 3, tier: 'legend', shadow: 4, isBossFish: true,
            minCm: 620, maxCm: 980, gold: 2600, bp: 420, power: 2.98, stamina: 335, speed: 1.54, switchRate: 1.05,
            bodyType: 'shark', pal: ['#0f172a', '#334155', '#e2e8f0', '#f59e0b'],
            prefTime: ['night', 'evening'], desc: '深海海溝に生き残っていた太古の巨大ザメ。最強装備＆沸騰覚醒で挑む最終決戦！'
        },

        // --- 全海域・幻の魚（イレギュラー超レア3種） ---
        {
            id: 'coelacanth', name: '黄金シーラカンス', title: '✨幻の魚・生きた黄金化石', spot: -1, tier: 'phantom', shadow: 4, isBossFish: true,
            minCm: 145, maxCm: 225, gold: 2400, bp: 380, power: 2.38, stamina: 245, speed: 1.32, switchRate: 0.88,
            bodyType: 'coelacanth', pal: ['#854d0e', '#facc15', '#fef9c3', '#38bdf8'],
            prefTime: ['night', 'morning'], desc: '本来いるはずのない海域にもごく稀に現れる黄金鱗の古代魚！'
        },
        {
            id: 'rainbow_itou', name: '虹色・神代イトウ', title: '✨幻の魚・七色の大湿原主', spot: -1, tier: 'phantom', shadow: 4, isBossFish: true,
            minCm: 165, maxCm: 255, gold: 2200, bp: 350, power: 2.28, stamina: 235, speed: 1.46, switchRate: 0.96,
            bodyType: 'fusiform', pal: ['#7c3aed', '#38bdf8', '#fdf4ff', '#f43f5e'], stripe: 'rainbow',
            prefTime: ['morning', 'evening'], desc: '七色に輝く幻の巨大イトウ。運河に迷い込むという都市伝説がある。'
        },
        {
            id: 'moon_dragonfish', name: '月光の白龍魚', title: '✨幻の魚・蒼月を泳ぐ神魚', spot: -1, tier: 'phantom', shadow: 4, isBossFish: true,
            minCm: 260, maxCm: 420, gold: 3200, bp: 520, power: 2.82, stamina: 305, speed: 1.58, switchRate: 1.08,
            bodyType: 'dragonfish', pal: ['#e0f2fe', '#ffffff', '#bae6fd', '#fde047'],
            prefTime: ['night'], desc: '真夜中の海にだけ稀に現れる純白の龍魚。釣り上げれば伝説の大船長！'
        },

        // --- 路地裏ネタ枠＆本編キャラ珍品 (6種) ---
        {
            id: 'joke_aiki_pants', name: 'AIKIのイチゴ柄パンツ', title: '路地裏珍品・ずぶ濡れ勝負下着', spot: -1, tier: 'joke', shadow: 1,
            minCm: 34, maxCm: 48, gold: 180, bp: 35, power: 0.82, stamina: 44, speed: 1.10, switchRate: 0.65,
            bodyType: 'joke', jokeKind: 'aiki_pants', pal: ['#ffffff', '#ef4444', '#22c55e', '#f8fafc'],
            prefTime: ['day', 'night'], desc: '魔界サウナ村で吹き飛ばされたらしいAIKIのイチゴ柄ボクサーパンツ。なぜか少し重い。'
        },
        {
            id: 'joke_ryuji_jeans', name: '龍のダメージGパン', title: '路地裏珍品・喧嘩屋の愛用品', spot: -1, tier: 'joke', shadow: 2,
            minCm: 92, maxCm: 112, gold: 260, bp: 48, power: 1.08, stamina: 66, speed: 0.96, switchRate: 0.50,
            bodyType: 'joke', jokeKind: 'ryuji_jeans', pal: ['#1e3a8a', '#3b82f6', '#78350f', '#fde047'],
            prefTime: ['morning', 'evening'], desc: '水をたっぷり吸って異常に重くなった龍のヴィンテージデニム。革ベルト付き。'
        },
        {
            id: 'joke_kouramaru', name: '迷子の亀（甲羅丸）', title: '本編ゲスト・鉄壁の殻割れ亀', spot: -1, tier: 'joke', shadow: 3, isBossFish: true,
            minCm: 145, maxCm: 182, gold: 520, bp: 95, power: 1.62, stamina: 135, speed: 1.14, switchRate: 0.70,
            bodyType: 'joke', jokeKind: 'kouramaru', pal: ['#15803d', '#4ade80', '#fde047', '#ef4444'],
            prefTime: ['day', 'evening'], desc: '「おい引っ張るな！殻が割れたらふんどし姿になるだろ!!」海を泳いでいた本編の甲羅丸。'
        },
        {
            id: 'joke_can', name: '漂流した空き缶セット', title: '路地裏珍品・自販機の忘れ物', spot: -1, tier: 'joke', shadow: 1,
            minCm: 14, maxCm: 24, gold: 60, bp: 14, power: 0.65, stamina: 30, speed: 0.85, switchRate: 0.35,
            bodyType: 'joke', jokeKind: 'can', pal: ['#dc2626', '#38bdf8', '#e2e8f0', '#94a3b8'],
            prefTime: ['day', 'night'], desc: 'つめた〜い缶とあったか〜い缶が釣り糸に絡まった。海は綺麗にしよう。'
        },
        {
            id: 'joke_locker404', name: '漂流ロッカー404', title: '路地裏怪異・存在しないはずの箱', spot: -1, tier: 'joke', shadow: 3, isBossFish: true,
            minCm: 175, maxCm: 210, gold: 640, bp: 115, power: 1.72, stamina: 150, speed: 1.02, switchRate: 0.60,
            bodyType: 'joke', jokeKind: 'locker404', pal: ['#334155', '#1e293b', '#ef4444', '#64748b'],
            prefTime: ['night'], desc: 'スリットの奥から赤い目がこちらを見ている…。真夜中に釣れると背筋が凍る。'
        },
        {
            id: 'joke_gold_anchor', name: 'エルドラドの純金アンカー', title: '路地裏秘宝・黄金海賊王の遺物', spot: -1, tier: 'joke', shadow: 3, isBossFish: true,
            minCm: 130, maxCm: 185, gold: 1350, bp: 220, power: 1.95, stamina: 172, speed: 0.92, switchRate: 0.52,
            bodyType: 'joke', jokeKind: 'gold_anchor', pal: ['#b45309', '#facc15', '#fef9c3', '#78350f'],
            prefTime: ['morning', 'evening'], desc: '黄金海賊王エルドラドが海に落とした純金製の巨大錨。高値で換金できる！'
        }
    ];

    const TITLES = [
        { id: 'first_catch',  icon: '🎣', name: '新米カニ釣り師',      cond: '初めて獲物を釣り上げる',               bp: 150 },
        { id: 'just_hook_5',  icon: '⚡', name: '刹那のアワセ達人',    cond: 'JUST HOOKを通算5回決める',             bp: 260 },
        { id: 'boil_finish',  icon: '🔥', name: 'ボイルド一本釣り',    cond: '沸騰覚醒中に獲物を釣り上げる',         bp: 300 },
        { id: 'king_size_1',  icon: '👑', name: 'キングサイズ初記録',  cond: 'KING SIZE（上位15%）を初めて釣る',     bp: 320 },
        { id: 'king_size_8',  icon: '📏', name: '大物ハンター',        cond: '8種以上でKING SIZEを記録する',         bp: 650 },
        { id: 'aiki_pants',   icon: '🍓', name: 'パンツ回収班',        cond: '『AIKIのイチゴ柄パンツ』を釣り上げる', bp: 250 },
        { id: 'koura_get',    icon: '🐢', name: '亀を釣り上げし者',    cond: '『迷子の亀（甲羅丸）』を釣り上げる',   bp: 360 },
        { id: 'ryuji_jeans',  icon: '👖', name: 'デニム洗濯船長',      cond: '『龍のダメージGパン』を釣り上げる',    bp: 300 },
        { id: 'boss_canal',   icon: '🌊', name: '運河の主制覇',        cond: '『ヌシ・黄金大ナマズ』を釣り上げる',   bp: 400 },
        { id: 'boss_pier',    icon: '⚓', name: '埠頭の主制覇',        cond: '『ヌシ・鉄甲大クエ』を釣り上げる',     bp: 550 },
        { id: 'boss_reef',    icon: '🦈', name: 'サンゴ礁の主制覇',    cond: '『ヌシ・ホホジロザメ』を釣り上げる',   bp: 750 },
        { id: 'boss_trench',  icon: '🦖', name: '深海メガロドン撃破',  cond: '『ヌシ・太古メガロドン』を釣り上げる', bp: 1200 },
        { id: 'phantom_1',    icon: '✨', name: '幻を掴みし海賊',      cond: '『幻の魚』をいずれか1種釣り上げる',    bp: 900 },
        { id: 'night_angler', icon: '🌙', name: '真夜中の釣り師',      cond: '真夜中（🌙夜）に累計10匹釣り上げる',   bp: 420 },
        { id: 'dex_15',       icon: '📖', name: '海の博物学者',        cond: '釣果図鑑を15種以上埋める',             bp: 600 },
        { id: 'dex_all',      icon: '🏴‍☠️', name: '紅海賊・大釣り王',    cond: '釣果図鑑全30種コンプリート！',         bp: 2500 }
    ];

    window.KF_DATA = {
        TIME_CYCLE_SEC,
        TIME_PHASES,
        SPOTS,
        GEAR_UPGRADES,
        LURES,
        SPECIES,
        TITLES,
        getSpeciesById(id) { return SPECIES.find((s) => s.id === id) || SPECIES[0]; },
        getSpotById(id) { return SPOTS.find((s) => s.id === id) || SPOTS[0]; },
        getLureById(id) { return LURES.find((l) => l.id === id) || LURES[0]; },
        getTimePhase(cycleSec) {
            const p = ((cycleSec % TIME_CYCLE_SEC) + TIME_CYCLE_SEC) % TIME_CYCLE_SEC;
            const norm = p / TIME_CYCLE_SEC; // 0..1: 0..0.25 morning, 0.25..0.50 day, 0.50..0.75 evening, 0.75..1.0 night
            const idx = Math.min(3, Math.floor(norm * 4));
            return { idx, norm, sub: (norm * 4) - idx, spec: TIME_PHASES[idx] };
        }
    };
})();
