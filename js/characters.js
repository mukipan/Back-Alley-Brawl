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
    // --- 代表武器・長リーチ：零式・ムサシ ---
    musashi: {
        light:      { name: '二刀連斬・一の太刀', rangeAdd: 10 },
        light2:     { name: '二刀連斬・二の太刀', rangeAdd: 18, dmgMult: 1.08, fxId: 'musashi_dual2' },
        light3:     { name: '二刀交差斬り', rangeAdd: 28, dmgMult: 1.18, pushMult: 1.25, causesKnockdown: true, fxId: 'musashi_cross' },
        fwdHeavy:   { name: '疾風居合突進', startupAdd: -2, lungeMin: 15.0, rangeAdd: 42, dmgMult: 1.20, hitLevel: 'mid', fxId: 'musashi_iai' },
        lowHeavy:   { name: '低空薙ぎ払い', rangeAdd: 30, hitLevel: 'low', causesKnockdown: true, fxId: 'musashi_low_sweep' }
    },
    // --- 代表ボス：ヨハネ神父 ---
    father: {
        comboHeavy: { name: '背後の悪魔・叩きつけ', rangeAdd: 36, dmgMult: 1.22, causesKnockdown: true, fxId: 'father_demon_smash' },
        fwdHeavy:   { name: '聖十字の衝撃波', rangeAdd: 55, dmgMult: 1.15, hitLevel: 'mid', fxId: 'father_holy_wave' },
        lowHeavy:   { name: '贖罪の闇なぎ払い', rangeAdd: 24, hitLevel: 'low', causesKnockdown: true, fxId: 'father_demon_smash' }
    },
    // --- 代表ボス：ドラゴン ---
    dragon: {
        airLight:   { name: '急降下爪斬り', startupMin: 5, rangeAdd: 25, diveVx: 9.5, diveVy: 11.0, keepMomentum: true, hitLevel: 'mid', fxId: 'dragon_dive_claw' },
        airHeavy:   { name: '空中ブレス', startupMin: 7, rangeAdd: 95, dmgMult: 1.20, hoverAir: true, hitLevel: 'mid', causesKnockdown: true, fxId: 'dragon_air_breath' },
        lowHeavy:   { name: '尻尾なぎ払いダウン', rangeAdd: 45, dmgMult: 1.15, hitLevel: 'low', causesKnockdown: true, fxId: 'dragon_tail_sweep' },
        fwdHeavy:   { name: '紅蓮突進クラッシュ', rangeAdd: 38, dmgMult: 1.15, hitLevel: 'mid', fxId: 'dragon_air_breath' }
    },

    // --- トリッキー・設置・状態異常型 (13体) の固有技名＆変則モーション ---
    hanako: {
        lowLight:   { name: '足元包丁投げ', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:   { name: '包丁連斬スウィープ', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: '呪いの包丁ダッシュ', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: '怨念・包丁乱舞', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    gensan: {
        lowLight:   { name: '足元ラー油こぼし', rangeAdd: 14, fxId: 'tricky_prop' },
        lowHeavy:   { name: '焦がしラー油すくい', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: '激辛ラーメン突撃', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: '地獄の熱々ラー油浴びせ', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    kraken: {
        lowLight:   { name: 'イカスミ足払い', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:   { name: '深海触手スウィープ', rangeAdd: 20, hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: '吸盤触手ラリアット', rangeAdd: 22, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: 'クラーケン墨噴射', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    drskull: {
        lowLight:   { name: 'ローリングボーン', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:   { name: '骸骨すね砕き', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: '頭蓋突進タックル', lungeMin: 12.5, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: 'スカルブーメラン〆', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    stretcher: {
        lowLight:   { name: '車輪ひき逃げ', lungeMin: 8.5, fxId: 'tricky_prop' },
        lowHeavy:   { name: 'ストレッチャー足刈り', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: '暴走緊急搬送', lungeMin: 13.5, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: '病棟激突クラッシュ', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    bacteria: {
        lowLight:   { name: '胞子スキャッター', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:   { name: '変異粘液スウィープ', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: 'バイオハザード突進', hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: '致死性パンデミック〆', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    roentgen: {
        lowLight:   { name: '低周波X線照射', rangeAdd: 20, fxId: 'tricky_prop' },
        lowHeavy:   { name: 'スキャン足払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: 'レントゲン閃光突進', rangeAdd: 26, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: '高線量放射線バースト', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    slotjack: {
        lowLight:   { name: '小銭バラマキ', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:   { name: '777ジャックポット払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: 'レバーオン突撃', hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: 'ゴールドラッシュ散弾', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    pulserobo: {
        lowLight:   { name: '磁力パルス放電', rangeAdd: 16, fxId: 'tricky_prop' },
        lowHeavy:   { name: '磁気レールスウィープ', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: '電磁ブースター突進', lungeMin: 12.5, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: 'レールガン衝撃波', rangeAdd: 22, causesKnockdown: true, fxId: 'tricky_prop' }
    },
    phantom: {
        lowLight:   { name: '幻影カードスライス', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:   { name: 'シルクハットトリック', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: 'ミステリアスワープ斬り', lungeMin: 13.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: 'ファントムイリュージョン', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    doppel: {
        lowLight:   { name: '影分身ローキック', rangeAdd: 14, fxId: 'tricky_prop' },
        lowHeavy:   { name: 'ミラージュ足払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: 'ドッペルミラー突進', lungeMin: 12.5, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: '影分身挟撃フィニッシュ', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    vending: {
        lowLight:   { name: '低速スチール缶射出', rangeAdd: 20, fxId: 'tricky_prop' },
        lowHeavy:   { name: '取り出し口ショック', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: 'お釣りなし暴走突進', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: 'ホット＆コールド一斉射出', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    incho: {
        lowLight:   { name: '診療報酬コイン投げ', rangeAdd: 18, fxId: 'tricky_prop' },
        lowHeavy:   { name: '黄金カルテ足払い', hitLevel: 'low', causesKnockdown: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: 'VIP札束タックル', lungeMin: 12.0, hitLevel: 'mid', fxId: 'tricky_prop' },
        comboHeavy: { name: '成金バブル大盤振る舞い', causesKnockdown: true, fxId: 'tricky_prop' }
    },
    aiki: {
        light2:     { name: 'ステップ・ソバット', lungeMult: 1.22, rangeAdd: 10 },
        light3:     { name: 'マッシュ・スピンキック', rangeAdd: 18, causesKnockdown: true },
        lowLight:   { name: '悪友スコップ砂かけ', rangeAdd: 18, hitLevel: 'low', fxId: 'tricky_prop' },
        lowHeavy:   { name: '悪友召喚・穴掘り生き埋め', startupAdd: 2, activeLen: 8, recoveryAdd: 8, lungeMin: 1.5, lungeMult: 0.25, rangeAdd: 28, hitLevel: 'low', causesKnockdown: false, isPitfallBury: true, fxId: 'tricky_prop' },
        fwdHeavy:   { name: '急ぎ電話・サウナ店長熱波撃', startupAdd: 1, lungeMin: 2.0, lungeMult: 0.35, rangeAdd: 42, dmgMult: 1.08, hitLevel: 'mid', causesKnockdown: true, isSaunaSummon: true, fxId: 'tricky_prop' },
        comboHeavy: { name: '熱々ハンバーグ鍋スマッシュ', rangeAdd: 20, dmgMult: 1.12, hitLevel: 'mid', causesKnockdown: true, isStewPotSplash: true, fxId: 'tricky_prop' },
        airHeavy:   { name: '空中・煮込みハンバーグ鍋投げ', rangeAdd: 20, hitLevel: 'mid' }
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
