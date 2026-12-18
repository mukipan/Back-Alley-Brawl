'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入①：泥だらけの高校球児「剛速球・マサキ」(masaki)
 * - 固有ギミック①『ストライクカウント（S0 ➔ S1 ➔ S2 ➔ 三振MAX）』：
 *   強攻撃の投球を当てるたびにカウントが進行し、2ストライクで次弾が【165km/h 剛炎ジャイロ魔球】に変化！
 * - 固有ギミック②『フルスイング打ち返し（ホームラン反射）』：
 *   崩しボタンの出始め（1〜16F）に相手の飛び道具を合わせると、威力1.35倍＆ガード粉砕でホームラン反射！
 * - 固有ギミック③『九回裏ツーアウト覚醒（案C：HP35%以下ピンチ覚醒）』：
 *   自分の残HPが35%以下になると「九回裏ツーアウト!!」応援コール＆紙吹雪・熱血炎オーラ発動！
 *   ユニフォームがさらに泥だらけになり、攻撃力+16%・移動速度+18%・投球1回ヒットで即2ストライク（炎魔球）チャージ！
 * - 超必殺『九回裏ツーアウト・逆転サヨナラ満塁弾』：前方近〜中距離の相手をかっ飛ばす（※遠距離は届かない）！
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

    const masakiAudio = {
        playBatCrack(isHomerun) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = isHomerun ? [1320, 2640, 3960] : [980, 1920];
            freqs.forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx === 0 ? 'triangle' : 'sine';
                o.frequency.setValueAtTime(f, now);
                o.frequency.exponentialRampToValueAtTime(f * 0.85, now + (isHomerun ? 0.34 : 0.14));
                g.gain.setValueAtTime(idx === 0 ? 0.24 : 0.12, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + (isHomerun ? 0.36 : 0.16));
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.38);
            });
        },
        playPitchWhoosh(isFireball) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = isFireball ? 'sawtooth' : 'sine';
            o.frequency.setValueAtTime(isFireball ? 920 : 640, now);
            o.frequency.exponentialRampToValueAtTime(isFireball ? 180 : 240, now + 0.12);
            g.gain.setValueAtTime(isFireball ? 0.22 : 0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.15);
        },
        // 九回裏ツーアウト・高校野球ブラス応援ファンファーレ！
        playBrassCheer() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const notes = [523.25, 659.25, 783.99, 1046.5];
            notes.forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(f, now + i * 0.065);
                g.gain.setValueAtTime(0.001, now + i * 0.065);
                g.gain.linearRampToValueAtTime(0.14, now + i * 0.065 + 0.015);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.22);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.065); o.stop(now + i * 0.065 + 0.24);
            });
        }
    };

    if (typeof window !== 'undefined') window.playMasakiBatCrack = masakiAudio.playBatCrack;

    function getStrikes(fighter) {
        return Math.max(0, Math.min(2, Number((fighter && fighter.customState && fighter.customState.strikes) || 0)));
    }

    function isClutchNinth(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.clutchNinth);
    }

    function drawBaseballBat(ctx, x, y, angle, scale, clutch) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);
        const bg = H.cGrad(ctx, clutch ? 'masaki_bat_clutch' : 'masaki_bat', 'linear', [-6, -62, 6, 12], clutch
            ? [[0, '#fef08a'], [0.45, '#f97316'], [1, '#991b1b']]
            : [[0, '#fde68a'], [0.55, '#d97706'], [1, '#78350f']]);
        ctx.fillStyle = bg;
        ctx.strokeStyle = clutch ? '#fde047' : '#451a03'; ctx.lineWidth = clutch ? 1.9 : 1.5;
        ctx.beginPath();
        ctx.moveTo(-2.5, 10);
        ctx.lineTo(-6.2, -56);
        ctx.quadraticCurveTo(0, -64, 6.2, -56);
        ctx.lineTo(2.5, 10);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-3.2, -6, 6.4, 17);
        ctx.restore();
    }

    function drawBaseballOrb(ctx, x, y, r, rot, isFire) {
        ctx.save();
        ctx.translate(x, y);
        if (isFire) {
            const fg = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.2);
            fg.addColorStop(0, '#ffffff');
            fg.addColorStop(0.4, '#fde047');
            fg.addColorStop(0.75, 'rgba(239, 68, 68, 0.78)');
            fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.rotate(rot || 0);
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(-r * 0.65, 0, r * 0.75, -0.75, 0.75);
        ctx.moveTo(r * 0.65, -r * 0.5);
        ctx.arc(r * 0.65, 0, r * 0.75, Math.PI - 0.75, Math.PI + 0.75);
        ctx.stroke();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'masaki',
        name: '剛速球・マサキ',
        title: '⚾ 泥だらけの高校球児',
        type: 'tricky',
        rawTypeLabel: '魔球ピッチ・反射＆九回裏覚醒',
        color: '#ef4444',
        subColor: '#f8fafc',
        cardColorClass: 'text-red-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S6〜・残HP60%以上/カウンター勝利）で解放',
        rumorHint: '裏チャレンジ6戦目以降、残HP60%以上の余裕勝利かカウンターヒットを決めて勝利すると、165km/hの魔球を投げる熱血高校球児が乱入するらしい…（2周目限定）',
        desc: 'HP35%で九回裏覚醒・炎魔球＆崩しホームラン反射',
        summary: '2ストライクでガード粉砕『165km/h炎魔球』＆崩し出始めで飛び道具をホームラン反射！さらに残HP35%以下で『九回裏ツーアウト覚醒』が発動し、攻撃+16%・速度+18%・1投で即2ストライクに！',

        headRx: 18.5,
        headRy: 20,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1050,
            atk: 1.07,
            speed: 6.8,
            cpuSpeed: 6.0,
            mtr: 1.10,
            jumpVy: -17.8,
            hpStep: 74,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: 'グローブ叩き',
                cmd: '弱',
                attr: 'high',
                damage: 50,
                range: 170,
                startup: 4, active: 6, recovery: 5,
                lungeSpeed: 5.8, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'バット小手打ち',
                attr: 'high',
                damage: 56,
                range: 188,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '送りバント突き飛ばし',
                attr: 'mid',
                damage: 82,
                range: 202,
                startup: 5, active: 6, recovery: 9,
                knockdown: true
            },
            comboHeavy: {
                name: 'かっ飛ばしバットアッパー',
                attr: 'mid',
                damage: 124,
                range: 214,
                startup: 6, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: '150km/h剛速球 ／ 165km/h炎魔球',
                cmd: '強（2ストライクで炎魔球!）',
                attr: 'high',
                damage: 110,
                range: 255,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.0, hitstun: 22, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '魂のヘッドスライディング',
                cmd: '→＋強',
                attr: 'mid',
                damage: 126,
                range: 242,
                startup: 6, active: 9, recovery: 12,
                lungeSpeed: 15.6, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: '土煙スライディングタックル',
                cmd: '↓＋強',
                attr: 'low',
                damage: 108,
                range: 226,
                startup: 7, active: 8, recovery: 13,
                lungeSpeed: 13.0, hitstun: 24, pushback: 15,
                knockdown: true
            },
            special: {
                name: 'フルスイング（ホームラン反射）',
                cmd: '崩しボタン（飛び道具打ち返し!）',
                attr: 'break',
                damage: 150,
                range: 242,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 7.4, hitstun: 28, pushback: 24,
                knockdown: true
            },
            super: {
                name: '九回裏ツーアウト・逆転サヨナラ満塁弾',
                cmd: '超必殺ボタン（前方近〜中距離）',
                attr: 'super',
                damage: 348,
                range: 285,
                startup: 5, active: 40, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { strikes: 0, clutchNinth: false };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18.5;
            const ry = headInfo.headRy || 20;
            const fs = faceState || 'normal';
            const clutch = isClutchNinth(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            ctx.fillStyle = '#cf8f63';
            ctx.fillRect(-7, ry - 4, 14, 14);
            const faceG = H.cGrad(ctx, 'masaki_face', 'radial', [3, -4, 3, 0, 0, 26], [
                [0, '#f0be96'], [0.65, '#d6976a'], [1, '#9c6038']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#5c3116'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 頬の泥汚れ＋絆創膏（九回裏覚醒中はさらに泥まみれ＋熱い汗！）
            ctx.fillStyle = clutch ? 'rgba(92, 52, 24, 0.72)' : 'rgba(92, 52, 24, 0.45)';
            ctx.beginPath(); ctx.ellipse(-9, 7, clutch ? 7 : 5, clutch ? 4 : 2.8, 0.2, 0, Math.PI * 2); ctx.fill();
            if (clutch) {
                ctx.beginPath(); ctx.ellipse(11, 11, 5.5, 3, -0.25, 0, Math.PI * 2); ctx.fill();
                H.drawSweatDrop(ctx, -14, -4, 0.9);
            }
            ctx.fillStyle = '#fde68a';
            ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1;
            ctx.fillRect(8, 3, 8, 4); ctx.strokeRect(8, 3, 8, 4);

            // 黒い野球帽＋ツバ＋「M」ロゴ
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = clutch ? '#fde047' : '#ef4444'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(0, -10, rx + 1, Math.PI, 0);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.moveTo(-10, -11); ctx.lineTo(rx + 12, -10); ctx.lineTo(rx + 8, -6); ctx.lineTo(-10, -8);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = clutch ? '#fde047' : '#ffffff';
            ctx.font = '900 9px "Black Ops One", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('M', 5, -14);

            // 熱血の目（九回裏覚醒時は闘志の赤い炎眼！）
            const eyeY = -1;
            [-5.5, 8.2].forEach(ex => {
                if (isDead) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2);
                    ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 2); ctx.lineTo(ex + 2.4, eyeY); ctx.lineTo(ex - 3.2, eyeY + 2);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.0, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = clutch ? '#dc2626' : '#09090b';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, clutch ? 2.1 : 1.8, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 0.7, eyeY - 1, 0.9, 0, Math.PI * 2); ctx.fill();
                }
            });

            const my = 10.5;
            if (isAtk || isHurt || fs === 'win' || clutch) {
                ctx.fillStyle = '#991b1b';
                ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.ellipse(2, my, 5.2, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, my - 2.4, 8, 1.8);
            } else {
                ctx.strokeStyle = '#5c3116'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(-3, my); ctx.quadraticCurveTo(2, my + 2.2, 7.5, my - 0.6); ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const breath = Math.sin(t * 0.13) * 2;
            const strikes = getStrikes(fighter);
            const clutch = isClutchNinth(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -66 : -94 + breath * 0.4;
            let torsoLean = 0.08;
            let lFootX = -19, lFootY = -5, rFootX = 21, rFootY = -5;
            let lHandX = -16, lHandY = -126 + breath;
            let rHandX = 28, rHandY = -134 + breath;
            let batAngle = -0.35;

            if (pose === 'walk') {
                const cyc = t * 0.34;
                lFootX = -12 + Math.sin(cyc) * 22;
                rFootX = 12 - Math.sin(cyc) * 22;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                if (vr === 'fwdHeavy' || vr === 'lowHeavy') {
                    hipY = -36; torsoLean = 0.78;
                    lHandX = 48; lHandY = -20;
                    rHandX = 56; rHandY = -22;
                } else if (vr === 'special') {
                    torsoLean = af < 7 ? -0.22 : 0.35;
                    rHandX = af < 7 ? -10 : 68;
                    rHandY = -134;
                    batAngle = af < 7 ? -1.4 : 1.55;
                } else {
                    torsoLean = 0.26 * ext;
                    rHandX = 32 + ext * 52; rHandY = -134;
                    batAngle = 1.25 * ext - 0.35;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56, shY = hipY - cosT * 56;

            // 九回裏ツーアウト覚醒オーラ＆スタンド応援紙吹雪！
            if (clutch && pose !== 'ko') {
                const cg = ctx.createRadialGradient(0, -90, 8, 0, -90, 82);
                cg.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
                cg.addColorStop(0.55, 'rgba(239, 68, 68, 0.26)');
                cg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = cg;
                ctx.beginPath(); ctx.ellipse(0, -90, 68, 86, 0, 0, Math.PI * 2); ctx.fill();

                const confCols = ['#fde047', '#ef4444', '#38bdf8', '#ffffff'];
                for (let c = 0; c < 6; c++) {
                    const cx = Math.sin(t * 0.12 + c * 1.4) * 48;
                    const cy = -18 - ((t * 3.2 + c * 28) % 155);
                    ctx.fillStyle = confCols[c % confCols.length];
                    ctx.fillRect(cx, cy, 4.5, 4.5);
                }
            }

            const lElb = H.solveIK(shX - 12, shY + 5, lHandX, lHandY, 29, 29, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 12, shY + 5, lElb.jx, lElb.jy, 11, 9, '#f8fafc', '#64748b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9, 7.5, '#d6976a', '#5c3116');
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(lHandX, lHandY, 12, 10, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 44, 43, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 44, 43, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 12.5, 9.5, clutch ? '#e7d5c0' : '#f8fafc', '#64748b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.2, 7.2, '#dc2626', '#7f1d1d');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 12.5, 9.5, clutch ? '#d6c0a5' : '#e2e8f0', '#64748b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.2, 7.2, '#dc2626', '#7f1d1d');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = clutch ? '#efe2d0' : '#f8fafc';
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-19, -62, 38, 60, 8); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1;
            [-12, -4, 4, 12].forEach(sx => { ctx.beginPath(); ctx.moveTo(sx, -60); ctx.lineTo(sx, -4); ctx.stroke(); });
            if (clutch) {
                // 九回裏覚醒：泥だらけのユニフォーム汚れ！
                ctx.fillStyle = 'rgba(120, 68, 32, 0.58)';
                ctx.beginPath(); ctx.ellipse(-8, -18, 9, 6, 0.3, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.ellipse(9, -46, 7, 5, -0.2, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(-19, -12, 38, 6);
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('路地高', 0, -34);

            state.drawFace(ctx, { x: 2, y: -66, scale: 0.98 });
            ctx.restore();

            const rElb = H.solveIK(shX + 12, shY + 5, rHandX, rHandY, 29, 29, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 12, shY + 5, rElb.jx, rElb.jy, 11, 9, '#dc2626', '#7f1d1d');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9, 7.5, '#f0be96', '#5c3116');
            drawBaseballBat(ctx, rHandX + 4, rHandY, batAngle, 1.0, clutch);

            if (pose === 'attack' && vr === 'special' && af >= 1 && af <= 16) {
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(28, -124, 52, -0.8, 0.8); ctx.stroke();
            }

            // 頭上のストライクカウント＆九回裏ツーアウト覚醒バッジ
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 134);
                if (facingDir < 0) ctx.scale(-1, 1);
                const label = clutch
                    ? (strikes >= 2 ? '🔥9回裏2死・炎魔球!' : `🔥9回裏2死 S${'●'.repeat(strikes)}${'○'.repeat(2 - strikes)}`)
                    : (strikes >= 2 ? '🔥165km/h魔球!' : `⚾ S ${'●'.repeat(strikes)}${'○'.repeat(2 - strikes)}`);
                const bw = clutch ? 114 : (strikes >= 2 ? 96 : 64);
                ctx.fillStyle = 'rgba(9, 12, 20, 0.90)';
                ctx.strokeStyle = (clutch || strikes >= 2) ? '#ef4444' : '#facc15';
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -6, bw, 16, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = clutch ? '#fde047' : (strikes >= 2 ? '#fca5a5' : '#fef08a');
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, 0, 5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'fastballPitch') {
                const isFire = !!(effect.data && effect.data.isFireball);
                drawBaseballOrb(ctx, 0, 0, isFire ? 18 : 13, f * 0.65, isFire);
            } else if (effect.kind === 'grandSlamSuper') {
                const prog = Math.min(1, f / 32);
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);
                const cols = ['#ef4444', '#f97316', '#fde047', '#4ade80', '#38bdf8'];
                cols.forEach((col, i) => {
                    ctx.strokeStyle = col;
                    ctx.lineWidth = 5;
                    ctx.beginPath();
                    ctx.arc(0, -10, 55 + prog * 95 + i * 6, Math.PI, Math.PI * 2);
                    ctx.stroke();
                });
                const by = -300 + Math.min(1, f / 22) * 240;
                drawBaseballOrb(ctx, 0, by, 34, f * 0.7, true);
                ctx.fillStyle = '#fde047';
                ctx.font = '900 18px "Black Ops One", "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('⚾ HOME RUN!! 逆転満塁弾!!', 0, -195);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const cs = fighter.customState || (fighter.customState = { strikes: 0, clutchNinth: false });
            const clutch = !!cs.clutchNinth;
            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                masakiAudio.playBatCrack(false);
            } else if (moveKey === 'heavy') {
                const isFire = (cs.strikes || 0) >= 2;
                if (isFire) cs.strikes = 0;
                masakiAudio.playPitchWhoosh(isFire);
                battleCtx.spawnCallout(isFire ? '🔥⚾ 165km/h 剛炎ジャイロ魔球!!' : '⚾ 150km/h 剛速球!!', fighter.x, fighter.y - 200, isFire ? '#ef4444' : '#f8fafc');
                battleCtx.spawnProjectile({
                    kind: 'fastballPitch',
                    delayFrames: 6,
                    y: fighter.y - 115,
                    speed: (isFire ? 20.5 : 15.2) * (clutch ? 1.12 : 1.0),
                    radius: isFire ? 38 : 26,
                    hitHeight: 112,
                    damage: isFire ? 158 : 104,
                    hitLevel: isFire ? 'mid' : 'high',
                    isGuardBreak: isFire,
                    causesKnockdown: isFire,
                    data: { isFireball: isFire },
                    onHit(owner) {
                        if (!isFire && owner && owner.customState) {
                            const add = owner.customState.clutchNinth ? 2 : 1;
                            owner.customState.strikes = Math.min(2, (owner.customState.strikes || 0) + add);
                            if (owner.customState.strikes >= 2) {
                                battleCtx.spawnCallout('⚾🔥 2ストライク!! 次弾165km/h魔球READY!', owner.x, owner.y - 215, '#ef4444');
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                masakiAudio.playBatCrack(true);
                battleCtx.spawnCallout('⚾ フルスイング（打ち返し構え）!!', fighter.x, fighter.y - 200, '#fde047');
            } else if (moveKey === 'super') {
                masakiAudio.playBatCrack(true);
                battleCtx.flashScreen('#fde047', 9);
                battleCtx.shakeScreen(14, 11);
                battleCtx.spawnCallout('⚾🌈 九回裏ツーアウト・逆転サヨナラ満塁弾!!', fighter.x, fighter.y - 215, '#fde047');
                // 射程制限：自分の前方155pxに発生（相手が遠すぎたら当たらない！）
                const targetX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 155));
                battleCtx.spawnEffect({
                    kind: 'grandSlamSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 40,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [7, 13, 19, 25, 31];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 31;
                            const inFront = (opponent.x - fighter.x) * dir >= -25;
                            if (inFront && Math.abs(opponent.x - fx.x) <= 130) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    masakiAudio.playBatCrack(true);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 75, '#ef4444', '#fde047', 195, 8, 20);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                ctx2.resolveHit(opponent, {
                                    name: '逆転サヨナラ満塁弾',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 158 : 48,
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 34 : 5,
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
            const cs = fighter.customState || (fighter.customState = { strikes: 0, clutchNinth: false });
            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            // 案C：HP35%以下で『九回裏ツーアウト覚醒』発動！
            if (!cs.clutchNinth && fighter.hp > 0 && hpPct <= 0.35 && playing) {
                cs.clutchNinth = true;
                masakiAudio.playBrassCheer();
                battleCtx.flashScreen('#fde047', 9);
                battleCtx.shakeScreen(10, 8);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 95, '#ef4444', '#fde047', 175, 7, 18);
                battleCtx.spawnCallout('⚾🔥 九回裏ツーアウト覚醒!! (攻撃+16%・速度+18%・1投で炎魔球!)', fighter.x, fighter.y - 220, '#fde047');
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.clutchNinth && fighter.state !== 'attack') {
                cs.clutchNinth = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.07;
            fighter.atkMult = Number((baseAtk * (cs.clutchNinth ? 1.16 : 1.0)).toFixed(3));
            if (cs.clutchNinth && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.18));
            }
        }
    });
})();
