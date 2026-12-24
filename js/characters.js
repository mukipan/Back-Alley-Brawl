'use strict';

const V_WIDTH = 900;
const V_HEIGHT = 520;
const GROUND_Y = 456;
const STAGE_LEFT = 65;
const STAGE_RIGHT = 835;
const BREAK_COOLDOWN_MAX = 110;
const MAX_UPG_LV = 20;

const ORDERED_BASE_30_CHARS = [
    'ryuji', 'takeshi', 'aiki', 'sayuri', 'hanako', 'keita',
    'ume', 'tyrant', 'gallo', 'incho',
    'gensan', 'baby', 'kraken', 'drskull', 'totonoi',
    'stretcher', 'bacteria', 'roentgen', 'traffic', 'slotjack',
    'pulserobo', 'phantom', 'doppel', 'gigapump', 'dragon',
    'chronos', 'vending', 'maou', 'venus', 'abyss', 'helios'
];

const SECRET_ONLY_IDS = ['musashi', 'father', 'matron'];
const HIDDEN_INTRUSION_IDS = ['aiki', 'musashi', 'father', 'azazel'];

const ALL_CHAR_IDS = [...ORDERED_BASE_30_CHARS, ...SECRET_ONLY_IDS];

const SURVIVAL_NORMAL_ORDER = [
    'ryuji', 'takeshi', 'aiki', 'sayuri', 'hanako', 'keita',
    'ume', 'tyrant', 'gallo', 'incho',
    'gensan', 'baby', 'kraken', 'drskull', 'totonoi',
    'stretcher', 'bacteria', 'roentgen', 'traffic', 'slotjack',
    'pulserobo', 'phantom', 'doppel', 'gigapump', 'dragon',
    'chronos', 'vending', 'locker404'
];
const INCHO_ORDER_IDX = SURVIVAL_NORMAL_ORDER.indexOf('incho');

const CUSTOM_FOURTEEN_IDS = [
    'gensan', 'kraken', 'drskull', 'totonoi', 'stretcher',
    'roentgen', 'traffic', 'slotjack', 'phantom', 'chronos',
    'pulserobo', 'vending', 'doppel', 'gigapump'
];

function isPasscodeOnlyChar(id) {
    return id === 'matron';
}

function isHiddenIntrusionChar(id) {
    return HIDDEN_INTRUSION_IDS.includes(id);
}

const CHAR_DISPLAY_NAMES = {
    ryuji:     '龍',
    takeshi:   'B-PAN',
    aiki:      'AIKI',
    sayuri:    'SAYURI',
    hanako:    'HANAKO',
    keita:     'ギャンブル兄やん',
    ume:       'ウメ婆',
    tyrant:    'タイラント',
    gallo:     'Chickenleg',
    incho:     '成金院長',
    baby:      'ベイビーゾンビ',
    dragon:    'ドラゴン',
    bacteria:  'バクテリア',
    maou:      '魔王ラセツ',
    gensan:    '鉄鍋の源さん',
    kraken:    'ダスト・クラーケン',
    drskull:   'Dr.スカル',
    totonoi:   'トトノイ親方',
    stretcher: '零号室',
    roentgen:  'Dr.レントゲン',
    traffic:   'トラフィック',
    slotjack:  'スロット・ジャック',
    phantom:   'ファントム',
    chronos:   'クロノス',
    pulserobo: 'パルス・ロボ',
    doppel:    'ドッペル',
    gigapump:  'ギガ・パンプ',
    vending:   '暴走自販機',
    venus:     'ヴィーナス',
    abyss:     'アビス',
    helios:    'ヘリオス',
    musashi:   '零式・ムサシ',
    father:    'ヨハネ神父',
    matron:    '看護師長'
};

const CHAR_CARD_META = {
    ryuji:     { role: '👖 喧嘩屋',     name: '龍',                 desc: 'ソバット',           color: 'text-sky-300' },
    takeshi:   { role: '🥊 ボクサー',   name: 'B-PAN',              desc: 'デンプシー',         color: 'text-red-400' },
    aiki:      { role: '📱 逆転召喚',   name: 'AIKI',               desc: '出目金・召喚鍋',     color: 'text-rose-300' },
    sayuri:    { role: '💉 看護師',     name: 'SAYURI',             desc: '点滴・注射',         color: 'text-pink-400' },
    hanako:    { role: '👻 血怨霊',     name: 'HANAKO',             desc: '念動・怪異',         color: 'text-rose-500' },
    keita:     { role: '🐎 馬人',       name: 'ギャンブル兄やん',   desc: '競走馬突撃',         color: 'text-emerald-400' },
    ume:       { role: '👵 怪老婆',     name: 'ウメ婆',             desc: '杖・毒吐息',         color: 'text-lime-400' },
    tyrant:    { role: '🧬 生物兵器',   name: 'タイラント',         desc: '長肢・魚跳ね',       color: 'text-cyan-400' },
    gallo:     { role: '🐓 筋肉鶏',     name: 'Chickenleg',         desc: 'バーベル',           color: 'text-amber-400' },
    incho:     { role: '💰 悪徳院長',   name: '成金院長',           desc: '札束・黄金車',       color: 'text-yellow-300' },
    baby:      { role: '🧟 怪力幼屍',   name: 'ベイビーゾンビ',     desc: '高速・包丁',         color: 'text-lime-300' },
    dragon:    { role: '🐉 古龍',       name: 'ドラゴン',           desc: '飛行・火炎',         color: 'text-orange-400' },
    bacteria:  { role: '🦠 群体',       name: 'バクテリア',         desc: '触手・感染',         color: 'text-emerald-300' },
    maou:      { role: '👹 ラスボス',   name: '魔王ラセツ',         desc: '金棒・獄炎',         color: 'text-red-500' },
    gensan:    { role: '🍜 屋台大将',   name: '鉄鍋の源さん',       desc: 'ラー油床・中華鍋',   color: 'text-orange-400' },
    kraken:    { role: '🗑️ 廃缶タコ',   name: 'ダスト・クラーケン', desc: '缶装甲・イカスミ',   color: 'text-pink-400' },
    drskull:   { role: '🦴 人体模型',   name: 'Dr.スカル',          desc: '骨分離・肋骨飛刃',   color: 'text-zinc-200' },
    totonoi:   { role: '🧖‍♂️ 熱波師',   name: 'トトノイ親方',       desc: '熱波蓄積・水風呂',   color: 'text-amber-400' },
    stretcher: { role: '🛏️ 呪搬送台',   name: '零号室',             desc: '強制搬送・壁激突',   color: 'text-sky-300' },
    roentgen:  { role: '🩻 放射線医',   name: 'Dr.レントゲン',      desc: 'X線透視・防御弱体',  color: 'text-cyan-300' },
    traffic:   { role: '🚦 信号怪人',   name: 'トラフィック',       desc: '3色信号・赤雷撃',    color: 'text-emerald-300' },
    slotjack:  { role: '🎰 カジノ機',   name: 'スロット・ジャック', desc: 'リール抽選・777',    color: 'text-yellow-300' },
    phantom:   { role: '👻 透明怪異',   name: 'ファントム',         desc: 'HP半減で透明化',     color: 'text-yellow-200' },
    chronos:   { role: '🕰️ 古時計',     name: 'クロノス',           desc: '時間停止・振り子',   color: 'text-amber-300' },
    pulserobo: { role: '🤖 医療メカ',   name: 'パルス・ロボ',       desc: '自動蘇生・超磁力',   color: 'text-teal-300' },
    doppel:    { role: '🃏 影道化師',   name: 'ドッペル',           desc: '影分身2連撃',        color: 'text-purple-300' },
    gigapump:  { role: '💪 超ビルダー', name: 'ギガ・パンプ',       desc: '被弾で巨大化',       color: 'text-orange-300' },
    vending:   { role: '🥫 自販機怪獣', name: '暴走自販機',         desc: '氷結缶＆灼熱缶',     color: 'text-rose-400' },
    venus:     { role: '🪐 金星',       name: 'ヴィーナス',         desc: '酸性蒸気・惑星爆発', color: 'text-amber-300' },
    abyss:     { role: '🕳️ 暗黒天体',   name: 'アビス',             desc: '重力吸引・無重力',   color: 'text-fuchsia-400' },
    helios:    { role: '☀️ 恒星太陽',   name: 'ヘリオス',           desc: 'コロナ熱・超新星',   color: 'text-yellow-300' },
    musashi:   { role: '⚔️ 暗号剣豪',   name: '零式・ムサシ',       desc: '暗号限定・二刀次元斬', color: 'text-cyan-300' },
    father:    { role: '✝️ 悪魔憑神父', name: 'ヨハネ神父',         desc: '背後悪魔＆神同時攻撃', color: 'text-purple-300' },
    matron:    { role: '👓 総看護師長', name: '看護師長',           desc: '全攻撃反射・時間自滅', color: 'text-pink-300' }
};

const CHAR_MOVE_BUTTON_LABELS = {
    ryuji:     { light: 'ワンツー裏拳',       heavy: '回転ソバット',       special: '襟掴み頭突き' },
    takeshi:   { light: 'フリッカー',         heavy: 'リバーブロー',       special: 'ガゼルスマッシュ' },
    aiki:      { light: '高速スマート連撃',   heavy: '煮込みハンバーグ鍋', special: '電話召喚・サウナ店長' },
    sayuri:    { light: '聴診器振り回し',     heavy: '点滴棒で殴る',       special: '注射器ブスリ' },
    hanako:    { light: '念動・包丁飛来',     heavy: '呪いのTV激突',       special: '怪音波・暴風' },
    keita:     { light: 'グローブ＆前蹄',     heavy: '前脚立ちスタンプ',   special: '競走馬タックル' },
    ume:       { light: 'コップで殴る',       heavy: '杖で殴る',           special: '毒の息を吐く' },
    tyrant:    { light: '鳳凰鞭拳',           heavy: '怪鳥伸縮蹴り',       special: '鮮魚バタつき' },
    gallo:     { light: 'クチバシ連突き',     heavy: 'バーベル強打',       special: '咆哮スクワット' },
    incho:     { light: '小銭を投げる',       heavy: '札束で叩く',         special: '黄金の高級車' },
    baby:      { light: '高速ガラガラ殴',     heavy: '大包丁ジャンプ斬',   special: '暴走チェーンソー' },
    dragon:    { light: '竜爪＆噛みつき',     heavy: '顎門・噛み砕く',     special: '灼熱ブレス放射' },
    bacteria:  { light: '鞭毛触手ラッシュ',   heavy: '捕食触手ドリル',     special: '生命吸収ドレイン' },
    maou:      { light: '黒雷裂き',           heavy: '大金棒粉砕',         special: '獄炎衝撃波' },
    gensan:    { light: 'おたま＆熱湯浴びせ', heavy: '赤熱中華鍋スイング', special: '激辛ラー油＆大フランベ' },
    kraken:    { light: 'タコ触手ウィップ',   heavy: 'ドラム缶スピン強打', special: 'イカスミ煙幕ブレス' },
    drskull:   { light: '頭蓋骨ヘッドショット', heavy: '大腿骨ボーン強打', special: '肋骨ブーメラン挟撃' },
    totonoi:   { light: '熱波アウフグース旋風', heavy: '灼熱ロウリュ蒸気波', special: '極冷・水風呂ぶっかけ' },
    stretcher: { light: '車輪スピンひき逃げ', heavy: 'サイド柵ギロチン',   special: '拘束ベルト・強制搬送' },
    roentgen:  { light: '鉛フィルム盾バッシュ', heavy: '高電圧X線パルス砲', special: '全身透視レントゲン照射' },
    traffic:   { light: '止まれ標識突き',     heavy: 'ガードレール粉砕',   special: '赤信号・違反雷撃処刑' },
    slotjack:  { light: 'メダルマシンガン',   heavy: '巨大レバー強打抽選', special: '777フィーバー大放出' },
    phantom:   { light: '霊波パルス',         heavy: '真空・大波動刃',     special: '衝撃波動ブレイク' },
    chronos:   { light: '秒針レイピア突き',   heavy: '大振り子ギロチン',   special: '時止め・12時の鐘' },
    pulserobo: { light: 'スタンパドル連打',   heavy: '磁力吸引＆高圧電撃', special: '360J除細動ショック' },
    doppel:    { light: 'トランプ2連射',      heavy: 'パントマイム壁粉砕', special: '瞬間移動・影奇襲' },
    gigapump:  { light: 'バイセップス衝撃',   heavy: 'シェイカー＆剛腕',   special: '覇気ボディプレス' },
    vending:   { light: '空き缶マシンガン',   heavy: '氷結＆灼熱缶発射',   special: '800kg自販機プレス' },
    venus:     { light: '超重力・体当たり',   heavy: '酸性蒸気＆衝撃波',   special: '惑星落下＆時間差爆発' },
    abyss:     { light: '事象の地平線パルス', heavy: '空間歪曲・重力圧殺', special: 'ゼロ・グラビティ浮遊' },
    helios:    { light: 'コロナフレア放射',   heavy: '太陽風プラズマ衝撃', special: '超新星プロミネンス爆発' },
    musashi:   { light: '疾風・二刀連斬',     heavy: '紅蓮・居合抜刀波',   special: '秘剣・空間次元斬' },
    father:    { light: '魔神の黒爪引き裂き', heavy: '魔王獄炎なぎ払い',   special: '神魔融合・天地双裁き' },
    matron:    { light: '赤ペン査定ビシッ',   heavy: '総回診カルテ強打',   special: '師長の絶対指導喝破' }
};

const SAVED_CHAR_MOVE_LABELS = {};
ALL_CHAR_IDS.forEach(id => {
    if (CHAR_MOVE_BUTTON_LABELS[id]) {
        SAVED_CHAR_MOVE_LABELS[id] = {
            light:   CHAR_MOVE_BUTTON_LABELS[id].light,
            heavy:   CHAR_MOVE_BUTTON_LABELS[id].heavy,
            special: CHAR_MOVE_BUTTON_LABELS[id].special
        };
    }
});

function updateControllerMoveLabels(charId) {
    const labels = CHAR_MOVE_BUTTON_LABELS[charId] || CHAR_MOVE_BUTTON_LABELS.ryuji;
    const lblLight = document.getElementById('label-light');
    const lblHeavy = document.getElementById('label-heavy');
    const lblSpec = document.getElementById('special-cd-label');
    if (lblLight) lblLight.textContent = labels.light;
    if (lblHeavy) lblHeavy.textContent = labels.heavy;
    if (lblSpec) lblSpec.textContent = labels.special;
}

const CHALLENGE_LADDER = [
    'takeshi',   // S1: B-PAN
    'sayuri',    // S2: SAYURI
    'hanako',    // S3: HANAKO
    'keita',     // S4: ギャンブル兄やん
    'ume',       // S5: ウメ婆
    'tyrant',    // S6: タイラント
    'gallo',     // S7: Chickenleg
    'incho',     // S8: 成金院長
    'gensan',    // S9: 鉄鍋の源さん
    'baby',      // S10: ベイビーゾンビ
    'kraken',    // S11: ダスト・クラーケン
    'drskull',   // S12: Dr.スカル
    'totonoi',   // S13: トトノイ親方
    'stretcher', // S14: 零号室
    'bacteria',  // S15: バクテリア
    'roentgen',  // S16: Dr.レントゲン
    'traffic',   // S17: トラフィック
    'slotjack',  // S18: スロット・ジャック
    'pulserobo', // S19: パルス・ロボ
    'phantom',   // S20: ファントム
    'doppel',    // S21: ドッペル
    'gigapump',  // S22: ギガ・パンプ
    'dragon',    // S23: ドラゴン
    'chronos',   // S24: クロノス
    'vending',   // S25: 暴走自販機
    'locker404', // S26: 404番
    'maou'       // S27 (BOSS): 魔王ラセツ
];

const CHALLENGE_STAGE_SHORT_NAMES = {
    takeshi:   'B-PAN',
    sayuri:    'SAYURI',
    hanako:    'HANAKO',
    keita:     '兄やん',
    ume:       'ウメ婆',
    tyrant:    'タイラント',
    gallo:     'Chickenleg',
    incho:     '成金院長',
    gensan:    '源さん',
    baby:      'ベイビー',
    kraken:    'クラーケン',
    drskull:   'スカル',
    totonoi:   '親方',
    stretcher: '零号室',
    bacteria:  'バクテリア',
    roentgen:  'レントゲン',
    traffic:   '信号機',
    slotjack:  'スロット',
    pulserobo: 'パルスロボ',
    phantom:   'ファントム',
    doppel:    'ドッペル',
    gigapump:  'ギガパンプ',
    dragon:    'ドラゴン',
    chronos:   'クロノス',
    vending:   '自販機',
    locker404: '404番',
    maou:      '魔王'
};

const CHAR_UNLOCK_REQ_DIFF = {};
ALL_CHAR_IDS.forEach(id => {
    if (id !== 'maou' && id !== 'venus' && id !== 'abyss' && id !== 'helios' && !isPasscodeOnlyChar(id)) {
        CHAR_UNLOCK_REQ_DIFF[id] = 1;
    }
});

const CHALLENGE_STAGE_SCALING = [
    { hp: 1000, atkMult: 1.00, aiRate: 0.42, recLv: 1 },  // S1: B-PAN
    { hp: 1070, atkMult: 1.05, aiRate: 0.45, recLv: 2 },  // S2: SAYURI
    { hp: 1140, atkMult: 1.10, aiRate: 0.48, recLv: 3 },  // S3: HANAKO
    { hp: 1220, atkMult: 1.15, aiRate: 0.52, recLv: 4 },  // S4: ギャンブル兄やん
    { hp: 1300, atkMult: 1.20, aiRate: 0.55, recLv: 5 },  // S5: ウメ婆
    { hp: 1380, atkMult: 1.25, aiRate: 0.58, recLv: 6 },  // S6: タイラント
    { hp: 1470, atkMult: 1.30, aiRate: 0.61, recLv: 7 },  // S7: Chickenleg
    { hp: 1560, atkMult: 1.35, aiRate: 0.64, recLv: 8 },  // S8: 成金院長
    { hp: 1620, atkMult: 1.38, aiRate: 0.66, recLv: 9 },  // S9: 鉄鍋の源さん
    { hp: 1680, atkMult: 1.41, aiRate: 0.68, recLv: 10 }, // S10: ベイビーゾンビ
    { hp: 1740, atkMult: 1.44, aiRate: 0.69, recLv: 10 }, // S11: ダスト・クラーケン
    { hp: 1790, atkMult: 1.47, aiRate: 0.70, recLv: 11 }, // S12: Dr.スカル
    { hp: 1850, atkMult: 1.50, aiRate: 0.71, recLv: 12 }, // S13: トトノイ親方
    { hp: 1900, atkMult: 1.52, aiRate: 0.72, recLv: 12 }, // S14: 零号室
    { hp: 1860, atkMult: 1.25, aiRate: 0.73, recLv: 13 }, // S15: バクテリア
    { hp: 1960, atkMult: 1.55, aiRate: 0.74, recLv: 14 }, // S16: Dr.レントゲン
    { hp: 2020, atkMult: 1.58, aiRate: 0.75, recLv: 14 }, // S17: トラフィック
    { hp: 2080, atkMult: 1.60, aiRate: 0.76, recLv: 15 }, // S18: スロット・ジャック
    { hp: 2000, atkMult: 1.58, aiRate: 0.76, recLv: 16 }, // S19: パルス・ロボ
    { hp: 2140, atkMult: 1.62, aiRate: 0.77, recLv: 16 }, // S20: ファントム
    { hp: 2200, atkMult: 1.65, aiRate: 0.78, recLv: 17 }, // S21: ドッペル
    { hp: 2260, atkMult: 1.68, aiRate: 0.79, recLv: 18 }, // S22: ギガ・パンプ
    { hp: 2320, atkMult: 1.71, aiRate: 0.80, recLv: 18 }, // S23: ドラゴン
    { hp: 2380, atkMult: 1.74, aiRate: 0.81, recLv: 19 }, // S24: クロノス
    { hp: 2450, atkMult: 1.78, aiRate: 0.82, recLv: 20 }, // S25: 暴走自販機
    { hp: 2520, atkMult: 1.82, aiRate: 0.83, recLv: 20 }, // S26: 404番
    { hp: 2650, atkMult: 1.86, aiRate: 0.85, recLv: 20 }  // S27: 魔王ラセツ
];

const VS_CUSTOM_14_HP = {
    gensan: 1260, kraken: 1300, drskull: 1180, totonoi: 1320, stretcher: 1320,
    roentgen: 1280, traffic: 1360, slotjack: 1340, phantom: 1220, chronos: 1280,
    pulserobo: 1180, vending: 1420, doppel: 1240, gigapump: 1460
};

const VS_CUSTOM_14_ATK = {
    gensan: 1.18, kraken: 1.18, drskull: 1.16, totonoi: 1.20, stretcher: 1.20,
    roentgen: 1.19, traffic: 1.21, slotjack: 1.22, phantom: 1.20, chronos: 1.22,
    pulserobo: 1.18, vending: 1.25, doppel: 1.15, gigapump: 1.26
};

const VS_SECRET_3_BASE = {
    musashi: { maxHp: 1550, atkMult: 1.32, mtrMult: 1.15, recLv: 10 },
    father:  { maxHp: 1600, atkMult: 1.35, mtrMult: 1.15, recLv: 10 },
    matron:  { maxHp: 1500, atkMult: 1.20, mtrMult: 1.15, recLv: 10 }
};

function getCharUpgradeSteps(id) {
    if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id)) {
        return BABCharRegistry.getUpgradeSteps(id);
    }
    if (id === 'helios') return { atkStep: 14, hpStep: 260, mtrStep: 10 };
    if (id === 'abyss')  return { atkStep: 13, hpStep: 240, mtrStep: 10 };
    if (id === 'venus')  return { atkStep: 12, hpStep: 220, mtrStep: 9 };
    if (Object.prototype.hasOwnProperty.call(VS_SECRET_3_BASE, id)) return { atkStep: 9, hpStep: 110, mtrStep: 9 };
    if (id === 'maou')   return { atkStep: 9, hpStep: 125, mtrStep: 9 };
    if (id === 'aiki')   return { atkStep: 7, hpStep: 70, mtrStep: 8 };
    if (CUSTOM_FOURTEEN_IDS.includes(id)) return { atkStep: 7, hpStep: 75, mtrStep: 8 };
    return { atkStep: 6, hpStep: 65, mtrStep: 8 };
}

// 練習モード専用の固定敵「にこにこ人形」（ALL_CHAR_IDS / 通常の敵リストには含めない）
const SMILE_DUMMY_ID = 'smiledummy';
const SMILE_DUMMY_NAME = 'にこにこ人形';

function isAikiShurabaMentalUnlocked() {
    return !!(typeof BABScenario !== 'undefined' &&
        typeof BABScenario.isScenarioCompleted === 'function' &&
        BABScenario.isScenarioCompleted('aiki_gaiden'));
}

function isAikiShurabaMentalActive(fighterOrIsP1) {
    if (!isAikiShurabaMentalUnlocked()) return false;
    if (typeof aikiShurabaMentalEnabled !== 'undefined' && !aikiShurabaMentalEnabled) return false;
    const isP1 = (typeof fighterOrIsP1 === 'object' && fighterOrIsP1 !== null)
        ? (fighterOrIsP1.id === 'aiki' && !!fighterOrIsP1.isP1)
        : !!fighterOrIsP1;
    if (!isP1) return false;
    const onlineActive = typeof isOnlineActive === 'function' && isOnlineActive();
    if (onlineActive) {
        return !!(typeof onlineUseUpgrades !== 'undefined' && onlineUseUpgrades);
    }
    const mode = typeof gameMode !== 'undefined' ? gameMode : 'vs';
    // フリー対戦は公平ルール（強化なし）を維持、チャレンジ・サバイバル・シナリオ・練習で有効
    if (mode === 'vs') return false;
    return true;
}

function getCharDisplayLevel(charId, includeSpecialBonus = true) {
    const up = (typeof charUpgrades !== 'undefined' && charUpgrades && charUpgrades[charId])
        ? charUpgrades[charId]
        : { atk: 1, hp: 1, mtr: 1 };
    const maxStat = Math.max(2, Number(typeof MAX_UPG_LV !== 'undefined' ? MAX_UPG_LV : 20));
    const atk = Math.max(1, Math.min(maxStat, Number(up.atk) || 1));
    const hp  = Math.max(1, Math.min(maxStat, Number(up.hp)  || 1));
    const mtr = Math.max(1, Math.min(maxStat, Number(up.mtr) || 1));
    const gained = (atk - 1) + (hp - 1) + (mtr - 1);
    const maxGained = 3 * (maxStat - 1);
    const baseLv = gained >= maxGained ? 100 : (1 + Math.floor((gained / maxGained) * 99));
    let bonus = 0;
    if (includeSpecialBonus && charId === 'aiki' && isAikiShurabaMentalUnlocked() &&
        (typeof aikiShurabaMentalEnabled === 'undefined' || !!aikiShurabaMentalEnabled)) {
        bonus = 20;
    }
    return baseLv + bonus;
}

