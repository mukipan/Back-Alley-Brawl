'use strict';
(function () {
    // =========================================================================
    // 1. LIVE MAIN-GAME CHARACTER RENDERER BRIDGE
    //    CRITICAL FIX: Top-level `const CHARACTER_BODY_RENDERERS` is NOT on `window`!
    //    Checking `typeof CHARACTER_BODY_RENDERERS !== 'undefined'` works for ALL 7 main chars + B-PAN!
    // =========================================================================
    const dummyCache = Object.create(null);

    function hasMainCharRenderer(charId) {
        if (typeof renderFighter !== 'function') return false;
        const hasBuiltin = (typeof CHARACTER_BODY_RENDERERS !== 'undefined' && !!CHARACTER_BODY_RENDERERS[charId]);
        const hasReg = (typeof BABCharRegistry !== 'undefined' && BABCharRegistry &&
            typeof BABCharRegistry.isRegistered === 'function' && BABCharRegistry.isRegistered(charId));
        return hasBuiltin || hasReg;
    }

    function getDummy(charId) {
        if (!dummyCache[charId]) {
            const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : 456;
            dummyCache[charId] = {
                id: charId, name: charId, isP1: false, x: 0, y: gY, vx: 0, vy: 0, facing: -1,
                hp: 1000, maxHp: 1000, displayHp: 1000, meter: 0,
                state: 'idle', _trueState: 'idle', faceState: 'normal',
                stateTimer: 0, animTime: 0, attackType: null, attackVariant: null, attackFrame: 0,
                isGrounded: true, isLowHpPinch: false, auraId: 'none', afterimages: [],
                customState: {}, eyeSwellLevel: 0,
                invincibleTimer: 0, guardStunTimer: 0, buriedTimer: 0, freezeTimer: 0, burnTimer: 0,
                timeStopTimer: 0, zeroGravityTimer: 0, dizzyTimer: 0,
                isDashing: false, dashDir: 0, isInvisible: false, isFlying: false,
                knockdownLanded: false, wakeupType: null, wakeupTimer: 0,
                justLinkFlashTimer: 0, commandFlashTimer: 0, _hairSpringAngle: 0
            };
        }
        return dummyCache[charId];
    }

    // Per-character true ring scale multiplier (Mid-Boss & Final Boss genuinely TOWER over B-PAN!)
    const CHAR_SIZE_MULT = {
        ume: 0.88,
        kinokobaa: 0.90,
        ryuji: 1.00,
        takeshi: 1.00,
        aiki: 1.00,
        unko: 1.00,
        keita: 1.18,
        tyrant: 1.48,       // Towering bioweapon looming over the ring!
        orig_gorilla: 1.66, // MASSIVE broad heavyweight masked mid-boss!
        orig_iron: 1.56,        // IMPOSING towering undisputed heavyweight champion!
        orig_demon: 1.70,       // COLOSSAL 4-armed volcanic demon (10th)!
        orig_reaper: 1.72,      // TOWERING spectral gravity reaper (11th)!
        orig_dragon_king: 1.78, // MASSIVE winged azure dragon emperor (12th FINAL)!
        orig_omega: 1.82,       // SUPREME cosmic 6-fist boxing deity (10th EX)!
        orig_raijin: 1.88,      // COLOSSAL 6-drum Thunder Oni God (15th EX)!
        orig_xeno: 1.94         // ABSOLUTE 6-winged Seraphic Boxing God (20th STRONGEST)!
    };

    function drawLiveMainChar(ctx, charId, footX, footY, targetHeight, opts) {
        if (!hasMainCharRenderer(charId)) return false;
        const d = getDummy(charId);
        const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : 456;
        // Use unified human reference (185) so naturally tall characters (like Tyrant) stay tall!
        const scale = targetHeight / 185;

        d.x = 0; d.y = gY;
        d.facing = (opts && opts.facing) || -1;
        d.state = (opts && opts.state) || 'idle';
        d._trueState = d.state;
        d.faceState = (opts && opts.faceState) || (d.state === 'hit' ? 'hit' : (d.state === 'attack' ? 'attack' : (d.state === 'ko' ? 'ko' : 'normal')));
        d.attackType = (opts && opts.attackType) || null;
        d.attackVariant = (opts && opts.attackVariant) || null;
        d.attackFrame = (opts && opts.attackFrame) || 0;
        d.animTime = (opts && opts.animTime !== undefined) ? opts.animTime : 0;
        d.hp = (opts && opts.hp !== undefined) ? opts.hp : 1000;
        d.maxHp = (opts && opts.maxHp !== undefined) ? opts.maxHp : 1000;
        d.eyeSwellLevel = (opts && opts.eyeSwellLevel) || 0;
        d.isLowHpPinch = !!(opts && opts.isLowHpPinch);
        d.isGrounded = true;

        window.equippedAuraId = 'none';
        window.frameCounter = Math.floor(d.animTime);
        window.gameState = 'playing';

        ctx.save();
        ctx.translate(footX, footY);
        ctx.scale(scale * 1.06, scale);
        ctx.translate(0, -gY);
        try {
            renderFighter(d, ctx);
        } catch (_) {
            ctx.restore();
            return false;
        }
        ctx.restore();
        return true;
    }

    // =========================================================================
    // 2. 3D ORIGINAL BOSS SPRITE DRAWER (King Gorilla Mask & Iron Knuckle)
    // =========================================================================
    function draw3DBossSprite(ctx, charId, targetH, state, onLoadCb) {
        const imgs = window.BPB_ASSETS && window.BPB_ASSETS.IMGS;
        const prefix = charId === 'orig_gorilla' ? 'gorilla' : 'iron';
        const pose = (state === 'hit' || state === 'down') ? 'hit' : ((state === 'attack' || state === 'telegraph') ? 'attack' : 'idle');
        const im = imgs && imgs[prefix + '_' + pose];
        if (im) {
            if (im.complete && im.naturalWidth > 0) {
                const breadth = charId === 'orig_gorilla' ? 1.12 : 1.06;
                const sc = (targetH * 1.18) / im.naturalHeight;
                const dw = im.naturalWidth * sc * breadth;
                const dh = im.naturalHeight * sc;
                if (state !== 'down') {
                    const ag = ctx.createRadialGradient(0, -dh * 0.52, dh * 0.08, 0, -dh * 0.52, dh * 0.56);
                    ag.addColorStop(0, charId === 'orig_gorilla' ? 'rgba(245,158,11,0.34)' : 'rgba(239,68,68,0.36)');
                    ag.addColorStop(0.6, charId === 'orig_gorilla' ? 'rgba(220,38,38,0.14)' : 'rgba(250,204,21,0.14)');
                    ag.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = ag;
                    ctx.beginPath(); ctx.ellipse(0, -dh * 0.52, dw * 0.62, dh * 0.54, 0, 0, Math.PI * 2); ctx.fill();
                }
                ctx.imageSmoothingEnabled = true;
                if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(im, -dw * 0.5, -dh + 12, dw, dh);
                return true;
            } else if (typeof onLoadCb === 'function') {
                im.addEventListener('load', onLoadCb, { once: true });
            }
        }
        return false;
    }

    // =========================================================================
    // 3. MENU PORTRAIT RENDERER (Uses real main-game drawHudFighterPortrait!)
    // =========================================================================
    function drawHeroPortrait(canvas) {
        if (!canvas) return;
        const c = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#120810'; c.fillRect(0, 0, w, h);
        const dummy = getDummy('takeshi');
        dummy.facing = 1; dummy.state = 'idle'; dummy.animTime = 16; dummy.hp = 1000; dummy.maxHp = 1000;
        if (typeof drawHudFighterPortrait === 'function') {
            try {
                drawHudFighterPortrait(c, dummy, 2, 2, Math.min(w, h) - 4, true);
                return;
            } catch (_) {}
        }
        if (drawLiveMainChar(c, 'takeshi', w * 0.5, h * 1.15, h * 1.15, { facing: 1, animTime: 16 })) return;
        c.fillStyle = '#dc2626'; c.font = '900 32px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('🥊', w * 0.5, h * 0.5);
    }

    function drawOpponentPortrait(canvas, opp, lockedSecret) {
        if (!canvas) return;
        const c = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#090c18'; c.fillRect(0, 0, w, h);

        if (opp.isOriginal) {
            if (window.BPB_BOSS_RENDERER && typeof window.BPB_BOSS_RENDERER.drawBossPortrait === 'function') {
                window.BPB_BOSS_RENDERER.drawBossPortrait(canvas, opp.charId, !!lockedSecret);
                return;
            }
            return;
        }

        // Authentic Main-Game Portrait (Works for ALL built-in + registered fighters: ryuji, aiki, keita, ume, unko, kinokobaa, tyrant!)
        const dummy = getDummy(opp.charId);
        dummy.facing = -1; dummy.state = 'idle'; dummy.animTime = 16;
        dummy.hp = 1000; dummy.maxHp = 1000; dummy.eyeSwellLevel = 0;
        if (typeof drawHudFighterPortrait === 'function') {
            try {
                drawHudFighterPortrait(c, dummy, 2, 2, Math.min(w, h) - 4, false);
                return;
            } catch (_) {}
        }
        if (drawLiveMainChar(c, opp.charId, w * 0.5, h * 1.15, h * 1.12, { facing: -1, animTime: 16 })) return;
        c.fillStyle = opp.themeCol || '#ef4444'; c.font = '900 22px sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('🥊', w * 0.5, h * 0.5);
    }

    // =========================================================================
    // 3.5 RUNTIME MAIN-GAME B-PAN (takeshi) PALETTE & OUTFIT AUTO-SYNC!
    //     Samples actual rendered pixels from main-game renderFighter('takeshi')
    //     so B-PAN's hair, skin, shirt/bare back, trunks & gloves match the main game!
    // =========================================================================
    let cachedBPanTheme = null;

    function rgbHex(r, g, b) {
        const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
        return '#' + c(r) + c(g) + c(b);
    }
    function shadeHex(hex, mult) {
        const h = (hex || '#e5b28c').replace('#', '');
        const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
        return rgbHex(r * mult, g * mult, b * mult);
    }
    function colorDist(a, b) {
        return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    }
    function isSkinLike(r, g, b) {
        return r > 140 && g > 85 && b > 55 && r > g && g > b && (r - b) > 22 && (r - b) < 135;
    }

    function getBPanTheme() {
        if (cachedBPanTheme) return cachedBPanTheme;
        // Clean default matching BACK ALLEY BRAWL cel-shaded boxer style
        const theme = {
            hair: '#1f232e',
            hairHi: '#3d4456',
            skin: '#eab692',
            skinMid: '#d59972',
            skinDark: '#a66b48',
            skinStroke: '#59301b',
            hasShirt: false,
            shirt: '#18181b',
            shirtDark: '#09090b',
            trunks: '#dc2626',
            trunksTrim: '#f8fafc',
            waistband: '#f8fafc',
            glove: '#dc2626',
            gloveHi: '#f87171',
            gloveDark: '#88131d',
            hasHeadband: false,
            headband: '#ef4444'
        };

        try {
            if (hasMainCharRenderer('takeshi')) {
                const cv = document.createElement('canvas');
                cv.width = 240; cv.height = 260;
                const c = cv.getContext('2d', { willReadFrequently: true });
                drawLiveMainChar(c, 'takeshi', 120, 240, 195, { facing: 1, state: 'idle', animTime: 10 });
                const img = c.getImageData(0, 0, 240, 260).data;

                let minX = 240, maxX = 0, minY = 260, maxY = 0;
                for (let y = 0; y < 260; y += 2) {
                    for (let x = 0; x < 240; x += 2) {
                        if (img[(y * 240 + x) * 4 + 3] > 180) {
                            if (x < minX) minX = x; if (x > maxX) maxX = x;
                            if (y < minY) minY = y; if (y > maxY) maxY = y;
                        }
                    }
                }
                const bw = maxX - minX, bh = maxY - minY;
                if (bw > 24 && bh > 60) {
                    const sampleRegion = (rx0, rx1, ry0, ry1, filterFn) => {
                        const buckets = Object.create(null);
                        const x0 = Math.floor(minX + bw * rx0), x1 = Math.floor(minX + bw * rx1);
                        const y0 = Math.floor(minY + bh * ry0), y1 = Math.floor(minY + bh * ry1);
                        for (let y = y0; y <= y1; y += 2) {
                            for (let x = x0; x <= x1; x += 2) {
                                const idx = (y * 240 + x) * 4;
                                if (img[idx + 3] < 200) continue;
                                const r = img[idx], g = img[idx + 1], b = img[idx + 2];
                                // Skip very near-black outlines (#000..#18) unless hair
                                if (filterFn && !filterFn(r, g, b)) continue;
                                const key = `${r >> 4},${g >> 4},${b >> 4}`;
                                if (!buckets[key]) buckets[key] = { cnt: 0, r: 0, g: 0, b: 0 };
                                buckets[key].cnt++;
                                buckets[key].r += r; buckets[key].g += g; buckets[key].b += b;
                            }
                        }
                        let best = null;
                        for (const k in buckets) {
                            if (!best || buckets[k].cnt > best.cnt) best = buckets[k];
                        }
                        return best && best.cnt >= 4 ? [best.r / best.cnt, best.g / best.cnt, best.b / best.cnt] : null;
                    };

                    // 1) Skin tone from face/upper-chest
                    const skinRgb = sampleRegion(0.28, 0.72, 0.10, 0.42, (r, g, b) => isSkinLike(r, g, b));
                    if (skinRgb) {
                        theme.skin = rgbHex(skinRgb[0], skinRgb[1], skinRgb[2]);
                        theme.skinMid = shadeHex(theme.skin, 0.89);
                        theme.skinDark = shadeHex(theme.skin, 0.72);
                    }
                    const refSkin = skinRgb || [234, 182, 146];

                    // 2) Hair color from top of head (non-skin)
                    const hairRgb = sampleRegion(0.25, 0.72, 0.00, 0.13, (r, g, b) => !isSkinLike(r, g, b));
                    if (hairRgb) {
                        theme.hair = rgbHex(hairRgb[0], hairRgb[1], hairRgb[2]);
                        theme.hairHi = rgbHex(Math.min(255, hairRgb[0] + 34), Math.min(255, hairRgb[1] + 34), Math.min(255, hairRgb[2] + 38));
                    }

                    // 3) Check if forehead has a bright colored headband (e.g., bright red/yellow/blue)
                    const hbRgb = sampleRegion(0.30, 0.70, 0.07, 0.14, (r, g, b) => {
                        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
                        return !isSkinLike(r, g, b) && (mx - mn) > 75 && mx > 150;
                    });
                    if (hbRgb) {
                        theme.hasHeadband = true;
                        theme.headband = rgbHex(hbRgb[0], hbRgb[1], hbRgb[2]);
                    }

                    // 4) Torso / Shirt check (if non-skin dominates torso center -> wearing jersey/shirt!)
                    const torsoRgb = sampleRegion(0.32, 0.62, 0.30, 0.50, (r, g, b) => (r + g + b) > 36);
                    if (torsoRgb && colorDist(torsoRgb, refSkin) > 48 && !isSkinLike(torsoRgb[0], torsoRgb[1], torsoRgb[2])) {
                        theme.hasShirt = true;
                        theme.shirt = rgbHex(torsoRgb[0], torsoRgb[1], torsoRgb[2]);
                        theme.shirtDark = shadeHex(theme.shirt, 0.74);
                    }

                    // 5) Trunks color from hip/thigh region
                    const trunkRgb = sampleRegion(0.28, 0.68, 0.54, 0.74, (r, g, b) => !isSkinLike(r, g, b) && (r + g + b) > 30);
                    if (trunkRgb) {
                        theme.trunks = rgbHex(trunkRgb[0], trunkRgb[1], trunkRgb[2]);
                    }

                    // 6) Boxing glove color from front-right hand region (high saturation preferred)
                    const gloveRgb = sampleRegion(0.55, 0.98, 0.22, 0.52, (r, g, b) => {
                        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
                        return !isSkinLike(r, g, b) && (mx - mn) > 55 && mx > 120;
                    });
                    if (gloveRgb) {
                        theme.glove = rgbHex(gloveRgb[0], gloveRgb[1], gloveRgb[2]);
                        theme.gloveHi = rgbHex(Math.min(255, gloveRgb[0] + 48), Math.min(255, gloveRgb[1] + 48), Math.min(255, gloveRgb[2] + 48));
                        theme.gloveDark = shadeHex(theme.glove, 0.62);
                    }
                }
            }
        } catch (_) {}

        cachedBPanTheme = theme;
        return theme;
    }

    function localSolveIK(x1, y1, x2, y2, l1, l2, bendDir) {
        if (typeof solveIK === 'function') {
            return solveIK(x1, y1, x2, y2, l1, l2, bendDir, 'arm');
        }
        const dx = x2 - x1, dy = y2 - y1;
        const d = Math.max(1, Math.min(l1 + l2 - 0.5, Math.hypot(dx, dy)));
        const a = Math.atan2(dy, dx);
        const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
        const ang = a + bendDir * Math.acos(cosA);
        return { jx: x1 + Math.cos(ang) * l1, jy: y1 + Math.sin(ang) * l1 };
    }

    function localDrawLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke) {
        if (typeof drawRoundedLimb === 'function') {
            drawRoundedLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke);
            return;
        }
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 1) return;
        ctx.save();
        ctx.translate(x1, y1);
        ctx.rotate(ang);
        ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, -r1); ctx.lineTo(len, -r2);
        ctx.arc(len, 0, r2, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.lineTo(0, r1);
        ctx.arc(0, 0, r1, Math.PI * 0.5, Math.PI * 1.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    // =========================================================================
    // 4. OVER-THE-SHOULDER B-PAN FOREGROUND (100% BACK ALLEY BRAWL 2D Cel Style!)
    //    - Matches main-game B-PAN palette & outfit automatically!
    //    - Anatomically bounded 2-bone IK arms (solveIK + drawRoundedLimb)
    //    - Crisp 2D fighting-game cel-shading (ZERO lumpy 3D clay!)
    // =========================================================================
    function drawBPanForeground(ctx, W, H, st, t) {
        const p = st.player;
        const th = getBPanTheme();
        const exhausted = p.stamina <= p.maxStamina * 0.14;
        const dempsey = p.dempseyTimer > 0;

        let offX = 0, offY = 0, lean = 0, scale = 1.0;
        if (dempsey) {
            offX = Math.sin(t * 21) * W * 0.12;
            offY = Math.abs(Math.sin(t * 42)) * 14;
            lean = Math.sin(t * 21) * 0.22;
        } else if (p.dodgeType === 'left') {
            offX = -W * 0.15 * p.dodgeEase;
            offY = 14 * p.dodgeEase;
            lean = -0.26 * p.dodgeEase;
        } else if (p.dodgeType === 'right') {
            offX = W * 0.15 * p.dodgeEase;
            offY = 14 * p.dodgeEase;
            lean = 0.26 * p.dodgeEase;
        } else if (p.dodgeType === 'back') {
            offY = 44 * p.dodgeEase;
            scale = 1.0 - 0.14 * p.dodgeEase;
        } else if (p.guardBreakTimer > 0) {
            offX = Math.sin(t * 32) * 12;
            offY = 24;
            lean = Math.sin(t * 22) * 0.16;
        } else if (p.hitFlash > 0) {
            offX = (p.hitKickDir || 1) * 18 * (p.hitFlash / 0.30);
            offY = 18 * (p.hitFlash / 0.30);
            lean = (p.hitKickDir || 1) * 0.14 * (p.hitFlash / 0.30);
        } else {
            const spd = exhausted ? 2.6 : 5.2;
            offX = Math.sin(t * spd) * 6;
            offY = Math.abs(Math.sin(t * spd)) * 5 + (exhausted ? 12 : 0);
        }

        const bx = W * 0.50 + offX;
        const by = H * 1.02 + offY;
        const s = (Math.min(W, H) / 390) * scale;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(lean);
        ctx.scale(s, s);

        // Dempsey Roll blazing crimson aura behind B-PAN
        if (dempsey) {
            const dg = ctx.createRadialGradient(0, -108, 12, 0, -108, 138);
            dg.addColorStop(0, 'rgba(239,68,68,0.58)');
            dg.addColorStop(0.55, 'rgba(250,204,21,0.28)');
            dg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(0, -108, 138, 0, Math.PI * 2); ctx.fill();
        }

        // === 1. PERSPECTIVE-CORRECT ANATOMICAL BOXING ARMS & GLOVES ===
        // Instead of side-view 2D IK (which kinks elbows sideways/across the neck when foreshortened),
        // every punch & guard pose computes a solid, anatomically grounded 3D-perspective elbow on its OWN side!
        let lgX = -76, lgY = -132, lgSc = 1.00, lgRot = -0.10;
        let rgX =  76, rgY = -132, rgSc = 1.00, rgRot =  0.10;
        let lElbX = -72, lElbY = -82;
        let rElbX =  72, rElbY = -82;
        let torsoTwist = 0;
        let guardHunchY = 0;

        const lerp = (a, b, k) => a + (b - a) * k;

        if (st.victoryCelebration && st.phase !== 'ko_replay') {
            const pump = Math.sin(t * 9) * 10;
            lgX = -86; lgY = -202 + pump; lgSc = 1.04; lgRot = -0.22; lElbX = -80; lElbY = -132 + pump * 0.4;
            rgX =  86; rgY = -202 - pump; rgSc = 1.04; rgRot =  0.22; rElbX =  80; rElbY = -132 - pump * 0.4;
        } else if (p.guardBreakTimer > 0) {
            lgX = -108; lgY = -92; lgRot = -0.58; lElbX = -84; lElbY = -94;
            rgX =  108; rgY = -92; rgRot =  0.58; rElbX =  84; rElbY = -94;
        } else if (p.guarding) {
            const rec = (p.guardRecoil || 0) * 14;
            guardHunchY = -5 + rec * 0.35;
            lgX = -40 - rec * 0.22; lgY = -152 + rec * 0.55; lgSc = 1.08; lgRot =  0.15;
            rgX =  40 + rec * 0.22; rgY = -152 + rec * 0.55; rgSc = 1.08; rgRot = -0.15;
            lElbX = -64 - rec * 0.15; lElbY = -88 + guardHunchY;
            rElbX =  64 + rec * 0.15; rElbY = -88 + guardHunchY;
        } else if (dempsey) {
            // Crisp alternating compact hooks during Dempsey Roll — elbows stay firm on their own side!
            const cyc = Math.sin(t * 28);
            torsoTwist = cyc * 0.10;
            const lExt = Math.max(0, cyc);
            const rExt = Math.max(0, -cyc);
            lgX = lerp(-76, -12, lExt); lgY = lerp(-132, -186, lExt); lgSc = 1.0 - lExt * 0.18; lgRot = lerp(-0.12, 0.42, lExt);
            lElbX = lerp(-74, -84, lExt); lElbY = lerp(-82, -126, lExt);
            rgX = lerp( 76,  12, rExt); rgY = lerp(-132, -186, rExt); rgSc = 1.0 - rExt * 0.18; rgRot = lerp( 0.12, -0.42, rExt);
            rElbX = lerp( 74,  84, rExt); rElbY = lerp(-82, -126, rExt);
        } else if (p.punch) {
            const pk = p.punch;
            const u = pk.phase === 'startup' ? (pk.t / Math.max(0.01, pk.startup))
                    : (pk.phase === 'active' ? (pk.t / Math.max(0.01, pk.active))
                    : (pk.t / Math.max(0.01, pk.recovery)));

            if (pk.id === 'jab') {
                // RAZOR-STRAIGHT FORESHORTENED LEFT JAB (piston extension, zero rubber bend!)
                const ext = pk.phase === 'startup' ? (u * 0.42) : (pk.phase === 'active' ? 1.0 : (1 - u));
                torsoTwist = ext * 0.08;
                lgX = lerp(-76, -14, ext);
                lgY = lerp(-132, -198, ext);
                lgSc = 1.00 - ext * 0.22;
                lgRot = lerp(-0.10, 0.12, ext);
                // Elbow aligns tightly along the foreshortened punch axis!
                lElbX = lerp(-72, -36, ext);
                lElbY = lerp(-82, -146, ext);
                // Right guard hand stays tight by chin!
                rgX = 64; rgY = -140; rElbX = 68; rElbY = -84;
            } else if (pk.id === 'straight') {
                // POWER RIGHT CROSS (slight cock back, then straight piston drive!)
                const ext = pk.phase === 'startup' ? (-0.16 * Math.sin(u * Math.PI)) : (pk.phase === 'active' ? 1.0 : (1 - u));
                const ePos = Math.max(0, ext);
                torsoTwist = -ext * 0.12;
                rgX = lerp(76, 10, ext);
                rgY = lerp(-132, -206, ext);
                rgSc = 1.04 - ePos * 0.24;
                rgRot = lerp(0.10, -0.18, ePos);
                // Straight, solid foreshortened right arm!
                rElbX = lerp(72, 34, ePos);
                rElbY = lerp(-82, -148, ePos);
                // Left guard hand stays tight!
                lgX = -64; lgY = -140; lElbX = -68; lElbY = -84;
            } else if (pk.id === 'hook') {
                // CRISP 90-DEGREE HORIZONTAL HOOK (Elbow stays high & wide on its own side — NEVER crosses neck!)
                if (pk.side === 'left') {
                    if (pk.phase === 'startup') {
                        torsoTwist = -0.10 * u;
                        lgX = lerp(-76, -108, u); lgY = lerp(-132, -138, u); lgRot = lerp(-0.10, -0.35, u); lgSc = 1.06;
                        lElbX = lerp(-72, -94, u); lElbY = lerp(-82, -112, u);
                    } else if (pk.phase === 'active') {
                        torsoTwist = lerp(-0.10, 0.14, u);
                        lgX = lerp(-108, 12, u);
                        lgY = lerp(-138, -182, Math.sin(u * Math.PI * 0.72));
                        lgRot = lerp(-0.35, 0.52, u); lgSc = 1.04 - u * 0.18;
                        // Elbow stays firmly on the LEFT side at shoulder height while forearm whips across!
                        lElbX = lerp(-94, -76, u); lElbY = lerp(-112, -142, u);
                    } else {
                        torsoTwist = 0.14 * (1 - u);
                        lgX = lerp(12, -76, u); lgY = lerp(-174, -132, u); lgRot = lerp(0.52, -0.10, u);
                        lElbX = lerp(-76, -72, u); lElbY = lerp(-142, -82, u);
                    }
                    rgX = 64; rgY = -140; rElbX = 68; rElbY = -84;
                } else {
                    if (pk.phase === 'startup') {
                        torsoTwist = 0.10 * u;
                        rgX = lerp(76, 108, u); rgY = lerp(-132, -138, u); rgRot = lerp(0.10, 0.35, u); rgSc = 1.06;
                        rElbX = lerp(72, 94, u); rElbY = lerp(-82, -112, u);
                    } else if (pk.phase === 'active') {
                        torsoTwist = lerp(0.10, -0.14, u);
                        rgX = lerp(108, -12, u);
                        rgY = lerp(-138, -182, Math.sin(u * Math.PI * 0.72));
                        rgRot = lerp(0.35, -0.52, u); rgSc = 1.04 - u * 0.18;
                        // Elbow stays firmly on the RIGHT side at shoulder height!
                        rElbX = lerp(94, 76, u); rElbY = lerp(-112, -142, u);
                    } else {
                        torsoTwist = -0.14 * (1 - u);
                        rgX = lerp(-12, 76, u); rgY = lerp(-174, -132, u); rgRot = lerp(-0.52, 0.10, u);
                        rElbX = lerp(76, 72, u); rElbY = lerp(-142, -82, u);
                    }
                    lgX = -64; lgY = -140; lElbX = -68; lElbY = -84;
                }
            } else if (pk.id === 'upper') {
                // GAZELLE UPPERCUT (Elbow drops low beside hip, then drives steeply upward!)
                if (pk.phase === 'startup') {
                    torsoTwist = 0.11 * u;
                    rgX = lerp(76, 62, u); rgY = lerp(-132, -92, u); rgSc = 1.12; rgRot = 0.24 * u;
                    rElbX = lerp(72, 68, u); rElbY = lerp(-82, -62, u);
                } else if (pk.phase === 'active') {
                    torsoTwist = lerp(0.11, -0.14, u);
                    rgX = lerp(62, 14, u); rgY = lerp(-92, -204, u); rgSc = 1.12 - u * 0.24; rgRot = -0.28;
                    rElbX = lerp(68, 52, u); rElbY = lerp(-62, -134, u);
                } else {
                    torsoTwist = -0.14 * (1 - u);
                    rgX = lerp(14, 76, u); rgY = lerp(-204, -132, u); rgRot = lerp(-0.28, 0.10, u);
                    rElbX = lerp(52, 72, u); rElbY = lerp(-134, -82, u);
                }
                lgX = -64; lgY = -140; lElbX = -68; lElbY = -84;
            }
        }

        const shLX = -48 + torsoTwist * 20, shLY = -110 + guardHunchY;
        const shRX =  48 + torsoTwist * 20, shRY = -110 + guardHunchY;

        function drawCelGlove(gx, gy, sc, rot, sideSign, isGuardNow) {
            ctx.save();
            ctx.translate(gx, gy);
            ctx.rotate(rot);
            ctx.scale(sc * sideSign, sc);

            const gBase = dempsey ? '#f97316' : th.glove;
            const gHi   = dempsey ? '#fef08a' : th.gloveHi;
            const gDark = dempsey ? '#9a3412' : th.gloveDark;

            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-14, 12, 28, 22, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#18181b'; ctx.fillRect(-10, 17, 20, 7);
            ctx.fillStyle = '#facc15'; ctx.fillRect(-7, 19.5, 14, 2.2);

            const gg = ctx.createRadialGradient(-8, -10, 3, 0, -2, 30);
            gg.addColorStop(0, gHi); gg.addColorStop(0.50, gBase); gg.addColorStop(1, gDark);
            ctx.fillStyle = gg;
            const comboGloveStage = (!isGuardNow && p.punch && (p.punch.comboStage || 1) >= 2) ? p.punch.comboStage : 0;
            ctx.strokeStyle = isGuardNow ? '#38bdf8' : (comboGloveStage >= 4 ? '#fef08a' : (comboGloveStage >= 2 ? '#fb923c' : '#18181b'));
            ctx.lineWidth = (isGuardNow || comboGloveStage >= 2) ? 3.2 : 2.6;
            ctx.beginPath();
            ctx.moveTo(-22, 14);
            ctx.bezierCurveTo(-28, -4, -24, -28, 0, -29);
            ctx.bezierCurveTo(22, -29, 26, -10, 22, 14);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = gBase;
            ctx.beginPath(); ctx.ellipse(17, 0, 10, 13, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            ctx.fillStyle = 'rgba(255,255,255,0.42)';
            ctx.beginPath(); ctx.ellipse(-7, -14, 9, 4.5, -0.35, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(24,24,27,0.55)'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(-14, 4); ctx.quadraticCurveTo(0, 8, 12, 4); ctx.stroke();
            ctx.restore();
        }

        function drawPerspectiveArm(sx, sy, ex, ey, gx, gy, gSc) {
            // Solid 2-segment muscular boxing arm: Shoulder -> Elbow -> Wrist Cuff (Zero rubbery IK kinks!)
            const wx = gx, wy = gy + 16 * gSc;
            localDrawLimb(ctx, sx, sy, ex, ey, 15.0, 12.2, th.skinMid, th.skinStroke);
            localDrawLimb(ctx, ex, ey, wx, wy, 12.0, 9.6 * Math.max(0.82, gSc), th.skin, th.skinStroke);
        }

        // === 2. ALWAYS DRAW BOTH ARMS & GLOVES FIRST (Physically in front of B-PAN's chest/face!) ===
        drawPerspectiveArm(shLX, shLY, lElbX, lElbY, lgX, lgY, lgSc);
        drawCelGlove(lgX, lgY, lgSc, lgRot, 1, p.guarding);
        drawPerspectiveArm(shRX, shRY, rElbX, rElbY, rgX, rgY, rgSc);
        drawCelGlove(rgX, rgY, rgSc, rgRot, -1, p.guarding);

        // === 3. CRISP 2D BACK TORSO, TRUNKS & SHORT PUNCH-PERM HEAD ON TOP! ===
        // Because this draws AFTER arms/gloves, guarding gloves tuck naturally IN FRONT of his cheeks/face
        // and his back stays 100% clean — NEVER arms on his back!
        ctx.save();
        ctx.translate(0, guardHunchY);
        ctx.rotate(torsoTwist);
        ctx.globalAlpha = 0.94;

        // Boxing Trunks
        ctx.fillStyle = th.trunks; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(-42, -34, 84, 44, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = th.trunksTrim;
        ctx.fillRect(-38, -24, 7, 32); ctx.fillRect(31, -24, 7, 32);
        ctx.fillStyle = th.waistband; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-43, -38, 86, 14, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#18181b'; ctx.fillRect(-19, -36, 38, 10);
        ctx.fillStyle = '#facc15'; ctx.font = '900 8px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('B-PAN', 0, -28);

        // Athletic V-Taper Boxer Torso (Auto-matches Bare Back OR Sleeveless Shirt from main-game takeshi!)
        if (th.hasShirt) {
            const jg = ctx.createLinearGradient(0, -124, 0, -34);
            jg.addColorStop(0, th.shirt); jg.addColorStop(1, th.shirtDark);
            ctx.fillStyle = jg; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-54, -110); ctx.quadraticCurveTo(0, -124, 54, -110);
            ctx.quadraticCurveTo(48, -72, 41, -36);
            ctx.lineTo(-41, -36);
            ctx.quadraticCurveTo(-48, -72, -54, -110);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Subtle upper-back crease lines on tank top + exposed shoulders/neck
            ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-30, -96); ctx.quadraticCurveTo(-18, -82, -8, -90);
            ctx.moveTo(30, -96);  ctx.quadraticCurveTo(18, -82, 8, -90);
            ctx.stroke();
            ctx.fillStyle = th.skin; ctx.strokeStyle = th.skinStroke; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, -118, 17, 0, Math.PI); ctx.fill(); ctx.stroke();
        } else {
            const sg = ctx.createLinearGradient(-56, -120, 56, -34);
            sg.addColorStop(0, th.skinMid); sg.addColorStop(0.45, th.skin); sg.addColorStop(1, th.skinDark);
            ctx.fillStyle = sg; ctx.strokeStyle = th.skinStroke; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-56, -108);
            ctx.quadraticCurveTo(-24, -124, 0, -120);
            ctx.quadraticCurveTo(24, -124, 56, -108);
            ctx.quadraticCurveTo(50, -72, 40, -36);
            ctx.lineTo(-40, -36);
            ctx.quadraticCurveTo(-50, -72, -56, -108);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            ctx.fillStyle = 'rgba(120, 62, 34, 0.20)';
            ctx.beginPath();
            ctx.moveTo(-4, -114); ctx.lineTo(4, -114); ctx.lineTo(2, -40); ctx.lineTo(-2, -40); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(105, 52, 28, 0.50)'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-36, -98); ctx.quadraticCurveTo(-20, -86, -10, -96);
            ctx.moveTo(36, -98);  ctx.quadraticCurveTo(20, -86, 10, -96);
            ctx.moveTo(-34, -74); ctx.quadraticCurveTo(-28, -56, -24, -44);
            ctx.moveTo(34, -74);  ctx.quadraticCurveTo(28, -56, 24, -44);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 246, 232, 0.34)'; ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(-44, -110); ctx.quadraticCurveTo(-20, -118, -8, -115);
            ctx.moveTo(44, -110);  ctx.quadraticCurveTo(20, -118, 8, -115);
            ctx.stroke();
        }

        // Muscular Neck
        ctx.fillStyle = th.skinMid; ctx.strokeStyle = th.skinStroke; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-14, -138, 28, 24, 6); ctx.fill(); ctx.stroke();

        // Left & Right Ears
        ctx.fillStyle = th.skin; ctx.strokeStyle = th.skinStroke; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(-24, -148, 5.2, 9.0, -0.12, 0, Math.PI * 2);
        ctx.ellipse( 24, -148, 5.2, 9.0,  0.12, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Head Base
        ctx.fillStyle = th.skin; ctx.strokeStyle = th.skinStroke; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, -150, 23, 25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // === SHORT SPORTS-CUT / PUNCH PERM (短めのスポーツ刈り・パンチパーマ) ===
        // Clean buzz-fade nape shadow (刈り上げグラデーション)
        const fadeG = ctx.createLinearGradient(0, -146, 0, -130);
        fadeG.addColorStop(0, 'rgba(30,34,46,0.58)');
        fadeG.addColorStop(0.55, 'rgba(30,34,46,0.22)');
        fadeG.addColorStop(1, 'rgba(30,34,46,0)');
        ctx.fillStyle = fadeG;
        ctx.beginPath();
        ctx.moveTo(-20, -145); ctx.lineTo(20, -145);
        ctx.quadraticCurveTo(16, -132, 0, -131);
        ctx.quadraticCurveTo(-16, -132, -20, -145);
        ctx.closePath(); ctx.fill();

        // Tightly-curled short rounded punch-perm sports-cut crown (NO spikes!)
        ctx.fillStyle = th.hair; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-22, -146);
        // Subtle tight-curl scalloped outer edge around neat short sports-cut silhouette
        const permPts = [
            [-23, -154], [-22, -162], [-18, -169], [-11, -173],
            [-3, -175],  [5, -175],   [12, -173],  [19, -169],
            [22, -162],  [23, -154],  [22, -146]
        ];
        for (let i = 0; i < permPts.length; i++) {
            const [px, py] = permPts[i];
            const prev = i === 0 ? [-22, -146] : permPts[i - 1];
            const mx = (prev[0] + px) * 0.5;
            const my = (prev[1] + py) * 0.5;
            // Tiny tight punch-perm bump outward (1.8px)
            const ox = mx * 0.08, oy = (my + 150) * 0.08;
            ctx.quadraticCurveTo(mx + ox, my + oy, px, py);
        }
        // Clean straight-tapered sports-cut lower hairline at back of head
        ctx.quadraticCurveTo(12, -141, 0, -141);
        ctx.quadraticCurveTo(-12, -141, -22, -146);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Fine tight punch-perm curl texture arcs across the short hair dome
        ctx.strokeStyle = th.hairHi; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        const curls = [
            [-14, -163], [-6, -166], [2, -167], [10, -165], [16, -160],
            [-16, -155], [-8, -158], [0, -159], [8, -158],  [15, -154],
            [-11, -149], [-3, -150], [5, -150], [12, -148]
        ];
        for (let i = 0; i < curls.length; i++) {
            const [cx0, cy0] = curls[i];
            ctx.beginPath();
            ctx.arc(cx0, cy0, 2.8, Math.PI * 0.95, Math.PI * 2.05);
            ctx.stroke();
        }
        ctx.restore();

        // Exhaustion sweat droplets
        if (exhausted) {
            ctx.fillStyle = '#38bdf8';
            for (let k = 0; k < 2; k++) {
                const sd = ((t * 2.4 + k * 0.5) % 1) * 18;
                ctx.beginPath(); ctx.arc(-28 + k * 56, -152 + sd, 3.0, 0, Math.PI * 2); ctx.fill();
            }
        }

        // Guard shield arc
        if (p.guarding && p.guardBreakTimer <= 0) {
            const gPct = p.guardHp / p.maxGuardHp;
            ctx.strokeStyle = gPct < 0.30 ? 'rgba(239,68,68,0.88)' : 'rgba(56,189,248,0.75)';
            ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(0, -148, 68, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
        }

        ctx.restore();
    }

    // =========================================================================
    // 5. HUGE 3D FORESHORTENED INCOMING ENEMY FIST (Rushes Straight at Camera!)
    // =========================================================================
    function drawIncomingEnemyFist(ctx, W, H, st) {
        if (window.BPB_BOSS_RENDERER && typeof window.BPB_BOSS_RENDERER.drawSharpIncomingFist === 'function') {
            window.BPB_BOSS_RENDERER.drawSharpIncomingFist(ctx, W, H, st);
            return;
        }
        const inc = st.incomingFist;
        if (!inc || inc.t <= 0) return;
        const prog = 1 - (inc.t / inc.dur); // 0 -> 1 rushing toward player's face!
        const ease = prog * prog;
        const mk = inc.kind;

        // Start from enemy's fist origin and explode forward toward B-PAN!
        let sx = W * 0.50, sy = H * 0.44;
        let ex = W * 0.50, ey = H * 0.64;
        if (mk === 'right_hook') { sx = W * 0.24; ex = W * 0.64; }
        else if (mk === 'left_hook') { sx = W * 0.76; ex = W * 0.36; }
        else if (mk === 'upper') { sy = H * 0.68; ey = H * 0.42; }

        const fx = sx + (ex - sx) * ease;
        const fy = sy + (ey - sy) * ease;
        const fistSz = Math.min(W, H) * (0.16 + ease * 0.34);

        ctx.save();
        // Motion blur wind streaks behind incoming fist!
        ctx.strokeStyle = mk === 'wide_smash' ? 'rgba(239,68,68,0.68)' : 'rgba(254,240,138,0.58)';
        ctx.lineWidth = 3.5;
        for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.moveTo(fx + k * 14, fy + k * 8);
            ctx.lineTo(sx + k * 8, sy + k * 4);
            ctx.stroke();
        }

        const imgs = window.BPB_ASSETS && window.BPB_ASSETS.IMGS;
        const fim = imgs && imgs.enemy_fist;
        ctx.globalAlpha = Math.max(0, Math.min(1, 1.25 - prog * 0.65));
        ctx.translate(fx, fy);
        if (mk === 'right_hook') ctx.rotate(0.45);
        else if (mk === 'left_hook') ctx.rotate(-0.45);

        if (fim && fim.complete && fim.naturalWidth > 0) {
            ctx.drawImage(fim, -fistSz * 0.5, -fistSz * 0.5, fistSz, fistSz * 1.04);
        } else {
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.arc(0, 0, fistSz * 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // =========================================================================
    // 6. FULL ATMOSPHERIC UNDERGROUND BOXING ARENA + IMPACT EFFECTS RENDERER
    // =========================================================================
    function renderRing(ctx, W, H, st, t) {
        const opp = st.opp;
        const isReplay = (st.phase === 'ko_replay' && st.koReplayFrames && st.koReplayFrames.length > 0);
        let p = st.player;
        let e = st.enemy;
        let drawParticles = st.particles;
        let drawRings = st.impactRings;
        let drawArcs = st.slashArcs;
        let drawRopeBounce = st.ropeBounce || 0;
        let drawManga = st.mangaLines || 0;

        if (isReplay) {
            const idx = Math.max(0, Math.min(st.koReplayFrames.length - 1, Math.floor(st.koReplayIdx)));
            const sn = st.koReplayFrames[idx];
            p = Object.assign({}, st.player, {
                punch: sn.pPunch,
                dempseyTimer: sn.pDempsey ? 1.0 : 0,
                dodgeType: sn.pDodgeType,
                dodgeEase: sn.pDodgeEase,
                guarding: sn.pGuarding,
                guardBreakTimer: 0,
                hitFlash: 0
            });
            e = Object.assign({}, st.enemy, {
                state: sn.eState,
                downAnim: sn.eDownAnim,
                downFallDir: sn.eDownDir,
                hitFlash: sn.eHitFlash,
                hitDir: sn.eHitDir,
                hitSnapX: sn.eHitSnapX,
                hitSnapY: sn.eHitSnapY,
                hp: sn.eHp,
                curMove: null,
                stunTimer: 0
            });
            drawParticles = sn.particles || [];
            drawRings = sn.impactRings || [];
            drawArcs = sn.slashArcs || [];
            drawRopeBounce = sn.ropeBounce || 0;
            drawManga = sn.mangaLines || 0;
        }

        const viewSt = isReplay ? Object.assign({}, st, { player: p, enemy: e }) : st;

        ctx.save();
        let zoom = 1.0 + (st.camZoom || 0);
        let camPanY = 0;
        if (isReplay) {
            const rProg = Math.min(1, st.koReplayIdx / Math.max(1, st.koReplayFrames.length));
            zoom = 1.24 + Math.sin(rProg * Math.PI) * 0.14;
            camPanY = H * 0.07;
        } else if (st.phase === 'ko_finish') {
            zoom = 1.12;
            camPanY = H * 0.04;
        }
        const shX = (!isReplay && st.shake > 0) ? (Math.random() - 0.5) * st.shake * 18 : 0;
        const shY = (!isReplay && st.shake > 0) ? (Math.random() - 0.5) * st.shake * 18 : 0;
        ctx.translate(W * 0.5 + (isReplay ? 0 : (st.camKickX || 0)) + shX, H * 0.5 + (isReplay ? 0 : (st.camKickY || 0)) + camPanY + shY);
        if (!isReplay && st.camTilt) ctx.rotate(st.camTilt);
        if (zoom !== 1.0) ctx.scale(zoom, zoom);
        ctx.translate(-W * 0.5, -H * 0.5);

        // 1. Smoky Underground Boxing Arena Backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#04050c'); bg.addColorStop(0.48, '#101224'); bg.addColorStop(1, '#191428');
        ctx.fillStyle = bg; ctx.fillRect(-30, -30, W + 60, H + 60);

        // Steel overhead lighting rig trusses
        ctx.strokeStyle = 'rgba(71,85,105,0.28)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, H * 0.10); ctx.lineTo(W, H * 0.10);
        for (let x = 0; x < W; x += 38) {
            ctx.moveTo(x, 0); ctx.lineTo(x + 19, H * 0.10); ctx.lineTo(x + 38, 0);
        }
        ctx.stroke();

        // Volumetric Spotlight God-Rays + Drifting Chalk Dust Haze
        [0.20, 0.50, 0.80].forEach((sx, i) => {
            const sg = ctx.createLinearGradient(W * sx, H * 0.08, W * 0.5, H * 0.82);
            const boost = (p.dempseyTimer > 0 || st.mangaLines > 0) ? 1.5 : 1.0;
            sg.addColorStop(0, i === 1 ? `rgba(254,240,138,${(0.24 * boost).toFixed(2)})` : 'rgba(56,189,248,0.14)');
            sg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.moveTo(W * sx - 18, H * 0.08); ctx.lineTo(W * sx + 18, H * 0.08);
            ctx.lineTo(W * (sx + 0.22), H * 0.84); ctx.lineTo(W * (sx - 0.22), H * 0.84);
            ctx.closePath(); ctx.fill();
            // Overhead lamp fixture bulb
            ctx.fillStyle = i === 1 ? '#fef9c3' : '#bae6fd';
            ctx.beginPath(); ctx.ellipse(W * sx, H * 0.09, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
        });

        // Drifting Arena Dust Motes inside Spotlight
        ctx.fillStyle = 'rgba(254,249,195,0.22)';
        for (let m = 0; m < 18; m++) {
            const mx = W * 0.22 + (((m * 137 + t * (8 + (m % 4) * 3)) % (W * 0.56)));
            const my = H * 0.14 + (((m * 73 + Math.sin(t + m) * 14) % (H * 0.45)) + H * 0.45) % (H * 0.45);
            ctx.beginPath(); ctx.arc(mx, my, 1.4 + (m % 2), 0, Math.PI * 2); ctx.fill();
        }

        // Animated Cheering Spectators & Camera Flashbulbs!
        const ropeTopY = H * 0.35;
        const crowdExcite = (st.flashBulb > 0 || st.phase === 'enemy_down' || st.phase === 'ko_finish' || isReplay) ? 1 : 0;
        ctx.fillStyle = '#070812';
        for (let cx = -10; cx < W + 10; cx += 22) {
            const cheer = Math.abs(Math.sin(t * (crowdExcite ? 12 : 3.2) + cx * 0.15)) * (crowdExcite ? 10 : 3);
            ctx.beginPath(); ctx.arc(cx + 11, ropeTopY + 12 - cheer, 10, Math.PI, Math.PI * 2); ctx.fill();
            ctx.fillRect(cx + 2, ropeTopY + 12 - cheer, 18, 28 + cheer);
            if (crowdExcite && (cx % 44 === 0)) {
                ctx.fillRect(cx + 1, ropeTopY - 2 - cheer, 4, 16);
                ctx.fillRect(cx + 17, ropeTopY - 2 - cheer, 4, 16);
            }
        }
        if (st.flashBulb > 0 || Math.random() < 0.045) {
            const fx = Math.random() * W, fy = H * 0.15 + Math.random() * (ropeTopY - H * 0.12);
            const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 16);
            fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.4, 'rgba(254,249,195,0.6)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, 16, 0, Math.PI * 2); ctx.fill();
        }

        // 2. Textured 3D Perspective Ring Mat + Central Championship Emblem + Elastic Ropes!
        const matY = H * 0.61;
        const mg = ctx.createLinearGradient(0, matY, 0, H);
        mg.addColorStop(0, '#1e3a5f'); mg.addColorStop(0.45, '#152746'); mg.addColorStop(1, '#091124');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(W * 0.05, matY); ctx.lineTo(W * 0.95, matY);
        ctx.lineTo(W * 1.14, H); ctx.lineTo(-W * 0.14, H);
        ctx.closePath(); ctx.fill();

        // Central painted ring championship emblem (perspective ellipse)
        ctx.save();
        ctx.strokeStyle = 'rgba(250,204,21,0.18)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(W * 0.50, matY + (H - matY) * 0.44, W * 0.24, (H - matY) * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(239,68,68,0.18)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(W * 0.50, matY + (H - matY) * 0.44, W * 0.18, (H - matY) * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        // Spotlight Pool Glow on Ring Mat
        const pool = ctx.createRadialGradient(W * 0.5, matY + (H - matY) * 0.35, 10, W * 0.5, matY + (H - matY) * 0.35, W * 0.36);
        pool.addColorStop(0, 'rgba(254,249,195,0.14)'); pool.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pool; ctx.fillRect(0, matY, W, H - matY);

        // Corner Padded Turnbuckles & Physically Bouncing Ring Ropes!
        [W * 0.05, W * 0.95].forEach((px, idx) => {
            ctx.fillStyle = idx === 0 ? '#dc2626' : '#2563eb';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(px - 8, ropeTopY - 10, 16, matY - ropeTopY + 18, 4); ctx.fill(); ctx.stroke();
        });
        const rWave = Math.sin(t * 36) * drawRopeBounce * 14;
        [0, 1, 2].forEach((ri) => {
            const ry = ropeTopY + ri * ((matY - ropeTopY) * 0.34);
            ctx.strokeStyle = ri === 0 ? '#ef4444' : (ri === 1 ? '#f8fafc' : '#3b82f6');
            ctx.lineWidth = 3.8;
            ctx.beginPath();
            ctx.moveTo(W * 0.05, ry);
            ctx.quadraticCurveTo(W * 0.50, ry + rWave * (1 - ri * 0.2), W * 0.95, ry);
            ctx.stroke();
        });

        // Dramatic Spotlight Darkening on Counter / Dempsey / Knockdown!
        if (drawManga > 0 || p.dempseyTimer > 0) {
            ctx.fillStyle = 'rgba(2, 4, 14, 0.34)';
            ctx.fillRect(0, 0, W, H);
        }

        // 3. OPPONENT (Live Main-Game Character OR 3D Photorealistic Boss!)
        const sizeMult = CHAR_SIZE_MULT[opp.charId] || 1.0;
        const ox = W * 0.50 + (e.hitSnapX || 0) + Math.sin(t * 3.8) * (e.state === 'idle' ? 7 : 0);
        const footBaseY = matY + H * (sizeMult >= 1.3 ? 0.18 : 0.14);
        const oy = footBaseY + (e.hitSnapY || 0);
        const osc = 1.0 + (e.lungeZ || 0) * 0.34;
        const baseTargetH = Math.min(H * 0.54, 272);
        const maxCap = sizeMult >= 1.40 ? (H * 0.88) : (H * 0.76);
        const targetH = Math.min(maxCap, baseTargetH * sizeMult) * osc;

        const downProg = e.state === 'down' ? Math.max(0, Math.min(1, e.downAnim || 0)) : 0;
        const fallDir = e.downFallDir || 1;
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        const shRadX = targetH * (sizeMult >= 1.3 ? 0.38 : 0.32) * (1 + downProg * 0.55);
        ctx.beginPath(); ctx.ellipse(ox + fallDir * downProg * 34, footBaseY, shRadX, 13 * Math.min(1.5, sizeMult), 0, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.translate(ox, oy);
        if (e.state === 'down') {
            // 3-STAGE REALISTIC KNOCKDOWN COLLAPSE ANIMATION!
            let fallRot = 0, fallX = 0, fallY = 0, fallSc = 1.0;
            if (downProg < 0.30) {
                const k = downProg / 0.30;
                fallRot = fallDir * (k * 0.44);
                fallX   = fallDir * (k * 26);
                fallY   = -Math.sin(k * Math.PI * 0.5) * 28;
                fallSc  = 1.0 - k * 0.04;
            } else if (downProg < 0.74) {
                const k = (downProg - 0.30) / 0.44;
                const easeIn = k * k;
                fallRot = fallDir * (0.44 + easeIn * 1.12);
                fallX   = fallDir * (26 + easeIn * 44);
                fallY   = -28 * (1 - easeIn) - 30 * easeIn;
                fallSc  = 0.96 - easeIn * 0.10;
            } else {
                const k = (downProg - 0.74) / 0.26;
                const bounce = Math.sin(k * Math.PI) * 14 * (1 - k * 0.5);
                fallRot = fallDir * (1.56 - Math.sin(k * Math.PI) * 0.08);
                fallX   = fallDir * (70 + k * 8);
                fallY   = -32 - bounce;
                fallSc  = 0.86;
            }
            ctx.translate(fallX, fallY);
            ctx.rotate(fallRot);
            ctx.scale(fallSc, fallSc);
        } else if (e.state === 'hit' || e.hitFlash > 0) {
            // Violent recoil snap when punched!
            ctx.rotate((e.hitDir || 1) * (0.18 + (e.hitFlash || 0) * 0.55));
            ctx.scale(1.04, 0.96);
        } else if (e.state === 'telegraph') {
            const mk = e.curMove ? e.curMove.kind : 'straight';
            if (mk === 'right_hook') { ctx.translate(-26, 0); ctx.rotate(-0.16); }
            else if (mk === 'left_hook') { ctx.translate(26, 0); ctx.rotate(0.16); }
            else if (mk === 'upper') { ctx.translate(0, 22); ctx.scale(1.05, 0.92); }
            else if (mk === 'wide_smash') { ctx.scale(1.09, 0.91); }
        }

        if (opp.isOriginal) {
            if (window.BPB_BOSS_RENDERER && typeof window.BPB_BOSS_RENDERER.drawBoss === 'function') {
                window.BPB_BOSS_RENDERER.drawBoss(ctx, opp.charId, targetH, {
                    state: e.state,
                    t,
                    hpRatio: Math.max(0, e.hp / Math.max(1, e.maxHp)),
                    moveKind: e.curMove ? e.curMove.kind : null,
                    skillActive: (e.magmaTimer > 0 || e.gravityTimer > 0),
                    armorStacks: e.scaleArmor || 0,
                    barrierStacks: e.voidBarrier || 0,
                    eclipse: !!e.eclipseAwakened,
                    thunderActive: (e.thunderTimer > 0),
                    aegisStacks: e.aegisStacks || 0,
                    genesis: !!e.genesisAwakened
                });
            } else {
                draw3DBossSprite(ctx, opp.charId, targetH, e.state);
            }
        } else {
            const pose = e.state === 'down' ? 'ko' : (e.state === 'hit' ? 'hit' : (e.state === 'attack' ? 'attack' : (e.state === 'guard' ? 'guard' : 'idle')));
            const eyeSw = opp.eyeSwell ? Math.min(4, Math.floor((1 - e.hp / e.maxHp) * 5)) : 0;
            const liveOk = drawLiveMainChar(ctx, opp.charId, 0, 0, targetH, {
                facing: -1,
                state: pose,
                faceState: e.state === 'hit' ? 'hit' : (e.state === 'attack' || e.state === 'telegraph' ? 'attack' : (e.state === 'down' ? 'ko' : 'normal')),
                attackType: e.state === 'attack' ? 'heavy' : null,
                attackVariant: e.state === 'attack' ? 'heavy' : null,
                attackFrame: e.state === 'attack' ? 9 : 0,
                animTime: t * 60,
                hp: Math.round((e.hp / e.maxHp) * 1000),
                maxHp: 1000,
                eyeSwellLevel: eyeSw,
                isLowHpPinch: (e.hp / e.maxHp) <= 0.35
            });
            if (!liveOk) draw3DBossSprite(ctx, 'orig_iron', targetH, e.state);

            // Guard shield ring on open/closed side for main-game opponents
            if (e.state === 'guard') {
                const gSide = e.guardSide === 'left' ? -30 : 30;
                ctx.strokeStyle = 'rgba(56,189,248,0.88)'; ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.arc(gSide, -targetH * 0.58, 36, 0, Math.PI * 2); ctx.stroke();
            }
        }

        // Low-HP Wear & Hit Flash + Dizzy Stars
        if (e.hitFlash > 0) {
            ctx.fillStyle = `rgba(255,250,210,${(e.hitFlash * 2.2).toFixed(2)})`;
            ctx.beginPath(); ctx.arc((e.hitDir || 1) * -10, -targetH * 0.65, targetH * 0.24, 0, Math.PI * 2); ctx.fill();
        }
        if (e.stunTimer > 0 && e.state !== 'down') {
            for (let k = 0; k < 3; k++) {
                const a = t * 8 + k * (Math.PI * 2 / 3);
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(Math.cos(a) * 36, -targetH * 0.96 + Math.sin(a) * 9, 5, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();

        // 4. TELEGRAPH FLASH & CLEAR DODGE DIRECTION BANNER!
        if (e.state === 'telegraph' && e.curMove) {
            const mk = e.curMove.kind;
            const pulse = 0.5 + 0.5 * Math.sin(t * 32);
            ctx.save();
            const gx = mk === 'right_hook' ? ox - 74 : (mk === 'left_hook' ? ox + 74 : ox);
            const gy = mk === 'upper' ? oy - targetH * 0.30 : oy - targetH * 0.68;
            const rg = ctx.createRadialGradient(gx, gy, 4, gx, gy, 42 + pulse * 16);
            rg.addColorStop(0, '#ffffff');
            rg.addColorStop(0.35, mk === 'wide_smash' ? '#ef4444' : '#fde047');
            rg.addColorStop(1, 'rgba(239,68,68,0)');
            ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(gx, gy, 42 + pulse * 16, 0, Math.PI * 2); ctx.fill();

            const cueY = Math.max(84, Math.min(H * 0.34, oy - targetH - 14));
            const cueTxt = e.curMove.warn
                || (mk === 'right_hook' ? '左からフック!! ▶ 右スウェー or ガード!'
                : (mk === 'left_hook'   ? '右からフック!! ◀ 左スウェー or ガード!'
                : (mk === 'wide_smash'  ? '⬇ 広範囲強打!! 後方回避!!'
                : (mk === 'upper'       ? '⬆ アッパー!! 後方/左右スウェー!'
                : '⚡ ストレート!! ◀左 / 右▶スウェー!'))));
            ctx.font = '900 12px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            const cw = Math.min(W - 24, ctx.measureText(cueTxt).width + 22);
            ctx.fillStyle = mk === 'wide_smash' ? 'rgba(153,27,27,0.92)' : 'rgba(120,53,15,0.90)';
            ctx.strokeStyle = mk === 'wide_smash' ? '#fca5a5' : '#fde047'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect((W - cw) * 0.5, cueY - 13, cw, 24, 999); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef9c3'; ctx.fillText(cueTxt, W * 0.5, cueY + 3);
            ctx.restore();
        }

        // 5. PUNCH SLASH ARCS & EXPANDING SHOCKWAVE IMPACT RINGS!
        for (const arc of drawArcs) {
            const al = Math.max(0, arc.life / arc.maxLife);
            ctx.save();
            ctx.globalAlpha = al;
            ctx.strokeStyle = arc.color; ctx.lineWidth = 10 * al + 2; ctx.lineCap = 'round';
            ctx.beginPath();
            if (arc.kind === 'hook_l')      ctx.arc(W * 0.52, H * 0.46, W * 0.22, Math.PI * 0.82, Math.PI * 1.48);
            else if (arc.kind === 'hook_r') ctx.arc(W * 0.48, H * 0.46, W * 0.22, -Math.PI * 0.48, Math.PI * 0.18);
            else if (arc.kind === 'upper')  { ctx.moveTo(W * 0.54, H * 0.72); ctx.quadraticCurveTo(W * 0.44, H * 0.52, W * 0.50, H * 0.26); }
            else                            { ctx.moveTo(W * 0.50, H * 0.65); ctx.lineTo(W * 0.50, H * 0.36); }
            ctx.stroke();
            ctx.restore();
        }

        for (const r of drawRings) {
            const prog = 1 - (r.life / r.maxLife);
            const rad = 12 + prog * r.maxR;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - prog);
            ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(1.5, (1 - prog) * 9);
            ctx.beginPath(); ctx.arc(r.x * W, r.y * H, rad, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        // 6. GIANT 3D INCOMING ENEMY FIST! (Rushes right past ear or slams into B-PAN!)
        drawIncomingEnemyFist(ctx, W, H, st);

        // 7. OVER-THE-SHOULDER B-PAN FOREGROUND (3D Leather Gloves!)
        drawBPanForeground(ctx, W, H, viewSt, t);

        // 8. Sweat Droplets, Sparks & Manga Radial Speed-Lines!
        for (const pt of drawParticles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            if (pt.sweat) {
                // Elongated flying sweat streak!
                ctx.strokeStyle = pt.color; ctx.lineWidth = pt.r * 0.85; ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(pt.x * W, pt.y * H);
                ctx.lineTo((pt.x - pt.vx * 0.04) * W, (pt.y - pt.vy * 0.04) * H);
                ctx.stroke();
            } else {
                ctx.beginPath(); ctx.arc(pt.x * W, pt.y * H, pt.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        if (st.confetti && st.confetti.length && !isReplay) {
            for (const cf of st.confetti) {
                ctx.save();
                ctx.translate(cf.x * W, cf.y * H);
                ctx.rotate(cf.rot);
                ctx.fillStyle = cf.color;
                ctx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
                ctx.restore();
            }
        }

        if (drawManga > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.65, drawManga * 2.4);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
            for (let i = 0; i < 24; i++) {
                const a = (i / 24) * Math.PI * 2 + (t * 2);
                const r0 = Math.min(W, H) * 0.28;
                const r1 = Math.max(W, H) * 0.78;
                ctx.beginPath();
                ctx.moveTo(W * 0.5 + Math.cos(a) * r0, H * 0.45 + Math.sin(a) * r0);
                ctx.lineTo(W * 0.5 + Math.cos(a) * r1, H * 0.45 + Math.sin(a) * r1);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Floating Callouts
        for (const ft of st.floatTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / 0.42));
            ctx.font = `900 ${ft.size || 18}px "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(2,6,23,0.95)'; ctx.lineWidth = 5;
            ctx.strokeText(ft.text, ft.x * W, ft.y * H);
            ctx.fillStyle = ft.color || '#fef08a';
            ctx.fillText(ft.text, ft.x * W, ft.y * H);
            ctx.restore();
        }

        ctx.restore(); // End camera shake/zoom transform so HUD stays rock-steady!

        // 8.5 BOSS UNIQUE SKILL SCREEN AMBIENCE (Gravity Curse / Magma / Void Eclipse!)
        if (!isReplay && st.phase === 'fight') {
            if (e.gravityTimer > 0) {
                const gv = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
                gv.addColorStop(0, 'rgba(88,28,135,0)');
                gv.addColorStop(1, 'rgba(126,34,206,0.34)');
                ctx.fillStyle = gv; ctx.fillRect(0, 0, W, H);
                ctx.strokeStyle = 'rgba(192,132,252,0.30)'; ctx.lineWidth = 2;
                for (let k = 0; k < 8; k++) {
                    const gx = (k + 0.5) * (W / 8);
                    const gy = ((t * 220 + k * 77) % H);
                    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + 28); ctx.stroke();
                }
            } else if (e.magmaTimer > 0) {
                const mv = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.30, W * 0.5, H * 0.5, Math.max(W, H) * 0.70);
                mv.addColorStop(0, 'rgba(239,68,68,0)');
                mv.addColorStop(1, 'rgba(234,88,12,0.22)');
                ctx.fillStyle = mv; ctx.fillRect(0, 0, W, H);
            } else if (e.thunderTimer > 0) {
                const tv = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.70);
                tv.addColorStop(0, 'rgba(56,189,248,0)');
                tv.addColorStop(1, 'rgba(250,204,21,0.26)');
                ctx.fillStyle = tv; ctx.fillRect(0, 0, W, H);
            } else if (e.genesisAwakened) {
                const gv2 = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.26, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
                gv2.addColorStop(0, 'rgba(254,240,138,0)');
                gv2.addColorStop(1, 'rgba(239,68,68,0.28)');
                ctx.fillStyle = gv2; ctx.fillRect(0, 0, W, H);
            } else if (e.eclipseAwakened) {
                const ev = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.32, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
                ev.addColorStop(0, 'rgba(56,189,248,0)');
                ev.addColorStop(1, 'rgba(220,38,38,0.22)');
                ctx.fillStyle = ev; ctx.fillRect(0, 0, W, H);
            }
        }

        // 9. VISCERAL CONCUSSION DAMAGE / GUARD-BREAK / EXHAUSTION SCREEN VIGNETTE!
        if (p.hitFlash > 0) {
            const al = Math.min(0.65, p.hitFlash * 2.0);
            const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
            vg.addColorStop(0, 'rgba(220,38,38,0)');
            vg.addColorStop(1, `rgba(220,38,38,${al.toFixed(2)})`);
            ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
        } else if (p.guardBreakTimer > 0) {
            ctx.strokeStyle = 'rgba(248,113,113,0.65)'; ctx.lineWidth = 10; ctx.strokeRect(0, 0, W, H);
        } else if (p.stamina <= p.maxStamina * 0.14 && st.phase === 'fight') {
            const pulse = 0.14 + 0.09 * Math.sin(t * 10);
            ctx.strokeStyle = `rgba(239,68,68,${pulse.toFixed(2)})`;
            ctx.lineWidth = 16; ctx.strokeRect(0, 0, W, H);
        }

        // 10. TOP BOXING HUD OR CINEMATIC SLOW-MOTION KO REPLAY OVERLAY!
        if (isReplay) {
            drawKoReplayCinemaOverlay(ctx, W, H, st, t);
        } else {
            drawBoxingHud(ctx, W, H, st, t);
        }

        if (st.phase === 'round_intro') {
            if (st.secretBossIntro && st.round === 1) {
                let wBig = '🚨 WARNING!! 裏ボス降臨!!', wSub = `『${opp.name}』が現れた!!`, wCol = '#38bdf8';
                if (opp.idx === 14) {
                    wBig = '👑 WARNING!! 最終20戦・絶対拳神降臨!!';
                    wSub = `本作最強の拳神『${opp.name}』が立ちはだかる!!`;
                    wCol = '#fde047';
                } else if (opp.idx === 13) {
                    wBig = '⚡ WARNING!! 15戦目・雷帝魔神降臨!!';
                    wSub = `億ボルトの超裏ボス『${opp.name}』が襲来!!`;
                    wCol = '#facc15';
                } else if (opp.idx === 12) {
                    wBig = '🌌 WARNING!! 10戦目・終焉拳神降臨!!';
                    wSub = `深淵の裏ボス『${opp.name}』が現れた!!`;
                    wCol = '#38bdf8';
                }
                const big = st.roundIntroTimer < 0.60 ? 'FIGHT!!' : wBig;
                const sub = st.roundIntroTimer < 0.60 ? `${opp.name} を打ち砕け!!` : wSub;
                drawCenterBanner(ctx, W, H, big, sub, wCol);
            } else {
                const sub = st.roundIntroTimer < 0.65 ? 'FIGHT!!'
                    : (st.isEndless ? `🏆 20人抜き 第${st.endlessMatchNo}/20戦：${opp.name}` : `${opp.name} との激闘!!`);
                drawCenterBanner(ctx, W, H, `ROUND ${st.round}`, sub, st.isEndless ? '#fde047' : '#fde047');
            }
        } else if (st.phase === 'enemy_down') {
            drawCenterBanner(ctx, W, H, `DOWN!!  COUNT ${Math.min(10, Math.floor(st.downCount))}`,
                `相手ダウン ${e.downs} / 3 (3ダウンでTKO勝利!)`, '#4ade80');
        } else if (st.phase === 'player_down') {
            drawPlayerDownOverlay(ctx, W, H, st);
        } else if (st.phase === 'round_end') {
            drawCenterBanner(ctx, W, H, `ROUND ${st.round} 終了!!`, 'セコンド応急回復中… 次のラウンドへ!', '#7dd3fc');
        }

        // Faint Active Stick Guide (ONLY while dragging!)
        if (st.stick && st.stick.active) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.26)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(st.stick.ox, st.stick.oy, 34, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(56,189,248,0.45)';
            ctx.beginPath(); ctx.arc(st.stick.cx, st.stick.cy, 14, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
    }

    function drawBoxingHud(ctx, W, H, st, t) {
        const p = st.player, e = st.enemy, opp = st.opp;
        const pad = 8;
        const sideW = Math.min(W * 0.37, 214);
        const midW = Math.min(W * 0.22, 108);

        ctx.save();
        ctx.fillStyle = 'rgba(6,10,24,0.84)'; ctx.strokeStyle = 'rgba(239,68,68,0.68)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(pad, pad, sideW, 64, 10); ctx.fill(); ctx.stroke();

        const hpPct = Math.max(0, p.hp / p.maxHp);
        const stPct = Math.max(0, p.stamina / p.maxStamina);
        const gdPct = Math.max(0, p.guardHp / p.maxGuardHp);
        const bx = pad + 7, bw = sideW - 14;

        ctx.font = '900 10px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
        ctx.fillStyle = '#fca5a5'; ctx.fillText('🥊 B-PAN', bx, pad + 12);
        ctx.textAlign = 'right'; ctx.fillStyle = '#fde047';
        ctx.fillText('●'.repeat(p.downs) + '○'.repeat(Math.max(0, 3 - p.downs)), pad + sideW - 7, pad + 12);

        ctx.fillStyle = '#1e293b'; ctx.fillRect(bx, pad + 16, bw, 10);
        ctx.fillStyle = hpPct < 0.28 ? '#ef4444' : (hpPct < 0.55 ? '#facc15' : '#22c55e');
        ctx.fillRect(bx, pad + 16, bw * hpPct, 10);

        ctx.fillStyle = '#1e293b'; ctx.fillRect(bx, pad + 30, bw, 9);
        const exh = stPct <= 0.14;
        ctx.fillStyle = exh ? ((Math.sin(t * 16) > 0) ? '#ef4444' : '#f97316') : '#38bdf8';
        ctx.fillRect(bx, pad + 30, bw * stPct, 9);
        ctx.font = '900 8.5px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
        ctx.fillStyle = exh ? '#fef08a' : '#e0f2fe';
        ctx.fillText(exh ? '💦 体力切れ!(鈍化)' : `💨 体力 ${Math.ceil(p.stamina)}`, bx + 3, pad + 37.5);

        ctx.fillStyle = '#1e293b'; ctx.fillRect(bx, pad + 44, bw, 8);
        ctx.fillStyle = p.guardBreakTimer > 0 ? '#ef4444' : (gdPct < 0.30 ? '#fb923c' : '#a78bfa');
        ctx.fillRect(bx, pad + 44, bw * gdPct, 8);
        ctx.fillStyle = '#f3e8ff';
        ctx.fillText(p.guardBreakTimer > 0 ? '💥 ガード崩壊!!' : `🛡️ ガード ${Math.ceil(gdPct * 100)}%`, bx + 3, pad + 51);

        const mx = (W - midW) * 0.5;
        ctx.fillStyle = 'rgba(6,10,24,0.86)'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(mx, pad, midW, 46, 10); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047'; ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.fillText(`ROUND ${st.round}/3`, W * 0.5, pad + 14);
        ctx.fillStyle = st.roundTimer <= 10 ? '#fb7185' : '#ffffff';
        ctx.font = '900 20px "Black Ops One", monospace';
        ctx.fillText(String(Math.ceil(st.roundTimer)).padStart(2, '0'), W * 0.5, pad + 38);
        if (st.isEndless) {
            ctx.fillStyle = 'rgba(120,53,15,0.92)';
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(mx - 10, pad + 50, midW + 20, 18, 999); ctx.fill(); ctx.stroke();
            ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.fillText(`🏆 20人抜き ${st.endlessMatchNo}/20戦`, W * 0.5, pad + 62);
        }

        const rx = W - pad - sideW;
        ctx.fillStyle = 'rgba(6,10,24,0.84)'; ctx.strokeStyle = opp.themeCol || '#38bdf8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(rx, pad, sideW, 50, 10); ctx.fill(); ctx.stroke();

        ctx.textAlign = 'right'; ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#ffffff'; ctx.fillText(opp.name, rx + sideW - 7, pad + 14);
        ctx.textAlign = 'left'; ctx.fillStyle = '#fb7185';
        ctx.fillText('●'.repeat(e.downs) + '○'.repeat(Math.max(0, 3 - e.downs)), rx + 7, pad + 14);

        const eHpPct = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(rx + 7, pad + 20, sideW - 14, 12);
        ctx.fillStyle = eHpPct < 0.28 ? '#ef4444' : (opp.themeCol || '#f97316');
        ctx.fillRect(rx + 7, pad + 20, (sideW - 14) * eHpPct, 12);

        ctx.font = '900 9px "Noto Sans JP", sans-serif'; ctx.textAlign = 'right';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(`HP ${Math.max(0, Math.ceil(e.hp))}/${e.maxHp}`, rx + sideW - 8, pad + 44);

        // BOSS ACTIVE UNIQUE SKILL STATUS BADGE (Below Opponent HP!)
        let skillBadgeTxt = '', skillBadgeCol = '#facc15', skillBadgeBg = 'rgba(15,23,42,0.90)';
        if (e.magmaTimer > 0) {
            skillBadgeTxt = `🔥 獄炎マグマ纏い ${e.magmaTimer.toFixed(1)}s (反撃で鎮火!)`;
            skillBadgeCol = '#fb923c'; skillBadgeBg = 'rgba(124,45,18,0.92)';
        } else if (e.gravityTimer > 0) {
            skillBadgeTxt = `⏳ 重力呪縛 ${e.gravityTimer.toFixed(1)}s (回避で解除!)`;
            skillBadgeCol = '#e879f9'; skillBadgeBg = 'rgba(88,28,135,0.92)';
        } else if (e.scaleArmor > 0) {
            skillBadgeTxt = `🐉 龍鱗アーマー x${e.scaleArmor} (アッパー/反撃で粉砕!)`;
            skillBadgeCol = '#fde047'; skillBadgeBg = 'rgba(12,74,110,0.92)';
        } else if (e.voidBarrier > 0 || e.eclipseAwakened) {
            skillBadgeTxt = e.voidBarrier > 0
                ? `🌌 次元障壁 x${e.voidBarrier}${e.eclipseAwakened ? '・☄️終焉覚醒' : ' (強打/反撃で破壊!)'}`
                : '☄️ 終焉覚醒!! (速度＆威力極限UP!)';
            skillBadgeCol = e.eclipseAwakened ? '#fb7185' : '#38bdf8';
            skillBadgeBg  = e.eclipseAwakened ? 'rgba(127,29,29,0.92)' : 'rgba(30,27,75,0.92)';
        } else if (e.thunderTimer > 0) {
            skillBadgeTxt = `⚡ 神速雷帝＆帯電 ${e.thunderTimer.toFixed(1)}s (回避/強打で放電!)`;
            skillBadgeCol = '#fef08a'; skillBadgeBg = 'rgba(30,58,138,0.94)';
        } else if (e.aegisStacks > 0 || e.genesisAwakened) {
            skillBadgeTxt = e.aegisStacks > 0
                ? `👑 神域イージス x${e.aegisStacks}${e.genesisAwakened ? '・☀️創世真解放' : ' (強打/反撃で粉砕!)'}`
                : '☀️ 創世真解放!! (全能力極限＆吸収!)';
            skillBadgeCol = e.genesisAwakened ? '#fde047' : '#ffffff';
            skillBadgeBg  = e.genesisAwakened ? 'rgba(153,27,27,0.94)' : 'rgba(120,53,15,0.94)';
        }
        let nextRightY = pad + 56;
        if (skillBadgeTxt && st.phase === 'fight') {
            ctx.fillStyle = skillBadgeBg;
            ctx.strokeStyle = skillBadgeCol; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(rx, nextRightY, sideW, 22, 8); ctx.fill(); ctx.stroke();
            ctx.textAlign = 'center';
            ctx.font = '900 9.2px "Noto Sans JP", sans-serif';
            ctx.fillStyle = skillBadgeCol;
            ctx.fillText(skillBadgeTxt, rx + sideW * 0.5, nextRightY + 14);
            nextRightY += 26;
        }

        // COMBINATION ACCELERATION HUD (Below Opponent HP / Skill Badge — zero overlap!)
        const showChain = (p.comboChain >= 1 && p.comboTimer > 0) || p.comboDisplayTimer > 0;
        if (showChain && st.phase === 'fight') {
            const cy = nextRightY;
            const cStage = p.comboDisplayTimer > 0 ? p.comboDisplayStage : p.comboChain;
            const isFin = p.comboDisplayTimer > 0 && p.comboDisplayStage >= 4;
            const colBorder = isFin ? '#ef4444' : (cStage >= 3 ? '#fb923c' : '#fde047');
            const cTxt = p.comboDisplayTimer > 0
                ? p.comboDisplayText
                : `⚡ ${p.comboChain} HIT → 次技コンボ加速!`;

            ctx.fillStyle = isFin ? 'rgba(127,29,29,0.92)' : 'rgba(15,23,42,0.88)';
            ctx.strokeStyle = colBorder; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.roundRect(rx, cy, sideW, 28, 8); ctx.fill(); ctx.stroke();

            ctx.textAlign = 'center';
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.fillStyle = isFin ? '#fef08a' : colBorder;
            ctx.fillText(cTxt, rx + sideW * 0.5, cy + 13);

            // Remaining combo link timer bar
            if (p.comboChain >= 1 && p.comboTimer > 0) {
                const ratio = Math.max(0, Math.min(1, p.comboTimer / (p.comboMaxTimer || 0.54)));
                ctx.fillStyle = '#1e293b'; ctx.fillRect(rx + 8, cy + 19, sideW - 16, 4);
                ctx.fillStyle = colBorder; ctx.fillRect(rx + 8, cy + 19, (sideW - 16) * ratio, 4);
            }
        }
        ctx.restore();
    }

    function drawCenterBanner(ctx, W, H, big, sub, col) {
        ctx.save();
        ctx.fillStyle = 'rgba(3,7,18,0.72)'; ctx.fillRect(0, H * 0.36, W, 94);
        ctx.fillStyle = col; ctx.fillRect(0, H * 0.36, W, 3); ctx.fillRect(0, H * 0.36 + 91, W, 3);
        ctx.textAlign = 'center';
        ctx.font = `900 ${Math.min(34, Math.round(W * 0.075))}px "Black Ops One", "Noto Sans JP", sans-serif`;
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 6;
        ctx.strokeText(big, W * 0.5, H * 0.36 + 48);
        ctx.fillStyle = col; ctx.fillText(big, W * 0.5, H * 0.36 + 48);
        ctx.font = '900 13px "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#ffffff'; ctx.fillText(sub, W * 0.5, H * 0.36 + 76);
        ctx.restore();
    }

    function drawPlayerDownOverlay(ctx, W, H, st) {
        ctx.save();
        ctx.fillStyle = 'rgba(18,4,8,0.80)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.font = `900 ${Math.min(38, Math.round(W * 0.085))}px "Black Ops One", sans-serif`;
        ctx.fillStyle = '#fb7185';
        ctx.fillText(`DOWN!!  COUNT ${Math.min(10, Math.floor(st.downCount))}`, W * 0.5, H * 0.36);

        ctx.font = '900 15px "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('⚡ 画面やボタンを連打して立ち上がれ!!', W * 0.5, H * 0.46);

        const bw = Math.min(W - 60, 280);
        const bx = (W - bw) * 0.5, by = H * 0.52;
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, 22, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.roundRect(bx + 3, by + 3, (bw - 6) * Math.min(1, st.getupProgress), 16, 7); ctx.fill();
        ctx.restore();
    }

    function drawKoReplayCinemaOverlay(ctx, W, H, st, t) {
        ctx.save();
        const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.70);
        vg.addColorStop(0, 'rgba(254,240,138,0.04)');
        vg.addColorStop(1, 'rgba(4,4,12,0.52)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

        const barH = Math.max(38, Math.round(H * 0.12));
        ctx.fillStyle = '#03040a';
        ctx.fillRect(0, 0, W, barH);
        ctx.fillRect(0, H - barH, W, barH);
        ctx.fillStyle = 'rgba(250,204,21,0.72)';
        ctx.fillRect(0, barH - 2, W, 2);
        ctx.fillRect(0, H - barH, W, 2);

        const blink = Math.sin(t * 10) > -0.2;
        if (blink) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(20, barH * 0.5, 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.font = '900 13px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('🎬 KO REPLAY  •  0.28x SLOW MOTION', 34, barH * 0.5);

        ctx.textAlign = 'center';
        ctx.font = '900 13px "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#ffffff';
        const finTxt = st.finishMoveName ? `🔥 決まり手：${st.finishMoveName}` : '🔥 KNOCKOUT FINISHING BLOW!!';
        ctx.fillText(finTxt, W * 0.5, H - barH * 0.58);

        const prog = Math.min(1, st.koReplayIdx / Math.max(1, st.koReplayFrames.length));
        const pw = Math.min(W - 40, 260);
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect((W - pw) * 0.5, H - barH * 0.25, pw, 4);
        ctx.fillStyle = '#facc15'; ctx.fillRect((W - pw) * 0.5, H - barH * 0.25, pw * prog, 4);
        ctx.restore();
    }

    window.BPB_RENDERER = {
        renderRing,
        drawHeroPortrait,
        drawOpponentPortrait
    };
})();
