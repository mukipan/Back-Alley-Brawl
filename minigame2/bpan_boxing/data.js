'use strict';
(function () {
    // 5つのジム特訓（ファイトマネーで永続強化・Lv.1〜Lv.8・本編BPは消費しない）
    const UPGRADES = [
        { id: 'speed',   icon: '⚡', name: '攻撃スピード',     maxLv: 15, baseCost: 160, stepCost: 190, desc: '全パンチの発生＆戻りが速くなり連打・カウンターが決まりやすい' },
        { id: 'power',   icon: '💥', name: '攻撃力',           maxLv: 15, baseCost: 160, stepCost: 190, desc: 'ジャブ・ストレート・フック・アッパー＆デンプシーの威力UP' },
        { id: 'guard',   icon: '🛡️', name: 'ガード耐久',       maxLv: 15, baseCost: 140, stepCost: 170, desc: 'ガード上限＆回復速度UP！連続攻撃を受けてものけぞりにくい' },
        { id: 'hp',      icon: '❤️', name: '最大HP',           maxLv: 15, baseCost: 140, stepCost: 170, desc: '打たれ強さ＆ダウン復帰時の回復量UP' },
        { id: 'stamina', icon: '💨', name: '体力（スタミナ）', maxLv: 15, baseCost: 150, stepCost: 180, desc: '体力上限＆時間経過・ガード・回避成功時の回復量UP！バテ対策に必須' }
    ];

    // B-PANのパンチ4種スペック（baseStartup/Active/Rec in sec, baseDmg, stamCost, stunVal）
    // ※フックは左スティック方向に応じて左フック／右フックを打ち分け！
    const PUNCHES = {
        jab:      { id: 'jab',      name: 'フリッカージャブ',   dmg: 11, stam: 6,  startup: 0.07, active: 0.08, recovery: 0.10, guardBreak: 8,  stun: 8,  hand: 'left',  weight: 1, hitStop: 0.032 },
        straight: { id: 'straight', name: '右ストレート',       dmg: 22, stam: 13, startup: 0.15, active: 0.10, recovery: 0.17, guardBreak: 16, stun: 16, hand: 'right', weight: 2, hitStop: 0.065 },
        hook:     { id: 'hook',     name: 'フック',             dmg: 32, stam: 19, startup: 0.25, active: 0.11, recovery: 0.25, guardBreak: 24, stun: 24, hand: 'both',  weight: 3, hitStop: 0.095 },
        upper:    { id: 'upper',    name: 'ガゼルアッパー',     dmg: 45, stam: 26, startup: 0.34, active: 0.12, recovery: 0.30, guardBreak: 32, stun: 34, hand: 'right', weight: 4, hitStop: 0.135 }
    };

    // 全9戦（本編キャラ7体 ＋ オリジナル中ボス1体 ＋ オリジナル最終王者1体）
    // attack types:
    //   'left_hook'   : 敵の左から来るフック（画面右から飛ぶ -> B-PANは左スウェーorガード推奨！右スウェーは食らう）
    //   'right_hook'  : 敵の右から来るフック（画面左から飛ぶ -> B-PANは右スウェーorガード推奨！左スウェーは食らう）
    //   'straight'    : 正面ストレート（左・右スウェーどちらも回避OK！後方回避は浅いと食らう）
    //   'upper'       : 下からのアッパー・叩き上げ（後方バックステップor左右スウェーで回避！ガード削り大）
    //   'wide_smash'  : 広範囲の横薙ぎ・両腕ハンマー・毒霧（★後方バックステップで完全回避！左右スウェー不可）
    //   'combo_lr'    : 2連撃（左→右 or 右→左の連続攻撃！）
    const OPPONENTS = [
        {
            idx: 0, id: 'ryuji', isOriginal: false, charId: 'ryuji',
            name: '龍', title: '👖 路地裏の喧嘩屋', rank: '第1戦 ★☆☆☆☆',
            hp: 340, atk: 18, guardDmg: 26, money: 220, bp: 90,
            guardBias: 0.24, // ガード傾向（左右フックで崩せる）
            pace: 1.85,      // 攻撃間隔(秒)
            speedMult: 1.00,
            introLine: '「おうB-PAN！リングの上でも俺の喧嘩拳法が上だって証明してやるぜ！」',
            winLine:   '「くそっ…さすがボクサー、スウェーのキレが半端ねぇな！」',
            loseLine:  '「へっ、拳の重さが違うんだよ！また出直してきな！」',
            themeCol: '#38bdf8', subCol: '#f97316',
            moves: [
                { kind: 'straight',   name: '喧嘩ジャブ＆ストレート', tel: 0.68, dmgMult: 0.90, gDmg: 18, avoid: ['left', 'right'] },
                { kind: 'right_hook', name: '豪腕ラリアット（左から!）', tel: 0.78, dmgMult: 1.15, gDmg: 26, avoid: ['right', 'back'] },
                { kind: 'left_hook',  name: '喧嘩裏拳（右から!）', tel: 0.75, dmgMult: 1.05, gDmg: 24, avoid: ['left', 'back'] },
                { kind: 'upper',      name: '襟掴み頭突きアッパー', tel: 0.84, dmgMult: 1.25, gDmg: 32, avoid: ['back', 'left', 'right'] }
            ]
        },
        {
            idx: 1, id: 'aiki', isOriginal: false, charId: 'aiki',
            name: 'AIKI', title: '📱 病棟の逆転エース', rank: '第2戦 ★★☆☆☆',
            hp: 430, atk: 22, guardDmg: 28, money: 300, bp: 120,
            guardBias: 0.30,
            pace: 1.62,
            speedMult: 1.08,
            eyeSwell: true,
            introLine: '「ジムで鍛えたフットワーク、見せてあげますよ！熱々ハンバーグ鍋も覚悟して！」',
            winLine:   '「うわっ、目が腫れて出目金に…！次は絶対リベンジします！」',
            loseLine:  '「ふっ、スマートに決まりましたね！」',
            themeCol: '#fb7185', subCol: '#facc15',
            moves: [
                { kind: 'straight',   name: 'スタイリッシュ・ジャブ', tel: 0.56, dmgMult: 0.85, gDmg: 18, avoid: ['left', 'right'] },
                { kind: 'left_hook',  name: 'ステップ・右フック', tel: 0.68, dmgMult: 1.05, gDmg: 24, avoid: ['left', 'back'] },
                { kind: 'upper',      name: '熱々ハンバーグ鍋アッパー', tel: 0.76, dmgMult: 1.30, gDmg: 34, avoid: ['back', 'left', 'right'] },
                { kind: 'combo_lr',   name: 'ジム仕込み・高速ワンツー', tel: 0.62, dmgMult: 0.78, gDmg: 20, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook'] }
            ]
        },
        {
            idx: 2, id: 'keita', isOriginal: false, charId: 'keita',
            name: 'ギャンブル兄やん', title: '🐎 富士ケンタウロス', rank: '第3戦 ★★☆☆☆',
            hp: 540, atk: 26, guardDmg: 34, money: 390, bp: 155,
            guardBias: 0.28,
            pace: 1.56,
            speedMult: 1.12,
            introLine: '「単勝オールインだ!! 俺の万馬券ストレート受けてみろぉっ!!」',
            winLine:   '「ぐわぁっ…大穴外れたぁ〜!! 掛け金がパーだぜ…」',
            loseLine:  '「ガハハ!! 1着ゴールイン!! 万馬券いただきだぜ！」',
            themeCol: '#34d399', subCol: '#fde047',
            moves: [
                { kind: 'straight',   name: '単勝オールイン砲', tel: 0.64, dmgMult: 1.15, gDmg: 28, avoid: ['left', 'right'] },
                { kind: 'right_hook', name: '一点買い・豪快フック', tel: 0.70, dmgMult: 1.20, gDmg: 30, avoid: ['right', 'back'] },
                { kind: 'wide_smash', name: '競走馬・前脚スタンプ突進!!', tel: 0.82, dmgMult: 1.35, gDmg: 42, avoid: ['back'], warn: '⬇ 後方回避!!' },
                { kind: 'upper',      name: '大穴・前蹄かき上げ', tel: 0.72, dmgMult: 1.18, gDmg: 32, avoid: ['back', 'left', 'right'] }
            ]
        },
        {
            idx: 3, id: 'ume', isOriginal: false, charId: 'ume',
            name: 'ウメ婆', title: '👵 路地裏の怪老婆', rank: '第4戦 ★★★☆☆',
            hp: 650, atk: 30, guardDmg: 38, money: 500, bp: 195,
            guardBias: 0.36,
            pace: 1.50,
            speedMult: 1.15,
            introLine: '「若いもんが威張るんじゃないよ…昭和の喝を叩き込んでやるわい！」',
            winLine:   '「あいたたた…腰が…お前さん、なかなかの拳じゃのう…」',
            loseLine:  '「ほっほっほ、番茶でも飲んで出直しな！」',
            themeCol: '#a3e635', subCol: '#d97706',
            moves: [
                { kind: 'left_hook',  name: '熱々番茶・湯呑みビンタ', tel: 0.62, dmgMult: 0.95, gDmg: 24, avoid: ['left', 'back'] },
                { kind: 'right_hook', name: '年季の木杖フルスイング', tel: 0.74, dmgMult: 1.25, gDmg: 34, avoid: ['right', 'back'] },
                { kind: 'wide_smash', name: '悪臭・猛毒ブレス噴射!!', tel: 0.80, dmgMult: 1.15, gDmg: 46, avoid: ['back'], warn: '⬇ 後方回避!! (毒注意)', drainStam: 22 },
                { kind: 'straight',   name: '爆走シルバーカー突撃', tel: 0.66, dmgMult: 1.18, gDmg: 32, avoid: ['left', 'right'] }
            ]
        },
        {
            idx: 4, id: 'unko', isOriginal: false, charId: 'unko',
            name: 'UNKO', title: '🧖‍♀️ 怒りのサウナ元カノ', rank: '第5戦 ★★★☆☆',
            hp: 780, atk: 34, guardDmg: 42, money: 640, bp: 250,
            guardBias: 0.34,
            pace: 1.38,
            speedMult: 1.22,
            introLine: '「あんたもAIKIの仲間でしょ!? 既読無視の恨み、往復ビンタで晴らすわよ!!」',
            winLine:   '「きぃぃっ!! なんで全部避けるのよぉっ!! 覚えてなさい!!」',
            loseLine:  '「フンッ!! 鼻息ロウリュでノックアウトね!!」',
            themeCol: '#f43f5e', subCol: '#fb923c',
            moves: [
                { kind: 'combo_lr',   name: '修羅場・往復タオルビンタ!!', tel: 0.56, dmgMult: 0.88, gDmg: 26, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook'] },
                { kind: 'right_hook', name: '既読無視ブチギレ裏拳', tel: 0.62, dmgMult: 1.18, gDmg: 32, avoid: ['right', 'back'] },
                { kind: 'wide_smash', name: '激怒・巨大鼻息ロウリュ噴射!!', tel: 0.78, dmgMult: 1.32, gDmg: 48, avoid: ['back'], warn: '⬇ 後方回避!!' },
                { kind: 'upper',      name: '横流し木桶カチ上げ', tel: 0.66, dmgMult: 1.24, gDmg: 34, avoid: ['back', 'left', 'right'] }
            ]
        },
        {
            idx: 5, id: 'kinokobaa', isOriginal: false, charId: 'kinokobaa',
            name: 'キノコばぁ', title: '🍄 激おこ胞子クレーマー', rank: '第6戦 ★★★★☆',
            hp: 940, atk: 39, guardDmg: 46, money: 820, bp: 320,
            guardBias: 0.42,
            pace: 1.32,
            speedMult: 1.26,
            introLine: '「はぁ!? なんで私がリング上がらなあかんの!? そんなん知らんし!!💢」',
            winLine:   '「そんなんわからんわ!!💢 もう帰らせてもらうし!!」',
            loseLine:  '「ほら見たことか!! 聞いてへんわ!!💢」',
            themeCol: '#c084fc', subCol: '#a3e635',
            moves: [
                { kind: 'left_hook',  name: '「そんなん知らんし！」袋ビンタ', tel: 0.58, dmgMult: 1.05, gDmg: 30, avoid: ['left', 'back'] },
                { kind: 'combo_lr',   name: '「聞いてへんわ！💢」超速クレーム連打', tel: 0.54, dmgMult: 0.86, gDmg: 28, avoid: ['right', 'left'], hits: ['right_hook', 'left_hook'] },
                { kind: 'wide_smash', name: '激おこエノキ胞子大噴火!!', tel: 0.76, dmgMult: 1.35, gDmg: 52, avoid: ['back'], warn: '⬇ 後方回避!! (胞子)', drainStam: 26 },
                { kind: 'straight',   name: '「自分でやりぃや！」突貫頭突き', tel: 0.58, dmgMult: 1.22, gDmg: 36, avoid: ['left', 'right'] }
            ]
        },
        {
            idx: 6, id: 'tyrant', isOriginal: false, charId: 'tyrant',
            name: 'タイラント', title: '🧬 異形長肢の生物兵器', rank: '第7戦 ★★★★☆',
            hp: 1120, atk: 44, guardDmg: 52, money: 1050, bp: 410,
            guardBias: 0.38,
            pace: 1.22,
            speedMult: 1.34,
            introLine: '「ギィィ…ッ!! 伸縮スル長腕デ、貴様ノガードゴト粉砕シテヤル…!!」',
            winLine:   '「グォォ…ッ!! 懐ニ潜リ込マレタカ…見事ナ拳ダ…」',
            loseLine:  '「キシャァァ!! 鮮魚バタツキノ餌食ダ!!」',
            themeCol: '#22d3ee', subCol: '#facc15',
            moves: [
                { kind: 'straight',   name: '超伸縮・鳳凰鞭ストレート', tel: 0.50, dmgMult: 1.05, gDmg: 32, avoid: ['left', 'right'] },
                { kind: 'combo_lr',   name: '伸縮長腕・二重鞭フック!!', tel: 0.52, dmgMult: 0.92, gDmg: 30, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook'] },
                { kind: 'wide_smash', name: '鮮魚ビチビチ全身バタつき!!', tel: 0.72, dmgMult: 1.38, gDmg: 54, avoid: ['back'], warn: '⬇ 後方回避!!' },
                { kind: 'upper',      name: '怪鳥伸縮カチ上げアッパー', tel: 0.60, dmgMult: 1.30, gDmg: 38, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- 第8戦：オリジナル中ボス ---
        {
            idx: 7, id: 'gorilla_mask', isOriginal: true, charId: 'orig_gorilla',
            name: 'キング・ゴリラマスク', title: '🦍【中ボス】地下覆面の怪力王者', rank: '第8戦 ★中ボス★',
            hp: 1420, atk: 52, guardDmg: 62, money: 1450, bp: 580,
            guardBias: 0.44,
            pace: 1.24,
            speedMult: 1.35,
            introLine: '「ウホォォッ!! ガードごとへし折ってやるぜ!! 俺の鋼鉄パワーフックを耐えられるか!?」',
            winLine:   '「グォォ…!! マスクの下まで響くカウンターだ…王者の元へ行け!!」',
            loseLine:  '「ガハハハ!! 地下リングのパワーの前にひれ伏せ!!」',
            themeCol: '#f59e0b', subCol: '#dc2626',
            moves: [
                { kind: 'right_hook', name: 'ゴリラ・粉砕パワーフック（左から!）', tel: 0.62, dmgMult: 1.28, gDmg: 52, avoid: ['right', 'back'] },
                { kind: 'left_hook',  name: 'ジャングル・豪腕フック（右から!）', tel: 0.60, dmgMult: 1.24, gDmg: 48, avoid: ['left', 'back'] },
                { kind: 'wide_smash', name: '両腕メガトン・ダブルハンマー!!', tel: 0.74, dmgMult: 1.50, gDmg: 68, avoid: ['back'], warn: '⬇ ガード粉砕!! 後方回避!!' },
                { kind: 'combo_lr',   name: 'ドラミング連打・左右フック!!', tel: 0.54, dmgMult: 0.95, gDmg: 36, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook'] },
                { kind: 'upper',      name: 'キング・アースクエイクアッパー', tel: 0.64, dmgMult: 1.38, gDmg: 46, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- 第9戦：オリジナル最終王者 ---
        {
            idx: 8, id: 'iron_knuckle', isOriginal: true, charId: 'orig_iron',
            name: 'アイアン・ナックル', title: '👑【最終王者】無敗99KOの地下絶対王者', rank: '第9戦 ★最終王者★',
            hp: 1820, atk: 60, guardDmg: 68, money: 2400, bp: 1000,
            guardBias: 0.50,
            pace: 1.08,
            speedMult: 1.46,
            introLine: '「99人の挑戦者を1Rで沈めてきた…お前が記念すべき100人目だ、B-PAN!!」',
            winLine:   '「…見事だ。そのデンプシーとステップワーク…今日からお前が地下リングの新たな王者だ!!」',
            loseLine:  '「まだまだ甘いな…100KO達成だ。強くなってまた来い！」',
            themeCol: '#ef4444', subCol: '#fde047',
            moves: [
                { kind: 'straight',   name: '神速・アイアンレーザーストレート', tel: 0.44, dmgMult: 1.12, gDmg: 38, avoid: ['left', 'right'] },
                { kind: 'combo_lr',   name: '絶対王者・3連メテオコンビネーション!!', tel: 0.48, dmgMult: 0.88, gDmg: 34, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook', 'straight'] },
                { kind: 'right_hook', name: '鋼鉄・死角クロスカウンター', tel: 0.52, dmgMult: 1.30, gDmg: 46, avoid: ['right', 'back'] },
                { kind: 'wide_smash', name: '必殺・アイアンメテオ全開薙ぎ!!', tel: 0.68, dmgMult: 1.58, gDmg: 74, avoid: ['back'], warn: '⬇ 必殺!! 後方回避!!' },
                { kind: 'upper',      name: '王者の昇龍アイアンアッパー', tel: 0.54, dmgMult: 1.40, gDmg: 48, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- 第10戦【魔神ボス】：アイアン・ナックルの次！ 固有スキル持ち ---
        {
            idx: 9, id: 'demon_fist', isOriginal: true, isSecret: false, charId: 'orig_demon',
            name: '覇王・デモンフィスト', title: '👹【第10戦】4本腕の獄炎魔神', rank: '第10戦 ★魔神★',
            hp: 2350, atk: 68, guardDmg: 74, money: 3400, bp: 1400,
            guardBias: 0.50,
            pace: 0.98,
            speedMult: 1.54,
            skill: {
                id: 'magma_aura', icon: '🔥', name: '獄炎マグマ纏い', cd: 9.5,
                desc: '5秒間ガード削り強化＆ガード時も体力燃焼！カウンター/アッパー/4連〆で鎮火＆大怯み！'
            },
            introLine: '「アイアン・ナックルを倒したか…だがここから先は魔境だ！獄炎マグマで焼き尽くしてやる!!」',
            winLine:   '「ぐぉぉ…!! 俺の獄炎を拳で叩き消すとは…だが奥にはさらに恐ろしい怪物が待つぞ…!!」',
            loseLine:  '「フハハハ!! 魔神の炎に焼かれて灰になれ!!」',
            themeCol: '#c026d3', subCol: '#ef4444',
            moves: [
                { kind: 'straight',   name: '神速・獄炎魔槍ストレート', tel: 0.44, dmgMult: 1.15, gDmg: 44, avoid: ['left', 'right'] },
                { kind: 'combo_lr',   name: '鬼神・4連魔拳ラッシュ!!', tel: 0.48, dmgMult: 0.82, gDmg: 34, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook', 'left_hook', 'straight'] },
                { kind: 'right_hook', name: '深淵・死角デスフック（左から!）', tel: 0.50, dmgMult: 1.32, gDmg: 52, avoid: ['right', 'back'] },
                { kind: 'wide_smash', name: '獄炎奥義・マグマメテオ崩壊!!', tel: 0.66, dmgMult: 1.62, gDmg: 84, avoid: ['back'], warn: '⬇ 獄炎奥義!! 後方回避!!', drainStam: 24 },
                { kind: 'upper',      name: '地獄粉砕・獄炎魔神アッパー', tel: 0.52, dmgMult: 1.44, gDmg: 56, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- 第11戦【新ボス①】：デモンフィストの次！ 冥獄死神・グラビティ・リーパー ---
        {
            idx: 10, id: 'gravity_reaper', isOriginal: true, isSecret: false, charId: 'orig_reaper',
            name: '冥獄死神・リーパー', title: '☠️【第11戦】魂を刈る重力の死神', rank: '第11戦 ★死神★',
            hp: 2800, atk: 76, guardDmg: 80, money: 4600, bp: 1900,
            guardBias: 0.52,
            pace: 0.94,
            speedMult: 1.60,
            skill: {
                id: 'gravity_curse', icon: '⏳', name: '重力呪縛＆生命吸収', cd: 10.0,
                desc: '体力奪取＆回復半減＋被弾時に敵HP回復！回避成功で呪縛を一発解除＆体力大回復！'
            },
            introLine: '「キキキ…貴様の息遣いが聞こえるぞ…重力の呪縛で体力を枯らし、魂ごと刈り取ってやろう!!」',
            winLine:   '「バカな…死神の重力を振り切ってステップを刻むだと…!? 最終王座へ行くがいい…」',
            loseLine:  '「ヒャハハハ!! 体力も魂もすべて俺のものだ!!」',
            themeCol: '#10b981', subCol: '#a855f7',
            moves: [
                { kind: 'straight',   name: '死神の貫通・ソウルランス', tel: 0.43, dmgMult: 1.18, gDmg: 48, avoid: ['left', 'right'], drainStam: 14 },
                { kind: 'left_hook',  name: '鎌風・死角リーパーフック（右から!）', tel: 0.46, dmgMult: 1.34, gDmg: 56, avoid: ['left', 'back'] },
                { kind: 'combo_lr',   name: '冥界連撃・デスサイズ3連!!', tel: 0.46, dmgMult: 0.88, gDmg: 38, avoid: ['right', 'left'], hits: ['right_hook', 'left_hook', 'upper'] },
                { kind: 'wide_smash', name: '冥獄解放・ブラックグラビティ崩壊!!', tel: 0.64, dmgMult: 1.66, gDmg: 90, avoid: ['back'], warn: '⬇ 重力崩壊!! 後方回避!!', drainStam: 28 },
                { kind: 'upper',      name: '黄泉送り・死神カチ上げ', tel: 0.50, dmgMult: 1.46, gDmg: 60, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- 第12戦【新ボス②・通常最終ボス】：蒼焔龍皇・エンペラー・ドラグーン ---
        {
            idx: 11, id: 'dragon_king', isOriginal: true, isSecret: false, charId: 'orig_dragon_king',
            name: '蒼焔龍皇・ドラグーン', title: '🐉【最終ボス】蒼き炎を纏う龍神拳皇', rank: '第12戦 ★FINAL BOSS★',
            hp: 3350, atk: 84, guardDmg: 88, money: 6400, bp: 2800,
            guardBias: 0.54,
            pace: 0.90,
            speedMult: 1.65,
            skill: {
                id: 'dragon_scales', icon: '🐉', name: '龍鱗アーマー＆蒼焔覚醒', cd: 10.5,
                desc: '3枚分の軽減アーマー展開！アッパー・カウンター・4連〆・デンプシーで一撃粉砕＆大怯み！'
            },
            introLine: '「よくぞここまで登り詰めたな人間よ…この蒼き龍鱗を砕き、俺の拳を止められるか見せてみろ!!」',
            winLine:   '「見事だB-PAN!! 龍鱗を打ち砕くその魂の拳…だが『20人抜き制覇戦』の深淵にはさらなる神々が待つぞ!!」',
            loseLine:  '「蒼焔の龍皇に挑むには、まだ拳が軽すぎるわ!!」',
            themeCol: '#0ea5e9', subCol: '#facc15',
            moves: [
                { kind: 'straight',   name: '龍皇神速・蒼焔レーザーブロー', tel: 0.41, dmgMult: 1.22, gDmg: 52, avoid: ['left', 'right'] },
                { kind: 'right_hook', name: '逆鱗・龍爪メガトンフック（左から!）', tel: 0.45, dmgMult: 1.38, gDmg: 60, avoid: ['right', 'back'] },
                { kind: 'combo_lr',   name: '龍皇連舞・蒼焔4連撃!!', tel: 0.45, dmgMult: 0.86, gDmg: 40, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook', 'left_hook', 'right_hook'] },
                { kind: 'wide_smash', name: '最終奥義・蒼焔ドラゴニックノヴァ!!', tel: 0.62, dmgMult: 1.72, gDmg: 96, avoid: ['back'], warn: '⬇ 龍皇奥義!! 後方回避!!', drainStam: 26 },
                { kind: 'upper',      name: '昇龍天翔・ドラグーンアッパー', tel: 0.48, dmgMult: 1.52, gDmg: 66, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- EX裏ボス①：20人抜き制覇戦 10戦目降臨『終焉拳神・アビス・オメガ』 ---
        {
            idx: 12, id: 'abyss_omega', isOriginal: true, isSecret: true, unlockMatch: 10, charId: 'orig_omega',
            name: '終焉拳神・アビス・オメガ', title: '🌌【10戦目・裏ボス】時空を砕く深淵の拳神', rank: 'EX① ★10戦目裏ボス★',
            hp: 4200, atk: 96, guardDmg: 96, money: 9800, bp: 5000,
            guardBias: 0.55,
            pace: 0.84,
            speedMult: 1.74,
            skill: {
                id: 'void_eclipse', icon: '🌌', name: '時空歪曲＆終焉覚醒', cd: 9.2,
                desc: '次元障壁2枚＋次撃超高速化！HP50%以下で終焉覚醒し速度＆威力が極限上昇！'
            },
            introLine: '「……我は10戦目の番人。深淵へ辿り着いた敬意に、時空ごと貴様を粉砕してやろう!!」',
            winLine:   '「……見事だ。だが15戦目の雷帝、そして20戦目の『絶対拳神』は我を遥かに凌駕するぞ!!」',
            loseLine:  '「所詮は人の拳……時空の彼方へ消え去れ。」',
            themeCol: '#38bdf8', subCol: '#facc15',
            moves: [
                { kind: 'straight',   name: '光速・次元貫通オメガレーザー', tel: 0.39, dmgMult: 1.24, gDmg: 56, avoid: ['left', 'right'] },
                { kind: 'combo_lr',   name: '神域連撃・アビス4連メテオ!!', tel: 0.44, dmgMult: 0.90, gDmg: 44, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook', 'left_hook', 'straight'] },
                { kind: 'right_hook', name: '時空死角・エクリプスクロス（左から!）', tel: 0.44, dmgMult: 1.42, gDmg: 64, avoid: ['right', 'back'] },
                { kind: 'left_hook',  name: '虚無閃・アストラルフック（右から!）', tel: 0.44, dmgMult: 1.42, gDmg: 64, avoid: ['left', 'back'] },
                { kind: 'wide_smash', name: '終焉神技・ビッグバン・アビス崩壊!!', tel: 0.60, dmgMult: 1.80, gDmg: 106, avoid: ['back'], warn: '⬇ 終焉神技!! 後方回避!!', drainStam: 30 },
                { kind: 'upper',      name: '天地開闢・オメガジェネシスアッパー', tel: 0.47, dmgMult: 1.56, gDmg: 70, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- EX裏ボス②：20人抜き制覇戦 15戦目降臨『雷帝魔神・ライジン・ギガース』 (10戦目より強い!) ---
        {
            idx: 13, id: 'raijin_gigas', isOriginal: true, isSecret: true, unlockMatch: 15, charId: 'orig_raijin',
            name: '雷帝魔神・ライジン・ギガース', title: '⚡【15戦目・超裏ボス】天雷を纏う神速の雷鬼神', rank: 'EX② ★15戦目超裏ボス★',
            hp: 5300, atk: 112, guardDmg: 108, money: 13500, bp: 6800,
            guardBias: 0.56,
            pace: 0.77,
            speedMult: 1.84,
            skill: {
                id: 'thunder_overclock', icon: '⚡', name: '神速雷帝＆帯電反撃', cd: 8.8,
                desc: '5.5秒間、攻撃が超加速＆ガード貫通感電！軽打は帯電反撃を受けるが回避成功・カウンター・強打で放電粉砕(+110＆大怯み)！'
            },
            introLine: '「ゴロゴロ…アビス・オメガを退けたか小僧!! 15戦目の俺の億ボルト雷拳は、目で追うことすら叶わんぞ!!」',
            winLine:   '「ガハハ!! 俺の天雷を掻い潜ってブチ抜くとは爽快だ!! さあ20戦目『絶対拳神』の玉座へ進め!!」',
            loseLine:  '「黒焦げの炭になっちまったな!! 雷帝に挑むには100年早ぇ!!」',
            themeCol: '#facc15', subCol: '#38bdf8',
            moves: [
                { kind: 'straight',   name: '億ボルト・プラズマ神速ストレート', tel: 0.37, dmgMult: 1.28, gDmg: 62, avoid: ['left', 'right'], drainStam: 14 },
                { kind: 'combo_lr',   name: '雷神鼓動・疾風5連サンダーラッシュ!!', tel: 0.42, dmgMult: 0.86, gDmg: 44, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook', 'left_hook', 'right_hook', 'straight'] },
                { kind: 'right_hook', name: '落雷・ギガース強襲フック（左から!）', tel: 0.41, dmgMult: 1.48, gDmg: 72, avoid: ['right', 'back'] },
                { kind: 'left_hook',  name: '迅雷・蒼電フック（右から!）', tel: 0.41, dmgMult: 1.48, gDmg: 72, avoid: ['left', 'back'] },
                { kind: 'wide_smash', name: '天罰奥義・神鳴サンダーメテオ!!', tel: 0.57, dmgMult: 1.88, gDmg: 118, avoid: ['back'], warn: '⬇ 天罰落雷!! 後方回避!!', drainStam: 36 },
                { kind: 'upper',      name: '昇雷・ドラゴンライトニングアッパー', tel: 0.44, dmgMult: 1.62, gDmg: 78, avoid: ['back', 'left', 'right'] }
            ]
        },
        // --- EX裏ボス③：20人抜き制覇戦 最終20戦目降臨『絶対拳神・ゼノ・レクイエム』 (本作最強!!) ---
        {
            idx: 14, id: 'xeno_requiem', isOriginal: true, isSecret: true, unlockMatch: 20, charId: 'orig_xeno',
            name: '絶対拳神・ゼノ・レクイエム', title: '👑【20戦目・本作最強】万象を統べる六翼の絶対拳神', rank: 'EX③ ★20戦目・最強神★',
            hp: 6800, atk: 128, guardDmg: 118, money: 22000, bp: 10000,
            guardBias: 0.58,
            pace: 0.72,
            speedMult: 1.94,
            skill: {
                id: 'god_requiem', icon: '👑', name: '絶対神域＆創世真解放', cd: 8.5,
                desc: '神域イージス3枚展開＆デンプシーゲージ吸収(強打/反撃で粉砕+130)！HP55%以下で『創世真解放』し全能力極限上昇＆被弾時回復する最強の敵！'
            },
            introLine: '「……20戦目の頂へ至ったか、B-PAN。六枚の翼と絶対神域の拳をもって、お前の魂に鎮魂歌（レクイエム）を捧げよう!!」',
            winLine:   '「……なんと凄まじい拳だ。絶対神域すら砕くとは……称えよ!! お前こそ真の地下リング絶対王者・20人抜き制覇者だ!!」',
            loseLine:  '「……まだ神の領域には届かぬか。だが、その闘志は確かに刻んだぞ。」',
            themeCol: '#fde047', subCol: '#ef4444',
            moves: [
                { kind: 'straight',   name: '絶対神速・セラフィム貫通レーザー', tel: 0.35, dmgMult: 1.32, gDmg: 68, avoid: ['left', 'right'], drainStam: 16 },
                { kind: 'combo_lr',   name: '神罰5連・ジェネシス・コンビネーション!!', tel: 0.40, dmgMult: 0.90, gDmg: 48, avoid: ['left', 'right'], hits: ['left_hook', 'right_hook', 'upper', 'left_hook', 'straight'] },
                { kind: 'right_hook', name: '断罪・セラフィムクロスカウンター（左から!）', tel: 0.39, dmgMult: 1.54, gDmg: 78, avoid: ['right', 'back'] },
                { kind: 'left_hook',  name: '審判・ゴッドジャッジメントフック（右から!）', tel: 0.39, dmgMult: 1.54, gDmg: 78, avoid: ['left', 'back'] },
                { kind: 'wide_smash', name: '創世終極奥義・スーパーノヴァ・レクイエム!!', tel: 0.54, dmgMult: 1.98, gDmg: 128, avoid: ['back'], warn: '⬇ 創世終極奥義!! 後方回避!!', drainStam: 40 },
                { kind: 'upper',      name: '天界昇華・レクイエムアッパーカット', tel: 0.42, dmgMult: 1.70, gDmg: 86, avoid: ['back', 'left', 'right'] }
            ]
        }
    ];

    // 20人抜き制覇戦 試合間3択パーク
    const ENDLESS_PERKS = [
        { id: 'heal',    icon: '❤️', name: 'セコンド特効回復',   desc: 'HPを大きく回復（+65%）して次の試合へ挑む！' },
        { id: 'power',   icon: '💥', name: '闘志バースト',       desc: 'この挑戦中、攻撃力 +15%（重複可）＆HP +30%回復' },
        { id: 'speed',   icon: '⚡', name: '音速フットワーク',   desc: 'この挑戦中、攻撃スピード +10%（重複可）＆HP +30%回復' },
        { id: 'stamina', icon: '💨', name: '鉄人スタミナ',       desc: 'この挑戦中、体力上限+25＆回復+20%（重複可）＆HP +30%回復' },
        { id: 'guard',   icon: '🛡️', name: '鉄壁ガード強化',     desc: 'この挑戦中、ガード耐久+35＆回復+25%（重複可）＆HP +30%回復' },
        { id: 'dempsey', icon: '🔥', name: '紅蓮チャージMAX',    desc: '次の試合、開幕デンプシーゲージ100%MAX!! ＆HP +35%回復' }
    ];

    const TITLES = [
        { id: 'first_win',    icon: '🥊', name: '地下リング初勝利',       cond: '第1戦『龍』に勝利する',                     bp: 180 },
        { id: 'first_tko',    icon: '🔔', name: '3ノックダウンTKO',       cond: '3回ダウンを奪ってTKO勝利する',              bp: 260 },
        { id: 'round1_ko',    icon: '⚡', name: '1R瞬殺パンチャー',       cond: '第1ラウンド内にKO/TKO勝利する',             bp: 300 },
        { id: 'dodge_15',     icon: '💨', name: '見切りのステップ',       cond: '通算15回スウェー／後方回避を成功させる',    bp: 240 },
        { id: 'dodge_60',     icon: '👁️', name: '神回避の極み',           cond: '通算60回回避を成功させる',                  bp: 520 },
        { id: 'counter_20',   icon: '💥', name: 'カウンターの鬼',         cond: 'カウンターヒットを通算20回決める',          bp: 350 },
        { id: 'dempsey_ko',   icon: '🔥', name: '紅蓮ジェットデンプシー', cond: 'デンプシーロール発動中にダウンを奪う',      bp: 380 },
        { id: 'hook_master',  icon: '🌪️', name: '左右フックの達人',       cond: '左フック＆右フックで通算30回ヒットさせる',  bp: 300 },
        { id: 'comeback_win', icon: '💪', name: '不屈のダウン復帰',       cond: 'ダウンから起き上がって逆転勝利する',        bp: 420 },
        { id: 'no_down_win',  icon: '🛡️', name: '完全無傷の防衛',         cond: '一度もダウンせず勝利する',                  bp: 320 },
        { id: 'beat_unko',    icon: '🧖‍♀️', name: '修羅場ビンタ制覇',       cond: '第5戦『UNKO』を撃破する',                   bp: 360 },
        { id: 'beat_kinoko',  icon: '🍄', name: 'クレーマー完全論破',     cond: '第6戦『キノコばぁ』を撃破する',             bp: 450 },
        { id: 'beat_tyrant',  icon: '🧬', name: '生物兵器ノックアウト',   cond: '第7戦『タイラント』を撃破する',             bp: 550 },
        { id: 'beat_gorilla', icon: '🦍', name: '覆面怪力王者撃破',       cond: '第8戦【中ボス】キング・ゴリラマスクを撃破', bp: 800 },
        { id: 'beat_iron',    icon: '👑', name: '地下リング新王者!!',     cond: '第9戦【最終王者】アイアン・ナックルを撃破', bp: 1800 },
        { id: 'max_gym',      icon: '🏋️', name: '究極のフィジカル',       cond: 'いずれかのジム特訓をLv.8以上にする',        bp: 650 },
        { id: 'beat_demon',   icon: '👹', name: '獄炎の魔神撃破!!',       cond: '第10戦『覇王・デモンフィスト』を撃破する',   bp: 1600 },
        { id: 'beat_reaper',  icon: '☠️', name: '重力死神の呪縛突破',     cond: '第11戦『冥獄死神・リーパー』を撃破する',     bp: 2200 },
        { id: 'beat_dragon',  icon: '🐉', name: '蒼焔龍皇・完全制覇!!',   cond: '第12戦【最終ボス】『蒼焔龍皇・ドラグーン』を撃破', bp: 3200 },
        { id: 'beat_omega',   icon: '🌌', name: '終焉拳神を倒せし者!!',   cond: '【10戦目裏ボス】『終焉拳神・アビス・オメガ』を撃破', bp: 4500 },
        { id: 'beat_raijin',  icon: '⚡', name: '雷帝魔神・電撃撃破!!',   cond: '【15戦目超裏ボス】『雷帝魔神・ライジン・ギガース』を撃破', bp: 6500 },
        { id: 'beat_xeno',    icon: '👑', name: '絶対拳神を超えし者!!',   cond: '【20戦目最強神】『絶対拳神・ゼノ・レクイエム』を撃破', bp: 10000 },
        { id: 'endless_5',    icon: '🔥', name: '20人抜き5戦突破',        cond: '20人抜き制覇戦で5戦目（デモンフィスト戦）を突破', bp: 700 },
        { id: 'endless_10',   icon: '🌌', name: '20人抜き10戦突破!!',     cond: '20人抜き制覇戦で10戦目（アビス・オメガ戦）を突破', bp: 2200 },
        { id: 'gauntlet_15',  icon: '⚡', name: '20人抜き15戦突破!!',     cond: '20人抜き制覇戦で15戦目（雷帝ライジン戦）を突破', bp: 4000 },
        { id: 'endless_20',   icon: '🏆', name: '地下リング20人抜き完全制覇!!', cond: '20人抜き制覇戦の全20戦を完全制覇する!!', bp: 8000 }
    ];

    window.BPB_DATA = {
        ROUND_SEC: 75,
        MAX_ROUNDS: 3,
        TKO_DOWNS: 3,
        GAUNTLET_MAX_MATCHES: 20,
        UPGRADES,
        PUNCHES,
        OPPONENTS,
        ENDLESS_PERKS,
        TITLES,
        getOpponent(idx) { return OPPONENTS[Math.max(0, Math.min(OPPONENTS.length - 1, idx))]; }
    };
})();