function computeFighterCombatStats(id, isP1) {
    if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id)) {
        return BABCharRegistry.computeCombatStats(id, isP1);
    }
    const onlineActive = typeof isOnlineActive === 'function' && isOnlineActive();
    const useOnlineUpgrades = onlineActive && gameMode === 'vs' && typeof onlineUseUpgrades !== 'undefined' && onlineUseUpgrades;

    if (id === SMILE_DUMMY_ID) {
        return { maxHp: 1000, atkMult: 0.35, mtrMult: 1.0, recLv: 1 };
    }

    if ((gameMode === 'vs' || gameMode === 'training') && !useOnlineUpgrades) {
        if (Object.prototype.hasOwnProperty.call(VS_SECRET_3_BASE, id)) return Object.assign({}, VS_SECRET_3_BASE[id]);
        if (id === 'helios') return { maxHp: 3600, atkMult: 2.10, mtrMult: 1.0, recLv: 10 };
        if (id === 'abyss')  return { maxHp: 3300, atkMult: 1.98, mtrMult: 1.0, recLv: 10 };
        if (id === 'venus')  return { maxHp: 3000, atkMult: 1.88, mtrMult: 1.0, recLv: 10 };
        if (id === 'aiki') {
            const shurabaMtr = isAikiShurabaMentalActive(isP1) ? Number((1.08 * 1.15).toFixed(2)) : 1.08;
            return { maxHp: 1080, atkMult: 1.05, mtrMult: shurabaMtr, recLv: 1 };
        }
        if (CUSTOM_FOURTEEN_IDS.includes(id)) {
            return { maxHp: VS_CUSTOM_14_HP[id], atkMult: VS_CUSTOM_14_ATK[id], mtrMult: 1.0, recLv: 1 };
        }
        return {
            maxHp: id === 'maou' ? 1500 : (id === 'dragon' ? 1380 : (id === 'baby' ? 1250 : (id === 'bacteria' ? 1150 : 1000))),
            atkMult: id === 'maou' ? 1.25 : (id === 'dragon' ? 1.22 : (id === 'baby' ? 1.18 : (id === 'bacteria' ? 0.85 : 1.0))),
            mtrMult: 1.0,
            recLv: 1
        };
    }

    if (isP1 || useOnlineUpgrades) {
        let upg = charUpgrades[id] || { atk: 1, hp: 1, mtr: 1 };
        if (useOnlineUpgrades) {
            const isMyFighter = (onlineRole === 'host' && isP1) || (onlineRole === 'guest' && !isP1);
            if (!isMyFighter && typeof sanitizeUpgrades === 'function' && typeof remotePeerUpgrades !== 'undefined') {
                upg = sanitizeUpgrades(remotePeerUpgrades);
            }
        }

        if (Object.prototype.hasOwnProperty.call(VS_SECRET_3_BASE, id)) {
            const baseUpgHp  = id === 'father' ? 2300 : (id === 'musashi' ? 2200 : 2000);
            const baseUpgAtk = id === 'father' ? 1.68 : (id === 'musashi' ? 1.65 : 1.45);
            return {
                maxHp: baseUpgHp + (upg.hp - 1) * 110,
                atkMult: Number((baseUpgAtk + (upg.atk - 1) * 0.09).toFixed(2)),
                mtrMult: Number((1.25 + (upg.mtr - 1) * 0.09).toFixed(2)),
                recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
            };
        }
        if (id === 'helios') {
            return {
                maxHp: 8200 + (upg.hp - 1) * 260,
                atkMult: Number((4.25 + (upg.atk - 1) * 0.14).toFixed(2)),
                mtrMult: Number((1.60 + (upg.mtr - 1) * 0.10).toFixed(2)),
                recLv: MAX_UPG_LV
            };
        }
        if (id === 'abyss') {
            return {
                maxHp: 7200 + (upg.hp - 1) * 240,
                atkMult: Number((3.85 + (upg.atk - 1) * 0.13).toFixed(2)),
                mtrMult: Number((1.50 + (upg.mtr - 1) * 0.10).toFixed(2)),
                recLv: MAX_UPG_LV
            };
        }
        if (id === 'venus') {
            return {
                maxHp: 6340 + (upg.hp - 1) * 220,
                atkMult: Number((3.47 + (upg.atk - 1) * 0.12).toFixed(2)),
                mtrMult: Number((1.40 + (upg.mtr - 1) * 0.09).toFixed(2)),
                recLv: MAX_UPG_LV
            };
        }
        if (id === 'aiki') {
            const baseMtr = 1.08 + (upg.mtr - 1) * 0.08;
            const shurabaMult = isAikiShurabaMentalActive(isP1) ? 1.15 : 1.0;
            return {
                maxHp: 1080 + (upg.hp - 1) * 70,
                atkMult: Number((1.05 + (upg.atk - 1) * 0.07).toFixed(2)),
                mtrMult: Number((baseMtr * shurabaMult).toFixed(2)),
                recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
            };
        }
        if (CUSTOM_FOURTEEN_IDS.includes(id)) {
            return {
                maxHp: VS_CUSTOM_14_HP[id] + (upg.hp - 1) * 75,
                atkMult: Number((VS_CUSTOM_14_ATK[id] + (upg.atk - 1) * 0.07).toFixed(2)),
                mtrMult: Number((1.15 + (upg.mtr - 1) * 0.08).toFixed(2)),
                recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
            };
        }
        if (id === 'maou') {
            return {
                maxHp: 3170 + (upg.hp - 1) * 110,
                atkMult: 2.31 + (upg.atk - 1) * 0.08,
                mtrMult: 1.35 + (upg.mtr - 1) * 0.08,
                recLv: 10
            };
        }
        if (id === 'dragon') {
            return {
                maxHp: 1480 + (upg.hp - 1) * 82,
                atkMult: 1.38 + (upg.atk - 1) * 0.07,
                mtrMult: 1.18 + (upg.mtr - 1) * 0.08,
                recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
            };
        }
        if (id === 'baby') {
            return {
                maxHp: 1320 + (upg.hp - 1) * 75,
                atkMult: 1.28 + (upg.atk - 1) * 0.07,
                mtrMult: 1.15 + (upg.mtr - 1) * 0.08,
                recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
            };
        }
        if (id === 'bacteria') {
            return {
                maxHp: 1220 + (upg.hp - 1) * 72,
                atkMult: 0.86 + (upg.atk - 1) * 0.05,
                mtrMult: 1.18 + (upg.mtr - 1) * 0.08,
                recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
            };
        }
        return {
            maxHp: 1000 + (upg.hp - 1) * 65,
            atkMult: 1.0 + (upg.atk - 1) * 0.06,
            mtrMult: 1.0 + (upg.mtr - 1) * 0.08,
            recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
        };
    }

    if (gameMode === 'challenge') {
        const effectiveIdx = (typeof intrusionState !== 'undefined' && intrusionState.active && typeof intrusionState.stageIdx === 'number')
            ? intrusionState.stageIdx
            : challengeStageIndex;
        const st = CHALLENGE_STAGE_SCALING[Math.min(effectiveIdx, CHALLENGE_STAGE_SCALING.length - 1)];
        return {
            maxHp: st.hp,
            atkMult: st.atkMult,
            mtrMult: 1.0 + effectiveIdx * 0.04,
            recLv: st.recLv
        };
    }

    // Survival Mode progressive scaling
    const streak = survivalStreak;
    if (id === 'maou')   return { maxHp: 3800, atkMult: 2.35, mtrMult: 1.40, recLv: 15 };
    if (id === 'venus')  return { maxHp: 5200, atkMult: 2.85, mtrMult: 1.55, recLv: 18 };
    if (id === 'abyss')  return { maxHp: 6800, atkMult: 3.35, mtrMult: 1.70, recLv: 20 };
    if (id === 'helios') return { maxHp: 8500, atkMult: 3.80, mtrMult: 1.85, recLv: 20 };
    const baseHp = id === 'dragon' ? 1250 : (id === 'baby' ? 1150 : (id === 'bacteria' ? 1120 : (id === 'aiki' ? 1080 : 1000)));
    const baseAtk = id === 'bacteria' ? 0.82 : (id === 'aiki' ? 1.02 : 0.95);
    return {
        maxHp: Math.round(baseHp + streak * 65),
        atkMult: Number((baseAtk + streak * 0.045).toFixed(2)),
        mtrMult: Number((1.0 + streak * 0.025).toFixed(2)),
        recLv: Math.min(MAX_UPG_LV, 1 + Math.floor(streak * 0.45))
    };
}

function getAikiEyeSwellLevel(fighter) {
    if (!fighter) return 0;
    const maxHp = Math.max(1, Number(fighter.maxHp) || 1000);
    const hp = Math.max(0, Math.min(maxHp, Number(fighter.hp !== undefined ? fighter.hp : maxHp)));
    const pct = (hp / maxHp) * 100;
    if (fighter.id === 'aiki' && isAikiShurabaMentalActive(fighter)) {
        if (pct >= 70) return 1; // 修羅場メンタル: 開始時からLv.1スタート！
        if (pct >= 50) return 2; // Lv.2: HP 50~69%
        if (pct >= 30) return 3; // Lv.3: HP 30~49%
        return 4;                // Lv.4: HP 0~29% (出目金MAX早期到達!)
    }
    if (pct >= 80) return 0; // Lv.0: HP 80~100%
    if (pct >= 60) return 1; // Lv.1: HP 60~79%
    if (pct >= 40) return 2; // Lv.2: HP 40~59%
    if (pct >= 20) return 3; // Lv.3: HP 20~39%
    return 4;                // Lv.4: HP 0~19% (出目金MAX)
}

const AIKI_LASER_SPECS = [
    { level: 0, startup: 14, beamSpeed: 42,  dmgMult: 1.00, coreR: 7,  glowR: 16,  shake: 8,  flash: 6 },
    { level: 1, startup: 11, beamSpeed: 60,  dmgMult: 1.22, coreR: 14, glowR: 28,  shake: 11, flash: 8 },
    { level: 2, startup: 8,  beamSpeed: 90,  dmgMult: 1.45, coreR: 26, glowR: 50,  shake: 15, flash: 10 },
    { level: 3, startup: 5,  beamSpeed: 145, dmgMult: 1.70, coreR: 46, glowR: 84,  shake: 20, flash: 14 },
    { level: 4, startup: 3,  beamSpeed: 260, dmgMult: 1.95, coreR: 84, glowR: 148, shake: 28, flash: 18 }
];

function getAikiSuperLaserSpec(level) {
    const idx = Math.max(0, Math.min(4, Math.floor(Number(level) || 0)));
    return AIKI_LASER_SPECS[idx];
}

const CUSTOM_MOVE_DATA = {
    aiki: {
        light:   { name: 'スタイリッシュ・ジャブ', startup: 4, activeEnd: 9, totalFrames: 15, damage: 52, range: 156, lungeSpeed: 5.8, hitstun: 16, pushback: 8, meterGain: 12 },
        heavy:   { name: '煮込みハンバーグ鍋投げ', startup: 7, activeEnd: 15, totalFrames: 25, damage: 116, range: 235, lungeSpeed: 1.4, hitstun: 22, pushback: 16, meterGain: 20, isStewPotThrow: true },
        special: { name: '電話召喚・サウナ店の店長', startup: 11, activeEnd: 22, totalFrames: 34, damage: 144, range: 260, lungeSpeed: 1.2, hitstun: 26, pushback: 20, meterGain: 26, isGuardBreak: true, isSaunaSummon: true },
        super:   { name: '出目金・眼球ビーム', startup: 3, activeEnd: 38, totalFrames: 46, damage: 295, range: 860, lungeSpeed: 0, hitstun: 38, pushback: 26, meterGain: 0, isSuper: true, isEyeBeam: true }
    },
    gensan: {
        light:   { name: 'おたま連打＆熱々スープ浴びせ', startup: 4, activeEnd: 10, totalFrames: 16, damage: 55, range: 175, lungeSpeed: 5.8, hitstun: 16, pushback: 10, meterGain: 12 },
        heavy:   { name: '灼熱・大中華鍋フルスイング', startup: 7, activeEnd: 16, totalFrames: 24, damage: 122, range: 210, lungeSpeed: 7.2, hitstun: 22, pushback: 17, meterGain: 19, isFlameWok: true },
        special: { name: '激辛ラー油撒き＆大火柱フランベ', startup: 11, activeEnd: 22, totalFrames: 34, damage: 140, range: 235, lungeSpeed: 6.8, hitstun: 26, pushback: 18, meterGain: 25, isGuardBreak: true, isFlameWok: true },
        super:   { name: '地獄の替え玉・屋台ごと大噴火', startup: 5, activeEnd: 30, totalFrames: 42, damage: 310, range: 270, lungeSpeed: 9.8, hitstun: 36, pushback: 24, meterGain: 0, isSuper: true, isFlameWok: true }
    },
    kraken: {
        light:   { name: '吸盤タコ触手ウィップ', startup: 4, activeEnd: 11, totalFrames: 16, damage: 54, range: 205, lungeSpeed: 4.8, hitstun: 16, pushback: 11, meterGain: 12 },
        heavy:   { name: 'ドラム缶スピン大強打', startup: 7, activeEnd: 16, totalFrames: 24, damage: 120, range: 215, lungeSpeed: 7.4, hitstun: 22, pushback: 18, meterGain: 19 },
        special: { name: 'イカスミ粘液ブラインド噴射', startup: 11, activeEnd: 22, totalFrames: 34, damage: 136, range: 245, lungeSpeed: 6.0, hitstun: 26, pushback: 17, meterGain: 25, isGuardBreak: true, isKrakenInk: true },
        super:   { name: '深海クラーケン・6本触手大暴れ', startup: 5, activeEnd: 30, totalFrames: 42, damage: 308, range: 275, lungeSpeed: 9.5, hitstun: 36, pushback: 25, meterGain: 0, isSuper: true, isKrakenInk: true }
    },
    drskull: {
        light:   { name: '頭蓋骨ヘッドショット投げ', startup: 4, activeEnd: 11, totalFrames: 16, damage: 54, range: 210, lungeSpeed: 4.2, hitstun: 16, pushback: 10, meterGain: 12 },
        heavy:   { name: '大腿骨ボーンクラブ強打', startup: 7, activeEnd: 16, totalFrames: 24, damage: 118, range: 205, lungeSpeed: 7.0, hitstun: 21, pushback: 16, meterGain: 19 },
        special: { name: '肋骨ブーメラン挟み撃ち', startup: 11, activeEnd: 23, totalFrames: 34, damage: 138, range: 245, lungeSpeed: 6.0, hitstun: 25, pushback: 16, meterGain: 25, isGuardBreak: true },
        super:   { name: '解剖学・ボーンストーム大竜巻', startup: 5, activeEnd: 30, totalFrames: 42, damage: 305, range: 275, lungeSpeed: 9.5, hitstun: 36, pushback: 24, meterGain: 0, isSuper: true }
    },
    totonoi: {
        light:   { name: '熱波アウフグース旋風', startup: 4, activeEnd: 10, totalFrames: 16, damage: 55, range: 190, lungeSpeed: 6.0, hitstun: 16, pushback: 10, meterGain: 12, isSaunaHeat: true },
        heavy:   { name: '灼熱ロウリュ蒸気波', startup: 7, activeEnd: 16, totalFrames: 24, damage: 122, range: 220, lungeSpeed: 7.2, hitstun: 22, pushback: 17, meterGain: 19, isSaunaHeat: true },
        special: { name: '極冷・水風呂バケツぶっかけ', startup: 11, activeEnd: 22, totalFrames: 34, damage: 140, range: 240, lungeSpeed: 6.8, hitstun: 26, pushback: 18, meterGain: 25, isGuardBreak: true, isColdBath: true },
        super:   { name: 'サウナトランス・整い大昇天乱舞', startup: 5, activeEnd: 30, totalFrames: 42, damage: 312, range: 270, lungeSpeed: 10.0, hitstun: 36, pushback: 25, meterGain: 0, isSuper: true, isColdBath: true }
    },
    stretcher: {
        light:   { name: 'キャスター車輪スピンひき逃げ', startup: 4, activeEnd: 10, totalFrames: 16, damage: 55, range: 185, lungeSpeed: 7.8, hitstun: 16, pushback: 11, meterGain: 12 },
        heavy:   { name: 'ステンレス柵ギロチン開閉', startup: 7, activeEnd: 16, totalFrames: 24, damage: 120, range: 215, lungeSpeed: 8.6, hitstun: 22, pushback: 18, meterGain: 19, isWallTransport: true },
        special: { name: '拘束ベルト射出・画面端強制搬送', startup: 11, activeEnd: 22, totalFrames: 34, damage: 136, range: 250, lungeSpeed: 10.5, hitstun: 26, pushback: 22, meterGain: 25, isGuardBreak: true, isWallTransport: true },
        super:   { name: 'コード・エマージェンシー往復暴走', startup: 5, activeEnd: 30, totalFrames: 42, damage: 310, range: 280, lungeSpeed: 12.0, hitstun: 36, pushback: 26, meterGain: 0, isSuper: true, isWallTransport: true }
    },
    roentgen: {
        light:   { name: 'シャウカステン盾バッシュ', startup: 4, activeEnd: 10, totalFrames: 16, damage: 54, range: 180, lungeSpeed: 5.5, hitstun: 16, pushback: 10, meterGain: 12 },
        heavy:   { name: '高電圧X線管球パルス砲', startup: 7, activeEnd: 16, totalFrames: 24, damage: 118, range: 235, lungeSpeed: 5.2, hitstun: 22, pushback: 16, meterGain: 19, isXrayFlash: true },
        special: { name: '全身透視レントゲンフラッシュ照射', startup: 11, activeEnd: 22, totalFrames: 34, damage: 138, range: 255, lungeSpeed: 5.8, hitstun: 26, pushback: 18, meterGain: 25, isGuardBreak: true, isXrayFlash: true },
        super:   { name: 'メガシーベルト・フルスキャン大照射', startup: 5, activeEnd: 30, totalFrames: 42, damage: 308, range: 285, lungeSpeed: 8.5, hitstun: 36, pushback: 24, meterGain: 0, isSuper: true, isXrayFlash: true }
    },
    traffic: {
        light:   { name: '止まれ標識スピア突き', startup: 4, activeEnd: 10, totalFrames: 16, damage: 56, range: 200, lungeSpeed: 5.6, hitstun: 16, pushback: 11, meterGain: 12 },
        heavy:   { name: 'ガードレール大盾クラッシュ', startup: 7, activeEnd: 16, totalFrames: 24, damage: 122, range: 215, lungeSpeed: 7.2, hitstun: 22, pushback: 18, meterGain: 19 },
        special: { name: '強制赤信号・違反取締り雷撃', startup: 11, activeEnd: 22, totalFrames: 34, damage: 142, range: 245, lungeSpeed: 6.4, hitstun: 26, pushback: 19, meterGain: 25, isGuardBreak: true, isTrafficShock: true },
        super:   { name: 'スクランブル交差点・全信号大暴走', startup: 5, activeEnd: 30, totalFrames: 42, damage: 312, range: 275, lungeSpeed: 9.2, hitstun: 36, pushback: 25, meterGain: 0, isSuper: true, isTrafficShock: true }
    },
    slotjack: {
        light:   { name: 'メダルマシンガン射出', startup: 4, activeEnd: 11, totalFrames: 16, damage: 55, range: 205, lungeSpeed: 5.0, hitstun: 16, pushback: 11, meterGain: 12 },
        heavy:   { name: '巨大スロットレバー強打抽選', startup: 7, activeEnd: 16, totalFrames: 24, damage: 122, range: 220, lungeSpeed: 7.0, hitstun: 22, pushback: 17, meterGain: 19 },
        special: { name: 'ジャックポット777大放出', startup: 11, activeEnd: 22, totalFrames: 34, damage: 142, range: 240, lungeSpeed: 7.5, hitstun: 26, pushback: 19, meterGain: 25, isGuardBreak: true },
        super:   { name: 'カジノロワイヤル・ミリオンコイン嵐', startup: 5, activeEnd: 30, totalFrames: 42, damage: 315, range: 275, lungeSpeed: 9.5, hitstun: 36, pushback: 25, meterGain: 0, isSuper: true }
    },
    phantom: {
        light:   { name: '不可視・霊波パルス', startup: 4, activeEnd: 11, totalFrames: 16, damage: 55, range: 195, lungeSpeed: 5.5, hitstun: 16, pushback: 10, meterGain: 12 },
        heavy:   { name: '真空・大波動刃', startup: 7, activeEnd: 16, totalFrames: 24, damage: 118, range: 230, lungeSpeed: 6.8, hitstun: 21, pushback: 17, meterGain: 19 },
        special: { name: 'ファントム・ショックウェーブ', startup: 12, activeEnd: 23, totalFrames: 34, damage: 138, range: 245, lungeSpeed: 6.2, hitstun: 25, pushback: 19, meterGain: 25, isGuardBreak: true },
        super:   { name: 'インビジブル・ディメンション', startup: 5, activeEnd: 30, totalFrames: 42, damage: 305, range: 275, lungeSpeed: 9.5, hitstun: 36, pushback: 24, meterGain: 0, isSuper: true }
    },
    chronos: {
        light:   { name: '秒針・高速フェンシング突き', startup: 4, activeEnd: 10, totalFrames: 16, damage: 56, range: 195, lungeSpeed: 5.0, hitstun: 16, pushback: 10, meterGain: 12 },
        heavy:   { name: '黄金ギロチン振り子・大スイング', startup: 7, activeEnd: 16, totalFrames: 25, damage: 124, range: 225, lungeSpeed: 6.2, hitstun: 22, pushback: 18, meterGain: 19 },
        special: { name: '12時の鐘・タイムフリーズ', startup: 12, activeEnd: 23, totalFrames: 34, damage: 135, range: 250, lungeSpeed: 5.5, hitstun: 26, pushback: 14, meterGain: 25, isGuardBreak: true, isTimeStop: true },
        super:   { name: 'クロノス・ゼロ時空歯車嵐', startup: 5, activeEnd: 30, totalFrames: 42, damage: 305, range: 280, lungeSpeed: 8.5, hitstun: 38, pushback: 22, meterGain: 0, isSuper: true, isTimeStop: true }
    },
    pulserobo: {
        light:   { name: 'スタンパドル・電撃連打', startup: 4, activeEnd: 10, totalFrames: 15, damage: 54, range: 175, lungeSpeed: 6.2, hitstun: 16, pushback: 9, meterGain: 12 },
        heavy:   { name: '超磁力マグネット吸引＆高圧アッパー', startup: 7, activeEnd: 16, totalFrames: 24, damage: 120, range: 220, lungeSpeed: 7.2, hitstun: 22, pushback: 16, meterGain: 19, isMagnetPull: true },
        special: { name: '360ジュール・フルパワー除細動ショック', startup: 11, activeEnd: 22, totalFrames: 34, damage: 142, range: 235, lungeSpeed: 7.5, hitstun: 26, pushback: 20, meterGain: 25, isGuardBreak: true, isMagnetPull: true },
        super:   { name: 'コードブルー・ハイボルテージ大放電', startup: 5, activeEnd: 30, totalFrames: 42, damage: 305, range: 270, lungeSpeed: 9.0, hitstun: 36, pushback: 24, meterGain: 0, isSuper: true, isMagnetPull: true }
    },
    vending: {
        light:   { name: '空き缶マシンガン連射', startup: 4, activeEnd: 11, totalFrames: 16, damage: 56, range: 205, lungeSpeed: 4.5, hitstun: 16, pushback: 11, meterGain: 12 },
        heavy:   { name: 'つめた〜い氷結缶＆あったか〜い灼熱缶', startup: 7, activeEnd: 17, totalFrames: 25, damage: 122, range: 235, lungeSpeed: 5.8, hitstun: 22, pushback: 17, meterGain: 19, isThermalCan: true },
        special: { name: '重量800kg・自販機丸ごとのしかかりプレス', startup: 12, activeEnd: 23, totalFrames: 35, damage: 148, range: 230, lungeSpeed: 9.2, hitstun: 26, pushback: 22, meterGain: 25, isGuardBreak: true, isThermalCan: true },
        super:   { name: '当たり777・超お釣り＆爆裂缶大噴火', startup: 5, activeEnd: 30, totalFrames: 42, damage: 315, range: 275, lungeSpeed: 9.5, hitstun: 36, pushback: 25, meterGain: 0, isSuper: true, isThermalCan: true }
    },
    doppel: {
        light:   { name: 'カミソリトランプ・シャドウ2連射', startup: 4, activeEnd: 10, totalFrames: 16, damage: 48, range: 200, lungeSpeed: 6.0, hitstun: 16, pushback: 8, meterGain: 12 },
        heavy:   { name: 'パントマイム・見えない壁クラッシュ', startup: 7, activeEnd: 16, totalFrames: 24, damage: 102, range: 215, lungeSpeed: 7.4, hitstun: 22, pushback: 14, meterGain: 19 },
        special: { name: '背後ワープ・シャドウ奇襲斬り', startup: 10, activeEnd: 22, totalFrames: 33, damage: 122, range: 235, lungeSpeed: 9.5, hitstun: 26, pushback: 16, meterGain: 25, isGuardBreak: true, isTeleport: true },
        super:   { name: 'ミラーハウス・百人分身総攻撃', startup: 5, activeEnd: 30, totalFrames: 42, damage: 305, range: 270, lungeSpeed: 10.5, hitstun: 36, pushback: 24, meterGain: 0, isSuper: true }
    },
    gigapump: {
        light:   { name: 'マッスル・ダブルバイセップス衝撃波', startup: 4, activeEnd: 11, totalFrames: 16, damage: 60, range: 185, lungeSpeed: 6.4, hitstun: 16, pushback: 12, meterGain: 12 },
        heavy:   { name: 'プロテインシェイカー＆剛腕ラリアット', startup: 7, activeEnd: 16, totalFrames: 24, damage: 128, range: 215, lungeSpeed: 8.5, hitstun: 22, pushback: 20, meterGain: 19 },
        special: { name: 'ポージング覇気・ガード粉砕ボディプレス', startup: 12, activeEnd: 23, totalFrames: 34, damage: 150, range: 230, lungeSpeed: 8.8, hitstun: 26, pushback: 22, meterGain: 25, isGuardBreak: true },
        super:   { name: 'フルパンプ・1000kgダンベル大噴火', startup: 5, activeEnd: 30, totalFrames: 42, damage: 320, range: 265, lungeSpeed: 10.2, hitstun: 36, pushback: 26, meterGain: 0, isSuper: true }
    },
    venus: {
        light:   { name: '超重力・金星体当たり', startup: 4, activeEnd: 11, totalFrames: 17, damage: 62, range: 210, lungeSpeed: 8.2, hitstun: 16, pushback: 12, meterGain: 12 },
        heavy:   { name: '濃硫酸の蒸気＆大気衝撃波', startup: 7, activeEnd: 17, totalFrames: 25, damage: 130, range: 260, lungeSpeed: 5.5, hitstun: 22, pushback: 20, meterGain: 20 },
        special: { name: '惑星ぶつけ＆時間差大爆発', startup: 11, activeEnd: 22, totalFrames: 34, damage: 145, range: 285, lungeSpeed: 4.5, hitstun: 26, pushback: 18, meterGain: 25, isGuardBreak: true, isVenusPlanetDrop: true },
        super:   { name: '金星降臨・超惑星激突＆時間差大爆発', startup: 5, activeEnd: 30, totalFrames: 42, damage: 310, range: 310, lungeSpeed: 6.5, hitstun: 36, pushback: 26, meterGain: 0, isSuper: true, isVenusPlanetDrop: true }
    },
    abyss: {
        light:   { name: '事象の地平線・重力波パルス', startup: 4, activeEnd: 11, totalFrames: 16, damage: 66, range: 225, lungeSpeed: 7.5, hitstun: 17, pushback: 6, meterGain: 13 },
        heavy:   { name: '空間歪曲・ブラックホール圧殺', startup: 7, activeEnd: 17, totalFrames: 25, damage: 138, range: 270, lungeSpeed: 6.2, hitstun: 23, pushback: 8, meterGain: 20 },
        special: { name: 'ゼロ・グラビティ無重力浮遊', startup: 11, activeEnd: 22, totalFrames: 34, damage: 155, range: 295, lungeSpeed: 5.5, hitstun: 28, pushback: 12, meterGain: 26, isGuardBreak: true, isZeroGravity: true },
        super:   { name: 'シンギュラリティ・超新星大崩壊', startup: 5, activeEnd: 30, totalFrames: 42, damage: 330, range: 320, lungeSpeed: 8.0, hitstun: 38, pushback: 24, meterGain: 0, isSuper: true, isZeroGravity: true }
    },
    helios: {
        light:   { name: 'コロナフレア放射', startup: 4, activeEnd: 11, totalFrames: 16, damage: 70, range: 235, lungeSpeed: 8.0, hitstun: 18, pushback: 16, meterGain: 14, isSolarFlare: true },
        heavy:   { name: '太陽風プラズマ衝撃波', startup: 7, activeEnd: 17, totalFrames: 25, damage: 146, range: 280, lungeSpeed: 7.0, hitstun: 24, pushback: 24, meterGain: 21, isSolarFlare: true },
        special: { name: 'スーパーノヴァ・プロミネンス大爆発', startup: 11, activeEnd: 22, totalFrames: 34, damage: 165, range: 305, lungeSpeed: 6.5, hitstun: 28, pushback: 26, meterGain: 26, isGuardBreak: true, isSolarFlare: true },
        super:   { name: '恒星崩壊・アルティメット・ヘリオスフレア', startup: 5, activeEnd: 30, totalFrames: 42, damage: 350, range: 335, lungeSpeed: 9.0, hitstun: 40, pushback: 30, meterGain: 0, isSuper: true, isSolarFlare: true }
    },
    musashi: {
        light:   { name: '疾風・二刀連斬', startup: 3, activeEnd: 10, totalFrames: 15, damage: 64, range: 215, lungeSpeed: 8.5, hitstun: 17, pushback: 10, meterGain: 14, isMusashiSlash: true },
        heavy:   { name: '紅蓮・居合抜刀波', startup: 6, activeEnd: 16, totalFrames: 23, damage: 138, range: 265, lungeSpeed: 10.5, hitstun: 23, pushback: 16, meterGain: 21, isMusashiSlash: true, isMusashiBleed: true },
        special: { name: '秘剣・空間次元斬', startup: 9, activeEnd: 21, totalFrames: 31, damage: 160, range: 295, lungeSpeed: 11.5, hitstun: 28, pushback: 14, meterGain: 26, isGuardBreak: true, isMusashiSlash: true, isDimensionCut: true },
        super:   { name: '奥義・無明一閃千本桜', startup: 4, activeEnd: 30, totalFrames: 40, damage: 340, range: 320, lungeSpeed: 12.5, hitstun: 38, pushback: 24, meterGain: 0, isSuper: true, isMusashiSlash: true, isDimensionCut: true }
    },
    father: {
        light:   { name: '魔神の黒爪引き裂き', startup: 4, activeEnd: 11, totalFrames: 16, damage: 62, range: 235, lungeSpeed: 5.5, hitstun: 17, pushback: 12, meterGain: 13 },
        heavy:   { name: '魔王獄炎なぎ払い', startup: 7, activeEnd: 17, totalFrames: 25, damage: 136, range: 275, lungeSpeed: 6.5, hitstun: 23, pushback: 18, meterGain: 20, isDemonHellfire: true },
        special: { name: '神魔融合・天地双裁き', startup: 10, activeEnd: 23, totalFrames: 34, damage: 162, range: 310, lungeSpeed: 6.0, hitstun: 28, pushback: 20, meterGain: 26, isGuardBreak: true, isGodAndDemon: true },
        super:   { name: '創世と終焉・神魔ラグナロク', startup: 5, activeEnd: 30, totalFrames: 42, damage: 345, range: 335, lungeSpeed: 8.0, hitstun: 40, pushback: 26, meterGain: 0, isSuper: true, isGodAndDemon: true }
    },
    matron: {
        light:   { name: '赤ペン査定ビシッ', startup: 4, activeEnd: 10, totalFrames: 16, damage: 52, range: 185, lungeSpeed: 5.0, hitstun: 16, pushback: 10, meterGain: 12 },
        heavy:   { name: '総回診カルテ強打', startup: 7, activeEnd: 16, totalFrames: 24, damage: 115, range: 215, lungeSpeed: 6.2, hitstun: 22, pushback: 16, meterGain: 19 },
        special: { name: '師長の絶対指導喝破', startup: 11, activeEnd: 22, totalFrames: 33, damage: 135, range: 240, lungeSpeed: 6.5, hitstun: 26, pushback: 18, meterGain: 25, isGuardBreak: true },
        super:   { name: '臨時総回診・インシデント嵐', startup: 5, activeEnd: 30, totalFrames: 42, damage: 295, range: 270, lungeSpeed: 8.5, hitstun: 36, pushback: 24, meterGain: 0, isSuper: true }
    }
};

