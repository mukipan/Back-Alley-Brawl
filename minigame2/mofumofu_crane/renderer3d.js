// ============================================================================
// 路地裏UFOキャッチャー!! 3D — Three.js (r147) 5機種3D筐体＆360°フィギュア鑑賞
// ・renderFighter + 512x640自動バウンディングボックス補正で魔王ラセツ含む全36種を全身描画！
// ・落下予測アシスト廃止＆台を支点とした左右視点移動（左側面〜正面〜右側面）！
// ============================================================================
(function () {
    'use strict';

    const D = window.MC_DATA;
    const C = D.CAB;

    // =========================================================================
    // 1. Full-Body Authentic Main-Game Character Baker (Auto Tight-BBox Fit!)
    // =========================================================================
    const fighterCache = {};
    const charCanvasCache = {};
    const threeTexCache = {};
    let scratchCv = null;
    let scratchCtx = null;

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

    function ensureFullDummy(charId) {
        if (!fighterCache[charId]) {
            const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
            fighterCache[charId] = {
                id: charId, name: charId, isP1: true,
                x: 0, y: gY, vx: 0, vy: 0, facing: 1,
                hp: 1000, maxHp: 1000, displayHp: 1000, meter: 0,
                state: 'idle', _trueState: 'idle', faceState: 'normal',
                stateTimer: 0, animTime: 10,
                attackType: null, attackVariant: null, attackFrame: 0,
                isGrounded: true, isLowHpPinch: false,
                auraId: 'none', afterimages: [], customState: {}, eyeSwellLevel: 0,
                invincibleTimer: 0, guardStunTimer: 0, buriedTimer: 0, freezeTimer: 0, burnTimer: 0,
                timeStopTimer: 0, zeroGravityTimer: 0, dizzyTimer: 0, isDashing: false, dashDir: 0,
                isInvisible: false, isFlying: false, knockdownLanded: false,
                wakeupType: null, wakeupTimer: 0, justLinkFlashTimer: 0, commandFlashTimer: 0,
                _hairSpringAngle: 0, trafficColor: 'red'
            };
        }
        return fighterCache[charId];
    }

    // =========================================================================
    // 1B. Authentic 『魔界サウナ村』 Special Figure Renderers:
    //     - `aiki_pants`: AIKI in Strawberry-Pattern Boxers & Bulging Eyes (出目金MAX!)
    //     - `aiki_kiss` : AIKI (Golden Armor) & Princess Ending Kiss Scene with 💋 & Hearts!
    // =========================================================================
    let fallbackPrincessImg = null;
    function getMakaiPrincessImg() {
        try {
            if (window.MAKAI_SPRITE_IMGS && window.MAKAI_SPRITE_IMGS.princess) {
                const pi = window.MAKAI_SPRITE_IMGS.princess.idle || window.MAKAI_SPRITE_IMGS.princess.happy;
                if (pi) return pi;
            }
            if (window.MAKAI_SPRITE_DATA && window.MAKAI_SPRITE_DATA.princess) {
                if (!fallbackPrincessImg) {
                    const src = window.MAKAI_SPRITE_DATA.princess.idle || window.MAKAI_SPRITE_DATA.princess.happy;
                    if (src) {
                        fallbackPrincessImg = new Image();
                        fallbackPrincessImg.src = src;
                    }
                }
                return fallbackPrincessImg;
            }
        } catch (_) {}
        return null;
    }

    function drawAikiMakaiFigure(ctx, cx, by, sc, opts) {
        const o = opts || {};
        const isArmored = (o.armor || 0) >= 1;
        const isGold = (o.armor || 0) >= 3;
        const isKiss = !!o.isEndingKiss;
        const facing = o.facing !== undefined ? o.facing : 1;

        let hipX = isKiss ? 4 : 0;
        let hipY = -98;
        let torsoLean = isKiss ? 0.16 : 0.05;
        let lFootX = isKiss ? -20 : -24, lFootY = -6;
        let rFootX = isKiss ? 22 : 26, rFootY = -6;
        let lHandX = isKiss ? 14 : -14, lHandY = isKiss ? -126 : -146;
        let rHandX = isKiss ? 28 : 34,  rHandY = isKiss ? -124 : -154;

        const sinT = Math.sin(torsoLean), cosT = Math.cos(torsoLean);
        const toWorld = (lx, ly) => ({ x: hipX + lx * cosT - ly * sinT, y: hipY + lx * sinT + ly * cosT });
        const lSh = toWorld(-14, -62), rSh = toWorld(14, -62);

        const ik = (x1, y1, x2, y2, l1, l2, bend, kind) =>
            (typeof window.solveIK === 'function') ? window.solveIK(x1, y1, x2, y2, l1, l2, bend, kind) : { jx: (x1 + x2) * 0.5, jy: (y1 + y2) * 0.5 };
        const limb = (x1, y1, x2, y2, r1, r2, fill, stroke) => {
            if (typeof window.drawRoundedLimb === 'function') window.drawRoundedLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke);
            else { ctx.save(); ctx.strokeStyle = fill; ctx.lineWidth = r1 + r2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore(); }
        };

        const armorLight  = isGold ? '#fef08a' : '#f1f5f9';
        const armorMid    = isGold ? '#eab308' : '#94a3b8';
        const armorDark   = isGold ? '#a16207' : '#475569';
        const armorStroke = isGold ? '#451a03' : '#0f172a';
        const capeCol     = isGold ? '#dc2626' : '#2563eb';
        const capeDark    = isGold ? '#7f1d1d' : '#1e3a8a';

        ctx.save();
        ctx.translate(cx, by);
        ctx.scale(facing * sc * 1.12, sc);

        // 1. Crimson Knight Cape (when armored)
        if (isArmored) {
            const shBack = toWorld(-16, -66);
            ctx.save();
            const cg = ctx.createLinearGradient(shBack.x, shBack.y, shBack.x - 52, hipY + 28);
            cg.addColorStop(0, capeCol); cg.addColorStop(1, capeDark);
            ctx.fillStyle = cg; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(shBack.x, shBack.y);
            ctx.quadraticCurveTo(shBack.x - 32, shBack.y + 32, shBack.x - 46, Math.min(-6, hipY + 30));
            ctx.lineTo(shBack.x - 16, Math.min(-6, hipY + 24));
            ctx.lineTo(shBack.x + 8, shBack.y + 10);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        // 2. Arms helper & Back Arm
        const drawArm = (sx, sy, hx, hy, isFront) => {
            const el = ik(sx, sy, hx, hy, 33, 33, 1, 'arm');
            if (isArmored) {
                limb(sx, sy, el.jx, el.jy, 11.5, 9.5, isFront ? armorMid : armorDark, armorStroke);
                limb(el.jx, el.jy, hx, hy, 9.5, 7.8, isFront ? armorLight : armorMid, armorStroke);
                ctx.fillStyle = armorLight; ctx.strokeStyle = armorStroke; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(el.jx, el.jy, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = isFront ? armorLight : armorMid;
                ctx.beginPath(); ctx.arc(hx, hy, 7.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.ellipse(sx, sy - 2, 13.5, 10.5, isFront ? 0.25 : -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
                const skinCol = isFront ? '#efc19e' : '#d59f79', skinStroke = '#7c4a2d';
                limb(sx, sy, el.jx, el.jy, 10.6, 8.8, skinCol, skinStroke);
                limb(el.jx, el.jy, hx, hy, 8.6, 6.6, skinCol, skinStroke);
                ctx.fillStyle = skinCol; ctx.strokeStyle = skinStroke; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.arc(hx, hy, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        };
        drawArm(lSh.x, lSh.y, lHandX, lHandY, false);

        // 3. Legs + Iconic Strawberry-Pattern Boxer Shorts!
        const lKnee = ik(hipX - 9, hipY, lFootX, lFootY, 48, 46, 1, 'leg');
        const rKnee = ik(hipX + 9, hipY, rFootX, rFootY, 48, 46, 1, 'leg');

        const drawStrawberry = (sx, sy, r) => {
            const rad = r || 2.9;
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#22c55e'; ctx.fillRect(sx - rad * 0.5, sy - rad * 1.4, rad, rad * 0.65);
        };

        const drawShortsLeg = (hx, hy, kx, ky, isFront) => {
            const ang = Math.atan2(ky - hy, kx - hx);
            const len = Math.hypot(kx - hx, ky - hy);
            const cuffLen = Math.min(31, len * 0.64);
            ctx.save();
            ctx.translate(hx, hy); ctx.rotate(ang);
            ctx.fillStyle = isFront ? '#f8fafc' : '#dde3ea';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.85;
            ctx.beginPath();
            ctx.moveTo(-4, -14.8); ctx.lineTo(cuffLen, -13.6);
            ctx.quadraticCurveTo(cuffLen + 2.5, 0, cuffLen, 13.6);
            ctx.lineTo(-4, 14.8); ctx.quadraticCurveTo(-8, 0, -4, -14.8);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(cuffLen - 3.5, -12.5); ctx.lineTo(cuffLen - 3.5, 12.5); ctx.stroke();
            drawStrawberry(cuffLen * 0.36, -4.5, 2.8);
            drawStrawberry(cuffLen * 0.72, 4.8, 2.7);
            ctx.restore();
        };

        const drawLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
            if (isArmored) {
                limb(hx, hy, kx, ky, 13.8, 10.5, isFront ? armorMid : armorDark, armorStroke);
                limb(kx, ky, fx, fy, 10.8, 8.2, isFront ? armorLight : armorMid, armorStroke);
                ctx.fillStyle = armorLight; ctx.strokeStyle = armorStroke; ctx.lineWidth = 1.7;
                ctx.beginPath(); ctx.ellipse(kx + 2, ky, 8.2, 6.8, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = isFront ? armorMid : armorDark;
                ctx.beginPath(); ctx.roundRect(fx - 10, fy - 7, 29, 11, [4, 7, 3, 3]); ctx.fill(); ctx.stroke();
                ctx.fillStyle = armorLight; ctx.fillRect(fx - 6, fy - 5, 16, 3);
            } else {
                const skinCol = isFront ? '#efc19e' : '#d59f79', skinStroke = '#7c4a2d';
                limb(hx, hy, kx, ky, 12.8, 9.5, skinCol, skinStroke);
                limb(kx, ky, fx, fy, 9.4, 7.0, skinCol, skinStroke);
                ctx.fillStyle = skinCol; ctx.strokeStyle = skinStroke; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(fx - 8, fy - 4, 24, 9, [3, 6, 3, 3]); ctx.fill(); ctx.stroke();
                drawShortsLeg(hx, hy, kx, ky, isFront);
            }
        };

        drawLeg(hipX - 9, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
        if (isArmored) drawLeg(hipX + 9, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

        // 4. Torso & Head
        ctx.save();
        ctx.translate(hipX, hipY);
        ctx.rotate(torsoLean);
        if (isArmored) {
            ctx.fillStyle = '#334155'; ctx.strokeStyle = armorStroke; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-19, -4, 38, 17, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = armorMid;
            ctx.beginPath(); ctx.roundRect(-20, -6, 13, 18, 3); ctx.roundRect(-6, -6, 12, 18, 3); ctx.roundRect(7, -6, 13, 18, 3); ctx.fill(); ctx.stroke();
            const plateG = ctx.createLinearGradient(-22, -74, 22, -2);
            plateG.addColorStop(0, armorLight); plateG.addColorStop(0.45, armorMid); plateG.addColorStop(1, armorDark);
            ctx.fillStyle = plateG; ctx.strokeStyle = armorStroke; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-22, -68); ctx.quadraticCurveTo(0, -76, 22, -68); ctx.quadraticCurveTo(24, -46, 18, -24);
            ctx.lineTo(17, -4); ctx.lineTo(-17, -4); ctx.lineTo(-18, -24); ctx.quadraticCurveTo(-24, -46, -22, -68);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = armorLight; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, -10); ctx.stroke();
            ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#291507'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-18, -11, 36, 7, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.fillRect(-4, -10, 8, 5);
        } else {
            const chestG = ctx.createLinearGradient(-20, -72, 20, 0);
            chestG.addColorStop(0, '#f6cfb0'); chestG.addColorStop(0.55, '#efc19e'); chestG.addColorStop(1, '#d39772');
            ctx.fillStyle = chestG; ctx.strokeStyle = '#7c4a2d'; ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-20, -68); ctx.quadraticCurveTo(0, -74, 20, -68); ctx.quadraticCurveTo(21, -48, 16.5, -26);
            ctx.lineTo(15.5, -2); ctx.lineTo(-15.5, -2); ctx.lineTo(-16.5, -26); ctx.quadraticCurveTo(-21, -48, -20, -68);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = 'rgba(138, 78, 46, 0.65)'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-15, -48); ctx.quadraticCurveTo(-7, -43, -1, -47);
            ctx.moveTo(15, -48);  ctx.quadraticCurveTo(7, -43, 1, -47);
            ctx.moveTo(0, -45); ctx.lineTo(0, -12); ctx.moveTo(-8, -34); ctx.lineTo(8, -34); ctx.moveTo(-7, -23); ctx.lineTo(7, -23);
            ctx.stroke();

            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.85;
            ctx.beginPath();
            ctx.moveTo(-17, -10); ctx.lineTo(17, -10); ctx.quadraticCurveTo(18, 4, 12, 11);
            ctx.quadraticCurveTo(0, 14, -12, 11); ctx.quadraticCurveTo(-18, 4, -17, -10);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            drawStrawberry(-3, 2, 2.8);
            drawStrawberry(7, -2, 2.6);
        }

        const headLocalX = 2, headLocalY = -75, headScale = 0.80;
        const faceSt = isKiss ? 'win' : (isArmored ? 'normal' : 'hit');
        if (typeof window.drawRealisticHead === 'function') {
            window.drawRealisticHead(ctx, 'aiki', headLocalX, headLocalY, headScale, false, {
                faceState: faceSt,
                isLowHp: !isArmored,
                hairSway: 0,
                eyeSwellLevel: (!isArmored && !isKiss) ? 4 : 0,
                isSuperLaser: false
            });
        }
        if (isArmored) {
            ctx.save();
            ctx.translate(headLocalX, headLocalY - 22);
            ctx.scale(headScale, headScale);
            const helmG = ctx.createLinearGradient(-22, -32, 22, 0);
            helmG.addColorStop(0, armorLight); helmG.addColorStop(0.5, armorMid); helmG.addColorStop(1, armorDark);
            ctx.fillStyle = helmG; ctx.strokeStyle = armorStroke; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(0, -10, 23, Math.PI * 1.06, Math.PI * 1.96);
            ctx.lineTo(18, -14); ctx.quadraticCurveTo(0, -24, -22, -12); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = capeCol; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-4, -33); ctx.quadraticCurveTo(-24, -44, -30, -24);
            ctx.quadraticCurveTo(-16, -24, -6, -28); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }
        if (isKiss) {
            ctx.fillStyle = 'rgba(244, 114, 182, 0.62)';
            ctx.beginPath(); ctx.ellipse(headLocalX + 10, headLocalY - 12, 6, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        } else if (!isArmored) {
            // Iconic panicked sweat drops around flustered underwear AIKI!
            ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 1.2;
            [[-28, -96], [26, -104]].forEach(([sx, sy]) => {
                ctx.beginPath(); ctx.moveTo(sx, sy - 7); ctx.quadraticCurveTo(sx + 5, sy + 2, sx, sy + 6); ctx.quadraticCurveTo(sx - 5, sy + 2, sx, sy - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
            });
        }
        ctx.restore(); // end torso

        if (!isArmored) {
            drawLeg(hipX + 9, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);
            ctx.save();
            ctx.translate(hipX, hipY); ctx.rotate(torsoLean);
            ctx.fillStyle = '#e11d48'; ctx.strokeStyle = '#881337'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(-17.5, -11.5, 35, 6.2, 2.5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(-15, -10.5, 30, 1.8);
            ctx.restore();
        }
        drawArm(rSh.x, rSh.y, rHandX, rHandY, true);
        ctx.restore();
    }

    function drawAikiKissEndingScene(ctx, centerX, footY, sc) {
        ctx.save();
        ctx.translate(centerX, footY);
        ctx.scale(sc, sc);

        // Romantic glowing rose-gold backdrop aura behind the kissing couple!
        const aura = ctx.createRadialGradient(0, -108, 16, 0, -108, 148);
        aura.addColorStop(0, 'rgba(244, 114, 182, 0.56)');
        aura.addColorStop(0.55, 'rgba(250, 204, 21, 0.24)');
        aura.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(0, -108, 148, 0, Math.PI * 2); ctx.fill();

        // 1. Left: Golden-Armored AIKI leaning gently right to kiss!
        drawAikiMakaiFigure(ctx, -44, 0, 0.88, { armor: 3, isEndingKiss: true, facing: 1 });

        // 2. Right: The Princess from `aiki_makai/sprites.js` leaning gently left to kiss!
        const pImg = getMakaiPrincessImg();
        ctx.save();
        ctx.translate(46, 0);
        ctx.translate(-12, 0);
        ctx.rotate(-0.14);
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
            const dh = 186;
            const dw = dh * (pImg.naturalWidth / pImg.naturalHeight);
            ctx.drawImage(pImg, -dw * 0.5, -dh + 6, dw, dh);
        } else {
            // Graceful fallback Princess silhouette (until sprites.js decodes)
            const dg = ctx.createLinearGradient(0, -165, 0, 0);
            dg.addColorStop(0, '#fbcfe8'); dg.addColorStop(1, '#db2777');
            ctx.fillStyle = dg; ctx.strokeStyle = '#831843'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(-14, -124); ctx.lineTo(14, -124); ctx.lineTo(38, 0); ctx.lineTo(-38, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(0, -148, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fed7aa'; ctx.beginPath(); ctx.arc(-4, -146, 15, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(-12, -166); ctx.lineTo(-6, -182); ctx.lineTo(0, -170); ctx.lineTo(6, -182); ctx.lineTo(12, -166); ctx.closePath(); ctx.fill();
        }
        // Cute pink blush on Princess's cheek
        ctx.fillStyle = 'rgba(244, 114, 182, 0.62)';
        ctx.beginPath(); ctx.ellipse(-14, -138, 8.5, 5.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // 3. Iconic Kiss Mark `💋` & Floating Hearts Shower right above them!
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '38px sans-serif';
        ctx.fillText('💋', 0, -196);

        const hearts = [
            [-64, -182, 22, '#f43f5e'],
            [ 64, -178, 24, '#f472b6'],
            [-36, -218, 18, '#fef08a'],
            [ 38, -214, 20, '#f43f5e'],
            [-84, -132, 17, '#f472b6'],
            [ 82, -126, 18, '#fef08a']
        ];
        hearts.forEach(([hx, hy, sz, col]) => {
            ctx.fillStyle = col;
            ctx.font = `${sz}px sans-serif`;
            ctx.fillText('♥', hx, hy);
        });

        ctx.restore();
    }

    function renderCharOntoCanvas(ctx, charId, footX, footY, sc, opts) {
        if (charId === 'aiki_pants') {
            drawAikiMakaiFigure(ctx, footX, footY, sc * 1.45, { armor: 0, isEndingKiss: false, facing: 1 });
            return true;
        }
        if (charId === 'aiki_kiss') {
            drawAikiKissEndingScene(ctx, footX, footY, sc * 1.25);
            return true;
        }
        const o = opts || {};
        const d = ensureFullDummy(charId);
        const gY = (typeof window.GROUND_Y === 'number') ? window.GROUND_Y : 456;
        d.x = 0; d.y = gY;
        d.facing = o.facing !== undefined ? o.facing : 1;
        d.state = o.state || 'idle';
        d._trueState = d.state;
        d.faceState = o.faceState || 'normal';
        d.hp = o.hp !== undefined ? o.hp : 1000;
        d.maxHp = 1000;
        d.isLowHpPinch = d.hp <= 350;
        d.animTime = Math.floor(o.animTime !== undefined ? o.animTime : (window.frameCounter || 10));
        d.customState = o.customState || {};
        d.auraId = 'none';
        window.equippedAuraId = 'none';

        // Primary path: official main-game full-body `renderFighter(d, ctx)` (draws body + head + horns + cape!)
        if (typeof window.renderFighter === 'function') {
            ctx.save();
            ctx.translate(footX, footY);
            ctx.scale(sc, sc);
            ctx.translate(0, -gY);
            try {
                window.renderFighter(d, ctx);
                ctx.restore();
                return true;
            } catch (_) {
                ctx.restore();
            }
        }

        const fn = getBodyRenderer(charId);
        if (!fn) return false;
        ctx.save();
        ctx.translate(footX, footY);
        ctx.scale(d.facing * sc, sc);
        try {
            fn.call(d, ctx);
            ctx.restore();
            return true;
        } catch (_) {
            ctx.restore();
            return false;
        }
    }

    // Auto-fits ANY character height/width (including gigantic 魔王ラセツ `maou`!) cleanly into 256x256!
    function getPrizeArtCanvas(charId, isGold, runTime) {
        const key = `${charId}_${isGold ? 'g' : 'n'}`;
        let entry = charCanvasCache[key];
        if (entry && (charId === 'kinokobaa' || charId === 'aiki_kiss') && entry.bakedAt < 0.7 && (runTime || 0) >= 0.7) {
            delete charCanvasCache[key];
            if (threeTexCache[key]) { threeTexCache[key].dispose(); delete threeTexCache[key]; }
            entry = null;
        }
        if (entry) return entry.canvas;

        // Huge 512x640 scratch buffer (foot at y=560 -> 620px+ of headroom above feet!)
        if (!scratchCv) {
            scratchCv = document.createElement('canvas');
            scratchCv.width = 512; scratchCv.height = 640;
            scratchCtx = scratchCv.getContext('2d', { willReadFrequently: true });
        }
        scratchCtx.clearRect(0, 0, 512, 640);
        // Clip gently just below foot line so ground shadow ellipse doesn't skew bounding box
        scratchCtx.save();
        scratchCtx.beginPath();
        scratchCtx.rect(0, 0, 512, 566);
        scratchCtx.clip();
        renderCharOntoCanvas(scratchCtx, charId, 256, 560, 0.90, { facing: 1, state: 'idle', animTime: 10 });
        scratchCtx.restore();

        // Scan exact tight bounding box (ignoring low-alpha ground shadow <= 112!)
        let minX = 512, minY = 640, maxX = -1, maxY = -1;
        try {
            const imgD = scratchCtx.getImageData(0, 0, 512, 568).data;
            for (let y = 0; y < 568; y += 2) {
                const rowOff = y * 512 * 4;
                for (let x = 0; x < 512; x += 2) {
                    const a = imgD[rowOff + x * 4 + 3];
                    if (a > 112) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
        } catch (_) {}

        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        if (g) {
            if (maxX > minX && maxY > minY) {
                const pad = 6;
                const sx = Math.max(0, minX - pad);
                const sy = Math.max(0, minY - pad);
                const sw = Math.min(512 - sx, (maxX - minX) + pad * 2);
                const sh = Math.min(568 - sy, (maxY - minY) + pad * 2);
                const targetMax = 228;
                const scale = Math.min(targetMax / sw, targetMax / sh);
                const dw = sw * scale, dh = sh * scale;
                const dx = (256 - dw) * 0.5;
                const dy = (256 - dh) * 0.5;
                g.drawImage(scratchCv, sx, sy, sw, sh, dx, dy, dw, dh);
            } else {
                renderCharOntoCanvas(g, charId, 128, 232, 0.80, { facing: 1, state: 'idle', animTime: 10 });
            }

            if (isGold) {
                g.globalCompositeOperation = 'source-atop';
                const gg = g.createLinearGradient(0, 0, 256, 256);
                gg.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
                gg.addColorStop(0.45, 'rgba(250, 204, 21, 0.66)');
                gg.addColorStop(1, 'rgba(180, 83, 9, 0.74)');
                g.fillStyle = gg;
                g.fillRect(0, 0, 256, 256);
                g.globalCompositeOperation = 'source-over';
            }
        }
        entry = { canvas: c, bakedAt: runTime || 0 };
        charCanvasCache[key] = entry;
        return c;
    }

    function getPrizeCharTexture(charId, isGold, runTime) {
        const key = `${charId}_${isGold ? 'g' : 'n'}`;
        if (threeTexCache[key]) return threeTexCache[key];
        const canvas = getPrizeArtCanvas(charId, isGold, runTime);
        const tex = new THREE.CanvasTexture(canvas);
        if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        threeTexCache[key] = tex;
        return tex;
    }

    function makeBoxFaceTexture(def, runTime) {
        const rar = D.RARITIES[def.rarity] || D.RARITIES.SR;
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        const bg = g.createLinearGradient(0, 0, 256, 256);
        bg.addColorStop(0, rar.bg);
        bg.addColorStop(0.5, '#1e1b4b');
        bg.addColorStop(1, '#09090f');
        g.fillStyle = bg; g.fillRect(0, 0, 256, 256);

        g.fillStyle = 'rgba(255, 255, 255, 0.14)';
        g.strokeStyle = rar.border; g.lineWidth = 6;
        g.beginPath(); g.roundRect(14, 14, 228, 228, 16); g.fill(); g.stroke();

        const rg = g.createRadialGradient(128, 128, 12, 128, 128, 108);
        rg.addColorStop(0, 'rgba(254, 240, 138, 0.32)'); rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = rg; g.fillRect(16, 16, 224, 224);

        const art = getPrizeArtCanvas(def.charId, def.shape === 'gold', runTime);
        if (art) g.drawImage(art, 20, 16, 216, 216);

        g.fillStyle = rar.color;
        g.beginPath(); g.roundRect(22, 22, 62, 30, 8); g.fill();
        g.fillStyle = '#09090b'; g.font = '900 20px "Black Ops One", sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(rar.label, 53, 38);

        g.fillStyle = 'rgba(9, 9, 15, 0.84)';
        g.fillRect(18, 206, 220, 32);
        g.fillStyle = '#fef9c3'; g.font = '900 15px "Noto Sans JP", sans-serif';
        g.fillText(def.name, 128, 222, 206);

        const tex = new THREE.CanvasTexture(c);
        if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
        tex.needsUpdate = true;
        return tex;
    }

    // =========================================================================
    // 2. Hybrid Sculpted 3D Prize Builders (Cabinet + Showcase + D-Ring Attachment!)
    // =========================================================================
    function buildPrize3DMesh(def, mode, runTime, withDRing, forceBox, boxDims) {
        const rar = D.RARITIES[def.rarity] || D.RARITIES.N;
        const grp = new THREE.Group();
        const isShowcase = (mode === 'showcase_standee' || mode === 'showcase_box');

        // A0. SSR Full-Color 3D Memorial Diorama (`aiki_kiss` — Golden Pedestal + Full-Color Couple + 3D Floating Hearts!)
        if (def.shape === 'diorama' && !forceBox) {
            const r = isShowcase ? 1.10 : (def.r || 0.66);
            const goldMat = new THREE.MeshStandardMaterial({
                color: 0xffd700, metalness: 0.88, roughness: 0.22,
                emissive: 0x451a03, emissiveIntensity: 0.20
            });
            const roseMat = new THREE.MeshStandardMaterial({
                color: 0xf472b6, metalness: 0.45, roughness: 0.25,
                emissive: 0xbe185d, emissiveIntensity: 0.42
            });

            // Tiered Luxury 24K Gold & Rose-Pink Memorial Pedestal
            const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 1.04, r * 0.34, 28), goldMat);
            base.position.y = -r * 0.76;
            grp.add(base);
            const pinkRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.90, r * 0.065, 10, 32), roseMat);
            pinkRim.rotation.x = Math.PI * 0.5;
            pinkRim.position.y = -r * 0.58;
            grp.add(pinkRim);

            // Crystal-Clear Rounded Arch Backdrop Frame behind the Kissing Couple!
            const archMat = new THREE.MeshPhysicalMaterial({
                color: 0xfce7f3, transparent: true, opacity: 0.28,
                roughness: 0.08, metalness: 0.12, clearcoat: 1.0
            });
            const archBack = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, r * 0.16, 28), archMat);
            archBack.rotation.x = Math.PI * 0.5;
            archBack.position.y = r * 0.16;
            grp.add(archBack);

            const goldHalo = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.07, 12, 34), goldMat);
            goldHalo.position.y = r * 0.16;
            grp.add(goldHalo);

            // Full-Color Front & Back Kissing Couple Art!
            const kTex = getPrizeCharTexture(def.charId, false, runTime);
            const artMat = new THREE.MeshStandardMaterial({
                map: kTex, transparent: true, alphaTest: 0.05,
                roughness: 0.22, metalness: 0.06, side: THREE.DoubleSide
            });
            const fPlane = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.72, r * 1.72), artMat);
            fPlane.position.set(0, r * 0.14, r * 0.105);
            grp.add(fPlane);
            const bPlane = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.72, r * 1.72), artMat);
            bPlane.position.set(0, r * 0.14, -r * 0.105);
            bPlane.rotation.y = Math.PI;
            grp.add(bPlane);

            // 3D Glossy Pink & Gold Hearts floating around the Memorial Diorama!
            const heartMatA = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.5, roughness: 0.2 });
            const heartMatB = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xeab308, emissiveIntensity: 0.5, roughness: 0.2 });
            const orbPts = [
                [-0.86, 0.88,  0.30, heartMatA],
                [ 0.86, 0.82, -0.25, heartMatA],
                [ 0.00, 1.24,  0.00, heartMatB],
                [-0.95, 0.12, -0.32, heartMatB],
                [ 0.94, 0.18,  0.32, heartMatA]
            ];
            orbPts.forEach(([ox, oy, oz, mt]) => {
                const gem = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.14, 0), mt);
                gem.position.set(ox * r, oy * r, oz * r);
                grp.add(gem);
            });
            return grp;
        }

        // A. SSR — 24K Pure Gold Trophy Statue (unless placed inside a Collector's Box on Bridge/Ring!)
        if (def.shape === 'gold' && !forceBox) {
            const r = isShowcase ? 1.05 : (def.r || 0.62);
            const goldMat = new THREE.MeshStandardMaterial({
                color: 0xffd700, metalness: 0.90, roughness: 0.20,
                emissive: 0x451a03, emissiveIntensity: 0.22
            });
            const darkGoldMat = new THREE.MeshStandardMaterial({
                color: 0xb45309, metalness: 0.85, roughness: 0.28
            });
            const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.80, r * 0.96, r * 0.36, 24), darkGoldMat);
            base.position.y = -r * 0.72;
            grp.add(base);
            const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, r * 0.08, 12, 28), goldMat);
            rim.rotation.x = Math.PI * 0.5;
            rim.position.y = -r * 0.54;
            grp.add(rim);

            const coinBody = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, r * 0.26, 28), goldMat);
            coinBody.rotation.x = Math.PI * 0.5;
            coinBody.position.y = r * 0.14;
            grp.add(coinBody);

            const laurel = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, r * 0.09, 12, 32), goldMat);
            laurel.position.y = r * 0.14;
            grp.add(laurel);

            // Full-Body 24K Embossed Character Art (Auto-fitted head to toe!)
            const gTex = getPrizeCharTexture(def.charId, true, runTime);
            const artMat = new THREE.MeshStandardMaterial({
                map: gTex, transparent: true, alphaTest: 0.06,
                metalness: 0.62, roughness: 0.26, side: THREE.DoubleSide
            });
            const fPlane = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.56, r * 1.56), artMat);
            fPlane.position.set(0, r * 0.14, r * 0.155);
            grp.add(fPlane);
            const bPlane = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.56, r * 1.56), artMat);
            bPlane.position.set(0, r * 0.14, -r * 0.155);
            bPlane.rotation.y = Math.PI;
            grp.add(bPlane);

            const crown = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.20, 0), new THREE.MeshStandardMaterial({
                color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.15
            }));
            crown.position.y = r * 1.18;
            grp.add(crown);
            return grp;
        }

        // B. SR (or any forced Bridge/Ring Box!) — Acrylic Standee (Showcase) OR Luxury Collector's Box (+ D-Ring!)
        if (def.shape === 'box' || forceBox) {
            if (mode === 'showcase_standee') {
                const baseMat = new THREE.MeshStandardMaterial({
                    color: rar.bgHex, metalness: 0.55, roughness: 0.25,
                    emissive: rar.hex, emissiveIntensity: 0.28
                });
                const standBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.22, 32), baseMat);
                standBase.position.y = -1.05;
                grp.add(standBase);

                const neonRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 10, 36), new THREE.MeshBasicMaterial({ color: rar.hex }));
                neonRing.rotation.x = Math.PI * 0.5;
                neonRing.position.y = -0.94;
                grp.add(neonRing);

                const acrylicMat = new THREE.MeshPhysicalMaterial({
                    color: 0xe0f2fe, transparent: true, opacity: 0.34,
                    roughness: 0.08, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05
                });
                const slab = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.04, 0.16), acrylicMat);
                slab.position.y = 0.06;
                grp.add(slab);

                const edgeLines = new THREE.LineSegments(
                    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.90, 2.06, 0.17)),
                    new THREE.LineBasicMaterial({ color: rar.hex })
                );
                edgeLines.position.y = 0.06;
                grp.add(edgeLines);

                const cTex = getPrizeCharTexture(def.charId, false, runTime);
                const pMat = new THREE.MeshStandardMaterial({
                    map: cTex, transparent: true, alphaTest: 0.06,
                    roughness: 0.22, metalness: 0.08, side: THREE.DoubleSide
                });
                const front = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.78), pMat);
                front.position.set(0, 0.08, 0.088);
                grp.add(front);
                const back = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.78), pMat);
                back.position.set(0, 0.08, -0.088);
                back.rotation.y = Math.PI;
                grp.add(back);
                return grp;
            }

            const sc = isShowcase ? 1.38 : 1.0;
            const w = ((boxDims && boxDims.w) || def.w || 1.22) * sc;
            const h = ((boxDims && boxDims.h) || def.h || 0.72) * sc;
            const d = ((boxDims && boxDims.d) || def.d || 1.56) * sc;
            const faceTex = makeBoxFaceTexture(def, runTime);
            const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.25, metalness: 0.18 });
            const sideMat = new THREE.MeshStandardMaterial({ color: rar.bgHex, roughness: 0.32, metalness: 0.25 });
            const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, faceMat, sideMat, faceMat, faceMat]);
            grp.add(boxMesh);

            const edges = new THREE.LineSegments(
                new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.015, h + 0.015, d + 0.015)),
                new THREE.LineBasicMaterial({ color: rar.hex })
            );
            grp.add(edges);

            // Protruding 3D Pera-wa / D-Ring attached to front edge (+Z) on Ring Machine!
            if (withDRing) {
                const ringMat = new THREE.MeshStandardMaterial({
                    color: 0xfde047, emissive: 0xea580c, emissiveIntensity: 0.45,
                    metalness: 0.45, roughness: 0.25
                });
                const tab = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.26), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
                tab.position.set(0, 0.02, d * 0.5 + 0.06);
                grp.add(tab);

                const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.052, 12, 28), ringMat);
                dRing.rotation.x = Math.PI * 0.5;
                dRing.position.set(0, 0.02, d * 0.5 + 0.36);
                grp.add(dRing);
            }
            return grp;
        }

        // C. N / R — Plump Velvet 3D Plushie Cushion
        const r = isShowcase ? 1.12 : (def.r || 0.56);
        const cushionMat = new THREE.MeshStandardMaterial({ color: rar.bgHex, roughness: 0.82, metalness: 0.05 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), cushionMat);
        body.scale.set(1.0, 0.94, 0.72);
        grp.add(body);

        const seamMat = new THREE.MeshStandardMaterial({
            color: rar.hex, roughness: 0.65, metalness: 0.10, emissive: rar.hex, emissiveIntensity: 0.12
        });
        const seam = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, r * 0.10, 10, 28), seamMat);
        seam.scale.set(1.0, 0.94, 0.9);
        grp.add(seam);

        const strap = new THREE.Mesh(new THREE.TorusGeometry(r * 0.22, r * 0.055, 8, 16), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 }));
        strap.position.y = r * 0.98;
        grp.add(strap);

        const cTex = getPrizeCharTexture(def.charId, false, runTime);
        const patchMat = new THREE.MeshStandardMaterial({
            map: cTex, transparent: true, alphaTest: 0.06, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide
        });
        const fp = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.52, r * 1.52), patchMat);
        fp.position.set(0, 0.02, r * 0.74);
        grp.add(fp);
        const bp = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.52, r * 1.52), patchMat);
        bp.position.set(0, 0.02, -r * 0.74);
        bp.rotation.y = Math.PI;
        grp.add(bp);
        return grp;
    }

    // =========================================================================
    // 3. Main 3D Cabinet Renderer (NO Drop Laser Assist! Full Pivot Camera Orbit!)
    // =========================================================================
    let cabRenderer = null;
    let cabScene = null;
    let cabCamera = null;
    let cabGroup = null;
    let craneRoot = null;
    let gantryBarX = null;
    let gantryCar = null;
    let cableMesh = null;
    let clawHeadGrp = null;
    let clawProngGroups = [];
    let clawDomeMat = null;
    let mofuPanelCanvas = null;
    let mofuPanelCtx = null;
    let mofuPanelTex = null;
    let mofuBoothLight = null;
    let lastMofuDrawAt = -1;

    let takoBallMeshes = new Map();
    let takoHoleMeshes = [];
    let takoDisplayMesh = null;
    let takoDisplayDefId = null;

    let kinokoMeshMap = new Map(); // uid -> { grp, bodyMesh, shadow, bubbleSprite, bubbleTex, bubbleCtx, lastSpeech }
    let boothHitTargets = [];
    let boothGroupRef = null;
    const raycaster = (typeof THREE !== 'undefined') ? new THREE.Raycaster() : null;

    const prizeMeshMap = new Map();
    let confettiPool = [];
    let builtMachineId = null;

    // Camera Orbit Pivoting Around Cabinet Center `(0, 2.55, 0)`!
    const camState = {
        preset: 'front',
        yaw: 0.0,
        pitch: 0.26,
        dist: 10.4,
        targetYaw: 0.0,
        targetPitch: 0.26,
        targetDist: 10.4,
        zoomMult: 1.00,
        targetZoomMult: 1.00, // Smooth pinch/wheel/preset zoom multiplier (0.42=超アップ .. 1.45=引き)
        orbitInputDir: 0 // -1 (Left) | 0 | +1 (Right)
    };

    const CAM_PRESETS = {
        left:  { yaw: -1.48, pitch: 0.26, dist: 10.2, label: '左側面' },
        front: { yaw:  0.00, pitch: 0.26, dist: 10.4, label: '正面'   },
        right: { yaw:  1.48, pitch: 0.26, dist: 10.2, label: '右側面' }
    };

    function disposeHierarchy(obj) {
        if (!obj) return;
        obj.traverse((ch) => {
            if (ch.geometry) ch.geometry.dispose();
            if (ch.material) {
                const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
                mats.forEach((mt) => { if (mt.dispose) mt.dispose(); });
            }
        });
    }

    function initCabinet3D(canvasEl) {
        if (cabRenderer || typeof THREE === 'undefined') return !!cabRenderer;
        try {
            cabRenderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: false, powerPreference: 'high-performance' });
            cabRenderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
            if (THREE.sRGBEncoding) cabRenderer.outputEncoding = THREE.sRGBEncoding;
            cabRenderer.toneMapping = THREE.ACESFilmicToneMapping;
            cabRenderer.toneMappingExposure = 1.14;

            cabScene = new THREE.Scene();
            cabScene.background = new THREE.Color(0x0c081a);

            cabCamera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);

            cabScene.add(new THREE.HemisphereLight(0xfce7f3, 0x1e1b4b, 0.88));
            const keyL = new THREE.DirectionalLight(0xffffff, 1.05);
            keyL.position.set(4.5, 9.5, 6.5);
            cabScene.add(keyL);
            const pinkRim = new THREE.PointLight(0xf472b6, 1.0, 18);
            pinkRim.position.set(-4.5, 5.2, 2.0);
            cabScene.add(pinkRim);
            const cyanRim = new THREE.PointLight(0x38bdf8, 0.9, 18);
            cyanRim.position.set(4.5, 4.8, -2.5);
            cabScene.add(cyanRim);

            cabGroup = new THREE.Group();
            cabScene.add(cabGroup);

            confettiPool = [];
            const cGeo = new THREE.PlaneGeometry(0.22, 0.14);
            for (let i = 0; i < 48; i++) {
                const cm = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide }));
                cm.visible = false;
                cabScene.add(cm);
                confettiPool.push(cm);
            }
            return true;
        } catch (err) {
            console.warn('3D Cabinet WebGL init failed:', err);
            return false;
        }
    }

    function rebuildCabinetStructure(world) {
        if (!cabScene || !cabGroup) return;
        const m = world.machine;
        builtMachineId = m.id;

        while (cabGroup.children.length) {
            const ch = cabGroup.children[0];
            cabGroup.remove(ch);
            disposeHierarchy(ch);
        }
        prizeMeshMap.clear();
        takoBallMeshes.clear();
        takoHoleMeshes = [];
        takoDisplayMesh = null;
        takoDisplayDefId = null;
        kinokoMeshMap.clear();
        boothHitTargets = [];
        boothGroupRef = null;

        const W = C.maxX - C.minX;
        const Dp = C.maxZ - C.minZ;
        const H = C.railY + 0.65;

        const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.55, roughness: 0.35 });
        const neonMat = new THREE.MeshStandardMaterial({ color: m.accentHex, emissive: m.accentHex, emissiveIntensity: 0.65, roughness: 0.25 });

        [[C.minX, C.minZ], [C.maxX, C.minZ], [C.minX, C.maxZ], [C.maxX, C.maxZ]].forEach(([px, pz]) => {
            const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, H + 1.8, 0.24), frameMat);
            pil.position.set(px, (H - 1.8) * 0.5, pz);
            cabGroup.add(pil);
            const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, H, 0.08), neonMat);
            strip.position.set(px * 0.96, H * 0.5, pz * 0.96);
            cabGroup.add(strip);
        });

        const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.55, Dp + 0.5), frameMat);
        roof.position.set(0, H + 0.12, 0);
        cabGroup.add(roof);
        const neonTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.54, 0.12, Dp + 0.54), neonMat);
        neonTrim.position.set(0, H - 0.15, 0);
        cabGroup.add(neonTrim);

        const backBg = m.mode === 'vip' ? 0x261708 : (m.mode === 'kinoko' ? 0x210d35 : (m.mode === 'takoyaki' ? 0x2b120c : (m.mode === 'ring' ? 0x290e2e : (m.mode === 'bridge' ? 0x1b1134 : 0x14223d))));
        const backWall = new THREE.Mesh(
            new THREE.PlaneGeometry(W, H + 1.6),
            new THREE.MeshStandardMaterial({ color: backBg, roughness: 0.75 })
        );
        backWall.position.set(0, (H - 1.6) * 0.5, C.minZ - 0.04);
        cabGroup.add(backWall);

        // Live 3D Manager 『モフモフ様』 Booth on Back Wall
        if (!mofuPanelCanvas) {
            mofuPanelCanvas = document.createElement('canvas');
            mofuPanelCanvas.width = 320; mofuPanelCanvas.height = 240;
            mofuPanelCtx = mofuPanelCanvas.getContext('2d');
            mofuPanelTex = new THREE.CanvasTexture(mofuPanelCanvas);
            if (THREE.sRGBEncoding) mofuPanelTex.encoding = THREE.sRGBEncoding;
        }
        const boothX = m.mode === 'takoyaki' ? -1.75 : 1.75;
        boothGroupRef = new THREE.Group();
        boothGroupRef.position.set(boothX, 4.35, C.minZ + 0.02);
        const boothFrame = new THREE.Mesh(new THREE.BoxGeometry(2.68, 2.02, 0.18), new THREE.MeshStandardMaterial({ color: 0x3b0764, metalness: 0.45, roughness: 0.32 }));
        boothGroupRef.add(boothFrame);
        const boothScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.46, 1.82), new THREE.MeshBasicMaterial({ map: mofuPanelTex }));
        boothScreen.position.set(0, 0, 0.10);
        boothGroupRef.add(boothScreen);
        cabGroup.add(boothGroupRef);
        boothHitTargets = [boothFrame, boothScreen];
        mofuBoothLight = new THREE.PointLight(0xf472b6, 0.7, 5);
        mofuBoothLight.position.set(boothX, 4.35, C.minZ + 0.7);
        cabGroup.add(mofuBoothLight);

        // 2. Machine-Specific 3D Playfield Architecture!
        if (m.mode === 'takoyaki') {
            const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.28, Dp), new THREE.MeshStandardMaterial({ color: 0x261510, roughness: 0.65 }));
            deck.position.set(0, -0.14, 0);
            cabGroup.add(deck);

            const bowlMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22, side: THREE.DoubleSide });
            const bowlWall = new THREE.Mesh(new THREE.CylinderGeometry(C.takoBowlR, C.takoBowlR * 0.86, 0.82, 28, 1, true), bowlMat);
            bowlWall.position.set(C.takoBowlX, 0.44, C.takoBowlZ);
            cabGroup.add(bowlWall);
            const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(C.takoBowlR, 0.055, 10, 32), bowlMat);
            bowlRim.rotation.x = Math.PI * 0.5;
            bowlRim.position.set(C.takoBowlX, 0.85, C.takoBowlZ);
            cabGroup.add(bowlRim);
            const bowlBase = new THREE.Mesh(new THREE.CylinderGeometry(C.takoBowlR * 0.86, C.takoBowlR * 0.86, 0.12, 24), bowlMat);
            bowlBase.position.set(C.takoBowlX, 0.08, C.takoBowlZ);
            cabGroup.add(bowlBase);

            const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.42 });
            const grillBox = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.96, 3.26), ironMat);
            grillBox.position.set(C.takoGrillX, C.takoGrillY - 0.50, C.takoGrillZ);
            cabGroup.add(grillBox);

            const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xfed7aa, transparent: true, opacity: 0.26, roughness: 0.1 });
            [[0, 1.62, 3.3, 0.06], [0, -1.62, 3.3, 0.06], [-1.62, 0, 0.06, 3.3], [1.62, 0, 0.06, 3.3]].forEach(([dx, dz, rw, rd]) => {
                const wMesh = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.85, rd), rimMat);
                wMesh.position.set(C.takoGrillX + dx, C.takoGrillY + 0.40, C.takoGrillZ + dz);
                cabGroup.add(wMesh);
            });

            if (world.takoyaki && world.takoyaki.holes) {
                world.takoyaki.holes.forEach((h) => {
                    const holeMat = h.isAtari
                        ? new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.85, roughness: 0.25 })
                        : new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 });
                    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.08, 18), holeMat);
                    disc.position.set(h.x, C.takoGrillY + 0.01, h.z);
                    cabGroup.add(disc);

                    if (h.isAtari) {
                        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 10, 24), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
                        ring.rotation.x = Math.PI * 0.5;
                        ring.position.set(h.x, C.takoGrillY + 0.06, h.z);
                        cabGroup.add(ring);
                        takoHoleMeshes.push({ ring, hole: h });
                    }
                });
            }

            const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.90, 0.22, 24), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.3 }));
            ped.position.set(C.takoGrillX, 3.05, C.minZ + 0.85);
            cabGroup.add(ped);
        } else if (m.mode === 'ring') {
            const pitFloor = new THREE.Mesh(
                new THREE.PlaneGeometry(W, Dp),
                new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x16a34a, emissiveIntensity: 0.30, roughness: 0.6 })
            );
            pitFloor.rotation.x = -Math.PI * 0.5;
            pitFloor.position.set(0, -0.35, 0);
            cabGroup.add(pitFloor);

            const shelfD = C.ringShelfEdgeZ - C.minZ;
            const shelfMat = new THREE.MeshPhysicalMaterial({ color: 0xfce7f3, transparent: true, opacity: 0.44, roughness: 0.12, metalness: 0.15 });
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.16, shelfD), shelfMat);
            shelf.position.set(0, C.ringShelfY - 0.08, C.minZ + shelfD * 0.5);
            cabGroup.add(shelf);

            const edgeRail = new THREE.Mesh(
                new THREE.BoxGeometry(W - 0.16, 0.10, 0.10),
                new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.75 })
            );
            edgeRail.position.set(0, C.ringShelfY - 0.03, C.ringShelfEdgeZ);
            cabGroup.add(edgeRail);
        } else if (m.mode === 'bridge') {
            const pitFloor = new THREE.Mesh(
                new THREE.PlaneGeometry(W, Dp),
                new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x16a34a, emissiveIntensity: 0.25, roughness: 0.6 })
            );
            pitFloor.rotation.x = -Math.PI * 0.5;
            pitFloor.position.set(0, -0.35, 0);
            cabGroup.add(pitFloor);

            const barMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.28, emissive: 0x7f1d1d, emissiveIntensity: 0.18 });
            const endMat = new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.75, roughness: 0.22 });
            [-C.barZ, C.barZ].forEach((bz) => {
                const bar = new THREE.Mesh(new THREE.CylinderGeometry(C.barR, C.barR, W, 20), barMat);
                bar.rotation.z = Math.PI * 0.5;
                bar.position.set(0, C.barY, bz);
                cabGroup.add(bar);
                [-W * 0.48, W * 0.48].forEach((ex) => {
                    const cap = new THREE.Mesh(new THREE.CylinderGeometry(C.barR * 1.35, C.barR * 1.35, 0.18, 16), endMat);
                    cap.rotation.z = Math.PI * 0.5;
                    cap.position.set(ex, C.barY, bz);
                    cabGroup.add(cap);
                });
            });
        } else {
            const deckMat = new THREE.MeshStandardMaterial({ color: m.id === 'vip' ? 0x78350f : (m.mode === 'kinoko' ? 0x2e1065 : 0x1e293b), roughness: 0.55, metalness: 0.20 });
            const rW = C.maxX - C.chuteMaxX;
            const deckR = new THREE.Mesh(new THREE.BoxGeometry(rW, 0.28, Dp), deckMat);
            deckR.position.set(C.chuteMaxX + rW * 0.5, -0.14, 0);
            cabGroup.add(deckR);
            const blW = C.chuteMaxX - C.minX;
            const blD = C.chuteMinZ - C.minZ;
            const deckBL = new THREE.Mesh(new THREE.BoxGeometry(blW, 0.28, blD), deckMat);
            deckBL.position.set(C.minX + blW * 0.5, -0.14, C.minZ + blD * 0.5);
            cabGroup.add(deckBL);

            const chW = C.chuteMaxX - C.minX;
            const chD = C.maxZ - C.chuteMinZ;
            const chuteBot = new THREE.Mesh(
                new THREE.PlaneGeometry(chW, chD),
                new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 0.42 })
            );
            chuteBot.rotation.x = -Math.PI * 0.5;
            chuteBot.position.set(C.minX + chW * 0.5, -1.25, C.chuteMinZ + chD * 0.5);
            cabGroup.add(chuteBot);

            const gH = m.guardH || 0.95;
            const guardMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.1 });
            const gLipMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
            const gEast = new THREE.Mesh(new THREE.BoxGeometry(0.10, gH, chD), guardMat);
            gEast.position.set(C.chuteMaxX, gH * 0.5, C.chuteMinZ + chD * 0.5);
            cabGroup.add(gEast);
            const gEastLip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, chD), gLipMat);
            gEastLip.position.set(C.chuteMaxX, gH, C.chuteMinZ + chD * 0.5);
            cabGroup.add(gEastLip);
            const gNorth = new THREE.Mesh(new THREE.BoxGeometry(chW, gH, 0.10), guardMat);
            gNorth.position.set(C.minX + chW * 0.5, gH * 0.5, C.chuteMinZ);
            cabGroup.add(gNorth);
            const gNorthLip = new THREE.Mesh(new THREE.BoxGeometry(chW, 0.07, 0.12), gLipMat);
            gNorthLip.position.set(C.minX + chW * 0.5, gH, C.chuteMinZ);
            cabGroup.add(gNorthLip);
        }

        // 3. 3D Overhead X/Z Gantry Rails & Articulated Claw (NO drop laser assist!)
        const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.80, roughness: 0.25 });
        [C.minX + 0.18, C.maxX - 0.18].forEach((rx) => {
            const sr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, Dp, 10), railMat);
            sr.rotation.x = Math.PI * 0.5;
            sr.position.set(rx, C.railY, 0);
            cabGroup.add(sr);
        });

        gantryBarX = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, W - 0.3, 12), railMat);
        gantryBarX.rotation.z = Math.PI * 0.5;
        gantryBarX.position.set(0, C.railY, 0);
        cabGroup.add(gantryBarX);

        gantryCar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.66), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 }));
        gantryCar.position.set(0, C.railY - 0.05, 0);
        cabGroup.add(gantryCar);

        cableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
        cabGroup.add(cableMesh);

        craneRoot = new THREE.Group();
        clawHeadGrp = new THREE.Group();
        craneRoot.add(clawHeadGrp);

        clawDomeMat = new THREE.MeshStandardMaterial({
            color: 0xf472b6, emissive: 0x7e22ce, emissiveIntensity: 0.35, metalness: 0.65, roughness: 0.22
        });
        clawHeadGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.42, 0.42, 18), clawDomeMat));

        clawProngGroups = [];
        const prongCnt = m.clawProngs === 2 ? 2 : 3;
        const metalMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.88, roughness: 0.20 });
        const tipMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45, metalness: 0.15 });

        for (let k = 0; k < prongCnt; k++) {
            const ang = prongCnt === 2 ? (k === 0 ? Math.PI : 0) : ((k / 3) * Math.PI * 2 + Math.PI * 0.16);
            const holder = new THREE.Group();
            holder.rotation.y = -ang;
            const pivot = new THREE.Group();
            pivot.position.set(0.26, -0.14, 0);

            const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.62, 10), metalMat);
            upper.position.set(0.18, -0.24, 0); upper.rotation.z = 0.62;
            pivot.add(upper);

            const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.60, 10), metalMat);
            lower.position.set(0.22, -0.72, 0); lower.rotation.z = -0.46;
            pivot.add(lower);

            const tip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), tipMat);
            tip.position.set(0.02, -0.98, 0);
            pivot.add(tip);

            holder.add(pivot);
            clawHeadGrp.add(holder);
            clawProngGroups.push(pivot);
        }
        cabGroup.add(craneRoot);
    }

    function updateMofumofuTexture(world) {
        if (!mofuPanelCtx || !mofuPanelTex) return;
        const t = world.time || 0;
        if (Math.abs(t - lastMofuDrawAt) < 0.085) return;
        lastMofuDrawAt = t;

        const g = mofuPanelCtx;
        const mood = world.mofuMood || 'cute';
        const hpVal = mood === 'shed' ? 200 : (mood === 'zipper' ? 420 : 1000);
        const shake = mood === 'shed' ? Math.sin(t * 36) * 6 : (mood === 'zipper' ? Math.sin(t * 18) * 3 : 0);

        g.clearRect(0, 0, 320, 240);
        const bg = g.createLinearGradient(0, 0, 0, 240);
        if (mood === 'shed') { bg.addColorStop(0, '#450a0a'); bg.addColorStop(1, '#09040c'); }
        else if (mood === 'zipper') { bg.addColorStop(0, '#500724'); bg.addColorStop(1, '#1e1032'); }
        else { bg.addColorStop(0, '#831843'); bg.addColorStop(1, '#2e1065'); }
        g.fillStyle = bg; g.fillRect(0, 0, 320, 240);

        renderCharOntoCanvas(g, 'mofumofu', 160 + shake, 224, 0.88, {
            facing: -1,
            state: mood === 'shed' ? 'attack' : 'idle',
            faceState: mood === 'cute' ? 'win' : (mood === 'shed' ? 'attack' : 'hit'),
            hp: hpVal,
            animTime: t * 60,
            customState: mood === 'shed' ? { shedActiveFrames: 20 } : {}
        });

        if (world.mofuSpeech && world.mofuSpeechTimer > 0) {
            g.fillStyle = mood === 'shed' ? 'rgba(153, 27, 27, 0.94)' : 'rgba(255, 255, 255, 0.96)';
            g.strokeStyle = mood === 'shed' ? '#fde047' : '#f472b6'; g.lineWidth = 4;
            g.beginPath(); g.roundRect(8, 6, 304, 42, 12); g.fill(); g.stroke();
            g.fillStyle = mood === 'shed' ? '#fef08a' : '#831843';
            g.font = '900 14.5px "Noto Sans JP", sans-serif';
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(world.mofuSpeech, 160, 27, 288);
        } else {
            g.fillStyle = 'rgba(15, 23, 42, 0.72)';
            g.strokeStyle = '#f9a8d4'; g.lineWidth = 2;
            g.beginPath(); g.roundRect(78, 10, 164, 26, 12); g.fill(); g.stroke();
            g.fillStyle = '#fce7f3'; g.font = '900 12px "Noto Sans JP", sans-serif';
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('🐰 タップで会話モフ♪', 160, 23);
        }

        if (mofuBoothLight) {
            mofuBoothLight.color.setHex(mood === 'shed' ? 0xef4444 : 0xf472b6);
            mofuBoothLight.intensity = mood === 'shed' ? (1.1 + 0.5 * Math.sin(t * 20)) : 0.7;
        }
        mofuPanelTex.needsUpdate = true;
    }

    function syncCabinetSize(canvasEl, wrapEl) {
        if (!cabRenderer || !cabCamera || !wrapEl) return;
        const rect = wrapEl.getBoundingClientRect();
        const w = Math.max(160, Math.floor(rect.width || wrapEl.clientWidth || 320));
        const h = Math.max(160, Math.floor(rect.height || wrapEl.clientHeight || 320));
        if (canvasEl._lastW !== w || canvasEl._lastH !== h) {
            canvasEl._lastW = w; canvasEl._lastH = h;
            cabRenderer.setSize(w, h, false);
            cabCamera.aspect = w / h;
            cabCamera.updateProjectionMatrix();
        }
    }

    function renderCabinet3D(canvasEl, wrapEl, world, dt) {
        if (!initCabinet3D(canvasEl)) return;
        syncCabinetSize(canvasEl, wrapEl);
        if (builtMachineId !== world.machine.id || world._forceRebuildMesh) {
            world._forceRebuildMesh = false;
            rebuildCabinetStructure(world);
        }

        window.frameCounter = Math.floor((world.time || 0) * 60);
        updateMofumofuTexture(world);

        // 1. Sync Standard 3D Prizes
        const activeUids = new Set();
        for (let i = 0; i < world.prizes.length; i++) {
            const p = world.prizes[i];
            activeUids.add(p.uid);
            let mesh = prizeMeshMap.get(p.uid);
            if (!mesh) {
                mesh = buildPrize3DMesh(p.def, 'cabinet', world.time, p.hasRing, p.forceBox, p.isBox ? { w: p.hw * 2, h: p.hh * 2, d: p.hd * 2 } : null);
                cabGroup.add(mesh);
                prizeMeshMap.set(p.uid, mesh);
            }
            const ratX = (p.rattleTimer > 0) ? Math.sin(world.time * 60) * 0.045 : 0;
            mesh.position.set(p.x + ratX, p.y, p.z);
            mesh.rotation.set(p.rx, p.ry, p.rz);
        }
        prizeMeshMap.forEach((mesh, uid) => {
            if (!activeUids.has(uid)) {
                cabGroup.remove(mesh);
                disposeHierarchy(mesh);
                prizeMeshMap.delete(uid);
            }
        });

        // 2. Sync Takoyaki Ping-Pong Balls & Floating Display Prize!
        if (world.takoyaki) {
            const tk = world.takoyaki;
            const activeBalls = new Set();
            for (let i = 0; i < tk.balls.length; i++) {
                const b = tk.balls[i];
                activeBalls.add(b.uid);
                let bm = takoBallMeshes.get(b.uid);
                if (!bm) {
                    const mat = new THREE.MeshStandardMaterial({
                        color: b.isOrange ? 0xfb923c : 0xf8fafc,
                        roughness: 0.25, metalness: 0.08
                    });
                    bm = new THREE.Mesh(new THREE.SphereGeometry(b.r, 16, 14), mat);
                    cabGroup.add(bm);
                    takoBallMeshes.set(b.uid, bm);
                }
                bm.position.set(b.x, b.y, b.z);
            }
            takoBallMeshes.forEach((bm, uid) => {
                if (!activeBalls.has(uid)) { cabGroup.remove(bm); disposeHierarchy(bm); takoBallMeshes.delete(uid); }
            });

            takoHoleMeshes.forEach(({ ring }) => {
                const s = 1 + Math.sin(world.time * 8) * 0.12;
                ring.scale.set(s, s, 1);
            });

            if (tk.displayDef && takoDisplayDefId !== tk.displayDef.id) {
                if (takoDisplayMesh) { cabGroup.remove(takoDisplayMesh); disposeHierarchy(takoDisplayMesh); }
                takoDisplayMesh = buildPrize3DMesh(tk.displayDef, 'cabinet', world.time, false);
                takoDisplayMesh.scale.set(0.85, 0.85, 0.85);
                cabGroup.add(takoDisplayMesh);
                takoDisplayDefId = tk.displayDef.id;
            }
            if (takoDisplayMesh) {
                takoDisplayMesh.position.set(C.takoGrillX, 3.88 + Math.sin(world.time * 2.5) * 0.12, C.minZ + 0.85);
                takoDisplayMesh.rotation.y = world.time * 1.1;
            }
        }

        // 2B. Sync 3D Running Kinokobaa (`mode === 'kinoko'`) — Authentic Main-Game Visual!
        if (world.kinokos && world.kinokos.length) {
            const activeK = new Set();
            for (let i = 0; i < world.kinokos.length; i++) {
                const k = world.kinokos[i];
                activeK.add(k.uid);
                let rec = kinokoMeshMap.get(k.uid);
                if (!rec) {
                    const grp = new THREE.Group();
                    const sc = k.scale || 1.0;

                    // Crisp 2-sided authentic main-game 『キノコばぁ』 upright 3D cutout doll!
                    const kTex = getPrizeCharTexture('kinokobaa', k.isGold, world.time);
                    const kMat = new THREE.MeshStandardMaterial({
                        map: kTex, transparent: true, alphaTest: 0.08,
                        roughness: k.isGold ? 0.25 : 0.65,
                        metalness: k.isGold ? 0.72 : 0.05,
                        side: THREE.DoubleSide
                    });
                    const bodyMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.32 * sc, 1.32 * sc), kMat);
                    bodyMesh.position.y = 0.08;
                    grp.add(bodyMesh);

                    // Golden shimmering ring under rare Golden Kinokobaa!
                    if (k.isGold) {
                        const gRing = new THREE.Mesh(
                            new THREE.TorusGeometry(0.55 * sc, 0.05, 8, 24),
                            new THREE.MeshBasicMaterial({ color: 0xfde047 })
                        );
                        gRing.rotation.x = Math.PI * 0.5;
                        gRing.position.y = -0.52 * sc;
                        grp.add(gRing);
                    }

                    // Ground shadow disc
                    const shadow = new THREE.Mesh(
                        new THREE.CircleGeometry(0.46 * sc, 18),
                        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 })
                    );
                    shadow.rotation.x = -Math.PI * 0.5;
                    cabGroup.add(shadow);

                    // Overhead angry speech bubble sprite (`なんでなん!?💢`)
                    const bCv = document.createElement('canvas');
                    bCv.width = 256; bCv.height = 64;
                    const bCtx = bCv.getContext('2d');
                    const bTex = new THREE.CanvasTexture(bCv);
                    if (THREE.sRGBEncoding) bTex.encoding = THREE.sRGBEncoding;
                    const bSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex, transparent: true }));
                    bSpr.scale.set(1.9, 0.48, 1);
                    bSpr.position.y = 0.96 * sc;
                    bSpr.visible = false;
                    grp.add(bSpr);

                    cabGroup.add(grp);
                    rec = { grp, bodyMesh, shadow, bSpr, bCtx, bTex, lastSpeech: '' };
                    kinokoMeshMap.set(k.uid, rec);
                }

                // Refresh texture cleanly if kinokobaa.js embedded PNG finished decoding after initial mount!
                if (!rec.texRefreshed && world.time >= 0.75) {
                    rec.texRefreshed = true;
                    rec.bodyMesh.material.map = getPrizeCharTexture('kinokobaa', k.isGold, world.time);
                    rec.bodyMesh.material.needsUpdate = true;
                }
                // Animate bouncy running hop & panicked wriggling!
                const hopY = (k.state === 'run') ? Math.abs(Math.sin(k.hopPhase)) * 0.16 : 0;
                rec.grp.position.set(k.x, k.y + hopY, k.z);
                // Always face camera horizontally while flipping left/right based on sprint direction!
                rec.grp.rotation.y = camState.yaw;
                rec.bodyMesh.scale.x = k.facing < 0 ? -1 : 1;
                rec.bodyMesh.rotation.z = k.state === 'grabbed'
                    ? Math.sin(k.wrigglePhase) * 0.34
                    : (k.state === 'run' ? Math.sin(k.hopPhase) * 0.14 : 0);

                // Shadow stays glued to playfield floor beneath her
                rec.shadow.position.set(k.x, 0.02, k.z);
                rec.shadow.visible = (k.y > 0.05 && !(k.x < C.chuteMaxX && k.z > C.chuteMinZ));

                // Update live Kinokobaa speech bubble
                if (k.speechTimer > 0 && k.speech) {
                    rec.bSpr.visible = true;
                    if (rec.lastSpeech !== k.speech) {
                        rec.lastSpeech = k.speech;
                        const g = rec.bCtx;
                        g.clearRect(0, 0, 256, 64);
                        g.fillStyle = k.isGold ? 'rgba(180, 83, 9, 0.94)' : 'rgba(255, 255, 255, 0.94)';
                        g.strokeStyle = k.isGold ? '#fde047' : '#ef4444'; g.lineWidth = 4;
                        g.beginPath(); g.roundRect(6, 6, 244, 52, 14); g.fill(); g.stroke();
                        g.fillStyle = k.isGold ? '#fef08a' : '#991b1b';
                        g.font = '900 22px "Noto Sans JP", sans-serif';
                        g.textAlign = 'center'; g.textBaseline = 'middle';
                        g.fillText(k.speech, 128, 33, 224);
                        rec.bTex.needsUpdate = true;
                    }
                } else {
                    rec.bSpr.visible = false;
                }
            }
            kinokoMeshMap.forEach((rec, uid) => {
                if (!activeK.has(uid)) {
                    cabGroup.remove(rec.grp); cabGroup.remove(rec.shadow);
                    disposeHierarchy(rec.grp); disposeHierarchy(rec.shadow);
                    kinokoMeshMap.delete(uid);
                }
            });
        }

        // Bounce Mofumofu Booth slightly when poked!
        if (boothGroupRef) {
            const bnc = Math.sin((world.mofuPokeBounce || 0) * Math.PI) * 0.22;
            boothGroupRef.position.y = 4.35 + bnc;
            boothGroupRef.scale.set(1 + bnc * 0.25, 1 + bnc * 0.25, 1);
        }

        // 3. Sync 3D Crane Gantry, Cable & Articulated Prongs (NO drop laser!)
        const cr = world.crane;
        gantryBarX.position.z = cr.z;
        gantryCar.position.set(cr.x, C.railY - 0.05, cr.z);

        const cabLen = Math.max(0.15, (C.railY - 0.1) - cr.y);
        cableMesh.scale.set(1, cabLen, 1);
        cableMesh.position.set(cr.x, cr.y + cabLen * 0.5, cr.z);

        craneRoot.position.set(cr.x, cr.y, cr.z);
        clawHeadGrp.rotation.set(cr.swingZ, 0, -cr.swingX);

        const openAng = -0.36 + cr.openRatio * 1.10;
        for (let k = 0; k < clawProngGroups.length; k++) {
            clawProngGroups[k].rotation.z = openAng;
        }
        if (clawDomeMat) {
            clawDomeMat.color.setHex(cr.assistActive ? 0xfacc15 : 0xf472b6);
            clawDomeMat.emissive.setHex(cr.assistActive ? 0xdc2626 : 0x7e22ce);
        }

        // 4. Sync 3D Confetti
        for (let i = 0; i < confettiPool.length; i++) {
            const cm = confettiPool[i];
            const c = world.confetti[i];
            if (c) {
                cm.visible = true;
                cm.position.set(c.x, c.y, c.z);
                cm.rotation.set(world.time * 7 + i, world.time * 5 + i, 0);
                cm.material.color.setHex(c.col);
            } else {
                cm.visible = false;
            }
        }

        // 5. Smooth Pivot Camera Orbit (Left/Right Viewing Position around Cabinet Center!)
        if (camState.orbitInputDir !== 0) {
            camState.targetYaw = Math.max(-1.66, Math.min(1.66, camState.targetYaw + camState.orbitInputDir * (dt || 0.016) * 1.95));
            camState.preset = '';
        }
        const lerp = Math.min(1, (dt || 0.016) * 8.5);
        const zLerp = Math.min(1, (dt || 0.016) * 14.0);
        camState.yaw      += (camState.targetYaw      - camState.yaw)      * lerp;
        camState.pitch    += (camState.targetPitch    - camState.pitch)    * lerp;
        camState.dist     += (camState.targetDist     - camState.dist)     * lerp;
        camState.zoomMult += (camState.targetZoomMult - camState.zoomMult) * zLerp;

        // Exact angle-aware 3D cabinet framing + continuous pinch-to-zoom!
        const aspect = Math.max(0.42, cabCamera.aspect || 1);
        const halfFovTan = Math.tan((cabCamera.fov * Math.PI) / 360);
        const tanX = halfFovTan * aspect;
        const ay = Math.abs(camState.yaw);
        const cY = Math.abs(Math.cos(ay)), sY = Math.abs(Math.sin(ay));
        const projHalfW = 3.95 * cY + 2.75 * sY;
        const projFrontD = 2.75 * cY + 3.95 * sY;
        // 0.86 margin => 7% clean breathing room on BOTH left & right edges at 100% zoom!
        const fitDistX = projFrontD + (projHalfW / (tanX * 0.86));
        const baseFit = aspect < 1.25 ? Math.max(camState.dist, Math.min(29.0, fitDistX)) : camState.dist;
        const zMult = Math.max(0.42, Math.min(1.45, camState.zoomMult || 1.0));
        const effDist = Math.max(5.1, Math.min(36.0, baseFit * zMult));
        // When zoomed in closely, gently lower aim center toward prizes & claw tips!
        const zoomFocusShift = Math.max(0, 1.0 - zMult) * 0.62;
        const lookY = (aspect < 1.0 ? 2.78 : 2.55) - zoomFocusShift;
        const rXZ = Math.cos(camState.pitch) * effDist;
        cabCamera.position.set(
            Math.sin(camState.yaw) * rXZ,
            lookY + Math.sin(camState.pitch) * effDist,
            Math.cos(camState.yaw) * rXZ
        );
        cabCamera.lookAt(0, lookY, 0);

        cabRenderer.render(cabScene, cabCamera);
    }

    function setCameraPreset(presetId) {
        const pr = CAM_PRESETS[presetId] || CAM_PRESETS.front;
        camState.preset = presetId;
        camState.targetYaw = pr.yaw;
        camState.targetPitch = pr.pitch;
        camState.targetDist = pr.dist;
    }

    function orbitCabinetBy(dYaw, dPitch) {
        camState.preset = '';
        camState.targetYaw = Math.max(-1.66, Math.min(1.66, camState.targetYaw + dYaw));
        camState.targetPitch = Math.max(0.06, Math.min(0.84, camState.targetPitch + dPitch));
    }

    function setCabinetZoomMult(mult, immediate) {
        const clamped = Math.max(0.42, Math.min(1.45, Number(mult) || 1.0));
        camState.targetZoomMult = clamped;
        if (immediate) camState.zoomMult = clamped;
        return clamped;
    }

    // =========================================================================
    // 4. Dedicated 360° 3D Figure Showcase Viewer
    // =========================================================================
    let scRenderer = null;
    let scScene = null;
    let scCamera = null;
    let scStageGrp = null;
    let scPrizeMesh = null;
    let scKeyLight = null;
    let scRimA = null;
    let scRimB = null;
    let scActiveDef = null;

    const scState = {
        open: false,
        yaw: 0.35,
        pitch: 0.22,
        dist: 4.3,
        autoRotate: true,
        lightMode: 'neon',
        srViewMode: 'showcase_standee'
    };

    function initShowcase3D(canvasEl) {
        if (scRenderer || typeof THREE === 'undefined') return !!scRenderer;
        try {
            scRenderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: false });
            scRenderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
            if (THREE.sRGBEncoding) scRenderer.outputEncoding = THREE.sRGBEncoding;
            scRenderer.toneMapping = THREE.ACESFilmicToneMapping;
            scRenderer.toneMappingExposure = 1.18;

            scScene = new THREE.Scene();
            scScene.background = new THREE.Color(0x0b0818);
            scCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);

            scScene.add(new THREE.HemisphereLight(0xffffff, 0x1e1b4b, 0.78));
            scKeyLight = new THREE.DirectionalLight(0xffffff, 1.15);
            scKeyLight.position.set(3.5, 5.5, 4.5);
            scScene.add(scKeyLight);

            scRimA = new THREE.PointLight(0xf472b6, 1.4, 14);
            scRimA.position.set(-3.2, 2.2, 2.2);
            scScene.add(scRimA);
            scRimB = new THREE.PointLight(0x38bdf8, 1.4, 14);
            scRimB.position.set(3.2, 1.8, -2.5);
            scScene.add(scRimB);

            scStageGrp = new THREE.Group();
            scScene.add(scStageGrp);

            const turnBase = new THREE.Mesh(
                new THREE.CylinderGeometry(1.72, 1.92, 0.28, 36),
                new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.75, roughness: 0.25 })
            );
            turnBase.position.y = -1.35;
            scStageGrp.add(turnBase);

            const ringGlow = new THREE.Mesh(
                new THREE.TorusGeometry(1.74, 0.04, 10, 42),
                new THREE.MeshBasicMaterial({ color: 0xfde047 })
            );
            ringGlow.rotation.x = Math.PI * 0.5;
            ringGlow.position.y = -1.21;
            scStageGrp.add(ringGlow);

            return true;
        } catch (err) {
            console.warn('Showcase 3D WebGL init failed:', err);
            return false;
        }
    }

    function applyShowcaseLighting() {
        if (!scScene) return;
        if (scState.lightMode === 'spot') {
            scScene.background.setHex(0x090b12);
            scKeyLight.color.setHex(0xffffff); scKeyLight.intensity = 1.45;
            scRimA.color.setHex(0x94a3b8); scRimA.intensity = 0.7;
            scRimB.color.setHex(0xe2e8f0); scRimB.intensity = 0.7;
        } else if (scState.lightMode === 'gold') {
            scScene.background.setHex(0x1c1004);
            scKeyLight.color.setHex(0xfef08a); scKeyLight.intensity = 1.45;
            scRimA.color.setHex(0xf59e0b); scRimA.intensity = 1.6;
            scRimB.color.setHex(0xfde047); scRimB.intensity = 1.3;
        } else {
            scScene.background.setHex(0x0c071b);
            scKeyLight.color.setHex(0xffffff); scKeyLight.intensity = 1.15;
            scRimA.color.setHex(0xf472b6); scRimA.intensity = 1.45;
            scRimB.color.setHex(0x38bdf8); scRimB.intensity = 1.45;
        }
    }

    function openShowcasePrize(canvasEl, def, runTime) {
        if (!initShowcase3D(canvasEl)) return false;
        scActiveDef = def;
        scState.open = true;
        scState.yaw = 0.32;
        scState.pitch = 0.22;
        scState.dist = 4.4;
        scState.srViewMode = 'showcase_standee';
        rebuildShowcaseMesh(runTime);
        applyShowcaseLighting();
        return true;
    }

    function rebuildShowcaseMesh(runTime) {
        if (!scStageGrp || !scActiveDef) return;
        if (scPrizeMesh) {
            scStageGrp.remove(scPrizeMesh);
            disposeHierarchy(scPrizeMesh);
            scPrizeMesh = null;
        }
        const mode = (scActiveDef.shape === 'box') ? scState.srViewMode : 'showcase_standee';
        scPrizeMesh = buildPrize3DMesh(scActiveDef, mode, runTime || 1, false);
        scPrizeMesh.position.y = (scActiveDef.shape === 'box' && mode === 'showcase_box') ? -0.35 : 0.0;
        scStageGrp.add(scPrizeMesh);
    }

    function renderShowcase3D(canvasEl, wrapEl, dt) {
        if (!scState.open || !scRenderer || !scCamera) return;
        if (wrapEl) {
            const w = Math.max(160, Math.floor(wrapEl.clientWidth));
            const h = Math.max(160, Math.floor(wrapEl.clientHeight));
            if (canvasEl._lastW !== w || canvasEl._lastH !== h) {
                canvasEl._lastW = w; canvasEl._lastH = h;
                scRenderer.setSize(w, h, false);
                scCamera.aspect = w / h;
                scCamera.updateProjectionMatrix();
            }
        }
        if (scState.autoRotate) scState.yaw += (dt || 0.016) * 0.72;
        const scAsp = Math.max(0.55, scCamera.aspect || 1);
        const scDist = scState.dist * (scAsp < 0.92 ? (0.92 / scAsp) : 1.0);
        const rXZ = Math.cos(scState.pitch) * scDist;
        scCamera.position.set(
            Math.sin(scState.yaw) * rXZ,
            Math.sin(scState.pitch) * scDist,
            Math.cos(scState.yaw) * rXZ
        );
        scCamera.lookAt(0, -0.08, 0);
        scRenderer.render(scScene, scCamera);
    }

    function raycastBooth(canvasEl, clientX, clientY) {
        if (!raycaster || !cabCamera || !boothHitTargets.length || !canvasEl) return false;
        const rect = canvasEl.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return false;
        const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera({ x: ndcX, y: ndcY }, cabCamera);
        const hits = raycaster.intersectObjects(boothHitTargets, false);
        return hits && hits.length > 0;
    }

    window.MC_RENDER3D = {
        CAM_PRESETS,
        raycastBooth,
        camState,
        scState,
        getPrizeArtCanvas,
        renderCabinet3D,
        setCameraPreset,
        orbitCabinetBy,
        setCabinetZoomMult,
        openShowcasePrize,
        rebuildShowcaseMesh,
        applyShowcaseLighting,
        renderShowcase3D,
        closeShowcase() { scState.open = false; }
    };
})();
