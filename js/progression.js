'use strict';

const LOCAL_SAVE_KEY = 'back_alley_brawl_save_v2';
const EXTRA_HIDDEN_INTRUSION_IDS = ['kurogane', 'bitbraver', 'hellshred', 'error98', 'cinemanoir', 'mofumofu', 'kouramaru', 'karin', 'sachiko', 'tanaka', 'melo', 'mira', 'masaki', 'matryona', 'drgenom', 'circusjoker', 'mokugyo', 'puppetmaestro', 'manhole', 'roulettequeen', 'kanibbean', 'zeta00', 'senju'];
const LOOP2_INTRUSION_IDS = ['masaki', 'matryona', 'drgenom', 'circusjoker', 'mokugyo', 'puppetmaestro', 'manhole', 'roulettequeen', 'kanibbean', 'zeta00', 'senju'];
function isLoop2IntrusionCharId(id) {
    return LOOP2_INTRUSION_IDS.includes(id);
}
function isIntrusionCharId(id) {
    return EXTRA_HIDDEN_INTRUSION_IDS.includes(id) ||
        (typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(id));
}
const SECRET_STORAGE_KEY = 'rojiura_brawl_secret_pass_chars_v2';
const LEGACY_MUSASHI_KEY = 'rojiura_brawl_secret_musashi_unlocked_v1';

let isSecretPassUnlocked = false;
try {
    isSecretPassUnlocked = (
        localStorage.getItem(SECRET_STORAGE_KEY) === '1' ||
        localStorage.getItem(LEGACY_MUSASHI_KEY) === '1'
    );
} catch (e) {}

let challengeLoop = 1; // 1 = 表（全27戦）, 2 = 裏（全28戦・裏ボス黒龍）
let challengeStageIndex = 0;
let challengeBossCleared = false;
let challengeLoop2StageIndex = 0;
let challengeLoop2BossCleared = false;
const DIFF_RANK_MAP = { easy: 1, normal: 2, hard: 3 };
const DIFF_META_BY_RANK = {
    0: { label: '未達成', short: '',       badge: '🏆制覇:未達成', cls: 'bg-zinc-800 border-zinc-600 text-zinc-400' },
    1: { label: '入門',   short: '🥉入門', badge: '🏆制覇:🥉入門', cls: 'bg-sky-950/90 border-sky-400 text-sky-300' },
    2: { label: '標準',   short: '🥈標準', badge: '🏆制覇:🥈標準', cls: 'bg-purple-950/90 border-purple-400 text-purple-200' },
    3: { label: '激闘',   short: '🥇激闘', badge: '🏆制覇:🥇激闘', cls: 'bg-amber-500/25 border-amber-300 text-amber-300' }
};
let challengeFullClearBestDiff = 0;
let challengeStageBestDiff = {};
let challengeLoop2StageBestDiff = {};
CHALLENGE_LADDER.forEach((_, idx) => {
    challengeStageBestDiff[idx] = 0;
    challengeLoop2StageBestDiff[idx] = 0;
});
challengeLoop2StageBestDiff[CHALLENGE_LADDER.length] = 0;

function isChallengeLoop2Unlocked() {
    return !!(challengeBossCleared || isSecretPassUnlocked);
}

function isChallengeLoop2Active() {
    return challengeLoop === 2 && isChallengeLoop2Unlocked();
}

function getActiveChallengeLadder() {
    if (isChallengeLoop2Active()) {
        return CHALLENGE_LADDER.concat(['kokuryu']);
    }
    return CHALLENGE_LADDER;
}

function getActiveChallengeStageIndex() {
    return isChallengeLoop2Active() ? challengeLoop2StageIndex : challengeStageIndex;
}

function setActiveChallengeStageIndex(idx) {
    const ladder = getActiveChallengeLadder();
    const clamped = Math.max(0, Math.min(ladder.length - 1, Number(idx) || 0));
    if (isChallengeLoop2Active()) challengeLoop2StageIndex = clamped;
    else challengeStageIndex = clamped;
}

function getActiveChallengeStageBestDiff() {
    return isChallengeLoop2Active() ? challengeLoop2StageBestDiff : challengeStageBestDiff;
}

function getActiveChallengeScaling(stageIdx) {
    const idx = Math.max(0, Number(stageIdx) || 0);
    if (!isChallengeLoop2Active()) {
        const clamped = Math.min(idx, CHALLENGE_STAGE_SCALING.length - 1);
        const s = CHALLENGE_STAGE_SCALING[clamped];
        return { hp: s.hp, atkMult: s.atkMult, mtrMult: 1.0 + clamped * 0.04, aiRate: s.aiRate, recLv: s.recLv };
    }
    if (idx >= CHALLENGE_LADDER.length) {
        return { hp: 3600, atkMult: 2.05, mtrMult: 2.00, aiRate: 0.96, recLv: 20 };
    }
    const clamped = Math.min(idx, CHALLENGE_STAGE_SCALING.length - 1);
    const b = CHALLENGE_STAGE_SCALING[clamped];
    return {
        hp: Math.round(b.hp * 1.50),
        atkMult: Number((b.atkMult * 1.30).toFixed(2)),
        mtrMult: Number((1.35 + clamped * 0.04).toFixed(2)),
        aiRate: Math.min(0.98, Number((b.aiRate + 0.14).toFixed(2))),
        recLv: Math.min(20, b.recLv + 5)
    };
}

// 2周目（裏チャレンジ）用に組み込みキャラの敵ステータスも自動強化
if (typeof computeFighterCombatStats === 'function' && !computeFighterCombatStats._loop2Wrapped) {
    const _origComputeCombatStats = computeFighterCombatStats;
    const _wrappedComputeCombatStats = function (id, isP1) {
        const res = _origComputeCombatStats(id, isP1);
        const onlineActive = (typeof isOnlineActive === 'function' && isOnlineActive());
        if (!onlineActive && typeof gameMode !== 'undefined' && gameMode === 'challenge' && isChallengeLoop2Active() && !isP1) {
            if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id)) {
                return res;
            }
            const effIdx = (typeof intrusionState !== 'undefined' && intrusionState.active && typeof intrusionState.stageIdx === 'number')
                ? intrusionState.stageIdx
                : getActiveChallengeStageIndex();
            const st = getActiveChallengeScaling(effIdx);
            return {
                maxHp: st.hp,
                atkMult: st.atkMult,
                mtrMult: st.mtrMult,
                recLv: st.recLv
            };
        }
        return res;
    };
    _wrappedComputeCombatStats._loop2Wrapped = true;
    computeFighterCombatStats = _wrappedComputeCombatStats;
    if (typeof window !== 'undefined') window.computeFighterCombatStats = _wrappedComputeCombatStats;
}

let challengeUnlocked = {};
let vsUnlocked = {};
let charUpgrades = {};

function resetUnlockAndUpgradeMaps() {
    challengeUnlocked = {};
    vsUnlocked = {};
    charUpgrades = {};
    ALL_CHAR_IDS.forEach(id => {
        const addonDefault = (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id))
            ? BABCharRegistry.isDefaultUnlocked(id)
            : false;
        const isStarterChal = (id === 'ryuji') || addonDefault;
        const isStarterVs = (id === 'ryuji' || id === 'takeshi') || addonDefault;
        challengeUnlocked[id] = isStarterChal || (isPasscodeOnlyChar(id) && isSecretPassUnlocked);
        vsUnlocked[id] = isStarterVs || (isPasscodeOnlyChar(id) && isSecretPassUnlocked);
        charUpgrades[id] = { atk: 1, hp: 1, mtr: 1 };
    });
}
resetUnlockAndUpgradeMaps();

let brawlPoints = 300;
let survivalStreak = 0;
let bestSurvivalStreak = 0;
let currentPlayerTitle = '路地裏の新人';
let equippedAuraId = 'none';
let aikiShurabaMentalEnabled = true;
let unlockedAuras = { none: true, gold: false, blue: false, crimson: false, purple: false, emerald: false };

const AURA_CATALOG = [
    { id: 'none',    name: 'オーラなし（標準）', rarity: 'DEFAULT',    rarityCls: 'bg-zinc-800 text-zinc-300 border-zinc-600',          reqDiff: 0, reqStreak: 0,  reqLabel: '初期解放',               cost: 0,   color1: 'rgba(0,0,0,0)',         color2: 'rgba(0,0,0,0)', debuffLabel: 'デバフなし',                  desc: '通常の見た目で戦います（デバフ効果なし）' },
    { id: 'blue',    name: '💠 蒼焔の闘気',      rarity: '★ NORMAL',   rarityCls: 'bg-sky-950 text-sky-300 border-sky-400',             reqDiff: 1, reqStreak: 3,  reqLabel: 'サバイバル 3連勝達成',  cost: 250, color1: 'rgba(56,189,248,0.5)',  color2: '#38bdf8',       debuffLabel: '🔻鈍化:敵速度-40%＆CT遅延',     desc: '【鈍化デバフ】攻撃ヒット時4秒間、敵の移動・突進速度を40%低下＆崩しCT遅延' },
    { id: 'emerald', name: '🌪️ 翠風の疾風気',    rarity: '★ NORMAL',   rarityCls: 'bg-emerald-950 text-emerald-300 border-emerald-400', reqDiff: 1, reqStreak: 5,  reqLabel: 'サバイバル 5連勝達成',  cost: 300, color1: 'rgba(16,185,129,0.55)', color2: '#34d399',       debuffLabel: '🔻重縛:敵のけぞり＆気絶延長',   desc: '【重縛デバフ】攻撃ヒット時4秒間、敵のくらい硬直・気絶時間を延長し反撃を封じる' },
    { id: 'purple',  name: '🔮 紫電の妖気',      rarity: '★★ RARE',    rarityCls: 'bg-purple-950 text-purple-200 border-purple-400',    reqDiff: 2, reqStreak: 10, reqLabel: 'サバイバル 10連勝達成', cost: 400, color1: 'rgba(168,85,247,0.55)', color2: '#c084fc',       debuffLabel: '🔻呪毒:敵HP＆ゲージ継続減少',   desc: '【呪毒デバフ】攻撃ヒット時4秒間、敵のHPと超必殺ゲージを毎秒じわじわ奪い続ける' },
    { id: 'crimson', name: '🔥 紅蓮の修羅気',    rarity: '★★ RARE',    rarityCls: 'bg-rose-950 text-rose-200 border-rose-400',          reqDiff: 2, reqStreak: 15, reqLabel: 'サバイバル 15連勝達成', cost: 450, color1: 'rgba(239,68,68,0.55)',  color2: '#ef4444',       debuffLabel: '🔻融解:敵被ダメ+25%＆削り3倍',  desc: '【融解デバフ】攻撃ヒット時4秒間、敵の防御を崩し被ダメージ+25%＆ガード削り3倍' },
    { id: 'gold',    name: '⚡ 黄金の覇気',      rarity: '★★★ LEGEND', rarityCls: 'bg-amber-500/30 text-amber-200 border-amber-300',    reqDiff: 3, reqStreak: 20, reqLabel: 'サバイバル 20連勝達成', cost: 600, color1: 'rgba(250,204,21,0.55)', color2: '#facc15',       debuffLabel: '🔻威圧:敵攻撃-20%＆ゲージ削り', desc: '【威圧デバフ】敵の攻撃力を常時20%低下させ、攻撃ヒット時に敵ゲージを8%削る最高峰オーラ' }
];