function getCharacterMoveData(id, type, inkBlindTimer = 0) {
    let moveObj = null;

    if (CUSTOM_MOVE_DATA[id] && CUSTOM_MOVE_DATA[id][type]) {
        moveObj = Object.assign({}, CUSTOM_MOVE_DATA[id][type]);
    } else if (type === 'light') {
        const names = {
            maou: '魔爪・黒雷裂き',
            bacteria: 'バクテリア鞭毛・伸縮触手ラッシュ',
            dragon: '古龍の鉤爪裂き＆高速噛みつき',
            baby: '怪力幼屍・トゲ鉄球ガラガラ高速連打',
            incho: '小銭マシンガン投げ',
            tyrant: '異形長腕・鳳凰鞭拳',
            ume: '湯呑みコップ殴打',
            keita: 'グローブ＆前蹄ジャブ',
            hanako: '念動・血濡れ包丁飛来',
            sayuri: '聴診器ウィップ',
            gallo: 'クチバシ連突き',
            ryuji: '喧嘩ワンツー',
            takeshi: '高速フリッカージャブ'
        };
        moveObj = {
            name: names[id] || 'ワンツー',
            startup: id === 'baby' ? 3 : 4,
            activeEnd: 10,
            totalFrames: id === 'baby' ? 14 : 16,
            damage: id === 'maou' ? 60 : (id === 'dragon' ? 59 : (id === 'baby' ? 58 : (id === 'bacteria' ? 36 : 52))),
            range: id === 'maou' ? 205 : (id === 'bacteria' ? 198 : (id === 'incho' ? 185 : (id === 'tyrant' ? 182 : (id === 'hanako' ? 180 : (id === 'dragon' ? 172 : (id === 'baby' ? 158 : 136)))))),
            lungeSpeed: id === 'baby' ? 7.8 : (id === 'dragon' ? 6.4 : ((id === 'hanako' || id === 'incho' || id === 'bacteria') ? 2.8 : 4.5)),
            hitstun: 15, pushback: 8, meterGain: 11
        };
    } else if (type === 'heavy') {
        const names = {
            maou: '鬼神・大金棒粉砕',
            bacteria: '群体増殖・捕食触手ドリル穿ち',
            dragon: '顎門・ドラゴンクランチ大噛み砕き',
            baby: '怪力ジャンプ・大肉切り包丁ギロチン斬',
            incho: '1000万円札束フルスイング',
            tyrant: '異形長脚・怪鳥伸縮蹴り',
            ume: '年季の木杖フルスイング',
            keita: '富士ケンタウロス・前脚立ちスタンプ',
            hanako: 'ポルターガイスト・呪いのTV激突',
            sayuri: '点滴棒フルスイング',
            gallo: 'ヘビーバーベル・フルスイング',
            ryuji: 'デニム・トルネードソバット',
            takeshi: '沈み込みリバーブロー'
        };
        moveObj = {
            name: names[id] || '強打撃',
            startup: id === 'baby' ? 6 : 8,
            activeEnd: 16,
            totalFrames: id === 'baby' ? 22 : 25,
            damage: id === 'maou' ? 128 : (id === 'dragon' ? 126 : (id === 'baby' ? 124 : (id === 'incho' ? 116 : (id === 'bacteria' ? 76 : 112)))),
            range: id === 'maou' ? 245 : (id === 'bacteria' ? 225 : (id === 'tyrant' ? 210 : (id === 'dragon' ? 205 : (id === 'hanako' ? 200 : (id === 'baby' ? 190 : (id === 'incho' ? 175 : 165)))))),
            lungeSpeed: id === 'baby' ? 10.4 : (id === 'dragon' ? 8.8 : ((id === 'hanako' || id === 'bacteria') ? 3.8 : 6.8)),
            hitstun: 21, pushback: 16, meterGain: 18
        };
    } else if (type === 'special') {
        const names = {
            maou: '奈落・獄炎黒雷衝撃波',
            bacteria: '寄生触手・生命吸収バイオドレイン',
            dragon: '灼熱・紅蓮ドラゴンブレス放射',
            baby: '暴走チェーンソー・飛びかかり噛みつき突撃',
            incho: '黄金の高級車・暴走ひき逃げ',
            tyrant: '鮮魚ビチビチ・全身バタつき突撃',
            ume: '悪臭・猛毒ブレス噴射',
            keita: 'G1ファンファーレ・競走馬連続タックル',
            hanako: '怪音波・家具暴風ポルターガイスト',
            sayuri: '強行採血・注射器ブスリ',
            gallo: '咆哮・爆裂バーベルスクワット',
            ryuji: '襟掴み・喧嘩頭突き',
            takeshi: 'ダッキング・ガゼルスマッシュ'
        };
        moveObj = {
            name: names[id] || 'ガード崩し',
            startup: id === 'baby' ? 11 : 13,
            activeEnd: 23,
            totalFrames: 35,
            damage: id === 'maou' ? 150 : (id === 'dragon' ? 148 : (id === 'baby' ? 145 : (id === 'incho' ? 140 : (id === 'bacteria' ? 98 : 132)))),
            range: id === 'maou' ? 265 : (id === 'dragon' ? 255 : (id === 'bacteria' ? 245 : (id === 'incho' ? 235 : (id === 'baby' ? 225 : (id === 'keita' || id === 'tyrant' ? 220 : 175))))),
            lungeSpeed: id === 'baby' ? 12.2 : (id === 'incho' ? 10.6 : (id === 'tyrant' ? 10.2 : (id === 'keita' ? 9.5 : (id === 'dragon' ? 6.2 : (id === 'bacteria' ? 5.2 : 7.5))))),
            hitstun: 25, pushback: 18, meterGain: 25, isGuardBreak: true, isDrain: id === 'bacteria'
        };
    } else {
        const names = {
            maou: '魔王降臨・天地崩壊メテオ大乱舞',
            bacteria: 'パンデミック・コロニー大捕食ドレイン',
            dragon: '天翔ける古龍・焦土メガフレア大乱舞',
            baby: '怪力幼屍・凶器ミキサー大虐殺乱舞',
            incho: '悪徳クリニック・黄金リムジン大暴走',
            tyrant: '暴走生物兵器・超鮮魚バタつき大乱舞',
            ume: '暴走ウォーカー＆致死猛毒ブレス嵐',
            keita: '有馬記念・サラブレッド大群爆走タックル',
            hanako: '呪怨・百鬼夜行ポルターガイスト嵐',
            sayuri: '最終処置・極太メガ注射器ブスリ',
            gallo: '限界突破・200kgスクワット乱舞',
            ryuji: '蒼龍・路地裏喧嘩乱舞',
            takeshi: '紅蓮・ジェットデンプシーロール'
        };
        moveObj = {
            name: names[id] || '超必殺奥義',
            startup: 5, activeEnd: 30, totalFrames: 42,
            damage: id === 'dragon' ? 315 : (id === 'baby' ? 310 : (id === 'bacteria' ? 220 : 295)),
            range: id === 'maou' ? 295 : (id === 'dragon' ? 280 : (id === 'bacteria' ? 275 : (id === 'baby' ? 265 : (id === 'incho' ? 255 : (id === 'tyrant' || id === 'keita' ? 245 : 205))))),
            lungeSpeed: id === 'baby' ? 12.8 : (id === 'dragon' ? 11.5 : (id === 'tyrant' ? 11.2 : (id === 'incho' ? 10.8 : (id === 'bacteria' ? 6.8 : 9.2)))),
            hitstun: 36, pushback: 24, meterGain: 0, isSuper: true, isDrain: id === 'bacteria'
        };
    }

    if (inkBlindTimer > 0) {
        moveObj.range = Math.round(moveObj.range * 0.80);
    }
    return normalizeMoveFrameData(moveObj, type);
}

// ============================================================================
// STEP 2: 読み合いバトルシステム（フレームデータ・技バリエーション・上中下段）
// ============================================================================

// ダウン / 起き上がり / ジャストガード 共通定数
const KNOCKDOWN_FRAMES = 42;          // ダウン（寝転がり）時間
const WAKEUP_FRAMES = 18;             // 起き上がりモーション時間
const WAKEUP_INVULN_FRAMES = 18;      // 起き上がり開始からの完全無敵
const BACKROLL_FRAMES = 20;           // 後方受け身（転がり）時間＆無敵
const DOWN_OPTION_DELAY = 6;          // ダウン後、受け身/起き攻めが選択可能になるまでの猶予
const KNOCKDOWN_HIT_COUNT = 7;        // 連続ヒットで自動ダウンする最大段数（鉄拳風長コンボ対応・無限防止）
const JUST_GUARD_WINDOW = 6;          // ガード入力直後のジャストガード猶予
const JUST_GUARD_REARM = 10;          // ガード連打によるJG乱用防止（ガード解除後の再受付）
const JUST_GUARD_STAGGER = 22;        // JG成功時の相手よろけ時間

// 技バリエーションID → ボタン(基本技タイプ)
const MOVE_VARIANT_BASE = {
    light: 'light', light2: 'light', light3: 'light', lowLight: 'light', airLight: 'light', wakeupAtk: 'light', chainLight: 'light',
    heavy: 'heavy', comboHeavy: 'heavy', fwdHeavy: 'heavy', lowHeavy: 'heavy', airHeavy: 'heavy', chainLow: 'heavy', chainFwd: 'heavy', heavy2: 'heavy', comboFinish: 'heavy',
    special: 'special', super: 'super'
};
const ALL_MOVE_VARIANTS = Object.keys(MOVE_VARIANT_BASE);

const MOVE_VARIANT_LABELS = {
    light: '弱', light2: '弱➔弱', light3: '弱➔弱➔弱', comboHeavy: '弱➔弱➔強(中継)',
    chainLight: '連携➔弱', chainLow: '連携➔下＋強', chainFwd: '連携➔前＋強',
    heavy: '強', heavy2: '強➔強(〆)', comboFinish: '連携➔強(〆)',
    fwdHeavy: '前＋強', lowLight: '下＋弱', lowHeavy: '下＋強',
    airLight: '空中弱', airHeavy: '空中強', wakeupAtk: '起き上がり反撃',
    special: '崩', super: '超必殺'
};

const HIT_LEVEL_LABELS = { high: '上段', mid: '中段', low: '下段' };

// 連携ルート（現在の技 → 押したボタン → 派生する技）
// ※ヒット or ガードで接触した後のみ派生可能（空振り連打では繋がらない）
const MOVE_CHAIN_ROUTES = {
    light:       { light: 'light2',     downLight: 'lowLight',   heavy: 'heavy',       downHeavy: 'chainLow', fwdHeavy: 'chainFwd', super: 'super' },
    light2:      { light: 'light3',     downLight: 'lowLight',   heavy: 'comboHeavy',  downHeavy: 'chainLow', fwdHeavy: 'chainFwd', super: 'super' },
    lowLight:    { light: 'chainLight', heavy: 'heavy',          downHeavy: 'chainLow', fwdHeavy: 'chainFwd', super: 'super' },
    comboHeavy:  { light: 'chainLight', downLight: 'lowLight',   heavy: 'comboFinish', downHeavy: 'chainLow', fwdHeavy: 'chainFwd', super: 'super' },
    heavy:       { light: 'chainLight', downLight: 'lowLight',   heavy: 'heavy2',      downHeavy: 'chainLow', fwdHeavy: 'chainFwd', super: 'super' },
    fwdHeavy:    { light: 'chainLight', heavy: 'heavy2',         downHeavy: 'chainLow', super: 'super' },
    chainLight:  { light: 'light3',     heavy: 'comboFinish',    downHeavy: 'chainLow', fwdHeavy: 'chainFwd', super: 'super' },
    chainLow:    { light: 'chainLight', heavy: 'comboFinish',    fwdHeavy: 'chainFwd',  super: 'super' },
    chainFwd:    { light: 'chainLight', heavy: 'comboFinish',    downHeavy: 'chainLow', super: 'super' },
    light3:      { super: 'super' },
    heavy2:      { super: 'super' },
    comboFinish: { super: 'super' },
    wakeupAtk:   { super: 'super' }
};
const CHAIN_RELAY_VARIANTS = ['comboHeavy', 'chainLight', 'chainLow', 'chainFwd'];
const CHAIN_FINISHER_VARIANTS = ['light3', 'heavy2', 'comboFinish', 'lowHeavy', 'wakeupAtk'];

// ニュートラルから直接出せる技（CPU/オンラインの指定用）
const NEUTRAL_START_VARIANTS = ['light', 'heavy', 'fwdHeavy', 'lowLight', 'lowHeavy', 'airLight', 'airHeavy', 'special', 'super'];

// 各バリエーションの補正（基本技のフレーム/ダメージ/固有フラグを引き継いだうえで上書き）
//   startupAdd / startupMin : 発生補正
//   activeLen               : 持続フレーム数（未指定なら基本技のまま）
//   recoveryAdd             : 硬直追加
//   blockstun               : ガードさせた時の相手ガード硬直
//   blockRecoveryExtra      : ガードされた時の自分の追加硬直（＝確定反撃の隙）
//   whiffRecoveryExtra      : 空振り時の追加硬直
//   guardPushMult           : ガードバック量
//   chipMult                : 削りダメージ倍率
const MOVE_VARIANT_MODS = {
    light:      { suffix: '', dmg: 1.0, hitstunAdd: 5, hitLevel: 'high', blockstun: 11, blockRecoveryExtra: 0, guardPushMult: 1.0 },
    light2:     { suffix: '（二段目）', dmg: 0.92, startupAdd: -1, startupMin: 3, lungeMult: 1.35, lungeMin: 6.2, rangeAdd: 20, pushMult: 0.48, hitstunAdd: 8, hitLevel: 'high', blockstun: 11, blockRecoveryExtra: 2, guardPushMult: 1.0 },
    light3:     { suffix: '・三段フィニッシュ', dmg: 1.3, startupAdd: 2, activeLen: 6, recoveryAdd: 8, lungeMult: 1.60, lungeMin: 8.0, rangeAdd: 28, hitLevel: 'high', causesKnockdown: true, blockstun: 12, blockRecoveryExtra: 12, guardPushMult: 1.5, pushMult: 1.45, hitstunAdd: 8 },
    comboHeavy:  { prefix: '連携中継・', dmg: 0.94, startupAdd: -1, startupMin: 5, recoveryAdd: 2, lungeMult: 1.55, lungeMin: 8.8, rangeAdd: 28, pushMult: 0.35, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, blockstun: 13, blockRecoveryExtra: 12, guardPushMult: 1.15, chipMult: 2.2 },
    chainLight:  { prefix: '連撃・', dmg: 0.88, startupAdd: -1, startupMin: 4, activeLen: 6, recoveryAdd: 1, lungeMult: 1.45, lungeMin: 8.0, rangeAdd: 26, pushMult: 0.32, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, blockstun: 11, blockRecoveryExtra: 4, guardPushMult: 0.95 },
    chainLow:    { prefix: 'すくい下段・', dmg: 0.86, startupAdd: -1, startupMin: 5, activeLen: 7, recoveryAdd: 2, lungeMult: 1.45, lungeMin: 8.6, rangeAdd: 30, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -4.6, blockstun: 11, blockRecoveryExtra: 11, guardPushMult: 1.0 },
    chainFwd:    { prefix: '追撃踏み込み・', dmg: 0.96, startupAdd: -1, startupMin: 5, activeLen: 7, recoveryAdd: 3, lungeMult: 1.95, lungeMin: 11.2, rangeAdd: 34, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, blockstun: 12, blockRecoveryExtra: 12, guardPushMult: 1.1 },
    heavy2:      { prefix: '強連撃〆・', dmg: 1.18, startupAdd: 0, startupMin: 6, activeLen: 7, recoveryAdd: 8, lungeMult: 1.80, lungeMin: 10.6, rangeAdd: 34, pushMult: 1.35, hitstunAdd: 10, hitLevel: 'mid', causesKnockdown: true, launchVy: -9.8, blockstun: 14, blockRecoveryExtra: 16, guardPushMult: 1.45, chipMult: 2.8 },
    comboFinish: { prefix: '連携フィニッシュ・', dmg: 1.24, startupAdd: -1, startupMin: 5, activeLen: 8, recoveryAdd: 8, lungeMult: 1.75, lungeMin: 10.4, rangeAdd: 36, pushMult: 1.35, hitstunAdd: 12, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, blockstun: 14, blockRecoveryExtra: 16, guardPushMult: 1.5, chipMult: 3.0 },
    heavy:      { suffix: '', dmg: 1.0, hitLevel: 'high', blockstun: 13, blockRecoveryExtra: 12, guardPushMult: 1.0 },
    fwdHeavy:   { prefix: '踏み込み・', dmg: 1.05, startupAdd: 2, lungeMult: 2.3, lungeMin: 11.5, rangeAdd: 32, recoveryAdd: 4, hitLevel: 'mid', blockstun: 12, blockRecoveryExtra: 16, whiffRecoveryExtra: 8, guardPushMult: 1.25 },
    lowLight:   { prefix: '下段牽制・', dmg: 0.72, startupMin: 4, activeLen: 5, recoveryAdd: 1, lungeMult: 0.55, rangeMult: 0.92, hitLevel: 'low', blockstun: 9, blockRecoveryExtra: 3, guardPushMult: 0.8 },
    lowHeavy:   { prefix: '足払い・', dmg: 0.9, startupAdd: 2, activeLen: 7, recoveryAdd: 10, lungeMult: 0.8, rangeMult: 0.95, hitLevel: 'low', causesKnockdown: true, blockstun: 12, blockRecoveryExtra: 24, whiffRecoveryExtra: 10, guardPushMult: 0.9 },
    airLight:   { prefix: '空中・', dmg: 0.85, startupMin: 4, activeLen: 8, hitLevel: 'mid', keepMomentum: true, blockstun: 10, blockRecoveryExtra: 0, guardPushMult: 0.9 },
    airHeavy:   { prefix: '空中・', dmg: 0.95, startupAdd: -2, startupMin: 6, activeLen: 9, hitLevel: 'mid', keepMomentum: true, blockstun: 12, blockRecoveryExtra: 4, guardPushMult: 1.1 },
    wakeupAtk:  { prefix: '起き上がり反撃・', dmg: 0.85, startupMin: 5, startupMaxOverride: 5, activeLen: 6, recoveryAdd: 10, lungeMult: 0.7, hitLevel: 'mid', blockstun: 10, blockRecoveryExtra: 14, guardPushMult: 1.0 },
    special:    { suffix: '', dmg: 1.0, hitLevel: 'mid', causesKnockdown: true, blockstun: 0, blockRecoveryExtra: 0, whiffRecoveryExtra: 14, guardPushMult: 1.0 },
    super:      { suffix: '', dmg: 1.0, hitLevel: 'mid', causesKnockdown: true, blockstun: 0, blockRecoveryExtra: 0, guardPushMult: 1.0 }
};

// 既存の startup / activeEnd / totalFrames から、発生・持続・硬直を明示的に付与する
function normalizeMoveFrameData(moveObj, type) {
    if (!moveObj) return moveObj;
    moveObj.variant = moveObj.variant || type;
    moveObj.baseType = moveObj.baseType || (MOVE_VARIANT_BASE[type] || type);
    moveObj.startup = Math.max(1, Math.round(moveObj.startup || 4));
    moveObj.activeEnd = Math.max(moveObj.startup, Math.round(moveObj.activeEnd || moveObj.startup + 6));
    moveObj.totalFrames = Math.max(moveObj.activeEnd + 1, Math.round(moveObj.totalFrames || moveObj.activeEnd + 6));
    moveObj.active = moveObj.activeEnd - moveObj.startup + 1;
    moveObj.recovery = moveObj.totalFrames - moveObj.activeEnd;
    const mod = MOVE_VARIANT_MODS[type];
    if (mod) {
        if (mod.hitstunAdd) moveObj.hitstun = (moveObj.hitstun || 15) + mod.hitstunAdd;
        if (!moveObj.hitLevel) moveObj.hitLevel = mod.hitLevel;
        if (moveObj.causesKnockdown === undefined) moveObj.causesKnockdown = !!mod.causesKnockdown;
        if (moveObj.blockstun === undefined) moveObj.blockstun = mod.blockstun;
        if (moveObj.blockRecoveryExtra === undefined) moveObj.blockRecoveryExtra = mod.blockRecoveryExtra || 0;
        if (moveObj.whiffRecoveryExtra === undefined) moveObj.whiffRecoveryExtra = mod.whiffRecoveryExtra || 0;
        if (moveObj.guardPushMult === undefined) moveObj.guardPushMult = mod.guardPushMult || 1.0;
    }
    return moveObj;
}

function isValidMoveVariant(variant) {
    return typeof variant === 'string' && Object.prototype.hasOwnProperty.call(MOVE_VARIANT_BASE, variant);
}

function getMoveVariantBaseType(variant) {
    return isValidMoveVariant(variant) ? MOVE_VARIANT_BASE[variant] : 'light';
}

// =========================================================================
// STEP 3: 4戦闘アーキタイプ分類・キャラ別モーションテーマ・固有派生技データ
// =========================================================================
const CHAR_ARCHETYPE_META = {
    striker: {
        id: 'striker',
        label: '🥊 近接ストライカー',
        shortLabel: '🥊 近接',
        badgeColor: '#38bdf8',
        badgeBg: 'rgba(14,165,233,0.22)',
        borderColor: '#0284c7',
        desc: '弱3連のテンポが速く、鋭い踏み込み突進と下段崩しで攻めるインファイト型'
    },
    weapon: {
        id: 'weapon',
        label: '⚔️ 武器・長リーチ',
        shortLabel: '⚔️ 武器',
        badgeColor: '#c084fc',
        badgeBg: 'rgba(168,85,247,0.22)',
        borderColor: '#9333ea',
        desc: '武器の大斬撃・叩きつけ・突きで中距離を制圧（密着・空振り時は硬直注意）'
    },
    tricky: {
        id: 'tricky',
        label: '🎭 トリッキー・ギミック',
        shortLabel: '🎭 トリッキー',
        badgeColor: '#34d399',
        badgeBg: 'rgba(16,185,129,0.22)',
        borderColor: '#059669',
        desc: '固有道具・状態異常・変則軌道を使った予測不能な崩しとギミック戦が得意'
    },
    boss: {
        id: 'boss',
        label: '👑 巨大・特殊ボス',
        shortLabel: '👑 ボス',
        badgeColor: '#fbbf24',
        badgeBg: 'rgba(245,158,11,0.24)',
        borderColor: '#d97706',
        desc: '一撃の判定と威力が重く、踏み込み強や連携〆で衝撃波を放つ圧倒的パワー型'
    }
};

