'use strict';
/**
 * シナリオモード第2弾『深夜病棟・インシデント24時』最終ボス＆クリア報酬キャラ：
 * 終末執刀医・ドクター・ペスト（PLAGUE-MD）(drpest)
 * - 解放条件：シナリオモード第2弾『深夜病棟・インシデント24時』全7話クリアでプレイアブル解放！
 * - 見た目：カラス嘴の漆黒ペストマスク・蛍光緑（覚醒時は血紅）の丸ガラスゴーグル・広つば黒医師帽・
 *   血と薬液の滲んだ漆黒外科コート・胸のアンプル帯・背中から伸びる4本（覚醒時は6本！）の銀色手術アーム
 *   （大型骨鋸・極大メス・毒液点滴タンク・カラス籠）を操る禁忌の終末執刀医！
 * - 固有スキル①『疫病カラス群＆外科医の冷徹アーマー』：
 *   強・下強・崩しで疫病カラスや禁忌毒霧を放ち、毒スリップや瘴気鈍化を付与！
 *   さらにクールダウン付きの『外科医の冷徹アーマー』で軽打撃（80ダメ未満・非ダウン）ののけぞりを耐える！
 * - 固有スキル②『トリアージ・オペ（HP40%以下ピンチ覚醒）』：
 *   ゴーグルが血紅に発光し、背後アームが4本➔6本へ展開！攻撃力+16%・超必殺ゲージ自動増加・
 *   攻撃ヒット時に生体吸収（+22 HP回復）＆疫病カラスが血紅強化！
 * - 必殺技群：
 *   ・弱／連携：高速メス連切開 ➔ 骨鋸クロス斬り ➔ 四腕同時執刀
 *   ・強：疫病カラス群（ペスト・スウォーム）（3羽の疫病カラスが波状飛行＆状態異常付与！）
 *   ・→＋強：骨鋸ジェット・突貫切開（回転大型骨鋸で踏み込む中段クラッシュ！）
 *   ・↓＋強：禁忌アンプル・毒霧散布（相手足元へ疫病フラスコ投下＆毒霧噴出！）
 *   ・崩：外科用クランプ・強制摘出（巨大鉗子でガード粉砕＆HP吸収+45！）
 *   ・超必殺：緊急全摘出『パンデミック・オペ』（無影灯手術室暗転＆心電図＋6本アーム乱舞＆カラス大群！）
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

    const pestAudio = {
        // 鋭利なメスの金属閃音
        playScalpelSlash(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = heavy ? 'sawtooth' : 'triangle';
            o.frequency.setValueAtTime(heavy ? 1860 : 2400, now);
            o.frequency.exponentialRampToValueAtTime(heavy ? 320 : 640, now + (heavy ? 0.22 : 0.11));
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(heavy ? 0.16 : 0.11, now + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.13));
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + (heavy ? 0.26 : 0.15));
        },
        // 疫病カラスの不気味な鳴き声「カァァッ！」
        playCrowCaw() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [0, 0.11].forEach((d, idx) => {
                const o = ac.createOscillator();
                const filt = ac.createBiquadFilter();
                const g = ac.createGain();
                o.type = 'sawtooth';
                const f0 = idx === 0 ? 520 : 460;
                o.frequency.setValueAtTime(f0, now + d);
                o.frequency.linearRampToValueAtTime(f0 * 0.72, now + d + 0.16);
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(1250, now + d);
                filt.Q.setValueAtTime(2.6, now + d);
                g.gain.setValueAtTime(0.001, now + d);
                g.gain.linearRampToValueAtTime(0.16, now + d + 0.015);
                g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.18);
                o.connect(filt); filt.connect(g); g.connect(ac.destination);
                o.start(now + d); o.stop(now + d + 0.20);
            });
        },
        // 回転骨鋸＆アンプル粉砕音
        playBoneSaw(longMode) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const dur = longMode ? 0.36 : 0.20;
            const o = ac.createOscillator();
            const lfo = ac.createOscillator();
            const lfoG = ac.createGain();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(190, now);
            o.frequency.linearRampToValueAtTime(340, now + dur * 0.5);
            o.frequency.linearRampToValueAtTime(140, now + dur);
            lfo.type = 'square';
            lfo.frequency.setValueAtTime(36, now);
            lfoG.gain.setValueAtTime(45, now);
            lfo.connect(lfoG); lfoG.connect(o.frequency);
            g.gain.setValueAtTime(0.15, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            o.connect(g); g.connect(ac.destination);
            o.start(now); lfo.start(now);
            o.stop(now + dur + 0.02); lfo.stop(now + dur + 0.02);
        },
        // 心電図フラットライン警告音「ピーーーー…」＋覚醒ファンファーレ
        playFlatlineAlarm() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [0, 0.12, 0.24].forEach((d, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(idx === 2 ? 1760 : 1320, now + d);
                const len = idx === 2 ? 0.45 : 0.08;
                g.gain.setValueAtTime(0.15, now + d);
                g.gain.exponentialRampToValueAtTime(0.001, now + d + len);
                o.connect(g); g.connect(ac.destination);
                o.start(now + d); o.stop(now + d + len + 0.02);
            });
        }
    };

    function isTriageAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.triageAwakened);
    }

    // 疫病カラス描画
    function drawPlagueCrow(ctx, x, y, scale, t, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        const flap = Math.sin((t || 0) * 0.48) * 14;

        // 瘴気トレイル
        const g = ctx.createRadialGradient(-8, 0, 2, -8, 0, 24);
        g.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.55)' : 'rgba(16, 185, 129, 0.52)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(-8, 0, 24, 0, Math.PI * 2); ctx.fill();

        // 漆黒の翼（羽ばたき）
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = awak ? '#ef4444' : '#34d399';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-4, -2);
        ctx.quadraticCurveTo(-18, -22 + flap, -28, -6 + flap);
        ctx.quadraticCurveTo(-12, 4, -4, 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // カラス本体＆嘴
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 6.5, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(22, 0); ctx.lineTo(10, 3.5); ctx.closePath(); ctx.fill();
        // 妖しく光る眼
        ctx.fillStyle = awak ? '#fef08a' : '#4ade80';
        ctx.beginPath(); ctx.arc(7, -2, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 機械式手術アーム（背中から伸びる銀色ロボットアーム＋先端器具）
    function drawSurgicalMechArm(ctx, sx, sy, ex, ey, hx, hy, tool, t, awak) {
        ctx.save();
        // 金属フレーム関節
        H.drawRoundedLimb(ctx, sx, sy, ex, ey, 6.2, 5.2, '#475569', '#0f172a');
        H.drawRoundedLimb(ctx, ex, ey, hx, hy, 5.2, 4.2, '#94a3b8', '#0f172a');
        // 関節リベット発光
        ctx.fillStyle = awak ? '#ef4444' : '#10b981';
        ctx.beginPath(); ctx.arc(ex, ey, 3.6, 0, Math.PI * 2); ctx.fill();

        const ang = Math.atan2(hy - ey, hx - ex);
        ctx.translate(hx, hy);
        ctx.rotate(ang);

        if (tool === 'saw') {
            // 回転大型骨鋸（サーキュラーソー）
            ctx.save();
            ctx.translate(12, 0);
            ctx.rotate((t || 0) * 0.42);
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = awak ? '#ef4444' : '#334155';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let i = 0; i < 16; i++) {
                const a = (Math.PI * 2 * i) / 16;
                const r = i % 2 === 0 ? 15 : 10.5;
                const px = Math.cos(a) * r, py = Math.sin(a) * r;
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = awak ? '#dc2626' : '#0f172a';
            ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        } else if (tool === 'scalpel') {
            // 極大外科メス
            ctx.fillStyle = '#cbd5e1';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.3;
            ctx.fillRect(0, -2.5, 12, 5);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(12, -3); ctx.lineTo(36, -1); ctx.quadraticCurveTo(28, 7, 12, 4);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            if (awak) {
                ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
                ctx.fillRect(16, -1.5, 14, 3);
            }
        } else if (tool === 'syringe') {
            // 巨大毒液注射器
            ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.roundRect(0, -5, 20, 10, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = awak ? '#ef4444' : '#10b981';
            ctx.fillRect(5, -3.5, 13, 7);
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(36, 0); ctx.stroke();
        } else if (tool === 'clamp') {
            // 外科用巨大鉗子（クランプ）
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -10, 24, -4);
            ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, 10, 24, 4);
            ctx.stroke();
        } else {
            // レーザーメス（覚醒時追加アーム）
            ctx.fillStyle = '#18181b';
            ctx.fillRect(0, -3.5, 12, 7);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(38, 0); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(36, 0); ctx.stroke();
        }

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'drpest',
        name: 'ドクター・ペスト',
        title: '🐦‍⬛ 終末執刀医 (PLAGUE-MD)',
        type: 'boss',
        rawTypeLabel: '疫病医・手術アーム＆カラス群',
        color: '#10b981',
        subColor: '#ef4444',
        cardColorClass: 'text-emerald-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオモード第2弾『深夜病棟・インシデント24時』全7話クリアで解放',
        rumorHint: '深夜病棟シナリオ（SAYURI・成金院長・Dr.レントゲン・パルスロボ集結で解禁）の最上階に潜む最古の終末執刀医。撃破でプレイアブル解放されるらしい…',
        desc: '4〜6本手術アーム・疫病カラス3WAY・毒霧＆トリアージ吸収覚醒',
        summary: 'シナリオ第2弾『深夜病棟・インシデント24時』最終ボス！背後の機械手術アームと疫病カラス群で毒・鈍化を与え、冷徹アーマーで軽打撃を耐える！HP40%以下で『トリアージ・オペ覚醒』し6本アーム展開＆ヒット時HP吸収！',

        headRx: 18,
        headRy: 20,
        portraitScale: 0.90,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1500,
            atk: 1.24,
            speed: 5.9,
            cpuSpeed: 5.5,
            mtr: 1.20,
            jumpVy: -16.4,
            hpStep: 92,
            atkStep: 9,
            mtrStep: 10
        },

        moves: {
            light: {
                name: '高速メス連切開',
                cmd: '弱（銀色手術アーム高速斬り!）',
                attr: 'high',
                damage: 60,
                range: 196,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 3.0, hitstun: 17, pushback: 10
            },
            light2: {
                name: '骨鋸クロス斬り',
                attr: 'mid',
                damage: 68,
                range: 214,
                startup: 5, active: 7, recovery: 7
            },
            light3: {
                name: '四腕同時執刀（緊急縫合）',
                attr: 'mid',
                damage: 102,
                range: 238,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '緊急摘出スラッシュ',
                attr: 'mid',
                damage: 142,
                range: 250,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '疫病カラス群（ペスト・スウォーム）',
                cmd: '強（3羽カラス弾幕＆毒/鈍化!）',
                attr: 'high',
                damage: 136,
                range: 315,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '骨鋸ジェット・突貫切開',
                cmd: '→＋強（回転骨鋸の高速中段突進!）',
                attr: 'mid',
                damage: 150,
                range: 270,
                startup: 9, active: 10, recovery: 14,
                lungeSpeed: 15.6, hitstun: 26, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: '禁忌アンプル・毒霧散布',
                cmd: '↓＋強（足元毒霧フラスコ＆瘴気呪詛!）',
                attr: 'low',
                damage: 124,
                range: 355,
                startup: 10, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 26, pushback: 12,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '外科用クランプ・強制摘出',
                cmd: '崩しボタン（巨大鉗子粉砕＆HP+45吸収!）',
                attr: 'break',
                damage: 166,
                range: 275,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.2, hitstun: 30, pushback: 26,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '緊急全摘出『パンデミック・オペ』',
                cmd: '超必殺（無影灯手術室＆6腕乱舞＋カラス大群!!）',
                attr: 'super',
                damage: 360,
                range: 490,
                startup: 8, active: 28, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 36,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        createCustomState() {
            return {
                triageAwakened: false,
                pestArmorCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.x || 0;
            const hy = headInfo.y || 0;
            const sc = headInfo.scale || 1;
            const awak = isTriageAwakened(fighter);
            const isAtk = faceState === 'attack' || faceState === 'win';
            const isHit = faceState === 'hit' || faceState === 'ko';

            ctx.save();
            ctx.translate(hx, hy);
            ctx.scale(sc, sc);

            // ポートレート用の毒霧グロー
            if (sc <= 0.96) {
                const bg = ctx.createRadialGradient(0, -2, 4, 0, -2, 28);
                bg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.55)' : 'rgba(16, 185, 129, 0.50)');
                bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(0, -2, 28, 0, Math.PI * 2); ctx.fill();
            }

            // 漆黒のレザーフード＆襟
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(-2, 2, 16.5, 18.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // カラス嘴のペストマスク本体（特徴的な長い湾曲くちばし！）
            const maskG = ctx.createLinearGradient(-12, -10, 26, 14);
            maskG.addColorStop(0, '#334155');
            maskG.addColorStop(0.55, '#1e293b');
            maskG.addColorStop(1, '#09090b');
            ctx.fillStyle = maskG;
            ctx.strokeStyle = awak ? '#f87171' : '#94a3b8';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-10, -8);
            ctx.quadraticCurveTo(6, -12, 16, -2);
            ctx.quadraticCurveTo(26, 4, 28, 12);
            ctx.quadraticCurveTo(14, 15, 2, 13);
            ctx.quadraticCurveTo(-10, 12, -12, 0);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 嘴の縫い目ステッチ＆真鍮リベット
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(6, 1); ctx.quadraticCurveTo(16, 5, 25, 10);
            ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(10, 3, 1.3, 0, Math.PI * 2); ctx.arc(17, 6.5, 1.3, 0, Math.PI * 2); ctx.fill();

            // 発光する丸ガラスゴーグル（通常：蛍光エメラルド ／ 覚醒時：血紅クリムゾン！）
            const eyeGlow = isHit ? '#38bdf8' : (awak ? '#ef4444' : '#10b981');
            const eyeCore = isHit ? '#e0f2fe' : (awak ? '#fef08a' : '#a7f3d0');
            ctx.fillStyle = '#020617';
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(3.5, -2.5, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = eyeGlow;
            ctx.beginPath(); ctx.arc(3.5, -2.5, 4.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = eyeCore;
            ctx.beginPath(); ctx.arc(4.8, -3.5, isAtk || awak ? 2.2 : 1.6, 0, Math.PI * 2); ctx.fill();
            // 反対側のゴーグル端
            ctx.fillStyle = eyeGlow;
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(12.2, -3.0, 2.8, 4.4, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 広つば黒ペスト医師帽＋紅十字エンブレム
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = awak ? '#ef4444' : '#64748b'; ctx.lineWidth = 1.4;
            // つば
            ctx.beginPath(); ctx.ellipse(0, -13.5, 22, 4.8, -0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // クラウン
            ctx.beginPath();
            ctx.moveTo(-13, -14); ctx.lineTo(-10, -28); ctx.quadraticCurveTo(0, -31, 10, -28); ctx.lineTo(13, -14);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 銀バンド＆紅十字
            ctx.fillStyle = awak ? '#dc2626' : '#10b981';
            ctx.fillRect(-11.5, -18, 23, 3.2);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(-1.5, -26.5, 3, 7.5);
            ctx.fillRect(-3.8, -24.2, 7.6, 3);

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = (fighter && fighter.attackVariant) || '';
            const atkType = (fighter && fighter.attackType) || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isTriageAwakened(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -14);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 78);
            }

            const breath = pose === 'ko' ? 0 : Math.sin(t * 0.1) * 2.2;
            let hipX = 0;
            let hipY = pose === 'crouch' ? -64 : (-86 + breath);
            let torsoLean = pose === 'walk' ? 0.10 : (pose === 'attack' ? 0.16 : 0.04);

            const walkSw = pose === 'walk' ? Math.sin(t * 0.26) * 16 : 0;
            let lFootX = -18 + walkSw, lFootY = 0;
            let rFootX = 20 - walkSw, rFootY = 0;
            if (pose === 'jump') { lFootX = -14; lFootY = -12; rFootX = 16; rFootY = -6; }

            let lHandX = -20, lHandY = hipY - 26 + breath;
            let rHandX = 24, rHandY = hipY - 34 + breath;

            if (pose === 'guard') {
                rHandX = 18; rHandY = hipY - 46;
                lHandX = 8;  lHandY = hipY - 36;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 16) ? 1 : 0.35;
                rHandX = 26 + ext * 38;
                rHandY = hipY - 38 - ext * 10;
                lHandX = -18 + ext * 12;
                lHandY = hipY - 22;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 54, shY = hipY - cosT * 54;

            // ① 足元の手術室無影灯スポット＆瘴気オーラ
            if (pose !== 'ko') {
                const sg = ctx.createRadialGradient(0, 0, 8, 0, 0, awak ? 82 : 62);
                sg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.42)' : 'rgba(16, 185, 129, 0.36)');
                sg.addColorStop(0.65, awak ? 'rgba(127, 29, 29, 0.22)' : 'rgba(6, 78, 59, 0.16)');
                sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = sg;
                ctx.beginPath(); ctx.ellipse(0, 0, awak ? 82 : 62, 14, 0, 0, Math.PI * 2); ctx.fill();
            }

            // ② 背後から伸びる機械式手術ロボットアーム（通常4本 ／ 覚醒時6本！）
            if (pose !== 'ko') {
                const sway = Math.sin(t * 0.12) * 8;
                const ext = (pose === 'attack' && af >= 3 && af <= 16) ? 1 : 0;
                const armReach = ext * 68;
                // 奥側アーム（骨鋸＆毒液注射器）
                drawSurgicalMechArm(ctx, shX - 10, shY - 6, shX - 48, shY - 36 + sway, shX - 72 + armReach * 0.4, shY - 10 - sway, 'syringe', t, awak);
                drawSurgicalMechArm(ctx, shX - 6, shY - 12, shX + 18, shY - 56 - sway * 0.5, shX + 54 + armReach, shY - 46 + sway * 0.5, 'saw', t, awak);
                // 覚醒時は追加レーザーメス2本展開！
                if (awak) {
                    drawSurgicalMechArm(ctx, shX - 12, shY - 18, shX - 42, shY - 68, shX - 14 + armReach * 0.8, shY - 82 + sway, 'laser', t, true);
                    drawSurgicalMechArm(ctx, shX + 6, shY - 16, shX + 46, shY - 72, shX + 78 + armReach, shY - 68 - sway, 'laser', t, true);
                }
            }

            // ③ 後ろ腕（後ろ曲げIK固定で関節破綻ゼロ！）
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 27, 27, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 11, shY + 5, lElb.jx, lElb.jy, 9.2, 7.6, '#1e293b', '#09090b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 7.6, 6.2, '#0f172a', '#09090b');
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.arc(lHandX, lHandY, 5.6, 0, Math.PI * 2); ctx.fill();

            // ④ 脚（漆黒の外科ブーツ＆スラックス）
            const lKnee = H.solveIK(hipX - 8, hipY, lFootX, lFootY - 10, 44, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 8, hipY, rFootX, rFootY - 10, 44, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 8, hipY, lKnee.jx, lKnee.jy, 11.5, 9.2, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY - 8, 9.2, 7.5, '#09090b', '#020617');
            H.drawRoundedLimb(ctx, hipX + 8, hipY, rKnee.jx, rKnee.jy, 11.5, 9.2, '#27272a', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY - 8, 9.2, 7.5, '#18181b', '#020617');
            [[lFootX, lFootY], [rFootX, rFootY]].forEach(([fx, fy]) => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(fx - 10, fy - 12, 26, 12, 3); ctx.fill(); ctx.stroke();
            });

            // ⑤ 胴体（ボロボロの血濡れ漆黒医師ロングコート＋蛍光緑アンプル帯）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 翻るボロボロコート裾
            const coatG = H.cGrad(ctx, awak ? 'pest_coat_a' : 'pest_coat', 'linear', [-24, -60, 26, 62], awak
                ? [[0, '#1e1b2e'], [0.55, '#270a14'], [1, '#09090b']]
                : [[0, '#334155'], [0.55, '#1e293b'], [1, '#09090b']]);
            ctx.fillStyle = coatG;
            ctx.strokeStyle = awak ? '#ef4444' : '#475569';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(-20, -58); ctx.lineTo(20, -58);
            ctx.lineTo(28, 56); ctx.lineTo(14, 46); ctx.lineTo(2, 60); ctx.lineTo(-12, 48); ctx.lineTo(-28, 58);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 白い血濡れ外科エプロン中央＆斜め掛けアンプル帯
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(-10, -48, 20, 62);
            ctx.fillStyle = 'rgba(185, 28, 28, 0.58)';
            ctx.beginPath(); ctx.ellipse(3, -16, 8, 12, 0.25, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(-18, -52); ctx.lineTo(18, -10); ctx.stroke();
            [-10, -2, 6, 14].forEach((ax, i) => {
                ctx.fillStyle = awak ? '#ef4444' : '#10b981';
                ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1;
                ctx.fillRect(ax - 2, -45 + i * 9, 4.5, 11);
                ctx.strokeRect(ax - 2, -45 + i * 9, 4.5, 11);
            });

            // ⑥ 頭部（drawFace呼び出し）
            ctx.save();
            ctx.translate(2, -70);
            ctx.rotate(pose === 'attack' ? 0.08 : Math.sin(t * 0.07) * 0.04);
            state.drawFace(ctx, { x: 0, y: 0, scale: 1.05 });
            ctx.restore();
            ctx.restore();

            // ⑦ 前腕＆手前の手術アーム（極大メス＆巨大鉗子）
            const rElb = H.solveIK(shX + 10, shY + 5, rHandX, rHandY, 27, 27, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 10, shY + 5, rElb.jx, rElb.jy, 9.5, 7.8, '#334155', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 7.8, 6.4, '#18181b', '#09090b');
            // 手持ちの銀色ランタン杖／メス
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 5.8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(rHandX, rHandY); ctx.lineTo(rHandX + 26, rHandY - 12); ctx.stroke();

            if (pose !== 'ko') {
                const sway2 = Math.cos(t * 0.13) * 7;
                const ext2 = (pose === 'attack' && af >= 3 && af <= 16) ? 1 : 0;
                const toolFront = (atkType === 'special' || atkVar === 'special') ? 'clamp' : 'scalpel';
                drawSurgicalMechArm(ctx, shX + 8, shY - 4, shX + 40, shY - 26 + sway2, shX + 68 + ext2 * 78, shY - 6 - sway2, toolFront, t, awak);
                drawSurgicalMechArm(ctx, shX - 12, shY + 2, shX - 42, shY + 22 - sway2, shX - 24 + ext2 * 64, shY + 38 + sway2, 'clamp', t, awak);
            }

            // 頭上覚醒バッジ（反転補正）
            if (awak && pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX, hipY - 126);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(45, 5, 12, 0.94)';
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-72, -8, 144, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fca5a5';
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🐦‍⬛🩸 トリアージ・オペ (6腕吸収)', 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'plagueCrowProj') {
                drawPlagueCrow(ctx, 0, Math.sin(f * 0.35) * 8, awak ? 1.32 : 1.15, f, awak);
            } else if (effect.kind === 'toxicAmpouleCloud') {
                // ↓＋強：足元の禁忌アンプル毒霧噴出！(worldSpace)
                const gY = effect.y;
                const lockPhase = f < 9;
                if (lockPhase) {
                    const p = f / 9;
                    ctx.strokeStyle = awak ? '#ef4444' : '#10b981';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.ellipse(effect.x, gY - 4, 66 * (1.2 - p * 0.25), 14, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    // 落下する蛍光緑フラスコ
                    ctx.fillStyle = awak ? '#ef4444' : '#10b981';
                    ctx.beginPath(); ctx.arc(effect.x, gY - 190 * (1 - p), 9, 0, Math.PI * 2); ctx.fill();
                } else {
                    const fade = Math.max(0, 1 - (f - 9) / 20);
                    const rad = 72 + (f - 9) * 2.2;
                    const cg = ctx.createRadialGradient(effect.x, gY - 40, 8, effect.x, gY - 40, rad);
                    cg.addColorStop(0, awak ? `rgba(239, 68, 68, ${(0.85 * fade).toFixed(2)})` : `rgba(52, 211, 153, ${(0.85 * fade).toFixed(2)})`);
                    cg.addColorStop(0.6, awak ? `rgba(127, 29, 29, ${(0.55 * fade).toFixed(2)})` : `rgba(6, 95, 70, ${(0.55 * fade).toFixed(2)})`);
                    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = cg;
                    ctx.beginPath(); ctx.arc(effect.x, gY - 40, rad, 0, Math.PI * 2); ctx.fill();
                    drawPlagueCrow(ctx, effect.x - 28, gY - 68 - (f - 9) * 3, 0.9, f, awak);
                    drawPlagueCrow(ctx, effect.x + 28, gY - 58 - (f - 9) * 3.4, 0.9, f + 4, awak);
                }
            } else if (effect.kind === 'pandemicOperSuper') {
                // 超必殺：無影灯手術室暗転＋心電図＋6本アーム一斉斬撃＆カラス大群！(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const p = f / 52;
                const alpha = p < 0.12 ? (p / 0.12) : (p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1);
                const tx = effect.x;
                const ty = effect.y - 100;

                ctx.save();
                ctx.globalAlpha = alpha;

                // 暗転手術室
                ctx.fillStyle = 'rgba(4, 14, 14, 0.72)';
                ctx.fillRect(0, 0, W, Ht);

                // 頭上の巨大な無影灯ライト
                const lampG = ctx.createRadialGradient(tx, 52, 10, tx, 180, 240);
                lampG.addColorStop(0, 'rgba(236, 253, 245, 0.92)');
                lampG.addColorStop(0.45, 'rgba(16, 185, 129, 0.32)');
                lampG.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = lampG;
                ctx.beginPath();
                ctx.moveTo(tx - 65, 36); ctx.lineTo(tx + 65, 36);
                ctx.lineTo(tx + 195, effect.y); ctx.lineTo(tx - 195, effect.y);
                ctx.closePath(); ctx.fill();

                // 上部の心電図モニター波形
                ctx.strokeStyle = f >= 34 ? '#ef4444' : '#34d399';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                for (let x = 28; x < W - 28; x += 8) {
                    let yOff = 0;
                    if (f < 34) {
                        const mod = (x + f * 12) % 96;
                        if (mod < 8) yOff = -26;
                        else if (mod < 16) yOff = 18;
                    }
                    if (x === 28) ctx.moveTo(x, 82 + yOff);
                    else ctx.lineTo(x, 82 + yOff);
                }
                ctx.stroke();

                // 飛び交う疫病カラス大群＆交差する紅・銀のメス斬撃閃光！
                for (let k = 0; k < 7; k++) {
                    const cx = ((f * 20 + k * 135) % (W + 100)) - 50;
                    const cy = 150 + ((k * 53) % 210);
                    drawPlagueCrow(ctx, cx, cy, 1.15, f + k * 5, true);
                }
                if (f >= 10 && f <= 42) {
                    for (let s = 0; s < 6; s++) {
                        const ang = (s / 6) * Math.PI + f * 0.18;
                        ctx.strokeStyle = s % 2 === 0 ? '#ffffff' : '#ef4444';
                        ctx.lineWidth = f >= 34 ? 6.5 : 3.5;
                        ctx.beginPath();
                        ctx.moveTo(tx - Math.cos(ang) * 145, ty - Math.sin(ang) * 120);
                        ctx.lineTo(tx + Math.cos(ang) * 145, ty + Math.sin(ang) * 120);
                        ctx.stroke();
                    }
                }

                ctx.fillStyle = f >= 34 ? '#fca5a5' : '#6ee7b7';
                ctx.strokeStyle = '#022c22'; ctx.lineWidth = 4;
                ctx.font = '900 22px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const label = f >= 34 ? '🐦‍⬛💉 緊急全摘出・オペ完了!!' : '🐦‍⬛ CODE: BLACK — パンデミック・オペ!!';
                ctx.strokeText(label, W * 0.5, 58);
                ctx.fillText(label, W * 0.5, 58);

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isTriageAwakened(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                pestAudio.playScalpelSlash(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('🔪 四腕同時執刀!!', fighter.x, fighter.y - 215, '#6ee7b7');
                }
            } else if (moveKey === 'heavy') {
                // 強：疫病カラス群（3WAY波状飛行＆毒or鈍化付与！）
                pestAudio.playCrowCaw();
                battleCtx.spawnCallout('🐦‍⬛ 疫病カラス群（ペスト・スウォーム）!!', fighter.x, fighter.y - 220, awak ? '#fca5a5' : '#6ee7b7');
                const flock = [
                    { delay: 6,  yOff: -158, spd: 14.5, vy: 0.4,  dmg: 54, level: 'high' },
                    { delay: 11, yOff: -108, spd: 16.0, vy: 0,    dmg: 60, level: 'mid'  },
                    { delay: 16, yOff: -56,  spd: 14.8, vy: -0.3, dmg: 54, level: 'low'  }
                ];
                flock.forEach(b => {
                    battleCtx.spawnProjectile({
                        kind: 'plagueCrowProj',
                        name: '疫病カラス群',
                        delayFrames: b.delay,
                        y: fighter.y + b.yOff,
                        speed: awak ? b.spd * 1.12 : b.spd,
                        vy: b.vy,
                        radius: 28,
                        hitHeight: 95,
                        damage: awak ? Math.round(b.dmg * 1.1) : b.dmg,
                        hitLevel: b.level,
                        causesKnockdown: awak && b.level === 'mid',
                        data: { awak },
                        onHit(owner, target) {
                            if (target && target.hp > 0 && target.id !== 'matron') {
                                if (Math.random() < 0.55) target.burnTimer = Math.max(target.burnTimer || 0, 150);
                                else target.inkBlindTimer = Math.max(target.inkBlindTimer || 0, 120);
                            }
                        }
                    });
                });
            } else if (moveKey === 'fwdHeavy') {
                pestAudio.playBoneSaw(true);
                battleCtx.spawnCallout('🪚 骨鋸ジェット・突貫切開!!', fighter.x, fighter.y - 215, '#fca5a5');
                battleCtx.spawnImpactRing(fighter.x + dir * 32, fighter.y - 95, '#ef4444', '#e2e8f0', 110, 5, 13);
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：禁忌アンプル・毒霧散布
                pestAudio.playCrowCaw();
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 210);
                const deltaX = Math.max(-45, Math.min(360, (rawTargetX - fighter.x) * dir));
                const dropX = Math.max(battleCtx.STAGE_LEFT + 34, Math.min(battleCtx.STAGE_RIGHT - 34, fighter.x + dir * Math.max(85, deltaX)));
                battleCtx.spawnCallout('🧪 禁忌アンプル・毒霧散布!!', dropX, battleCtx.GROUND_Y - 220, '#34d399');

                battleCtx.spawnEffect({
                    kind: 'toxicAmpouleCloud',
                    x: dropX,
                    y: battleCtx.GROUND_Y,
                    life: 29,
                    worldSpace: true,
                    data: { awak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 9 && fx.data && !fx.data.hitDone) {
                            pestAudio.playScalpelSlash(true);
                            ctx2.shakeScreen(12, 9);
                            ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 12, awak ? '#ef4444' : '#10b981', '#ffffff', 135, 6, 14);
                            if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                if (Math.abs(opponent.x - fx.x) <= 88 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 105) {
                                    fx.data.hitDone = true;
                                    fighter.hasHit = true;
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 70, '#34d399', 20);
                                    ctx2.resolveHit(opponent, {
                                        name: '禁忌アンプル・毒霧散布',
                                        variant: 'lowHeavy',
                                        baseType: 'heavy',
                                        damage: awak ? 136 : 120,
                                        hitstun: 26,
                                        pushback: 12,
                                        launchVy: -9.0,
                                        meterGain: 15,
                                        hitLevel: 'low',
                                        causesKnockdown: true
                                    });
                                    if (!fighter.wasBlocked && opponent.hp > 0 && opponent.id !== 'matron') {
                                        opponent.burnTimer = Math.max(opponent.burnTimer || 0, 180);
                                        opponent.inkBlindTimer = Math.max(opponent.inkBlindTimer || 0, 130);
                                        ctx2.spawnCallout('🧪 ペスト瘴気!! (毒＆鈍化)', opponent.x, opponent.y - 180, '#6ee7b7');
                                    }
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                pestAudio.playBoneSaw(false);
                battleCtx.spawnCallout('✂️💥 外科用クランプ・強制摘出!!', fighter.x, fighter.y - 215, '#fca5a5');
            } else if (moveKey === 'super') {
                pestAudio.playFlatlineAlarm();
                pestAudio.playCrowCaw();
                battleCtx.flashScreen('#10b981', 12);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnCallout('🐦‍⬛💉 緊急全摘出『パンデミック・オペ』!!', fighter.x, fighter.y - 230, '#6ee7b7');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 200));

                battleCtx.spawnEffect({
                    kind: 'pandemicOperSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 52,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [12, 18, 24, 30, 38];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 38;
                            if (Math.abs(opponent.x - fx.x) <= 215) {
                                fighter.hasHit = true;
                                pestAudio.playScalpelSlash(isFinal);
                                ctx2.shakeScreen(isFinal ? 24 : 8, isFinal ? 18 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, isFinal ? '#ef4444' : '#6ee7b7', isFinal ? 28 : 14);
                                if (isFinal) {
                                    ctx2.flashScreen('#ffffff', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 100, '#ef4444', '#6ee7b7', 220, 8, 20);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '緊急全摘出・オペ完了' : 'パンデミック・オペ',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 168 : 50,
                                    hitstun: isFinal ? 46 : 16,
                                    pushback: isFinal ? 36 : 4,
                                    launchVy: isFinal ? -13.5 : -2.5,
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

        onHit(fighter, opponent, damage, battleCtx) {
            if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
            const mk = battleCtx && battleCtx.moveKey;
            const awak = isTriageAwakened(fighter);
            if (mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) {
                battleCtx.heal(fighter, 45);
                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 150);
                battleCtx.spawnCallout('💉 検体摘出 +45 HP回復', fighter.x, fighter.y - 210, '#6ee7b7');
            } else if (awak && mk !== 'super') {
                battleCtx.heal(fighter, 22);
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { triageAwakened: false, pestArmorCd: 0 });
            if ((cs.pestArmorCd || 0) > 0) cs.pestArmorCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『トリアージ・オペ覚醒（6本アーム＆ヒット時HP吸収）』発動！
            if (!cs.triageAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.triageAwakened = true;
                pestAudio.playFlatlineAlarm();
                pestAudio.playBoneSaw(true);
                battleCtx.flashScreen('#ef4444', 12);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 110, '#ef4444', '#10b981', 195, 7, 18);
                battleCtx.spawnCallout('🐦‍⬛🩸 トリアージ・オペ覚醒!! (6本手術アーム展開＆HP吸収!)', fighter.x, fighter.y - 235, '#fca5a5');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.triageAwakened && fighter.state !== 'attack') {
                cs.triageAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.24;
            fighter.atkMult = Number((baseAtk * (cs.triageAwakened ? 1.16 : 1.0)).toFixed(3));
            if (cs.triageAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.10);
            }
        }
    });
})();
