// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — マスターデータベース (data_core.js)
// 6人パーティ（職業特化とくぎ・じゅもん・固有必殺技）・装備・道具・食事処・モンスター28種＆ボス9体
// ============================================================================
(function () {
    'use strict';

    // kind: 'skill' (⚡とくぎ) | 'spell' (✨じゅもん)
    const SKILLS = {
        // === 勇者ブレイバー（剣技＋雷＆光＋回復の万能勇者） ===
        slash_star:    { id: 'slash_star',    kind: 'skill', name: '星屑斬り',       mp: 4,  type: 'phys',   target: 'enemy', power: 1.55, elem: 'light',   desc: '星光を纏った聖剣技で敵1体を斬る（光属性）' },
        armor_break:   { id: 'armor_break',   kind: 'skill', name: 'かぶと割り',     mp: 4,  type: 'phys_debuff', target: 'enemy', power: 1.25, stat: 'def', elem: 'none', desc: '渾身の一撃で斬りつけ、敵1体の守備力を下げる！' },
        hayabusa:      { id: 'hayabusa',      kind: 'skill', name: 'はやぶさ斬り',   mp: 7,  type: 'multi',  target: 'enemy', hits: 2, power: 0.92, elem: 'none', desc: '目にも留まらぬ速さで敵1体を2回連続で斬りつける' },
        dragon_slash:  { id: 'dragon_slash',  kind: 'skill', name: 'ドラゴン斬り',   mp: 8,  type: 'phys',   target: 'enemy', power: 1.95, elem: 'light',   desc: '魔物や竜の急所を貫く勇者の必殺剣（光属性）' },
        gigabreak:     { id: 'gigabreak',     kind: 'skill', name: 'ギガブレイク',   mp: 16, type: 'phys',   target: 'all_e', power: 2.20, elem: 'light',   desc: '星屑の剣の奥義！敵全体を光で薙ぎ払う' },

        hoimi:         { id: 'hoimi',         kind: 'spell', name: 'ホイミ',         mp: 4,  type: 'heal',   target: 'ally',  power: 50,   elem: 'heal',    desc: '味方1人のHPを50回復する基本の回復呪文' },
        dein:          { id: 'dein',          kind: 'spell', name: 'デイン',         mp: 5,  type: 'mag',    target: 'enemy', power: 36,   elem: 'thunder', desc: '稲妻を敵1体に落とす勇者の雷呪文（水・金属に大効果）' },
        raidein:       { id: 'raidein',       kind: 'spell', name: 'ライデイン',     mp: 8,  type: 'mag',    target: 'enemy', power: 68,   elem: 'thunder', desc: '激しい雷撃を敵1体に落とす上級雷呪文' },
        gigadein:      { id: 'gigadein',      kind: 'spell', name: 'ギガデイン',     mp: 14, type: 'mag',    target: 'all_e', power: 84,   elem: 'thunder', desc: '天を裂く雷鳴で敵全体を焼き払う最上級雷呪文' },

        // === 神殿の僧侶・巫女セレス（回復・蘇生・補助・氷＆祈り） ===
        prayer_song:   { id: 'prayer_song',   kind: 'skill', name: 'いのりの歌',     mp: 0,  type: 'mp_heal', target: 'all_a', power: 6,   elem: 'heal',    desc: '消費MP0！清らかな祈りで味方全員のMPを6回復する' },
        holy_bonk:     { id: 'holy_bonk',     kind: 'skill', name: '聖なる杖打ち',   mp: 3,  type: 'phys_debuff', target: 'enemy', power: 1.20, stat: 'atk', elem: 'light', desc: '光の魔力を込めた杖で叩き、敵1体の攻撃力を下げる' },

        hyado:         { id: 'hyado',         kind: 'spell', name: 'ヒャド',         mp: 4,  type: 'mag',    target: 'enemy', power: 36,   elem: 'ice',     desc: '冷たい氷の刃を敵1体に放つ（炎・虫系に大効果）' },
        sukult:        { id: 'sukult',        kind: 'spell', name: 'スクルト',       mp: 5,  type: 'buff',   target: 'all_a', stat: 'def', elem: 'buff',    desc: '聖なる結界で味方全員の守備力を高める' },
        kiary:         { id: 'kiary',         kind: 'spell', name: 'キアリー',       mp: 3,  type: 'cure',   target: 'ally',  elem: 'heal',    desc: '味方1人の毒を清めて治す' },
        behoimi:       { id: 'behoimi',       kind: 'spell', name: 'ベホイミ',       mp: 7,  type: 'heal',   target: 'ally',  power: 118,  elem: 'heal',    desc: '味方1人のHPを118大きく回復する' },
        zaoral:        { id: 'zaoral',        kind: 'spell', name: 'ザオラル',       mp: 10, type: 'revive', target: 'dead',  power: 0.70, elem: 'heal',    desc: '倒れた仲間1人をHP70%で生き返らせる' },
        hyadalko:      { id: 'hyadalko',      kind: 'spell', name: 'ヒャダルコ',     mp: 9,  type: 'mag',    target: 'all_e', power: 58,   elem: 'ice',     desc: '凍てつく吹雪で敵全体を攻撃する' },
        behomara:      { id: 'behomara',      kind: 'spell', name: 'ベホマラー',     mp: 13, type: 'heal',   target: 'all_a', power: 98,   elem: 'heal',    desc: '味方全員のHPを癒やす聖なる光のベール' },

        // === 元王国騎士ガルド（重剣・溜め・鉄壁タンク） ===
        konshin:       { id: 'konshin',       kind: 'skill', name: '渾身斬り',       mp: 5,  type: 'phys',   target: 'enemy', power: 1.90, elem: 'none',    desc: '大剣を全力で振り下ろす豪快な一撃' },
        charge_up:     { id: 'charge_up',     kind: 'skill', name: 'きあいため',     mp: 4,  type: 'buff',   target: 'self',  stat: 'atk', elem: 'buff',    desc: '気合いを溜めて自身の攻撃力を大幅UP！' },
        kabau:         { id: 'kabau',         kind: 'skill', name: '騎士団の号令',   mp: 6,  type: 'buff',   target: 'all_a', stat: 'def', elem: 'buff',    desc: '鉄壁の号令で味方全員の守備力を固める' },
        nagi:          { id: 'nagi',          kind: 'skill', name: '大剣なぎ払い',   mp: 8,  type: 'phys',   target: 'all_e', power: 1.40, elem: 'none',    desc: '大剣で敵全体を豪快になぎ払う' },

        // === 義賊ピピン（盗み・連撃・妨害） ===
        steal:         { id: 'steal',         kind: 'skill', name: 'ぬすむ',         mp: 3,  type: 'steal',  target: 'enemy', power: 1.05, elem: 'none',    desc: '敵を斬りつけつつアイテムを華麗に盗む！' },
        twin_fang:     { id: 'twin_fang',     kind: 'skill', name: '双牙連撃',       mp: 5,  type: 'multi',  target: 'enemy', hits: 2, power: 0.90, elem: 'none', desc: '二刀の短剣で素早く2連撃を浴びせる' },
        sand_smoke:    { id: 'sand_smoke',    kind: 'skill', name: '目つぶし砂煙',   mp: 5,  type: 'debuff', target: 'all_e', stat: 'atk', elem: 'debuff',  desc: '砂漠仕込みの煙幕で敵全体の攻撃力を下げる' },
        boomerang_x:   { id: 'boomerang_x',   kind: 'skill', name: '盗賊クロス投法', mp: 9,  type: 'phys',   target: 'all_e', power: 1.35, elem: 'none',    desc: '敵全体を切り裂く必殺投擲' },

        // === 黒魔導士ミラ（超高火力黒魔法・魔力覚醒・補助） ===
        mana_drain:    { id: 'mana_drain',    kind: 'skill', name: 'マホトラ吸収',   mp: 0,  type: 'mp_drain', target: 'enemy', power: 12, elem: 'dark',    desc: '消費MP0！敵1体からMPを12吸い取る黒魔導士の秘技' },
        magic_awake:   { id: 'magic_awake',   kind: 'skill', name: '魔力かくせい',   mp: 6,  type: 'buff',   target: 'self',  stat: 'matk', elem: 'buff',   desc: '自身の攻撃呪文の威力を大幅に高める！' },
        mera:          { id: 'mera',          kind: 'spell', name: 'メラ',           mp: 4,  type: 'mag',    target: 'enemy', power: 40,   elem: 'fire',    desc: '炎の玉で敵1体を焼く（氷・植物・スライムに大効果）' },
        rukani:        { id: 'rukani',        kind: 'spell', name: 'ルカニ',         mp: 4,  type: 'debuff', target: 'enemy', stat: 'def', elem: 'debuff',  desc: '敵1体の守備力を大きく下げる' },
        merami:        { id: 'merami',        kind: 'spell', name: 'メラミ',         mp: 8,  type: 'mag',    target: 'enemy', power: 86,   elem: 'fire',    desc: '巨大な火球で敵1体を焼き尽くす上級炎呪文' },
        baikilt:       { id: 'baikilt',       kind: 'spell', name: 'バイキルト',     mp: 8,  type: 'buff',   target: 'ally',  stat: 'atk', elem: 'buff',    desc: '味方1人の攻撃力をグンと引き上げる' },
        io:            { id: 'io',            kind: 'spell', name: 'イオラ',         mp: 10, type: 'mag',    target: 'all_e', power: 66,   elem: 'fire',    desc: '大爆発で敵全体を一掃する黒魔法' },
        dolma:         { id: 'dolma',         kind: 'spell', name: 'ドルモーア',     mp: 14, type: 'mag',    target: 'enemy', power: 125,  elem: 'dark',    desc: '漆黒の魔弾で敵1体を撃ち抜く禁呪' },

        // === 古代ゴーレム・ゴロスケ（怪力＆自己修復） ===
        rock_throw:    { id: 'rock_throw',    kind: 'skill', name: '大岩投げゴロ',   mp: 4,  type: 'phys',   target: 'enemy', power: 1.75, elem: 'none',    desc: '巨大な岩をぶん投げる豪腕攻撃' },
        self_repair:   { id: 'self_repair',   kind: 'skill', name: '古代修復ゴロ',   mp: 6,  type: 'heal',   target: 'self',  power: 160,  elem: 'heal',    desc: '胸の古代ルーンが輝き自分のHPを160大回復！' },
        quake_stomp:   { id: 'quake_stomp',   kind: 'skill', name: '大地割りゴロ',   mp: 9,  type: 'phys',   target: 'all_e', power: 1.50, elem: 'none',    desc: '地面を叩き割って敵全体に衝撃波！' }
    };

    // ★各キャラ固有の必殺技（ひっさつゲージ 100% で消費MP 0 発動！）
    const LIMIT_BREAKS = {
        braver: {
            id: 'lb_braver', name: '🌟 スターダスト・クロス', color: '#38bdf8',
            desc: '敵全体へ光＆雷の極大斬撃＋味方全員の攻撃力UP!!',
            shout: '「星屑の光よ、我が剣に集え!! 必殺・スターダスト・クロス!!」',
            type: 'all_dmg_buff', power: 2.55, elem: 'light', buffStat: 'atk'
        },
        ceres: {
            id: 'lb_ceres', name: '✨ 聖女の奇跡『ホーリー・ブレッシング』', color: '#f472b6',
            desc: '味方全員のHP全快＋蘇生＋毒治療＋守備力UP!!',
            shout: '「星々の祝福よ、みんなを守って!! ホーリー・ブレッシング!!」',
            type: 'full_miracle', buffStat: 'def'
        },
        gald: {
            id: 'lb_gald', name: '🛡 騎士団長奥義『グランド・ブレイカー』', color: '#f59e0b',
            desc: '敵1体へ防御貫通の超渾身一撃＋守備力大幅ダウン!!',
            shout: '「鉄壁のガルドの本気、見せてやるぜ!! グランド・ブレイカー!!」',
            type: 'single_pierce', power: 3.1, debuffStat: 'def'
        },
        pippin: {
            id: 'lb_pippin', name: '💨 怪盗奥義『ファントム・ラッシュ』', color: '#4ade80',
            desc: '敵全体へ神速の乱舞攻撃＋確定お宝＆ゴールド強奪!!',
            shout: '「お宝も勝利もぜんぶ頂戴するぜ!! ファントム・ラッシュ!!」',
            type: 'all_steal', power: 2.15
        },
        mira: {
            id: 'lb_mira', name: '☄️ 禁呪『メテオ・インフェルノ』', color: '#c084fc',
            desc: '敵全体へ極大炎闇ダメージ＋敵全体の守備力ダウン!!',
            shout: '「焼き尽くしなさい、星屑の業火よ……メテオ・インフェルノ!!」',
            type: 'all_mag_debuff', power: 135, elem: 'fire', debuffStat: 'def'
        },
        gorosuke: {
            id: 'lb_gorosuke', name: '🪨 古代兵器起動『ガイア・インパクト』', color: '#fde047',
            desc: '敵全体へ超地震ダメージ＋自身のHP全回復!!',
            shout: '「みんなを守るゴロォォ!! 古代起動・ガイア・インパクトゴロ!!」',
            type: 'all_dmg_selfheal', power: 2.35
        }
    };

    const HERO_DEFS = {
        braver: {
            id: 'braver', name: 'ブレイバー', job: '勇者', age: '17歳',
            color: '#3b82f6',
            base: { hp: 58, mp: 20, atk: 16, def: 12, spd: 12, matk: 13 },
            growth: { hp: 11, mp: 4, atk: 4, def: 3, spd: 2, matk: 3 },
            startEquip: { weapon: 'w_hinoki', armor: 'a_traveler', shield: null, acc: null },
            learn: [
                { lv: 1, id: 'slash_star' },
                { lv: 1, id: 'armor_break' },
                { lv: 1, id: 'hoimi' },
                { lv: 2, id: 'dein' },
                { lv: 3, id: 'hayabusa' },
                { lv: 6, id: 'raidein' },
                { lv: 7, id: 'dragon_slash' },
                { lv: 12, id: 'gigadein' },
                { lv: 14, id: 'gigabreak' }
            ]
        },
        ceres: {
            id: 'ceres', name: 'セレス', job: '神殿の僧侶', age: '17歳',
            color: '#38bdf8',
            base: { hp: 48, mp: 28, atk: 11, def: 10, spd: 13, matk: 17 },
            growth: { hp: 8, mp: 6, atk: 2, def: 2, spd: 3, matk: 4 },
            startEquip: { weapon: 'w_oak_staff', armor: 'a_priest_robe', shield: null, acc: null },
            learn: [
                { lv: 1, id: 'prayer_song' },
                { lv: 1, id: 'holy_bonk' },
                { lv: 1, id: 'hoimi' },
                { lv: 1, id: 'hyado' },
                { lv: 1, id: 'sukult' },
                { lv: 2, id: 'kiary' },
                { lv: 5, id: 'behoimi' },
                { lv: 8, id: 'zaoral' },
                { lv: 10, id: 'hyadalko' },
                { lv: 13, id: 'behomara' }
            ]
        },
        gald: {
            id: 'gald', name: 'ガルド', job: '元王国騎士', age: '34歳',
            color: '#f59e0b',
            base: { hp: 78, mp: 16, atk: 22, def: 17, spd: 9, matk: 6 },
            growth: { hp: 14, mp: 2, atk: 5, def: 4, spd: 2, matk: 1 },
            startEquip: { weapon: 'w_iron_broad', armor: 'a_chain', shield: 's_leather', acc: null },
            learn: [
                { lv: 1, id: 'konshin' },
                { lv: 1, id: 'charge_up' },
                { lv: 6, id: 'kabau' },
                { lv: 9, id: 'nagi' }
            ]
        },
        pippin: {
            id: 'pippin', name: 'ピピン', job: '義賊の少年', age: '15歳',
            color: '#22c55e',
            base: { hp: 58, mp: 20, atk: 18, def: 12, spd: 21, matk: 9 },
            growth: { hp: 9, mp: 3, atk: 4, def: 2, spd: 5, matk: 2 },
            startEquip: { weapon: 'w_steel_dagger', armor: 'a_rogue_vest', shield: null, acc: null },
            learn: [
                { lv: 1, id: 'steal' },
                { lv: 1, id: 'twin_fang' },
                { lv: 7, id: 'sand_smoke' },
                { lv: 11, id: 'boomerang_x' }
            ]
        },
        mira: {
            id: 'mira', name: 'ミラ', job: '黒魔導士', age: '21歳',
            color: '#a855f7',
            base: { hp: 54, mp: 44, atk: 11, def: 11, spd: 15, matk: 26 },
            growth: { hp: 7, mp: 8, atk: 2, def: 2, spd: 3, matk: 6 },
            startEquip: { weapon: 'w_ruby_staff', armor: 'a_mage_robe', shield: null, acc: null },
            learn: [
                { lv: 1, id: 'mana_drain' },
                { lv: 1, id: 'magic_awake' },
                { lv: 1, id: 'mera' },
                { lv: 1, id: 'rukani' },
                { lv: 9, id: 'merami' },
                { lv: 11, id: 'baikilt' },
                { lv: 13, id: 'io' },
                { lv: 18, id: 'dolma' }
            ]
        },
        gorosuke: {
            id: 'gorosuke', name: 'ゴロスケ', job: '古代ゴーレム', age: '300歳+',
            color: '#94a3b8',
            base: { hp: 118, mp: 18, atk: 27, def: 24, spd: 7, matk: 8 },
            growth: { hp: 18, mp: 2, atk: 5, def: 5, spd: 1, matk: 1 },
            startEquip: { weapon: 'w_rune_fist', armor: 'a_ancient_rock', shield: null, acc: null },
            learn: [
                { lv: 1, id: 'rock_throw' },
                { lv: 1, id: 'self_repair' },
                { lv: 12, id: 'quake_stomp' }
            ]
        }
    };

    const ITEMS = {
        herb:          { id: 'herb',          name: 'やくそう',         cat: 'item', price: 12,  healHp: 45,  desc: '味方1人のHPを45回復する定番の薬草' },
        hi_herb:       { id: 'hi_herb',       name: '上やくそう',       cat: 'item', price: 45,  healHp: 120, desc: '味方1人のHPを120回復する上質な薬草' },
        magic_water:   { id: 'magic_water',   name: 'まほうのせいすい', cat: 'item', price: 65,  healMp: 32,  desc: '味方1人のMPを32回復する青い霊水' },
        antidote:      { id: 'antidote',      name: 'どくけしそう',     cat: 'item', price: 18,  curePoison: true, desc: '味方1人の毒を治す' },
        ygg_leaf:      { id: 'ygg_leaf',      name: 'せかいじゅの葉',   cat: 'item', price: 320, revive: true, desc: '倒れた味方1人をHP全快で蘇生する秘宝' },
        chimera_wing:  { id: 'chimera_wing',  name: 'キメラのつばさ',   cat: 'item', price: 35,  warp: true, desc: '訪れたことのある町へ一瞬で飛べる' },
        power_seed:    { id: 'power_seed',    name: 'ちからのたね',     cat: 'item', price: 0,   permStat: 'atk', permVal: 3, desc: '食べると攻撃力が永久に+3上がる不思議な種！' },
        life_nut:      { id: 'life_nut',      name: 'いのちのきのみ',   cat: 'item', price: 0,   permStat: 'hp',   permVal: 12, desc: '食べると最大HPが永久に+12上がる木の実！' },
        mystic_nut:    { id: 'mystic_nut',    name: 'ふしぎなきのみ',   cat: 'item', price: 0,   permStat: 'mp',   permVal: 10, desc: '食べると最大MPが永久に+10上がる不思議な木の実！' },
        magic_seed:    { id: 'magic_seed',    name: 'まりょくのたね',   cat: 'item', price: 0,   permStat: 'matk', permVal: 3,  desc: '食べると魔力が永久に+3上がる輝く種！' },
        guard_seed:    { id: 'guard_seed',    name: 'まもりのたね',     cat: 'item', price: 0,   permStat: 'def',  permVal: 3,  desc: '食べると守備力が永久に+3上がる硬い種！' },
        speed_seed:    { id: 'speed_seed',    name: 'すばやさのたね',   cat: 'item', price: 0,   permStat: 'spd',  permVal: 3,  desc: '食べると素早さが永久に+3上がる軽い種！' },
        elixir_drop:   { id: 'elixir_drop',   name: 'せかいじゅのしずく', cat: 'item', price: 2400, healAllParty: true, desc: '味方全員のHPとMPを完全回復する究極の霊薬！' },
        treasure_chalice:{ id: 'treasure_chalice', name: '古代の白銀聖杯', cat: 'treasure', price: 20000, desc: '噴水地下宝庫に眠っていた白銀の聖杯。お店で10,000Gで売れる金銀財宝！' },
        treasure_goldbar:{ id: 'treasure_goldbar', name: '王家の純金塊',   cat: 'treasure', price: 30000, desc: '眩しく輝く純金の延べ棒。お店で15,000Gで売れる極上の財宝！' },
        treasure_crown:  { id: 'treasure_crown',   name: '星屑の宝石王冠', cat: 'treasure', price: 50000, desc: '無数の宝石が嵌め込まれた古代王家の冠。お店で25,000Gで売れる至宝！' },

        w_hinoki:      { id: 'w_hinoki',      name: 'ひのきの剣',       cat: 'weapon', price: 30,   atk: 6,  trait: '入門剣（クセのない初期武器）', desc: '鍛冶屋の親父が最初に削ってくれた練習剣' },
        w_copper:      { id: 'w_copper',      name: 'どうのつるぎ',     cat: 'weapon', price: 95,   atk: 13, trait: '物理標準（前衛の序盤主力）', desc: '冒険者の定番！しっかり鍛えられた銅の剣' },
        w_oak_staff:   { id: 'w_oak_staff',   name: 'かしの杖',         cat: 'weapon', price: 50,   atk: 5,  matk: 6,  healBonus: 0.10, trait: '魔法＆回復向け（回復呪文+10%）', desc: '祈りの力を宿す樫の木の杖' },
        w_prayer_rod:  { id: 'w_prayer_rod',  name: 'いのりの杖',       cat: 'weapon', price: 140,  atk: 9,  matk: 14, healBonus: 0.18, trait: '僧侶・魔導向け（回復呪文+18%）', desc: '回復と氷の魔力を高める白銀の杖' },
        w_iron_broad:  { id: 'w_iron_broad',  name: '鉄の大剣',         cat: 'weapon', price: 240,  atk: 24, trait: '重火力特化（純粋な高攻撃力）', desc: '重い一撃を叩き込む歴戦の鉄剣' },
        w_royal_dagger:{ id: 'w_royal_dagger',name: '王家の古びた短剣', cat: 'weapon', price: 0,    atk: 19, spd: 4, critBonus: 0.08, trait: '先手＆会心特化（会心率+8%）', desc: 'アルカディア城の隠し地下室に眠っていた名刀！' },
        w_cutlass:     { id: 'w_cutlass',     name: '海賊のカットラス', cat: 'weapon', price: 195,  atk: 21, spd: 2, critBonus: 0.05, trait: '軽量剣・手数型（会心率+5%）', desc: '港町ポルト名物の湾曲剣！軽い振り抜きが自慢' },
        w_coral_rod:   { id: 'w_coral_rod',   name: '珊瑚の祈杖',       cat: 'weapon', price: 245,  atk: 11, matk: 20, healBonus: 0.25, trait: '魔力＆癒やし特化（回復呪文+25%）', desc: '深海の魔力を帯びた美しい紅珊瑚の杖' },
        w_scimitar:    { id: 'w_scimitar',    name: '熱砂の曲刀',       cat: 'weapon', price: 350,  atk: 31, spd: 3, critBonus: 0.06, trait: '高火力＆俊敏（会心率+6%）', desc: 'サハラの職人が鍛えた鋭い砂漠の曲刀' },
        w_sun_staff:   { id: 'w_sun_staff',   name: '太陽の魔杖',       cat: 'weapon', price: 360,  atk: 13, matk: 26, healBonus: 0.20, trait: '高魔力杖（呪文火力＆回復+20%）', desc: '砂漠の太陽光を宿した高魔力の杖' },
        w_steel_sword: { id: 'w_steel_sword', name: 'はがねのつるぎ',   cat: 'weapon', price: 380,  atk: 32, critBonus: 0.04, trait: '王道上級剣（高攻撃＆会心+4%）', desc: '切れ味抜群の鋼鉄の長剣' },
        w_steel_dagger:{ id: 'w_steel_dagger',name: '砂漠の双短剣',     cat: 'weapon', price: 320,  atk: 26, spd: 6, critBonus: 0.10, trait: '超速＆必殺短剣（会心率+10%）', desc: '軽く鋭い盗賊用の双短剣' },
        w_ruby_staff:  { id: 'w_ruby_staff',  name: '紅玉の魔杖',       cat: 'weapon', price: 460,  atk: 14, matk: 28, trait: '黒魔法特化（最高クラスの魔力）', desc: '炎と闇の魔力を増幅するルビーの杖' },
        w_rune_fist:   { id: 'w_rune_fist',   name: '古代ルーンの拳',   cat: 'weapon', price: 0,    atk: 36, critBonus: 0.05, trait: '怪力＆会心+5%（ゴロスケ専用級）', desc: 'ゴロスケの石の拳に刻まれた古代紋章' },
        w_flame_blade: { id: 'w_flame_blade', name: 'ほのおのつるぎ',   cat: 'weapon', price: 540,  atk: 42, critBonus: 0.06, trait: '炎熱剣（高火力＆会心+6%）', desc: '刀身に炎の魔石を宿した雪山攻略の切り札' },
        w_frost_axe:   { id: 'w_frost_axe',   name: '白銀のバトルアックス', cat: 'weapon', price: 590, atk: 47, trait: '重装大斧（ガルド向け超高攻撃力）', desc: '氷塊をも一撃で叩き割る重厚な銀斧' },
        w_meteor_dag:  { id: 'w_meteor_dag',  name: '流星の双短剣',     cat: 'weapon', price: 660,  atk: 41, spd: 9, critBonus: 0.14, trait: '神速会心（超俊敏＆会心率+14%）', desc: '星鉄の破片から打たれた流星のごとき双短剣' },
        w_astral_sword:{ id: 'w_astral_sword',name: '星光の聖剣',       cat: 'weapon', price: 820,  atk: 54, matk: 12, critBonus: 0.08, trait: '古代聖剣（攻魔両立＆会心+8%）', desc: '星屑の塔に伝わる古代騎士の栄光の長剣' },
        w_astral_rod:  { id: 'w_astral_rod',  name: '星詠みの大杖',     cat: 'weapon', price: 780,  atk: 18, matk: 40, healBonus: 0.30, trait: '最高峰魔杖（魔力極大＆回復+30%）', desc: '星々の魔力を集束する古代の結晶杖' },
        w_titan_fist:  { id: 'w_titan_fist',  name: '古代巨人の鉄拳',   cat: 'weapon', price: 740,  atk: 58, critBonus: 0.08, trait: '超怪力（ゴロスケ向け破壊鉄拳）', desc: '古代ルーンが輝く超重量級の巨石拳' },
        w_vulcan_axe:  { id: 'w_vulcan_axe',  name: '炎帝のバトルアックス', cat: 'weapon', price: 960, atk: 62, critBonus: 0.08, trait: '灼熱重斧（超火力＆会心+8%）', desc: '鍛冶里バルカンの黒曜鋼から鍛えた炎を纏う大戦斧' },
        w_kinoko_parasol:{ id: 'w_kinoko_parasol',name: '🍄 キノコ婆の呪い毒傘', cat: 'weapon', price: 0, atk: 148, matk: 88, critBonus: 0.28, trait: '異色の究極傘（攻+148・魔+88・会心+28%）', desc: '噴水地下宝庫の秘宝。毒胞子と関西弁の念が宿る強烈な怪異傘' },
        w_grand_halberd: { id: 'w_grand_halberd', name: '王家秘蔵の星龍戟',     cat: 'weapon', price: 0, atk: 154, def: 20,  critBonus: 0.26, trait: '王家の究極戟（攻+154・守+20・会心+26%）', desc: 'アルカディア王都の地下宝庫に封じられていた伝説の星龍長戟' },
        w_arcadia_omega: { id: 'w_arcadia_omega', name: '終焉の境界剣オメガ',   cat: 'weapon', price: 0, atk: 160, matk: 62, critBonus: 0.30, trait: '真・最終神剣（攻+160・魔+62・会心+30%）', desc: '終焉の境界神獣ウロボロス＝オメガを撃破した証。アルカディア最強の境界神剣' },
        w_celestia_ark:  { id: 'w_celestia_ark',  name: '星光巫女の聖杖',       cat: 'weapon', price: 0, atk: 56,  matk: 104, healBonus: 0.70, trait: '星光の究極聖杖（魔+104＆回復呪文+70%）', desc: 'セレス一族の星光の祈りが極致に至った最終聖杖' },
        w_eclipse_twin:  { id: 'w_eclipse_twin',  name: '境界断ちの双影刃',     cat: 'weapon', price: 0, atk: 146, spd: 44,  critBonus: 0.34, trait: '究極神速双刃（攻+146・速+44・会心+34%）', desc: '次元の裂け目すら切り裂くピピン最終到達点の双短剣' },
        w_solaris_blade: { id: 'w_solaris_blade', name: '創炎の神剣ソラリス', cat: 'weapon', price: 0, atk: 132, matk: 48, critBonus: 0.26, trait: '創炎の頂点剣（攻+132・魔+48・会心+26%）', desc: '紅蓮の阿修羅鍛冶神を打ち破った証。原初の星鉄から鍛えられた究極神剣' },
        w_kain_axe:      { id: 'w_kain_axe',      name: '誓いの星鉄戦斧',     cat: 'weapon', price: 0, atk: 138, def: 24,  critBonus: 0.24, trait: 'カインの魂（攻+138・守+24・会心+24%）', desc: '亡き親友カインの誓いを継ぐガルド究極の星鉄大戦斧' },
        w_prometheus_rod:{ id: 'w_prometheus_rod',name: '創炎の賢者杖',       cat: 'weapon', price: 0, atk: 48,  matk: 82, healBonus: 0.55, trait: '究極神杖（魔+82＆回復呪文+55%）', desc: '原初の神炉の星炎を封じた究極魔杖。セレス・ミラ最高峰装備' },
        w_chrono_sword:  { id: 'w_chrono_sword',  name: '星暦の創世剣',       cat: 'weapon', price: 0, atk: 112, matk: 40, critBonus: 0.22, trait: '創世の究極剣（攻+112・魔+40・会心+22%）', desc: '虚空星神クロノ＝エターナルを撃破した証たる星暦の究極大剣' },
        w_proto_fist:    { id: 'w_proto_fist',    name: 'プロト・ルーン鉄拳', cat: 'weapon', price: 0, atk: 118, def: 18,  critBonus: 0.18, trait: '試作1号の魂（攻+118・守+18・会心+18%）', desc: 'ゴロスケの原型コアと共鳴する古代星暦文明の最高傑作鉄拳' },
        w_eternal_dagger:{ id: 'w_eternal_dagger',name: 'エターナル・ダガー', cat: 'weapon', price: 0, atk: 98,  spd: 32,  critBonus: 0.28, trait: '神速会心双剣（攻+98・速+32・会心+28%）', desc: '時空を切り裂く虚空の双短剣。ピピン最速最強の切り札' },
        w_zero_lance:  { id: 'w_zero_lance',  name: '零度の星晶ハルバード', cat: 'weapon', price: 0, atk: 96, matk: 26, critBonus: 0.18, trait: '蒼鏡の究極槍（攻+96・魔+26・会心+18%）', desc: '零度の蒼鏡宮を制覇した証。蒼鏡の戦神が振るった絶対零度の星晶槍' },
        w_aurora_rod:  { id: 'w_aurora_rod',  name: '蒼鏡のオーロラ大杖',   cat: 'weapon', price: 0, atk: 34, matk: 64, healBonus: 0.45, trait: '究極魔杖（魔+64＆回復呪文+45%）', desc: 'オーロラの星光を凝縮した究極の結晶大杖。ミラ・セレス最強装備' },
        w_solar_excalibur: { id: 'w_solar_excalibur', name: '太陽神の聖剣', cat: 'weapon', price: 0, atk: 86, matk: 28, critBonus: 0.16, trait: '裏最強の聖剣（攻+86・魔+28・会心+16%）', desc: '冥砂の太陽神王アヌビス・ラーを撃破した証たる黄金の究極聖剣' },
        w_stardust:    { id: 'w_stardust',    name: '星屑の剣',         cat: 'weapon', price: 0,    atk: 68, matk: 20, critBonus: 0.12, trait: '伝説の聖剣（攻魔最強＆会心+12%）', desc: '星鉄から鍛え上げた伝説の聖剣！魔王の闇を貫く' },

        a_traveler:    { id: 'a_traveler',    name: 'たびびとの服',     cat: 'armor', price: 40,   def: 5,  trait: '軽装（初期防具）', desc: '丈夫な布で仕立てられた動きやすい服' },
        a_priest_robe: { id: 'a_priest_robe', name: '神殿の法衣',       cat: 'armor', price: 75,   def: 7,  matk: 3, trait: '魔法職向け（魔力も少しUP）', desc: '清らかな祝福が織られた白と蒼の法衣' },
        a_leather:     { id: 'a_leather',     name: 'かわのよろい',     cat: 'armor', price: 110,  def: 12, trait: '軽鎧（序盤の物理防御向け）', desc: '獣のなめし革を重ねた軽量の鎧' },
        a_chain:       { id: 'a_chain',       name: 'くさりかたびら',   cat: 'armor', price: 220,  def: 19, trait: '中鎧（前衛向けの高守備力）', desc: '鉄輪を編み込んだ頼もしい鎖帷子' },
        a_rogue_vest:  { id: 'a_rogue_vest',  name: '風切りのベスト',   cat: 'armor', price: 250,  def: 17, spd: 5, trait: '俊敏軽装（すばやさ大幅UP）', desc: '素早さを損なわない砂漠の軽装' },
        a_sailor_coat: { id: 'a_sailor_coat', name: '船乗りのコート',   cat: 'armor', price: 180,  def: 16, spd: 3, magicCut: 0.08, trait: 'バランス軽装（特殊ダメージ8%軽減）', desc: '潮風と魔物の爪を防ぐ丈夫な防水コート' },
        a_desert_robe: { id: 'a_desert_robe', name: '熱砂のローブ',     cat: 'armor', price: 310,  def: 24, matk: 8, magicCut: 0.12, trait: '魔法＆耐性（特殊ダメージ12%軽減）', desc: '灼熱の日差しを弾き魔力も高める砂漠の法衣' },
        a_steel_mail:  { id: 'a_steel_mail',  name: 'はがねのよろい',   cat: 'armor', price: 420,  def: 31, trait: '重鎧（鉄壁の物理守備力）', desc: '重厚な鋼鉄で全身を守る歴戦の鎧' },
        a_mage_robe:   { id: 'a_mage_robe',   name: '星詠みのローブ',   cat: 'armor', price: 360,  def: 22, matk: 12, magicCut: 0.15, trait: '上級魔導衣（高魔力＆特殊15%軽減）', desc: '魔力を高める紫紺の高級ローブ' },
        a_ancient_rock:{ id: 'a_ancient_rock',name: '苔むした古代石殻', cat: 'armor', price: 0,    def: 34, magicCut: 0.10, trait: '超堅牢外殻（高守備＆特殊10%軽減）', desc: '300年の風雪に耐えたゴロスケの頑強な外殻' },
        a_fur_mantle:  { id: 'a_fur_mantle',  name: '吹雪のマント',     cat: 'armor', price: 490,  def: 35, spd: 4, magicCut: 0.16, trait: '耐寒マント（特殊ダメ16%軽減＆速UP）', desc: '雪山の極寒と吹雪を跳ね返す上質な毛皮マント' },
        a_star_plate:  { id: 'a_star_plate',  name: 'アストラルメイル', cat: 'armor', price: 720,  def: 45, magicCut: 0.18, regenHp: 5, trait: '古代星鎧（特殊18%軽減＆毎T HP+5）', desc: '古代の星銀で鍛えられた自己修復機能付き鎧' },
        a_astral_robe: { id: 'a_astral_robe', name: '星天の法衣',       cat: 'armor', price: 680,  def: 36, matk: 18, magicCut: 0.22, trait: '極上魔導衣（高魔力＆特殊22%軽減）', desc: '星屑の糸で織られた大魔導士のための法衣' },
        a_magma_mail:  { id: 'a_magma_mail',  name: '炎獄の黒曜メイル', cat: 'armor', price: 880, def: 46, magicCut: 0.20, poisonResist: 0.50, trait: '黒曜重鎧（特殊20%軽減＆毒50%耐性）', desc: '灼熱の溶岩にも耐えるバルカン秘伝の黒曜装甲鎧' },
        a_emperor_plate: { id: 'a_emperor_plate', name: 'アルカディア皇帝鎧',   cat: 'armor', price: 0, def: 130, matk: 36, magicCut: 0.40, poisonResist: 1.0, regenHp: 36, trait: '王都秘蔵の究極鎧（守+130・魔+36・特殊40%軽減・毒無効＆毎T HP+36）', desc: '初代アルカディア王が地下宝庫へ遺した白銀と黄金の皇帝鎧' },
        a_omega_cloak:   { id: 'a_omega_cloak',   name: '永遠の境界神衣',       cat: 'armor', price: 0, def: 124, matk: 44, magicCut: 0.42, poisonResist: 1.0, regenHp: 40, trait: '真・最終神衣（守+124・魔+44・特殊42%軽減・毒無効＆毎T HP+40）', desc: 'あらゆる次元の闇と災厄を退ける究極の境界神衣' },
        a_vulcan_aegis:  { id: 'a_vulcan_aegis',  name: 'ヴルカヌスの不滅神鎧', cat: 'armor', price: 0, def: 102, matk: 32, magicCut: 0.38, poisonResist: 1.0, regenHp: 30, trait: '鍛冶神の頂点鎧（守+102・魔+32・特殊38%軽減・毒無効＆毎T HP+30）', desc: '原初の神炉で鍛え上げられた不滅の黒曜神鎧' },
        a_chrono_mantle: { id: 'a_chrono_mantle', name: '星暦の万象鎧',       cat: 'armor', price: 0, def: 86, matk: 26, magicCut: 0.34, poisonResist: 1.0, regenHp: 24, trait: '星暦の究極鎧（守+86・魔+26・特殊34%軽減・毒無効＆毎T HP+24）', desc: '銀河の星屑を織り上げた虚空神殿の最高峰装甲マント' },
        a_aurora_robe: { id: 'a_aurora_robe', name: '蒼鏡のオーロラ聖鎧',   cat: 'armor', price: 0, def: 72, matk: 22, magicCut: 0.30, regenHp: 18, trait: '蒼鏡の究極鎧（守+72・魔+22・特殊30%軽減＆毎T HP+18）', desc: 'あらゆる冷気と呪文を跳ね返すオーロラ結晶の究極聖鎧' },
        a_radiant:     { id: 'a_radiant',     name: '光輝の鎧',         cat: 'armor', price: 0,    def: 54, magicCut: 0.25, regenHp: 10, trait: '伝説の聖鎧（特殊25%軽減＆毎T HP+10）', desc: '魔王城に封じられていた伝説の勇者の鎧' },

        s_leather:     { id: 's_leather',     name: 'かわのたて',       cat: 'shield', price: 80,  def: 7,  trait: '基本盾（序盤の守備底上げ）', desc: '王都の井戸の底にも眠っている丈夫な革の盾' },
        s_iron:        { id: 's_iron',        name: 'てつのたて',       cat: 'shield', price: 210, def: 14, trait: '重盾（物理攻撃をしっかり防ぐ）', desc: 'モンスターの爪や牙をしっかり弾く鉄の盾' },
        s_magic:       { id: 's_magic',       name: 'まほうのたて',     cat: 'shield', price: 480, def: 22, magicCut: 0.20, trait: '耐魔法盾（全体・特殊ダメ20%軽減）', desc: '呪文やブレスのダメージも和らげる魔導の盾' },
        s_divine_mirror: { id: 's_divine_mirror', name: '星光の神鏡盾',         cat: 'shield', price: 0, def: 62, magicCut: 0.34, trait: '本作最強の盾（守+62・特殊34%軽減）', desc: '地下宝庫に眠っていた星光を映す究極の大盾' },
        s_mirror_aegis:{ id: 's_mirror_aegis',name: '蒼鏡のイージス盾',     cat: 'shield', price: 0, def: 44, magicCut: 0.28, trait: '蒼鏡の究極盾（守+44・特殊28%軽減）', desc: '零度の蒼鏡宮の秘宝。魔力を映し返す白銀結晶の大盾' },
        s_star_shield: { id: 's_star_shield', name: '星銀の大盾',       cat: 'shield', price: 690, def: 30, magicCut: 0.24, trait: '古代聖盾（高守備＆特殊ダメ24%軽減）', desc: '古代遺跡で発掘された星銀の輝きを放つ大盾' },

        acc_charm:     { id: 'acc_charm',     name: 'セレスのお守り',   cat: 'acc', price: 0, def: 4, spd: 3, regenHp: 3, trait: '癒やしの刺繍（毎ターンHP+3回復）', desc: 'セレスが徹夜で縫ってくれた刺繍入りお守り♥' },
        acc_silver_ring:{ id: 'acc_silver_ring', name: '銀のまもり指輪', cat: 'acc', price: 0, def: 7, matk: 5, magicCut: 0.10, trait: '魔導防御（魔力UP＆特殊ダメ10%軽減）', desc: '隠し階段の奥で見つけた美しい銀の指輪' },
        acc_courage:   { id: 'acc_courage',   name: '勇気のリング',     cat: 'acc', price: 0, atk: 8, def: 6, critBonus: 0.05, trait: '前衛特化（攻守UP＆会心率+5%）', desc: '小さなメダルのご褒美！装備すると勇気が湧く' },
        acc_mist_ring: { id: 'acc_mist_ring', name: '霧除けのリング',   cat: 'acc', price: 0, def: 6, matk: 7, poisonResist: 0.50, trait: '耐毒＆魔力（毒耐性50%＆魔力UP）', desc: '水没神殿に眠っていた蒼い宝石の指輪' },
        acc_oasis_am:  { id: 'acc_oasis_am',  name: 'オアシスの護符',   cat: 'acc', price: 0, atk: 5, def: 9, spd: 5, poisonResist: 1.0, trait: '万能秘宝（全能力強化＆毒完全無効）', desc: '砂漠の秘宝！心身ともに軽くなる護符' },
        acc_frost_bro: { id: 'acc_frost_bro', name: '雪結晶のブローチ', cat: 'acc', price: 0, def: 10, matk: 12, magicCut: 0.14, trait: '氷晶魔力（魔力大幅UP＆特殊14%軽減）', desc: '凍てつく古城の隠し部屋に眠っていた氷晶飾り' },
        acc_king_crest:  { id: 'acc_king_crest',  name: 'アルカディア王家の紋章', cat: 'acc', price: 0, atk: 38, matk: 38, def: 38, spd: 28, magicCut: 0.32, regenHp: 30, trait: '王家至宝（全能力+38・速+28・特殊32%軽減＆毎T HP+30）', desc: '王都地下宝庫に封じられていた歴代国王の証' },
        acc_ouroboros:   { id: 'acc_ouroboros',   name: 'ウロボロスの無限輪',   cat: 'acc', price: 0, atk: 44, matk: 44, def: 44, spd: 32, magicCut: 0.36, regenHp: 35, trait: '終焉神獣の秘宝（全能力+44・速+32・特殊36%軽減＆毎T HP+35）', desc: '永遠の輪廻を司る終焉の境界聖域の最高峰秘宝リング' },
        acc_forge_core:  { id: 'acc_forge_core',  name: '創炎神の炉心リング', cat: 'acc', price: 0, atk: 34, matk: 34, def: 34, spd: 24, magicCut: 0.32, regenHp: 26, trait: '阿修羅鍛冶神の証（全能力+34・速+24・特殊32%軽減＆毎T HP+26）', desc: '原初の神炉の鼓動を宿す、アルカディア最高峰の炉心リング' },
        acc_chrono_ring: { id: 'acc_chrono_ring', name: '永遠の星暦リング',   cat: 'acc', price: 0, atk: 26, matk: 26, def: 26, spd: 18, magicCut: 0.28, regenHp: 20, trait: '虚空星神の証（全能力+26・速+18・特殊28%軽減＆毎T HP+20）', desc: '黄道十二宮の祝福を宿す、アルカディア究極の秘宝リング' },
        acc_seraph_wing:{ id: 'acc_seraph_wing', name: '熾天使の六翼ブローチ', cat: 'acc', price: 0, atk: 20, matk: 20, def: 20, spd: 14, magicCut: 0.24, regenHp: 16, trait: '蒼鏡戦神の証（全能力+20・速+14・特殊24%軽減＆毎T HP+16）', desc: '覚醒戦神セラフィナ＝アルテマを打ち破った最強の勇者の証' },
        acc_anubis_crown: { id: 'acc_anubis_crown', name: '冥砂神の王冠', cat: 'acc', price: 0, atk: 16, matk: 16, def: 16, spd: 8, magicCut: 0.20, regenHp: 14, trait: '裏最強の秘宝（全能力+16・特殊20%軽減＆毎T HP+14）', desc: '滅砂の禁忌迷宮の最奥に眠っていた太陽神王の黄金冠' },
        acc_boundary:  { id: 'acc_boundary',  name: '境界の星紋リング', cat: 'acc', price: 0, atk: 12, matk: 14, def: 10, magicCut: 0.16, regenHp: 8, trait: '最終秘宝（全能力極大＆特殊16%軽減＆毎T HP+8）', desc: '魔王城の奥に封じられていた境界の力を制御する究極の指輪' },
        acc_ignis_ring:{ id: 'acc_ignis_ring',name: '炎帝の紅玉リング', cat: 'acc', price: 0, atk: 10, matk: 10, def: 6, magicCut: 0.12, trait: '灼熱の秘宝（攻魔+10・特殊12%軽減）', desc: '灼熱の熔岩洞に眠っていた炎帝の魔力を宿す紅玉の指輪' },
        acc_star_core: { id: 'acc_star_core', name: '星屑のコア腕輪',   cat: 'acc', price: 0, atk: 10, def: 10, spd: 6, regenHp: 6, trait: '星屑共鳴（全能力UP＆毎T HP+6）', desc: '古代ゴーレムと共鳴する星屑の腕輪' }
    };

    const EATERY_MENUS = {
        arcadia: [
            { id: 'meal_skewer', name: '炭火焼き鳥＆麦ジュース', price: 15, hpPct: 0.65, mpPct: 0.35, buff: null,
              msg: '香ばしい肉汁が口いっぱいに広がった！ セレス「ふふっ、ブレイバー、ほっぺにタレがついてるわよ♪」' },
            { id: 'meal_curry',  name: '女将の気まぐれ激辛カレー', price: 28, hpPct: 1.0, mpPct: 0.5, buff: { stat: 'spd', battles: 3 },
              msg: '「うわあああ辛っ!! でも美味い!!」 ブレイバーが火を吹きそうな勢いで完食！ 3戦の間すばやさUP！' },
            { id: 'meal_stew',   name: '王都名物・星屑シチュー', price: 42, hpPct: 1.0, mpPct: 1.0, buff: { stat: 'atk', battles: 3 },
              msg: 'とろとろの野菜と肉の旨みが染みわたる〜！ HP・MP全回復＆3戦の間こうげき力UP！' }
        ],
        porto: [
            { id: 'meal_bouilla', name: '漁師の濃厚ブイヤベース', price: 24, hpPct: 0.75, mpPct: 0.45, buff: null,
              msg: '魚介の出汁が染みわたる〜！ ガルド「うめぇ！これぞ海の男のメシだな！」' },
            { id: 'meal_paella',  name: '港名物・イカスミ黄金パエリア', price: 40, hpPct: 1.0, mpPct: 0.75, buff: { stat: 'spd', battles: 3 },
              msg: 'お歯黒になりながら完食！ セレス「ふふっ、ブレイバー、口が真っ黒よ♪」 3戦の間すばやさUP！' },
            { id: 'meal_gald_ale',name: 'ガルド推薦・豪快ステーキ＆麦汁', price: 58, hpPct: 1.0, mpPct: 1.0, buff: { stat: 'atk', battles: 4 },
              msg: 'ジューシーな分厚いステーキを平らげた！ HP・MP全回復＆4戦の間こうげき力UP！' }
        ],
        sahara: [
            { id: 'meal_chai',    name: 'オアシスのスパイスチャイ＆パン', price: 30, hpPct: 0.70, mpPct: 0.80, buff: null,
              msg: '香り高いスパイスで頭がスッキリ！ ピピン「へへっ、砂漠で飲むチャイは格別だろ？」' },
            { id: 'meal_kebab',   name: '熱砂の特盛シシカバブ', price: 50, hpPct: 1.0, mpPct: 0.60, buff: { stat: 'atk', battles: 4 },
              msg: 'スパイシーな肉汁が爆発！ 全員のHP全回復＆4戦の間こうげき力UP！' },
            { id: 'meal_couscous',name: '砂の薔薇・王宮クスクス御膳', price: 68, hpPct: 1.0, mpPct: 1.0, buff: { stat: 'spd', battles: 4 },
              msg: '豪華な砂漠のごちそうに全員大満足！ HP・MP全回復＆4戦の間すばやさUP！' }
        ],
        frost: [
            { id: 'meal_gratin',  name: 'とろ〜り雪見クリームグラタン', price: 40, hpPct: 0.80, mpPct: 0.80, buff: null,
              msg: 'アツアツのチーズが体の芯まで温めてくれる〜！ ミラ「ふふっ、寒い日はこれに限るわね」' },
            { id: 'meal_crabpot', name: 'フロスト名物・豪華カニすき鍋', price: 72, hpPct: 1.0, mpPct: 0.85, buff: { stat: 'atk', battles: 4 },
              msg: 'ぷりぷりの雪蟹をみんなで囲んだ！ 全員HP全回復＆4戦の間こうげき力UP！' },
            { id: 'meal_ginger',  name: '秘伝の星雪ジンジャーポトフ', price: 88, hpPct: 1.0, mpPct: 1.0, buff: { stat: 'spd', battles: 5 },
              msg: 'ぽかぽかの生姜スープが染みわたる！ HP・MP全回復＆5戦の間すばやさUP！' }
        ],
        ruins: [
            { id: 'meal_ration',  name: '調査隊特製・星見の香草シチュー', price: 52, hpPct: 0.85, mpPct: 0.85, buff: null,
              msg: '野営の大鍋シチュー！ ゴロスケ「オイシイ匂イガスルゴロ！ ワシハ石ダカラ見テルダケデ満足ゴロ！」' },
            { id: 'meal_grill',   name: '古代遺跡の豪快ワイルドステーキ', price: 84, hpPct: 1.0, mpPct: 0.90, buff: { stat: 'atk', battles: 5 },
              msg: '炭火焼きの豪快な肉料理で闘志満タン！ HP全回復＆5戦の間こうげき力UP！' },
            { id: 'meal_elixir',  name: '星屑の泉水フルーツフルコース', price: 105, hpPct: 1.0, mpPct: 1.0, buff: { stat: 'spd', battles: 5 },
              msg: '古代の湧き水と果実の豪華料理！ 全員HP・MP全回復＆5戦の間すばやさUP！' }
        ]
,
        vulcan: [
            { id: 'meal_vulcan_rib',   name: '溶岩焼きドラゴンスペアリブ', price: 78,  hpPct: 0.85, mpPct: 0.55, buff: null,
              msg: 'ジュワッと溢れる肉汁!! ガルド「こいつはたまらねぇ!! 力がみなぎってくるぜ!!」' },
            { id: 'meal_vulcan_ramen', name: '鍛冶師の灼熱マグマ担々麺', price: 95,  hpPct: 1.0,  mpPct: 1.0,  buff: { stat: 'matk', battles: 4 },
              msg: 'ミラ「ふぅ……辛さの奥に深いコクがあるわね！ 魔力が沸き立つ感じよ！」 HP・MP全快＆4戦の間まりょくUP！' },
            { id: 'meal_vulcan_feast', name: 'バルカン秘伝・星鉄鍋＆黒麦酒', price: 130, hpPct: 1.0, mpPct: 1.0, buff: { stat: 'atk', battles: 5 },
              msg: '6人全員で大鍋を囲んで大盛り上がり!! ゴロスケ「ホカホカデ最高ゴロ!!」 HP・MP全快＆5戦の間こうげき力UP！' }
        ]
    };

    const MEDAL_REWARDS = [
        { count: 2, itemId: 'power_seed',    name: 'ちからのたね',   desc: '攻撃力が永久+3！' },
        { count: 4, itemId: 'acc_courage',   name: '勇気のリング',   desc: '攻撃+8・守備+6のレア装飾品！' },
        { count: 6, itemId: 'w_steel_sword', name: 'はがねのつるぎ', desc: '先取り最強クラスの鋼の長剣！' },
        { count: 8, itemId: 'a_steel_mail',  name: 'はがねのよろい', desc: '守備+31の重厚な鋼の鎧！' },
        { count: 10,itemId: 'acc_oasis_am',  name: 'オアシスの護符',   desc: '攻+5・守+9・速+5＆毒完全無効！' },
        { count: 12,itemId: 'w_astral_rod',  name: '星詠みの大杖',     desc: '魔力+40＆回復呪文+30%の最高峰魔杖！' },
        { count: 14,itemId: 'acc_star_core', name: '星屑のコア腕輪',   desc: '全能力UP＆毎ターンHP+6の秘宝腕輪！' }
    ];

    const ELEM_LABELS = {
        fire: '🔥炎', ice: '❄️氷', thunder: '⚡雷', light: '✨光', dark: '🌑闇', heal: '💚回復', buff: '🛡補助', debuff: '📉弱体', none: '⚔物理'
    };

    const MONSTERS = {
        slime:      { id: 'slime',      name: 'スライム',         sp: 'slime',      hp: 26,  atk: 12, def: 6,  spd: 8,  exp: 8,   gold: 10,  weak: ['thunder', 'fire'], drop: 'herb',     steal: 'herb',       moves: ['atk', 'bounce'] },
        rabbit:     { id: 'rabbit',     name: '一角ウサギ',       sp: 'rabbit',     hp: 32,  atk: 14, def: 7,  spd: 14, exp: 10,  gold: 12,  weak: ['ice', 'fire'],     drop: 'herb',     steal: 'herb',       moves: ['atk', 'horn'] },
        mushroom:   { id: 'mushroom',   name: 'キノコ坊主',       sp: 'mushroom',   hp: 42,  atk: 16, def: 8,  spd: 10, exp: 14,  gold: 15,  weak: ['ice', 'fire'],     drop: 'antidote', steal: 'antidote',   moves: ['atk', 'poison_spore'] },
        bee:        { id: 'bee',        name: 'キラービー',       sp: 'bee',        hp: 45,  atk: 19, def: 9,  spd: 17, exp: 17,  gold: 18,  weak: ['ice'],             drop: 'antidote', steal: 'herb',       moves: ['atk', 'poison_sting'] },
        goblin:     { id: 'goblin',     name: 'ゴブリン',         sp: 'goblin',     hp: 58,  atk: 23, def: 11, spd: 12, exp: 22,  gold: 24,  weak: ['light'],           drop: 'herb',     steal: 'herb',       moves: ['atk', 'club_smash'] },
        skeleton:   { id: 'skeleton',   name: 'がいこつ戦士',     sp: 'skeleton',   hp: 76,  atk: 27, def: 15, spd: 12, exp: 30,  gold: 32,  weak: ['light', 'fire'],   drop: 'hi_herb',  steal: 'herb',       moves: ['atk', 'bone_slash', 'iron_guard'] },
        crab:       { id: 'crab',       name: 'ヤドカリガニ',     sp: 'crab',       hp: 88,  atk: 30, def: 23, spd: 9,  exp: 34,  gold: 38,  weak: ['thunder'],         drop: 'herb',     steal: 'hi_herb',    moves: ['atk', 'bubble', 'iron_guard'] },
        eye:        { id: 'eye',        name: '目玉コウモリ',     sp: 'eye',        hp: 72,  atk: 28, def: 14, spd: 19, exp: 32,  gold: 34,  weak: ['thunder', 'light'], drop: 'magic_water', steal: 'magic_water', moves: ['atk', 'gaze'] },
        mimic:      { id: 'mimic',      name: 'ミミック',         sp: 'mimic',      hp: 135, atk: 38, def: 20, spd: 16, exp: 75,  gold: 110, weak: ['light', 'thunder'], drop: 'hi_herb', steal: 'magic_water', moves: ['atk', 'crunch', 'charge_warn'] },
        metalslime: { id: 'metalslime', name: 'メタルスライム',   sp: 'metalslime', hp: 5,   atk: 20, def: 999, spd: 42, exp: 340, gold: 45, weak: [], isMetal: true, drop: 'magic_water', steal: 'magic_water', moves: ['atk', 'flee'] },
        scorpion:   { id: 'scorpion',   name: 'デザートサソリ',   sp: 'scorpion',   hp: 118, atk: 40, def: 20, spd: 17, exp: 48,  gold: 52,  weak: ['ice'],             drop: 'antidote', steal: 'hi_herb',    moves: ['atk', 'poison_sting'] },
        cactus:     { id: 'cactus',     name: 'トゲサボテン',     sp: 'cactus',     hp: 128, atk: 42, def: 23, spd: 13, exp: 54,  gold: 56,  weak: ['fire'],            drop: 'hi_herb',  steal: 'hi_herb',    moves: ['atk', 'needle_rain'] },
        mummy:      { id: 'mummy',      name: 'ミイラ戦士',       sp: 'mummy',      hp: 146, atk: 46, def: 22, spd: 12, exp: 62,  gold: 68,  weak: ['fire', 'light'],   drop: 'hi_herb',  steal: 'magic_water', moves: ['atk', 'curse', 'crunch'] },
        icewolf:    { id: 'icewolf',    name: 'アイスウルフ',     sp: 'icewolf',    hp: 175, atk: 54, def: 26, spd: 22, exp: 80,  gold: 84,  weak: ['fire'],            drop: 'hi_herb',  steal: 'hi_herb',    moves: ['atk', 'frost_breath'] },
        yeti:       { id: 'yeti',       name: 'スノーイエティ',   sp: 'yeti',       hp: 225, atk: 60, def: 30, spd: 14, exp: 98,  gold: 102, weak: ['fire'],            drop: 'hi_herb',  steal: 'hi_herb',    moves: ['atk', 'frost_breath', 'club_smash', 'charge_warn'] },
        gargoyle:   { id: 'gargoyle',   name: '石像ガーゴイル',   sp: 'gargoyle',   hp: 255, atk: 66, def: 38, spd: 16, exp: 118, gold: 118, weak: ['thunder'],         drop: 'magic_water', steal: 'magic_water', moves: ['atk', 'gaze', 'club_smash', 'iron_guard'] },
        imp:        { id: 'imp',        name: '悪魔インプ',       sp: 'imp',        hp: 215, atk: 64, def: 28, spd: 24, exp: 112, gold: 124, weak: ['light'],           drop: 'magic_water', steal: 'magic_water', moves: ['atk', 'dark_bolt', 'curse'] },
        flame:      { id: 'flame',      name: 'フレイムスピリット', sp: 'flame',    hp: 270, atk: 74, def: 30, spd: 22, exp: 145, gold: 138, weak: ['ice'],             drop: 'magic_water', steal: 'hi_herb', moves: ['atk', 'fire_breath'] },
        magmagolem: { id: 'magmagolem', name: 'マグマゴーレム',   sp: 'magmagolem', hp: 340, atk: 84, def: 42, spd: 11, exp: 175, gold: 168, weak: ['ice'],             drop: 'hi_herb',  steal: 'hi_herb',    moves: ['atk', 'fire_breath', 'club_smash', 'charge_warn'] },
        wyvern:     { id: 'wyvern',     name: 'アビスワイバーン', sp: 'wyvern',     hp: 380, atk: 90, def: 40, spd: 23, exp: 215, gold: 210, weak: ['thunder', 'light'], drop: 'ygg_leaf', steal: 'hi_herb', moves: ['atk', 'fire_breath', 'dark_bolt'] },
        // ★禁断の魔獣の森（危険度MAX）＆高原レアモンスター
        abyss_wolf:    { id: 'abyss_wolf',    name: '漆黒の魔狼フェンリル', sp: 'icewolf',    hp: 285, atk: 78, def: 34, spd: 25, exp: 195, gold: 180, weak: ['fire', 'light'],    drop: 'hi_herb',    steal: 'magic_water', moves: ['atk', 'crunch', 'frost_breath'] },
        elder_golem:   { id: 'elder_golem',   name: '暴走タイタンゴーレム', sp: 'magmagolem', hp: 390, atk: 92, def: 46, spd: 12, exp: 260, gold: 230, weak: ['ice', 'thunder'],   drop: 'ygg_leaf',   steal: 'life_nut',    moves: ['atk', 'club_smash', 'charge_warn', 'iron_guard'] },
        forest_wyvern: { id: 'forest_wyvern', name: '深淵の古竜ワイバーン', sp: 'wyvern',     hp: 440, atk: 98, def: 44, spd: 24, exp: 310, gold: 280, weak: ['ice', 'light'],     drop: 'ygg_leaf',   steal: 'power_seed',  moves: ['atk', 'fire_breath', 'crunch'] },
        king_metal:    { id: 'king_metal',    name: 'はぐれメタルキング',   sp: 'metalslime', hp: 8,   atk: 36, def: 999, spd: 36, exp: 980, gold: 120, weak: [], isMetal: true,   drop: 'ygg_leaf',   steal: 'life_nut',    moves: ['flee', 'atk', 'flee'] },
        boss_forest_lord: {
            id: 'boss_forest_lord', name: '古森の呪樹王 ヴェルダロス', sp: 'verdallos', isBoss: true,
            hp: 3800, atk: 108, def: 48, spd: 24, exp: 2200, gold: 2800, weak: ['fire'],
            moves: ['atk', 'spore_storm', 'root_lash', 'drain_roots', 'charge_warn'],
            intro: '「ギギギ……古森の静寂を破る愚かな侵入者め……我が呪いの胞子と巨根の餌食となるがよい!!」'
        },
        // ★滅砂の禁忌迷宮（Lv.30〜スタート適正・超やり込みモンスター6種＋プラチナキング＋裏ボス!!）
        sand_reaper:   { id: 'sand_reaper',   name: '冥砂の死神',       sp: 'sand_reaper',   hp: 760,  atk: 126, def: 52, spd: 30, exp: 480,  gold: 390, weak: ['light', 'fire'],    drop: 'magic_water', steal: 'ygg_leaf',   moves: ['atk', 'reaper_scythe', 'curse', 'abyss_wave'] },
        gold_scorpion: { id: 'gold_scorpion', name: '黄金の巨蠍',       sp: 'gold_scorpion', hp: 840,  atk: 132, def: 62, spd: 28, exp: 520,  gold: 460, weak: ['ice'],              drop: 'hi_herb',     steal: 'power_seed', moves: ['atk', 'venom_pincer', 'needle_rain', 'iron_guard'] },
        mummy_lord:    { id: 'mummy_lord',    name: '呪いのミイラロード', sp: 'mummy_lord',    hp: 900,  atk: 130, def: 56, spd: 25, exp: 560,  gold: 490, weak: ['fire', 'light'],    drop: 'ygg_leaf',    steal: 'magic_water',moves: ['atk', 'curse', 'sand_storm', 'drain_roots'] },
        solar_golem:   { id: 'solar_golem',   name: '太陽の石像',       sp: 'solar_golem',   hp: 1150, atk: 140, def: 70, spd: 18, exp: 640,  gold: 540, weak: ['ice', 'dark'],      drop: 'life_nut',    steal: 'life_nut',   moves: ['atk', 'club_smash', 'solar_flare', 'charge_warn'] },
        sand_basilisk: { id: 'sand_basilisk', name: '砂毒のバジリスク', sp: 'sand_basilisk', hp: 980,  atk: 136, def: 58, spd: 27, exp: 600,  gold: 500, weak: ['ice', 'thunder'],   drop: 'antidote',    steal: 'power_seed', moves: ['atk', 'acid_breath', 'crunch', 'venom_pincer'] },
        desert_knight: { id: 'desert_knight', name: '砂塵の亡霊騎士',   sp: 'desert_knight', hp: 1060, atk: 142, def: 64, spd: 29, exp: 680,  gold: 590, weak: ['light', 'thunder'], drop: 'ygg_leaf',    steal: 'ygg_leaf',   moves: ['atk', 'scimitar_dance', 'dark_sword', 'iron_guard'] },
        platinum_king: { id: 'platinum_king', name: 'プラチナキング',   sp: 'metalslime',    hp: 10,   atk: 55,  def: 999,spd: 48, exp: 2800, gold: 320, weak: [], isMetal: true,    drop: 'life_nut',    steal: 'power_seed', moves: ['flee', 'atk', 'flee'] },
        boss_anubis_ra: {
            id: 'boss_anubis_ra', name: '冥砂の太陽神王 アヌビス・ラー', sp: 'anubis_ra', isBoss: true,
            hp: 11500, atk: 152, def: 68, spd: 32, exp: 9500, gold: 12000, weak: ['ice', 'dark'],
            moves: ['atk', 'solar_judgment', 'soul_scale', 'sand_apocalypse', 'freeze_wave', 'charge_warn'],
            intro: '「我は冥砂と太陽を統べる古の神王『アヌビス・ラー』……禁忌の迷宮の最奥まで辿り着きし勇者よ、その魂の重さを裁いてくれよう!!」'
        },
        // ★零度の蒼鏡宮（Lv.35〜スタート適正・Lv.50〜99育成対応：新雑魚6体＋ダイヤモンドキング＋2形態ボス!!）
        mirror_phantom:   { id: 'mirror_phantom',   name: 'ミラーファントム',       sp: 'mirror_phantom',   hp: 1180, atk: 156, def: 66, spd: 36, exp: 840,  gold: 720,  weak: ['fire', 'light'],   drop: 'magic_water', steal: 'ygg_leaf',   moves: ['atk', 'mirror_reflect', 'prism_ray', 'curse'] },
        crystal_valkyrie: { id: 'crystal_valkyrie', name: 'クリスタルワルキューレ', sp: 'crystal_valkyrie', hp: 1320, atk: 168, def: 72, spd: 40, exp: 960,  gold: 840,  weak: ['fire', 'thunder'], drop: 'ygg_leaf',    steal: 'power_seed', moves: ['atk', 'prism_lance', 'blade_storm_ice', 'iron_guard'] },
        absolute_owl:     { id: 'absolute_owl',     name: 'アブソリュート・オウル', sp: 'absolute_owl',     hp: 1120, atk: 152, def: 62, spd: 42, exp: 880,  gold: 760,  weak: ['fire', 'thunder'], drop: 'magic_water', steal: 'magic_water',moves: ['atk', 'blizzard_nova', 'mp_drain_chill', 'prism_ray'] },
        frost_serpent:    { id: 'frost_serpent',    name: 'フロストサーペント',     sp: 'frost_serpent',    hp: 1480, atk: 172, def: 70, spd: 32, exp: 1020, gold: 890,  weak: ['fire', 'thunder'], drop: 'hi_herb',     steal: 'life_nut',   moves: ['atk', 'absolute_zero', 'crunch', 'prism_lance'] },
        glacier_chimera:  { id: 'glacier_chimera',  name: 'グレイシア・キメラ',     sp: 'glacier_chimera',  hp: 1560, atk: 178, def: 74, spd: 35, exp: 1100, gold: 960,  weak: ['fire'],            drop: 'power_seed',  steal: 'power_seed', moves: ['atk', 'avalanche_roar', 'crunch', 'charge_warn'] },
        clockwork_frost:  { id: 'clockwork_frost',  name: 'クロックワーク・フロスト', sp: 'clockwork_frost', hp: 1780, atk: 184, def: 92, spd: 24, exp: 1280, gold: 1180, weak: ['thunder', 'fire'], drop: 'life_nut',    steal: 'ygg_leaf',   moves: ['atk', 'clock_crush', 'iron_guard', 'charge_warn'] },
        diamond_king:     { id: 'diamond_king',     name: 'ダイヤモンドキング',     sp: 'metalslime',       hp: 12,   atk: 75,  def: 999,spd: 58, exp: 4500, gold: 650,  weak: [], isMetal: true,   drop: 'life_nut',    steal: 'power_seed', moves: ['flee', 'atk', 'flee'] },
        boss_seraphina1: {
            id: 'boss_seraphina1', name: '零度の蒼鏡熾天使 セラフィナ・ゼロ', sp: 'seraphina1', isBoss: true,
            hp: 14500, atk: 174, def: 76, spd: 36, exp: 12000, gold: 15000, weak: ['fire', 'thunder'],
            moves: ['atk', 'mirror_reflect', 'absolute_zero', 'prism_lance', 'freeze_wave'],
            intro: '「我ハ300年前ニ創ラレシ最終抑止装置『セラフィナ・ゼロ』……再び闇ガ生マレル前ニ、コノ星ヲ永遠ノ零度デ凍ラセ守護セン!!」'
        },
        boss_seraphina2: {
            id: 'boss_seraphina2', name: '蒼鏡の戦神 セラフィナ＝アルテマ', sp: 'seraphina2', isBoss: true,
            hp: 22000, atk: 194, def: 84, spd: 40, exp: 20000, gold: 25000, weak: ['fire', 'dark'],
            moves: ['atk', 'mirror_reflect', 'aurora_judgment', 'blade_storm_ice', 'absolute_zero', 'freeze_wave', 'charge_warn'],
            intro: '「見事ナ光ダ、星屑ノ勇者ヨ……ナラバ蒼鏡ノ翼ヲ全開放シ、純粋ナル『戦神』トシテ貴様ラノ未来ヲ見極メテヤロウ!!」'
        },
        // ★虚空の星暦神殿（Lv.40〜スタート適正・Lv.55〜99育成対応：新雑魚6体＋スターダストキング＋2形態神ボス!!）
        astral_wisp:     { id: 'astral_wisp',     name: 'アストラル・ウィスプ', sp: 'astral_wisp',     hp: 1620, atk: 188, def: 78,  spd: 44, exp: 1350, gold: 1150, weak: ['light', 'fire'],   drop: 'magic_water', steal: 'ygg_leaf',   moves: ['atk', 'mp_drain_chill', 'curse', 'star_beam'] },
        chrono_sphinx:   { id: 'chrono_sphinx',   name: 'クロノ・スフィンクス', sp: 'chrono_sphinx',   hp: 1860, atk: 204, def: 86,  spd: 48, exp: 1520, gold: 1280, weak: ['ice', 'dark'],     drop: 'ygg_leaf',    steal: 'power_seed', moves: ['atk', 'chrono_claws', 'star_beam', 'time_rewind'] },
        void_walker:     { id: 'void_walker',     name: 'ヴォイド・ウォーカー', sp: 'void_walker',     hp: 2100, atk: 216, def: 92,  spd: 38, exp: 1680, gold: 1420, weak: ['light', 'thunder'],drop: 'power_seed',  steal: 'life_nut',   moves: ['atk', 'void_cleave', 'gravity_press', 'iron_guard'] },
        nebula_kraken:   { id: 'nebula_kraken',   name: 'ネビュラ・クラーケン', sp: 'nebula_kraken',   hp: 1920, atk: 198, def: 82,  spd: 40, exp: 1580, gold: 1340, weak: ['thunder', 'fire'], drop: 'magic_water', steal: 'ygg_leaf',   moves: ['atk', 'nebula_surge', 'mirror_reflect', 'tentacle_lash'] },
        orion_sentinel:  { id: 'orion_sentinel',  name: 'オリオン・センチネル', sp: 'orion_sentinel',  hp: 1780, atk: 212, def: 84,  spd: 50, exp: 1600, gold: 1360, weak: ['dark', 'fire'],    drop: 'hi_herb',     steal: 'power_seed', moves: ['atk', 'star_arrow_rain', 'prism_lance', 'charge_warn'] },
        eclipse_chimera: { id: 'eclipse_chimera', name: 'エクリプス・キメラ',   sp: 'eclipse_chimera', hp: 2280, atk: 220, def: 90,  spd: 42, exp: 1850, gold: 1580, weak: ['ice', 'light'],    drop: 'life_nut',    steal: 'life_nut',   moves: ['atk', 'eclipse_flare', 'abyss_wave', 'charge_warn'] },
        stardust_king:   { id: 'stardust_king',   name: 'スターダストキング',   sp: 'metalslime',      hp: 14,   atk: 95,  def: 999, spd: 68, exp: 7200, gold: 1100, weak: [], isMetal: true,   drop: 'life_nut',    steal: 'power_seed', moves: ['flee', 'atk', 'flee'] },
        boss_chrono1: {
            id: 'boss_chrono1', name: '星暦の審判機 クロノ・オメガ', sp: 'chrono_omega1', isBoss: true,
            hp: 19500, atk: 212, def: 92, spd: 42, exp: 18000, gold: 22000, weak: ['thunder', 'dark'],
            moves: ['atk', 'time_rewind', 'gravity_press', 'astral_cannon', 'freeze_wave'],
            intro: '「我ハ古代星暦文明ノ最終審判機『クロノ・オメガ』……歪ミシ境界ヲ初期化シ、星暦ヲ零へ巻キ戻ス!! 欠陥試作機ヨ、退ケ!!」'
        },
        boss_chrono2: {
            id: 'boss_chrono2', name: '虚空星神 クロノ＝エターナル', sp: 'chrono_omega2', isBoss: true,
            hp: 30000, atk: 236, def: 100, spd: 46, exp: 32000, gold: 40000, weak: ['light', 'dark'],
            moves: ['atk', 'hourglass_slash', 'void_dimension', 'gravity_press', 'time_rewind', 'freeze_wave', 'charge_warn'],
            intro: '「面白イ……『心』ト呼ブ不確定要素ガ、我ガ星暦ノ演算ヲ超エルト言ウノカ!! ナラバ創世ノ星神トシテ、貴様ラノ存在ソノモノヲ裁コウ!!」'
        },
        // ★紅蓮の鍛冶神殿（Lv.45〜スタート適正・Lv.60〜99育成対応：新雑魚6体＋オリハルコンキング＋2形態鍛冶神ボス!!）
        magma_salamander:{ id: 'magma_salamander',name: 'マグマ・サラマンダー',   sp: 'magma_salamander', hp: 2350, atk: 232, def: 96,  spd: 44, exp: 2100, gold: 1750, weak: ['ice'],            drop: 'hi_herb',     steal: 'power_seed', moves: ['atk', 'magma_quake', 'crunch', 'fire_breath'] },
        obsidian_spider: { id: 'obsidian_spider', name: 'オブシディアン・スパイダー', sp: 'obsidian_spider',  hp: 2180, atk: 226, def: 92,  spd: 52, exp: 1980, gold: 1680, weak: ['ice', 'thunder'], drop: 'antidote',    steal: 'ygg_leaf',   moves: ['atk', 'cinder_web', 'venom_pincer', 'curse'] },
        inferno_phoenix: { id: 'inferno_phoenix', name: 'インフェルノ・フェニックス', sp: 'inferno_phoenix',  hp: 2240, atk: 228, def: 88,  spd: 56, exp: 2250, gold: 1880, weak: ['ice', 'dark'],    drop: 'ygg_leaf',    steal: 'ygg_leaf',   moves: ['atk', 'fire_breath', 'phoenix_heal', 'blue_flare'] },
        hell_minotaur:   { id: 'hell_minotaur',   name: 'ヘル・ミノタウロス',     sp: 'hell_minotaur',    hp: 2850, atk: 254, def: 102, spd: 38, exp: 2550, gold: 2150, weak: ['ice', 'light'],   drop: 'power_seed',  steal: 'power_seed', moves: ['atk', 'anvil_smash', 'magma_quake', 'charge_warn'] },
        cinder_witch:    { id: 'cinder_witch',    name: 'シンダー・ウィッチ',     sp: 'cinder_witch',     hp: 2100, atk: 238, def: 86,  spd: 50, exp: 2350, gold: 1960, weak: ['ice', 'light'],   drop: 'magic_water', steal: 'life_nut',   moves: ['atk', 'blue_flare', 'mirror_reflect', 'mp_drain_chill'] },
        crimson_paladin: { id: 'crimson_paladin', name: 'クリムゾン・パラディン', sp: 'crimson_paladin',  hp: 2680, atk: 248, def: 112, spd: 46, exp: 2650, gold: 2250, weak: ['ice', 'thunder'], drop: 'life_nut',    steal: 'ygg_leaf',   moves: ['atk', 'flame_slash_double', 'forge_guard', 'hell_blade'] },
        orichalcum_king: { id: 'orichalcum_king', name: 'オリハルコンキング',     sp: 'metalslime',       hp: 16,   atk: 120, def: 999, spd: 76, exp: 11500,gold: 1800, weak: [], isMetal: true,   drop: 'life_nut',    steal: 'power_seed', moves: ['flee', 'atk', 'flee'] },
        boss_vulcanus1: {
            id: 'boss_vulcanus1', name: '紅蓮の鍛冶巨神 ヴルカヌス', sp: 'vulcanus1', isBoss: true,
            hp: 26000, atk: 248, def: 108, spd: 44, exp: 26000, gold: 32000, weak: ['ice', 'thunder'],
            moves: ['atk', 'anvil_smash', 'forge_guard', 'magma_quake', 'freeze_wave'],
            intro: '「ガァァァッ!! 我は星鉄の源流を司る鍛冶巨神『ヴルカヌス』!! 親父ゴウも亡き騎士カインも挑んだこの神炉――貴様らの魂が真に星鉄を継ぐ器か、我が剛槌で叩き試してくれるわ!!」'
        },
        boss_vulcanus2: {
            id: 'boss_vulcanus2', name: '紅蓮の阿修羅鍛冶神 ヴルカヌス＝アシュラ', sp: 'vulcanus2', isBoss: true,
            hp: 40000, atk: 274, def: 116, spd: 50, exp: 48000, gold: 60000, weak: ['ice', 'light'],
            moves: ['atk', 'asura_four_strike', 'smokestack_burst', 'forge_guard', 'forge_purify', 'magma_quake', 'charge_warn'],
            intro: '「ガハハハハ!! 見事だ、我が黒曜鎧を砕いたか!! ならば双煙突を全開にし、四腕の『阿修羅鍛冶神』として貴様らの魂を極限まで鍛え上げてやろうぞォォォ!!」'
        },
        // ★終焉の境界聖域（Lv.50〜スタート適正・Lv.200育成対応：新雑魚6体＋アビスメタルキング＋2形態最終真裏ボス!!）
        abyss_eye:       { id: 'abyss_eye',       name: 'アビス・アイ',           sp: 'abyss_eye',       hp: 2950, atk: 272, def: 112, spd: 56, exp: 3100,  gold: 2600, weak: ['light'],            drop: 'magic_water', steal: 'ygg_leaf',   moves: ['atk', 'abyss_gaze_ray', 'mp_drain_chill', 'curse'] },
        nightmare_horse: { id: 'nightmare_horse', name: 'ナイトメア・ホース',     sp: 'nightmare_horse', hp: 3280, atk: 286, def: 116, spd: 64, exp: 3350,  gold: 2800, weak: ['light', 'ice'],     drop: 'hi_herb',     steal: 'power_seed', moves: ['atk', 'nightmare_trample', 'abyss_wave', 'dark_bolt'] },
        shadow_reaper:   { id: 'shadow_reaper',   name: 'シャドウ・リーパー',     sp: 'shadow_reaper',   hp: 3120, atk: 296, def: 114, spd: 60, exp: 3500,  gold: 2950, weak: ['light', 'fire'],    drop: 'ygg_leaf',    steal: 'power_seed', moves: ['atk', 'twin_scythe_abyss', 'reaper_scythe', 'curse'] },
        chaos_hydra:     { id: 'chaos_hydra',     name: 'カオス・ヒドラ',         sp: 'chaos_hydra',     hp: 3850, atk: 302, def: 122, spd: 50, exp: 3850,  gold: 3250, weak: ['ice', 'light'],     drop: 'power_seed',  steal: 'life_nut',   moves: ['atk', 'hydra_tri_bite', 'chaos_thunder', 'charge_warn'] },
        dimension_mimic: { id: 'dimension_mimic', name: 'ディメンション・ミミック', sp: 'dimension_mimic', hp: 3450, atk: 292, def: 128, spd: 54, exp: 3700,  gold: 6800, weak: ['light', 'thunder'], drop: 'ygg_leaf',    steal: 'life_nut',   moves: ['atk', 'dimension_grab', 'mirror_reflect', 'crunch'] },
        eclipse_dragon:  { id: 'eclipse_dragon',  name: 'エクリプス・ドラゴン',   sp: 'eclipse_dragon',  hp: 4250, atk: 312, def: 126, spd: 52, exp: 4200,  gold: 3600, weak: ['light'],            drop: 'life_nut',    steal: 'power_seed', moves: ['atk', 'blackhole_vortex', 'dragon_breath', 'charge_warn'] },
        abyss_metal_king:{ id: 'abyss_metal_king',name: 'アビスメタルキング',     sp: 'metalslime',      hp: 18,   atk: 150, def: 999, spd: 86, exp: 18000, gold: 3000, weak: [], isMetal: true,    drop: 'life_nut',    steal: 'power_seed', moves: ['flee', 'atk', 'flee'] },
        boss_abyss1: {
            id: 'boss_abyss1', name: '境界の深淵帝 アビス・ノヴァ', sp: 'abyss_nova', isBoss: true,
            hp: 34000, atk: 296, def: 126, spd: 54, exp: 42000, gold: 50000, weak: ['light'],
            moves: ['atk', 'dimension_grab', 'blackhole_vortex', 'abyss_veil', 'freeze_wave'],
            intro: '「……星光ノ巫女ト、星屑ノ勇者ヨ。我ハ境界ノ裂ケ目ソノモノヨリ生マレシ深淵帝『アビス・ノヴァ』……コノ世界モ向コウ側ノ世界モ、スベテ無へ還シ境界ヲ閉ジン!!」'
        },
        boss_abyss2: {
            id: 'boss_abyss2', name: '終焉の境界神獣 ウロボロス＝オメガ', sp: 'ouroboros_omega', isBoss: true,
            hp: 55000, atk: 326, def: 136, spd: 60, exp: 80000, gold: 100000, weak: ['light', 'ice'],
            moves: ['atk', 'trinity_fang', 'reality_break', 'ouroboros_cycle', 'blackhole_vortex', 'freeze_wave', 'charge_warn'],
            intro: '「グォォォォォッ!! 紅蓮・虚無・星光――三ツノ終焉ヲ統ベル永遠ノ輪廻『ウロボロス＝オメガ』ノ前ニ、貴様ラノ絆ト希望ヲ喰ライ尽クシテクレヨウ!!」'
        },
        // ★最終章・噴水地下宝庫（真・最終ボス：増殖キノコばぁ3体 ➔ 腐蝕の始祖菌母 マザー・キノコ婆!!）
        kinokobaa_clone: {
            id: 'kinokobaa_clone', name: '増殖キノコばぁ', sp: 'kinokobaa_clone', isBoss: false,
            hp: 13500, atk: 288, def: 118, spd: 58, exp: 12000, gold: 10000, weak: ['fire', 'light'],
            drop: 'elixir_drop', steal: 'power_seed',
            moves: ['atk', 'kinoko_complaint', 'spore_cloud', 'kinoko_slap']
        },
        boss_mother_kinoko: {
            id: 'boss_mother_kinoko', name: '腐蝕の始祖菌母 マザー・キノコ婆', sp: 'mother_kinoko', isBoss: true,
            hp: 75000, atk: 348, def: 142, spd: 60, exp: 120000, gold: 200000, weak: ['fire', 'light'],
            moves: ['atk', 'spore_pandemic', 'mycelium_crush', 'rotten_regen', 'complaint_quake', 'freeze_wave', 'charge_warn'],
            intro: '「グォォォ……『それ私がしなあかんの？💢』……300年モ地下デ干カラビテタワシヲ起コシタ報イ、腐蝕ノ胞子ト四本腕デタップリ味ワワセテヤルワァァァ!!」'
        },

        // ボスモンスター（HP50%以下で本気モード発動！弱点・バフ・防御が活きる手応え設計！）
        boss_guardian: {
            id: 'boss_guardian', name: '鉄甲ガーディアン', sp: 'guardian', isBoss: true,
            hp: 320, atk: 33, def: 18, spd: 11, exp: 165, gold: 250, weak: ['thunder'],
            moves: ['atk', 'mace_slam', 'charge_warn', 'iron_guard'],
            intro: '「我は試練の番人『鉄甲ガーディアン』！ 【太陽の聖印】を望むなら、その覚悟を剣で示せ！」'
        },
        boss_krakes: {
            id: 'boss_krakes', name: '魔海将クラーケス', sp: 'krakes', isBoss: true,
            hp: 690, atk: 48, def: 24, spd: 16, exp: 360, gold: 520, weak: ['thunder'],
            moves: ['atk', 'tidal_wave', 'tentacle_lash', 'charge_warn'],
            intro: '「グォォォ…港町の人間どもめ、我が深海の霧に呑まれるがいい！」'
        },
        boss_zahak: {
            id: 'boss_zahak', name: '砂嵐の魔人ザハーク', sp: 'zahak', isBoss: true,
            hp: 980, atk: 60, def: 28, spd: 19, exp: 540, gold: 760, weak: ['ice'],
            moves: ['atk', 'sand_storm', 'scimitar_dance', 'charge_warn'],
            intro: '「ハハハハ!! 孤児院も宝もすべて俺の砂嵐で吹き飛ばしてくれるわ!!」'
        },
        boss_freesia: {
            id: 'boss_freesia', name: '氷雪の魔女フリージア', sp: 'freesia', isBoss: true,
            hp: 1360, atk: 69, def: 33, spd: 21, exp: 760, gold: 1050, weak: ['fire'],
            moves: ['atk', 'blizzard_nova', 'ice_lance', 'charge_warn'],
            intro: '「凍てつく静寂こそ美しき永遠…お前たちも美しい氷の彫刻にしてあげるわ！」'
        },
        boss_astral: {
            id: 'boss_astral', name: '星穹の守護者 アストラル', sp: 'astral_guardian', isBoss: true,
            hp: 1780, atk: 78, def: 40, spd: 19, exp: 1050, gold: 1450, weak: ['dark', 'thunder'],
            moves: ['atk', 'star_beam', 'astral_meteor', 'astral_barrier', 'charge_warn'],
            intro: '「我ハ星穹ノ守護者『アストラル』…星屑ノ継承者ヨ、300年前ノ真実ニ触レル資格ヲ示セ!!」'
        },
        boss_ignis: {
            id: 'boss_ignis', name: '炎獄騎士イグニス', sp: 'ignis', isBoss: true,
            hp: 2200, atk: 89, def: 42, spd: 22, exp: 1300, gold: 1750, weak: ['ice'],
            moves: ['atk', 'hell_blade', 'fire_breath', 'charge_warn'],
            intro: '「ほう…あの時の小娘と臆病者の騎士か！ まとめて業火の灰にしてやろう!!」'
        },
        boss_necros: {
            id: 'boss_necros', name: '魔導宰相ネクロス', sp: 'necros', isBoss: true,
            hp: 2600, atk: 94, def: 44, spd: 24, exp: 1650, gold: 2200, weak: ['light'],
            moves: ['atk', 'dark_bolt', 'curse', 'abyss_wave'],
            intro: '「ククク…ヴァルゴス様のお膝元までよく来たな。ここで朽ち果てるがいい！」'
        },
        boss_vargos1: {
            id: 'boss_vargos1', name: '漆黒の魔王 ヴァルゴス', sp: 'vargos1', isBoss: true,
            hp: 3000, atk: 100, def: 48, spd: 25, exp: 2400, gold: 3200, weak: ['light'],
            moves: ['atk', 'dark_sword', 'freeze_wave', 'abyss_wave'],
            intro: '「来たか、星屑の勇者ブレイバー。お前の光が本物か、我が黒曜の剣で確かめよう！」'
        },
        boss_vargos2: {
            id: 'boss_vargos2', name: '真・滅界魔竜 ヴァルゴス', sp: 'vargos2', isBoss: true,
            hp: 4000, atk: 114, def: 54, spd: 27, exp: 5000, gold: 5000, weak: ['light'],
            moves: ['atk', 'dragon_breath', 'abyss_wave', 'freeze_wave', 'charge_warn'],
            intro: '「グオオオオオッ!! 境界の闇よ、我が身に宿れ!! すべてを無に還す『滅界魔竜』の前にひれ伏せ!!」'
        }
    };

    const ENCOUNTER_TABLES = {
        field_ch1: [
            { enemies: ['slime'], w: 30 },
            { enemies: ['slime', 'slime'], w: 20 },
            { enemies: ['rabbit'], w: 24 },
            { enemies: ['rabbit', 'slime'], w: 14 },
            { enemies: ['mushroom'], w: 12 }
        ],
        field_ch1_west: [
            { enemies: ['mushroom', 'rabbit'], w: 28 },
            { enemies: ['bee', 'mushroom'], w: 24 },
            { enemies: ['goblin'], w: 22 },
            { enemies: ['rabbit', 'rabbit', 'slime'], w: 23 },
            { enemies: ['metalslime'], w: 3 }
        ],
        field_ch1_south: [
            { enemies: ['crab'], w: 26 },
            { enemies: ['eye', 'slime'], w: 24 },
            { enemies: ['crab', 'eye'], w: 22 },
            { enemies: ['goblin', 'slime', 'slime'], w: 21 },
            { enemies: ['metalslime'], w: 7 }
        ],
        field_ch1_north: [
            { enemies: ['goblin', 'bee'], w: 28 },
            { enemies: ['skeleton'], w: 24 },
            { enemies: ['goblin', 'goblin'], w: 22 },
            { enemies: ['eye', 'bee'], w: 20 },
            { enemies: ['metalslime'], w: 6 }
        ],
        field_ch1_abyss_forest: [
            { enemies: ['abyss_wolf', 'abyss_wolf'], w: 26 },
            { enemies: ['elder_golem'], w: 22 },
            { enemies: ['forest_wyvern'], w: 20 },
            { enemies: ['gargoyle', 'imp'], w: 16 },
            { enemies: ['flame', 'abyss_wolf'], w: 9 },
            { enemies: ['king_metal'], w: 7 }
        ],
        cave_b1: [
            { enemies: ['mushroom', 'slime'], w: 28 },
            { enemies: ['bee', 'mushroom'], w: 26 },
            { enemies: ['goblin'], w: 24 },
            { enemies: ['bee', 'bee'], w: 22 }
        ],
        cave_b2: [
            { enemies: ['goblin', 'bee'], w: 30 },
            { enemies: ['skeleton'], w: 28 },
            { enemies: ['skeleton', 'mushroom'], w: 22 },
            { enemies: ['goblin', 'goblin'], w: 16 },
            { enemies: ['metalslime'], w: 4 }
        ],
        field_ch2: [
            { enemies: ['bee', 'goblin'], w: 30 },
            { enemies: ['crab'], w: 28 },
            { enemies: ['eye', 'bee'], w: 24 },
            { enemies: ['crab', 'eye'], w: 18 }
        ],
        temple_1f: [
            { enemies: ['crab', 'slime'], w: 30 },
            { enemies: ['eye', 'crab'], w: 28 },
            { enemies: ['skeleton', 'eye'], w: 24 },
            { enemies: ['crab', 'crab'], w: 18 }
        ],
        temple_b2: [
            { enemies: ['skeleton', 'crab'], w: 30 },
            { enemies: ['eye', 'eye', 'crab'], w: 26 },
            { enemies: ['skeleton', 'skeleton'], w: 24 },
            { enemies: ['crab', 'eye'], w: 15 },
            { enemies: ['metalslime'], w: 5 }
        ],
        field_ch3: [
            { enemies: ['scorpion'], w: 28 },
            { enemies: ['cactus'], w: 26 },
            { enemies: ['scorpion', 'cactus'], w: 26 },
            { enemies: ['mummy'], w: 20 }
        ],
        pyramid_1f: [
            { enemies: ['mummy', 'scorpion'], w: 32 },
            { enemies: ['cactus', 'mummy'], w: 28 },
            { enemies: ['eye', 'mummy'], w: 22 },
            { enemies: ['scorpion', 'scorpion'], w: 18 }
        ],
        pyramid_b2: [
            { enemies: ['mummy', 'mummy'], w: 30 },
            { enemies: ['mummy', 'skeleton'], w: 26 },
            { enemies: ['gargoyle'], w: 22 },
            { enemies: ['cactus', 'scorpion'], w: 16 },
            { enemies: ['metalslime'], w: 6 }
        ],
        field_ch4: [
            { enemies: ['icewolf'], w: 28 },
            { enemies: ['icewolf', 'icewolf'], w: 24 },
            { enemies: ['yeti'], w: 26 },
            { enemies: ['icewolf', 'eye'], w: 22 }
        ],
        frost_castle_1f: [
            { enemies: ['yeti', 'icewolf'], w: 32 },
            { enemies: ['gargoyle'], w: 26 },
            { enemies: ['icewolf', 'icewolf', 'eye'], w: 24 },
            { enemies: ['yeti', 'yeti'], w: 18 }
        ],
        frost_castle_2f: [
            { enemies: ['gargoyle', 'yeti'], w: 32 },
            { enemies: ['gargoyle', 'icewolf'], w: 28 },
            { enemies: ['yeti', 'yeti'], w: 24 },
            { enemies: ['gargoyle', 'gargoyle'], w: 11 },
            { enemies: ['metalslime'], w: 5 }
        ],
        field_ch5: [
            { enemies: ['gargoyle', 'imp'], w: 30 },
            { enemies: ['imp', 'imp'], w: 26 },
            { enemies: ['gargoyle', 'eye'], w: 24 },
            { enemies: ['imp', 'gargoyle'], w: 15 },
            { enemies: ['metalslime'], w: 5 }
        ],
        tower_1f: [
            { enemies: ['gargoyle', 'imp'], w: 34 },
            { enemies: ['imp', 'imp', 'eye'], w: 28 },
            { enemies: ['gargoyle', 'gargoyle'], w: 26 },
            { enemies: ['metalslime'], w: 12 }
        ],
        tower_2f: [
            { enemies: ['gargoyle', 'imp', 'imp'], w: 32 },
            { enemies: ['gargoyle', 'gargoyle'], w: 30 },
            { enemies: ['imp', 'mummy', 'gargoyle'], w: 28 },
            { enemies: ['metalslime', 'gargoyle'], w: 10 }
        ],
        field_ch6: [
            { enemies: ['flame', 'flame'], w: 28 },
            { enemies: ['magmagolem'], w: 26 },
            { enemies: ['flame', 'gargoyle'], w: 24 },
            { enemies: ['imp', 'flame'], w: 16 },
            { enemies: ['metalslime', 'flame'], w: 6 }
        ],
        lava_cave_1f: [
            { enemies: ['magmagolem', 'flame'], w: 30 },
            { enemies: ['flame', 'flame', 'imp'], w: 26 },
            { enemies: ['wyvern'], w: 22 },
            { enemies: ['magmagolem', 'gargoyle'], w: 16 },
            { enemies: ['king_metal'], w: 6 }
        ],
        lava_cave_b2: [
            { enemies: ['wyvern', 'flame'], w: 30 },
            { enemies: ['magmagolem', 'magmagolem'], w: 26 },
            { enemies: ['wyvern', 'gargoyle'], w: 24 },
            { enemies: ['flame', 'flame', 'magmagolem'], w: 12 },
            { enemies: ['king_metal'], w: 8 }
        ],
        demon_castle_1f: [
            { enemies: ['wyvern', 'abyss_wolf'], w: 28 },
            { enemies: ['elder_golem', 'imp'], w: 26 },
            { enemies: ['wyvern', 'gargoyle'], w: 24 },
            { enemies: ['abyss_wolf', 'abyss_wolf'], w: 14 },
            { enemies: ['king_metal'], w: 8 }
        ],
        demon_castle_2f: [
            { enemies: ['forest_wyvern', 'imp'], w: 28 },
            { enemies: ['elder_golem', 'abyss_wolf'], w: 26 },
            { enemies: ['wyvern', 'wyvern'], w: 22 },
            { enemies: ['forest_wyvern', 'gargoyle'], w: 14 },
            { enemies: ['king_metal', 'imp'], w: 10 }
        ],
        desert_ex_1f: [
            { enemies: ['sand_reaper', 'gold_scorpion'], w: 26 },
            { enemies: ['mummy_lord', 'sand_basilisk'], w: 24 },
            { enemies: ['gold_scorpion', 'gold_scorpion'], w: 22 },
            { enemies: ['solar_golem'], w: 20 },
            { enemies: ['platinum_king'], w: 8 }
        ],
        desert_ex_2f: [
            { enemies: ['desert_knight', 'sand_reaper'], w: 26 },
            { enemies: ['solar_golem', 'mummy_lord'], w: 24 },
            { enemies: ['sand_basilisk', 'gold_scorpion'], w: 22 },
            { enemies: ['desert_knight', 'sand_basilisk'], w: 18 },
            { enemies: ['platinum_king', 'sand_reaper'], w: 10 }
        ],
        desert_ex_3f: [
            { enemies: ['desert_knight', 'solar_golem'], w: 28 },
            { enemies: ['sand_reaper', 'sand_reaper', 'mummy_lord'], w: 24 },
            { enemies: ['sand_basilisk', 'desert_knight'], w: 22 },
            { enemies: ['solar_golem', 'gold_scorpion'], w: 16 },
            { enemies: ['platinum_king', 'platinum_king'], w: 10 }
        ],
        field_ch4_north: [
            { enemies: ['absolute_owl', 'mirror_phantom'], w: 28 },
            { enemies: ['glacier_chimera'], w: 26 },
            { enemies: ['frost_serpent'], w: 24 },
            { enemies: ['crystal_valkyrie', 'absolute_owl'], w: 16 },
            { enemies: ['diamond_king'], w: 6 }
        ],
        frost_ex_1f: [
            { enemies: ['mirror_phantom', 'crystal_valkyrie'], w: 26 },
            { enemies: ['absolute_owl', 'frost_serpent'], w: 26 },
            { enemies: ['glacier_chimera', 'mirror_phantom'], w: 22 },
            { enemies: ['clockwork_frost'], w: 18 },
            { enemies: ['diamond_king'], w: 8 }
        ],
        frost_ex_b1: [
            { enemies: ['mirror_phantom', 'mirror_phantom'], w: 28 },
            { enemies: ['frost_serpent', 'clockwork_frost'], w: 26 },
            { enemies: ['crystal_valkyrie', 'glacier_chimera'], w: 24 },
            { enemies: ['absolute_owl', 'clockwork_frost'], w: 14 },
            { enemies: ['diamond_king', 'mirror_phantom'], w: 8 }
        ],
        frost_ex_2f: [
            { enemies: ['crystal_valkyrie', 'mirror_phantom'], w: 26 },
            { enemies: ['clockwork_frost', 'absolute_owl'], w: 24 },
            { enemies: ['glacier_chimera', 'frost_serpent'], w: 24 },
            { enemies: ['crystal_valkyrie', 'crystal_valkyrie'], w: 16 },
            { enemies: ['diamond_king', 'absolute_owl'], w: 10 }
        ],
        frost_ex_3f: [
            { enemies: ['clockwork_frost', 'crystal_valkyrie'], w: 28 },
            { enemies: ['glacier_chimera', 'glacier_chimera'], w: 24 },
            { enemies: ['frost_serpent', 'mirror_phantom'], w: 22 },
            { enemies: ['clockwork_frost', 'clockwork_frost'], w: 16 },
            { enemies: ['diamond_king', 'diamond_king'], w: 10 }
        ],
        field_ch5_east: [
            { enemies: ['astral_wisp', 'chrono_sphinx'], w: 28 },
            { enemies: ['orion_sentinel', 'astral_wisp'], w: 24 },
            { enemies: ['nebula_kraken'], w: 22 },
            { enemies: ['void_walker'], w: 18 },
            { enemies: ['stardust_king'], w: 8 }
        ],
        astral_ex_1f: [
            { enemies: ['astral_wisp', 'nebula_kraken'], w: 26 },
            { enemies: ['chrono_sphinx', 'orion_sentinel'], w: 26 },
            { enemies: ['void_walker', 'astral_wisp'], w: 22 },
            { enemies: ['eclipse_chimera'], w: 18 },
            { enemies: ['stardust_king'], w: 8 }
        ],
        astral_ex_2f: [
            { enemies: ['void_walker', 'chrono_sphinx'], w: 26 },
            { enemies: ['orion_sentinel', 'nebula_kraken'], w: 26 },
            { enemies: ['eclipse_chimera', 'astral_wisp'], w: 22 },
            { enemies: ['void_walker', 'orion_sentinel'], w: 16 },
            { enemies: ['stardust_king', 'astral_wisp'], w: 10 }
        ],
        astral_ex_3f: [
            { enemies: ['eclipse_chimera', 'void_walker'], w: 28 },
            { enemies: ['chrono_sphinx', 'nebula_kraken'], w: 24 },
            { enemies: ['orion_sentinel', 'orion_sentinel'], w: 22 },
            { enemies: ['eclipse_chimera', 'eclipse_chimera'], w: 16 },
            { enemies: ['stardust_king', 'stardust_king'], w: 10 }
        ],
        vulcan_ex_1f: [
            { enemies: ['magma_salamander', 'obsidian_spider'], w: 26 },
            { enemies: ['inferno_phoenix', 'magma_salamander'], w: 24 },
            { enemies: ['cinder_witch', 'obsidian_spider'], w: 22 },
            { enemies: ['hell_minotaur'], w: 20 },
            { enemies: ['orichalcum_king'], w: 8 }
        ],
        vulcan_ex_2f: [
            { enemies: ['crimson_paladin', 'cinder_witch'], w: 26 },
            { enemies: ['hell_minotaur', 'inferno_phoenix'], w: 26 },
            { enemies: ['magma_salamander', 'crimson_paladin'], w: 22 },
            { enemies: ['obsidian_spider', 'cinder_witch'], w: 16 },
            { enemies: ['orichalcum_king', 'cinder_witch'], w: 10 }
        ],
        vulcan_ex_3f: [
            { enemies: ['crimson_paladin', 'hell_minotaur'], w: 28 },
            { enemies: ['inferno_phoenix', 'cinder_witch'], w: 24 },
            { enemies: ['hell_minotaur', 'hell_minotaur'], w: 22 },
            { enemies: ['crimson_paladin', 'crimson_paladin'], w: 16 },
            { enemies: ['orichalcum_king', 'orichalcum_king'], w: 10 }
        ],
        abyss_ex_1f: [
            { enemies: ['abyss_eye', 'nightmare_horse'], w: 26 },
            { enemies: ['shadow_reaper', 'abyss_eye'], w: 24 },
            { enemies: ['dimension_mimic', 'nightmare_horse'], w: 22 },
            { enemies: ['chaos_hydra'], w: 20 },
            { enemies: ['abyss_metal_king'], w: 8 }
        ],
        abyss_ex_2f: [
            { enemies: ['chaos_hydra', 'shadow_reaper'], w: 26 },
            { enemies: ['eclipse_dragon', 'abyss_eye'], w: 24 },
            { enemies: ['dimension_mimic', 'shadow_reaper'], w: 22 },
            { enemies: ['nightmare_horse', 'eclipse_dragon'], w: 18 },
            { enemies: ['abyss_metal_king', 'abyss_eye'], w: 10 }
        ],
        abyss_ex_3f: [
            { enemies: ['eclipse_dragon', 'chaos_hydra'], w: 28 },
            { enemies: ['shadow_reaper', 'shadow_reaper'], w: 24 },
            { enemies: ['eclipse_dragon', 'dimension_mimic'], w: 22 },
            { enemies: ['eclipse_dragon', 'eclipse_dragon'], w: 16 },
            { enemies: ['abyss_metal_king', 'abyss_metal_king'], w: 10 }
        ]
    };

    const POSTER_IMAGES = {
        kinokobaa: "data:image/webp;base64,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"
    };

    window.DQ_CORE = {
        SKILLS, LIMIT_BREAKS, HERO_DEFS, ITEMS, EATERY_MENUS, MEDAL_REWARDS, ELEM_LABELS, MONSTERS, ENCOUNTER_TABLES, POSTER_IMAGES
    };
})();
