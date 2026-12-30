// ============================================================================
// タイムセール無双!! 爆買いサバイバー v2 — スーパー売場＆本編人型軍団＆新ボス『レジ皇帝』描画
// ============================================================================
(function () {
    'use strict';

    const fighterCache = {};
    const spriteCache = {}; // { charId: { frames: [canvas...], bakedAt: number } }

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

    function ensureFighterStub(charId) {
        if (!fighterCache[charId]) {
            const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : 456;
            fighterCache[charId] = {
                id: charId, name: charId, x: 0, y: gY, vx: 0, vy: 0,
                facing: 1, hp: 1000, maxHp: 1000, meter: 100,
                isP1: true, isGrounded: true,
                state: 'walk', _trueState: 'walk', faceState: 'normal',
                isLowHpPinch: false, attackType: null, attackVariant: null, attackFrame: 0,
                animTime: 0, invincibleTimer: 0, customState: {}, afterimages: []
            };
        }
        return fighterCache[charId];
    }

    function drawAuthenticCharLive(ctx, charId, sx, sy, sc, opts) {
        const o = opts || {};
        const fn = getBodyRenderer(charId);
        if (!fn) return false;
        const f = ensureFighterStub(charId);
        f.facing = o.facing !== undefined ? o.facing : 1;
        f.state = o.state || 'idle';
        f._trueState = f.state;
        f.faceState = o.faceState || (f.state === 'attack' ? 'attack' : 'normal');
        f.hp = o.lowHp ? 200 : 1000;
        f.maxHp = 1000;
        f.isLowHpPinch = !!o.lowHp;
        f.animTime = Math.floor(o.animTime || window.frameCounter || 0);
        f.attackType = o.attackType || null;
        f.attackVariant = o.attackVariant || f.attackType || null;
        f.attackFrame = o.attackFrame || 0;
        f.x = o.walkDist || f.animTime * 3;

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

    // 60FPS Offscreen Sprite-Sheet Cache using the REAL main-game character renderers!
    // Keeps 100% authentic BACK ALLEY BRAWL visuals even with 70+ humanoid enemies on iPhone!
    const SPR_W = 176, SPR_H = 180, SPR_CX = 88, SPR_FOOT_Y = 160, SPR_BAKE_SC = 0.52;

    function getCharSpriteFrame(charId, frameIdx, runTime) {
        const fn = getBodyRenderer(charId);
        if (!fn) return null;

        let entry = spriteCache[charId];
        // Re-bake async PNG characters (kinokobaa) cleanly after decoding on slow mobile connections!
        if (entry && charId === 'kinokobaa') {
            const rt = runTime || 0;
            if ((entry.bakedAt < 0.5 && rt >= 0.5) || (entry.bakedAt < 1.6 && rt >= 1.6)) {
                delete spriteCache[charId];
                entry = null;
            }
        }
        if (!entry) {
            const frames = [];
            const animTicks = [0, 8, 16, 24];
            for (let k = 0; k < animTicks.length; k++) {
                const c = document.createElement('canvas');
                c.width = SPR_W; c.height = SPR_H;
                const g = c.getContext('2d');
                if (g) {
                    drawAuthenticCharLive(g, charId, SPR_CX, SPR_FOOT_Y, SPR_BAKE_SC, {
                        facing: 1,
                        state: 'walk',
                        faceState: (charId === 'kinokobaa' || charId === 'matron') ? 'attack' : 'normal',
                        animTime: animTicks[k],
                        walkDist: animTicks[k] * 4
                    });
                }
                frames.push(c);
            }
            entry = { frames, bakedAt: runTime || 0 };
            spriteCache[charId] = entry;
        }
        return entry.frames[frameIdx % entry.frames.length];
    }

    // =========================================================================
    // 1. Authentic Japanese Supermarket Floor, Perimeter Shelves, Checkouts & Aisles!
    // =========================================================================
    function drawSupermarketIsland(ctx, isl, ox, oy) {
        const x = isl.x - isl.w * 0.5 + ox;
        const y = isl.y - isl.h * 0.5 + oy;
        const w = isl.w, h = isl.h;

        ctx.save();
        // Ground shadow for 3D shelf presence
        ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
        ctx.beginPath(); ctx.roundRect(x + 5, y + 7, w, h, 10); ctx.fill();

        // Outer metal gondola / refrigerated case chassis
        const isCold = (isl.theme === 'fish' || isl.theme === 'frozen' || isl.theme === 'deli');
        const isWagon = (isl.theme === 'wagon');
        ctx.fillStyle = isWagon ? '#dc2626' : (isCold ? '#e2e8f0' : '#475569');
        ctx.strokeStyle = isWagon ? '#fde047' : '#1e293b';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();

        // Inner recessed product tray
        ctx.fillStyle = isCold ? '#bae6fd' : (isWagon ? '#fef3c7' : '#f1f5f9');
        ctx.beginPath(); ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 6); ctx.fill();

        // Stocked supermarket merchandise packs!
        const innerX = x + 11, innerY = y + 11, innerW = w - 22, innerH = h - 22;
        const palettes = {
            produce: ['#22c55e', '#f97316', '#ef4444', '#eab308', '#84cc16'],
            fish:    ['#f8fafc', '#fb7185', '#38bdf8', '#fca5a5', '#e2e8f0'],
            deli:    ['#fde047', '#fb923c', '#f59e0b', '#ef4444', '#a16207'],
            drink:   ['#0ea5e9', '#22c55e', '#f43f5e', '#facc15', '#a855f7'],
            snack:   ['#ef4444', '#facc15', '#3b82f6', '#ec4899', '#fb923c'],
            wagon:   ['#fef08a', '#fb7185', '#4ade80', '#f97316', '#fde047'],
            frozen:  ['#e0f2fe', '#7dd3fc', '#38bdf8', '#f0f9ff', '#93c5fd']
        };
        const pal = palettes[isl.theme] || palettes.wagon;
        const cols = Math.max(2, Math.floor(innerW / 24));
        const rows = Math.max(2, Math.floor(innerH / 22));
        const cw = innerW / cols, ch = innerH / rows;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const col = pal[(r * 3 + c * 2) % pal.length];
                const px = innerX + c * cw + 2, py = innerY + r * ch + 2;
                ctx.fillStyle = col;
                ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
                ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(px, py, cw - 4, ch - 4, 3); ctx.fill(); ctx.stroke();

                // Tiny yellow "半額" sticker dot on deli/wagon items!
                if ((isl.theme === 'deli' || isl.theme === 'wagon') && (r + c) % 2 === 0) {
                    ctx.fillStyle = '#dc2626';
                    ctx.beginPath(); ctx.arc(px + cw - 8, py + 5, 3, 0, Math.PI * 2); ctx.fill();
                }
            }
        }

        // Glass frost reflection on refrigerated/frozen cases
        if (isCold) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.beginPath();
            ctx.moveTo(x + 12, y + 8); ctx.lineTo(x + 48, y + 8);
            ctx.lineTo(x + 28, y + h - 8); ctx.lineTo(x + 8, y + h - 8);
            ctx.closePath(); ctx.fill();
        }

        // Center Supermarket Aisle Sign + Red/Yellow Bargain POP Badge!
        const lblW = Math.min(w - 14, 146);
        const lblH = 22;
        const lx = x + (w - lblW) * 0.5, ly = y + (h - lblH) * 0.5;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(lx, ly, lblW, lblH, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(isl.label, x + w * 0.5, y + h * 0.5 + 0.5, lblW - 8);

        // Corner POP tag
        ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(x + w - 52, y - 9, 54, 18, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 9.5px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.fillText(isl.pop, x + w - 25, y + 0.5, 48);
        ctx.restore();
    }

    function drawSupermarketPerimeter(ctx, W, H, ox, oy, ws, run) {
        const wallT = 76;

        // Dark outer void outside the supermarket building
        ctx.fillStyle = '#09090f';
        if (oy > 0) ctx.fillRect(0, 0, W, oy);
        if (ws + oy < H) ctx.fillRect(0, ws + oy, W, H - (ws + oy));
        if (ox > 0) ctx.fillRect(0, 0, ox, H);
        if (ws + ox < W) ctx.fillRect(ws + ox, 0, W - (ws + ox), H);

        // 1. NORTH WALL: Refrigerated Fresh-Food Counters + Red/White Bargain Awning
        if (oy + wallT > -10 && oy < H + 10) {
            const nx0 = Math.max(0, ox), nx1 = Math.min(W, ox + ws);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(nx0, oy, nx1 - nx0, wallT);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(nx0, oy + wallT - 5, nx1 - nx0, 5);

            // Department sections across North Wall
            const depts = [
                { x0: 80,   x1: 540,  col: '#15803d', txt: '🥬 採れたて青果コーナー' },
                { x0: 550,  x1: 1080, col: '#b91c1c', txt: '🥩 厳選お肉・精肉売場' },
                { x0: 1090, x1: 1620, col: '#0369a1', txt: '🐟 朝獲れ鮮魚・お刺身' },
                { x0: 1630, x1: 2120, col: '#c2410c', txt: '🍱 出来立て惣菜・半額弁当!!' }
            ];
            depts.forEach((d) => {
                const dx0 = d.x0 + ox, dw = d.x1 - d.x0;
                if (dx0 + dw < 0 || dx0 > W) return;
                ctx.fillStyle = d.col;
                ctx.fillRect(dx0, oy + 4, dw, 28);
                ctx.fillStyle = '#fef9c3';
                ctx.font = '900 13px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(d.txt, dx0 + dw * 0.5, oy + 18);

                // Refrigerated food packs underneath sign
                ctx.fillStyle = '#e0f2fe';
                ctx.fillRect(dx0 + 4, oy + 35, dw - 8, 34);
                for (let px = dx0 + 10; px < dx0 + dw - 24; px += 30) {
                    ctx.fillStyle = (Math.floor(px / 30) % 2 === 0) ? '#fde047' : '#fb7185';
                    ctx.fillRect(px, oy + 41, 22, 22);
                    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
                    ctx.strokeRect(px, oy + 41, 22, 22);
                }
            });
        }

        // 2. SOUTH WALL: Checkout Register Lanes (レジ1〜レジ6) & Automatic Glass Entrance Doors!
        const sy = oy + ws - wallT;
        if (sy < H + 10 && sy + wallT > -10) {
            const sx0 = Math.max(0, ox), sx1 = Math.min(W, ox + ws);
            ctx.fillStyle = '#334155';
            ctx.fillRect(sx0, sy, sx1 - sx0, wallT);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx0, sy, sx1 - sx0, 4);

            // Checkout Counters on left & right of center doors
            [180, 420, 660, 1340, 1580, 1820].forEach((cx, idx) => {
                const rx = cx + ox;
                if (rx + 180 < 0 || rx > W) return;
                // Conveyor belt
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(rx, sy + 12, 160, 52, 6); ctx.fill(); ctx.stroke();
                // Register terminal
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(rx + 106, sy + 18, 42, 36);
                ctx.fillStyle = '#22c55e';
                ctx.fillRect(rx + 112, sy + 23, 30, 12);
                // Register Number Sign
                ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(rx + 8, sy + 20, 74, 24, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 12px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(`レジ ${idx + 1}`, rx + 45, sy + 32.5);
            });

            // Center Automatic Sliding Doors
            const doorX = 930 + ox;
            if (doorX + 340 > 0 && doorX < W) {
                ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 3;
                ctx.fillRect(doorX, sy + 10, 340, 58);
                ctx.strokeRect(doorX, sy + 10, 340, 58);
                ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(doorX + 170, sy + 10); ctx.lineTo(doorX + 170, sy + 68); ctx.stroke();
                ctx.fillStyle = '#fef9c3'; ctx.font = '900 14px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🚪 自動ドア ／ 商店街入口', doorX + 170, sy + 39);
            }
        }

        // 3. WEST & EAST WALLS: Tall Grocery & Beverage Wall Racks
        [
            { wx: ox, side: 'W', label: '🥤飲料・特売棚' },
            { wx: ox + ws - wallT, side: 'E', label: '🍜日用品・麺類棚' }
        ].forEach((wl) => {
            if (wl.wx + wallT < 0 || wl.wx > W) return;
            const wy0 = Math.max(0, oy + wallT), wy1 = Math.min(H, oy + ws - wallT);
            ctx.fillStyle = '#475569';
            ctx.fillRect(wl.wx, wy0, wallT, Math.max(0, wy1 - wy0));
            const startY = Math.max(wallT, Math.floor((-oy) / 80) * 80);
            for (let y = startY; y < ws - wallT; y += 80) {
                const sy2 = y + oy;
                if (sy2 > H) break;
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(wl.wx + 8, sy2 + 6, wallT - 16, 68);
                ctx.fillStyle = (Math.floor(y / 80) % 2 === 0) ? '#ef4444' : '#0284c7';
                ctx.fillRect(wl.wx + 14, sy2 + 14, wallT - 28, 22);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(wl.wx + 14, sy2 + 42, wallT - 28, 22);
            }
        });

        // Bold inner supermarket floor perimeter trim
        ctx.strokeStyle = run.bossActive ? '#ef4444' : '#b45309';
        ctx.lineWidth = 5;
        ctx.strokeRect(ox + wallT, oy + wallT, ws - wallT * 2, ws - wallT * 2);
    }

    function drawSupermarketWorld(ctx, W, H, camX, camY, run) {
        const ws = window.SS_DATA.WORLD_SIZE;
        const st = run.stage;
        const tile = 96;
        const ox = W * 0.5 - camX;
        const oy = H * 0.5 - camY;

        // 1. Clean Bright Japanese Supermarket Linoleum Tiles
        ctx.fillStyle = st.floorA || '#dbd5c5';
        ctx.fillRect(0, 0, W, H);

        const sx0 = Math.max(0, Math.floor((camX - W * 0.5) / tile) * tile);
        const sx1 = Math.min(ws, Math.ceil((camX + W * 0.5) / tile) * tile);
        const sy0 = Math.max(0, Math.floor((camY - H * 0.5) / tile) * tile);
        const sy1 = Math.min(ws, Math.ceil((camY + H * 0.5) / tile) * tile);

        ctx.fillStyle = st.floorB || '#cfc8b4';
        for (let wx = sx0; wx < sx1; wx += tile) {
            for (let wy = sy0; wy < sy1; wy += tile) {
                if (((wx / tile + wy / tile) & 1) === 0) {
                    ctx.fillRect(wx + ox, wy + oy, tile, tile);
                }
            }
        }

        // Subtle polished tile seam grid
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.12)';
        ctx.lineWidth = 1;
        for (let wx = sx0; wx <= sx1; wx += tile) {
            ctx.beginPath(); ctx.moveTo(wx + ox, Math.max(0, oy)); ctx.lineTo(wx + ox, Math.min(H, oy + ws)); ctx.stroke();
        }
        for (let wy = sy0; wy <= sy1; wy += tile) {
            ctx.beginPath(); ctx.moveTo(Math.max(0, ox), wy + oy); ctx.lineTo(Math.min(W, ox + ws), wy + oy); ctx.stroke();
        }

        // 2. Supermarket Aisle Guide Lanes & Central Bargain Carpet Plaza!
        const cx = ws * 0.5 + ox, cy = ws * 0.5 + oy;
        // Central red/gold "特売広場" floor mat
        ctx.save();
        ctx.fillStyle = 'rgba(220, 38, 38, 0.13)';
        ctx.strokeStyle = 'rgba(185, 28, 28, 0.34)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(cx - 230, cy - 170, 460, 340, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(153, 27, 27, 0.22)';
        ctx.font = '900 28px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★ 本日大特売 50% OFF ★', cx, cy - 18);
        ctx.font = '900 14px "Noto Sans JP", sans-serif';
        ctx.fillText('商店街スーパー タイムセール特設会場', cx, cy + 16);

        // Floor directional decals in aisles
        ctx.fillStyle = 'rgba(51, 65, 85, 0.24)';
        ctx.font = '900 15px "Noto Sans JP", sans-serif';
        ctx.fillText('▲ 🥬 青果・🐟 鮮魚・🍱 惣菜 ▲', cx, 260 + oy);
        ctx.fillText('▼ 🛒 レジ・自動ドア入口 ▼', cx, 1940 + oy);
        ctx.restore();

        // 3. Perimeter Supermarket Walls (Refrigerated Cases, Shelves, Checkout Registers)
        drawSupermarketPerimeter(ctx, W, H, ox, oy, ws, run);

        // 4. Stocked In-Store Gondola Islands & Bargain Wagons
        const islands = window.SS_DATA.SUPERMARKET_ISLANDS || [];
        for (let i = 0; i < islands.length; i++) {
            const isl = islands[i];
            const sx = isl.x + ox, sy = isl.y + oy;
            if (sx + isl.w * 0.6 < 0 || sx - isl.w * 0.6 > W || sy + isl.h * 0.6 < 0 || sy - isl.h * 0.6 > H) continue;
            drawSupermarketIsland(ctx, isl, ox, oy);
        }

        // Stage ambient lighting tint (Morning / Sunset / Closing / Midnight)
        if (st.ambientTint) {
            ctx.fillStyle = st.ambientTint;
            ctx.fillRect(0, 0, W, H);
        }
    }

    // =========================================================================
    // 2. Brand-New Original Boss: 『極安大帝・レジ皇帝（レジ・カイザー）』
    //    Rich hand-crafted BACK ALLEY BRAWL humanoid style!
    // =========================================================================
    function drawRegiKaiserBoss(ctx, sx, sy, e, t) {
        const awak = (e.hp / e.maxHp) <= 0.50;
        const facing = e.facing || 1;
        const stride = Math.sin(t * 9 + e.seed) * 10;
        const bob = Math.abs(Math.sin(t * 9 + e.seed)) * 4;
        const isDashing = (e.dashTimer > 0);
        const isTele = (e.telegraphTimer > 0);

        ctx.save();
        ctx.translate(sx, sy);

        // 1. Imperial Boss Floor Aura Ring (Gold -> Blazing Crimson when Awakened!)
        const auraR = e.r * (awak ? 1.85 : 1.55) + Math.sin(t * 8) * 5;
        const ag = ctx.createRadialGradient(0, 4, 10, 0, 4, auraR);
        ag.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.55)' : 'rgba(250, 204, 21, 0.45)');
        ag.addColorStop(0.65, awak ? 'rgba(249, 115, 22, 0.22)' : 'rgba(234, 179, 8, 0.16)');
        ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(0, 4, auraR, 0, Math.PI * 2); ctx.fill();

        // Rotating Price-Emperor Floor Circle
        ctx.save();
        ctx.translate(0, 14);
        ctx.scale(1, 0.42);
        ctx.rotate(t * (awak ? 2.4 : 1.0));
        ctx.strokeStyle = awak ? '#ef4444' : '#facc15';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.arc(0, 0, e.r * 1.15, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath(); ctx.ellipse(0, 24, 34, 12, 0, 0, Math.PI * 2); ctx.fill();

        // Apply facing & slight dynamic lean during charge/attack!
        ctx.scale(facing, 1);
        ctx.translate(0, -bob);
        if (isDashing) ctx.rotate(0.18);

        const coatMain = awak ? '#b91c1c' : '#1e3a8a';
        const coatDark = awak ? '#7f1d1d' : '#172554';

        // 2. Legs & Polished Store-Manager Shoes
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#020617'; ctx.lineWidth = 2.2;
        // Back leg
        ctx.beginPath(); ctx.roundRect(-14 - stride * 0.5, 2, 12, 22, 4); ctx.fill(); ctx.stroke();
        // Front leg
        ctx.beginPath(); ctx.roundRect(2 + stride * 0.5, 2, 12, 22, 4); ctx.fill(); ctx.stroke();
        // Shoes
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.ellipse(-7 - stride * 0.5, 24, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(9 + stride * 0.5, 24, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 3. Flowing Imperial Festival Happi Coat (極安ハッピロングコート)
        ctx.fillStyle = coatMain; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-26, -30);
        ctx.lineTo(26, -30);
        ctx.lineTo(32, 12);
        ctx.lineTo(-32, 12);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Crisp White Dress Shirt & Flapping Red Manager Necktie
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(10, -30); ctx.lineTo(7, 2); ctx.lineTo(-7, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.4;
        const tieSway = Math.sin(t * 10) * 3;
        ctx.beginPath();
        ctx.moveTo(-3.5, -28); ctx.lineTo(3.5, -28);
        ctx.lineTo(5 + tieSway, -4); ctx.lineTo(tieSway, 2); ctx.lineTo(-5 + tieSway, -4);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // White Happi Lapels with "極安" / "特売" Gold Trim
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-15, -30, 5, 36);
        ctx.fillRect(10, -30, 5, 36);

        // Championship Golden "¥" Belt Buckle
        ctx.fillStyle = '#09090b'; ctx.fillRect(-24, -2, 48, 8);
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(-9, -5, 18, 14, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#451a03'; ctx.font = '900 10px "Black Ops One", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('¥', 0, 2);

        // 4. Twin Golden Cash-Register Shoulder Pauldrons!
        [[-27, -28], [11, -28]].forEach(([px, py]) => {
            ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(px, py, 16, 15, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b';
            ctx.fillRect(px + 2.5, py + 3, 11, 6);
            ctx.fillStyle = awak ? '#ef4444' : '#4ade80';
            ctx.fillRect(px + 4, py + 4.5, 8, 3);
        });

        // 5. Left Arm + Automatic Pricing Label Gun (自動精算ラベルガン)
        ctx.save();
        ctx.translate(-22, -16);
        ctx.rotate(isTele ? -0.45 : -0.15);
        ctx.fillStyle = coatDark; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-10, -4, 14, 22, 5); ctx.fill(); ctx.stroke();
        // Label Gun body
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(-20, 10, 22, 11, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = awak ? '#ef4444' : '#fde047';
        ctx.beginPath(); ctx.arc(-20, 15.5, isTele ? 6 : 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // 6. Humanoid Store-Manager Head (Silver Hair + Handlebar Mustache + Red Barcode Visor + SALE KING Crown!)
        ctx.save();
        ctx.translate(0, -44);
        // Face
        ctx.fillStyle = '#fed7aa'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Slicked-back silver hair
        ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, -4, 16.5, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Glowing Red Barcode-Scanner Visor Shades
        ctx.fillStyle = '#09090b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-13, -6, 26, 9, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = awak ? '#ef4444' : '#38bdf8';
        ctx.fillRect(-10, -3.5, 5, 4); ctx.fillRect(-3, -3.5, 2, 4); ctx.fillRect(1, -3.5, 4, 4); ctx.fillRect(7, -3.5, 3, 4);
        // Magnificent White Handlebar Mustache!
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.quadraticCurveTo(-8, 1, -15, 7);
        ctx.quadraticCurveTo(-8, 12, 0, 8);
        ctx.quadraticCurveTo(8, 12, 15, 7);
        ctx.quadraticCurveTo(8, 1, 0, 5);
        ctx.fill(); ctx.stroke();

        // Ornate Neon Golden Price-Tag Crown ("SALE KING")
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -14); ctx.lineTo(-17, -27); ctx.lineTo(-7, -20);
        ctx.lineTo(0, -31); ctx.lineTo(7, -20); ctx.lineTo(17, -27); ctx.lineTo(14, -14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Flashing Patrol Gem in Awakened Mode!
        ctx.fillStyle = awak ? (Math.floor(t * 16) % 2 === 0 ? '#ef4444' : '#fef08a') : '#ef4444';
        ctx.beginPath(); ctx.arc(0, -21, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // 7. Right Arm + Towering 『黄金値札ハルバード（Golden Barcode Halberd）』!
        ctx.save();
        ctx.translate(22, -14);
        const swing = isDashing ? Math.sin(t * 32) * 0.9 : (isTele ? -0.85 : Math.sin(t * 5) * 0.14);
        ctx.rotate(swing);
        // Polearm shaft
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
        ctx.fillRect(2, -52, 6, 78); ctx.strokeRect(2, -52, 6, 78);
        // Giant Price-Tag Halberd Blade!
        ctx.fillStyle = awak ? '#ef4444' : '#fef08a';
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(8, -50);
        ctx.lineTo(34, -42);
        ctx.lineTo(38, -22);
        ctx.lineTo(8, -14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Glowing red blade edge + "値上" / "極安" glyph
        ctx.fillStyle = awak ? '#fef08a' : '#dc2626';
        ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(awak ? '3倍' : '極安', 22, -32);
        // Hand gripping pole
        ctx.fillStyle = '#fed7aa'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(5, 4, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();

        // Hit flash glint
        if (e.hitFlash > 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.beginPath(); ctx.arc(0, -14, 34, 0, Math.PI * 2); ctx.fill();
        }

        ctx.restore();
    }

    // =========================================================================
    // 3. Pickups, Authentic Main-Game Enemies, Sachiko & Weapons
    // =========================================================================
    function drawPickup(ctx, p, sx, sy, t) {
        const bob = Math.sin(t * 6 + p.phase) * 2.4;
        if (p.kind === 'xp') {
            const big = p.val >= 20;
            const r = big ? 8 : (p.val >= 8 ? 6.5 : 5.2);
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = big ? '#e11d48' : (p.val >= 8 ? '#9333ea' : '#0284c7');
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.85, 0);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.beginPath(); ctx.arc(-1.2, -1.5, r * 0.25, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        } else if (p.kind === 'bp') {
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#451a03'; ctx.font = '900 9px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('¥', 0, 0.5);
            ctx.restore();
        } else if (p.kind === 'bento') {
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = '#14532d'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(-12, -9, 24, 18, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.font = '900 11px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🍱', 0, 0.5);
            ctx.restore();
        } else if (p.kind === 'magnet') {
            ctx.save();
            ctx.translate(sx, sy + bob);
            ctx.fillStyle = '#581c87'; ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 11px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🧲', 0, 0.5);
            ctx.restore();
        }
    }

    function drawEnemy(ctx, e, sx, sy, t) {
        // Brand-new Original Boss: 『極安大帝・レジ皇帝』
        if (e.kind === 'boss_kaiser') {
            drawRegiKaiserBoss(ctx, sx, sy, e, t);
            // 50% OFF sticker badge on boss too!
            if (e.stickerTimer > 0) {
                const by = sy - e.r - 42;
                ctx.save();
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(sx - 24, by - 9, 48, 18, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#b91c1c'; ctx.font = '900 10px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('半額!!', sx, by + 0.5);
                ctx.restore();
            }
            return;
        }

        // Authentic Main-Game Humanoid Characters!
        // Ground shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + e.r * 0.72, e.r * 0.95, e.r * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();

        // Elite / Mid-Boss glowing ring
        if (e.isElite) {
            ctx.strokeStyle = (e.kind === 'mid_kinoko' || e.kind === 'mid_matron') ? '#ef4444' : '#f59e0b';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(sx, sy + e.r * 0.72, e.r * 1.15, e.r * 0.48, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        const charId = e.charId || 'ume';
        const facing = e.facing || 1;
        const frameIdx = Math.floor(t * 7 + e.seed) % 4;
        const spr = getCharSpriteFrame(charId, frameIdx, t);

        if (spr) {
            const ratio = (e.drawScale || 0.42) / SPR_BAKE_SC;
            const dw = SPR_W * ratio;
            const dh = SPR_H * ratio;
            const footY = sy + e.r * 0.78;
            ctx.save();
            ctx.translate(sx, footY);
            if (facing < 0) ctx.scale(-1, 1);
            ctx.drawImage(spr, -SPR_CX * ratio, -SPR_FOOT_Y * ratio, dw, dh);
            ctx.restore();
        } else {
            // Safe fallback only if main-game renderer unavailable
            ctx.fillStyle = '#9333ea'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(sx, sy, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // Fast white hit flash overlay (iOS-friendly, zero ctx.filter lag!)
        if (e.hitFlash > 0) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath(); ctx.arc(sx, sy - e.r * 0.35, e.r * 0.85, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // 🏷️ 50% OFF Sticker Debuff Badge!
        if (e.stickerTimer > 0) {
            const by = sy - e.r * 2.15 - 10;
            ctx.save();
            ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(sx - 18, by - 7, 36, 14, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#b91c1c'; ctx.font = '900 8.5px "Black Ops One", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('半額!!', sx, by + 0.5);
            ctx.restore();
        }

        // Crisp HP bar under damaged enemies (or always on mid-bosses!)
        if (e.hp < e.maxHp || e.kind === 'mid_kinoko' || e.kind === 'mid_matron') {
            const bw = Math.max(26, e.r * 1.5);
            const bx = sx - bw * 0.5;
            const by = sy + e.r * 0.92 + 3;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
            ctx.fillStyle = e.stickerTimer > 0 ? '#fde047' : '#ef4444';
            ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4);
        }
    }

    function drawPlayer(ctx, p, sx, sy, t) {
        if (p.rushTimer > 0) {
            const rg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 66);
            rg.addColorStop(0, 'rgba(254, 240, 138, 0.88)');
            rg.addColorStop(0.55, 'rgba(249, 115, 22, 0.52)');
            rg.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(sx, sy, 66, 0, Math.PI * 2); ctx.fill();
        }

        // Subtle player ring so Sachiko always stands out immediately on bright supermarket floor!
        ctx.strokeStyle = p.rushTimer > 0 ? '#ef4444' : 'rgba(225, 29, 72, 0.65)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(sx, sy + 18, 22, 9, 0, 0, Math.PI * 2); ctx.stroke();

        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 18, 18, 7, 0, 0, Math.PI * 2); ctx.fill();

        const blink = (p.invuln > 0 && Math.floor(t * 20) % 2 === 0 && p.rushTimer <= 0);
        const drew = drawAuthenticCharLive(ctx, 'sachiko', sx, sy + 20, 0.42, {
            facing: p.facing || 1,
            state: p.rushTimer > 0 ? 'attack' : (p.moving ? 'walk' : 'idle'),
            attackType: p.rushTimer > 0 ? 'special' : 'light',
            alpha: blink ? 0.45 : 1.0,
            animTime: t * 60
        });

        if (!drew) {
            ctx.save();
            ctx.globalAlpha = blink ? 0.45 : 1;
            ctx.fillStyle = '#e11d48'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        // World-space HP bar
        const bw = 44, bh = 5;
        const bx = sx - bw * 0.5, by = sy + 27;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        const hpRatio = Math.max(0, Math.min(1, p.hp / p.maxHp));
        ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : (hpRatio > 0.25 ? '#f59e0b' : '#ef4444');
        ctx.fillRect(bx, by, bw * hpRatio, bh);
    }

    function drawProjectilesAndWeapons(ctx, run, ox, oy, t) {
        // 1. Orbiting Shopping Baskets
        (run.orbitals || []).forEach((ob) => {
            const sx = ob.x + ox, sy = ob.y + oy;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(t * 6 + ob.idx);
            const r = ob.r;
            ctx.fillStyle = ob.lv >= 5 ? '#facc15' : '#0284c7';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(-r * 0.9, -r * 0.72, r * 1.8, r * 1.44, 5); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-r * 0.4, -r * 0.65); ctx.lineTo(-r * 0.4, r * 0.65);
            ctx.moveTo(r * 0.4, -r * 0.65);  ctx.lineTo(r * 0.4, r * 0.65);
            ctx.stroke();
            ctx.restore();
        });

        // 2. Ground AoE Rings, Fish Slams & Boss Telegraphs!
        (run.effects || []).forEach((fx) => {
            const sx = fx.x + ox, sy = fx.y + oy;
            const prog = 1 - fx.life / fx.maxLife;
            ctx.save();
            if (fx.kind === 'sticker_wave') {
                const rr = fx.maxR * (0.2 + prog * 0.8);
                ctx.globalAlpha = Math.max(0, 1 - prog);
                ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.arc(sx, sy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
                ctx.font = '900 16px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.strokeText('50% OFF!!', sx, sy - rr * 0.55);
                ctx.fillStyle = '#fef08a';
                ctx.fillText('50% OFF!!', sx, sy - rr * 0.55);
            } else if (fx.kind === 'fish_drop') {
                const fallY = sy - Math.max(0, (0.35 - prog) * 320);
                if (prog >= 0.32) {
                    const ip = (prog - 0.32) / 0.68;
                    ctx.globalAlpha = Math.max(0, 1 - ip);
                    ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
                    ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 3.5;
                    ctx.beginPath(); ctx.arc(sx, sy, fx.maxR * (0.45 + ip * 0.65), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                } else {
                    ctx.strokeStyle = 'rgba(29, 78, 216, 0.72)'; ctx.lineWidth = 2.4;
                    ctx.beginPath(); ctx.arc(sx, sy, fx.maxR * 0.7, 0, Math.PI * 2); ctx.stroke();
                }
                ctx.globalAlpha = Math.max(0, 1 - Math.max(0, prog - 0.55) * 2.2);
                ctx.translate(sx, fallY);
                ctx.rotate(-0.35);
                ctx.fillStyle = '#60a5fa'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(35, -12); ctx.lineTo(35, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-14, -3, 3, 0, Math.PI * 2); ctx.fill();
            } else if (fx.kind === 'boss_warn') {
                ctx.globalAlpha = 0.42 + 0.32 * Math.sin(t * 24);
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = fx.width || 24;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + Math.cos(fx.angle) * (fx.len || 680), sy + Math.sin(fx.angle) * (fx.len || 680));
                ctx.stroke();
            } else if (fx.kind === 'boss_laser') {
                ctx.globalAlpha = Math.max(0, 1 - prog);
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = (fx.width || 26) * (1.2 - prog * 0.5);
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + Math.cos(fx.angle) * (fx.len || 680), sy + Math.sin(fx.angle) * (fx.len || 680));
                ctx.stroke();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 8;
                ctx.stroke();
            } else if (fx.kind === 'boss_dash_warn') {
                ctx.globalAlpha = 0.45 + 0.30 * Math.sin(t * 24);
                ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 44;
                ctx.setLineDash([14, 10]);
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + Math.cos(fx.angle) * 380, sy + Math.sin(fx.angle) * 380);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();
        });

        // 3. Player Projectiles
        (run.projectiles || []).forEach((pr) => {
            const sx = pr.x + ox, sy = pr.y + oy;
            ctx.save();
            ctx.translate(sx, sy);
            if (pr.kind === 'leek') {
                ctx.rotate(t * 16 + pr.id);
                const s = pr.r / 18;
                ctx.scale(s, s);
                ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.roundRect(-4.5, -20, 9, 20, 3); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.roundRect(-5.5, -2, 11, 22, 3); ctx.fill(); ctx.stroke();
            } else if (pr.kind === 'flyer') {
                ctx.rotate(Math.atan2(pr.vy, pr.vx));
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#be123c'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.roundRect(-11, -7, 22, 14, 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#e11d48'; ctx.fillRect(-7, -3, 14, 6);
            } else if (pr.kind === 'cart') {
                ctx.rotate(Math.atan2(pr.vy, pr.vx));
                const r = pr.r;
                ctx.fillStyle = '#ea580c'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(-r, -r * 0.72, r * 2, r * 1.44, 7); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 12px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('SALE', 0, 1);
            }
            ctx.restore();
        });

        // 4. Enemy Bullets (Red Price Tags / Selfie Flashes / Cash Wads)
        (run.enemyBullets || []).forEach((b) => {
            const sx = b.x + ox, sy = b.y + oy;
            ctx.save();
            ctx.translate(sx, sy);
            if (b.shape === 'tag') {
                ctx.rotate(Math.atan2(b.vy, b.vx));
                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-11, -7, 22, 14, 3); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 8px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('3倍', 0, 0.5);
            } else {
                ctx.fillStyle = b.color || '#dc2626';
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(0, 0, b.r || 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(-2, -2, (b.r || 8) * 0.3, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        });
    }

    function drawParticlesAndPopups(ctx, run, ox, oy) {
        (run.particles || []).forEach((pt) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(pt.x + ox, pt.y + oy, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        });

        (run.popups || []).forEach((pp) => {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (pp.life / pp.maxLife) * 1.6);
            ctx.font = `900 ${pp.big ? 16 : 13}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4;
            ctx.strokeText(pp.text, pp.x + ox, pp.y + oy);
            ctx.fillStyle = pp.color || '#fef08a';
            ctx.fillText(pp.text, pp.x + ox, pp.y + oy);
            ctx.restore();
        });
    }

    function drawOverlays(ctx, W, H, run, camX, camY, t, viewZoom) {
        const z = viewZoom || 1;
        // Subtle Overhead Supermarket Red/White/Yellow Bargain Bunting Flags along very top edge!
        ctx.save();
        ctx.globalAlpha = 0.52;
        const flagStep = 44;
        const flagOffset = -((camX * 0.35 * z) % (flagStep * 3));
        const flagCols = ['#dc2626', '#fef08a', '#ffffff'];
        let fi = 0;
        for (let fx = flagOffset - flagStep * 3; fx < W + flagStep; fx += flagStep) {
            const sway = Math.sin(t * 3 + fi * 0.7) * 2;
            ctx.fillStyle = flagCols[fi % 3];
            ctx.beginPath();
            ctx.moveTo(fx, 0); ctx.lineTo(fx + flagStep - 6, 0);
            ctx.lineTo(fx + (flagStep - 6) * 0.5 + sway, 15);
            ctx.closePath(); ctx.fill();
            fi++;
        }
        ctx.restore();

        // Offscreen Boss Pointer Arrow (converted accurately from zoomed world space to screen space!)
        const boss = (run.enemies || []).find((e) => !e.dead && e.isBoss);
        if (boss) {
            const bsx = (boss.x - camX) * z + W * 0.5;
            const bsy = (boss.y - camY) * z + H * 0.5;
            if (bsx < 16 || bsx > W - 16 || bsy < 16 || bsy > H - 16) {
                const ang = Math.atan2(bsy - H * 0.5, bsx - W * 0.5);
                const ax = Math.max(26, Math.min(W - 26, W * 0.5 + Math.cos(ang) * (W * 0.42)));
                const ay = Math.max(38, Math.min(H - 32, H * 0.5 + Math.sin(ang) * (H * 0.40)));
                ctx.save();
                ctx.translate(ax, ay);
                ctx.rotate(ang);
                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -10); ctx.lineTo(-6, 0); ctx.lineTo(-10, 10); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        // Boss / Wave Announcement Banner
        if (run.bannerTimer > 0 && run.bannerText) {
            ctx.save();
            const bw = Math.min(W - 24, 440);
            const bx = (W - bw) * 0.5, by = 18;
            ctx.fillStyle = 'rgba(153, 27, 27, 0.92)';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, 36, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 13.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(run.bannerText, W * 0.5, by + 18.5, bw - 18);
            ctx.restore();
        }

        // Floating 360° Touch Joystick
        const joy = run.joy;
        if (joy && joy.active) {
            ctx.save();
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
            ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(joy.ox, joy.oy, joy.maxR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            ctx.fillStyle = 'rgba(234, 88, 12, 0.85)';
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(joy.kx, joy.ky, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }
    }

    function render(ctx, W, H, run, dpr, viewZoom) {
        const scale = dpr || 1;
        const z = (viewZoom && viewZoom > 0.25) ? viewZoom : 1;
        const vW = W / z;
        const vH = H / z;
        window.frameCounter = Math.floor((run.time || 0) * 60);

        // 1. World Space Pass (zoomed out cleanly on mobile so player sees a wide tactical arena!)
        ctx.setTransform(scale * z, 0, 0, scale * z, 0, 0);
        ctx.clearRect(0, 0, vW, vH);

        const p = run.player;
        const shX = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
        const shY = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
        const camX = p.x + shX;
        const camY = p.y + shY;
        const ox = vW * 0.5 - camX;
        const oy = vH * 0.5 - camY;
        const t = run.time || 0;

        drawSupermarketWorld(ctx, vW, vH, camX, camY, run);

        (run.pickups || []).forEach((pk) => {
            const sx = pk.x + ox, sy = pk.y + oy;
            if (sx < -28 || sx > vW + 28 || sy < -28 || sy > vH + 28) return;
            drawPickup(ctx, pk, sx, sy, t);
        });

        const actors = [];
        (run.enemies || []).forEach((e) => {
            const sx = e.x + ox, sy = e.y + oy;
            if (sx < -120 || sx > vW + 120 || sy < -120 || sy > vH + 120) return;
            actors.push({ y: e.y, kind: 'enemy', obj: e, sx, sy });
        });
        actors.push({ y: p.y, kind: 'player', obj: p, sx: p.x + ox, sy: p.y + oy });
        actors.sort((a, b) => a.y - b.y);

        actors.forEach((a) => {
            if (a.kind === 'player') drawPlayer(ctx, a.obj, a.sx, a.sy, t);
            else drawEnemy(ctx, a.obj, a.sx, a.sy, t);
        });

        drawProjectilesAndWeapons(ctx, run, ox, oy, t);
        drawParticlesAndPopups(ctx, run, ox, oy);

        // 2. Screen Space Overlay Pass (1:1 CSS pixels — crisp joystick, banners, arrow & hurt flash!)
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        if (run.hurtFlash > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(239, 68, 68, ${run.hurtFlash * 0.34})`;
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
        }

        drawOverlays(ctx, W, H, run, camX, camY, t, z);
    }

    window.SS_RENDER = {
        render
    };
})();
