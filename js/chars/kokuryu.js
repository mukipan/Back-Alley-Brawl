'use strict';
/**
 * 2周目（裏チャレンジ）STAGE 28 最終裏ボス：路地裏の伝説「黒龍（コクリュウ）」(kokuryu)
 * - 固有ギミック①『龍神覚醒（HP50%以下・第2形態）』：
 *   HPが半分を切ると専用衝撃波で敵を弾き飛ばし、黒ロングコートを脱ぎ捨てて上半身裸＋黄金龍タトゥー＆黒金龍オーラへ変化！
 *   攻撃力+15%・移動速度+15%・ゲージ自動回復＆全技に黄金稲妻エフェクト付与！
 * - 固有ギミック②『崩し単発：龍気爆破 ／ ▼＋崩し長押し：帝王の見切り構え』：
 *   ・崩し単発：その場で龍気を爆発させるガード粉砕技！
 *   ・▼＋崩し長押し：崩しボタンを押し続けている間『帝王の見切り構え』を持続（構え中は徐々にHP減少）。
 *     構え中に攻撃を受けるとノーダメージで弾き、相手へカウンター掌底を返す！（距離が225pxより遠いと反撃は空振り）
 * - 超必殺『裏・路地裏極意：双龍滅殺陣』：黒龍と金龍の2体の巨大エネルギー龍が交差して相手を噛み砕く！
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

    const kokuryuAudio = {
        playDragonRoar(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const o2 = ac.createOscillator();
            const g = ac.createGain();
            o1.type = 'sawtooth';
            o2.type = 'triangle';
            o1.frequency.setValueAtTime(heavy ? 115 : 165, now);
            o1.frequency.exponentialRampToValueAtTime(heavy ? 38 : 58, now + (heavy ? 0.42 : 0.22));
            o2.frequency.setValueAtTime(heavy ? 240 : 320, now);
            o2.frequency.exponentialRampToValueAtTime(72, now + (heavy ? 0.38 : 0.18));
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(heavy ? 0.28 : 0.18, now + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.46 : 0.24));
            o1.connect(g); o2.connect(g); g.connect(ac.destination);
            o1.start(now); o2.start(now);
            o1.stop(now + 0.48); o2.stop(now + 0.48);
        },
        playCounterFlash() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [1180, 1760, 2640].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx === 0 ? 'triangle' : 'sine';
                o.frequency.setValueAtTime(f, now);
                o.frequency.exponentialRampToValueAtTime(f * 1.25, now + 0.16);
                g.gain.setValueAtTime(0.16, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.20);
            });
        },
        playFlashStep() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(980, now);
            o.frequency.exponentialRampToValueAtTime(220, now + 0.10);
            g.gain.setValueAtTime(0.15, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.13);
        }
    };

    if (typeof window !== 'undefined') window.kokuryuAudio = kokuryuAudio;

    function isAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.awakened);
    }

    function isStanceActive(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.stanceActive);
    }

    // 黒龍『帝王の見切り構え』開始ヘルパー（main.js からも呼ばれる）
    function startKokuryuStance(fighter, isCpu) {
        if (!fighter || fighter.id !== 'kokuryu' || fighter.hp <= 1) return false;
        if (!fighter.isGrounded || fighter.state === 'hit' || fighter.state === 'dizzy' || fighter.state === 'ko' || fighter.state === 'attack' || fighter.isDown) return false;
        const cs = fighter.customState || (fighter.customState = {});
        if ((cs.stanceCooldown || 0) > 0 || cs.stanceActive) return false;
        cs.stanceActive = true;
        cs.stanceFrames = 0;
        cs.cpuStanceTimer = isCpu ? (42 + Math.floor(Math.random() * 28)) : 0;
        fighter.vx = 0;
        fighter.guardHold = false;
        fighter.state = 'idle';
        kokuryuAudio.playCounterFlash();
        if (typeof spawnCallout === 'function') {
            spawnCallout('👁️ 帝王の見切り構え!! (長押し持続・HP消耗)', fighter.x, fighter.y - 210, '#fde047');
        }
        return true;
    }

    function endKokuryuStance(fighter, cooldownFrames) {
        if (!fighter || !fighter.customState) return;
        if (!fighter.customState.stanceActive) return;
        fighter.customState.stanceActive = false;
        fighter.customState.stanceFrames = 0;
        fighter.customState.cpuStanceTimer = 0;
        fighter.customState.stanceCooldown = Math.max(fighter.customState.stanceCooldown || 0, cooldownFrames || 55);
    }

    if (typeof window !== 'undefined') {
        window.startKokuryuStance = startKokuryuStance;
        window.endKokuryuStance = endKokuryuStance;
    }

    function drawEnergyDragonHead(ctx, x, y, scale, flipX, isGold) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale((flipX ? -1 : 1) * (scale || 1), scale || 1);

        const mainCol = isGold ? '#facc15' : '#18181b';
        const edgeCol = isGold ? '#fef08a' : '#f59e0b';
        const eyeCol  = isGold ? '#ef4444' : '#fde047';

        const tailG = ctx.createLinearGradient(-135, 0, 15, 0);
        tailG.addColorStop(0, 'rgba(0,0,0,0)');
        tailG.addColorStop(0.55, isGold ? 'rgba(250, 204, 21, 0.55)' : 'rgba(24, 24, 27, 0.75)');
        tailG.addColorStop(1, isGold ? 'rgba(254, 240, 138, 0.92)' : 'rgba(245, 158, 11, 0.85)');
        ctx.fillStyle = tailG;
        ctx.beginPath();
        ctx.moveTo(-135, -8);
        ctx.quadraticCurveTo(-55, -36, 12, -22);
        ctx.lineTo(12, 22);
        ctx.quadraticCurveTo(-55, 36, -135, 8);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = mainCol;
        ctx.strokeStyle = edgeCol;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-26, -22);
        ctx.lineTo(-48, -44);
        ctx.lineTo(-10, -28);
        ctx.lineTo(38, -14);
        ctx.lineTo(30, 0);
        ctx.lineTo(-12, -4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-18, 4);
        ctx.lineTo(32, 16);
        ctx.lineTo(22, 26);
        ctx.lineTo(-22, 18);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        [6, 18, 28].forEach(fx => {
            ctx.beginPath();
            ctx.moveTo(fx, -4); ctx.lineTo(fx + 3, 5); ctx.lineTo(fx + 6, -4);
            ctx.fill();
        });

        ctx.fillStyle = eyeCol;
        ctx.beginPath();
        ctx.ellipse(2, -14, 6, 3, -0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'kokuryu',
        name: '黒龍',
        title: '🐉 路地裏の伝説',
        type: 'boss',
        rawTypeLabel: '裏ボス・龍神覚醒＆見切り構え',
        color: '#f59e0b',
        subColor: '#fde047',
        cardColorClass: 'text-amber-300',
        unlockedByDefault: false,
        unlockTag: '👑2周目裏ボス',
        unlockHint: '👑チャレンジ2周目（裏）STAGE 28撃破で解放',
        rumorHint: '龍の師匠にして先代の路地裏の帝王。チャレンジ2周目（裏）の最終STAGE 28に君臨しているらしい…',
        desc: 'HP50%で龍神覚醒・龍気爆破＆▼＋崩し長押し見切り構え',
        summary: 'チャレンジ2周目STAGE 28の裏ボス！HP50%以下で『龍神覚醒』！崩し単発は『龍気爆破』、▼＋崩し長押しでHPを消耗しながら『帝王の見切り構え』を持続し、被弾をノーダメ反撃（遠距離は空振り）！',

        headRx: 19,
        headRy: 21,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1320,
            atk: 1.18,
            speed: 6.7,
            cpuSpeed: 6.0,
            mtr: 1.15,
            jumpVy: -17.6,
            hpStep: 86,
            atkStep: 9,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: '無影ジャブ',
                cmd: '弱',
                attr: 'high',
                damage: 58,
                range: 176,
                startup: 4, active: 6, recovery: 5,
                lungeSpeed: 6.0, hitstun: 16, pushback: 10
            },
            light2: {
                name: '黒龍・鉄山靠',
                attr: 'mid',
                damage: 64,
                range: 192,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '伝説の裏拳（吹き飛ばし）',
                attr: 'mid',
                damage: 94,
                range: 210,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '龍牙掌底・天翔',
                attr: 'mid',
                damage: 136,
                range: 222,
                startup: 6, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: '覇気・黒龍波',
                cmd: '強（巨大龍オーラ弾!）',
                attr: 'high',
                damage: 126,
                range: 260,
                startup: 8, active: 10, recovery: 12,
                lungeSpeed: 1.5, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '瞬歩・龍閃（ワープ急襲）',
                cmd: '→＋強',
                attr: 'mid',
                damage: 138,
                range: 245,
                startup: 6, active: 9, recovery: 12,
                lungeSpeed: 14.5, hitstun: 26, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: '地割れ踏みつけ・黄金龍柱',
                cmd: '↓＋強（3連龍柱!）',
                attr: 'low',
                damage: 120,
                range: 235,
                startup: 8, active: 10, recovery: 14,
                lungeSpeed: 5.0, hitstun: 25, pushback: 16,
                knockdown: true
            },
            special: {
                name: '龍気爆破（▼＋崩し長押し:見切り構え）',
                cmd: '崩し単発＝爆破 ／ ▼＋崩し長押し＝見切り',
                attr: 'break',
                damage: 158,
                range: 255,
                startup: 11, active: 11, recovery: 12,
                lungeSpeed: 7.2, hitstun: 28, pushback: 26,
                knockdown: true
            },
            super: {
                name: '裏・路地裏極意：双龍滅殺陣',
                cmd: '超必殺ボタン',
                attr: 'super',
                damage: 380,
                range: 540,
                startup: 5, active: 44, recovery: 15,
                lungeSpeed: 0, hitstun: 44, pushback: 36,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                awakened: false,
                stanceActive: false,
                stanceFrames: 0,
                stanceCooldown: 0,
                counterAnimTimer: 0,
                cpuStanceTimer: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 19;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const awak = isAwakened(fighter);
            const stance = isStanceActive(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            ctx.fillStyle = '#b97b52';
            ctx.fillRect(-8, ry - 4, 16, 16);

            const faceG = H.cGrad(ctx, 'kokuryu_face', 'radial', [3, -4, 3, 0, 0, 26], [
                [0, '#deb089'], [0.62, '#bd8056'], [1, '#7c4a2b']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#3f1f0e'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-rx - 2, -2);
            ctx.quadraticCurveTo(-rx - 6, -ry - 6, -4, -ry - 8);
            ctx.lineTo(4, -ry - 10);
            ctx.quadraticCurveTo(rx + 2, -ry - 6, rx, -6);
            ctx.lineTo(10, -14); ctx.lineTo(-4, -15); ctx.lineTo(-14, -8);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-rx + 1, -10); ctx.lineTo(-10, -18);
            ctx.moveTo(-rx + 4, -15); ctx.lineTo(-4, -22);
            ctx.stroke();

            ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.7;
            ctx.beginPath(); ctx.moveTo(7, -12); ctx.lineTo(11, 2); ctx.stroke();

            const eyeY = -2;
            [-5.8, 8.5].forEach(ex => {
                if (isDead) {
                    ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2);
                    ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 2); ctx.lineTo(ex + 2.4, eyeY); ctx.lineTo(ex - 3.2, eyeY + 2);
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
                    ctx.beginPath();
                    ctx.moveTo(ex - 5, eyeY - 5.2); ctx.lineTo(ex + 4.5, eyeY - 3.2);
                    ctx.stroke();
                    ctx.fillStyle = (awak || stance) ? '#09090b' : '#f8fafc';
                    ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.3;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.2, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = stance ? '#38bdf8' : (awak ? '#fde047' : '#d97706');
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, (awak || stance) ? 2.2 : 1.7, 0, Math.PI * 2); ctx.fill();
                }
            });

            ctx.fillStyle = '#18181b';
            ctx.beginPath();
            ctx.moveTo(-6, 15); ctx.lineTo(9, 15); ctx.lineTo(2, 22); ctx.closePath(); ctx.fill();
            const my = 10.5;
            if (isAtk || isHurt) {
                ctx.fillStyle = '#450a0a';
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.ellipse(2, my, 5.4, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.fillRect(-2.5, my - 2.4, 9, 1.8);
            } else {
                ctx.strokeStyle = '#3f1f0e'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.moveTo(-4, my); ctx.quadraticCurveTo(2, my - 1.5, 9, my - 0.5); ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const awak = isAwakened(fighter);
            const stance = isStanceActive(fighter);
            const counterAnim = (fighter && fighter.customState && fighter.customState.counterAnimTimer) || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const breath = Math.sin(t * 0.1) * 2.2;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -18);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 92);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -68 : -96 + breath * 0.4;
            let torsoLean = 0.06;
            let lFootX = -22, lFootY = -5, rFootX = 24, rFootY = -5;
            let lHandX = -14, lHandY = -126 + breath;
            let rHandX = 36, rHandY = -138 + breath;

            if (counterAnim > 0) {
                // カウンター掌底突き出しポーズ！
                torsoLean = 0.34;
                lHandX = -18; lHandY = -130;
                rHandX = 94;  rHandY = -136;
            } else if (stance) {
                // 帝王の見切り構えポーズ（腰を落とし片手を前・片手を胸元に構える！）
                hipY = -88;
                torsoLean = -0.10;
                lFootX = -28; rFootX = 28;
                lHandX = 22; lHandY = -146;
                rHandX = 46; rHandY = -120;
            } else if (pose === 'walk') {
                const cyc = t * 0.28;
                lFootX = -14 + Math.sin(cyc) * 24;
                rFootX = 14 - Math.sin(cyc) * 24;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 16) ? 1 : 0.3;
                if (vr === 'lowHeavy') {
                    torsoLean = 0.12;
                    rFootX = 34; rFootY = af < 7 ? -38 : -5;
                } else {
                    torsoLean = 0.28 * ext;
                    rHandX = 34 + ext * 62;
                    rHandY = -138;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 62, shY = hipY - cosT * 62;

            // 常時龍気オーラ（覚醒時は黒金＋稲妻、見切り構え中は蒼金リング＆HP消耗オーラ）
            if (pose !== 'ko') {
                const auraR = awak ? 96 : (stance ? 84 : 66);
                const ag = ctx.createRadialGradient(0, -96, 10, 0, -96, auraR);
                if (stance) {
                    ag.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
                    ag.addColorStop(0.55, 'rgba(239, 68, 68, 0.28)');
                    ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                } else {
                    ag.addColorStop(0, awak ? 'rgba(250, 204, 21, 0.42)' : 'rgba(245, 158, 11, 0.16)');
                    ag.addColorStop(0.55, awak ? 'rgba(24, 24, 27, 0.45)' : 'rgba(15, 23, 42, 0.10)');
                    ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                }
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.ellipse(0, -96, auraR * 0.82, auraR * 1.15, 0, 0, Math.PI * 2); ctx.fill();

                if (awak) {
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 2.2;
                    for (let i = 0; i < 3; i++) {
                        const sx = Math.sin(t * 0.25 + i * 2.1) * 44;
                        const sy = -30 - ((t * 5 + i * 55) % 145);
                        ctx.beginPath();
                        ctx.moveTo(sx, sy); ctx.lineTo(sx + 8, sy - 14); ctx.lineTo(sx - 6, sy - 26);
                        ctx.stroke();
                    }
                }
            }

            if (!awak) {
                const sway = Math.sin(t * 0.14) * 9;
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(shX - 24, shY - 6);
                ctx.quadraticCurveTo(-56 + sway, hipY - 12, -62 + sway, -6);
                ctx.lineTo(-22 + sway * 0.5, -14);
                ctx.lineTo(14, -8);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
            }

            const lElb = H.solveIK(shX - 16, shY + 5, lHandX, lHandY, 33, 33, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 16, shY + 5, lElb.jx, lElb.jy, 13.5, 11.2, awak ? '#bd8056' : '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 11.2, 9.2, '#bd8056', '#3f1f0e');

            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 47, 46, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 47, 46, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 10, hipY, lKnee.jx, lKnee.jy, 15, 11.8, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 11.8, 9.2, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, hipX + 10, hipY, rKnee.jx, rKnee.jy, 15, 11.8, '#27272a', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 11.8, 9.2, '#27272a', '#09090b');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(ft[0] - 10, ft[1] - 5, 28, 11, 3.5); ctx.fill(); ctx.stroke();
            });

            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            const skinG = H.cGrad(ctx, 'kokuryu_torso', 'linear', [-22, -70, 24, 0], [
                [0, '#e3b289'], [0.5, '#bd8056'], [1, '#7c4a2b']
            ]);
            ctx.fillStyle = skinG;
            ctx.strokeStyle = '#3f1f0e'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-24, -68, 48, 66, 10); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#09090b'; ctx.fillRect(-24, -10, 48, 10);
            ctx.fillStyle = '#facc15'; ctx.fillRect(-4, -10, 14, 10);

            if (!awak) {
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.3;
                ctx.fillRect(-25, -68, 17, 60); ctx.strokeRect(-25, -68, 17, 60);
                ctx.fillRect(10, -68, 15, 60);  ctx.strokeRect(10, -68, 15, 60);
            } else {
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(-18, -56); ctx.quadraticCurveTo(-4, -44, 12, -54);
                ctx.quadraticCurveTo(18, -32, -8, -22);
                ctx.quadraticCurveTo(6, -14, 16, -24);
                ctx.stroke();
            }

            state.drawFace(ctx, { x: 2, y: -74, scale: 1.02 });
            ctx.restore();

            const rElb = H.solveIK(shX + 15, shY + 5, rHandX, rHandY, 34, 34, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 15, shY + 5, rElb.jx, rElb.jy, 14, 11.5, awak ? '#d89b6e' : '#27272a', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 11.5, 9.5, '#d89b6e', '#3f1f0e');

            // 帝王の見切り構え中：回転する二重見切りリング＆反撃射程ヒント
            if (stance && pose !== 'ko') {
                ctx.save();
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 3.6;
                ctx.beginPath(); ctx.arc(14, -108, 52 + Math.sin(t * 0.65) * 4, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2.0;
                ctx.setLineDash([10, 6]);
                ctx.beginPath(); ctx.arc(14, -108, 66, t * 0.12, t * 0.12 + Math.PI * 2); ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }

            // 頭上バッジ（見切り構え中 / 龍神覚醒中）
            if ((stance || awak) && pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 144);
                if (facingDir < 0) ctx.scale(-1, 1);
                const label = stance ? '👁️ 見切り構え (HP消耗)' : '🐉 龍神覚醒!!';
                const bw = stance ? 116 : 84;
                ctx.fillStyle = 'rgba(24, 12, 8, 0.92)';
                ctx.strokeStyle = stance ? '#ef4444' : '#facc15'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = stance ? '#fca5a5' : '#fde047';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, 0, 4);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'blackDragonWave') {
                const isGold = !!(effect.data && effect.data.awakened);
                drawEnergyDragonHead(ctx, 0, 0, isGold ? 1.25 : 1.05, false, isGold);
            } else if (effect.kind === 'dragonKiBurst') {
                const prog = f / maxL;
                const fade = Math.max(0, 1 - prog);
                ctx.save();
                ctx.globalAlpha = fade;
                const r = 34 + prog * 155;
                const bg = ctx.createRadialGradient(0, -90, 8, 0, -90, r);
                bg.addColorStop(0, '#ffffff');
                bg.addColorStop(0.35, '#fde047');
                bg.addColorStop(0.7, 'rgba(245, 158, 11, 0.72)');
                bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(0, -90, r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(0, -90, r * 0.92, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'dragonGroundPillars') {
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                [0, 1, 2].forEach(idx => {
                    const startF = idx * 4;
                    if (f < startF) return;
                    const grow = Math.min(1, (f - startF) / 6);
                    const px = (idx - 1) * 72;
                    const ph = 185 * grow;
                    const pg = ctx.createLinearGradient(px, 0, px, -ph);
                    pg.addColorStop(0, '#f59e0b');
                    pg.addColorStop(0.55, '#fde047');
                    pg.addColorStop(1, 'rgba(255, 255, 255, 0)');
                    ctx.fillStyle = pg;
                    ctx.fillRect(px - 22, -ph, 44, ph);
                });
                ctx.restore();
            } else if (effect.kind === 'twinDragonSuper') {
                const prog = Math.min(1, f / 24);
                const fade = f > maxL - 8 ? Math.max(0, (maxL - f) / 8) : 1;
                ctx.save();
                ctx.globalAlpha = fade;

                ctx.fillStyle = 'rgba(5, 6, 14, 0.45)';
                ctx.fillRect(0, 0, 900, 520);

                const tx = effect.x;
                const ty = effect.y - 98;
                const leftX = (tx - 320) + prog * 310;
                const rightX = (tx + 320) - prog * 310;

                drawEnergyDragonHead(ctx, leftX, ty - 18, 1.85, false, false);
                drawEnergyDragonHead(ctx, rightX, ty + 18, 1.85, true, true);

                if (f >= 20) {
                    const bp = (f - 20) / Math.max(1, maxL - 20);
                    const bg = ctx.createRadialGradient(tx, ty, 12, tx, ty, 65 + bp * 195);
                    bg.addColorStop(0, '#ffffff');
                    bg.addColorStop(0.35, '#fde047');
                    bg.addColorStop(0.7, 'rgba(245, 158, 11, 0.65)');
                    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = bg;
                    ctx.beginPath(); ctx.arc(tx, ty, 65 + bp * 195, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isAwakened(fighter);
            if (fighter.customState && fighter.customState.stanceActive) {
                endKokuryuStance(fighter, 30);
            }

            if (moveKey === 'heavy') {
                kokuryuAudio.playDragonRoar(false);
                battleCtx.spawnCallout(awak ? '🐉⚡ 龍神・黒龍波!!' : '🐉 覇気・黒龍波!!', fighter.x, fighter.y - 205, '#fde047');
                battleCtx.spawnProjectile({
                    kind: 'blackDragonWave',
                    delayFrames: 7,
                    y: fighter.y - 115,
                    speed: awak ? 15.8 : 13.4,
                    radius: awak ? 48 : 40,
                    hitHeight: 130,
                    damage: awak ? 142 : 126,
                    hitLevel: 'high',
                    causesKnockdown: awak,
                    data: { awakened: awak }
                });
            } else if (moveKey === 'fwdHeavy') {
                kokuryuAudio.playFlashStep();
                if (opponent && opponent.hp > 0) {
                    const dist = Math.abs(opponent.x - fighter.x);
                    if (dist > 110) {
                        const warpX = Math.max(battleCtx.STAGE_LEFT + 20, Math.min(battleCtx.STAGE_RIGHT - 20, opponent.x - dir * 82));
                        battleCtx.spawnHitSparks(fighter.x, fighter.y - 100, '#facc15', 14);
                        fighter.x = warpX;
                    }
                }
                battleCtx.spawnCallout('⚡ 瞬歩・龍閃!!', fighter.x, fighter.y - 205, '#fde047');
            } else if (moveKey === 'lowHeavy') {
                kokuryuAudio.playDragonRoar(false);
                battleCtx.shakeScreen(10, 9);
                const centerX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 135));
                battleCtx.spawnEffect({
                    kind: 'dragonGroundPillars',
                    x: centerX,
                    y: battleCtx.GROUND_Y,
                    life: 24,
                    facing: dir
                });
                battleCtx.spawnCallout('🐉 地割れ・黄金龍柱!!', centerX, fighter.y - 195, '#facc15');
            } else if (moveKey === 'special') {
                // 崩し単発：『龍気爆破』（ガード粉砕の爆発攻撃！）
                kokuryuAudio.playDragonRoar(true);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnEffect({
                    kind: 'dragonKiBurst',
                    x: fighter.x + dir * 65,
                    y: battleCtx.GROUND_Y,
                    life: 20,
                    facing: dir
                });
                battleCtx.spawnCallout('💥🐉 龍気爆破!!', fighter.x, fighter.y - 205, '#fde047');
            } else if (moveKey === 'super') {
                kokuryuAudio.playDragonRoar(true);
                battleCtx.flashScreen('#fde047', 10);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnCallout('🐉⚡ 裏・路地裏極意『双龍滅殺陣』!!', fighter.x, fighter.y - 220, '#fde047');
                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 190));

                battleCtx.spawnEffect({
                    kind: 'twinDragonSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 44,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [10, 15, 20, 25, 30, 35];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 35;
                            if (Math.abs(opponent.x - fx.x) <= 210) {
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 26 : 10, isFinal ? 18 : 9);
                                if (isFinal) {
                                    kokuryuAudio.playDragonRoar(true);
                                    ctx2.flashScreen('#ffffff', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 95, '#fde047', '#ffffff', 220, 9, 22);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '双龍滅殺陣',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 168 : 48,
                                    hitstun: isFinal ? 44 : 14,
                                    pushback: isFinal ? 36 : 5,
                                    launchVy: isFinal ? -13.5 : -3,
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
            const cs = fighter.customState || (fighter.customState = {
                awakened: false, stanceActive: false, stanceFrames: 0, stanceCooldown: 0, counterAnimTimer: 0, cpuStanceTimer: 0
            });
            if ((cs.stanceCooldown || 0) > 0) cs.stanceCooldown--;
            if ((cs.counterAnimTimer || 0) > 0) cs.counterAnimTimer--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            // 帝王の見切り構え持続中：移動停止＆HP徐々に減少（毎秒約4.5%、HP1で停止＆自動解除）
            if (cs.stanceActive) {
                if (!playing || fighter.hp <= 1 || !fighter.isGrounded || fighter.state === 'hit' || fighter.state === 'dizzy' || fighter.state === 'ko' || fighter.isDown) {
                    endKokuryuStance(fighter, 45);
                } else {
                    cs.stanceFrames = (cs.stanceFrames || 0) + 1;
                    fighter.vx = 0;
                    fighter.guardHold = false;
                    fighter.state = 'idle';
                    const drainPerFrame = Math.max(0.55, (fighter.maxHp * 0.045) / 60);
                    fighter.hp = Math.max(1, fighter.hp - drainPerFrame);
                    if (cs.stanceFrames % 10 === 0) {
                        battleCtx.pushParticle({
                            x: fighter.x + (Math.random() - 0.5) * 44,
                            y: fighter.y - 65 - Math.random() * 65,
                            vx: (Math.random() - 0.5) * 1.4,
                            vy: -2.2,
                            color: cs.stanceFrames % 20 === 0 ? '#ef4444' : '#fde047',
                            size: 4,
                            life: 16
                        });
                    }
                    if (!fighter.isP1) {
                        cs.cpuStanceTimer = (cs.cpuStanceTimer || 0) - 1;
                        if (cs.cpuStanceTimer <= 0 || fighter.hp <= fighter.maxHp * 0.15) {
                            endKokuryuStance(fighter, 120);
                        }
                    } else if (fighter.hp <= 1) {
                        endKokuryuStance(fighter, 60);
                        battleCtx.spawnCallout('💢 体力限界…見切り解除！', fighter.x, fighter.y - 205, '#f87171');
                    }
                }
            } else if (!fighter.isP1 && playing && fighter.hp > fighter.maxHp * 0.28 && (cs.stanceCooldown || 0) <= 0 && fighter.isGrounded && (fighter.state === 'idle' || fighter.state === 'walk')) {
                // CPU裏ボス黒龍も中距離でときどき見切り構えを使用！
                const opp = battleCtx.opponent;
                if (opp && Math.abs(opp.x - fighter.x) < 230 && Math.random() < 0.008) {
                    startKokuryuStance(fighter, true);
                }
            }

            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            if (!cs.awakened && fighter.hp > 0 && hpPct <= 0.50 && playing) {
                cs.awakened = true;
                kokuryuAudio.playDragonRoar(true);
                battleCtx.flashScreen('#fde047', 12);
                battleCtx.shakeScreen(18, 14);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 95, '#fde047', '#f59e0b', 195, 8, 20);
                battleCtx.spawnCallout('🐉⚡ 龍神覚醒!!「ここからが本番だ!!」', fighter.x, fighter.y - 220, '#fde047');
                const opp = battleCtx.opponent;
                if (opp && opp.hp > 0 && Math.abs(opp.x - fighter.x) < 220) {
                    opp.vx = (opp.x >= fighter.x ? 1 : -1) * 16;
                }
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.awakened && fighter.state !== 'attack') {
                cs.awakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.18;
            fighter.atkMult = Number((baseAtk * (cs.awakened ? 1.15 : 1.0)).toFixed(3));
            if (cs.awakened && !cs.stanceActive && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.15));
            }
            if (cs.awakened && playing) {
                fighter.meter = Math.min(100, (fighter.meter || 0) + 0.10);
            }
        }
    });
})();
