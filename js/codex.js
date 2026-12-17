'use strict';
/**
 * BACK ALLEY BRAWL 2D — Phase 2: キャラ図鑑（推し戦績）＆ 隠し乱入「噂ボード」 (js/codex.js)
 * - 📖 キャラ図鑑：全ファイターの顔ポートレート一覧、絞り込みタブ、拡大立ち姿アニメ、全技リスト、キャラ別戦績
 * - 🚨 噂ボード：全11体の隠し乱入キャラを発生ステージ順に掲載、撃破率バー、赤い撃破済スタンプ、図鑑詳細ジャンプ
 * - ES Modules不使用（file:// / GitHub Pages両対応）
 */
(function (root) {
    const INTRUSION_BOARD_SPEC = [
        { id: 'aiki',       stage: 'S5〜',       badge: '📱 S5〜' },
        { id: 'bitbraver',  stage: 'S7〜',       badge: '👾 S7〜' },
        { id: 'mofumofu',   stage: 'S8〜',       badge: '🎀 S8〜' },
        { id: 'musashi',    stage: 'S10〜',      badge: '⚔️ S10〜' },
        { id: 'kouramaru',  stage: 'S11〜',      badge: '🐢 S11〜' },
        { id: 'hellshred',  stage: 'S12〜',      badge: '🎸 S12〜' },
        { id: 'kurogane',   stage: 'S14〜',      badge: '🎖️ S14〜' },
        { id: 'error98',    stage: 'S16〜',      badge: '💻 S16〜' },
        { id: 'father',     stage: 'S18〜',      badge: '✝️ S18〜' },
        { id: 'cinemanoir', stage: 'S20〜',      badge: '🎞️ S20〜' },
        { id: 'azazel',     stage: '魔王撃破直後', badge: '🪽 魔王後' }
    ];

    const BADGE_STYLE_MAP = {
        HIGH:  'bg-sky-400 text-black',
        MID:   'bg-amber-400 text-black',
        LOW:   'bg-emerald-400 text-black',
        BREAK: 'bg-fuchsia-400 text-black',
        SUPER: 'bg-rose-400 text-white'
    };

    let codexFilter = 'all'; // 'all' | 'normal' | 'boss' | 'intrusion'
    let codexSelectedId = 'ryuji';
    let codexAnimId = null;
    let codexAnimFrame = 0;
    let codexPreviewFighter = null;
    let codexFitCache = {};
    let codexMeasureCanvas = null;

    function computeFallbackCodexFit(id, w, h) {
        const gY = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
        const isGiant = ['maou', 'venus', 'abyss', 'helios', 'dragon'].includes(id) ||
            (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isGiant(id));
        const isTall = ['tyrant', 'father', 'azazel', 'kurogane', 'locker404'].includes(id);
        const fScale = isGiant ? 0.34 : (isTall ? 0.44 : 0.56);
        return {
            scale: fScale,
            tx: w * 0.5,
            ty: h * 0.90 - gY * fScale
        };
    }

    function measureCodexFighterFit(fighter, id, unlocked, w, h) {
        const key = `${id}_${unlocked ? 1 : 0}_${w}x${h}`;
        if (codexFitCache[key]) return codexFitCache[key];

        const fallback = computeFallbackCodexFit(id, w, h);
        try {
            if (!codexMeasureCanvas && typeof document !== 'undefined') {
                codexMeasureCanvas = document.createElement('canvas');
                codexMeasureCanvas.width = 560;
                codexMeasureCanvas.height = 560;
            }
            if (!codexMeasureCanvas || !codexMeasureCanvas.getContext) {
                codexFitCache[key] = fallback;
                return fallback;
            }
            const mw = codexMeasureCanvas.width;
            const mh = codexMeasureCanvas.height;
            const mctx = codexMeasureCanvas.getContext('2d', { willReadFrequently: true });
            if (!mctx) {
                codexFitCache[key] = fallback;
                return fallback;
            }

            const gY = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
            const originX = mw * 0.5;
            const originY = 445;

            mctx.clearRect(0, 0, mw, mh);
            mctx.save();
            mctx.translate(originX, originY - gY);
            if (!unlocked && typeof drawLockedFighterSilhouette === 'function') {
                drawLockedFighterSilhouette(mctx, fighter, 0);
            } else if (typeof renderFighter === 'function') {
                renderFighter(fighter, mctx);
            }
            mctx.restore();

            const data = mctx.getImageData(0, 0, mw, mh).data;
            let minX = mw, minY = mh, maxX = -1, maxY = -1;
            for (let y = 0; y < mh; y += 2) {
                const rowOff = y * mw * 4;
                for (let x = 0; x < mw; x += 2) {
                    if (data[rowOff + x * 4 + 3] > 20) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }

            if (maxX > minX && maxY > minY) {
                // Convert measured pixel bounds back into fighter-world coords (where x=0, foot=gY)
                const worldMinX = minX - originX;
                const worldMaxX = maxX - originX;
                const worldMinY = (minY - originY) + gY;
                const worldMaxY = Math.max(gY + 8, (maxY - originY) + gY);
                const bboxW = Math.max(60, worldMaxX - worldMinX);
                const bboxH = Math.max(90, worldMaxY - worldMinY);

                const padX = 14;
                const padTop = 12;
                const padBot = 14;
                const availW = Math.max(40, w - padX * 2);
                const availH = Math.max(40, h - padTop - padBot);

                const fitScale = Math.max(0.24, Math.min(0.68, availW / bboxW, availH / bboxH));
                const bboxCenterX = (worldMinX + worldMaxX) * 0.5;
                const bboxCenterY = (worldMinY + worldMaxY) * 0.5;
                const targetCenterY = padTop + availH * 0.52;

                const fit = {
                    scale: fitScale,
                    tx: (w * 0.5) - bboxCenterX * fitScale,
                    ty: targetCenterY - bboxCenterY * fitScale
                };
                codexFitCache[key] = fit;
                return fit;
            }
        } catch (e) {}

        codexFitCache[key] = fallback;
        return fallback;
    }

    function isCodexCharUnlocked(charId) {
        if (!charId) return false;
        if (typeof isPasscodeOnlyChar === 'function' && isPasscodeOnlyChar(charId)) {
            return !!(typeof isSecretPassUnlocked !== 'undefined' && isSecretPassUnlocked) ||
                !!(typeof vsUnlocked !== 'undefined' && vsUnlocked[charId]) ||
                !!(typeof challengeUnlocked !== 'undefined' && challengeUnlocked[charId]);
        }
        return !!(typeof vsUnlocked !== 'undefined' && vsUnlocked[charId]) ||
            !!(typeof challengeUnlocked !== 'undefined' && challengeUnlocked[charId]);
    }

    function getCodexCategory(id) {
        if (typeof getCharFilterCategory === 'function') return getCharFilterCategory(id);
        if (typeof isIntrusionCharId === 'function' && isIntrusionCharId(id)) return 'intrusion';
        if (['maou', 'venus', 'abyss', 'helios', 'matron'].includes(id)) return 'boss';
        return 'normal';
    }

    function makeDummyFighter(id) {
        try {
            if (typeof Fighter === 'function') {
                const f = new Fighter(id, true);
                f.x = 0;
                f.y = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
                f.facing = 1;
                f.state = 'idle';
                return f;
            }
        } catch (e) {}
        return {
            id,
            name: (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[id]) || id,
            hp: 1000,
            maxHp: 1000,
            meter: 0,
            state: 'idle',
            facing: 1,
            x: 0,
            y: 456,
            animTime: 0,
            customState: {}
        };
    }

    function drawSilhouettePortrait(ctx, size, isIntrusion) {
        ctx.save();
        const bg = ctx.createLinearGradient(0, 0, 0, size);
        bg.addColorStop(0, isIntrusion ? '#240710' : '#0f172a');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);

        // Dark mysterious bust silhouette
        ctx.fillStyle = '#090d18';
        ctx.strokeStyle = isIntrusion ? 'rgba(244, 63, 94, 0.55)' : 'rgba(100, 116, 139, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(size * 0.5, size * 0.36, size * 0.19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(size * 0.5, size * 0.88, size * 0.34, size * 0.30, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Question mark
        ctx.fillStyle = isIntrusion ? '#fb7185' : '#94a3b8';
        ctx.font = `900 ${Math.round(size * 0.44)}px "Black Ops One", "Noto Sans JP", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', size * 0.5, size * 0.52);
        ctx.restore();
    }

    function renderMiniPortraitCanvas(canvasEl, charId, unlocked, isIntrusion) {
        if (!canvasEl || !canvasEl.getContext) return;
        const c = canvasEl.getContext('2d');
        const size = canvasEl.width || 56;
        c.clearRect(0, 0, size, size);
        if (!unlocked) {
            drawSilhouettePortrait(c, size, isIntrusion);
            return;
        }
        try {
            const f = makeDummyFighter(charId);
            if (typeof drawHudFighterPortrait === 'function') {
                drawHudFighterPortrait(c, f, 2, 2, size - 4, true);
            } else if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(charId)) {
                BABCharRegistry.drawPortrait(c, f, 2, 2, size - 4, true);
            }
        } catch (e) {
            drawSilhouettePortrait(c, size, false);
        }
    }

    function stopCodexPreviewAnim() {
        if (codexAnimId) {
            cancelAnimationFrame(codexAnimId);
            codexAnimId = null;
        }
    }

    function startCodexPreviewAnim() {
        stopCodexPreviewAnim();
        const previewCanvas = document.getElementById('codex-detail-canvas');
        if (!previewCanvas || !previewCanvas.getContext) return;

        const id = codexSelectedId;
        const unlocked = isCodexCharUnlocked(id);
        codexPreviewFighter = makeDummyFighter(id);
        codexPreviewFighter.x = 0;
        codexPreviewFighter.y = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
        codexPreviewFighter.facing = 1;
        codexAnimFrame = 0;
        const fit = measureCodexFighterFit(codexPreviewFighter, id, unlocked, previewCanvas.width, previewCanvas.height);

        const loop = () => {
            const modal = document.getElementById('encyclopedia-modal');
            if (!modal || modal.classList.contains('hidden')) {
                codexAnimId = null;
                return;
            }
            const c = previewCanvas.getContext('2d');
            const w = previewCanvas.width;
            const h = previewCanvas.height;
            c.clearRect(0, 0, w, h);

            // Stylized arena backdrop
            const bg = c.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, unlocked ? '#0f172a' : '#14060d');
            bg.addColorStop(0.75, '#090d16');
            bg.addColorStop(1, '#020617');
            c.fillStyle = bg;
            c.fillRect(0, 0, w, h);

            // Floor spotlight
            const spot = c.createRadialGradient(w * 0.5, h * 0.86, 6, w * 0.5, h * 0.86, w * 0.45);
            spot.addColorStop(0, unlocked ? 'rgba(56, 189, 248, 0.28)' : 'rgba(244, 63, 94, 0.22)');
            spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = spot;
            c.beginPath();
            c.ellipse(w * 0.5, h * 0.86, w * 0.45, 18, 0, 0, Math.PI * 2);
            c.fill();

            codexAnimFrame++;
            if (codexPreviewFighter) {
                codexPreviewFighter.animTime = codexAnimFrame;
                c.save();
                c.translate(fit.tx, fit.ty);
                c.scale(fit.scale, fit.scale);
                try {
                    if (!unlocked && typeof drawLockedFighterSilhouette === 'function') {
                        drawLockedFighterSilhouette(c, codexPreviewFighter, codexAnimFrame);
                    } else if (typeof renderFighter === 'function') {
                        renderFighter(codexPreviewFighter, c);
                    }
                } catch (e) {}
                c.restore();
            }

            codexAnimId = requestAnimationFrame(loop);
        };

        codexAnimId = requestAnimationFrame(loop);
    }

    function setCodexFilter(filterKey) {
        if (!['all', 'normal', 'boss', 'intrusion'].includes(filterKey)) return;
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        codexFilter = filterKey;
        renderCodexGrid();
    }

    function selectCodexCharacter(charId) {
        if (!charId) return;
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        codexSelectedId = charId;
        renderCodexGrid(true);
        renderCodexDetail();
        startCodexPreviewAnim();
    }

    function renderCodexGrid(keepScroll) {
        const gridEl = document.getElementById('codex-char-grid');
        if (!gridEl || typeof ALL_CHAR_IDS === 'undefined') return;
        const prevScroll = keepScroll ? gridEl.scrollTop : 0;

        const counts = { all: ALL_CHAR_IDS.length, normal: 0, boss: 0, intrusion: 0 };
        let totalUnlocked = 0;
        ALL_CHAR_IDS.forEach(id => {
            const cat = getCodexCategory(id);
            counts[cat] = (counts[cat] || 0) + 1;
            if (isCodexCharUnlocked(id)) totalUnlocked++;
        });

        // Update progress bar & count
        const pct = Math.round((totalUnlocked / Math.max(1, ALL_CHAR_IDS.length)) * 100);
        const sumEl = document.getElementById('encyclopedia-unlock-summary');
        const barEl = document.getElementById('codex-progress-bar');
        if (sumEl) sumEl.textContent = `🔓 解放率 ${pct}% (${totalUnlocked} / ${ALL_CHAR_IDS.length} 体)`;
        if (barEl) barEl.style.width = `${pct}%`;

        // Update filter tab buttons
        const tabLabels = {
            all: `すべて(${counts.all})`,
            normal: `通常(${counts.normal})`,
            boss: `ボス(${counts.boss})`,
            intrusion: `隠し乱入(${counts.intrusion})`
        };
        ['all', 'normal', 'boss', 'intrusion'].forEach(k => {
            const b = document.getElementById('codex-tab-' + k);
            if (!b) return;
            b.textContent = tabLabels[k];
            b.className = (codexFilter === k)
                ? 'py-1 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-black bg-sky-500 text-black shadow cursor-pointer whitespace-nowrap truncate'
                : 'py-1 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer whitespace-nowrap truncate';
        });

        const visibleIds = ALL_CHAR_IDS.filter(id => codexFilter === 'all' || getCodexCategory(id) === codexFilter);
        if (!visibleIds.includes(codexSelectedId) && visibleIds.length > 0) {
            codexSelectedId = visibleIds[0];
        }

        gridEl.innerHTML = visibleIds.map(id => {
            const unlocked = isCodexCharUnlocked(id);
            const isSel = (id === codexSelectedId);
            const meta = (typeof CHAR_CARD_META !== 'undefined' && CHAR_CARD_META[id]) || { name: id, role: '' };
            const nameText = unlocked ? (meta.name || id) : '？？？';
            const isIntr = (getCodexCategory(id) === 'intrusion');
            const borderCls = isSel
                ? 'border-sky-400 bg-sky-950/85 ring-2 ring-sky-400/50'
                : (unlocked
                    ? 'border-zinc-700 bg-zinc-900/90 hover:border-zinc-500'
                    : (isIntr ? 'border-rose-900/70 bg-zinc-950/90 opacity-75' : 'border-zinc-800 bg-zinc-950/90 opacity-70'));
            return `<button type="button" onclick="selectCodexCharacter('${id}')" class="p-1.5 rounded-xl border-2 ${borderCls} flex flex-col items-center gap-1 cursor-pointer transition-all active:scale-95">
                <canvas id="codex-thumb-${id}" width="52" height="52" class="w-12 h-12 sm:w-13 sm:h-13 rounded-lg bg-zinc-950 flex-shrink-0"></canvas>
                <div class="text-[9.5px] font-black ${unlocked ? 'text-white' : 'text-zinc-500'} truncate w-full text-center leading-tight">${nameText}</div>
            </button>`;
        }).join('');

        // Draw mini portrait canvases
        visibleIds.forEach(id => {
            const el = document.getElementById('codex-thumb-' + id);
            renderMiniPortraitCanvas(el, id, isCodexCharUnlocked(id), getCodexCategory(id) === 'intrusion');
        });

        if (keepScroll) gridEl.scrollTop = prevScroll;
    }

    function renderCodexDetail() {
        const id = codexSelectedId;
        const unlocked = isCodexCharUnlocked(id);
        const meta = (typeof CHAR_CARD_META !== 'undefined' && CHAR_CARD_META[id]) || { role: '', name: id, desc: '', color: 'text-sky-300' };
        const regDef = (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id)) ? BABCharRegistry.get(id) : null;
        const archMeta = (typeof getCharacterArchetypeMeta === 'function') ? getCharacterArchetypeMeta(id) : { shortLabel: '🥊 近接', label: 'ストライカー' };
        const stat = (typeof getCharStat === 'function') ? getCharStat(id) : { uses: 0, wins: 0, maxCombo: 0, maxDamage: 0 };

        const roleEl = document.getElementById('codex-detail-role');
        const nameEl = document.getElementById('codex-detail-name');
        const archEl = document.getElementById('codex-detail-arch');
        const descEl = document.getElementById('codex-detail-desc');
        const statsEl = document.getElementById('codex-detail-stats');
        const movesEl = document.getElementById('codex-detail-moves');
        const trainBtn = document.getElementById('codex-btn-practice');

        if (!unlocked) {
            const rumor = (typeof getCharRumorHint === 'function') ? getCharRumorHint(id) : '解放条件を満たすと出現します';
            if (roleEl) {
                roleEl.textContent = getCodexCategory(id) === 'intrusion' ? '🚨 UNCONFIRMED INTRUDER' : '🔒 SECRET FIGHTER';
                roleEl.className = 'text-[10px] font-black text-rose-400';
            }
            if (nameEl) nameEl.textContent = '？？？';
            if (archEl) archEl.textContent = '🔒 未解放';
            if (descEl) descEl.textContent = `💬 噂のヒント：${rumor}`;
            if (statsEl) {
                statsEl.innerHTML = `<div class="col-span-4 text-center py-2 text-[11px] font-bold text-zinc-500">解放するとキャラ別戦績が記録・閲覧できます</div>`;
            }
            if (movesEl) {
                movesEl.innerHTML = `<div class="text-center py-4 text-xs font-bold text-zinc-500">🔒 技データは解放後に閲覧できます</div>`;
            }
            if (trainBtn) trainBtn.classList.add('hidden');
            return;
        }

        if (roleEl) {
            roleEl.textContent = meta.role || 'FIGHTER';
            roleEl.className = 'text-[10px] font-black ' + (meta.color || 'text-amber-300');
        }
        if (nameEl) nameEl.textContent = meta.name || id;
        if (archEl) archEl.textContent = archMeta.shortLabel || '🥊 ファイター';

        const fullDesc = (regDef && regDef.summary) ? regDef.summary : (meta.desc || '');
        if (descEl) descEl.textContent = fullDesc;

        const winRate = stat.uses > 0 ? Math.round((stat.wins / stat.uses) * 100) : 0;
        if (statsEl) {
            statsEl.innerHTML = `
                <div class="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-center">
                    <div class="text-[9px] text-zinc-400 font-bold">出撃数</div>
                    <div class="text-xs sm:text-sm font-black text-sky-300">${stat.uses}</div>
                </div>
                <div class="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-center">
                    <div class="text-[9px] text-zinc-400 font-bold">勝利 (勝率)</div>
                    <div class="text-xs sm:text-sm font-black text-amber-300">${stat.wins}<span class="text-[9px] text-zinc-400 ml-0.5">(${winRate}%)</span></div>
                </div>
                <div class="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-center">
                    <div class="text-[9px] text-zinc-400 font-bold">最大コンボ</div>
                    <div class="text-xs sm:text-sm font-black text-rose-300">${stat.maxCombo} HIT</div>
                </div>
                <div class="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-center">
                    <div class="text-[9px] text-zinc-400 font-bold">単発最大</div>
                    <div class="text-xs sm:text-sm font-black text-emerald-300">${stat.maxDamage}</div>
                </div>
            `;
        }

        if (movesEl) {
            const rows = (typeof buildMoveGuide === 'function') ? buildMoveGuide(id) : [];
            if (rows.length === 0) {
                movesEl.innerHTML = '<div class="text-xs text-zinc-400 py-2">技データなし</div>';
            } else {
                movesEl.innerHTML = rows.map(r => {
                    const bCls = BADGE_STYLE_MAP[r.badge] || 'bg-zinc-600 text-white';
                    return `<div class="flex items-center gap-1.5 py-1 border-b border-zinc-800/80 text-[10px] sm:text-[11px]">
                        <span class="px-1.5 py-0.5 rounded font-black text-[9px] flex-shrink-0 ${bCls}">${r.badge}</span>
                        <span class="text-sky-300 font-bold whitespace-nowrap flex-shrink-0">${r.cmd}</span>
                        <span class="flex-1 min-w-0 truncate font-bold text-zinc-100">${r.name}</span>
                        <span class="text-amber-300 font-black whitespace-nowrap flex-shrink-0">${r.damage}${r.knockdown ? '↓' : ''}</span>
                    </div>`;
                }).join('');
            }
        }

        if (trainBtn) {
            trainBtn.classList.remove('hidden');
            trainBtn.onclick = () => {
                closeEncyclopediaModal();
                if (typeof selectedP1Id !== 'undefined') selectedP1Id = id;
                if (typeof gameMode !== 'undefined') gameMode = 'training';
                if (typeof launchMatchCore === 'function') launchMatchCore();
            };
        }
    }

    function openEncyclopediaModal(focusCharId) {
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        if (focusCharId && typeof ALL_CHAR_IDS !== 'undefined' && ALL_CHAR_IDS.includes(focusCharId)) {
            codexFilter = 'all';
            codexSelectedId = focusCharId;
        } else if (typeof ALL_CHAR_IDS !== 'undefined' && !ALL_CHAR_IDS.includes(codexSelectedId)) {
            codexSelectedId = 'ryuji';
        }
        const modal = document.getElementById('encyclopedia-modal');
        if (modal) modal.classList.remove('hidden');
        renderCodexGrid(false);
        renderCodexDetail();
        startCodexPreviewAnim();
    }

    function closeEncyclopediaModal() {
        stopCodexPreviewAnim();
        const modal = document.getElementById('encyclopedia-modal');
        if (modal) modal.classList.add('hidden');
    }

    // =========================================================================
    // 🚨 隠し乱入「噂ボード」(INTRUDER BOARD)
    // =========================================================================
    function openRumorBoardModal() {
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        const list = INTRUSION_BOARD_SPEC.filter(item =>
            typeof ALL_CHAR_IDS === 'undefined' || ALL_CHAR_IDS.includes(item.id)
        );
        const clearedCount = list.filter(item => isCodexCharUnlocked(item.id)).length;
        const pct = Math.round((clearedCount / Math.max(1, list.length)) * 100);

        const sumEl = document.getElementById('rumor-unlock-summary');
        const barEl = document.getElementById('rumor-progress-bar');
        if (sumEl) {
            sumEl.textContent = clearedCount >= list.length
                ? `👑 隠し乱入 全${list.length}体 完全制覇!! (100%)`
                : `🚨 隠し乱入 撃破率：${clearedCount} / ${list.length} 体 (${pct}%)`;
        }
        if (barEl) barEl.style.width = `${pct}%`;

        const listEl = document.getElementById('rumor-preview-list');
        if (listEl) {
            listEl.innerHTML = list.map(item => {
                const known = isCodexCharUnlocked(item.id);
                const meta = (typeof CHAR_CARD_META !== 'undefined' && CHAR_CARD_META[item.id]) || { name: item.id, role: '🚨 乱入者', color: 'text-rose-300' };
                const hint = (typeof getCharRumorHint === 'function') ? getCharRumorHint(item.id) : '路地裏の噂を収集中…';
                const cardCls = known
                    ? 'bg-gradient-to-br from-emerald-950/60 via-zinc-950/95 to-zinc-900 border-emerald-500/70'
                    : 'bg-gradient-to-br from-rose-950/35 via-zinc-950/95 to-zinc-950 border-rose-800/60';
                return `<div class="rumor-card relative p-3 rounded-xl border-2 ${cardCls} flex items-start gap-2.5 shadow-lg h-auto">
                    <canvas id="rumor-thumb-${item.id}" width="54" height="54" class="w-[54px] h-[54px] rounded-lg bg-zinc-950 border ${known ? 'border-emerald-400/70' : 'border-rose-700/60'} flex-shrink-0"></canvas>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-1.5 flex-wrap pr-16">
                            <span class="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[9.5px] font-black text-amber-300 whitespace-nowrap">${item.badge}</span>
                            <span class="text-xs sm:text-sm font-black ${known ? 'text-white' : 'text-rose-300'} break-words">${known ? meta.name : '？？？'}</span>
                        </div>
                        <p class="text-[11px] sm:text-xs ${known ? 'text-zinc-200' : 'text-amber-100/95'} mt-1.5 leading-relaxed break-words whitespace-normal">
                            ${known ? (meta.role + ' — ' + (meta.desc || '')) : ('💬 噂：' + hint)}
                        </p>
                        ${known ? `<div class="mt-2"><button type="button" onclick="jumpFromRumorToCodex('${item.id}')" class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-black text-[10px] cursor-pointer active:scale-95">📖 図鑑で詳細を見る</button></div>` : ''}
                    </div>
                    ${known ? `<div class="pointer-events-none select-none absolute top-2 right-2 rotate-6 border-2 border-rose-500 text-rose-300 bg-rose-950/90 px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider shadow">撃破済 CLEAR</div>` : ''}
                </div>`;
            }).join('');

            list.forEach(item => {
                const el = document.getElementById('rumor-thumb-' + item.id);
                renderMiniPortraitCanvas(el, item.id, isCodexCharUnlocked(item.id), true);
            });
        }

        const modal = document.getElementById('rumor-board-modal');
        if (modal) modal.classList.remove('hidden');
    }

    function closeRumorBoardModal() {
        const modal = document.getElementById('rumor-board-modal');
        if (modal) modal.classList.add('hidden');
    }

    function jumpFromRumorToCodex(charId) {
        closeRumorBoardModal();
        openEncyclopediaModal(charId);
    }

    root.BABCodex = {
        openEncyclopediaModal,
        closeEncyclopediaModal,
        openRumorBoardModal,
        closeRumorBoardModal,
        setCodexFilter,
        selectCodexCharacter,
        jumpFromRumorToCodex
    };
    root.openEncyclopediaModal = openEncyclopediaModal;
    root.closeEncyclopediaModal = closeEncyclopediaModal;
    root.openRumorBoardModal = openRumorBoardModal;
    root.closeRumorBoardModal = closeRumorBoardModal;
    root.setCodexFilter = setCodexFilter;
    root.selectCodexCharacter = selectCodexCharacter;
    root.jumpFromRumorToCodex = jumpFromRumorToCodex;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
