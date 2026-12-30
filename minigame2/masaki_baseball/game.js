// ============================================================================
// 路地裏パワフル甲子園!! — 本格野球ゲームエンジン（投打・守備・走塁・HRダービー）
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const BASEBALL_SAVE_KEY = 'back_alley_masaki_baseball_save_v1';

    let saveData = null;
    let activeTab = 'play'; // 'play' | 'shop' | 'titles'
    let appState = 'menu';  // 'menu' | 'playing' | 'paused' | 'result'
    let game = null;
    let lastTs = 0;

    let canvasCssW = 800;
    let canvasCssH = 540;
    let canvasDpr = 1;

    let selectedInnings = 3;      // 3 | 5 | 9
    let selectedBatOrder = 'first'; // 'first' (先攻：すぐ打撃) | 'second' (後攻：サヨナラ可)
    let selectedDerbyPitcher = 'kinokobaa';

    const heldKeys = new Set();
    let dragPtrId = null;

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // =========================================================================
    // 1. Main Save (BP & Masaki Unlock) + Baseball Persistence
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isMasakiUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.masaki) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.masaki)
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
            upgrades: { meet: 1, power: 1, pitch: 1, speed: 1, bp: 1 },
            lockonMode: 'semi', // 'semi' | 'manual' | 'auto'
            teamMode: 'default', // 'default' | 'random' | 'custom'
            customLineup: window.MBB_DATA.PLAYER_TEAM.lineup.slice(),
            customAceId: window.MBB_DATA.PLAYER_TEAM.aceId,
            beatenTeams: [false, false, false],
            totalWins: 0,
            totalHR: 0,
            maxHRDist: 0,
            derbyBestHR: 0,
            totalEarnedBP: 0,
            unlockedTitles: [],
            equippedTitle: ''
        };
        try {
            const raw = localStorage.getItem(BASEBALL_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                m.upgrades = Object.assign({}, def.upgrades, d.upgrades || {});
                ['meet', 'power', 'pitch', 'speed', 'bp'].forEach((k) => {
                    m.upgrades[k] = Math.max(1, Math.min(5, Number(m.upgrades[k]) || 1));
                });
                if (!['semi', 'manual', 'auto'].includes(m.lockonMode)) m.lockonMode = 'semi';
                if (!['default', 'random', 'custom'].includes(m.teamMode)) m.teamMode = 'default';
                if (!Array.isArray(m.customLineup) || m.customLineup.length !== 9) m.customLineup = window.MBB_DATA.PLAYER_TEAM.lineup.slice();
                if (!m.customAceId || !m.customLineup.includes(m.customAceId)) m.customAceId = m.customLineup[0];
                if (!Array.isArray(m.beatenTeams) || m.beatenTeams.length < 3) m.beatenTeams = [false, false, false];
                if (!Array.isArray(m.unlockedTitles)) m.unlockedTitles = [];
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        if (!saveData) return;
        try { localStorage.setItem(BASEBALL_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function unlockTitleIfNew(tid, bucket) {
        if (!saveData || saveData.unlockedTitles.includes(tid)) return null;
        const tObj = window.MBB_DATA.TITLES.find((t) => t.id === tid);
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
        return window.MBB_DATA.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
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
    // 2. Menu Rendering (Match Select + HR Derby + Lock-On / Inning Options + Shop + Titles)
    // =========================================================================
    function renderMenu() {
        refreshTopHud();
        document.querySelectorAll('.menu-tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        document.getElementById('tab-play').classList.toggle('hidden', activeTab !== 'play');
        document.getElementById('tab-shop').classList.toggle('hidden', activeTab !== 'shop');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        if (activeTab === 'play') renderPlayTab();
        else if (activeTab === 'shop') renderShopTab();
        else renderTitlesTab();
    }

    function renderPlayTab() {
        const mods = window.MBB_DATA.getTeamMods(saveData.upgrades);
        const sumEl = document.getElementById('menu-summary-bar');
        if (sumEl) {
            const wins = saveData.beatenTeams.filter(Boolean).length;
            sumEl.innerHTML = `
                <span>🏟️ 制覇 <b>${wins}/3</b></span>
                <span>💥 通算HR <b>${saveData.totalHR || 0}本</b>（最長 ${saveData.maxHRDist || 0}m）</span>
                <span>💰 BP倍率 <b style="color:#4ade80;">×${mods.bpMult.toFixed(2)}</b></span>
            `;
        }

        // Settings bar (Innings: 3/5/9, Lock-on: semi/manual/auto, Order: first/second)
        const optEl = document.getElementById('match-options-bar');
        if (optEl) {
            const lk = window.MBB_DATA.LOCKON_MODES.find((m) => m.id === saveData.lockonMode) || window.MBB_DATA.LOCKON_MODES[0];
            optEl.innerHTML = `
                <div class="opt-row">
                    <span class="opt-lbl">⚾ 試合イニング</span>
                    <div class="opt-pills">
                        ${[3, 5, 9].map((n) => `<button type="button" class="pill-btn ${selectedInnings === n ? 'on' : ''}" onclick="MBB_APP.setInnings(${n})">${n}回制${n === 3 ? '(標準)' : ''}</button>`).join('')}
                    </div>
                </div>
                <div class="opt-row">
                    <span class="opt-lbl">🎯 打撃ロックオン</span>
                    <div class="opt-pills">
                        ${window.MBB_DATA.LOCKON_MODES.map((m) => `<button type="button" class="pill-btn ${saveData.lockonMode === m.id ? 'on' : ''}" onclick="MBB_APP.setLockon('${m.id}')">${m.label}</button>`).join('')}
                    </div>
                </div>
                <div class="opt-row">
                    <span class="opt-lbl">🔄 先攻・後攻</span>
                    <div class="opt-pills">
                        <button type="button" class="pill-btn ${selectedBatOrder === 'first' ? 'on' : ''}" onclick="MBB_APP.setBatOrder('first')">先攻（すぐ打撃）</button>
                        <button type="button" class="pill-btn ${selectedBatOrder === 'second' ? 'on' : ''}" onclick="MBB_APP.setBatOrder('second')">後攻（サヨナラ狙い）</button>
                    </div>
                </div>
                <div class="opt-row">
                    <span class="opt-lbl">👥 味方チーム編成</span>
                    <div class="opt-pills">
                        <button type="button" class="pill-btn ${saveData.teamMode === 'default' ? 'on' : ''}" onclick="MBB_APP.setTeamMode('default')">⚾ 標準9人</button>
                        <button type="button" class="pill-btn ${saveData.teamMode === 'random'  ? 'on' : ''}" onclick="MBB_APP.setTeamMode('random')">🎲 毎回ランダム</button>
                        <button type="button" class="pill-btn ${saveData.teamMode === 'custom'  ? 'on' : ''}" onclick="MBB_APP.setTeamMode('custom')">✏️ 自分で選択</button>
                        ${saveData.teamMode === 'custom' ? `<button type="button" class="pill-btn on" style="background:#dc2626;border-color:#fef08a;" onclick="MBB_APP.openTeamBuilder()">⚙️ 9人を編集</button>` : ''}
                    </div>
                </div>
                <div class="team-preview-strip">
                    ${saveData.teamMode === 'random'
                        ? '🎲 <b>毎回ランダム編成</b>：全30キャラから毎回9人を選出！（味方にいるキャラは敵チームに出ません）'
                        : (() => {
                            const lu = saveData.teamMode === 'custom' ? saveData.customLineup : window.MBB_DATA.PLAYER_TEAM.lineup;
                            const ace = saveData.teamMode === 'custom' ? saveData.customAceId : window.MBB_DATA.PLAYER_TEAM.aceId;
                            return lu.map((id, i) => {
                                const pl = window.MBB_DATA.PLAYERS[id];
                                return pl ? `<span class="tp-chip ${id === ace ? 'ace' : ''}">${i + 1}.${escHtml(pl.name)}${id === ace ? '⚾' : ''}</span>` : '';
                            }).join('');
                        })()}
                </div>
                <div class="opt-hint">💡 ${lk.label}：${lk.desc}（味方にいるキャラは敵チームに重複しません！）</div>
            `;
        }

        // Rival Teams list
        const listEl = document.getElementById('rival-list');
        if (listEl) {
            listEl.innerHTML = window.MBB_DATA.RIVAL_TEAMS.map((rt, idx) => {
                const beaten = !!saveData.beatenTeams[idx];
                const ace = window.MBB_DATA.PLAYERS[rt.aceId];
                const estBP = Math.round(rt.winBP * mods.bpMult * (selectedInnings === 9 ? 1.65 : (selectedInnings === 5 ? 1.28 : 1.0)));
                return `<div class="rival-card" style="--accent:${rt.accent};" onclick="MBB_APP.startMatch(${idx})">
                    <div class="rc-bar"></div>
                    <div class="rc-body">
                        <div class="rc-top">
                            <span class="rc-tag">${rt.icon} ROUND ${rt.num}</span>
                            <span class="rc-ace">エース：${escHtml(ace.name)} (${ace.fastKmh}km/h)</span>
                            ${beaten ? '<span class="rc-clr">👑 勝利済</span>' : ''}
                        </div>
                        <div class="rc-title">${escHtml(rt.name)}</div>
                        <div class="rc-sub">${escHtml(rt.sub)}</div>
                        <div class="rc-meta">
                            <span>🏟️ ${selectedInnings}回制（投打プレイ）</span>
                            <span style="color:#4ade80;">💰 勝利目安 ~${estBP.toLocaleString()} BP</span>
                        </div>
                    </div>
                    <button type="button" class="rc-go-btn">試合開始 ▶</button>
                </div>`;
            }).join('');
        }

        // Home Run Derby Box
        const dBox = document.getElementById('derby-box');
        if (dBox) {
            const pChoices = ['kinokobaa', 'error98', 'vulcan', 'masaki'];
            dBox.innerHTML = `
                <div class="db-top">
                    <div>
                        <div class="db-kicker">💥 HOME RUN DERBY — 10球フルスイング勝負!!</div>
                        <div class="db-title">路地裏ホームランダービー（最高 ${saveData.derbyBestHR || 0}/10本）</div>
                    </div>
                    <button type="button" class="db-go-btn" onclick="MBB_APP.startDerby()">💥 ダービー挑戦 ▶</button>
                </div>
                <div class="db-pitchers">
                    <span>対戦投手：</span>
                    ${pChoices.map((pid) => {
                        const pl = window.MBB_DATA.PLAYERS[pid];
                        return `<button type="button" class="pill-btn ${selectedDerbyPitcher === pid ? 'on' : ''}" onclick="MBB_APP.setDerbyPitcher('${pid}')">${pl.name}</button>`;
                    }).join('')}
                </div>
            `;
        }
    }

    function renderShopTab() {
        const bp = getBP();
        const grid = document.getElementById('shop-grid');
        if (!grid) return;
        grid.innerHTML = window.MBB_DATA.SHOP_UPGRADES.map((u) => {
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
                    : `<button type="button" class="sh-btn" ${canBuy ? '' : 'disabled'} onclick="MBB_APP.buyUpgrade('${u.id}')">${canBuy ? `特訓する (-${cost.toLocaleString()} BP)` : `⚠️ BP不足 (${cost.toLocaleString()} BP)`}</button>`}
            </div>`;
        }).join('');
    }

    function renderTitlesTab() {
        const lbl = document.getElementById('titles-count-lbl');
        if (lbl) lbl.textContent = `獲得称号：${saveData.unlockedTitles.length} / ${window.MBB_DATA.TITLES.length} 種`;
        const grid = document.getElementById('titles-grid');
        if (!grid) return;
        grid.innerHTML = window.MBB_DATA.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>${got ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="MBB_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備'}</button>` : '<span class="tc-un">未達成</span>'}</div>
            </div>`;
        }).join('');
    }

    let draftLineup = [];
    let draftAceId = 'masaki';

    function renderTeamBuilder() {
        const cntEl = document.getElementById('tb-count');
        if (cntEl) cntEl.textContent = `選択中：${draftLineup.length} / 9 人`;
        const saveBtn = document.getElementById('btn-tb-save');
        if (saveBtn) {
            saveBtn.disabled = (draftLineup.length !== 9);
            saveBtn.textContent = draftLineup.length === 9 ? '✅ この9人で決定!!' : `あと ${9 - draftLineup.length} 人選んでください`;
        }

        const selEl = document.getElementById('tb-selected-strip');
        if (selEl) {
            if (!draftLineup.length) {
                selEl.innerHTML = '<span style="font-size:11px;color:#94a3b8;">下の一覧から9人タップして選んでください</span>';
            } else {
                selEl.innerHTML = draftLineup.map((id, idx) => {
                    const pl = window.MBB_DATA.PLAYERS[id];
                    const isAce = (id === draftAceId);
                    return `<button type="button" class="tb-sel-chip ${isAce ? 'ace' : ''}" onclick="MBB_APP.setDraftAce('${id}')">
                        ${idx + 1}.${escHtml(pl.name)} ${isAce ? '⚾先発' : ''}
                    </button>`;
                }).join('');
            }
        }

        const grid = document.getElementById('tb-roster-grid');
        if (grid) {
            const ids = Object.keys(window.MBB_DATA.PLAYERS);
            grid.innerHTML = ids.map((id) => {
                const pl = window.MBB_DATA.PLAYERS[id];
                const orderIdx = draftLineup.indexOf(id);
                const picked = orderIdx >= 0;
                const isAce = (id === draftAceId && picked);
                return `<button type="button" class="tb-char-card ${picked ? 'picked' : ''} ${isAce ? 'ace' : ''}" onclick="MBB_APP.toggleDraftPlayer('${id}')">
                    <div class="tb-ch-top">
                        <span class="tb-ch-name">${picked ? `${orderIdx + 1}番 ` : ''}${escHtml(pl.name)}</span>
                        <span class="tb-ch-tag">${isAce ? '⚾先発' : (picked ? '✓' : pl.pos)}</span>
                    </div>
                    <div class="tb-ch-stats">ミ:${pl.meet} パ:${pl.power} 走:${pl.speed} 球:${pl.fastKmh}</div>
                </button>`;
            }).join('');
        }
    }

    // =========================================================================
    // 3. Match & Home Run Derby Initialization
    // =========================================================================
    function getPlayerObj(pid) {
        return window.MBB_DATA.PLAYERS[pid] || window.MBB_DATA.PLAYERS.masaki;
    }

    function startMatch(rivalIdx) {
        const rivalTpl = window.MBB_DATA.RIVAL_TEAMS[rivalIdx] || window.MBB_DATA.RIVAL_TEAMS[0];
        const mods = window.MBB_DATA.getTeamMods(saveData.upgrades);
        const playerIsTop = (selectedBatOrder === 'first');
        const { allyTeam, rivalTeam } = window.MBB_DATA.buildMatchRosters(
            saveData.teamMode, saveData.customLineup, saveData.customAceId, rivalTpl
        );

        game = {
            mode: 'match',
            rivalIdx: rivalTeam.id,
            allyTeam,
            rivalTeam,
            rival: rivalTeam,
            teamMods: mods,
            skyTheme: rivalTeam.skyTheme || 'day',
            maxInnings: selectedInnings,
            playerIsTop,
            inning: 1,
            half: 'top',
            pScore: 0,
            cScore: 0,
            pHits: 0,
            cHits: 0,
            pHR: 0,
            pSO: 0,
            maxHRDist: 0,
            pBatIdx: 0,
            cBatIdx: 0,
            balls: 0,
            strikes: 0,
            outs: 0,
            bases: [null, null, null],
            magicUsedThisBatter: false,
            stealAttempt: false,

            isPlayerPitching: !playerIsTop,
            activePitcher: null,
            activeBatter: null,
            viewMode: 'ceremony',
            ceremony: { kind: 'pre', timer: 0, dur: 3.35, won: null, bowSfxDone: false },
            pitchPhase: 'ready',
            phaseTimer: 0.9,

            batCurX: 0, batCurY: 0,
            powerSwingMode: false,
            swingAnim: { active: false, progress: 0, isPower: false },
            pitchAimX: 0.25, pitchAimY: 0.25,
            selectedPitchId: 'straight',
            meterPos: 0.5, meterDir: 1,
            pitchAnim: { phase: 'idle', progress: 0 },
            livePitch: null,
            fieldPlay: null,

            visualTime: 0,
            calloutText: '',
            calloutSub: '',
            calloutColor: '#fde047',
            calloutTimer: 0,
            speedGunText: '',
            speedGunTimer: 0,
            sayonaraWin: false,
            postCeremonyStarted: false,
            finished: false
        };

        syncMatchupActors(true);
        enterPlayScreen();
    }

    function startDerby() {
        const mods = window.MBB_DATA.getTeamMods(saveData.upgrades);
        const pitcher = getPlayerObj(selectedDerbyPitcher);
        const batter = getPlayerObj('masaki');

        game = {
            mode: 'derby',
            rivalIdx: 0,
            rival: window.MBB_DATA.RIVAL_TEAMS[2],
            teamMods: mods,
            skyTheme: 'sunset',
            derbyTotal: 10,
            derbyPitchNo: 0,
            derbyHR: 0,
            derbyStreak: 0,
            derbyMaxStreak: 0,
            derbyTotalDist: 0,
            maxHRDist: 0,
            pHR: 0,
            pHits: 0,
            pSO: 0,
            bases: [null, null, null],
            balls: 0, strikes: 0, outs: 0,

            isPlayerPitching: false,
            activePitcher: pitcher,
            activeBatter: batter,
            viewMode: 'pitch',
            pitchPhase: 'ready',
            phaseTimer: 1.0,

            batCurX: 0, batCurY: 0,
            powerSwingMode: true, // Default to Power Swing in HR Derby!
            swingAnim: { active: false, progress: 0, isPower: true },
            pitchAnim: { phase: 'idle', progress: 0 },
            livePitch: null,
            fieldPlay: null,

            visualTime: 0,
            calloutText: '💥 HR DERBY START!!',
            calloutSub: `10球勝負 vs ${pitcher.name}`,
            calloutColor: '#fde047',
            calloutTimer: 1.5,
            speedGunText: '',
            speedGunTimer: 0,
            finished: false
        };

        enterPlayScreen();
    }

    function enterPlayScreen() {
        appState = 'playing';
        dragPtrId = null;
        heldKeys.clear();
        document.getElementById('menu-view').classList.add('hidden');
        document.getElementById('play-view').classList.remove('hidden');
        document.getElementById('pause-overlay').classList.add('hidden');
        document.getElementById('result-overlay').classList.add('hidden');
        syncPlayCanvas();
        if (window.MBB_AUDIO) {
            window.MBB_AUDIO.init();
            window.MBB_AUDIO.startBgm(false);
        }
        refreshActionControls();
        updateScoreboardHud();
    }

    function syncMatchupActors(keepView) {
        if (!game || game.mode !== 'match') return;
        const pTeam = game.allyTeam || window.MBB_DATA.PLAYER_TEAM;
        const rTeam = game.rivalTeam || game.rival;
        const playerBatting = (game.half === 'top') ? game.playerIsTop : !game.playerIsTop;
        game.isPlayerPitching = !playerBatting;

        if (playerBatting) {
            game.activeBatter = getPlayerObj(pTeam.lineup[game.pBatIdx % 9]);
            game.activePitcher = getPlayerObj(rTeam.aceId);
            game.pitchPhase = 'ready';
            game.phaseTimer = 1.0;
        } else {
            game.activeBatter = getPlayerObj(rTeam.lineup[game.cBatIdx % 9]);
            game.activePitcher = getPlayerObj(pTeam.aceId);
            game.pitchPhase = 'aim';
            game.phaseTimer = 0;
            const plist = game.activePitcher.pitches || ['straight'];
            if (!plist.includes(game.selectedPitchId)) game.selectedPitchId = plist[0];
        }
        game.stealAttempt = false;
        game.pitchAnim = { phase: 'idle', progress: 0 };
        game.swingAnim = { active: false, progress: 0, isPower: game.powerSwingMode };
        game.livePitch = null;
        if (!keepView) game.viewMode = 'pitch';
    }

    function isFinalInningClutch() {
        return !!(game && game.mode === 'match' && game.inning >= game.maxInnings);
    }

    function syncChanceBgm() {
        if (!game || !window.MBB_AUDIO || !window.MBB_AUDIO.setChanceBgm) return;
        const scoringPos = !!(game.bases && (game.bases[1] || game.bases[2]));
        const clutch = isFinalInningClutch() || (game.mode === 'derby' && game.derbyPitchNo >= 7);
        window.MBB_AUDIO.setChanceBgm(scoringPos || clutch);
    }

    function setCallout(text, sub, color, dur) {
        if (!game) return;
        game.calloutText = text;
        game.calloutSub = sub || '';
        game.calloutColor = color || '#fde047';
        game.calloutTimer = dur || 1.35;
    }

    // =========================================================================
    // 4. Pitch Generation, Batting Contact & Pitching Execution
    // =========================================================================
    function launchPitch(pitchId, aimX, aimY, accuracyGrade) {
        const pitcher = game.activePitcher;
        const pt = window.MBB_DATA.PITCH_TYPES[pitchId] || window.MBB_DATA.PITCH_TYPES.straight;
        const pMult = game.isPlayerPitching ? game.teamMods.pitchMult : 1.0;
        const accSpeedBoost = accuracyGrade === 'best' ? 1.05 : (accuracyGrade === 'bad' ? 0.92 : 1.0);
        const clutchSpd = (game.isPlayerPitching && isFinalInningClutch()) ? 1.04 : 1.0;
        const kmh = Math.round(pitcher.fastKmh * pt.spdRatio * (0.94 + Math.min(0.14, (pMult - 1) * 0.45)) * accSpeedBoost * clutchSpd);

        // Compute start -> final break arrival in Strike Zone coords
        let endX = aimX + pt.dx * (accuracyGrade === 'best' ? 0.62 : 0.52);
        let endY = aimY + pt.dy * (accuracyGrade === 'best' ? 0.62 : 0.52);
        if (accuracyGrade === 'bad') {
            // Hanger! Drifts toward center meatball!
            endX *= 0.35; endY *= 0.35;
        }
        endX = Math.max(-1.45, Math.min(1.45, endX));
        endY = Math.max(-1.35, Math.min(1.38, endY));

        // Flight duration tuned for crisp, super-readable mobile reaction (~0.52s .. 0.86s)
        const flightSec = Math.max(0.46, Math.min(0.88, 108 / Math.max(96, kmh)));

        game.livePitch = {
            active: true,
            pitchId: pt.id,
            kmh,
            accuracyGrade: accuracyGrade || 'ok',
            startX: aimX * 0.45,
            startY: aimY * 0.45 - 0.35,
            endX, endY,
            curX: aimX * 0.45,
            curY: aimY * 0.45 - 0.35,
            progress: 0,
            flightSec,
            swung: false,
            cpuDecided: false,
            cpuWillSwing: false,
            cpuSwingAt: 0.96
        };

        game.pitchPhase = 'flight';
        game.pitchAnim = { phase: 'throw', progress: 0 };
        game.speedGunText = `${pt.icon} ${pt.short} ${kmh}km/h${accuracyGrade === 'best' ? ' ★' : (accuracyGrade === 'bad' ? ' 失投' : '')}`;
        game.speedGunTimer = 2.0;

        if (window.MBB_AUDIO) window.MBB_AUDIO.playPitchRelease(!!pt.isMagic);
        if (pt.isMagic) {
            setCallout(`🔥 魔球・${pt.name}!!`, `${kmh}km/h!!`, pt.color, 0.95);
        }

        // If player is pitching, decide CPU batter swing decision!
        if (game.isPlayerPitching) {
            const skill = game.rival.aiSkill || 0.55;
            const inZone = Math.abs(endX) <= 1.04 && Math.abs(endY) <= 1.04;
            const chaseNear = Math.abs(endX) <= 1.32 && Math.abs(endY) <= 1.30;
            let swingProb = inZone ? (0.64 + skill * 0.24) : (chaseNear ? (0.28 - skill * 0.14) : 0.04);
            if (game.strikes === 2 && (inZone || chaseNear)) swingProb += 0.24;
            if (accuracyGrade === 'bad' && inZone) swingProb = 0.92;
            if (pt.isMagic && accuracyGrade !== 'bad') swingProb += 0.10; // Tempts swings!
            game.livePitch.cpuWillSwing = Math.random() < swingProb;
            game.livePitch.cpuSwingAt = 0.92 + (Math.random() - 0.5) * (accuracyGrade === 'best' ? 0.14 : 0.08);
        }
        refreshActionControls();
    }

    function pickCpuPitch() {
        const p = game.activePitcher;
        const plist = p.pitches || ['straight'];

        if (game.mode === 'derby') {
            // Derby: juicy hittable strikes + occasional signature magic pitch!
            const useMagic = (game.derbyPitchNo % 4 === 3) && plist.some((id) => window.MBB_DATA.PITCH_TYPES[id].isMagic);
            const pid = useMagic ? plist.find((id) => window.MBB_DATA.PITCH_TYPES[id].isMagic) : (Math.random() < 0.65 ? 'straight' : plist[Math.floor(Math.random() * Math.min(3, plist.length))]);
            const pt = window.MBB_DATA.PITCH_TYPES[pid];
            const tgtX = (Math.random() - 0.5) * 0.95;
            const tgtY = (Math.random() - 0.5) * 0.85;
            return { pitchId: pid, aimX: tgtX - pt.dx * 0.52, aimY: tgtY - pt.dy * 0.52 };
        }

        // Real match CPU pitcher reads count!
        let pid = plist[Math.floor(Math.random() * plist.length)];
        const magicId = plist.find((id) => window.MBB_DATA.PITCH_TYPES[id].isMagic);
        if (magicId && !game.magicUsedThisBatter && (game.strikes === 2 || Math.random() < 0.24)) {
            pid = magicId;
            game.magicUsedThisBatter = true;
        }
        const pt = window.MBB_DATA.PITCH_TYPES[pid];
        // Throw strikes when behind in count (balls >= 2), paint corners or chase balls when ahead!
        const wantBall = (game.balls <= 1 && game.strikes === 2 && Math.random() < 0.34) || (game.balls < 3 && Math.random() < 0.18);
        let destX, destY;
        if (wantBall) {
            const side = Math.random() < 0.5 ? -1 : 1;
            destX = side * (1.14 + Math.random() * 0.26);
            destY = (Math.random() - 0.3) * 1.1;
        } else {
            destX = (Math.random() - 0.5) * 1.55;
            destY = (Math.random() - 0.5) * 1.50;
        }
        return { pitchId: pid, aimX: destX - pt.dx * 0.52, aimY: destY - pt.dy * 0.52 };
    }

    function executePlayerSwing(isPower) {
        if (!game || appState !== 'playing' || game.viewMode !== 'pitch' || game.isPlayerPitching) return;
        const bp = game.livePitch;
        if (!bp || !bp.active || bp.swung) return;
        if (bp.progress < 0.45) return; // Ignore accidental early taps right at pitcher windup

        bp.swung = true;
        game.powerSwingMode = !!isPower;
        game.swingAnim = { active: true, progress: 0, isPower: !!isPower };
        if (window.MBB_AUDIO) window.MBB_AUDIO.playSwing(isPower);

        const batter = game.activeBatter;
        const timeDelta = bp.progress - 0.96; // negative = early (pull), positive = late (oppo)
        const absT = Math.abs(timeDelta);

        // Cursor proximity to ball's plate arrival
        const meetScale = game.teamMods.meetMult * ((batter.meet || 75) / 80);
        const radX = (isPower ? 0.34 : 0.56) * Math.min(1.4, Math.max(0.82, meetScale));
        const radY = (isPower ? 0.34 : 0.46) * Math.min(1.4, Math.max(0.82, meetScale));
        const dx = (game.batCurX - bp.endX) / radX;
        const dy = (game.batCurY - bp.endY) / radY;
        const normDist = Math.hypot(dx, dy);

        // Check clean miss
        if (absT > 0.24 || normDist > 1.38) {
            resolveMissedSwing();
            return;
        }

        // Compute contact quality (0..1)
        const timingQ = Math.max(0, 1 - absT / 0.22);
        const posQ = Math.max(0, 1 - normDist / 1.32);
        const quality = timingQ * 0.56 + posQ * 0.44;

        // Spray angle in degrees (-45=left foul line, 0=center, +45=right foul line)
        const isLeftBat = (batter.bat === 'L');
        const pullSign = isLeftBat ? 1 : -1;
        let sprayDeg = pullSign * (-timeDelta * 265) + (Math.random() - 0.5) * 14;

        // Foul ball check!
        if (Math.abs(sprayDeg) > 45.5 || (absT > 0.16 && Math.random() < 0.60)) {
            if (window.MBB_AUDIO) window.MBB_AUDIO.playBatCrack('foul');
            resolveFoulBall();
            return;
        }

        // Fair ball in play! Simulation-tuned Pawapuro Exit Velocity & Launch Angle!
        const clutchPwr = isFinalInningClutch() ? 1.07 : 1.0;
        const derbyJuicy = (game.mode === 'derby') ? 1.08 : 1.0;
        const pwrStat = (batter.power || 75) * game.teamMods.powerMult * clutchPwr;
        const powerBoost = isPower ? 1.15 : 0.98;
        const exitVel = (17.2 + quality * 18.0) * (0.80 + Math.min(0.52, pwrStat / 230)) * powerBoost * derbyJuicy;

        // Meet -> sharp line drives & gap hits (5..24°); Power -> lofted bombs (12..40°)!
        let launchDeg = (isPower ? 14 : 7) + quality * (isPower ? 16 : 11) - dy * 18;
        launchDeg = Math.max(-5, Math.min(44, launchDeg));

        startFieldPlay(exitVel, launchDeg, sprayDeg, quality, isPower);
    }

    function executeCpuSwing() {
        const bp = game.livePitch;
        if (!bp || !bp.active || bp.swung) return;
        bp.swung = true;
        game.swingAnim = { active: true, progress: 0, isPower: Math.random() < 0.35 };
        if (window.MBB_AUDIO) window.MBB_AUDIO.playSwing(game.swingAnim.isPower);

        const skill = game.rival.aiSkill || 0.55;
        const pt = window.MBB_DATA.PITCH_TYPES[bp.pitchId] || window.MBB_DATA.PITCH_TYPES.straight;
        const inZone = Math.abs(bp.endX) <= 1.04 && Math.abs(bp.endY) <= 1.04;

        let whiffChance = inZone ? (0.36 - skill * 0.22) : (0.72 - skill * 0.20);
        if (bp.accuracyGrade === 'best') whiffChance += 0.22;
        if (bp.accuracyGrade === 'bad') whiffChance -= 0.26;
        if (pt.isMagic && bp.accuracyGrade !== 'bad') whiffChance += 0.26;
        whiffChance = Math.max(0.08, Math.min(0.86, whiffChance));

        if (Math.random() < whiffChance) {
            resolveMissedSwing();
            return;
        }
        if (Math.random() < 0.26) {
            if (window.MBB_AUDIO) window.MBB_AUDIO.playBatCrack('foul');
            resolveFoulBall();
            return;
        }

        const batter = game.activeBatter;
        const quality = Math.max(0.15, Math.min(0.96, 0.25 + Math.random() * (0.48 + skill * 0.28) + (bp.accuracyGrade === 'bad' ? 0.22 : (bp.accuracyGrade === 'best' ? -0.18 : 0))));
        const exitVel = (16.8 + quality * 19.4) * (0.80 + Math.min(0.52, (batter.power || 75) / 215));
        const launchDeg = Math.max(-5, Math.min(42, 1 + Math.random() * 33));
        const sprayDeg = (Math.random() - 0.5) * 80;
        startFieldPlay(exitVel, launchDeg, sprayDeg, quality, quality > 0.78);
    }

    function resolveMissedSwing() {
        const bp = game.livePitch;
        if (bp) bp.active = false;
        if (window.MBB_AUDIO) window.MBB_AUDIO.playMittCatch(bp && bp.kmh >= 145);

        if (game.mode === 'derby') {
            game.derbyStreak = 0;
            setCallout('空振り…', `残 ${game.derbyTotal - game.derbyPitchNo}球`, '#f87171', 1.0);
            advanceAfterPitch();
            return;
        }

        const stealRes = game.stealAttempt ? resolveStealAttempt() : null;
        if (stealRes && stealRes.endedHalf) return; // Caught stealing for 3rd out -> half inning already ended cleanly!

        game.strikes++;
        if (game.strikes >= 3) {
            if (game.isPlayerPitching) game.pSO++;
            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('out');
            const subTxt = stealRes ? `空振り三振!! ／ ${stealRes.tag}` : '空振り三振!!';
            setCallout('⚡ STRIKE OUT!!', subTxt, '#ef4444', 1.45);
            recordOutAndNextBatter();
        } else {
            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall(stealRes ? (stealRes.safe ? 'safe' : 'out') : 'strike');
            if (stealRes) {
                setCallout(stealRes.title, `${stealRes.sub} (${game.balls}B-${game.strikes}S)`, stealRes.color, 1.30);
            } else {
                setCallout('STRIKE!', `${game.balls}B - ${game.strikes}S`, '#fde047', 0.95);
            }
            advanceAfterPitch();
        }
        syncChanceBgm();
    }

    function resolveTakenPitch() {
        const bp = game.livePitch;
        if (bp) bp.active = false;
        if (window.MBB_AUDIO) window.MBB_AUDIO.playMittCatch(bp && bp.kmh >= 145);

        if (game.mode === 'derby') {
            game.derbyStreak = 0;
            setCallout('見逃し…', `残 ${game.derbyTotal - game.derbyPitchNo}球`, '#94a3b8', 0.95);
            advanceAfterPitch();
            return;
        }

        const stealRes = game.stealAttempt ? resolveStealAttempt() : null;
        if (stealRes && stealRes.endedHalf) return; // 3rd out on caught stealing -> do not corrupt next half!

        const inZone = bp && Math.abs(bp.endX) <= 1.06 && Math.abs(bp.endY) <= 1.06;
        if (inZone) {
            game.strikes++;
            if (game.strikes >= 3) {
                if (game.isPlayerPitching) game.pSO++;
                if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('out');
                const subTxt = stealRes ? `見逃し三振!! ／ ${stealRes.tag}` : '見逃し三振!!';
                setCallout('⚡ STRIKE OUT!!', subTxt, '#ef4444', 1.45);
                recordOutAndNextBatter();
            } else {
                if (window.MBB_AUDIO) window.MBB_AUDIO.playCall(stealRes ? (stealRes.safe ? 'safe' : 'out') : 'strike');
                if (stealRes) {
                    setCallout(stealRes.title, `${stealRes.sub} (${game.balls}B-${game.strikes}S)`, stealRes.color, 1.30);
                } else {
                    setCallout('STRIKE!', `${game.balls}B - ${game.strikes}S`, '#fde047', 0.95);
                }
                advanceAfterPitch();
            }
        } else {
            game.balls++;
            if (game.balls >= 4) {
                if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
                setCallout('FOUR BALL!', stealRes ? `四球出塁!! ／ ${stealRes.tag}` : '四球で出塁!!', '#4ade80', 1.35);
                advanceBasesOnWalk();
            } else {
                if (window.MBB_AUDIO) window.MBB_AUDIO.playCall(stealRes ? (stealRes.safe ? 'safe' : 'out') : 'ball');
                if (stealRes) {
                    setCallout(stealRes.title, `${stealRes.sub} (${game.balls}B-${game.strikes}S)`, stealRes.color, 1.30);
                } else {
                    setCallout('BALL', `${game.balls}B - ${game.strikes}S`, '#4ade80', 0.9);
                }
                advanceAfterPitch();
            }
        }
        syncChanceBgm();
    }

    function resolveFoulBall() {
        const bp = game.livePitch;
        if (bp) bp.active = false;
        game.stealAttempt = false; // Runners return on foul ball!
        if (game.mode === 'derby') {
            game.derbyStreak = 0;
            setCallout('FOUL!', `惜しい！ 残 ${game.derbyTotal - game.derbyPitchNo}球`, '#fb923c', 1.0);
            advanceAfterPitch();
            return;
        }
        if (game.strikes < 2) game.strikes++;
        setCallout('FOUL!', `${game.balls}B - ${game.strikes}S`, '#fb923c', 0.95);
        advanceAfterPitch();
    }

    function resolveStealAttempt() {
        game.stealAttempt = false;
        const leadIdx = game.bases[1] && !game.bases[2] ? 1 : (game.bases[0] && !game.bases[1] ? 0 : -1);
        if (leadIdx < 0) return null;
        const rObj = getPlayerObj(game.bases[leadIdx]);
        const spd = (rObj.speed || 75) * (game.isPlayerPitching ? 1 : game.teamMods.speedMult);
        const safeProb = Math.max(0.38, Math.min(0.92, 0.38 + (spd - 55) * 0.012));
        if (Math.random() < safeProb) {
            game.bases[leadIdx + 1] = game.bases[leadIdx];
            game.bases[leadIdx] = null;
            return {
                endedHalf: false, safe: true,
                title: '🏃 盗塁成功!! SAFE!!',
                sub: `${rObj.name}が${leadIdx + 2}塁へ!!`,
                tag: `盗塁成功(${leadIdx + 2}塁)`,
                color: '#4ade80'
            };
        } else {
            game.bases[leadIdx] = null;
            game.outs++;
            if (game.outs >= 3) {
                if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('out');
                setCallout('✖ 盗塁死… 3OUT!!', '強肩キャッチャーに刺されてチェンジ!!', '#ef4444', 1.45);
                game.pitchPhase = 'result_pause';
                game.phaseTimer = 1.45;
                game.pendingAction = 'end_half';
                updateScoreboardHud();
                return { endedHalf: true, safe: false };
            }
            return {
                endedHalf: false, safe: false,
                title: '✖ 盗塁死… OUT!',
                sub: `${rObj.name} 刺された! (${game.outs}アウト)`,
                tag: '盗塁死OUT',
                color: '#ef4444'
            };
        }
    }

    function advanceBasesOnWalk() {
        const bId = game.activeBatter.id;
        let runs = 0;
        if (game.bases[0] && game.bases[1] && game.bases[2]) {
            runs++;
            game.bases[2] = game.bases[1];
            game.bases[1] = game.bases[0];
            game.bases[0] = bId;
        } else if (game.bases[0] && game.bases[1]) {
            game.bases[2] = game.bases[1];
            game.bases[1] = game.bases[0];
            game.bases[0] = bId;
        } else if (game.bases[0]) {
            game.bases[1] = game.bases[0];
            game.bases[0] = bId;
        } else {
            game.bases[0] = bId;
        }
        if (runs > 0) addRuns(runs);
        nextBatter();
    }

    function addRuns(cnt) {
        if (!cnt || cnt <= 0) return;
        const playerOffense = !game.isPlayerPitching;
        if (playerOffense) game.pScore += cnt;
        else game.cScore += cnt;
        updateScoreboardHud();
        checkWalkOffWin();
    }

    function checkWalkOffWin() {
        if (!game || game.mode !== 'match' || game.finished) return false;
        const isBottom = (game.half === 'bot');
        const isFinalOrExtra = (game.inning >= game.maxInnings);
        if (isBottom && isFinalOrExtra) {
            const homeIsPlayer = !game.playerIsTop;
            if (homeIsPlayer && game.pScore > game.cScore) {
                game.sayonaraWin = true;
                setCallout('😭 劇的サヨナラ勝ち!!', `${game.pScore} - ${game.cScore}`, '#fde047', 2.4);
                setTimeout(() => { if (game && !game.finished) startPostGameCeremony(true); }, 1400);
                return true;
            }
            if (!homeIsPlayer && game.cScore > game.pScore) {
                setCallout('💦 サヨナラ負け…', `${game.pScore} - ${game.cScore}`, '#f87171', 2.2);
                setTimeout(() => { if (game && !game.finished) startPostGameCeremony(false); }, 1400);
                return true;
            }
        }
        return false;
    }

    function recordOutAndNextBatter() {
        game.outs++;
        if (game.outs >= 3) {
            game.pitchPhase = 'result_pause';
            game.phaseTimer = 1.45;
            game.pendingAction = 'end_half';
        } else {
            nextBatter();
        }
        updateScoreboardHud();
    }

    function nextBatter() {
        game.balls = 0; game.strikes = 0;
        game.magicUsedThisBatter = false;
        if (!game.isPlayerPitching) game.pBatIdx = (game.pBatIdx + 1) % 9;
        else game.cBatIdx = (game.cBatIdx + 1) % 9;
        game.pitchPhase = 'result_pause';
        game.phaseTimer = 1.25;
        game.pendingAction = 'next_batter';
        updateScoreboardHud();
    }

    function advanceAfterPitch() {
        game.pitchPhase = 'result_pause';
        game.phaseTimer = 0.95;
        game.pendingAction = (game.mode === 'derby' && game.derbyPitchNo >= game.derbyTotal) ? 'finish_derby' : 'same_batter';
        updateScoreboardHud();
    }

    function endHalfInning() {
        game.balls = 0; game.strikes = 0; game.outs = 0;
        game.bases = [null, null, null];
        game.magicUsedThisBatter = false;

        if (game.half === 'top') {
            // Check if home team already leads entering bottom of final inning!
            if (game.inning >= game.maxInnings) {
                const homeIsPlayer = !game.playerIsTop;
                if (homeIsPlayer && game.pScore > game.cScore) { startPostGameCeremony(true); return; }
                if (!homeIsPlayer && game.cScore > game.pScore) { startPostGameCeremony(false); return; }
            }
            game.half = 'bot';
        } else {
            if (game.inning >= game.maxInnings) {
                if (game.pScore !== game.cScore) {
                    startPostGameCeremony(game.pScore > game.cScore);
                    return;
                }
                if (game.inning >= game.maxInnings + 2) {
                    startPostGameCeremony(game.pScore >= game.cScore);
                    return;
                }
            }
            game.inning++;
            game.half = 'top';
        }

        syncMatchupActors();
        const halfTxt = `${game.inning}回${game.half === 'top' ? '表' : '裏'}`;
        setCallout(`🔄 攻守交代!! ${halfTxt}`, game.isPlayerPitching ? '⚾ 守備：投球パート!!' : '🏏 攻撃：打撃パート!!', '#38bdf8', 1.55);
        if (isFinalInningClutch()) {
            setCallout(`🔥 最終回・熱血覚醒!! ${halfTxt}`, game.isPlayerPitching ? '⚾ マサキ魂のピッチング!!' : '🏏 路地裏ナイン総力攻撃!!', '#fde047', 1.75);
        }
        syncChanceBgm();
        refreshActionControls();
        updateScoreboardHud();
    }

    // =========================================================================
    // 5. Pawapuro-Style Field-Play Physics (Landing Target, 9-Fielder Chase &
    //    Base Coverage, Relay/Double-Play Throws & Clear SAFE / OUT Judgments!)
    // =========================================================================
    const BASE_COORDS = [
        { x: 0,     y: 0    }, // 0 = Home
        { x: 19.4,  y: 19.4 }, // 1 = 1B
        { x: 0,     y: 38.8 }, // 2 = 2B
        { x: -19.4, y: 19.4 }  // 3 = 3B
    ];

    const FIELDER_HOMES = [
        { pos: 'P',  jp: '投', x: 0,     y: 18.4 },
        { pos: 'C',  jp: '捕', x: 0,     y: -2.0 },
        { pos: '1B', jp: '一', x: 22.5,  y: 24.0 },
        { pos: '2B', jp: '二', x: 13.0,  y: 38.0 },
        { pos: '3B', jp: '三', x: -22.5, y: 24.0 },
        { pos: 'SS', jp: '遊', x: -13.0, y: 38.0 },
        { pos: 'LF', jp: '左', x: -44.0, y: 77.0 },
        { pos: 'CF', jp: '中', x: 0,     y: 91.0 },
        { pos: 'RF', jp: '右', x: 44.0,  y: 77.0 }
    ];

    const BASE_JP = ['本塁', '1塁', '2塁', '3塁', '本塁'];

    function getFenceDistAt(wx, wy) {
        const ang = Math.atan2(wx, Math.max(0.1, wy)); // -pi/4 .. +pi/4
        return 104 + 16 * Math.cos(ang * 2);
    }

    function getDirectionLabel(sprayDeg) {
        if (sprayDeg < -26) return 'レフト';
        if (sprayDeg < -10) return '左中間';
        if (sprayDeg <= 10) return 'センター';
        if (sprayDeg <= 26) return '右中間';
        return 'ライト';
    }

    function addBaseStamp(fp, x, y, text, color, sub) {
        if (!fp) return;
        fp.stamps.push({ x, y, text, sub: sub || '', color: color || '#fde047', life: 1.85, maxLife: 1.85 });
    }

    function addFieldDust(fp, x, y, color, count) {
        if (!fp) return;
        if (fp.dust.length > 60) fp.dust.splice(0, 12);
        for (let i = 0; i < (count || 4); i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 1.5 + Math.random() * 4.0;
            fp.dust.push({
                x, y,
                vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                r: 0.7 + Math.random() * 1.1,
                color: color || 'rgba(254, 243, 199, 0.75)',
                life: 0.35 + Math.random() * 0.2,
                maxLife: 0.55
            });
        }
    }

    function startFieldPlay(exitVel, launchDeg, sprayDeg, quality, isPower) {
        const bp = game.livePitch;
        if (bp) bp.active = false;

        // Clamp fair spray cleanly inside foul lines (-43..+43 deg)
        const fairSpray = Math.max(-43, Math.min(43, sprayDeg));
        const radL = (launchDeg * Math.PI) / 180;
        const radS = (fairSpray * Math.PI) / 180;
        const vHoriz = exitVel * Math.cos(radL);
        const vx = Math.sin(radS) * vHoriz;
        const vy = Math.cos(radS) * vHoriz;
        const vz = exitVel * Math.sin(radL);

        const G = 13.6;
        const estFlightT = Math.max(0.18, (vz + Math.sqrt(Math.max(0, vz * vz + 2 * G * 1.1))) / G);
        const landX = vx * estFlightT;
        const landY = 0.6 + vy * estFlightT;
        const estDist = Math.round(Math.hypot(landX, landY));
        const fenceR = getFenceDistAt(vx, vy);
        const willBeHR = (estDist >= fenceR + 2 && launchDeg >= 16);

        const dirLbl = getDirectionLabel(fairSpray);
        const isGrounder = launchDeg < 11.5;
        const isLiner = launchDeg >= 11.5 && launchDeg < 21;
        const hitTypeBanner = willBeHR
            ? `🚀 ${dirLbl}へ特大アーチ!!`
            : (isGrounder ? `💨 ${dirLbl}方向へのゴロ!` : (isLiner ? `⚡ ${dirLbl}への鋭いライナー!` : `⚾ ${dirLbl}へ高々とフライ!`));

        if (window.MBB_AUDIO) {
            window.MBB_AUDIO.playBatCrack(willBeHR ? 'hr' : (quality >= 0.56 ? 'solid' : 'weak'));
        }

        // Build 9 authentic main-game fielders from defending team!
        const defTeam = game.isPlayerPitching ? (game.allyTeam || window.MBB_DATA.PLAYER_TEAM) : (game.rivalTeam || game.rival);
        const defSpdMult = game.isPlayerPitching ? game.teamMods.speedMult : (0.90 + (game.rival.aiSkill || 0.5) * 0.18);
        const fielders = FIELDER_HOMES.map((fh, idx) => {
            const cid = defTeam.lineup[idx % 9];
            const pl = getPlayerObj(cid);
            return {
                idx, pos: fh.pos, jp: fh.jp, charId: cid,
                x: fh.x, y: fh.y,
                homeX: fh.x, homeY: fh.y,
                spd: (4.9 + (pl.speed || 75) * 0.036) * defSpdMult,
                facing: fh.x >= 0 ? -1 : 1,
                hasBall: false,
                isChasing: false,
                coverBase: null,
                diveTimer: 0
            };
        });

        // Build authentic main-game baserunners (batter + existing bases!)
        const offSpdMult = !game.isPlayerPitching ? game.teamMods.speedMult : 1.0;
        const runners = [];
        const addR = (cid, startBase, targetBase, isBatter) => {
            const pl = getPlayerObj(cid);
            const pt = BASE_COORDS[startBase];
            runners.push({
                charId: cid,
                name: pl.name,
                isBatter: !!isBatter,
                x: pt.x, y: pt.y,
                startBase,
                curBase: startBase,
                nextBase: Math.min(4, startBase + 1),
                targetBase,
                spd: (7.2 + (pl.speed || 75) * 0.044) * offSpdMult,
                baseSpd: pl.speed || 75,
                facing: 1,
                out: false,
                scored: false,
                safeStampedBase: startBase
            });
        };
        if (game.mode === 'match') {
            const isHighFly = (launchDeg >= 23 && estFlightT > 1.25 && !willBeHR);
            if (game.bases[2]) addR(game.bases[2], 3, willBeHR ? 4 : (isHighFly ? 3 : 4), false);
            if (game.bases[1]) addR(game.bases[1], 2, willBeHR ? 4 : (isHighFly ? 2 : 3), false);
            if (game.bases[0]) addR(game.bases[0], 1, willBeHR ? 4 : (isHighFly ? 1 : 2), false);
            addR(game.activeBatter.id, 0, willBeHR ? 4 : 1, true);
        }

        game.fieldPlay = {
            timer: 0,
            ball: {
                x: 0, y: 0.6, z: 1.1,
                vx, vy, vz,
                bounced: false,
                bounceCount: 0,
                caughtBy: null,
                trail: [{ x: 0, y: 0.6, z: 1.1 }]
            },
            landX, landY,
            estFlightT,
            estDist,
            hitTypeBanner,
            dirLbl,
            isHighFly: (launchDeg >= 23 && estFlightT > 1.25 && !willBeHR),
            sacFlyScored: false,
            fielders,
            runners,
            chaserIdx: -1,
            gatherTimer: 0,
            gatherFielder: null,
            throwCount: 0,
            isHomeRun: false,
            willBeHR,
            hrDist: Math.max(105, estDist),
            resolved: false,
            resolveDelay: 0,
            throws: null,
            extraAdvance: false,
            holdRunners: false,
            defenseBoost: 0,
            flyOutCalled: false,
            runsScoredThisPlay: 0,
            outsThisPlay: 0,
            finalJudged: false,
            // Smooth Pawapuro Broadcast Camera State (world-space focus + dynamic zoom!)
            camX: 0,
            camY: 22,
            camZoom: 1.48,
            // Visual Feedback Lists (stamps right over bases + running dust!)
            stamps: [],
            dust: []
        };

        setCallout(hitTypeBanner, '', willBeHR ? '#fde047' : '#e0f2fe', 0.95);
        game.viewMode = 'field';
        refreshActionControls();
    }

    function chooseThrowTargetBase(fp, thrower) {
        // Priority: 1) Force/lead runner actively running between bases who can be thrown out!
        //           2) Batter running to 1st base!
        const moving = fp.runners.filter((rn) => !rn.out && !rn.scored && rn.curBase < rn.targetBase);
        if (!moving.length) return null;

        // Score each runner's target base: prefer lead runner if throw can reasonably arrive near or before runner!
        const throwSpd = fp.defenseBoost > 0 ? 44 : 35;
        let bestChoice = null;
        let bestScore = -999;

        moving.forEach((rn) => {
            const tb = rn.nextBase; // 1, 2, 3, or 4(Home)
            const tbPt = BASE_COORDS[tb % 4];
            const ballTime = Math.hypot(tbPt.x - thrower.x, tbPt.y - thrower.y) / throwSpd;
            const runDist = Math.hypot(tbPt.x - rn.x, tbPt.y - rn.y);
            const runTime = runDist / Math.max(1, rn.spd);
            const margin = runTime - ballTime; // >0 means ball beats runner!
            // Prefer bases with higher value (Home > 3B > 2B > 1B) when competitive, OR batter at 1B as safe default
            let sc = margin * 20 + tb * 4;
            if (margin < -0.55 && tb > 1) sc -= 30; // Don't throw hopelessly late to Home if 1B is closer
            if (sc > bestScore) { bestScore = sc; bestChoice = tb; }
        });

        return bestChoice || moving[0].nextBase;
    }

    function launchFielderThrow(fp, thrower, targetBase) {
        const tbPt = BASE_COORDS[targetBase % 4];
        const distT = Math.hypot(tbPt.x - thrower.x, tbPt.y - thrower.y);
        const throwSpd = fp.defenseBoost > 0 ? 45 : 35;
        const dur = Math.max(0.24, Math.min(1.15, distT / throwSpd));
        fp.throws = {
            fromX: thrower.x, fromY: thrower.y,
            toX: tbPt.x, toY: tbPt.y,
            toBase: targetBase,
            throwerPos: thrower.jp,
            t: 0, dur
        };
        fp.throwCount++;
        thrower.hasBall = false;
        fp.ball.caughtBy = null;
        fp.ball.trail = [{ x: thrower.x, y: thrower.y, z: 1.5 }];
        if (window.MBB_AUDIO) window.MBB_AUDIO.playThrow();
        setCallout(`⚾ ${BASE_JP[targetBase]}へ送球!!`, `${getPlayerObj(thrower.charId).name} レーザー送球!`, '#38bdf8', 0.72);
    }

    function stepFieldPlay(dt) {
        const fp = game.fieldPlay;
        if (!fp) return;
        fp.timer += dt;
        if (fp.defenseBoost > 0) fp.defenseBoost = Math.max(0, fp.defenseBoost - dt);

        // Update stamps & dust
        for (let i = fp.stamps.length - 1; i >= 0; i--) {
            fp.stamps[i].life -= dt;
            if (fp.stamps[i].life <= 0) fp.stamps.splice(i, 1);
        }
        for (let i = fp.dust.length - 1; i >= 0; i--) {
            const d = fp.dust[i];
            d.life -= dt;
            d.x += d.vx * dt; d.y += d.vy * dt;
            d.vx *= 0.90; d.vy *= 0.90;
            if (d.life <= 0) fp.dust.splice(i, 1);
        }

        const b = fp.ball;
        const G = 13.6;

        // Smooth Broadcast Camera Tracking (Follows ball -> pans onto contested base during throw!)
        let targetCamX = b.x * 0.78;
        let targetCamY = Math.max(20, Math.min(92, b.y * 0.80 + 12));
        let targetZoom = 1.52;
        if (fp.isHomeRun) {
            targetCamX = b.x * 0.72;
            targetCamY = Math.max(45, Math.min(106, b.y * 0.82));
            targetZoom = 1.24;
        } else if (fp.throws) {
            const tb = BASE_COORDS[fp.throws.toBase % 4];
            targetCamX = (b.x * 0.45 + tb.x * 0.55);
            targetCamY = Math.max(14, (b.y * 0.45 + tb.y * 0.55) + 4);
            targetZoom = 1.78;
        } else if (fp.resolved) {
            targetZoom = 1.65;
        } else if (Math.hypot(b.x, b.y) > 65) {
            targetZoom = 1.32;
        }
        const camLerp = Math.min(1, dt * 5.2);
        fp.camX += (targetCamX - fp.camX) * camLerp;
        fp.camY += (targetCamY - fp.camY) * camLerp;
        fp.camZoom += (targetZoom - fp.camZoom) * camLerp;

        if (fp.resolved) {
            // Keep runners finishing their step onto bases smoothly during result pause
            fp.runners.forEach((rn) => {
                if (rn.out || rn.scored || rn.curBase >= rn.targetBase) return;
                const dest = BASE_COORDS[rn.nextBase % 4];
                const dx = dest.x - rn.x, dy = dest.y - rn.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = rn.spd * dt;
                if (d <= step) { rn.x = dest.x; rn.y = dest.y; rn.curBase = rn.nextBase; }
                else { rn.x += (dx / d) * step; rn.y += (dy / d) * step; }
            });
            fp.resolveDelay -= dt;
            if (fp.resolveDelay <= 0) finishFieldPlay();
            return;
        }

        // 1. Update Gather-Before-Throw Windup (so you clearly see fielder catch -> throw!)
        if (fp.gatherTimer > 0 && fp.gatherFielder) {
            fp.gatherTimer -= dt;
            b.x = fp.gatherFielder.x;
            b.y = fp.gatherFielder.y;
            b.z = 1.4;
            if (fp.gatherTimer <= 0) {
                const tf = fp.gatherFielder;
                fp.gatherFielder = null;
                const tBase = chooseThrowTargetBase(fp, tf);
                if (tBase !== null) {
                    launchFielderThrow(fp, tf, tBase);
                } else {
                    // All runners already safely on bases -> declare SAFE / HIT cleanly!
                    finalizeSafeHitPlay(fp);
                }
            }
        }
        // 2. Update Throw-in-Flight (Laser throw to 1B/2B/3B/Home!)
        else if (fp.throws) {
            const th = fp.throws;
            th.t += dt;
            const u = Math.min(1, th.t / th.dur);
            b.x = th.fromX + (th.toX - th.fromX) * u;
            b.y = th.fromY + (th.toY - th.fromY) * u;
            b.z = 1.4 + Math.sin(u * Math.PI) * 3.4;
            if (fp.timer % 0.025 < dt) {
                b.trail.push({ x: b.x, y: b.y, z: b.z });
                if (b.trail.length > 22) b.trail.shift();
            }

            if (u >= 1) {
                const targetBase = th.toBase;
                const tbPt = BASE_COORDS[targetBase % 4];
                fp.throws = null;
                addFieldDust(fp, tbPt.x, tbPt.y, '#fef08a', 7);

                // Evaluate OUT vs SAFE cleanly at `targetBase`!
                let gotOut = false;
                let beatThrowSafe = false;
                fp.runners.forEach((rn) => {
                    if (rn.out || rn.scored) return;
                    if (rn.nextBase === targetBase && rn.curBase < targetBase) {
                        const remD = Math.hypot(tbPt.x - rn.x, tbPt.y - rn.y);
                        if (remD <= 1.2) {
                            // Bang-bang close play: runner just touched the bag! SAFE!
                            rn.x = tbPt.x; rn.y = tbPt.y;
                            rn.curBase = targetBase;
                            if (targetBase >= 4) { rn.scored = true; fp.runsScoredThisPlay++; }
                            rn.safeStampedBase = targetBase;
                            beatThrowSafe = true;
                        } else {
                            // Throw beat the runner -> OUT!!
                            rn.out = true;
                            fp.outsThisPlay++;
                            gotOut = true;
                        }
                    } else if (rn.curBase === targetBase && rn.safeStampedBase < targetBase) {
                        rn.safeStampedBase = targetBase;
                        beatThrowSafe = true;
                    }
                });

                if (gotOut) {
                    if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('out');
                    addBaseStamp(fp, tbPt.x, tbPt.y + 4, '✖ OUT!!', '#ef4444', `${BASE_JP[targetBase]}アウト!`);
                    // Check Double Play opportunity (got out at 2B & batter still running to 1B & < 3 total outs)!
                    const batterStillTo1B = fp.runners.find((rn) => !rn.out && !rn.scored && rn.isBatter && rn.curBase === 0);
                    if (targetBase === 2 && batterStillTo1B && (game.outs + fp.outsThisPlay) < 3 && fp.throwCount < 2) {
                        const cov2B = fp.fielders.find((fl) => fl.coverBase === 2) || fp.fielders[3];
                        if (cov2B) {
                            cov2B.x = tbPt.x; cov2B.y = tbPt.y; cov2B.hasBall = true;
                            fp.gatherFielder = cov2B;
                            fp.gatherTimer = 0.16;
                            setCallout('⚡ 2塁アウト!! 1塁転送!!', 'ゲッツー(併殺)狙い!!', '#fde047', 0.9);
                            return;
                        }
                    }
                    const isDP = fp.outsThisPlay >= 2;
                    setCallout(isDP ? '⚡ DOUBLE PLAY!! 併殺!!' : `✖ OUT!! (${BASE_JP[targetBase]})`, isDP ? '見事なゲッツー!!' : `${BASE_JP[targetBase]}でアウト!`, '#ef4444', 1.45);
                    fp.resolved = true;
                    fp.resolveDelay = 1.40;
                } else {
                    if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
                    addBaseStamp(fp, tbPt.x, tbPt.y + 4, '✅ SAFE!!', '#4ade80', `${BASE_JP[targetBase]}セーフ!`);
                    finalizeSafeHitPlay(fp, beatThrowSafe ? BASE_JP[targetBase] : null);
                }
            }
        }
        // 3. Free-Flying / Rolling Baseball
        else if (!b.caughtBy) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.z += b.vz * dt;
            b.vz -= G * dt;

            if (fp.timer % 0.025 < dt) {
                b.trail.push({ x: b.x, y: b.y, z: Math.max(0, b.z) });
                if (b.trail.length > 32) b.trail.shift();
            }

            // Ground bounce
            if (b.z <= 0) {
                b.z = 0;
                if (!b.bounced) {
                    b.bounced = true;
                    b.bounceCount = 1;
                    b.vz = Math.abs(b.vz) * 0.44;
                    b.vx *= 0.78; b.vy *= 0.78;
                    if (b.vz < 1.8) b.vz = 0;
                    addFieldDust(fp, b.x, b.y, '#fef3c7', 6);
                    // If it was a high fly that dropped safely on the turf, runners sprint now!
                    if (fp.isHighFly && game.mode === 'match') {
                        fp.runners.forEach((rn) => {
                            if (!rn.out && !rn.scored && rn.targetBase < 4) {
                                rn.targetBase = Math.min(4, rn.startBase + (Math.hypot(b.x, b.y) > 76 ? 2 : 1));
                            }
                        });
                        setCallout('⚾ ヒット!! 落ちた!!', 'ランナー一斉スタート!!', '#4ade80', 0.9);
                    }
                } else {
                    b.vz = 0;
                    b.vx *= Math.pow(0.52, dt);
                    b.vy *= Math.pow(0.52, dt);
                }
            }

            // Outfield Fence Check: HOME RUN vs Fence Bounce!
            const distFromHome = Math.hypot(b.x, b.y);
            const fenceR = getFenceDistAt(b.x, b.y);
            if (!b.bounced && distFromHome >= fenceR && b.z >= 1.8) {
                fp.isHomeRun = true;
                fp.hrDist = Math.min(178, Math.max(105, Math.round(Math.max(distFromHome + b.z * 1.2, fp.hrDist))));
                fp.resolved = true;
                fp.resolveDelay = 2.2;
                if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('hr');
                addBaseStamp(fp, b.x, b.y, `🔥 ${fp.hrDist}m HR!!`, '#fde047', 'スタンド直撃!!');
                if (game.mode === 'derby') {
                    game.derbyHR++;
                    game.pHR++;
                    game.derbyStreak++;
                    game.derbyMaxStreak = Math.max(game.derbyMaxStreak, game.derbyStreak);
                    game.derbyTotalDist += fp.hrDist;
                    game.maxHRDist = Math.max(game.maxHRDist, fp.hrDist);
                    setCallout(`🔥 HOME RUN!! ${fp.hrDist}m!!`, `${game.derbyHR}本目 (${game.derbyStreak}連続!!)`, '#fde047', 2.1);
                } else {
                    if (!game.isPlayerPitching) {
                        game.pHR++;
                        game.pHits++;
                        game.maxHRDist = Math.max(game.maxHRDist, fp.hrDist);
                    } else {
                        game.cHits++;
                    }
                    const rbi = 1 + (game.bases[0] ? 1 : 0) + (game.bases[1] ? 1 : 0) + (game.bases[2] ? 1 : 0);
                    fp.runsScoredThisPlay = rbi;
                    const hrLbl = rbi === 4 ? '👑 満塁ホームラン!!' : (rbi === 3 ? '🔥 3ランホームラン!!' : (rbi === 2 ? '🔥 2ランホームラン!!' : '🔥 ソロホームラン!!'));
                    setCallout(`${hrLbl} ${fp.hrDist}m!!`, `${game.activeBatter.name} 特大アーチ!!`, '#fde047', 2.2);
                }
                return;
            } else if (distFromHome >= fenceR - 1 && b.bounced) {
                // Bounce off outfield wall cleanly!
                const nx = b.x / Math.max(1, distFromHome), ny = b.y / Math.max(1, distFromHome);
                b.x = nx * (fenceR - 2); b.y = ny * (fenceR - 2);
                b.vx = -b.vx * 0.45; b.vy = -b.vy * 0.45;
                addFieldDust(fp, b.x, b.y, '#fde047', 6);
            }

            // Derby mode non-HR lands on turf -> show exact distance & finish
            if (game.mode === 'derby' && b.bounced && fp.timer > 1.45) {
                game.derbyStreak = 0;
                const d = Math.round(distFromHome);
                addBaseStamp(fp, b.x, b.y, `${d}m`, '#38bdf8', 'フェンス届かず');
                setCallout(`ヒット性 (${d}m)`, 'フェンスまであと一歩…', '#38bdf8', 1.2);
                fp.resolved = true;
                fp.resolveDelay = 1.1;
                return;
            }

            // Smart 9-Fielder AI: Primary Chaser runs to Predicted Intercept / Landing Spot!
            const aimX = !b.bounced ? fp.landX : (b.x + b.vx * 0.28);
            const aimY = !b.bounced ? fp.landY : (b.y + b.vy * 0.28);

            let chaser = null, bestD = 9999;
            fp.fielders.forEach((fl) => {
                fl.isChasing = false;
                fl.coverBase = null;
                if (fl.pos === 'C' && Math.hypot(aimX, aimY) > 16) return;
                const d = Math.hypot(aimX - fl.x, aimY - fl.y);
                if (d < bestD) { bestD = d; chaser = fl; }
            });

            if (chaser) {
                chaser.isChasing = true;
                fp.chaserIdx = chaser.idx;
                const targetX = !b.bounced ? fp.landX : (Math.hypot(b.x - chaser.x, b.y - chaser.y) < 10 ? b.x : aimX);
                const targetY = !b.bounced ? fp.landY : (Math.hypot(b.x - chaser.x, b.y - chaser.y) < 10 ? b.y : aimY);
                const dx = targetX - chaser.x, dy = targetY - chaser.y;
                const dTarget = Math.hypot(dx, dy) || 1;
                const boostM = fp.defenseBoost > 0 ? 1.42 : 1.0;
                const reactFactor = fp.timer < 0.28 ? 0.15 : 1.0;
                const step = chaser.spd * boostM * reactFactor * dt;
                if (dTarget > 0.4) {
                    chaser.x += (dx / dTarget) * Math.min(dTarget, step);
                    chaser.y += (dy / dTarget) * Math.min(dTarget, step);
                    chaser.facing = dx >= 0 ? 1 : -1;
                    if (Math.random() < 0.35) addFieldDust(fp, chaser.x, chaser.y, 'rgba(255,255,255,0.55)', 1);
                }

                // Check Catch / Fielding Grab (realistic mid-air reach + hot infield liner pass-through!)
                const dBall = Math.hypot(b.x - chaser.x, b.y - chaser.y);
                const airR = (fp.defenseBoost > 0 ? 2.7 : 1.95);
                const gndR = (fp.defenseBoost > 0 ? 4.1 : 3.1);
                const ballHorizSpd = Math.hypot(b.vx, b.vy);
                const isHotInfield = (!b.bounced && ['P', '1B', '2B', '3B', 'SS'].includes(chaser.pos) && fp.timer < 0.50 && ballHorizSpd > 24);
                const catchR = isHotInfield ? 0.90 : (b.bounced ? gndR : airR);
                const maxZ = b.bounced ? 2.7 : 2.15;
                if (dBall <= catchR && b.z <= maxZ) {
                    b.caughtBy = chaser;
                    chaser.hasBall = true;
                    b.vx = 0; b.vy = 0; b.vz = 0; b.z = 1.4;
                    addFieldDust(fp, chaser.x, chaser.y, '#38bdf8', 7);

                    if (!b.bounced) {
                        // FLY OUT (+ Authentic Sacrifice Fly Tag-Up when runner on 3B, <2 outs, deep fly >= 64m!)
                        fp.flyOutCalled = true;
                        fp.outsThisPlay = 1;
                        const catchDist = Math.hypot(b.x, b.y);
                        if (game.mode === 'match' && game.bases[2] && game.outs < 2 && catchDist >= 64) {
                            fp.sacFlyScored = true;
                            fp.runsScoredThisPlay = 1;
                            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
                            addBaseStamp(fp, chaser.x, chaser.y + 5, '✖ OUT', '#ef4444', `${chaser.jp}フライ捕球`);
                            addBaseStamp(fp, 0, 3, '🎉 犠飛 +1点!!', '#fde047', `${getPlayerObj(game.bases[2]).name} タッチアップ!!`);
                            setCallout(`🎉 犠牲フライ!! +1点!!`, `${getPlayerObj(game.bases[2]).name} タッチアップ生還!!`, '#fde047', 1.65);
                        } else {
                            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('out');
                            addBaseStamp(fp, chaser.x, chaser.y + 5, '✖ OUT!!', '#ef4444', `${chaser.jp}フライ捕球!`);
                            setCallout(`✖ OUT!! ${fp.dirLbl}フライ!`, `${getPlayerObj(chaser.charId).name} ナイスキャッチ!!`, '#ef4444', 1.45);
                        }
                        fp.resolved = true;
                        fp.resolveDelay = 1.45;
                        return;
                    } else {
                        // Grounder / Hit Fielded -> Brief 0.20s Gather & Throw!
                        fp.gatherFielder = chaser;
                        fp.gatherTimer = 0.20;
                        addBaseStamp(fp, chaser.x, chaser.y + 4, '捕球!', '#38bdf8', `${getPlayerObj(chaser.charId).name}`);
                    }
                }
            }

            // Assign Base Coverage so you see real characters waiting at 1B / 2B / 3B / Home!
            const assignCover = (posOrder, baseNum) => {
                const f = fp.fielders.find((fl) => !fl.isChasing && fl.coverBase === null && posOrder.includes(fl.pos));
                if (!f) return;
                f.coverBase = baseNum;
                const pt = BASE_COORDS[baseNum % 4];
                const dx = pt.x - f.x, dy = pt.y - f.y;
                const d = Math.hypot(dx, dy);
                if (d > 0.6) {
                    const step = f.spd * 0.92 * dt;
                    f.x += (dx / d) * Math.min(d, step);
                    f.y += (dy / d) * Math.min(d, step);
                    f.facing = dx >= 0 ? 1 : -1;
                }
            };
            assignCover(['1B', '2B', 'P'], 1);
            assignCover(['SS', '2B'], 2);
            assignCover(['3B', 'SS'], 3);
            assignCover(['C', 'P'], 4);
        }

        // 4. Advance Baserunners along diamond (strict lead-to-trail spacing, Triples & real Extra-Base command!)
        if (game.mode === 'match' && !fp.flyOutCalled) {
            const ballDist = Math.hypot(b.x, b.y);
            const deep2 = b.bounced && ballDist > 66 && !b.caughtBy && !fp.throws;
            const deep3 = b.bounced && ballDist > 84 && !b.caughtBy && !fp.throws;
            fp.runners.forEach((rn, ri) => {
                if (rn.out || rn.scored) return;
                if (!fp.holdRunners) {
                    if (deep3 && rn.targetBase < 4) {
                        rn.targetBase = Math.min(4, rn.startBase + ((rn.baseSpd || 75) >= 78 ? 3 : 2));
                    } else if (deep2 && rn.targetBase < 4) {
                        rn.targetBase = Math.min(4, rn.startBase + 2);
                    }
                }
                if (fp.extraAdvance && rn.targetBase < 4) {
                    // Actually advance targetBase + 1 (not curBase + 1)!
                    rn.targetBase = Math.min(4, rn.targetBase + 1);
                }
                // Strict baseball rule: trailing runner can never pass or occupy lead runner's base!
                if (ri > 0) {
                    let lead = null;
                    for (let k = ri - 1; k >= 0; k--) {
                        if (!fp.runners[k].out && !fp.runners[k].scored) { lead = fp.runners[k]; break; }
                    }
                    if (lead && lead.targetBase < 4) {
                        rn.targetBase = Math.min(rn.targetBase, Math.max(rn.curBase, lead.targetBase - 1));
                    }
                }
                if (rn.curBase < rn.targetBase) {
                    const nb = rn.curBase + 1;
                    rn.nextBase = nb;
                    const dest = BASE_COORDS[nb % 4];
                    const dx = dest.x - rn.x, dy = dest.y - rn.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const step = rn.spd * dt;
                    rn.facing = dx >= 0 ? 1 : -1;
                    if (Math.random() < 0.25) addFieldDust(fp, rn.x, rn.y, 'rgba(253, 224, 71, 0.55)', 1);
                    if (d <= step) {
                        rn.x = dest.x; rn.y = dest.y;
                        rn.curBase = nb;
                        addFieldDust(fp, dest.x, dest.y, '#fef08a', 5);
                        if (nb >= 4) {
                            rn.scored = true;
                            fp.runsScoredThisPlay++;
                            addBaseStamp(fp, 0, 3, '🎉 +1点!!', '#fde047', `${rn.name} ホームイン!!`);
                            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
                        } else if (rn.curBase >= rn.targetBase && rn.safeStampedBase < nb) {
                            rn.safeStampedBase = nb;
                            addBaseStamp(fp, dest.x, dest.y + 4, '✅ SAFE!!', '#4ade80', `${BASE_JP[nb]}到達!`);
                            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
                        }
                    } else {
                        rn.x += (dx / d) * step;
                        rn.y += (dy / d) * step;
                    }
                }
            });
            fp.extraAdvance = false;
        }

        // Safety timeout so field play never hangs
        if (fp.timer > 7.2 && !fp.resolved) {
            finalizeSafeHitPlay(fp);
        }
    }

    function finalizeSafeHitPlay(fp, safeBaseName) {
        if (!fp || fp.resolved) return;
        const batterRn = fp.runners.find((rn) => rn.isBatter && !rn.out);
        const reached = batterRn ? (batterRn.scored ? 4 : Math.max(1, batterRn.curBase)) : 0;
        const hitNames = ['', '✅ SAFE!! シングルヒット!', '🔥 SAFE!! 二塁打!!', '⚡ SAFE!! 三塁打!!', '👑 ランニングホームラン!!'];
        const mainTxt = reached > 0
            ? (hitNames[reached] || '✅ SAFE!! ヒット!')
            : (safeBaseName ? `✅ ${safeBaseName} SAFE!!` : '✅ SAFE!!');
        const subTxt = fp.runsScoredThisPlay > 0 ? `🎉 +${fp.runsScoredThisPlay}点 タイムリー!!` : '';
        setCallout(mainTxt, subTxt, '#4ade80', 1.45);
        fp.resolved = true;
        fp.resolveDelay = 1.35;
    }

    function finishFieldPlay() {
        const fp = game.fieldPlay;
        game.fieldPlay = null;
        game.viewMode = 'pitch';

        if (game.mode === 'derby') {
            if (game.derbyPitchNo >= game.derbyTotal) {
                finishDerby();
                return;
            }
            game.pitchPhase = 'ready';
            game.phaseTimer = 0.9;
            refreshActionControls();
            updateScoreboardHud();
            return;
        }

        if (!fp) { nextBatter(); return; }

        if (fp.isHomeRun) {
            game.bases = [null, null, null];
            addRuns(fp.runsScoredThisPlay);
            if (!game.finished) nextBatter();
            refreshActionControls();
            return;
        }

        if (fp.flyOutCalled) {
            if (fp.sacFlyScored) {
                game.bases[2] = null;
                addRuns(1);
                if (game.finished) return;
            }
            recordOutAndNextBatter();
            syncChanceBgm();
            refreshActionControls();
            return;
        }

        // Real baseball 3rd-out force rule: if 3rd out ended the inning on a force/1B out, no runs score!
        const thirdOutOnPlay = (game.outs + fp.outsThisPlay >= 3);
        let validRuns = thirdOutOnPlay ? 0 : fp.runsScoredThisPlay;

        // Zero-collision base reconstruction (force-advances lead runner if batter & runner landed on same bag!)
        const newBases = [null, null, null];
        let batterSafeBase = 0;
        const assigned = {};
        const survivors = fp.runners.filter((rn) => !rn.out && !rn.scored);
        for (let i = survivors.length - 1; i >= 0; i--) {
            const rn = survivors[i];
            let bIdx = Math.max(1, Math.min(3, rn.curBase));
            while (assigned[bIdx] && bIdx < 4) bIdx++;
            if (bIdx >= 4) {
                if (!thirdOutOnPlay) validRuns++;
            } else {
                assigned[bIdx] = rn.charId;
                if (rn.isBatter) batterSafeBase = bIdx;
            }
        }
        [1, 2, 3].forEach((bIdx) => { newBases[bIdx - 1] = assigned[bIdx] || null; });
        game.bases = newBases;

        if (batterSafeBase > 0 && !thirdOutOnPlay) {
            if (!game.isPlayerPitching) game.pHits++;
            else game.cHits++;
        }

        if (validRuns > 0) {
            addRuns(validRuns);
            if (game.finished) return;
        }

        if (fp.outsThisPlay > 0) {
            game.outs += fp.outsThisPlay;
            if (game.outs >= 3) {
                endHalfInning();
                return;
            }
        }
        nextBatter();
        syncChanceBgm();
        refreshActionControls();
    }

    // =========================================================================
    // 6. Main Loop Step (60FPS)
    // =========================================================================
    function stepGame(dt) {
        if (!game || game.finished) return;
        game.visualTime += dt;
        if (game.calloutTimer > 0) game.calloutTimer = Math.max(0, game.calloutTimer - dt);
        if (game.speedGunTimer > 0) game.speedGunTimer = Math.max(0, game.speedGunTimer - dt);

        if (game.swingAnim && game.swingAnim.active) {
            game.swingAnim.progress += dt * 4.2;
            if (game.swingAnim.progress >= 1.0) game.swingAnim.active = false;
        }

        if (game.viewMode === 'ceremony' && game.ceremony) {
            const cer = game.ceremony;
            cer.timer += dt;
            if (!cer.bowSfxDone && cer.timer >= 1.0) {
                cer.bowSfxDone = true;
                if (window.MBB_AUDIO) window.MBB_AUDIO.playCall(cer.kind === 'post' ? 'safe' : 'strike');
            }
            if (cer.timer >= cer.dur) {
                finishCeremony();
            }
            return;
        }

        if (game.viewMode === 'field') {
            stepFieldPlay(dt);
            return;
        }

        // Keyboard cursor move
        if (!game.isPlayerPitching) {
            const kSpd = 2.6 * dt;
            if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA'))  game.batCurX = Math.max(-1.45, game.batCurX - kSpd);
            if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) game.batCurX = Math.min(1.45, game.batCurX + kSpd);
            if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW'))    game.batCurY = Math.max(-1.38, game.batCurY - kSpd);
            if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS'))  game.batCurY = Math.min(1.38, game.batCurY + kSpd);
        } else if (game.pitchPhase === 'aim') {
            const kSpd = 2.2 * dt;
            if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA'))  game.pitchAimX = Math.max(-1.35, game.pitchAimX - kSpd);
            if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) game.pitchAimX = Math.min(1.35, game.pitchAimX + kSpd);
            if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW'))    game.pitchAimY = Math.max(-1.25, game.pitchAimY - kSpd);
            if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS'))  game.pitchAimY = Math.min(1.25, game.pitchAimY + kSpd);
        }

        // Pitching State Machine
        if (game.pitchPhase === 'result_pause') {
            game.phaseTimer -= dt;
            if (game.phaseTimer <= 0) {
                const act = game.pendingAction;
                game.pendingAction = null;
                if (act === 'end_half') endHalfInning();
                else if (act === 'finish_derby') finishDerby();
                else if (act === 'next_batter') { syncMatchupActors(); refreshActionControls(); updateScoreboardHud(); }
                else {
                    game.pitchPhase = game.isPlayerPitching ? 'aim' : 'ready';
                    game.phaseTimer = game.isPlayerPitching ? 0 : 0.85;
                    game.pitchAnim = { phase: 'idle', progress: 0 };
                    refreshActionControls();
                }
            }
            return;
        }

        if (game.pitchPhase === 'ready' && !game.isPlayerPitching) {
            game.phaseTimer -= dt;
            if (game.phaseTimer <= 0) {
                if (game.mode === 'derby') {
                    game.derbyPitchNo++;
                    updateScoreboardHud();
                }
                game.pitchPhase = 'windup';
                game.phaseTimer = 0.42;
                game.pitchAnim = { phase: 'windup', progress: 0 };
            }
            return;
        }

        if (game.pitchPhase === 'meter' && game.isPlayerPitching) {
            const sweepSpd = 1.85;
            game.meterPos += game.meterDir * sweepSpd * dt;
            if (game.meterPos >= 1.0) { game.meterPos = 1.0; game.meterDir = -1; }
            if (game.meterPos <= 0.0) { game.meterPos = 0.0; game.meterDir = 1; }
            return;
        }

        if (game.pitchPhase === 'windup') {
            game.phaseTimer -= dt;
            game.pitchAnim.progress = Math.min(1, 1 - game.phaseTimer / 0.42);
            if (game.phaseTimer <= 0) {
                if (game.isPlayerPitching) {
                    launchPitch(game.selectedPitchId, game.pitchAimX, game.pitchAimY, game.pendingPitchAcc || 'ok');
                } else {
                    const cp = pickCpuPitch();
                    launchPitch(cp.pitchId, cp.aimX, cp.aimY, 'ok');
                }
            }
            return;
        }

        if (game.pitchPhase === 'flight' && game.livePitch && game.livePitch.active) {
            const bp = game.livePitch;
            bp.progress += dt / bp.flightSec;
            game.pitchAnim.progress = Math.min(1, bp.progress);
            const u = Math.min(1.12, bp.progress);
            const pType = window.MBB_DATA.PITCH_TYPES[bp.pitchId] || window.MBB_DATA.PITCH_TYPES.straight;

            // Smooth late break curve (real baseball pitches break sharply in the last 40%!)
            const breakCurve = Math.pow(Math.min(1, u), 2.15);
            let wobX = 0;
            if (pType.magicFx === 'spore') wobX = Math.sin(u * Math.PI * 4) * 0.24;
            bp.curX = bp.startX + (bp.endX - bp.startX) * breakCurve + wobX;
            bp.curY = bp.startY + (bp.endY - bp.startY) * breakCurve;

            // Lock-on Assist during player batting (`semi` = gentle magnetic pull, `auto` = tight lock, `manual` = 0!)
            if (!game.isPlayerPitching && !bp.swung && u >= 0.12 && u <= 1.02) {
                const lk = window.MBB_DATA.LOCKON_MODES.find((m) => m.id === saveData.lockonMode) || window.MBB_DATA.LOCKON_MODES[0];
                if (lk.assist > 0) {
                    const rate = lk.id === 'auto' ? 14.0 : 4.2;
                    const pull = Math.min(1, rate * dt) * lk.assist;
                    game.batCurX += (bp.endX - game.batCurX) * pull;
                    game.batCurY += (bp.endY - game.batCurY) * pull;
                }
            }

            // CPU batter swing timing when player is pitching
            if (game.isPlayerPitching && !bp.swung && bp.cpuWillSwing && u >= bp.cpuSwingAt) {
                executeCpuSwing();
                return;
            }

            // Pitch crosses catcher mitt untouched
            if (u >= 1.10 && !bp.swung) {
                resolveTakenPitch();
            }
        }
    }

    // =========================================================================
    // 7. Match & Derby Finish, Save Progress, Award BP & 14 Titles!
    // =========================================================================
    function startPostGameCeremony(won) {
        if (!game || game.finished || game.postCeremonyStarted) return;
        game.postCeremonyStarted = true;
        game.fieldPlay = null;
        game.livePitch = null;
        game.viewMode = 'ceremony';
        game.ceremony = { kind: 'post', timer: 0, dur: 3.55, won: !!won, bowSfxDone: false };
        if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
        refreshActionControls();
        updateScoreboardHud();
    }

    function finishCeremony() {
        if (!game || !game.ceremony) return;
        const cer = game.ceremony;
        game.ceremony = null;
        if (cer.kind === 'pre') {
            game.viewMode = 'pitch';
            setCallout('⚾ PLAY BALL!!', `${game.allyTeam.name} vs ${game.rivalTeam.name}`, '#fde047', 1.3);
            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
            refreshActionControls();
            updateScoreboardHud();
        } else {
            finishGame(!!cer.won);
        }
    }

    function finishGame(won) {
        if (!game || game.finished) return;
        game.finished = true;
        appState = 'result';
        if (window.MBB_AUDIO) {
            window.MBB_AUDIO.stopBgm();
            window.MBB_AUDIO.playFanfare(won);
        }

        const rt = game.rival;
        const inningMult = game.maxInnings === 9 ? 1.65 : (game.maxInnings === 5 ? 1.28 : 1.0);
        const baseWinBP = won ? Math.round(rt.winBP * inningMult) : Math.round(rt.winBP * 0.25);
        const perfBP = game.pHits * 18 + game.pHR * 45 + game.pSO * 14 + (won && game.cScore === 0 ? 120 : 0);
        const earnedBP = Math.round((baseWinBP + perfBP) * game.teamMods.bpMult);

        if (earnedBP > 0) addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;
        saveData.totalHR = (saveData.totalHR || 0) + game.pHR;
        if (game.maxHRDist > (saveData.maxHRDist || 0)) saveData.maxHRDist = game.maxHRDist;
        if (won) {
            saveData.totalWins = (saveData.totalWins || 0) + 1;
            if (game.rivalIdx >= 0 && game.rivalIdx < 3) saveData.beatenTeams[game.rivalIdx] = true;
        }
        persistSave();

        const newTitles = [];
        if (won) {
            unlockTitleIfNew('first_win', newTitles);
            if (game.rivalIdx === 1) unlockTitleIfNew('beat_r2', newTitles);
            if (game.rivalIdx === 2) unlockTitleIfNew('koshien_champ', newTitles);
            if (saveData.beatenTeams.every(Boolean)) unlockTitleIfNew('all3_win', newTitles);
            if (game.cScore === 0) unlockTitleIfNew('shutout_win', newTitles);
            if (game.sayonaraWin) unlockTitleIfNew('sayonara', newTitles);
            if (game.maxInnings >= 9) unlockTitleIfNew('nine_inning', newTitles);
        }
        if (game.pHR >= 1) unlockTitleIfNew('first_hr', newTitles);
        if (game.maxHRDist >= 145) unlockTitleIfNew('hr_145m', newTitles);
        if (saveData.totalHR >= 15) unlockTitleIfNew('hr_total_15', newTitles);
        if (game.pSO >= 5) unlockTitleIfNew('strikeout_5', newTitles);

        showResultModal(
            `${rt.icon} ROUND ${rt.num}：vs ${rt.name}（${game.maxInnings}回制）`,
            won ? `👑 勝利!! 路地裏 ${game.pScore} - ${game.cScore} ${rt.short}` : `💦 惜敗… 路地裏 ${game.pScore} - ${game.cScore} ${rt.short}`,
            won, earnedBP, newTitles,
            [
                ['スコア', `${game.pScore} - ${game.cScore}`],
                ['安打数', `${game.pHits} 安打`],
                ['本塁打', `${game.pHR} 本`],
                ['奪三振', `${game.pSO} K`],
                ['最長HR', game.maxHRDist > 0 ? `${game.maxHRDist}m` : '-'],
                ['おつり倍率', `×${game.teamMods.bpMult.toFixed(2)}`]
            ]
        );
    }

    function finishDerby() {
        if (!game || game.finished) return;
        game.finished = true;
        appState = 'result';
        if (window.MBB_AUDIO) {
            window.MBB_AUDIO.stopBgm();
            window.MBB_AUDIO.playFanfare(game.derbyHR >= 3);
        }

        const earnedBP = Math.round((40 + game.derbyHR * 55 + game.derbyMaxStreak * 20) * game.teamMods.bpMult);
        if (earnedBP > 0) addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;
        saveData.totalHR = (saveData.totalHR || 0) + game.derbyHR;
        if (game.derbyHR > (saveData.derbyBestHR || 0)) saveData.derbyBestHR = game.derbyHR;
        if (game.maxHRDist > (saveData.maxHRDist || 0)) saveData.maxHRDist = game.maxHRDist;
        persistSave();

        const newTitles = [];
        if (game.derbyHR >= 1) unlockTitleIfNew('first_hr', newTitles);
        if (game.maxHRDist >= 145) unlockTitleIfNew('hr_145m', newTitles);
        if (saveData.totalHR >= 15) unlockTitleIfNew('hr_total_15', newTitles);
        if (game.derbyHR >= 5) unlockTitleIfNew('derby_5', newTitles);
        if (game.derbyHR >= 8) unlockTitleIfNew('derby_8', newTitles);

        showResultModal(
            `💥 ホームランダービー（10球 vs ${game.activePitcher.name}）`,
            `🏟️ 記録：${game.derbyHR} / 10 本塁打!!`,
            game.derbyHR >= 3, earnedBP, newTitles,
            [
                ['本塁打', `${game.derbyHR} 本`],
                ['最大連続', `${game.derbyMaxStreak} 連続`],
                ['最長飛距離', game.maxHRDist > 0 ? `${game.maxHRDist}m` : '-'],
                ['総飛距離', `${game.derbyTotalDist}m`],
                ['自己ベスト', `${saveData.derbyBestHR} 本`],
                ['BP倍率', `×${game.teamMods.bpMult.toFixed(2)}`]
            ]
        );
    }

    function showResultModal(kicker, title, isWin, earnedBP, newTitles, statPairs) {
        const titleBonus = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const totalGain = earnedBP + titleBonus;
        document.getElementById('res-kicker').textContent = kicker;
        document.getElementById('res-title').textContent = title;
        const ban = document.getElementById('res-bp-banner');
        ban.className = `res-banner ${isWin ? 'win' : 'lose'}`;
        ban.innerHTML = `💰 獲得BP：<b>+${totalGain.toLocaleString()} BP</b>（本編へ即加算！）`;

        document.getElementById('res-stats-grid').innerHTML = statPairs.map(([k, v]) =>
            `<div class="rs-box"><span>${k}</span><b>${v}</b></div>`
        ).join('');

        const tBox = document.getElementById('res-new-titles');
        if (newTitles.length > 0) {
            tBox.classList.remove('hidden');
            tBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:5px;">🏆 新規称号獲得 ＆ ボーナスBP支給!!</div>`
                + newTitles.map((t) => `<div class="new-title-row"><span>${t.icon} <b>${t.name}</b></span><span style="color:#4ade80;font-weight:900;">+${t.bonusBP.toLocaleString()} BP</span></div>`).join('');
        } else {
            tBox.classList.add('hidden');
        }
        document.getElementById('result-overlay').classList.remove('hidden');
        refreshTopHud();
    }

    // =========================================================================
    // 8. Scoreboard HUD & Dynamic Bottom Action Controls (Bat / Pitch / Field!)
    // =========================================================================
    function updateScoreboardHud() {
        if (!game) return;
        const sb = document.getElementById('hud-score-lbl');
        const inn = document.getElementById('hud-inn-lbl');
        const matchEl = document.getElementById('hud-matchup-lbl');

        if (game.mode === 'derby') {
            if (inn) inn.textContent = `💥 ${game.derbyPitchNo}/${game.derbyTotal}球`;
            if (sb) sb.textContent = `HR ${game.derbyHR}本`;
            if (matchEl) matchEl.textContent = `vs ${game.activePitcher.name}`;
        } else {
            if (inn) inn.textContent = `${game.inning}回${game.half === 'top' ? '表' : '裏'}/${game.maxInnings}回`;
            if (sb) sb.textContent = `路地裏 ${game.pScore} - ${game.cScore} ${game.rival.short}`;
            if (matchEl) matchEl.textContent = game.isPlayerPitching ? `投：${game.activePitcher.name}` : `打：${game.activeBatter.name}`;
        }
        const lkBtn = document.getElementById('btn-lockon-live');
        if (lkBtn) {
            const lk = window.MBB_DATA.LOCKON_MODES.find((m) => m.id === saveData.lockonMode) || window.MBB_DATA.LOCKON_MODES[0];
            lkBtn.textContent = lk.label;
        }
    }

    function refreshActionControls() {
        const bar = document.getElementById('action-bar');
        if (!bar || !game) return;

        if (game.viewMode === 'ceremony') {
            const isPost = game.ceremony && game.ceremony.kind === 'post';
            bar.innerHTML = `
                <button type="button" class="act-btn pitch" style="grid-column:1 / -1;" onclick="MBB_APP.skipCeremony()">
                    ⏭ ${isPost ? '結果画面へ進む' : '挨拶をスキップしてプレイボール!!'} (Space)
                </button>
            `;
            return;
        }

        if (game.viewMode === 'field') {
            if (!game.isPlayerPitching) {
                bar.innerHTML = `
                    <button type="button" class="act-btn power" onclick="MBB_APP.fieldCmd('advance')">🏃 積極進塁（次の塁を狙え!）</button>
                    <button type="button" class="act-btn sub"   onclick="MBB_APP.fieldCmd('hold')">✋ 進塁ストップ（安全帰塁）</button>
                `;
            } else {
                bar.innerHTML = `
                    <button type="button" class="act-btn pitch" style="grid-column:1 / -1;" onclick="MBB_APP.fieldCmd('dive')">⚡ 全力守備＆爆速送球!!（タップで加速）</button>
                `;
            }
            return;
        }

        if (!game.isPlayerPitching) {
            // Batting Controls
            const canSteal = (game.mode === 'match') && ((game.bases[0] && !game.bases[1]) || (game.bases[1] && !game.bases[2]));
            bar.innerHTML = `
                <button type="button" class="act-btn meet"  ontouchstart="event.preventDefault();MBB_APP.swing(false)" onclick="MBB_APP.swing(false)">⚾ ミート打<span>広範囲・ヒット狙い (Z)</span></button>
                <button type="button" class="act-btn power" ontouchstart="event.preventDefault();MBB_APP.swing(true)"  onclick="MBB_APP.swing(true)">🔥 強振!!<span>特大HR狙い (X/Space)</span></button>
                ${canSteal ? `<button type="button" class="act-btn steal ${game.stealAttempt ? 'on' : ''}" onclick="MBB_APP.toggleSteal()">🏃 盗塁<span>${game.stealAttempt ? '予約済!' : 'スタート'}</span></button>` : ''}
            `;
        } else {
            // Pitching Controls
            const plist = game.activePitcher.pitches || ['straight'];
            const pBtns = plist.map((pid) => {
                const pt = window.MBB_DATA.PITCH_TYPES[pid];
                const dis = (pt.isMagic && game.magicUsedThisBatter) ? 'disabled' : '';
                return `<button type="button" class="pitch-chip ${game.selectedPitchId === pid ? 'on' : ''} ${pt.isMagic ? 'magic' : ''}" ${dis} onclick="MBB_APP.selectPitch('${pid}')">${pt.short}</button>`;
            }).join('');
            const isMeter = (game.pitchPhase === 'meter');
            const isFlight = (game.pitchPhase === 'flight' || game.pitchPhase === 'windup');
            bar.innerHTML = `
                <div class="pitch-chip-row">${pBtns}</div>
                <button type="button" class="act-btn ${isMeter ? 'power' : 'pitch'}" ${isFlight ? 'disabled' : ''} ontouchstart="event.preventDefault();MBB_APP.pitchAction()" onclick="MBB_APP.pitchAction()">
                    ${isMeter ? '🎯 今だ!! リリース!!' : (isFlight ? '⚾ 投球中...' : '⚾ 投球開始（コースを画面で指定）')}
                </button>
            `;
        }
    }

    // =========================================================================
    // 9. True-DPR Canvas Sizing & Touch / Pointer / Keyboard Controls
    // =========================================================================
    function syncPlayCanvas() {
        const cv = document.getElementById('gameCanvas');
        const wrap = document.getElementById('stage-wrap');
        if (!cv || !wrap) return false;
        const sw = Math.floor(wrap.clientWidth);
        const sh = Math.floor(wrap.clientHeight);
        if (sw < 20 || sh < 20) return false;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const pw = Math.round(sw * dpr), ph = Math.round(sh * dpr);
        if (cv.width !== pw || cv.height !== ph || canvasCssW !== sw || canvasCssH !== sh) {
            cv.width = pw; cv.height = ph;
            canvasCssW = sw; canvasCssH = sh; canvasDpr = dpr;
        }
        return true;
    }

    function bindInputs() {
        const cv = document.getElementById('gameCanvas');
        if (cv) {
            const updateAimFromClient = (clientX, clientY, isTouch) => {
                if (!game || appState !== 'playing' || game.viewMode !== 'pitch') return;
                const rect = cv.getBoundingClientRect();
                const lx = clientX - rect.left;
                // Upward touch offset (-34px) so player's finger never covers the cursor/target!
                const ly = (clientY - rect.top) - (isTouch ? 34 : 0);
                const m = window.MBB_RENDER.getPitchViewMetrics(canvasCssW, canvasCssH);
                const z = window.MBB_RENDER.screenToZone(lx, ly, m);
                if (!game.isPlayerPitching) {
                    game.batCurX = z.nx;
                    game.batCurY = z.ny;
                } else if (game.pitchPhase === 'aim') {
                    game.pitchAimX = Math.max(-1.35, Math.min(1.35, z.nx));
                    game.pitchAimY = Math.max(-1.25, Math.min(1.25, z.ny));
                }
            };

            cv.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                if (!game || appState !== 'playing') return;
                if (game.isPlayerPitching && game.pitchPhase === 'meter') {
                    window.MBB_APP.pitchAction();
                    return;
                }
                const tc = e.changedTouches[0];
                if (tc) { dragPtrId = `t_${tc.identifier}`; updateAimFromClient(tc.clientX, tc.clientY, true); }
            }, { passive: false });
            cv.addEventListener('touchmove', (e) => {
                if (e.cancelable) e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (dragPtrId === `t_${tc.identifier}`) updateAimFromClient(tc.clientX, tc.clientY, true);
                }
            }, { passive: false });
            const endT = (e) => {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (dragPtrId === `t_${e.changedTouches[i].identifier}`) dragPtrId = null;
                }
            };
            cv.addEventListener('touchend', endT, { passive: true });
            cv.addEventListener('touchcancel', endT, { passive: true });

            cv.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch') return;
                e.preventDefault();
                if (game && game.isPlayerPitching && game.pitchPhase === 'meter') {
                    window.MBB_APP.pitchAction();
                    return;
                }
                dragPtrId = `p_${e.pointerId}`;
                try { cv.setPointerCapture(e.pointerId); } catch (_) {}
                updateAimFromClient(e.clientX, e.clientY, false);
            });
            cv.addEventListener('pointermove', (e) => {
                if (e.pointerType === 'touch' || dragPtrId !== `p_${e.pointerId}`) return;
                updateAimFromClient(e.clientX, e.clientY, false);
            });
            const endP = (e) => { if (dragPtrId === `p_${e.pointerId}`) dragPtrId = null; };
            cv.addEventListener('pointerup', endP);
            cv.addEventListener('pointercancel', endP);
        }

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && (appState === 'playing' || appState === 'paused')) {
                e.preventDefault();
                window.MBB_APP.togglePause();
                return;
            }
            if (appState !== 'playing' || !game) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            heldKeys.add(e.code);
            if (e.code === 'KeyZ') window.MBB_APP.swing(false);
            if (e.code === 'KeyX' || e.code === 'Space') {
                if (game.viewMode === 'ceremony') window.MBB_APP.skipCeremony();
                else if (game.isPlayerPitching) window.MBB_APP.pitchAction();
                else window.MBB_APP.swing(true);
            }
        });
        window.addEventListener('keyup', (e) => heldKeys.delete(e.code));
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if ((appState === 'playing' || appState === 'paused' || appState === 'result') && game) {
            if (appState === 'playing') stepGame(dt);
            const cv = document.getElementById('gameCanvas');
            if (cv && syncPlayCanvas()) {
                const ctx = cv.getContext('2d', { alpha: false });
                if (ctx) window.MBB_RENDER.render(ctx, canvasCssW, canvasCssH, game, canvasDpr);
            }
        }
        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 10. Public App Controls (`window.MBB_APP`)
    // =========================================================================
    let lastSwingTapAt = 0;
    let lastPitchTapAt = 0;

    window.MBB_APP = {
        setTab(t) { activeTab = t; if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(760); renderMenu(); },
        setInnings(n) { selectedInnings = n; if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(820); renderPlayTab(); },
        setBatOrder(o) { selectedBatOrder = o; if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(820); renderPlayTab(); },
        setTeamMode(mode) {
            saveData.teamMode = mode;
            persistSave();
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(840);
            renderPlayTab();
            if (mode === 'custom') window.MBB_APP.openTeamBuilder();
        },
        openTeamBuilder() {
            draftLineup = (saveData.customLineup || window.MBB_DATA.PLAYER_TEAM.lineup).slice(0, 9);
            draftAceId = saveData.customAceId || draftLineup[0] || 'masaki';
            renderTeamBuilder();
            document.getElementById('team-overlay').classList.remove('hidden');
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(860);
        },
        closeTeamBuilder() {
            document.getElementById('team-overlay').classList.add('hidden');
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(720);
        },
        toggleDraftPlayer(id) {
            const idx = draftLineup.indexOf(id);
            if (idx >= 0) {
                draftLineup.splice(idx, 1);
                if (draftAceId === id) draftAceId = draftLineup[0] || '';
            } else {
                if (draftLineup.length >= 9) return;
                draftLineup.push(id);
                if (!draftAceId || !draftLineup.includes(draftAceId)) draftAceId = id;
            }
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(idx >= 0 ? 640 : 880);
            renderTeamBuilder();
        },
        setDraftAce(id) {
            if (!draftLineup.includes(id)) return;
            draftAceId = id;
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(960);
            renderTeamBuilder();
        },
        randomizeDraftTeam() {
            const all = Object.keys(window.MBB_DATA.PLAYERS);
            for (let i = all.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = all[i]; all[i] = all[j]; all[j] = tmp;
            }
            draftLineup = all.slice(0, 9);
            draftAceId = draftLineup.includes('masaki') ? 'masaki' : draftLineup.slice().sort((a, b) => window.MBB_DATA.PLAYERS[b].fastKmh - window.MBB_DATA.PLAYERS[a].fastKmh)[0];
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(900);
            renderTeamBuilder();
        },
        resetDraftTeam() {
            draftLineup = window.MBB_DATA.PLAYER_TEAM.lineup.slice();
            draftAceId = window.MBB_DATA.PLAYER_TEAM.aceId;
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(780);
            renderTeamBuilder();
        },
        saveDraftTeam() {
            if (draftLineup.length !== 9) return;
            saveData.teamMode = 'custom';
            saveData.customLineup = draftLineup.slice();
            saveData.customAceId = draftLineup.includes(draftAceId) ? draftAceId : draftLineup[0];
            persistSave();
            document.getElementById('team-overlay').classList.add('hidden');
            if (window.MBB_AUDIO) window.MBB_AUDIO.playCall('safe');
            renderPlayTab();
        },
        skipCeremony() {
            if (game && game.viewMode === 'ceremony') finishCeremony();
        },
        setDerbyPitcher(pid) { selectedDerbyPitcher = pid; if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(840); renderPlayTab(); },
        setLockon(modeId) {
            saveData.lockonMode = modeId;
            persistSave();
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(840);
            if (appState === 'menu') renderPlayTab();
            else updateScoreboardHud();
        },
        cycleLockonLive() {
            const modes = window.MBB_DATA.LOCKON_MODES;
            const idx = modes.findIndex((m) => m.id === saveData.lockonMode);
            saveData.lockonMode = modes[(idx + 1) % modes.length].id;
            persistSave();
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(860);
            updateScoreboardHud();
        },
        startMatch(idx) { startMatch(idx); },
        startDerby() { startDerby(); },
        retryPlay() {
            if (!game) return;
            if (game.mode === 'derby') startDerby();
            else startMatch(game.rivalIdx);
        },
        swing(isPower) {
            const now = performance.now();
            if (now - lastSwingTapAt < 180) return;
            lastSwingTapAt = now;
            executePlayerSwing(isPower);
        },
        toggleSteal() {
            if (!game || game.isPlayerPitching) return;
            game.stealAttempt = !game.stealAttempt;
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(900);
            refreshActionControls();
        },
        selectPitch(pid) {
            if (!game || !game.isPlayerPitching || game.pitchPhase !== 'aim') return;
            const pt = window.MBB_DATA.PITCH_TYPES[pid];
            if (!pt || (pt.isMagic && game.magicUsedThisBatter)) return;
            game.selectedPitchId = pid;
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(820);
            refreshActionControls();
        },
        pitchAction() {
            const now = performance.now();
            if (now - lastPitchTapAt < 160) return;
            lastPitchTapAt = now;
            if (!game || appState !== 'playing' || !game.isPlayerPitching || game.viewMode !== 'pitch') return;

            if (game.pitchPhase === 'aim') {
                game.pitchPhase = 'meter';
                game.meterPos = 0.05;
                game.meterDir = 1;
                if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(760);
                refreshActionControls();
            } else if (game.pitchPhase === 'meter') {
                const err = Math.abs(game.meterPos - 0.5);
                const bestHalf = 0.08 * (game.teamMods ? game.teamMods.pitchMult : 1);
                const acc = err <= bestHalf ? 'best' : (err <= 0.22 ? 'ok' : 'bad');
                const pt = window.MBB_DATA.PITCH_TYPES[game.selectedPitchId];
                if (pt && pt.isMagic) game.magicUsedThisBatter = true;
                game.pendingPitchAcc = acc;
                game.pitchPhase = 'windup';
                game.phaseTimer = 0.34;
                game.pitchAnim = { phase: 'windup', progress: 0 };
                if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(acc === 'best' ? 1040 : 620);
                refreshActionControls();
            }
        },
        fieldCmd(cmd) {
            if (!game || !game.fieldPlay) return;
            if (cmd === 'advance') {
                game.fieldPlay.extraAdvance = true;
                game.fieldPlay.holdRunners = false;
                setCallout('🏃 積極進塁!!', '次の塁へ走れ!!', '#fde047', 0.75);
            } else if (cmd === 'hold') {
                game.fieldPlay.holdRunners = true;
                game.fieldPlay.extraAdvance = false;
                setCallout('✋ ストップ!!', '安全に塁を守れ!', '#38bdf8', 0.75);
            } else if (cmd === 'dive') {
                game.fieldPlay.defenseBoost = 1.1;
                if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(920);
            }
        },
        togglePause() {
            if (!game) return;
            if (appState === 'playing') {
                appState = 'paused';
                document.getElementById('pause-overlay').classList.remove('hidden');
            } else if (appState === 'paused') {
                appState = 'playing';
                lastTs = performance.now();
                document.getElementById('pause-overlay').classList.add('hidden');
            }
        },
        returnToMenu() {
            if (window.MBB_AUDIO) window.MBB_AUDIO.stopBgm();
            appState = 'menu';
            game = null;
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('pause-overlay').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            renderMenu();
        },
        buyUpgrade(uid) {
            const u = window.MBB_DATA.SHOP_UPGRADES.find((x) => x.id === uid);
            if (!u) return;
            const lv = saveData.upgrades[uid] || 1;
            if (lv >= 5) return;
            const cost = u.costs[lv];
            if (getBP() < cost) return;
            addBP(-cost);
            saveData.upgrades[uid] = lv + 1;
            persistSave();
            if (window.MBB_AUDIO) window.MBB_AUDIO.playFanfare(true);
            if (saveData.upgrades[uid] >= 5) {
                const got = unlockTitleIfNew('shop_max');
                const toast = document.getElementById('shop-toast');
                if (got && toast) {
                    toast.textContent = `🏆 称号『${got.icon} ${got.name}』獲得!! ボーナス +${got.bonusBP.toLocaleString()} BP!!`;
                    toast.classList.remove('hidden');
                }
            }
            renderMenu();
        },
        equipTitle(tid) {
            if (!saveData.unlockedTitles.includes(tid)) return;
            saveData.equippedTitle = tid;
            persistSave();
            if (window.MBB_AUDIO) window.MBB_AUDIO.playClick(880);
            renderMenu();
        },
        toggleMute() {
            if (!window.MBB_AUDIO) return;
            const m = window.MBB_AUDIO.toggleMute();
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = m ? '🔇 音OFF' : '🔊 音ON';
        },
        goHub()  { if (window.MBB_AUDIO) window.MBB_AUDIO.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { if (window.MBB_AUDIO) window.MBB_AUDIO.stopBgm(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('DOMContentLoaded', () => {
        if (!isMasakiUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        saveData = loadSave();
        bindInputs();
        window.addEventListener('resize', () => { if (appState !== 'menu') syncPlayCanvas(); });
        window.addEventListener('orientationchange', () => {
            setTimeout(() => { if (appState !== 'menu') syncPlayCanvas(); }, 120);
            setTimeout(() => { if (appState !== 'menu') syncPlayCanvas(); }, 340);
        });
        renderMenu();
        requestAnimationFrame(tickLoop);
    });
})();
