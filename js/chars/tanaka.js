'use strict';
/**
 * 新プレイアブルキャラクター：限界サラリーマン「残業戦士・タナカ」(tanaka)
 * - 固有システム『残業メーター（18:00 ➔ 24:00 過労MAX）』：ガードや被弾で時刻が進行！
 *   24:00（終電限界）を突破するとスーツの上着を脱ぎ捨て【有給ブチギレモード】へ突入！
 *   白ワイシャツ＆腕まくり＆赤い過労オーラに変化し、移動速度＋22%・攻撃力＋16%・ゲージ回収率大幅UP！
 * - 強攻撃：『名刺手裏剣3連射』鋭利な名刺を高速投擲！
 * - 下＋強：『渾身の土下座スライディング』低姿勢で謝罪しながら足元を刈る！
 * - 超必殺：『強制退社・終電ダッシュラッシュ』発車ベルと共に満員終電が突撃する！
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

    const tanakaAudio = {
        // 名刺シュッ！
        playCardSlice() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(1400, now);
            o.frequency.exponentialRampToValueAtTime(520, now + 0.06);
            g.gain.setValueAtTime(0.12, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.08);
        },
        // 駅の発車メロディ・終電ベル「ジリリリリ！」
        playTrainBell() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const notes = [880, 1108.7, 1318.5, 1760];
            notes.forEach((freq, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(freq, now + i * 0.065);
                g.gain.setValueAtTime(0.16, now + i * 0.065);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.14);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.065); o.stop(now + i * 0.065 + 0.16);
            });
        },
        // 有給ブチギレ覚醒音「ブォォン!!」
        playOvertimeBurst() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(150, now);
            o.frequency.exponentialRampToValueAtTime(620, now + 0.28);
            g.gain.setValueAtTime(0.22, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.36);
        }
    };

    function getOvertimeState(fighter) {
        const cs = (fighter && fighter.customState) || {};
        const mins = Math.max(0, Math.min(360, Number(cs.overtimeMins || 0))); // 0=18:00, 360=24:00
        const enraged = !!cs.overtimeMax || mins >= 360;
        const hh = Math.floor(18 + mins / 60);
        const mm = Math.floor(mins % 60);
        const clockStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        return { mins, enraged, ratio: mins / 360, clockStr };
    }

    function drawVinylUmbrella(ctx, x, y, angle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        // J字持ち手
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, 12); ctx.lineTo(0, -68);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-5, 12, 5, 0, Math.PI, false);
        ctx.stroke();
        // 半透明ビニール傘本体
        ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -68);
        ctx.lineTo(13, -18);
        ctx.lineTo(0, -24);
        ctx.lineTo(-13, -18);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'tanaka',
        name: '残業戦士・タナカ',
        title: '💼 限界サラリーマン',
        type: 'striker',
        rawTypeLabel: '残業覚醒・逆転サラリーマン',
        color: '#60a5fa',
        subColor: '#ef4444',
        cardColorClass: 'text-blue-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入（S19〜・2-1泥試合勝利/残75秒以下勝利）で解放',
        rumorHint: 'ファイナルラウンド（2-1）の激闘を制するか、残り75秒以下まで残業並みに粘って勝利すると限界サラリーマンが終電前に乱入するらしい…（チャレンジ19戦目以降）',
        desc: '24時突破で有給ブチギレ覚醒・名刺手裏剣＆終電',
        summary: '被弾やガードで残業時計が18:00から進行し、24:00突破で上着を脱ぎ捨て「有給ブチギレ覚醒」（移動＋22%＆攻撃＋16%＆ゲージ回収UP）！超必殺は終電ダッシュラッシュ！',

        headRx: 18.5,
        headRy: 21,
        portraitScale: 0.64,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1080,
            atk: 1.06,
            speed: 6.1,
            cpuSpeed: 5.5,
            mtr: 1.08,
            jumpVy: -17.0,
            hpStep: 76,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: '名刺エッジチョップ',
                cmd: '弱',
                attr: 'high',
                damage: 52,
                range: 170,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.5, hitstun: 16, pushback: 9
            },
            light2: {
                name: '連続ホチキス連打',
                attr: 'high',
                damage: 56,
                range: 184,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'ビジネス鞄スマッシュ',
                attr: 'mid',
                damage: 84,
                range: 202,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '決裁ハンコアッパー',
                attr: 'mid',
                damage: 126,
                range: 210,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '名刺手裏剣3連射',
                cmd: '強',
                attr: 'high',
                damage: 112,
                range: 255,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.2, hitstun: 21, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '満員電車ショルダータックル',
                cmd: '→＋強',
                attr: 'mid',
                damage: 132,
                range: 238,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 14.8, hitstun: 25, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: '渾身の土下座スライディング',
                cmd: '↓＋強',
                attr: 'low',
                damage: 110,
                range: 228,
                startup: 7, active: 8, recovery: 14,
                lungeSpeed: 12.6, hitstun: 24, pushback: 16,
                knockdown: true
            },
            special: {
                name: 'ビニール傘・強制残業突き',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 148,
                range: 245,
                startup: 11, active: 10, recovery: 12,
                lungeSpeed: 7.8, hitstun: 28, pushback: 24,
                knockdown: true
            },
            super: {
                name: '強制退社・終電ダッシュラッシュ',
                cmd: '超必殺ボタン',
                attr: 'super',
                damage: 345,
                range: 490,
                startup: 5, active: 38, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { overtimeMins: 0, overtimeMax: false };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18.5;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const ot = getOvertimeState(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // 首
            ctx.fillStyle = '#e5b996';
            ctx.fillRect(-7, ry - 4, 14, 14);

            // 顔（少し疲れた顔色 / 過労MAX時は紅潮）
            const faceG = H.cGrad(ctx, ot.enraged ? 'tanaka_face_rage' : 'tanaka_face', 'radial', [3, -4, 3, 0, 0, 26], ot.enraged
                ? [[0, '#fed7aa'], [0.65, '#f5b08e'], [1, '#dc7b66']]
                : [[0, '#f5e1cf'], [0.65, '#e2be9e'], [1, '#b88f6e']]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#5c3b28'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // ちょっと乱れた七三黒髪
            ctx.fillStyle = '#18181b';
            ctx.beginPath();
            ctx.moveTo(-rx, -4);
            ctx.quadraticCurveTo(-rx - 1, -ry - 4, 1, -ry - 3);
            ctx.quadraticCurveTo(rx + 2, -ry - 2, rx + 1, -5);
            ctx.lineTo(13, -12);
            ctx.lineTo(4, -7);
            ctx.lineTo(-4, -12);
            ctx.lineTo(-14, -6);
            ctx.closePath();
            ctx.fill();

            // 額に巻いたネクタイ鉢巻き（青×赤ストライプ）
            ctx.fillStyle = ot.enraged ? '#dc2626' : '#1d4ed8';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.roundRect(-rx, -15, rx * 2 + 1, 6, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-rx - 9, -14, 10, 4);

            // 濃い目の下のクマ（限界サラリーマンの象徴！）
            ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
            ctx.beginPath();
            ctx.ellipse(-5.5, 2.5, 4.4, 2.2, 0, 0, Math.PI * 2);
            ctx.ellipse(8.5, 2.5, 4.4, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // 目（単一パス）
            const eyeY = -1.5;
            [-5.5, 8.5].forEach(ex => {
                if (isDead) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.8, eyeY - 2); ctx.lineTo(ex + 2.8, eyeY + 2);
                    ctx.moveTo(ex + 2.8, eyeY - 2); ctx.lineTo(ex - 2.8, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3, eyeY - 1.8); ctx.lineTo(ex + 2.4, eyeY); ctx.lineTo(ex - 3, eyeY + 1.8);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.3;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.0, ot.enraged ? 3.5 : 2.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = ot.enraged ? '#ef4444' : '#09090b';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, ot.enraged ? 1.4 : 1.7, 0, Math.PI * 2); ctx.fill();
                }
            });

            // メガネ
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
            ctx.strokeRect(-10.5, -5, 10, 7);
            ctx.strokeRect(3.5, -5, 10, 7);
            ctx.beginPath(); ctx.moveTo(-0.5, -1.5); ctx.lineTo(3.5, -1.5); ctx.stroke();

            // わずかな無精髭＆口
            ctx.fillStyle = 'rgba(30, 41, 59, 0.22)';
            ctx.beginPath(); ctx.ellipse(2, 13, 10, 5.5, 0, 0, Math.PI * 2); ctx.fill();
            const my = 11;
            if (isAtk || isHurt || ot.enraged) {
                ctx.fillStyle = '#7f1d1d';
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.ellipse(2, my, 5.0, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, my - 2.4, 8, 1.8);
            } else {
                ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(-3.5, my + 0.5); ctx.lineTo(7.5, my + 0.5); ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const breath = Math.sin(t * 0.11) * 1.8;
            const ot = getOvertimeState(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -66 : -92 + breath * 0.4;
            let torsoLean = ot.enraged ? 0.12 : 0.16; // 猫背気味
            let lFootX = -18, lFootY = -5, rFootX = 20, rFootY = -5;
            let lHandX = -16, lHandY = -120 + breath;
            let rHandX = 30, rHandY = -126 + breath;
            let umbAngle = 0.2;

            if (pose === 'walk') {
                const cyc = t * (ot.enraged ? 0.34 : 0.25);
                lFootX = -12 + Math.sin(cyc) * 20;
                rFootX = 12 - Math.sin(cyc) * 20;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                if (vr === 'lowHeavy') {
                    // 渾身の土下座スライディング！
                    hipY = -36; torsoLean = 0.82;
                    lHandX = 36; lHandY = -10;
                    rHandX = 48; rHandY = -10;
                } else {
                    torsoLean = 0.26 * ext;
                    rHandX = 30 + ext * 54;
                    rHandY = -128;
                    umbAngle = 1.45 * ext;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56, shY = hipY - cosT * 56;

            // 24時突破「有給ブチギレ」赤い過労炎オーラ
            if (ot.enraged && pose !== 'ko') {
                const aG = ctx.createRadialGradient(0, -90, 8, 0, -90, 74);
                aG.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
                aG.addColorStop(0.65, 'rgba(249, 115, 22, 0.18)');
                aG.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = aG;
                ctx.beginPath(); ctx.ellipse(0, -90, 62, 82, 0, 0, Math.PI * 2); ctx.fill();
            }

            const sleeveCol = ot.enraged ? '#f8fafc' : '#1e293b';
            const sleeveStroke = ot.enraged ? '#94a3b8' : '#09090b';

            // 後ろ腕＆ビジネス鞄
            const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 30, 30, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 11, 9, sleeveCol, sleeveStroke);
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9, 7.5, ot.enraged ? '#e5b996' : sleeveCol, sleeveStroke);
            // 黒ビジネスバッグ
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(lHandX - 18, lHandY + 4, 34, 24, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fbbf24'; ctx.fillRect(lHandX - 4, lHandY + 12, 6, 4);

            // スーツスラックス＆革靴
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 44, 43, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 44, 43, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 12.5, 9.6, '#1e293b', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.6, 7.6, '#1e293b', '#09090b');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 12.5, 9.6, '#0f172a', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.6, 7.6, '#0f172a', '#09090b');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // 胴体（通常：紺スーツ / 24時突破：上着脱ぎ捨て白ワイシャツ！）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = ot.enraged ? '#f8fafc' : '#1e293b';
            ctx.strokeStyle = ot.enraged ? '#64748b' : '#09090b';
            ctx.lineWidth = 1.7;
            ctx.beginPath(); ctx.roundRect(-20, -64, 40, 62, 8); ctx.fill(); ctx.stroke();
            if (!ot.enraged) {
                // Vゾーンの白シャツ＋緩んだネクタイ
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath(); ctx.moveTo(-8, -64); ctx.lineTo(8, -64); ctx.lineTo(0, -34); ctx.closePath(); ctx.fill();
            }
            // 社員証ネックストラップ
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(-6, -62); ctx.lineTo(2, -32); ctx.lineTo(8, -62); ctx.stroke();
            ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.2;
            ctx.fillRect(-4, -34, 12, 10); ctx.strokeRect(-4, -34, 12, 10);

            state.drawFace(ctx, { x: 2, y: -68, scale: 0.98 });
            ctx.restore();

            // 前腕＆ビニール傘
            const rElb = H.solveIK(shX + 12, shY + 5, rHandX, rHandY, 30, 30, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 12, shY + 5, rElb.jx, rElb.jy, 11.2, 9.2, sleeveCol, sleeveStroke);
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.2, 7.5, ot.enraged ? '#f2c4a2' : sleeveCol, sleeveStroke);
            if (vr !== 'heavy' || pose !== 'attack') {
                drawVinylUmbrella(ctx, rHandX + 6, rHandY, umbAngle);
            }

            // 頭上の残業デジタル時計ゲージ（反転補正付き）
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 134);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 74;
                ctx.fillStyle = 'rgba(9, 12, 20, 0.90)';
                ctx.strokeStyle = ot.enraged ? '#ef4444' : '#38bdf8';
                ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -6, bw, 16, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = ot.enraged ? '#ef4444' : '#38bdf8';
                ctx.fillRect(-bw * 0.5 + 2, 6, (bw - 4) * ot.ratio, 2.5);
                ctx.fillStyle = ot.enraged ? '#fca5a5' : '#e0f2fe';
                ctx.font = '900 9.5px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(ot.enraged ? '🔥24:00 有給!' : `⏰ ${ot.clockStr}`, 0, 4);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            if (effect.kind === 'businessCardShot') {
                ctx.save();
                ctx.rotate(f * 0.55);
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 1.8;
                ctx.fillRect(-15, -9, 30, 18);
                ctx.strokeRect(-15, -9, 30, 18);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-11, -4, 14, 2.5);
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(-11, 1, 20, 2);
                ctx.restore();
            } else if (effect.kind === 'lastTrainRush') {
                ctx.save();
                // 終電（銀＆青ラインの通勤電車先頭車両！）
                ctx.fillStyle = 'rgba(0,0,0,0.45)';
                ctx.beginPath(); ctx.ellipse(0, -4, 120, 12, 0, 0, Math.PI * 2); ctx.fill();
                const trG = H.cGrad(ctx, 'tanaka_train', 'linear', [-120, -135, 110, -10], [
                    [0, '#e2e8f0'], [0.5, '#cbd5e1'], [1, '#64748b']
                ]);
                ctx.fillStyle = trG;
                ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(-125, -135, 240, 122, [8, 16, 6, 6]); ctx.fill(); ctx.stroke();
                // 青ライン＆「終電」行き先幕
                ctx.fillStyle = '#0284c7';
                ctx.fillRect(-124, -68, 238, 16);
                ctx.fillStyle = '#09090b';
                ctx.fillRect(36, -124, 64, 20);
                ctx.fillStyle = '#ef4444';
                ctx.font = '900 12px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('最終・退社', 68, -110);
                // 窓＆ヘッドライト
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-102, -112, 54, 34);
                ctx.fillRect(-34, -112, 54, 34);
                ctx.fillRect(36, -98, 66, 26);
                // ヘッドライト閃光
                const hl = ctx.createLinearGradient(115, -36, 230, -36);
                hl.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
                hl.addColorStop(1, 'rgba(254, 240, 138, 0)');
                ctx.fillStyle = hl;
                ctx.beginPath();
                ctx.moveTo(115, -46); ctx.lineTo(230, -78); ctx.lineTo(230, 0); ctx.lineTo(115, -24);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const ot = getOvertimeState(fighter);
            if (moveKey === 'heavy') {
                tanakaAudio.playCardSlice();
                battleCtx.spawnCallout('💳 名刺手裏剣!!', fighter.x, fighter.y - 190, '#60a5fa');
                [0, 5, 10].forEach((delay, idx) => {
                    battleCtx.spawnProjectile({
                        kind: 'businessCardShot',
                        delayFrames: 5 + delay,
                        y: fighter.y - 118 + (idx - 1) * 14,
                        speed: ot.enraged ? 16.5 : 14.2,
                        radius: 26,
                        hitHeight: 96,
                        damage: idx === 2 ? 48 : 34,
                        hitLevel: 'high'
                    });
                });
            } else if (moveKey === 'lowHeavy') {
                battleCtx.spawnCallout('🙇‍♂️ 申し訳ございません!!（土下座刈り）', fighter.x, fighter.y - 175, '#93c5fd');
            } else if (moveKey === 'special') {
                battleCtx.spawnCallout('☂️ 強制残業ブレイク!!', fighter.x, fighter.y - 190, '#fde047');
            } else if (moveKey === 'super') {
                tanakaAudio.playTrainBell();
                battleCtx.flashScreen('#60a5fa', 8);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout('🚃💨 強制退社!! 終電ダッシュラッシュ!!', fighter.x, fighter.y - 210, '#fde047');
                const startX = Math.max(battleCtx.STAGE_LEFT - 90, Math.min(battleCtx.STAGE_RIGHT + 90, fighter.x - dir * 180));
                battleCtx.spawnEffect({
                    kind: 'lastTrainRush',
                    x: startX,
                    y: battleCtx.GROUND_Y,
                    vx: dir * 19.5,
                    life: 40,
                    facing: dir,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [6, 12, 18, 24, 30];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 30;
                            if (Math.abs(opponent.x - fx.x) <= 155) {
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 22 : 9, isFinal ? 16 : 8);
                                if (isFinal) ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 70, '#60a5fa', '#fde047', 190, 8, 20);
                                ctx2.resolveHit(opponent, {
                                    name: '終電ダッシュラッシュ',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 156 : 48,
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 34 : 5,
                                    launchVy: isFinal ? -12.5 : -3,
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
            const cs = fighter.customState || (fighter.customState = { overtimeMins: 0, overtimeMax: false });
            const wasMax = !!cs.overtimeMax;
            const addMins = (battleCtx && battleCtx.isBlocked) ? 55 : Math.max(45, Math.round((damage || 40) * 1.15));
            cs.overtimeMins = Math.min(360, (cs.overtimeMins || 0) + addMins);
            if (!wasMax && cs.overtimeMins >= 360) {
                cs.overtimeMax = true;
                tanakaAudio.playOvertimeBurst();
                battleCtx.flashScreen('#ef4444', 8);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout('🔥💼 24:00突破!! 有給ブチギレ覚醒!! (速度+22% 攻撃+16%)', fighter.x, fighter.y - 215, '#ef4444');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { overtimeMins: 0, overtimeMax: false });
            // 練習モードのHP切替（30%/10%）で簡単に覚醒確認可能
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1) {
                const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
                if (hpPct <= 0.32 && !cs.overtimeMax) {
                    cs.overtimeMins = 360;
                    cs.overtimeMax = true;
                    tanakaAudio.playOvertimeBurst();
                    battleCtx.spawnCallout('🔥💼 24:00突破!! 有給ブチギレ覚醒!!', fighter.x, fighter.y - 215, '#ef4444');
                } else if (hpPct >= 0.98 && cs.overtimeMax && fighter.state !== 'attack') {
                    cs.overtimeMins = 0;
                    cs.overtimeMax = false;
                }
            }
            const ot = getOvertimeState(fighter);
            const baseAtk = fighter.baseAtkMult || 1.06;
            fighter.atkMult = Number((baseAtk * (ot.enraged ? 1.16 : 1.0)).toFixed(3));
            if (ot.enraged && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.22));
            }
            if (ot.enraged && typeof gameState !== 'undefined' && gameState === 'playing') {
                fighter.meter = Math.min(100, (fighter.meter || 0) + 0.08);
            }
        }
    });
})();
