// ============================================================================
// BACK ALLEY MEDAL PUSHER 777 — Main Controller, BP Sync, Multi-Rate Tables,
// Touch/Hold Rapid-Drop & P&L Tracker
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const PUSHER_SAVE_KEY = 'back_alley_medal_pusher_save_v1';
    const RATES = [10, 50, 100, 500, 1000];

    let coinRate = 50;
    let world = null;
    let stats = null;
    let lastTs = 0;
    let saveAccum = 0;

    // Input & Auto-fire state
    let pointerHolding = false;
    let holdDropCooldown = 0;
    let autoFire = false;
    let autoCooldown = 0;
    let fanQueue = [];
    let fanCooldown = 0;

    // =========================================================================
    // 1. Main Save (BP & SlotJack Unlock) & Pusher Save Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isSlotJackUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.slotjack) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.slotjack)
        );
    }

    function getBP() {
        const ms = loadMainSave();
        return (ms && typeof ms.brawlPoints === 'number') ? Math.max(0, Math.floor(ms.brawlPoints)) : 0;
    }

    function addBP(delta) {
        let ms = loadMainSave();
        if (!ms) ms = { brawlPoints: 0, vsUnlocked: {}, challengeUnlocked: {} };
        const cur = typeof ms.brawlPoints === 'number' ? ms.brawlPoints : 0;
        ms.brawlPoints = Math.max(0, Math.floor(cur + delta));
        try { localStorage.setItem(MAIN_SAVE_KEY, JSON.stringify(ms)); } catch (_) {}
        refreshHud();
        return ms.brawlPoints;
    }

    function loadPusherData() {
        const def = {
            coinRate: 50,
            totalSpent: 0,
            totalReturned: 0,
            totalProfit: 0,
            jackpots: 0,
            slotWins: 0,
            bestDropBP: 0,
            tables: {}
        };
        try {
            const raw = localStorage.getItem(PUSHER_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const merged = Object.assign({}, def, d);
                merged.coinRate = RATES.includes(Number(merged.coinRate)) ? Number(merged.coinRate) : 50;
                merged.totalSpent = Math.max(0, Math.floor(Number(merged.totalSpent) || 0));
                merged.totalReturned = Math.max(0, Math.floor(Number(merged.totalReturned) || 0));
                merged.totalProfit = merged.totalReturned - merged.totalSpent;
                if (!merged.tables || typeof merged.tables !== 'object') merged.tables = {};
                return merged;
            }
        } catch (_) {}
        return def;
    }

    function persistPusherData() {
        if (!stats) return;
        if (world) {
            stats.tables[String(coinRate)] = world.exportSnapshot();
        }
        stats.coinRate = coinRate;
        stats.totalProfit = (stats.totalReturned || 0) - (stats.totalSpent || 0);
        try { localStorage.setItem(PUSHER_SAVE_KEY, JSON.stringify(stats)); } catch (_) {}
    }

    // =========================================================================
    // 2. World Initialization (Dedicated Saved Table per Coin Rate!)
    // =========================================================================
    function initWorldForRate(rate) {
        if (world && stats) {
            stats.tables[String(coinRate)] = world.exportSnapshot();
        }
        coinRate = RATES.includes(Number(rate)) ? Number(rate) : 50;
        const savedTable = (stats && stats.tables && stats.tables[String(coinRate)]) || null;

        world = window.MP_PHYSICS.createWorld(savedTable, {
            onCoinCollected(coinVal, xPos, isBig) {
                const bpGain = coinVal * coinRate;
                addBP(bpGain);
                stats.totalReturned += bpGain;
                if (bpGain > (stats.bestDropBP || 0)) stats.bestDropBP = bpGain;
                world.spawnPopup(`+${bpGain.toLocaleString()}BP`, xPos, window.MP_PHYSICS.FRONT_EDGE - 10, isBig ? '#7dd3fc' : '#4ade80', isBig);
                renderPnlStrip();
            },
            onDirectBonus(medalCount) {
                const bpGain = medalCount * coinRate;
                addBP(bpGain);
                stats.totalReturned += bpGain;
                if (bpGain > (stats.bestDropBP || 0)) stats.bestDropBP = bpGain;
                renderPnlStrip();
                persistPusherData();
            },
            onSlotWin(sym) {
                stats.slotWins = (stats.slotWins || 0) + 1;
                if (sym.fever) stats.jackpots = (stats.jackpots || 0) + 1;
                persistPusherData();
            },
            onRoulettePrize(seg) {
                if (seg.kind === 'mega' || seg.kind === 'fever') {
                    stats.jackpots = (stats.jackpots || 0) + 1;
                }
                persistPusherData();
            }
        });

        autoFire = false;
        fanQueue = [];
        syncRateButtons();
        syncAutoButton();
        refreshHud();
        renderPnlStrip();
        persistPusherData();
    }

    // =========================================================================
    // 3. Coin Spending & Firing Logic
    // =========================================================================
    function tryDropOne(targetX) {
        if (!world || world.roulette.active) return false;
        const bp = getBP();
        if (bp < coinRate) {
            if (autoFire) {
                autoFire = false;
                syncAutoButton();
            }
            world.spawnPopup('BP不足!', world.aimX, 180, '#f87171', false);
            return false;
        }
        addBP(-coinRate);
        stats.totalSpent += coinRate;
        world.dropPlayerCoin(targetX !== undefined ? targetX : world.aimX);
        renderPnlStrip();
        return true;
    }

    function triggerFanDrop() {
        if (!world || world.roulette.active) return;
        const bp = getBP();
        if (bp < coinRate) {
            world.spawnPopup('BP不足!', 0, 200, '#f87171', false);
            return;
        }
        if (window.MP_AUDIO) window.MP_AUDIO.init();
        // Queue up to 5 spread coins across the shelf!
        const spots = [-122, -62, 0, 62, 122];
        const afford = Math.min(5, Math.floor(bp / coinRate));
        for (let i = 0; i < afford; i++) {
            fanQueue.push(spots[i] + (Math.random() - 0.5) * 14);
        }
    }

    // =========================================================================
    // 4. HUD, Rate Bar & Cumulative P&L UI
    // =========================================================================
    function fitCabinetCanvas() {
        const wrap = document.getElementById('cabinet-wrap');
        const cv = document.getElementById('pusherCanvas');
        if (!wrap || !cv) return;
        const availW = Math.max(0, wrap.clientWidth - 4);
        const availH = Math.max(0, wrap.clientHeight - 4);
        if (availW < 20 || availH < 20) return;
        const ratio = 540 / 760;
        let w = availW;
        let h = w / ratio;
        if (h > availH) {
            h = availH;
            w = h * ratio;
        }
        cv.style.width = `${Math.floor(w)}px`;
        cv.style.height = `${Math.floor(h)}px`;
    }

    function refreshHud() {
        const bp = getBP();
        const el = document.getElementById('hud-bp');
        if (el) el.textContent = `${bp.toLocaleString()} BP`;

        const reliefBtn = document.getElementById('btn-relief-bp');
        if (reliefBtn) {
            reliefBtn.style.display = (bp < 100) ? 'inline-flex' : 'none';
        }

        const sub1 = document.getElementById('lbl-drop1-sub');
        if (sub1) sub1.textContent = `-${coinRate.toLocaleString()} BP`;
        const sub5 = document.getElementById('lbl-drop5-sub');
        if (sub5) sub5.textContent = `-${(coinRate * 5).toLocaleString()} BP`;
    }

    function syncRateButtons() {
        document.querySelectorAll('.rate-btn').forEach((b) => {
            b.classList.toggle('active', Number(b.dataset.rate) === coinRate);
        });
    }

    function syncAutoButton() {
        const b = document.getElementById('btn-auto-fire');
        if (!b) return;
        b.classList.toggle('active', autoFire);
        const sub = document.getElementById('lbl-auto-sub');
        if (sub) sub.textContent = autoFire ? 'ON' : 'OFF';
    }

    function renderPnlStrip() {
        if (!stats) return;
        const spent = stats.totalSpent || 0;
        const ret = stats.totalReturned || 0;
        const profit = ret - spent;
        const sign = profit > 0 ? '+' : '';
        const pCls = profit > 0 ? 'pnl-pos' : (profit < 0 ? 'pnl-neg' : 'pnl-zero');
        const roiHtml = spent > 0 ? `<span class="pnl-roi">(回収${Math.round((ret / spent) * 100)}%)</span>` : '';
        const el = document.getElementById('pnl-metrics');
        if (el) {
            el.innerHTML = `
                <div class="pnl-line-top">評価損益 <b class="${pCls}">${sign}${profit.toLocaleString()} BP</b> ${roiHtml}</div>
                <div class="pnl-line-sub"><span>支出 <b>${spent.toLocaleString()}</b></span><span>払戻 <b>${ret.toLocaleString()}</b></span></div>
            `;
        }
    }

    // =========================================================================
    // 5. Canvas Touch / Pointer Aim & Drop Binding
    // =========================================================================
    function bindCanvasControls() {
        const cv = document.getElementById('pusherCanvas');
        if (!cv) return;

        function updateAimFromClientX(clientX) {
            const rect = cv.getBoundingClientRect();
            if (rect.width <= 0) return 0;
            const normX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            const ax = window.MP_RENDER.normXToAimX(normX);
            if (world) world.aimX = ax;
            return ax;
        }

        let lastTouchAt = 0;

        cv.addEventListener('touchstart', (e) => {
            if (e.cancelable) e.preventDefault();
            lastTouchAt = performance.now();
            if (window.MP_AUDIO) window.MP_AUDIO.init();
            if (world && world.roulette && world.roulette.active) {
                world.quickBrakeRoulette();
                return;
            }
            if (!e.touches || !e.touches.length) return;
            const ax = updateAimFromClientX(e.touches[0].clientX);
            pointerHolding = true;
            holdDropCooldown = 0.22;
            tryDropOne(ax);
        }, { passive: false });

        cv.addEventListener('touchmove', (e) => {
            if (e.cancelable) e.preventDefault();
            lastTouchAt = performance.now();
            if (!e.touches || !e.touches.length) return;
            updateAimFromClientX(e.touches[0].clientX);
        }, { passive: false });

        const endTouch = (e) => {
            if (e.cancelable) e.preventDefault();
            lastTouchAt = performance.now();
            if (!e.touches || e.touches.length === 0) pointerHolding = false;
        };
        cv.addEventListener('touchend', endTouch, { passive: false });
        cv.addEventListener('touchcancel', endTouch, { passive: false });

        cv.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch' || performance.now() - lastTouchAt < 500) return;
            e.preventDefault();
            if (window.MP_AUDIO) window.MP_AUDIO.init();
            if (world && world.roulette && world.roulette.active) {
                world.quickBrakeRoulette();
                return;
            }
            const ax = updateAimFromClientX(e.clientX);
            pointerHolding = true;
            holdDropCooldown = 0.22;
            try { cv.setPointerCapture(e.pointerId); } catch (_) {}
            tryDropOne(ax);
        });

        cv.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch' || performance.now() - lastTouchAt < 500) return;
            updateAimFromClientX(e.clientX);
        });

        const endPtr = () => { pointerHolding = false; };
        cv.addEventListener('pointerup', endPtr);
        cv.addEventListener('pointercancel', endPtr);
        cv.addEventListener('pointerleave', endPtr);
    }

    // =========================================================================
    // 6. Main 60fps Game Loop
    // =========================================================================
    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if (world) {
            // Process 5-coin spread queue
            if (fanQueue.length > 0 && !world.roulette.active) {
                fanCooldown -= dt;
                if (fanCooldown <= 0) {
                    const nextX = fanQueue.shift();
                    tryDropOne(nextX);
                    fanCooldown = 0.085;
                }
            }

            // Process hold-to-drop rapid fire
            if (pointerHolding && !world.roulette.active) {
                holdDropCooldown -= dt;
                if (holdDropCooldown <= 0) {
                    tryDropOne(world.aimX);
                    holdDropCooldown = 0.175;
                }
            }

            // Process Auto-Fire (gently tracks checker & sweeps across shelf!)
            if (autoFire && !pointerHolding && !world.roulette.active) {
                // Aim slightly ahead of moving checker for satisfying slot hits!
                const targetAim = Math.max(-135, Math.min(135, world.checkerX + Math.sin(world.time * 1.9) * 32));
                world.aimX += (targetAim - world.aimX) * Math.min(1, dt * 6);
                autoCooldown -= dt;
                if (autoCooldown <= 0) {
                    if (tryDropOne(world.aimX)) {
                        autoCooldown = 0.34;
                    }
                }
            }

            world.step(dt);

            const cv = document.getElementById('pusherCanvas');
            if (cv) {
                const ctx = cv.getContext('2d');
                if (ctx) window.MP_RENDER.render(ctx, world, coinRate);
            }

            saveAccum += dt;
            if (saveAccum >= 3.0) {
                saveAccum = 0;
                persistPusherData();
            }
        }

        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 7. Public App Controls (window.MP_APP)
    // =========================================================================
    window.MP_APP = {
        setRate(r) {
            if (window.MP_AUDIO) { window.MP_AUDIO.init(); window.MP_AUDIO.playClick(780); }
            initWorldForRate(r);
        },
        dropOne() {
            if (window.MP_AUDIO) window.MP_AUDIO.init();
            tryDropOne(world ? world.aimX : 0);
        },
        dropFive() {
            triggerFanDrop();
        },
        toggleAuto() {
            if (window.MP_AUDIO) { window.MP_AUDIO.init(); window.MP_AUDIO.playClick(autoFire ? 560 : 880); }
            autoFire = !autoFire;
            autoCooldown = 0.05;
            syncAutoButton();
        },
        toggleMute() {
            if (!window.MP_AUDIO) return;
            const m = window.MP_AUDIO.toggleMute();
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = m ? '🔇 音OFF' : '🔊 音ON';
        },
        claimReliefBP() {
            if (getBP() >= 100) return;
            addBP(300);
            if (window.MP_AUDIO) window.MP_AUDIO.playSlotWin(false);
        },
        openHelpModal() {
            const ov = document.getElementById('help-overlay');
            if (ov) ov.classList.remove('hidden');
            if (window.MP_AUDIO) window.MP_AUDIO.playClick(740);
        },
        closeHelpModal() {
            const ov = document.getElementById('help-overlay');
            if (ov) ov.classList.add('hidden');
            if (window.MP_AUDIO) window.MP_AUDIO.playClick(460);
        },
        openResetPnlModal() {
            if (!stats) return;
            const spent = stats.totalSpent || 0;
            const ret = stats.totalReturned || 0;
            const profit = ret - spent;
            const sign = profit > 0 ? '+' : '';
            const pCol = profit > 0 ? '#4ade80' : (profit < 0 ? '#f87171' : '#cbd5e1');
            const roi = spent > 0 ? `${Math.round((ret / spent) * 100)}%` : '---';
            const sumEl = document.getElementById('reset-pnl-summary');
            if (sumEl) {
                sumEl.innerHTML = `
                    <div>総支出：<b>${spent.toLocaleString()} BP</b> ／ 総払戻：<b>${ret.toLocaleString()} BP</b></div>
                    <div>現在の評価損益：<b style="color:${pCol};font-size:15px;">${sign}${profit.toLocaleString()} BP</b>（回収率 ${roi}）</div>
                `;
            }
            const ov = document.getElementById('reset-pnl-overlay');
            if (ov) ov.classList.remove('hidden');
            if (window.MP_AUDIO) window.MP_AUDIO.playClick(640);
        },
        closeResetPnlModal() {
            const ov = document.getElementById('reset-pnl-overlay');
            if (ov) ov.classList.add('hidden');
            if (window.MP_AUDIO) window.MP_AUDIO.playClick(420);
        },
        confirmResetPnl() {
            if (!stats) return;
            stats.totalSpent = 0;
            stats.totalReturned = 0;
            stats.totalProfit = 0;
            persistPusherData();
            renderPnlStrip();
            const ov = document.getElementById('reset-pnl-overlay');
            if (ov) ov.classList.add('hidden');
            if (window.MP_AUDIO) window.MP_AUDIO.playClick(920);
        },
        goHub() {
            persistPusherData();
            window.location.href = '../hub.html';
        },
        goMain() {
            persistPusherData();
            window.location.href = '../../index.html';
        }
    };

    window.addEventListener('beforeunload', persistPusherData);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            pointerHolding = false;
            persistPusherData();
        }
    });

    window.addEventListener('DOMContentLoaded', () => {
        if (!isSlotJackUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        stats = loadPusherData();
        bindCanvasControls();
        initWorldForRate(stats.coinRate || 50);
        fitCabinetCanvas();
        setTimeout(fitCabinetCanvas, 80);
        window.addEventListener('resize', fitCabinetCanvas);
        window.addEventListener('orientationchange', () => {
            fitCabinetCanvas();
            setTimeout(fitCabinetCanvas, 150);
            setTimeout(fitCabinetCanvas, 350);
        });
        if (typeof ResizeObserver !== 'undefined') {
            const wrapEl = document.getElementById('cabinet-wrap');
            if (wrapEl) {
                new ResizeObserver(() => fitCabinetCanvas()).observe(wrapEl);
            }
        }
        requestAnimationFrame(tickLoop);
    });
})();
