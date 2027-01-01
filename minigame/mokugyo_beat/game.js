// ============================================================================
// DJ和尚の爆音木魚 108ビート!! — 太鼓式2ステップ選曲・ノーミス王冠・魂ゲージ・歌声対応
// ============================================================================
(function () {
    'use strict';

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const MOKUGYO_SAVE_KEY = 'back_alley_mokugyo_beat_save_v1';

    // Pure Fair Arcade Judgment Windows (seconds — never altered by upgrades!)
    const WIN_PERFECT = 0.050;
    const WIN_GREAT   = 0.098;
    const WIN_GOOD    = 0.148;
    const WIN_MISS    = 0.165;

    let saveData = null;
    let activeTab = 'songs';   // 'songs' | 'offering' | 'titles'
    let songStep = 'select';   // 'select' (曲選択) | 'diff' (難易度選択)
    let songFilter = 'all';    // 'all' | 'vocal' | 'inst'
    let selectedTrackId = null;
    let selectedDiff = 'normal';
    let appState = 'menu';     // 'menu' | 'playing' | 'result'
    let previewTrackId = null;

    let play = null;
    let lastTs = 0;
    let lastLyricCur = null;
    let lastLyricNxt = null;
    let canvasCssW = 900;
    let canvasCssH = 640;
    let canvasDpr = 1;

    function escHtml(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    const activePointers = new Map();

    // =========================================================================
    // 1. Main Save (BP & DJ和尚 Unlock) & Mokugyo Beat Persistence (with Crown Migration)
    // =========================================================================
    function loadMainSave() {
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function isMokugyoUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
        } catch (_) {}
        const ms = loadMainSave();
        if (!ms) return false;
        return !!(
            (ms.vsUnlocked && ms.vsUnlocked.mokugyo) ||
            (ms.challengeUnlocked && ms.challengeUnlocked.mokugyo)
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
        refreshBpDisplay();
        return ms.brawlPoints;
    }

    function loadSave() {
        const def = {
            offeringLv: 1,
            hiSpeed: 1.4,
            offsetMs: 0,
            hitKit: 'auto',
            kitSchemaVer: 13,
            hitSyncMode: 'just',
            hitSfxVol: 85,
            clearedTracks: {},  // { trackId: { easy, normal, hard, oni } }
            crowns: {},         // { `${trackId}_${diff}`: 0|1(銀)|2(金ノーミス)|3(虹全良) }
            bestScores: {},     // { `${trackId}_${diff}`: { score, rank, acc, fc, ap, crown } }
            endlessBestNotes: 0,
            endlessBestScore: 0,
            totalEarnedBP: 0,
            unlockedTitles: [],
            equippedTitle: ''
        };
        try {
            const raw = localStorage.getItem(MOKUGYO_SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                const m = Object.assign({}, def, d);
                m.offeringLv = Math.max(1, Math.min(5, Number(m.offeringLv) || 1));
                m.hiSpeed = Math.max(0.8, Math.min(2.6, Number(m.hiSpeed) || 1.4));
                m.offsetMs = Math.max(-200, Math.min(200, Math.round(Number(m.offsetMs) || 0)));
                if ((Number(m.kitSchemaVer) || 0) < 13) {
                    // Upgrade seamlessly to v13 Genre Auto-Match (preserve explicit 'off'!)
                    if (m.hitKit !== 'off') m.hitKit = 'auto';
                    m.kitSchemaVer = 13;
                }
                if (typeof m.hitKit !== 'string') m.hitKit = 'auto';
                if (!['auto', 'rock', 'jazz', 'rnb', 'electro', 'taiko', 'arcade', 'off'].includes(m.hitKit)) {
                    if (m.hitKit === 'beattaiko' || m.hitKit === 'temple') m.hitKit = 'taiko';
                    else if (m.hitKit === 'beatrock') m.hitKit = 'rock';
                    else if (m.hitKit === 'beatdrum' || m.hitKit === 'drum') m.hitKit = 'rnb';
                    else if (m.hitKit === 'pop') m.hitKit = 'electro';
                    else m.hitKit = 'auto';
                }
                m.hitSyncMode = (m.hitSyncMode === 'live') ? 'live' : 'just';
                m.hitSfxVol = Math.max(0, Math.min(100, Math.round(m.hitSfxVol !== undefined ? Number(m.hitSfxVol) : 85)));
                if (!m.clearedTracks || typeof m.clearedTracks !== 'object') m.clearedTracks = {};
                if (!m.bestScores || typeof m.bestScores !== 'object') m.bestScores = {};
                if (!m.crowns || typeof m.crowns !== 'object') m.crowns = {};
                if (!Array.isArray(m.unlockedTitles)) m.unlockedTitles = [];

                // Seamless migration from v1 bestScores -> crowns!
                Object.keys(m.bestScores).forEach((k) => {
                    const b = m.bestScores[k];
                    if (!b) return;
                    const derived = b.ap ? 3 : (b.fc ? 2 : 1);
                    if ((m.crowns[k] || 0) < derived) m.crowns[k] = derived;
                });
                return m;
            }
        } catch (_) {}
        return def;
    }

    function persistSave() {
        if (!saveData) return;
        try { localStorage.setItem(MOKUGYO_SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
    }

    function getCrownLevel(trackId, diffId) {
        if (!saveData || !saveData.crowns) return 0;
        return Math.max(0, Math.min(3, Number(saveData.crowns[`${trackId}_${diffId}`]) || 0));
    }

    function countCrownTotals() {
        let silver = 0, gold = 0, rainbow = 0;
        const tracks = window.MB_MUSIC.TRACKS;
        const diffs = window.MB_CHARTS.DIFFS;
        tracks.forEach((tr) => {
            diffs.forEach((df) => {
                const lv = getCrownLevel(tr.id, df.id);
                if (lv === 1) silver++;
                else if (lv === 2) gold++;
                else if (lv === 3) rainbow++;
            });
        });
        return { silver, gold, rainbow, total: silver + gold + rainbow, goldOrAbove: gold + rainbow, maxSlots: tracks.length * diffs.length };
    }

    function unlockTitleIfNew(titleId, bucket) {
        if (!saveData || saveData.unlockedTitles.includes(titleId)) return null;
        const tObj = window.MB_CHARTS.TITLES.find((t) => t.id === titleId);
        if (!tObj) return null;
        saveData.unlockedTitles.push(titleId);
        if (!saveData.equippedTitle) saveData.equippedTitle = tObj.id;
        addBP(tObj.bonusBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + tObj.bonusBP;
        persistSave();
        if (bucket) bucket.push(tObj);
        return tObj;
    }

    function getEquippedTitle() {
        if (!saveData || !saveData.equippedTitle) return null;
        return window.MB_CHARTS.TITLES.find((t) => t.id === saveData.equippedTitle) || null;
    }

    // =========================================================================
    // 2. Taiko-Style 2-Step Menu Rendering (Step 1: Song Select -> Step 2: Difficulty Select)
    // =========================================================================
    function refreshBpDisplay() {
        const el = document.getElementById('hud-bp');
        if (el) el.textContent = `${getBP().toLocaleString()} BP`;
        const eq = getEquippedTitle();
        const tEl = document.getElementById('hud-title-badge');
        if (tEl) {
            if (eq) { tEl.textContent = `${eq.icon} ${eq.name}`; tEl.classList.remove('hidden'); }
            else tEl.classList.add('hidden');
        }
    }

    async function startPreviewFor(trackId) {
        window.MB_MUSIC.init();
        const tr = window.MB_MUSIC.TRACKS.find((t) => t.id === trackId);
        if (!tr) return;
        previewTrackId = trackId;
        if (tr.isExternal) {
            if (window.MB_MUSIC.hasPrebakedData(tr) && !window.MB_MUSIC.isBufferDecoded(tr.id)) {
                const startSec = (typeof tr.previewStartSec === 'number') ? tr.previewStartSec : 45;
                window.MB_MUSIC.startTrack(tr, { speed: 1.0, leadInSec: 0, startSec, loop: true });
                return;
            }
            try {
                const loaded = await window.MB_MUSIC.ensureExternalLoaded(tr);
                if (previewTrackId !== trackId) return;
                const startSec = (typeof tr.previewStartSec === 'number') ? tr.previewStartSec : Math.min(24, (loaded.analysis.durationSec || 60) * 0.25);
                window.MB_MUSIC.startTrack(tr, { speed: 1.0, leadInSec: 0.06, startSec, loop: true });
                renderMenu();
            } catch (_) {
                if (previewTrackId === trackId) previewTrackId = null;
                renderMenu();
            }
            return;
        }
        window.MB_MUSIC.startTrack(tr, { speed: 1.0, leadInSec: 0.06, startBeat: 16, loop: true });
    }

    function stopPreview() {
        if (previewTrackId) {
            previewTrackId = null;
            if (window.MB_MUSIC) window.MB_MUSIC.stopTrack();
        }
    }

    function renderMenu() {
        refreshBpDisplay();
        document.querySelectorAll('.menu-tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        document.getElementById('tab-songs').classList.toggle('hidden', activeTab !== 'songs');
        document.getElementById('tab-offering').classList.toggle('hidden', activeTab !== 'offering');
        document.getElementById('tab-titles').classList.toggle('hidden', activeTab !== 'titles');

        if (activeTab === 'songs') {
            document.getElementById('songs-step-select').classList.toggle('hidden', songStep !== 'select');
            document.getElementById('songs-step-diff').classList.toggle('hidden', songStep !== 'diff');
            if (songStep === 'select') renderSongSelectStep();
            else renderDiffSelectStep();
        } else if (activeTab === 'offering') {
            renderOfferingTab();
        } else {
            renderTitlesTab();
        }
    }

    // STEP 1: Taiko-Style Song Select Banners (with 4-Difficulty Crown Slots!)
    function renderSongSelectStep() {
        const totals = countCrownTotals();
        const sumEl = document.getElementById('crown-summary-bar');
        if (sumEl) {
            const offInfo = window.MB_CHARTS.getOfferingInfo(saveData.offeringLv);
            sumEl.innerHTML = `
                <div class="cs-crowns">
                    <span>👑 王冠獲得 <b>${totals.total}/${totals.maxSlots}</b></span>
                    <span class="cs-pill s">🥈 銀 ${totals.silver}</span>
                    <span class="cs-pill g">👑 金 ${totals.gold}</span>
                    <span class="cs-pill r">🌈 虹 ${totals.rainbow}</span>
                </div>
                <div class="cs-mult">お布施倍率 <b>×${offInfo.mult.toFixed(2)}</b></div>
            `;
        }

        const allTracks = window.MB_MUSIC.TRACKS;
        const vCnt = allTracks.filter((t) => !!t.hasVocal).length;
        const iCnt = allTracks.length - vCnt;
        document.querySelectorAll('.flt-btn').forEach((b) => {
            if (b.dataset.flt) {
                b.classList.toggle('active', b.dataset.flt === songFilter);
                if (b.dataset.flt === 'all')   b.textContent = `🎵 すべて (${allTracks.length})`;
                if (b.dataset.flt === 'vocal') b.textContent = `🎤 ボーカル曲 (${vCnt})`;
                if (b.dataset.flt === 'inst')  b.textContent = `🎹 インスト曲 (${iCnt})`;
            }
        });

        const tracks = window.MB_MUSIC.TRACKS.filter((tr) => {
            if (songFilter === 'vocal') return !!tr.hasVocal;
            if (songFilter === 'inst')  return !tr.hasVocal;
            return true;
        });

        const listEl = document.getElementById('taiko-song-list');
        if (listEl) {
            const diffs = window.MB_CHARTS.DIFFS;
            listEl.innerHTML = tracks.map((tr) => {
                const isPrev = (previewTrackId === tr.id);
                const crownSlotsHtml = diffs.map((df) => {
                    const lv = getCrownLevel(tr.id, df.id);
                    const ci = window.MB_CHARTS.getCrownInfo(lv);
                    return `<div class="crown-slot ${ci.cls}" title="${df.label}：${ci.label}">
                        <span class="cs-dname" style="color:${df.color};">${df.label.slice(0, 2)}</span>
                        <span class="cs-icon">${lv > 0 ? ci.icon : '・'}</span>
                    </div>`;
                }).join('');

                return `<div class="taiko-song-row" style="--accent-col:${tr.color};" onclick="MB_APP.openDifficultySelect('${tr.id}')">
                    <div class="tsr-accent"></div>
                    <div class="tsr-main">
                        <div class="tsr-badges">
                            <span class="tsr-genre" style="background:${tr.genreColor}33;border-color:${tr.genreColor};color:#fff;">${tr.genre || '楽曲'}</span>
                            <span class="tsr-type ${tr.hasVocal ? 'vocal' : 'inst'}">${tr.hasVocal ? (tr.lyrics && tr.lyrics.length ? '🎤 VOCAL(歌詞付)' : '🎤 VOCAL') : '🎹 INST'}</span>
                            <span class="tsr-bpm">BPM ${tr.bpm}</span>
                        </div>
                        <div class="tsr-title">${escHtml(tr.title)}</div>
                        <div class="tsr-sub">${escHtml(tr.sub)}</div>
                    </div>
                    <div class="tsr-right">
                        <div class="crown-slots">${crownSlotsHtml}</div>
                        <div class="tsr-actions">
                            <button type="button" class="tsr-prev-btn ${isPrev ? 'playing' : ''}" onclick="event.stopPropagation(); MB_APP.togglePreview('${tr.id}')">${isPrev ? '■' : '🎧'}</button>
                            ${tr.isLocalCustom ? `<button type="button" class="tsr-prev-btn" title="この保存曲を削除" onclick="event.stopPropagation(); MB_APP.deleteLocalTrack('${tr.id}')">🗑️</button>` : ''}
                            <span class="tsr-enter">選択 ▶</span>
                        </div>
                    </div>
                </div>`;
            }).join('');
        }

        // Endless 108 Banner
        const eBox = document.getElementById('endless-box');
        if (eBox) {
            eBox.innerHTML = `
                <div class="eb-left">
                    <div class="eb-kicker">♾️ ENDLESS 108 MODE — 全曲メドレー＆BPM加速!!</div>
                    <div class="eb-title">無限煩悩浄化 108ビート!!</div>
                    <div class="eb-sub">全曲をノンストップ循環！1曲踏破ごとにBPM＆お布施倍率が上昇し、限界までBPを稼げる耐久モード！</div>
                    <div class="eb-stats">
                        <span>🔔 最高浄化 <b>${(saveData.endlessBestNotes || 0).toLocaleString()} ノーツ</b></span>
                        <span>🏆 最高スコア <b>${(saveData.endlessBestScore || 0).toLocaleString()} pt</b></span>
                    </div>
                </div>
                <button type="button" class="eb-btn" onclick="MB_APP.startEndless()">♾️ 無限挑戦 ▶</button>
            `;
        }
    }

    // STEP 2: Taiko-Style Difficulty Select Screen (4 Difficulty Cards + Big Crowns + Start!)
    function renderDiffSelectStep() {
        const tr = window.MB_MUSIC.TRACKS.find((t) => t.id === selectedTrackId) || window.MB_MUSIC.TRACKS[0];
        if (!tr) return;
        selectedTrackId = tr.id;

        const isPrev = (previewTrackId === tr.id);
        const offInfo = window.MB_CHARTS.getOfferingInfo(saveData.offeringLv);

        const hero = document.getElementById('diff-song-hero');
        if (hero) {
            hero.style.borderColor = tr.color;
            hero.innerHTML = `
                <div class="dsh-left">
                    <button type="button" class="dsh-back-btn" onclick="MB_APP.backToSongSelect()">◀ 曲選択へ戻る</button>
                    <div class="dsh-info">
                        <div class="tsr-badges">
                            <span class="tsr-genre" style="background:${tr.genreColor}33;border-color:${tr.genreColor};color:#fff;">${tr.genre || '楽曲'}</span>
                            <span class="tsr-type ${tr.hasVocal ? 'vocal' : 'inst'}">${tr.hasVocal ? (tr.lyrics && tr.lyrics.length ? '🎤 VOCAL(歌詞付)' : '🎤 VOCAL') : '🎹 INST'}</span>
                            <span class="tsr-bpm">BPM ${tr.bpm} ／ 約${Math.round(window.MB_MUSIC.getTrackDurationSec(tr, 1))}秒</span>
                        </div>
                        <div class="dsh-title">${escHtml(tr.title)}</div>
                        <div class="dsh-sub">${escHtml(tr.sub)}</div>
                    </div>
                </div>
                <button type="button" class="dsh-prev-btn ${isPrev ? 'playing' : ''}" onclick="MB_APP.togglePreview('${tr.id}')">${isPrev ? '■ 試聴停止' : '🎧 試聴する'}</button>
            `;
        }

        const grid = document.getElementById('taiko-diff-grid');
        if (grid) {
            grid.innerHTML = window.MB_CHARTS.DIFFS.map((df) => {
                const isSel = (selectedDiff === df.id);
                const cLv = getCrownLevel(tr.id, df.id);
                const ci = window.MB_CHARTS.getCrownInfo(cLv);
                const best = saveData.bestScores[`${tr.id}_${df.id}`];
                const stars = tr.diffStars[df.id] || 4;
                const estBP = Math.round((tr.baseBP[df.id] || 200) * offInfo.mult);

                return `<div class="taiko-diff-card ${isSel ? 'selected' : ''} ${ci.cls}" style="background:${df.bg};border-color:${isSel ? '#fde047' : df.color};" onclick="MB_APP.selectDifficulty('${df.id}')">
                    <div class="tdc-crown-wrap ${ci.cls}">
                        <div class="tdc-crown-ico">${cLv > 0 ? ci.icon : '☆'}</div>
                        <div class="tdc-crown-lbl">${ci.label}</div>
                    </div>
                    <div class="tdc-name">${df.icon} ${df.label}</div>
                    <div class="tdc-sub">${df.sub}</div>
                    <div class="tdc-stars">★×${stars}</div>
                    <div class="tdc-rec">
                        ${best
                            ? `<div>最高 <b>${best.score.toLocaleString()}</b></div><div>精度 ${best.acc.toFixed(1)}% (${best.rank})</div>`
                            : '<div style="opacity:0.7;">記録なし</div>'}
                    </div>
                    <div class="tdc-bp">💰 目安 ~${estBP.toLocaleString()} BP</div>
                </div>`;
            }).join('');
        }

        // Settings readouts (Hi-Speed & Offset)
        const spEl = document.getElementById('cfg-speed-val');
        if (spEl) spEl.textContent = `${saveData.hiSpeed.toFixed(1)}x`;
        const offEl = document.getElementById('cfg-offset-val');
        if (offEl) offEl.textContent = `${saveData.offsetMs >= 0 ? '+' : ''}${saveData.offsetMs}ms`;
        const kitEl = document.getElementById('cfg-kit-btn');
        if (kitEl && window.MB_MUSIC && window.MB_MUSIC.HIT_KITS) {
            const ko = window.MB_MUSIC.HIT_KITS.find((k) => k.id === saveData.hitKit) || window.MB_MUSIC.HIT_KITS[0];
            if (saveData.hitKit === 'auto' && window.MB_MUSIC.resolveHitKit && window.MB_MUSIC.getKitShortLabel) {
                const eff = window.MB_MUSIC.resolveHitKit(tr);
                kitEl.textContent = `🎵 自動(${window.MB_MUSIC.getKitShortLabel(eff)})`;
            } else {
                kitEl.textContent = ko.label;
            }
        }
        const syncEl = document.getElementById('cfg-sync-btn');
        if (syncEl && window.MB_MUSIC && window.MB_MUSIC.HIT_SYNC_MODES) {
            const sm = window.MB_MUSIC.HIT_SYNC_MODES.find((s) => s.id === saveData.hitSyncMode) || window.MB_MUSIC.HIT_SYNC_MODES[0];
            syncEl.textContent = sm.label;
        }
        const volEl = document.getElementById('cfg-sfx-val');
        if (volEl) volEl.textContent = `${saveData.hitSfxVol}%`;

        const curDiffObj = window.MB_CHARTS.DIFFS.find((d) => d.id === selectedDiff) || window.MB_CHARTS.DIFFS[1];
        const goBtn = document.getElementById('btn-start-selected-song');
        if (goBtn) {
            goBtn.textContent = `🥁 『${curDiffObj.label} (★×${tr.diffStars[selectedDiff] || 4})』で演奏スタート!! ▶`;
        }
        const extBar = document.getElementById('diff-ext-notice');
        if (extBar) {
            if (tr.isExternal && !window.MB_MUSIC.isTrackReadyForPlay(tr)) {
                extBar.classList.remove('hidden');
                extBar.innerHTML = `
                    <span>🎤 <b>${tr.audioUrl || '音声ファイル'}</b> が未配置の場合も、端末のMP3/WAVを選んでそのまま遊べます！</span>
                    <button type="button" class="calib-btn" style="padding:4px 9px;" onclick="MB_APP.triggerLocalFilePicker('${tr.id}')">📂 音声ファイルを選択</button>
                `;
            } else {
                extBar.classList.add('hidden');
            }
        }
    }

    function renderOfferingTab() {
        const bp = getBP();
        const lv = saveData.offeringLv;
        const cur = window.MB_CHARTS.getOfferingInfo(lv);
        const isMax = lv >= 5;
        const nxt = isMax ? null : window.MB_CHARTS.OFFERING_UPGRADES[lv];
        const canBuy = !isMax && nxt && bp >= nxt.cost;

        const pips = [1, 2, 3, 4, 5].map((n) => `<span class="lv-pip ${n <= lv ? 'on' : ''}"></span>`).join('');
        const box = document.getElementById('offering-panel');
        if (!box) return;
        box.innerHTML = `
            <div class="off-card">
                <div class="off-head">
                    <div>
                        <div style="font-size:11px;font-weight:900;color:#c084fc;">🔊 純粋ガチ音ゲー仕様（判定幅は一切変わらず公平！）</div>
                        <div style="font-size:20px;font-weight:900;color:#fef08a;margin-top:2px;">お布施BP倍率アップ（サブウーファー）</div>
                    </div>
                    <div class="off-lv-badge">Lv.${lv} / 5</div>
                </div>
                <div class="lv-pips">${pips}</div>
                <div class="off-cur-row">
                    <div>現在の機材：<b>${cur.name}</b></div>
                    <div>獲得お布施BP倍率：<b style="color:#4ade80;font-size:18px;">×${cur.mult.toFixed(2)}</b></div>
                </div>
                ${isMax
                    ? '<div class="off-max-banner">👑 MAX 強化完了!! 全曲＆エンドレスの獲得BPが 2.20倍 になっています!!</div>'
                    : `<div class="off-next-row">次の強化（Lv.${nxt.lv} ${nxt.name}）：お布施BP倍率 <b>×${cur.mult.toFixed(2)} ➔ ×${nxt.mult.toFixed(2)}</b></div>
                       <button type="button" class="off-buy-btn" ${canBuy ? '' : 'disabled'} onclick="MB_APP.buyOfferingUpgrade()">
                           ${canBuy ? `🔊 音響強化する (-${nxt.cost.toLocaleString()} BP)` : `⚠️ BP不足 (${nxt.cost.toLocaleString()} BP必要)`}
                       </button>`}
                <div class="off-tier-list">
                    ${window.MB_CHARTS.OFFERING_UPGRADES.map((u) => `
                        <div class="off-tier ${u.lv === lv ? 'cur' : (u.lv < lv ? 'done' : '')}">
                            <span>Lv.${u.lv} ${u.name}</span>
                            <b>×${u.mult.toFixed(2)}</b>
                        </div>`).join('')}
                </div>
            </div>
        `;
    }

    function renderTitlesTab() {
        const lbl = document.getElementById('titles-count-lbl');
        if (lbl) lbl.textContent = `獲得称号：${saveData.unlockedTitles.length} / ${window.MB_CHARTS.TITLES.length} 種`;
        const grid = document.getElementById('titles-grid');
        if (!grid) return;
        grid.innerHTML = window.MB_CHARTS.TITLES.map((t) => {
            const got = saveData.unlockedTitles.includes(t.id);
            const eq = saveData.equippedTitle === t.id;
            return `<div class="title-card ${got ? 'got' : 'locked'} ${eq ? 'equipped' : ''}">
                <div class="tc-left">
                    <div class="tc-name">${got ? t.icon : '🔒'} ${t.name} <span class="tc-bp">+${t.bonusBP.toLocaleString()} BP</span></div>
                    <div class="tc-cond">${t.cond}</div>
                </div>
                <div>
                    ${got
                        ? `<button type="button" class="tc-btn ${eq ? 'eq' : ''}" onclick="MB_APP.equipTitle('${t.id}')">${eq ? '★ 装備中' : '装備する'}</button>`
                        : '<span class="tc-un">未達成</span>'}
                </div>
            </div>`;
        }).join('');
    }

    // =========================================================================
    // 3. Rhythm Gameplay Engine (Taiko Soul/Norma Gauge + Full Song Playback!)
    // =========================================================================
    async function startGameplay(trackId, diffId, isEndless) {
        stopPreview();
        activePointers.clear();
        // Endless mode cycles ALL built-in instrumentals + ALL 6 bundled vocal MP3s (+ any decoded custom uploads)!
        const tracks = isEndless
            ? window.MB_MUSIC.TRACKS.filter((t) => window.MB_MUSIC.isTrackReadyForPlay(t))
            : window.MB_MUSIC.TRACKS;
        const trackIdx = isEndless ? 0 : Math.max(0, tracks.findIndex((t) => t.id === trackId));
        const track = tracks[trackIdx] || tracks[0];
        const diff = isEndless ? selectedDiff : (diffId || selectedDiff);
        const speed = 1.0;

        // Synchronously unlock Web Audio inside user tap gesture (essential on iOS Safari!)
        window.MB_MUSIC.init();

        let built;
        let useLeadIn = 1.60;
        if (track.isExternal) {
            const pre = window.MB_MUSIC.getPrebakedData(track.id);
            if (pre) {
                // Always use exact libmpg123 prebaked chart!
                // On HTTP/HTTPS (GitHub Pages), decode MP3 into Web Audio AudioBuffer so BGM & Hit SFX share ONE hardware clock!
                if (!window.MB_MUSIC.isBufferDecoded(track.id) && window.MB_MUSIC.preloadBufferOnly) {
                    const goBtn = document.getElementById('btn-start-selected-song');
                    const prevBtnTxt = goBtn ? goBtn.textContent : '';
                    if (goBtn) { goBtn.disabled = true; goBtn.textContent = '⏳ 音源を同期ロード中…'; }
                    try {
                        await window.MB_MUSIC.preloadBufferOnly(track);
                    } finally {
                        if (goBtn) { goBtn.disabled = false; if (prevBtnTxt) goBtn.textContent = prevBtnTxt; }
                    }
                }
                built = window.MB_CHARTS.buildChartFromPrebaked(pre, track, diff);
                useLeadIn = window.MB_MUSIC.isBufferDecoded(track.id) ? 1.20 : 0;
            } else {
                try {
                    const { analysis } = await window.MB_MUSIC.ensureExternalLoaded(track);
                    built = window.MB_CHARTS.buildChartFromAudioAnalysis(analysis, track, diff, { speed, idStart: 1 });
                } catch (err) {
                    const extBar = document.getElementById('diff-ext-notice');
                    if (extBar) {
                        extBar.classList.remove('hidden');
                        extBar.innerHTML = `
                            <span style="color:#fca5a5;">⚠️ <b>${track.audioUrl || '音声ファイル'}</b> が読み込めませんでした。ファイル配置をご確認いただくか、下のボタンから端末の音声を選択してください。</span>
                            <button type="button" class="calib-btn" style="padding:5px 10px;background:#7e22ce;color:#fef08a;" onclick="MB_APP.triggerLocalFilePicker('${track.id}')">📂 端末のMP3/WAVを選ぶ</button>
                        `;
                    }
                    return;
                }
            }
        } else {
            built = window.MB_CHARTS.buildChart(track, diff, { speed, beatOffset: 0, idStart: 1 });
        }
        const offeringMult = window.MB_CHARTS.getOfferingInfo(saveData.offeringLv).mult;

        // Calculate exact per-note Soul Gauge fill so hitting ~72% of notes cleanly reaches 70% Norma!
        const totalTrackNotes = Math.max(24, built.totalNotes);
        const soulPerPerfect = 132 / totalTrackNotes;

        play = {
            isEndless: !!isEndless,
            endlessStage: 1,
            endlessTrackIdx: trackIdx,
            speedMult: speed,
            track,
            diff,
            offeringMult,
            notes: built.notes,
            bellEvent: built.bellEvent,
            durationSec: built.durationSec,
            visualTime: 0,
            songTime: useLeadIn > 0 ? -1.6 : 0,
            activeBpm: (built.exactBpm || track.exactBpm || track.bpm) * speed,
            beatPhaseOffset: built.phaseSec || 0,
            beatPhase: 0,
            approachSec: 1.48 / saveData.hiSpeed,

            // Taiko Soul/Norma Gauge (Standard: 0% -> 100%, Norma 70%!) / Endless Survival Gauge (100% -> 0%)
            soulGauge: isEndless ? 100 : 0,
            soulPerPerfect,
            score: 0,
            liveBP: 0,
            combo: 0,
            maxCombo: 0,
            purifiedTotal: 0,
            counts: { perfect: 0, great: 0, good: 0, miss: 0 },
            hitDeltasMs: [],
            bellHits: 0,
            bellGaugeGained: 0,
            bellActive: false,
            bellRemainingSec: 0,
            bellShake: 0,

            laneDown: [false, false, false, false],
            lanePressGlow: [0, 0, 0, 0],
            hitFx: [],
            judgeText: '',
            judgeColor: '#fde047',
            fastSlow: '',
            judgeTextTimer: 0,
            comboPop: 0,
            lastHitAge: 9.0,
            finished: false
        };

        appState = 'playing';
        document.getElementById('menu-view').classList.add('hidden');
        document.getElementById('play-view').classList.remove('hidden');
        document.getElementById('result-overlay').classList.add('hidden');

        // Show 70% Norma marker line in Standard mode; hide in Endless survival mode
        const normaLine = document.getElementById('norma-marker');
        if (normaLine) normaLine.classList.toggle('hidden', !!isEndless);

        lastLyricCur = null; lastLyricNxt = null;
        updatePadLabels();
        clearAllPadPressed();
        syncStageCanvas();
        updateLyricsBar();
        window.MB_MUSIC.startTrack(track, { speed, leadInSec: useLeadIn, loop: false });
        if (saveData.hitSyncMode === 'just' && window.MB_MUSIC.startBeatLockStem) {
            window.MB_MUSIC.startBeatLockStem(play.notes);
        }
        updatePlayHud();
    }

    function advanceEndlessTrack() {
        if (!play || !play.isEndless || play.finished) return;
        const tracks = window.MB_MUSIC.TRACKS.filter((t) => window.MB_MUSIC.isTrackReadyForPlay(t));
        play.endlessStage++;
        play.endlessTrackIdx = (play.endlessTrackIdx + 1) % tracks.length;
        play.speedMult = Math.min(1.28, 1.0 + (play.endlessStage - 1) * 0.04);
        play.track = tracks[play.endlessTrackIdx];
        const pre = play.track.isExternal ? window.MB_MUSIC.getPrebakedData(play.track.id) : null;
        const built = play.track.isExternal
            ? (pre
                ? window.MB_CHARTS.buildChartFromPrebaked(pre, play.track, play.diff)
                : window.MB_CHARTS.buildChartFromAudioAnalysis(window.MB_MUSIC.getExternalAnalysis(play.track.id), play.track, play.diff, { speed: play.speedMult, idStart: 1 }))
            : window.MB_CHARTS.buildChart(play.track, play.diff, { speed: play.speedMult, beatOffset: 0, idStart: 1 });
        play.activeBpm = (built.exactBpm || play.track.exactBpm || play.track.bpm) * play.speedMult;
        play.beatPhaseOffset = built.phaseSec || 0;
        play.notes = built.notes;
        play.bellEvent = built.bellEvent;
        play.durationSec = built.durationSec;
        play.bellActive = false;
        play.bellGaugeGained = 0;
        play.soulGauge = Math.min(100, play.soulGauge + 22);

        const bonusBP = Math.round(90 * (1 + (play.endlessStage - 1) * 0.15) * play.offeringMult);
        play.liveBP += bonusBP;
        play.judgeText = `♾️ NEXT TRACK!! +${bonusBP}BP`;
        play.judgeColor = '#fde047';
        play.fastSlow = `BPM ${Math.round(play.activeBpm)}`;
        play.judgeTextTimer = 1.4;

        lastLyricCur = null; lastLyricNxt = null;
        updatePadLabels();
        clearAllPadPressed();
        updateLyricsBar();
        window.MB_MUSIC.startTrack(play.track, { speed: play.speedMult, leadInSec: (play.track.isExternal && !window.MB_MUSIC.isBufferDecoded(play.track.id)) ? 0 : 1.2, loop: false });
        if (saveData.hitSyncMode === 'just' && window.MB_MUSIC.startBeatLockStem) {
            window.MB_MUSIC.startBeatLockStem(play.notes);
        }
        updatePlayHud();
    }

    function registerJudgment(grade, lane, deltaSec, isChord, skipSfx, beatRole) {
        if (!play) return;
        play.counts[grade]++;
        play.lastHitAge = 0;

        if (grade === 'miss') {
            if (saveData.hitSyncMode === 'just' && window.MB_MUSIC.setStemGate) {
                window.MB_MUSIC.setStemGate(false);
            }
            play.combo = 0;
            if (play.isEndless) {
                const dmg = play.diff === 'oni' ? 14 : (play.diff === 'hard' ? 12 : (play.diff === 'normal' ? 10 : 8));
                play.soulGauge = Math.max(0, play.soulGauge - dmg);
            } else {
                // Taiko-authentic gentle Soul drop on miss (never terminates song early!)
                const drop = play.soulPerPerfect * (play.diff === 'oni' ? 1.25 : (play.diff === 'hard' ? 1.10 : 0.95));
                play.soulGauge = Math.max(0, play.soulGauge - drop);
            }
            play.judgeText = '雑念…';
            play.judgeColor = '#f87171';
            play.fastSlow = '';
            play.judgeTextTimer = 0.55;
            if (!skipSfx) window.MB_MUSIC.playHitSfx('miss', lane, false);
            return;
        }

        if (typeof deltaSec === 'number' && isFinite(deltaSec) && Math.abs(deltaSec) <= WIN_GOOD && !isChord) {
            play.hitDeltasMs.push(deltaSec * 1000);
        }
        play.combo++;
        play.purifiedTotal++;
        if (play.combo > play.maxCombo) play.maxCombo = play.combo;
        play.comboPop = 1.0;

        const basePts = grade === 'perfect' ? 300 : (grade === 'great' ? 210 : 120);
        const comboMult = 1 + Math.min(1.5, Math.floor(play.combo / 10) * 0.12);
        const fudoMult = play.combo >= 30 ? 1.20 : 1.0;
        play.score += Math.round(basePts * comboMult * fudoMult);

        if (play.isEndless) {
            const heal = grade === 'perfect' ? 2.4 : (grade === 'great' ? 1.4 : 0.4);
            play.soulGauge = Math.min(100, play.soulGauge + heal);
            if (grade !== 'good') {
                const endlessStageMult = 1 + (play.endlessStage - 1) * 0.15;
                play.liveBP += Math.round((grade === 'perfect' ? 2.2 : 1.4) * endlessStageMult * play.offeringMult);
            }
        } else {
            const gain = play.soulPerPerfect * (grade === 'perfect' ? 1.0 : (grade === 'great' ? 0.80 : 0.45));
            play.soulGauge = Math.min(100, play.soulGauge + gain);
        }

        play.judgeText = grade === 'perfect' ? '成仏!!' : (grade === 'great' ? '悟り!' : '煩悩');
        play.judgeColor = grade === 'perfect' ? '#fde047' : (grade === 'great' ? '#38bdf8' : '#4ade80');
        play.fastSlow = grade === 'perfect' ? '' : (deltaSec < 0 ? 'FAST' : 'SLOW');
        play.judgeTextTimer = 0.55;

        const isCrashHit = (beatRole === 'crash');
        const isTomHit = (beatRole === 'tomH' || beatRole === 'tomM' || beatRole === 'tomL');
        const fxCol = isCrashHit ? '#fef08a' : (isTomHit ? '#34d399' : (isChord ? '#fde047' : play.judgeColor));
        const fxDur = isCrashHit ? 0.26 : (isTomHit ? 0.19 : 0.16);
        const fxScale = isCrashHit ? 1.56 : (isTomHit ? 1.20 : (isChord ? 1.12 : 1.0));
        play.hitFx.push({ lane, color: fxCol, life: fxDur, maxLife: fxDur, scale: fxScale });
        if (!skipSfx) window.MB_MUSIC.playHitSfx(grade, lane, isChord, null, play.track, beatRole);
    }

    function onLanePress(lane) {
        if (!play || appState !== 'playing' || play.finished) return;

        // 1. Bell Mash Mode -> Fire Bell SFX FIRST (zero delay before DOM/HUD work!)
        if (play.bellActive) {
            window.MB_MUSIC.playBellHitSfx(play.bellHits + 1);
            play.laneDown[lane] = true;
            play.lanePressGlow[lane] = 1.0;
            const pad = document.getElementById(`pad-l${lane}`);
            if (pad) pad.classList.add('pressed');

            play.bellHits++;
            play.combo++;
            play.purifiedTotal++;
            if (play.combo > play.maxCombo) play.maxCombo = play.combo;
            play.comboPop = 1.0;
            play.bellShake = 1.0;
            play.lastHitAge = 0;
            play.score += 140;
            play.liveBP += Math.round(4 * play.offeringMult);
            // Strict Bell Norma balance: small last-push bonus only (hard-capped per song so bell mash alone can NEVER carry a clear!)
            const bellStep = play.isEndless
                ? 0.20
                : (play.diff === 'oni' ? 0.08 : (play.diff === 'hard' ? 0.12 : (play.diff === 'normal' ? 0.15 : 0.20)));
            const bellCap = play.isEndless
                ? 8.0
                : (play.diff === 'oni' ? 3.0 : (play.diff === 'hard' ? 5.0 : (play.diff === 'normal' ? 6.0 : 8.0)));
            const curGained = play.bellGaugeGained || 0;
            if (curGained < bellCap) {
                const addG = Math.min(bellStep, bellCap - curGained);
                play.bellGaugeGained = curGained + addG;
                play.soulGauge = Math.min(100, play.soulGauge + addG);
            }
            play.hitFx.push({ lane, color: '#fde047', life: 0.22, maxLife: 0.22 });
            updatePlayHud();
            return;
        }

        // 2. Sample exact current audio clock right at tap instant (eliminates up to 16ms rAF frame lag!)
        const songT = window.MB_MUSIC.getSongTimeSec() - (saveData.offsetMs / 1000);
        let bestNote = null, bestAbs = 999, bestDelta = 0;

        for (let i = 0; i < play.notes.length; i++) {
            const nt = play.notes[i];
            if (nt.lane !== lane || nt.judged || nt.missed) continue;
            const delta = songT - nt.time;
            const absD = Math.abs(delta);
            if (absD <= WIN_MISS && absD < bestAbs) {
                bestAbs = absD; bestDelta = delta; bestNote = nt;
            }
            if (nt.time > songT + WIN_MISS + 0.05) break;
        }

        let grade = null;
        if (bestNote) {
            if (bestAbs <= WIN_PERFECT) grade = 'perfect';
            else if (bestAbs <= WIN_GREAT) grade = 'great';
            else if (bestAbs <= WIN_GOOD) grade = 'good';
            else grade = 'miss';
        }

        // 3. HIT SFX ROUTING:
        //    - 'just' (0ms Beat-Lock Stem): hardware-scheduled on exact song beat! Open gate on hit (ZERO flam!).
        //    - 'live' (Realtime Tap): fire instant 18ms tactile/drum feedback right on finger press!
        const isChordHit = !!(bestNote && bestNote.kind === 'chord');
        const beatRole = bestNote
            ? (bestNote.beatRole || (isChordHit ? 'chord' : computeLiveBeatRole(songT)))
            : computeLiveBeatRole(songT);
        if (saveData.hitSyncMode === 'just') {
            if (bestNote && grade !== 'miss') {
                if (window.MB_MUSIC.setStemGate) window.MB_MUSIC.setStemGate(true);
            } else if (bestNote && grade === 'miss') {
                if (window.MB_MUSIC.setStemGate) window.MB_MUSIC.setStemGate(false);
                window.MB_MUSIC.playHitSfx('miss', lane, false);
            }
        } else {
            window.MB_MUSIC.playHitSfx(
                grade || 'tap',
                lane,
                isChordHit,
                null,
                play.track,
                beatRole
            );
        }

        // 4. Visual Pad Flash & Judgment Bookkeeping
        play.laneDown[lane] = true;
        play.lanePressGlow[lane] = 1.0;
        const pad = document.getElementById(`pad-l${lane}`);
        if (pad) pad.classList.add('pressed');

        if (!bestNote) return;

        bestNote.judged = true;
        if (bestNote.kind === 'hold') {
            if (grade === 'miss') {
                bestNote.missed = true;
                registerJudgment('miss', lane, bestDelta, false, true);
            } else {
                bestNote.holding = true;
                bestNote.lastTickTime = songT;
                registerJudgment(grade, lane, bestDelta, false, true, beatRole);
            }
        } else {
            bestNote.completed = true;
            if (grade === 'miss') bestNote.missed = true;
            registerJudgment(grade, lane, bestDelta, bestNote.kind === 'chord', true, beatRole);
        }
        updatePlayHud();
    }

    function onLaneRelease(lane) {
        if (!play) return;
        play.laneDown[lane] = false;
        const pad = document.getElementById(`pad-l${lane}`);
        if (pad) pad.classList.remove('pressed');

        if (appState !== 'playing' || play.finished) return;
        const songT = window.MB_MUSIC.getSongTimeSec() - (saveData.offsetMs / 1000);
        for (let i = 0; i < play.notes.length; i++) {
            const nt = play.notes[i];
            if (nt.kind === 'hold' && nt.lane === lane && nt.holding && !nt.completed) {
                nt.holding = false;
                if (songT >= nt.endTime - 0.145) {
                    nt.completed = true;
                    registerJudgment('perfect', lane, 0, true);
                } else {
                    nt.missed = true;
                    nt.completed = true;
                    registerJudgment('miss', lane, 0, false);
                }
                break;
            }
        }
    }

    function stepGameplay(dt) {
        if (!play || play.finished) return;
        play.visualTime += dt;
        play.lastHitAge += dt;
        if (play.judgeTextTimer > 0) play.judgeTextTimer = Math.max(0, play.judgeTextTimer - dt);
        if (play.comboPop > 0) play.comboPop = Math.max(0, play.comboPop - dt * 4.5);
        if (play.bellShake > 0) play.bellShake = Math.max(0, play.bellShake - dt * 5.0);

        for (let l = 0; l < 4; l++) {
            if (play.laneDown[l]) play.lanePressGlow[l] = 1.0;
            else play.lanePressGlow[l] = Math.max(0, play.lanePressGlow[l] - dt * 13.5);
        }
        for (let i = play.hitFx.length - 1; i >= 0; i--) {
            play.hitFx[i].life -= dt;
            if (play.hitFx[i].life <= 0) play.hitFx.splice(i, 1);
        }

        const audErr = window.MB_MUSIC.getAudioError && window.MB_MUSIC.getAudioError();
        if (audErr) {
            play.judgeText = '⚠️ 音声読込エラー';
            play.judgeColor = '#f87171';
            play.judgeTextTimer = 1.0;
        }
        const rawSongT = window.MB_MUSIC.getSongTimeSec();
        const songT = rawSongT - (saveData.offsetMs / 1000);
        play.songTime = songT;

        const beatSec = 60 / play.activeBpm;
        const pOff = play.beatPhaseOffset || 0;
        play.beatPhase = songT >= pOff ? (((songT - pOff) / beatSec) % 1) : 0;

        const be = play.bellEvent;
        if (be && songT >= be.startTime && songT <= be.endTime) {
            play.bellActive = true;
            play.bellRemainingSec = Math.max(0, be.endTime - songT);
        } else {
            play.bellActive = false;
        }

        for (let i = 0; i < play.notes.length; i++) {
            const nt = play.notes[i];
            if (nt.completed || nt.missed) continue;

            if (nt.holding) {
                if (songT - nt.lastTickTime >= 0.14) {
                    nt.lastTickTime = songT;
                    play.score += 65;
                    play.hitFx.push({ lane: nt.lane, color: '#fde047', life: 0.16, maxLife: 0.16 });
                }
                if (songT >= nt.endTime) {
                    nt.holding = false;
                    nt.completed = true;
                    registerJudgment('perfect', nt.lane, 0, true);
                }
            } else if (!nt.judged && songT > nt.time + WIN_MISS) {
                nt.judged = true;
                nt.missed = true;
                nt.completed = true;
                registerJudgment('miss', nt.lane, WIN_MISS, false);
            }
        }

        updatePlayHud();

        // Standard mode: ALWAYS plays the whole song & checks 70% Norma at end!
        // Endless mode: survival ends when gauge reaches 0%!
        if (play.isEndless && play.soulGauge <= 0) {
            finishGameplay(false);
        } else if (rawSongT >= play.durationSec - 0.15 || (window.MB_MUSIC.isAudioEnded && window.MB_MUSIC.isAudioEnded())) {
            if (play.isEndless) {
                advanceEndlessTrack();
            } else {
                const cleared = play.soulGauge >= window.MB_CHARTS.NORMA_CLEAR_PCT;
                finishGameplay(cleared);
            }
        }
    }

    function computeAccuracy(counts) {
        const tot = counts.perfect + counts.great + counts.good + counts.miss;
        if (tot <= 0) return 100;
        const pts = counts.perfect * 100 + counts.great * 75 + counts.good * 40;
        return pts / tot;
    }

    function computeRank(acc, cleared) {
        if (!cleared) return 'F';
        if (acc >= 95) return 'SS';
        if (acc >= 90) return 'S';
        if (acc >= 82) return 'A';
        if (acc >= 70) return 'B';
        return 'C';
    }

    function finishGameplay(cleared) {
        if (!play || play.finished) return;
        play.finished = true;
        appState = 'result';
        window.MB_MUSIC.stopTrack();
        activePointers.clear();
        clearAllPadPressed();

        const acc = computeAccuracy(play.counts);
        const rank = computeRank(acc, cleared || play.isEndless);
        const isNoMiss = (cleared && !play.isEndless && play.counts.miss === 0 && play.purifiedTotal > 0);
        const isAllPerfect = (isNoMiss && play.counts.great === 0 && play.counts.good === 0);

        // Determine Crown Earned on this run!
        let crownEarned = 0;
        if (!play.isEndless && cleared) {
            crownEarned = isAllPerfect ? 3 : (isNoMiss ? 2 : 1);
        }

        // Calculate BP Reward!
        let earnedBP = play.liveBP;
        if (!play.isEndless) {
            const base = play.track.baseBP[play.diff] || 200;
            const rankMult = rank === 'SS' ? 1.45 : (rank === 'S' ? 1.25 : (rank === 'A' ? 1.10 : (rank === 'B' ? 0.95 : (cleared ? 0.80 : 0.35))));
            const crownBonus = crownEarned === 3 ? 1.35 : (crownEarned === 2 ? 1.18 : 1.0);
            earnedBP += Math.round(base * rankMult * crownBonus * play.offeringMult);
        } else {
            earnedBP = Math.max(earnedBP, Math.round(play.purifiedTotal * 2 * play.offeringMult));
        }

        if (earnedBP > 0) addBP(earnedBP);
        saveData.totalEarnedBP = (saveData.totalEarnedBP || 0) + earnedBP;

        let isNewCrown = false;
        if (play.isEndless) {
            if (play.purifiedTotal > (saveData.endlessBestNotes || 0)) saveData.endlessBestNotes = play.purifiedTotal;
            if (play.score > (saveData.endlessBestScore || 0)) saveData.endlessBestScore = play.score;
        } else if (cleared) {
            if (!saveData.clearedTracks[play.track.id]) saveData.clearedTracks[play.track.id] = {};
            saveData.clearedTracks[play.track.id][play.diff] = true;
            const key = `${play.track.id}_${play.diff}`;
            const prevCrown = saveData.crowns[key] || 0;
            if (crownEarned > prevCrown) {
                saveData.crowns[key] = crownEarned;
                isNewCrown = true;
            }
            const prev = saveData.bestScores[key];
            if (!prev || play.score > prev.score) {
                saveData.bestScores[key] = { score: play.score, rank, acc, fc: isNoMiss, ap: isAllPerfect, crown: Math.max(prevCrown, crownEarned) };
            } else {
                if (isNoMiss) prev.fc = true;
                if (isAllPerfect) prev.ap = true;
                prev.crown = Math.max(prev.crown || 0, crownEarned);
            }
        }
        persistSave();

        // Check & Award New Titles!
        const newTitles = [];
        const crownTotals = countCrownTotals();
        if (cleared && !play.isEndless) {
            unlockTitleIfNew('first_clear', newTitles);
            if (crownEarned >= 2) unlockTitleIfNew('gold_crown_1', newTitles);
            if (crownTotals.goldOrAbove >= 4) unlockTitleIfNew('gold_crown_4', newTitles);
            const core4 = window.MB_MUSIC.TRACKS.filter((t) => !t.isExternal);
            const all4 = core4.every((tr) => {
                const rec = saveData.clearedTracks[tr.id];
                return rec && (rec.easy || rec.normal || rec.hard || rec.oni);
            });
            if (all4) unlockTitleIfNew('all4_clear', newTitles);
            if (play.track.hasVocal) unlockTitleIfNew('vocal_first', newTitles);
            const bundledVocals = window.MB_MUSIC.TRACKS.filter((t) => t.hasVocal && !t.isLocalCustom);
            const clearedVocalCnt = bundledVocals.filter((tr) => {
                const rec = saveData.clearedTracks[tr.id];
                return rec && (rec.easy || rec.normal || rec.hard || rec.oni);
            }).length;
            if (clearedVocalCnt >= 6) unlockTitleIfNew('vocal_all6', newTitles);
            if (clearedVocalCnt >= 13) unlockTitleIfNew('vocal_all13', newTitles);
            if (clearedVocalCnt >= 17) unlockTitleIfNew('vocal_all17', newTitles);
            if (clearedVocalCnt >= 24) unlockTitleIfNew('vocal_all24', newTitles);
            if (bundledVocals.length > 0 && clearedVocalCnt >= bundledVocals.length) unlockTitleIfNew('vocal_all30', newTitles);
            if (play.diff === 'hard') unlockTitleIfNew('hard_clear', newTitles);
            if (play.diff === 'oni') unlockTitleIfNew('oni_clear', newTitles);
            if (play.diff === 'oni' && play.track.id === 'halloween_fudomyoo') unlockTitleIfNew('boss_oni', newTitles);
            if (rank === 'SS') unlockTitleIfNew('rank_ss', newTitles);
            if (isAllPerfect) unlockTitleIfNew('all_perfect', newTitles);
        }
        if (play.maxCombo >= 108) unlockTitleIfNew('combo_108', newTitles);
        if (play.isEndless) {
            if (play.purifiedTotal >= 108) unlockTitleIfNew('endless_108', newTitles);
            if (play.purifiedTotal >= 324) unlockTitleIfNew('endless_324', newTitles);
            if (play.purifiedTotal >= 540) unlockTitleIfNew('endless_540', newTitles);
        }

        window.MB_MUSIC.playFanfare(cleared || play.isEndless);

        // Render Taiko Crown Result Modal!
        const diffObj = window.MB_CHARTS.DIFFS.find((d) => d.id === play.diff) || window.MB_CHARTS.DIFFS[1];
        document.getElementById('res-kicker').textContent = play.isEndless
            ? `♾️ ENDLESS 108 MODE（${diffObj.label}・${play.endlessStage}曲目到達）`
            : `${play.track.title} ／ ${diffObj.icon} ${diffObj.label} (★×${play.track.diffStars[play.diff] || 4})`;

        const crownBox = document.getElementById('res-crown-showcase');
        if (crownBox) {
            if (play.isEndless) {
                crownBox.classList.add('hidden');
            } else {
                const ci = window.MB_CHARTS.getCrownInfo(crownEarned);
                crownBox.classList.remove('hidden');
                crownBox.className = `res-crown-box ${ci.cls}`;
                crownBox.innerHTML = crownEarned > 0
                    ? `<div class="rcb-ico">${ci.icon}</div>
                       <div>
                           <div class="rcb-main">${ci.label} 獲得!! ${isNewCrown ? '<span class="new-badge">NEW!</span>' : ''}</div>
                           <div class="rcb-sub">魂ゲージ ${Math.round(play.soulGauge)}%（ノルマ${window.MB_CHARTS.NORMA_CLEAR_PCT}%達成）</div>
                       </div>`
                    : `<div class="rcb-ico">💀</div>
                       <div>
                           <div class="rcb-main">ノルマ未達（王冠なし）</div>
                           <div class="rcb-sub">魂ゲージ ${Math.round(play.soulGauge)}% ／ クリアには ${window.MB_CHARTS.NORMA_CLEAR_PCT}% 以上が必要！</div>
                       </div>`;
            }
        }

        document.getElementById('res-title').textContent = play.isEndless
            ? `🥁 浄化記録：${play.purifiedTotal.toLocaleString()} ノーツ!!`
            : (cleared
                ? `${isAllPerfect ? '🌈 全良・完全成仏!!' : (isNoMiss ? '👑 ノーミス・フルコンボ!!' : '🥈 ノルマクリア!!')}（ランク ${rank}）`
                : '💦 演奏終了（もう一度チャレンジ！）');

        const titleBonus = newTitles.reduce((a, t) => a + t.bonusBP, 0);
        const totalGain = earnedBP + titleBonus;
        const banner = document.getElementById('res-bp-banner');
        banner.className = `res-banner ${(cleared || play.isEndless) ? 'win' : 'lose'}`;
        banner.innerHTML = `💰 獲得お布施BP：<b>+${totalGain.toLocaleString()} BP</b>（お布施倍率 ×${play.offeringMult.toFixed(2)} 反映済！）`;

        document.getElementById('res-stats-grid').innerHTML = `
            <div class="rs-box"><span>スコア</span><b>${play.score.toLocaleString()}</b></div>
            <div class="rs-box"><span>精度</span><b>${acc.toFixed(1)}%</b></div>
            <div class="rs-box"><span>最大コンボ</span><b>${play.maxCombo}</b></div>
            <div class="rs-box"><span style="color:#fde047;">成仏 (PERF)</span><b>${play.counts.perfect}</b></div>
            <div class="rs-box"><span style="color:#38bdf8;">悟り (GREAT)</span><b>${play.counts.great}</b></div>
            <div class="rs-box"><span style="color:#f87171;">煩悩/雑念</span><b>${play.counts.good} / ${play.counts.miss}</b></div>
        `;

        // Result-Screen Real-Play Timing Diagnostics & 1-Tap Offset Sync!
        const timingBox = document.getElementById('res-timing-box');
        if (timingBox) {
            const deltas = (play.hitDeltasMs || []).slice().sort((a, b) => a - b);
            if (deltas.length >= 6) {
                const mid = Math.floor(deltas.length / 2);
                const medMs = deltas.length % 2 === 1 ? deltas[mid] : (deltas[mid - 1] + deltas[mid]) * 0.5;
                const rMed = Math.round(medMs);
                const dirTxt = Math.abs(rMed) <= 6 ? '✨ ジャスト!!' : (rMed < 0 ? '早め (FAST傾向)' : '遅め (SLOW傾向)');
                const suggested = Math.max(-200, Math.min(200, Math.round((saveData.offsetMs + medMs) / 5) * 5));
                const canFix = (Math.abs(rMed) >= 8 && suggested !== saveData.offsetMs);
                timingBox.classList.remove('hidden');
                timingBox.innerHTML = `
                    <div class="rt-row">
                        <span>🎯 今回の平均タイミング：<b>${rMed >= 0 ? '+' : ''}${rMed}ms</b>（${dirTxt}）</span>
                        ${canFix ? `<button type="button" id="btn-apply-play-offset" class="rt-fix-btn" onclick="MB_APP.applySuggestedOffset(${suggested})">音ズレを ${suggested >= 0 ? '+' : ''}${suggested}ms に自動補正</button>` : '<span style="color:#86efac;font-weight:900;">👌 音ズレ良好!</span>'}
                    </div>
                `;
            } else {
                timingBox.classList.add('hidden');
            }
        }

        const tBox = document.getElementById('res-new-titles');
        if (newTitles.length > 0) {
            tBox.classList.remove('hidden');
            tBox.innerHTML = `<div style="font-size:11px;font-weight:900;color:#fde047;margin-bottom:5px;">🏆 新規称号獲得 ＆ ボーナスBP支給!!</div>`
                + newTitles.map((t) => `<div class="new-title-row"><span>${t.icon} <b>${t.name}</b></span><span style="color:#4ade80;font-weight:900;">+${t.bonusBP.toLocaleString()} BP</span></div>`).join('');
        } else {
            tBox.classList.add('hidden');
        }

        const diffBtn = document.getElementById('btn-res-diff');
        if (diffBtn) diffBtn.classList.toggle('hidden', !!play.isEndless);

        document.getElementById('result-overlay').classList.remove('hidden');
        refreshBpDisplay();
    }

    function updatePlayHud() {
        if (!play) return;
        const tEl = document.getElementById('play-track-lbl');
        if (tEl) {
            const diffObj = window.MB_CHARTS.DIFFS.find((d) => d.id === play.diff);
            tEl.textContent = play.isEndless
                ? `♾️ ${play.endlessStage}曲目 ${play.track.title.slice(0, 12)}`
                : `${diffObj ? diffObj.icon : ''}${play.track.title}`;
        }
        const sEl = document.getElementById('play-score-lbl');
        if (sEl) sEl.textContent = `${play.score.toLocaleString()}pt`;

        const pEl = document.getElementById('play-pure-lbl');
        if (pEl) pEl.textContent = play.isEndless ? `🔔 ${play.purifiedTotal}浄化` : `🔥 ${play.combo}C`;

        const fill = document.getElementById('tension-fill');
        const txt = document.getElementById('tension-txt');
        const pct = Math.round(play.soulGauge);
        const passedNorma = !play.isEndless && pct >= window.MB_CHARTS.NORMA_CLEAR_PCT;
        if (fill) {
            fill.style.width = `${pct}%`;
            if (play.isEndless) {
                fill.style.background = pct >= 60 ? 'linear-gradient(90deg, #a855f7, #fde047)' : (pct >= 30 ? '#f97316' : '#ef4444');
            } else {
                fill.style.background = passedNorma
                    ? 'linear-gradient(90deg, #f97316, #fde047, #4ade80)'
                    : 'linear-gradient(90deg, #7e22ce, #38bdf8)';
            }
        }
        if (txt) {
            txt.textContent = play.isEndless
                ? `⚡ ${pct}%`
                : (passedNorma ? `🔥 魂 ${pct}% CLEAR!` : `魂 ${pct}% / 70%`);
        }
        updateLyricsBar();
    }

    function clearAllPadPressed() {
        for (let l = 0; l < 4; l++) {
            const p = document.getElementById(`pad-l${l}`);
            if (p) p.classList.remove('pressed');
            if (play && play.laneDown) play.laneDown[l] = false;
        }
    }

    function updateLyricsBar() {
        const bar = document.getElementById('lyrics-bar');
        const curEl = document.getElementById('lyrics-cur');
        const nxtEl = document.getElementById('lyrics-nxt');
        if (!bar || !curEl || !nxtEl) return;
        if (!play || !play.track || !play.track.hasVocal || !play.track.lyrics || !play.track.lyrics.length) {
            if (!bar.classList.contains('hidden')) {
                bar.classList.add('hidden');
                syncStageCanvas();
            }
            return;
        }
        const wasHidden = bar.classList.contains('hidden');
        bar.classList.remove('hidden');
        if (wasHidden) syncStageCanvas();

        const beatSec = 60 / (play.activeBpm || 124);
        const curBeat = play.songTime / beatSec;
        const info = window.MB_MUSIC.getActiveLyric(play.track, curBeat, play.songTime);
        const curTxt = (info && info.current) ? info.current.text : '';
        const nxtTxt = (info && info.next) ? info.next.text : '';

        if (curTxt !== lastLyricCur) {
            lastLyricCur = curTxt;
            curEl.textContent = curTxt || (nxtTxt ? `♪ ${nxtTxt}` : '');
            curEl.classList.toggle('waiting', !curTxt);
        }
        if (nxtTxt !== lastLyricNxt) {
            lastLyricNxt = nxtTxt;
            nxtEl.textContent = (curTxt && nxtTxt) ? `NEXT: ${nxtTxt}` : '';
        }
    }

    // =========================================================================
    // 4. Canvas Sizing & Multi-Touch / Keyboard Binding
    // =========================================================================
    function syncStageCanvas() {
        const cv = document.getElementById('stageCanvas');
        const wrap = document.getElementById('stage-wrap');
        if (!cv || !wrap) return false;
        const sw = Math.floor(wrap.clientWidth);
        const sh = Math.floor(wrap.clientHeight);
        if (sw < 20 || sh < 20) return false;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const pw = Math.round(sw * dpr);
        const ph = Math.round(sh * dpr);
        if (cv.width !== pw || cv.height !== ph || canvasCssW !== sw || canvasCssH !== sh) {
            cv.width = pw;
            cv.height = ph;
            canvasCssW = sw;
            canvasCssH = sh;
            canvasDpr = dpr;
        }
        // Align bottom 4 tap pads directly beneath the 4 falling highway lanes!
        const pads = document.getElementById('lane-pads');
        if (pads && window.MB_RENDER && window.MB_RENDER.getHighwayMetrics) {
            const m = window.MB_RENDER.getHighwayMetrics(sw, sh);
            const hwPx = Math.max(Math.min(sw - 8, 280), Math.min(sw - 8, Math.round(m.botHalfW * 2)));
            pads.style.setProperty('--pads-w', `${hwPx}px`);
        }
        return true;
    }

    function computeLiveBeatRole(songT) {
        if (!play) return 'kick';
        const baseBpm = (play.activeBpm || 124) / (play.speedMult || 1.0);
        const beatSec = 60 / Math.max(40, baseBpm);
        const beatPos = (songT - (play.beatPhaseOffset || 0)) / beatSec;
        const nearestQ = Math.round(beatPos);
        if (Math.abs(beatPos - nearestQ) <= 0.22) {
            const q = ((nearestQ % 4) + 4) % 4;
            return (q === 0 || q === 2) ? 'kick' : 'snare';
        }
        return 'hat';
    }

    function updatePadLabels() {
        const kit = window.MB_MUSIC && window.MB_MUSIC.resolveHitKit ? window.MB_MUSIC.resolveHitKit(play && play.track) : 'rock';
        const meta = {
            rock:    ['🎸', 'ロック'],
            jazz:    ['🎷', 'ジャズ'],
            rnb:     ['🌙', 'R&B'],
            electro: ['⚡', 'エレクトロ'],
            taiko:   ['🏯', '和太鼓'],
            arcade:  ['✨', 'タップ'],
            off:     ['🎵', '静音']
        }[kit] || ['🥁', 'ドラム'];
        const keys = ['D/1', 'F/2', 'J/3', 'K/4'];
        for (let l = 0; l < 4; l++) {
            const p = document.getElementById(`pad-l${l}`);
            if (p) p.innerHTML = `${meta[0]} ${l + 1}<span class="pad-sub">${meta[1]} (${keys[l]})</span>`;
        }
    }

    // =========================================================================
    // 5-Second Auto-Calibration (Web Audio 120 BPM Metronome -> Median Offset ms)
    // =========================================================================
    const CALIB_BEAT_SEC = 0.500; // 120 BPM
    const CALIB_TARGET_TAPS = 8;
    let calib = null;

    function startCalibrationSession() {
        stopPreview();
        window.MB_MUSIC.init();
        const startCtxT = window.MB_MUSIC.getCtxTime() + 0.35;
        calib = {
            active: true,
            startT: startCtxT,
            nextBeatIdx: 0,
            diffsMs: [],
            measuredMs: null,
            timerId: null,
            rafId: null
        };
        const pump = () => {
            if (!calib || !calib.active) return;
            const nowT = window.MB_MUSIC.getCtxTime();
            while (calib.startT + calib.nextBeatIdx * CALIB_BEAT_SEC < nowT + 0.16) {
                const bt = calib.startT + calib.nextBeatIdx * CALIB_BEAT_SEC;
                window.MB_MUSIC.playMetronomeClick(calib.nextBeatIdx % 4 === 0, bt);
                calib.nextBeatIdx++;
            }
        };
        calib.timerId = setInterval(pump, 25);
        pump();

        const anim = () => {
            if (!calib || !calib.active) return;
            const nowT = window.MB_MUSIC.getCtxTime();
            const rel = (nowT - calib.startT) / CALIB_BEAT_SEC;
            const dot = document.getElementById('calib-beat-dot');
            if (dot) {
                if (rel >= 0) {
                    const frac = rel - Math.floor(rel);
                    const pulse = Math.pow(1 - frac, 3.0);
                    dot.style.transform = `scale(${(1 + pulse * 0.45).toFixed(3)})`;
                    dot.style.boxShadow = `0 0 ${Math.round(10 + pulse * 26)}px rgba(253,224,71,${(0.35 + pulse * 0.65).toFixed(2)})`;
                } else {
                    dot.style.transform = 'scale(0.95)';
                }
            }
            calib.rafId = requestAnimationFrame(anim);
        };
        calib.rafId = requestAnimationFrame(anim);
        renderCalibrationUi('🎵 「ピッ・ポッ・ポッ・ポッ」に合わせて 8回タップしてください！');
    }

    function stopCalibrationSession() {
        if (!calib) return;
        calib.active = false;
        if (calib.timerId) clearInterval(calib.timerId);
        if (calib.rafId) cancelAnimationFrame(calib.rafId);
        calib = null;
    }

    function recordCalibrationTap() {
        if (!calib || !calib.active) return;
        const tapT = window.MB_MUSIC.getSpeakerCtxTime ? window.MB_MUSIC.getSpeakerCtxTime() : window.MB_MUSIC.getCtxTime();
        window.MB_MUSIC.playHitSfx('perfect', 0, false, 'arcade');
        const btn = document.getElementById('calib-tap-pad');
        if (btn) {
            btn.classList.add('pressed');
            setTimeout(() => btn.classList.remove('pressed'), 85);
        }
        if (tapT < calib.startT - 0.15) return;
        const nearestIdx = Math.round((tapT - calib.startT) / CALIB_BEAT_SEC);
        const nearestT = calib.startT + nearestIdx * CALIB_BEAT_SEC;
        const diffMs = (tapT - nearestT) * 1000;
        if (Math.abs(diffMs) > 230) return;

        calib.diffsMs.push(diffMs);
        if (calib.diffsMs.length >= CALIB_TARGET_TAPS) {
            const usable = calib.diffsMs.slice(2).sort((a, b) => a - b);
            const mid = Math.floor(usable.length / 2);
            const med = usable.length % 2 === 1 ? usable[mid] : (usable[mid - 1] + usable[mid]) * 0.5;
            const snapped = Math.max(-200, Math.min(200, Math.round(med / 5) * 5));
            calib.measuredMs = snapped;
            if (calib.timerId) { clearInterval(calib.timerId); calib.timerId = null; }
            if (calib.rafId) { cancelAnimationFrame(calib.rafId); calib.rafId = null; }
            renderCalibrationUi(`✅ 測定完了!! おすすめ音ズレ値：${snapped >= 0 ? '+' : ''}${snapped}ms`);
        } else {
            const sign = diffMs >= 0 ? '+' : '';
            renderCalibrationUi(`タップ ${calib.diffsMs.length} / ${CALIB_TARGET_TAPS}（今回 ${sign}${Math.round(diffMs)}ms）`);
        }
    }

    function renderCalibrationUi(statusMsg) {
        const st = document.getElementById('calib-status');
        const prog = document.getElementById('calib-progress');
        const applyBtn = document.getElementById('calib-apply-btn');
        const tapBtn = document.getElementById('calib-tap-pad');
        if (st) st.textContent = statusMsg || '';
        const cnt = calib ? calib.diffsMs.length : 0;
        if (prog) {
            prog.innerHTML = Array.from({ length: CALIB_TARGET_TAPS }, (_, i) =>
                `<span class="cal-pip ${i < cnt ? 'on' : ''}"></span>`
            ).join('');
        }
        const done = !!(calib && calib.measuredMs !== null);
        if (applyBtn) {
            applyBtn.disabled = !done;
            applyBtn.textContent = done
                ? `✅ ${calib.measuredMs >= 0 ? '+' : ''}${calib.measuredMs}ms を適用する`
                : '✅ 測定完了後に適用できます';
        }
        if (tapBtn) {
            tapBtn.disabled = done;
            tapBtn.textContent = done ? '🎉 8回測定完了！' : `🥁 リズムに合わせてタップ!! (${cnt}/${CALIB_TARGET_TAPS})`;
        }
    }

    function bindInputs() {
        for (let l = 0; l < 4; l++) {
            const pad = document.getElementById(`pad-l${l}`);
            if (!pad) continue;
            let lastTouchAt = 0;
            pad.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastTouchAt = performance.now();
                for (let i = 0; i < e.changedTouches.length; i++) activePointers.set(`t_${e.changedTouches[i].identifier}`, l);
                onLanePress(l);
            }, { passive: false });
            const endPadTouch = (e) => {
                if (e.cancelable) e.preventDefault();
                lastTouchAt = performance.now();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const key = `t_${e.changedTouches[i].identifier}`;
                    const ln = activePointers.get(key);
                    activePointers.delete(key);
                    if (ln !== undefined) onLaneRelease(ln);
                }
            };
            pad.addEventListener('touchend', endPadTouch, { passive: false });
            pad.addEventListener('touchcancel', endPadTouch, { passive: false });

            pad.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastTouchAt < 500) return;
                e.preventDefault();
                activePointers.set(`p_${e.pointerId}`, l);
                try { pad.setPointerCapture(e.pointerId); } catch (_) {}
                onLanePress(l);
            });
            const endPadPtr = (e) => {
                if (e.pointerType === 'touch') return;
                const key = `p_${e.pointerId}`;
                const ln = activePointers.get(key);
                if (ln !== undefined) { activePointers.delete(key); onLaneRelease(ln); }
            };
            pad.addEventListener('pointerup', endPadPtr);
            pad.addEventListener('pointercancel', endPadPtr);
        }

        const cv = document.getElementById('stageCanvas');
        if (cv) {
            let lastCvTouch = 0;
            cv.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastCvTouch = performance.now();
                const rect = cv.getBoundingClientRect();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    const nx = (tc.clientX - rect.left) / Math.max(1, rect.width);
                    const lane = window.MB_RENDER.clientNormXToLane(nx, canvasCssW, canvasCssH);
                    activePointers.set(`cv_${tc.identifier}`, lane);
                    onLanePress(lane);
                }
            }, { passive: false });
            const endCvTouch = (e) => {
                if (e.cancelable) e.preventDefault();
                lastCvTouch = performance.now();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const key = `cv_${e.changedTouches[i].identifier}`;
                    const ln = activePointers.get(key);
                    activePointers.delete(key);
                    if (ln !== undefined) onLaneRelease(ln);
                }
            };
            cv.addEventListener('touchend', endCvTouch, { passive: false });
            cv.addEventListener('touchcancel', endCvTouch, { passive: false });

            cv.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastCvTouch < 500) return;
                e.preventDefault();
                const rect = cv.getBoundingClientRect();
                const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
                const lane = window.MB_RENDER.clientNormXToLane(nx, canvasCssW, canvasCssH);
                activePointers.set(`cvp_${e.pointerId}`, lane);
                onLanePress(lane);
            });
            const endCvPtr = (e) => {
                if (e.pointerType === 'touch') return;
                const key = `cvp_${e.pointerId}`;
                const ln = activePointers.get(key);
                if (ln !== undefined) { activePointers.delete(key); onLaneRelease(ln); }
            };
            cv.addEventListener('pointerup', endCvPtr);
            cv.addEventListener('pointercancel', endCvPtr);
        }

        const keyMap = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        const heldKeys = new Set();
        const calPad = document.getElementById('calib-tap-pad');
        if (calPad) {
            let lastCalTouch = 0;
            calPad.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastCalTouch = performance.now();
                recordCalibrationTap();
            }, { passive: false });
            calPad.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastCalTouch < 450) return;
                e.preventDefault();
                recordCalibrationTap();
            });
        }

        window.addEventListener('keydown', (e) => {
            if (calib && calib.active && calib.measuredMs === null) {
                if (e.code === 'Space' || keyMap[e.code] !== undefined) {
                    e.preventDefault();
                    recordCalibrationTap();
                }
                return;
            }
            if (appState !== 'playing') return;
            const ln = keyMap[e.code];
            if (ln === undefined || heldKeys.has(e.code)) return;
            e.preventDefault();
            heldKeys.add(e.code);
            onLanePress(ln);
        });
        window.addEventListener('keyup', (e) => {
            const ln = keyMap[e.code];
            if (ln === undefined) return;
            heldKeys.delete(e.code);
            onLaneRelease(ln);
        });
    }

    function tickLoop(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        if ((appState === 'playing' || appState === 'result') && play) {
            if (appState === 'playing') stepGameplay(dt);
            const cv = document.getElementById('stageCanvas');
            if (cv && syncStageCanvas()) {
                const ctx = cv.getContext('2d', { alpha: false });
                if (ctx) window.MB_RENDER.render(ctx, canvasCssW, canvasCssH, play, canvasDpr);
            }
        }
        requestAnimationFrame(tickLoop);
    }

    // =========================================================================
    // 5. Public App Controls (window.MB_APP)
    // =========================================================================
    window.MB_APP = {
        setTab(tab) {
            activeTab = tab;
            if (tab !== 'songs') stopPreview();
            window.MB_MUSIC.playUiClick(760);
            renderMenu();
        },
        triggerLocalFilePicker(bindTrackId) {
            const inp = document.getElementById('local-audio-input');
            if (!inp) return;
            inp.dataset.bindId = bindTrackId || '';
            inp.value = '';
            inp.click();
        },
        async onLocalAudioPicked(fileList) {
            if (!fileList || !fileList.length) return;
            const file = fileList[0];
            const inp = document.getElementById('local-audio-input');
            const bindId = (inp && inp.dataset.bindId) ? inp.dataset.bindId : '';
            try {
                const tr = await window.MB_MUSIC.registerLocalAudioFile(file, bindId || null);
                selectedTrackId = tr.id;
                songStep = 'diff';
                startPreviewFor(tr.id);
                renderMenu();
            } catch (err) {
                alert('音声ファイルの読み込みに失敗しました（MP3 / WAV / M4A形式をお試しください）。');
            }
        },
        async deleteLocalTrack(trackId) {
            if (!confirm('保存しているボーカル曲をリストから削除しますか？')) return;
            if (previewTrackId === trackId) stopPreview();
            await window.MB_MUSIC.removeLocalTrack(trackId);
            if (selectedTrackId === trackId) {
                selectedTrackId = window.MB_MUSIC.TRACKS[0].id;
                songStep = 'select';
            }
            window.MB_MUSIC.playUiClick(520);
            renderMenu();
        },
        setFilter(flt) {
            songFilter = flt;
            window.MB_MUSIC.playUiClick(780);
            renderSongSelectStep();
        },
        openDifficultySelect(trackId) {
            selectedTrackId = trackId;
            songStep = 'diff';
            window.MB_MUSIC.playUiClick(840);
            // Background-decode vocal MP3 into Web Audio AudioBuffer so Start is instant & 0-drift!
            const trObj = window.MB_MUSIC.TRACKS.find((t) => t.id === trackId);
            if (trObj && trObj.isExternal && window.MB_MUSIC.hasPrebakedData(trObj) && window.MB_MUSIC.preloadBufferOnly) {
                window.MB_MUSIC.preloadBufferOnly(trObj);
            }
            // Automatically preview the chosen track on the difficulty screen just like Taiko!
            startPreviewFor(trackId);
            renderMenu();
        },
        backToSongSelect() {
            songStep = 'select';
            stopPreview();
            window.MB_MUSIC.playUiClick(640);
            renderMenu();
        },
        selectDifficulty(diffId) {
            if (selectedDiff === diffId) {
                // Double-tap on already-selected difficulty card starts immediately!
                startGameplay(selectedTrackId, selectedDiff, false);
                return;
            }
            selectedDiff = diffId;
            window.MB_MUSIC.playUiClick(860);
            renderDiffSelectStep();
        },
        startSelectedSong() {
            if (!selectedTrackId) selectedTrackId = window.MB_MUSIC.TRACKS[0].id;
            startGameplay(selectedTrackId, selectedDiff, false);
        },
        adjustSpeed(delta) {
            saveData.hiSpeed = Math.round(Math.max(0.8, Math.min(2.6, saveData.hiSpeed + delta)) * 10) / 10;
            persistSave();
            window.MB_MUSIC.playUiClick(delta > 0 ? 840 : 660);
            renderDiffSelectStep();
        },
        adjustOffset(deltaMs) {
            saveData.offsetMs = Math.max(-200, Math.min(200, saveData.offsetMs + deltaMs));
            persistSave();
            window.MB_MUSIC.playUiClick(740);
            renderDiffSelectStep();
        },
        openCalibration() {
            const ov = document.getElementById('calib-overlay');
            if (ov) ov.classList.remove('hidden');
            startCalibrationSession();
        },
        retryCalibration() {
            stopCalibrationSession();
            startCalibrationSession();
        },
        applyCalibration() {
            if (!calib || calib.measuredMs === null) return;
            saveData.offsetMs = calib.measuredMs;
            persistSave();
            stopCalibrationSession();
            const ov = document.getElementById('calib-overlay');
            if (ov) ov.classList.add('hidden');
            window.MB_MUSIC.playUiClick(920);
            renderDiffSelectStep();
        },
        closeCalibration() {
            stopCalibrationSession();
            const ov = document.getElementById('calib-overlay');
            if (ov) ov.classList.add('hidden');
            window.MB_MUSIC.playUiClick(620);
        },
        cycleHitKit() {
            const kits = window.MB_MUSIC.HIT_KITS || [];
            if (!kits.length) return;
            const idx = kits.findIndex((k) => k.id === saveData.hitKit);
            const nxt = kits[(idx + 1) % kits.length];
            saveData.hitKit = nxt.id;
            window.MB_MUSIC.setHitKit(saveData.hitKit);
            persistSave();
            const tr = window.MB_MUSIC.TRACKS.find((t) => t.id === selectedTrackId);
            window.MB_MUSIC.testHitSfx(null, tr);
            renderDiffSelectStep();
        },
        toggleHitSyncMode() {
            saveData.hitSyncMode = (saveData.hitSyncMode === 'just') ? 'live' : 'just';
            if (window.MB_MUSIC.setHitSyncMode) window.MB_MUSIC.setHitSyncMode(saveData.hitSyncMode);
            persistSave();
            window.MB_MUSIC.playUiClick(saveData.hitSyncMode === 'just' ? 920 : 720);
            renderDiffSelectStep();
        },
        applySuggestedOffset(valMs) {
            saveData.offsetMs = Math.max(-200, Math.min(200, Math.round(Number(valMs) || 0)));
            persistSave();
            window.MB_MUSIC.playUiClick(940);
            const btn = document.getElementById('btn-apply-play-offset');
            if (btn) {
                btn.disabled = true;
                btn.textContent = `✅ ${saveData.offsetMs >= 0 ? '+' : ''}${saveData.offsetMs}ms を適用済み!`;
            }
        },
        adjustHitSfxVol(deltaPct) {
            saveData.hitSfxVol = Math.max(0, Math.min(100, saveData.hitSfxVol + deltaPct));
            window.MB_MUSIC.setHitSfxVol(saveData.hitSfxVol / 100);
            persistSave();
            const tr = window.MB_MUSIC.TRACKS.find((t) => t.id === selectedTrackId);
            if (saveData.hitSfxVol > 0) window.MB_MUSIC.playHitSfx('perfect', 1, false, null, tr);
            renderDiffSelectStep();
        },
        testHitSound() {
            const tr = window.MB_MUSIC.TRACKS.find((t) => t.id === selectedTrackId);
            window.MB_MUSIC.testHitSfx(null, tr);
        },
        togglePreview(trackId) {
            if (previewTrackId === trackId) {
                stopPreview();
            } else {
                startPreviewFor(trackId);
            }
            renderMenu();
        },
        startEndless() {
            startGameplay(null, selectedDiff, true);
        },
        retryPlay() {
            if (!play) return;
            startGameplay(play.track.id, play.diff, play.isEndless);
        },
        returnToDiffSelect() {
            const trId = play ? play.track.id : selectedTrackId;
            window.MB_MUSIC.stopTrack();
            appState = 'menu';
            play = null;
            activePointers.clear();
            activeTab = 'songs';
            songStep = 'diff';
            selectedTrackId = trId || window.MB_MUSIC.TRACKS[0].id;
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            window.MB_MUSIC.playUiClick(680);
            renderMenu();
        },
        returnToMenu() {
            window.MB_MUSIC.stopTrack();
            stopPreview();
            appState = 'menu';
            play = null;
            activePointers.clear();
            activeTab = 'songs';
            songStep = 'select';
            document.getElementById('play-view').classList.add('hidden');
            document.getElementById('result-overlay').classList.add('hidden');
            document.getElementById('menu-view').classList.remove('hidden');
            window.MB_MUSIC.playUiClick(640);
            renderMenu();
        },
        buyOfferingUpgrade() {
            const lv = saveData.offeringLv;
            if (lv >= 5) return;
            const nxt = window.MB_CHARTS.OFFERING_UPGRADES[lv];
            if (!nxt || getBP() < nxt.cost) return;
            addBP(-nxt.cost);
            saveData.offeringLv = lv + 1;
            persistSave();
            window.MB_MUSIC.playFanfare(true);
            if (saveData.offeringLv >= 5) {
                const got = unlockTitleIfNew('max_offering');
                const toast = document.getElementById('offering-toast');
                if (got && toast) {
                    toast.textContent = `🏆 称号『${got.icon} ${got.name}』獲得!! ボーナス +${got.bonusBP.toLocaleString()} BP!!`;
                    toast.classList.remove('hidden');
                }
            }
            renderMenu();
        },
        equipTitle(titleId) {
            if (!saveData.unlockedTitles.includes(titleId)) return;
            saveData.equippedTitle = titleId;
            persistSave();
            window.MB_MUSIC.playUiClick(880);
            renderMenu();
        },
        toggleMute() {
            const m = window.MB_MUSIC.toggleMute();
            const b = document.getElementById('btn-mute');
            if (b) b.textContent = m ? '🔇 音OFF' : '🔊 音ON';
        },
        goHub()  { stopPreview(); window.MB_MUSIC.stopTrack(); window.location.href = '../hub.html'; },
        goMain() { stopPreview(); window.MB_MUSIC.stopTrack(); window.location.href = '../../index.html'; }
    };

    window.addEventListener('beforeunload', () => {
        stopPreview();
        if (window.MB_MUSIC) window.MB_MUSIC.stopTrack();
    });

    window.addEventListener('DOMContentLoaded', async () => {
        if (!isMokugyoUnlocked()) {
            document.getElementById('lock-overlay').classList.remove('hidden');
            return;
        }
        saveData = loadSave();
        if (window.MB_MUSIC) {
            if (window.MB_MUSIC.setHitKit) window.MB_MUSIC.setHitKit(saveData.hitKit);
            if (window.MB_MUSIC.setHitSyncMode) window.MB_MUSIC.setHitSyncMode(saveData.hitSyncMode);
            if (window.MB_MUSIC.setHitSfxVol) window.MB_MUSIC.setHitSfxVol(saveData.hitSfxVol / 100);
        }
        try {
            if (window.MB_MUSIC && window.MB_MUSIC.restoreSavedLocalTracks) {
                await window.MB_MUSIC.restoreSavedLocalTracks();
            }
        } catch (_) {}
        selectedTrackId = window.MB_MUSIC.TRACKS[0].id;
        const unlockOnce = () => {
            if (window.MB_MUSIC) window.MB_MUSIC.init();
            window.removeEventListener('touchstart', unlockOnce);
            window.removeEventListener('pointerdown', unlockOnce);
        };
        window.addEventListener('touchstart', unlockOnce, { passive: true });
        window.addEventListener('pointerdown', unlockOnce, { passive: true });
        bindInputs();
        window.addEventListener('resize', () => { if (appState === 'playing' || appState === 'result') syncStageCanvas(); });
        window.addEventListener('orientationchange', () => {
            setTimeout(() => { if (appState === 'playing' || appState === 'result') syncStageCanvas(); }, 120);
            setTimeout(() => { if (appState === 'playing' || appState === 'result') syncStageCanvas(); }, 340);
        });
        window.addEventListener('blur', () => {
            activePointers.clear();
            clearAllPadPressed();
        });
        renderMenu();
        requestAnimationFrame(tickLoop);
    });
})();
