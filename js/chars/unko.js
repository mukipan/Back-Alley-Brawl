'use strict';
/**
 * シナリオ第7弾『AIKI外伝』第3話 対戦相手＆クリア報酬キャラ：
 * サウナ店の看板娘・元カノ「UNKO」(unko)
 * - 解放条件：シナリオ第7弾『AIKI外伝』第3話クリアでプレイアブル解放（解放暗号2929でも即時解放可）
 * - 見た目：ぱっちり大きな目とスッと高い鼻が際立つ素敵な美人フェイス！
 *   おしゃれなサウナ施設のネイビー制服＆白エプロン、揺れる艶ポニーテール＆パールピアス、腰にロッカーキー束、手に業務用タオル！
 * - 固有スキル①『目＆鼻・修羅場膨張（Lv.0〜Lv.4 MAX）』：
 *   AIKIの「目の腫れ」と対を成す5段階HP連動リアルタイム変形！
 *   ・Lv.0 (HP 80〜100%)：目と鼻がくっきりした素敵な美人顔（標準性能）
 *   ・Lv.1 (HP 60〜79%) ：目が1.25倍＆鼻が1.32倍に膨張・額に青筋（速度+5%・超必殺1.2倍）
 *   ・Lv.2 (HP 40〜59%) ：目が1.55倍＆鼻が1.68倍へ巨大化・鼻の穴から怒りの湯気噴出（崩し範囲拡大＆火傷付与・超必殺1.45倍）
 *   ・Lv.3 (HP 20〜39%) ：目が1.88倍(充血赤眼)＆鼻が2.15倍のビッグノーズ化・常時スチーム噴射（攻撃+15%・超必殺1.7倍）
 *   ・Lv.4 (HP 0〜19%)  ：『デカ目＆巨大鼻MAX』！顔の大部分を極大の目と超巨大鼻が占領し眼光＆暴風鼻息噴射！
 *                        超必殺が極太・最大約2.0倍へ超強化＋被弾時に小ノックバック反撃蒸気（CT2.5秒）！
 * - 必殺技群：
 *   ・弱／連携：業務用タオル・高速ビンタ連撃 ➔ 往復タオル鞭 ➔ 既読無視ブチギレ裏拳
 *   ・強：横流し備品・全力投げ返し（木桶＆業務用シャンプーボトル飛び道具）
 *   ・↓＋強：濡れサウナマット足払い（下段・確定ダウン）
 *   ・→＋強：ロッカーキー束・突進アッパー（中段踏み込み）
 *   ・崩：修羅場の激怒鼻息・ロウリュ噴射（巨大鼻から灼熱スチーム噴射・ガード粉砕＆Lv.2以上で火傷）
 *   ・超必殺：『目力＆巨大鼻息・修羅場インフェルノ』（目ビーム＋暴風鼻息ロウリュ＋備品嵐＋上司着信ショック！）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    let _localAudioCtx = null;
    function getAudioCtx() {
        if (typeof sfx !== 'undefined' && sfx) {
            if (sfx.seEnabled === false) return null;
            if (typeof sfx.init === 'function' && !sfx.ctx) {
                try { sfx.init(); } catch (_) {}
            }
            if (sfx.ctx) {
                if (sfx.ctx.state === 'suspended') { try { sfx.ctx.resume(); } catch (_) {} }
                return sfx.ctx;
            }
        }
        if (typeof window === 'undefined') return null;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!_localAudioCtx) { try { _localAudioCtx = new AC(); } catch (_) { return null; } }
        if (_localAudioCtx.state === 'suspended') { try { _localAudioCtx.resume(); } catch (_) {} }
        return _localAudioCtx;
    }

    const unkoAudio = {
        // タオル高速ビンタ「パシィッ！」
        playTowelWhip(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const dur = heavy ? 0.13 : 0.075;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(heavy ? 1600 : 2400, now);
                bp.Q.value = 1.5;
                const g = ac.createGain();
                g.gain.setValueAtTime(heavy ? 0.36 : 0.24, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(bp); bp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.01);
            } catch (_) {}
        },
        // サウナ木桶＆備品投げ音「カランコロン！」
        playBucketThrow() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [540, 720, 420].forEach((f, idx) => {
                const t0 = now + idx * 0.035;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, t0);
                o.frequency.exponentialRampToValueAtTime(f * 0.65, t0 + 0.09);
                g.gain.setValueAtTime(0.16, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.10);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.11);
            });
        },
        // 怒りの巨大鼻息・ロウリュ蒸気噴射「ブシュゥゥッ!!」
        playNoseSteamBlast(lv) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const dur = 0.28 + (lv || 0) * 0.06;
            try {
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.1);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(1400 - (lv || 0) * 140, now);
                bp.Q.value = 0.9;
                const g = ac.createGain();
                g.gain.setValueAtTime(0.28 + (lv || 0) * 0.05, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(bp); bp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.02);
            } catch (_) {}
            const snort = ac.createOscillator();
            const sg = ac.createGain();
            snort.type = 'sawtooth';
            snort.frequency.setValueAtTime(190 + (lv || 0) * 20, now);
            snort.frequency.exponentialRampToValueAtTime(68, now + 0.22);
            sg.gain.setValueAtTime(0.18 + (lv || 0) * 0.02, now);
            sg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
            snort.connect(sg); sg.connect(ac.destination);
            snort.start(now); snort.stop(now + 0.25);
        },
        // 上司からの怒りの着信＆修羅場ビーム音
        playIntercomInferno(lv) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [987.77, 1318.5, 987.77, 1318.5].forEach((f, i) => {
                const t0 = now + i * 0.07;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'square';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.11, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.065);
            });
            this.playNoseSteamBlast(lv);
        }
    };

    // AIKIの getAikiEyeSwellLevel と完全対応した5段階（Lv.0〜Lv.4）算出
    function getUnkoSwellLevel(fighter) {
        if (!fighter) return 0;
        if (fighter.customState && typeof fighter.customState.forcedSwellLv === 'number') {
            return Math.max(0, Math.min(4, fighter.customState.forcedSwellLv));
        }
        const maxHp = Math.max(1, Number(fighter.maxHp) || 1080);
        const hp = Math.max(0, Math.min(maxHp, Number(fighter.hp !== undefined ? fighter.hp : maxHp)));
        const pct = (hp / maxHp) * 100;
        if (pct >= 80) return 0; // Lv.0: HP 80~100%
        if (pct >= 60) return 1; // Lv.1: HP 60~79%
        if (pct >= 40) return 2; // Lv.2: HP 40~59%
        if (pct >= 20) return 3; // Lv.3: HP 20~39%
        return 4;                // Lv.4: HP 0~19% (デカ目＆巨大鼻MAX!)
    }

    const UNKO_SWELL_SPECS = [
        { lv: 0, eyeScale: 1.00, noseScale: 1.00, dmgMult: 1.00, beamR: 16, steamW: 48, label: '' },
        { lv: 1, eyeScale: 1.25, noseScale: 1.32, dmgMult: 1.20, beamR: 26, steamW: 66, label: '👁️👃 膨張Lv.1' },
        { lv: 2, eyeScale: 1.55, noseScale: 1.68, dmgMult: 1.45, beamR: 40, steamW: 88, label: '👁️👃 膨張Lv.2 (湯気)' },
        { lv: 3, eyeScale: 1.88, noseScale: 2.15, dmgMult: 1.70, beamR: 58, steamW: 112, label: '💢👁️👃 膨張Lv.3 (攻撃UP)' },
        { lv: 4, eyeScale: 2.25, noseScale: 2.65, dmgMult: 1.98, beamR: 84, steamW: 146, label: '🔥👁️👃 デカ目＆巨大鼻MAX!!' }
    ];

    function getSwellSpec(lv) {
        return UNKO_SWELL_SPECS[Math.max(0, Math.min(4, Math.floor(Number(lv) || 0)))];
    }

    // サウナ備品（木桶＆業務用シャンプー）描画
    function drawSaunaSupplyProp(ctx, x, y, rot, kind) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        if (kind === 'shampoo') {
            ctx.fillStyle = '#0ea5e9';
            ctx.strokeStyle = '#0c4a6e';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-8, -14, 16, 26, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-3, -21, 6, 7);
            ctx.fillRect(-3, -22, 11, 3);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(-6, -6, 12, 10);
        } else {
            // サウナ木桶
            const bg = ctx.createLinearGradient(-15, -12, 15, 12);
            bg.addColorStop(0, '#fde68a');
            bg.addColorStop(0.55, '#d97706');
            bg.addColorStop(1, '#78350f');
            ctx.fillStyle = bg;
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-16, -11); ctx.lineTo(16, -11); ctx.lineTo(13, 12); ctx.lineTo(-13, 12);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 銅タガ（帯）
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-15, -4); ctx.lineTo(15, -4);
            ctx.moveTo(-14, 5);  ctx.lineTo(14, 5);
            ctx.stroke();
        }
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'unko',
        name: 'UNKO',
        title: '♨️ サウナ元カノ',
        type: 'striker',
        rawTypeLabel: '近接逆転・目＆鼻5段階巨大化',
        color: '#f43f5e',
        subColor: '#38bdf8',
        cardColorClass: 'text-rose-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオ第7弾『AIKI外伝』第3話クリアで解放',
        rumorHint: '目と鼻が大きく素敵な顔立ちのサウナ社員の元カノ。AIKIの密告電話でブチギレ、ダメージを受けるほど目と鼻が巨大化していくらしい…（シナリオ第7弾『AIKI外伝』第3話）',
        desc: '目＆鼻5段階巨大化・備品投げ返し・激怒鼻息ロウリュ',
        summary: 'AIKIの元カノにしてサウナ店の看板娘！ダメージを受けるほど【Lv.0〜Lv.4『デカ目＆巨大鼻MAX』】へリアルタイムに目と鼻が巨大化し、鼻の穴から灼熱ロウリュ蒸気が噴出！Lvが上がるほど超必殺の威力と太さが最大約2倍へ進化！',

        headRx: 18,
        headRy: 21,
        portraitScale: 0.64,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1080,
            atk: 1.06,
            speed: 6.5,
            cpuSpeed: 6.0,
            mtr: 1.10,
            jumpVy: -17.4,
            hpStep: 74,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: '業務用タオル・高速ビンタ',
                cmd: '弱（キレのあるタオル連撃!）',
                attr: 'high',
                damage: 52,
                range: 176,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 6.0, hitstun: 16, pushback: 9
            },
            light2: {
                name: '往復タオル鞭',
                attr: 'high',
                damage: 58,
                range: 192,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '既読無視ブチギレ裏拳',
                attr: 'mid',
                damage: 86,
                range: 206,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '修羅場ビンタ・連打〆',
                attr: 'mid',
                damage: 128,
                range: 218,
                startup: 6, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '横流し備品・全力投げ返し',
                cmd: '強（サウナ木桶＆業務用シャンプー投擲!）',
                attr: 'high',
                damage: 114,
                range: 245,
                startup: 7, active: 8, recovery: 11,
                lungeSpeed: 1.6, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '濡れサウナマット足払い',
                cmd: '↓＋強（下段・確定ダウン）',
                attr: 'low',
                damage: 108,
                range: 212,
                startup: 7, active: 8, recovery: 14,
                lungeSpeed: 8.8, hitstun: 23, pushback: 15,
                knockdown: true
            },
            fwdHeavy: {
                name: 'ロッカーキー束・突進アッパー',
                cmd: '→＋強（中段・高速踏み込みアッパー）',
                attr: 'mid',
                damage: 132,
                range: 238,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 15.0, hitstun: 25, pushback: 18,
                knockdown: true
            },
            special: {
                name: '修羅場の激怒鼻息・ロウリュ噴射',
                cmd: '崩しボタン（巨大鼻から灼熱スチーム・Lv2+で火傷!）',
                attr: 'break',
                damage: 148,
                range: 258,
                startup: 10, active: 11, recovery: 13,
                lungeSpeed: 4.5, hitstun: 28, pushback: 22,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '目力＆巨大鼻息・修羅場インフェルノ',
                cmd: '超必殺（目＆鼻Lv.0〜4で最大約2倍へ超強化!!）',
                attr: 'super',
                damage: 320,
                range: 520,
                startup: 5, active: 36, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 30,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                lastAnnouncedLv: 0,
                steamCounterCd: 0,
                activeSuperLv: 0,
                propToggle: 0
            };
        },

        /**
         * 単一顔描画（本体頭部・HP横ポートレート・図鑑・超必殺カットイン共通）：
         * ・インカムを完全撤去し、艶やかなポニーテール＆顔周りサイド髪・二重ぱっちり美人瞳・上品な高い鼻・ツヤのある唇で美人度アップ！
         * ・ダメージ（HP低下）に応じて【目】と【鼻】の両方が5段階（Lv.0〜Lv.4）でリアルタイム巨大化!!
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 17.5;
            const ry = headInfo.headRy || 20.5;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const lv = getUnkoSwellLevel(fighter);
            const spec = getSwellSpec(lv);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // ポートレート背景（Lv.0は上品なローズ×シャンパン光、Lv上昇で修羅場レッドへ過熱！）
            if (headInfo.isPortrait) {
                const bg = ctx.createRadialGradient(0, -2, 3, 0, 0, 32);
                bg.addColorStop(0, lv >= 4 ? 'rgba(239, 68, 68, 0.85)' : (lv >= 2 ? 'rgba(244, 63, 94, 0.62)' : 'rgba(251, 113, 133, 0.48)'));
                bg.addColorStop(0.65, lv >= 2 ? 'rgba(136, 19, 55, 0.55)' : 'rgba(30, 41, 59, 0.72)');
                bg.addColorStop(1, '#0f172a');
                ctx.fillStyle = bg;
                ctx.fillRect(-30, -30, 60, 60);
            }

            // 1. 揺れる艶やかチェスナットブラウンのハイポニーテール＋コーラルリボン
            const ponySway = Math.sin(t * 0.13) * 3.2;
            const hairMainG = H.cGrad(ctx, 'unko_hair_main', 'linear', [-28, -24, 18, 22], [
                [0, '#7c472c'],
                [0.45, '#59301c'],
                [1, '#2b140b']
            ]);
            ctx.fillStyle = hairMainG;
            ctx.strokeStyle = '#241008';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-12, -14);
            ctx.bezierCurveTo(-28, -22, -38 + ponySway * 0.6, -2, -33 + ponySway, 18);
            ctx.quadraticCurveTo(-24 + ponySway * 0.8, 24, -18 + ponySway * 0.5, 13);
            ctx.quadraticCurveTo(-21, 4, -12, -4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // ポニーテールの毛束ハイライト
            ctx.strokeStyle = 'rgba(254, 215, 170, 0.35)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-19, -11);
            ctx.quadraticCurveTo(-29 + ponySway * 0.5, 0, -27 + ponySway * 0.8, 12);
            ctx.stroke();

            // 可愛いコーラルピンクのリボンシュシュ
            ctx.fillStyle = '#fb7185';
            ctx.strokeStyle = '#be123c';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(-14.5, -11.5, 4.2, 5.2, 0.35, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fda4af';
            ctx.beginPath();
            ctx.moveTo(-15, -12); ctx.lineTo(-23, -18); ctx.lineTo(-20, -9); ctx.closePath();
            ctx.moveTo(-15, -11); ctx.lineTo(-22, -4); ctx.lineTo(-16, -6); ctx.closePath();
            ctx.fill();

            // 後ろ髪ベース（ふんわりボリューム）
            ctx.fillStyle = hairMainG;
            ctx.beginPath();
            ctx.ellipse(-1.5, -3.5, rx + 2.8, ry + 3.2, -0.04, 0, Math.PI * 2);
            ctx.fill();

            // 2. ほっそり上品な首＆顎下シャドウ
            ctx.fillStyle = '#e5b394';
            ctx.beginPath();
            ctx.moveTo(-5.2, ry - 6);
            ctx.lineTo(5.6, ry - 6);
            ctx.lineTo(6.6, ry + 11);
            ctx.lineTo(-6.2, ry + 11);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(180, 108, 76, 0.32)';
            ctx.beginPath(); ctx.ellipse(0.5, ry - 1.5, 5.4, 2.4, 0, 0, Math.PI * 2); ctx.fill();

            // 3. 左耳＆上品なパール＆ゴールドピアス（邪魔なインカムは完全撤去！）
            ctx.fillStyle = '#f6cfb5';
            ctx.strokeStyle = '#b47c5e';
            ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.ellipse(-rx + 1.5, 1.5, 3.2, 5.4, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(-rx + 1.2, 6.2, 1.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#fda4af';
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.arc(-rx + 1.2, 8.6, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 4. すっきり美しい小顔Vライン輪郭（Lv.3以上で怒りの紅潮）
            const faceW = rx + lv * 0.45;
            const faceH = ry + lv * 0.25;
            const faceG = H.cGrad(ctx, lv >= 3 ? 'unko_face_angry2' : 'unko_face2', 'radial', [3, -5, 3, 0, 0, 24], lv >= 3
                ? [[0, '#ffece6'], [0.62, '#fca5a5'], [1, '#e11d48']]
                : [[0, '#fff7f2'], [0.62, '#fde2cf'], [1, '#e8b99c']]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = lv >= 3 ? '#9f1239' : '#9c6648';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-faceW + 1.5, -9);
            ctx.quadraticCurveTo(-faceW + 1.2, -faceH - 0.5, 0.5, -faceH);
            ctx.quadraticCurveTo(faceW + 1.2, -faceH - 0.5, faceW + 0.5, -7);
            ctx.quadraticCurveTo(faceW + 0.2, 7.5, 11.5, faceH - 4.5);
            ctx.quadraticCurveTo(4.2, faceH + 1.0, 0.5, faceH + 0.6);
            ctx.quadraticCurveTo(-8.5, faceH - 2.0, -faceW + 2.2, 6.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // ふんわりローズチーク＆ツヤハイライト
            ctx.fillStyle = lv >= 3 ? 'rgba(225, 29, 72, 0.28)' : 'rgba(244, 114, 182, 0.22)';
            ctx.beginPath();
            ctx.ellipse(-8.5, 5.2, 4.6, 2.4, 0.1, 0, Math.PI * 2);
            ctx.ellipse(11.8, 5.0, 4.0, 2.2, -0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.beginPath();
            ctx.arc(-9.5, 4.2, 1.0, 0, Math.PI * 2);
            ctx.arc(12.6, 4.0, 0.9, 0, Math.PI * 2);
            ctx.fill();

            // 5. 額の怒り青筋マーク（Lv.1から表示、Lv.3〜4で脈打つ！）
            if (lv >= 1 && !isDead) {
                const vPulse = 1 + Math.sin(t * 0.35) * 0.14;
                ctx.save();
                ctx.translate(-9.5, -13.5);
                ctx.scale(vPulse, vPulse);
                ctx.strokeStyle = lv >= 3 ? '#dc2626' : '#f43f5e';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(-3.2, -1); ctx.lineTo(-1, -1); ctx.lineTo(-1, -3.2);
                ctx.moveTo(3.2, -1);  ctx.lineTo(1, -1);  ctx.lineTo(1, -3.2);
                ctx.moveTo(-3.2, 1);  ctx.lineTo(-1, 1);  ctx.lineTo(-1, 3.2);
                ctx.moveTo(3.2, 1);   ctx.lineTo(1, 1);   ctx.lineTo(1, 3.2);
                ctx.stroke();
                ctx.restore();
            }

            // 6. 上品なアーチ眉（Lv.0は細く美しいアーチ眉、攻撃＆Lv.2以上で怒り眉！）
            ctx.strokeStyle = '#4a2614';
            ctx.lineWidth = 1.25 + lv * 0.25;
            ctx.lineCap = 'round';
            const browY = -9.6 - lv * 1.1;
            if (lv >= 2 || isAtk) {
                const tilt = 2.6 + lv * 0.4;
                ctx.beginPath();
                ctx.moveTo(-11.8, browY - tilt * 0.5); ctx.lineTo(-2.4, browY + tilt * 0.55);
                ctx.moveTo(14.0, browY - tilt * 0.5);  ctx.lineTo(5.2, browY + tilt * 0.55);
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.moveTo(-11.8, browY + 0.6); ctx.quadraticCurveTo(-7.0, browY - 1.8, -2.6, browY + 0.2);
                ctx.moveTo(5.4, browY + 0.2);   ctx.quadraticCurveTo(9.8, browY - 1.8, 13.8, browY + 0.6);
                ctx.stroke();
            }

            // =================================================================
            // ① 目（Lv.0は二重＆ツヤ瞳＆まつ毛のぱっちり美人眼 → Lv.1〜Lv.4で超巨大化!!）
            // =================================================================
            const eSc = spec.eyeScale;
            const eyeY = -3.0 - lv * 0.45;
            const eyeSpecs = [
                { x: -6.2 - lv * 0.55, rx: 4.5 * eSc, ry: 3.4 * eSc, side: -1 },
                { x:  8.8 + lv * 0.85, rx: 4.6 * eSc, ry: 3.5 * eSc, side: 1 }
            ];
            for (let i = 0; i < eyeSpecs.length; i++) {
                const es = eyeSpecs[i];
                if (isDead) {
                    ctx.strokeStyle = '#2b140b'; ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(es.x - 4, eyeY - 2.6); ctx.lineTo(es.x + 4, eyeY + 2.6);
                    ctx.moveTo(es.x + 4, eyeY - 2.6); ctx.lineTo(es.x - 4, eyeY + 2.6);
                    ctx.stroke();
                    continue;
                }
                // Lv.4 MAX：レーザー予兆の紅蓮グロウ！
                if (lv >= 4) {
                    const eg = ctx.createRadialGradient(es.x, eyeY, es.rx * 0.2, es.x, eyeY, es.rx * 1.55);
                    eg.addColorStop(0, 'rgba(254, 240, 138, 0.88)');
                    eg.addColorStop(0.5, 'rgba(244, 63, 94, 0.55)');
                    eg.addColorStop(1, 'rgba(244, 63, 94, 0)');
                    ctx.fillStyle = eg;
                    ctx.beginPath(); ctx.arc(es.x, eyeY, es.rx * 1.55, 0, Math.PI * 2); ctx.fill();
                }

                const curRy = (isHurt && lv < 3) ? es.ry * 0.48 : es.ry;

                // 白目（Lv.0は柔らかなアーモンド白目・黒枠なしで美人度UP、Lv.3以上で充血＆強調）
                ctx.fillStyle = lv >= 3 ? '#fff1f2' : '#ffffff';
                ctx.beginPath();
                ctx.ellipse(es.x, eyeY, es.rx, curRy, es.side * -0.04, 0, Math.PI * 2);
                ctx.fill();
                if (lv >= 2) {
                    ctx.strokeStyle = lv >= 3 ? '#9f1239' : 'rgba(43, 20, 11, 0.65)';
                    ctx.lineWidth = 1.0 + lv * 0.25;
                    ctx.stroke();
                }

                // Lv.3〜4 充血血管ライン
                if (lv >= 3) {
                    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
                    ctx.lineWidth = 0.85;
                    ctx.beginPath();
                    ctx.moveTo(es.x - es.rx * 0.9, eyeY - 1); ctx.lineTo(es.x - es.rx * 0.45, eyeY);
                    ctx.moveTo(es.x + es.rx * 0.9, eyeY + 1); ctx.lineTo(es.x + es.rx * 0.45, eyeY);
                    ctx.stroke();
                }

                // 輝く大きなブラウン〜琥珀グラデ瞳（Lv.3〜4で紅金覚醒眼！）
                const irisRx = Math.min(es.rx * 0.66, curRy * 0.96);
                const irisRy = curRy * 0.94;
                const ix = es.x + 0.55;
                const irisG = ctx.createLinearGradient(ix, eyeY - irisRy, ix, eyeY + irisRy);
                if (lv >= 4) {
                    irisG.addColorStop(0, '#991b1b');
                    irisG.addColorStop(0.55, '#ef4444');
                    irisG.addColorStop(1, '#fef08a');
                } else if (lv >= 3) {
                    irisG.addColorStop(0, '#7f1d1d');
                    irisG.addColorStop(0.6, '#dc2626');
                    irisG.addColorStop(1, '#fbbf24');
                } else {
                    irisG.addColorStop(0, '#2a1207');
                    irisG.addColorStop(0.55, '#6b3416');
                    irisG.addColorStop(1, '#d97706');
                }
                ctx.fillStyle = irisG;
                ctx.beginPath(); ctx.ellipse(ix, eyeY + 0.2, irisRx, irisRy, 0, 0, Math.PI * 2); ctx.fill();

                // 瞳孔
                ctx.fillStyle = lv >= 4 ? '#fef08a' : '#120804';
                ctx.beginPath(); ctx.arc(ix + 0.2, eyeY + 0.2, Math.max(1.1, irisRx * 0.46), 0, Math.PI * 2); ctx.fill();

                // 下部の琥珀ツヤ三日月＆Wキラキラキャッチライト！
                ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
                ctx.beginPath(); ctx.ellipse(ix, eyeY + irisRy * 0.48, irisRx * 0.55, Math.max(0.7, irisRy * 0.22), 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(ix - irisRx * 0.35, eyeY - irisRy * 0.34, Math.max(1.15, irisRx * 0.34), 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(ix + irisRx * 0.35, eyeY + irisRy * 0.30, Math.max(0.65, irisRx * 0.17), 0, Math.PI * 2); ctx.fill();

                // 優美な上まつ毛（目尻の跳ね上げウィング付き！）＆二重まぶたライン
                ctx.strokeStyle = '#1c0e07';
                ctx.lineWidth = 2.0 + lv * 0.18;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(es.x - es.rx * 1.06, eyeY - curRy * 0.12);
                ctx.quadraticCurveTo(es.x, eyeY - curRy * 1.32, es.x + es.rx * 1.12, eyeY - curRy * 0.22);
                ctx.stroke();
                // 目尻の繊細なまつ毛ウィング
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                const wingX = es.side < 0 ? (es.x - es.rx * 1.04) : (es.x + es.rx * 1.08);
                ctx.moveTo(wingX, eyeY - curRy * 0.22);
                ctx.lineTo(wingX + es.side * 2.4, eyeY - curRy * 0.72);
                ctx.stroke();
                // 繊細な二重（ふたえ）まぶた線
                ctx.strokeStyle = 'rgba(130, 74, 48, 0.62)';
                ctx.lineWidth = 0.85;
                ctx.beginPath();
                ctx.moveTo(es.x - es.rx * 0.78, eyeY - curRy * 1.25);
                ctx.quadraticCurveTo(es.x, eyeY - curRy * 1.72, es.x + es.rx * 0.78, eyeY - curRy * 1.22);
                ctx.stroke();
                // 下まぶたの繊細なアクセント＆涙袋ハイライト
                ctx.strokeStyle = 'rgba(130, 74, 48, 0.45)';
                ctx.lineWidth = 0.85;
                ctx.beginPath();
                ctx.moveTo(es.x - es.rx * 0.55, eyeY + curRy * 0.96);
                ctx.quadraticCurveTo(es.x, eyeY + curRy * 1.12, es.x + es.rx * 0.55, eyeY + curRy * 0.94);
                ctx.stroke();
            }

            // 7. 艶やかなコーラルローズの美人リップ（口）
            const mouthY = 12.0 + lv * 0.85;
            if (isAtk || isHurt || lv >= 3) {
                ctx.fillStyle = '#9f1239';
                ctx.strokeStyle = '#500724';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.ellipse(2.0, mouthY, 4.4 + lv * 0.35, 3.0 + lv * 0.25, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(-0.8, mouthY - 2.1, 5.8, 1.7);
            } else {
                // 上唇（キューピッドボウ）＋ふっくら下唇＋白グロス
                ctx.fillStyle = '#f43f5e';
                ctx.beginPath();
                ctx.moveTo(-3.4, mouthY);
                ctx.quadraticCurveTo(-0.5, mouthY - 1.8, 1.8, mouthY - 0.8);
                ctx.quadraticCurveTo(4.0, mouthY - 1.8, 6.8, mouthY - 0.2);
                ctx.quadraticCurveTo(2.0, mouthY + (fs === 'win' ? 4.0 : 3.0), -3.4, mouthY);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#be123c';
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(-3.0, mouthY);
                ctx.quadraticCurveTo(1.8, mouthY + 1.1, 6.4, mouthY - 0.1);
                ctx.stroke();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
                ctx.beginPath(); ctx.ellipse(2.4, mouthY + 1.3, 1.5, 0.6, 0, 0, Math.PI * 2); ctx.fill();
            }

            // =================================================================
            // ② 鼻（Lv.0はスッと通った上品な美人鼻 → Lv.1〜Lv.4で超巨大ビッグノーズへ変貌!!）
            // =================================================================
            const nSc = spec.noseScale;
            const noseX = 2.6 + lv * 1.35;
            const noseY = 4.2 + lv * 0.35;
            const nRx = 3.8 * nSc;
            const nRy = 4.6 * nSc;

            ctx.save();
            ctx.translate(noseX, noseY);

            if (lv === 0) {
                // Lv.0: スッと高く美しい鼻筋（繊細な光ハイライト＋柔らかな片側陰影のみ、濃い囲み線なし！）
                ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
                ctx.beginPath();
                ctx.moveTo(-0.5, -5.8);
                ctx.lineTo(1.5, -5.8);
                ctx.lineTo(2.4, 1.2);
                ctx.lineTo(0.2, 1.2);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = 'rgba(166, 108, 78, 0.72)';
                ctx.lineWidth = 1.15;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(0.6, -5.4);
                ctx.quadraticCurveTo(2.5, -1.0, 2.8, 1.6);
                ctx.quadraticCurveTo(1.6, 3.0, -0.5, 2.4);
                ctx.stroke();

                // 鼻先のツヤ点＆ごく控えめな陰影
                ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
                ctx.beginPath(); ctx.arc(1.5, 1.2, 0.85, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(155, 92, 66, 0.36)';
                ctx.beginPath(); ctx.ellipse(-0.6, 2.3, 0.9, 0.45, -0.2, 0, Math.PI * 2); ctx.fill();
            } else {
                // Lv.1〜4: ダメージ蓄積で段階的に大きく膨れ上がる巨大ビッグノーズ!!
                const nGrad = ctx.createRadialGradient(-nRx * 0.25, -nRy * 0.25, 1, 0, 0, Math.max(nRx, nRy) * 1.15);
                if (lv >= 3) {
                    nGrad.addColorStop(0, '#ffe4e6');
                    nGrad.addColorStop(0.55, '#fda4af');
                    nGrad.addColorStop(1, '#be123c');
                } else {
                    nGrad.addColorStop(0, '#fff7ed');
                    nGrad.addColorStop(0.6, '#f6c7a6');
                    nGrad.addColorStop(1, '#c98e68');
                }
                ctx.fillStyle = nGrad;
                ctx.strokeStyle = lv >= 3 ? '#881337' : '#8b573c';
                ctx.lineWidth = 1.25 + lv * 0.24;

                ctx.beginPath();
                ctx.moveTo(-nRx * 0.45, -nRy * 1.05);
                ctx.quadraticCurveTo(nRx * 1.18, -nRy * 0.45, nRx * 1.05, nRy * 0.32);
                ctx.quadraticCurveTo(nRx * 0.55, nRy * 0.95, -nRx * 0.15, nRy * 0.78);
                ctx.quadraticCurveTo(-nRx * 0.95, nRy * 0.82, -nRx * 0.78, nRy * 0.12);
                ctx.closePath();
                ctx.fill(); ctx.stroke();

                // 鼻先のツヤハイライト
                ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
                ctx.beginPath();
                ctx.ellipse(nRx * 0.22, -nRy * 0.15, nRx * 0.26, nRy * 0.22, -0.3, 0, Math.PI * 2);
                ctx.fill();

                // 膨らんだ両鼻の穴（Lvに応じて大きくフガフガ開く！）
                const flare = 1 + (lv >= 2 ? Math.sin(t * 0.4) * 0.18 : 0);
                const holeR = (0.85 + lv * 0.72) * flare;
                ctx.fillStyle = '#2a0a0e';
                ctx.beginPath();
                ctx.ellipse(-nRx * 0.28, nRy * 0.42, holeR * 0.85, holeR * 0.62, -0.25, 0, Math.PI * 2);
                ctx.ellipse(nRx * 0.38,  nRy * 0.40, holeR * 0.95, holeR * 0.68, 0.25, 0, Math.PI * 2);
                ctx.fill();

                // Lv.2〜4：両鼻の穴から噴き出す怒りのサウナ鼻息スチーム!!
                if (lv >= 2 && !isDead) {
                    const puffCount = lv >= 4 ? 3 : (lv >= 3 ? 2 : 1);
                    for (let p = 0; p < puffCount; p++) {
                        const prog = ((t * 0.12 + p * 0.33) % 1);
                        const px = nRx * 0.45 + prog * (12 + lv * 6);
                        const py = nRy * 0.55 + prog * (7 + lv * 3) + Math.sin(t * 0.3 + p) * 2;
                        const pr = (2.4 + lv * 1.1) * (0.6 + prog * 0.7);
                        ctx.fillStyle = `rgba(255, 255, 255, ${(0.78 * (1 - prog)).toFixed(2)})`;
                        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
                    }
                }
            }
            ctx.restore();

            // 8. 顔周りの艶やかシースルー前髪＆優美なサイドおくれ毛（小顔＆美人仕上げ！）
            ctx.fillStyle = hairMainG;
            ctx.strokeStyle = '#241008';
            ctx.lineWidth = 1.05;
            // ふんわり分け目シースルー前髪
            ctx.beginPath();
            ctx.moveTo(-rx - 1.5, -5);
            ctx.quadraticCurveTo(-rx - 2.5, -ry - 4.5, 0.5, -ry - 4.0);
            ctx.quadraticCurveTo(rx + 2.5, -ry - 3.5, rx + 2.0, -5);
            ctx.lineTo(13.5, -10.5);
            ctx.quadraticCurveTo(10.0, -7.2, 7.2, -11.5);
            ctx.quadraticCurveTo(2.5, -7.0, -1.5, -12.0);
            ctx.quadraticCurveTo(-6.2, -7.2, -10.5, -11.0);
            ctx.lineTo(-14.5, -5.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 輪郭を美しく包む左右のサイド髪（おくれ毛）
            ctx.beginPath();
            ctx.moveTo(-rx - 1.2, -9);
            ctx.quadraticCurveTo(-rx - 3.2, 5, -rx + 2.5, 21.5);
            ctx.quadraticCurveTo(-rx + 5.2, 11, -rx + 2.8, -5);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(rx + 1.0, -9);
            ctx.quadraticCurveTo(rx + 2.5, 3, rx - 1.2, 16.5);
            ctx.quadraticCurveTo(rx - 3.0, 7, rx - 1.8, -6);
            ctx.closePath();
            ctx.fill();

            // 天使の輪・髪ツヤハイライト
            ctx.strokeStyle = 'rgba(255, 237, 213, 0.52)';
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-10.5, -16.8); ctx.quadraticCurveTo(-3.5, -19.2, 3.0, -17.6);
            ctx.moveTo(6.2, -16.8);   ctx.quadraticCurveTo(10.0, -16.2, 12.2, -14.2);
            ctx.stroke();

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const lv = getUnkoSwellLevel(fighter);
            const spec = getSwellSpec(lv);
            const breath = Math.sin(t * 0.13) * 1.8;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -66 : -90 + breath * 0.4;
            let torsoLean = 0.05;
            let lFootX = -16, lFootY = -5;
            let rFootX = 18,  rFootY = -5;
            // 腰に手を当てたしなやかな美人立ち＆前手で業務用タオルをスマートに保持
            let lHandX = -13, lHandY = -98 + breath * 0.6;
            let rHandX = 28,  rHandY = -114 + breath;

            if (pose === 'walk') {
                const cyc = t * 0.30;
                lFootX = -13 + Math.sin(cyc) * 20;
                rFootX = 15 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 8;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 8;
                lHandX = -14 - Math.sin(cyc) * 10;
                lHandY = -102;
                rHandX = 24 + Math.sin(cyc) * 10;
                rHandY = -112;
            } else if (pose === 'crouch') {
                torsoLean = 0.18;
                lHandX = -10; lHandY = -84;
                rHandX = 24;  rHandY = -94;
            } else if (pose === 'hit' || pose === 'dizzy') {
                torsoLean = -0.22; hipX = -6;
                lHandX = -22; lHandY = -124;
                rHandX = 14;  rHandY = -126;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                if (atkVar === 'lowHeavy') {
                    hipY = -62;
                    torsoLean = 0.25 * ext;
                    rFootX = 22 + ext * 52; rFootY = -8;
                    lHandX = -18; lHandY = -90;
                } else if (atkVar === 'fwdHeavy') {
                    torsoLean = 0.28 * ext;
                    rHandX = 32 + ext * 44; rHandY = -152 - ext * 16;
                    lHandX = -18; lHandY = -106;
                } else if (atkVar === 'special' || state.attackType === 'super') {
                    torsoLean = 0.34 * ext;
                    lHandX = -22; lHandY = -114;
                    rHandX = 18;  rHandY = -114;
                } else {
                    torsoLean = 0.26 * ext;
                    rHandX = 32 + ext * 54; rHandY = -126;
                    lHandX = -18; lHandY = -106;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 54;
            const shY = hipY - cosT * 54;

            // Lv.3〜4 修羅場スチームオーラ（足元＆周囲）
            if (lv >= 3 && pose !== 'ko') {
                const ag = ctx.createRadialGradient(0, -68, 12, 0, -68, lv >= 4 ? 86 : 68);
                ag.addColorStop(0, lv >= 4 ? 'rgba(244, 63, 94, 0.36)' : 'rgba(251, 113, 133, 0.24)');
                ag.addColorStop(0.65, 'rgba(255, 255, 255, 0.18)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.ellipse(0, -68, lv >= 4 ? 86 : 68, 86, 0, 0, Math.PI * 2); ctx.fill();
            }

            // 後ろ腕（逆関節防止 'backArm'・腰に手を添えた自然なシルエット）
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 26, 26, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 11, shY + 5, lElb.jx, lElb.jy, 8.6, 7.0, '#1e3a5f', '#0f172a');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 6.8, 5.4, '#f0c4a8', '#8b573c');
            ctx.fillStyle = '#f0c4a8';
            ctx.beginPath(); ctx.arc(lHandX, lHandY, 4.8, 0, Math.PI * 2); ctx.fill();

            // 脚（すっきりネイビー制服パンツ＋館内白スニーカー：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 7.5, hipY, lFootX, lFootY, 43, 42, 1, 'leg');
            const rKnee = H.solveIK(hipX + 7.5, hipY, rFootX, rFootY, 43, 42, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 7.5, hipY, lKnee.jx, lKnee.jy, 10.6, 8.2, '#172554', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 8.2, 6.4, '#172554', '#09090b');
            H.drawRoundedLimb(ctx, hipX + 7.5, hipY, rKnee.jx, rKnee.jy, 10.6, 8.2, '#1e3a8a', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 8.2, 6.4, '#1e3a8a', '#09090b');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#f8fafc';
                ctx.strokeStyle = '#fb7185';
                ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 22, 9, 3.5); ctx.fill(); ctx.stroke();
            });

            // 胴体（くびれのあるネイビー制服ポロ＋清楚な白襟＋おしゃれ白エプロン＋腰リボン）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            ctx.fillStyle = '#1e3a5f';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-16.5, -58);
            ctx.quadraticCurveTo(0, -63, 16.5, -58);
            ctx.quadraticCurveTo(13.5, -24, 15.5, 4);
            ctx.lineTo(-15.5, 4);
            ctx.quadraticCurveTo(-13.5, -24, -16.5, -58);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 清楚な白い襟
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(-9, -60); ctx.lineTo(0, -52); ctx.lineTo(9, -60);
            ctx.lineTo(6, -63); ctx.lineTo(-6, -63);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 白×水色のサウナスタッフエプロン（ウエスト絞りデザイン）
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-12.5, -45); ctx.lineTo(12.5, -45);
            ctx.lineTo(11.0, -14);  ctx.lineTo(15.5, 16);
            ctx.lineTo(-15.5, 16);  ctx.lineTo(-11.0, -14);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // コーラルピンクのエプロン腰帯
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(-12, -16, 24, 4.5);
            // 胸の温泉マーク「♨」
            ctx.fillStyle = '#f43f5e';
            ctx.font = '900 12.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('♨', 1, -26);

            // 腰のロッカーキー束（ジャラジャラ！）
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(-13.5, -6, 4.8, 0, Math.PI * 2); ctx.stroke();
            [-16, -12.5, -9].forEach((kx, idx) => {
                ctx.fillStyle = idx % 2 === 0 ? '#f43f5e' : '#38bdf8';
                ctx.fillRect(kx, -2, 3.6, 10);
            });

            // 頭部単一描画（目＆鼻が5段階リアルタイム巨大化！）
            state.drawFace(ctx, { x: 2, y: -64, scale: 1.04 });
            ctx.restore();

            // 前腕＆業務用バスタオル（攻撃時は鞭のようにしなる！）
            const rElb = H.solveIK(shX + 11, shY + 5, rHandX, rHandY, 26, 26, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 11, shY + 5, rElb.jx, rElb.jy, 8.8, 7.2, '#1e3a8a', '#0f172a');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 7.0, 5.6, '#fde2cf', '#8b573c');

            if (pose !== 'ko') {
                const isWhip = (pose === 'attack' && (atkVar === 'light' || atkVar === 'light2' || atkVar === 'light3' || atkVar === 'comboHeavy'));
                ctx.save();
                ctx.translate(rHandX, rHandY);
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#0ea5e9';
                ctx.lineWidth = 1.5;
                if (isWhip) {
                    ctx.beginPath();
                    ctx.moveTo(0, -4); ctx.quadraticCurveTo(32, -16, 66, -2);
                    ctx.lineTo(64, 7); ctx.quadraticCurveTo(30, -4, 0, 5);
                    ctx.closePath();
                    ctx.fill(); ctx.stroke();
                } else {
                    ctx.beginPath(); ctx.roundRect(-4, -2, 11, 24, 3); ctx.fill(); ctx.stroke();
                }
                ctx.restore();
            }
            ctx.fillStyle = '#fde2cf';
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 4.8, 0, Math.PI * 2); ctx.fill();

            // 崩し『修羅場の激怒鼻息・ロウリュ噴射』の直接鼻息スチーム！
            if (pose === 'attack' && atkVar === 'special' && af >= 9 && af <= 22) {
                const reach = 125 + lv * 32;
                const sw = spec.steamW * 0.65;
                const sg = ctx.createLinearGradient(22, -148, 22 + reach, -120);
                sg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
                sg.addColorStop(0.5, lv >= 2 ? 'rgba(251, 146, 60, 0.78)' : 'rgba(186, 230, 253, 0.78)');
                sg.addColorStop(1, 'rgba(244, 63, 94, 0)');
                ctx.fillStyle = sg;
                ctx.beginPath();
                ctx.moveTo(22, -152);
                ctx.lineTo(22 + reach, -152 - sw);
                ctx.arc(22 + reach, -134, sw, -Math.PI * 0.5, Math.PI * 0.5);
                ctx.lineTo(22, -140);
                ctx.closePath();
                ctx.fill();
            }

            // 頭上『目＆鼻 膨張Lv』バッジ（Lv.1以上で表示・左向き時反転補正）
            if (pose !== 'ko' && lv >= 1) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - (136 + lv * 4));
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = lv >= 4 ? 148 : 122;
                ctx.fillStyle = lv >= 4 ? 'rgba(136, 19, 55, 0.94)' : 'rgba(15, 23, 42, 0.90)';
                ctx.strokeStyle = lv >= 4 ? '#fde047' : '#f43f5e';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = lv >= 4 ? '#fef08a' : '#fda4af';
                ctx.font = '900 8.8px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(spec.label, 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

                drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            if (effect.kind === 'saunaSupplyProj') {
                const kind = (effect.data && effect.data.kind) || 'bucket';
                drawSaunaSupplyProp(ctx, 0, 0, f * 0.28, kind);
            } else if (effect.kind === 'unkoInfernoSuper') {
                // 超必殺『目力＆巨大鼻息・修羅場インフェルノ』(worldSpace)
                const lv = (effect.data && typeof effect.data.lv === 'number') ? effect.data.lv : 0;
                const spec = getSwellSpec(lv);
                const dir = effect.facing || 1;
                const sx = effect.x;
                const sy = effect.y;
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const fade = f > 38 ? Math.max(0, 1 - (f - 38) / 10) : 1;

                ctx.save();
                ctx.globalAlpha = fade;

                // ① 目力レーザー（上段：黄金〜真紅の極太眼光ビーム！）
                if (f >= 6 && f <= 40) {
                    const bxEnd = dir > 0 ? W + 30 : -30;
                    const br = spec.beamR;
                    const eyeY = sy - 156;
                    const bg = ctx.createLinearGradient(0, eyeY - br, 0, eyeY + br);
                    bg.addColorStop(0, 'rgba(244, 63, 94, 0)');
                    bg.addColorStop(0.25, 'rgba(244, 63, 94, 0.85)');
                    bg.addColorStop(0.5, '#ffffff');
                    bg.addColorStop(0.75, 'rgba(250, 204, 21, 0.85)');
                    bg.addColorStop(1, 'rgba(244, 63, 94, 0)');
                    ctx.fillStyle = bg;
                    ctx.fillRect(Math.min(sx, bxEnd), eyeY - br, Math.abs(bxEnd - sx), br * 2);

                    // ② 巨大鼻息・暴風ロウリュ砲（中下段：極太白熱スチーム＆木桶嵐！）
                    const noseY = sy - 118;
                    const sr = spec.steamW * 0.72;
                    const sg = ctx.createLinearGradient(0, noseY - sr, 0, noseY + sr);
                    sg.addColorStop(0, 'rgba(186, 230, 253, 0)');
                    sg.addColorStop(0.3, 'rgba(255, 255, 255, 0.82)');
                    sg.addColorStop(0.65, 'rgba(251, 146, 60, 0.72)');
                    sg.addColorStop(1, 'rgba(251, 146, 60, 0)');
                    ctx.fillStyle = sg;
                    ctx.fillRect(Math.min(sx, bxEnd), noseY - sr, Math.abs(bxEnd - sx), sr * 2);

                    // 暴風に乗って飛んでいく横流しサウナ備品×4
                    for (let k = 0; k < 4; k++) {
                        const dist = ((f * 26 + k * 145) % 560) + 40;
                        const px = sx + dir * dist;
                        const py = noseY + Math.sin(f * 0.4 + k * 1.6) * (sr * 0.55);
                        drawSaunaSupplyProp(ctx, px, py, f * 0.35 + k, k % 2 === 0 ? 'bucket' : 'shampoo');
                    }
                }

                // 画面上部・上司からの怒りの着信バナー！
                ctx.fillStyle = 'rgba(136, 19, 55, 0.92)';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(W * 0.5 - 240, 56, 480, 44, 10); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 18px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(
                    lv >= 4 ? '📞🔥 デカ目＆巨大鼻MAX・修羅場インフェルノ!! (最大出力)' : `📞♨️ 目力＆巨大鼻息インフェルノ!! (膨張Lv.${lv})`,
                    W * 0.5, 84
                );
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const lv = getUnkoSwellLevel(fighter);
            const spec = getSwellSpec(lv);
            const cs = fighter.customState || (fighter.customState = { lastAnnouncedLv: 0, steamCounterCd: 0, propToggle: 0 });

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                unkoAudio.playTowelWhip(moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainFwd');
                if (moveKey === 'chainLow') unkoAudio.playBucketThrow();
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                if (moveKey === 'comboFinish') unkoAudio.playNoseSteamBlast(lv); else unkoAudio.playBucketThrow();
            } else if (moveKey === 'heavy') {
                unkoAudio.playBucketThrow();
                const kind = (cs.propToggle % 2 === 0) ? 'bucket' : 'shampoo';
                cs.propToggle = (cs.propToggle || 0) + 1;
                battleCtx.spawnCallout(kind === 'bucket' ? '🪣 横流し木桶・全力返却!!' : '🧴 業務用シャンプー投げ返し!!', fighter.x, fighter.y - 205, '#fb7185');
                battleCtx.spawnProjectile({
                    kind: 'saunaSupplyProj',
                    name: '横流し備品・全力投げ返し',
                    delayFrames: 6,
                    y: fighter.y - 120,
                    speed: 13.6 + lv * 0.7,
                    vy: -1.4,
                    gravity: 0.14,
                    radius: 32,
                    hitHeight: 108,
                    damage: Math.round(114 * (1 + lv * 0.04)),
                    hitLevel: 'high',
                    data: { kind }
                });
            } else if (moveKey === 'lowHeavy') {
                unkoAudio.playTowelWhip(false);
                battleCtx.spawnCallout('♨️ 濡れサウナマット足払い!!', fighter.x, fighter.y - 195, '#38bdf8');
            } else if (moveKey === 'fwdHeavy') {
                unkoAudio.playBucketThrow();
                battleCtx.spawnCallout('🔑 ロッカーキー束アッパー!!', fighter.x, fighter.y - 205, '#fde047');
            } else if (moveKey === 'special') {
                unkoAudio.playNoseSteamBlast(lv);
                battleCtx.spawnCallout(lv >= 2 ? `👃🔥 激怒鼻息ロウリュ!! (膨張Lv.${lv}・火傷!)` : '👃💨 修羅場の激怒鼻息・ロウリュ噴射!!', fighter.x, fighter.y - 215, lv >= 2 ? '#fb923c' : '#bae6fd');
                if (lv >= 2 && opponent && opponent.hp > 0 && opponent.id !== 'matron' && Math.abs(opponent.x - fighter.x) <= 280 + lv * 22 && (opponent.x - fighter.x) * dir >= -25) {
                    opponent.burnTimer = Math.max(opponent.burnTimer || 0, 140 + lv * 25);
                }
            } else if (moveKey === 'super') {
                cs.activeSuperLv = lv;
                unkoAudio.playIntercomInferno(lv);
                battleCtx.flashScreen(lv >= 3 ? '#f43f5e' : '#fef08a', 10 + lv * 2);
                battleCtx.shakeScreen(12 + lv * 3, 10 + lv * 3);
                battleCtx.spawnCallout(
                    lv >= 4 ? '👁️👃🔥 デカ目＆巨大鼻MAX・修羅場インフェルノ!!' : `👁️👃⚡ 目力＆巨大鼻息インフェルノ (Lv.${lv})!!`,
                    fighter.x, fighter.y - 235, lv >= 3 ? '#fef08a' : '#fda4af'
                );

                battleCtx.spawnEffect({
                    kind: 'unkoInfernoSuper',
                    x: fighter.x + dir * 24,
                    y: fighter.y,
                    facing: dir,
                    life: 48,
                    worldSpace: true,
                    data: { lv },
                    onUpdate(fx, ctx2) {
                        const hitFrames = [8, 14, 20, 26, 33];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -30;
                            const maxReach = 540 + lv * 65;
                            if (inFront && Math.abs(opponent.x - fighter.x) <= maxReach) {
                                const isFinal = (fx.frame === 33);
                                fighter.hasHit = true;
                                const rawBase = isFinal ? 122 : 48;
                                if (isFinal) {
                                    unkoAudio.playNoseSteamBlast(lv);
                                    ctx2.flashScreen('#fda4af', 10);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#f43f5e', '#fef08a', 195 + lv * 18, 8, 18);
                                    if (opponent.id !== 'matron') opponent.burnTimer = Math.max(opponent.burnTimer || 0, 180);
                                }
                                ctx2.shakeScreen(isFinal ? (18 + lv * 3) : 7, isFinal ? (14 + lv * 3) : 6);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, isFinal ? '#fef08a' : '#fb7185', isFinal ? 26 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '上司着信＆修羅場インフェルノ' : '目力＆巨大鼻息ロウリュ',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: Math.round(rawBase * spec.dmgMult),
                                    hitstun: isFinal ? 44 : 16,
                                    pushback: isFinal ? (28 + lv * 3) : 5,
                                    launchVy: isFinal ? -12.5 : -2.5,
                                    meterGain: 0,
                                    hitLevel: 'mid',
                                    isSuper: isFinal,
                                    isSuperIntermediate: !isFinal,
                                    causesKnockdown: isFinal
                                });
                            }
                        }
                    }
                });
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            const lv = getUnkoSwellLevel(fighter);
            const cs = fighter.customState || (fighter.customState = { lastAnnouncedLv: 0, steamCounterCd: 0 });
            const opponent = battleCtx.opponent;
            // Lv.4 MAX時：被弾すると怒りの鼻息スチームで近距離の相手を軽く押し返す（CT2.5秒）
            if (lv >= 4 && (cs.steamCounterCd || 0) <= 0 && opponent && opponent.hp > 0 && opponent.id !== 'matron' && Math.abs(opponent.x - fighter.x) <= 160) {
                cs.steamCounterCd = 150;
                unkoAudio.playNoseSteamBlast(4);
                opponent.vx = (opponent.x >= fighter.x ? 1 : -1) * 11.5;
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 125, '#ffffff', '#f43f5e', 120, 5, 14);
                battleCtx.spawnCallout('👃💨 巨大鼻息・反撃スチーム!!', fighter.x, fighter.y - 215, '#fde047');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { lastAnnouncedLv: 0, steamCounterCd: 0 });
            if ((cs.steamCounterCd || 0) > 0) cs.steamCounterCd--;

            const lv = getUnkoSwellLevel(fighter);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            if (playing && fighter.hp > 0) {
                if (lv > (cs.lastAnnouncedLv || 0)) {
                    cs.lastAnnouncedLv = lv;
                    unkoAudio.playNoseSteamBlast(lv);
                    if (lv === 4) {
                        battleCtx.flashScreen('#fda4af', 10);
                        battleCtx.shakeScreen(15, 11);
                        battleCtx.spawnImpactRing(fighter.x, fighter.y - 120, '#f43f5e', '#fef08a', 190, 7, 18);
                        battleCtx.spawnCallout('🔥👁️👃 デカ目＆巨大鼻MAX (Lv.4)!! 修羅場限界突破!!', fighter.x, fighter.y - 230, '#fef08a');
                    } else if (lv >= 2) {
                        battleCtx.spawnCallout(`👁️👃 目＆鼻が巨大化!! (膨張Lv.${lv})`, fighter.x, fighter.y - 215, '#fb7185');
                    }
                } else if (lv < (cs.lastAnnouncedLv || 0)) {
                    cs.lastAnnouncedLv = lv;
                }
            }

            // 膨張Lvに応じた攻撃力・速度・ゲージ補正
            const baseAtk = fighter.baseAtkMult || 1.06;
            const atkBonus = lv >= 4 ? 0.18 : (lv >= 3 ? 0.15 : (lv >= 2 ? 0.08 : 0));
            fighter.atkMult = Number((baseAtk * (1 + atkBonus)).toFixed(3));

            if (lv >= 1 && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                const spdBoost = lv >= 3 ? 0.12 : 0.05;
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * spdBoost));
            }
            if (lv >= 3 && playing && fighter.hp > 0) {
                if (lv >= 4 && fighter.meter < 100) fighter.meter = Math.min(100, fighter.meter + 0.085);
                if (fighter.animTime % 12 === 0) {
                    battleCtx.pushParticle({
                        x: fighter.x + (fighter.facing || 1) * 18,
                        y: fighter.y - 142,
                        vx: (fighter.facing || 1) * (1.8 + lv * 0.4),
                        vy: -1.2 - Math.random() * 1.2,
                        color: 'rgba(255, 255, 255, 0.78)',
                        size: 4 + lv,
                        life: 16
                    });
                }
            }
        }
    });
})();