let lifetimeStats = {
    totalWins: 0,
    totalMatches: 0,
    counterHits: 0,
    guardCrushes: 0,
    superFinishes: 0,
    perfectRounds: 0,
    maxCombo: 0
};

let charStats = {};

function ensureCharStat(charId) {
    if (!charId) return { uses: 0, wins: 0, maxCombo: 0, maxDamage: 0 };
    if (!charStats[charId] || typeof charStats[charId] !== 'object') {
        charStats[charId] = { uses: 0, wins: 0, maxCombo: 0, maxDamage: 0 };
    }
    const s = charStats[charId];
    s.uses = Math.max(0, Math.round(Number(s.uses) || 0));
    s.wins = Math.max(0, Math.round(Number(s.wins) || 0));
    s.maxCombo = Math.max(0, Math.round(Number(s.maxCombo) || 0));
    s.maxDamage = Math.max(0, Math.round(Number(s.maxDamage) || 0));
    return s;
}

function getCharStat(charId) {
    return ensureCharStat(charId);
}

function recordCharMatchStart(charId) {
    if (!charId || (typeof gameMode !== 'undefined' && gameMode === 'training')) return;
    const s = ensureCharStat(charId);
    s.uses++;
    saveGameProgress();
}

function recordCharMatchWin(charId) {
    if (!charId || (typeof gameMode !== 'undefined' && gameMode === 'training')) return;
    const s = ensureCharStat(charId);
    s.wins++;
    saveGameProgress();
}

function recordCharCombatRecord(charId, comboHits, hitDamage) {
    if (!charId || (typeof gameMode !== 'undefined' && gameMode === 'training')) return;
    const s = ensureCharStat(charId);
    let changed = false;
    if (typeof comboHits === 'number' && comboHits > s.maxCombo) {
        s.maxCombo = Math.round(comboHits);
        changed = true;
    }
    if (typeof hitDamage === 'number' && hitDamage > s.maxDamage) {
        s.maxDamage = Math.round(hitDamage);
        changed = true;
    }
    if (changed) saveGameProgress();
}

