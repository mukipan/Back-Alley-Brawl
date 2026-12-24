'use strict';
/**
 * BACK ALLEY BRAWL 2D — Phase 2: キャラ図鑑（推し戦績）＆ 隠し乱入「噂ボード」 (js/codex.js)
 * - 📖 キャラ図鑑：全ファイターの顔ポートレート一覧、絞り込みタブ、拡大立ち姿アニメ、全技リスト、キャラ別戦績
 * - 🚨 噂ボード：全11体の隠し乱入キャラを発生ステージ順に掲載、撃破率バー、赤い撃破済スタンプ、図鑑詳細ジャンプ
 * - ES Modules不使用（file:// / GitHub Pages両対応）
 */
(function (root) {
    const INTRUSION_BOARD_LOOP1 = [
        { id: 'aiki',       stage: 'S5〜',       badge: '📱 S5〜' },
        { id: 'bitbraver',  stage: 'S7〜',       badge: '👾 S7〜' },
        { id: 'mofumofu',   stage: 'S8〜',       badge: '🎀 S8〜' },
        { id: 'musashi',    stage: 'S10〜',      badge: '⚔️ S10〜' },
        { id: 'kouramaru',  stage: 'S11〜',      badge: '🐢 S11〜' },
        { id: 'hellshred',  stage: 'S12〜',      badge: '🎸 S12〜' },
        { id: 'kurogane',   stage: 'S14〜',      badge: '🎖️ S14〜' },
        { id: 'karin',      stage: 'S15〜',      badge: '🍜 S15〜' },
        { id: 'error98',    stage: 'S16〜',      badge: '💻 S16〜' },
        { id: 'sachiko',    stage: 'S17〜',      badge: '🛍️ S17〜' },
        { id: 'father',     stage: 'S18〜',      badge: '✝️ S18〜' },
        { id: 'tanaka',     stage: 'S19〜',      badge: '💼 S19〜' },
        { id: 'cinemanoir', stage: 'S20〜',      badge: '🎞️ S20〜' },
        { id: 'melo',       stage: 'S21〜',      badge: '🎤 S21〜' },
        { id: 'mira',       stage: 'S23〜',      badge: '📸 S23〜' },
        { id: 'azazel',     stage: '魔王撃破直後', badge: '🪽 魔王後' }
    ];

    const INTRUSION_BOARD_LOOP2 = [
        { id: 'masaki',     stage: '裏S6〜',      badge: '⚾ 裏S6〜' },
        { id: 'matryona',   stage: '裏S9〜',      badge: '🪆 裏S9〜' },
        { id: 'drgenom',    stage: '裏S12〜',     badge: '🩺 裏S12〜' },
        { id: 'circusjoker', stage: '裏S14〜',    badge: '🎪 裏S14〜' },
        { id: 'mokugyo',    stage: '裏S16〜',     badge: '🔔 裏S16〜' },
        { id: 'puppetmaestro', stage: '裏S18〜',  badge: '🎭 裏S18〜' },
        { id: 'manhole',    stage: '裏S20〜',     badge: '🕳️ 裏S20〜' },
        { id: 'roulettequeen', stage: '裏S21〜',  badge: '🎰 裏S21〜' },
        { id: 'kanibbean',  stage: '裏S23〜',     badge: '🦀 裏S23〜' },
        { id: 'zeta00',     stage: '裏S25〜',     badge: '👽 裏S25〜' },
        { id: 'kokuryu',    stage: '裏STAGE 28',  badge: '🐉 裏S28ボス' },
        { id: 'senju',      stage: '裏S28黒龍(無傷)', badge: '🙏 裏S28無傷' },
        { id: 'hyakki',     stage: 'サバ50無傷',     badge: '👹 サバ50無傷' }
    ];

    let rumorBoardTab = 'loop1'; // 'loop1' | 'loop2'

    const BADGE_STYLE_MAP = {
        HIGH:  'bg-sky-400 text-black',
        MID:   'bg-amber-400 text-black',
        LOW:   'bg-emerald-400 text-black',
        BREAK: 'bg-fuchsia-400 text-black',
        SUPER: 'bg-rose-400 text-white'
    };

    let codexFilter = 'all'; // 'all' | 'normal' | 'boss' | 'intrusion'
    let codexSelectedId = 'ryuji';
    let codexPinchMode = false;
    let codexAnimId = null;
    let codexAnimFrame = 0;
    let codexPreviewFighter = null;
    let codexFitCache = {};
    let codexMeasureCanvas = null;

    function getCodexPinchBadgeLabel(id) {
        const map = {
            aiki: '🐟 出目金MAX',
            gigapump: '💪 パンプ巨大化',
            drgenom: '🩺 狂気＆キメラMAX',
            kokuryu: '🐉 龍神覚醒',
            masaki: '⚾ 九回裏ツーアウト',
            matryona: '🪆 第5形態・極小＆外殻4体',
            mokugyo: '🔥👹 背後・不動明王顕現',
            manhole: '🐊 蒸気暴発＆下水道ワニ',
            kanibbean: '🔥🦀 沸騰キャプテン覚醒',
            zeta00: '🛸🚨 臨界観測・マザーシップ襲来',
            senju: '🔥🙏 阿修羅開眼・紅蓮千手',
            amaterasu: '☀️🔥 天岩戸・アンコール覚醒',
            hyakki: '👹🌕 逢魔が時・大百鬼覚醒',
            drpest: '🐦‍⬛🩸 トリアージ・オペ (6腕吸収)',
            megamart: '🛒🔥 棚卸し・閉店大暴走',
            bsodzero: '💻⚠ FATAL EXCEPTION覚醒',
            vulcan: '🌋🔥 極熱ロウリュ大噴火覚醒',
            hakuryu: '🐉✨ 真・白龍覇王覚醒',
            sanpachi: '🚨 赤ランプ強制終了・黄金ハリセン',
            yamakage: '🚨 モザイク崩壊・山霧モード',
            unko: '🔥👁️👃 デカ目＆巨大鼻MAX (Lv.4)',
            drkirameki: '✨🌈 黄金比オーバードーズ覚醒',
            brokerleak: '🕵️🚨 ダークウェブ完全公開覚醒',
            circusjoker: '🎪🔥 笑顔崩壊・ファイヤーサーカス',
            puppetmaestro: '🎭🔴 主客逆転・呪いの木偶覚醒',
            ringmaster: '🎩🔥 閉園拒否・地獄の団長モード',
            roulettequeen: '👑🎰 VIP女帝モード覚醒',
            eldorado: '👑💰 黄金郷完全顕現覚醒',
            kinokobaa: '🍄💢 激おこクレーマー大暴走',
            darkunko: '👹🚨 最終異形・第3形態(4本腕化け物)',
            vargos: '🐉🔥 真・滅界魔竜 覚醒形態',
            mother_kinoko: '🍄💀 終末菌界・パンデミック覚醒',
            tanaka: '🔥 24:00 有給覚醒',
            kouramaru: '🐢 甲羅大破（露出）'
        };
        return map[id] || '💢 ピンチ姿 (HP10%)';
    }

    function applyCodexPinchState(fighter, id, pinch) {
        if (!fighter) return;
        const maxHp = Math.max(100, Number(fighter.maxHp) || 1000);
        if (!pinch) {
            fighter.hp = maxHp;
            fighter.displayHp = maxHp;
            fighter.isLowHpPinch = false;
            fighter.isInvisible = false;
            if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id)) {
                BABCharRegistry.runOnReset(fighter);
            }
            return;
        }
        const pinchHp = Math.max(1, Math.round(maxHp * 0.10));
        fighter.hp = pinchHp;
        fighter.displayHp = pinchHp;
        fighter.isLowHpPinch = true;
        fighter.isInvisible = false; // 図鑑では透明で消えずにピンチ姿を見られるように維持

        const cs = fighter.customState || (fighter.customState = {});
        if (id === 'kokuryu') {
            cs.awakened = true;
            cs.stanceActive = false;
        } else if (id === 'masaki') {
            cs.clutchNinth = true;
            cs.strikes = 2;
        } else if (id === 'drgenom') {
            cs.rage = 100;
            cs.injectFlash = 0;
        } else if (id === 'tanaka') {
            cs.overtimeMins = 360;
            cs.overtimeMax = true;
        } else if (id === 'kouramaru') {
            cs.shellHp = 0;
            cs.shellBroken = true;
        } else if (id === 'matryona') {
            cs.forcedStage = 4;
            cs.lastStage = 4;
        } else if (id === 'mokugyo') {
            cs.myooAwakened = true;
            cs.bonnou = 108;
        } else if (id === 'manhole') {
            cs.steamOverdrive = true;
        } else if (id === 'kanibbean') {
            cs.boiledAwakened = true;
            cs.gold = 1000;
        } else if (id === 'zeta00') {
            cs.mothershipAwakened = true;
        } else if (id === 'senju') {
            cs.asuraAwakened = true;
        } else if (id === 'amaterasu') {
            cs.encoreAwakened = true;
            cs.faith = 100;
        } else if (id === 'hyakki') {
            cs.oumaAwakened = true;
        } else if (id === 'drpest') {
            cs.triageAwakened = true;
        } else if (id === 'megamart') {
            cs.closingAwakened = true;
        } else if (id === 'bsodzero') {
            cs.fatalAwakened = true;
        } else if (id === 'vulcan') {
            cs.eruptionAwakened = true;
            cs.magmaHeat = 100;
        } else if (id === 'hakuryu') {
            cs.hakuryuAwakened = true;
        } else if (id === 'sanpachi') {
            cs.redLampAwakened = true;
            cs.heat = 100;
        } else if (id === 'yamakage') {
            cs.fogAwakened = true;
        } else if (id === 'unko') {
            cs.forcedSwellLv = 4;
        } else if (id === 'drkirameki') {
            cs.goldenAwakened = true;
        } else if (id === 'brokerleak') {
            cs.leakAwakened = true;
            cs.scanStage = 3;
            cs.spreadTimer = 480;
        } else if (id === 'circusjoker') {
            cs.psychoAwakened = true;
            cs.lastRollLabel = '🎁 超レア箱!!';
        } else if (id === 'puppetmaestro') {
            cs.roleReversed = true;
        } else if (id === 'ringmaster') {
            cs.ringAwakened = true;
            cs.hoopBoostBuffTimer = 240;
        } else if (id === 'roulettequeen') {
            cs.vipAwakened = true;
            cs.rouletteColor = 'green';
            cs.rouletteTimer = 360;
            cs.allInReady = true;
        } else if (id === 'eldorado') {
            cs.goldAwakened = true;
            cs.treasureStacks = 5;
        } else if (id === 'kinokobaa') {
            cs.kinokoAwakened = true;
            cs.mutterText = 'ほんま勘弁してぇな💢';
        } else if (id === 'darkunko') {
            cs.forcedForm = 3;
            cs.form2Announced = true;
            cs.form3Announced = true;
        } else if (id === 'vargos') {
            cs.forcedForm = 2;
            cs.dragonAwakened = true;
        } else if (id === 'mother_kinoko') {
            cs.pandemicAwakened = true;
            cs.mutterText = 'もう堪忍袋の緒が切れたわぁぁ!!💢';
        }
    }

    function syncCodexPinchToggleUI(unlocked) {
        const wrap = document.getElementById('codex-pose-toggle-wrap');
        const btnNorm = document.getElementById('codex-btn-normal');
        const btnPinch = document.getElementById('codex-btn-pinch');
        const cv = document.getElementById('codex-detail-canvas');
        const activePinch = !!(unlocked && codexPinchMode);

        if (wrap) wrap.classList.toggle('hidden', !unlocked);
        if (btnNorm) {
            btnNorm.className = !activePinch
                ? 'py-1 px-1 rounded-lg text-[9.5px] sm:text-[10px] font-black bg-sky-500 text-black shadow cursor-pointer whitespace-nowrap'
                : 'py-1 px-1 rounded-lg text-[9.5px] sm:text-[10px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer whitespace-nowrap';
        }
        if (btnPinch) {
            btnPinch.className = activePinch
                ? 'py-1 px-1 rounded-lg text-[9.5px] sm:text-[10px] font-black bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow cursor-pointer whitespace-nowrap'
                : 'py-1 px-1 rounded-lg text-[9.5px] sm:text-[10px] font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer whitespace-nowrap';
        }
        if (cv) {
            cv.classList.toggle('border-rose-500', activePinch);
            cv.classList.toggle('border-zinc-700', !activePinch);
        }
    }

    function setCodexPinchMode(isPinch) {
        const next = !!isPinch;
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        codexPinchMode = next;
        syncCodexPinchToggleUI(isCodexCharUnlocked(codexSelectedId));
        startCodexPreviewAnim();
    }

    function toggleCodexPinchMode() {
        setCodexPinchMode(!codexPinchMode);
    }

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

    function measureCodexFighterFit(fighter, id, unlocked, pinch, w, h) {
        const key = `${id}_${unlocked ? 1 : 0}_${pinch ? 1 : 0}_${w}x${h}`;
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
        if (['maou', 'venus', 'abyss', 'helios', 'matron', 'amaterasu', 'hyakki', 'drpest', 'megamart', 'bsodzero', 'vulcan', 'hakuryu', 'brokerleak', 'ringmaster', 'eldorado'].includes(id)) return 'boss';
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
        const activePinch = !!(unlocked && codexPinchMode);
        codexPreviewFighter = makeDummyFighter(id);
        codexPreviewFighter.x = 0;
        codexPreviewFighter.y = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
        codexPreviewFighter.facing = 1;
        applyCodexPinchState(codexPreviewFighter, id, activePinch);
        codexAnimFrame = 0;
        const fit = measureCodexFighterFit(codexPreviewFighter, id, unlocked, activePinch, previewCanvas.width, previewCanvas.height);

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

            // Stylized arena backdrop (pinch mode adds tense crimson vignette)
            const bg = c.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, !unlocked ? '#14060d' : (activePinch ? '#2a0913' : '#0f172a'));
            bg.addColorStop(0.75, activePinch ? '#16070d' : '#090d16');
            bg.addColorStop(1, '#020617');
            c.fillStyle = bg;
            c.fillRect(0, 0, w, h);

            // Floor spotlight
            const spot = c.createRadialGradient(w * 0.5, h * 0.86, 6, w * 0.5, h * 0.86, w * 0.45);
            spot.addColorStop(0, !unlocked ? 'rgba(244, 63, 94, 0.22)' : (activePinch ? 'rgba(244, 63, 94, 0.36)' : 'rgba(56, 189, 248, 0.28)'));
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

            // ピンチモード中はキャンバス上部に形態バッジを表示
            if (activePinch) {
                const badgeTxt = getCodexPinchBadgeLabel(id);
                c.save();
                c.fillStyle = 'rgba(136, 19, 55, 0.90)';
                c.strokeStyle = '#fb7185';
                c.lineWidth = 1.4;
                c.beginPath();
                c.roundRect(8, 6, w - 16, 19, 6);
                c.fill();
                c.stroke();
                c.fillStyle = '#fef08a';
                c.font = '900 10px "Noto Sans JP", sans-serif';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText(badgeTxt, w * 0.5, 16, w - 24);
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
        const aikiPassiveEl = document.getElementById('codex-aiki-passive-box');
        const statsEl = document.getElementById('codex-detail-stats');
        const movesEl = document.getElementById('codex-detail-moves');
        const trainBtn = document.getElementById('codex-btn-practice');
        syncCodexPinchToggleUI(unlocked);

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
            if (aikiPassiveEl) { aikiPassiveEl.innerHTML = ''; aikiPassiveEl.classList.add('hidden'); }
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
        if (aikiPassiveEl) {
            if (id === 'aiki') {
                const shUnlocked = (typeof isAikiShurabaMentalUnlocked === 'function' && isAikiShurabaMentalUnlocked());
                const shOn = shUnlocked && (typeof aikiShurabaMentalEnabled === 'undefined' || !!aikiShurabaMentalEnabled);
                aikiPassiveEl.classList.remove('hidden');
                aikiPassiveEl.innerHTML = shUnlocked
                    ? `<div class="p-2 rounded-xl bg-rose-950/55 border ${shOn ? 'border-rose-400/80' : 'border-zinc-700'} flex flex-wrap items-center justify-between gap-2">
                        <div class="min-w-0 flex-1">
                            <div class="text-[10.5px] font-black ${shOn ? 'text-rose-200' : 'text-zinc-400'}">🔥 専用強化『修羅場メンタル』 ${shOn ? '【ON】' : '【OFF】'}</div>
                            <div class="text-[9.5px] text-zinc-300 leading-snug">総合Lv+20(最大120)・ゲージ+15%・特盛5倍デミグラス鍋・腫れLv.1開始（※フリー対戦除く）</div>
                        </div>
                        <button type="button" onclick="toggleAikiShurabaMental()" class="px-2.5 py-1 rounded-lg font-black text-[10.5px] cursor-pointer active:scale-95 whitespace-nowrap ${shOn ? 'bg-gradient-to-r from-rose-500 to-amber-400 text-black shadow' : 'bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-300'}">${shOn ? '🔥 ON → OFFにする' : '⚪ OFF → ONにする'}</button>
                    </div>`
                    : `<div class="p-2 rounded-xl bg-zinc-900/90 border border-zinc-700 text-[10px] font-bold text-zinc-400">🔒 専用強化『修羅場メンタル』：シナリオ第7弾『AIKI外伝』全5話クリアで解禁（解放後ここでON/OFF切替可能）</div>`;
            } else {
                aikiPassiveEl.innerHTML = '';
                aikiPassiveEl.classList.add('hidden');
            }
        }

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
        codexPinchMode = false;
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
    function setRumorBoardTab(tabKey) {
        if (tabKey !== 'loop1' && tabKey !== 'loop2') return;
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        rumorBoardTab = tabKey;
        renderRumorBoardContent();
    }

    function renderRumorBoardContent() {
        const list1 = INTRUSION_BOARD_LOOP1.filter(item => typeof ALL_CHAR_IDS === 'undefined' || ALL_CHAR_IDS.includes(item.id));
        const list2 = INTRUSION_BOARD_LOOP2.filter(item => typeof ALL_CHAR_IDS === 'undefined' || ALL_CHAR_IDS.includes(item.id));
        const c1 = list1.filter(item => isCodexCharUnlocked(item.id)).length;
        const c2 = list2.filter(item => isCodexCharUnlocked(item.id)).length;

        const t1 = document.getElementById('rumor-tab-loop1');
        const t2 = document.getElementById('rumor-tab-loop2');
        const loop2Open = (typeof isChallengeLoop2Unlocked === 'function' && isChallengeLoop2Unlocked());
        if (t1) {
            t1.textContent = `🚨 1周目（表）の噂 (${c1}/${list1.length})`;
            t1.className = rumorBoardTab === 'loop1'
                ? 'py-1.5 px-2 rounded-xl text-[11px] sm:text-xs font-black bg-rose-500 text-white shadow cursor-pointer'
                : 'py-1.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
        }
        if (t2) {
            t2.textContent = `🐉 2周目（裏）の噂 (${c2}/${list2.length})${loop2Open ? '' : ' 🔒'}`;
            t2.className = rumorBoardTab === 'loop2'
                ? 'py-1.5 px-2 rounded-xl text-[11px] sm:text-xs font-black bg-amber-500 text-black shadow cursor-pointer'
                : 'py-1.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer';
        }

        const list = rumorBoardTab === 'loop2' ? list2 : list1;
        const clearedCount = rumorBoardTab === 'loop2' ? c2 : c1;
        const pct = Math.round((clearedCount / Math.max(1, list.length)) * 100);
        const totalCleared = c1 + c2;
        const totalAll = list1.length + list2.length;

        const sumEl = document.getElementById('rumor-unlock-summary');
        const barEl = document.getElementById('rumor-progress-bar');
        const noteEl = document.getElementById('rumor-board-note');
        if (sumEl) {
            const label = rumorBoardTab === 'loop2' ? '2周目（裏）制覇率' : '1周目（表）撃破率';
            sumEl.textContent = clearedCount >= list.length
                ? `👑 ${label} 100% 完全制覇!! (総合 ${totalCleared}/${totalAll}体)`
                : `🚨 ${label}：${clearedCount} / ${list.length} 体 (${pct}%) ｜ 総合 ${totalCleared}/${totalAll}体`;
        }
        if (barEl) barEl.style.width = `${pct}%`;
        if (noteEl) {
            noteEl.textContent = rumorBoardTab === 'loop2'
                ? (loop2Open
                    ? '🔥 チャレンジ2周目（裏）限定の隠し乱入＆裏ボス黒龍の噂リスト！敵強化＆報酬BP1.5倍の激闘を制して全員解放しよう！'
                    : '🔒 チャレンジ1周目のSTAGE 27（魔王ラセツ）を撃破すると「2周目（裏）」が解禁され、こちらの乱入＆裏ボスへ挑戦できます！')
                : '💡 チャレンジ1周目（表）で噂の条件を満たして勝利すると、未確認の隠しファイターが乱入！撃破すれば即座にプレイアブル解放＆撃破スタンプが押されます。';
        }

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

    }

    function openRumorBoardModal(defaultTab) {
        if (typeof sfx !== 'undefined' && sfx) { sfx.init(); sfx.block(); }
        if (defaultTab === 'loop1' || defaultTab === 'loop2') {
            rumorBoardTab = defaultTab;
        } else if (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active()) {
            rumorBoardTab = 'loop2';
        }
        renderRumorBoardContent();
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
        jumpFromRumorToCodex,
        setRumorBoardTab,
        setCodexPinchMode,
        toggleCodexPinchMode,
        refreshDetail() {
            const modal = document.getElementById('encyclopedia-modal');
            if (modal && !modal.classList.contains('hidden')) renderCodexDetail();
        }
    };
    root.openEncyclopediaModal = openEncyclopediaModal;
    root.closeEncyclopediaModal = closeEncyclopediaModal;
    root.openRumorBoardModal = openRumorBoardModal;
    root.closeRumorBoardModal = closeRumorBoardModal;
    root.setCodexFilter = setCodexFilter;
    root.selectCodexCharacter = selectCodexCharacter;
    root.jumpFromRumorToCodex = jumpFromRumorToCodex;
    root.setRumorBoardTab = setRumorBoardTab;
    root.setCodexPinchMode = setCodexPinchMode;
    root.toggleCodexPinchMode = toggleCodexPinchMode;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
