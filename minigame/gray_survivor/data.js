// ============================================================================
// 観測者グレイの星屑サバイバー — 武装・超進化・敵・ボス・宇宙ラボ定義 (v1)
// ============================================================================
(function () {
    'use strict';

    const MODES = [
        {
            id: 'mission',
            icon: '🌌',
            name: '3分観測ミッション（標準）',
            sub: '3分間生き延びて決戦ボス『オメガ・アビス』を撃破せよ！宇宙ラボ強化で無双ビルドを目指せ！',
            bpMult: 1.0,
            isEndless: false
        },
        {
            id: 'endless',
            icon: '♾️',
            name: '深宇宙エンドレス（上級）',
            sub: '時間無制限の無限ウェーブ！3分ごとに歴代巨大ボスが襲来する最強ビルド検証モード（BP 1.2倍）',
            bpMult: 1.2,
            isEndless: true
        }
    ];

    const WEAPONS = {
        plasma: {
            id: 'plasma', icon: '🔫', name: 'プラズマパルス', color: '#38bdf8',
            passiveId: 'accel',
            evoName: 'ハイパーレーザー連装砲', evoIcon: '⚡',
            desc: '最寄りの敵へ高速プラズマ弾を自動連射',
            evoDesc: '超進化：敵を貫通する極太ネオン連装レーザーを暴風連射！',
            lvDesc: [
                '基本プラズマ弾を1発発射',
                '連射速度UP＆2連射へ強化',
                '威力大幅UP＆弾速強化',
                '3方向プラズマ弾へ進化',
                '4方向高速連射＆貫通+1'
            ]
        },
        drone: {
            id: 'drone', icon: '🛸', name: '軌道ドローン', color: '#a855f7',
            passiveId: 'magnet',
            evoName: 'プラズマリング展開', evoIcon: '💠',
            desc: 'グレイの周囲を回転し接触した敵を切り裂く',
            evoDesc: '超進化：途切れない6機の高速プラズマ刃が全方位を完全守護！',
            lvDesc: [
                '回転ドローン2機を展開',
                'ドローン3機＆回転速度UP',
                '軌道拡大＆ダメージUP',
                'ドローン4機へ増設',
                'ドローン5機＆高速ノックバック'
            ]
        },
        tesla: {
            id: 'tesla', icon: '⚡', name: '雷撃テスラ', color: '#fde047',
            passiveId: 'core',
            evoName: '磁気嵐オーロラ', evoIcon: '🌌',
            desc: '周囲の敵へ高圧プラズマ落雷を落とす',
            evoDesc: '超進化：落雷が周囲の敵へ次々連鎖する全画面ネオン磁気嵐！',
            lvDesc: [
                '敵2体へ落雷攻撃',
                '落雷数3体＆威力UP',
                '発動間隔短縮＆感電強化',
                '敵4体へ同時落雷',
                '敵5体へ高出力落雷＆連鎖+1'
            ]
        },
        blackhole: {
            id: 'blackhole', icon: '🕳️', name: 'マイクロBH', color: '#c084fc',
            passiveId: 'lens',
            evoName: '特異点崩壊ノヴァ', evoIcon: '💥',
            desc: '重力渦を発生させ敵を吸い込み継続ダメージ',
            evoDesc: '超進化：超大型ブラックホールで吸引後、大爆発ノヴァで一掃！',
            lvDesc: [
                '重力渦を1か所に生成',
                '吸引範囲＆継続ダメージUP',
                '重力渦の持続時間延長',
                '重力渦を2か所同時展開',
                '強力吸引＆崩壊ダメージUP'
            ]
        },
        meteor: {
            id: 'meteor', icon: '☄️', name: '追尾メテオ', color: '#f97316',
            passiveId: 'reactor',
            evoName: '流星群シャワー', evoIcon: '🌠',
            desc: '敵の密集地帯へ隕石を落とし広範囲爆破',
            evoDesc: '超進化：絶え間なく降り注ぐ極大ネオン流星群で敵群を焼き払う！',
            lvDesc: [
                '隕石1発で範囲爆破',
                '爆破半径＆威力UP',
                '隕石2連弾へ強化',
                '回転率UP＆爆破ダメージ強化',
                '隕石3連弾の絨毯爆撃'
            ]
        },
        abduct: {
            id: 'abduct', icon: '📡', name: 'アブダクション波', color: '#34d399',
            passiveId: 'regen',
            evoName: '星屑キャトル光線', evoIcon: '🛸',
            desc: '自分を中心に敵を押し返す全方位衝撃波を放つ',
            evoDesc: '超進化：極大UFO光線で周囲の敵を吸い上げ、撃破ごとにHP微回復！',
            lvDesc: [
                '周囲に円形衝撃波を展開',
                '衝撃波の半径拡大＆威力UP',
                '発生間隔短縮＆押し戻し強化',
                '広範囲パルスで雑魚を瞬殺',
                '超高出力アブダクション波動'
            ]
        }
    };

    const PASSIVES = {
        accel:   { id: 'accel',   icon: '⏩', name: '量子アクセラレータ', color: '#38bdf8', pairWeapon: 'plasma',    desc: '全武器の攻撃クールダウンを12%短縮/Lv' },
        magnet:  { id: 'magnet',  icon: '🧲', name: '重力トラクター',     color: '#a855f7', pairWeapon: 'drone',     desc: '星屑ジェム回収範囲を+30%/Lv拡大' },
        core:    { id: 'core',    icon: '💎', name: '超電導コア',         color: '#fde047', pairWeapon: 'tesla',     desc: '全武器の攻撃力を+16%/Lv強化' },
        lens:    { id: 'lens',    icon: '🔭', name: '空間拡張レンズ',     color: '#c084fc', pairWeapon: 'blackhole', desc: '全武器の攻撃範囲・サイズを+16%/Lv拡大' },
        reactor: { id: 'reactor', icon: '🚀', name: '反物質リアクター',   color: '#f97316', pairWeapon: 'meteor',    desc: '移動速度+9%＆必殺ワープチャージ+18%/Lv' },
        regen:   { id: 'regen',   icon: '💚', name: '星屑ナノ修復',       color: '#34d399', pairWeapon: 'abduct',    desc: '最大HP+22＆自動回復+0.7/秒/Lv' }
    };

    const WEAPON_IDS = Object.keys(WEAPONS);
    const PASSIVE_IDS = Object.keys(PASSIVES);

    // 6 Original SF Cosmic Lifeforms (Main) + 4 Authentic Main-Game Back-Alley Stray Mobs!
    const ENEMIES = {
        slime:     { id: 'slime',     name: '星屑スライム',         isAlien: true,  r: 14, hp: 24,  spd: 70, dmg: 9,  xp: 1, color: '#22d3ee', rim: '#a5f3fc' },
        ufo:       { id: 'ufo',       name: '偵察ミニUFO',          isAlien: true,  r: 16, hp: 40,  spd: 96, dmg: 11, xp: 2, color: '#a855f7', rim: '#e9d5ff' },
        jelly:     { id: 'jelly',     name: '虚空クラゲ',           isAlien: true,  r: 18, hp: 68,  spd: 66, dmg: 13, xp: 2, color: '#f472b6', rim: '#fbcfe8' },
        beetle:    { id: 'beetle',    name: 'プラズマ甲虫',         isAlien: true,  r: 20, hp: 118, spd: 86, dmg: 15, xp: 3, color: '#facc15', rim: '#fef08a' },
        golem:     { id: 'golem',     name: '隕石ゴーレム',         isAlien: true,  r: 26, hp: 250, spd: 52, dmg: 20, xp: 5, color: '#fb923c', rim: '#fed7aa' },
        stalker:   { id: 'stalker',   name: '亜空間ハンター',       isAlien: true,  r: 18, hp: 145, spd: 82, dmg: 16, xp: 4, color: '#ef4444', rim: '#fca5a5', shooter: true },

        // Authentic Back-Alley Brawl Cameos (Rendered via main-game sprite baker!)
        kinokobaa: { id: 'kinokobaa', charId: 'kinokobaa', name: '宇宙迷子・キノコばぁ', isCameo: true, r: 21, hp: 72,  spd: 78, dmg: 12, xp: 3, color: '#f43f5e', rim: '#fecdd3' },
        unko:      { id: 'unko',      charId: 'unko',      name: 'スペースUNKO',         isCameo: true, r: 20, hp: 94,  spd: 72, dmg: 13, xp: 4, color: '#d97706', rim: '#fde68a' },
        error98:   { id: 'error98',   charId: 'error98',   name: '宇宙バグ・エラー98',   isCameo: true, r: 22, hp: 140, spd: 88, dmg: 15, xp: 4, color: '#38bdf8', rim: '#bae6fd' },
        locker404: { id: 'locker404', charId: 'locker404', name: '漂流ロッカー404',      isCameo: true, r: 24, hp: 210, spd: 58, dmg: 18, xp: 6, color: '#991b1b', rim: '#fca5a5' }
    };

    // Tuned Boss Dossiers with Cinematic Appeal Choreography!
    const BOSSES = {
        mid: {
            id: 'mid',
            kind: 'valkyrie',
            threat: 'THREAT LEVEL: S+ // MID-BOSS',
            name: '武装ミサイル母艦『アーク・ヴァルキリー』',
            shortName: 'アーク・ヴァルキリー',
            title: '軌道封鎖・重装甲強襲ユニット',
            quote: '「未登録の観測者を検知。全砲門ロックオン……排除を開始する！」',
            signature: '全方位プラズマ弾幕 ＆ 高速アサルト突進',
            r: 48, hp: 9500, spd: 68, dmg: 24, bp: 180, dust: 140,
            color: '#f43f5e', accent: '#38bdf8',
            guaranteedChest: true
        },
        final: {
            id: 'final',
            kind: 'omega',
            threat: 'THREAT LEVEL: OMEGA // FINAL BOSS',
            name: '星喰いの観測機『オメガ・アビス』',
            shortName: 'オメガ・アビス',
            title: '深宇宙終焉・超高次元捕食コア',
            quote: '「星々モ路地裏モ、スベテ我ガ深淵ノ観測記録ニ還レ——!!」',
            signature: '螺旋ネオン弾幕 ＆ 破壊レーザー掃射',
            r: 62, hp: 48000, spd: 74, dmg: 30, bp: 480, dust: 340,
            color: '#a855f7', accent: '#fde047',
            guaranteedChest: false
        },
        zenon: {
            id: 'zenon',
            kind: 'zenon',
            threat: 'THREAT LEVEL: EX-∞ // COSMIC OVERLORD',
            name: '異次元統括体『ギャラクシー・ゼノン』',
            shortName: 'ギャラクシー・ゼノン',
            title: '無限宙域を統べる星屑の覇王',
            quote: '「興味深い進化だ、観測者グレイ。その極限をここで試させてもらおう！」',
            signature: '超新星リング弾幕 ＆ 亜空間ワープ急襲',
            r: 64, hp: 65000, spd: 82, dmg: 34, bp: 650, dust: 450,
            color: '#06b6d4', accent: '#f43f5e',
            guaranteedChest: true
        }
    };

    // High-Satisfaction Space Lab Permanent Upgrades (1st run gives ~150-240 Dust -> immediately buy 2-4 upgrades!)
    const LAB_UPGRADES = [
        { id: 'atk',    icon: '⚔️', name: '量子砲出力',     maxLv: 5, baseCost: 45, stepCost: 50, desc: '全武器ダメージ +12% / Lv（最大+60%）' },
        { id: 'hp',     icon: '❤️', name: '星間バリア装甲', maxLv: 5, baseCost: 40, stepCost: 45, desc: '初期最大HP +28 / Lv（最大+140）' },
        { id: 'spd',    icon: '🚀', name: '重力ブースター', maxLv: 5, baseCost: 40, stepCost: 45, desc: '移動速度 +6% / Lv（最大+30%）' },
        { id: 'pickup', icon: '🧲', name: '広域トラクター', maxLv: 5, baseCost: 35, stepCost: 40, desc: '星屑回収範囲 +24% / Lv（最大+120%）' },
        { id: 'reroll', icon: '🎲', name: '運命リロール',   maxLv: 3, baseCost: 65, stepCost: 85, desc: 'リロール回数 +1回 / Lv（最大6回）' },
        { id: 'xp',     icon: '✨', name: '観測解析チップ', maxLv: 5, baseCost: 50, stepCost: 55, desc: '獲得経験値＆ダスト +14% / Lv（最大+70%）' }
    ];

    const OBSERVER_RANKS = [
        { minLv: 0,  rank: 'RANK D', title: '見習い観測者', color: '#94a3b8' },
        { minLv: 3,  rank: 'RANK C', title: '星海調査員',   color: '#38bdf8' },
        { minLv: 7,  rank: 'RANK B', title: '軌道機動エース', color: '#34d399' },
        { minLv: 12, rank: 'RANK A', title: '超進化解析官', color: '#c084fc' },
        { minLv: 18, rank: 'RANK S', title: '銀河守護観測者', color: '#f472b6' },
        { minLv: 25, rank: 'RANK Ω', title: '星屑の超越者', color: '#fde047' }
    ];

    const TITLES = [
        { id: 'first_sortie',  icon: '🛸', name: '初観測ミッション',     cond: '初めて1プレイを完了する',                    bonusBP: 150 },
        { id: 'first_evo',     icon: '⚡', name: 'オーバークロック覚醒', cond: 'いずれかの武器を超進化させる',                bonusBP: 300 },
        { id: 'triple_evo',    icon: '🌌', name: '超進化トリニティ',     cond: '1プレイ中に超進化武器を3種以上所持する',       bonusBP: 800 },
        { id: 'mid_clear',     icon: '🚀', name: '母艦撃墜エース',       cond: '中ボス『アーク・ヴァルキリー』を撃破する',     bonusBP: 350 },
        { id: 'mission_clear', icon: '👑', name: '星屑の守護観測者',     cond: '3分観測ミッションで『オメガ・アビス』を撃破',   bonusBP: 1000 },
        { id: 'jackpot_5',     icon: '🎰', name: '銀河の豪運',           cond: '宝箱ルーレットで5連JACKPOTを引き当てる',     bonusBP: 600 },
        { id: 'kills_500',     icon: '☄️', name: '星海スイーパー',       cond: '1プレイで500体以上撃破する',                 bonusBP: 380 },
        { id: 'kills_1200',    icon: '💥', name: '銀河無双グレイ',       cond: '1プレイで1,200体以上撃破する',               bonusBP: 950 },
        { id: 'lv_25',         icon: '✨', name: '高次元覚醒',           cond: '1プレイでレベル25に到達する',                bonusBP: 550 },
        { id: 'no_dmg_60',     icon: '🛡️', name: '完全回避の観測者',     cond: 'ノーダメージで60秒間生存する',               bonusBP: 480 },
        { id: 'endless_5m',    icon: '♾️', name: '深宇宙の漂流者',       cond: 'エンドレスモードで5分以上生存する',           bonusBP: 900 },
        { id: 'zenon_clear',   icon: '🏆', name: '異次元覇王撃破',       cond: 'エンドレスボス『ギャラクシー・ゼノン』を撃破', bonusBP: 1500 },
        { id: 'lab_max',       icon: '🔬', name: '宇宙ラボ研究員',       cond: '宇宙ラボ強化を合計10回以上行う',             bonusBP: 500 },
        { id: 'cameo_hunter',  icon: '🍄', name: '路地裏迷子回収班',     cond: '累計50体の路地裏迷子キャラを回収(撃破)する',   bonusBP: 450 }
    ];

    window.GS_DATA = {
        MODES, WEAPONS, PASSIVES, WEAPON_IDS, PASSIVE_IDS,
        ENEMIES, BOSSES, LAB_UPGRADES, OBSERVER_RANKS, TITLES
    };
})();
