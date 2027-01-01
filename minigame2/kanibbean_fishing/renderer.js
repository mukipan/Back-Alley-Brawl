'use strict';
(function () {
    // =========================================================================
    // 1. MAIN-GAME CHARACTER SPRITE BAKER (kanibbean, kouramaru)
    // =========================================================================
    const spriteCache = {};
    let scratchCv = null, scratchCtx = null;

    function getMainRenderer(charId) {
        if (typeof window.BABCharRegistry !== 'undefined' && window.BABCharRegistry &&
            typeof window.BABCharRegistry.isRegistered === 'function' &&
            window.BABCharRegistry.isRegistered(charId)) {
            return window.BABCharRegistry.getBodyRenderer(charId);
        }
        return null;
    }

    function bakeCharSprite(charId, opts) {
        const key = charId + '_' + (opts && opts.boiled ? 'boil' : 'norm') + '_' + (opts && opts.pose ? opts.pose : 'idle');
        if (spriteCache[key] !== undefined) return spriteCache[key];

        const hasBody = !!getMainRenderer(charId);
        if (!hasBody && typeof window.renderFighter !== 'function') {
            spriteCache[key] = null;
            return null;
        }
        if (!scratchCv) {
            scratchCv = document.createElement('canvas');
            scratchCv.width = 460; scratchCv.height = 560;
            scratchCtx = scratchCv.getContext('2d', { willReadFrequently: true });
        }
        const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
        const dummy = {
            id: charId, name: charId, isP1: true, x: 0, y: gY, vx: 0, vy: 0, facing: 1,
            hp: (opts && opts.boiled) ? 280 : 1000, maxHp: 1000, displayHp: 1000, meter: 0,
            state: (opts && opts.pose) || 'idle', _trueState: (opts && opts.pose) || 'idle',
            faceState: (opts && opts.boiled) ? 'attack' : 'normal',
            stateTimer: 0, animTime: 18, attackType: null, attackVariant: null, attackFrame: 0,
            isGrounded: true, isLowHpPinch: !!(opts && opts.boiled), auraId: 'none', afterimages: [],
            customState: (opts && opts.boiled) ? { gold: 1000, boiledAwakened: true } : { gold: 0, boiledAwakened: false },
            eyeSwellLevel: 0, invincibleTimer: 0, guardStunTimer: 0, buriedTimer: 0,
            freezeTimer: 0, burnTimer: 0, timeStopTimer: 0, zeroGravityTimer: 0, dizzyTimer: 0,
            isDashing: false, dashDir: 0, isInvisible: false, isFlying: false, knockdownLanded: false,
            wakeupType: null, wakeupTimer: 0, justLinkFlashTimer: 0, commandFlashTimer: 0,
            _hairSpringAngle: 0, trafficColor: 'red'
        };
        if (charId === 'kouramaru') {
            dummy.customState = { shellMaxHp: 450, shellHp: 450, shellBroken: false, shellHitFlash: 0 };
        }

        window.equippedAuraId = 'none';
        window.frameCounter = 18;
        window.gameState = 'playing';

        scratchCtx.clearRect(0, 0, 460, 560);
        let drew = false;
        if (hasBody && typeof window.renderFighter === 'function') {
            scratchCtx.save();
            scratchCtx.translate(230, 500);
            scratchCtx.scale(0.88, 0.88);
            scratchCtx.translate(0, -gY);
            try { window.renderFighter(dummy, scratchCtx); drew = true; } catch (_) {}
            scratchCtx.restore();
        } else if (hasBody) {
            const fn = getMainRenderer(charId);
            if (fn) {
                scratchCtx.save();
                scratchCtx.translate(230, 500);
                scratchCtx.scale(0.88, 0.88);
                try { fn.call(dummy, scratchCtx); drew = true; } catch (_) {}
                scratchCtx.restore();
            }
        }

        let result = null;
        if (drew) {
            try {
                const d = scratchCtx.getImageData(0, 0, 460, 560).data;
                let minX = 460, minY = 560, maxX = -1, maxY = -1;
                for (let y = 0; y < 560; y += 2) {
                    const row = y * 460 * 4;
                    for (let x = 0; x < 460; x += 2) {
                        if (d[row + x * 4 + 3] > 18) {
                            if (x < minX) minX = x; if (x > maxX) maxX = x;
                            if (y < minY) minY = y; if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxX > minX + 10 && maxY > minY + 10) {
                    const pad = 8;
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
        spriteCache[key] = result;
        return result;
    }

    function drawKanibbeanFallback(ctx, h, boiled) {
        const s = h / 110;
        ctx.save(); ctx.scale(s, s);
        ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#71717a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-22, -64, 44, 52, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(-22, -24, 44, 10);
        ctx.fillStyle = boiled ? '#ff3b1f' : '#dc2626'; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -76, 26, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-26, -86); ctx.quadraticCurveTo(0, -108, 26, -86); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(-8, -76, 3, 0, Math.PI * 2); ctx.arc(9, -76, 3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // =========================================================================
    // 2. COLOR INTERPOLATION FOR REAL-TIME DAY/NIGHT CYCLE (Morning->Day->Eve->Night)
    // =========================================================================
    function lerp(a, b, k) { return a + (b - a) * k; }
    function lerpRgb(c1, c2, k) {
        return `rgb(${Math.round(lerp(c1[0], c2[0], k))},${Math.round(lerp(c1[1], c2[1], k))},${Math.round(lerp(c1[2], c2[2], k))})`;
    }

    const SKY_STOPS = [
        { top: [30, 58, 118],  mid: [236, 128, 112], hor: [253, 210, 138], seaTop: [24, 92, 138], seaBot: [9, 34, 68] },   // 0: Morning
        { top: [18, 98, 196],  mid: [72, 172, 238],  hor: [188, 234, 254], seaTop: [14, 130, 188], seaBot: [8, 48, 92] },  // 1: Day
        { top: [38, 24, 78],   mid: [194, 68, 72],   hor: [251, 168, 72],  seaTop: [96, 52, 86],   seaBot: [16, 20, 48] }, // 2: Evening
        { top: [4, 8, 24],     mid: [11, 22, 54],    hor: [22, 38, 78],    seaTop: [10, 26, 58],   seaBot: [3, 9, 24] }    // 3: Night
    ];

    function getCycleColors(timeInfo, spotTheme) {
        const i0 = timeInfo.idx;
        const i1 = (i0 + 1) % 4;
        // Smooth transition only in the last 35% of each phase so each time feels distinct!
        const k = timeInfo.sub > 0.65 ? ((timeInfo.sub - 0.65) / 0.35) : 0;
        const a = SKY_STOPS[i0], b = SKY_STOPS[i1];
        const darkMul = spotTheme === 'trench' ? 0.78 : 1.0;
        const tint = (arr) => [arr[0] * darkMul, arr[1] * darkMul, arr[2] * (spotTheme === 'trench' ? 0.92 : 1.0)];
        return {
            skyTop: lerpRgb(tint(a.top), tint(b.top), k),
            skyMid: lerpRgb(tint(a.mid), tint(b.mid), k),
            skyHor: lerpRgb(tint(a.hor), tint(b.hor), k),
            seaTop: lerpRgb(tint(a.seaTop), tint(b.seaTop), k),
            seaBot: lerpRgb(tint(a.seaBot), tint(b.seaBot), k),
            nightAmt: i0 === 3 ? (1 - k * 0.85) : (i0 === 2 ? k * 0.9 : (i0 === 0 ? Math.max(0, 0.25 - timeInfo.sub * 0.8) : 0)),
            sunAmt:   i0 === 3 ? 0 : (i0 === 2 ? (1 - k) : 1)
        };
    }

    // =========================================================================
    // 3. REALISTIC FISH ILLUSTRATION ENGINE (24 Species) + BACK-ALLEY JOKE ITEMS (6)
    // =========================================================================
    function drawRealisticFish(ctx, sp, w, h, t, onLoadedCb) {
        ctx.save();

        if (sp.bodyType === 'joke') {
            ctx.translate(w * 0.5, h * 0.52);
            drawJokeItemVisual(ctx, sp, Math.min(w, h) * 0.42, t || 0);
            ctx.restore();
            return;
        }

        // Priority: Pre-baked 3D Physically-Shaded Photorealistic Fish Sprite (fish_sprites.js)!
        const bank = window.KF_FISH_SPRITES && window.KF_FISH_SPRITES.IMGS;
        const spImg = bank && bank[sp.id];
        if (spImg) {
            if (spImg.complete && spImg.naturalWidth > 0) {
                // Soft underwater museum spotlight & shadow
                const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.5, w * 0.54);
                bg.addColorStop(0, sp.tier === 'phantom' ? 'rgba(253,224,71,0.22)' : 'rgba(56,189,248,0.18)');
                bg.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, w, h);

                ctx.fillStyle = 'rgba(0,0,0,0.34)';
                ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.84, w * 0.34, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();

                const pad = 6;
                const sc = Math.min((w - pad * 2) / spImg.naturalWidth, (h - pad * 2) / spImg.naturalHeight);
                const dw = spImg.naturalWidth * sc;
                const dh = spImg.naturalHeight * sc;
                ctx.imageSmoothingEnabled = true;
                if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(spImg, (w - dw) * 0.5, (h - dh) * 0.48, dw, dh);
                ctx.restore();
                return;
            } else if (typeof onLoadedCb === 'function') {
                spImg.addEventListener('load', onLoadedCb, { once: true });
            }
        }

        ctx.translate(w * 0.5, h * 0.52);

        const scale = Math.min(w / 240, h / 140);
        ctx.scale(scale, scale);

        const [cDark, cMid, cBelly, cAcc] = sp.pal || ['#1e3a8a', '#60a5fa', '#f8fafc', '#fde047'];
        const bt = sp.bodyType || 'fusiform';

        // Subtle studio drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath(); ctx.ellipse(0, 44, 88, 12, 0, 0, Math.PI * 2); ctx.fill();

        // Helper: semi-transparent fin with fine fin rays (鰭条)
        function drawRayFin(pts, fillCol, rayCol, rayCount, originX, originY) {
            ctx.save();
            ctx.fillStyle = fillCol;
            ctx.strokeStyle = rayCol;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.globalAlpha = 0.55;
            for (let r = 1; r < rayCount; r++) {
                const frac = r / rayCount;
                const pIdx = Math.min(pts.length - 2, Math.floor(frac * (pts.length - 1)));
                const tx = pts[pIdx + 1][0], ty = pts[pIdx + 1][1];
                ctx.beginPath(); ctx.moveTo(originX, originY); ctx.lineTo(tx, ty); ctx.stroke();
            }
            ctx.restore();
        }

        // Helper: realistic glossy fish eye
        function drawFishEye(ex, ey, rad, irisCol) {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(ex, ey, rad * 1.12, 0, Math.PI * 2); ctx.fill();
            const ig = ctx.createRadialGradient(ex - rad * 0.25, ey - rad * 0.25, 1, ex, ey, rad);
            ig.addColorStop(0, '#ffffff');
            ig.addColorStop(0.55, irisCol || '#fde047');
            ig.addColorStop(1, '#78350f');
            ctx.fillStyle = ig;
            ctx.beginPath(); ctx.arc(ex, ey, rad, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#020617';
            ctx.beginPath(); ctx.arc(ex + rad * 0.08, ey, rad * 0.56, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(ex - rad * 0.28, ey - rad * 0.30, rad * 0.26, 0, Math.PI * 2); ctx.fill();
        }

        // Helper: subtle metallic scale crosshatch clipped inside body
        function drawScaleTexture(rx, ry) {
            ctx.save();
            ctx.globalAlpha = 0.16;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 0.85;
            for (let gx = -rx * 0.72; gx <= rx * 0.55; gx += 10) {
                for (let gy = -ry * 0.65; gy <= ry * 0.55; gy += 9) {
                    const ox = ((Math.round(gy / 9) % 2) * 5);
                    ctx.beginPath();
                    ctx.arc(gx + ox, gy, 5.2, -Math.PI * 0.45, Math.PI * 0.45);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }

        if (bt === 'squid') {
            // === REALISTIC SQUID (Aoriika / Giant Squid) ===
            // Tentacles trailing left
            ctx.strokeStyle = cDark; ctx.lineCap = 'round';
            for (let k = -3; k <= 3; k++) {
                ctx.lineWidth = Math.abs(k) === 1 ? 5.2 : 3.6;
                ctx.strokeStyle = k % 2 === 0 ? cMid : cDark;
                ctx.beginPath();
                ctx.moveTo(-24, k * 4.5);
                ctx.bezierCurveTo(-56, k * 10 - 6, -84, k * 12 + 8, -108 - (Math.abs(k) === 1 ? 12 : 0), k * 9);
                ctx.stroke();
            }
            // Mantle side fins
            ctx.fillStyle = cMid + 'cc'; ctx.strokeStyle = cDark; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(12, -16); ctx.quadraticCurveTo(68, -42, 98, 0);
            ctx.quadraticCurveTo(68, 42, 12, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Tapered torpedo mantle
            const mg = ctx.createLinearGradient(0, -24, 0, 24);
            mg.addColorStop(0, cDark); mg.addColorStop(0.45, cMid); mg.addColorStop(1, cBelly);
            ctx.fillStyle = mg; ctx.strokeStyle = cDark; ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-24, -15); ctx.quadraticCurveTo(36, -25, 96, 0);
            ctx.quadraticCurveTo(36, 25, -24, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Chromatophore speckles
            ctx.fillStyle = cAcc + '88';
            for (let i = 0; i < 18; i++) {
                ctx.beginPath(); ctx.arc(-6 + (i * 19) % 86, -10 + (i * 13) % 20, 1.5 + (i % 2), 0, Math.PI * 2); ctx.fill();
            }
            // Head & realistic big eye
            ctx.fillStyle = cMid;
            ctx.beginPath(); ctx.ellipse(-28, 0, 16, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawFishEye(-31, -3, 6.2, cAcc);
        }
        else if (bt === 'shark') {
            // === REALISTIC SHARK (Great White / Hammerhead / Megalodon) ===
            // Tall dorsal fin
            ctx.fillStyle = cDark; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-6, -22); ctx.quadraticCurveTo(4, -62, 22, -58); ctx.quadraticCurveTo(16, -34, 24, -19); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Asymmetric crescent shark tail
            ctx.beginPath(); ctx.moveTo(-72, -6); ctx.lineTo(-108, -42); ctx.quadraticCurveTo(-92, -6, -86, 0); ctx.lineTo(-102, 28); ctx.lineTo(-70, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Long pectoral fin
            ctx.beginPath(); ctx.moveTo(22, 14); ctx.quadraticCurveTo(12, 48, -14, 46); ctx.lineTo(4, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Muscular countershaded shark body
            const sg = ctx.createLinearGradient(0, -28, 0, 26);
            sg.addColorStop(0, cDark); sg.addColorStop(0.50, cMid); sg.addColorStop(0.62, cBelly); sg.addColorStop(1, '#e2e8f0');
            ctx.fillStyle = sg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(104, 2);
            ctx.quadraticCurveTo(72, -28, 8, -26);
            ctx.quadraticCurveTo(-52, -22, -78, -6);
            ctx.lineTo(-78, 8);
            ctx.quadraticCurveTo(-40, 22, 14, 24);
            ctx.quadraticCurveTo(68, 22, 92, 12);
            ctx.lineTo(74, 10); ctx.lineTo(104, 2);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 5 Gill slits
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
            for (let g = 0; g < 5; g++) {
                ctx.beginPath(); ctx.moveTo(36 + g * 4.8, -4); ctx.lineTo(34 + g * 4.8, 12); ctx.stroke();
            }
            // Razor serrated teeth inside mouth
            ctx.fillStyle = '#ffffff';
            for (let tc = 0; tc < 6; tc++) {
                const tx = 72 + tc * 4.2;
                ctx.beginPath(); ctx.moveTo(tx, 9); ctx.lineTo(tx + 2, 14); ctx.lineTo(tx + 4, 9); ctx.closePath(); ctx.fill();
            }
            drawFishEye(72, -5, 4.4, cAcc);
        }
        else if (bt === 'ribbon' || bt === 'dragonfish') {
            // === REALISTIC RIBBONFISH / OARFISH / EEL / MOON DRAGONFISH ===
            const isDragon = bt === 'dragonfish';
            const isOar = sp.id === 'ryugu';
            // Flowing crimson/golden dorsal crest along entire undulating spine!
            ctx.fillStyle = isOar ? 'rgba(239,68,68,0.84)' : (isDragon ? 'rgba(253,224,71,0.72)' : 'rgba(226,232,240,0.48)');
            ctx.beginPath();
            ctx.moveTo(86, -12);
            for (let x = 80; x >= -104; x -= 12) {
                const wy = Math.sin(x * 0.045) * 14 - (isOar ? 24 : 18);
                ctx.lineTo(x, wy);
            }
            ctx.lineTo(-104, 0);
            ctx.lineTo(86, -4);
            ctx.closePath(); ctx.fill();
            // Long ribbon body
            const bg = ctx.createLinearGradient(0, -20, 0, 22);
            bg.addColorStop(0, cDark); bg.addColorStop(0.5, cMid); bg.addColorStop(1, cBelly);
            ctx.fillStyle = bg; ctx.strokeStyle = cDark; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(96, -2);
            ctx.bezierCurveTo(54, -26, 12, 16, -34, -10);
            ctx.bezierCurveTo(-68, -24, -88, 10, -108, 2);
            ctx.bezierCurveTo(-84, 24, -62, -6, -30, 12);
            ctx.bezierCurveTo(16, 30, 56, -4, 96, 8);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            if (isOar || isDragon) {
                // Crown antenna plumes on head
                ctx.strokeStyle = cAcc; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.moveTo(84, -10); ctx.quadraticCurveTo(96, -44, 62, -48); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(80, -12); ctx.quadraticCurveTo(86, -36, 48, -36); ctx.stroke();
            }
            drawFishEye(78, -2, 4.8, cAcc);
        }
        else if (bt === 'flat') {
            // === REALISTIC FLOUNDER (HIRAME) ===
            const fg = ctx.createRadialGradient(8, -4, 8, 0, 0, 92);
            fg.addColorStop(0, cMid); fg.addColorStop(0.75, cDark); fg.addColorStop(1, '#1c1917');
            ctx.fillStyle = fg; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2;
            // Fringed dorsal & anal fins wrapping oval body
            ctx.beginPath(); ctx.ellipse(0, 0, 88, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Tail fin
            drawRayFin([[-82, -10], [-108, -22], [-104, 0], [-108, 22], [-82, 10]], cMid + 'cc', cDark, 6, -82, 0);
            // Inner body
            ctx.fillStyle = cDark;
            ctx.beginPath(); ctx.ellipse(6, 0, 76, 34, 0, 0, Math.PI * 2); ctx.fill();
            // Sand-camo ocelli spots
            for (let i = 0; i < 20; i++) {
                const sx = -48 + (i * 29) % 105, sy = -22 + (i * 17) % 44;
                ctx.fillStyle = i % 2 === 0 ? cBelly + '66' : '#0f172a88';
                ctx.beginPath(); ctx.arc(sx, sy, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
            }
            // Both eyes on the upper side (authentic flounder anatomy!)
            drawFishEye(62, -12, 4.5, '#fde047');
            drawFishEye(56, -1, 4.2, '#fde047');
        }
        else if (bt === 'deep') {
            // === REALISTIC DEEP-SEA ANGLER / GOLDEN GIANT CATFISH ===
            const isAngler = sp.id === 'chochin';
            drawRayFin([[-54, -14], [-96, -34], [-88, 0], [-96, 34], [-54, 14]], cMid + 'bb', cDark, 7, -54, 0);
            drawRayFin([[-12, -26], [-36, -50], [-48, -22]], cMid + 'aa', cDark, 5, -24, -26);
            const dg = ctx.createRadialGradient(20, -10, 10, 0, 0, 78);
            dg.addColorStop(0, cMid); dg.addColorStop(0.65, cDark); dg.addColorStop(1, '#09090b');
            ctx.fillStyle = dg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(8, 0, 72, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (isAngler) {
                // Glowing bioluminescent lantern lure!
                ctx.strokeStyle = cBelly; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.moveTo(46, -26); ctx.quadraticCurveTo(86, -58, 96, -16); ctx.stroke();
                const lg = ctx.createRadialGradient(96, -14, 2, 96, -14, 22);
                lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.4, '#fde047'); lg.addColorStop(1, 'rgba(253,224,71,0)');
                ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(96, -14, 22, 0, Math.PI * 2); ctx.fill();
                // Fang jaw
                ctx.fillStyle = '#fef9c3';
                for (let f = 0; f < 6; f++) {
                    const fx = 42 + f * 6.5;
                    ctx.beginPath(); ctx.moveTo(fx, 18); ctx.lineTo(fx + 2, 4); ctx.lineTo(fx + 5, 18); ctx.closePath(); ctx.fill();
                }
            } else {
                // Giant Golden Catfish barbels (whiskers!)
                ctx.strokeStyle = cBelly; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(72, 2); ctx.quadraticCurveTo(106, -12, 114, 18); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(68, 14); ctx.quadraticCurveTo(98, 22, 102, 42); ctx.stroke();
            }
            drawFishEye(52, -12, 5.2, cAcc);
        }
        else {
            // === REALISTIC BONY FISH: Fusiform / Bream / Tuna / Marlin / Coelacanth ===
            const isBream = bt === 'bream';
            const isTuna  = bt === 'tuna';
            const isMarlin = bt === 'marlin';
            const isCoela = bt === 'coelacanth';

            const bodyRx = isMarlin ? 92 : (isTuna ? 86 : (isBream ? 72 : 84));
            const bodyRy = isBream ? 42 : (isTuna ? 35 : (isCoela ? 34 : 26));

            // 1. Tail Fin (Forked crescent for tuna/marlin, broad fan for bream/coelacanth)
            if (isTuna || isMarlin) {
                drawRayFin([[-bodyRx + 6, -4], [-bodyRx - 30, -40], [-bodyRx - 12, 0], [-bodyRx - 30, 40], [-bodyRx + 6, 4]], cDark, cAcc, 7, -bodyRx + 6, 0);
            } else if (isCoela) {
                drawRayFin([[-bodyRx + 8, -16], [-bodyRx - 26, -28], [-bodyRx - 34, 0], [-bodyRx - 26, 28], [-bodyRx + 8, 16]], cMid + 'dd', cBelly, 9, -bodyRx + 8, 0);
            } else {
                drawRayFin([[-bodyRx + 6, -8], [-bodyRx - 26, -28], [-bodyRx - 14, 0], [-bodyRx - 26, 28], [-bodyRx + 6, 8]], cMid + 'cc', cDark, 8, -bodyRx + 6, 0);
            }

            // 2. Dorsal Fin (Sail fin for Marlin, spiky rays for Bream/Fusiform)
            if (isMarlin) {
                drawRayFin([[42, -bodyRy + 4], [18, -bodyRy - 42], [-28, -bodyRy - 20], [-56, -bodyRy + 6]], cMid + 'dd', '#38bdf8', 10, 10, -bodyRy + 4);
            } else {
                drawRayFin([[24, -bodyRy + 4], [6, -bodyRy - 22], [-34, -bodyRy - 14], [-48, -bodyRy + 8]], cMid + 'cc', cDark, 8, -10, -bodyRy + 4);
            }

            // 3. Anal & Pelvic Fins
            drawRayFin([[-18, bodyRy - 6], [-42, bodyRy + 16], [-56, bodyRy - 8]], cBelly + 'bb', cDark, 5, -34, bodyRy - 6);
            drawRayFin([[22, bodyRy - 4], [2, bodyRy + 18], [-8, bodyRy - 2]], cBelly + 'bb', cDark, 4, 14, bodyRy - 4);

            // 4. Main Countershaded Metallic Body
            ctx.save();
            ctx.beginPath();
            if (isMarlin) {
                ctx.moveTo(bodyRx + 38, -2); // Spear bill!
                ctx.lineTo(bodyRx - 4, -8);
                ctx.quadraticCurveTo(32, -bodyRy - 2, -bodyRx + 10, -6);
                ctx.lineTo(-bodyRx + 10, 6);
                ctx.quadraticCurveTo(22, bodyRy + 2, bodyRx - 12, 8);
                ctx.lineTo(bodyRx - 4, 2);
                ctx.closePath();
            } else {
                ctx.moveTo(bodyRx + 6, 2);
                ctx.bezierCurveTo(bodyRx - 8, -bodyRy * 1.15, -bodyRx * 0.45, -bodyRy * 1.10, -bodyRx + 6, -6);
                ctx.lineTo(-bodyRx + 6, 6);
                ctx.bezierCurveTo(-bodyRx * 0.45, bodyRy * 1.12, bodyRx - 10, bodyRy * 1.12, bodyRx + 6, 2);
                ctx.closePath();
            }

            const bg = ctx.createLinearGradient(0, -bodyRy, 0, bodyRy);
            if (sp.stripe === 'rainbow') {
                bg.addColorStop(0, '#6d28d9');
                bg.addColorStop(0.28, '#38bdf8');
                bg.addColorStop(0.55, '#4ade80');
                bg.addColorStop(0.76, '#f472b6');
                bg.addColorStop(1, '#fef9c3');
            } else {
                bg.addColorStop(0, cDark);
                bg.addColorStop(0.42, cMid);
                bg.addColorStop(0.72, cBelly);
                bg.addColorStop(1, '#f8fafc');
            }
            ctx.fillStyle = bg;
            ctx.fill();

            // Clip interior details: scales, stripes, lateral line, metallic sheen!
            ctx.save();
            ctx.clip();
            drawScaleTexture(bodyRx, bodyRy);

            if (sp.stripe === 'mackerel') {
                ctx.strokeStyle = '#0f172a99'; ctx.lineWidth = 2.6;
                for (let sx = -58; sx <= 44; sx += 11) {
                    ctx.beginPath(); ctx.moveTo(sx, -bodyRy); ctx.quadraticCurveTo(sx + 4, -bodyRy * 0.4, sx - 2, -2); ctx.stroke();
                }
            } else if (sp.stripe === 'bars') {
                ctx.fillStyle = 'rgba(15,23,42,0.22)';
                for (let sx = -46; sx <= 34; sx += 18) ctx.fillRect(sx, -bodyRy, 8, bodyRy * 1.35);
            } else if (sp.stripe === 'dots' || isCoela) {
                ctx.fillStyle = isCoela ? '#fef08a' : cAcc;
                for (let i = 0; i < 16; i++) {
                    ctx.beginPath(); ctx.arc(-44 + (i * 23) % 92, -bodyRy * 0.55 + (i * 11) % (bodyRy * 0.9), isCoela ? 2.8 : 1.7, 0, Math.PI * 2); ctx.fill();
                }
            }

            // Specular glossy highlight ribbon along upper flank
            const hl = ctx.createLinearGradient(0, -bodyRy * 0.7, 0, -bodyRy * 0.15);
            hl.addColorStop(0, 'rgba(255,255,255,0.42)');
            hl.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = hl;
            ctx.fillRect(-bodyRx, -bodyRy * 0.72, bodyRx * 2, bodyRy * 0.55);

            // Lateral line (側線)
            ctx.strokeStyle = 'rgba(255,255,255,0.52)'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(-bodyRx + 14, 0); ctx.quadraticCurveTo(0, -bodyRy * 0.28, bodyRx * 0.52, -4); ctx.stroke();
            ctx.restore();

            ctx.strokeStyle = cDark; ctx.lineWidth = 1.8; ctx.stroke();
            ctx.restore();

            // 5. Gill Cover (鰓蓋) & Pectoral Fin & Mouth Line
            const gx = bodyRx * 0.52;
            ctx.strokeStyle = cDark; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(gx + 6, 0, bodyRy * 0.58, Math.PI * 0.65, Math.PI * 1.32); ctx.stroke();
            drawRayFin([[gx - 4, 6], [gx - 28, 22], [gx - 24, 6]], cBelly + 'cc', cDark, 5, gx - 4, 8);
            // Jaw crease
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(bodyRx + 4, 3); ctx.lineTo(bodyRx - 14, 8); ctx.stroke();

            // 6. Realistic Glossy Eye
            drawFishEye(bodyRx * 0.72, -bodyRy * 0.24, isBream ? 6.2 : 5.2, cAcc);
        }

        ctx.restore();
    }

    // Back-Alley Joke / Main-Game Guest Catch Visuals!
    function drawJokeItemVisual(ctx, sp, r, t) {
        const k = sp.jokeKind;
        ctx.save();
        if (k === 'kouramaru') {
            // Authentic Main-Game Kouramaru!
            const kb = bakeCharSprite('kouramaru', { pose: 'idle' });
            if (kb && kb.cv) {
                const targetH = r * 2.15;
                const sc = targetH / kb.h;
                ctx.drawImage(kb.cv, -kb.w * sc * 0.5, -targetH * 0.5, kb.w * sc, targetH);
            } else {
                // Crisp fallback turtle warrior
                ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.ellipse(-10, 0, r * 0.58, r * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#84cc16'; ctx.beginPath(); ctx.arc(r * 0.3, -r * 0.38, r * 0.36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else if (k === 'aiki_pants') {
            // AIKI's iconic white strawberry boxer shorts with red waistband + dripping water!
            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-r * 0.82, -r * 0.55); ctx.lineTo(r * 0.82, -r * 0.55);
            ctx.lineTo(r * 0.92, r * 0.62); ctx.lineTo(r * 0.14, r * 0.62);
            ctx.lineTo(0, r * 0.16); ctx.lineTo(-r * 0.14, r * 0.62);
            ctx.lineTo(-r * 0.92, r * 0.62); ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Red elastic waistband
            ctx.fillStyle = '#e11d48'; ctx.fillRect(-r * 0.82, -r * 0.55, r * 1.64, r * 0.24);
            ctx.strokeRect(-r * 0.82, -r * 0.55, r * 1.64, r * 0.24);
            // Cute strawberry patterns!
            [[-0.48, -0.05], [0.46, -0.02], [-0.52, 0.34], [0.48, 0.36], [0, -0.10]].forEach(([sx, sy]) => {
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(sx * r, sy * r, r * 0.11, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#22c55e'; ctx.fillRect(sx * r - r * 0.06, sy * r - r * 0.16, r * 0.12, r * 0.07);
            });
            // Water droplets dripping
            ctx.fillStyle = '#38bdf8';
            [-0.6, 0.55].forEach((dx, i) => {
                const dy = ((t * 1.8 + i * 0.5) % 1) * r * 0.35;
                ctx.beginPath(); ctx.arc(dx * r, r * 0.68 + dy, 3.5, 0, Math.PI * 2); ctx.fill();
            });
        } else if (k === 'ryuji_jeans') {
            // Ryuji's distressed indigo jeans with leather belt!
            const jg = ctx.createLinearGradient(0, -r, 0, r);
            jg.addColorStop(0, '#1e3a8a'); jg.addColorStop(0.6, '#2563eb'); jg.addColorStop(1, '#172554');
            ctx.fillStyle = jg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-r * 0.62, -r * 0.85); ctx.lineTo(r * 0.62, -r * 0.85);
            ctx.lineTo(r * 0.72, r * 0.90); ctx.lineTo(r * 0.16, r * 0.90);
            ctx.lineTo(0, -r * 0.05); ctx.lineTo(-r * 0.16, r * 0.90);
            ctx.lineTo(-r * 0.72, r * 0.90); ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Brown leather belt & gold buckle
            ctx.fillStyle = '#78350f'; ctx.fillRect(-r * 0.62, -r * 0.82, r * 1.24, r * 0.20);
            ctx.fillStyle = '#facc15'; ctx.fillRect(-r * 0.16, -r * 0.84, r * 0.32, r * 0.24);
            // Distressed knee rips
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(-r * 0.50, r * 0.16, r * 0.26, r * 0.10);
            ctx.fillRect(r * 0.22, r * 0.26, r * 0.28, r * 0.10);
        } else if (k === 'locker404') {
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(-r * 0.58, -r * 0.92, r * 1.16, r * 1.84, 6); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#020617';
            for (let s = 0; s < 3; s++) ctx.fillRect(-r * 0.36, -r * 0.65 + s * r * 0.18, r * 0.72, r * 0.09);
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(-r * 0.14, -r * 0.42, 4.5, 0, Math.PI * 2); ctx.arc(r * 0.14, -r * 0.42, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e2e8f0'; ctx.font = '900 18px monospace'; ctx.textAlign = 'center';
            ctx.fillText('404', 0, r * 0.45);
        } else if (k === 'gold_anchor') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(0, -r * 0.72); ctx.lineTo(0, r * 0.72); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.48, -r * 0.40); ctx.lineTo(r * 0.48, -r * 0.40); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.66, 0.25, Math.PI - 0.25); ctx.stroke();
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, -r * 0.80, r * 0.16, 0, Math.PI * 2); ctx.stroke();
        } else {
            // Soda cans
            [[-r * 0.34, -0.15, '#dc2626', 'HOT'], [r * 0.32, 0.18, '#0284c7', 'COLD']].forEach(([ox, rot, col, txt]) => {
                ctx.save(); ctx.translate(ox, 0); ctx.rotate(rot);
                ctx.fillStyle = col; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-r * 0.32, -r * 0.56, r * 0.64, r * 1.12, 8); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 11px monospace'; ctx.textAlign = 'center';
                ctx.fillText(txt, 0, 4);
                ctx.restore();
            });
        }
        ctx.restore();
    }

    // =========================================================================
    // 4. MAIN SCENE RENDERER (Explore/Cast/Bite & Dynamic Submerged-Line Fight!)
    // =========================================================================
    function renderScene(ctx, W, H, st, t) {
        const spot = st.spot;
        const timeInfo = window.KF_DATA.getTimePhase(st.timeSec);
        const col = getCycleColors(timeInfo, spot.theme);
        const isFight = (st.phase === 'fight' || st.phase === 'cutin');

        const horizonY = isFight ? H * 0.31 : H * 0.27;
        const shoreY   = isFight ? H * 0.78 : H * 0.82;
        st.seaAspect = W / Math.max(80, shoreY - horizonY);

        ctx.save();
        if (st.shake > 0) {
            ctx.translate((Math.random() - 0.5) * st.shake * 14, (Math.random() - 0.5) * st.shake * 14);
        }

        // 1. Dynamic Sky Gradient (Morning / Day / Evening / Midnight)
        const sk = ctx.createLinearGradient(0, 0, 0, horizonY);
        sk.addColorStop(0, col.skyTop);
        sk.addColorStop(0.58, col.skyMid);
        sk.addColorStop(1, col.skyHor);
        ctx.fillStyle = sk;
        ctx.fillRect(0, 0, W, horizonY + 2);

        // Stars at Midnight / Dusk
        if (col.nightAmt > 0.12) {
            ctx.fillStyle = `rgba(241,245,249,${(col.nightAmt * 0.85).toFixed(2)})`;
            for (let i = 0; i < 42; i++) {
                const sx = ((i * 197 + 31) % 1000) / 1000 * W;
                const sy = ((i * 131 + 17) % 1000) / 1000 * (horizonY * 0.82);
                const tw = (Math.sin(t * 2.5 + i) > 0.3) ? 2.2 : 1.3;
                ctx.fillRect(sx, sy, tw, tw);
            }
        }

        // Sun / Setting Sun / Full Moon gliding across sky with time!
        const celestialX = W * (0.14 + timeInfo.norm * 0.72);
        const celestialY = horizonY * (0.28 + Math.abs(Math.sin(timeInfo.norm * Math.PI * 2)) * 0.34);
        if (timeInfo.idx === 3) {
            // Crescent/Full Moon + Moonlight glow
            const mg = ctx.createRadialGradient(celestialX, celestialY, 4, celestialX, celestialY, 52);
            mg.addColorStop(0, 'rgba(254,249,195,0.95)');
            mg.addColorStop(0.4, 'rgba(186,230,253,0.32)');
            mg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(celestialX, celestialY, 52, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(celestialX, celestialY, 18, 0, Math.PI * 2); ctx.fill();
        } else {
            const sunCol = timeInfo.idx === 2 ? '#fb923c' : (timeInfo.idx === 0 ? '#fde68a' : '#fffbeb');
            const sg = ctx.createRadialGradient(celestialX, celestialY, 4, celestialX, celestialY, 58);
            sg.addColorStop(0, '#ffffff');
            sg.addColorStop(0.35, sunCol);
            sg.addColorStop(1, 'rgba(251,146,60,0)');
            ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(celestialX, celestialY, 58, 0, Math.PI * 2); ctx.fill();
        }

        // Distant Spot Landmarks on Horizon
        drawHorizonLandmarks(ctx, W, horizonY, spot.theme, col.nightAmt, t);

        // 2. Sea Water Body (Perspective Gradient + Sun/Moon Shimmer + Wave Lines)
        const seaG = ctx.createLinearGradient(0, horizonY, 0, shoreY + 12);
        seaG.addColorStop(0, col.seaTop);
        seaG.addColorStop(1, col.seaBot);
        ctx.fillStyle = seaG;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // Shimmer path on water beneath sun/moon
        ctx.fillStyle = timeInfo.idx === 3 ? 'rgba(186,230,253,0.14)' : 'rgba(254,240,138,0.16)';
        for (let wy = horizonY + 8; wy < shoreY - 12; wy += 16) {
            const wSpread = 16 + ((wy - horizonY) / (shoreY - horizonY)) * 62;
            const shift = Math.sin(t * 2.4 + wy * 0.12) * 8;
            ctx.fillRect(celestialX - wSpread * 0.5 + shift, wy, wSpread, 3);
        }

        // Subtle animated ocean ripples
        ctx.strokeStyle = 'rgba(255,255,255,0.13)';
        ctx.lineWidth = 1.4;
        for (let r = 0; r < 9; r++) {
            const ry = horizonY + 14 + (r / 9) * (shoreY - horizonY - 22);
            const rx = ((r * 173 + t * (16 + r * 3)) % (W + 140)) - 70;
            ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + 28, ry - 3, rx + 56, ry); ctx.stroke();
        }

        // Nighttime deep-sea bioluminescent plankton sparkles in Trench
        if (spot.theme === 'trench' || col.nightAmt > 0.5) {
            ctx.fillStyle = 'rgba(56,189,248,0.28)';
            for (let p = 0; p < 14; p++) {
                const px = ((p * 97 + Math.sin(t + p) * 24) % W + W) % W;
                const py = horizonY + 30 + ((p * 53) % Math.max(40, shoreY - horizonY - 40));
                ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
            }
        }

        // 3. Underwater Fish Shadows (Visible in Explore / Cast / Wait phases!)
        if (!isFight) {
            drawFishShadows(ctx, W, horizonY, shoreY, st, t);
        }

        // 4. Cast Aim Line, Moving Distance Reticle, Bobber & Ripples (Explore / Aim / Cast / Wait / Bite)
        if (!isFight) {
            drawShoreAndKanibbean(ctx, W, H, shoreY, st, t, false);
            drawCastAndBobber(ctx, W, horizonY, shoreY, st, t);
        } else {
            // 5. FIGHT MODE: Submerged Line & Bobber darting left/right through the sea!
            drawFightWaterAndSubmergedLine(ctx, W, H, horizonY, shoreY, st, t);
            drawShoreAndKanibbean(ctx, W, H, shoreY, st, t, true);
            drawFightHudOnCanvas(ctx, W, H, st, t);
        }

        // 6. Floating Splashes / Particles / Popups
        for (const p of st.particles) {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (const tx of st.floatTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, tx.life / 0.55));
            ctx.font = `900 ${tx.size || 17}px "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(2,6,23,0.92)'; ctx.lineWidth = 4;
            ctx.strokeText(tx.text, tx.x * W, tx.y * H);
            ctx.fillStyle = tx.color || '#fef08a';
            ctx.fillText(tx.text, tx.x * W, tx.y * H);
            ctx.restore();
        }

        // 7. Boss / Rare / Phantom Fish Introduction Cut-In!
        if (st.phase === 'cutin' && st.cutin) {
            drawFishCutIn(ctx, W, H, st.cutin, t);
        }

        // 8. Subtle Active Touch Stick Indicator (ONLY faintly visible while dragging on left side!)
        if (st.stick && st.stick.active) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(st.stick.ox, st.stick.oy, 36, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(56,189,248,0.45)';
            ctx.beginPath(); ctx.arc(st.stick.cx, st.stick.cy, 15, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    function drawHorizonLandmarks(ctx, W, hy, theme, nightAmt, t) {
        ctx.save();
        if (theme === 'canal') {
            // Back-alley silhouetted buildings & glowing windows at night!
            ctx.fillStyle = nightAmt > 0.4 ? '#0f172a' : '#1e293b';
            const bldgs = [[0, 48, 70], [66, 34, 58], [122, 56, 84], [202, 42, 66], [W - 180, 52, 76], [W - 102, 38, 102]];
            bldgs.forEach(([bx, bh, bw], idx) => {
                ctx.fillRect(bx, hy - bh, bw, bh + 2);
                if (nightAmt > 0.25) {
                    ctx.fillStyle = idx % 2 === 0 ? 'rgba(253,224,71,0.65)' : 'rgba(244,114,182,0.55)';
                    for (let wy = hy - bh + 8; wy < hy - 8; wy += 12) {
                        for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) ctx.fillRect(wx, wy, 6, 6);
                    }
                    ctx.fillStyle = nightAmt > 0.4 ? '#0f172a' : '#1e293b';
                }
            });
        } else if (theme === 'pier') {
            // Industrial harbor cranes & lighthouse beam!
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(W * 0.78, hy - 54, 18, 54);
            // Lighthouse rotating beam at night
            if (nightAmt > 0.25) {
                const sw = Math.sin(t * 1.4) * 0.35;
                ctx.save(); ctx.translate(W * 0.78 + 9, hy - 48); ctx.rotate(sw);
                const bg = ctx.createLinearGradient(0, 0, -220, 0);
                bg.addColorStop(0, `rgba(254,240,138,${(nightAmt * 0.55).toFixed(2)})`);
                bg.addColorStop(1, 'rgba(254,240,138,0)');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-220, -26); ctx.lineTo(-220, 26); ctx.closePath(); ctx.fill();
                ctx.restore();
            }
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(W * 0.14, hy); ctx.lineTo(W * 0.16, hy - 52); ctx.lineTo(W * 0.28, hy - 44); ctx.stroke();
        } else if (theme === 'reef') {
            // Distant tropical island silhouette
            ctx.fillStyle = '#0f2922';
            ctx.beginPath(); ctx.moveTo(W * 0.08, hy + 2); ctx.quadraticCurveTo(W * 0.22, hy - 34, W * 0.36, hy + 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(W * 0.68, hy + 2); ctx.quadraticCurveTo(W * 0.80, hy - 26, W * 0.92, hy + 2); ctx.fill();
        } else {
            // Jagged volcanic abyss spires
            ctx.fillStyle = '#09091a';
            ctx.beginPath();
            ctx.moveTo(0, hy + 2); ctx.lineTo(W * 0.12, hy - 46); ctx.lineTo(W * 0.22, hy + 2);
            ctx.moveTo(W * 0.74, hy + 2); ctx.lineTo(W * 0.86, hy - 54); ctx.lineTo(W * 0.98, hy + 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawFishShadows(ctx, W, hy, sy, st, t) {
        const seaH = sy - hy;
        for (const sh of st.shadows) {
            if (sh.scared > 0 && sh.alpha <= 0.02) continue;
            const px = sh.x * W;
            const py = hy + sh.y * seaH;
            const persp = 0.58 + sh.y * 0.55;
            const len = (14 + sh.sizeClass * 11) * persp;
            const wid = (5.5 + sh.sizeClass * 3.8) * persp;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(sh.ang);
            ctx.globalAlpha = (sh.alpha !== undefined ? sh.alpha : 0.72) * (sh.sizeClass >= 4 ? 0.92 : 0.72);

            // Aura glow for Big / Boss / Phantom shadows!
            if (sh.aura) {
                const ag = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 1.15);
                ag.addColorStop(0, sh.aura === 'gold' ? 'rgba(253,224,71,0.58)' : 'rgba(244,63,94,0.55)');
                ag.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.ellipse(0, 0, len * 1.15, wid * 1.7, 0, 0, Math.PI * 2); ctx.fill();
            }

            // Realistic swaying fish silhouette (body + tail wag)
            const wag = Math.sin(t * (sh.state === 'approach' ? 9 : 4.5) + sh.seed) * wid * 0.55;
            ctx.fillStyle = sh.aura === 'gold' ? '#1e1b08' : '#040a18';
            ctx.beginPath();
            ctx.moveTo(len * 0.58, 0);
            ctx.quadraticCurveTo(len * 0.15, -wid, -len * 0.45, -wid * 0.35);
            ctx.lineTo(-len * 0.78, -wid * 0.85 + wag);
            ctx.lineTo(-len * 0.62, wag * 0.5);
            ctx.lineTo(-len * 0.78, wid * 0.85 + wag);
            ctx.lineTo(-len * 0.45, wid * 0.35);
            ctx.quadraticCurveTo(len * 0.15, wid, len * 0.58, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    }

    function drawShoreAndKanibbean(ctx, W, H, shoreY, st, t, isFight) {
        const pier = st.spot.pierStyle;
        // Foreground pier / pirate ship deck
        if (pier === 'concrete') {
            const g = ctx.createLinearGradient(0, shoreY, 0, H);
            g.addColorStop(0, '#475569'); g.addColorStop(1, '#1e293b');
            ctx.fillStyle = g; ctx.fillRect(0, shoreY, W, H - shoreY);
            ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, shoreY, W, 6);
        } else {
            const g = ctx.createLinearGradient(0, shoreY, 0, H);
            g.addColorStop(0, pier === 'pirate_deck' ? '#78350f' : '#573620');
            g.addColorStop(1, '#291509');
            ctx.fillStyle = g; ctx.fillRect(0, shoreY, W, H - shoreY);
            ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
            for (let x = 0; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, shoreY); ctx.lineTo(x, H); ctx.stroke(); }
            ctx.fillStyle = pier === 'pirate_deck' ? '#b45309' : '#78350f';
            ctx.fillRect(0, shoreY, W, 7);
        }

        // Kanibbean Position
        const kx = (isFight ? 0.50 : st.playerX) * W;
        const ky = shoreY + (isFight ? 24 : 18);
        const targetH = Math.min(H * (isFight ? 0.34 : 0.27), isFight ? 132 : 108);
        const boiled = st.boilTimer > 0;

        // Boiling red steam aura when Awakened!
        if (boiled) {
            const bg = ctx.createRadialGradient(kx, ky - targetH * 0.45, 6, kx, ky - targetH * 0.45, targetH * 0.82);
            bg.addColorStop(0, 'rgba(255,80,30,0.58)');
            bg.addColorStop(0.6, 'rgba(250,204,21,0.28)');
            bg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(kx, ky - targetH * 0.45, targetH * 0.82, 0, Math.PI * 2); ctx.fill();
        }

        // Fishing Rod (bends dynamically toward submerged fight line & counter-stick direction!)
        const rodBaseX = kx + (st.playerFacing > 0 ? 18 : -18);
        const rodBaseY = ky - targetH * 0.52;
        let tipX, tipY;
        if (isFight && st.fight) {
            const f = st.fight;
            const lean = (st.stickDx || 0) * 46; // Rod leans where player pulls stick!
            const bend = 0.22 + f.tension * 0.85;
            tipX = rodBaseX + lean + f.fishPullX * (38 * bend);
            tipY = rodBaseY - targetH * (0.95 - bend * 0.42);
            const ctrlX = (rodBaseX + tipX) * 0.5 + lean * 0.55;
            const ctrlY = Math.min(rodBaseY, tipY) - 24;

            ctx.save();
            ctx.strokeStyle = f.tension > 0.78 ? '#ef4444' : (boiled ? '#fde047' : '#d97706');
            ctx.lineWidth = 4.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(rodBaseX, rodBaseY); ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
            ctx.restore();
            st._rodTipX = tipX; st._rodTipY = tipY;
        } else {
            const aimRad = (st.aimAngle - 90) * (Math.PI / 180);
            const rodLen = targetH * 0.86;
            tipX = rodBaseX + Math.sin(aimRad) * rodLen * 0.65;
            tipY = rodBaseY - Math.cos(aimRad) * rodLen * 0.85;
            ctx.strokeStyle = '#d97706'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(rodBaseX, rodBaseY); ctx.lineTo(tipX, tipY); ctx.stroke();
            st._rodTipX = tipX; st._rodTipY = tipY;
        }

        // Authentic Main-Game Kanibbean Sprite!
        const sp = bakeCharSprite('kanibbean', { boiled, pose: isFight ? 'attack' : 'idle' });
        ctx.save();
        ctx.translate(kx, ky);
        if (st.playerFacing < 0 && !isFight) ctx.scale(-1, 1);
        if (isFight && st.stickDx) ctx.rotate(st.stickDx * 0.14); // Leaning back with the rod!
        if (sp && sp.cv) {
            const sc = targetH / sp.h;
            ctx.drawImage(sp.cv, -sp.w * sc * 0.5, -targetH, sp.w * sc, targetH);
        } else {
            drawKanibbeanFallback(ctx, targetH, boiled);
        }
        ctx.restore();
    }

    function drawCastAndBobber(ctx, W, hy, sy, st, t) {
        const seaH = sy - hy;
        const tipX = st._rodTipX || (st.playerX * W + 16);
        const tipY = st._rodTipY || (sy - 60);

        if (st.phase === 'explore' || st.phase === 'power') {
            // Aim direction dashed guide line + Moving power gauge landing marker!
            const aimNorm = st.aimAngle / 50; // -1..+1
            const farX = Math.max(0.06, Math.min(0.94, st.playerX + aimNorm * 0.36)) * W;
            const farY = hy + seaH * 0.10;

            ctx.save();
            ctx.strokeStyle = 'rgba(253,224,71,0.42)';
            ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.moveTo(st.playerX * W, sy - 6); ctx.lineTo(farX, farY); ctx.stroke();
            ctx.setLineDash([]);

            if (st.phase === 'power') {
                // Target landing ring gliding along aim line (EXACT same coordinates as cast landing!)
                const pDist = st.castPower;
                const txN = Math.max(0.08, Math.min(0.92, st.playerX + aimNorm * 0.36 * pDist));
                const tyN = Math.max(0.10, Math.min(0.92, 0.94 - pDist * 0.84));
                const lx = txN * W;
                const ly = hy + tyN * seaH;
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.ellipse(lx, ly, 18, 8, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(253,224,71,0.28)'; ctx.fill();

                // Vertical moving cast power bar beside Kanibbean!
                const bx = Math.min(W - 28, Math.max(18, st.playerX * W + 56));
                const by = sy - 118, bh = 96, bw = 14;
                ctx.fillStyle = 'rgba(6,10,24,0.82)'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill(); ctx.stroke();
                const fillH = bh * pDist;
                const pg = ctx.createLinearGradient(0, by + bh, 0, by);
                pg.addColorStop(0, '#38bdf8'); pg.addColorStop(0.55, '#4ade80'); pg.addColorStop(1, '#f43f5e');
                ctx.fillStyle = pg;
                ctx.beginPath(); ctx.roundRect(bx + 2, by + bh - fillH + 2, bw - 4, Math.max(2, fillH - 4), 4); ctx.fill();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 10px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`${(pDist * st.spot.castMaxM).toFixed(1)}m`, bx + bw * 0.5, by - 6);
            }
            ctx.restore();
        }
        else if (st.phase === 'casting' || st.phase === 'wait' || st.phase === 'bite') {
            const bx = st.bobberX * W;
            const by = hy + st.bobberY * seaH - (st.bobberArcZ || 0);

            // Fishing line from rod tip to bobber
            ctx.save();
            ctx.strokeStyle = 'rgba(241,245,249,0.78)'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.quadraticCurveTo((tipX + bx) * 0.5, Math.max(tipY, by) - 18, bx, by);
            ctx.stroke();

            if (st.phase === 'wait' || st.phase === 'bite') {
                // Ripples around bobber
                const ripR = (t * 28) % 28;
                ctx.strokeStyle = st.phase === 'bite' ? 'rgba(253,224,71,0.85)' : 'rgba(224,242,254,0.45)';
                ctx.lineWidth = st.phase === 'bite' ? 2.4 : 1.3;
                ctx.beginPath(); ctx.ellipse(bx, hy + st.bobberY * seaH, 8 + ripR, 3 + ripR * 0.35, 0, 0, Math.PI * 2); ctx.stroke();

                if (st.phase === 'bite') {
                    // Bobber plunged underwater! Show splash ring & big timing alert!
                    ctx.fillStyle = 'rgba(255,255,255,0.85)';
                    ctx.beginPath(); ctx.ellipse(bx, hy + st.bobberY * seaH, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.font = '900 20px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 5;
                    ctx.strokeText('⚡ ズボッ!! 今だアワセろ!!', bx, hy + st.bobberY * seaH - 22);
                    ctx.fillStyle = '#fef08a';
                    ctx.fillText('⚡ ズボッ!! 今だアワセろ!!', bx, hy + st.bobberY * seaH - 22);
                } else {
                    // Floating classic red-white bobber (dips on nibbles!)
                    const dip = st.nibbleDip || 0;
                    const bobY = by + Math.sin(t * 4) * 1.8 + dip * 8;
                    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(bx, bobY - 3, 5.5, Math.PI, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, bobY - 3, 5.5, 0, Math.PI); ctx.fill();
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(bx, bobY - 3, 5.5, 0, Math.PI * 2); ctx.stroke();
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, bobY - 8); ctx.lineTo(bx, bobY - 14); ctx.stroke();
                }
            } else {
                // In-flight bobber
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }
    }

    // =========================================================================
    // 5. SUBMERGED-LINE FIGHT RENDERING (Line & Bobber underwater darting L/R!)
    // =========================================================================
    function drawFightWaterAndSubmergedLine(ctx, W, H, hy, sy, st, t) {
        const f = st.fight;
        if (!f) return;
        const seaH = sy - hy;

        // Entry point where taut line slices into the sea surface (darts dynamically left/right!)
        const distNorm = Math.max(0.05, Math.min(0.95, f.distM / f.maxLineM));
        const entryX = W * (0.50 + f.linePosX * 0.40);
        const entryY = sy - 16 - distNorm * (seaH * 0.72);

        // Submerged fish position deeper below water surface!
        const fishX = entryX + f.fishPullX * 36;
        const fishY = Math.min(sy - 8, entryY + 26 + Math.sin(t * 9) * 5);

        ctx.save();

        // Underwater foaming trail behind darting fish!
        ctx.strokeStyle = 'rgba(224,242,254,0.34)';
        ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(entryX, entryY);
        ctx.lineTo(entryX - f.fishPullX * 52, entryY + 6);
        ctx.stroke();

        // Underwater submerged thrashing fish shadow!
        ctx.save();
        ctx.translate(fishX, fishY);
        ctx.rotate(Math.atan2(f.fishPullY * 0.3, f.fishPullX));
        const fLen = 22 + f.species.shadow * 10;
        const fWid = 9 + f.species.shadow * 4;
        ctx.fillStyle = f.enraged ? 'rgba(185,28,28,0.68)' : 'rgba(2,8,24,0.65)';
        ctx.beginPath();
        ctx.ellipse(0, 0, fLen * 0.65, fWid * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Submerged bobber pulled underwater along the line!
        const subBobX = lerp(entryX, fishX, 0.42);
        const subBobY = lerp(entryY, fishY, 0.42);
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(subBobX, subBobY, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(subBobX, subBobY + 2, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;

        // Water-entry white splash spray & concentric rings where taut line cuts the water!
        const spR = 14 + Math.sin(t * 20) * 4 + (f.enraged ? 8 : 0);
        ctx.strokeStyle = f.enraged ? 'rgba(251,113,133,0.92)' : 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(entryX, entryY, spR, spR * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        for (let s = -2; s <= 2; s++) {
            const sx = entryX + s * 6 + Math.sin(t * 26 + s) * 3;
            const sy2 = entryY - Math.abs(Math.sin(t * 22 + s * 2)) * (12 + f.tension * 14);
            ctx.beginPath(); ctx.arc(sx, sy2, 2.6, 0, Math.PI * 2); ctx.fill();
        }

        // Taut Fishing Line from Rod Tip -> Water Surface -> Submerged Bobber -> Fish!
        const tipX = st._rodTipX || W * 0.5;
        const tipY = st._rodTipY || sy - 80;
        const lineCol = st.boilTimer > 0
            ? '#fde047'
            : (f.tension >= 0.78 ? '#ef4444' : (f.tension <= 0.16 ? '#38bdf8' : '#f8fafc'));
        const vib = f.tension >= 0.75 ? Math.sin(t * 55) * 2.5 : 0;

        ctx.strokeStyle = lineCol;
        ctx.lineWidth = f.tension >= 0.78 ? 3.2 : 2.0;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.quadraticCurveTo((tipX + entryX) * 0.5 + vib, (tipY + entryY) * 0.5 + (f.tension < 0.2 ? 22 : 0), entryX, entryY);
        ctx.stroke();

        // Underwater portion of the line (fainter cyan-tinted)
        ctx.strokeStyle = 'rgba(224,242,254,0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(entryX, entryY); ctx.lineTo(fishX, fishY); ctx.stroke();

        ctx.restore();
    }

    function drawFightHudOnCanvas(ctx, W, H, st, t) {
        const f = st.fight;
        if (!f || st.phase !== 'fight') return;

        ctx.save();
        // 1. Top Compact Fight Panel: Tension Bar + Distance (m) + Fish Stamina + Line HP
        const panelW = Math.min(W - 24, 420);
        const px = (W - panelW) * 0.5;
        const py = 8;

        ctx.fillStyle = 'rgba(6, 10, 24, 0.80)';
        ctx.strokeStyle = f.tension >= 0.78 ? '#ef4444' : (st.boilTimer > 0 ? '#fde047' : 'rgba(56,189,248,0.62)');
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(px, py, panelW, 68, 12); ctx.fill(); ctx.stroke();

        // Header Row: Remaining Distance (m) + Fish State + Boil Status
        ctx.font = '900 12px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`🧵 残り ${f.distM.toFixed(1)}m / 最大${f.maxLineM}m`, px + 10, py + 17);

        ctx.textAlign = 'right';
        if (st.boilTimer > 0) {
            ctx.fillStyle = '#fde047';
            ctx.fillText(`🔥 沸騰覚醒!! (${st.boilTimer.toFixed(1)}s)`, px + panelW - 10, py + 17);
        } else if (f.enraged) {
            ctx.fillStyle = '#fb7185';
            ctx.fillText('💢 激しく暴れている!! (赤注意)', px + panelW - 10, py + 17);
        } else if (f.stamina <= f.maxStamina * 0.12) {
            ctx.fillStyle = '#4ade80';
            ctx.fillText('💦 魚がバテた!! 一気に巻き上げろ!!', px + panelW - 10, py + 17);
        } else {
            ctx.fillStyle = '#86efac';
            ctx.fillText('⚡ 引き寄せチャンス!! 巻け!', px + panelW - 10, py + 17);
        }

        // Tension Gauge (Blue Slack | Green Sweet | Yellow High | Red DANGER!)
        const tx = px + 10, ty = py + 24, tw = panelW - 20, th = 14;
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, 6); ctx.fill();
        // Zone colored background segments
        ctx.fillStyle = 'rgba(56,189,248,0.35)';  ctx.fillRect(tx + 2, ty + 2, tw * 0.16, th - 4);
        ctx.fillStyle = 'rgba(74,222,128,0.35)';  ctx.fillRect(tx + tw * 0.16, ty + 2, tw * 0.56, th - 4);
        ctx.fillStyle = 'rgba(250,204,21,0.38)';  ctx.fillRect(tx + tw * 0.72, ty + 2, tw * 0.10, th - 4);
        ctx.fillStyle = 'rgba(239,68,68,0.58)';   ctx.fillRect(tx + tw * 0.82, ty + 2, tw * 0.18 - 2, th - 4);

        // Current tension fill + needle
        const tenCol = st.boilTimer > 0 ? '#fde047' : (f.tension >= 0.80 ? '#ef4444' : (f.tension <= 0.16 ? '#38bdf8' : '#4ade80'));
        ctx.fillStyle = tenCol;
        ctx.beginPath(); ctx.roundRect(tx + 2, ty + 2, Math.max(4, (tw - 4) * f.tension), th - 4, 4); ctx.fill();
        const nx = tx + 2 + (tw - 4) * f.tension;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(nx - 2, ty - 2, 4, th + 4);

        // Bottom Row: Fish Stamina & Line Integrity / Slack Escape Warning
        const sy2 = py + 45, halfW = (tw - 10) * 0.5;
        // Fish Stamina
        ctx.fillStyle = '#1e293b'; ctx.fillRect(tx, sy2 + 8, halfW, 7);
        ctx.fillStyle = '#f97316'; ctx.fillRect(tx, sy2 + 8, halfW * Math.max(0, f.stamina / f.maxStamina), 7);
        ctx.font = '900 9.5px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fed7aa';
        ctx.fillText(`🐟 魚スタミナ ${Math.ceil((f.stamina / f.maxStamina) * 100)}%`, tx, sy2 + 6);

        // Line Integrity OR Slack Escape Meter
        const rx2 = tx + halfW + 10;
        if (f.slackRisk > 0.18) {
            ctx.fillStyle = '#1e293b'; ctx.fillRect(rx2, sy2 + 8, halfW, 7);
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(rx2, sy2 + 8, halfW * Math.min(1, f.slackRisk), 7);
            ctx.fillStyle = '#7dd3fc'; ctx.fillText(`⚠️ 糸緩み! 逃げそう ${Math.round(f.slackRisk * 100)}%`, rx2, sy2 + 6);
        } else {
            const lPct = Math.max(0, f.lineDur / f.maxLineDur);
            ctx.fillStyle = '#1e293b'; ctx.fillRect(rx2, sy2 + 8, halfW, 7);
            ctx.fillStyle = lPct < 0.35 ? '#ef4444' : '#4ade80'; ctx.fillRect(rx2, sy2 + 8, halfW * lPct, 7);
            ctx.fillStyle = lPct < 0.35 ? '#fca5a5' : '#bbf7d0';
            ctx.fillText(`🧵 ライン耐久 ${Math.ceil(lPct * 100)}%`, rx2, sy2 + 6);
        }

        // 2. Intuitive Counter-Stick Direction Prompt (NEVER overlaps top panel or bottom buttons!)
        const wantDir = f.fishPullX >= 0 ? -1 : 1; // Fish pulls RIGHT -> lean stick LEFT!
        const counterGood = f.counterGood;
        const promptY = py + 92;
        const pCol = counterGood ? '#4ade80' : '#fde047';
        const pTxt = counterGood
            ? (wantDir < 0 ? '◀ ✓ 逆いなし成功!! そのまま耐えろ!' : '✓ 逆いなし成功!! そのまま耐えろ! ▶')
            : (wantDir < 0 ? '◀◀ スティックを【左】へ逆に倒せ!!' : 'スティックを【右】へ逆に倒せ!! ▶▶');

        ctx.fillStyle = counterGood ? 'rgba(6, 78, 59, 0.80)' : 'rgba(127, 29, 29, 0.82)';
        ctx.strokeStyle = pCol; ctx.lineWidth = 1.8;
        const bw = Math.min(W - 36, 266);
        ctx.beginPath(); ctx.roundRect((W - bw) * 0.5, promptY - 13, bw, 24, 999); ctx.fill(); ctx.stroke();
        ctx.fillStyle = pCol; ctx.font = '900 11.5px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(pTxt, W * 0.5, promptY + 3);

        ctx.restore();
    }

    function drawFishCutIn(ctx, W, H, ci, t) {
        const sp = ci.species;
        const prog = 1 - (ci.timer / ci.maxTimer);
        const slide = Math.min(1, prog * 5.2);
        const bandH = Math.min(120, H * 0.36);
        const by = (H - bandH) * 0.45;

        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 18, 0.72)';
        ctx.fillRect(0, 0, W, H);

        // Diagonal crimson/gold dramatic anime cut-in banner!
        const bg = ctx.createLinearGradient(0, by, W, by + bandH);
        if (sp.tier === 'phantom') {
            bg.addColorStop(0, '#3b0764'); bg.addColorStop(0.5, '#7e22ce'); bg.addColorStop(1, '#1e1b4b');
        } else if (sp.tier === 'joke') {
            bg.addColorStop(0, '#78350f'); bg.addColorStop(0.5, '#d97706'); bg.addColorStop(1, '#451a03');
        } else {
            bg.addColorStop(0, '#450a0a'); bg.addColorStop(0.5, '#b91c1c'); bg.addColorStop(1, '#18050a');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, by, W * slide, bandH);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(0, by, W * slide, 4);
        ctx.fillRect(0, by + bandH - 4, W * slide, 4);

        // Speed lines
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
            const ly = by + 10 + (i / 10) * (bandH - 20);
            const lx = ((t * 480 + i * 110) % (W + 180)) - 90;
            ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 90, ly); ctx.stroke();
        }

        // Silhouetted giant shadow preview on right + Text on left
        ctx.globalAlpha = slide;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 12px "Noto Sans JP", sans-serif';
        const badge = sp.tier === 'phantom' ? '✨ 幻の魚 緊急ヒット!! ✨' : (sp.tier === 'joke' ? '🚨 路地裏の超珍品ヒット!! 🚨' : '🌊 巨大魚・伝説の主 ヒット!! 🌊');
        ctx.fillText(badge, W * 0.5, by + 26);

        ctx.font = `900 ${Math.min(26, Math.round(W * 0.052))}px "Noto Sans JP", sans-serif`;
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 5;
        ctx.strokeText(sp.title, W * 0.5, by + bandH * 0.56);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(sp.title, W * 0.5, by + bandH * 0.56);

        ctx.font = '900 15px "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(`推定サイズ：約 ${ci.estCm} cm クラス!!`, W * 0.5, by + bandH - 18);

        ctx.restore();
    }

    window.KF_RENDERER = {
        renderScene,
        drawRealisticFish,
        bakeCharSprite
    };
})();
