'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入⑤：地下の配管工「マンホール・ジャック」(manhole)
 * - 固有ギミック①『永続マンホール2点設置＆回収（自動罠なし）』：
 *   ・マンホールの外で ↓＋強：足元に鉄のマンホールを設置（最大2個・時間経過では消えない！）
 *   ・マンホールの上で ↓＋強：マンホールを回収（超必殺ゲージ+14%ボーナス）
 * - 固有ギミック②『地下ワープ（2個設置時・マンホール上で ↓ 0.4秒長押し）』：
 *   マンホールの上で ↓ を0.4秒長押しすると、ズボッと地下へ潜ってもう片方のマンホールへ瞬間ワープ！
 * - 固有ギミック③『遠隔・小ワニ左右奇襲（2個設置時・マンホール上で ↓＋崩）』：
 *   マンホールの上で ↓＋崩 を押すと蓋を叩いて合図し、もう片方のマンホールから小ワニが飛び出して左右両方向へ噛みつき攻撃！
 * - ピンチ姿（HP35%以下）：配管スチーム暴発＆背後のマンホールから下水道ワニが顔を出し威嚇（攻撃+14%・速度+15%）！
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

    const manholeAudio = {
        playIronClang(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = heavy ? [320, 680, 1180] : [520, 1060];
            freqs.forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx === 0 ? 'triangle' : 'square';
                o.frequency.setValueAtTime(f, now);
                o.frequency.exponentialRampToValueAtTime(f * 0.78, now + (heavy ? 0.24 : 0.12));
                g.gain.setValueAtTime(idx === 0 ? 0.20 : 0.08, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.14));
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + (heavy ? 0.28 : 0.15));
            });
        },
        playSteamBlast() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.24);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.2);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const g = ac.createGain();
                g.gain.setValueAtTime(0.22, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                src.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.25);
            } catch (_) {}
        },
        playPipeWarp() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [440, 310, 580, 860].forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, now + i * 0.045);
                g.gain.setValueAtTime(0.16, now + i * 0.045);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.10);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.12);
            });
        }
    };

    const MANHOLE_STAND_RADIUS = 50;
    const WARP_HOLD_FRAMES = 24; // 0.4秒長押し

    function isSteamOverdrive(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.steamOverdrive);
    }

    function getMyManholes(fighter) {
        return window.BABCharRegistry.getEffects().filter(fx => fx.kind === 'groundManholePipe' && fx.owner === fighter && fx.life > 0);
    }

    function findStandingManhole(fighter, radius) {
        const traps = getMyManholes(fighter);
        const r = radius || MANHOLE_STAND_RADIUS;
        let best = null;
        let bestDist = Infinity;
        for (let i = 0; i < traps.length; i++) {
            const d = Math.abs(fighter.x - traps[i].x);
            if (d <= r && d < bestDist) {
                bestDist = d;
                best = traps[i];
            }
        }
        return best;
    }

    function drawIronManholeCover(ctx, x, y, r, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        const cg = H.cGrad(ctx, 'manhole_lid', 'radial', [-r * 0.3, -r * 0.3, 2, 0, 0, r], [
            [0, '#94a3b8'], [0.6, '#475569'], [1, '#1e293b']
        ]);
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.65, 0); ctx.lineTo(r * 0.65, 0);
        ctx.moveTo(0, -r * 0.65); ctx.lineTo(0, r * 0.65);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = `900 ${Math.max(8, Math.round(r * 0.42))}px "Noto Sans JP", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('下水', 0, 1);
        ctx.restore();
    }

    function drawSewerGatorHead(ctx, x, y, scale, snapOpen, flipX) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale((flipX ? -1 : 1) * (scale || 1), scale || 1);
        const open = snapOpen ? 0.40 : 0.14;
        ctx.save();
        ctx.rotate(open);
        ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-8, 2, 34, 9, 4); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.rotate(-open);
        ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-12, -14); ctx.lineTo(28, -10); ctx.lineTo(30, 3); ctx.lineTo(-12, 3);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        [4, 12, 20].forEach(fx => {
            ctx.beginPath(); ctx.moveTo(fx, 3); ctx.lineTo(fx + 2.5, 9); ctx.lineTo(fx + 5, 3); ctx.fill();
        });
        ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(2, -12, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.ellipse(3, -12, 1.3, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.restore();
    }

    function spawnPermanentManhole(fighter, xPos, battleCtx) {
        const clampedX = Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, xPos));
        const existing = getMyManholes(fighter);
        const holeNum = existing.some(fx => fx.data && fx.data.holeNum === 1) ? 2 : 1;
        manholeAudio.playIronClang(false);
        battleCtx.spawnEffect({
            kind: 'groundManholePipe',
            x: clampedX,
            y: battleCtx.GROUND_Y,
            life: 99999, // 回収しない限り時間経過では消えない永続設置！
            maxLife: 99999,
            worldSpace: true,
            data: { holeNum, lidLift: 0 },
            onUpdate(fx) {
                if (typeof gameState !== 'undefined' && gameState !== 'playing') {
                    fx.life = 0;
                    return;
                }
                if (fx.life > 0) fx.life = 99999; // 永続維持
                if (fx.data && fx.data.lidLift > 0) fx.data.lidLift--;
            }
        });
        return holeNum;
    }

    window.BABCharRegistry.register({
        id: 'manhole',
        name: 'マンホール・ジャック',
        title: '🕳️ 地下の配管工',
        type: 'tricky',
        rawTypeLabel: '永続2点ワープ＆小ワニ遠隔奇襲',
        color: '#facc15',
        subColor: '#38bdf8',
        cardColorClass: 'text-yellow-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S20〜・超必殺KO/残70秒以上スピード勝利）で解放',
        rumorHint: '裏チャレンジ20戦目以降、超必殺技でトドメを刺すか残り70秒以上の電撃勝利を収めると、マンホールの蓋を盾にする地下迷宮の配管工が飛び出してくるらしい…（2周目限定）',
        desc: '永続マンホール2点設置・回収・↓長押しワープ＆↓崩小ワニ',
        summary: '↓＋強で永続マンホールを最大2個設置（上で↓＋強で回収＆ゲージ回復）！2個設置時はマンホール上で【↓を0.4秒長押し】でもう片方へ地下ワープ、【↓＋崩】でもう片方から小ワニが左右へ飛び出し攻撃！',

        headRx: 18.5,
        headRy: 20,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1110,
            atk: 1.07,
            speed: 6.1,
            cpuSpeed: 5.5,
            mtr: 1.08,
            jumpVy: -17.0,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: 'モンキーレンチ殴り',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 174,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.5, hitstun: 16, pushback: 10
            },
            light2: {
                name: '鉄蓋バッシュ',
                attr: 'high',
                damage: 60,
                range: 188,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '配管スマッシュダウン',
                attr: 'mid',
                damage: 88,
                range: 204,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'マンホール蓋クラッシュ',
                attr: 'mid',
                damage: 130,
                range: 214,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '鉄蓋フリスビー投擲',
                cmd: '強',
                attr: 'high',
                damage: 118,
                range: 255,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 1.0, hitstun: 22, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '鉄蓋シールドタックル',
                cmd: '→＋強',
                attr: 'mid',
                damage: 132,
                range: 238,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 14.5, hitstun: 25, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: 'マンホール設置 ／ 上で回収',
                cmd: '↓＋強（最大2個永続・上で回収!）',
                attr: 'low',
                damage: 106,
                range: 220,
                startup: 7, active: 8, recovery: 13,
                lungeSpeed: 6.5, hitstun: 24, pushback: 15,
                knockdown: true
            },
            special: {
                name: '高圧スチーム破裂 ／ 穴上↓＋崩:小ワニ左右奇襲',
                cmd: '崩 ／ 2個設置＋穴上で↓＋崩:小ワニ',
                attr: 'break',
                damage: 150,
                range: 244,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 7.4, hitstun: 28, pushback: 24,
                knockdown: true
            },
            super: {
                name: '地下迷宮大決壊・下水道ワニ大襲来',
                cmd: '超必殺ボタン（前方近〜中距離）',
                attr: 'super',
                damage: 352,
                range: 285,
                startup: 5, active: 40, recovery: 15,
                lungeSpeed: 0, hitstun: 44, pushback: 34,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                steamOverdrive: false,
                warpHoldFrames: 0,
                warpCooldown: 0,
                warpNeedRelease: false,
                gatorSignalFrames: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18.5;
            const ry = headInfo.headRy || 20;
            const fs = faceState || 'normal';
            const over = isSteamOverdrive(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            ctx.fillStyle = '#cf9166';
            ctx.fillRect(-7, ry - 4, 14, 14);
            const faceG = H.cGrad(ctx, 'manhole_face', 'radial', [3, -4, 3, 0, 0, 26], [
                [0, '#f3c59e'], [0.65, '#d6976a'], [1, '#9a5f38']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#5c3116'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 黄色い安全ヘルメット＋ヘッドランプ
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.arc(0, -8, rx + 3, Math.PI, 0);
            ctx.lineTo(rx + 8, -7); ctx.lineTo(-rx - 5, -7);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = over ? '#ef4444' : '#e0f2fe';
            ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(10, -15, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (over) {
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(-4, -14); ctx.lineTo(-9, -9); ctx.stroke();
            }

            const eyeY = -1;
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
                    ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 2.2, eyeY); ctx.lineTo(ex - 3, eyeY + 2);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.3;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 3.8, 2.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = over ? '#dc2626' : '#09090b';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, 1.7, 0, Math.PI * 2); ctx.fill();
                }
            });

            // 立派な濃い口ひげ＋口
            ctx.fillStyle = '#27140d';
            ctx.beginPath();
            ctx.ellipse(-2, 8.5, 6.5, 3.5, -0.15, 0, Math.PI * 2);
            ctx.ellipse(7, 8.5, 6.5, 3.5, 0.15, 0, Math.PI * 2);
            ctx.fill();
            if (isAtk || isHurt || over) {
                ctx.fillStyle = '#7f1d1d';
                ctx.beginPath(); ctx.ellipse(2.5, 13, 4.4, 3.0, 0, 0, Math.PI * 2); ctx.fill();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const over = isSteamOverdrive(fighter);
            const cs = (fighter && fighter.customState) || {};
            const holdProg = Math.min(1, (cs.warpHoldFrames || 0) / WARP_HOLD_FRAMES);
            const breath = Math.sin(t * 0.12) * 2;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
            }

            // ↓長押しワープチャージ中：足元に青い円形ワープチャージリング表示！
            if (holdProg > 0.05 && pose !== 'ko') {
                ctx.save();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.ellipse(0, -4, 38, 11, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.ellipse(0, -4, 38, 11, 0, -Math.PI * 0.5, -Math.PI * 0.5 + holdProg * Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            let hipX = 0, hipY = pose === 'crouch' ? -64 : -92 + breath * 0.4;
            let torsoLean = 0.08;
            let lFootX = -19, lFootY = -5, rFootX = 21, rFootY = -5;
            let lHandX = -16, lHandY = -124 + breath;
            let rHandX = 32, rHandY = -128 + breath;
            let wrenchAng = -0.35;

            if (pose === 'walk') {
                const cyc = t * 0.28;
                lFootX = -12 + Math.sin(cyc) * 20;
                rFootX = 12 - Math.sin(cyc) * 20;
            } else if ((cs.gatorSignalFrames || 0) > 0) {
                // 蓋をコンコン叩いて小ワニへ合図するモーション！
                hipY = -66; torsoLean = 0.32;
                rHandX = 16; rHandY = -28 + Math.sin(t * 1.4) * 8;
                wrenchAng = 2.6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                torsoLean = 0.24 * ext;
                rHandX = 34 + ext * 54; rHandY = -128;
                wrenchAng = 1.25;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56, shY = hipY - cosT * 56;

            // ピンチ姿：蒸気暴発＆背後のマンホールから下水道ワニ出現！
            if (over && pose !== 'ko') {
                for (let s = 0; s < 4; s++) {
                    const prog = ((t * 0.08 + s * 0.25) % 1);
                    ctx.fillStyle = `rgba(224, 242, 254, ${(1 - prog) * 0.65})`;
                    ctx.beginPath();
                    ctx.arc(-26 - prog * 28, -110 - prog * 45, 7 + prog * 12, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = '#09090b';
                ctx.beginPath(); ctx.ellipse(-52, -4, 28, 7, 0, 0, Math.PI * 2); ctx.fill();
                drawSewerGatorHead(ctx, -44, -22 + Math.sin(t * 0.2) * 3, 1.05, pose === 'attack' || (t % 30 < 12), false);
            }

            // 背負い高圧銅パイプタンク
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = over ? '#e0f2fe' : '#451a03'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-28, hipY - 58, 16, 42, 6); ctx.fill(); ctx.stroke();

            // 後ろ腕＋巨大な鉄マンホール盾
            const lElb = H.solveIK(shX - 12, shY + 5, lHandX, lHandY, 29, 29, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 12, shY + 5, lElb.jx, lElb.jy, 11.5, 9.5, '#f97316', '#7c2d12');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.5, 8, '#d6976a', '#5c3116');
            if (!(pose === 'attack' && vr === 'heavy' && af >= 6)) {
                drawIronManholeCover(ctx, lHandX - 4, lHandY + 4, 23, t * 0.03);
            }

            // 脚
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 43, 42, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 43, 42, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 14, 11, '#1e3a8a', '#0f172a');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 11, 9, '#1e3a8a', '#0f172a');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 14, 11, '#1d4ed8', '#0f172a');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 11, 9, '#1d4ed8', '#0f172a');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#ca8a04';
                ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 9, ft[1] - 6, 25, 11, 3); ctx.fill(); ctx.stroke();
            });

            // 胴体
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#ea580c';
            ctx.strokeStyle = '#431407'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-21, -62, 42, 60, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#1e3a8a';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-18, -42, 36, 44, 6); ctx.fill(); ctx.stroke();
            ctx.fillRect(-14, -60, 7, 22);
            ctx.fillRect(7, -60, 7, 22);
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(-10.5, -38, 2.8, 0, Math.PI * 2); ctx.arc(10.5, -38, 2.8, 0, Math.PI * 2); ctx.fill();

            state.drawFace(ctx, { x: 2, y: -66, scale: 0.98 });
            ctx.restore();

            // 前腕＋特大モンキーレンチ
            const rElb = H.solveIK(shX + 12, shY + 5, rHandX, rHandY, 30, 30, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 12, shY + 5, rElb.jx, rElb.jy, 12, 9.5, '#fb923c', '#7c2d12');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.5, 8, '#f3c59e', '#5c3116');

            ctx.save();
            ctx.translate(rHandX + 4, rHandY - 2);
            ctx.rotate(wrenchAng);
            ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
            ctx.fillRect(-4, -44, 8, 52); ctx.strokeRect(-4, -44, 8, 52);
            ctx.beginPath();
            ctx.arc(0, -48, 12, 0.4, Math.PI * 1.9);
            ctx.lineTo(0, -44);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();

            // 頭上ステータスバッジ（設置数・ワープ/小ワニ案内・蒸気暴発）
            if (pose !== 'ko') {
                const traps = getMyManholes(fighter);
                const onHole = traps.length >= 2 && !!findStandingManhole(fighter, MANHOLE_STAND_RADIUS);
                if (traps.length > 0 || over) {
                    ctx.save();
                    ctx.translate(hipX + 2, hipY - 136);
                    if (facingDir < 0) ctx.scale(-1, 1);
                    let label = `🕳️ 設置 ${traps.length}/2`;
                    if (holdProg > 0.05) label = '🕳️ ワープ中...';
                    else if (onHole) label = '🕳️ ↓長押:ワープ / ↓崩:小ワニ';
                    else if (traps.length >= 2) label = '🕳️ 2点開通! (穴上で発動)';
                    else if (over) label = `🐊蒸気暴発! (${traps.length}/2)`;
                    const bw = onHole ? 148 : 114;
                    ctx.fillStyle = 'rgba(12, 16, 24, 0.90)';
                    ctx.strokeStyle = onHole ? '#38bdf8' : (over ? '#4ade80' : '#facc15'); ctx.lineWidth = 1.3;
                    ctx.beginPath(); ctx.roundRect(-bw * 0.5, -6, bw, 16, 4); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = onHole ? '#7dd3fc' : (over ? '#86efac' : '#fef08a');
                    ctx.font = '900 8.6px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(label, 0, 5);
                    ctx.restore();
                }
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'manholeLidShot') {
                drawIronManholeCover(ctx, 0, 0, 24, f * 0.55);
            } else if (effect.kind === 'groundManholePipe') {
                // 永続設置マンホール (worldSpace)
                const owner = effect.owner;
                const traps = owner ? getMyManholes(owner) : [];
                const linked = traps.length >= 2;
                const holeNum = (effect.data && effect.data.holeNum) || 1;
                const lidLift = (effect.data && effect.data.lidLift) || 0;

                ctx.save();
                // 2個設置時は地下で繋がっていることを示す点線パイプラインを描画（穴1側で1回だけ）
                if (linked && traps[0] === effect && traps[1]) {
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
                    ctx.lineWidth = 3;
                    ctx.setLineDash([8, 6]);
                    ctx.beginPath();
                    ctx.moveTo(traps[0].x, traps[0].y + 8);
                    ctx.lineTo(traps[1].x, traps[1].y + 8);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }

                ctx.translate(effect.x, effect.y);
                // 穴本体
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = linked ? '#38bdf8' : '#facc15'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.ellipse(0, -3, 35, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // 蓋（飛び出し時は浮き上がる）
                ctx.fillStyle = '#475569';
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.ellipse(0, -4 - Math.min(20, lidLift * 1.4), 30, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // 番号ラベル
                ctx.fillStyle = linked ? '#7dd3fc' : '#fde047';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(linked ? `穴${holeNum}⚡開通` : `穴${holeNum}`, 0, 14);
                ctx.restore();
            } else if (effect.kind === 'miniGatorTwinAttack') {
                // もう片方のマンホールから小ワニ2匹が左右へ飛び出し噛みつき攻撃！(worldSpace)
                const prog = Math.min(1, f / 10);
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                const spread = 18 + prog * 88;
                const arcY = -18 - Math.sin(prog * Math.PI) * 34;

                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);

                // 左右への噛みつきスプラッシュ波
                ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
                ctx.lineWidth = 4.5;
                ctx.beginPath();
                ctx.arc(-spread - 12, arcY, 26, Math.PI * 0.6, Math.PI * 1.4);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(spread + 12, arcY, 26, -Math.PI * 0.4, Math.PI * 0.4);
                ctx.stroke();

                // 右向き小ワニ＆左向き小ワニ！
                drawSewerGatorHead(ctx, spread, arcY, 0.92, f % 6 < 3, false);
                drawSewerGatorHead(ctx, -spread, arcY, 0.92, f % 6 < 3, true);

                ctx.fillStyle = '#86efac';
                ctx.font = '900 12px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🐊🐊 小ワニ左右奇襲!!', 0, -78);
                ctx.restore();
            } else if (effect.kind === 'sewerGatorSuper') {
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                const rise = Math.min(1, f / 12);
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);
                const wg = ctx.createLinearGradient(0, 0, 0, -240);
                wg.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
                wg.addColorStop(0.55, 'rgba(224, 242, 254, 0.72)');
                wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = wg;
                ctx.fillRect(-68, -240 * rise, 136, 240 * rise);
                ctx.save();
                ctx.translate(0, -110 * rise);
                ctx.rotate(-Math.PI * 0.42);
                drawSewerGatorHead(ctx, 0, 0, 2.55, f % 6 < 3, false);
                ctx.restore();
                ctx.fillStyle = '#4ade80';
                ctx.font = '900 16px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🐊💦 地下迷宮大決壊!!', 0, -210);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const over = isSteamOverdrive(fighter);
            const cs = fighter.customState || (fighter.customState = {});
            cs.warpHoldFrames = 0;

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'fwdHeavy') {
                manholeAudio.playIronClang(moveKey === 'fwdHeavy');
                if (moveKey === 'fwdHeavy') {
                    battleCtx.spawnCallout('🛡️ 鉄蓋シールドタックル!!', fighter.x, fighter.y - 195, '#facc15');
                }
            } else if (moveKey === 'heavy') {
                manholeAudio.playIronClang(true);
                battleCtx.spawnCallout('🕳️ 鉄蓋フリスビー!!', fighter.x, fighter.y - 195, '#facc15');
                battleCtx.spawnProjectile({
                    kind: 'manholeLidShot',
                    delayFrames: 6,
                    y: fighter.y - 112,
                    speed: over ? 16.5 : 14.0,
                    radius: 34,
                    hitHeight: 112,
                    damage: over ? 132 : 118,
                    hitLevel: 'high'
                });
            } else if (moveKey === 'lowHeavy') {
                // マンホールの上で ↓＋強 ➔ 回収！ ／ 外で ↓＋強 ➔ 永続設置（最大2個）！
                const standing = findStandingManhole(fighter, MANHOLE_STAND_RADIUS);
                if (standing) {
                    standing.life = 0;
                    manholeAudio.playIronClang(false);
                    fighter.meter = Math.min(100, (fighter.meter || 0) + 14);
                    battleCtx.spawnHitSparks(standing.x, battleCtx.GROUND_Y - 12, '#facc15', 10);
                    battleCtx.spawnCallout('🕳️ マンホール回収!! (ゲージ+14%)', fighter.x, fighter.y - 195, '#fde047');
                } else {
                    const existing = getMyManholes(fighter);
                    if (existing.length < 2) {
                        const num = spawnPermanentManhole(fighter, fighter.x, battleCtx);
                        battleCtx.spawnCallout(
                            existing.length + 1 >= 2
                                ? `🕳️ 穴${num}設置!! 2点開通！(↓長押:ワープ / ↓崩:小ワニ)`
                                : `🕳️ 穴${num}設置!! (あと1個で開通!)`,
                            fighter.x, fighter.y - 195, '#38bdf8'
                        );
                    } else {
                        manholeAudio.playIronClang(false);
                        battleCtx.spawnCallout('🕳️ 2個設置済!!（穴の上で↓＋強で回収）', fighter.x, fighter.y - 190, '#94a3b8');
                    }
                }
            } else if (moveKey === 'special') {
                // 2個設置済み ＆ マンホール上で ↓＋崩 ➔ もう片方のマンホールから小ワニが左右へ飛び出し攻撃！
                const traps = getMyManholes(fighter);
                const standing = findStandingManhole(fighter, MANHOLE_STAND_RADIUS);
                if (fighter.inputDown && traps.length >= 2 && standing) {
                    const other = traps.find(t => t !== standing);
                    if (other) {
                        fighter.hasHit = true; // 本体側のガード崩し近接当たり判定を抑止し、遠隔小ワニ専用技にする！
                        fighter.vx = 0;
                        cs.gatorSignalFrames = 20;
                        if (other.data) other.data.lidLift = 18;
                        manholeAudio.playIronClang(false);
                        manholeAudio.playSteamBlast();
                        battleCtx.spawnCallout('🐊🐊 地下連絡!! もう片方から小ワニ奇襲!!', fighter.x, fighter.y - 205, '#4ade80');
                        battleCtx.spawnEffect({
                            kind: 'miniGatorTwinAttack',
                            x: other.x,
                            y: battleCtx.GROUND_Y,
                            life: 24,
                            worldSpace: true,
                            data: { hitDone: false },
                            onUpdate(fx, ctx2) {
                                if (fx.frame === 8 && fx.data && !fx.data.hitDone && opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                    // もう片方のマンホールから左右それぞれ約122px以内の敵に噛みつきダメージ！（ガード可能な中段）
                                    if (Math.abs(opponent.x - fx.x) <= 122 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 115) {
                                        fx.data.hitDone = true;
                                        ctx2.shakeScreen(11, 9);
                                        ctx2.spawnHitSparks(opponent.x, opponent.y - 70, '#4ade80', 18);
                                        ctx2.spawnCallout('🐊💥 小ワニ噛みつきヒット!!', opponent.x, opponent.y - 165, '#4ade80');
                                        ctx2.resolveHit(opponent, {
                                            name: 'マンホール小ワニ左右奇襲',
                                            variant: 'lowHeavy',
                                            baseType: 'heavy',
                                            damage: over ? 118 : 96,
                                            hitstun: 25,
                                            pushback: 12,
                                            launchVy: -9.5,
                                            meterGain: 14,
                                            hitLevel: 'mid',
                                            causesKnockdown: true
                                        });
                                    }
                                }
                            }
                        });
                        return;
                    }
                }
                // 通常（2個未設置 or マンホール外 or ↓なし）：高圧スチーム破裂ブレイク！
                manholeAudio.playSteamBlast();
                battleCtx.spawnCallout(over ? '🐊💨 蒸気暴発＆ワニ噛み砕き!!' : '💨 高圧スチーム破裂ブレイク!!', fighter.x, fighter.y - 200, over ? '#4ade80' : '#bae6fd');
            } else if (moveKey === 'super') {
                manholeAudio.playIronClang(true);
                manholeAudio.playSteamBlast();
                battleCtx.flashScreen('#38bdf8', 9);
                battleCtx.shakeScreen(15, 12);
                battleCtx.spawnCallout('🐊💦 地下迷宮大決壊・下水道ワニ大襲来!!', fighter.x, fighter.y - 215, '#4ade80');
                const targetX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 155));
                battleCtx.spawnEffect({
                    kind: 'sewerGatorSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 40,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [7, 13, 19, 25, 31];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 31;
                            const inFront = (opponent.x - fighter.x) * dir >= -25;
                            if (inFront && Math.abs(opponent.x - fx.x) <= 135) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    manholeAudio.playSteamBlast();
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 85, '#4ade80', '#38bdf8', 195, 8, 20);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 9, isFinal ? 16 : 8);
                                ctx2.resolveHit(opponent, {
                                    name: '下水道ワニ大襲来',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 158 : 49,
                                    hitstun: isFinal ? 44 : 14,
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
            const cs = fighter.customState || (fighter.customState = {
                steamOverdrive: false, warpHoldFrames: 0, warpCooldown: 0, warpNeedRelease: false, gatorSignalFrames: 0
            });
            if ((cs.warpCooldown || 0) > 0) cs.warpCooldown--;
            if ((cs.gatorSignalFrames || 0) > 0) cs.gatorSignalFrames--;

            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            // ↓を離したら再ワープ許可（押しっぱなし無限往復を完全防止）
            const holdingDown = !!(fighter.inputDown || fighter.state === 'crouch');
            if (!holdingDown) {
                cs.warpNeedRelease = false;
                cs.warpHoldFrames = 0;
            }

            // マンホール2個設置時：片方の上で ↓ を0.4秒(24F)長押し ➔ もう片方のマンホールへ地下ワープ！
            if (playing && fighter.hp > 0 && fighter.isGrounded && holdingDown && !cs.warpNeedRelease && (cs.warpCooldown || 0) <= 0 &&
                fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'dizzy' && fighter.state !== 'ko' && !fighter.isDown && (fighter.guardStunTimer || 0) <= 0) {
                const traps = getMyManholes(fighter);
                const standing = traps.length >= 2 ? findStandingManhole(fighter, MANHOLE_STAND_RADIUS) : null;
                if (standing) {
                    cs.warpHoldFrames = (cs.warpHoldFrames || 0) + 1;
                    if (cs.warpHoldFrames >= WARP_HOLD_FRAMES) {
                        const other = traps.find(t => t !== standing);
                        if (other) {
                            cs.warpHoldFrames = 0;
                            cs.warpCooldown = 72; // 1.2秒クールダウン
                            cs.warpNeedRelease = true;
                            if (standing.data) standing.data.lidLift = 14;
                            if (other.data) other.data.lidLift = 18;
                            manholeAudio.playPipeWarp();
                            battleCtx.spawnHitSparks(standing.x, battleCtx.GROUND_Y - 10, '#38bdf8', 14);
                            fighter.x = Math.max(battleCtx.STAGE_LEFT + 20, Math.min(battleCtx.STAGE_RIGHT - 20, other.x));
                            fighter.vx = 0;
                            fighter.invincibleTimer = Math.max(fighter.invincibleTimer || 0, 14);
                            battleCtx.spawnImpactRing(other.x, battleCtx.GROUND_Y - 18, '#38bdf8', '#facc15', 105, 5, 13);
                            battleCtx.spawnCallout('🕳️⚡ 地下ワープ!!', other.x, fighter.y - 195, '#38bdf8');
                        }
                    }
                } else {
                    cs.warpHoldFrames = 0;
                }
            } else {
                cs.warpHoldFrames = 0;
            }

            // ピンチ時：配管蒸気暴発＆下水道ワニ出現
            if (!cs.steamOverdrive && fighter.hp > 0 && hpPct <= 0.35 && playing) {
                cs.steamOverdrive = true;
                manholeAudio.playSteamBlast();
                battleCtx.flashScreen('#bae6fd', 9);
                battleCtx.shakeScreen(12, 9);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 90, '#4ade80', '#bae6fd', 175, 7, 18);
                battleCtx.spawnCallout('🐊💨 配管蒸気暴発＆下水道ワニ出現!! (攻撃+14%・速度+15%)', fighter.x, fighter.y - 220, '#4ade80');
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.steamOverdrive && fighter.state !== 'attack') {
                cs.steamOverdrive = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.07;
            fighter.atkMult = Number((baseAtk * (cs.steamOverdrive ? 1.14 : 1.0)).toFixed(3));
            if (cs.steamOverdrive && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.15));
            }
        }
    });
})();
