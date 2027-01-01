// ============================================================================
// コインロッカー404 — Jホラー描画・全11段階イラスト＆ジャンプスケア演出 (v1)
// ============================================================================
(function () {
    'use strict';

    // Safe roundRect polyfill for older iOS Safari (<15.4)
    if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
        CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
            const rad = Math.min(typeof r === 'number' ? r : (Array.isArray(r) ? r[0] : 0), Math.abs(w) * 0.5, Math.abs(h) * 0.5);
            this.moveTo(x + rad, y);
            this.arcTo(x + w, y, x + w, y + h, rad);
            this.arcTo(x + w, y + h, x, y + h, rad);
            this.arcTo(x, y + h, x, y, rad);
            this.arcTo(x, y, x + w, y, rad);
            this.closePath();
            return this;
        };
    }

    // Draw a realistic creepy bloodshot eye tracking `(lookX, lookY)`!
    function drawTrackingEye(ctx, ex, ey, er, lookX, lookY, irisColor, slitPupil, blinkAmt) {
        ctx.save();
        ctx.translate(ex, ey);
        const openH = Math.max(0.08, 1 - (blinkAmt || 0));
        ctx.scale(1, openH);

        // Sclera (slightly yellowed/bloodshot)
        const sg = ctx.createRadialGradient(0, 0, er * 0.1, 0, 0, er);
        sg.addColorStop(0, '#fef2f2');
        sg.addColorStop(0.75, '#e2d4d4');
        sg.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, er, 0, Math.PI * 2);
        ctx.fill();

        // Tiny bloodshot veins
        ctx.strokeStyle = 'rgba(185,28,28,0.55)';
        ctx.lineWidth = Math.max(0.6, er * 0.08);
        for (let v = 0; v < 4; v++) {
            const a = v * 1.57 + 0.4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * er * 0.92, Math.sin(a) * er * 0.92);
            ctx.lineTo(Math.cos(a + 0.15) * er * 0.55, Math.sin(a + 0.15) * er * 0.55);
            ctx.stroke();
        }

        // Pupil offset toward look target
        const maxOff = er * 0.34;
        const ox = Math.max(-maxOff, Math.min(maxOff, (lookX || 0) * maxOff));
        const oy = Math.max(-maxOff, Math.min(maxOff, (lookY || 0) * maxOff));

        // Iris
        ctx.fillStyle = irisColor || '#b91c1c';
        ctx.beginPath();
        ctx.arc(ox, oy, er * 0.52, 0, Math.PI * 2);
        ctx.fill();

        // Pupil (round or vertical horror slit)
        ctx.fillStyle = '#050507';
        ctx.beginPath();
        if (slitPupil) {
            ctx.ellipse(ox, oy, er * 0.14, er * 0.46, 0, 0, Math.PI * 2);
        } else {
            ctx.arc(ox, oy, er * 0.28, 0, Math.PI * 2);
        }
        ctx.fill();

        // Cold wet specular highlight
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(ox - er * 0.16, oy - er * 0.16, Math.max(0.8, er * 0.14), 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = Math.max(1, er * 0.14);
        ctx.beginPath();
        ctx.arc(0, 0, er, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // Draw ANY of the 11 Horror Tiers (used on both main canvas & Bestiary previews!)
    function drawEntity(ctx, lv, r, t, opts) {
        const o = opts || {};
        const lx = o.lookX || 0;
        const ly = o.lookY || 0;
        const blinkPhase = Math.sin(t * 2.1 + (o.seed || lv * 3.7));
        const blink = blinkPhase > 0.96 ? (blinkPhase - 0.96) / 0.04 : 0;

        ctx.save();

        // Soft eerie outer aura for Ghost+ (Lv.4+)
        if (lv >= 4) {
            const tier = window.L404_DATA.TIERS[lv - 1];
            const pulse = 1 + Math.sin(t * 3.6 + lv) * 0.05;
            const ag = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, r * 1.24 * pulse);
            ag.addColorStop(0, tier.glow);
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.24 * pulse, 0, Math.PI * 2);
            ctx.fill();
        }

        // ---------------------------------------------------------------------
        // Lv.1: 呪いの五寸釘 (Cursed Iron Nail wrapped in red thread)
        // ---------------------------------------------------------------------
        if (lv === 1) {
            const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#64748b');
            g.addColorStop(0.7, '#334155');
            g.addColorStop(1, '#0f172a');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Red cursed threads crisscrossing
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = Math.max(1.4, r * 0.12);
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(-r * 0.72, k * r * 0.35 - r * 0.2);
                ctx.lineTo(r * 0.72, k * r * 0.35 + r * 0.2);
                ctx.stroke();
            }
            // Iron Nail silhouette diagonally across orb
            ctx.save();
            ctx.rotate(-0.65);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(-r * 0.12, -r * 0.62, r * 0.24, r * 1.12);
            ctx.fillRect(-r * 0.36, -r * 0.68, r * 0.72, r * 0.20);
            // Blood tip
            ctx.fillStyle = '#b91c1c';
            ctx.beginPath();
            ctx.moveTo(-r * 0.12, r * 0.38);
            ctx.lineTo(r * 0.12, r * 0.38);
            ctx.lineTo(0, r * 0.76);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.strokeStyle = '#991b1b';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(0, 0, r - 0.8, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.2: 割れた手鏡 (Shattered Hand Mirror with a peeking eye inside!)
        // ---------------------------------------------------------------------
        else if (lv === 2) {
            // Antique dark tarnished silver frame
            const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#cbd5e1');
            g.addColorStop(0.65, '#475569');
            g.addColorStop(1, '#1e293b');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Inner dark glass
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2); ctx.fill();

            // Creepy eye trapped in the glass reflection!
            drawTrackingEye(ctx, 0, 0, r * 0.42, lx, ly, '#991b1b', false, blink);

            // Shattered mirror cracks over the eye
            ctx.strokeStyle = 'rgba(226,232,240,0.82)';
            ctx.lineWidth = 1.2;
            const cracks = [[-0.65, -0.55, 0.1, -0.05], [0.1, -0.05, 0.72, 0.35], [0.1, -0.05, -0.35, 0.72], [0.1, -0.05, 0.55, -0.58]];
            cracks.forEach(([x1, y1, x2, y2]) => {
                ctx.beginPath();
                ctx.moveTo(x1 * r, y1 * r);
                ctx.lineTo(x2 * r, y2 * r);
                ctx.stroke();
            });
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.3: 髪が伸びる呪い人形 (Cracked Bisque Cursed Doll)
        // ---------------------------------------------------------------------
        else if (lv === 3) {
            // Pale cracked porcelain face
            const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#f5ebe0');
            g.addColorStop(0.75, '#d5bdaf');
            g.addColorStop(1, '#7f5539');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Jet-black okappa bangs (twitching slightly!)
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.arc(0, -r * 0.06, r * 0.98, Math.PI * 1.05, Math.PI * 1.95);
            ctx.lineTo(r * 0.94, r * 0.45);
            ctx.lineTo(r * 0.62, -r * 0.25);
            ctx.lineTo(-r * 0.62, -r * 0.25);
            ctx.lineTo(-r * 0.94, r * 0.45);
            ctx.closePath();
            ctx.fill();

            // Hollow dark eyes with tiny red pinprick glints
            [-1, 1].forEach((s) => {
                ctx.fillStyle = '#09090b';
                ctx.beginPath();
                ctx.ellipse(s * r * 0.30, r * 0.06, r * 0.17, r * 0.21, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.arc(s * r * 0.30 + lx * r * 0.06, r * 0.06 + ly * r * 0.06, r * 0.055, 0, Math.PI * 2);
                ctx.fill();
            });

            // Porcelain crack down cheek
            ctx.strokeStyle = '#3f2e26';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(r * 0.32, r * 0.24);
            ctx.lineTo(r * 0.42, r * 0.46);
            ctx.lineTo(r * 0.28, r * 0.72);
            ctx.stroke();

            // Creepy small red doll mouth
            ctx.fillStyle = '#991b1b';
            ctx.beginPath();
            ctx.ellipse(0, r * 0.46, r * 0.18, r * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#1c1917';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, 0, r - 0.9, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.4: 蒼白の浮遊霊 (Pale Blue Floating Wisp Spirit)
        // ---------------------------------------------------------------------
        else if (lv === 4) {
            const g = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#f0f9ff');
            g.addColorStop(0.62, '#7dd3fc');
            g.addColorStop(1, '#0c4a6e');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Swirling ghostly mist lines inside
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.76, t * 1.4, t * 1.4 + 2.3);
            ctx.stroke();

            // Hollow weeping eyes
            [-1, 1].forEach((s) => {
                ctx.fillStyle = '#082f49';
                ctx.beginPath();
                ctx.ellipse(s * r * 0.30, -r * 0.08, r * 0.16, r * 0.24, s * 0.15, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#e0f2fe';
                ctx.beginPath();
                ctx.arc(s * r * 0.30 + lx * r * 0.05, -r * 0.10 + ly * r * 0.05, r * 0.05, 0, Math.PI * 2);
                ctx.fill();
            });

            // Hollow trembling O-mouth ("あぁ…")
            ctx.fillStyle = '#082f49';
            ctx.beginPath();
            ctx.ellipse(0, r * 0.38, r * 0.18, r * 0.24 + Math.sin(t * 7) * 1.4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.5: 井戸の黒髪霊 (Sadako-style Well Ghost — glaring eye through hair!)
        // ---------------------------------------------------------------------
        else if (lv === 5) {
            // Corpse-pale bluish skin
            const g = ctx.createRadialGradient(0, -r * 0.1, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#e2e8f0');
            g.addColorStop(0.7, '#94a3b8');
            g.addColorStop(1, '#1e293b');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Clip inside circle for dripping black hair curtain
            ctx.save();
            ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.clip();

            // Dense black wet hair covering top & sides, parting over ONE glaring eye!
            ctx.fillStyle = '#050507';
            ctx.beginPath();
            ctx.rect(-r, -r, r * 2, r * 1.05);
            ctx.fill();
            for (let s = -5; s <= 5; s++) {
                if (s === 1 || s === 2) continue; // gap over right eye!
                const sx = s * r * 0.20;
                const sway = Math.sin(t * 3.5 + s) * 2.5;
                ctx.fillStyle = '#09090b';
                ctx.beginPath();
                ctx.moveTo(sx - r * 0.13, -r);
                ctx.lineTo(sx + r * 0.13, -r);
                ctx.lineTo(sx + sway + r * 0.08, r * 0.95);
                ctx.lineTo(sx + sway - r * 0.08, r * 0.95);
                ctx.closePath();
                ctx.fill();
            }

            // Glaring bloodshot eye peeking right through the hair gap!
            drawTrackingEye(ctx, r * 0.26, -r * 0.02, r * 0.26, lx, ly, '#7f1d1d', false, blink);

            // Chapped dark trembling mouth at bottom
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-r * 0.24, r * 0.50);
            ctx.quadraticCurveTo(0, r * 0.36, r * 0.24, r * 0.52);
            ctx.stroke();
            ctx.restore();

            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.6: 血涙の怨霊 (Blood-Tears Vengeful Spirit)
        // ---------------------------------------------------------------------
        else if (lv === 6) {
            const g = ctx.createRadialGradient(0, -r * 0.15, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#d1d5db');
            g.addColorStop(0.65, '#4b5563');
            g.addColorStop(1, '#18181b');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            ctx.save();
            ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.clip();

            // Crimson blood tears streaming down from both eyes!
            ctx.fillStyle = '#991b1b';
            [-1, 1].forEach((s) => {
                ctx.beginPath();
                ctx.moveTo(s * r * 0.44, -r * 0.06);
                ctx.lineTo(s * r * 0.16, -r * 0.06);
                ctx.lineTo(s * r * 0.22, r * 0.92);
                ctx.lineTo(s * r * 0.38, r * 0.92);
                ctx.closePath();
                ctx.fill();
            });

            // Glowing blood-red vengeful tracking eyes
            drawTrackingEye(ctx, -r * 0.30, -r * 0.12, r * 0.20, lx, ly, '#ef4444', false, blink);
            drawTrackingEye(ctx,  r * 0.30, -r * 0.12, r * 0.20, lx, ly, '#ef4444', false, blink);

            // Shrieking dark mouth
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.ellipse(0, r * 0.44, r * 0.28, r * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();
            // Jagged teeth
            ctx.fillStyle = '#e5e7eb';
            for (let k = -2; k <= 2; k++) {
                ctx.beginPath();
                ctx.moveTo(k * r * 0.09 - 3, r * 0.26);
                ctx.lineTo(k * r * 0.09 + 3, r * 0.26);
                ctx.lineTo(k * r * 0.09, r * 0.38);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();

            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, r - 1.2, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.7: 裂け口の悪霊 (Slit-Mouth Grinning Evil Spirit)
        // ---------------------------------------------------------------------
        else if (lv === 7) {
            const g = ctx.createRadialGradient(0, -r * 0.2, r * 0.08, 0, 0, r);
            g.addColorStop(0, '#a78bfa');
            g.addColorStop(0.55, '#4c1d95');
            g.addColorStop(1, '#09090b');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Wide maniacal eyes (slightly asymmetric for uncanny valley!)
            drawTrackingEye(ctx, -r * 0.32, -r * 0.26, r * 0.20, lx, ly, '#f43f5e', true, blink);
            drawTrackingEye(ctx,  r * 0.32, -r * 0.22, r * 0.23, lx, ly, '#f43f5e', true, blink);

            // Huge ear-to-ear crimson slit grin!
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.moveTo(-r * 0.78, r * 0.08);
            ctx.quadraticCurveTo(0, r * 0.76, r * 0.78, r * 0.08);
            ctx.quadraticCurveTo(0, r * 0.26, -r * 0.78, r * 0.08);
            ctx.fill();

            // Razor grin teeth + red stitches
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.2;
            ctx.stroke();

            ctx.fillStyle = '#f8fafc';
            for (let k = -4; k <= 4; k++) {
                const tx = k * r * 0.14;
                const tyTop = r * 0.17 + (1 - Math.abs(k) / 5) * r * 0.06;
                ctx.beginPath();
                ctx.moveTo(tx - r * 0.05, tyTop);
                ctx.lineTo(tx + r * 0.05, tyTop);
                ctx.lineTo(tx, tyTop + r * 0.17);
                ctx.closePath();
                ctx.fill();
            }

            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.arc(0, 0, r - 1.4, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.8: 獄炎の呪殺悪霊 (Hellfire 3-Eyed Horned Demon Spirit)
        // ---------------------------------------------------------------------
        else if (lv === 8) {
            const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#7f1d1d');
            g.addColorStop(0.62, '#2e1065');
            g.addColorStop(1, '#09090b');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Jagged black-orange hellfire spikes around rim
            ctx.strokeStyle = 'rgba(249,115,22,0.75)';
            ctx.lineWidth = 2.5;
            for (let k = 0; k < 12; k++) {
                const a = (k / 12) * Math.PI * 2 + t * 0.8;
                const r0 = r * 0.82, r1 = r * (0.98 + Math.sin(t * 7 + k) * 0.04);
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
                ctx.lineTo(Math.cos(a + 0.12) * r1, Math.sin(a + 0.12) * r1);
                ctx.stroke();
            }

            // Curved demonic horns inside upper contour
            ctx.fillStyle = '#09090b';
            [-1, 1].forEach((s) => {
                ctx.beginPath();
                ctx.moveTo(s * r * 0.52, -r * 0.25);
                ctx.quadraticCurveTo(s * r * 0.78, -r * 0.68, s * r * 0.24, -r * 0.86);
                ctx.quadraticCurveTo(s * r * 0.45, -r * 0.52, s * r * 0.30, -r * 0.25);
                ctx.fill();
            });

            // THREE glowing slit eyes (Third vertical eye on forehead!)
            drawTrackingEye(ctx, 0, -r * 0.44, r * 0.17, lx, ly, '#f97316', true, 0);
            drawTrackingEye(ctx, -r * 0.34, -r * 0.08, r * 0.19, lx, ly, '#ef4444', true, blink);
            drawTrackingEye(ctx,  r * 0.34, -r * 0.08, r * 0.19, lx, ly, '#ef4444', true, blink);

            // Roaring furnace maw
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.ellipse(0, r * 0.42, r * 0.38, r * 0.26, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.ellipse(0, r * 0.44, r * 0.22, r * 0.12, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.9: 百眼の悪霊集合体 (Hundred-Eyed Amalgamation of Evil Spirits!)
        // ---------------------------------------------------------------------
        else if (lv === 9) {
            const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
            g.addColorStop(0, '#312e81');
            g.addColorStop(0.58, '#1e1b4b');
            g.addColorStop(1, '#030712');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Writhing dark spirit wisps inside
            ctx.strokeStyle = 'rgba(225,29,72,0.42)';
            ctx.lineWidth = 2.6;
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + t * 0.6;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, r * 0.45, a, a + 1.8);
                ctx.stroke();
            }

            // 8 independently blinking eyes staring outward & tracking the player!
            const eyes = [
                [0, 0, 0.24, true],
                [-0.44, -0.34, 0.17, false],
                [ 0.46, -0.30, 0.18, true],
                [-0.50,  0.22, 0.16, false],
                [ 0.44,  0.34, 0.19, false],
                [ 0.02, -0.54, 0.14, true],
                [-0.10,  0.54, 0.16, false],
                [ 0.08,  0.32, 0.11, true]
            ];
            eyes.forEach(([ex, ey, er, slit], idx) => {
                const eb = Math.sin(t * 2.6 + idx * 1.9) > 0.94 ? 0.92 : 0;
                drawTrackingEye(ctx, ex * r, ey * r, er * r, lx, ly, idx % 2 === 0 ? '#e11d48' : '#a855f7', slit, eb);
            });

            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.10: 慟哭の怨念集合体 (Wailing Legion of Screaming Faces & Grasping Hands!)
        // ---------------------------------------------------------------------
        else if (lv === 10) {
            const g = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
            g.addColorStop(0, '#7f1d1d');
            g.addColorStop(0.55, '#3b0764');
            g.addColorStop(1, '#09090b');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            ctx.save();
            ctx.beginPath(); ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2); ctx.clip();

            // Pale grasping skeletal hands reaching outward around the rim!
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + Math.sin(t * 2 + k) * 0.08;
                ctx.save();
                ctx.rotate(a);
                ctx.fillStyle = 'rgba(226,232,240,0.68)';
                ctx.beginPath();
                ctx.ellipse(r * 0.72, 0, r * 0.12, r * 0.09, 0, 0, Math.PI * 2);
                ctx.fill();
                // 4 clawed fingers
                ctx.strokeStyle = 'rgba(226,232,240,0.78)';
                ctx.lineWidth = 2.2;
                for (let f = -1.5; f <= 1.5; f++) {
                    ctx.beginPath();
                    ctx.moveTo(r * 0.76, f * r * 0.04);
                    ctx.lineTo(r * 0.96, f * r * 0.075);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // 3 Screaming phantom faces fused together in the center!
            const faces = [
                [0, -0.06, 0.42],
                [-0.38, 0.24, 0.28],
                [ 0.38, 0.22, 0.28]
            ];
            faces.forEach(([fx, fy, fr], fi) => {
                ctx.fillStyle = fi === 0 ? 'rgba(241,245,249,0.88)' : 'rgba(203,213,225,0.72)';
                ctx.beginPath();
                ctx.ellipse(fx * r, fy * r, fr * r * 0.72, fr * r * 0.92, 0, 0, Math.PI * 2);
                ctx.fill();
                // Hollow screaming mouth + glowing red eyes
                ctx.fillStyle = '#09090b';
                ctx.beginPath();
                ctx.ellipse(fx * r, (fy + fr * 0.34) * r, fr * r * 0.28, fr * r * 0.36, 0, 0, Math.PI * 2);
                ctx.fill();
                drawTrackingEye(ctx, (fx - fr * 0.24) * r, (fy - fr * 0.20) * r, fr * r * 0.16, lx, ly, '#dc2626', false, 0);
                drawTrackingEye(ctx, (fx + fr * 0.24) * r, (fy - fr * 0.20) * r, fr * r * 0.16, lx, ly, '#dc2626', false, 0);
            });
            ctx.restore();

            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2); ctx.stroke();
        }
        // ---------------------------------------------------------------------
        // Lv.11: 404号室の深淵の化け物 (ULTIMATE ELDRITCH ABOMINATION!)
        // ---------------------------------------------------------------------
        else {
            // Pitch-black cosmic void core with crimson-gold pulsing cracks
            const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#450a0a');
            g.addColorStop(0.45, '#09090b');
            g.addColorStop(0.86, '#18050b');
            g.addColorStop(1, '#dc2626');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            ctx.save();
            ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.clip();

            // Writhing abyssal shadow tentacles pulsing inside
            ctx.strokeStyle = 'rgba(220,38,38,0.65)';
            ctx.lineWidth = 4;
            for (let k = 0; k < 10; k++) {
                const a = (k / 10) * Math.PI * 2 + t * 0.9;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(
                    Math.cos(a + 0.35) * r * 0.55,
                    Math.sin(a + 0.35) * r * 0.55,
                    Math.cos(a) * r,
                    Math.sin(a) * r
                );
                ctx.stroke();
            }

            // Gaping eldritch fang-ring maw around the lower half
            ctx.fillStyle = '#020203';
            ctx.beginPath();
            ctx.ellipse(0, r * 0.44, r * 0.62, r * 0.32, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.6;
            ctx.stroke();

            // Razor white fangs top & bottom
            ctx.fillStyle = '#fef2f2';
            for (let f = -5; f <= 5; f++) {
                const fx = f * r * 0.105;
                ctx.beginPath();
                ctx.moveTo(fx - r * 0.04, r * 0.20);
                ctx.lineTo(fx + r * 0.04, r * 0.20);
                ctx.lineTo(fx, r * 0.40);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(fx - r * 0.035, r * 0.68);
                ctx.lineTo(fx + r * 0.035, r * 0.68);
                ctx.lineTo(fx, r * 0.50);
                ctx.closePath();
                ctx.fill();
            }

            // GIGANTIC ALL-SEEING VERTICAL ABYSSAL EYE!
            drawTrackingEye(ctx, 0, -r * 0.18, r * 0.34, lx, ly, '#dc2626', true, 0);
            // Flanking smaller eyes
            drawTrackingEye(ctx, -r * 0.54, -r * 0.24, r * 0.14, lx, ly, '#fde047', true, blink);
            drawTrackingEye(ctx,  r * 0.54, -r * 0.24, r * 0.14, lx, ly, '#fde047', true, blink);

            // Cursed glitching "404" sigil on forehead
            ctx.fillStyle = 'rgba(254,240,138,0.85)';
            ctx.font = `900 ${Math.round(r * 0.17)}px monospace`;
            ctx.textAlign = 'center';
            ctx.fillText('404', (Math.random() - 0.5) * 2, -r * 0.64);
            ctx.restore();

            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3.6;
            ctx.beginPath(); ctx.arc(0, 0, r - 1.8, 0, Math.PI * 2); ctx.stroke();
        }

        ctx.restore();
    }

    function drawSpecial(ctx, specialId, r, t, timerSec, armed) {
        ctx.save();
        if (specialId === 'bomb') {
            const flash = armed && Math.sin(t * 24) > 0;
            ctx.fillStyle = flash ? '#ef4444' : '#18181b';
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            // Yellow paper talisman seal (呪札)
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-r * 0.38, -r * 0.66, r * 0.76, r * 1.32);
            ctx.strokeStyle = '#991b1b';
            ctx.lineWidth = 2;
            ctx.strokeRect(-r * 0.38, -r * 0.66, r * 0.76, r * 1.32);
            ctx.fillStyle = '#991b1b';
            ctx.font = `900 ${Math.round(r * 0.72)}px serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(armed ? Math.max(1, Math.ceil(timerSec || 1)) : '爆', 0, 1);
            ctx.strokeStyle = flash ? '#fef08a' : '#dc2626';
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.stroke();
        } else {
            // Heavy Cursed Eyeball Weight
            const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
            g.addColorStop(0, '#475569');
            g.addColorStop(1, '#09090b');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            drawTrackingEye(ctx, 0, 0, r * 0.56, 0, 0.35, '#ef4444', true, 0);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // FULL-CANVAS JUMPSCARE RENDERER (Terrifying RGB-glitched horror flash!)
    // -------------------------------------------------------------------------
    function drawJumpscareOverlay(ctx, W, H, scare, t) {
        if (!scare || scare.life <= 0) return;
        const p = scare.life / scare.maxLife; // 1 -> 0
        const jitterX = (Math.random() - 0.5) * 26 * p;
        const jitterY = (Math.random() - 0.5) * 26 * p;
        const zoom = 1.0 + (1 - p) * 0.42;

        ctx.save();
        // Rapid horror strobe backdrop (pitch black / blood crimson / harsh white flash)
        const strobe = Math.floor(t * 36) % 3;
        ctx.fillStyle = strobe === 0 ? 'rgba(8,0,4,0.94)' : (strobe === 1 ? 'rgba(135,10,16,0.90)' : 'rgba(235,235,245,0.88)');
        ctx.fillRect(0, 0, W, H);

        ctx.translate(W * 0.5 + jitterX, H * 0.48 + jitterY);
        ctx.scale(zoom, zoom);

        const drawFace = (ox, oy, colMode) => {
            ctx.save();
            ctx.translate(ox, oy);
            // Distorted elongated screaming phantom face
            ctx.fillStyle = colMode === 'r' ? 'rgba(255,0,40,0.45)' : (colMode === 'c' ? 'rgba(0,230,255,0.40)' : '#e2e8f0');
            ctx.beginPath();
            ctx.ellipse(0, 0, 128, 172, 0, 0, Math.PI * 2);
            ctx.fill();

            // Tangled black hair framing face
            ctx.strokeStyle = '#050507';
            ctx.lineWidth = 14;
            for (let k = -7; k <= 7; k++) {
                ctx.beginPath();
                ctx.moveTo(k * 20, -185);
                ctx.quadraticCurveTo(k * 25 + Math.sin(t * 25 + k) * 14, 0, k * 28, 195);
                ctx.stroke();
            }

            // Giant sunken hollow black eye sockets with piercing pinpoint glowing red pupils!
            [-1, 1].forEach((s) => {
                ctx.fillStyle = '#030305';
                ctx.beginPath();
                ctx.ellipse(s * 50, -34, 34, 48, s * 0.14, 0, Math.PI * 2);
                ctx.fill();
                // Blood tears
                ctx.fillStyle = '#991b1b';
                ctx.fillRect(s * 50 - 9, 4, 18, 95);
                // Glowing pinpoint pupil
                ctx.fillStyle = '#ff1e42';
                ctx.beginPath();
                ctx.arc(s * 50 + (Math.random() - 0.5) * 6, -32 + (Math.random() - 0.5) * 6, 9, 0, Math.PI * 2);
                ctx.fill();
            });

            // Massive unhinged screaming black abyss mouth!
            ctx.fillStyle = '#020204';
            ctx.beginPath();
            ctx.ellipse(0, 74, 62, 86, 0, 0, Math.PI * 2);
            ctx.fill();
            // Jagged screaming teeth
            ctx.fillStyle = '#f8fafc';
            for (let f = -4; f <= 4; f++) {
                ctx.beginPath();
                ctx.moveTo(f * 13 - 5, 2);
                ctx.lineTo(f * 13 + 5, 2);
                ctx.lineTo(f * 13, 30);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        };

        // Chromatic aberration triple draw!
        drawFace(-9, 3, 'r');
        drawFace( 9, -3, 'c');
        drawFace( 0, 0, 'main');

        // Glitching horror caption
        if (scare.text) {
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 6;
            ctx.font = '900 32px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText(scare.text, 0, 210);
            ctx.fillText(scare.text, 0, 210);
        }

        // VHS horizontal static tear bars
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (let b = 0; b < 7; b++) {
            const by = (Math.random() - 0.5) * H;
            ctx.fillRect(-W, by, W * 2, 2 + Math.random() * 7);
        }
        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Main Locker Canvas Render
    // -------------------------------------------------------------------------
    function renderGame(ctx, state, t) {
        const D = window.L404_DATA;
        const W = D.BOX_W;
        const H = D.BOX_H;

        ctx.save();
        // Screen shake on kicks / big merges / collapses
        if (state.shake > 0.01) {
            const sx = (Math.random() - 0.5) * state.shake * 14;
            const sy = (Math.random() - 0.5) * state.shake * 14;
            ctx.translate(sx, sy);
        }

        // 1. Rusty Dark Coin Locker 404 Interior Background
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#09090d');
        bg.addColorStop(0.55, '#110f16');
        bg.addColorStop(1, '#1a0c10');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Metal locker ventilation slits & rusty seam lines
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        ctx.lineWidth = 2;
        for (let y = 120; y < H; y += 72) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
        // Giant faded "404" stenciled on back locker wall
        ctx.save();
        ctx.fillStyle = `rgba(185,28,28,${(0.08 + state.dangerTimer * 0.06).toFixed(3)})`;
        ctx.font = '900 118px "Black Ops One", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('404', W * 0.5, H * 0.52);
        ctx.restore();

        // Dried blood drips on upper wall (darkens as higher tiers appear)
        if (state.maxLvInRun >= 5) {
            ctx.fillStyle = 'rgba(127,29,29,0.22)';
            [38, 112, 268, 336].forEach((bx, idx) => {
                const bh = 40 + (state.maxLvInRun - 4) * 14 + idx * 12;
                ctx.beginPath();
                ctx.roundRect(bx, 0, 5, bh, 3);
                ctx.fill();
            });
        }

        // Background creepy whisper text fading in & out!
        if (state.whisper && state.whisper.life > 0) {
            const wa = Math.sin((state.whisper.life / state.whisper.maxLife) * Math.PI) * 0.52;
            ctx.save();
            ctx.globalAlpha = wa;
            ctx.fillStyle = '#fca5a5';
            ctx.font = `900 ${state.whisper.size}px serif`;
            ctx.textAlign = 'center';
            ctx.fillText(state.whisper.text, state.whisper.x, state.whisper.y);
            ctx.restore();
        }

        // Phantom Pale Hand Slam sliding slowly down the back glass!
        if (state.phantomHand && state.phantomHand.life > 0) {
            const ph = state.phantomHand;
            const prog = 1 - ph.life / ph.maxLife;
            const ha = Math.min(1, ph.life * 1.2) * 0.36;
            const hy = ph.y + prog * 75;
            ctx.save();
            ctx.globalAlpha = ha;
            ctx.translate(ph.x, hy);
            ctx.rotate(ph.rot);
            ctx.fillStyle = '#e2e8f0';
            // Palm
            ctx.beginPath();
            ctx.ellipse(0, 12, 24, 28, 0, 0, Math.PI * 2);
            ctx.fill();
            // 5 creepy splayed fingers
            const fingers = [[-22, -6, -0.55, 24], [-12, -24, -0.22, 34], [0, -30, 0, 38], [13, -25, 0.2, 34], [24, -12, 0.45, 26]];
            fingers.forEach(([fx, fy, ang, len]) => {
                ctx.save();
                ctx.translate(fx, fy);
                ctx.rotate(ang);
                ctx.beginPath();
                ctx.roundRect(-4.5, -len * 0.5, 9, len, 4);
                ctx.fill();
                ctx.restore();
            });
            ctx.restore();
        }

        // 2. Cursed Blood-Red Seal Dead-Line (y = DEADLINE_Y)
        const dangerRatio = Math.min(1, state.dangerTimer / 3.0);
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = dangerRatio > 0 ? `rgba(239,68,68,${0.55 + Math.sin(t * 14) * 0.40})` : 'rgba(220,38,38,0.42)';
        ctx.lineWidth = dangerRatio > 0 ? 2.8 : 1.6;
        ctx.beginPath();
        ctx.moveTo(0, D.DEADLINE_Y);
        ctx.lineTo(W, D.DEADLINE_Y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = dangerRatio > 0 ? '#fecaca' : 'rgba(248,113,113,0.55)';
        ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(dangerRatio > 0 ? `⚠️ 封印決壊まで ${(Math.max(0, 3.0 - state.dangerTimer)).toFixed(1)}秒` : '─── 封印境界線 ───', W - 8, D.DEADLINE_Y - 5);
        ctx.restore();

        // 3. Aiming Guide Line & Dropper Piece Preview
        if (state.phase === 'playing' && state.currentDrop && state.dropCooldown <= 0) {
            const cur = state.currentDrop;
            const cr = cur.special ? D.SPECIALS[cur.special].r : D.TIERS[cur.lv - 1].r;
            const ax = Math.max(cr, Math.min(W - cr, state.aimX));

            // Eerie red vertical laser/thread guide line
            ctx.save();
            ctx.setLineDash([4, 5]);
            ctx.strokeStyle = 'rgba(248,113,113,0.42)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(ax, D.DROP_Y + cr);
            ctx.lineTo(ax, H);
            ctx.stroke();
            ctx.setLineDash([]);

            // Draw current piece waiting to drop
            ctx.translate(ax, D.DROP_Y);
            if (cur.special) {
                drawSpecial(ctx, cur.special, cr, t, 0, false);
            } else {
                drawEntity(ctx, cur.lv, cr, t, { lookX: 0, lookY: 0.7, seed: 7 });
            }
            ctx.restore();
        }

        // 4. All Physics Bodies (Curse Objects -> Ghosts -> Abominations!)
        for (let i = 0; i < state.bodies.length; i++) {
            const b = state.bodies[i];
            const popScale = 1 + Math.sin(b.spawnPop * Math.PI) * 0.22;

            // Normalized vector from body to dropper/pointer so eyes creepily stare at your finger!
            const dx = (state.aimX - b.x);
            const dy = (D.DROP_Y - b.y);
            const dLen = Math.hypot(dx, dy) || 1;
            const cosA = Math.cos(-b.angle), sinA = Math.sin(-b.angle);
            const rlx = (dx / dLen) * cosA - (dy / dLen) * sinA;
            const rly = (dx / dLen) * sinA + (dy / dLen) * cosA;

            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            ctx.scale(popScale, popScale);
            if (b.special) {
                drawSpecial(ctx, b.special, b.r, t, b.specialTimer, b.specialArmed);
            } else {
                drawEntity(ctx, b.lv, b.r, t, { lookX: rlx, lookY: rly, seed: b.blinkSeed });
            }
            ctx.restore();
        }

        // 5. Blood / Ectoplasm Particles & Shockwaves
        for (const pt of state.particles) {
            const a = Math.max(0, pt.life / pt.maxLife);
            ctx.save();
            ctx.globalAlpha = a;
            if (pt.ring) {
                const rad = pt.r0 + (1 - a) * pt.rGrow;
                ctx.strokeStyle = pt.color;
                ctx.lineWidth = 3.5 * a + 0.8;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
                ctx.stroke();
            } else {
                ctx.fillStyle = pt.color;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, pt.size * (0.4 + a * 0.6), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 6. Floating Score / Chain / Evolution Popups
        for (const ft of state.floatTexts) {
            const a = Math.max(0, ft.life / ft.maxLife);
            ctx.save();
            ctx.globalAlpha = a;
            ctx.font = `900 ${ft.size || 15}px "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 4;
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color || '#fef08a';
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }

        // 7. Flickering Fluorescent Blackout (瞬間停電 — glowing red eyes appear in the dark!)
        if (state.blackoutTimer > 0) {
            ctx.fillStyle = 'rgba(2,2,5,0.90)';
            ctx.fillRect(0, 0, W, H);
            // Glowing red eyes of Lv.5+ spirits shine eerily through total darkness!
            for (const b of state.bodies) {
                if (!b.special && b.lv >= 5) {
                    ctx.fillStyle = '#ff1e42';
                    ctx.beginPath();
                    ctx.arc(b.x - b.r * 0.25, b.y - b.r * 0.1, 3.2, 0, Math.PI * 2);
                    ctx.arc(b.x + b.r * 0.25, b.y - b.r * 0.1, 3.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // 8. Danger Crimson Pulse Vignette + Subtle VHS Scanlines
        const vigAlpha = 0.32 + dangerRatio * 0.45 * (0.65 + Math.sin(t * 10) * 0.35);
        const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.28, W * 0.5, H * 0.5, H * 0.72);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, dangerRatio > 0 ? `rgba(153,27,27,${vigAlpha.toFixed(3)})` : 'rgba(0,0,0,0.48)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);

        // Subtle dark scanlines
        ctx.fillStyle = 'rgba(0,0,0,0.09)';
        for (let sy = 0; sy < H; sy += 4) ctx.fillRect(0, sy, W, 1);

        // 9. JUMPSCARE OVERLAY (Highest layer!)
        if (state.scare && state.scare.life > 0) {
            drawJumpscareOverlay(ctx, W, H, state.scare, t);
        }

        ctx.restore();
    }

    // Helper to render miniature tier icon onto a small preview canvas (Next, Hold, Evolution Bar, Bestiary!)
    function renderMiniIcon(canvas, lv, specialId) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        const rad = Math.min(w, h) * 0.42;
        if (specialId) {
            drawSpecial(ctx, specialId, rad, 0, 0, false);
        } else {
            drawEntity(ctx, lv, rad, 0.5, { lookX: 0, lookY: 0, seed: lv });
        }
        ctx.restore();
    }

    window.L404_RENDERER = {
        renderGame,
        renderMiniIcon,
        drawEntity
    };
})();
