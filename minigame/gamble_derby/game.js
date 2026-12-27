// ============================================================================
// BACK ALLEY DERBY — Main UI Controller, BP Sync, Mark-Sheet & TV Broadcast Loop
// 本編BP連動・ギャンブル兄やん解放チェック・競馬新聞出走表・マークシート馬券購入・
// パドック生中継・3D TV中継レース・0.25xスローVTR・写真判定・払戻決算
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const DERBY_SAVE_KEY = 'back_alley_gamble_derby_save_v1';

    const TICKET_META = {
        win:      { label: '単勝',   need: 1, ordered: true,  desc: '1着になる馬を1頭予想' },
        place:    { label: '複勝',   need: 1, ordered: false, desc: '3着以内に入る馬を1頭予想' },
        wide:     { label: 'ワイド', need: 2, ordered: false, desc: '3着以内に入る2頭を予想（順不同）' },
        quinella: { label: '馬連',   need: 2, ordered: false, desc: '1着・2着の2頭を予想（順不同）' },
        exacta:   { label: '馬単',   need: 2, ordered: true,  desc: '1着→2着を順番通りに予想' },
        trifecta: { label: '3連単',  need: 3, ordered: true,  desc: '1着→2着→3着を完全的中（超高配当!）' }
    };

    // App State
    let raceNum = 1;
    let currentRace = null;
    let currentSim = null;
    let appPhase = 'betting'; // 'betting' | 'racing' | 'vtr' | 'photo' | 'result'
    let camMode = 'auto';
    let raceSpeed = 1;
    let animTimeSec = 0;
    let lastFrameTs = 0;
    let hoofTimer = 0;

    // VTR & Photo playback state
    let vtrCursor = 0;
    let photoTimer = 0;
    let lastEval = null;

    // Betting state
    let betType = 'win';
    let betPicks = [];
    let betAmount = 300;
    let ticketCart = [];
    let mobileTab = 'card'; // 'card' | 'bet' | 'paddock'

    // =========================================================================
    // 1. Main Save (BP & Keita Unlock) & Derby Stats Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isKeitaUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.keita) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.keita)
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
        refreshBpBadges();
        return ms.brawlPoints;
    }

    function loadDerbyStats() {
        const def = {
            races: 0, wins: 0, g1Wins: 0, keitaWins: 0,
            bestOdds: 0, bestPayout: 0,
            totalSpent: 0, totalReturned: 0, totalProfit: 0
        };
        try {
            const raw = localStorage.getItem(DERBY_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const merged = Object.assign({}, def, d);
                if (typeof d.totalSpent !== 'number' || typeof d.totalReturned !== 'number') {
                    const prevP = Number(d.totalProfit) || 0;
                    merged.totalSpent = prevP < 0 ? Math.abs(prevP) : 0;
                    merged.totalReturned = prevP > 0 ? prevP : 0;
                }
                merged.totalSpent = Math.max(0, Math.floor(Number(merged.totalSpent) || 0));
                merged.totalReturned = Math.max(0, Math.floor(Number(merged.totalReturned) || 0));
                merged.totalProfit = merged.totalReturned - merged.totalSpent;
                return merged;
            }
        } catch (_) {}
        return def;
    }

    function buildPnlMetricsHtml(st) {
        const spent = st.totalSpent || 0;
        const ret = st.totalReturned || 0;
        const profit = ret - spent;
        const sign = profit > 0 ? '+' : '';
        const pCls = profit > 0 ? 'pnl-pos' : (profit < 0 ? 'pnl-neg' : 'pnl-zero');
        const roiHtml = spent > 0 ? `<span class="pnl-roi">(回収${Math.round((ret / spent) * 100)}%)</span>` : '';
        return `
            <span class="pnl-item main-pnl">評価損益 <b class="${pCls}">${sign}${profit.toLocaleString()} BP</b>${roiHtml}</span>
            <span class="pnl-item">支出 <b>${spent.toLocaleString()}</b></span>
            <span class="pnl-item">払戻 <b>${ret.toLocaleString()}</b></span>
        `;
    }

    function renderPnlStrip() {
        const st = loadDerbyStats();
        const el = document.getElementById('pnl-metrics');
        if (el) el.innerHTML = buildPnlMetricsHtml(st);
        const resBar = document.getElementById('res-pnl-bar');
        if (resBar) {
            resBar.innerHTML = `
                <div class="pnl-metrics">${buildPnlMetricsHtml(st)}</div>
                <button type="button" class="pnl-reset-btn" onclick="GD_APP.openResetPnlModal()">🔄 損益リセット</button>
            `;
        }
    }

    function saveDerbyStats(st) {
        try { localStorage.setItem(DERBY_SAVE_KEY, JSON.stringify(st)); } catch (_) {}
    }

    function getBetGatesSet() {
        const s = new Set();
        ticketCart.forEach((tk) => tk.picks.forEach((g) => s.add(Number(g))));
        betPicks.forEach((g) => s.add(Number(g)));
        return s;
    }

    // =========================================================================
    // 2. UI Rendering: Top Header, Race Card (出走表), Mark-Sheet & Cart
    // =========================================================================
    function refreshBpBadges() {
        const bp = getBP();
        const el = document.getElementById('hud-bp');
        if (el) el.textContent = `${bp.toLocaleString()} BP`;
        const reliefBtn = document.getElementById('btn-relief-bp');
        if (reliefBtn) {
            reliefBtn.style.display = (bp < 100 && ticketCart.length === 0) ? 'inline-flex' : 'none';
        }
    }

    function refundCart() {
        if (ticketCart.length === 0) return;
        const sum = ticketCart.reduce((a, t) => a + t.amount, 0);
        ticketCart = [];
        if (sum > 0) addBP(sum);
    }

    function setupNewRace(forcedGrade) {
        if (appPhase === 'betting') refundCart();
        if (window.GD_AUDIO) window.GD_AUDIO.stopCrowdRoar();
        if (window.GD_RENDER) window.GD_RENDER.clearParticles();

        currentRace = window.GD_SIM.generateRace(raceNum, forcedGrade || null);
        currentSim = null;
        lastEval = null;
        betPicks = [];
        ticketCart = [];
        appPhase = 'betting';

        document.getElementById('betting-view').classList.remove('hidden');
        document.getElementById('broadcast-view').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        renderRaceBanner();
        renderPnlStrip();
        renderRaceCard();
        renderBetBuilder();
        renderCart();
        refreshBpBadges();
    }

    function gradeCssClass(grade) {
        if (grade === 'KI') return 'grade-ki';
        if (grade === 'GI') return 'grade-gi';
        if (grade === 'GII') return 'grade-gii';
        if (grade === 'GIII') return 'grade-giii';
        return 'grade-op';
    }

    function renderRaceBanner() {
        const r = currentRace;
        const gradeCls = gradeCssClass(r.grade);
        const gateTag = r.isKI
            ? '<span class="ki-mode-tag">⚡8体異種</span>'
            : (r.isFullGate
                ? `<span class="fullgate-tag">🔥${r.fieldSize}頭フル</span>`
                : `<span class="gatecnt-tag">${r.fieldSize}頭</span>`);
        const surfCls = r.surface === 'turf' ? 'surf-turf' : 'surf-dirt';
        const bEl = document.getElementById('race-header-banner');
        if (!bEl) return;
        bEl.innerHTML = `
            <div class="rh-left">
                <span class="grade-badge ${gradeCls}">${r.grade}</span>
                <div class="rh-info">
                    <div class="rh-title-row">
                        <span class="rh-title">${r.course.short}${r.raceNum}R ${r.name}</span>
                        ${gateTag}
                    </div>
                    <div class="rh-meta-chips">
                        <span class="meta-chip ${surfCls}">${r.surfaceLabel} ${r.distance}m</span>
                        <span class="meta-chip">${r.weather.icon} ${r.weather.cond}</span>
                        <span class="meta-chip">${r.expectedPace}ペース</span>
                        <span class="meta-chip">${r.course.short}コース</span>
                    </div>
                </div>
            </div>
            <div class="rh-actions">
                <button type="button" class="mini-pill" onclick="GD_APP.nextRaceCard()">🔄 次の番組</button>
                <button type="button" class="mini-pill gold" onclick="GD_APP.nextRaceCard('GI')">🏆 GI開催</button>
                <button type="button" class="mini-pill ki" onclick="GD_APP.nextRaceCard('KI')">⚡ KI開催</button>
            </div>
        `;
    }

    function rankColor(rk) {
        if (rk === 'S') return '#fde047';
        if (rk === 'A') return '#f472b6';
        if (rk === 'B') return '#38bdf8';
        if (rk === 'C') return '#86efac';
        return '#94a3b8';
    }

    function aptColor(a) {
        if (a === '◎') return '#fde047';
        if (a === '○') return '#4ade80';
        if (a === '△') return '#fb923c';
        return '#f87171';
    }

    function renderRaceCard() {
        const r = currentRace;
        const tbody = document.getElementById('race-card-body');
        if (!tbody) return;
        const SIM = window.GD_SIM;
        const selectedSet = new Set(betPicks.map(Number));
        const backedSet = new Set();
        ticketCart.forEach((tk) => tk.picks.forEach((g) => backedSet.add(Number(g))));

        tbody.innerHTML = r.horses.map((h) => {
            const surfApt = r.surface === 'turf' ? h.turfApt : h.dirtApt;
            const distApt = h.distApts[r.distCat] || '○';
            const isSel = selectedSet.has(h.gateNum);
            const isBacked = backedSet.has(h.gateNum);
            const spR = SIM.statRank(h.speed);
            const stR = SIM.statRank(h.stamina);
            const buR = SIM.statRank(h.burst);
            const pwR = SIM.statRank(h.power);
            const formHtml = h.recentForm.map((p) => `<span class="fm-n ${p === 1 ? 'fm1' : (p <= 3 ? 'fm3' : '')}">${p}</span>`).join('-');

            const spBadge = h.isKeita
                ? '<span class="keita-tag">🐎馬人</span>'
                : (h.species && h.species !== 'horse'
                    ? `<span class="species-tag">${h.speciesIcon || ''}${h.speciesLabel}</span>`
                    : '');
            const bioMeta = (h.species && h.species !== 'horse' && !h.isKeita)
                ? `${h.speciesLabel}・${h.age}`
                : `${h.coat.label}・${h.age}`;

            return `<tr class="horse-row ${h.isKeita ? 'keita-row' : ''} ${isSel ? 'sel-row' : ''} ${isBacked ? 'backed-row' : ''}" onclick="GD_APP.togglePick(${h.gateNum})">
                <td class="c-mark"><span class="mark-sym">${h.mark || '・'}</span></td>
                <td class="c-gate">
                    <span class="waku-box" title="${h.waku.num}枠 ${h.gateNum}番" style="background:${h.waku.bg};color:${h.waku.fg};border-color:${h.waku.border};">${h.gateNum}</span>
                </td>
                <td class="c-name">
                    <div class="h-name-line">
                        ${spBadge}
                        <span class="h-name">${h.name}</span>
                        ${isBacked ? '<span class="backed-dot">買</span>' : ''}
                    </div>
                    <div class="h-sub">${bioMeta} ／ ${h.jockey} ／ <span class="style-chip">${h.style}</span> ／ 近走:${formHtml}</div>
                </td>
                <td class="c-stats">
                    <div class="stat-pills">
                        <span>速<b style="color:${rankColor(spR)}">${spR}</b></span>
                        <span>ス<b style="color:${rankColor(stR)}">${stR}</b></span>
                        <span>瞬<b style="color:${rankColor(buR)}">${buR}</b></span>
                        <span>力<b style="color:${rankColor(pwR)}">${pwR}</b></span>
                    </div>
                    <div class="apt-line">場<b style="color:${aptColor(surfApt)}">${surfApt}</b> 距<b style="color:${aptColor(distApt)}">${distApt}</b></div>
                </td>
                <td class="c-cond">
                    <div style="color:${h.condition.color};font-weight:900;font-size:12px;">${h.condition.sym}</div>
                    <div style="font-size:9px;color:#cbd5e1;">${h.condition.label}</div>
                </td>
                <td class="c-odds">
                    <div class="odds-val ${h.winOdds < 5 ? 'fav' : (h.winOdds >= 30 ? 'long' : '')}">${h.winOdds.toFixed(1)}</div>
                    <div class="pop-sub">${h.popularity}人気</div>
                </td>
            </tr>`;
        }).join('');
    }

    function renderBetBuilder() {
        const meta = TICKET_META[betType];
        // Update type tabs
        document.querySelectorAll('.btype-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.type === betType);
        });
        const descEl = document.getElementById('bet-type-desc');
        if (descEl) descEl.textContent = `${meta.label}：${meta.desc}`;

        // Render gate mark-sheet buttons 1..8
        const sheet = document.getElementById('mark-sheet-gates');
        if (sheet) {
            sheet.innerHTML = currentRace.horses.map((h) => {
                const pickPos = betPicks.indexOf(h.gateNum);
                const selCls = pickPos !== -1 ? 'picked' : '';
                const orderBadge = (pickPos !== -1)
                    ? `<span class="pick-order">${meta.ordered ? `${pickPos + 1}着` : '✓'}</span>`
                    : '';
                const shortLbl = h.isKeita
                    ? '🐎兄やん'
                    : (h.species && h.species !== 'horse' ? `${h.speciesIcon || ''}${h.speciesLabel}` : h.name.slice(0, 5));
                return `<button type="button" class="gate-pick-btn ${selCls} ${h.isKeita ? 'is-keita' : ''}" onclick="GD_APP.togglePick(${h.gateNum})">
                    <span class="waku-box sm" style="background:${h.waku.bg};color:${h.waku.fg};border-color:${h.waku.border};">${h.gateNum}</span>
                    <span class="gp-name">${shortLbl}</span>
                    ${orderBadge}
                </button>`;
            }).join('');
        }

        // Update stake button highlights & custom numeric input
        const curBp = getBP();
        document.querySelectorAll('.stake-btn').forEach((btn) => {
            const isAllBtn = btn.dataset.amt === 'all';
            const matched = isAllBtn ? (curBp > 0 && betAmount === curBp) : (Number(btn.dataset.amt) === betAmount);
            btn.classList.toggle('active', matched);
        });
        const amtInput = document.getElementById('bet-amount-input');
        if (amtInput && document.activeElement !== amtInput) {
            amtInput.value = betAmount > 0 ? String(betAmount) : '';
        }

        // Preview selected combination & odds
        const prevEl = document.getElementById('bet-preview-box');
        const addBtn = document.getElementById('btn-add-ticket');
        const ready = betPicks.length === meta.need;
        const odds = ready ? window.GD_SIM.calcComboOdds(currentRace, betType, betPicks) : 0;
        const estPayout = ready ? Math.round(betAmount * odds) : 0;
        const bp = getBP();

        if (prevEl) {
            if (!ready) {
                prevEl.innerHTML = `<span style="color:#94a3b8;">あと <b>${meta.need - betPicks.length}頭</b> 選んでください（出走表の馬をタップしても選べます）</span>`;
            } else {
                const sep = meta.ordered ? ' → ' : ' - ';
                const pStr = betPicks.map((g) => `<span class="inline-gate" style="background:${currentRace.horses[g - 1].waku.bg};color:${currentRace.horses[g - 1].waku.fg};">${g}</span>`).join(sep);
                const oddsText = betType === 'place'
                    ? `${currentRace.horses[betPicks[0] - 1].placeOddsLow.toFixed(1)}〜${currentRace.horses[betPicks[0] - 1].placeOddsHigh.toFixed(1)}倍`
                    : `${odds.toFixed(1)}倍`;
                prevEl.innerHTML = `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                        <div><b>${meta.label}</b> ${pStr}</div>
                        <div>予想オッズ <b style="color:#fde047;">${oddsText}</b> ／ 払戻目安 <b style="color:#4ade80;">+${estPayout.toLocaleString()} BP</b></div>
                    </div>`;
            }
        }
        if (addBtn) {
            const validAmt = betAmount >= 10 && betAmount <= bp;
            const canBuy = ready && validAmt;
            addBtn.disabled = !canBuy;
            addBtn.textContent = !ready
                ? `🎫 馬を${meta.need}頭選択してください`
                : (betAmount < 10
                    ? '⚠️ 10 BP以上を入力してください'
                    : (betAmount > bp
                        ? `⚠️ BP不足（所持 ${bp.toLocaleString()} BP）`
                        : `🎫 馬券を購入（-${betAmount.toLocaleString()} BP）`));
        }
    }

    function renderCart() {
        const listEl = document.getElementById('ticket-cart-list');
        const sumEl = document.getElementById('cart-total-sum');
        const startBtn = document.getElementById('btn-start-race');
        const totalBet = ticketCart.reduce((a, t) => a + t.amount, 0);

        if (sumEl) sumEl.textContent = `${ticketCart.length}点 ／ 計 ${totalBet.toLocaleString()} BP`;
        if (listEl) {
            if (ticketCart.length === 0) {
                listEl.innerHTML = '<div class="cart-empty">まだ馬券を購入していません（0 BPで観戦のみもOK！）</div>';
            } else {
                listEl.innerHTML = ticketCart.map((tk, idx) => {
                    const meta = TICKET_META[tk.type];
                    const sep = meta.ordered ? '→' : '-';
                    const gatesHtml = tk.picks.map((g) => `<span class="inline-gate sm" style="background:${currentRace.horses[g - 1].waku.bg};color:${currentRace.horses[g - 1].waku.fg};">${g}</span>`).join(sep);
                    return `<div class="cart-item">
                        <div class="ci-info">
                            <span class="ci-type">${meta.label}</span> ${gatesHtml}
                            <span class="ci-odds">${tk.odds.toFixed(1)}倍</span>
                            <span class="ci-amt">${tk.amount.toLocaleString()} BP</span>
                        </div>
                        <button type="button" class="ci-del" onclick="GD_APP.removeTicket(${idx})">✕</button>
                    </div>`;
                }).join('');
            }
        }
        if (startBtn) {
            startBtn.textContent = ticketCart.length > 0
                ? `🏇 ゲートイン＆発走!!（賭け金 ${totalBet.toLocaleString()} BP）`
                : '🏇 ゲートイン＆発走!!（観戦モード）';
        }
    }

    // =========================================================================
    // 3. Broadcast TV HUD Updates & Main Animation Loop
    // =========================================================================
    function updateBroadcastHud() {
        if (!currentRace || !currentSim) return;
        const r = currentRace;
        const sorted = currentSim.getLiveOrder();
        const leadD = sorted[0] ? sorted[0].dist : 0;
        const rem = Math.max(0, Math.ceil((r.distance - leadD) / 10) * 10);

        const badge = document.getElementById('tv-race-badge');
        if (badge) {
            badge.innerHTML = `<span class="grade-badge sm ${gradeCssClass(r.grade)}">${r.grade}</span> ${r.name} <span style="color:#a7f3d0;">${r.surfaceLabel}${r.distance}m(${r.fieldSize}頭)</span>`;
        }
        const remEl = document.getElementById('tv-rem-dist');
        if (remEl) {
            remEl.textContent = appPhase === 'vtr' ? 'VTR再生中'
                : (appPhase === 'photo' ? '写真判定中'
                : (currentSim.phase === 'gate' ? 'ゲートイン' : (rem <= 0 ? 'GOAL!!' : `残り ${rem}m`)));
        }
        const paceEl = document.getElementById('tv-pace-badge');
        if (paceEl) paceEl.textContent = `ペース:${currentSim.paceCode}`;

        const commEl = document.getElementById('tv-commentary-text');
        if (commEl && commEl.textContent !== currentSim.commentary) {
            commEl.textContent = currentSim.commentary;
        }

        // Compact TV Order Pillar (Top 8 + pinned bet horses if ranked 9th〜18th!)
        const ordEl = document.getElementById('tv-order-list');
        if (ordEl) {
            const betSet = getBetGatesSet();
            const fmtRow = (rn, rankNum) => {
                const wk = rn.horse.waku;
                const isB = betSet.has(rn.gateNum);
                const disp = rn.horse.isKeita
                    ? '🐎兄やん'
                    : (rn.horse.species && rn.horse.species !== 'horse'
                        ? `${rn.horse.speciesIcon || ''}${rn.horse.name.slice(0, 5)}`
                        : rn.horse.name.slice(0, 6));
                return `<div class="tv-ord-row ${isB ? 'is-bet' : ''} ${rn.horse.isKeita ? 'is-keita' : ''}">
                    <span class="tv-pos">${rankNum}</span>
                    <span class="waku-box xs" style="background:${wk.bg};color:${wk.fg};border-color:${wk.border};">${rn.gateNum}</span>
                    <span class="tv-hname">${disp}</span>
                </div>`;
            };
            const topRows = sorted.slice(0, 8).map((rn, i) => fmtRow(rn, i + 1));
            if (sorted.length > 8) {
                const extraPinned = [];
                for (let i = 8; i < sorted.length; i++) {
                    if (betSet.has(sorted[i].gateNum)) {
                        extraPinned.push(fmtRow(sorted[i], i + 1));
                    }
                }
                if (extraPinned.length > 0) {
                    topRows.push('<div class="tv-ord-sep">── 注目馬 ──</div>');
                    topRows.push(...extraPinned.slice(0, 3));
                }
            }
            ordEl.innerHTML = topRows.join('');
        }
    }

    function showResultModal() {
        appPhase = 'result';
        const r = currentRace;
        const fin = currentSim.finishOrder;
        if (!lastEval) {
            lastEval = window.GD_SIM.evaluateTickets(r, ticketCart, fin);
            if (lastEval.totalPayout > 0) {
                addBP(lastEval.totalPayout);
            }
            const stats = loadDerbyStats();
            stats.races++;
            if (lastEval.totalPayout > 0) {
                stats.wins++;
                if (r.grade === 'GI') stats.g1Wins++;
                if (lastEval.maxOddsHit > stats.bestOdds) stats.bestOdds = lastEval.maxOddsHit;
                if (lastEval.totalPayout > stats.bestPayout) stats.bestPayout = lastEval.totalPayout;
            }
            if (fin[0].horse.isKeita) stats.keitaWins++;
            stats.totalSpent = (stats.totalSpent || 0) + (lastEval.totalBet || 0);
            stats.totalReturned = (stats.totalReturned || 0) + (lastEval.totalPayout || 0);
            stats.totalProfit = stats.totalReturned - stats.totalSpent;
            saveDerbyStats(stats);

            if (window.GD_AUDIO) {
                if (lastEval.totalPayout > 0) window.GD_AUDIO.playPayout(lastEval.maxOddsHit >= 10 || lastEval.totalPayout >= 3000);
                else window.GD_AUDIO.playClick(300);
            }
        }

        const winH = fin[0].horse;
        const kicker = document.getElementById('res-kicker');
        const title = document.getElementById('res-title');
        const payoutBanner = document.getElementById('res-payout-banner');
        const orderTbl = document.getElementById('res-order-table');
        const ticketList = document.getElementById('res-ticket-list');

        if (kicker) kicker.textContent = `${r.course.short}${r.raceNum}R ${r.grade}『${r.name}』 確定着順`;
        if (title) {
            const spPfx = winH.speciesLabel ? `${winH.speciesIcon || ''}${winH.speciesLabel}・` : '';
            title.textContent = `🏆 1着：${winH.gateNum}番 ${spPfx}${winH.name}（${winH.popularity}人気）`;
        }

        if (payoutBanner) {
            if (lastEval.totalBet === 0) {
                payoutBanner.className = 'res-banner neutral';
                payoutBanner.innerHTML = `👀 観戦モード完了 ／ 所持BP：<b>${getBP().toLocaleString()} BP</b>`;
            } else if (lastEval.totalPayout > 0) {
                const big = lastEval.maxOddsHit >= 10;
                payoutBanner.className = `res-banner win ${big ? 'big-win' : ''}`;
                payoutBanner.innerHTML = `🎉 ${big ? '万馬券級の大的中!! ' : '的中おめでとう!! '} 払戻 <b>+${lastEval.totalPayout.toLocaleString()} BP</b>（収支 ${lastEval.netProfit >= 0 ? '+' : ''}${lastEval.netProfit.toLocaleString()} BP） ➔ 本編BPへ即時反映！`;
            } else {
                payoutBanner.className = 'res-banner lose';
                payoutBanner.innerHTML = `💸 残念…ハズレ（賭け金 -${lastEval.totalBet.toLocaleString()} BP） ／ 所持BP：<b>${getBP().toLocaleString()} BP</b>`;
            }
        }

        const betSet = getBetGatesSet();
        if (orderTbl) {
            orderTbl.innerHTML = fin.map((rn, idx) => {
                const wk = rn.horse.waku;
                const timeSecReal = (r.distance / 16.5 + (rn.behindWinnerMeters / 16.5));
                const mins = Math.floor(timeSecReal / 60);
                const secs = (timeSecReal % 60).toFixed(1).padStart(4, '0');
                const rSp = rn.horse.speciesLabel ? `<span class="species-tag sm">${rn.horse.speciesIcon || ''}${rn.horse.speciesLabel}</span> ` : '';
                return `<tr class="${idx === 0 ? 'r-1st' : (idx < 3 ? 'r-top3' : '')} ${rn.horse.isKeita ? 'keita-row' : ''}">
                    <td style="font-weight:900;text-align:center;">${idx + 1}着</td>
                    <td style="text-align:center;"><span class="waku-box xs" style="background:${wk.bg};color:${wk.fg};border-color:${wk.border};">${rn.gateNum}</span></td>
                    <td style="font-weight:900;">${rSp}${rn.horse.name}${betSet.has(rn.gateNum) ? ' <span class="backed-dot">買</span>' : ''}</td>
                    <td style="color:#fde68a;font-size:11px;">${idx === 0 ? `${mins}:${secs}` : rn.marginText}</td>
                    <td style="color:#cbd5e1;font-size:11px;text-align:right;">${rn.horse.winOdds.toFixed(1)}倍 (${rn.horse.popularity}人気)</td>
                </tr>`;
            }).join('');
        }

        if (ticketList) {
            if (lastEval.details.length === 0) {
                ticketList.innerHTML = '<div style="font-size:11px;color:#94a3b8;text-align:center;">購入馬券なし（観戦）</div>';
            } else {
                ticketList.innerHTML = lastEval.details.map((tk) => {
                    const meta = TICKET_META[tk.type];
                    const sep = meta.ordered ? '→' : '-';
                    const gs = tk.picks.map((g) => `<span class="inline-gate sm" style="background:${r.horses[g - 1].waku.bg};color:${r.horses[g - 1].waku.fg};">${g}</span>`).join(sep);
                    return `<div class="res-tk-row ${tk.won ? 'won' : 'lost'}">
                        <div><b>${meta.label}</b> ${gs} <span style="color:#94a3b8;">(${tk.amount.toLocaleString()}BP × ${tk.appliedOdds.toFixed(1)}倍)</span></div>
                        <div style="font-weight:900;color:${tk.won ? '#4ade80' : '#f87171'};">${tk.won ? `🎯 +${tk.payout.toLocaleString()} BP` : 'ハズレ'}</div>
                    </div>`;
                }).join('');
            }
        }

        renderPnlStrip();
        document.getElementById('result-overlay').classList.remove('hidden');
        refreshBpBadges();
    }

    function syncCanvasToDisplay(cv, baseH, maxW) {
        if (!cv) return false;
        const cw = cv.clientWidth || 0;
        const ch = cv.clientHeight || 0;
        if (cw < 20 || ch < 20) return false;
        const aspect = cw / ch;
        const targetH = baseH;
        const targetW = Math.max(240, Math.min(maxW || 1440, Math.round(targetH * aspect)));
        if (Math.abs(cv.width - targetW) > 4 || Math.abs(cv.height - targetH) > 4) {
            cv.width = targetW;
            cv.height = targetH;
        }
        return true;
    }

    function renderDedicatedMinimap(runnersState, betSet) {
        const mCv = document.getElementById('minimapCanvas');
        if (!mCv || mCv.clientWidth < 20 || mCv.clientHeight < 20) return;
        const mw = Math.max(120, Math.min(360, Math.round(mCv.clientWidth * 1.5)));
        const mh = Math.max(56,  Math.min(220, Math.round(mCv.clientHeight * 1.5)));
        if (Math.abs(mCv.width - mw) > 4 || Math.abs(mCv.height - mh) > 4) {
            mCv.width = mw; mCv.height = mh;
        }
        const mCtx = mCv.getContext('2d');
        if (!mCtx) return;
        mCtx.clearRect(0, 0, mCv.width, mCv.height);
        window.GD_RENDER.drawMinimap(mCtx, 2, 2, mCv.width - 4, mCv.height - 4, currentRace, runnersState, betSet);
    }

    function tickLoop(ts) {
        if (!lastFrameTs) lastFrameTs = ts;
        const rawDt = Math.min(0.05, (ts - lastFrameTs) / 1000);
        lastFrameTs = ts;
        animTimeSec += rawDt;

        const vtrPill = document.getElementById('tv-vtr-pill');
        if (vtrPill) vtrPill.classList.toggle('hidden', appPhase !== 'vtr');

        if (appPhase === 'betting' && currentRace) {
            const pCv = document.getElementById('paddockCanvas');
            if (pCv && pCv.clientWidth > 20 && pCv.clientHeight > 20) {
                syncCanvasToDisplay(pCv, 180, 680);
                const pCtx = pCv.getContext('2d');
                window.GD_RENDER.renderPaddock(pCtx, pCv.width, pCv.height, currentRace, animTimeSec, getBetGatesSet());
            }
        } else if (currentRace && currentSim) {
            const cv = document.getElementById('raceCanvas');
            const ctx = cv ? cv.getContext('2d') : null;
            if (ctx && syncCanvasToDisplay(cv, 540, 1440)) {
                const W = cv.width, H = cv.height;
                const betSet = getBetGatesSet();

                if (appPhase === 'racing') {
                    const simDt = rawDt * raceSpeed;
                    const subSteps = raceSpeed >= 2 ? 2 : 1;
                    for (let s = 0; s < subSteps; s++) {
                        if (currentSim.phase !== 'finished') {
                            currentSim.step(simDt / subSteps);
                        }
                    }
                    window.GD_RENDER.stepParticles(simDt);

                    // Hoofbeat rhythm while racing
                    if (currentSim.phase === 'racing') {
                        hoofTimer -= simDt;
                        if (hoofTimer <= 0) {
                            hoofTimer = 0.145 + Math.random() * 0.04;
                            if (window.GD_AUDIO) window.GD_AUDIO.playHoofbeat(currentRace.surface, 0.72);
                        }
                    }

                    window.GD_RENDER.renderRaceScene(ctx, W, H, currentRace, currentSim.runners, {
                        timeSec: animTimeSec,
                        elapsed: currentSim.phase === 'gate' ? 0 : (currentSim.time - currentSim.gateOpenTime),
                        camMode,
                        isVtr: false,
                        sim: currentSim,
                        betGates: betSet,
                        flashFrames: currentSim.flashFrames
                    });
                    renderDedicatedMinimap(currentSim.runners, betSet);
                    updateBroadcastHud();

                    if (currentSim.phase === 'finished') {
                        // Automatically launch 0.25x Slow-Motion VTR Replay!
                        if (currentSim.vtrFrames.length > 10) {
                            appPhase = 'vtr';
                            vtrCursor = 0;
                            const skipBtn = document.getElementById('btn-tv-skip');
                            if (skipBtn) skipBtn.textContent = '⏭ VTRスキップ';
                            updateBroadcastHud();
                        } else {
                            appPhase = 'photo';
                            photoTimer = 2.6;
                            if (window.GD_AUDIO) window.GD_AUDIO.playShutter();
                        }
                    }
                } else if (appPhase === 'vtr') {
                    // 0.25x true slow-motion playback of recorded final 250m!
                    vtrCursor += rawDt * 60 * 0.28;
                    const idx = Math.min(currentSim.vtrFrames.length - 1, Math.floor(vtrCursor));
                    const frame = currentSim.vtrFrames[idx];
                    if (frame) {
                        window.GD_RENDER.renderRaceScene(ctx, W, H, currentRace, frame.runners, {
                            timeSec: animTimeSec,
                            elapsed: frame.time,
                            camMode: 'auto',
                            isVtr: true,
                            sim: currentSim,
                            betGates: betSet,
                            flashFrames: 0
                        });
                        renderDedicatedMinimap(frame.runners, betSet);
                    }
                    if (vtrCursor >= currentSim.vtrFrames.length - 1) {
                        appPhase = 'photo';
                        photoTimer = 2.6;
                        if (window.GD_AUDIO) window.GD_AUDIO.playShutter();
                        const skipBtn = document.getElementById('btn-tv-skip');
                        if (skipBtn) skipBtn.textContent = '⏭ 結果を見る';
                        updateBroadcastHud();
                    }
                } else if (appPhase === 'photo') {
                    window.GD_RENDER.renderPhotoFinish(ctx, W, H, currentRace, currentSim.finishOrder, betSet);
                    renderDedicatedMinimap(currentSim.runners, betSet);
                    photoTimer -= rawDt;
                    if (photoTimer <= 0) {
                        showResultModal();
                    }
                } else if (appPhase === 'result') {
                    window.GD_RENDER.renderPhotoFinish(ctx, W, H, currentRace, currentSim.finishOrder, betSet);
                    renderDedicatedMinimap(currentSim.runners, betSet);
                }
            }
        }

        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 4. Public UI Action Handlers (window.GD_APP)
    // =========================================================================
    window.GD_APP = {
        setBetType(t) {
            if (!TICKET_META[t]) return;
            betType = t;
            betPicks = [];
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(760);
            renderRaceCard();
            renderBetBuilder();
        },
        togglePick(gateNum) {
            const g = Number(gateNum);
            const meta = TICKET_META[betType];
            const idx = betPicks.indexOf(g);
            if (idx !== -1) {
                betPicks.splice(idx, 1);
            } else {
                if (betPicks.length >= meta.need) betPicks.shift();
                betPicks.push(g);
            }
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(820);
            renderRaceCard();
            renderBetBuilder();
        },
        setStake(amt) {
            const bp = getBP();
            if (amt === 'all') {
                betAmount = Math.max(10, bp);
            } else if (amt === 'half') {
                betAmount = Math.max(10, Math.floor((bp * 0.5) / 10) * 10);
            } else {
                betAmount = Math.max(10, Math.floor(Number(amt) || 100));
            }
            const inp = document.getElementById('bet-amount-input');
            if (inp) inp.value = String(betAmount);
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(700);
            renderBetBuilder();
        },
        adjustStake(delta) {
            const bp = getBP();
            const base = betAmount > 0 ? betAmount : 0;
            let next = base + Number(delta || 0);
            if (next < 10) next = 10;
            if (bp >= 10 && next > bp) next = bp;
            betAmount = Math.floor(next);
            const inp = document.getElementById('bet-amount-input');
            if (inp) inp.value = String(betAmount);
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(delta > 0 ? 780 : 620);
            renderBetBuilder();
        },
        onStakeInput(rawVal) {
            // 全角数字も半角へ変換してリアルタイム反映
            const normalized = String(rawVal || '').replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xFEE0)).replace(/[^0-9]/g, '');
            const parsed = normalized ? parseInt(normalized, 10) : 0;
            betAmount = Math.max(0, Math.min(99999999, parsed));
            renderBetBuilder();
        },
        onStakeBlur() {
            const inp = document.getElementById('bet-amount-input');
            if (betAmount < 10) betAmount = Math.min(100, Math.max(10, getBP()));
            if (inp) inp.value = String(betAmount);
            renderBetBuilder();
        },
        addTicket() {
            const meta = TICKET_META[betType];
            if (betPicks.length !== meta.need) return;
            const bp = getBP();
            if (betAmount < 10 || betAmount > bp) return;
            const picksCopy = meta.ordered ? betPicks.slice() : betPicks.slice().sort((a, b) => a - b);
            const odds = window.GD_SIM.calcComboOdds(currentRace, betType, picksCopy);
            addBP(-betAmount);
            ticketCart.push({ type: betType, picks: picksCopy, amount: betAmount, odds });
            betPicks = [];
            if (window.GD_AUDIO) window.GD_AUDIO.playBet();
            renderRaceCard();
            renderBetBuilder();
            renderCart();
        },
        removeTicket(idx) {
            const tk = ticketCart[idx];
            if (!tk) return;
            ticketCart.splice(idx, 1);
            addBP(tk.amount);
            if (window.GD_AUDIO) window.GD_AUDIO.playCancel();
            renderRaceCard();
            renderBetBuilder();
            renderCart();
        },
        claimReliefBP() {
            if (getBP() >= 100 || ticketCart.length > 0) return;
            addBP(300);
            if (window.GD_AUDIO) window.GD_AUDIO.playPayout(false);
            renderBetBuilder();
        },
        startRace() {
            if (!currentRace || appPhase !== 'betting') return;
            if (window.GD_AUDIO) {
                window.GD_AUDIO.init();
                window.GD_AUDIO.playFanfare(currentRace.grade);
            }
            if (window.GD_RENDER) window.GD_RENDER.clearParticles();
            currentSim = window.GD_SIM.createRaceSim(currentRace);
            appPhase = 'racing';
            raceSpeed = 1;
            hoofTimer = 0;

            document.getElementById('betting-view').classList.add('hidden');
            document.getElementById('broadcast-view').classList.remove('hidden');
            document.getElementById('result-overlay').classList.add('hidden');

            const spdBtn = document.getElementById('btn-tv-spd');
            if (spdBtn) spdBtn.textContent = '⏩ 1x';
            const skipBtn = document.getElementById('btn-tv-skip');
            if (skipBtn) skipBtn.textContent = '⏭ 結果へ';
            updateBroadcastHud();
        },
        cycleCam() {
            const order = ['auto', 'side', 'straight', 'aerial'];
            const labels = { auto: '🎥 AUTO', side: '🎥 並走', straight: '🎥 直線', aerial: '🎥 上空' };
            camMode = order[(order.indexOf(camMode) + 1) % order.length];
            const btn = document.getElementById('btn-tv-cam');
            if (btn) btn.textContent = labels[camMode];
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(740);
        },
        toggleSpeed() {
            raceSpeed = raceSpeed === 1 ? 2 : 1;
            const btn = document.getElementById('btn-tv-spd');
            if (btn) btn.textContent = raceSpeed === 2 ? '⏩ 2x' : '⏩ 1x';
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(780);
        },
        toggleMute() {
            if (!window.GD_AUDIO) return;
            const m = window.GD_AUDIO.toggleMute();
            document.querySelectorAll('.btn-mute-sync').forEach((b) => {
                b.textContent = m ? '🔇 OFF' : '🔊 ON';
            });
        },
        skipBroadcast() {
            if (appPhase === 'racing' && currentSim) {
                // Fast-forward simulation to finish cleanly
                let guard = 0;
                while (currentSim.phase !== 'finished' && guard < 4000) {
                    currentSim.step(1 / 30);
                    guard++;
                }
                showResultModal();
            } else if (appPhase === 'vtr') {
                appPhase = 'photo';
                photoTimer = 2.4;
                if (window.GD_AUDIO) window.GD_AUDIO.playShutter();
            } else if (appPhase === 'photo') {
                showResultModal();
            }
        },
        replayVtr() {
            if (!currentSim || currentSim.vtrFrames.length < 5) return;
            document.getElementById('result-overlay').classList.add('hidden');
            appPhase = 'vtr';
            vtrCursor = 0;
            const skipBtn = document.getElementById('btn-tv-skip');
            if (skipBtn) skipBtn.textContent = '⏭ 結果へ';
        },
        viewPhoto() {
            if (!currentSim) return;
            document.getElementById('result-overlay').classList.add('hidden');
            appPhase = 'photo';
            photoTimer = 5.0;
            const skipBtn = document.getElementById('btn-tv-skip');
            if (skipBtn) skipBtn.textContent = '⏭ 結果へ';
        },
        nextRaceCard(forcedGrade) {
            raceNum++;
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(720);
            setupNewRace(forcedGrade || null);
        },
        setMobileTab(tab) {
            mobileTab = tab;
            const layout = document.getElementById('betting-grid');
            if (layout) layout.dataset.mtab = tab;
            document.querySelectorAll('.mtab-btn').forEach((b) => {
                b.classList.toggle('active', b.dataset.mtab === tab);
            });
        },
        openResetPnlModal() {
            const st = loadDerbyStats();
            const profit = st.totalReturned - st.totalSpent;
            const sign = profit > 0 ? '+' : '';
            const pCol = profit > 0 ? '#4ade80' : (profit < 0 ? '#f87171' : '#cbd5e1');
            const roi = st.totalSpent > 0 ? `${Math.round((st.totalReturned / st.totalSpent) * 100)}%` : '---';
            const sumEl = document.getElementById('reset-pnl-summary');
            if (sumEl) {
                sumEl.innerHTML = `
                    <div>総支出：<b>${st.totalSpent.toLocaleString()} BP</b> ／ 総払戻：<b>${st.totalReturned.toLocaleString()} BP</b></div>
                    <div>現在の評価損益：<b style="color:${pCol};font-size:15px;">${sign}${profit.toLocaleString()} BP</b>（回収率 ${roi}）</div>
                `;
            }
            const ov = document.getElementById('reset-pnl-overlay');
            if (ov) ov.classList.remove('hidden');
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(640);
        },
        closeResetPnlModal() {
            const ov = document.getElementById('reset-pnl-overlay');
            if (ov) ov.classList.add('hidden');
            if (window.GD_AUDIO) window.GD_AUDIO.playCancel();
        },
        confirmResetPnl() {
            const st = loadDerbyStats();
            st.totalSpent = 0;
            st.totalReturned = 0;
            st.totalProfit = 0;
            saveDerbyStats(st);
            renderPnlStrip();
            const ov = document.getElementById('reset-pnl-overlay');
            if (ov) ov.classList.add('hidden');
            if (window.GD_AUDIO) window.GD_AUDIO.playClick(920);
        },
        goHub() {
            if (appPhase === 'betting') refundCart();
            if (window.GD_AUDIO) window.GD_AUDIO.stopCrowdRoar();
            window.location.href = '../hub.html';
        },
        goMain() {
            if (appPhase === 'betting') refundCart();
            if (window.GD_AUDIO) window.GD_AUDIO.stopCrowdRoar();
            window.location.href = '../../index.html';
        }
    };

    // Refund un-raced cart tickets if user closes tab before starting
    window.addEventListener('beforeunload', () => {
        if (appPhase === 'betting' && ticketCart.length > 0) refundCart();
    });

    // Boot
    window.addEventListener('DOMContentLoaded', () => {
        if (!isKeitaUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        setupNewRace(null);
        requestAnimationFrame(tickLoop);
    });
})();
