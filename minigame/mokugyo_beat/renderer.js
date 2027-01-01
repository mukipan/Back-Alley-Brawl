// ============================================================================
// DJ和尚の爆音木魚 108ビート!! — ハロウィン寺院ライブステージ＆4レーン3Dハイウェイ描画
// v6: 縦横ゼロ歪み（実DPR・実アスペクト比1:1）・パッド完全幅同期・
//     ステージ/屋根/提灯/キャラ/鐘/判定文字の重なりゼロ設計
// ============================================================================
(function () {
    'use strict';

    const LANE_COLORS = [
        { main: '#fb923c', hi: '#fed7aa', glow: 'rgba(251, 146, 60, 0.55)',  key: 'D' },
        { main: '#38bdf8', hi: '#bae6fd', glow: 'rgba(56, 189, 248, 0.55)',  key: 'F' },
        { main: '#c084fc', hi: '#f3e8ff', glow: 'rgba(192, 132, 252, 0.55)', key: 'J' },
        { main: '#fb923c', hi: '#fed7aa', glow: 'rgba(251, 146, 60, 0.55)',  key: 'K' }
    ];

    const fighterCache = {};

    function getBodyRenderer(charId) {
        try {
            if (typeof CHARACTER_BODY_RENDERERS !== 'undefined' && CHARACTER_BODY_RENDERERS && typeof CHARACTER_BODY_RENDERERS[charId] === 'function') {
                return CHARACTER_BODY_RENDERERS[charId];
            }
        } catch (_) {}
        try {
            if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry &&
                typeof BABCharRegistry.isRegistered === 'function' &&
                BABCharRegistry.isRegistered(charId)) {
                return BABCharRegistry.getBodyRenderer(charId);
            }
        } catch (_) {}
        if (typeof window !== 'undefined' && window.BABCharRegistry &&
            typeof window.BABCharRegistry.isRegistered === 'function' &&
            window.BABCharRegistry.isRegistered(charId)) {
            return window.BABCharRegistry.getBodyRenderer(charId);
        }
        return null;
    }

    function drawAuthenticChar(ctx, charId, sx, sy, sc, opts) {
        const o = opts || {};
        const fn = getBodyRenderer(charId);
        if (!fn) return false;
        if (!fighterCache[charId]) {
            const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : 456;
            fighterCache[charId] = {
                id: charId, name: charId, x: 0, y: gY, vx: 0, vy: 0,
                facing: 1, hp: 1000, maxHp: 1000, meter: 100,
                isP1: true, isGrounded: true,
                state: 'idle', _trueState: 'idle', faceState: 'normal',
                isLowHpPinch: false, attackType: null, attackVariant: null, attackFrame: 0,
                animTime: 0, invincibleTimer: 0, customState: {}, afterimages: []
            };
        }
        const f = fighterCache[charId];
        f.facing = o.facing !== undefined ? o.facing : 1;
        f.state = o.state || 'idle';
        f._trueState = f.state;
        f.faceState = o.faceState || (f.state === 'attack' ? 'attack' : 'normal');
        f.animTime = Math.floor(o.animTime || window.frameCounter || 0);
        f.attackType = o.attackType || null;
        f.attackVariant = o.attackVariant || f.attackType || null;
        f.attackFrame = o.attackFrame || 0;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(f.facing * sc, sc);
        if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
        try {
            fn.call(f, ctx);
            ctx.restore();
            return true;
        } catch (_) {
            ctx.restore();
            return false;
        }
    }

    // =========================================================================
    // True CSS-Pixel 3D Perspective 4-Lane Highway Geometry
    // W, H are CSS logical pixels (zero stretch, crisp fonts on EVERY phone!)
    // =========================================================================
    function getHighwayMetrics(W, H) {
        const isPortrait = H > W * 1.02;
        const isCompactLand = !isPortrait && H < 330;
        const topY = isPortrait
            ? Math.max(82, Math.round(H * 0.23))
            : (isCompactLand ? Math.max(54, Math.round(H * 0.25)) : Math.max(96, Math.round(H * 0.26)));
        const bottomPadGap = isPortrait ? 22 : (isCompactLand ? 18 : 26);
        const judgeY = Math.round(H - Math.max(bottomPadGap, H * 0.085));
        const botY = H;
        // Wide, readable 4-lane highway centered cleanly (never overlaps edges!)
        const botHalfW = isPortrait
            ? Math.min(W * 0.485, Math.max(135, W * 0.485))
            : Math.min(W * 0.43, Math.max(195, H * 0.88));
        const topHalfW = Math.max(54, botHalfW * (isPortrait ? 0.30 : 0.34));
        return { isPortrait, isCompactLand, topY, judgeY, botY, topHalfW, botHalfW, hwH: Math.max(60, judgeY - topY) };
    }

    function projectLaneY(u, m) {
        // Gentle arcade perspective (K=1.15) keeps visual speed steady & eliminates bottom-edge LCD ghosting!
        const K = 1.15;
        const uc = Math.max(-0.05, Math.min(1.22, u));
        const depth = uc <= 1
            ? (1 / (1 + (1 - uc) * K) - 1 / (1 + K)) / (1 - 1 / (1 + K))
            : 1 + (uc - 1) * 1.18;
        const y = m.topY + (m.judgeY - m.topY) * depth;
        const halfW = m.topHalfW + (m.botHalfW - m.topHalfW) * Math.max(0, depth);
        const scale = Math.max(0.26, halfW / m.botHalfW);
        return { y, halfW, scale, depth };
    }

    function laneEdgesX(laneIdx, halfW, W) {
        const laneW = (halfW * 2) / 4;
        const x0 = W * 0.5 - halfW + laneIdx * laneW;
        return { x0, x1: x0 + laneW, cx: x0 + laneW * 0.5, laneW };
    }

    function clientNormXToLane(normX, W, H) {
        const m = getHighwayMetrics(W, H);
        const px = normX * W;
        const rel = (px - (W * 0.5 - m.botHalfW)) / Math.max(1, m.botHalfW * 2);
        return Math.max(0, Math.min(3, Math.floor(rel * 4)));
    }

    // =========================================================================
    // 1. Halloween × Neon Buddhist Temple Live Stage (Always Clear of Lyrics!)
    // =========================================================================
    function drawHalloweenTempleStage(ctx, W, H, m, state) {
        const t = state.visualTime || 0;
        const beatFrac = state.beatPhase || 0;
        const beatPulse = Math.pow(1 - beatFrac, 2.4);
        const isFudo = (state.combo >= 30);

        // 1. Deep Halloween Twilight Sky
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, isFudo ? '#2a0616' : '#0b0618');
        sky.addColorStop(0.32, isFudo ? '#4c0f24' : '#1f0d38');
        sky.addColorStop(0.62, '#12081e');
        sky.addColorStop(1, '#05040a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // 2. Harvest Halloween Moon centered cleanly inside stage sky
        const moonX = W * 0.5;
        const moonY = m.topY * 0.46;
        const moonR = Math.max(16, Math.min(m.topY * 0.34, W * 0.11)) + beatPulse * 2;
        const mg = ctx.createRadialGradient(moonX, moonY, moonR * 0.25, moonX, moonY, moonR * 2.3);
        mg.addColorStop(0, isFudo ? 'rgba(254, 240, 138, 0.90)' : 'rgba(254, 243, 199, 0.85)');
        mg.addColorStop(0.40, isFudo ? 'rgba(239, 68, 68, 0.42)' : 'rgba(249, 115, 22, 0.34)');
        mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(moonX, moonY, moonR * 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isFudo ? '#fef08a' : '#ffedd5';
        ctx.beginPath(); ctx.arc(moonX, moonY, moonR * 0.72, 0, Math.PI * 2); ctx.fill();

        // 3. Sweeping Halloween Purple/Orange Concert Spotlights
        const beams = [
            { ox: W * 0.16, col: isFudo ? '239, 68, 68' : '249, 115, 22', sway: Math.sin(t * 1.4) * W * 0.14 },
            { ox: W * 0.84, col: isFudo ? '250, 204, 21' : '168, 85, 247', sway: Math.cos(t * 1.3) * W * 0.14 }
        ];
        beams.forEach((bm) => {
            const g = ctx.createLinearGradient(bm.ox, 0, bm.ox + bm.sway, m.topY + 28);
            g.addColorStop(0, `rgba(${bm.col}, ${0.26 + beatPulse * 0.14})`);
            g.addColorStop(1, `rgba(${bm.col}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(bm.ox - 6, 0); ctx.lineTo(bm.ox + 6, 0);
            ctx.lineTo(bm.ox + bm.sway + 54, m.topY + 28);
            ctx.lineTo(bm.ox + bm.sway - 54, m.topY + 28);
            ctx.closePath(); ctx.fill();
        });

        // 4. Temple Pagoda Roof Eaves (kept crisp at top of stage)
        const stageY = m.topY + 2;
        ctx.fillStyle = '#0e071a';
        ctx.strokeStyle = isFudo ? '#facc15' : '#a855f7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(W * 0.05, Math.max(8, m.topY * 0.22));
        ctx.quadraticCurveTo(W * 0.5, Math.max(2, m.topY * 0.04), W * 0.95, Math.max(8, m.topY * 0.22));
        ctx.lineTo(W * 0.89, Math.max(16, m.topY * 0.34));
        ctx.lineTo(W * 0.11, Math.max(16, m.topY * 0.34));
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Hanging Jack-o'-Lanterns cleanly on outer edges (never colliding with guest characters!)
        const lanternXList = m.isPortrait ? [0.09, 0.91] : [0.07, 0.17, 0.83, 0.93];
        const lr = Math.max(6, Math.min(12, m.topY * 0.10)) + beatPulse * 1.0;
        lanternXList.forEach((rx, idx) => {
            const lx = W * rx;
            const sw = Math.sin(t * 2.4 + idx * 1.4) * 3;
            const ly = Math.max(22, m.topY * 0.44);
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(lx, Math.max(10, m.topY * 0.24)); ctx.lineTo(lx + sw, ly - lr * 0.85); ctx.stroke();
            const lg = ctx.createRadialGradient(lx + sw, ly, 1, lx + sw, ly, lr * 2.0);
            lg.addColorStop(0, 'rgba(251, 146, 60, 0.55)'); lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx + sw, ly, lr * 2.0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#431407'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.ellipse(lx + sw, ly, lr * 1.1, lr * 0.86, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(lx + sw - lr * 0.42, ly - 1); ctx.lineTo(lx + sw - lr * 0.16, ly - lr * 0.30); ctx.lineTo(lx + sw - lr * 0.05, ly - 1);
            ctx.moveTo(lx + sw + lr * 0.42, ly - 1); ctx.lineTo(lx + sw + lr * 0.16, ly - lr * 0.30); ctx.lineTo(lx + sw + lr * 0.05, ly - 1);
            ctx.fill();
        });

        // 5. Audio-Reactive Equalizer Bars behind DJ Booth
        const eqCount = m.isPortrait ? 16 : 24;
        const eqSpan = W * 0.86;
        const eqX0 = (W - eqSpan) * 0.5;
        const eqGap = 3;
        const eqW = Math.max(2, (eqSpan - eqGap * (eqCount - 1)) / eqCount);
        for (let i = 0; i < eqCount; i++) {
            const wave = 0.25 + 0.75 * Math.abs(Math.sin(t * 7.5 + i * 0.65));
            const h = (4 + wave * (m.topY * 0.28)) * (0.65 + beatPulse * 0.55);
            const col = isFudo
                ? (i % 2 === 0 ? 'rgba(250, 204, 21, 0.46)' : 'rgba(239, 68, 68, 0.46)')
                : (i % 3 === 0 ? 'rgba(249, 115, 22, 0.42)' : (i % 3 === 1 ? 'rgba(168, 85, 247, 0.42)' : 'rgba(56, 189, 248, 0.38)'));
            ctx.fillStyle = col;
            ctx.fillRect(eqX0 + i * (eqW + eqGap), stageY - h, eqW, h);
        }

        // 6. Authentic Main-Game Characters Sized Cleanly Inside Stage Height (`topY`)!
        const charSc = Math.max(0.22, Math.min(0.46, (m.topY * 0.72) / 145));
        const djAttack = (state.lastHitAge < 0.22);

        if (isFudo) {
            const fr = Math.max(28, m.topY * 0.52) + beatPulse * 6;
            const fg = ctx.createRadialGradient(W * 0.5, stageY - fr * 0.55, 4, W * 0.5, stageY - fr * 0.55, fr * 1.45);
            fg.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
            fg.addColorStop(0.45, 'rgba(239, 68, 68, 0.45)');
            fg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(W * 0.5, stageY - fr * 0.55, fr * 1.45, 0, Math.PI * 2); ctx.fill();
        }

        // Guest wings clearly separated from DJ Osho & screen edges
        const wingDist = Math.min(W * 0.34, Math.max(m.topHalfW + 18, W * 0.23));
        if (wingDist >= 56 && W * 0.5 - wingDist >= 26) {
            drawAuthenticChar(ctx, 'melo', W * 0.5 - wingDist, stageY - beatPulse * 4, charSc * 0.86, {
                facing: 1, state: djAttack ? 'attack' : 'idle', attackType: 'light',
                attackFrame: Math.floor(t * 24) % 14, animTime: t * 60
            });
            drawAuthenticChar(ctx, isFudo ? 'amaterasu' : 'hellshred', W * 0.5 + wingDist, stageY - beatPulse * 4, charSc * 0.86, {
                facing: -1, state: djAttack ? 'attack' : 'idle', attackType: 'light',
                attackFrame: Math.floor(t * 24) % 14, animTime: t * 60 + 18
            });
        }

        // Center Star: DJ和尚 (mokugyo)
        const drewOsho = drawAuthenticChar(ctx, 'mokugyo', W * 0.5, stageY - beatPulse * 3, charSc * 1.0, {
            facing: Math.sin(t * 1.8) >= 0 ? 1 : -1,
            state: djAttack ? 'attack' : 'idle',
            attackType: isFudo ? 'special' : 'light',
            attackFrame: Math.floor(t * 30) % 18,
            animTime: t * 60
        });
        if (!drewOsho) {
            ctx.fillStyle = '#fde047';
            ctx.font = `900 ${Math.max(11, Math.min(18, Math.round(m.topY * 0.22)))}px "Black Ops One", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.fillText('🥁 DJ和尚 LIVE!', W * 0.5, stageY - 6);
        }
    }

    // =========================================================================
    // 2. 4-Lane 3D Perspective Rhythm Highway (High-Contrast Arcade Clarity!)
    // =========================================================================
    function drawHighwayAndNotes(ctx, W, H, m, state, dpr) {
        const pxSnap = (v) => Math.round(v * (dpr || 1)) / (dpr || 1);
        const songT = state.songTime;
        const approachSec = state.approachSec;
        const isFudo = (state.combo >= 30);

        const pTop = projectLaneY(0, m);
        const pBot = projectLaneY(1.22, m);
        const pJdg = projectLaneY(1.0, m);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(W * 0.5 - pTop.halfW, pTop.y);
        ctx.lineTo(W * 0.5 + pTop.halfW, pTop.y);
        ctx.lineTo(W * 0.5 + pBot.halfW, pBot.y);
        ctx.lineTo(W * 0.5 - pBot.halfW, pBot.y);
        ctx.closePath();
        const hwG = ctx.createLinearGradient(0, pTop.y, 0, pBot.y);
        hwG.addColorStop(0, 'rgba(6, 5, 16, 0.90)');
        hwG.addColorStop(0.75, 'rgba(10, 8, 24, 0.95)');
        hwG.addColorStop(1, 'rgba(18, 12, 34, 0.98)');
        ctx.fillStyle = hwG;
        ctx.fill();

        ctx.save();
        ctx.clip();

        // Pressed Lane Glow Beams
        for (let l = 0; l < 4; l++) {
            const pressA = state.lanePressGlow[l] || 0;
            if (pressA <= 0.02) continue;
            const eTop = laneEdgesX(l, pTop.halfW, W);
            const eBot = laneEdgesX(l, pBot.halfW, W);
            const lg = ctx.createLinearGradient(0, pTop.y, 0, pJdg.y);
            lg.addColorStop(0, 'rgba(0,0,0,0)');
            lg.addColorStop(1, LANE_COLORS[l].glow);
            ctx.globalAlpha = pressA * 0.46;
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.moveTo(eTop.x0, pTop.y); ctx.lineTo(eTop.x1, pTop.y);
            ctx.lineTo(eBot.x1, pBot.y); ctx.lineTo(eBot.x0, pBot.y);
            ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1;
        }

        // Beat / Measure Lines (Locked to exact PCM-measured phaseOffset!)
        const beatSec = 60 / (state.activeBpm || 124);
        const phaseOff = state.beatPhaseOffset || 0;
        const startBeat = Math.max(0, Math.floor((songT - phaseOff - 0.1) / beatSec));
        const endBeat = Math.ceil((songT - phaseOff + approachSec) / beatSec);
        for (let b = startBeat; b <= endBeat; b++) {
            const bt = phaseOff + b * beatSec;
            const u = 1 - (bt - songT) / approachSec;
            if (u < 0 || u > 1.15) continue;
            const py = projectLaneY(u, m);
            const yy = pxSnap(py.y);
            const isBar = (b % 4 === 0);
            ctx.strokeStyle = isBar ? 'rgba(253, 224, 71, 0.36)' : 'rgba(148, 163, 184, 0.13)';
            ctx.lineWidth = isBar ? Math.max(1.2, 2.0 * py.scale) : 1;
            ctx.beginPath();
            ctx.moveTo(W * 0.5 - py.halfW, yy);
            ctx.lineTo(W * 0.5 + py.halfW, yy);
            ctx.stroke();
        }

        // Lane Dividers
        for (let d = 1; d <= 3; d++) {
            const tX = W * 0.5 - pTop.halfW + (pTop.halfW * 2) * (d / 4);
            const bX = W * 0.5 - pBot.halfW + (pBot.halfW * 2) * (d / 4);
            ctx.strokeStyle = d === 2 ? 'rgba(253, 224, 71, 0.38)' : 'rgba(148, 163, 184, 0.24)';
            ctx.lineWidth = d === 2 ? 1.8 : 1.2;
            ctx.beginPath(); ctx.moveTo(tX, pTop.y); ctx.lineTo(bX, pBot.y); ctx.stroke();
        }
        ctx.restore();

        // Outer Neon Highway Rails
        ctx.strokeStyle = isFudo ? '#fde047' : '#a855f7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 - pTop.halfW, pTop.y); ctx.lineTo(W * 0.5 - pBot.halfW, pBot.y);
        ctx.moveTo(W * 0.5 + pTop.halfW, pTop.y); ctx.lineTo(W * 0.5 + pBot.halfW, pBot.y);
        ctx.stroke();

        // Crisp Neon Judgment Line & 4 Receptor Pads
        ctx.save();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
        ctx.fillRect(W * 0.5 - pJdg.halfW, pJdg.y - 6, pJdg.halfW * 2, 12);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 - pJdg.halfW, pJdg.y);
        ctx.lineTo(W * 0.5 + pJdg.halfW, pJdg.y);
        ctx.stroke();

        const padH = m.isCompactLand ? 14 : 18;
        for (let l = 0; l < 4; l++) {
            const le = laneEdgesX(l, pJdg.halfW, W);
            const lc = LANE_COLORS[l];
            const pressed = (state.laneDown[l] || state.lanePressGlow[l] > 0.35);
            ctx.fillStyle = pressed ? lc.main : 'rgba(15, 23, 42, 0.84)';
            ctx.strokeStyle = pressed ? '#ffffff' : lc.main;
            ctx.lineWidth = pressed ? 2.6 : 1.8;
            ctx.beginPath();
            ctx.roundRect(le.x0 + 4, pJdg.y - padH * 0.5, le.laneW - 8, padH, 5);
            ctx.fill(); ctx.stroke();

            if (!m.isPortrait && !m.isCompactLand) {
                ctx.fillStyle = pressed ? '#09090b' : 'rgba(255,255,255,0.78)';
                ctx.font = '900 11px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(lc.key, le.cx, pJdg.y + 0.5);
            }
        }
        ctx.restore();

        // Visible Notes
        const visibleNotes = [];
        const notes = state.notes || [];
        for (let i = 0; i < notes.length; i++) {
            const nt = notes[i];
            if (nt.completed || nt.missed) continue;
            if (nt.judged && nt.kind !== 'hold') continue;
            const uHead = 1 - (nt.time - songT) / approachSec;
            const uTail = nt.kind === 'hold' ? (1 - (nt.endTime - songT) / approachSec) : uHead;
            if (uHead < -0.02 && uTail < -0.02) continue;
            if (uTail > 1.18) continue;
            visibleNotes.push({ nt, uHead, uTail });
        }

        // Hold Ribbons
        visibleNotes.forEach(({ nt, uHead, uTail }) => {
            if (nt.kind !== 'hold') return;
            const u0 = Math.max(0, Math.min(1.06, nt.holding ? 1.0 : uHead));
            const u1 = Math.max(0, Math.min(1.06, uTail));
            if (u0 <= u1 + 0.005) return;
            const p0 = projectLaneY(u0, m);
            const p1 = projectLaneY(u1, m);
            const e0 = laneEdgesX(nt.lane, p0.halfW, W);
            const e1 = laneEdgesX(nt.lane, p1.halfW, W);
            const lc = LANE_COLORS[nt.lane];
            const pad0 = e0.laneW * 0.22;
            const pad1 = e1.laneW * 0.22;

            ctx.fillStyle = nt.holding ? 'rgba(254, 240, 138, 0.72)' : lc.glow;
            ctx.strokeStyle = nt.holding ? '#ffffff' : lc.hi;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(e1.x0 + pad1, p1.y);
            ctx.lineTo(e1.x1 - pad1, p1.y);
            ctx.lineTo(e0.x1 - pad0, p0.y);
            ctx.lineTo(e0.x0 + pad0, p0.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        });

        // Chord Connector Bars
        const chordGroups = {};
        visibleNotes.forEach(({ nt, uHead }) => {
            if (nt.kind !== 'chord' || uHead < 0 || uHead > 1.12) return;
            const k = Math.round(nt.beat * 100);
            if (!chordGroups[k]) chordGroups[k] = [];
            chordGroups[k].push({ nt, uHead });
        });
        Object.values(chordGroups).forEach((grp) => {
            if (grp.length < 2) return;
            const u = grp[0].uHead;
            const py = projectLaneY(u, m);
            const lMin = Math.min(...grp.map((g) => g.nt.lane));
            const lMax = Math.max(...grp.map((g) => g.nt.lane));
            const eA = laneEdgesX(lMin, py.halfW, W);
            const eB = laneEdgesX(lMax, py.halfW, W);
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
            ctx.lineWidth = Math.max(2, 4.2 * py.scale);
            ctx.beginPath(); ctx.moveTo(eA.cx, py.y); ctx.lineTo(eB.cx, py.y); ctx.stroke();
        });

        // Crisp Solid Arcade Note Capsules (Pixel-snapped, zero ghosting / distinct Tom Fill & Crash visual pop!)
        const baseNoteH = m.isCompactLand ? 13 : 16;
        visibleNotes.forEach(({ nt, uHead }) => {
            if (nt.holding) return;
            if (uHead < 0 || uHead > 1.14) return;
            const py = projectLaneY(uHead, m);
            const cy = pxSnap(py.y);
            const le = laneEdgesX(nt.lane, py.halfW, W);
            const lc = LANE_COLORS[nt.lane];
            const isChord = nt.kind === 'chord';
            const isCrash = (nt.beatRole === 'crash');
            const isTom   = (nt.beatRole === 'tomH' || nt.beatRole === 'tomM' || nt.beatRole === 'tomL');
            const pad = Math.max(3, le.laneW * (isCrash ? 0.05 : 0.08));
            const nw = Math.max(8, le.laneW - pad * 2);
            const nh = Math.max(6, Math.round((isCrash ? baseNoteH + 2 : baseNoteH) * py.scale));
            const rad = Math.max(3, nh * 0.45);
            const x0 = pxSnap(le.x0 + pad);
            const y0 = pxSnap(cy - nh * 0.5);

            // Outer dark high-contrast rim so notes pop sharply against dark highway without bleeding
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.roundRect(x0 - 1.5, y0 - 1.5, nw + 3, nh + 3, rad + 1.5);
            ctx.fill();

            // Solid vivid note body (Climax Crash = Radiant Gold, Regular Chord = Warm Amber-Gold, Tom Fill = Emerald Mint, Standard = Lane Color!)
            ctx.fillStyle = isCrash ? '#fef08a' : (isChord ? '#facc15' : (isTom ? '#34d399' : lc.main));
            ctx.beginPath();
            ctx.roundRect(x0, y0, nw, nh, rad);
            ctx.fill();

            // Crisp bright border (extra radiant white rim on true Climax Crash!)
            ctx.strokeStyle = isCrash ? '#ffffff' : (isChord ? '#fef9c3' : (isTom ? '#ecfdf5' : lc.hi));
            ctx.lineWidth = isCrash ? Math.max(2.2, 3.0 * py.scale) : (isChord ? Math.max(1.6, 2.1 * py.scale) : (isTom ? Math.max(1.5, 2.0 * py.scale) : Math.max(1.2, 1.6 * py.scale)));
            ctx.stroke();
        });

        // Snappy Hit Burst Rings (Bigger golden/emerald burst on Crash & Tom Fill hits!)
        state.hitFx.forEach((fx) => {
            const le = laneEdgesX(fx.lane, pJdg.halfW, W);
            const prog = 1 - fx.life / fx.maxLife;
            const alpha = Math.max(0, fx.life / fx.maxLife);
            const sc = fx.scale || 1.0;
            ctx.save();
            ctx.globalAlpha = alpha * (sc > 1.1 ? 0.95 : 0.85);
            ctx.strokeStyle = fx.color;
            ctx.lineWidth = (2.6 * sc) * (1 - prog) + 0.8;
            ctx.beginPath();
            ctx.ellipse(le.cx, pJdg.y, le.laneW * (0.30 + prog * 0.36) * sc, (7 + prog * 13) * sc, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        });

        ctx.restore();

        // Joya-no-Kane Bell Mash Fever (Sized proportionally so zero overlap on short landscape!)
        if (state.bellActive) {
            const bx = W * 0.5;
            const by = m.topY + m.hwH * 0.42;
            const pulse = 1 + (state.bellShake || 0) * 0.12;
            const br = Math.max(20, Math.min(m.botHalfW * 0.34, m.hwH * 0.25)) * pulse;

            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(Math.sin(state.visualTime * 36) * (state.bellShake || 0) * 0.15);
            const bg = ctx.createRadialGradient(0, 0, br * 0.3, 0, 0, br * 1.9);
            bg.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
            bg.addColorStop(0.55, 'rgba(249, 115, 22, 0.34)');
            bg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, br * 1.9, 0, Math.PI * 2); ctx.fill();

            const bellG = ctx.createLinearGradient(-br, -br, br, br);
            bellG.addColorStop(0, '#fef08a'); bellG.addColorStop(0.45, '#d97706'); bellG.addColorStop(1, '#451a03');
            ctx.fillStyle = bellG; ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-br * 0.65, -br * 0.85);
            ctx.quadraticCurveTo(0, -br * 1.15, br * 0.65, -br * 0.85);
            ctx.lineTo(br * 0.92, br * 0.78);
            ctx.lineTo(-br * 0.92, br * 0.78);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#fef9c3';
            ctx.font = `900 ${Math.max(10, Math.round(br * 0.42))}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('除夜の鐘', 0, -br * 0.14);
            ctx.fillStyle = '#fde047';
            ctx.font = `900 ${Math.max(11, Math.round(br * 0.52))}px "Black Ops One", sans-serif`;
            ctx.fillText(`${state.bellHits} HIT!!`, 0, br * 0.38);
            ctx.restore();

            ctx.save();
            const prFont = Math.max(11, Math.min(16, Math.round(m.hwH * 0.08)));
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
            ctx.font = `900 ${prFont}px "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const remT = Math.max(0, state.bellRemainingSec || 0).toFixed(1);
            const prompt = `🔔 全レーン連打!! (残${remT}s)`;
            const pyPrompt = Math.min(m.judgeY - 22, by + br + prFont + 6);
            ctx.strokeText(prompt, bx, pyPrompt, W - 20);
            ctx.fillText(prompt, bx, pyPrompt, W - 20);
            ctx.restore();
            return; // Hide combo & judgeText cleanly while Bell Mash overlay is up!
        }

        // Combo & Judgment Callouts (Proportional CSS sizes, never overlapping!)
        const comboY = m.topY + m.hwH * 0.38;
        const judgeY = m.topY + m.hwH * 0.60;
        const comboPx = Math.max(20, Math.min(34, Math.round(m.hwH * 0.14)));
        const judgePx = Math.max(15, Math.min(24, Math.round(m.hwH * 0.095)));

        if (state.combo >= 2) {
            ctx.save();
            const cScale = 1 + Math.min(0.22, (state.comboPop || 0) * 0.22);
            ctx.translate(W * 0.5, comboY);
            ctx.scale(cScale, cScale);
            ctx.font = `900 ${comboPx}px "Black Ops One", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)'; ctx.lineWidth = 5;
            ctx.strokeText(String(state.combo), 0, 0);
            ctx.fillStyle = isFudo ? '#fde047' : '#ffffff';
            ctx.fillText(String(state.combo), 0, 0);
            ctx.font = `900 ${Math.max(9, Math.min(12, Math.round(comboPx * 0.36)))}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.fillStyle = isFudo ? '#fb923c' : '#bae6fd';
            ctx.fillText(isFudo ? '🔥 不動明王 COMBO 🔥' : 'COMBO', 0, Math.max(14, comboPx * 0.66));
            ctx.restore();
        }

        if (state.judgeTextTimer > 0 && state.judgeText) {
            ctx.save();
            const alpha = Math.min(1, state.judgeTextTimer * 3.5);
            const pop = 1 + Math.max(0, (state.judgeTextTimer - 0.42) * 0.9);
            ctx.globalAlpha = alpha;
            ctx.translate(W * 0.5, judgeY);
            ctx.scale(pop, pop);
            ctx.font = `900 ${judgePx}px "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4.2;
            ctx.strokeText(state.judgeText, 0, 0, m.botHalfW * 1.9);
            ctx.fillStyle = state.judgeColor || '#fde047';
            ctx.fillText(state.judgeText, 0, 0, m.botHalfW * 1.9);
            if (state.fastSlow) {
                ctx.font = `900 ${Math.max(9, Math.min(11, Math.round(judgePx * 0.48)))}px "Black Ops One", sans-serif`;
                ctx.fillStyle = state.fastSlow === 'FAST' ? '#38bdf8' : '#fb7185';
                ctx.fillText(state.fastSlow, 0, Math.max(12, judgePx * 0.78));
            }
            ctx.restore();
        }

        // Count-in Ready Indicator
        if (songT < 0) {
            ctx.save();
            const secLeft = Math.ceil(Math.abs(songT));
            const rPx = Math.max(18, Math.min(30, Math.round(m.hwH * 0.12)));
            ctx.font = `900 ${rPx}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 5;
            const txt = secLeft > 1 ? '🎃 READY...' : '🥁 108 BEAT GO!!';
            ctx.strokeText(txt, W * 0.5, m.topY + m.hwH * 0.48, W - 24);
            ctx.fillStyle = '#fef08a';
            ctx.fillText(txt, W * 0.5, m.topY + m.hwH * 0.48, W - 24);
            ctx.restore();
        }
    }

    function render(ctx, W, H, state, dpr) {
        const scale = dpr || 1;
        window.frameCounter = Math.floor((state.visualTime || 0) * 60);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const m = getHighwayMetrics(W, H);
        drawHalloweenTempleStage(ctx, W, H, m, state);
        drawHighwayAndNotes(ctx, W, H, m, state, scale);
    }

    window.MB_RENDER = {
        LANE_COLORS,
        getHighwayMetrics,
        clientNormXToLane,
        render
    };
})();
