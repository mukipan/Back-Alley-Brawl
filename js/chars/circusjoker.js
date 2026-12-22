'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入キャラ：
 * 玉乗りカオス道化師「サーカス・ジョーカー」(circusjoker)
 * - 解放条件：2周目（裏チャレンジ）S14以降で「コンボ6HIT以上」または「残HP40%以下からの逆転勝利」で乱入＆撃破！
 * - 見た目：赤×白×黄の派手なストライプ道化服、もこもこフリル襟、真っ赤な丸鼻、白塗りメイクに星マーク、とんがり帽子。
 *   常に巨大な星柄サーカス玉の上に乗って移動し、頭上でピン・パイ・バルーン・爆弾が回転ジャグリング！
 * - 固有スキル①『カオス・ジャグリング（完全ランダム抽選）』：
 *   強攻撃（強）を撃つたびに、ボウリングピン／クリームパイ（3秒鈍足）／犬バルーン爆弾（破裂）／導火線ボム（火傷＆ダウン）／
 *   超レア【びっくり箱】から完全ランダムで発射！
 * - 固有スキル②『犬バルーン爆弾トラップ（↓＋強）』：
 *   地面に犬バルーンを設置（最大2個）。相手が近づくか踏むと「パンッ!!」と大破裂して吹き飛ばす！
 * - 固有スキル③『笑顔崩壊・ファイヤーサーカス（HP40%以下ピンチ覚醒）』：
 *   涙で化粧が崩れたサイコピエロ顔へ変貌し、足元のサーカス玉が炎上！
 *   攻撃力+15%・ゲージ自動回復・強攻撃の爆弾＆びっくり箱出現率が大幅アップ！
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

    const jokerAudio = {
        playHonk(pitch) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            const f = pitch || 540;
            o.frequency.setValueAtTime(f, now);
            o.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.14);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.17);
        },
        playPopBlast(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const dur = heavy ? 0.24 : 0.13;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const lp = ac.createBiquadFilter();
                lp.type = 'bandpass';
                lp.frequency.setValueAtTime(heavy ? 520 : 1280, now);
                const g = ac.createGain();
                g.gain.setValueAtTime(heavy ? 0.36 : 0.24, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(lp); lp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.02);
            } catch (_) {}
        },
        playCircusFanfare() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, i) => {
                const t0 = now + i * 0.075;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.14, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.15);
            });
        }
    };

    function isPsychoAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.psychoAwakened);
    }

    function rollChaosItem(awakened) {
        const r = Math.random();
        if (awakened) {
            if (r < 0.14) return 'pin';
            if (r < 0.28) return 'pie';
            if (r < 0.52) return 'balloon';
            if (r < 0.78) return 'bomb';
            return 'jackbox';
        }
        if (r < 0.28) return 'pin';
        if (r < 0.54) return 'pie';
        if (r < 0.76) return 'balloon';
        if (r < 0.92) return 'bomb';
        return 'jackbox';
    }

    function drawBalloonDog(ctx, x, y, sc, color, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.scale(sc || 1, sc || 1);
        ctx.fillStyle = color || '#f43f5e';
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, 14, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(13, -7, 6.5, 10, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(20, -14, 8, 5.5, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(14, -22, 3.5, 8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-16, -5, 3, 7, 0.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(22, -15, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function drawChaosProp(ctx, kind, f, awakened) {
        ctx.save();
        if (kind === 'pin') {
            ctx.rotate(f * 0.35);
            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 2, 10, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626'; ctx.fillRect(-9, -4, 18, 5);
            ctx.beginPath(); ctx.arc(0, -14, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (kind === 'pie') {
            ctx.rotate(Math.sin(f * 0.25) * 0.2);
            ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(0, 6, 18, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath(); ctx.ellipse(0, 1, 17, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath(); ctx.arc(4, -2, 3, 0, Math.PI * 2); ctx.arc(-6, 3, 2.4, 0, Math.PI * 2); ctx.fill();
        } else if (kind === 'balloon') {
            drawBalloonDog(ctx, 0, 0, 1.15, awakened ? '#facc15' : '#ec4899', Math.sin(f * 0.3) * 0.25);
        } else if (kind === 'bomb') {
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 2, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(8, -12); ctx.quadraticCurveTo(20, -24, 24, -18); ctx.stroke();
            ctx.fillStyle = (f % 4 < 2) ? '#fef08a' : '#ef4444';
            ctx.beginPath(); ctx.arc(24, -18, 6.5, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.2;
            ctx.fillRect(-14, -6, 28, 22); ctx.strokeRect(-14, -6, 28, 22);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-10, -18); ctx.lineTo(10, -26); ctx.lineTo(0, -34); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, -38, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }

    function drawCircusBall(ctx, x, y, radius, rot, awakened) {
        ctx.save();
        ctx.translate(x, y);
        if (awakened) {
            const fg = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 1.45);
            fg.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
            fg.addColorStop(0.6, 'rgba(239, 68, 68, 0.45)');
            fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2); ctx.fill();
        }
        ctx.rotate(rot || 0);
        const bg = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 3, 0, 0, radius);
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(0.6, awakened ? '#f97316' : '#e2e8f0');
        bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        const cols = ['#ef4444', '#facc15', '#3b82f6', '#ec4899'];
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            ctx.fillStyle = cols[i];
            ctx.beginPath();
            ctx.arc(Math.cos(a) * radius * 0.55, Math.sin(a) * radius * 0.55, radius * 0.22, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, 0, radius * 0.26, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function drawJokerHammer(ctx, x, y, angle, awakened) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(44, 0); ctx.stroke();
        ctx.fillStyle = awakened ? '#ef4444' : '#ec4899';
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(30, -18, 28, 36, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(44, -9, 3.2, 0, Math.PI * 2); ctx.arc(44, 9, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'circusjoker',
        name: 'サーカス・ジョーカー',
        title: '🎪 玉乗りカオス道化師',
        type: 'tricky',
        rawTypeLabel: 'ランダム抽選・玉乗り＆バルーン爆弾',
        color: '#ec4899',
        subColor: '#facc15',
        cardColorClass: 'text-pink-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S14〜・6HITコンボ/HP40%以下逆転勝利）で解放',
        rumorHint: '裏チャレンジ14戦目以降、6HIT以上のコンボを決めるか残HP40%以下から逆転勝利すると、サーカス玉に乗って爆弾と風船をばらまく道化師が乱入するらしい…（2周目限定）',
        desc: '完全ランダム抽選ジャグリング・犬バルーン罠・玉乗り突進',
        summary: '巨大な星柄サーカス玉に乗って戦うカオス道化師！強攻撃でピン・パイ・バルーン・爆弾・超レアびっくり箱が完全ランダム抽選で飛び出し、↓＋強で犬バルーン爆弾を設置！HP40%以下で『笑顔崩壊・ファイヤーサーカス』覚醒！',

        headRx: 18,
        headRy: 21,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1120,
            atk: 1.09,
            speed: 6.5,
            cpuSpeed: 6.0,
            mtr: 1.14,
            jumpVy: -17.5,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'バルーン剣・ペシペシ連打',
                cmd: '弱（軽快な風船連撃!）',
                attr: 'high',
                damage: 54,
                range: 184,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.8, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'ジャグリングピン二連',
                attr: 'high',
                damage: 60,
                range: 200,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '特大ピエロハンマー〆',
                attr: 'mid',
                damage: 90,
                range: 222,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'サーカス・クラッシュ',
                attr: 'mid',
                damage: 134,
                range: 236,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'カオス・ジャグリング投擲',
                cmd: '強（ピン/パイ/バルーン/爆弾/超レア箱を完全抽選!）',
                attr: 'high',
                damage: 122,
                range: 270,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 1.2, hitstun: 22, pushback: 16,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '犬バルーン爆弾トラップ',
                cmd: '↓＋強（下段＋踏むと大破裂する犬バルーン設置!）',
                attr: 'low',
                damage: 112,
                range: 215,
                startup: 8, active: 8, recovery: 14,
                lungeSpeed: 2.5, hitstun: 23, pushback: 14,
                knockdown: true
            },
            fwdHeavy: {
                name: '玉乗りロケット突進',
                cmd: '→＋強（中段・サーカス玉で高速タックル!）',
                attr: 'mid',
                damage: 136,
                range: 260,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 16.0, hitstun: 25, pushback: 21,
                knockdown: true
            },
            special: {
                name: '特大びっくり箱パンチ',
                cmd: '崩しボタン（バネ付き巨大グローブでガード粉砕!）',
                attr: 'break',
                damage: 156,
                range: 268,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.5, hitstun: 28, pushback: 24,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '大サーカス・カオスフィナーレ',
                cmd: '超必殺（ランダム道具嵐＆特大ハンマー!!）',
                attr: 'super',
                damage: 355,
                range: 480,
                startup: 6, active: 36, recovery: 16,
                lungeSpeed: 0, hitstun: 44, pushback: 34,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                psychoAwakened: false,
                lastRollLabel: '🎲 READY'
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const awak = isPsychoAwakened(fighter);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            if (headInfo.isPortrait) {
                const bg = ctx.createRadialGradient(0, -2, 4, 0, 0, 32);
                bg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.85)' : 'rgba(236, 72, 153, 0.68)');
                bg.addColorStop(1, '#1e0b2e');
                ctx.fillStyle = bg;
                ctx.fillRect(-30, -30, 60, 60);
            }

            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-18, -11); ctx.lineTo(-4, -38); ctx.lineTo(18, -11);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.moveTo(-10, -11); ctx.lineTo(-4, -25); ctx.lineTo(9, -11); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(-4, -40, 5.5, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = awak ? '#ffe4e6' : '#fff7ed';
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 1, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#3b82f6';
            ctx.beginPath(); ctx.arc(-10, 5, 2.6, 0, Math.PI * 2); ctx.arc(12, 5, 2.6, 0, Math.PI * 2); ctx.fill();
            if (awak && !isDead) {
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(-10, 2); ctx.lineTo(-11, 16);
                ctx.moveTo(12, 2);  ctx.lineTo(13, 16);
                ctx.stroke();
            }

            const eyeY = -3.5;
            if (isDead) {
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                [-5.5, 8.5].forEach(ex => {
                    ctx.beginPath(); ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2); ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2); ctx.stroke();
                });
            } else {
                [-5.5, 8.5].forEach(ex => {
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, awak ? 5.2 : 4.2, awak ? 4.4 : 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = awak ? '#dc2626' : '#09090b';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, awak ? 2.4 : 1.9, 0, Math.PI * 2); ctx.fill();
                });
            }

            ctx.fillStyle = '#ef4444';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.arc(2.2, 3.5, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(0.6, 1.8, 1.8, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            if (isHurt) {
                ctx.arc(2, 14, 4.5, 0, Math.PI * 2);
            } else {
                ctx.arc(2, 8, isAtk ? 10.5 : 8.5, 0.15, Math.PI - 0.15);
            }
            ctx.stroke();

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isPsychoAwakened(fighter);
            const ballR = 26;
            const ballY = -ballR;
            const ballRot = (fighter ? fighter.x : 0) * 0.045;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            if (pose !== 'ko') {
                const kinds = ['pin', 'pie', 'bomb'];
                for (let k = 0; k < 3; k++) {
                    const ang = t * 0.11 + (k / 3) * Math.PI * 2;
                    const jx = Math.cos(ang) * 34;
                    const jy = -168 + Math.sin(ang) * 10;
                    ctx.save(); ctx.translate(jx, jy); ctx.scale(0.52, 0.52);
                    drawChaosProp(ctx, kinds[k], t + k * 7, awak);
                    ctx.restore();
                }
            }

            drawCircusBall(ctx, 0, ballY, ballR, ballRot, awak);

            const hipX = 0;
            const hipY = pose === 'crouch' ? -68 : -86 + Math.sin(t * 0.14) * 2.5;
            const torsoLean = pose === 'attack' ? 0.22 : 0.05;
            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 50, shY = hipY - cosT * 50;

            // サーカス玉の上でバランスを取る道化師の脚＆赤いピエロ靴
            const stepB = pose === 'walk' ? Math.sin(t * 0.35) * 6 : 0;
            const lFootX = -9 + stepB, lFootY = -ballR * 2 - 2;
            const rFootX =  9 - stepB, rFootY = -ballR * 2 - 2;
            H.drawRoundedLimb(ctx, hipX - 7, hipY - 2, lFootX, lFootY, 9.5, 7.2, '#facc15', '#18181b');
            H.drawRoundedLimb(ctx, hipX + 7, hipY - 2, rFootX, rFootY, 9.5, 7.2, '#3b82f6', '#18181b');
            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 22, 9, 4); ctx.fill(); ctx.stroke();
            });

            const lHandX = -20, lHandY = hipY - 26;
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 26, 26, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 11, shY + 5, lElb.jx, lElb.jy, 9.5, 7.8, '#facc15', '#18181b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 7.8, 6.2, '#ffffff', '#18181b');

            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.roundRect(-18, -56, 36, 56, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-10, -54, 6, 52); ctx.fillRect(4, -54, 6, 52);
            ctx.fillStyle = '#ffffff';
            for (let fIdx = -2; fIdx <= 2; fIdx++) {
                ctx.beginPath(); ctx.arc(fIdx * 8, -55, 6.5, 0, Math.PI * 2); ctx.fill();
            }
            state.drawFace(ctx, { x: 2, y: -62, scale: 1.0 });
            ctx.restore();

            const ext = (pose === 'attack' && af >= 3 && af <= 15) ? 1 : 0.3;
            const rHandX = 28 + ext * 44;
            const rHandY = hipY - 36;
            const rElb = H.solveIK(shX + 12, shY + 5, rHandX, rHandY, 27, 27, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 12, shY + 5, rElb.jx, rElb.jy, 9.8, 8.0, '#ec4899', '#18181b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 8.0, 6.4, '#ffffff', '#18181b');
            if (pose !== 'ko') {
                drawJokerHammer(ctx, rHandX, rHandY, (pose === 'attack' && atkVar !== 'heavy') ? 0.55 : -0.65, awak);
            }

            if (pose !== 'ko') {
                const rollLbl = (fighter && fighter.customState && fighter.customState.lastRollLabel) || '🎲 READY';
                ctx.save();
                ctx.translate(0, hipY - 142);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = awak ? 136 : 114;
                ctx.fillStyle = awak ? 'rgba(127, 29, 29, 0.92)' : 'rgba(24, 6, 36, 0.90)';
                ctx.strokeStyle = awak ? '#fde047' : '#ec4899'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.8px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(awak ? '🔥 ' + rollLbl : rollLbl, 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);
            if (effect.kind === 'chaosProj') {
                drawChaosProp(ctx, (effect.data && effect.data.kind) || 'pin', f, awak);
            } else if (effect.kind === 'balloonTrap') {
                const triggered = !!(effect.data && effect.data.triggered);
                const postLife = Math.max(0, Number(effect.data && effect.data.postLife) || 0);
                const fade = triggered
                    ? Math.max(0, Math.min(1, postLife / 18))
                    : (effect.life < 18 ? Math.max(0, effect.life / 18) : 1);
                ctx.save();
                ctx.globalAlpha = fade;
                if (!triggered) {
                    drawBalloonDog(ctx, effect.x, effect.y - 16, 1.35, '#ec4899', Math.sin(f * 0.2) * 0.14);
                } else {
                    const elapsed = Math.max(0, 22 - postLife);
                    const r = Math.max(4, 24 + elapsed * 4.5);
                    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.arc(effect.x, effect.y - 30, r, 0, Math.PI * 2); ctx.stroke();
                    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.arc(effect.x, effect.y - 30, Math.max(2, r * 0.65), 0, Math.PI * 2); ctx.stroke();
                    ctx.fillStyle = '#f43f5e';
                    ctx.font = '900 20px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('パンッ!!', effect.x, effect.y - 68);
                }
                ctx.restore();
            } else if (effect.kind === 'jackboxBreak') {
                const fade = Math.max(0, 1 - f / 24);
                ctx.save(); ctx.globalAlpha = fade;
                ctx.save(); ctx.translate(effect.x, effect.y - 95); ctx.scale(2.2, 2.2);
                drawChaosProp(ctx, 'jackbox', f, true);
                ctx.restore();
                ctx.restore();
            } else if (effect.kind === 'circusSuper') {
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x, gY = effect.y;
                const fade = f > 42 ? Math.max(0, 1 - (f - 42) / 10) : 1;
                ctx.save(); ctx.globalAlpha = fade;
                ctx.fillStyle = 'rgba(46, 6, 46, 0.72)';
                ctx.fillRect(0, 0, W, Ht);
                const kinds = ['pin', 'pie', 'balloon', 'bomb', 'jackbox'];
                for (let k = 0; k < 7; k++) {
                    const px = 110 + ((f * 24 + k * 125) % 680);
                    const py = 120 + Math.sin(f * 0.3 + k * 1.4) * 120 + k * 24;
                    ctx.save(); ctx.translate(px, py); ctx.scale(1.4, 1.4);
                    drawChaosProp(ctx, kinds[k % kinds.length], f + k * 5, true);
                    ctx.restore();
                }
                if (f >= 24) {
                    drawJokerHammer(ctx, tx - 85, gY - 110, 0.35, true);
                }
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#be185d'; ctx.lineWidth = 4;
                ctx.font = '900 28px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeText('🎪💥 大サーカス・カオスフィナーレ!!', W * 0.5, 96);
                ctx.fillText('🎪💥 大サーカス・カオスフィナーレ!!', W * 0.5, 96);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isPsychoAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { psychoAwakened: false, lastRollLabel: '🎲 READY' });

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                jokerAudio.playHonk(moveKey === 'light3' || moveKey === 'chainFwd' ? 740 : (moveKey === 'chainLow' ? 660 : 540));
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                jokerAudio.playPopBlast(true);
            } else if (moveKey === 'heavy') {
                const picked = rollChaosItem(awak);
                const meta = {
                    pin:     { lbl: '🎳 ピン弾!',    spd: 17.5, dmg: 108, level: 'high', gd: false, kd: false },
                    pie:     { lbl: '🥧 パイ鈍足!',  spd: 14.5, dmg: 102, level: 'high', gd: false, kd: false },
                    balloon: { lbl: '🎈 犬バルーン!', spd: 13.8, dmg: 126, level: 'mid',  gd: false, kd: true  },
                    bomb:    { lbl: '💣 導火線ボム!', spd: 13.2, dmg: 152, level: 'mid',  gd: false, kd: true  },
                    jackbox: { lbl: '🎁 超レア箱!!', spd: 15.8, dmg: 185, level: 'mid',  gd: true,  kd: true  }
                }[picked];
                cs.lastRollLabel = meta.lbl;
                jokerAudio.playPopBlast(picked === 'bomb' || picked === 'jackbox');
                battleCtx.spawnCallout(`${meta.lbl} ランダム抽選!!`, fighter.x, fighter.y - 210, picked === 'jackbox' ? '#fde047' : '#f472b6');
                battleCtx.spawnProjectile({
                    kind: 'chaosProj',
                    name: `カオス抽選(${meta.lbl})`,
                    delayFrames: 6,
                    y: fighter.y - 115,
                    speed: meta.spd,
                    vy: picked === 'balloon' ? -2.2 : 0,
                    gravity: picked === 'balloon' ? 0.22 : 0,
                    radius: picked === 'jackbox' ? 46 : 34,
                    hitHeight: 108,
                    damage: meta.dmg,
                    hitLevel: meta.level,
                    isGuardBreak: meta.gd,
                    causesKnockdown: meta.kd,
                    data: { kind: picked, awak },
                    onHit(owner, target, bCtx) {
                        if (!target || target.hp <= 0 || target.id === 'matron') return;
                        if (picked === 'pie') {
                            target.customState = target.customState || {};
                            target.customState.jokerPieSlowTimer = Math.max(target.customState.jokerPieSlowTimer || 0, 180);
                            bCtx.spawnCallout('🥧 顔面パイ!! (3秒間鈍足)', target.x, target.y - 180, '#fde047');
                        } else if (picked === 'bomb') {
                            target.burnTimer = Math.max(target.burnTimer || 0, 180);
                            bCtx.spawnCallout('💣 爆発＆火傷!!', target.x, target.y - 185, '#f97316');
                        } else if (picked === 'jackbox') {
                            bCtx.flashScreen('#fde047', 8);
                            bCtx.shakeScreen(16, 13);
                        }
                    }
                });
            } else if (moveKey === 'lowHeavy') {
                jokerAudio.playHonk(440);
                const trapX = Math.max(battleCtx.STAGE_LEFT + 48, Math.min(battleCtx.STAGE_RIGHT - 48, fighter.x + dir * 130));
                battleCtx.spawnCallout('🎈 犬バルーン爆弾トラップ設置!!', trapX, battleCtx.GROUND_Y - 190, '#f472b6');

                const list = BABCharRegistry.getEffects();
                const ownTraps = list.filter(e => e && e.kind === 'balloonTrap' && e.owner === fighter);
                if (ownTraps.length >= 2) {
                    const idx0 = list.indexOf(ownTraps[0]);
                    if (idx0 !== -1) list.splice(idx0, 1);
                }

                battleCtx.spawnEffect({
                    kind: 'balloonTrap',
                    x: trapX,
                    y: battleCtx.GROUND_Y,
                    life: 360,
                    worldSpace: true,
                    data: { triggered: false, postLife: 0 },
                    onUpdate(fx, ctx2) {
                        if (fx.data.triggered) {
                            fx.data.postLife--;
                            if (fx.data.postLife <= 0) fx.life = 0;
                            return;
                        }
                        if (fx.frame < 10) return;
                        if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            if (Math.abs(opponent.x - fx.x) <= 62 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 75) {
                                fx.data.triggered = true;
                                fx.data.postLife = 22;
                                jokerAudio.playPopBlast(true);
                                ctx2.shakeScreen(12, 10);
                                ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 40, '#f43f5e', 20);
                                ctx2.resolveHit(opponent, {
                                    name: '犬バルーン爆弾破裂',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: awak ? 118 : 96,
                                    hitstun: 25,
                                    pushback: 22,
                                    launchVy: -10.5,
                                    meterGain: 14,
                                    hitLevel: 'low',
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'fwdHeavy') {
                jokerAudio.playCircusFanfare();
                battleCtx.spawnCallout('🎪 玉乗りロケット突進!!', fighter.x, fighter.y - 205, '#fde047');
            } else if (moveKey === 'special') {
                jokerAudio.playPopBlast(true);
                const bx = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * Math.min(250, Math.max(85, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 150);
                battleCtx.spawnCallout('🎁💥 特大びっくり箱パンチ!!', bx, battleCtx.GROUND_Y - 210, '#fde047');
                battleCtx.spawnEffect({ kind: 'jackboxBreak', x: bx, y: battleCtx.GROUND_Y, life: 24, worldSpace: true });
            } else if (moveKey === 'super') {
                jokerAudio.playCircusFanfare();
                battleCtx.flashScreen('#ec4899', 10);
                battleCtx.shakeScreen(14, 11);
                battleCtx.spawnCallout('🎪🔥 大サーカス・カオスフィナーレ!!', fighter.x, fighter.y - 235, '#fef08a');
                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * Math.min(420, Math.max(110, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 195);

                battleCtx.spawnEffect({
                    kind: 'circusSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 52,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [8, 15, 22, 28, 34];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -30 && Math.abs(opponent.x - fx.x) <= 220;
                            if (inFront) {
                                const isFinal = (fx.frame === 34);
                                fighter.hasHit = true;
                                if (isFinal) {
                                    jokerAudio.playPopBlast(true);
                                    ctx2.flashScreen('#fef08a', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 95, '#ec4899', '#fde047', 210, 8, 20);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '特大ハンマー・フィナーレ' : 'カオスジャグリング嵐',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 176 : 158) : (awak ? 62 : 55),
                                    hitstun: isFinal ? 44 : 18,
                                    pushback: isFinal ? 34 : 5,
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

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { psychoAwakened: false, lastRollLabel: '🎲 READY' });
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;
            const opp = battleCtx && battleCtx.opponent;

            if (opp && opp.customState && (opp.customState.jokerPieSlowTimer || 0) > 0) {
                opp.customState.jokerPieSlowTimer--;
                if (opp.state === 'walk') opp.vx *= 0.72;
                if (fighter.animTime % 14 === 0) {
                    battleCtx.pushParticle({
                        x: opp.x + (Math.random() - 0.5) * 28,
                        y: opp.y - 105 - Math.random() * 25,
                        vx: (Math.random() - 0.5) * 1.1,
                        vy: 1.2,
                        color: '#fffbeb',
                        size: 3.6,
                        life: 16
                    });
                }
            }

            if (!cs.psychoAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.psychoAwakened = true;
                jokerAudio.playCircusFanfare();
                battleCtx.flashScreen('#ec4899', 10);
                battleCtx.shakeScreen(14, 10);
                battleCtx.spawnCallout('🎪🔥 笑顔崩壊・ファイヤーサーカス覚醒!! (攻撃+15%・爆弾率UP!)', fighter.x, fighter.y - 235, '#fef08a');
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.psychoAwakened) {
                cs.psychoAwakened = false;
            }
            const baseAtk = fighter.baseAtkMult || 1.09;
            fighter.atkMult = Number((baseAtk * (cs.psychoAwakened ? 1.15 : 1.0)).toFixed(3));
            if (cs.psychoAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.09);
            }
        }
    });
})();