// 全33キャラクターのアーキタイプ定義 (A:5 + B:7 + C:13 + D:8 = 33)
const CHAR_ARCHETYPE = {
    // A. 近接ストライカー型 (5)
    ryuji: 'striker',
    takeshi: 'striker',
    gigapump: 'striker',
    totonoi: 'striker',
    baby: 'striker',

    // B. 武器・長リーチ型 (7)
    sayuri: 'weapon',
    ume: 'weapon',
    tyrant: 'weapon',
    gallo: 'weapon',
    musashi: 'weapon',
    traffic: 'weapon',
    chronos: 'weapon',

    // C. トリッキー・設置・状態異常型 (14)
    aiki: 'tricky',
    hanako: 'tricky',
    gensan: 'tricky',
    kraken: 'tricky',
    drskull: 'tricky',
    stretcher: 'tricky',
    bacteria: 'tricky',
    roentgen: 'tricky',
    slotjack: 'tricky',
    pulserobo: 'tricky',
    phantom: 'tricky',
    doppel: 'tricky',
    vending: 'tricky',
    incho: 'tricky',

    // D. 巨大・特殊ボス型 (8)
    keita: 'boss',
    dragon: 'boss',
    maou: 'boss',
    venus: 'boss',
    abyss: 'boss',
    helios: 'boss',
    father: 'boss',
    matron: 'boss'
};

function getCharacterArchetype(id) {
    return CHAR_ARCHETYPE[id] || 'striker';
}

function getCharacterArchetypeMeta(id) {
    return CHAR_ARCHETYPE_META[getCharacterArchetype(id)] || CHAR_ARCHETYPE_META.striker;
}

// 全34キャラ固有の攻撃軌跡・エフェクトテーマ
const CHAR_MOTION_THEME = {
    ryuji:     { color: '#f97316', subColor: '#fde047', fxKind: 'fist_flame',    propLabel: '炎拳' },
    takeshi:   { color: '#ef4444', subColor: '#f8fafc', fxKind: 'glove_sonic',   propLabel: '音速連打' },
    gigapump:  { color: '#ea580c', subColor: '#fef08a', fxKind: 'muscle_shock',  propLabel: '剛腕衝撃' },
    totonoi:   { color: '#38bdf8', subColor: '#fb923c', fxKind: 'towel_steam',   propLabel: '熱波タオル' },
    baby:      { color: '#84cc16', subColor: '#bef264', fxKind: 'feral_claw',    propLabel: 'ゾンビ爪' },

    sayuri:    { color: '#f43f5e', subColor: '#fbcfe8', fxKind: 'bat_swing',     propLabel: '釘バット' },
    ume:       { color: '#d97706', subColor: '#fde68a', fxKind: 'cane_arc',      propLabel: '秘伝の杖' },
    tyrant:    { color: '#38bdf8', subColor: '#facc15', fxKind: 'pipe_smash',    propLabel: '鉄パイプ' },
    gallo:     { color: '#ef4444', subColor: '#fbbf24', fxKind: 'spear_thrust',  propLabel: '鶏ランス' },
    musashi:   { color: '#22d3ee', subColor: '#f43f5e', fxKind: 'dual_katana',   propLabel: '電磁二刀' },
    traffic:   { color: '#ef4444', subColor: '#22c55e', fxKind: 'sign_cleave',   propLabel: '標識' },
    chronos:   { color: '#a855f7', subColor: '#fde047', fxKind: 'clock_hand',    propLabel: '時空大針' },

    aiki:      { color: '#f43f5e', subColor: '#fbbf24', fxKind: 'stew_pot',      propLabel: '召喚＆鍋' },
    hanako:    { color: '#f472b6', subColor: '#cbd5e1', fxKind: 'knife_toss',    propLabel: '包丁' },
    gensan:    { color: '#ea580c', subColor: '#facc15', fxKind: 'chili_oil',     propLabel: 'ラー油' },
    kraken:    { color: '#1e293b', subColor: '#38bdf8', fxKind: 'tentacle_ink',  propLabel: '触手＆墨' },
    drskull:   { color: '#e2e8f0', subColor: '#f43f5e', fxKind: 'bone_boomer',   propLabel: '骨ブーメラン' },
    stretcher: { color: '#f8fafc', subColor: '#ef4444', fxKind: 'wheel_rush',    propLabel: '暴走車輪' },
    bacteria:  { color: '#a3e635', subColor: '#c084fc', fxKind: 'spore_cloud',   propLabel: '感染胞子' },
    roentgen:  { color: '#22d3ee', subColor: '#4ade80', fxKind: 'xray_beam',     propLabel: 'X線レーザー' },
    slotjack:  { color: '#fbbf24', subColor: '#ef4444', fxKind: 'coin_scatter',  propLabel: '弾けコイン' },
    pulserobo: { color: '#3b82f6', subColor: '#ef4444', fxKind: 'magnet_arc',    propLabel: '磁力パルス' },
    phantom:   { color: '#818cf8', subColor: '#e0e7ff', fxKind: 'phantom_wave',  propLabel: '怪盗カード' },
    doppel:    { color: '#c084fc', subColor: '#312e81', fxKind: 'shadow_clone',  propLabel: '影分身' },
    vending:   { color: '#38bdf8', subColor: '#ef4444', fxKind: 'can_launch',    propLabel: '爆速缶' },
    incho:     { color: '#facc15', subColor: '#22c55e', fxKind: 'cash_fan',      propLabel: '黄金札束' },

    keita:     { color: '#f59e0b', subColor: '#fde047', fxKind: 'dice_shock',    propLabel: '黄金衝撃波' },
    dragon:    { color: '#ef4444', subColor: '#fbbf24', fxKind: 'dragon_flame',  propLabel: '紅蓮ブレス' },
    maou:      { color: '#a855f7', subColor: '#ef4444', fxKind: 'hell_flare',    propLabel: '魔王覇気波' },
    venus:     { color: '#f472b6', subColor: '#fde047', fxKind: 'star_nova',     propLabel: '美神閃光' },
    abyss:     { color: '#06b6d4', subColor: '#6366f1', fxKind: 'abyss_surge',   propLabel: '深淵津波' },
    helios:    { color: '#f97316', subColor: '#fef08a', fxKind: 'solar_flare',   propLabel: '太陽コロナ' },
    father:    { color: '#fde047', subColor: '#dc2626', fxKind: 'holy_demon',    propLabel: '聖魔審判' },
    matron:    { color: '#ef4444', subColor: '#f1f5f9', fxKind: 'needle_wave',   propLabel: '巨大注射波' }
};

// アーキタイプごとの技バリエーション性能差
const ARCHETYPE_VARIANT_TUNING = {
    striker: {
        light:      { startupAdd: -1, rangeAdd: -4, dmgMult: 0.96 },
        light2:     { startupAdd: -1, recoveryAdd: -1, dmgMult: 0.98 },
        light3:     { startupAdd: -1, lungeMult: 1.12, dmgMult: 1.05 },
        lowLight:   { startupAdd: -1, rangeAdd: -2 },
        fwdHeavy:   { startupAdd: -2, lungeMult: 1.24, rangeAdd: 10, dmgMult: 1.05 },
        lowHeavy:   { startupAdd: -1, lungeMult: 1.15, rangeAdd: 8 },
        comboHeavy: { startupAdd: -1, dmgMult: 1.08 }
    },
    weapon: {
        light:      { startupAdd: 1, rangeMult: 1.14, rangeAdd: 8, whiffRecoveryExtra: 2 },
        light2:     { startupAdd: 1, rangeMult: 1.16, rangeAdd: 10, whiffRecoveryExtra: 2 },
        light3:     { startupAdd: 1, rangeMult: 1.20, rangeAdd: 14, recoveryAdd: 2, whiffRecoveryExtra: 3 },
        heavy:      { startupAdd: 1, rangeMult: 1.18, rangeAdd: 12, blockRecoveryExtra: 2, whiffRecoveryExtra: 4 },
        fwdHeavy:   { rangeMult: 1.24, rangeAdd: 16, dmgMult: 1.06, blockRecoveryExtra: 3, whiffRecoveryExtra: 5 },
        lowLight:   { rangeMult: 1.14, rangeAdd: 8, whiffRecoveryExtra: 2 },
        lowHeavy:   { rangeMult: 1.18, rangeAdd: 12, whiffRecoveryExtra: 4 },
        comboHeavy: { rangeMult: 1.22, rangeAdd: 14, dmgMult: 1.06, whiffRecoveryExtra: 4 },
        airLight:   { rangeMult: 1.14, rangeAdd: 8 },
        airHeavy:   { rangeMult: 1.18, rangeAdd: 12 }
    },
    tricky: {
        light:      { rangeAdd: 4 },
        lowLight:   { startupAdd: -1, rangeMult: 1.16, rangeAdd: 14, lungeMult: 1.15, blockstunAdd: 2 },
        fwdHeavy:   { rangeMult: 1.14, rangeAdd: 18, lungeMult: 1.10, dmgMult: 1.02 },
        lowHeavy:   { rangeMult: 1.14, rangeAdd: 14, pushMult: 1.12 },
        comboHeavy: { rangeMult: 1.12, rangeAdd: 12, pushMult: 1.15 },
        airHeavy:   { rangeAdd: 12 }
    },
    boss: {
        light:      { startupAdd: 1, rangeMult: 1.10, rangeAdd: 8, dmgMult: 1.08, pushMult: 1.12 },
        light2:     { startupAdd: 1, rangeMult: 1.12, rangeAdd: 10, dmgMult: 1.10 },
        light3:     { startupAdd: 1, rangeMult: 1.15, rangeAdd: 14, dmgMult: 1.14, pushMult: 1.20 },
        heavy:      { startupAdd: 2, rangeMult: 1.15, rangeAdd: 14, dmgMult: 1.14, pushMult: 1.18, blockRecoveryExtra: 2 },
        fwdHeavy:   { startupAdd: 1, rangeMult: 1.22, rangeAdd: 22, dmgMult: 1.16, pushMult: 1.22, hitLevel: 'mid', blockRecoveryExtra: 3 },
        lowHeavy:   { rangeMult: 1.16, rangeAdd: 16, dmgMult: 1.12, pushMult: 1.18 },
        comboHeavy: { rangeMult: 1.22, rangeAdd: 20, dmgMult: 1.18, pushMult: 1.25 },
        airHeavy:   { rangeMult: 1.15, rangeAdd: 14, dmgMult: 1.12 }
    }
};

