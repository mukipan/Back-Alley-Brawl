// ============================================================================
// 路地裏UFOキャッチャー!! 3D — 5機種対応・台支点左右視点移動・全36種3D図鑑＆鑑賞
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const CRANE_SAVE_KEY = 'back_alley_mofumofu_crane_save_v1';

    let saveData = null;
    let activeTab = 'play'; // 'play' | 'dex' | 'shop' | 'titles'
    let activeMachineIdx = 0;
    let world = null;
    let lastTs = 0;
    let lastDeckKey = '';
    let lastWonDef = null;

    const heldKeys = new Set();
    let padX = 0;
    let padZ = 0;
    let camBtnDir = 0; // -1 (Left) | 0 | +1 (Right)

    let cabDragPtr = null;
    let cabDragLastX = 0, cabDragLastY = 0;
    let scDragPtr = null;
    let scDragLastX = 0, scDragLastY = 0;

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // =========================================================================
    // 1. Main Save (BP & Mofumofu Unlock) + Crane Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isMofumofuUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.mofumofu) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.mofumofu)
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
        refreshTopHud();
        return ms.brawlPoints;
    }

    function loadSave() {
        const def = {
            upgrades: { grip: 1, claw: 1, motor: 1, luck: 1, bp: 1 },
            collection: {},
            totalPlays: 0,
            totalWins: 0,
            bestStreak: 0,
            assistCounters: { pile: 0, bridge: 0, takoyaki: 0, ring: 0, kinoko: 0, vip: 0 },
            mofuPokeCount: 0,
            freeTickets: 3,
            totalEarnedBP: 0,
            unlockedTitles: [],
            equippedTitle: ''
        };
        try {
            const raw = localStorage.getItem(CRANE_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                m.upgrades = Object.assign({}, def.upgrades, d.upgrades || {});
                ['grip', 'claw', 'motor', 'luck', 'bp'].forEach((k) => {
                    m.upgrades[k] = Math.max(1, Math.min(5, Number(m.upgrades[k]) || 1));
                });
                if (!m.collection || typeof m.collection !== 'object') m.collection = {};
                m.assistCounters = Object.assign({}, def.assistCounters, d.assistCounters || {});
                if (!Array.isArray(m.unlockedTitles)) m.unlockedTitles = [];
                if (typeof m.freeTickets !== 'number') m.freeTickets = 3;
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        if (!saveData) return;
        try { localStorage.setItem(CRANE_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getDexCount() {
        if (!saveData || !saveData.collection) return 0;
        return Object.keys(saveData.collection).filter((k) => saveData.collection[k] > 0).length;
    }

    function unlockTitleIfNew(tid, bucket) {
        if (!saveData || saveData.unlockedTitles.includes(tid)) return null;
        const tObj = window.MC_DATA.TITLES.find((t) => t.id === tid);
        if (!tObj) return null;
        saveData.unlockedTitles.push(tid);
        if (!saveData.equippedTitle) saveData.equippedTitle = tObj.id;
        addBP(tObj.bonusBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + tObj.bonusBP;
        persistSave();
        if (bucket) bucket.push(tObj);
        return tObj;
    }

    function getEquippedTitle() {
        if (!saveData || !saveData.equippedTitle) return null;
        return window.MC_DATA.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
    }

    function refreshTopHud() {
        const bpEl = document.getElementById('hud-bp');
        if (bpEl) bpEl.textContent = `${getBP().toLocaleString()} BP`;
        const eq = getEquippedTitle();
        const tEl = document.getElementById('hud-title-badge');
        if (tEl) {
            if (eq) { tEl.textContent = `${eq.icon} ${eq.name}`; tEl.classList.remove('hidden'); }
            else tEl.classList.add('hidden');
        }
    }

    // =========================================================================
    // 2. Machine Setup, Mofumofu Reactions & Prize Capture Handling
    // =========================================================================
    const MOFU_POKE_LINES = [
        { mood: 'cute',   txt: 'きゃっ🎀 くすぐったいモフ〜♪ 景品取ってネ！' },
        { mood: 'cute',   txt: 'ボクは路地裏ゲーセンの看板うさぎ、モフモフ様だモフ✨' },
        { mood: 'cute',   txt: '左右ボタンで台の横から覗くと奥行きバッチリだモフよ👀' },
        { mood: 'sweat',  txt: 'ちょ、ちょっと…ガラスをあんまり叩かないでモフ💦' },
        { mood: 'sweat',  txt: 'キノコばぁは放っておくと店内で暴れるから捕まえてモフ〜🍄' },
        { mood: 'zipper', txt: '……しつこく触ると、背中のチャックが開いちゃうモフよ…？' },
        { mood: 'shed',   txt: 'ジジジ…👁️ 背中ヲ見タナ……？ 覚悟ハデキテルモフカ……？', rip: true },
        { mood: 'cute',   txt: 'な〜んちゃってモフ♪ びっくりした？🎀 また遊んでネ！' }
    ];

    function pokeMofumofuRabbit() {
        if (!world) return;
        saveData.mofuPokeCount = (saveData.mofuPokeCount || 0) + 1;
        persistSave();

        const idx = (saveData.mofuPokeCount - 1) % MOFU_POKE_LINES.length;
        const entry = MOFU_POKE_LINES[idx];
        world.mofuMood = entry.mood;
        world.mofuSpeech = entry.txt;
        world.mofuSpeechTimer = 3.8;
        world.mofuPokeBounce = 1.0;

        if (window.MC_AUDIO) {
            window.MC_AUDIO.init();
            if (entry.rip) {
                window.MC_AUDIO.playZipperRip();
                window.MC_AUDIO.setPanicMode(true);
            } else {
                window.MC_AUDIO.playClick(entry.mood === 'cute' ? 1040 : 660);
                if (entry.mood === 'cute') window.MC_AUDIO.setPanicMode(false);
            }
        }

        if (saveData.mofuPokeCount >= 5) {
            const got = unlockTitleIfNew('poke_mofu');
            if (got) {
                world.mofuSpeech = `🏆 称号『${got.name}』獲得!! (+${got.bonusBP}BP)`;
                world.mofuSpeechTimer = 4.2;
                if (window.MC_AUDIO) window.MC_AUDIO.playPrizeGet('R');
            }
        }
    }

    function updateManagerMood(worldObj, eventKind, rarity) {
        if (!worldObj) return;
        if (eventKind === 'win') {
            if (worldObj.winStreak >= 3 || rarity === 'SSR') {
                worldObj.mofuMood = 'shed';
                worldObj.mofuSpeech = '赤字ダァァ!! 背中ノチャックヲ見ルナァ!!';
                worldObj.mofuSpeechTimer = 4.2;
                if (window.MC_AUDIO) {
                    window.MC_AUDIO.playZipperRip();
                    window.MC_AUDIO.setPanicMode(true);
                }
            } else if (worldObj.winStreak >= 1 || rarity === 'SR') {
                worldObj.mofuMood = 'zipper';
                worldObj.mofuSpeech = 'あわわ…!! そ、それは原価が高いモフ…!!';
                worldObj.mofuSpeechTimer = 3.5;
                if (window.MC_AUDIO) window.MC_AUDIO.playZipperRip();
            } else {
                worldObj.mofuMood = 'sweat';
                worldObj.mofuSpeech = 'おめでとうモフ〜!! (次は負けないモフ…)';
                worldObj.mofuSpeechTimer = 3.0;
            }
        } else if (eventKind === 'miss') {
            if (worldObj.mofuMood === 'shed' || worldObj.mofuMood === 'zipper') {
                worldObj.mofuMood = 'cute';
                if (window.MC_AUDIO) window.MC_AUDIO.setPanicMode(false);
            }
            const lines = [
                'おしいモフ〜!! 左右に視点を動かして奥行きを見てネ🎀',
                '横から覗き込むとバッチリ狙えるモフよ〜♪',
                'もう1回チャレンジするモフ〜？✨'
            ];
            worldObj.mofuSpeech = lines[Math.floor(Math.random() * lines.length)];
            worldObj.mofuSpeechTimer = 3.0;
        } else if (eventKind === 'assist') {
            worldObj.mofuMood = 'zipper';
            worldObj.mofuSpeech = '特別サービス!! 鉄爪パワー全開モフ!!';
            worldObj.mofuSpeechTimer = 3.2;
        } else if (eventKind === 'reset') {
            worldObj.mofuMood = 'cute';
            worldObj.mofuSpeech = 'キレイに並べ直したモフ〜🎀 どうぞ♪';
            worldObj.mofuSpeechTimer = 2.8;
            if (window.MC_AUDIO) window.MC_AUDIO.setPanicMode(false);
        }
    }

    function initMachineWorld(idx) {
        activeMachineIdx = Math.max(0, Math.min(window.MC_DATA.MACHINES.length - 1, idx));
        const m = window.MC_DATA.MACHINES[activeMachineIdx];
        const mods = window.MC_DATA.getCraneMods(saveData.upgrades);

        world = window.MC_PHYSICS.createWorld(m, mods, {
            onPrizeCaptured(def) {
                if (window.MC_AUDIO) window.MC_AUDIO.playPrizeGet(def.rarity);
            },
            onTurnFinished(wonList) {
                handleTurnResult(wonList);
            }
        });
        lastDeckKey = '';
        renderMachineSelector();
        refreshCameraBtns();
        refreshControlDeck();
    }

    function handleTurnResult(wonList) {
        const m = world.machine;
        const mods = world.mods;
        const wasAssist = world._lastTurnWasAssist;

        if (!wonList || wonList.length === 0) {
            world.winStreak = 0;
            world.missesInRow++;
            saveData.assistCounters[m.id] = (saveData.assistCounters[m.id] || 0) + 1;
            if (saveData.assistCounters[m.id] >= m.assistMax) {
                if (window.MC_AUDIO) window.MC_AUDIO.playAssistReady();
                updateManagerMood(world, 'assist');
            } else {
                if (window.MC_AUDIO) window.MC_AUDIO.playMiss();
                updateManagerMood(world, 'miss');
            }
            if (getBP() < 30 && (saveData.freeTickets || 0) <= 0) saveData.freeTickets = 1;
            persistSave();
            lastDeckKey = '';
            refreshControlDeck();
            return;
        }

        world.winStreak++;
        world.missesInRow = 0;
        saveData.assistCounters[m.id] = 0;
        saveData.totalWins = (saveData.totalWins || 0) + wonList.length;
        if (world.winStreak > (saveData.bestStreak || 0)) saveData.bestStreak = world.winStreak;

        let totalSellBP = 0;
        let totalFirstBP = 0;
        let highestRar = 'N';
        const rarOrder = { N: 1, R: 2, SR: 3, SSR: 4 };
        const itemsSummary = [];

        wonList.forEach((def) => {
            const rInfo = window.MC_DATA.RARITIES[def.rarity] || window.MC_DATA.RARITIES.N;
            const prevCnt = saveData.collection[def.id] || 0;
            const isNew = prevCnt === 0;
            saveData.collection[def.id] = prevCnt + 1;

            const sellGain = Math.round(rInfo.sellBP * mods.bpMult);
            const firstGain = isNew ? Math.round(rInfo.firstBP * mods.bpMult) : 0;
            totalSellBP += sellGain;
            totalFirstBP += firstGain;
            if (rarOrder[def.rarity] > rarOrder[highestRar]) highestRar = def.rarity;
            itemsSummary.push({ def, isNew, sellGain, firstGain });
        });

        lastWonDef = itemsSummary[0].def;
        const earnedBP = totalSellBP + totalFirstBP;
        addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;
        persistSave();

        updateManagerMood(world, 'win', highestRar);

        const newTitles = [];
        unlockTitleIfNew('first_get', newTitles);
        if (saveData.totalWins >= 10) unlockTitleIfNew('get_10', newTitles);
        if (saveData.totalWins >= 30) unlockTitleIfNew('get_30', newTitles);
        if (m.id === 'bridge') unlockTitleIfNew('bridge_win', newTitles);
        if (m.id === 'takoyaki') unlockTitleIfNew('takoyaki_win', newTitles);
        if (m.id === 'ring') unlockTitleIfNew('ring_win', newTitles);
        if (m.id === 'kinoko') unlockTitleIfNew('kinoko_win', newTitles);
        if (m.id === 'vip') unlockTitleIfNew('vip_win', newTitles);
        if (wonList.length >= 2) unlockTitleIfNew('double_get', newTitles);
        if (world.winStreak >= 3) unlockTitleIfNew('streak_3', newTitles);
        if (world.mofuMood === 'zipper' || world.mofuMood === 'shed') unlockTitleIfNew('zipper_break', newTitles);
        if (highestRar === 'SSR') unlockTitleIfNew('first_ssr', newTitles);
        if (wasAssist) unlockTitleIfNew('assist_win', newTitles);

        const dexCnt = getDexCount();
        if (dexCnt >= 8) unlockTitleIfNew('dex_8', newTitles);
        if (dexCnt >= 16) unlockTitleIfNew('dex_16', newTitles);
        if (dexCnt >= 24) unlockTitleIfNew('dex_24', newTitles);
        if ((saveData.collection['p_aiki_pants'] || 0) > 0 && (saveData.collection['p_aiki_kiss'] || 0) > 0) {
            unlockTitleIfNew('aiki_duo', newTitles);
        }
        if (dexCnt >= window.MC_DATA.PRIZES.length) unlockTitleIfNew('dex_36', newTitles);

        showPrizeModal(itemsSummary, earnedBP, newTitles);
        lastDeckKey = '';
        refreshControlDeck();
    }

    function showPrizeModal(itemsSummary, earnedBP, newTitles) {
        const titleBP = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const tot = earnedBP + titleBP;
        const first = itemsSummary[0];
        const rInfo = window.MC_DATA.RARITIES[first.def.rarity] || window.MC_DATA.RARITIES.N;

        document.getElementById('get-kicker').textContent = itemsSummary.length >= 2
            ? `✨ 奇跡の ${itemsSummary.length}個同時 GET!!`
            : `${rInfo.label}・${rInfo.name} 獲得!!`;
        document.getElementById('get-title').textContent = itemsSummary.length >= 2
            ? `${first.def.name} ほか${itemsSummary.length - 1}点!!`
            : first.def.name;

        const listEl = document.getElementById('get-items-list');
        if (listEl) {
            listEl.innerHTML = itemsSummary.map((it, idx) => {
                const ri = window.MC_DATA.RARITIES[it.def.rarity];
                return `<div class="get-item-row" style="border-color:${ri.border};">
                    <canvas id="get-cv-${idx}" width="64" height="64" class="get-thumb"></canvas>
                    <div class="get-info">
                        <div class="get-name"><span class="rar-tag" style="background:${ri.color};">${ri.label}</span> ${escHtml(it.def.name)} ${it.isNew ? '<span class="new-badge">NEW 図鑑登録!</span>' : ''}</div>
                        <div class="get-desc">${escHtml(it.def.desc)}</div>
                        <div class="get-bp">買取 +${it.sellGain}BP${it.firstGain > 0 ? ` ＋ 図鑑初登録 +${it.firstGain}BP` : ''}</div>
                    </div>
                </div>`;
            }).join('');

            itemsSummary.forEach((it, idx) => {
                const cv = document.getElementById(`get-cv-${idx}`);
                if (!cv) return;
                const ctx = cv.getContext('2d');
                const art = window.MC_RENDER3D.getPrizeArtCanvas(it.def.charId, it.def.shape === 'gold', world ? world.time : 1);
                if (ctx && art) { ctx.clearRect(0, 0, 64, 64); ctx.drawImage(art, 0, 0, 64, 64); }
            });
        }

        document.getElementById('get-bp-banner').innerHTML = `💰 獲得BP合計：<b>+${tot.toLocaleString()} BP</b>（図鑑 ${getDexCount()}/${window.MC_DATA.PRIZES.length}種）`;

        const tBox = document.getElementById('get-new-titles');
        if (newTitles.length > 0) {
            tBox.classList.remove('hidden');
            tBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:4px;">🏆 新規称号獲得 ＆ ボーナスBP支給!!</div>`
                + newTitles.map((t) => `<div class="new-title-row"><span>${t.icon} <b>${t.name}</b></span><span style="color:#4ade80;font-weight:900;">+${t.bonusBP.toLocaleString()} BP</span></div>`).join('');
        } else {
            tBox.classList.add('hidden');
        }
        document.getElementById('get-overlay').classList.remove('hidden');
    }

    // =========================================================================
    // 3. 360° 3D Figure Showcase Modal Controls!
    // =========================================================================
    function openShowcaseById(prizeId) {
        const def = window.MC_DATA.PRIZES.find((p) => p.id === prizeId);
        if (!def) return;
        const cnt = saveData.collection[def.id] || 0;
        if (cnt <= 0) return;

        document.getElementById('get-overlay').classList.add('hidden');
        document.getElementById('showcase-overlay').classList.remove('hidden');

        const ri = window.MC_DATA.RARITIES[def.rarity];
        document.getElementById('sc-badge').textContent = `${ri.label}・${ri.name}`;
        document.getElementById('sc-badge').style.background = ri.color;
        document.getElementById('sc-name').textContent = def.name;
        document.getElementById('sc-meta').textContent = `所持 ×${cnt} ／ 買取 ${Math.round(ri.sellBP * window.MC_DATA.getCraneMods(saveData.upgrades).bpMult)} BP`;
        document.getElementById('sc-desc').textContent = def.desc;

        const srToggle = document.getElementById('btn-sc-srmode');
        if (srToggle) srToggle.classList.toggle('hidden', def.shape !== 'box');

        const cv = document.getElementById('showcaseCanvas');
        window.MC_RENDER3D.openShowcasePrize(cv, def, world ? world.time : 1);
        refreshShowcaseButtons();
        if (window.MC_AUDIO) window.MC_AUDIO.playClick(920);
    }

    function refreshShowcaseButtons() {
        const st = window.MC_RENDER3D.scState;
        const rotBtn = document.getElementById('btn-sc-rot');
        if (rotBtn) {
            rotBtn.classList.toggle('on', st.autoRotate);
            rotBtn.textContent = st.autoRotate ? '🔄 自動回転ON' : '⏸ 回転停止';
        }
        const lightMap = { neon: '✨ ネオン光', spot: '💡 スポット光', gold: '👑 純金ライト' };
        const lBtn = document.getElementById('btn-sc-light');
        if (lBtn) lBtn.textContent = lightMap[st.lightMode] || '✨ ネオン光';

        const srBtn = document.getElementById('btn-sc-srmode');
        if (srBtn) srBtn.textContent = st.srViewMode === 'showcase_standee' ? '📦 BOXで見る' : '✨ アクスタで見る';
    }

    // =========================================================================
    // 4. UI Rendering (Tabs, 5-Machine Switcher, 3D Control Deck, 36-Prize Dex, Shop, Titles)
    // =========================================================================
    function renderTabs() {
        refreshTopHud();
        document.querySelectorAll('.menu-tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        document.getElementById('tab-play').classList.toggle('hidden', activeTab !== 'play');
        document.getElementById('tab-dex').classList.toggle('hidden', activeTab !== 'dex');
        document.getElementById('tab-shop').classList.toggle('hidden', activeTab !== 'shop');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        if (activeTab === 'play') {
            renderMachineSelector();
            refreshCameraBtns();
            refreshControlDeck();
        } else if (activeTab === 'dex') {
            renderDexTab();
        } else if (activeTab === 'shop') {
            renderShopTab();
        } else {
            renderTitlesTab();
        }
    }

    function renderMachineSelector() {
        const el = document.getElementById('machine-bar');
        if (!el) return;
        const busy = world && world.crane.state !== 'ready';
        el.innerHTML = window.MC_DATA.MACHINES.map((m, idx) => `
            <button type="button" class="m-pill ${idx === activeMachineIdx ? 'on' : ''}" style="--ac:${m.accent};" ${busy ? 'disabled' : ''} onclick="MC_APP.selectMachine(${idx})">
                ${m.short} <span>${m.costBP}BP</span>
            </button>
        `).join('');
    }

    function refreshCameraBtns() {
        const cur = window.MC_RENDER3D.camState.preset;
        document.querySelectorAll('.cam-btn[data-cam]').forEach((b) => {
            b.classList.toggle('on', b.dataset.cam === cur);
        });
    }

    function refreshZoomBtnLabel() {
        const b = document.getElementById('btn-cab-zoom');
        if (!b) return;
        const zm = window.MC_RENDER3D.camState.targetZoomMult || 1.0;
        const pct = Math.round(100 / Math.max(0.42, zm));
        if (Math.abs(zm - 1.00) < 0.03) b.textContent = '🔍 全体';
        else if (Math.abs(zm - 1.18) < 0.03) b.textContent = '🔍 遠め';
        else if (Math.abs(zm - 0.72) < 0.03) b.textContent = '🔍 近め';
        else b.textContent = `🔍 ${pct}%`;
    }

    function refreshControlDeck() {
        if (!world) return;
        const cr = world.crane;
        const m = world.machine;
        const bp = getBP();
        const aCnt = saveData.assistCounters[m.id] || 0;
        const assistReady = aCnt >= m.assistMax;
        const key = `${cr.state}|${m.id}|${bp >= m.costBP ? 1 : 0}|${saveData.freeTickets}|${aCnt}|${cr.assistActive ? 1 : 0}`;
        if (key === lastDeckKey) return;
        lastDeckKey = key;

        const bar = document.getElementById('control-deck');
        if (!bar) return;

        const assistPill = `<div class="assist-chip ${assistReady || cr.assistActive ? 'ready' : ''}">🔥 店長アシスト ${Math.min(m.assistMax, aCnt)}/${m.assistMax}${assistReady ? ' MAX!!' : ''}</div>`;

        if (cr.state === 'ready') {
            const canPay = bp >= m.costBP;
            const useTicket = !canPay && (saveData.freeTickets > 0);
            bar.innerHTML = `
                <div class="deck-top-row">
                    ${assistPill}
                    <div class="mach-tip">${escHtml(m.desc)}</div>
                    <button type="button" class="mini-reset-btn" onclick="MC_APP.resetPrizes()">🔧 配置リセット</button>
                </div>
                <button type="button" class="big-play-btn ${assistReady ? 'assist' : ''}" onclick="MC_APP.insertCoin()">
                    ${assistReady
                        ? `🔥 鉄爪アシスト発動でプレイ!! (${canPay ? `-${m.costBP} BP` : '🎁無料券'})`
                        : (canPay ? `🪙 ${m.short} 開始 (-${m.costBP} BP)` : (useTicket ? `🎁 無料お試し券で開始 (残${saveData.freeTickets})` : '🎁 救済チケットで開始'))}
                </button>
            `;
        } else if (cr.state === 'moving') {
            const dropLbl = m.mode === 'takoyaki' ? '🐙 ピンポンすくい!!' : (m.mode === 'ring' ? '💍 リング引っ掛け!!' : (m.mode === 'kinoko' ? '🍄 今だ!! 捕獲!!' : '⬇ キャッチ!!'));
            const dropSub = m.mode === 'takoyaki' ? '左ボウルを狙って下降' : (m.mode === 'ring' ? 'Dリングの穴へ爪を通せ!' : (m.mode === 'kinoko' ? '逃げるキノコばぁを先読み!' : '狙って下降 (Space)'));
            bar.innerHTML = `
                <div class="deck-3d-pad">
                    <div class="dpad-cross">
                        <button type="button" id="btn-move-up"    class="dpad-btn up">▲ 奥</button>
                        <button type="button" id="btn-move-left"  class="dpad-btn left">◀ 左</button>
                        <button type="button" id="btn-move-right" class="dpad-btn right">右 ▶</button>
                        <button type="button" id="btn-move-down"  class="dpad-btn down">▼ 手前</button>
                    </div>
                    <button type="button" id="btn-crane-drop" class="drop-btn" onclick="MC_APP.dropClaw()">${dropLbl}<span>${dropSub}</span></button>
                </div>
            `;
            bindHoldMovePad();
        } else if (cr.state === 'descending') {
            bar.innerHTML = `
                <button type="button" class="drop-btn stop-now" onclick="MC_APP.stopDescent()">⏹ ここで止める!!<span>途中止めテクニック（押し込み／角掛け／リング合わせ）</span></button>
            `;
        } else {
            const msgMap = {
                closing:   m.mode === 'takoyaki' ? '🐙 ピンポン玉をすくい中……!!' : (m.mode === 'kinoko' ? '🍄 キノコばぁをガシッと捕獲中!!' : '🤏 3Dアームで掴み中……!!'),
                lifting:   '⬆️ 持ち上げ中…!!',
                returning: m.mode === 'takoyaki' ? '➡️ たこ焼き器の上へ運搬中…!!' : '⬅️ 取り出し口へ運搬中…!!',
                opening:   m.mode === 'takoyaki' ? '🎯 投下!! 当たり穴に入れ〜!!' : '🎉 リリース!! 落ちろ〜!!',
                settle:    m.mode === 'takoyaki' ? '👀 ピンポン玉が跳ねている…!!' : '👀 景品の動きを見守り中…'
            };
            bar.innerHTML = `<div class="deck-status-pill">${msgMap[cr.state] || '✨ 稼働中…'}</div>`;
        }
    }

    function bindHoldMovePad() {
        const bindDir = (id, dx, dz) => {
            const el = document.getElementById(id);
            if (!el) return;
            const on = () => { padX = dx; padZ = dz; el.classList.add('pressed'); };
            const off = () => { if (padX === dx && padZ === dz) { padX = 0; padZ = 0; } el.classList.remove('pressed'); };
            el.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); on(); }, { passive: false });
            el.addEventListener('touchend', off, { passive: true });
            el.addEventListener('touchcancel', off, { passive: true });
            el.addEventListener('mousedown', on);
            el.addEventListener('mouseup', off);
            el.addEventListener('mouseleave', off);
        };
        bindDir('btn-move-left',  -1,  0);
        bindDir('btn-move-right',  1,  0);
        bindDir('btn-move-up',     0, -1);
        bindDir('btn-move-down',   0,  1);
    }

    function renderDexTab() {
        const cnt = getDexCount();
        const total = window.MC_DATA.PRIZES.length;
        const lbl = document.getElementById('dex-count-lbl');
        if (lbl) lbl.textContent = `景品図鑑：${cnt} / ${total} 種（獲得済みをタップで360° 3D鑑賞!!）`;

        const grid = document.getElementById('dex-grid');
        if (!grid) return;
        grid.innerHTML = window.MC_DATA.PRIZES.map((p) => {
            const gotCnt = saveData.collection[p.id] || 0;
            const got = gotCnt > 0;
            const ri = window.MC_DATA.RARITIES[p.rarity];
            return `<div class="dex-card ${got ? 'got clickable' : 'un'}" style="--rc:${ri.color};" ${got ? `onclick="MC_APP.openShowcase('${p.id}')"` : ''}>
                <div class="dex-thumb-wrap"><canvas id="dex-cv-${p.id}" width="64" height="64"></canvas></div>
                <div class="dex-meta">
                    <div class="dex-top"><span class="rar-tag" style="background:${ri.color};">${ri.label}</span><span class="dex-cnt">${got ? `🔍 3D ×${gotCnt}` : '未獲得'}</span></div>
                    <div class="dex-name">${got ? escHtml(p.name) : '？？？'}</div>
                    <div class="dex-desc">${got ? escHtml(p.desc) : `買取 ${ri.sellBP}BP / 初回+${ri.firstBP}BP`}</div>
                </div>
            </div>`;
        }).join('');

        window.MC_DATA.PRIZES.forEach((p) => {
            const cv = document.getElementById(`dex-cv-${p.id}`);
            if (!cv) return;
            const ctx = cv.getContext('2d');
            if (!ctx) return;
            const got = (saveData.collection[p.id] || 0) > 0;
            ctx.clearRect(0, 0, 64, 64);
            if (!got) {
                ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 64, 64);
                ctx.fillStyle = '#475569'; ctx.font = '900 26px "Black Ops One", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('?', 32, 34);
                return;
            }
            const art = window.MC_RENDER3D.getPrizeArtCanvas(p.charId, p.shape === 'gold', 1);
            if (art) ctx.drawImage(art, 0, 0, 64, 64);
        });
    }

    function renderShopTab() {
        const bp = getBP();
        const grid = document.getElementById('shop-grid');
        if (!grid) return;
        grid.innerHTML = window.MC_DATA.SHOP_UPGRADES.map((u) => {
            const lv = saveData.upgrades[u.id] || 1;
            const isMax = lv >= 5;
            const curVal = u.fmt(u.vals[lv - 1]);
            const nxtVal = isMax ? 'MAX' : u.fmt(u.vals[lv]);
            const cost = isMax ? 0 : u.costs[lv];
            const canBuy = !isMax && bp >= cost;
            const pips = [1, 2, 3, 4, 5].map((n) => `<span class="pip ${n <= lv ? 'on' : ''}"></span>`).join('');
            return `<div class="shop-card">
                <div class="sh-head"><span class="sh-name">${u.icon} ${u.name}</span><span class="sh-lv">Lv.${lv}/5</span></div>
                <div class="sh-desc">${u.desc}</div>
                <div class="pips-row">${pips}</div>
                <div class="sh-val">現在：<b>${curVal}</b> ${isMax ? '<span style="color:#4ade80;">(MAX!)</span>' : `➔ <b style="color:#fde047;">${nxtVal}</b>`}</div>
                ${isMax
                    ? '<button type="button" class="sh-btn max" disabled>👑 強化MAX</button>'
                    : `<button type="button" class="sh-btn" ${canBuy ? '' : 'disabled'} onclick="MC_APP.buyUpgrade('${u.id}')">${canBuy ? `カスタム (-${cost.toLocaleString()} BP)` : `⚠️ BP不足 (${cost.toLocaleString()} BP)`}</button>`}
            </div>`;
        }).join('');
    }

    function renderTitlesTab() {
        const lbl = document.getElementById('titles-count-lbl');
        if (lbl) lbl.textContent = `獲得称号：${saveData.unlockedTitles.length} / ${window.MC_DATA.TITLES.length} 種`;
        const grid = document.getElementById('titles-grid');
        if (!grid) return;
        grid.innerHTML = window.MC_DATA.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>${got ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="MC_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備'}</button>` : '<span class="tc-un">未達成</span>'}</div>
            </div>`;
        }).join('');
    }

    // =========================================================================
    // 5. Continuous Left/Right Pivot Orbit Buttons + Drag Orbit + Keyboard!
    // =========================================================================
    function bindAllInputs() {
        // 0. Continuous Left / Right Camera Orbit Hold Buttons (pivoting around cabinet!)
        const bindCamHold = (id, dir) => {
            const el = document.getElementById(id);
            if (!el) return;
            const on = () => { camBtnDir = dir; el.classList.add('on'); refreshCameraBtns(); };
            const off = () => { if (camBtnDir === dir) camBtnDir = 0; el.classList.remove('on'); };
            el.addEventListener('touchstart', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); on(); }, { passive: false });
            el.addEventListener('touchend', off, { passive: true });
            el.addEventListener('touchcancel', off, { passive: true });
            el.addEventListener('mousedown', (e) => { e.stopPropagation(); on(); });
            el.addEventListener('mouseup', off);
            el.addEventListener('mouseleave', off);
        };
        bindCamHold('btn-cam-left',  -1);
        bindCamHold('btn-cam-right',  1);

        // 1. Cabinet 3D 1-Finger Orbit Drag + 2-Finger Pinch-to-Zoom + Mouse Wheel Zoom!
        const cabCv = document.getElementById('craneCanvas');
        if (cabCv) {
            let cabTapX = 0, cabTapY = 0, cabMoved = 0;
            let cabPinchActive = false;
            let cabPinchStartDist = 0;
            let cabPinchStartZoom = 1.0;

            const touchDist = (t0, t1) => Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

            const startD = (id, x, y) => {
                if (world && world.crane.state === 'descending') { window.MC_APP.stopDescent(); return; }
                cabDragPtr = id; cabDragLastX = x; cabDragLastY = y;
                cabTapX = x; cabTapY = y; cabMoved = 0;
            };
            const moveD = (id, x, y) => {
                if (cabDragPtr !== id || cabPinchActive) return;
                const dx = x - cabDragLastX, dy = y - cabDragLastY;
                cabMoved += Math.hypot(dx, dy);
                cabDragLastX = x; cabDragLastY = y;
                window.MC_RENDER3D.orbitCabinetBy(-dx * 0.0085, dy * 0.0065);
                refreshCameraBtns();
            };
            const endD = (id, x, y) => {
                if (cabDragPtr !== id) return;
                cabDragPtr = null;
                if (cabMoved < 10 && window.MC_RENDER3D.raycastBooth(cabCv, x !== undefined ? x : cabTapX, y !== undefined ? y : cabTapY)) {
                    pokeMofumofuRabbit();
                }
            };

            cabCv.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                if (e.touches.length >= 2) {
                    // Enter Two-Finger Pinch-to-Zoom!
                    cabPinchActive = true;
                    cabDragPtr = null;
                    cabMoved = 999; // Never trigger rabbit poke after pinch!
                    cabPinchStartDist = Math.max(12, touchDist(e.touches[0], e.touches[1]));
                    cabPinchStartZoom = window.MC_RENDER3D.camState.targetZoomMult || 1.0;
                    return;
                }
                if (e.touches.length === 1 && !cabPinchActive) {
                    const tc = e.touches[0];
                    startD(`t_${tc.identifier}`, tc.clientX, tc.clientY);
                }
            }, { passive: false });

            cabCv.addEventListener('touchmove', (e) => {
                if (e.cancelable) e.preventDefault();
                if (e.touches.length >= 2) {
                    const curD = touchDist(e.touches[0], e.touches[1]);
                    if (!cabPinchActive || cabPinchStartDist < 12) {
                        cabPinchActive = true;
                        cabDragPtr = null;
                        cabPinchStartDist = Math.max(12, curD);
                        cabPinchStartZoom = window.MC_RENDER3D.camState.targetZoomMult || 1.0;
                        return;
                    }
                    if (curD >= 12) {
                        // Spread fingers apart -> larger curD -> smaller zoomMult -> ZOOM IN!
                        const ratio = cabPinchStartDist / curD;
                        window.MC_RENDER3D.setCabinetZoomMult(cabPinchStartZoom * ratio, false);
                        refreshZoomBtnLabel();
                    }
                    return;
                }
                if (!cabPinchActive) {
                    for (let i = 0; i < e.changedTouches.length; i++) {
                        const tc = e.changedTouches[i];
                        moveD(`t_${tc.identifier}`, tc.clientX, tc.clientY);
                    }
                }
            }, { passive: false });

            const onCabTouchEnd = (e) => {
                if (cabPinchActive) {
                    if (e.touches.length < 2) {
                        cabPinchActive = false;
                        cabPinchStartDist = 0;
                        // Smooth hand-off if 1 finger stays on screen (no camera jump!)
                        if (e.touches.length === 1) {
                            const rem = e.touches[0];
                            cabDragPtr = `t_${rem.identifier}`;
                            cabDragLastX = rem.clientX;
                            cabDragLastY = rem.clientY;
                            cabMoved = 999;
                        } else {
                            cabDragPtr = null;
                        }
                    }
                    return;
                }
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    endD(`t_${tc.identifier}`, tc.clientX, tc.clientY);
                }
            };
            cabCv.addEventListener('touchend', onCabTouchEnd, { passive: true });
            cabCv.addEventListener('touchcancel', onCabTouchEnd, { passive: true });

            // Block iOS Safari native pinch-page-zoom gesture on canvas
            cabCv.addEventListener('gesturestart',  (e) => { e.preventDefault(); }, { passive: false });
            cabCv.addEventListener('gesturechange', (e) => { e.preventDefault(); }, { passive: false });

            // Desktop Pointer Orbit + Mouse Wheel Zoom!
            cabCv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; try { cabCv.setPointerCapture(e.pointerId); } catch (_) {} startD(`p_${e.pointerId}`, e.clientX, e.clientY); });
            cabCv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') moveD(`p_${e.pointerId}`, e.clientX, e.clientY); });
            cabCv.addEventListener('pointerup',   (e) => { if (e.pointerType !== 'touch') endD(`p_${e.pointerId}`, e.clientX, e.clientY); });
            cabCv.addEventListener('pointercancel',(e) => { if (e.pointerType !== 'touch') endD(`p_${e.pointerId}`); });
            cabCv.addEventListener('wheel', (e) => {
                e.preventDefault();
                const cur = window.MC_RENDER3D.camState.targetZoomMult || 1.0;
                const factor = e.deltaY > 0 ? 1.09 : 0.91;
                window.MC_RENDER3D.setCabinetZoomMult(cur * factor, false);
                refreshZoomBtnLabel();
            }, { passive: false });
        }

        // 2. 360° Showcase 3D 1-Finger Orbit + 2-Finger Pinch-to-Zoom + Mouse Wheel!
        const scCv = document.getElementById('showcaseCanvas');
        if (scCv) {
            let scPinchActive = false;
            let scPinchStartDist = 0;
            let scPinchStartCamDist = 4.4;
            const touchDistS = (t0, t1) => Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

            const startS = (id, x, y) => {
                scDragPtr = id; scDragLastX = x; scDragLastY = y;
                window.MC_RENDER3D.scState.autoRotate = false;
                refreshShowcaseButtons();
            };
            const moveS = (id, x, y) => {
                if (scDragPtr !== id || scPinchActive) return;
                const dx = x - scDragLastX, dy = y - scDragLastY;
                scDragLastX = x; scDragLastY = y;
                const st = window.MC_RENDER3D.scState;
                st.yaw -= dx * 0.012;
                st.pitch = Math.max(-0.55, Math.min(0.95, st.pitch + dy * 0.009));
            };
            const endS = (id) => { if (scDragPtr === id) scDragPtr = null; };

            scCv.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                if (e.touches.length >= 2) {
                    scPinchActive = true;
                    scDragPtr = null;
                    scPinchStartDist = Math.max(12, touchDistS(e.touches[0], e.touches[1]));
                    scPinchStartCamDist = window.MC_RENDER3D.scState.dist || 4.4;
                    return;
                }
                if (e.touches.length === 1 && !scPinchActive) {
                    startS(`t_${e.touches[0].identifier}`, e.touches[0].clientX, e.touches[0].clientY);
                }
            }, { passive: false });

            scCv.addEventListener('touchmove', (e) => {
                if (e.cancelable) e.preventDefault();
                if (e.touches.length >= 2) {
                    const curD = touchDistS(e.touches[0], e.touches[1]);
                    if (!scPinchActive || scPinchStartDist < 12) {
                        scPinchActive = true;
                        scDragPtr = null;
                        scPinchStartDist = Math.max(12, curD);
                        scPinchStartCamDist = window.MC_RENDER3D.scState.dist || 4.4;
                        return;
                    }
                    if (curD >= 12) {
                        const st = window.MC_RENDER3D.scState;
                        st.dist = Math.max(2.4, Math.min(7.2, scPinchStartCamDist * (scPinchStartDist / curD)));
                    }
                    return;
                }
                if (!scPinchActive) {
                    for (let i = 0; i < e.changedTouches.length; i++) {
                        moveS(`t_${e.changedTouches[i].identifier}`, e.changedTouches[i].clientX, e.changedTouches[i].clientY);
                    }
                }
            }, { passive: false });

            const onScTouchEnd = (e) => {
                if (scPinchActive) {
                    if (e.touches.length < 2) {
                        scPinchActive = false;
                        scPinchStartDist = 0;
                        if (e.touches.length === 1) {
                            scDragPtr = `t_${e.touches[0].identifier}`;
                            scDragLastX = e.touches[0].clientX;
                            scDragLastY = e.touches[0].clientY;
                        } else {
                            scDragPtr = null;
                        }
                    }
                    return;
                }
                for (let i = 0; i < e.changedTouches.length; i++) endS(`t_${e.changedTouches[i].identifier}`);
            };
            scCv.addEventListener('touchend', onScTouchEnd, { passive: true });
            scCv.addEventListener('touchcancel', onScTouchEnd, { passive: true });
            scCv.addEventListener('gesturestart',  (e) => { e.preventDefault(); }, { passive: false });
            scCv.addEventListener('gesturechange', (e) => { e.preventDefault(); }, { passive: false });

            scCv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; try { scCv.setPointerCapture(e.pointerId); } catch (_) {} startS(`p_${e.pointerId}`, e.clientX, e.clientY); });
            scCv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') moveS(`p_${e.pointerId}`, e.clientX, e.clientY); });
            scCv.addEventListener('pointerup',   (e) => { if (e.pointerType !== 'touch') endS(`p_${e.pointerId}`); });
            scCv.addEventListener('pointercancel',(e) => { if (e.pointerType !== 'touch') endS(`p_${e.pointerId}`); });
            scCv.addEventListener('wheel', (e) => {
                e.preventDefault();
                window.MC_APP.zoomShowcase(e.deltaY > 0 ? 0.35 : -0.35);
            }, { passive: false });
        }

        // 3. Keyboard Controls (WASD/Arrows = Move Crane, Q/E = Orbit Left/Right, Space = Start/Drop/Stop)
        window.addEventListener('keydown', (e) => {
            if (window.MC_RENDER3D.scState.open) {
                if (e.code === 'Escape') window.MC_APP.closeShowcase();
                return;
            }
            if (activeTab !== 'play' || !world) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
            heldKeys.add(e.code);
            if (e.code === 'Space') {
                if (world.crane.state === 'ready') window.MC_APP.insertCoin();
                else if (world.crane.state === 'moving') window.MC_APP.dropClaw();
                else if (world.crane.state === 'descending') window.MC_APP.stopDescent();
            }
        });
        window.addEventListener('keyup', (e) => heldKeys.delete(e.code));
        window.addEventListener('blur', () => { heldKeys.clear(); padX = 0; padZ = 0; camBtnDir = 0; cabDragPtr = null; scDragPtr = null; });
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if (window.MC_RENDER3D.scState.open) {
            const scCv = document.getElementById('showcaseCanvas');
            const scWrap = document.getElementById('showcase-stage');
            if (scCv) window.MC_RENDER3D.renderShowcase3D(scCv, scWrap, dt);
        } else if (activeTab === 'play' && world) {
            // Pivot left/right camera orbit from buttons or Q/E keys!
            let orbitD = camBtnDir;
            if (heldKeys.has('KeyQ')) orbitD = -1;
            if (heldKeys.has('KeyE')) orbitD =  1;
            window.MC_RENDER3D.camState.orbitInputDir = orbitD;

            if (world.crane.state === 'moving') {
                let inX = padX, inZ = padZ;
                if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA'))  inX = -1;
                if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) inX =  1;
                if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW'))    inZ = -1;
                if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS'))  inZ =  1;
                // Camera-relative X/Z movement so Left/Right/Back/Front ALWAYS match your viewing angle!
                const yaw = window.MC_RENDER3D.camState.yaw || 0;
                const cy = Math.cos(yaw), sy = Math.sin(yaw);
                let wx = inX * cy + inZ * sy;
                let wz = -inX * sy + inZ * cy;
                const len = Math.hypot(wx, wz);
                if (len > 1) { wx /= len; wz /= len; }
                world.crane.moveX = wx;
                world.crane.moveZ = wz;
            }
            window.MC_PHYSICS.step(world, dt);
            refreshControlDeck();

            const cabCv = document.getElementById('craneCanvas');
            const cabWrap = document.getElementById('cabinet-wrap');
            if (cabCv) window.MC_RENDER3D.renderCabinet3D(cabCv, cabWrap, world, dt);
        }

        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 6. Public App Controls (`window.MC_APP`)
    // =========================================================================
    window.MC_APP = {
        setTab(tab) {
            if (world && world.crane.state !== 'ready' && tab !== 'play') return;
            activeTab = tab;
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(780);
            renderTabs();
        },
        selectMachine(idx) {
            if (world && world.crane.state !== 'ready') return;
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(840);
            initMachineWorld(idx);
        },
        setCamera(preset) {
            window.MC_RENDER3D.setCameraPreset(preset);
            refreshCameraBtns();
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(860);
        },
        cycleCabinetZoom() {
            const steps = [1.00, 1.18, 0.72];
            const st = window.MC_RENDER3D.camState;
            const cur = st.targetZoomMult || 1.0;
            const curIdx = steps.findIndex((m) => Math.abs(cur - m) < 0.04);
            // If user custom-pinched to a non-preset zoom, tapping the button cleanly resets to 100% (全体)!
            const nextMult = curIdx >= 0 ? steps[(curIdx + 1) % steps.length] : 1.00;
            window.MC_RENDER3D.setCabinetZoomMult(nextMult, false);
            refreshZoomBtnLabel();
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(840);
        },
        insertCoin() {
            if (!world || world.crane.state !== 'ready') return;
            const m = world.machine;
            const C = window.MC_DATA.CAB;
            const bp = getBP();
            if (bp >= m.costBP) addBP(-m.costBP);
            else if ((saveData.freeTickets || 0) > 0) saveData.freeTickets--;

            saveData.totalPlays = (saveData.totalPlays || 0) + 1;
            const aCnt = saveData.assistCounters[m.id] || 0;
            const useAssist = aCnt >= m.assistMax;
            world.crane.assistActive = useAssist;
            world._lastTurnWasAssist = useAssist;
            if (useAssist) saveData.assistCounters[m.id] = 0;
            persistSave();

            world.playActive = true;
            world.wonThisTurn = [];
            world.crane.state = 'moving';
            if (m.mode === 'takoyaki') {
                world.crane.x = C.takoBowlX;
                world.crane.z = C.takoBowlZ;
            } else if (m.mode === 'ring') {
                world.crane.x = 0.50;
                world.crane.z = -0.41;
            } else if (m.mode === 'kinoko') {
                world.crane.x = 0.6;
                world.crane.z = -0.3;
            } else if (m.mode === 'bridge') {
                world.crane.x = 0.0;
                world.crane.z = 0.0;
            } else {
                world.crane.x = 0.4;
                world.crane.z = -0.2;
            }
            world.crane.y = world.crane.minY;
            world.crane.openRatio = 0.85;
            if (window.MC_AUDIO) {
                window.MC_AUDIO.init();
                window.MC_AUDIO.startBgm();
                window.MC_AUDIO.playCoinInsert();
            }
            lastDeckKey = '';
            renderMachineSelector();
            refreshControlDeck();
        },
        dropClaw() {
            if (!world || world.crane.state !== 'moving') return;
            padX = 0; padZ = 0;
            world.crane.moveX = 0; world.crane.moveZ = 0;
            world.crane.state = 'descending';
            world.crane.stateTimer = 0;
            world.crane.stopRequested = false;
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(920);
            lastDeckKey = '';
            refreshControlDeck();
        },
        stopDescent() {
            if (!world || world.crane.state !== 'descending') return;
            world.crane.stopRequested = true;
        },
        resetPrizes() {
            if (!world || world.crane.state !== 'ready') return;
            world.mods = window.MC_DATA.getCraneMods(saveData.upgrades);
            window.MC_PHYSICS.populateMachine(world);
            updateManagerMood(world, 'reset');
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(760);
        },
        closeGetModal() {
            document.getElementById('get-overlay').classList.add('hidden');
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(820);
            renderMachineSelector();
            refreshControlDeck();
        },
        openLastWonShowcase() {
            if (lastWonDef) openShowcaseById(lastWonDef.id);
        },
        openShowcase(prizeId) { openShowcaseById(prizeId); },
        closeShowcase() {
            window.MC_RENDER3D.closeShowcase();
            document.getElementById('showcase-overlay').classList.add('hidden');
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(760);
        },
        toggleShowcaseRotate() {
            window.MC_RENDER3D.scState.autoRotate = !window.MC_RENDER3D.scState.autoRotate;
            refreshShowcaseButtons();
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(800);
        },
        cycleShowcaseLight() {
            const order = ['neon', 'spot', 'gold'];
            const st = window.MC_RENDER3D.scState;
            st.lightMode = order[(order.indexOf(st.lightMode) + 1) % order.length];
            window.MC_RENDER3D.applyShowcaseLighting();
            refreshShowcaseButtons();
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(860);
        },
        toggleSrViewMode() {
            const st = window.MC_RENDER3D.scState;
            st.srViewMode = st.srViewMode === 'showcase_standee' ? 'showcase_box' : 'showcase_standee';
            window.MC_RENDER3D.rebuildShowcaseMesh(world ? world.time : 1);
            refreshShowcaseButtons();
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(880);
        },
        zoomShowcase(delta) {
            const st = window.MC_RENDER3D.scState;
            st.dist = Math.max(2.6, Math.min(7.2, st.dist + delta));
        },
        buyUpgrade(uid) {
            const u = window.MC_DATA.SHOP_UPGRADES.find((x) => x.id === uid);
            if (!u) return;
            const lv = saveData.upgrades[uid] || 1;
            if (lv >= 5) return;
            const cost = u.costs[lv];
            if (getBP() < cost) return;
            addBP(-cost);
            saveData.upgrades[uid] = lv + 1;
            persistSave();
            if (world) world.mods = window.MC_DATA.getCraneMods(saveData.upgrades);
            if (window.MC_AUDIO) window.MC_AUDIO.playPrizeGet('SR');
            if (saveData.upgrades[uid] >= 5) {
                const got = unlockTitleIfNew('shop_max');
                const toast = document.getElementById('shop-toast');
                if (got && toast) {
                    toast.textContent = `🏆 称号『${got.icon} ${got.name}』獲得!! ボーナス +${got.bonusBP.toLocaleString()} BP!!`;
                    toast.classList.remove('hidden');
                }
            }
            renderTabs();
        },
        equipTitle(tid) {
            if (!saveData.unlockedTitles.includes(tid)) return;
            saveData.equippedTitle = tid;
            persistSave();
            if (window.MC_AUDIO) window.MC_AUDIO.playClick(880);
            renderTabs();
        },
        toggleMute() {
            if (!window.MC_AUDIO) return;
            const m = window.MC_AUDIO.toggleMute();
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = m ? '🔇 音OFF' : '🔊 音ON';
        },
        goHub()  { if (window.MC_AUDIO) window.MC_AUDIO.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { if (window.MC_AUDIO) window.MC_AUDIO.stopBgm(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('DOMContentLoaded', () => {
        if (!isMofumofuUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        saveData = loadSave();
        bindAllInputs();
        initMachineWorld(0);
        renderTabs();
        requestAnimationFrame(tickLoop);
    });
})();
