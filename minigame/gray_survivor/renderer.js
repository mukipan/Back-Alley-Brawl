// ============================================================================
// 観測者グレイの星屑サバイバー — 本編キャラ描画＋SF宇宙ネオン＆ボスアピール演出 (v1)
// ============================================================================
(function () {
    'use strict';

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

    const spriteCache = {};
    let ryujiRefSig = null;
    let scratchCv = null, scratchCtx = null;

    function clearSpriteCache() {
        for (const k of Object.keys(spriteCache)) delete spriteCache[k];
    }

    function sampleCanvasSignature(ctx, w, h) {
        try {
            const d = ctx.getImageData(0, 0, w, h).data;
            const sig = [];
            for (let y = 0; y < h; y += 16) {
                for (let x = 0; x < w; x += 16) {
                    const idx = (y * w + x) * 4;
                    sig.push(d[idx], d[idx + 1], d[idx + 2], d[idx + 3]);
                }
            }
            return sig;
        } catch (_) {
            return null;
        }
    }

    function isSameAsSignature(sigA, sigB) {
        if (!sigA || !sigB || sigA.length !== sigB.length) return false;
        let diffSum = 0, activeCnt = 0;
        for (let i = 0; i < sigA.length; i += 4) {
            if (sigA[i + 3] > 20 || sigB[i + 3] > 20) {
                activeCnt++;
                diffSum += Math.abs(sigA[i] - sigB[i]) + Math.abs(sigA[i + 1] - sigB[i + 1]) + Math.abs(sigA[i + 2] - sigB[i + 2]) + Math.abs(sigA[i + 3] - sigB[i + 3]);
            }
        }
        if (activeCnt === 0) return true;
        const avgDiffPerActivePx = diffSum / (activeCnt * 4);
        return avgDiffPerActivePx < 6.5; // Almost identical pixels -> renderFighter fell back to Ryuji!
    }

    function ensureRyujiRefSig() {
        if (ryujiRefSig !== null) return ryujiRefSig;
        if (typeof window.renderFighter !== 'function') { ryujiRefSig = false; return false; }
        if (!scratchCv) {
            scratchCv = document.createElement('canvas');
            scratchCv.width = 460; scratchCv.height = 560;
            scratchCtx = scratchCv.getContext('2d', { willReadFrequently: true });
        }
        const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
        const dR = {
            id: 'ryuji', name: 'ryuji', isP1: true, x: 0, y: gY, vx: 0, vy: 0, facing: 1,
            hp: 1000, maxHp: 1000, displayHp: 1000, meter: 0, state: 'walk', _trueState: 'walk',
            faceState: 'normal', stateTimer: 0, animTime: 12, attackType: null, attackVariant: null,
            attackFrame: 0, isGrounded: true, isLowHpPinch: false, auraId: 'none', afterimages: [],
            customState: {}, eyeSwellLevel: 0, invincibleTimer: 0, guardStunTimer: 0, buriedTimer: 0,
            freezeTimer: 0, burnTimer: 0, timeStopTimer: 0, zeroGravityTimer: 0, dizzyTimer: 0,
            isDashing: false, dashDir: 0, isInvisible: false, isFlying: false, knockdownLanded: false,
            wakeupType: null, wakeupTimer: 0, justLinkFlashTimer: 0, commandFlashTimer: 0,
            _hairSpringAngle: 0, trafficColor: 'red'
        };
        scratchCtx.clearRect(0, 0, 460, 560);
        scratchCtx.save();
        scratchCtx.translate(230, 500);
        scratchCtx.scale(0.86, 0.86);
        scratchCtx.translate(0, -gY);
        try { window.renderFighter(dR, scratchCtx); } catch (_) {}
        scratchCtx.restore();
        ryujiRefSig = sampleCanvasSignature(scratchCtx, 460, 560) || false;
        return ryujiRefSig;
    }

    function getBodyRenderer(charId) {
        try {
            if (typeof CHARACTER_BODY_RENDERERS !== 'undefined' && CHARACTER_BODY_RENDERERS && typeof CHARACTER_BODY_RENDERERS[charId] === 'function') {
                return CHARACTER_BODY_RENDERERS[charId];
            }
        } catch (_) {}
        try {
            if (typeof window.BABCharRegistry !== 'undefined' && window.BABCharRegistry &&
                typeof window.BABCharRegistry.isRegistered === 'function' &&
                window.BABCharRegistry.isRegistered(charId)) {
                return window.BABCharRegistry.getBodyRenderer(charId);
            }
        } catch (_) {}
        return null;
    }

    function bakeMainCharSprite(charId, stateName, animTick) {
        const key = `${charId}_${stateName}_${animTick}`;
        if (key in spriteCache) return spriteCache[key];

        if (!scratchCv) {
            scratchCv = document.createElement('canvas');
            scratchCv.width = 460; scratchCv.height = 560;
            scratchCtx = scratchCv.getContext('2d', { willReadFrequently: true });
        }
        const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
        const dummy = {
            id: charId, name: charId, isP1: true,
            x: 0, y: gY, vx: 0, vy: 0, facing: 1,
            hp: 1000, maxHp: 1000, displayHp: 1000, meter: 0,
            state: stateName || 'idle', _trueState: stateName || 'idle', faceState: 'normal',
            stateTimer: 0, animTime: animTick || 12,
            attackType: null, attackVariant: null, attackFrame: 0,
            isGrounded: true, isLowHpPinch: false,
            auraId: 'none', afterimages: [], customState: {}, eyeSwellLevel: 0,
            invincibleTimer: 0, guardStunTimer: 0, buriedTimer: 0, freezeTimer: 0,
            burnTimer: 0, timeStopTimer: 0, zeroGravityTimer: 0, dizzyTimer: 0,
            isDashing: false, dashDir: 0, isInvisible: false, isFlying: false,
            knockdownLanded: false, wakeupType: null, wakeupTimer: 0,
            justLinkFlashTimer: 0, commandFlashTimer: 0, _hairSpringAngle: 0, trafficColor: 'red'
        };
        try {
            if (typeof window.BABCharRegistry !== 'undefined' && window.BABCharRegistry && typeof window.BABCharRegistry.runOnReset === 'function') {
                window.BABCharRegistry.runOnReset(dummy);
            }
        } catch (_) {}
        window.equippedAuraId = 'none';
        window.frameCounter = animTick || 12;

        const hasExplicitBody = !!getBodyRenderer(charId);
        const refSig = (charId !== 'ryuji' && !hasExplicitBody) ? ensureRyujiRefSig() : null;

        scratchCtx.clearRect(0, 0, 460, 560);
        let drew = false;
        if (typeof window.renderFighter === 'function') {
            scratchCtx.save();
            scratchCtx.translate(230, 500);
            scratchCtx.scale(0.86, 0.86);
            scratchCtx.translate(0, -gY);
            try { window.renderFighter(dummy, scratchCtx); drew = true; } catch (_) {}
            scratchCtx.restore();

            // CRITICAL GUARD: If renderFighter secretly fell back to drawing Ryuji for an unregistered ID, reject it!
            if (drew && refSig) {
                const curSig = sampleCanvasSignature(scratchCtx, 460, 560);
                if (isSameAsSignature(curSig, refSig)) {
                    drew = false;
                    scratchCtx.clearRect(0, 0, 460, 560);
                }
            }
        }
        if (!drew) {
            const fn = getBodyRenderer(charId);
            if (fn) {
                scratchCtx.save();
                scratchCtx.translate(230, 500);
                scratchCtx.scale(0.86, 0.86);
                try { fn.call(dummy, scratchCtx); drew = true; } catch (_) {}
                scratchCtx.restore();
            }
        }

        let result = null;
        if (drew) {
            try {
                const img = scratchCtx.getImageData(0, 0, 460, 560).data;
                let minX = 460, minY = 560, maxX = -1, maxY = -1;
                for (let y = 0; y < 560; y += 2) {
                    const row = y * 460 * 4;
                    for (let x = 0; x < 460; x += 2) {
                        if (img[row + x * 4 + 3] > 18) {
                            if (x < minX) minX = x; if (x > maxX) maxX = x;
                            if (y < minY) minY = y; if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxX > minX + 10 && maxY > minY + 10) {
                    const pad = 6;
                    const sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
                    const sw = Math.min(460 - sx, (maxX - minX) + pad * 2);
                    const sh = Math.min(560 - sy, (maxY - minY) + pad * 2);
                    const out = document.createElement('canvas');
                    out.width = sw; out.height = sh;
                    out.getContext('2d').drawImage(scratchCv, sx, sy, sw, sh, 0, 0, sw, sh);
                    result = { cv: out, w: sw, h: sh };
                }
            } catch (_) {}
        }
        if (!result && hasExplicitBody && typeof window.drawHudFighterPortrait === 'function') {
            try {
                const pCv = document.createElement('canvas'); pCv.width = 96; pCv.height = 96;
                const pCtx = pCv.getContext('2d', { willReadFrequently: true });
                pCtx.beginPath(); pCtx.arc(48, 48, 44, 0, Math.PI * 2); pCtx.clip();
                window.drawHudFighterPortrait(pCtx, dummy, 4, 4, 88, true);
                // Verify center isn't just an empty flat background gradient!
                const bgPx = pCtx.getImageData(12, 12, 1, 1).data;
                const imgD = pCtx.getImageData(24, 24, 48, 48).data;
                let maxDiff = 0;
                for (let k = 0; k < imgD.length; k += 16) {
                    const df = Math.abs(imgD[k] - bgPx[0]) + Math.abs(imgD[k + 1] - bgPx[1]) + Math.abs(imgD[k + 2] - bgPx[2]);
                    if (df > maxDiff) maxDiff = df;
                }
                if (maxDiff > 55) result = { cv: pCv, w: 96, h: 96, isPortrait: true };
            } catch (_) {}
        }
        spriteCache[key] = result;
        return result;
    }

    function drawMainSpriteOrFallback(ctx, charId, targetH, facing, t, fallbackFn) {
        const animTk = Math.floor(t * 6) % 2 === 0 ? 12 : 28;
        const spr = bakeMainCharSprite(charId, 'walk', animTk) || bakeMainCharSprite(charId, 'idle', 12);
        if (spr && spr.cv) {
            ctx.save();
            if (facing < 0) ctx.scale(-1, 1);
            const scale = targetH / Math.max(20, spr.h);
            const dw = spr.w * scale, dh = spr.h * scale;
            if (spr.isPortrait) { ctx.beginPath(); ctx.arc(0, 0, targetH * 0.48, 0, Math.PI * 2); ctx.clip(); }
            ctx.drawImage(spr.cv, -dw * 0.5, -dh * 0.5, dw, dh);
            ctx.restore();
            return true;
        }
        if (fallbackFn) fallbackFn(ctx, targetH * 0.46, t);
        return false;
    }

    function drawGrayFallback(ctx, r, t) {
        const tm = t || 0;
        const bob = Math.sin(tm * 5.2) * (r * 0.08);
        ctx.save();
        ctx.translate(0, bob);

        // Hovering Neon UFO Energy Disc under Observer Gray
        const ug = ctx.createRadialGradient(0, r * 0.74, 2, 0, r * 0.74, r * 1.15);
        ug.addColorStop(0, 'rgba(56,189,248,0.55)');
        ug.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = ug;
        ctx.beginPath(); ctx.ellipse(0, r * 0.74, r * 1.15, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, r * 0.72, r * 0.92, r * 0.30, 0, 0, Math.PI * 2); ctx.stroke();

        // Slender extraterrestrial Observer coat & glowing cyan core crest
        ctx.fillStyle = '#1e1b4b';
        ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.48, r * 0.70);
        ctx.quadraticCurveTo(-r * 0.36, r * 0.10, -r * 0.24, r * 0.02);
        ctx.lineTo( r * 0.24, r * 0.02);
        ctx.quadraticCurveTo( r * 0.36, r * 0.10,  r * 0.48, r * 0.70);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Glowing chest observer diamond
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, r * 0.16); ctx.lineTo(r * 0.14, r * 0.32); ctx.lineTo(0, r * 0.48); ctx.lineTo(-r * 0.14, r * 0.32);
        ctx.closePath(); ctx.fill();

        // Iconic Pale-Silver Pear-Shaped Grey Alien Head!
        const hg = ctx.createRadialGradient(-r * 0.18, -r * 0.42, 2, 0, -r * 0.24, r * 0.85);
        hg.addColorStop(0, '#f1f5f9');
        hg.addColorStop(0.58, '#cbd5e1');
        hg.addColorStop(1, '#64748b');
        ctx.fillStyle = hg;
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.96);
        ctx.bezierCurveTo( r * 0.80, -r * 0.96,  r * 0.76, -r * 0.26,  r * 0.34,  r * 0.12);
        ctx.quadraticCurveTo(0, r * 0.24, -r * 0.34, r * 0.12);
        ctx.bezierCurveTo(-r * 0.76, -r * 0.26, -r * 0.80, -r * 0.96, 0, -r * 0.96);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Huge Glossy Almond Alien Eyes reflecting cyan-white cosmic starlight!
        [-1, 1].forEach((s) => {
            ctx.save();
            ctx.translate(s * r * 0.27, -r * 0.32);
            ctx.rotate(s * -0.34);
            ctx.fillStyle = '#030712';
            ctx.beginPath(); ctx.ellipse(0, 0, r * 0.24, r * 0.33, 0, 0, Math.PI * 2); ctx.fill();
            // Cosmic cyan glow inner rim
            ctx.strokeStyle = 'rgba(56,189,248,0.65)'; ctx.lineWidth = 1.3; ctx.stroke();
            // Glossy starlight specular reflection
            ctx.fillStyle = '#7dd3fc';
            ctx.beginPath(); ctx.ellipse(-s * r * 0.05, -r * 0.11, r * 0.07, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(-s * r * 0.06, -r * 0.14, r * 0.04, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        // Subtle serene alien mouth slit
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.02); ctx.lineTo(r * 0.12, -r * 0.02); ctx.stroke();
        ctx.restore();
    }

    function drawCameoFallback(ctx, charId, r) {
        ctx.save();
        if (charId === 'kinokobaa') {
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 0.9, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#fef2f2'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.55, r * 0.18, 0, Math.PI * 2); ctx.arc(r * 0.32, -r * 0.45, r * 0.15, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde68a'; ctx.fillRect(-r * 0.45, -r * 0.25, r * 0.9, r * 0.9);
            ctx.fillStyle = '#09090b'; ctx.fillRect(-r * 0.25, 0, r * 0.16, r * 0.16); ctx.fillRect(r * 0.10, 0, r * 0.16, r * 0.16);
        } else if (charId === 'unko') {
            ctx.fillStyle = '#b45309';
            ctx.beginPath(); ctx.ellipse(0, r * 0.4, r * 0.85, r * 0.38, 0, 0, Math.PI * 2); ctx.ellipse(0, 0, r * 0.62, r * 0.34, 0, 0, Math.PI * 2); ctx.ellipse(0, -r * 0.42, r * 0.36, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 0.22, 0, r * 0.14, 0, Math.PI * 2); ctx.arc(r * 0.22, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
        } else if (charId === 'error98') {
            ctx.fillStyle = '#0284c7'; ctx.fillRect(-r * 0.78, -r * 0.68, r * 1.56, r * 1.36);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(-r * 0.78, -r * 0.68, r * 1.56, r * 1.36);
            ctx.fillStyle = '#fef08a'; ctx.font = `900 ${Math.round(r * 0.55)}px monospace`; ctx.textAlign = 'center'; ctx.fillText('ERR', 0, r * 0.18);
        } else {
            ctx.fillStyle = '#3f3f46'; ctx.fillRect(-r * 0.72, -r * 0.88, r * 1.44, r * 1.76);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.strokeRect(-r * 0.72, -r * 0.88, r * 1.44, r * 1.76);
            ctx.fillStyle = '#ef4444'; ctx.font = `900 ${Math.round(r * 0.52)}px monospace`; ctx.textAlign = 'center'; ctx.fillText('404', 0, r * 0.15);
        }
        ctx.restore();
    }

    function drawOriginalAlien(ctx, id, r, t, isElite) {
        ctx.save();
        if (isElite) {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, r * 1.24 + Math.sin(t * 9) * 2, 0, Math.PI * 2); ctx.stroke();
        }
        if (id === 'slime') {
            const sq = 1 + Math.sin(t * 8) * 0.1; ctx.scale(sq, 1 / sq);
            const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
            g.addColorStop(0, '#cffafe'); g.addColorStop(0.65, '#06b6d4'); g.addColorStop(1, '#155e75');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#09090b';
            [-0.36, 0, 0.36].forEach((ox, idx) => { ctx.beginPath(); ctx.arc(ox * r, idx === 1 ? -r * 0.28 : r * 0.02, r * 0.16, 0, Math.PI * 2); ctx.fill(); });
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(0, -r * 0.28, r * 0.07, 0, Math.PI * 2); ctx.fill();
        } else if (id === 'ufo') {
            ctx.fillStyle = '#581c87'; ctx.beginPath(); ctx.ellipse(0, r * 0.18, r * 1.05, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, -r * 0.02, r * 0.54, Math.PI, 0); ctx.fill();
            for (let k = 0; k < 4; k++) {
                const a = t * 5 + k * 1.57; ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#38bdf8';
                ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.72, r * 0.18 + Math.sin(a) * r * 0.22, 2.6, 0, Math.PI * 2); ctx.fill();
            }
        } else if (id === 'jelly') {
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2.4;
            for (let k = -2; k <= 2; k++) {
                ctx.beginPath(); ctx.moveTo(k * r * 0.28, r * 0.1);
                ctx.quadraticCurveTo(k * r * 0.35 + Math.sin(t * 7 + k) * 6, r * 0.65, k * r * 0.24, r * 1.15); ctx.stroke();
            }
            const g = ctx.createRadialGradient(0, -r * 0.2, 2, 0, 0, r);
            g.addColorStop(0, '#fdf2f8'); g.addColorStop(0.55, '#ec4899'); g.addColorStop(1, '#701a75');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 0.88, Math.PI, 0); ctx.lineTo(r * 0.88, r * 0.25); ctx.lineTo(-r * 0.88, r * 0.25); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.22, r * 0.13, 0, Math.PI * 2); ctx.arc(r * 0.28, -r * 0.22, r * 0.13, 0, Math.PI * 2); ctx.fill();
        } else if (id === 'beetle') {
            ctx.fillStyle = '#713f12'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -r * 0.75); ctx.lineTo(0, r * 0.75); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 3;
            [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(s * r * 0.35, -r * 0.65); ctx.lineTo(s * r * 0.62, -r * 1.05); ctx.stroke(); });
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(-r * 0.26, -r * 0.42, 3, 0, Math.PI * 2); ctx.arc(r * 0.26, -r * 0.42, 3, 0, Math.PI * 2); ctx.fill();
        } else if (id === 'golem') {
            ctx.save(); ctx.rotate(t * 0.9); ctx.fillStyle = '#431407'; ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3;
            ctx.beginPath();
            for (let k = 0; k < 7; k++) {
                const a = (k / 7) * Math.PI * 2, rad = r * (k % 2 === 0 ? 1.04 : 0.84);
                if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
            ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.fillStyle = '#450a0a'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(0, -r * 1.12); ctx.lineTo(r * 0.95, r * 0.45); ctx.lineTo(0, r * 0.12); ctx.lineTo(-r * 0.95, r * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, -r * 0.18, r * 0.25, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // =========================================================================
    // 3. HIGH-CRAFT VILLAIN BOSS MODELS (Armored Mecha Warlords & Eldritch Deity!)
    //    Includes Phase-2 Enrage Aura (HP <= 50%), Articulated Weapons & Tracking Eyes!
    // =========================================================================
    function drawBossModel(ctx, boss, t, appeal01, lookAng) {
        const r = boss.r;
        const ap = appeal01 || 0;
        const hpRatio = boss.maxHp > 0 ? (boss.hp / boss.maxHp) : 1;
        const enraged = hpRatio <= 0.50;
        const aimA = typeof lookAng === 'number' ? lookAng : Math.PI * 0.5;
        const breath = Math.sin(t * (enraged ? 7.5 : 4.2)) * (r * 0.045);

        ctx.save();
        ctx.translate(0, breath);

        // Menacing Ground Shadow & Villain Aura
        const auraR = r * (enraged ? 1.85 : 1.50) + Math.sin(t * 10) * (r * 0.08);
        const ag = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, auraR);
        ag.addColorStop(0, enraged ? 'rgba(239,68,68,0.48)' : (ap > 0 ? 'rgba(255,255,255,0.42)' : 'rgba(15,10,30,0.22)'));
        ag.addColorStop(0.55, enraged ? 'rgba(185,28,28,0.34)' : (boss.color + '44'));
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();

        // Dark menace base shadow beneath boss
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.beginPath(); ctx.ellipse(0, r * 0.92, r * 1.05, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();

        if (boss.kind === 'valkyrie') {
            // =================================================================
            // MID-BOSS: 武装ミサイル母艦『アーク・ヴァルキリー』
            // Armored Crimson-Steel Cyber-Valkyrie Dreadnought Mecha!
            // =================================================================
            const wingSpread = 1 + ap * 0.16 + (enraged ? 0.08 : 0);

            // Sweeping crimson target scanner cone during Appeal!
            if (ap > 0.12) {
                const sw = Math.sin(t * 6.5) * 0.55;
                ctx.save(); ctx.rotate(sw);
                const sg = ctx.createLinearGradient(0, 0, 0, r * 3.8);
                sg.addColorStop(0, 'rgba(244,63,94,0.62)');
                sg.addColorStop(1, 'rgba(56,189,248,0)');
                ctx.fillStyle = sg;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 1.2, r * 3.8); ctx.lineTo(r * 1.2, r * 3.8); ctx.closePath(); ctx.fill();
                ctx.restore();
            }

            // Twin Rear Plasma Thruster Plumes
            [-1, 1].forEach((s) => {
                const fl = r * (0.65 + Math.sin(t * 28 + s) * 0.18);
                const tg = ctx.createLinearGradient(0, -r * 0.5, 0, -r * 0.5 - fl);
                tg.addColorStop(0, '#ffffff');
                tg.addColorStop(0.35, enraged ? '#f97316' : '#38bdf8');
                tg.addColorStop(1, 'rgba(56,189,248,0)');
                ctx.fillStyle = tg;
                ctx.beginPath();
                ctx.moveTo(s * r * 0.34 - r * 0.14, -r * 0.48);
                ctx.lineTo(s * r * 0.34 + r * 0.14, -r * 0.48);
                ctx.lineTo(s * r * 0.34, -r * 0.48 - fl);
                ctx.closePath(); ctx.fill();
            });

            // Swept Heavy Armored Dreadnought Wings + Railgun Cannons
            [-1, 1].forEach((s) => {
                ctx.save();
                ctx.scale(s, 1);

                // Outer swept wing blade (dark obsidian steel with crimson bevel)
                const wg = ctx.createLinearGradient(r * 0.3, -r * 0.4, r * 1.55 * wingSpread, r * 0.65);
                wg.addColorStop(0, '#334155');
                wg.addColorStop(0.45, '#1e1b4b');
                wg.addColorStop(1, '#09090b');
                ctx.fillStyle = wg;
                ctx.strokeStyle = enraged ? '#fb923c' : '#f43f5e';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(r * 0.32, -r * 0.52);
                ctx.lineTo(r * 1.52 * wingSpread, -r * 0.10);
                ctx.lineTo(r * 1.38 * wingSpread, r * 0.46);
                ctx.lineTo(r * 0.88 * wingSpread, r * 0.72);
                ctx.lineTo(r * 0.38, r * 0.36);
                ctx.closePath(); ctx.fill(); ctx.stroke();

                // Crimson armor accent trim & glowing energy vent
                ctx.fillStyle = enraged ? '#ef4444' : '#be123c';
                ctx.beginPath();
                ctx.moveTo(r * 0.65, -r * 0.25);
                ctx.lineTo(r * 1.32 * wingSpread, r * 0.04);
                ctx.lineTo(r * 1.18 * wingSpread, r * 0.26);
                ctx.lineTo(r * 0.62, r * 0.08);
                ctx.closePath(); ctx.fill();

                // Heavy Twin Railgun Barrel pointing downward/forward
                ctx.fillStyle = '#0f172a';
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(r * 0.88 * wingSpread - r * 0.12, r * 0.20, r * 0.24, r * 0.78, 4); ctx.fill(); ctx.stroke();
                // Glowing muzzle charge
                ctx.fillStyle = enraged ? '#fde047' : '#38bdf8';
                ctx.beginPath(); ctx.arc(r * 0.88 * wingSpread, r * 0.96, r * 0.12 + Math.sin(t * 18) * 1.5, 0, Math.PI * 2); ctx.fill();

                // Shoulder Missile Bay Pod (4 glowing red warhead cells)
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(r * 0.44, -r * 0.46, r * 0.46, r * 0.42, 5); ctx.fill(); ctx.stroke();
                for (let mr = 0; mr < 2; mr++) {
                    for (let mc = 0; mc < 2; mc++) {
                        ctx.fillStyle = (mr + mc) % 2 === 0 ? '#ef4444' : '#fde047';
                        ctx.beginPath(); ctx.arc(r * 0.56 + mc * r * 0.22, -r * 0.34 + mr * r * 0.18, r * 0.075, 0, Math.PI * 2); ctx.fill();
                    }
                }
                ctx.restore();
            });

            // Central Armored Torso Chassis
            const cg = ctx.createLinearGradient(0, -r * 0.85, 0, r * 0.82);
            cg.addColorStop(0, '#475569');
            cg.addColorStop(0.5, '#1e293b');
            cg.addColorStop(1, '#09090b');
            ctx.fillStyle = cg;
            ctx.strokeStyle = enraged ? '#fde047' : '#f43f5e'; ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.92);
            ctx.lineTo(r * 0.52, -r * 0.38);
            ctx.lineTo(r * 0.44, r * 0.56);
            ctx.lineTo(0, r * 0.86);
            ctx.lineTo(-r * 0.44, r * 0.56);
            ctx.lineTo(-r * 0.52, -r * 0.38);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Glowing Chest Reactor Core (Crimson-Orange Furnace)
            const rg = ctx.createRadialGradient(0, r * 0.20, 2, 0, r * 0.20, r * 0.32);
            rg.addColorStop(0, '#ffffff');
            rg.addColorStop(0.35, enraged ? '#fde047' : '#fb7185');
            rg.addColorStop(0.8, '#dc2626');
            rg.addColorStop(1, 'rgba(153,27,27,0)');
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(0, r * 0.20, r * 0.32, 0, Math.PI * 2); ctx.fill();

            // Horned Cyber-Valkyrie Villain Head (Sharp V-Horns + Glowing Visor)
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-r * 0.26, -r * 0.42);
            ctx.lineTo(-r * 0.62, -r * 0.98); // Left horn
            ctx.lineTo(-r * 0.14, -r * 0.58);
            ctx.lineTo(0, -r * 0.72);
            ctx.lineTo(r * 0.14, -r * 0.58);
            ctx.lineTo(r * 0.62, -r * 0.98); // Right horn
            ctx.lineTo(r * 0.26, -r * 0.42);
            ctx.lineTo(r * 0.30, -r * 0.10);
            ctx.lineTo(0, r * 0.04);
            ctx.lineTo(-r * 0.30, -r * 0.10);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Piercing Crimson Visor Slit + Sweeping Sensor Eye
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(-r * 0.25, -r * 0.28);
            ctx.lineTo(0, -r * 0.18);
            ctx.lineTo(r * 0.25, -r * 0.28);
            ctx.lineTo(r * 0.20, -r * 0.16);
            ctx.lineTo(0, -r * 0.08);
            ctx.lineTo(-r * 0.20, -r * 0.16);
            ctx.closePath(); ctx.fill();
            const eyeShift = Math.cos(aimA) * r * 0.12;
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(eyeShift, -r * 0.20, r * 0.085, 0, Math.PI * 2); ctx.fill();
        }
        else if (boss.kind === 'omega') {
            // =================================================================
            // FINAL BOSS: 星喰いの観測機『オメガ・アビス』
            // Terrifying Star-Devouring Cosmic Eldritch Mecha-Deity!
            // =================================================================

            // 1. 6 Articulated Writhing Cyber-Abyssal Tendrils / Clawed Arms
            for (let k = 0; k < 6; k++) {
                const side = k < 3 ? -1 : 1;
                const idx = k % 3;
                const baseA = (side < 0 ? Math.PI : 0) + side * (-0.52 + idx * 0.52);
                const sway = Math.sin(t * (enraged ? 6.2 : 3.6) + k * 1.4) * 0.24;
                const len1 = r * 1.05, len2 = r * (1.62 + ap * 0.22);
                const mx = Math.cos(baseA + sway) * len1;
                const my = Math.sin(baseA + sway) * len1;
                const ex = Math.cos(baseA - sway * 0.85) * len2;
                const ey = Math.sin(baseA - sway * 0.85) * len2;

                ctx.strokeStyle = '#18051a'; ctx.lineWidth = r * 0.20; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();

                ctx.strokeStyle = enraged ? '#ef4444' : '#a855f7'; ctx.lineWidth = r * 0.09;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();

                // Glowing energy vein & razor claw tip
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.moveTo(mx * 0.4, my * 0.4); ctx.lineTo(ex, ey); ctx.stroke();
                ctx.fillStyle = enraged ? '#fde047' : '#f43f5e';
                ctx.beginPath(); ctx.arc(ex, ey, r * 0.11, 0, Math.PI * 2); ctx.fill();
            }

            // 2. Counter-Rotating Golden Runic Dyson Rings & Orbiting Plasma Orbs
            for (let k = 0; k < 2; k++) {
                ctx.save();
                ctx.rotate(t * (k === 0 ? 1.35 : -1.85) * (1 + ap * 1.2) + k * 1.2);
                ctx.strokeStyle = k === 0 ? '#fde047' : (enraged ? '#ef4444' : '#c084fc');
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.ellipse(0, 0, r * (1.36 - k * 0.14), r * (0.58 + k * 0.18), 0, 0, Math.PI * 2);
                ctx.stroke();
                // Orbiting plasma sphere
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(r * (1.36 - k * 0.14), 0, r * 0.11, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            // Appeal Laser Fan Sightlines
            if (ap > 0.18) {
                ctx.strokeStyle = 'rgba(253,224,71,0.62)'; ctx.lineWidth = 2.4;
                for (let b = -2; b <= 2; b++) {
                    const ang = Math.PI * 0.5 + b * 0.28 + Math.sin(t * 7) * 0.12;
                    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * r * 4.5, Math.sin(ang) * r * 4.5); ctx.stroke();
                }
            }

            // 3. Obsidian & Gold Horned Demon-Deity Carapace
            const cg = ctx.createRadialGradient(0, -r * 0.15, r * 0.1, 0, 0, r * 0.96);
            cg.addColorStop(0, enraged ? '#7f1d1d' : '#4c1d95');
            cg.addColorStop(0.55, '#1e1033');
            cg.addColorStop(1, '#05040a');
            ctx.fillStyle = cg;
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.05);
            ctx.lineTo(r * 0.42, -r * 0.68);
            ctx.lineTo(r * 0.92, -r * 1.15); // Huge curved right crown horn
            ctx.lineTo(r * 0.78, -r * 0.24);
            ctx.lineTo(r * 0.95, r * 0.28);
            ctx.lineTo(r * 0.52, r * 0.88);
            ctx.lineTo(0, r * 1.02);
            ctx.lineTo(-r * 0.52, r * 0.88);
            ctx.lineTo(-r * 0.95, r * 0.28);
            ctx.lineTo(-r * 0.78, -r * 0.24);
            ctx.lineTo(-r * 0.92, -r * 1.15); // Huge curved left crown horn
            ctx.lineTo(-r * 0.42, -r * 0.68);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 4. Jagged Abyssal Fang-Maw Grille on Lower Face
            ctx.fillStyle = '#020205';
            ctx.strokeStyle = enraged ? '#ef4444' : '#f43f5e'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-r * 0.54, r * 0.34);
            ctx.quadraticCurveTo(0, r * 0.92, r * 0.54, r * 0.34);
            ctx.quadraticCurveTo(0, r * 0.52, -r * 0.54, r * 0.34);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Razor white-gold fangs
            ctx.fillStyle = '#fef9c3';
            for (let f = -3; f <= 3; f++) {
                const fx = f * r * 0.13;
                ctx.beginPath();
                ctx.moveTo(fx - r * 0.045, r * 0.40);
                ctx.lineTo(fx + r * 0.045, r * 0.40);
                ctx.lineTo(fx, r * 0.62);
                ctx.closePath(); ctx.fill();
            }

            // 5. Giant Tracking All-Seeing Vertical-Slit Cosmic Eye + 4 Flanking Eyes!
            const lx = Math.cos(aimA) * r * 0.12, ly = Math.sin(aimA) * r * 0.08;
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(0, -r * 0.14, r * 0.44, r * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Crimson fiery iris
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.arc(lx, -r * 0.14 + ly, r * 0.21, 0, Math.PI * 2); ctx.fill();
            // Razor black vertical slit pupil
            ctx.fillStyle = '#050507';
            ctx.beginPath(); ctx.ellipse(lx, -r * 0.14 + ly, r * 0.065, r * 0.23, 0, 0, Math.PI * 2); ctx.fill();
            // Cold highlight
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(lx - r * 0.08, -r * 0.22 + ly, r * 0.06, 0, Math.PI * 2); ctx.fill();

            // 4 Flanking Crimson Eyes on Carapace
            [[-0.56, -0.26], [0.56, -0.26], [-0.48, 0.06], [0.48, 0.06]].forEach(([ex, ey]) => {
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.ellipse(ex * r, ey * r, r * 0.11, r * 0.065, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(ex * r, ey * r, r * 0.04, 0, Math.PI * 2); ctx.fill();
            });
        }
        else {
            // =================================================================
            // ENDLESS BOSS: 異次元統括体『ギャラクシー・ゼノン』
            // Galactic Sovereign Armored Warlord with Plasma Greatsword & Gravity Flail!
            // =================================================================

            // 1. 6 Orbiting Razor Blade Halo behind Warlord
            ctx.save(); ctx.rotate(t * (1.4 + ap * 1.4));
            for (let k = 0; k < 6; k++) {
                ctx.save();
                ctx.rotate((k / 6) * Math.PI * 2);
                ctx.fillStyle = k % 2 === 0 ? '#22d3ee' : '#f43f5e';
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(r * 0.96, 0);
                ctx.lineTo(r * 1.48, -r * 0.13);
                ctx.lineTo(r * 1.62, 0);
                ctx.lineTo(r * 1.48, r * 0.13);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
            ctx.restore();

            // 2. Right Weapon: Massive Crimson-Cyan Plasma Greatsword!
            ctx.save();
            ctx.translate(r * 0.88, r * 0.08);
            ctx.rotate(-0.48 + Math.sin(t * 4.5) * 0.24);
            const swG = ctx.createLinearGradient(0, -r * 1.45, 0, r * 0.35);
            swG.addColorStop(0, '#ffffff');
            swG.addColorStop(0.35, '#f43f5e');
            swG.addColorStop(1, '#312e81');
            ctx.fillStyle = swG;
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.45);
            ctx.lineTo(r * 0.22, -r * 0.95);
            ctx.lineTo(r * 0.16, r * 0.15);
            ctx.lineTo(-r * 0.16, r * 0.15);
            ctx.lineTo(-r * 0.22, -r * 0.95);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Sword crossguard
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-r * 0.30, r * 0.12, r * 0.60, r * 0.14);
            ctx.restore();

            // 3. Left Weapon: Chained Spiked Gravity Flail crackling with lightning!
            ctx.save();
            const flX = -r * 1.24 + Math.cos(t * 5) * r * 0.12;
            const flY = r * 0.52 + Math.sin(t * 5) * r * 0.14;
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.setLineDash([6, 4]);
            ctx.beginPath(); ctx.moveTo(-r * 0.65, r * 0.05); ctx.lineTo(flX, flY); ctx.stroke();
            ctx.setLineDash([]);
            ctx.translate(flX, flY); ctx.rotate(t * 4);
            ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            for (let sp = 0; sp < 8; sp++) {
                const a = (sp / 8) * Math.PI * 2;
                ctx.fillStyle = '#e879f9';
                ctx.beginPath();
                ctx.moveTo(Math.cos(a - 0.18) * r * 0.30, Math.sin(a - 0.18) * r * 0.30);
                ctx.lineTo(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54);
                ctx.lineTo(Math.cos(a + 0.18) * r * 0.30, Math.sin(a + 0.18) * r * 0.30);
                ctx.closePath(); ctx.fill();
            }
            ctx.restore();

            // 4. Broad Spiked Obsidian-Cobalt Warlord Armor Shoulders & Torso
            const ag2 = ctx.createLinearGradient(0, -r * 0.85, 0, r * 0.90);
            ag2.addColorStop(0, '#1e293b');
            ag2.addColorStop(0.55, '#0f172a');
            ag2.addColorStop(1, '#020617');
            ctx.fillStyle = ag2;
            ctx.strokeStyle = enraged ? '#ef4444' : '#22d3ee'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.78);
            ctx.lineTo(r * 0.96, -r * 0.52);
            ctx.lineTo(r * 0.82, r * 0.22);
            ctx.lineTo(r * 0.44, r * 0.88);
            ctx.lineTo(-r * 0.44, r * 0.88);
            ctx.lineTo(-r * 0.82, r * 0.22);
            ctx.lineTo(-r * 0.96, -r * 0.52);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Supernova Chest Reactor
            const sng = ctx.createRadialGradient(0, r * 0.15, 2, 0, r * 0.15, r * 0.34);
            sng.addColorStop(0, '#ffffff');
            sng.addColorStop(0.4, '#fde047');
            sng.addColorStop(0.85, '#f43f5e');
            sng.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sng;
            ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.34, 0, Math.PI * 2); ctx.fill();

            // Horned Galactic Emperor Helm + Blazing Slit Eyes
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-r * 0.28, -r * 0.45);
            ctx.lineTo(-r * 0.68, -r * 1.08);
            ctx.lineTo(-r * 0.16, -r * 0.68);
            ctx.lineTo(0, -r * 0.92);
            ctx.lineTo(r * 0.16, -r * 0.68);
            ctx.lineTo(r * 0.68, -r * 1.08);
            ctx.lineTo(r * 0.28, -r * 0.45);
            ctx.lineTo(r * 0.32, -r * 0.12);
            ctx.lineTo(0, r * 0.05);
            ctx.lineTo(-r * 0.32, -r * 0.12);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Blazing Angry Warlord Eyes
            ctx.fillStyle = enraged ? '#ef4444' : '#fde047';
            ctx.beginPath();
            ctx.moveTo(-r * 0.22, -r * 0.34); ctx.lineTo(-r * 0.04, -r * 0.24); ctx.lineTo(-r * 0.18, -r * 0.18); ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo( r * 0.22, -r * 0.34); ctx.lineTo( r * 0.04, -r * 0.24); ctx.lineTo( r * 0.18, -r * 0.18); ctx.closePath(); ctx.fill();
        }

        // Phase-2 Enraged Crackling Lightning Arcs!
        if (enraged && Math.sin(t * 22) > 0.2) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.2;
            const a1 = (t * 7) % (Math.PI * 2);
            ctx.beginPath();
            ctx.moveTo(Math.cos(a1) * r * 0.35, Math.sin(a1) * r * 0.35);
            ctx.lineTo(Math.cos(a1 + 0.3) * r * 0.85, Math.sin(a1 + 0.3) * r * 0.85);
            ctx.lineTo(Math.cos(a1 + 0.1) * r * 1.25, Math.sin(a1 + 0.1) * r * 1.25);
            ctx.stroke();
        }

        // Crisp White Hit Flash
        if (boss.hitFlash > 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.48)';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // Faceted Glowing Enhancement Stone (強化石) Cluster Renderer!
    function drawPowerStone(ctx, ps, t) {
        const pal = ps.kind === 'gold'
            ? { main: '#facc15', hi: '#fef9c3', dark: '#a16207', glow: 'rgba(250,204,21,0.48)' }
            : (ps.kind === 'purple'
                ? { main: '#c084fc', hi: '#f5d0fe', dark: '#6b21a8', glow: 'rgba(192,132,252,0.52)' }
                : { main: '#38bdf8', hi: '#e0f2fe', dark: '#0369a1', glow: 'rgba(56,189,248,0.48)' });
        const pulse = 1 + Math.sin(t * 5.5 + ps.seed) * 0.10;

        ctx.save();
        ctx.translate(ps.x, ps.y);

        // Pulsing ground glow ring
        const gg = ctx.createRadialGradient(0, 0, 2, 0, 0, 28 * pulse);
        gg.addColorStop(0, pal.glow);
        gg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2); ctx.fill();

        const bob = Math.sin(t * 4.5 + ps.seed) * 3;
        ctx.translate(0, bob);

        // Left & right secondary crystal shards
        [[-8, 3, -0.42, 0.62], [8, 4, 0.42, 0.58]].forEach(([ox, oy, rot, sc]) => {
            ctx.save(); ctx.translate(ox, oy); ctx.rotate(rot); ctx.scale(sc, sc);
            ctx.fillStyle = pal.dark; ctx.strokeStyle = pal.hi; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(7, -2); ctx.lineTo(4, 10); ctx.lineTo(-4, 10); ctx.lineTo(-7, -2); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
        });

        // Main central faceted crystal spire
        ctx.fillStyle = pal.main; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -17); ctx.lineTo(9, -3); ctx.lineTo(5, 11); ctx.lineTo(-5, 11); ctx.lineTo(-9, -3);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Bright highlight facet
        ctx.fillStyle = pal.hi;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(4, -3); ctx.lineTo(0, 9); ctx.lineTo(-4, -3); ctx.closePath(); ctx.fill();

        // Compact floating tag ("◆強化石")
        ctx.fillStyle = 'rgba(6,10,24,0.78)';
        ctx.beginPath(); ctx.roundRect(-24, -33, 48, 13, 4); ctx.fill();
        ctx.fillStyle = pal.hi;
        ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('◆強化石', 0, -23.5);
        ctx.restore();
    }

    // =========================================================================
    // 4. NON-INTRUSIVE BOTTOM-LEFT COSMIC MINI-MAP (簡易マップ)
    //    Shows: ▲ Self, 💀 Boss (edge-clamped), ◆ Power Stones & Gems, 🎁 Chests!
    // =========================================================================
    function drawMiniMap(ctx, W, H, state, t) {
        if (!state.showMinimap || state.bossIntro || state.ended) return;

        const isShortLand = (H <= 460 && W > H);
        const R = isShortLand ? 38 : (W <= 440 ? 44 : 52);
        const cx = 14 + R;
        const cy = H - (isShortLand ? 24 : 28) - R;
        const range = 1150; // World units mapped to radar radius
        const pl = state.player;

        ctx.save();

        // 1. Dark Glass Radar Backdrop
        ctx.fillStyle = 'rgba(5, 9, 24, 0.76)';
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

        // Clip interior to circle for clean grid & sweeping scan beam
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, R - 1, 0, Math.PI * 2); ctx.clip();

        // Rotating subtle radar sweep cone
        const swA = (t * 1.45) % (Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, swA, swA + 0.65);
        ctx.closePath(); ctx.fill();

        // Concentric range circles & crosshair
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.50, 0, Math.PI * 2);
        ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
        ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
        ctx.stroke();

        // 2. Dropped XP Crystal Dots (subtle micro-dots inside radar range)
        for (let i = 0; i < state.gems.length; i++) {
            const gm = state.gems[i];
            const dx = (gm.x - pl.x) / range, dy = (gm.y - pl.y) / range;
            if (dx * dx + dy * dy > 0.92) continue;
            ctx.fillStyle = gm.xp >= 5 ? 'rgba(244,114,182,0.85)' : (gm.xp >= 3 ? 'rgba(253,224,71,0.80)' : 'rgba(56,189,248,0.58)');
            ctx.fillRect(cx + dx * R - 1, cy + dy * R - 1, 2, 2);
        }

        // 3. Nearby Elite Enemies (small amber dots)
        for (let i = 0; i < state.enemies.length; i++) {
            const e = state.enemies[i];
            if (!e.isElite || e.dead) continue;
            const dx = (e.x - pl.x) / range, dy = (e.y - pl.y) / range;
            if (dx * dx + dy * dy > 0.94) continue;
            ctx.fillStyle = '#fb923c';
            ctx.beginPath(); ctx.arc(cx + dx * R, cy + dy * R, 2.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore(); // End circle clip (allow rim-clamped markers to pop cleanly!)

        // Radar Outer Neon Rim
        ctx.strokeStyle = state.activeBoss ? 'rgba(244,63,94,0.85)' : 'rgba(56,189,248,0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

        // 4. Rare Enhancement Stones (◆ 強化石 — glowing diamonds, clamped to rim up to 1800px!)
        if (state.powerStones) {
            for (let i = 0; i < state.powerStones.length; i++) {
                const ps = state.powerStones[i];
                const rawDx = ps.x - pl.x, rawDy = ps.y - pl.y;
                const dist = Math.hypot(rawDx, rawDy) || 1;
                if (dist > 1850) continue;
                const normD = Math.min(0.95, dist / range);
                const mx = cx + (rawDx / dist) * normD * R;
                const my = cy + (rawDy / dist) * normD * R;
                const col = ps.kind === 'gold' ? '#fde047' : (ps.kind === 'purple' ? '#e879f9' : '#38bdf8');
                ctx.save(); ctx.translate(mx, my);
                ctx.fillStyle = col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(0, -4.2); ctx.lineTo(3.4, 0); ctx.lineTo(0, 4.2); ctx.lineTo(-3.4, 0); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        // 5. Cosmic Treasure Chests (🎁 — blinking gold square, edge-clamped!)
        for (let i = 0; i < state.chests.length; i++) {
            const ch = state.chests[i];
            const rawDx = ch.x - pl.x, rawDy = ch.y - pl.y;
            const dist = Math.hypot(rawDx, rawDy) || 1;
            const normD = Math.min(0.96, dist / range);
            const mx = cx + (rawDx / dist) * normD * R;
            const my = cy + (rawDy / dist) * normD * R;
            ctx.fillStyle = Math.sin(t * 10) > 0 ? '#fde047' : '#ffffff';
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.2;
            ctx.fillRect(mx - 3.6, my - 3.6, 7.2, 7.2);
            ctx.strokeRect(mx - 3.6, my - 3.6, 7.2, 7.2);
        }

        // 6. Active Boss Marker (💀 — pulsing crimson marker, ALWAYS edge-clamped!)
        if (state.activeBoss && !state.activeBoss.dead) {
            const b = state.activeBoss;
            const rawDx = b.x - pl.x, rawDy = b.y - pl.y;
            const dist = Math.hypot(rawDx, rawDy) || 1;
            const normD = Math.min(0.97, dist / range);
            const bx = cx + (rawDx / dist) * normD * R;
            const by = cy + (rawDy / dist) * normD * R;
            const pulseR = 6.5 + Math.sin(t * 12) * 2.4;
            ctx.strokeStyle = 'rgba(244,63,94,0.92)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(bx, by, pulseR, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(bx, by, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // 7. Player Directional Arrow at Center (▲ 自分)
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((pl.moveAngle !== undefined ? pl.moveAngle : (pl.facing > 0 ? 0 : Math.PI)) + Math.PI * 0.5);
        ctx.fillStyle = '#4ade80';
        ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -6.2); ctx.lineTo(4.6, 4.8); ctx.lineTo(0, 2.2); ctx.lineTo(-4.6, 4.8);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();

        // 8. Ultra-Compact Micro-Legend tucked neatly right beneath the radar circle
        const legY = cy + R + 12;
        ctx.fillStyle = 'rgba(5, 9, 24, 0.78)';
        ctx.beginPath(); ctx.roundRect(cx - R - 4, legY - 9, (R + 4) * 2, 15, 5); ctx.fill();
        ctx.font = `900 ${isShortLand ? 7.5 : 8.5}px "Noto Sans JP", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText('▲自 🔴ボス ◆石 🟡箱', cx, legY + 1.5);

        ctx.restore();
    }

    function renderWorld(ctx, W, H, state, t) {
        const camX = state.camX, camY = state.camY;
        ctx.save();
        if (state.shake > 0.01) ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);

        const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
        if (state.activeBoss || state.bossIntro) {
            bg.addColorStop(0, '#2e103d'); bg.addColorStop(0.55, '#120822'); bg.addColorStop(1, '#05040d');
        } else {
            bg.addColorStop(0, '#17153b'); bg.addColorStop(0.55, '#0b0c22'); bg.addColorStop(1, '#040510');
        }
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // Parallax Starfield
        const starStep = 140;
        const sx0 = Math.floor((camX * 0.35 - W * 0.6) / starStep) * starStep;
        const sy0 = Math.floor((camY * 0.35 - H * 0.6) / starStep) * starStep;
        for (let gx = sx0; gx < camX * 0.35 + W * 0.7; gx += starStep) {
            for (let gy = sy0; gy < camY * 0.35 + H * 0.7; gy += starStep) {
                const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
                const fx = h - Math.floor(h);
                const h2 = Math.sin(gx * 39.346 + gy * 11.135) * 24634.6345;
                const fy = h2 - Math.floor(h2);
                const px = (gx + fx * starStep) - camX * 0.35 + W * 0.5;
                const py = (gy + fy * starStep) - camY * 0.35 + H * 0.5;
                const tw = 0.45 + Math.sin(t * 3 + fx * 20) * 0.45;
                ctx.fillStyle = fx > 0.72 ? `rgba(56,189,248,${tw})` : (fx < 0.22 ? `rgba(244,114,182,${tw})` : `rgba(255,255,255,${tw})`);
                ctx.fillRect(px, py, fx > 0.85 ? 2.6 : 1.7, fx > 0.85 ? 2.6 : 1.7);
            }
        }

        // Synthwave Space Grid
        const gridSz = 80;
        const offX = ((-camX % gridSz) + gridSz) % gridSz;
        const offY = ((-camY % gridSz) + gridSz) % gridSz;
        ctx.strokeStyle = state.activeBoss ? 'rgba(244,63,94,0.12)' : 'rgba(56,189,248,0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = offX; x < W; x += gridSz) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = offY; y < H; y += gridSz) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();

        ctx.save();
        ctx.translate(W * 0.5 - camX, H * 0.5 - camY);

        // Black Holes, Abduction Waves, Meteors
        for (const bh of state.blackholes) {
            ctx.save(); ctx.translate(bh.x, bh.y);
            const g = ctx.createRadialGradient(0, 0, 4, 0, 0, bh.r);
            g.addColorStop(0, '#020205'); g.addColorStop(0.45, bh.isEvo ? 'rgba(236,72,153,0.68)' : 'rgba(168,85,247,0.58)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, bh.r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = bh.isEvo ? '#fde047' : '#c084fc'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, bh.r * 0.58, t * 6, t * 6 + 4.4); ctx.stroke();
            ctx.restore();
        }
        for (const ab of state.abductWaves) {
            const a = Math.max(0, ab.life / ab.maxLife), curR = ab.maxR * (1 - a * 0.65);
            ctx.save(); ctx.globalAlpha = a * 0.72;
            ctx.strokeStyle = ab.isEvo ? '#fde047' : '#34d399'; ctx.lineWidth = ab.isEvo ? 5 : 3.2;
            ctx.beginPath(); ctx.arc(ab.x, ab.y, curR, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = ab.isEvo ? 'rgba(250,204,21,0.12)' : 'rgba(52,211,153,0.12)'; ctx.fill();
            ctx.restore();
        }
        for (const mt of state.meteors) {
            ctx.save();
            ctx.strokeStyle = mt.isEvo ? 'rgba(250,204,21,0.7)' : 'rgba(249,115,22,0.65)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(mt.tx, mt.ty, mt.blastR * (1 - mt.eta / mt.maxEta), 0, Math.PI * 2); ctx.stroke();
            const prog = 1 - mt.eta / mt.maxEta;
            const mx = mt.tx + (1 - prog) * 140, my = mt.ty - (1 - prog) * 260;
            ctx.fillStyle = mt.isEvo ? '#fde047' : '#f97316';
            ctx.beginPath(); ctx.arc(mx, my, mt.isEvo ? 13 : 10, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
            ctx.restore();
        }

        // Field Enhancement Stones (強化石)
        if (state.powerStones) {
            for (const ps of state.powerStones) {
                if (Math.abs(ps.x - camX) > W * 0.72 || Math.abs(ps.y - camY) > H * 0.72) continue;
                drawPowerStone(ctx, ps, t);
            }
        }

        // XP Gems & Chests
        for (const gm of state.gems) {
            if (Math.abs(gm.x - camX) > W * 0.65 || Math.abs(gm.y - camY) > H * 0.65) continue;
            ctx.save(); ctx.translate(gm.x, gm.y); ctx.rotate(t * 2.5 + gm.seed);
            const sz = gm.xp >= 5 ? 7 : (gm.xp >= 3 ? 5.8 : 4.5);
            ctx.fillStyle = gm.xp >= 5 ? '#f472b6' : (gm.xp >= 3 ? '#fde047' : '#38bdf8');
            ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.78, 0); ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.78, 0); ctx.closePath(); ctx.fill();
            ctx.restore();
        }
        for (const ch of state.chests) {
            ctx.save(); ctx.translate(ch.x, ch.y);
            const lg = ctx.createLinearGradient(0, -140, 0, 14);
            lg.addColorStop(0, 'rgba(250,204,21,0)'); lg.addColorStop(1, 'rgba(250,204,21,0.48)');
            ctx.fillStyle = lg; ctx.fillRect(-14, -140, 28, 154);
            ctx.translate(0, Math.sin(t * 6) * 3);
            ctx.fillStyle = '#ca8a04'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(-15, -12, 30, 24, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.fillRect(-15, -2, 30, 4);
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // Enemies
        for (const e of state.enemies) {
            if (Math.abs(e.x - camX) > W * 0.65 || Math.abs(e.y - camY) > H * 0.65) continue;
            ctx.save(); ctx.translate(e.x, e.y);
            if (e.isCameo && e.charId) {
                ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, e.r * 0.85, e.r * 0.72, e.r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
                drawMainSpriteOrFallback(ctx, e.charId, e.r * 2.25, state.player.x >= e.x ? 1 : -1, t, (c2, rad) => drawCameoFallback(c2, e.charId, rad));
            } else {
                drawOriginalAlien(ctx, e.typeId, e.r, t + e.seed, e.isElite);
            }
            if (e.hitFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); }
            if (e.isElite && e.hp < e.maxHp) {
                const bw = e.r * 2.2;
                ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(-bw * 0.5, -e.r - 10, bw, 5);
                ctx.fillStyle = '#fde047'; ctx.fillRect(-bw * 0.5, -e.r - 10, bw * Math.max(0, e.hp / e.maxHp), 5);
            }
            ctx.restore();
        }

        // Boss (Active or Cinematic Intro Appeal!)
        const renderBoss = state.activeBoss || (state.bossIntro ? state.bossIntro.boss : null);
        if (renderBoss) {
            ctx.save(); ctx.translate(renderBoss.x, renderBoss.y);
            const ap = state.bossIntro ? Math.max(0.25, 1 - state.bossIntro.timer / state.bossIntro.maxTimer) : 0;
            const lookAng = Math.atan2(state.player.y - renderBoss.y, state.player.x - renderBoss.x);
            drawBossModel(ctx, renderBoss, t, ap, lookAng);
            ctx.restore();
        }

        // Drones
        for (const dr of state.drones) {
            ctx.save(); ctx.translate(dr.x, dr.y); ctx.rotate(t * 10);
            ctx.fillStyle = dr.isEvo ? '#fde047' : '#c084fc'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
            ctx.beginPath();
            if (dr.isEvo) {
                for (let k = 0; k < 8; k++) {
                    const a = (k / 8) * Math.PI * 2, rad = k % 2 === 0 ? dr.r * 1.15 : dr.r * 0.52;
                    if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
                }
                ctx.closePath();
            } else { ctx.arc(0, 0, dr.r, 0, Math.PI * 2); }
            ctx.fill(); ctx.stroke(); ctx.restore();
        }

        // Player: 観測者グレイ
        const pl = state.player;
        ctx.save(); ctx.translate(pl.x, pl.y);
        ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, pl.pickupR, 0, Math.PI * 2); ctx.stroke();
        if (state.stoneBoostTimer > 0) {
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, pl.r + 16 + Math.sin(t * 14) * 3, 0, Math.PI * 2); ctx.stroke();
        }
        if (pl.invulnTimer > 0) {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, pl.r + 12 + Math.sin(t * 20) * 3, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.beginPath(); ctx.ellipse(0, 18, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
        if (!(pl.hurtTimer > 0 && Math.floor(t * 24) % 2 === 0)) {
            drawMainSpriteOrFallback(ctx, state.grayCharId || 'zeta00', 68, pl.facing, t, drawGrayFallback);
        }
        const hpW = 42, hpPct = Math.max(0, pl.hp / pl.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(-hpW * 0.5, 25, hpW, 5);
        ctx.fillStyle = hpPct > 0.35 ? '#34d399' : '#ef4444'; ctx.fillRect(-hpW * 0.5, 25, hpW * hpPct, 5);
        ctx.restore();

        // Projectiles, Enemy Bullets, Lightning, Particles, Popups
        for (const pr of state.projectiles) {
            ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
            if (pr.isEvo) { ctx.fillStyle = '#38bdf8'; ctx.fillRect(-18, -5, 36, 10); ctx.fillStyle = '#fff'; ctx.fillRect(-15, -2, 30, 4); }
            else { ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 2, 0, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
        }
        for (const eb of state.enemyBullets) {
            ctx.save(); ctx.translate(eb.x, eb.y);
            ctx.fillStyle = eb.color || '#f43f5e'; ctx.beginPath(); ctx.arc(0, 0, eb.r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, eb.r * 0.45, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        for (const lt of state.lightnings) {
            const a = Math.max(0, lt.life / lt.maxLife);
            ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = lt.isEvo ? '#f0abfc' : '#fde047'; ctx.lineWidth = lt.isEvo ? 4 : 2.6;
            ctx.beginPath(); ctx.moveTo(lt.x1, lt.y1);
            ctx.lineTo((lt.x1 + lt.x2) * 0.5 + (Math.random() - 0.5) * 28, (lt.y1 + lt.y2) * 0.5 + (Math.random() - 0.5) * 28);
            ctx.lineTo(lt.x2, lt.y2); ctx.stroke(); ctx.restore();
        }
        for (const pt of state.particles) {
            const a = Math.max(0, pt.life / pt.maxLife);
            ctx.save(); ctx.globalAlpha = a;
            if (pt.ring) { ctx.strokeStyle = pt.color; ctx.lineWidth = 3 * a + 0.8; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r0 + (1 - a) * pt.rGrow, 0, Math.PI * 2); ctx.stroke(); }
            else { ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
        }
        for (const dtTxt of state.dmgTexts) {
            const a = Math.max(0, dtTxt.life / dtTxt.maxLife);
            ctx.save(); ctx.globalAlpha = a; ctx.font = `900 ${dtTxt.size || 13}px "Noto Sans JP", sans-serif`; ctx.textAlign = 'center';
            ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText(dtTxt.text, dtTxt.x, dtTxt.y);
            ctx.fillStyle = dtTxt.color || '#fff'; ctx.fillText(dtTxt.text, dtTxt.x, dtTxt.y); ctx.restore();
        }
        ctx.restore(); // Exit camera transform

        // Offscreen Chest Indicator Arrows
        for (const ch of state.chests) {
            const sx = ch.x - camX + W * 0.5, sy = ch.y - camY + H * 0.5;
            if (sx < 14 || sx > W - 14 || sy < 14 || sy > H - 14) {
                const ang = Math.atan2(sy - H * 0.5, sx - W * 0.5);
                const px = Math.max(24, Math.min(W - 24, W * 0.5 + Math.cos(ang) * (W * 0.44)));
                const py = Math.max(58, Math.min(H - 24, H * 0.5 + Math.sin(ang) * (H * 0.44)));
                ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.restore();
            }
        }

        if (state.warpFlash > 0) {
            ctx.fillStyle = `rgba(56,189,248,${(state.warpFlash * 0.55).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
        }

        // Non-Intrusive Bottom-Left Mini-Map (簡易マップ: Self, Boss, Enhancement Stones, Chests!)
        drawMiniMap(ctx, W, H, state, t);

        // Touch Control Visuals (Auto-Recenter Virtual Joystick OR Direct-Follow Reticle!)
        if (state.joy && state.joy.active) {
            ctx.save();
            if (state.controlMode === 'follow') {
                ctx.strokeStyle = 'rgba(56,189,248,0.72)'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.arc(state.joy.cx, state.joy.cy, 22, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(253,224,71,0.55)';
                ctx.beginPath(); ctx.arc(state.joy.cx, state.joy.cy, 6, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.strokeStyle = 'rgba(56,189,248,0.55)'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(state.joy.ox, state.joy.oy, 46, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(56,189,248,0.38)';
                ctx.beginPath(); ctx.arc(state.joy.cx, state.joy.cy, 20, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.stroke();
            }
            ctx.restore();
        }
        ctx.restore();
    }

    window.GS_RENDERER = { renderWorld, bakeMainCharSprite, clearSpriteCache, drawGrayFallback };
})();