// 代表キャラ5体＋トリッキー型13体の固有派生技オーバーライド
const CHAR_CUSTOM_VARIANTS = {
    // --- 代表ストライカー：龍（鉄拳風・多段コンボ専用技フル実装） ---
    ryuji: {
        light:       { name: '喧嘩ジャブ' },
        light2:      { name: '喧嘩ストレート', lungeMult: 1.25, rangeAdd: 6, fxId: 'ryuji_straight' },
        light3:      { name: '喧嘩裏拳', hitstunAdd: 4, pushMult: 1.20, causesKnockdown: true, fxId: 'ryuji_backfist' },
        comboHeavy:  { name: '喧嘩ボディブロー', rangeAdd: 28, dmgMult: 1.04, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'ryuji_bodyhook' },
        chainLight:  { name: '連撃エルボー', rangeAdd: 26, dmgMult: 1.02, lungeMin: 8.4, pushMult: 0.32, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'ryuji_elbow' },
        chainLow:    { name: 'すくいロー＆アッパー蹴り', rangeAdd: 30, dmgMult: 1.05, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -4.8, fxId: 'ryuji_scoop' },
        chainFwd:    { name: 'ステップ飛び膝蹴り', rangeAdd: 34, dmgMult: 1.08, lungeMin: 11.8, hopVy: -4.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'ryuji_knee' },
        heavy2:      { name: '豪腕ラリアット', rangeAdd: 30, dmgMult: 1.20, lungeMin: 11.8, pushMult: 1.45, hitLevel: 'mid', causesKnockdown: true, launchVy: -9.8, fxId: 'ryuji_lariat' },
        comboFinish: { name: '龍牙・回転ソバット', rangeAdd: 32, dmgMult: 1.24, lungeMin: 9.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.2, fxId: 'ryuji_sobatt' },
        lowHeavy:    { name: 'スライディング足払い', startupAdd: -1, lungeMin: 11.5, rangeAdd: 24, keepMomentum: false, hitLevel: 'low', causesKnockdown: true, fxId: 'ryuji_slide' },
        fwdHeavy:    { name: '飛び膝蹴り', startupAdd: -1, lungeMin: 10.5, rangeAdd: 18, hopVy: -7.5, hitLevel: 'mid', dmgMult: 1.12, fxId: 'ryuji_knee' }
    },
    // --- 代表ストライカー：B-PAN（鉄拳風・高速ボクシング多段コンボ専用技フル実装） ---
    takeshi: {
        light:       { name: 'フリッカージャブ', startupMin: 3, rangeAdd: 6 },
        light2:      { name: 'フリッカー連撃', startupAdd: -1, rangeAdd: 10, fxId: 'takeshi_flicker2' },
        light3:      { name: 'フリッカーフィニッシュ', startupAdd: -1, rangeAdd: 14, causesKnockdown: true, fxId: 'takeshi_flicker3' },
        comboHeavy:  { name: 'レバーブロー', rangeAdd: 26, dmgMult: 1.05, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'takeshi_liver' },
        chainLight:  { name: '高速ダッキングフック', startupAdd: -1, startupMin: 3, rangeAdd: 26, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.32, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'takeshi_duck_hook' },
        chainLow:    { name: 'ガゼルパンチ', rangeAdd: 30, dmgMult: 1.08, lungeMin: 9.6, hopVy: -3.8, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -4.8, fxId: 'takeshi_gazelle' },
        chainFwd:    { name: 'デンプシー・ステップ連打', rangeAdd: 34, dmgMult: 1.09, lungeMin: 12.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'takeshi_dempsey' },
        heavy2:      { name: 'スマッシュ・クロスカウンター', rangeAdd: 30, dmgMult: 1.22, lungeMin: 12.2, pushMult: 1.45, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.2, fxId: 'takeshi_cross' },
        comboFinish: { name: 'ハリケーン・アッパー', rangeAdd: 26, dmgMult: 1.26, lungeMin: 9.5, pushMult: 1.25, hitLevel: 'mid', causesKnockdown: true, launchVy: -14.2, fxId: 'takeshi_upper' },
        lowHeavy:    { name: 'ボディブロー崩し', startupAdd: -1, rangeAdd: 10, hitLevel: 'low', hitstunAdd: 5, causesKnockdown: true, fxId: 'takeshi_body' },
        fwdHeavy:    { name: 'ステップイン・ストレート', lungeMin: 11.5, rangeAdd: 24, dmgMult: 1.16, hitLevel: 'mid', fxId: 'takeshi_step_straight' }
    },
    // --- 代表武器・長リーチ：零式・ムサシ（鉄拳風・二刀連斬7段コンボフル実装） ---
    musashi: {
        light:       { name: '二刀連斬・一の太刀', rangeAdd: 10 },
        light2:      { name: '二刀連斬・二の太刀', rangeAdd: 18, dmgMult: 1.08, fxId: 'musashi_dual2' },
        light3:      { name: '二刀交差斬り', rangeAdd: 28, dmgMult: 1.18, pushMult: 1.25, causesKnockdown: true, fxId: 'musashi_cross' },
        comboHeavy:  { name: '二刀・袈裟斬り', rangeAdd: 30, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'musashi_kesa' },
        chainLight:  { name: '迅雷・逆手一閃', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.32, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'musashi_hilt_slash' },
        chainLow:    { name: '蒼炎・下段斬り上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.4, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'musashi_rising_slash' },
        chainFwd:    { name: '零式・残像踏み込み連斬', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'musashi_phantom_rush' },
        heavy2:      { name: '一閃・真紅居合抜き', rangeAdd: 42, dmgMult: 1.22, lungeMin: 13.5, pushMult: 1.40, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.0, fxId: 'musashi_crimson_iai' },
        comboFinish: { name: '秘剣・零式十文字斬り', rangeAdd: 40, dmgMult: 1.28, lungeMin: 10.5, pushMult: 1.45, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.2, fxId: 'musashi_x_finish' },
        fwdHeavy:    { name: '疾風居合突進', startupAdd: -2, lungeMin: 15.0, rangeAdd: 42, dmgMult: 1.20, hitLevel: 'mid', fxId: 'musashi_iai' },
        lowHeavy:    { name: '低空薙ぎ払い', rangeAdd: 30, hitLevel: 'low', causesKnockdown: true, fxId: 'musashi_low_sweep' }
    },
    // --- 初期ヒロインナース：SAYURI（鉄拳風・聴診器＆点滴棒7段コンボフル実装） ---
    sayuri: {
        light:       { name: '聴診器ウィップ', rangeAdd: 10 },
        light2:      { name: '聴診器・二連スナップ', rangeAdd: 16, dmgMult: 1.04, fxId: 'sayuri_whip_snap' },
        light3:      { name: '聴診器クラック〆', rangeAdd: 24, dmgMult: 1.16, causesKnockdown: true, fxId: 'sayuri_whip_snap' },
        comboHeavy:  { name: '点滴棒・横払いスイング', rangeAdd: 30, dmgMult: 1.05, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'sayuri_pole_sweep' },
        chainLight:  { name: '聴診器・引き戻し連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.02, lungeMin: 8.2, pushMult: 0.28, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'sayuri_whip_snap' },
        chainLow:    { name: '点滴スタンド・すくい上げ', rangeAdd: 32, dmgMult: 1.07, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -4.9, fxId: 'sayuri_pole_lift' },
        chainFwd:    { name: '緊急コール・点滴突貫', rangeAdd: 36, dmgMult: 1.09, lungeMin: 12.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'sayuri_dash_thrust' },
        heavy2:      { name: '点滴棒・脳天叩き割り', rangeAdd: 34, dmgMult: 1.20, lungeMin: 10.8, pushMult: 1.40, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.0, fxId: 'sayuri_pole_slam' },
        comboFinish: { name: '特大注射器・強制鎮静〆', rangeAdd: 38, dmgMult: 1.26, lungeMin: 11.4, pushMult: 1.45, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.8, fxId: 'sayuri_syringe_finish' }
    },
    // --- No.38 悪魔憑神父：ヨハネ神父（鉄拳風・背後の悪魔＆天上の神 7段コンボフル実装） ---
    father: {
        light:       { name: '魔神の黒爪引き裂き', rangeAdd: 10 },
        light2:      { name: '魔神の黒爪・二重裂き', rangeAdd: 18, dmgMult: 1.05, fxId: 'father_demon_claw' },
        light3:      { name: '魔神の黒爪・断罪クロス裂き〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'father_demon_claw' },
        comboHeavy:  { name: '背後の悪魔・獄炎叩きつけ', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, isDemonHellfire: true, fxId: 'father_demon_smash' },
        chainLight:  { name: '聖書＆魔爪・神魔高速連撃', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'father_demon_claw' },
        chainLow:    { name: '贖罪の黒炎・地獄すくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, isDemonHellfire: false, fxId: 'father_hell_lift' },
        chainFwd:    { name: '天上の光・聖十字突貫波', rangeAdd: 48, dmgMult: 1.10, lungeMin: 12.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, isDemonHellfire: false, fxId: 'father_holy_wave' },
        heavy2:      { name: '魔王獄炎・紅蓮ギロチンなぎ払い〆', rangeAdd: 42, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, isDemonHellfire: true, fxId: 'father_hellfire_slam' },
        comboFinish: { name: '神魔同時裁き・天罰と魔爪の審判〆', rangeAdd: 48, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, isDemonHellfire: true, fxId: 'father_god_demon_finish' },
        fwdHeavy:    { name: '聖十字の衝撃波', rangeAdd: 55, dmgMult: 1.15, hitLevel: 'mid', fxId: 'father_holy_wave' },
        lowHeavy:    { name: '贖罪の闇なぎ払い', rangeAdd: 24, hitLevel: 'low', causesKnockdown: true, fxId: 'father_demon_smash' }
    },
    // --- 代表ボス：ドラゴン ---
    // --- No.27 天翔ける古龍：ドラゴン（鉄拳風・鉤爪＆顎門＆大竜尾＆紅蓮ブレス 7段コンボフル実装） ---
    dragon: {
        light:       { name: '古龍の鉤爪裂き＆高速噛みつき', rangeAdd: 10 },
        light2:      { name: '古龍の二連鉤爪', rangeAdd: 18, dmgMult: 1.05, fxId: 'dragon_claw_combo' },
        light3:      { name: '古龍・裂空クロス鉤爪〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'dragon_claw_combo' },
        airLight:    { name: '急降下爪斬り', startupMin: 5, rangeAdd: 25, diveVx: 9.5, diveVy: 11.0, keepMomentum: true, hitLevel: 'mid', fxId: 'dragon_dive_claw' },
        airHeavy:    { name: '空中ブレス', startupMin: 7, rangeAdd: 95, dmgMult: 1.20, hoverAir: true, hitLevel: 'mid', causesKnockdown: true, fxId: 'dragon_air_breath' },
        lowHeavy:    { name: '尻尾なぎ払いダウン', rangeAdd: 45, dmgMult: 1.15, hitLevel: 'low', causesKnockdown: true, fxId: 'dragon_tail_sweep' },
        fwdHeavy:    { name: '紅蓮突進クラッシュ', rangeAdd: 38, dmgMult: 1.15, hitLevel: 'mid', fxId: 'dragon_air_breath' },
        comboHeavy:  { name: '顎門・ドラゴンクランチ噛み砕き', rangeAdd: 34, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'dragon_crunch_relay' },
        chainLight:  { name: '灼熱鉤爪・高速乱れ裂き', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'dragon_claw_combo' },
        chainLow:    { name: '剛尾・大竜尾すくい上げ', rangeAdd: 38, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'dragon_tail_lift' },
        chainFwd:    { name: '紅蓮翼・低空ブレス突進', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'dragon_wing_rush' },
        heavy2:      { name: '古龍の激昂・爆炎メテオスタンプ〆', rangeAdd: 42, dmgMult: 1.23, lungeMin: 11.4, hopVy: -4.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'dragon_meteor_slam' },
        comboFinish: { name: '焦土紅蓮・古龍メガブレス〆', rangeAdd: 48, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'dragon_mega_breath' }
    },

    // --- トリッキー・設置・状態異常型 (13体) の固有技名＆変則モーション ---
    // --- No.04 怨霊少女：HANAKO（鉄拳風・念動包丁＆呪いTV 7段コンボフル実装） ---
    hanako: {
        light:       { name: '念動・血濡れ包丁飛来', rangeAdd: 10 },
        light2:      { name: '念動・二連包丁斬り', rangeAdd: 16, dmgMult: 1.04, fxId: 'hanako_knife_flurry' },
        light3:      { name: '呪いの三連包丁〆', rangeAdd: 24, dmgMult: 1.16, causesKnockdown: true, fxId: 'hanako_knife_flurry' },
        lowLight:    { name: '足元包丁投げ', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:    { name: '包丁連斬スウィープ', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: '呪いの包丁ダッシュ', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: '怨念・包丁乱舞', rangeAdd: 30, dmgMult: 1.06, lungeMin: 8.8, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'hanako_knife_flurry' },
        chainLight:  { name: '背後霊・高速引っ掻き', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.4, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'hanako_claw_scratch' },
        chainLow:    { name: '井戸底・怨霊すくい上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'hanako_well_lift' },
        chainFwd:    { name: '砂嵐・ブラウン管TV突撃', rangeAdd: 36, dmgMult: 1.10, lungeMin: 12.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'hanako_tv_rush' },
        heavy2:      { name: 'ポルターガイスト・包丁雨〆', rangeAdd: 36, dmgMult: 1.22, lungeMin: 10.8, pushMult: 1.40, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.4, fxId: 'hanako_knife_rain' },
        comboFinish: { name: '呪いの最終放送・TV圧殺〆', rangeAdd: 40, dmgMult: 1.28, lungeMin: 11.2, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.0, fxId: 'hanako_tv_crush' }
    },
    // --- No.05 富士ケンタウロス：ギャンブル兄やん（鉄拳風・拳＆競走馬蹄 7段コンボフル実装） ---
    keita: {
        light:       { name: 'グローブ＆前蹄ジャブ', rangeAdd: 8 },
        light2:      { name: '一点買い・左フック', rangeAdd: 16, dmgMult: 1.04, fxId: 'keita_onetwo' },
        light3:      { name: '大穴ブロー〆', rangeAdd: 24, dmgMult: 1.16, causesKnockdown: true, fxId: 'keita_allin_straight' },
        comboHeavy:  { name: '万馬券ボディ・左フック', rangeAdd: 28, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'keita_body_hook' },
        chainLight:  { name: '一点買い・高速ワンツー', startupAdd: -1, startupMin: 3, rangeAdd: 26, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.32, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'keita_onetwo' },
        chainLow:    { name: '大穴・前蹄かき上げ', rangeAdd: 30, dmgMult: 1.08, lungeMin: 9.4, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'keita_hoof_scoop' },
        chainFwd:    { name: '最終直線・ギャロップ突進', rangeAdd: 36, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'keita_gallop_rush' },
        heavy2:      { name: '単勝オールイン・大砲ストレート〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 12.6, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.2, fxId: 'keita_allin_straight' },
        comboFinish: { name: 'G1ゴール板・ウイニングスタンプ〆', rangeAdd: 38, dmgMult: 1.28, lungeMin: 11.4, hopVy: -4.2, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.2, fxId: 'keita_winning_stamp' }
    },
    // --- No.06 路地裏の生き字引：ウメ婆（鉄拳風・湯呑み＆木杖＆シルバーカー 7段コンボフル実装） ---
    ume: {
        light:       { name: '湯呑みコップ殴打', rangeAdd: 8 },
        light2:      { name: '熱々番茶・二連湯呑み', rangeAdd: 16, dmgMult: 1.04, fxId: 'ume_tea_splash' },
        light3:      { name: '年季の湯呑みクラッシュ〆', rangeAdd: 24, dmgMult: 1.15, causesKnockdown: true, fxId: 'ume_tea_splash' },
        comboHeavy:  { name: '年季の木杖・横薙ぎ払い', rangeAdd: 30, dmgMult: 1.05, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'ume_cane_sweep' },
        chainLight:  { name: '熱々番茶・湯呑み連打', startupAdd: -1, startupMin: 3, rangeAdd: 26, dmgMult: 1.03, lungeMin: 8.4, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'ume_tea_splash' },
        chainLow:    { name: '木杖フック・すね引っ掛け上げ', rangeAdd: 30, dmgMult: 1.07, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -4.9, fxId: 'ume_cane_hook' },
        chainFwd:    { name: '爆走シルバーカー・歩行器アタック', rangeAdd: 36, dmgMult: 1.10, lungeMin: 12.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'ume_walker_rush' },
        heavy2:      { name: '昭和の喝！・脳天木杖落とし〆', rangeAdd: 34, dmgMult: 1.20, lungeMin: 10.8, pushMult: 1.40, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.2, fxId: 'ume_cane_slam' },
        comboFinish: { name: '極上毒霧・フルスイング杖〆', rangeAdd: 38, dmgMult: 1.27, lungeMin: 11.2, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.0, fxId: 'ume_poison_homerun' }
    },
    // --- No.10 屋台大将：鉄鍋の源さん（鉄拳風・中華鍋＆おたま＆激辛フランベ 7段コンボフル実装） ---
    gensan: {
        light:       { name: 'おたま連打＆熱々スープ浴びせ', rangeAdd: 8 },
        light2:      { name: 'おたま・二連すくい打ち', rangeAdd: 16, dmgMult: 1.04, fxId: 'gensan_ladle_flurry' },
        light3:      { name: '熱々ラー油スープ浴びせ〆', rangeAdd: 24, dmgMult: 1.16, causesKnockdown: true, fxId: 'gensan_chili_splash' },
        lowLight:    { name: '足元ラー油こぼし', rangeAdd: 14, fxId: 'tricky_prop' },
        lowHeavy:    { name: '焦がしラー油すくい', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: '激辛ラーメン突撃', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: '地獄の熱々ラー油浴びせ', rangeAdd: 30, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'gensan_chili_splash' },
        chainLight:  { name: '鉄おたま・高速かき混ぜ連打', startupAdd: -1, startupMin: 3, rangeAdd: 26, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'gensan_ladle_flurry' },
        chainLow:    { name: '中華鍋・強火チャーハン煽り上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'gensan_wok_toss' },
        chainFwd:    { name: '激辛ラーメン・屋台全力突撃', rangeAdd: 36, dmgMult: 1.10, lungeMin: 12.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'gensan_ramen_rush' },
        heavy2:      { name: '赤熱中華鍋・豪快かち割り〆', rangeAdd: 36, dmgMult: 1.22, lungeMin: 11.2, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.4, fxId: 'gensan_wok_slam' },
        comboFinish: { name: '秘伝激辛・大炎上フランベ〆', rangeAdd: 42, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'gensan_flambe_finish' }
    },
    // --- No.11 怪力幼屍：ベイビーゾンビ（鉄拳風・トゲガラガラ＆大包丁＆チェーンソー 7段コンボフル実装） ---
    baby: {
        light:       { name: '怪力幼屍・トゲ鉄球ガラガラ高速連打', startupMin: 3, rangeAdd: 8 },
        light2:      { name: 'トゲ鉄球・だだっ子連打', startupAdd: -1, startupMin: 3, rangeAdd: 16, dmgMult: 1.04, fxId: 'baby_rattle_rush' },
        light3:      { name: 'トゲ鉄球・泣き叫びフルスイング〆', rangeAdd: 24, dmgMult: 1.16, causesKnockdown: true, fxId: 'baby_rattle_rush' },
        comboHeavy:  { name: '大肉切り包丁・横なぎ断ち', rangeAdd: 30, dmgMult: 1.06, lungeMin: 9.6, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'baby_cleaver_sweep' },
        chainLight:  { name: 'トゲ鉄球・ハイハイ高速連打', startupAdd: -1, startupMin: 3, rangeAdd: 26, dmgMult: 1.03, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'baby_rattle_rush' },
        chainLow:    { name: 'おむつスライディング・包丁すくい上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.6, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'baby_cleaver_lift' },
        chainFwd:    { name: '暴走チェーンソー・よちよち突貫', rangeAdd: 36, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'baby_saw_charge' },
        heavy2:      { name: '怪力ジャンプ・ギロチン大包丁〆', rangeAdd: 36, dmgMult: 1.22, lungeMin: 11.4, hopVy: -4.2, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.4, fxId: 'baby_guillotine_drop' },
        comboFinish: { name: '凶器ミキサー・チェーンソー大暴走〆', rangeAdd: 40, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'baby_mixer_finish' }
    },
    // --- No.12 廃缶タコ：ダスト・クラーケン（鉄拳風・吸盤触手＆ドラム缶＆イカスミ 7段コンボフル実装） ---
    kraken: {
        light:       { name: '吸盤タコ触手ウィップ', rangeAdd: 10 },
        light2:      { name: '吸盤タコ触手・二連ムチ', rangeAdd: 18, dmgMult: 1.04, fxId: 'kraken_tentacle_whip' },
        light3:      { name: '吸盤タコ触手・絞め上げ弾き〆', rangeAdd: 28, dmgMult: 1.16, causesKnockdown: true, fxId: 'kraken_tentacle_whip' },
        lowLight:    { name: 'イカスミ足払い', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:    { name: '深海触手スウィープ', rangeAdd: 20, hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: '吸盤触手ラリアット', rangeAdd: 22, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: 'クラーケン・高圧イカスミ噴射', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'kraken_ink_jet' },
        chainLight:  { name: '多脚触手・高速ビンタ連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.4, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'kraken_tentacle_whip' },
        chainLow:    { name: '深海触手・足元巻き上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'kraken_tentacle_lift' },
        chainFwd:    { name: 'ドラム缶ローリング・暴走タックル', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'kraken_can_roll' },
        heavy2:      { name: '廃缶プレス・全力叩き潰し〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, hopVy: -4.2, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'kraken_can_press' },
        comboFinish: { name: '深海の大王・8本触手＆イカスミ嵐〆', rangeAdd: 42, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'kraken_abyss_storm' }
    },
    // --- No.13 骸骨標本：Dr.スカル（鉄拳風・頭蓋骨＆大腿骨＆肋骨ブーメラン 7段コンボフル実装） ---
    drskull: {
        light:       { name: '頭蓋骨ヘッドショット投げ', rangeAdd: 10 },
        light2:      { name: '頭蓋骨・二連スカルショット', rangeAdd: 18, dmgMult: 1.04, fxId: 'drskull_skull_shot' },
        light3:      { name: '頭蓋骨・急所クラッシュ〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'drskull_skull_shot' },
        lowLight:    { name: 'ローリングボーン', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:    { name: '骸骨すね砕き', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: '頭蓋突進タックル', lungeMin: 12.5, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: '大腿骨・横薙ぎボーンクラブ', rangeAdd: 30, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'drskull_club_sweep' },
        chainLight:  { name: '肋骨・高速カチャカチャ連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'drskull_rib_flurry' },
        chainLow:    { name: '骸骨すね砕き・ボーンすくい上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'drskull_bone_lift' },
        chainFwd:    { name: '頭蓋突進・スカルヘッドバット', rangeAdd: 36, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'drskull_head_rush' },
        heavy2:      { name: '大腿骨・全力脳天かち割り〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.4, fxId: 'drskull_club_slam' },
        comboFinish: { name: '解剖学・肋骨ブーメラン大交差〆', rangeAdd: 42, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'drskull_rib_storm' }
    },
    // --- No.14 炎の熱波師：トトノイ親方（鉄拳風・熱波アウフグース＆水風呂昇天 7段コンボフル実装） ---
    totonoi: {
        light:       { name: '熱波アウフグース旋風', rangeAdd: 8, isSaunaHeat: true },
        light2:      { name: '熱波タオル・二連旋風', rangeAdd: 16, dmgMult: 1.04, isSaunaHeat: true, fxId: 'totonoi_towel_spin' },
        light3:      { name: '熱波タオル・爆風フィニッシュ〆', rangeAdd: 24, dmgMult: 1.16, causesKnockdown: true, isSaunaHeat: true, fxId: 'totonoi_towel_spin' },
        comboHeavy:  { name: '灼熱ロウリュ・蒸気スイング', rangeAdd: 30, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, isSaunaHeat: true, fxId: 'totonoi_steam_wave' },
        chainLight:  { name: 'アウフグース・高速タオル連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, isSaunaHeat: true, fxId: 'totonoi_towel_spin' },
        chainLow:    { name: 'サウナストーン・熱気すくい上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, isSaunaHeat: true, fxId: 'totonoi_stone_lift' },
        chainFwd:    { name: '熱波師ダッシュ・灼熱トルネード', rangeAdd: 36, dmgMult: 1.10, lungeMin: 12.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, isSaunaHeat: true, fxId: 'totonoi_heat_rush' },
        heavy2:      { name: '100℃ロウリュ・極熱蒸気爆発〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, isSaunaHeat: true, fxId: 'totonoi_loyly_burst' },
        comboFinish: { name: '極冷・水風呂バケツ＆ととのい昇天〆', rangeAdd: 42, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.0, isSaunaHeat: false, isColdBath: true, fxId: 'totonoi_cold_finish' }
    },
    // --- No.15 呪搬送台：零号室（鉄拳風・キャスター＆油圧ジャッキ＆拘束ベルト壁激突 7段コンボフル実装） ---
    stretcher: {
        light:       { name: 'キャスター車輪スピンひき逃げ', rangeAdd: 8 },
        light2:      { name: 'キャスター・二連暴走スピン', rangeAdd: 16, dmgMult: 1.04, fxId: 'stretcher_wheel_spin' },
        light3:      { name: 'キャスター・急ブレーキ弾き〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'stretcher_wheel_spin' },
        lowLight:    { name: '車輪ひき逃げ', lungeMin: 8.5, fxId: 'tricky_prop' },
        lowHeavy:    { name: 'ストレッチャー足刈り', hitLevel: 'low', causesKnockdown: true, isWallTransport: false, fxId: 'tricky_prop' },
        fwdHeavy:    { name: '暴走緊急搬送', lungeMin: 13.5, hitLevel: 'mid', isWallTransport: true, fxId: 'tricky_prop' },
        comboHeavy:  { name: '病棟激突・ステンレス柵払い', rangeAdd: 30, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, isWallTransport: false, fxId: 'stretcher_rail_sweep' },
        chainLight:  { name: '拘束ベルト・高速ムチ連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'stretcher_belt_flurry' },
        chainLow:    { name: 'ストレッチャー・油圧ジャッキ跳ね上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, isWallTransport: false, fxId: 'stretcher_jack_lift' },
        chainFwd:    { name: '暴走緊急搬送・サイレン突貫', rangeAdd: 36, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, isWallTransport: false, fxId: 'stretcher_siren_rush' },
        heavy2:      { name: 'ステンレス柵・ギロチン壁クラッシュ〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.4, isWallTransport: true, fxId: 'stretcher_guillotine_slam' },
        comboFinish: { name: '緊急搬送・拘束ベルト壁激突クラッシュ〆', rangeAdd: 42, dmgMult: 1.28, lungeMin: 12.2, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.2, isWallTransport: true, fxId: 'stretcher_wall_crash' }
    },
    // --- No.16 増殖菌塊：バクテリア（鉄拳風・伸縮鞭毛＆胞子ドリル＆生命吸収 7段コンボフル実装） ---
    bacteria: {
        light:       { name: 'バクテリア鞭毛・伸縮触手ラッシュ', rangeAdd: 10 },
        light2:      { name: '鞭毛触手・二重毒針突き', rangeAdd: 18, dmgMult: 1.04, fxId: 'bacteria_stinger_rush' },
        light3:      { name: '鞭毛触手・感染スティング〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'bacteria_stinger_rush' },
        lowLight:    { name: '胞子スキャッター', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:    { name: '変異粘液スウィープ', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: 'バイオハザード突進', hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: '群体増殖・捕食触手ラップ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 8.8, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'bacteria_drill_wrap' },
        chainLight:  { name: '鞭毛スパイク・高速毒針連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.4, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'bacteria_stinger_rush' },
        chainLow:    { name: '変異粘液・地下胞子リフト', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'bacteria_slime_lift' },
        chainFwd:    { name: 'バイオハザード・群体コロニー突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'bacteria_colony_rush' },
        heavy2:      { name: '致死性パンデミック・胞子大破裂〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.2, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'bacteria_spore_burst' },
        comboFinish: { name: '寄生触手・生命吸収バイオドレイン〆', rangeAdd: 42, dmgMult: 1.26, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.0, isDrain: true, fxId: 'bacteria_drain_finish' }
    },
    // --- No.17 放射線医：Dr.レントゲン（鉄拳風・シャウカステン盾＆X線透視スキャン 7段コンボフル実装） ---
    roentgen: {
        light:       { name: 'シャウカステン盾バッシュ', rangeAdd: 8 },
        light2:      { name: 'シャウカステン・二連プレート打', rangeAdd: 16, dmgMult: 1.04, fxId: 'roentgen_plate_bash' },
        light3:      { name: '高圧フィルム・反射フラッシュ〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'roentgen_plate_bash' },
        lowLight:    { name: '低周波X線照射', rangeAdd: 20, fxId: 'tricky_prop' },
        lowHeavy:    { name: 'スキャン足払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: 'レントゲン閃光突進', rangeAdd: 26, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: '高電圧・X線スキャンパルス', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, isXrayFlash: true, fxId: 'roentgen_scan_pulse' },
        chainLight:  { name: 'シャウカステン・高速盾連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'roentgen_plate_bash' },
        chainLow:    { name: '低角度スキャン・X線跳ね上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, isXrayFlash: false, fxId: 'roentgen_low_scan' },
        chainFwd:    { name: 'レントゲン閃光・防護服タックル', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, isXrayFlash: false, fxId: 'roentgen_flash_rush' },
        heavy2:      { name: '高線量・レントゲン収束キャノン〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.4, isXrayFlash: true, fxId: 'roentgen_focus_cannon' },
        comboFinish: { name: '全身透視・高線量放射線バースト〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, isXrayFlash: true, fxId: 'roentgen_rad_burst' }
    },
    // --- No.18 信号怪人：トラフィック（鉄拳風・止まれ標識槍＆ガードレール大盾＆赤信号雷撃 7段コンボフル実装） ---
    traffic: {
        light:       { name: '止まれ標識スピア突き', rangeAdd: 10 },
        light2:      { name: '止まれ標識・二連スピア', rangeAdd: 18, dmgMult: 1.04, fxId: 'traffic_spear_flurry' },
        light3:      { name: '一時停止・標識なぎ払い〆', rangeAdd: 28, dmgMult: 1.16, causesKnockdown: true, fxId: 'traffic_spear_flurry' },
        comboHeavy:  { name: 'ガードレール大盾・横薙ぎバッシュ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'traffic_shield_bash' },
        chainLight:  { name: '止まれ標識・高速スピア連突き', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'traffic_spear_flurry' },
        chainLow:    { name: '標識ポール・足元すくい跳ね上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'traffic_pole_lift' },
        chainFwd:    { name: '青信号全開・ガードレール突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'traffic_green_rush' },
        heavy2:      { name: '一時停止無視・標識スピア叩き割り〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'traffic_spear_slam' },
        comboFinish: { name: '強制赤信号・違反取締り雷撃〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'traffic_red_bolt' }
    },
    // --- No.19 カジノ機：スロット・ジャック（鉄拳風・メダル散弾＆巨大レバー＆777大放出 7段コンボフル実装） ---
    slotjack: {
        light:       { name: 'メダルマシンガン射出', rangeAdd: 8 },
        light2:      { name: 'メダルバースト・二連射', rangeAdd: 16, dmgMult: 1.04, fxId: 'slotjack_medal_burst' },
        light3:      { name: 'ミリオンコイン・高速掃射〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'slotjack_medal_burst' },
        lowLight:    { name: '小銭バラマキ', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:    { name: '777ジャックポット払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: 'レバーオン突撃', hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: 'ゴールドラッシュ・コイン散弾', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'slotjack_coin_spread' },
        chainLight:  { name: '高速ベット・メダルマシンガン連射', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'slotjack_medal_burst' },
        chainLow:    { name: '777ジャックポット・下段コイン噴水', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'slotjack_coin_geyser' },
        chainFwd:    { name: 'レバーオン・フルスピード突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'slotjack_lever_rush' },
        heavy2:      { name: '巨大スロットレバー・大抽選かち割り〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'slotjack_lever_slam' },
        comboFinish: { name: '777フィーバー・ジャックポット大放出〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'slotjack_jackpot_finish' }
    },
    // --- No.20 医療メカ：パルス・ロボ（鉄拳風・スタンパドル＆超磁力＆360J除細動 7段コンボフル実装） ---
    pulserobo: {
        light:       { name: 'スタンパドル・電撃連打', rangeAdd: 8 },
        light2:      { name: 'スタンパドル・二連チャージ', rangeAdd: 16, dmgMult: 1.04, fxId: 'pulserobo_spark_flurry' },
        light3:      { name: '高圧パルス・電撃ブロー〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'pulserobo_spark_flurry' },
        lowLight:    { name: '磁力パルス放電', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:    { name: '磁気レールスウィープ', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: '電磁ブースター突進', lungeMin: 12.5, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: '電磁レールガン・パルス衝撃波', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'pulserobo_rail_pulse' },
        chainLight:  { name: 'スタンパドル・高速スパーク連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'pulserobo_spark_flurry' },
        chainLow:    { name: '超磁力・磁気リフトアッパー', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'pulserobo_mag_lift' },
        chainFwd:    { name: '電磁ブースター・緊急搬送突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'pulserobo_booster_rush' },
        heavy2:      { name: '高圧マグネット・超電磁アッパー〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.2, fxId: 'pulserobo_mag_upper' },
        comboFinish: { name: '360J除細動・ハイボルテージ大放電〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'pulserobo_defib_finish' }
    },
    // --- No.21 透明怪異：ファントム（鉄拳風・不可視霊波＆空間リフト＆異次元斬り 7段コンボフル実装） ---
    phantom: {
        light:       { name: '不可視・霊波パルス', rangeAdd: 10 },
        light2:      { name: '霊波・二重残像パルス', rangeAdd: 18, dmgMult: 1.04, fxId: 'phantom_ghost_flurry' },
        light3:      { name: '幻影ショック・空間斬り〆', rangeAdd: 28, dmgMult: 1.16, causesKnockdown: true, fxId: 'phantom_ghost_flurry' },
        lowLight:    { name: '幻影カードスライス', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:    { name: 'シルクハットトリック', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: 'ミステリアスワープ斬り', lungeMin: 13.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: 'ファントム・イリュージョン波動', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'phantom_illusion_wave' },
        chainLight:  { name: '不可視連撃・高速霊波スラッシュ', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'phantom_ghost_flurry' },
        chainLow:    { name: 'シルクハット・足元空間リフト', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'phantom_rift_lift' },
        chainFwd:    { name: 'ミステリアス・残像ワープ斬り', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'phantom_warp_slash' },
        heavy2:      { name: '真空・極大霊波ギロチン〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'phantom_vacuum_blade' },
        comboFinish: { name: '異次元崩壊・ファントムディメンション〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'phantom_dim_finish' }
    },
    // --- No.22 影道化師：ドッペル（鉄拳風・影分身＆パントマイム壁＆カミソリトランプ 7段コンボフル実装） ---
    doppel: {
        light:       { name: 'カミソリトランプ・シャドウ2連射', rangeAdd: 10 },
        light2:      { name: '影分身・交差トランプ連射', rangeAdd: 18, dmgMult: 1.04, fxId: 'doppel_card_flurry' },
        light3:      { name: 'カミソリトランプ・3連スラッシュ〆', rangeAdd: 28, dmgMult: 1.16, causesKnockdown: true, fxId: 'doppel_card_flurry' },
        lowLight:    { name: '影分身ローキック', rangeAdd: 14, fxId: 'tricky_prop' },
        lowHeavy:    { name: 'ミラージュ足払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: 'ドッペルミラー突進', lungeMin: 12.5, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: 'パントマイム・見えない壁押し込み', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'doppel_mime_wall' },
        chainLight:  { name: '影分身・同時カード連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'doppel_card_flurry' },
        chainLow:    { name: 'ミラージュ・影すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'doppel_shadow_lift' },
        chainFwd:    { name: 'ドッペルミラー・二重突進斬り', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'doppel_mirror_rush' },
        heavy2:      { name: '見えない壁・ガラス大粉砕〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'doppel_wall_shatter' },
        comboFinish: { name: '影分身挟撃・ミラーフィニッシュ〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'doppel_twin_finish' }
    },
    // --- No.23 超ビルダー：ギガ・パンプ（鉄拳風・マッスルポージング＆剛腕＆1000kgダンベル 7段コンボフル実装） ---
    gigapump: {
        light:       { name: 'マッスル・ダブルバイセップス衝撃波', rangeAdd: 8 },
        light2:      { name: 'サイドチェスト・剛腕フック', rangeAdd: 16, dmgMult: 1.04, fxId: 'gigapump_flex_wave' },
        light3:      { name: 'モストマスキュラー・大胸筋衝撃〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'gigapump_flex_wave' },
        comboHeavy:  { name: 'プロテインシェイカー・剛腕ラリアット', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'gigapump_lariat' },
        chainLight:  { name: 'マッスルポージング・高速連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'gigapump_flex_wave' },
        chainLow:    { name: '1000kgダンベル・デッドリフト上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'gigapump_dumbbell_lift' },
        chainFwd:    { name: 'フルパンプ・鋼鉄ショルダータックル', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'gigapump_shoulder_rush' },
        heavy2:      { name: 'ギガハンマー・両腕ダブルスレッジ〆', rangeAdd: 38, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'gigapump_double_slam' },
        comboFinish: { name: '1000kgダンベル・マッスル大噴火〆', rangeAdd: 44, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'gigapump_eruption_finish' }
    },
    // --- No.24 古時計：クロノス（鉄拳風・秒針フェンシング＆黄金振り子＆時空歯車 7段コンボフル実装） ---
    chronos: {
        light:       { name: '秒針・高速フェンシング突き', rangeAdd: 10 },
        light2:      { name: '分針＆秒針・二重針刺突', rangeAdd: 18, dmgMult: 1.04, fxId: 'chronos_needle_rush' },
        light3:      { name: '12時の一閃・クロッククロス〆', rangeAdd: 28, dmgMult: 1.16, causesKnockdown: true, fxId: 'chronos_needle_rush' },
        comboHeavy:  { name: '黄金ギロチン振り子・横薙ぎ', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'chronos_pendulum_sweep' },
        chainLight:  { name: '加速時計・高速秒針連突き', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'chronos_needle_rush' },
        chainLow:    { name: '逆回転歯車・時間巻き戻し上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'chronos_gear_lift' },
        chainFwd:    { name: '時空加速・クロノスダッシュ突き', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'chronos_time_rush' },
        heavy2:      { name: '大振り子・ギロチン断罪落とし〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'chronos_guillotine_drop' },
        comboFinish: { name: '時空歯車・エターナルクロック崩壊〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'chronos_clock_finish' }
    },
    // --- No.25 自販機怪獣：暴走自販機（鉄拳風・熱冷缶＆800kgプレス＆777大噴火 7段コンボフル実装） ---
    vending: {
        light:       { name: '空き缶マシンガン連射', rangeAdd: 10 },
        light2:      { name: 'スチール缶・二連高速射出', rangeAdd: 18, dmgMult: 1.04, fxId: 'vending_can_flurry' },
        light3:      { name: 'お釣り爆発・空き缶バースト〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'vending_can_flurry' },
        lowLight:    { name: '低速スチール缶射出', rangeAdd: 20, fxId: 'tricky_prop' },
        lowHeavy:    { name: '取り出し口ショック', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: 'お釣りなし暴走突進', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: 'ホット＆コールド・熱冷交互連射', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, isThermalCan: true, fxId: 'vending_thermal_shot' },
        chainLight:  { name: '取り出し口・高速缶マシンガン', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'vending_can_flurry' },
        chainLow:    { name: '取り出し口・氷結缶アッパー射出', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, isThermalCan: true, fxId: 'vending_ice_lift' },
        chainFwd:    { name: 'お釣りなし・800kg暴走突進', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, isThermalCan: false, fxId: 'vending_body_rush' },
        heavy2:      { name: '重量800kg・自販機プレス叩き潰し〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, hopVy: -4.2, pushMult: 1.45, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, isThermalCan: true, fxId: 'vending_press_slam' },
        comboFinish: { name: '当たり777・熱冷爆裂缶大噴火〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, isThermalCan: true, fxId: 'vending_777_eruption' }
    },
    // --- No.26 開かずの怪異：ロッカー404（鉄拳風・404鉄扉＆スリット紅眼＆異空間封印 7段コンボフル実装） ---
    locker404: {
        light2:      { name: '404鉄扉・二連挟み打ち', rangeAdd: 16, dmgMult: 1.04, fxId: 'locker404_door_snap' },
        light3:      { name: '強制エラー・404ドア叩き〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'locker404_door_snap' },
        comboHeavy:  { name: '鉄扉フルオープン・暗黒手首スイング', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'locker404_door_swing' },
        chainLight:  { name: 'スリット覗き・紅眼高速引っ掻き', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'locker404_slit_claw' },
        chainLow:    { name: '404番底・遺失物すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'locker404_lost_lift' },
        chainFwd:    { name: '404 Not Found・ノイズ転送突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'locker404_glitch_rush' },
        heavy2:      { name: '開かずの鉄扉・強制ギロチン閉鎖〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'locker404_door_guillotine' },
        comboFinish: { name: '404番収納・異空間ロッカー封印〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'locker404_void_seal' }
    },
    // --- No.29 8bit勇者：ドット・ブレイバー（鉄拳風・ドットソード＆ピクセル盾＆8bit魔法 7段コンボフル実装） ---
    bitbraver: {
        light2:      { name: 'ドットソード・二連斬り', rangeAdd: 16, dmgMult: 1.04, fxId: 'bitbraver_pixel_slash' },
        light3:      { name: 'かいしんの いちげき！〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'bitbraver_pixel_slash' },
        comboHeavy:  { name: 'ピクセルシールド・バッシュ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'bitbraver_shield_bash' },
        chainLight:  { name: '8bit連撃・はやぶさドット斬り', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'bitbraver_pixel_slash' },
        chainLow:    { name: 'ドットソード・下段ピクセル斬り上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'bitbraver_pixel_lift' },
        chainFwd:    { name: 'レベルアップ・ドットダッシュ突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'bitbraver_dash_thrust' },
        heavy2:      { name: '8bitギガデイン・ピクセル落雷〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'bitbraver_8bit_bolt' },
        comboFinish: { name: '伝説のカセット・8bit勇者ブレード〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'bitbraver_hero_finish' }
    },
    // --- No.30 ご当地着ぐるみ：モフモフ（鉄拳風・もふもふ体当たり＆激怒突進＆暗黒チャック 7段コンボフル実装） ---
    mofumofu: {
        light2:      { name: 'もふもふパンチ・二連ぺちぺち', rangeAdd: 16, dmgMult: 1.04, fxId: 'mofumofu_fluff_rush' },
        light3:      { name: 'ゆるキャラの鉄拳・もふもふブロー〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'mofumofu_fluff_rush' },
        comboHeavy:  { name: 'もふもふ・ご当地ヒップアタック', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'mofumofu_hip_bump' },
        chainLight:  { name: 'ふわふわ連打・高速肉球ラッシュ', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'mofumofu_fluff_rush' },
        chainLow:    { name: '綿ぼこり・下段もふもふ跳ね上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'mofumofu_fluff_lift' },
        chainFwd:    { name: '撮影禁止ッ!!・激怒もふもふ突進', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'mofumofu_rage_rush' },
        heavy2:      { name: '背中を見るなッ!!・暗黒チャック斬撃〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'mofumofu_zipper_slash' },
        comboFinish: { name: 'チャック全開・謎の中身解放クラッシュ〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'mofumofu_zipper_finish' }
    },
    // --- No.32 鉄壁の亀戦士：甲羅丸（鉄拳風・亀甲剛拳＆高速甲羅スピン＆トルネード甲羅 7段コンボフル実装） ---
    kouramaru: {
        light2:      { name: '亀甲拳・二連ナックル', rangeAdd: 16, dmgMult: 1.04, fxId: 'kouramaru_knuckle_combo' },
        light3:      { name: '鉄壁の亀甲・剛拳ブロー〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'kouramaru_knuckle_combo' },
        comboHeavy:  { name: '亀甲甲羅・ショルダースマッシュ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'kouramaru_shell_bash' },
        chainLight:  { name: '重甲連撃・高速亀甲パンチ', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'kouramaru_knuckle_combo' },
        chainLow:    { name: '低空甲羅スピン・足元跳ね上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'kouramaru_spin_lift' },
        chainFwd:    { name: '高速甲羅ローリング・弾丸突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'kouramaru_shell_roll' },
        heavy2:      { name: '亀甲落とし・ダイビング甲羅プレス〆', rangeAdd: 38, dmgMult: 1.23, lungeMin: 11.4, hopVy: -4.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'kouramaru_shell_press' },
        comboFinish: { name: '鉄壁無双・超回転トルネード甲羅〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 12.0, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'kouramaru_tornado_finish' }
    },
    // --- No.33 爆音メタラー：ヘル・シュレッド（鉄拳風・爆音ギターリフ＆アンプ爆砕＆デスボイス 7段コンボフル実装） ---
    hellshred: {
        light2:      { name: '爆音リフ・二連ピック弾き', rangeAdd: 16, dmgMult: 1.04, fxId: 'hellshred_riff_slash' },
        light3:      { name: '地獄のチョーキング・衝撃〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'hellshred_riff_slash' },
        comboHeavy:  { name: 'エレキギター・横薙ぎクラッシュ', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'hellshred_guitar_swing' },
        chainLight:  { name: '超速タッピング・高速リフ連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'hellshred_riff_slash' },
        chainLow:    { name: '低音ベース・アースクエイク煽り', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'hellshred_bass_lift' },
        chainFwd:    { name: 'ヘッドバンギング・爆音ステージダイブ', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'hellshred_stage_dive' },
        heavy2:      { name: 'ギター粉砕・アンプ大爆発叩き割り〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'hellshred_guitar_smash' },
        comboFinish: { name: 'デスボイス・地獄のアンコール爆音〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.5, fxId: 'hellshred_encore_finish' }
    },
    // --- No.34 鬼軍曹：クロガネ（鉄拳風・CQC＆閃光手榴弾＆銃剣突撃＆戦車砲斉射 7段コンボフル実装） ---
    kurogane: {
        light2:      { name: '軍隊格闘・二連タックルナイフ', rangeAdd: 16, dmgMult: 1.04, fxId: 'kurogane_cqc_slash' },
        light3:      { name: '鬼軍曹・根性叩き直しエルボー〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'kurogane_cqc_slash' },
        comboHeavy:  { name: 'ライフル銃床・制圧ボディバッシュ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'kurogane_rifle_bash' },
        chainLight:  { name: 'CQC近接戦・高速コンバット連撃', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'kurogane_cqc_slash' },
        chainLow:    { name: '閃光手榴弾・足元起爆リフト', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'kurogane_grenade_lift' },
        chainFwd:    { name: '戦場突貫・銃剣バヨネット突撃', rangeAdd: 40, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'kurogane_bayonet_rush' },
        heavy2:      { name: '制圧射撃・バズーカ直撃砲撃〆', rangeAdd: 42, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'kurogane_bazooka_blast' },
        comboFinish: { name: '全火力一点集中・戦車砲大斉射〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'kurogane_artillery_finish' }
    },
    // --- No.35 3分厳守の出前娘：カリン（鉄拳風・おかもち＆ママチャリウィリー＆爆走配達 7段コンボフル実装） ---
    karin: {
        light2:      { name: 'おかもち・二連スピード運び', rangeAdd: 16, dmgMult: 1.04, fxId: 'karin_tray_flurry' },
        light3:      { name: 'へいお待ち!!・おかもちアタック〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'karin_tray_flurry' },
        comboHeavy:  { name: '熱々ラーメン・おかもち横払い', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'karin_okamoji_swing' },
        chainLight:  { name: 'レンゲ＆箸・3分厳守の高速連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'karin_tray_flurry' },
        chainLow:    { name: 'ママチャリ前輪・ウィリー跳ね上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.4, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'karin_wheelie_lift' },
        chainFwd:    { name: '配達料タダ!!・ママチャリ全開突進', rangeAdd: 40, dmgMult: 1.10, lungeMin: 13.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'karin_bike_dash' },
        heavy2:      { name: '急ブレーキ・おかもちドリフト叩きつけ〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.6, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'karin_drift_slam' },
        comboFinish: { name: '特盛出前完了!!・ママチャリ爆走フィニッシュ〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 12.2, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'karin_delivery_finish' }
    },
    // --- No.36 暴走レトロOS：エラー98（鉄拳風・警告ダイアログ＆未保存削除＆ブルースクリーン 7段コンボフル実装） ---
    error98: {
        light2:      { name: 'ウィンドウ複製・二連ポップアップ', rangeAdd: 16, dmgMult: 1.04, fxId: 'error98_popup_slash' },
        light3:      { name: '応答なし・警告ダイアログ連打〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'error98_popup_slash' },
        comboHeavy:  { name: 'エラーウィンドウ・強制クラッシュ押し', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'error98_dialog_bash' },
        chainLight:  { name: '連続警告音・高速[×]ボタン連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'error98_popup_slash' },
        chainLow:    { name: '未保存データ削除・ごみ箱すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'error98_trash_lift' },
        chainFwd:    { name: '無限エラー増殖・フリーズ突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'error98_cascade_rush' },
        heavy2:      { name: '重大な例外・真っ赤な致命的エラー〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'error98_fatal_slam' },
        comboFinish: { name: 'ブルースクリーン・強制シャットダウン〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'error98_bsod_finish' }
    },
    // --- No.37 タイムセール主婦：サチコ（鉄拳風・特売長ネギ＆買い物カゴ＆半額シール 7段コンボフル実装） ---
    sachiko: {
        light2:      { name: '特売長ネギ・二連チョップ', rangeAdd: 16, dmgMult: 1.04, fxId: 'sachiko_leek_flurry' },
        light3:      { name: '長ネギ一閃・タイムセール勝ち取り〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'sachiko_leek_flurry' },
        comboHeavy:  { name: '山盛り買い物カゴ・ボディスマッシュ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'sachiko_basket_bash' },
        chainLight:  { name: '半額シール・高速ぺたぺた連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'sachiko_sticker_rush' },
        chainLow:    { name: 'エコバッグ・特売パックすくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'sachiko_bag_lift' },
        chainFwd:    { name: '開店ダッシュ・ショッピングカート突進', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'sachiko_cart_rush' },
        heavy2:      { name: '定価3倍許さない!!・特大買い物カゴ落とし〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'sachiko_basket_slam' },
        comboFinish: { name: '全品50%OFF!!・極大『半額』シール圧殺〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'sachiko_halfprice_finish' }
    },
    // --- No.39 社畜サラリーマン：タナカ（鉄拳風・名刺＆ビジネスバッグ＆終電＆有給覚醒 7段コンボフル実装） ---
    tanaka: {
        light2:      { name: '名刺カッター・二連スラッシュ', rangeAdd: 16, dmgMult: 1.04, fxId: 'tanaka_card_slash' },
        light3:      { name: '定時退社願望・革靴キック〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'tanaka_card_slash' },
        comboHeavy:  { name: 'ビジネスバッグ・重役スマッシュ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'tanaka_bag_smash' },
        chainLight:  { name: '徹夜キーボード・高速タイプ連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'tanaka_key_flurry' },
        chainLow:    { name: '未保存エクセル・紙束すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'tanaka_paper_lift' },
        chainFwd:    { name: '23:55終電・駆け込み乗車突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'tanaka_train_rush' },
        heavy2:      { name: 'サービス残業拒否・有給申請スタンプ〆', rangeAdd: 38, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'tanaka_paidleave_slam' },
        comboFinish: { name: '24:00有給覚醒・強制退社ブチギレ〆', rangeAdd: 44, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'tanaka_overtime_finish' }
    },
    // --- No.40 無声映画の怪人：シネマ・ノワール（鉄拳風・フィルム帯＆カチンコ＆逆再生＆THE END 7段コンボフル実装） ---
    cinemanoir: {
        light2:      { name: 'フィルムテープ・二連ムチ斬り', rangeAdd: 18, dmgMult: 1.04, fxId: 'cinemanoir_film_whip' },
        light3:      { name: 'カット!!・カチンコ挟み撃ち〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'cinemanoir_clapper_slam' },
        comboHeavy:  { name: 'モノクロ銀幕・フィルムロール薙ぎ', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'cinemanoir_reel_sweep' },
        chainLight:  { name: '早送りコマ送り・残像ステップ連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'cinemanoir_film_whip' },
        chainLow:    { name: '2秒前逆再生・リワインドすくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'cinemanoir_rewind_lift' },
        chainFwd:    { name: 'スポットライト・名場面クローズアップ突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'cinemanoir_spotlight_rush' },
        heavy2:      { name: 'NGテイク!!・巨大カチンコ断罪〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'cinemanoir_clapper_slam' },
        comboFinish: { name: '完(THE END)・モノクロ終幕フィルム封印〆', rangeAdd: 46, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'cinemanoir_theend_finish' }
    },
    // --- No.41 爆レスLIVEアイドル：メロ（鉄拳風・極太サイリウム＆オタ芸＆爆レスLIVE 7段コンボフル実装） ---
    melo: {
        light2:      { name: '極太サイリウム・二連キラキラ振り', rangeAdd: 16, dmgMult: 1.04, fxId: 'melo_glowstick_flurry' },
        light3:      { name: 'アイドルウィンク・ハート爆レス〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'melo_glowstick_flurry' },
        comboHeavy:  { name: 'オタ芸・ロマンス横薙ぎサイリウム', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'melo_romance_swing' },
        chainLight:  { name: '超高速推しコール・サイリウム連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'melo_glowstick_flurry' },
        chainLow:    { name: 'サンダースネイク・極太ペンライト上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'melo_snake_lift' },
        chainFwd:    { name: 'ファンサ全開・爆レスステージ突進', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'melo_fanservice_rush' },
        heavy2:      { name: '神コール!!・極太サイリウムX字斬り〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'melo_cross_glow' },
        comboFinish: { name: '満員御礼☆・爆レスLIVEスーパーフィナーレ〆', rangeAdd: 46, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'melo_live_finish' }
    },
    // --- No.42 バズ姫インフルエンサー：ミラ（鉄拳風・自撮り棒＆いいね連射＆無加工晒し＆100万再生バズ 7段コンボフル実装） ---
    mira: {
        light2:      { name: '自撮り棒・二連映えスナップ', rangeAdd: 16, dmgMult: 1.04, fxId: 'mira_selfie_snap' },
        light3:      { name: '盛れフィルター・ハート爆撃〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'mira_selfie_snap' },
        comboHeavy:  { name: 'リングライト・超輝度フラッシュ打ち', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'mira_ringlight_flash' },
        chainLight:  { name: 'いいね♡連打・高速タップラッシュ', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'mira_like_barrage' },
        chainLow:    { name: '縦長スマホ・ローアングル煽り撮り', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'mira_angle_lift' },
        chainFwd:    { name: 'コラボ生配信・突撃インタビューダッシュ', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'mira_live_rush' },
        heavy2:      { name: '無加工リアル撮影!!・強制フィルター解除〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'mira_unfiltered_slam' },
        comboFinish: { name: '100万再生バズ爆発!!・トレンド1位フィニッシュ〆', rangeAdd: 46, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'mira_viral_finish' }
    },
    // --- No.43 泥だらけの高校球児：剛速球・マサキ（鉄拳風・165km/h剛速球＆ヘッドスライディング＆満塁ホームラン 7段コンボフル実装） ---
    masaki: {
        light2:      { name: '金属バット・二連バント打ち', rangeAdd: 16, dmgMult: 1.04, fxId: 'masaki_bat_combo' },
        light3:      { name: 'ライナー強襲・クリーンヒット〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'masaki_bat_combo' },
        comboHeavy:  { name: '165km/h・渾身剛速球ストレート', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'masaki_fastball_shot' },
        chainLight:  { name: '千本ノック・高速素振り連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'masaki_bat_combo' },
        chainLow:    { name: '甲子園の土・ヘッドスライディング上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.6, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'masaki_slide_lift' },
        chainFwd:    { name: '盗塁ダッシュ・全力ベース突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'masaki_steal_rush' },
        heavy2:      { name: '場外弾!!・特大フルスイングかち割り〆', rangeAdd: 42, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'masaki_bat_crush' },
        comboFinish: { name: '九回裏ツーアウト満塁!!・サヨナラ逆転ホームラン〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 12.0, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'masaki_homerun_finish' }
    },
    // --- No.44 入れ子怪人：マトリョーナ（鉄拳風・外殻脱皮＆極小ドール連撃＆5連マトリョーシカ行進 7段コンボフル実装） ---
    matryona: {
        light2:      { name: 'パカッと開閉・二連外殻アタック', rangeAdd: 16, dmgMult: 1.04, fxId: 'matryona_shell_pop' },
        light3:      { name: '入れ子トリック・外殻挟み打ち〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'matryona_shell_pop' },
        comboHeavy:  { name: '特大外殻・パカッと頭突きクラッシュ', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'matryona_shell_bash' },
        chainLight:  { name: '極小ドール・超高速プチ連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'matryona_mini_flurry' },
        chainLow:    { name: '脱皮ジャンプ・下段入れ子すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'matryona_molt_lift' },
        chainFwd:    { name: '高速ローリング・入れ子スピン突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'matryona_doll_spin' },
        heavy2:      { name: '大外殻ドロップ・マトリョーシカ封印〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'matryona_shell_drop' },
        comboFinish: { name: '五重入れ子解放!!・マトリョーシカ大行進〆', rangeAdd: 46, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'matryona_parade_finish' }
    },
    // --- No.45 闇医者：Dr.ゲノム（鉄拳風・闇メス＆変異アンプル＆キメラ0号 7段コンボフル実装） ---
    drgenom: {
        light2:      { name: '闇メス・二連切開', rangeAdd: 16, dmgMult: 1.04, fxId: 'drgenom_scalpel_flurry' },
        light3:      { name: '麻酔なしオペ・十字切開〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'drgenom_scalpel_flurry' },
        comboHeavy:  { name: '変異アンプル・遺伝子注入打ち', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'drgenom_dna_inject' },
        chainLight:  { name: 'キメラ0号・高速野獣引っ掻き', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'drgenom_chimera_claw' },
        chainLow:    { name: '解剖テーブル・標本すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'drgenom_table_lift' },
        chainFwd:    { name: 'キメラ0号突貫・暴走捕食ダッシュ', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'drgenom_chimera_rush' },
        heavy2:      { name: '極太試験管・変異劇薬クラッシュ〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.6, fxId: 'drgenom_serum_slam' },
        comboFinish: { name: '狂気MAX!!・キメラ0号完全解放オペ〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'drgenom_chimera_finish' }
    },
    // --- No.46 玉乗り道化師：サーカス・ジョーカー（鉄拳風・ジャグリング＆びっくり箱＆火の輪＆ファイヤーサーカス 7段コンボフル実装） ---
    circusjoker: {
        light2:      { name: 'ジャグリングピン二連', rangeAdd: 16, dmgMult: 1.04, fxId: 'circusjoker_pin_flurry' },
        light3:      { name: '特大ピエロハンマー〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'circusjoker_hammer_relay' },
        comboHeavy:  { name: 'サーカス・クラッシュ（ハンマー中継）', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'circusjoker_hammer_relay' },
        chainLight:  { name: 'ジャグリングピン・高速クルクル連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'circusjoker_pin_flurry' },
        chainLow:    { name: 'びっくり箱・バネ飛び出しアッパー', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'circusjoker_jackbox_lift' },
        chainFwd:    { name: '玉乗りロケット・火の輪くぐり突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'circusjoker_firehoop_rush' },
        heavy2:      { name: 'カオスランダム・導火線ボム大炸裂〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'circusjoker_bomb_slam' },
        comboFinish: { name: '笑顔崩壊・ファイヤーサーカス大爆破〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'circusjoker_firecircus_finish' }
    },
    // --- No.47 ファンキー僧侶：DJ和尚（鉄拳風・爆音木魚ビート＆除夜の鐘ドロップ＆不動明王顕現 7段コンボフル実装） ---
    mokugyo: {
        light2:      { name: '木魚ビート・二連ポクポク打', rangeAdd: 16, dmgMult: 1.04, fxId: 'mokugyo_beat_flurry' },
        light3:      { name: 'ファンキー読経・音波チョップ〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'mokugyo_beat_flurry' },
        comboHeavy:  { name: '爆音木魚・重低音スクラッチ打ち', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'mokugyo_scratch_wave' },
        chainLight:  { name: '煩悩浄化・高速108ビート連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'mokugyo_beat_flurry' },
        chainLow:    { name: '錫杖DJ・煩悩すくい上げドロップ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'mokugyo_staff_lift' },
        chainFwd:    { name: '爆音読経・ターンテーブル突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'mokugyo_turntable_rush' },
        heavy2:      { name: '除夜の鐘ドロップ・108連打重低音〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'mokugyo_bell_drop' },
        comboFinish: { name: '不動明王顕現!!・紅蓮成仏ファイナルドロップ〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'mokugyo_myoo_finish' }
    },
    // --- No.48 呪いの人形師：パペット・マエストロ（鉄拳風・操り糸＆木彫りギニョール＆主客逆転 7段コンボフル実装） ---
    puppetmaestro: {
        light2:      { name: '木彫りビンタ二連', rangeAdd: 16, dmgMult: 1.04, fxId: 'puppetmaestro_wood_flurry' },
        light3:      { name: 'クロスバー叩きつけ〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'puppetmaestro_crossbar_slam' },
        comboHeavy:  { name: '人形劇・操り糸スイング中継', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'puppetmaestro_string_sweep' },
        chainLight:  { name: 'ギニョール・高速カタカタ連噛み', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.03, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'puppetmaestro_wood_flurry' },
        chainLow:    { name: '操り糸・足元吊り上げリフト', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'puppetmaestro_string_lift' },
        chainFwd:    { name: '腹話術・ギニョール突貫ダッシュ', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'puppetmaestro_doll_rush' },
        heavy2:      { name: 'クロスバー・呪いの断頭台落とし〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'puppetmaestro_crossbar_slam' },
        comboFinish: { name: '主客逆転!!・呪いの木偶大傀儡劇〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'puppetmaestro_cursed_finish' }
    },
    // --- No.49 地下配管工：マンホールジャック（鉄拳風・鉄マンホール蓋＆高圧蒸気＆下水道ワニ 7段コンボフル実装） ---
    manhole: {
        light2:      { name: '鉄マンホール・二連シールド打ち', rangeAdd: 16, dmgMult: 1.04, fxId: 'manhole_wrench_rush' },
        light3:      { name: '地下配管工・モンキーレンチ強打〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'manhole_lid_swing' },
        comboHeavy:  { name: '鉄マンホール蓋・横薙ぎディスク', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'manhole_lid_swing' },
        chainLight:  { name: '配管スパナ・高速ボルト締め連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'manhole_wrench_rush' },
        chainLow:    { name: '地下蒸気配管・高圧スチーム噴射上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'manhole_steam_lift' },
        chainFwd:    { name: '鉄蓋サーフィン・下水道突貫ダッシュ', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'manhole_surf_rush' },
        heavy2:      { name: 'マンホール落とし・鉄蓋ギロチン封印〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'manhole_lid_slam' },
        comboFinish: { name: '蒸気暴発＆下水道ワニ!!・噛み砕き大噴火〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'manhole_gator_finish' }
    },
    // --- No.50 カジノ女帝：ルーレット・クイーン（鉄拳風・トランプ斬＆カジノチップ＆VIPルーレット 7段コンボフル実装） ---
    roulettequeen: {
        light2:      { name: 'カジノチップ連弾', rangeAdd: 16, dmgMult: 1.04, fxId: 'roulettequeen_chip_flurry' },
        light3:      { name: 'ルーレットエッジ斬り上げ〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'roulettequeen_edge_sweep' },
        comboHeavy:  { name: 'ロイヤル・フラッシュ中継斬', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'roulettequeen_edge_sweep' },
        chainLight:  { name: 'ダイヤ＆スペード・高速トランプ連斬', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'roulettequeen_chip_flurry' },
        chainLow:    { name: 'カジノチップ・足元タワー跳ね上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'roulettequeen_chip_lift' },
        chainFwd:    { name: '赤か黒か!!・VIPヒールステップ突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'roulettequeen_vip_rush' },
        heavy2:      { name: '運命のルーレット盤・大回転エッジ斬〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'roulettequeen_wheel_slam' },
        comboFinish: { name: 'ALL IN 00!!・VIP女帝ジャックポット〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'roulettequeen_allin_finish' }
    },
    // --- No.51 紅海賊団の大船長：カニビアン（鉄拳風・4本腕カトラス＆ハサミ＆二丁拳銃＆沸騰大砲 7段コンボフル実装） ---
    kanibbean: {
        light2:      { name: 'カトラス二連斬り', rangeAdd: 16, dmgMult: 1.04, fxId: 'kanibbean_flintlock_rush' },
        light3:      { name: '紅海賊・大ハサミ挟み撃ち〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'kanibbean_claw_crush' },
        comboHeavy:  { name: '4本腕・カトラス＆ハサミ連撃中継', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'kanibbean_claw_crush' },
        chainLight:  { name: '二丁フリントロック・高速連射', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'kanibbean_flintlock_rush' },
        chainLow:    { name: '海賊錨フック・甲板すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'kanibbean_anchor_lift' },
        chainFwd:    { name: '紅海賊団・大砲推進突貫ダッシュ', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'kanibbean_cannon_rush' },
        heavy2:      { name: '大ハサミ・純金も断つ真っ二つ斬り〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'kanibbean_claw_guillotine' },
        comboFinish: { name: '沸騰キャプテン覚醒!!・大砲全門一斉砲撃〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'kanibbean_boiled_finish' }
    },
    // --- No.52 観測者グレイ：ゼータ00（鉄拳風・サーチライト＆トラクタービーム＆マザーシップ襲来 7段コンボフル実装） ---
    zeta00: {
        light2:      { name: 'エイリアン・二連プラズマ光線', rangeAdd: 16, dmgMult: 1.04, fxId: 'zeta00_plasma_flurry' },
        light3:      { name: '強制観測・サーチライト照射〆', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'zeta00_searchlight_pulse' },
        comboHeavy:  { name: 'UFOサーチライト・照準ロック衝撃波', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'zeta00_searchlight_pulse' },
        chainLight:  { name: '宇宙通信・高速プラズマ連射', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'zeta00_plasma_flurry' },
        chainLow:    { name: 'トラクタービーム・無重力吸引リフト', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'zeta00_tractor_lift' },
        chainFwd:    { name: '未確認飛行物体・亜光速UFO突貫', rangeAdd: 40, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'zeta00_ufo_rush' },
        heavy2:      { name: '検体回収・アブダクション落下落とし〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'zeta00_abduct_drop' },
        comboFinish: { name: '臨界観測!!・マザーシップ軌道砲撃〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'zeta00_mothership_finish' }
    },
    // --- No.53 路地裏の漫才師：サンパチ（鉄拳風・38マイク＆極太ハリセン＆客席爆笑＆赤ランプ覚醒 7段コンボフル実装） ---
    sanpachi: {
        light2:      { name: 'なんでやねん連撃', rangeAdd: 16, dmgMult: 1.04, fxId: 'sanpachi_tsukkomi_flurry' },
        light3:      { name: 'どつきハリセン・フィニッシュ', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'sanpachi_harisen_relay' },
        comboHeavy:  { name: '黄金ツッコミ・スマッシュ中継', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'sanpachi_harisen_relay' },
        chainLight:  { name: '38マイク前・高速ボケ＆ツッコミ連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'sanpachi_tsukkomi_flurry' },
        chainLow:    { name: 'ズッコケ転倒・足元ハリセン跳ね上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'sanpachi_zukkoke_lift' },
        chainFwd:    { name: '出囃子全開!!・舞台袖からダッシュツッコミ', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'sanpachi_stage_rush' },
        heavy2:      { name: '極太ハリセン・渾身どつきかち割り〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'sanpachi_harisen_slam' },
        comboFinish: { name: '客席総立ち爆笑!!・黄金ハリセン＆赤ランプ大オチ〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'sanpachi_redlamp_finish' }
    },
    // --- No.54 山影の旧友：ヤマカゲ（鉄拳風・鉄スコップ＆KEEP OUT規制線＆山霧ストロボ 7段コンボフル実装） ---
    yamakage: {
        light2:      { name: '泥はね払い', rangeAdd: 16, dmgMult: 1.04, fxId: 'yamakage_mud_slash' },
        light3:      { name: '背後の一振り', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'yamakage_shovel_relay' },
        comboHeavy:  { name: '山影スコップ・横薙ぎ中継', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'yamakage_shovel_relay' },
        chainLight:  { name: '泥スコップ・高速掘り返し連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'yamakage_mud_slash' },
        chainLow:    { name: 'KEEP OUT規制線・足元テープすくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'yamakage_tape_lift' },
        chainFwd:    { name: 'ニュース速報!!・モザイク山霧突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'yamakage_news_rush' },
        heavy2:      { name: '土砂崩れ・鉄スコップ大かち割り〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'yamakage_landslide_slam' },
        comboFinish: { name: 'モザイク崩壊!!・山霧ストロボ封鎖〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'yamakage_fog_finish' }
    },
    // --- No.55 サウナ元カノ：UNKO（鉄拳風・業務用タオル＆横流し木桶＆激怒鼻息ロウリュ 7段コンボフル実装） ---
    unko: {
        light2:      { name: '往復タオル鞭', rangeAdd: 16, dmgMult: 1.04, fxId: 'unko_towel_flurry' },
        light3:      { name: '既読無視ブチギレ裏拳', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'unko_slap_relay' },
        comboHeavy:  { name: '修羅場ビンタ・連続往復中継', rangeAdd: 32, dmgMult: 1.06, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'unko_slap_relay' },
        chainLight:  { name: '業務用タオル・超高速シバき連打', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'unko_towel_flurry' },
        chainLow:    { name: '横流し木桶＆シャンプー・足元すくい上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'unko_bucket_lift' },
        chainFwd:    { name: '密告電話ブチギレ!!・修羅場ダッシュ突進', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'unko_shuraba_rush' },
        heavy2:      { name: 'デカ目プレッシャー・全力木桶スマッシュ〆', rangeAdd: 40, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'unko_bucket_slam' },
        comboFinish: { name: '巨大鼻MAX!!・激怒鼻息ロウリュ大噴射〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'unko_steam_finish' }
    },
    // --- No.56 カリスマ美容執刀医：Dr.キラメキ（鉄拳風・二重プッシャー＆糸リフト＆黄金比レーザー 7段コンボフル実装） ---
    drkirameki: {
        light2:      { name: '黄金比マーキング', rangeAdd: 16, dmgMult: 1.04, fxId: 'drkirameki_pusher_flurry' },
        light3:      { name: '華麗なる抜糸スラッシュ', rangeAdd: 26, dmgMult: 1.17, causesKnockdown: true, fxId: 'drkirameki_diamond_relay' },
        comboHeavy:  { name: 'ダイヤモンド・リフト中継斬', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'drkirameki_diamond_relay' },
        chainLight:  { name: '二重プッシャー・超速黄金比連突き', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'drkirameki_pusher_flurry' },
        chainLow:    { name: '糸リフトワイヤー・下段引き上げリフト', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'drkirameki_wire_lift' },
        chainFwd:    { name: 'カリスマ執刀・キラメキステップ突貫', rangeAdd: 38, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'drkirameki_sparkle_rush' },
        heavy2:      { name: '術後ダウンタイム・美容レーザー直撃〆', rangeAdd: 42, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.46, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.8, fxId: 'drkirameki_laser_slam' },
        comboFinish: { name: '黄金比オーバードーズ!!・特大美容レーザー照射〆', rangeAdd: 46, dmgMult: 1.29, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, fxId: 'drkirameki_golden_finish' }
    },
    // --- No.57 獄炎黒雷の魔王：魔王ラセツ（鉄拳風・黒雷魔爪＆大金棒＆獄炎メテオ 7段コンボフル実装） ---
    maou: {
        light:       { name: '魔爪・黒雷裂き', rangeAdd: 10 },
        light2:      { name: '魔爪・二重黒雷裂き', rangeAdd: 18, dmgMult: 1.05, fxId: 'maou_claw_lightning' },
        light3:      { name: '魔王の鉄爪・黒雷クロス〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'maou_claw_lightning' },
        comboHeavy:  { name: '鬼神・大金棒横薙ぎ', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'maou_kanabo_sweep' },
        chainLight:  { name: '黒雷魔爪・高速引き裂き連打', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'maou_claw_lightning' },
        chainLow:    { name: '奈落の業火・大金棒すくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'maou_hellfire_lift' },
        chainFwd:    { name: '魔王覇気・黒雷突貫クラッシュ', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'maou_thunder_rush' },
        heavy2:      { name: '鬼神・大金棒天地粉砕〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'maou_kanabo_crush' },
        comboFinish: { name: '魔王降臨・獄炎黒雷メテオ〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'maou_meteor_finish' }
    },
    // --- No.58 終末の堕天使：アザゼル（鉄拳風・漆黒の翼＆黙示録の槍＆終末の審判 7段コンボフル実装） ---
    azazel: {
        light2:      { name: '堕天の翼・二連黒羽斬', rangeAdd: 18, dmgMult: 1.05, fxId: 'azazel_feather_flurry' },
        light3:      { name: '終末の翼・断罪クロス〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'azazel_feather_flurry' },
        comboHeavy:  { name: '黙示録の槍・横薙ぎ一閃', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'azazel_spear_sweep' },
        chainLight:  { name: '漆黒の羽根・高速フェザー連斬', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'azazel_feather_flurry' },
        chainLow:    { name: '堕天の魔陣・終末すくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'azazel_abyss_lift' },
        chainFwd:    { name: '堕天使強襲・漆黒ウイング突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'azazel_wing_rush' },
        heavy2:      { name: '黙示録の裁き・断罪の槍落とし〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'azazel_judgment_slam' },
        comboFinish: { name: '終末の審判!!・堕天の黙示録大崩壊〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'azazel_apocalypse_finish' }
    },
    // --- No.59 先代帝王：黒龍（鉄拳風・伝説の黒金剛拳＆昇龍脚＆龍神覚醒 7段コンボフル実装） ---
    kokuryu: {
        light2:      { name: '黒龍拳・二連剛拳', rangeAdd: 16, dmgMult: 1.05, fxId: 'kokuryu_fist_flurry' },
        light3:      { name: '先代帝王・黒金裏拳〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'kokuryu_fist_flurry' },
        comboHeavy:  { name: '黒龍・剛掌ボディブロー', rangeAdd: 34, dmgMult: 1.07, lungeMin: 9.6, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'kokuryu_body_blow' },
        chainLight:  { name: '伝説の拳・超速黒金連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'kokuryu_fist_flurry' },
        chainLow:    { name: '昇龍脚・黒金アッパー蹴り上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.4, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'kokuryu_dragon_lift' },
        chainFwd:    { name: '黒龍閃・残像ステップ突貫', rangeAdd: 40, dmgMult: 1.10, lungeMin: 13.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'kokuryu_flash_rush' },
        heavy2:      { name: '路地裏の頂点・黒金覇王ラリアット〆', rangeAdd: 42, dmgMult: 1.24, lungeMin: 11.8, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'kokuryu_king_lariat' },
        comboFinish: { name: '龍神覚醒!!・黒金龍昇天フィニッシュ〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 12.0, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'kokuryu_dragon_finish' }
    },
    // --- No.60 慈悲の巨像：千手観音（鉄拳風・黄金千手＆蓮華座＆阿修羅開眼＆大合掌 7段コンボフル実装） ---
    senju: {
        light2:      { name: '千手連掌・二連浄化', rangeAdd: 18, dmgMult: 1.05, fxId: 'senju_thousand_palms' },
        light3:      { name: '慈悲の掌底・仏光弾き〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'senju_palm_wave' },
        comboHeavy:  { name: '黄金千手・多重掌底波', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'senju_palm_wave' },
        chainLight:  { name: '千本の手・超速百烈掌打', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'senju_thousand_palms' },
        chainLow:    { name: '蓮華座・極楽浄土すくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'senju_lotus_lift' },
        chainFwd:    { name: '不動の慈悲・黄金光背突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'senju_halo_rush' },
        heavy2:      { name: '阿修羅開眼・紅蓮千手叩き潰し〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'senju_asura_slam' },
        comboFinish: { name: '慈悲と法力の極致・黄金大合掌クラッシュ〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'senju_clap_finish' }
    },
    // --- No.61 万魔の集合体：百鬼夜行（鉄拳風・百鬼の顎＆妖魔乱舞＆逢魔が時 7段コンボフル実装） ---
    hyakki: {
        light2:      { name: '百鬼の爪・二連怨嗟裂き', rangeAdd: 18, dmgMult: 1.05, fxId: 'hyakki_yokai_flurry' },
        light3:      { name: '妖魔の咆哮・怨念弾き〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'hyakki_jaw_crush' },
        comboHeavy:  { name: '百鬼の顎・怨念噛み砕き', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'hyakki_jaw_crush' },
        chainLight:  { name: '百の怪異・高速妖魔乱舞', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'hyakki_yokai_flurry' },
        chainLow:    { name: '逢魔が時・闇底すくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'hyakki_ouma_lift' },
        chainFwd:    { name: '百鬼夜行・万魔大行進突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'hyakki_parade_rush' },
        heavy2:      { name: '大妖魔・紅月怨念ギロチン〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'hyakki_moon_slam' },
        comboFinish: { name: '逢魔が時・大百鬼夜行総呑み込み〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'hyakki_eclipse_finish' }
    },
    // --- No.62 降臨太陽神：アマテラス（鉄拳風・高天原アリーナ＆極太ペンライト＆天岩戸アンコール 7段コンボフル実装） ---
    amaterasu: {
        light2:      { name: '神域マイク・二連シャウト', rangeAdd: 16, dmgMult: 1.05, fxId: 'amaterasu_penlight_flurry' },
        light3:      { name: '太陽神ウィンク・爆光コール〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'amaterasu_sun_wave' },
        comboHeavy:  { name: '高天原アリーナ・日輪スピーカー衝撃波', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'amaterasu_sun_wave' },
        chainLight:  { name: '神域コール・極太ペンライト連打', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'amaterasu_penlight_flurry' },
        chainLow:    { name: '朝焼けスポット・天照リフトアップ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'amaterasu_sunrise_lift' },
        chainFwd:    { name: '太陽神フェス・ステージダイブ突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'amaterasu_stage_rush' },
        heavy2:      { name: '天岩戸オープン・爆光アンコール直撃〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'amaterasu_iwato_slam' },
        comboFinish: { name: '高天原スーパーライブ!!・神域日輪アンコール〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'amaterasu_encore_finish' }
    },
    // --- No.63 終末執刀医：Dr.ペスト（鉄拳風・疫病カラス＆骨鋸＆6本手術アーム＆トリアージオペ 7段コンボフル実装） ---
    drpest: {
        light2:      { name: '禁忌執刀・二連骨鋸斬り', rangeAdd: 18, dmgMult: 1.05, fxId: 'drpest_bonesaw_flurry' },
        light3:      { name: 'ペストマスク・疫病カラス襲撃〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'drpest_crow_wave' },
        comboHeavy:  { name: '6本手術アーム・同時切開スイング', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'drpest_crow_wave' },
        chainLight:  { name: '6本アーム・高速骨鋸＆メス連撃', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'drpest_bonesaw_flurry' },
        chainLow:    { name: 'コード・ブラック・疫病毒霧すくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'drpest_plague_lift' },
        chainFwd:    { name: '疫病カラス群・全病棟封鎖突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'drpest_quarantine_rush' },
        heavy2:      { name: '禁忌の骨鋸・緊急開腹ギロチン〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'drpest_surgery_slam' },
        comboFinish: { name: 'トリアージ・オペ!!・6腕吸収＆緊急全摘出〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'drpest_triage_finish' }
    },
    // --- No.64 超巨大レジロボ：メガマート（鉄拳風・定価3倍バーコード砲＆鉄カート装甲＆自動ドアプレス 7段コンボフル実装） ---
    megamart: {
        light2:      { name: 'POSスキャナー・二連ピッ読み取り', rangeAdd: 18, dmgMult: 1.05, fxId: 'megamart_scan_flurry' },
        light3:      { name: '割引禁止!!・レジスター強打〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'megamart_barcode_wave' },
        comboHeavy:  { name: '定価3倍・バーコード砲スキャン波', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'megamart_barcode_wave' },
        chainLight:  { name: '高速強制精算・レシート連続射出', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'megamart_scan_flurry' },
        chainLow:    { name: '棚卸し作業・鉄カートすくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'megamart_cart_lift' },
        chainFwd:    { name: '鉄カート装甲・定価死守ブル突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'megamart_closing_rush' },
        heavy2:      { name: '自動ドアプレス・強制精算挟み潰し〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'megamart_door_press' },
        comboFinish: { name: '棚卸し・閉店大暴走!!・全品定価3倍精算〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'megamart_shutdown_finish' }
    },
    // --- No.65 終末の電脳神：BSOD-ZERO（鉄拳風・巨大カーソル翼＆永遠の砂時計＆完全フォーマット 7段コンボフル実装） ---
    bsodzero: {
        light2:      { name: '巨大カーソル翼・二連クリック斬', rangeAdd: 18, dmgMult: 1.05, fxId: 'bsodzero_cursor_flurry' },
        light3:      { name: '応答ナシ・強制タスクキル〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'bsodzero_dump_wave' },
        comboHeavy:  { name: '永遠の砂時計・メモリダンプ衝撃波', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'bsodzero_dump_wave' },
        chainLight:  { name: 'カーソル翼・超速ドラッグ＆ドロップ連斬', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'bsodzero_cursor_flurry' },
        chainLow:    { name: 'ごみ箱強制移動・下段デフラグ上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'bsodzero_trash_lift' },
        chainFwd:    { name: 'カーネル保護・システム強制終了突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'bsodzero_panic_rush' },
        heavy2:      { name: '互換性エラー・ごみ箱完全削除プレス〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'bsodzero_format_slam' },
        comboFinish: { name: 'FATAL EXCEPTION 0x00!!・世界完全フォーマット〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'bsodzero_fatal_finish' }
    },
    // --- No.66 灼熱の筋肉火山神：ヴァルカン（鉄拳風・黒曜石マッスル＆1000トン溶岩ダンベル＆極熱ロウリュ大噴火 7段コンボフル実装） ---
    vulcan: {
        light2:      { name: '黒曜石ナックル・二連マグマ打', rangeAdd: 18, dmgMult: 1.05, fxId: 'vulcan_magma_flurry' },
        light3:      { name: '灼熱パンプ・溶岩ブロー〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'vulcan_obsidian_wave' },
        comboHeavy:  { name: '1000トン溶岩ダンベル・横薙ぎ中継', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'vulcan_obsidian_wave' },
        chainLight:  { name: '黒曜石マッスル・超速溶岩連打', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'vulcan_magma_flurry' },
        chainLow:    { name: 'マグマ源泉・溶岩デッドリフト上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'vulcan_lava_lift' },
        chainFwd:    { name: '1万年のパンプアップ・火山神ブル突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'vulcan_volcano_rush' },
        heavy2:      { name: '1000トン溶岩ダンベル・火口粉砕落とし〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'vulcan_dumbbell_slam' },
        comboFinish: { name: '極熱ロウリュ大噴火!!・マグマ源泉スーパーノヴァ〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'vulcan_eruption_finish' }
    },
    // --- No.67 始まりの路地裏伝説：白龍（鉄拳風・白銀掌底＆白銀の見切り＆純白神龍昇天 7段コンボフル実装） ---
    hakuryu: {
        light2:      { name: '初代番長・白銀二連拳', rangeAdd: 18, dmgMult: 1.05, fxId: 'hakuryu_silver_flurry' },
        light3:      { name: '白銀掌底・覇気弾き〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'hakuryu_palm_wave' },
        comboHeavy:  { name: '白銀掌底・路地裏伝説ボディ打ち', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.6, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'hakuryu_palm_wave' },
        chainLight:  { name: '折れぬ拳・超速白銀連打', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'hakuryu_silver_flurry' },
        chainLow:    { name: '白龍昇脚・純白アッパー蹴り上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.4, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'hakuryu_dragon_lift' },
        chainFwd:    { name: '白銀の見切り・初代閃光ステップ突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'hakuryu_flash_rush' },
        heavy2:      { name: '始まりの伝説・白銀覇王ストレート〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.8, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'hakuryu_legend_straight' },
        comboFinish: { name: '真・白龍覇王覚醒!!・純白神龍昇天フィニッシュ〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 12.0, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'hakuryu_white_finish' }
    },
    // --- No.68 闇店舗の個人情報怪人：ブローカー・リーク（鉄拳風・データスキャン＆光ファイバー＆ダークウェブ完全公開 7段コンボフル実装） ---
    brokerleak: {
        light2:      { name: 'カードリーダー叩き', rangeAdd: 18, dmgMult: 1.05, fxId: 'brokerleak_scan_flurry' },
        light3:      { name: '強制契約フィニッシュ', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'brokerleak_data_wave' },
        comboHeavy:  { name: '情報抜取・高圧スキャンクラッシュ中継', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'brokerleak_data_wave' },
        chainLight:  { name: '闇キャッチ・超速カードスキミング連打', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'brokerleak_scan_flurry' },
        chainLow:    { name: '光ファイバー拘束・個人情報すくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'brokerleak_fiber_lift' },
        chainFwd:    { name: '迷惑着信＆スパム通知・拡散突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'brokerleak_spam_rush' },
        heavy2:      { name: '強制サブスク・闇店舗データ圧殺〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'brokerleak_contract_slam' },
        comboFinish: { name: 'ダークウェブ完全公開!!・個人情報大流出〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'brokerleak_darkweb_finish' }
    },
    // --- No.69 闇のサーカス団長：団長・リングマスター（鉄拳風・調教ムチ＆燃える火の輪＆炎のライオン＆猛獣大行進 7段コンボフル実装） ---
    ringmaster: {
        light2:      { name: '交差ムチ斬り', rangeAdd: 18, dmgMult: 1.05, fxId: 'ringmaster_whip_flurry' },
        light3:      { name: '火花ムチ・フィニッシュ', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'ringmaster_flame_whip' },
        comboHeavy:  { name: '猛獣調教・烈火ムチ打ち中継', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'ringmaster_flame_whip' },
        chainLight:  { name: '黒革ムチ・超速しなり連撃', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'ringmaster_whip_flurry' },
        chainLow:    { name: '燃える火の輪・足元リング跳ね上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'ringmaster_hoop_lift' },
        chainFwd:    { name: '炎のライオン・火の輪くぐり突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'ringmaster_lion_rush' },
        heavy2:      { name: '空中ブランコ・地獄の団長急降下〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.6, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'ringmaster_trapeze_slam' },
        comboFinish: { name: '閉園拒否!!・地獄の猛獣大行進フィナーレ〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 12.0, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'ringmaster_circus_finish' }
    },
    // --- No.70 財宝の黄金海賊王：黄金海賊王・エルドラド（鉄拳風・純金アンカー＆宝箱ミミック＆金貨津波＆黄金郷顕現 7段コンボフル実装） ---
    eldorado: {
        light2:      { name: '宝箱ミミック噛みつき', rangeAdd: 18, dmgMult: 1.05, fxId: 'eldorado_anchor_flurry' },
        light3:      { name: '黄金フック叩きつけ〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'eldorado_treasure_wave' },
        comboHeavy:  { name: 'エルドラド・財宝一閃中継', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'eldorado_treasure_wave' },
        chainLight:  { name: '純金カットラス・高速財宝連斬', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'eldorado_anchor_flurry' },
        chainLow:    { name: '金貨の津波・ザクザクすくい上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'eldorado_coin_lift' },
        chainFwd:    { name: '宝箱ミミック・丸呑み海賊突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'eldorado_mimic_rush' },
        heavy2:      { name: '黄金キャノン・3連純金砲撃〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'eldorado_cannon_slam' },
        comboFinish: { name: '黄金郷完全顕現!!・エルドラド大財宝崩壊〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'eldorado_gold_finish' }
    },
    // --- No.71 灼熱の金星：ヴィーナス（鉄拳風・超重力体当たり＆濃硫酸蒸気＆超高圧大気＆惑星激突 7段コンボフル実装） ---
    venus: {
        light:       { name: '超重力・金星体当たり', rangeAdd: 10 },
        light2:      { name: '超重力・二連オービット衝突', rangeAdd: 18, dmgMult: 1.05, fxId: 'venus_orbit_flurry' },
        light3:      { name: '金星重力・大気弾き飛ばし〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'venus_acid_wave' },
        comboHeavy:  { name: '濃硫酸の蒸気・高圧大気スイング', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'venus_acid_wave' },
        chainLight:  { name: '金星衛星・超速メテオ連打', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'venus_orbit_flurry' },
        chainLow:    { name: '90気圧・濃硫酸間欠泉リフト', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'venus_sulfuric_lift' },
        chainFwd:    { name: '温室効果暴走・超重力コロナ突貫', rangeAdd: 42, dmgMult: 1.10, lungeMin: 13.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'venus_gravity_rush' },
        heavy2:      { name: '小惑星落下・超高圧プラネットプレス〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.6, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'venus_planet_drop' },
        comboFinish: { name: '金星大気崩壊!!・濃硫酸プラネットノヴァ〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 12.0, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'venus_nova_finish' }
    },
    // --- No.72 暗黒天体：アビス（鉄拳風・事象の地平線＆降着円盤＆無重力浮遊＆特異点崩壊 7段コンボフル実装） ---
    abyss: {
        light:       { name: '事象の地平線・重力波パルス', rangeAdd: 10 },
        light2:      { name: '重力レンズ・二連パルス波', rangeAdd: 18, dmgMult: 1.05, fxId: 'abyss_pulse_flurry' },
        light3:      { name: '事象の地平線・空間弾き〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'abyss_horizon_wave' },
        comboHeavy:  { name: '空間歪曲・ブラックホール圧殺中継', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'abyss_horizon_wave' },
        chainLight:  { name: '降着円盤・超速ダークマター連打', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'abyss_pulse_flurry' },
        chainLow:    { name: '重力井戸・反重力すくい上げリフト', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'abyss_well_lift' },
        chainFwd:    { name: 'ダークホライズン・光速吸引突貫', rangeAdd: 44, dmgMult: 1.10, lungeMin: 13.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'abyss_void_rush' },
        heavy2:      { name: 'ブラックホール・空間崩壊プレス〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.6, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'abyss_collapse_slam' },
        comboFinish: { name: '特異点・ゼログラビティ大崩壊〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 12.0, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.6, isZeroGravity: true, fxId: 'abyss_singularity_finish' }
    },
    // --- No.73 恒星太陽：ヘリオス（鉄拳風・コロナフレア＆太陽風プラズマ＆プロミネンス＆超新星 7段コンボフル実装） ---
    helios: {
        light:       { name: 'コロナフレア放射', rangeAdd: 10, isSolarFlare: true },
        light2:      { name: 'コロナ・二連プラズマ閃光', rangeAdd: 18, dmgMult: 1.05, isSolarFlare: true, fxId: 'helios_corona_flurry' },
        light3:      { name: '紅炎プロミネンス・焼き払い〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, isSolarFlare: true, fxId: 'helios_plasma_wave' },
        comboHeavy:  { name: '太陽風プラズマ・灼熱衝撃波中継', rangeAdd: 36, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, isSolarFlare: true, fxId: 'helios_plasma_wave' },
        chainLight:  { name: '恒星コロナ・超速フレア連射', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, isSolarFlare: true, fxId: 'helios_corona_flurry' },
        chainLow:    { name: '太陽黒点・プロミネンス噴き上げ', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, isSolarFlare: true, fxId: 'helios_prominence_lift' },
        chainFwd:    { name: 'ソーラーストーム・恒星コロナ突貫', rangeAdd: 44, dmgMult: 1.10, lungeMin: 13.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, isSolarFlare: true, fxId: 'helios_storm_rush' },
        heavy2:      { name: '巨大プロミネンス・灼熱紅炎落とし〆', rangeAdd: 44, dmgMult: 1.24, lungeMin: 11.6, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.2, isSolarFlare: true, fxId: 'helios_flare_slam' },
        comboFinish: { name: '超新星爆発!!・スーパーノヴァ・ヘリオス〆', rangeAdd: 48, dmgMult: 1.30, lungeMin: 12.0, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, isSolarFlare: true, fxId: 'helios_supernova_finish' }
    },
    // --- No.74 総看護師長：看護師長（鉄拳風・赤ペン査定＆総回診カルテ＆絶対指導＆インシデント嵐 7段コンボフル実装） ---
    matron: {
        light:       { name: '赤ペン査定ビシッ', rangeAdd: 10 },
        light2:      { name: '赤ペン査定・二連チェック', rangeAdd: 18, dmgMult: 1.05, fxId: 'matron_redpen_flurry' },
        light3:      { name: '看護規定違反!!・赤ペン斬り〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'matron_chart_wave' },
        comboHeavy:  { name: '総回診カルテ・厳格バインダー打ち', rangeAdd: 34, dmgMult: 1.07, lungeMin: 9.4, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'matron_chart_wave' },
        chainLight:  { name: '赤ペン添削・超速ダメ出し連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.04, lungeMin: 8.8, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'matron_redpen_flurry' },
        chainLow:    { name: 'インシデント報告書・足元突き上げ', rangeAdd: 34, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'matron_report_lift' },
        chainFwd:    { name: '緊急総回診・病棟巡回突貫ダッシュ', rangeAdd: 40, dmgMult: 1.10, lungeMin: 13.2, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'matron_rounds_rush' },
        heavy2:      { name: '師長の絶対指導・始末書スタンプ叩き〆', rangeAdd: 42, dmgMult: 1.24, lungeMin: 11.4, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'matron_guidance_slam' },
        comboFinish: { name: '絶対指導喝破!!・臨時総回診インシデント嵐〆', rangeAdd: 46, dmgMult: 1.30, lungeMin: 11.8, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'matron_incident_finish' }
    },
    // --- No.75 激おこ胞子クレーマー：キノコばぁ（鉄拳風・関西弁文句具現化＆胞子増殖 7段コンボフル実装） ---
    kinokobaa: {
        light2:      { name: '「そんなん知らんし！」袋ビンタ', rangeAdd: 18, dmgMult: 1.04, fxId: 'kinokobaa_complaint_flurry' },
        light3:      { name: '「そんなんわからんわ！💢」突き放し〆', rangeAdd: 26, dmgMult: 1.15, causesKnockdown: true, fxId: 'kinokobaa_angry_wave' },
        comboHeavy:  { name: '「それ私がしなあかんの？💢」文句具現化打ち', rangeAdd: 34, dmgMult: 1.05, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'kinokobaa_angry_wave' },
        chainLight:  { name: '「聞いてへんわ！💢」超速クレーム連打', startupAdd: -1, startupMin: 3, rangeAdd: 30, dmgMult: 1.02, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'kinokobaa_complaint_flurry' },
        chainLow:    { name: 'エノキ胞子・足元ニョキ上げリフト', rangeAdd: 34, dmgMult: 1.05, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.2, fxId: 'kinokobaa_spore_lift' },
        chainFwd:    { name: '「はぁ、なんでなん？💢」激おこよちよち突貫', rangeAdd: 40, dmgMult: 1.08, lungeMin: 13.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'kinokobaa_nag_rush' },
        heavy2:      { name: '「そんなん知らんし！」特大文句ぶつけ〆', rangeAdd: 42, dmgMult: 1.20, lungeMin: 11.2, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.0, fxId: 'kinokobaa_bubble_slam' },
        comboFinish: { name: '「そんなんわからんわ！💢」大クレーム＆胞子噴火〆', rangeAdd: 46, dmgMult: 1.26, lungeMin: 11.6, pushMult: 1.52, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.8, fxId: 'kinokobaa_swarm_finish' }
    },
    // --- No.76 万引き発覚・3段階異形怪人：闇落ちUNKO（鉄拳風・飛び蹴り＆狂気噛みつき＆体力窃盗 7段コンボフル実装） ---
    darkunko: {
        light2:      { name: 'ちぎれた手錠・闇爪薙ぎ', rangeAdd: 22, dmgMult: 1.06, fxId: 'darkunko_claw_flurry' },
        light3:      { name: '狂気飛び蹴り・ドロップキック〆', rangeAdd: 34, dmgMult: 1.20, lungeMin: 11.4, causesKnockdown: true, fxId: 'darkunko_chain_whip' },
        comboHeavy:  { name: '狂気噛みつき・牙えぐり', rangeAdd: 38, dmgMult: 1.08, lungeMin: 10.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'darkunko_chain_whip' },
        chainLight:  { name: '4本腕・ヒステリック狂乱爪連撃', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.04, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'darkunko_claw_flurry' },
        chainLow:    { name: '窃盗!! 体力強奪リフト(HP吸収)', rangeAdd: 38, dmgMult: 1.08, lungeMin: 9.4, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.4, fxId: 'darkunko_steam_lift' },
        chainFwd:    { name: '狂気噛みつき・異形猛突貫', rangeAdd: 44, dmgMult: 1.12, lungeMin: 14.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'darkunko_alarm_rush' },
        heavy2:      { name: '叩き潰し＆体力窃盗〆', rangeAdd: 46, dmgMult: 1.24, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.4, fxId: 'darkunko_gate_slam' },
        comboFinish: { name: '最終異形・叩き潰し→噛みつき→大窃盗〆', rangeAdd: 50, dmgMult: 1.32, lungeMin: 12.4, pushMult: 1.56, hitLevel: 'mid', causesKnockdown: true, launchVy: -13.2, fxId: 'darkunko_monster_finish' }
    },
    vargos: {
        light2:      { name: '魔剣・逆袈裟斬り', rangeAdd: 24, dmgMult: 1.07, fxId: 'vargos_dark_slash' },
        light3:      { name: '暗黒昇竜・斬り上げ〆', rangeAdd: 34, dmgMult: 1.20, lungeMin: 10.6, causesKnockdown: true, fxId: 'vargos_rune_upper' },
        comboHeavy:  { name: '魔界突貫・ルーン突き', rangeAdd: 40, dmgMult: 1.10, lungeMin: 10.8, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'vargos_dark_slash' },
        chainLight:  { name: '黒曜連斬・漆黒の乱舞', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.05, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'vargos_dark_slash' },
        chainLow:    { name: 'いてつく波動・地裂リフト', rangeAdd: 40, dmgMult: 1.10, lungeMin: 9.5, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.6, fxId: 'vargos_ice_wave' },
        chainFwd:    { name: '黒曜石の流星突進・魔竜ダイブ', rangeAdd: 46, dmgMult: 1.14, lungeMin: 14.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'vargos_dragon_dive' },
        heavy2:      { name: '境界破断・暗黒兜割り〆', rangeAdd: 48, dmgMult: 1.26, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.6, fxId: 'vargos_orb_break' },
        comboFinish: { name: '真・滅界魔竜・アビス滅界〆', rangeAdd: 54, dmgMult: 1.34, lungeMin: 12.6, pushMult: 1.58, hitLevel: 'mid', causesKnockdown: true, launchVy: -13.4, fxId: 'vargos_abyss_finish' }
    },
    // --- No.78 腐蝕の始祖菌母：マザー・キノコ婆（四腕ゾンビ＆毒胞子＆地下菌糸 7段コンボフル実装） ---
    mother_kinoko: {
        light2:      { name: '「そんなん知らんし！💢」腐蝕フック連打', rangeAdd: 24, dmgMult: 1.07, fxId: 'mother_kinoko_claw' },
        light3:      { name: '「聞いてへんわ！💢」菌糸叩きつけ〆', rangeAdd: 34, dmgMult: 1.20, lungeMin: 10.0, causesKnockdown: true, fxId: 'mother_kinoko_slam' },
        comboHeavy:  { name: '「自分でやりぃや！💢」四腕同時なぎ払い', rangeAdd: 40, dmgMult: 1.11, lungeMin: 10.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'mother_kinoko_claw' },
        chainLight:  { name: '腐蝕四腕・超速ゾンビ引っ掻き', startupAdd: -1, startupMin: 3, rangeAdd: 34, dmgMult: 1.05, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'mother_kinoko_claw' },
        chainLow:    { name: '地下菌糸の根・足元突き上げリフト', rangeAdd: 42, dmgMult: 1.11, lungeMin: 9.4, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.4, fxId: 'mother_kinoko_root' },
        chainFwd:    { name: '四腕ゾンビ突貫・毒胞子バラマキ', rangeAdd: 46, dmgMult: 1.15, lungeMin: 13.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'mother_kinoko_spore' },
        heavy2:      { name: '絶叫クレーム大地震・胞子爆散〆', rangeAdd: 48, dmgMult: 1.27, lungeMin: 11.4, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -11.8, fxId: 'mother_kinoko_slam' },
        comboFinish: { name: '終末菌界・パンデミック腐蝕〆', rangeAdd: 54, dmgMult: 1.36, lungeMin: 12.2, pushMult: 1.60, hitLevel: 'mid', causesKnockdown: true, launchVy: -13.6, fxId: 'mother_kinoko_pandemic' }
    },
    // --- No.07 生物兵器：タイラント（鉄拳風・伸縮長肢＆鮮魚バタつき 7段コンボフル実装） ---
    tyrant: {
        light:       { name: '異形長腕・鳳凰鞭拳', rangeAdd: 10 },
        light2:      { name: '伸縮長腕・二重鞭拳', rangeAdd: 18, dmgMult: 1.05, fxId: 'tyrant_whip2' },
        light3:      { name: '異形長腕・引き裂き〆', rangeAdd: 28, dmgMult: 1.18, causesKnockdown: true, fxId: 'tyrant_whip2' },
        comboHeavy:  { name: '長腕・横なぎ鞭打ち', rangeAdd: 34, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'tyrant_whip_sweep' },
        chainLight:  { name: '伸縮・高速ツッコミ連打', startupAdd: -1, startupMin: 3, rangeAdd: 32, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'tyrant_whip2' },
        chainLow:    { name: '怪鳥長脚・低空すくい蹴り', rangeAdd: 36, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.0, fxId: 'tyrant_leg_scoop' },
        chainFwd:    { name: '鮮魚ビチビチ・低空バタつき突撃', rangeAdd: 38, dmgMult: 1.10, lungeMin: 12.8, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'tyrant_fish_dash' },
        heavy2:      { name: '怪鳥・超伸縮ギロチン踵落とし〆', rangeAdd: 40, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.4, fxId: 'tyrant_guillotine_kick' },
        comboFinish: { name: '暴走生物兵器・全肢同時クラッシュ〆', rangeAdd: 42, dmgMult: 1.28, lungeMin: 11.8, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'tyrant_all_limb_crash' }
    },
    // --- No.08 筋肉鶏：Chickenleg（鉄拳風・クチバシ＆200kgバーベル 7段コンボフル実装） ---
    gallo: {
        light:       { name: 'クチバシ連突き', rangeAdd: 8 },
        light2:      { name: '鶏冠・高速クチバシ二連', rangeAdd: 16, dmgMult: 1.04, fxId: 'gallo_peck_rush' },
        light3:      { name: '必殺クチバシ・ドリル突き〆', rangeAdd: 24, dmgMult: 1.16, causesKnockdown: true, fxId: 'gallo_peck_rush' },
        comboHeavy:  { name: '200kgバーベル・ボディプッシュ', rangeAdd: 30, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'gallo_barbell_push' },
        chainLight:  { name: '高速クチバシ・マシンガン連突き', startupAdd: -1, startupMin: 3, rangeAdd: 26, dmgMult: 1.03, lungeMin: 8.6, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'gallo_peck_rush' },
        chainLow:    { name: 'デッドリフト・バーベルすくい上げ', rangeAdd: 32, dmgMult: 1.08, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -5.1, fxId: 'gallo_deadlift_lift' },
        chainFwd:    { name: 'ランジスクワット・バーベル突貫', rangeAdd: 36, dmgMult: 1.10, lungeMin: 12.6, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'gallo_barbell_rush' },
        heavy2:      { name: '限界突破・オーバーヘッド叩きつけ〆', rangeAdd: 38, dmgMult: 1.23, lungeMin: 11.4, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'gallo_barbell_slam' },
        comboFinish: { name: '筋肉鶏王・バーベル満塁フルスイング〆', rangeAdd: 40, dmgMult: 1.28, lungeMin: 11.6, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.4, fxId: 'gallo_barbell_homerun' }
    },
    // --- No.09 悪徳院長：成金院長（鉄拳風・小銭＆1000万札束＆黄金高級車 7段コンボフル実装） ---
    incho: {
        light:       { name: '小銭マシンガン投げ', rangeAdd: 10 },
        light2:      { name: '診療報酬・500円玉連射', rangeAdd: 18, dmgMult: 1.04, fxId: 'incho_coin_spray' },
        light3:      { name: '自由診療・高額請求コイン〆', rangeAdd: 26, dmgMult: 1.16, causesKnockdown: true, fxId: 'incho_coin_spray' },
        lowLight:    { name: '診療報酬コイン投げ', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:    { name: '黄金カルテ足払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: 'VIP札束タックル', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy:  { name: '成金バブル・1000万札束ビンタ', rangeAdd: 30, dmgMult: 1.06, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, fxId: 'incho_wad_slap' },
        chainLight:  { name: '小銭ばら撒き・高速チップ投げ', startupAdd: -1, startupMin: 3, rangeAdd: 28, dmgMult: 1.03, lungeMin: 8.4, pushMult: 0.30, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'incho_coin_spray' },
        chainLow:    { name: '黄金カルテ・足元すくい上げ', rangeAdd: 32, dmgMult: 1.07, lungeMin: 9.0, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -4.9, fxId: 'incho_gold_lift' },
        chainFwd:    { name: 'VIP札束・成金タックル突進', rangeAdd: 36, dmgMult: 1.10, lungeMin: 12.4, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'incho_vip_tackle' },
        heavy2:      { name: '現金一括・札束タワー圧殺〆', rangeAdd: 36, dmgMult: 1.22, lungeMin: 11.0, pushMult: 1.44, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.2, fxId: 'incho_cash_slam' },
        comboFinish: { name: 'VIP黄金高級車・フルスロットル〆', rangeAdd: 42, dmgMult: 1.28, lungeMin: 12.0, pushMult: 1.50, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.2, fxId: 'incho_gold_car_finish' }
    },
    // --- 病棟の後輩エース：AIKI（鉄拳風・鍋＆ジム＆サウナ熱波7段コンボフル実装） ---
    aiki: {
        light2:      { name: 'ステップ・ソバット', lungeMult: 1.22, rangeAdd: 10 },
        light3:      { name: 'マッシュ・スピンキック', rangeAdd: 18, causesKnockdown: true },
        lowLight:    { name: '悪友スコップ砂かけ', rangeAdd: 18, hitLevel: 'low', fxId: 'tricky_prop' },
        lowHeavy:    { name: '悪友召喚・穴掘り生き埋め', startupAdd: 2, activeLen: 8, recoveryAdd: 8, lungeMin: 1.5, lungeMult: 0.25, rangeAdd: 28, hitLevel: 'low', causesKnockdown: false, isPitfallBury: true, fxId: 'tricky_prop' },
        fwdHeavy:    { name: '急ぎ電話・サウナ店長熱波撃', startupAdd: 1, lungeMin: 2.0, lungeMult: 0.35, rangeAdd: 42, dmgMult: 1.08, hitLevel: 'mid', causesKnockdown: true, isSaunaSummon: true, fxId: 'tricky_prop' },
        comboHeavy:  { name: '熱々ハンバーグ鍋スマッシュ', rangeAdd: 28, dmgMult: 1.08, lungeMin: 9.0, pushMult: 0.34, hitstunAdd: 14, hitLevel: 'mid', causesKnockdown: false, isStewPotSplash: true, fxId: 'aiki_pot_smash' },
        chainLight:  { name: 'ジム仕込み・高速ワンツー', startupAdd: -1, startupMin: 3, rangeAdd: 26, dmgMult: 1.04, lungeMin: 8.6, pushMult: 0.32, hitstunAdd: 13, hitLevel: 'high', causesKnockdown: false, fxId: 'aiki_gym_combo' },
        chainLow:    { name: '悪友スコップ・土煙すくい上げ', rangeAdd: 30, dmgMult: 1.07, lungeMin: 9.2, pushMult: 0.30, hitstunAdd: 16, hitLevel: 'low', causesKnockdown: false, popVy: -4.9, fxId: 'aiki_scoop_lift' },
        chainFwd:    { name: 'サウナ熱波・タオル旋風撃', rangeAdd: 34, dmgMult: 1.10, lungeMin: 12.0, pushMult: 0.32, hitstunAdd: 16, hitLevel: 'mid', causesKnockdown: false, fxId: 'aiki_sauna_wave' },
        heavy2:      { name: '出目金プレッシャー・渾身ハイキック', rangeAdd: 34, dmgMult: 1.22, lungeMin: 11.4, pushMult: 1.40, hitLevel: 'mid', causesKnockdown: true, launchVy: -10.5, fxId: 'aiki_eye_kick' },
        comboFinish: { name: '特盛ハンバーグ鍋・全力フルスイング〆', rangeAdd: 36, dmgMult: 1.28, lungeMin: 10.6, pushMult: 1.48, hitLevel: 'mid', causesKnockdown: true, launchVy: -12.0, isStewPotSplash: true, fxId: 'aiki_pot_finish' },
        airHeavy:    { name: '空中・煮込みハンバーグ鍋投げ', rangeAdd: 20, hitLevel: 'mid' }
    }
};

// 技バリエーションのフルデータ（アーキタイプ性能差・固有派生・キャラ固有ギミックを統合）
function getCharacterMoveVariant(id, variant, inkBlindTimer = 0) {
    const v = isValidMoveVariant(variant) ? variant : 'light';
    const baseType = MOVE_VARIANT_BASE[v];
    const base = getCharacterMoveData(id, baseType, inkBlindTimer);
    const archetype = getCharacterArchetype(id);
    const theme = CHAR_MOTION_THEME[id] || { color: '#38bdf8', subColor: '#ffffff', fxKind: 'default', propLabel: '' };
    const archMod = (ARCHETYPE_VARIANT_TUNING[archetype] && ARCHETYPE_VARIANT_TUNING[archetype][v]) || {};
    const charMod = (CHAR_CUSTOM_VARIANTS[id] && CHAR_CUSTOM_VARIANTS[id][v]) || {};

    // special / super は既存固有性能を100%維持（メタ情報のみ付与）
    if (baseType === 'special' || baseType === 'super') {
        const res = Object.assign({}, base);
        res.variant = v;
        res.baseType = baseType;
        res.archetype = archetype;
        res.motionTheme = theme;
        res.fxId = charMod.fxId || null;
        return res;
    }

    const isBaseLightOrHeavy = (v === baseType);
    const mod = MOVE_VARIANT_MODS[v] || {};
    const moveObj = Object.assign({}, base);
    moveObj.variant = v;
    moveObj.baseType = baseType;
    moveObj.archetype = archetype;
    moveObj.motionTheme = theme;

    // 基本技(light/heavy)は既に normalizeMoveFrameData 済みなので mod を二重適用しない
    const mStartupAdd = isBaseLightOrHeavy ? 0 : (mod.startupAdd || 0);
    const mRecoveryAdd = isBaseLightOrHeavy ? 0 : (mod.recoveryAdd || 0);
    const mDmg = isBaseLightOrHeavy ? 1 : (mod.dmg || 1);
    const mRangeMult = isBaseLightOrHeavy ? 1 : (mod.rangeMult || 1);
    const mRangeAdd = isBaseLightOrHeavy ? 0 : (mod.rangeAdd || 0);
    const mLungeMult = isBaseLightOrHeavy ? 1 : (mod.lungeMult || 1);
    const mPushMult = isBaseLightOrHeavy ? 1 : (mod.pushMult || 1);
    const mHitstunAdd = isBaseLightOrHeavy ? 0 : (mod.hitstunAdd || 0);

    moveObj.name = charMod.name || (isBaseLightOrHeavy ? base.name : `${mod.prefix || ''}${base.name}${mod.suffix || ''}`);

    let startup = (charMod.startupOverride !== undefined)
        ? charMod.startupOverride
        : (base.startup + mStartupAdd + (archMod.startupAdd || 0) + (charMod.startupAdd || 0));
    const sMin = charMod.startupMin || archMod.startupMin || (!isBaseLightOrHeavy ? mod.startupMin : 0) || 0;
    const sMax = charMod.startupMaxOverride || archMod.startupMaxOverride || (!isBaseLightOrHeavy ? mod.startupMaxOverride : 0) || 0;
    if (charMod.startupOverride === undefined) {
        if (sMin) startup = Math.max(sMin, startup);
        if (sMax) startup = Math.min(sMax, startup);
    }
    startup = Math.max(2, Math.round(startup));

    const activeLen = Math.max(1, Math.round(
        charMod.activeLen || archMod.activeLen || (!isBaseLightOrHeavy ? mod.activeLen : 0) || (base.activeEnd - base.startup + 1)
    ));
    const recovery = Math.max(3, Math.round(
        charMod.recoveryOverride !== undefined
            ? charMod.recoveryOverride
            : ((base.totalFrames - base.activeEnd) + mRecoveryAdd + (archMod.recoveryAdd || 0) + (charMod.recoveryAdd || 0))
    ));

    moveObj.startup = startup;
    moveObj.activeEnd = startup + activeLen - 1;
    moveObj.totalFrames = moveObj.activeEnd + recovery;
    moveObj.active = activeLen;
    moveObj.recovery = recovery;

    moveObj.damage = (charMod.damageOverride !== undefined)
        ? Math.max(1, Math.round(charMod.damageOverride))
        : Math.max(1, Math.round(base.damage * mDmg * (archMod.dmgMult || 1) * (charMod.dmgMult || 1)));
    const rawRange = (charMod.rangeOverride !== undefined)
        ? charMod.rangeOverride
        : (base.range * mRangeMult * (archMod.rangeMult || 1) * (charMod.rangeMult || 1)
            + mRangeAdd + (archMod.rangeAdd || 0) + (charMod.rangeAdd || 0));
    moveObj.range = Math.max(20, Math.round(inkBlindTimer > 0 && charMod.rangeOverride !== undefined ? rawRange * 0.80 : rawRange));
    let lunge = (charMod.lungeOverride !== undefined)
        ? charMod.lungeOverride
        : (base.lungeSpeed * mLungeMult * (archMod.lungeMult || 1) * (charMod.lungeMult || 1));
    const lMin = charMod.lungeMin || archMod.lungeMin || (!isBaseLightOrHeavy ? mod.lungeMin : 0) || 0;
    if (charMod.lungeOverride === undefined && lMin) lunge = Math.max(lMin, lunge);
    moveObj.lungeSpeed = Number(lunge.toFixed(2));
    moveObj.pushback = (charMod.pushbackOverride !== undefined)
        ? Math.max(2, Math.round(charMod.pushbackOverride))
        : Math.max(2, Math.round(base.pushback * mPushMult * (archMod.pushMult || 1) * (charMod.pushMult || 1)));
    moveObj.hitstun = (charMod.hitstunOverride !== undefined)
        ? Math.max(6, Math.round(charMod.hitstunOverride))
        : Math.max(6, base.hitstun + mHitstunAdd + (archMod.hitstunAdd || 0) + (charMod.hitstunAdd || 0));

    moveObj.keepMomentum = (charMod.keepMomentum !== undefined)
        ? !!charMod.keepMomentum
        : (archMod.keepMomentum !== undefined ? !!archMod.keepMomentum : !!mod.keepMomentum);
    moveObj.hitLevel = charMod.hitLevel || archMod.hitLevel || mod.hitLevel || base.hitLevel || (baseType === 'heavy' ? 'mid' : 'high');
    moveObj.causesKnockdown = (v === 'comboHeavy')
        ? false
        : ((charMod.causesKnockdown !== undefined)
            ? !!charMod.causesKnockdown
            : (archMod.causesKnockdown !== undefined ? !!archMod.causesKnockdown : !!(mod.causesKnockdown)));
    if (v === 'comboHeavy' && moveObj.pushback > 9) moveObj.pushback = 9;
    moveObj.blockstun = Math.max(4, (mod.blockstun || base.blockstun || 11) + (archMod.blockstunAdd || 0) + (charMod.blockstunAdd || 0));
    moveObj.blockRecoveryExtra = (mod.blockRecoveryExtra || base.blockRecoveryExtra || 0) + (archMod.blockRecoveryExtra || 0) + (charMod.blockRecoveryExtra || 0);
    moveObj.whiffRecoveryExtra = (mod.whiffRecoveryExtra || base.whiffRecoveryExtra || 0) + (archMod.whiffRecoveryExtra || 0) + (charMod.whiffRecoveryExtra || 0);
    moveObj.guardPushMult = (mod.guardPushMult || base.guardPushMult || 1.0) * (archMod.guardPushMult || 1.0) * (charMod.guardPushMult || 1.0);
    moveObj.chipMult = (mod.chipMult || 1.0) * (archMod.chipMult || 1.0) * (charMod.chipMult || 1.0);

    // STEP 3 専用物理・演出パラメータ
    moveObj.fxId = charMod.fxId || null;
    moveObj.hopVy = charMod.hopVy || mod.hopVy || 0;
    moveObj.launchVy = charMod.launchVy || mod.launchVy || 0;
    moveObj.popVy = charMod.popVy || mod.popVy || 0;
    moveObj.diveVx = charMod.diveVx || 0;
    moveObj.diveVy = charMod.diveVy || 0;
    moveObj.hoverAir = !!charMod.hoverAir;
    moveObj.hitY = charMod.hitY || base.hitY || 0;
    moveObj.suppressMeleeHit = !!(charMod.suppressMeleeHit || (isBaseLightOrHeavy && base.suppressMeleeHit));

    // AIKI 固有技フラグ伝播（heavy/airHeavyのみ飛び道具扱い）
    moveObj.isStewPotThrow = (id === 'aiki' && (v === 'heavy' || v === 'airHeavy'));
    moveObj.isPitfallBury = !!charMod.isPitfallBury;
    moveObj.isSaunaSummon = !!(charMod.isSaunaSummon || base.isSaunaSummon);
    moveObj.isStewPotSplash = !!charMod.isStewPotSplash;
    if (charMod.isWallTransport !== undefined) moveObj.isWallTransport = !!charMod.isWallTransport;
    if (charMod.isSaunaHeat !== undefined) moveObj.isSaunaHeat = !!charMod.isSaunaHeat;
    if (charMod.isColdBath !== undefined) moveObj.isColdBath = !!charMod.isColdBath;
    if (charMod.isDrain !== undefined) moveObj.isDrain = !!charMod.isDrain;
    if (charMod.isXrayFlash !== undefined) moveObj.isXrayFlash = !!charMod.isXrayFlash;
    if (charMod.isThermalCan !== undefined) moveObj.isThermalCan = !!charMod.isThermalCan;
    if (charMod.isDemonHellfire !== undefined) moveObj.isDemonHellfire = !!charMod.isDemonHellfire;
    if (charMod.isZeroGravity !== undefined) moveObj.isZeroGravity = !!charMod.isZeroGravity;
    if (charMod.isSolarFlare !== undefined) moveObj.isSolarFlare = !!charMod.isSolarFlare;

    return moveObj;
}


// ===== 練習モード：技＆コンボガイド生成 =====
const TRAINING_GUIDE_ORDER = [
    { variant: 'light',       cmd: '弱' },
    { variant: 'light2',      cmd: '弱→弱' },
    { variant: 'light3',      cmd: '弱→弱→弱（ダウン）' },
    { variant: 'comboHeavy',  cmd: '弱→弱→強（中継）' },
    { variant: 'chainLight',  cmd: '中継→弱（連撃）' },
    { variant: 'chainLow',    cmd: '中継→↓＋強（浮かせ）' },
    { variant: 'chainFwd',    cmd: '中継→→＋強（追撃）' },
    { variant: 'comboFinish', cmd: '中継→強（コンボ〆）' },
    { variant: 'heavy',       cmd: '強' },
    { variant: 'heavy2',      cmd: '強→強（豪快〆）' },
    { variant: 'fwdHeavy',    cmd: '→＋強' },
    { variant: 'lowLight',    cmd: '↓＋弱' },
    { variant: 'lowHeavy',    cmd: '↓＋強' },
    { variant: 'airLight',   cmd: 'ジャンプ中 弱' },
    { variant: 'airHeavy',   cmd: 'ジャンプ中 強' },
    { variant: 'wakeupAtk',  cmd: '起き上がり中 弱' },
    { variant: 'special',    cmd: '崩しボタン' },
    { variant: 'super',      cmd: '超必殺ボタン（ゲージMAX）' }
];

// 技 → 属性バッジ（HIGH / MID / LOW / BREAK / SUPER）
function getMoveBadgeInfo(move, variant) {
    if (variant === 'super' || (move && move.isSuper)) return { key: 'SUPER', label: 'SUPER' };
    if (variant === 'special' || (move && move.isGuardBreak)) return { key: 'BREAK', label: 'BREAK' };
    const lv = (move && move.hitLevel) || 'high';
    if (lv === 'low') return { key: 'LOW', label: 'LOW' };
    if (lv === 'mid') return { key: 'MID', label: 'MID' };
    return { key: 'HIGH', label: 'HIGH' };
}

function buildMoveGuide(charId) {
    return TRAINING_GUIDE_ORDER.map(row => {
        const mv = getCharacterMoveVariant(charId, row.variant);
        const badge = getMoveBadgeInfo(mv, row.variant);
        const customCmd = (typeof BABCharRegistry !== 'undefined')
            ? BABCharRegistry.getMoveCmd(charId, row.variant)
            : null;
        return {
            variant: row.variant,
            cmd: customCmd || row.cmd,
            name: mv.name,
            badge: badge.key,
            damage: mv.damage,
            knockdown: !!mv.causesKnockdown || row.variant === 'light3'
        };
    });
}