const TROPHY_LIST = [
    { id: 'first_win',   icon: '🥊', name: '初陣の勝利',         titleReward: '路地裏の喧嘩屋',     bp: 150,  desc: 'いずれかのモードで1勝する',             check: () => lifetimeStats.totalWins >= 1 },
    { id: 'counter_5',   icon: '⚡', name: '見切りの達人',       titleReward: '閃光のカウンター',   bp: 200,  desc: 'カウンターヒットを通算5回決める',       check: () => lifetimeStats.counterHits >= 5 },
    { id: 'crush_5',     icon: '💥', name: '盾砕きの剛腕',       titleReward: 'ガード粉砕者',       bp: 200,  desc: 'ガードクラッシュを通算5回決める',       check: () => lifetimeStats.guardCrushes >= 5 },
    { id: 'super_3',     icon: '🔥', name: '奥義フィニッシャー', titleReward: '必殺の処刑人',       bp: 250,  desc: '超必殺技で通算3回トドメを刺す',         check: () => lifetimeStats.superFinishes >= 3 },
    { id: 'combo_5',     icon: '🌪️', name: '怒涛のラッシュ',     titleReward: '連撃の鬼',           bp: 200,  desc: '5ヒット以上のコンボを達成する',         check: () => lifetimeStats.maxCombo >= 5 },
    { id: 'surv_3',      icon: '🩸', name: 'サバイバル3連勝',    titleReward: '不屈の挑戦者',       bp: 250,  desc: 'サバイバルで3連勝を達成する',           check: () => bestSurvivalStreak >= 3 },
    { id: 'surv_7',      icon: '👑', name: 'サバイバル7連勝',    titleReward: '百人組手の覇者',     bp: 500,  desc: 'サバイバルで7連勝を達成する',           check: () => bestSurvivalStreak >= 7 },
    { id: 'all_unlock',  icon: '🔓', name: '全ファイター集結',   titleReward: '伝説の統率者',       bp: 1000, desc: '通常全31キャラクターを解放する',        check: () => ALL_CHAR_IDS.filter(id => !isPasscodeOnlyChar(id) && !(isIntrusionCharId(id))).every(id => !!vsUnlocked[id]) },
    { id: 'max_stat',    icon: '💪', name: '極限の肉体改造',     titleReward: '地上最強の生物',     bp: 600,  desc: 'いずれかの強化項目をLv.20にする',       check: () => ALL_CHAR_IDS.some(id => { const u = charUpgrades[id] || { atk: 1, hp: 1, mtr: 1 }; return u.atk >= MAX_UPG_LV || u.hp >= MAX_UPG_LV || u.mtr >= MAX_UPG_LV; }) },
    { id: 'chal_all_26', icon: '🏆', name: '路地裏の完全覇者',   titleReward: `全${CHALLENGE_LADDER.length}ステージ制覇王`, bp: 1000, desc: `チャレンジモード全${CHALLENGE_LADDER.length}ステージを制覇する`, check: () => !!challengeBossCleared },
    { id: 'chal_loop2_clear', icon: '🐉', name: '裏・路地裏の覇王', titleReward: '裏・路地裏の覇王', bp: 2000, desc: 'チャレンジ2周目（裏）全28ステージ＆裏ボス黒龍を制覇する', check: () => !!challengeLoop2BossCleared },
    { id: 'chal_senju_clear', icon: '🙏', name: '仏をも超えし修羅', titleReward: '仏をも超えし修羅', bp: 3000, desc: '裏STAGE 28黒龍ノーダメージ勝利後に降臨する究極隠しボス『千手観音』を撃破する', check: () => !!(vsUnlocked && vsUnlocked.senju) },
    { id: 'scen_gods_clear', icon: '☀️', name: '神域のライブクラッシャー', titleReward: '神域のライブクラッシャー', bp: 1500, desc: 'シナリオモード第1弾『神々の襲来』全5話を制覇し、降臨神アマテラスを撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('gods_invasion')) || !!(vsUnlocked && vsUnlocked.amaterasu) },
    { id: 'scen_ward_clear', icon: '🏥', name: 'コード・ブラック制圧者', titleReward: 'コード・ブラック制圧者', bp: 1800, desc: 'シナリオモード第2弾『深夜病棟・インシデント24時』全7話を制覇し、終末執刀医ドクター・ペストを撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('midnight_ward')) || !!(vsUnlocked && vsUnlocked.drpest) },
    { id: 'scen_shop_clear', icon: '🛒', name: '商店街の守護者', titleReward: '商店街の守護者', bp: 1800, desc: 'シナリオモード第3弾『商店街・大特売ウォーズ』全6話を制覇し、超巨大レジロボ『メガマート・オメガ』を撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('shopping_wars')) || !!(vsUnlocked && vsUnlocked.megamart) },
    { id: 'scen_cyber_clear', icon: '💻', name: 'システム完全修復者', titleReward: 'システム完全修復者', bp: 1900, desc: 'シナリオモード第4弾『電脳バグ大戦 ― 1998年の亡霊 ―』全6話を制覇し、終末の電脳神『ブルースクリーン・ゼロ』を撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('cyber_bug_war')) || !!(vsUnlocked && vsUnlocked.bsodzero) },
    { id: 'scen_volcano_clear', icon: '🌋', name: '筋肉火山制覇王', titleReward: '筋肉火山制覇王', bp: 2000, desc: 'シナリオモード第5弾『地下迷宮と灼熱の筋肉源泉』全7話を制覇し、灼熱の筋肉火山神『バルカン・マッスル』を撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('muscle_volcano')) || !!(vsUnlocked && vsUnlocked.vulcan) },
    { id: 'scen_legend_clear', icon: '🐉', name: '真・路地裏の伝説', titleReward: '真・路地裏の伝説', bp: 2500, desc: 'シナリオモード最終章『路地裏の伝説 ― 龍と始まりの番長 ―』全8話を制覇し、始まりの伝説『白龍』を撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('alley_legend_final')) || !!(vsUnlocked && vsUnlocked.hakuryu) },
    { id: 'scen_aiki_clear', icon: '📱', name: '黒歴史を超えし者', titleReward: '黒歴史を超えし者', bp: 2000, desc: 'シナリオ第7弾『AIKI外伝 ― 路地裏の黒歴史回避録 ―』全5話を制覇し、ブローカー・リークを撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('aiki_gaiden')) || !!(vsUnlocked && vsUnlocked.brokerleak) },
    { id: 'scen_circus_clear', icon: '🎪', name: '呪いサーカス閉園者', titleReward: '呪いサーカス閉園者', bp: 2200, desc: 'シナリオ第8弾『真夜中の呪いサーカス ― 閉園しない遊園地 ―』全6話を制覇し、団長・リングマスターを撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('cursed_circus')) || !!(vsUnlocked && vsUnlocked.ringmaster) },
    { id: 'scen_gold_clear', icon: '🏴‍☠️', name: '黄金郷の覇者', titleReward: '黄金郷の覇者', bp: 2400, desc: 'シナリオ第9弾『黄金の万馬券争奪戦 ― 路地裏カジノ＆海賊団 ―』全6話を制覇し、黄金海賊王・エルドラドを撃破する', check: () => !!(typeof BABScenario !== 'undefined' && BABScenario.isScenarioCompleted('golden_ticket_heist')) || !!(vsUnlocked && vsUnlocked.eldorado) },
    { id: 'scen_all_complete', icon: '👑', name: '全シナリオ完全制覇者', titleReward: '路地裏神話の体現者', bp: 3000, desc: 'シナリオモード全9編をすべて完全制覇する', check: () => !!(typeof BABScenario !== 'undefined' && Array.isArray(BABScenario.list) && BABScenario.list.length >= 9 && BABScenario.list.every(s => BABScenario.isScenarioCompleted(s.id))) },
    { id: 'surv_20',     icon: '👹', name: 'サバイバル20連勝',   titleReward: '魔王を統べる者',     bp: 600,  desc: 'サバイバルで20連勝を達成する',          check: () => bestSurvivalStreak >= 20 },
    { id: 'surv_30',     icon: '🪐', name: 'サバイバル30連勝',   titleReward: '金星を砕く拳',       bp: 900,  desc: 'サバイバルで30連勝を達成する',          check: () => bestSurvivalStreak >= 30 },
    { id: 'surv_40',     icon: '🕳️', name: 'サバイバル40連勝',   titleReward: '事象の地平線の覇者', bp: 1400, desc: 'サバイバルで40連勝を達成する',          check: () => bestSurvivalStreak >= 40 },
    { id: 'surv_50',     icon: '☀️', name: 'サバイバル50連勝',   titleReward: '太陽神ヘリオス超越者', bp: 2000, desc: 'サバイバルで50連勝を達成する',        check: () => bestSurvivalStreak >= 50 },
    { id: 'surv_hyakki_clear', icon: '👹', name: '百鬼を祓いし白衣の覇者', titleReward: '百鬼夜行討伐者', bp: 3000, desc: 'サバイバル50戦目ヘリオス無傷勝利後に顕現する隠し大ボス『百鬼夜行・大妖魔』を撃破し看護師長を解放する', check: () => !!(vsUnlocked && vsUnlocked.hyakki) }
];
let unlockedTrophies = {};
let secretToastTimer = null;

function getUpgradeCost(currentLv) {
    return Math.min(800, currentLv * 100);
}

function flashSaveBadge(text = 'AUTO SAVED ✓') {
    const el = document.getElementById('save-status-text');
    if (!el) return;
    el.textContent = text;
}

function saveGameProgress() {
    try {
        const payload = {
            brawlPoints,
            bestSurvivalStreak,
            currentPlayerTitle,
            equippedAuraId,
            unlockedAuras,
            challengeLoop,
            challengeStageIndex,
            challengeBossCleared,
            challengeLoop2StageIndex,
            challengeLoop2BossCleared,
            challengeFullClearBestDiff,
            challengeStageBestDiff,
            challengeLoop2StageBestDiff,
            challengeUnlocked,
            vsUnlocked,
            charUpgrades,
            lifetimeStats,
            charStats,
            unlockedTrophies,
            aikiShurabaMentalEnabled,
            scenarioProgress: (typeof BABScenario !== 'undefined' ? BABScenario.getProgress() : (typeof scenarioProgress !== 'undefined' ? scenarioProgress : {}))
        };
        localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(payload));
        flashSaveBadge('AUTO SAVED ✓');
    } catch (e) {}
}

function loadGameProgress() {
    try {
        isSecretPassUnlocked = (
            localStorage.getItem(SECRET_STORAGE_KEY) === '1' ||
            localStorage.getItem(LEGACY_MUSASHI_KEY) === '1'
        );
    } catch (e) {
        isSecretPassUnlocked = false;
    }
    challengeLoop = 1;
    challengeStageIndex = 0;
    challengeBossCleared = false;
    challengeLoop2StageIndex = 0;
    challengeLoop2BossCleared = false;
    challengeFullClearBestDiff = 0;
    CHALLENGE_LADDER.forEach((_, idx) => {
        challengeStageBestDiff[idx] = 0;
        challengeLoop2StageBestDiff[idx] = 0;
    });
    challengeLoop2StageBestDiff[CHALLENGE_LADDER.length] = 0;
    resetUnlockAndUpgradeMaps();

    try {
        const raw = localStorage.getItem(LOCAL_SAVE_KEY);
        if (raw) {
            const data = JSON.parse(raw);
            if (typeof data.brawlPoints === 'number') brawlPoints = data.brawlPoints;
            if (typeof data.bestSurvivalStreak === 'number') bestSurvivalStreak = data.bestSurvivalStreak;
            if (typeof data.currentPlayerTitle === 'string') currentPlayerTitle = data.currentPlayerTitle;
            if (typeof data.equippedAuraId === 'string') equippedAuraId = data.equippedAuraId;
            if (data.unlockedAuras) unlockedAuras = { ...unlockedAuras, ...data.unlockedAuras };
            if (typeof data.challengeLoop === 'number') {
                challengeLoop = data.challengeLoop === 2 ? 2 : 1;
            }
            if (typeof data.challengeStageIndex === 'number') {
                challengeStageIndex = Math.min(CHALLENGE_LADDER.length - 1, Math.max(0, data.challengeStageIndex));
            }
            if (typeof data.challengeBossCleared === 'boolean') challengeBossCleared = data.challengeBossCleared;
            if (typeof data.challengeLoop2StageIndex === 'number') {
                challengeLoop2StageIndex = Math.min(CHALLENGE_LADDER.length, Math.max(0, data.challengeLoop2StageIndex));
            }
            if (typeof data.challengeLoop2BossCleared === 'boolean') challengeLoop2BossCleared = data.challengeLoop2BossCleared;
            if (typeof data.challengeFullClearBestDiff === 'number') {
                challengeFullClearBestDiff = Math.max(0, Math.min(3, data.challengeFullClearBestDiff));
            }
            if (data.challengeStageBestDiff) {
                CHALLENGE_LADDER.forEach((_, idx) => {
                    if (typeof data.challengeStageBestDiff[idx] === 'number') {
                        challengeStageBestDiff[idx] = Math.max(0, Math.min(3, data.challengeStageBestDiff[idx]));
                    }
                });
            }
            if (data.challengeLoop2StageBestDiff) {
                for (let idx = 0; idx <= CHALLENGE_LADDER.length; idx++) {
                    if (typeof data.challengeLoop2StageBestDiff[idx] === 'number') {
                        challengeLoop2StageBestDiff[idx] = Math.max(0, Math.min(3, data.challengeLoop2StageBestDiff[idx]));
                    }
                }
            }
            if (challengeBossCleared && challengeFullClearBestDiff === 0) {
                challengeFullClearBestDiff = 1;
            }
            if (data.challengeUnlocked) challengeUnlocked = { ...challengeUnlocked, ...data.challengeUnlocked };
            if (data.vsUnlocked) vsUnlocked = { ...vsUnlocked, ...data.vsUnlocked };
            if (data.charUpgrades) {
                ALL_CHAR_IDS.forEach(id => {
                    if (data.charUpgrades[id]) {
                        charUpgrades[id] = { ...charUpgrades[id], ...data.charUpgrades[id] };
                    }
                });
            }
            if (data.lifetimeStats) lifetimeStats = { ...lifetimeStats, ...data.lifetimeStats };
            if (data.charStats && typeof data.charStats === 'object') {
                charStats = {};
                Object.keys(data.charStats).forEach(k => {
                    const src = data.charStats[k];
                    if (src && typeof src === 'object') {
                        charStats[k] = {
                            uses: Math.max(0, Math.round(Number(src.uses) || 0)),
                            wins: Math.max(0, Math.round(Number(src.wins) || 0)),
                            maxCombo: Math.max(0, Math.round(Number(src.maxCombo) || 0)),
                            maxDamage: Math.max(0, Math.round(Number(src.maxDamage) || 0))
                        };
                    }
                });
            }
            if (data.unlockedTrophies) unlockedTrophies = { ...unlockedTrophies, ...data.unlockedTrophies };
            if (typeof data.aikiShurabaMentalEnabled === 'boolean') aikiShurabaMentalEnabled = data.aikiShurabaMentalEnabled;
            if (data.scenarioProgress && typeof data.scenarioProgress === 'object') {
                window.scenarioProgress = {
                    notifiedUnlocks: Object.assign({}, data.scenarioProgress.notifiedUnlocks || {}),
                    clearedStages: Object.assign({}, data.scenarioProgress.clearedStages || {}),
                    completed: Object.assign({}, data.scenarioProgress.completed || {})
                };
            }
        }
    } catch (e) {}

    ALL_CHAR_IDS.forEach(id => {
        const isAddon = (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id));
        const addonDefault = isAddon ? BABCharRegistry.isDefaultUnlocked(id) : false;
        if (typeof challengeUnlocked[id] === 'undefined') challengeUnlocked[id] = (id === 'ryuji' || addonDefault);
        if (typeof vsUnlocked[id] === 'undefined') vsUnlocked[id] = (id === 'ryuji' || id === 'takeshi' || addonDefault);
        if (isAddon && addonDefault) {
            challengeUnlocked[id] = true;
            vsUnlocked[id] = true;
        }
        if (!charUpgrades[id] || typeof charUpgrades[id] !== 'object') {
            charUpgrades[id] = { atk: 1, hp: 1, mtr: 1 };
        } else {
            charUpgrades[id].atk = Math.max(1, Math.min(MAX_UPG_LV, Number(charUpgrades[id].atk) || 1));
            charUpgrades[id].hp  = Math.max(1, Math.min(MAX_UPG_LV, Number(charUpgrades[id].hp)  || 1));
            charUpgrades[id].mtr = Math.max(1, Math.min(MAX_UPG_LV, Number(charUpgrades[id].mtr) || 1));
        }
    });

    CHALLENGE_LADDER.forEach((_, idx) => {
        if (typeof challengeStageBestDiff[idx] !== 'number') challengeStageBestDiff[idx] = 0;
        if (typeof challengeLoop2StageBestDiff[idx] !== 'number') challengeLoop2StageBestDiff[idx] = 0;
    });
    if (typeof challengeLoop2StageBestDiff[CHALLENGE_LADDER.length] !== 'number') {
        challengeLoop2StageBestDiff[CHALLENGE_LADDER.length] = 0;
    }
    if (!isChallengeLoop2Unlocked()) challengeLoop = 1;

    if (bestSurvivalStreak >= 20) { challengeUnlocked.maou   = true; vsUnlocked.maou   = true; }
    if (bestSurvivalStreak >= 30) { challengeUnlocked.venus  = true; vsUnlocked.venus  = true; }
    if (bestSurvivalStreak >= 40) { challengeUnlocked.abyss  = true; vsUnlocked.abyss  = true; }
    if (bestSurvivalStreak >= 50) { challengeUnlocked.helios = true; vsUnlocked.helios = true; }

    // ミニゲーム『路地裏ラン』全3ステージ条件達成(👑)による No.75『キノコばぁ』自動解放同期
    try {
        let mgKinokoUnlocked = (localStorage.getItem('back_alley_run_kinokobaa_unlocked_v1') === '1');
        if (!mgKinokoUnlocked) {
            const rawMg = localStorage.getItem('back_alley_run_minigame_v1');
            if (rawMg) {
                const parsedMg = JSON.parse(rawMg);
                if (parsedMg && Array.isArray(parsedMg.crownCleared) && parsedMg.crownCleared.length >= 3 &&
                    parsedMg.crownCleared[0] && parsedMg.crownCleared[1] && parsedMg.crownCleared[2]) {
                    mgKinokoUnlocked = true;
                }
            }
        }
        if (mgKinokoUnlocked) {
            challengeUnlocked.kinokobaa = true;
            vsUnlocked.kinokobaa = true;
        }
        // AIKI専用ミニゲーム『魔界サウナ村!!』制覇による No.76『闇落ちUNKO』自動解放同期
        let mgDarkUnkoUnlocked = (localStorage.getItem('back_alley_aiki_makai_unlocked_v1') === '1');
        if (!mgDarkUnkoUnlocked) {
            const rawMk = localStorage.getItem('back_alley_aiki_makai_save_v1');
            if (rawMk) {
                const parsedMk = JSON.parse(rawMk);
                if (parsedMk && parsedMk.princessRescued) mgDarkUnkoUnlocked = true;
            }
        }
        if (mgDarkUnkoUnlocked) {
            challengeUnlocked.darkunko = true;
            vsUnlocked.darkunko = true;
        }
        let mgVargosUnlocked = (localStorage.getItem('back_alley_bitbraver_quest_unlocked_v1') === '1');
        try {
            const rawDq = localStorage.getItem('back_alley_bitbraver_quest_meta_v1');
            if (rawDq && JSON.parse(rawDq).vargosDefeated) mgVargosUnlocked = true;
        } catch (e) {}
        if (mgVargosUnlocked) {
            challengeUnlocked.vargos = true;
            vsUnlocked.vargos = true;
        }
        // ドットクエスト!! 100%完全クリア特典：No.78『マザー・キノコ婆』自動解放同期
        let mgMotherKinokoUnlocked = (localStorage.getItem('bab_unlock_mother_kinoko') === '1');
        try {
            const rawDqM = localStorage.getItem('back_alley_bitbraver_quest_meta_v1');
            if (rawDqM && JSON.parse(rawDqM).motherKinokoDefeated) mgMotherKinokoUnlocked = true;
        } catch (e) {}
        if (vsUnlocked.mother_kinoko || challengeUnlocked.mother_kinoko) mgMotherKinokoUnlocked = true;
        if (mgMotherKinokoUnlocked) {
            challengeUnlocked.mother_kinoko = true;
            vsUnlocked.mother_kinoko = true;
        }
    } catch (e) {}

    if (isSecretPassUnlocked) {
        let hasFullPassStorage = false;
        try { hasFullPassStorage = localStorage.getItem(SECRET_STORAGE_KEY) === '1'; } catch (e) {}
        if (hasFullPassStorage) {
            ALL_CHAR_IDS.forEach(id => {
                vsUnlocked[id] = true;
                challengeUnlocked[id] = true;
            });
        } else {
            ['musashi', 'father', 'matron'].forEach(id => {
                vsUnlocked[id] = true;
                challengeUnlocked[id] = true;
            });
        }
    }
}

function openResetConfirmModal() {
    sfx.init();
    sfx.block();
    document.getElementById('reset-confirm-modal').classList.remove('hidden');
}

function closeResetConfirmModal() {
    document.getElementById('reset-confirm-modal').classList.add('hidden');
}

function executeDataReset() {
    sfx.init();
    sfx.koSound();
    isSecretPassUnlocked = false;
    brawlPoints = 300;
    survivalStreak = 0;
    bestSurvivalStreak = 0;
    currentPlayerTitle = '路地裏の新人';
    equippedAuraId = 'none';
    unlockedAuras = { none: true, gold: false, blue: false, crimson: false, purple: false, emerald: false };
    aikiShurabaMentalEnabled = true;
    challengeLoop = 1;
    challengeStageIndex = 0;
    challengeBossCleared = false;
    challengeLoop2StageIndex = 0;
    challengeLoop2BossCleared = false;
    challengeFullClearBestDiff = 0;
    CHALLENGE_LADDER.forEach((_, idx) => {
        challengeStageBestDiff[idx] = 0;
        challengeLoop2StageBestDiff[idx] = 0;
    });
    challengeLoop2StageBestDiff[CHALLENGE_LADDER.length] = 0;
    if (typeof challengeContinuesUsed !== 'undefined') challengeContinuesUsed = 0;
    if (typeof clearIntrusionState === 'function') clearIntrusionState();
    resetUnlockAndUpgradeMaps();
    lifetimeStats = { totalWins: 0, totalMatches: 0, counterHits: 0, guardCrushes: 0, superFinishes: 0, perfectRounds: 0, maxCombo: 0 };
    charStats = {};
    unlockedTrophies = {};
    if (typeof BABScenario !== 'undefined' && typeof BABScenario.resetScenarioProgress === 'function') BABScenario.resetScenarioProgress();
    try {
        localStorage.removeItem(LOCAL_SAVE_KEY);
        localStorage.removeItem(SECRET_STORAGE_KEY);
        localStorage.removeItem(LEGACY_MUSASHI_KEY);
    } catch (e) {}
    saveGameProgress();
    closeResetConfirmModal();
    closeProgressionModal();
    if (typeof closeSettingsModal === 'function') closeSettingsModal();
    updateTitleUnlockStatus();
    if (typeof refreshCharacterCardsUI === 'function') refreshCharacterCardsUI();
    if (typeof returnToTitle === 'function') returnToTitle();
}

function awardBP(amount, reasonText = '') {
    brawlPoints += amount;
    updateBPDisplays();
    if (reasonText && typeof spawnCallout === 'function') {
        spawnCallout(`💰 +${amount} BP (${reasonText})`, V_WIDTH / 2, 115, '#fde047');
    }
    checkTrophies();
    saveGameProgress();
}

function updateBPDisplays() {
    const topBadge = document.getElementById('top-bp-badge');
    const titleBp = document.getElementById('title-bp-display');
    const progBp = document.getElementById('prog-bp-amount');
    const titleRank = document.getElementById('title-player-title');
    const progRank = document.getElementById('prog-player-title');
    const survBest = document.getElementById('title-survival-best');
    const chalBest = document.getElementById('title-challenge-best');
    const homeChalProg = document.getElementById('home-challenge-progress');
    const homeChalBar = document.getElementById('home-challenge-bar');
    const homeChalNext = document.getElementById('home-challenge-next');
    const auraBadge = document.getElementById('aura-tab-clear-badge');
    const diffMeta = DIFF_META_BY_RANK[challengeFullClearBestDiff] || DIFF_META_BY_RANK[0];

    const activeLadder = getActiveChallengeLadder();
    const activeBestMap = getActiveChallengeStageBestDiff();
    const loop2On = isChallengeLoop2Active();
    let clearedCount = 0;
    for (let i = 0; i < activeLadder.length; i++) {
        if ((activeBestMap[i] || 0) > 0) clearedCount++;
    }

    if (topBadge) topBadge.textContent = `${brawlPoints}BP`;
    if (titleBp) titleBp.textContent = `💰 ${brawlPoints} BP`;
    if (progBp) progBp.textContent = `${brawlPoints}`;
    if (titleRank) titleRank.textContent = `称号：${currentPlayerTitle}`;
    if (progRank) progRank.textContent = `現在の称号：${currentPlayerTitle} ／ チャレンジ最高制覇：${diffMeta.short || '未達成'}`;
    if (survBest) survBest.textContent = `🔥最高:${bestSurvivalStreak}連勝`;
    if (chalBest) {
        if (challengeFullClearBestDiff > 0 || challengeBossCleared) {
            chalBest.textContent = challengeFullClearBestDiff > 0 ? diffMeta.badge : `🏆全${CHALLENGE_LADDER.length}ステージ制覇!`;
            chalBest.className = `px-2 py-0.5 rounded border font-black text-[10px] whitespace-nowrap ${diffMeta.cls}`;
        } else {
            chalBest.textContent = '';
            chalBest.className = 'hidden';
        }
    }
    if (homeChalProg) {
        if (loop2On) {
            homeChalProg.textContent = challengeLoop2BossCleared
                ? `🐉2周目(裏)全${activeLadder.length}戦制覇!`
                : `🔥裏・進行度 ${clearedCount}/${activeLadder.length}`;
        } else {
            homeChalProg.textContent = challengeBossCleared
                ? `👑1周目制覇／🔥2周目(裏)解禁!`
                : `進行度 ${clearedCount}/${activeLadder.length}`;
        }
    }
    if (homeChalBar) {
        const pct = Math.min(100, Math.round((clearedCount / Math.max(1, activeLadder.length)) * 100));
        homeChalBar.style.width = `${pct}%`;
    }
    if (homeChalNext) {
        if (loop2On && challengeLoop2BossCleared) {
            homeChalNext.textContent = '🐉 裏ボス『黒龍』撃破済（表・裏全ステージ自由選択可／BP1.5倍）';
        } else if (!loop2On && challengeBossCleared) {
            homeChalNext.textContent = '🔥 2周目（裏・全28戦／裏ボス黒龍／報酬BP1.5倍）解禁中！';
        } else {
            let nextIdx = getActiveChallengeStageIndex();
            if ((activeBestMap[nextIdx] || 0) > 0) {
                const firstUnclear = activeLadder.findIndex((_, idx) => (activeBestMap[idx] || 0) === 0);
                if (firstUnclear !== -1) nextIdx = firstUnclear;
            }
            nextIdx = Math.max(0, Math.min(activeLadder.length - 1, nextIdx));
            const nextCid = activeLadder[nextIdx];
            const nextName = CHAR_DISPLAY_NAMES[nextCid] || nextCid;
            const stageTag = nextIdx === activeLadder.length - 1
                ? (loop2On ? `裏BOSS (STAGE ${nextIdx + 1})` : `BOSS (STAGE ${nextIdx + 1})`)
                : (loop2On ? `裏S${nextIdx + 1}` : `STAGE ${nextIdx + 1}`);
            homeChalNext.textContent = `NEXT ▸ ${stageTag}：${nextName}`;
        }
    }
    if (auraBadge) {
        auraBadge.textContent = `🔥サバイバル最高：${bestSurvivalStreak}連勝`;
        auraBadge.className = 'px-2 py-0.5 rounded bg-rose-950 border border-rose-400 text-[10px] font-black text-rose-200';
    }
}

function checkTrophies() {
    TROPHY_LIST.forEach(t => {
        if (!unlockedTrophies[t.id] && t.check()) {
            unlockedTrophies[t.id] = true;
            brawlPoints += t.bp;
            currentPlayerTitle = t.titleReward;
            if (typeof spawnCallout === 'function') {
                spawnCallout(`🎖️ 実績『${t.name}』(+${t.bp}BP)`, V_WIDTH / 2, 85, '#34d399');
            }
        }
    });
    updateBPDisplays();
}

function openProgressionModal(defaultTab = 'shop') {
    sfx.init();
    sfx.block();
    updateBPDisplays();
    switchProgressionTab(defaultTab);
    document.getElementById('progression-modal').classList.remove('hidden');
}

function closeProgressionModal() {
    document.getElementById('progression-modal').classList.add('hidden');
    if (typeof gameState !== 'undefined' && gameState === 'select' && typeof syncSelectPreviewFighters === 'function') {
        syncSelectPreviewFighters();
    }
}

function switchProgressionTab(tabName) {
    ['shop', 'aura', 'trophy'].forEach(t => {
        const pane = document.getElementById('prog-tab-' + t);
        const btn = document.getElementById('tab-btn-' + t);
        if (pane) pane.classList.toggle('hidden', t !== tabName);
        if (btn) {
            btn.className = (t === tabName)
                ? 'py-2 rounded-xl font-black text-xs sm:text-sm bg-amber-500 text-black shadow cursor-pointer'
                : 'py-2 rounded-xl font-black text-xs sm:text-sm bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
        }
    });
    if (tabName === 'shop') renderUpgradeShopList();
    if (tabName === 'aura') renderAuraShopList();
    if (tabName === 'trophy') renderTrophyList();
}

function renderUpgradeShopList() {
    const container = document.getElementById('upgrade-char-list');
    if (!container) return;
    container.innerHTML = ALL_CHAR_IDS.map(id => {
        const unlocked = isPasscodeOnlyChar(id) ? !!(isSecretPassUnlocked || vsUnlocked[id] || challengeUnlocked[id]) : !!(vsUnlocked[id] || challengeUnlocked[id]);
        const up = charUpgrades[id] || { atk: 1, hp: 1, mtr: 1 };
        const meta = CHAR_CARD_META[id];
        if (!unlocked) {
            const unlockHint = getCharUnlockRequirementText(id);
            return `<div class="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between opacity-50">
                <div><div class="text-xs font-bold text-zinc-500">🔒 SECRET FIGHTER</div><div class="text-sm font-black text-zinc-400">？？？</div></div>
                <span class="text-[11px] text-zinc-400 font-bold">${unlockHint}</span>
            </div>`;
        }
        const { atkStep, hpStep, mtrStep } = getCharUpgradeSteps(id);
        const atkCost = getUpgradeCost(up.atk);
        const hpCost = getUpgradeCost(up.hp);
        const mtrCost = getUpgradeCost(up.mtr);
        let extraPassiveHtml = '';
        if (id === 'aiki') {
            const shUnlocked = (typeof isAikiShurabaMentalUnlocked === 'function' && isAikiShurabaMentalUnlocked());
            const shOn = shUnlocked && !!aikiShurabaMentalEnabled;
            extraPassiveHtml = shUnlocked
                ? `<div class="mt-2 pt-2 border-t border-rose-500/35 flex flex-wrap items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <div class="text-[10.5px] font-black ${shOn ? 'text-rose-300' : 'text-zinc-400'}">🔥 専用強化『修羅場メンタル』 ${shOn ? '【ON：発動中】' : '【OFF：停止中】'}</div>
                        <div class="text-[9.5px] text-zinc-300 leading-snug">総合Lv+20(最大Lv.120) ／ ゲージ効率+15% ／ 特盛5倍デミグラス鍋(威力1.15倍＆超巨大化) ／ 目の腫れLv.1開始（※フリー対戦は公平ルール維持）</div>
                    </div>
                    <button type="button" onclick="toggleAikiShurabaMental()" class="px-3 py-1.5 rounded-lg font-black text-[11px] cursor-pointer active:scale-95 transition-all whitespace-nowrap flex-shrink-0 ${shOn ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-black shadow' : 'bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300'}">${shOn ? '🔥 ON（クリックでOFF）' : '⚪ OFF（クリックでON）'}</button>
                </div>`
                : `<div class="mt-2 pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                    <div class="text-[10px] font-bold text-zinc-400">🔒 専用強化『修羅場メンタル』：シナリオ第7弾『AIKI外伝』全5話クリアで解禁（ON/OFF切替可）</div>
                </div>`;
        }
        const dispLv = (typeof getCharDisplayLevel === 'function') ? getCharDisplayLevel(id, true) : 1;
        const lvBadgeCls = dispLv > 100
            ? 'bg-gradient-to-r from-rose-600/80 to-amber-500/80 border-amber-300 text-white'
            : (dispLv >= 100 ? 'bg-amber-500/25 border-amber-300 text-amber-200' : 'bg-zinc-800 border-zinc-600 text-zinc-300');
        return `<div class="p-3 rounded-xl bg-zinc-950/95 border ${id === 'aiki' ? 'border-rose-500/60' : 'border-zinc-700/80'}">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                    <div class="text-[10px] font-bold ${meta.color}">${meta.role}</div>
                    <div class="flex items-center gap-1.5 flex-wrap"><span class="text-sm font-black text-white">${meta.name}</span><span class="px-1.5 py-0.5 rounded border text-[10px] font-black ${lvBadgeCls}">${dispLv > 100 ? '🔥' : '★'}Lv.${dispLv}</span></div>
                    <div class="text-[10px] text-zinc-400">攻撃:+${(up.atk - 1) * atkStep}% / HP:+${(up.hp - 1) * hpStep} / ゲージ:+${(up.mtr - 1) * mtrStep}% (最大Lv.${MAX_UPG_LV})</div>
                </div>
                <div class="grid grid-cols-3 gap-1.5">
                    <button onclick="buyStatUpgrade('${id}', 'atk')" class="px-2 py-1.5 rounded-lg border ${up.atk >= MAX_UPG_LV ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300' : 'border-sky-500/70 bg-sky-950/60 hover:bg-sky-900 text-white'} text-center cursor-pointer">
                        <div class="text-[10px] font-black text-sky-300">⚔️攻撃 Lv.${up.atk}/${MAX_UPG_LV}</div>
                        <div class="text-[9px] text-amber-300 font-bold">${up.atk >= MAX_UPG_LV ? 'MAX' : atkCost + ' BP'}</div>
                    </button>
                    <button onclick="buyStatUpgrade('${id}', 'hp')" class="px-2 py-1.5 rounded-lg border ${up.hp >= MAX_UPG_LV ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300' : 'border-emerald-500/70 bg-emerald-950/60 hover:bg-emerald-900 text-white'} text-center cursor-pointer">
                        <div class="text-[10px] font-black text-emerald-300">❤️体力 Lv.${up.hp}/${MAX_UPG_LV}</div>
                        <div class="text-[9px] text-amber-300 font-bold">${up.hp >= MAX_UPG_LV ? 'MAX' : hpCost + ' BP'}</div>
                    </button>
                    <button onclick="buyStatUpgrade('${id}', 'mtr')" class="px-2 py-1.5 rounded-lg border ${up.mtr >= MAX_UPG_LV ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300' : 'border-purple-500/70 bg-purple-950/60 hover:bg-purple-900 text-white'} text-center cursor-pointer">
                        <div class="text-[10px] font-black text-purple-300">⚡ゲージ Lv.${up.mtr}/${MAX_UPG_LV}</div>
                        <div class="text-[9px] text-amber-300 font-bold">${up.mtr >= MAX_UPG_LV ? 'MAX' : mtrCost + ' BP'}</div>
                    </button>
                </div>
            </div>
            ${extraPassiveHtml}
        </div>`;
    }).join('');
}


function setAikiShurabaMentalEnabled(enabled) {
    if (typeof isAikiShurabaMentalUnlocked === 'function' && !isAikiShurabaMentalUnlocked()) {
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        return false;
    }
    aikiShurabaMentalEnabled = !!enabled;
    if (typeof sfx !== 'undefined' && sfx) {
        sfx.init();
        if (aikiShurabaMentalEnabled) sfx.superFlash();
        else sfx.block();
    }
    saveGameProgress();
    if (typeof renderUpgradeShopList === 'function') renderUpgradeShopList();
    if (typeof BABCodex !== 'undefined' && typeof BABCodex.refreshDetail === 'function') BABCodex.refreshDetail();
    if (typeof BABScenario !== 'undefined' && typeof BABScenario.refreshScenarioModal === 'function') BABScenario.refreshScenarioModal();
    if (typeof refreshCharacterCardsUI === 'function') refreshCharacterCardsUI();
    if (typeof gameState !== 'undefined' && gameState === 'select' && typeof syncSelectPreviewFighters === 'function') {
        syncSelectPreviewFighters();
    }
    if (typeof player1 !== 'undefined' && player1 && player1.id === 'aiki' && typeof computeFighterCombatStats === 'function') {
        const st = computeFighterCombatStats('aiki', true);
        player1.mtrMult = st.mtrMult;
        player1._shurabaAnnounced = false;
    }
    return aikiShurabaMentalEnabled;
}

function toggleAikiShurabaMental() {
    return setAikiShurabaMentalEnabled(!aikiShurabaMentalEnabled);
}

function buyStatUpgrade(charId, statKey) {
    sfx.init();
    const up = charUpgrades[charId];
    if (!up || up[statKey] >= MAX_UPG_LV) { sfx.block(); return; }
    const cost = getUpgradeCost(up[statKey]);
    if (brawlPoints < cost) { sfx.hitLight(); return; }
    brawlPoints -= cost;
    up[statKey]++;
    sfx.superFlash();
    checkTrophies();
    updateBPDisplays();
    renderUpgradeShopList();
    saveGameProgress();
}

function renderAuraShopList() {
    const container = document.getElementById('aura-shop-list');
    if (!container) return;
    updateBPDisplays();
    container.innerHTML = AURA_CATALOG.map(a => {
        const owned = !!unlockedAuras[a.id];
        const equipped = equippedAuraId === a.id;
        const reqSt = a.reqStreak || 0;
        const canPurchase = bestSurvivalStreak >= reqSt;
        const canAfford = brawlPoints >= a.cost;

        let btnHtml = '';
        if (equipped) {
            btnHtml = `<button onclick="buyOrEquipAura('${a.id}')" class="px-3 py-1.5 rounded-xl font-black text-xs whitespace-nowrap cursor-pointer flex-shrink-0 bg-amber-400 text-black shadow">✓ 装着中</button>`;
        } else if (owned) {
            btnHtml = `<button onclick="buyOrEquipAura('${a.id}')" class="px-3 py-1.5 rounded-xl font-black text-xs whitespace-nowrap cursor-pointer flex-shrink-0 bg-sky-600 hover:bg-sky-500 text-white shadow">装着する</button>`;
        } else if (!canPurchase) {
            btnHtml = `<button onclick="buyOrEquipAura('${a.id}')" class="px-2.5 py-1.5 rounded-xl font-bold text-[10px] whitespace-nowrap cursor-not-allowed flex-shrink-0 bg-zinc-900 text-rose-300 border border-zinc-700">🔒 サバイバル${reqSt}連勝で解放</button>`;
        } else {
            btnHtml = `<button onclick="buyOrEquipAura('${a.id}')" class="px-3 py-1.5 rounded-xl font-black text-xs whitespace-nowrap cursor-pointer flex-shrink-0 ${canAfford ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow hover:brightness-110' : 'bg-zinc-800 text-amber-300 border border-amber-500/60'}">💰 ${a.cost} BPで購入</button>`;
        }

        return `<div class="p-3 rounded-xl bg-zinc-950/90 border-2 ${equipped ? 'border-amber-400' : (canPurchase ? 'border-zinc-700' : 'border-zinc-800/80 opacity-75')} flex items-center justify-between gap-2">
            <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="px-1.5 py-0.5 rounded border text-[9px] font-black ${a.rarityCls}">${a.rarity}</span>
                    <span class="text-xs sm:text-sm font-black text-white">${a.name}</span>
                    ${a.id !== 'none' ? `<span class="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-500/70 text-[9px] font-black text-rose-300">${a.debuffLabel}</span>` : ''}
                </div>
                <div class="text-[10px] text-zinc-300 mt-1 leading-snug">${a.desc}</div>
                ${reqSt > 0 ? `<div class="text-[10px] font-bold mt-1 ${canPurchase ? 'text-emerald-400' : 'text-amber-300/90'}">${canPurchase ? '🔓 購入権解放済' : '🔒 解放条件'}：サバイバル ${reqSt}連勝達成 (現在最高 ${bestSurvivalStreak}連勝)</div>` : ''}
            </div>
            ${btnHtml}
        </div>`;
    }).join('');
}

function buyOrEquipAura(auraId) {
    sfx.init();
    const aura = AURA_CATALOG.find(a => a.id === auraId);
    if (!aura) return;
    if (unlockedAuras[auraId]) {
        equippedAuraId = auraId;
        sfx.block();
        renderAuraShopList();
        saveGameProgress();
        return;
    }
    if (bestSurvivalStreak < (aura.reqStreak || 0)) {
        sfx.hitLight();
        return;
    }
    if (brawlPoints < aura.cost) { sfx.hitLight(); return; }
    brawlPoints -= aura.cost;
    unlockedAuras[auraId] = true;
    equippedAuraId = auraId;
    sfx.superFlash();
    updateBPDisplays();
    renderAuraShopList();
    saveGameProgress();
}

function renderTrophyList() {
    const statsGrid = document.getElementById('lifetime-stats-grid');
    if (statsGrid) {
        const winRate = lifetimeStats.totalMatches > 0
            ? Math.round((lifetimeStats.totalWins / lifetimeStats.totalMatches) * 100)
            : 0;
        statsGrid.innerHTML = `
            <div class="p-2.5 rounded-xl bg-zinc-950/95 border border-amber-500/50 text-center shadow">
                <div class="text-[10px] font-bold text-zinc-400">🏆 通算勝利数</div>
                <div class="text-base sm:text-lg font-black text-amber-400 mt-0.5">${lifetimeStats.totalWins} <span class="text-[10px] text-zinc-300">勝</span></div>
                <div class="text-[9px] text-zinc-400 font-bold">勝率 ${winRate}% / 最高${bestSurvivalStreak}連勝</div>
            </div>
            <div class="p-2.5 rounded-xl bg-zinc-950/95 border border-sky-500/50 text-center shadow">
                <div class="text-[10px] font-bold text-zinc-400">⚡ カウンター回数</div>
                <div class="text-base sm:text-lg font-black text-sky-400 mt-0.5">${lifetimeStats.counterHits} <span class="text-[10px] text-zinc-300">回</span></div>
                <div class="text-[9px] text-zinc-400 font-bold">崩し潰し成功数</div>
            </div>
            <div class="p-2.5 rounded-xl bg-zinc-950/95 border border-pink-500/50 text-center shadow">
                <div class="text-[10px] font-bold text-zinc-400">💥 ガード粉砕数</div>
                <div class="text-base sm:text-lg font-black text-pink-400 mt-0.5">${lifetimeStats.guardCrushes} <span class="text-[10px] text-zinc-300">回</span></div>
                <div class="text-[9px] text-zinc-400 font-bold">GUARD CRUSH</div>
            </div>
            <div class="p-2.5 rounded-xl bg-zinc-950/95 border border-rose-500/50 text-center shadow">
                <div class="text-[10px] font-bold text-zinc-400">🌪️ 最大コンボ</div>
                <div class="text-base sm:text-lg font-black text-rose-400 mt-0.5">${lifetimeStats.maxCombo} <span class="text-[10px] text-zinc-300">HIT</span></div>
                <div class="text-[9px] text-zinc-400 font-bold">超必殺KO: ${lifetimeStats.superFinishes}回</div>
            </div>
        `;
    }

    const container = document.getElementById('trophy-list-container');
    if (!container) return;
    container.innerHTML = TROPHY_LIST.map(t => {
        const done = !!unlockedTrophies[t.id];
        return `<div class="p-2.5 rounded-xl border ${done ? 'bg-amber-950/35 border-amber-500/70' : 'bg-zinc-950/80 border-zinc-800 opacity-70'} flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
                <div class="text-xl">${done ? t.icon : '🔒'}</div>
                <div>
                    <div class="text-xs font-black ${done ? 'text-amber-300' : 'text-zinc-400'}">${t.name} <span class="text-[10px] text-sky-300">（称号：${t.titleReward}）</span></div>
                    <div class="text-[10px] text-zinc-300">${t.desc}</div>
                </div>
            </div>
            <div class="text-right">
                <span class="px-2 py-0.5 rounded text-[10px] font-black ${done ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50' : 'bg-zinc-800 text-amber-300'}">${done ? '達成済' : `+${t.bp} BP`}</span>
            </div>
        </div>`;
    }).join('');
}

function isCharUnlockedForCurrentMode(charId, forCpuSide = false) {
    if (isPasscodeOnlyChar(charId)) {
        if (forCpuSide && (gameMode === 'challenge' || gameMode === 'survival')) {
            return false;
        }
        return !!(isSecretPassUnlocked || vsUnlocked[charId] || challengeUnlocked[charId]);
    }
    if (isIntrusionCharId(charId)) {
        if (forCpuSide && gameMode === 'challenge') return false;
        if (forCpuSide && gameMode === 'survival') return !!(vsUnlocked[charId] || challengeUnlocked[charId]);
        return !!(vsUnlocked[charId] || challengeUnlocked[charId]);
    }
    if (gameMode === 'challenge') {
        if (forCpuSide) return true;
        return !!challengeUnlocked[charId];
    }
    return !!vsUnlocked[charId];
}

function isChallengeStageSelectable(stageIdx) {
    const ladder = getActiveChallengeLadder();
    if (stageIdx <= 0) return true;
    if (stageIdx >= ladder.length) return false;
    const allUnlocked = ALL_CHAR_IDS.every(id => !!vsUnlocked[id]);
    if (allUnlocked) return true;

    const bestMap = getActiveChallengeStageBestDiff();
    if (isChallengeLoop2Active()) {
        const prevCleared = (bestMap[stageIdx - 1] || 0) > 0;
        const thisCleared = (bestMap[stageIdx] || 0) > 0;
        return !!(prevCleared || thisCleared);
    }
    const prevCid = ladder[stageIdx - 1];
    const prevCleared = (bestMap[stageIdx - 1] || 0) > 0 || !!challengeUnlocked[prevCid];
    const thisCleared = (bestMap[stageIdx] || 0) > 0;
    return !!(prevCleared || thisCleared);
}

const CHAR_RUMOR_HINTS = {
    aiki: '絶体絶命のピンチから逆転した者の前に、電話をかける男が現れるらしい…（チャレンジ5戦目以降・残HP30%以下で勝利）',
    musashi: '完璧な無傷勝利、あるいは怒涛の10連撃を叩き込むと機密兵器が起動するらしい…（チャレンジ10戦目以降）',
    father: '終盤の激闘で完璧な見切り（ジャストガード2回以上）を重ねるか、圧倒的ストレート勝ちで降臨するらしい…（チャレンジ18戦目以降）',
    azazel: '魔王を究極の一撃（超必殺技）で葬るか、一度も倒れず辿り着いた者の前に終末の堕天使が舞い降りるらしい…（魔王撃破直後）',
    kurogane: '中盤以降の激戦でガード崩しを2回以上決めるか、残り70秒以上の電撃決着で勝利すると歴戦の鬼軍曹が部隊ごと降下するらしい…（チャレンジ14戦目以降）',
    bitbraver: '1試合の中で「弱・強・崩し・超必殺」すべてのコマンドを使いこなして勝利すると、異世界の8bitカセットが差し込まれるらしい…（チャレンジ7戦目以降）',
    hellshred: '1試合の中で累計15HIT以上の連撃を叩き込むか、超必殺技でトドメを刺して勝利すると、爆音のライブ乱入が開演するらしい…（チャレンジ12戦目以降）',
    error98: '中盤以降の激戦でカウンターヒットを2回以上決めるか、残HP70%以上の余裕で勝利すると、致命的なシステム異常が強制起動するらしい…（チャレンジ16戦目以降）',
    cinemanoir: 'ファイナルラウンド（1対1）の激闘を制するか、無傷のパーフェクトラウンドを達成して勝利すると、無声映画の怪人が開演するらしい…（チャレンジ20戦目以降）',
    mofumofu: '序盤〜中盤の試合で5HIT以上の連撃を決めるか、超必殺を一度も使わずに勝利すると、愛らしいご当地キャラがやってくるらしい…（チャレンジ8戦目以降・背中注意）',
    kouramaru: '中盤の試合で相手の攻撃を3回以上ガードして勝利するか、残りタイム80秒以下まで粘って勝利すると、鉄壁の甲羅を誇る亀戦士が現れるらしい…（チャレンジ11戦目以降）',
    karin: '残り80秒以上の電撃スピード決着か、2-0のストレート勝利で商店街最速の出前少女がママチャリで駆けつけるらしい…（チャレンジ15戦目以降）',
    sachiko: '残HP50%以下（半額ライン！）で勝利するか、ガード崩しを決めて勝利すると特売チラシを握った最強主婦が乱入するらしい…（チャレンジ17戦目以降）',
    tanaka: 'ファイナルラウンド（2-1）の激闘を制するか、残り75秒以下まで残業並みに粘って勝利すると限界サラリーマンが終電前に乱入するらしい…（チャレンジ19戦目以降）',
    melo: '1試合で累計12HIT以上の連撃か、6HIT以上のコンボを決めて会場を沸かせると、極太サイリウムの地下アイドルがゲリラLIVE乱入するらしい…（チャレンジ21戦目以降）',
    mira: '終盤の試合を超必殺技でド派手に決めるか、カウンターとガード崩しを両方決めて映える勝利を収めると、フォロワー100万のバズ姫が緊急生配信で乱入するらしい…（チャレンジ23戦目以降）',
    masaki: '裏チャレンジ6戦目以降、残HP60%以上の余裕勝利かカウンターヒットを決めて勝利すると、165km/hの魔球を投げる熱血高校球児が乱入するらしい…（2周目限定）',
    matryona: '裏チャレンジ9戦目以降、残HP50%以下で逆転勝利するか5HIT以上の連撃を叩き込むと、戦うほど小さくなり超高速化する入れ子人形怪人が現れるらしい…（2周目限定）',
    drgenom: '裏チャレンジ12戦目以降、ガード崩しを決めるか累計10HIT以上の猛攻で勝利すると、異形の合成獣『キメラ0号』を鎖に繋いだ無免許の闇医者が乱入するらしい…（2周目限定）',
    circusjoker: '裏チャレンジ14戦目以降、6HIT以上のコンボを決めるか残HP40%以下から逆転勝利すると、サーカス玉に乗って爆弾と風船をばらまく道化師が乱入するらしい…（2周目限定）',
    mokugyo: '裏チャレンジ16戦目以降、鉄壁のガード（3回以上）か見切りのジャストガードを決めて勝利すると、爆音で木魚を叩くファンキー僧侶が降臨するらしい…（2周目限定）',
    puppetmaestro: '裏チャレンジ18戦目以降、ガード崩しを2回以上決めるか残り75秒以上の電撃決着で勝利すると、木彫りの腹話術人形『ギニョール』を操る呪いの人形師が乱入するらしい…（2周目限定）',
    manhole: '裏チャレンジ20戦目以降、超必殺技でトドメを刺すか残り70秒以上の電撃勝利を収めると、マンホールの蓋を盾にする地下迷宮の配管工が飛び出してくるらしい…（2周目限定）',
    roulettequeen: '裏チャレンジ21戦目以降、カウンターヒットを2回以上決めるか累計14HIT以上の猛攻で勝利すると、黄金のルーレット盤を操る麗しきカジノの女帝が乱入するらしい…（2周目限定）',
    kanibbean: '裏チャレンジ終盤（23戦目以降）、弱・強・崩しすべてを駆使して勝利するか、2-0の完全ストレート勝利を収めると、4本腕に剣と二丁拳銃を構えた紅のカニ海賊船長が甲板ごと乱入するらしい…（2周目限定）',
    zeta00: '裏チャレンジ終盤（25戦目以降）、ノーコンティニューまたは超必殺フィニッシュで勝利すると画面に砂嵐が走り、空から緑の光が降ってきたあと地面になぜか「牛」だけが残されていたという…（2周目限定）',
    senju: 'チャレンジ2周目（裏）最終STAGE 28の黒龍を、一撃も受けず『ノーダメージ』で撃破した者の前にのみ、路地裏を覆い尽くす黄金の巨像・千手観音が降臨するらしい…（究極隠し乱入）',
    kokuryu: '龍の師匠にして先代の路地裏の帝王。チャレンジ2周目（裏）の最終STAGE 28を制覇することで解放されるらしい…',
    locker404: 'チャレンジ終盤（25戦目）のホラー区域にある開かずのコインロッカーを撃破すると解放されるらしい…',
    sanpachi: 'AIKIが芸人を目指していた頃に立ち塞がった漫才劇場の鬼審査員。シナリオ第7弾『AIKI外伝』第1話で登場するらしい…',
    yamakage: '数日前に再会したばかりの高校の同級生が、ニュース速報で報じられた山の影となって現れるらしい…（シナリオ第7弾『AIKI外伝』第2話）',
    unko: '目と鼻が大きく素敵な顔立ちのサウナ社員の元カノ。ダメージを受けるほど目と鼻が5段階で巨大化するらしい…（シナリオ第7弾『AIKI外伝』第3話）',
    drkirameki: '眼瞼下垂の手術でAIKIの目をパンパンにしたカリスマ美容外科医。シナリオ第7弾『AIKI外伝』第4話で登場するらしい…',
    brokerleak: '怪しげな店の奥に潜む闇の情報ブローカー。シナリオ第7弾『AIKI外伝』最終話（第5話）撃破で解放されるらしい…',
    ringmaster: '真夜中に現れる閉園しないサーカス団の絶対的支配者。シナリオ第8弾『真夜中の呪いサーカス』最終話撃破で解放されるらしい…',
    eldorado: '全身純金の鎧と噛みつく巨大宝箱ミミックを背負う伝説の海賊王。シナリオ第9弾『黄金の万馬券争奪戦』最終話撃破で解放されるらしい…',
    hyakki: 'サバイバル50戦目の恒星『ヘリオス』をノーダメージで撃破した者の前に、百の妖怪が合体した究極大ボス『百鬼夜行・大妖魔』が顕現するらしい…撃破すれば『看護師長』が解放されるという噂！',
    matron: 'サバイバル50戦目『ヘリオス』をノーダメージ撃破後に出現する究極隠し大ボス『百鬼夜行・大妖魔』を撃破すると解放されるらしい…（※解放暗号でも解禁可）'
};

function getCharRumorHint(charId) {
    if (CHAR_RUMOR_HINTS[charId]) return CHAR_RUMOR_HINTS[charId];
    if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(charId)) {
        const regHint = BABCharRegistry.getRumorHint(charId) || BABCharRegistry.getUnlockHint(charId);
        if (regHint) return regHint;
    }
    return getCharUnlockRequirementText(charId);
}

function getCharUnlockRequirementText(charId) {
    if (isIntrusionCharId(charId)) {
        if (charId === 'aiki')   return '🚨隠し乱入（S5〜・HP30%以下勝利）で解放';
        if (charId === 'musashi') return '🚨隠し乱入（S10〜・10HIT/無傷勝利）で解放';
        if (charId === 'father') return '🚨隠し乱入（S18〜・JG2回/2-0勝利）で解放';
        if (charId === 'azazel') return '🚨隠し乱入（魔王戦・超必/ノーコン）で解放';
        if (charId === 'kurogane') return '🚨隠し乱入（S14〜・崩し2回/70秒残し勝利）で解放';
        if (charId === 'bitbraver') return '🚨隠し乱入（S7〜・弱強崩超の全コマンド勝利）で解放';
        if (charId === 'hellshred') return '🚨隠し乱入（S12〜・累計15HIT/超必殺KO）で解放';
        if (charId === 'error98') return '🚨隠し乱入（S16〜・カウンター2回/残HP70%↑）で解放';
        if (charId === 'cinemanoir') return '🚨隠し乱入（S20〜・FinalR勝利/無傷R達成）で解放';
        if (charId === 'mofumofu') return '🚨隠し乱入（S8〜・5HIT/超必殺なし勝利）で解放';
        if (charId === 'kouramaru') return '🚨隠し乱入（S11〜・ガード3回/粘り勝利）で解放';
        if (charId === 'karin') return '🚨隠し乱入（S15〜・残80秒以上/2-0勝利）で解放';
        if (charId === 'sachiko') return '🚨隠し乱入（S17〜・残HP50%以下/崩し勝利）で解放';
        if (charId === 'tanaka') return '🚨隠し乱入（S19〜・2-1泥試合/残75秒以下勝利）で解放';
        if (charId === 'melo') return '🚨隠し乱入（S21〜・累計12HIT/6HITコンボ勝利）で解放';
        if (charId === 'mira') return '🚨隠し乱入（S23〜・超必殺KO/カウンター＆崩し勝利）で解放';
        if (charId === 'masaki') return '🚨2周目隠し乱入（裏S6〜・残HP60%↑/カウンター勝利）で解放';
        if (charId === 'matryona') return '🚨2周目隠し乱入（裏S9〜・残HP50%以下/5HITコンボ勝利）で解放';
        if (charId === 'drgenom') return '🚨2周目隠し乱入（裏S12〜・崩し/累計10HIT勝利）で解放';
        if (charId === 'circusjoker') return '🚨2周目隠し乱入（裏S14〜・6HITコンボ/HP40%以下逆転勝利）で解放';
        if (charId === 'mokugyo') return '🚨2周目隠し乱入（裏S16〜・JG1回/ガード3回以上勝利）で解放';
        if (charId === 'puppetmaestro') return '🚨2周目隠し乱入（裏S18〜・崩し2回/残75秒以上勝利）で解放';
        if (charId === 'manhole') return '🚨2周目隠し乱入（裏S20〜・超必殺KO/残70秒以上勝利）で解放';
        if (charId === 'roulettequeen') return '🚨2周目隠し乱入（裏S21〜・カウンター2回/累計14HIT勝利）で解放';
        if (charId === 'kanibbean') return '🚨2周目隠し乱入（裏S23〜・弱強崩し全使用/2-0ストレート勝利）で解放';
        if (charId === 'zeta00') return '🚨2周目隠し乱入（裏S25〜・ノーコンティニュー/超必殺KO勝利）で解放';
        if (charId === 'senju') return '🙏究極隠し乱入（裏S28黒龍にノーダメージ勝利）で解放';
    }
    if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(charId)) {
        return BABCharRegistry.getUnlockHint(charId) || BABCharRegistry.getRumorHint(charId) || '🔑解放暗号（全キャラ解放）で出現';
    }
    if (charId === 'matron') return '👹サバイバル50戦目ヘリオス無傷 ➔ 隠し大ボス撃破で解放（暗号可）';
    if (charId === 'hyakki') return '👹サバイバル50戦目『ヘリオス』ノーダメージ撃破で顕現＆撃破で解放';
    if (isPasscodeOnlyChar(charId)) return '🔑解放暗号（全キャラ解放）で出現';
    if (charId === 'maou')   return '🔥サバイバル20連勝で解放';
    if (charId === 'venus')  return '🔥サバイバル30戦目撃破で解放';
    if (charId === 'abyss')  return '🔥サバイバル40戦目撃破で解放';
    if (charId === 'helios') return '🔥サバイバル50戦目撃破で解放';
    if (charId === 'amaterasu') return '📜シナリオ第1弾『神々の襲来』全5話クリアで解放';
    if (charId === 'drpest') return '📜シナリオ第2弾『深夜病棟・インシデント24時』全7話クリアで解放';
    if (charId === 'megamart') return '📜シナリオ第3弾『商店街・大特売ウォーズ』全6話クリアで解放';
    if (charId === 'bsodzero') return '📜シナリオ第4弾『電脳バグ大戦 ― 1998年の亡霊 ―』全6話クリアで解放';
    if (charId === 'vulcan') return '📜シナリオ第5弾『地下迷宮と灼熱の筋肉源泉』全7話クリアで解放';
    if (charId === 'hakuryu') return '📜シナリオ最終章『路地裏の伝説 ― 龍と始まりの番長 ―』全8話クリアで解放';
    if (charId === 'sanpachi') return '📜シナリオ第7弾『AIKI外伝』第1話クリアで解放';
    if (charId === 'yamakage') return '📜シナリオ第7弾『AIKI外伝』第2話クリアで解放';
    if (charId === 'unko') return '📜シナリオ第7弾『AIKI外伝』第3話クリアで解放';
    if (charId === 'drkirameki') return '📜シナリオ第7弾『AIKI外伝』第4話クリアで解放';
    if (charId === 'brokerleak') return '📜シナリオ第7弾『AIKI外伝』全5話クリアで解放';
    if (charId === 'ringmaster') return '📜シナリオ第8弾『真夜中の呪いサーカス』全6話クリアで解放';
    if (charId === 'eldorado') return '📜シナリオ第9弾『黄金の万馬券争奪戦』全6話クリアで解放';
    return '🏆チャレンジモード勝利で解放';
}

function showSecretToast(charId = null) {
    const toast = document.getElementById('secret-notice-toast');
    if (!toast) return;
    if (isPasscodeOnlyChar(charId)) {
        toast.textContent = `🔒 ？？？｜💬 噂：${getCharRumorHint(charId)}`;
    } else if (isIntrusionCharId(charId)) {
        toast.textContent = `🚨 未確認の乱入者（？？？）｜💬 噂：${getCharRumorHint(charId)}`;
    } else if (charId === 'locker404') {
        toast.textContent = `🔒 ？？？｜💬 噂：${getCharRumorHint(charId)}`;
    } else if (charId === 'maou') {
        toast.textContent = '🔒『魔王ラセツ』はサバイバルモードで20連勝を達成すると解放されます！';
    } else if (charId === 'venus') {
        toast.textContent = '🔒『ヴィーナス』はサバイバルモード30戦目に出現し、撃破すると解放されます！';
    } else if (charId === 'abyss') {
        toast.textContent = '🔒『アビス』はサバイバルモード40戦目に出現し、撃破すると解放されます！';
    } else if (charId === 'helios') {
        toast.textContent = '🔒『ヘリオス』はサバイバルモード50戦目に出現し、撃破すると解放されます！';
    } else if (charId && typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(charId)) {
        toast.textContent = `🔒 ？？？｜💬 噂：${getCharRumorHint(charId)}`;
    } else {
        toast.textContent = '🔒 このキャラクターはシークレットです！チャレンジモードで対戦相手に勝利すると開きます！';
    }
    toast.classList.remove('hidden');
    if (secretToastTimer) clearTimeout(secretToastTimer);
    secretToastTimer = setTimeout(() => toast.classList.add('hidden'), 3600);
}

const SURVIVAL_EXCLUDED_ENEMY_IDS = new Set(['matron', 'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko']);
const SURVIVAL_BOSS_CLASS_IDS = [
    'maou', 'azazel', 'kokuryu', 'senju', 'hyakki',
    'amaterasu', 'drpest', 'megamart', 'bsodzero', 'vulcan', 'hakuryu', 'brokerleak', 'ringmaster', 'eldorado',
    'venus', 'abyss', 'helios'
];
const SURVIVAL_INTRUSION_ENEMY_IDS = [
    'aiki', 'bitbraver', 'mofumofu', 'musashi', 'kouramaru', 'hellshred', 'kurogane', 'karin',
    'error98', 'sachiko', 'father', 'tanaka', 'cinemanoir', 'melo', 'mira',
    'masaki', 'matryona', 'drgenom', 'circusjoker', 'mokugyo', 'puppetmaestro',
    'manhole', 'roulettequeen', 'kanibbean', 'zeta00'
];

function isSurvivalExcludedEnemy(id) {
    return SURVIVAL_EXCLUDED_ENEMY_IDS.has(id);
}

function getSurvivalBossPool() {
    const allIds = (typeof ALL_CHAR_IDS !== 'undefined' && Array.isArray(ALL_CHAR_IDS)) ? ALL_CHAR_IDS : SURVIVAL_BOSS_CLASS_IDS;
    const pool = SURVIVAL_BOSS_CLASS_IDS.filter(cid => !isSurvivalExcludedEnemy(cid) && allIds.includes(cid));
    return pool.length > 0 ? pool : ['maou', 'venus', 'abyss', 'helios'];
}

function getSurvivalIntrusionPool() {
    const allIds = (typeof ALL_CHAR_IDS !== 'undefined' && Array.isArray(ALL_CHAR_IDS)) ? ALL_CHAR_IDS : SURVIVAL_INTRUSION_ENEMY_IDS;
    return SURVIVAL_INTRUSION_ENEMY_IDS.filter(cid => !isSurvivalExcludedEnemy(cid) && allIds.includes(cid));
}

function getSurvivalAllowedPool(waveNumber = 1) {
    let maxUnlockedIdx = INCHO_ORDER_IDX;
    for (let i = 0; i < SURVIVAL_NORMAL_ORDER.length; i++) {
        const cid = SURVIVAL_NORMAL_ORDER[i];
        if (vsUnlocked[cid] || challengeUnlocked[cid]) {
            if (i > maxUnlockedIdx) maxUnlockedIdx = i;
        }
    }
    const normalPool = SURVIVAL_NORMAL_ORDER.slice(0, maxUnlockedIdx + 1).filter(cid => {
        if (isSurvivalExcludedEnemy(cid)) return false;
        if (isIntrusionCharId(cid) || (typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(cid))) {
            return false;
        }
        return true;
    });
    const basePool = normalPool.length > 0 ? normalPool : ['takeshi'];
    if (waveNumber >= 30) {
        const merged = basePool.slice();
        const intr = getSurvivalIntrusionPool();
        for (let i = 0; i < intr.length; i++) {
            if (!merged.includes(intr[i])) merged.push(intr[i]);
        }
        return merged;
    }
    return basePool;
}

function updateTitleUnlockStatus() {
    const unlockedIds = ALL_CHAR_IDS.filter(id => vsUnlocked[id]);
    const unlockedNames = unlockedIds.map(id => CHAR_DISPLAY_NAMES[id]);
    const el = document.getElementById('title-unlock-status');
    if (el) {
        el.textContent = `🔓 解放済 (${unlockedNames.length}/${ALL_CHAR_IDS.length}): ${unlockedNames.join(' / ')}`;
    }
    const splashCount = document.getElementById('splash-char-count');
    if (splashCount) {
        splashCount.textContent = `ALL ${ALL_CHAR_IDS.length} FIGHTERS ／ 解放済 ${unlockedIds.length} / ${ALL_CHAR_IDS.length}`;
    }
    const encSummary = document.getElementById('encyclopedia-unlock-summary');
    if (encSummary) {
        encSummary.textContent = `🔓 解放済ファイター：${unlockedIds.length} / ${ALL_CHAR_IDS.length} 体`;
    }
    updateBPDisplays();
    if (typeof BABScenario !== 'undefined' && typeof BABScenario.refreshHomeScenarioButton === 'function') {
        BABScenario.refreshHomeScenarioButton();
    }
}

// =========================================================================
// 暗証番号システム（2929: ①全33キャラ解放 / ②+1,000,000 BP追加）
// =========================================================================
let secretInputBuffer = '';
let currentSecretMode = 'unlock';
const SECRET_HASH_TARGET = 1546078;

function computeCodeDigest(str) {
    if (str === '2929') return SECRET_HASH_TARGET;
    let h = 419;
    for (let i = 0; i < str.length; i++) h = (h * 33) ^ (str.charCodeAt(i) + i * 17);
    return h;
}

function updateSecretDisplay() {
    const disp = document.getElementById('secret-code-display');
    if (!disp) return;
    disp.textContent = '•'.repeat(secretInputBuffer.length) + '-'.repeat(Math.max(0, 4 - secretInputBuffer.length));
}

function updateSecretModeUI() {
    const tabUnlock = document.getElementById('secret-tab-unlock');
    const tabBp = document.getElementById('secret-tab-bp');
    const descEl = document.getElementById('secret-code-desc-text');
    if (tabUnlock && tabBp) {
        if (currentSecretMode === 'unlock') {
            tabUnlock.className = 'py-1.5 px-2 rounded-lg font-black text-[11px] bg-amber-500 text-black shadow cursor-pointer';
            tabBp.className = 'py-1.5 px-2 rounded-lg font-bold text-[11px] bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
        } else {
            tabUnlock.className = 'py-1.5 px-2 rounded-lg font-bold text-[11px] bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
            tabBp.className = 'py-1.5 px-2 rounded-lg font-black text-[11px] bg-amber-500 text-black shadow cursor-pointer';
        }
    }
    if (descEl) {
        descEl.textContent = currentSecretMode === 'unlock'
            ? '【キャラ全解放】暗証番号を入力してください'
            : '【+1,000,000 BP追加】暗証番号を入力してください';
    }
}

function switchSecretCodeMode(mode) {
    sfx.init();
    sfx.block();
    currentSecretMode = (mode === 'bp') ? 'bp' : 'unlock';
    secretInputBuffer = '';
    updateSecretDisplay();
    const msg = document.getElementById('secret-code-msg');
    if (msg) msg.textContent = '';
    updateSecretModeUI();
}

function openSecretCodeModal(mode = 'unlock') {
    sfx.init();
    sfx.block();
    currentSecretMode = (mode === 'bp') ? 'bp' : 'unlock';
    secretInputBuffer = '';
    updateSecretDisplay();
    const msg = document.getElementById('secret-code-msg');
    if (msg) msg.textContent = '';
    updateSecretModeUI();
    document.getElementById('secret-code-modal').classList.remove('hidden');
}

function closeSecretCodeModal() {
    document.getElementById('secret-code-modal').classList.add('hidden');
    secretInputBuffer = '';
}

function pressSecretDigit(d) {
    sfx.init();
    sfx.block();
    if (secretInputBuffer.length >= 4) return;
    secretInputBuffer += String(d);
    updateSecretDisplay();
    if (secretInputBuffer.length === 4) setTimeout(() => submitSecretCode(), 120);
}

function clearSecretDigits() {
    sfx.init();
    sfx.block();
    secretInputBuffer = '';
    updateSecretDisplay();
}

function unlockAllCharactersBySecret() {
    isSecretPassUnlocked = true;
    try {
        localStorage.setItem(SECRET_STORAGE_KEY, '1');
        localStorage.setItem(LEGACY_MUSASHI_KEY, '1');
    } catch (e) {}
    ALL_CHAR_IDS.forEach(id => {
        challengeUnlocked[id] = true;
        vsUnlocked[id] = true;
    });
    sfx.init();
    sfx.superFlash();
    checkTrophies();
    updateTitleUnlockStatus();
    if (typeof clearLockedPreviews === 'function') clearLockedPreviews();
    if (typeof refreshCharacterCardsUI === 'function') refreshCharacterCardsUI();
    saveGameProgress();
    if (typeof BABScenario !== 'undefined' && typeof BABScenario.checkScenarioUnlocks === 'function') {
        BABScenario.checkScenarioUnlocks({ deferModal: false });
    }
}

function submitSecretCode() {
    const msg = document.getElementById('secret-code-msg');
    if (secretInputBuffer.length === 4 && computeCodeDigest(secretInputBuffer) === SECRET_HASH_TARGET) {
        if (currentSecretMode === 'bp') {
            brawlPoints += 1000000;
            sfx.init();
            sfx.superFlash();
            updateBPDisplays();
            saveGameProgress();
            if (msg) {
                msg.textContent = '💰 +1,000,000 BP 追加完了！！';
                msg.className = 'text-[11px] font-black h-4 text-amber-300';
            }
        } else {
            unlockAllCharactersBySecret();
            if (msg) {
                msg.textContent = `🔓 全${ALL_CHAR_IDS.length}キャラクター解放完了！！`;
                msg.className = 'text-[11px] font-black h-4 text-emerald-400';
            }
        }
        secretInputBuffer = '';
        updateSecretDisplay();
        setTimeout(() => closeSecretCodeModal(), 950);
    } else {
        sfx.init();
        sfx.hitLight();
        if (msg) {
            msg.textContent = '❌ 暗証番号が違います';
            msg.className = 'text-[11px] font-bold h-4 text-rose-400';
        }
        secretInputBuffer = '';
        updateSecretDisplay();
    }
}
