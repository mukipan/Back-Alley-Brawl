// ============================================================================
// コインロッカー404 — 呪物から深淵の化け物へ (データ定義 v1)
// ============================================================================
(function () {
    'use strict';

    const BOX_W = 380;
    const BOX_H = 540;
    const DEADLINE_Y = 104;
    const DROP_Y = 50;

    // 11段階のホラー進化ツリー（呪物 -> 幽霊 -> 怨霊 -> 悪霊 -> 悪霊集合体 -> 化け物）
    const TIERS = [
        {
            lv: 1, id: 'nail', cat: '呪物', catColor: '#94a3b8',
            name: '呪いの五寸釘', shortName: '五寸釘',
            r: 15, score: 10, bp: 1, mass: 1.0,
            color: '#475569', rim: '#b91c1c', glow: 'rgba(185,28,28,0.35)',
            scareLv: 0,
            lore: 'ロッカー404の隅に刺さっていた錆びた五寸釘。赤い糸がぎっしりと巻き付き、微かに鉄と血の匂いがする。'
        },
        {
            lv: 2, id: 'mirror', cat: '呪物', catColor: '#94a3b8',
            name: '割れた手鏡', shortName: '手鏡',
            r: 20, score: 25, bp: 2, mass: 1.4,
            color: '#64748b', rim: '#cbd5e1', glow: 'rgba(148,163,184,0.40)',
            scareLv: 0,
            lore: '覗き込むと自分の背後にもう一人映り込む古鏡。ひび割れの奥で、誰かの瞳がじっとこちらを追っている。'
        },
        {
            lv: 3, id: 'doll', cat: '呪物', catColor: '#94a3b8',
            name: '髪が伸びる呪い人形', shortName: '呪い人形',
            r: 26, score: 50, bp: 4, mass: 2.0,
            color: '#d6ccc2', rim: '#7f1d1d', glow: 'rgba(214,204,194,0.32)',
            scareLv: 0,
            lore: '捨てるたび翌朝ロッカーへ戻ってくる市松人形。黒髪が湿った音を立てて伸び続け、時折口角が歪む。'
        },
        {
            lv: 4, id: 'wisp', cat: '幽霊', catColor: '#38bdf8',
            name: '蒼白の浮遊霊', shortName: '浮遊霊',
            r: 32, score: 100, bp: 7, mass: 2.7,
            color: '#bae6fd', rim: '#38bdf8', glow: 'rgba(56,189,248,0.45)',
            scareLv: 0,
            lore: '呪物から漏れ出した念が形を成した蒼い霊体。虚ろな眼窩から冷気が漂い、ロッカー内の温度を一気に下げる。'
        },
        {
            lv: 5, id: 'well_ghost', cat: '幽霊', catColor: '#38bdf8',
            name: '井戸の黒髪霊', shortName: '黒髪霊',
            r: 40, score: 180, bp: 12, mass: 3.6,
            color: '#e2e8f0', rim: '#0284c7', glow: 'rgba(14,165,233,0.42)',
            scareLv: 1,
            lore: '濡れた長い黒髪の隙間から、充血した片目だけが覗く女の霊。落とす指先の動きを寸分違わず追視してくる。'
        },
        {
            lv: 6, id: 'onryo', cat: '怨霊', catColor: '#f87171',
            name: '血涙の怨霊', shortName: '血涙怨霊',
            r: 48, score: 300, bp: 20, mass: 4.8,
            color: '#9ca3af', rim: '#dc2626', glow: 'rgba(220,38,38,0.50)',
            scareLv: 1,
            lore: '強い無念を抱えたまま変質した怨霊。絶えず真っ赤な血涙を流し、触れ合う呪物すべてを怨念で汚染する。'
        },
        {
            lv: 7, id: 'slit_evil', cat: '悪霊', catColor: '#c084fc',
            name: '裂け口の悪霊', shortName: '裂け口悪霊',
            r: 57, score: 500, bp: 32, mass: 6.2,
            color: '#4c1d95', rim: '#ef4444', glow: 'rgba(192,132,252,0.52)',
            scareLv: 2,
            lore: '耳元まで縫い裂かれた巨大な口で不気味に笑い続ける悪霊。初めて具現化した瞬間、画面越しに視線が合う。'
        },
        {
            lv: 8, id: 'hell_evil', cat: '悪霊', catColor: '#c084fc',
            name: '獄炎の呪殺悪霊', shortName: '獄炎悪霊',
            r: 67, score: 800, bp: 48, mass: 7.8,
            color: '#3b0764', rim: '#f97316', glow: 'rgba(239,68,68,0.60)',
            scareLv: 2,
            lore: '三つの縦裂きの瞳と黒紫の業火を纏う上位悪霊。周囲のロッカー鉄板を軋ませ、不協和音の唸り声を響かせる。'
        },
        {
            lv: 9, id: 'hundred_eyes', cat: '悪霊集合体', catColor: '#f43f5e',
            name: '百眼の悪霊集合体', shortName: '百眼集合体',
            r: 78, score: 1300, bp: 75, mass: 9.8,
            color: '#1e1b4b', rim: '#e11d48', glow: 'rgba(225,29,72,0.68)',
            scareLv: 3,
            lore: '無数の悪霊が絡み合い融解した漆黒の塊。表面じゅうに開いた血走った瞳が、それぞれ別の方向を睨み回す。'
        },
        {
            lv: 10, id: 'wailing_legion', cat: '悪霊集合体', catColor: '#f43f5e',
            name: '慟哭の怨念集合体', shortName: '慟哭集合体',
            r: 89, score: 2200, bp: 120, mass: 12.2,
            color: '#450a0a', rim: '#fb7185', glow: 'rgba(244,63,94,0.75)',
            scareLv: 3,
            lore: '何百もの叫ぶ顔と蒼白い腕が表面から突き出す禁断の霊塊。ここまで膨張すると、もはやロッカーの扉は耐えきれない。'
        },
        {
            lv: 11, id: 'abyss_404', cat: '化け物', catColor: '#fde047',
            name: '404号室の深淵の化け物', shortName: '404の化け物',
            r: 100, score: 4040, bp: 220, mass: 15.0,
            color: '#09090b', rim: '#dc2626', glow: 'rgba(220,38,38,0.92)',
            scareLv: 4,
            lore: '存在しないはずの404番ロッカーの奥底に棲む終末の化け物。巨大な縦目と裂けた深淵の顎が現実を呑み込む。2体合体で異界崩落を起こす。'
        }
    ];

    // 呪怨カオスモード専用アイテム
    const SPECIALS = {
        bomb: {
            id: 'bomb', name: '呪札爆弾', r: 22, mass: 2.2,
            color: '#7f1d1d', rim: '#fde047', fuseSec: 1.65, blastR: 130,
            lore: '着地から1.6秒後に爆ぜ、周囲の小さな呪物(Lv.1〜3)を吹き飛ばして消滅させる禁断の呪符。'
        },
        weight: {
            id: 'weight', name: '呪眼の重石', r: 24, mass: 26.0,
            color: '#1f2937', rim: '#ef4444', settleSec: 2.1,
            lore: '異様な質量で下の呪物を押し潰しながら沈み込み、やがて蒼白の浮遊霊(Lv.4)へ変貌する魔眼石。'
        }
    };

    const MODES = [
        {
            id: 'standard',
            icon: '🚪',
            name: '封印404（標準）',
            sub: '純粋な物理合体でLv.11『深淵の化け物』召喚を目指す王道ホラーモード',
            bpMult: 1.0,
            specialChance: 0.0
        },
        {
            id: 'chaos',
            icon: '🩸',
            name: '呪怨カオス（変則）',
            sub: '呪札爆弾＆重石が出現・怪奇現象多発のハイリスク高報酬モード（BP 1.25倍）',
            bpMult: 1.25,
            specialChance: 0.095
        }
    ];

    const WHISPERS = [
        'アケテ…', 'ミテイルヨ', 'ウシロニイル', '404…404…', 'カエシテ',
        'コッチヲミテ', 'ニゲラレナイ', 'ナカハツメタイ', 'ダシテクレ', 'オチテクレ',
        'モウオソイ', 'トビラガアク', 'ヒトリジャナイ', 'ゼッタイミテイル'
    ];

    const TITLES = [
        { id: 'first_seal',    icon: '🔩', name: '404号室の目撃者',   cond: '初めて1プレイを完了する',                  bonusBP: 150 },
        { id: 'reach_ghost',   icon: '👻', name: '霊視開眼',         cond: 'Lv.5『井戸の黒髪霊』を生成する',            bonusBP: 220 },
        { id: 'reach_onryo',   icon: '🩸', name: '怨念の媒介者',      cond: 'Lv.6『血涙の怨霊』を生成する',              bonusBP: 300 },
        { id: 'reach_evil',    icon: '😈', name: '悪霊召喚師',       cond: 'Lv.7『裂け口の悪霊』を生成する',            bonusBP: 420 },
        { id: 'reach_hell',    icon: '🔥', name: '獄炎を宿す者',      cond: 'Lv.8『獄炎の呪殺悪霊』を生成する',          bonusBP: 550 },
        { id: 'reach_eyes',    icon: '👁️', name: '百眼に見つめられし者', cond: 'Lv.9『百眼の悪霊集合体』を生成する',       bonusBP: 750 },
        { id: 'reach_legion',  icon: '💀', name: '慟哭の器',         cond: 'Lv.10『慟哭の怨念集合体』を生成する',       bonusBP: 1100 },
        { id: 'reach_monster', icon: '🕳️', name: '404深淵の召喚主',   cond: 'Lv.11『404号室の深淵の化け物』を生成する', bonusBP: 1800 },
        { id: 'abyss_collapse',icon: '🌌', name: '異界崩落の観測者',   cond: 'Lv.11の化け物同士を合体させる',             bonusBP: 3000 },
        { id: 'chain_4',       icon: '⛓️', name: '呪いの連鎖反応',    cond: '1回の落下で4連鎖以上を達成する',            bonusBP: 380 },
        { id: 'chain_6',       icon: '⚡', name: '止まらない怨念',    cond: '1回の落下で6連鎖以上を達成する',            bonusBP: 800 },
        { id: 'score_5000',    icon: '📜', name: '怪異記録・五千',    cond: '1プレイでスコア5,000点以上を達成する',      bonusBP: 450 },
        { id: 'score_15000',   icon: '🕯️', name: '封印管理人',       cond: '1プレイでスコア15,000点以上を達成する',     bonusBP: 1200 },
        { id: 'chaos_3000',    icon: '🩸', name: 'カオス生還者',      cond: '呪怨カオスモードでスコア3,000点以上を達成', bonusBP: 600 }
    ];

    window.L404_DATA = {
        BOX_W,
        BOX_H,
        DEADLINE_Y,
        DROP_Y,
        TIERS,
        SPECIALS,
        MODES,
        WHISPERS,
        TITLES
    };
})();
