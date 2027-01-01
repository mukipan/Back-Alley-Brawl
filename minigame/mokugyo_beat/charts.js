// ============================================================================
// DJ和尚の爆音木魚 108ビート!! — 太鼓式4難易度譜面生成・王冠判定・お布施倍率＆14称号
// ============================================================================
(function () {
    'use strict';

    // 太鼓の達人スタイルの4難易度！
    const DIFFS = [
        { id: 'easy',   label: 'かんたん',   sub: '修行', color: '#22c55e', bg: 'linear-gradient(160deg,#14532d,#064e3b)', icon: '🌱' },
        { id: 'normal', label: 'ふつう',     sub: '達人', color: '#38bdf8', bg: 'linear-gradient(160deg,#0c4a6e,#1e3a8a)', icon: '🥁' },
        { id: 'hard',   label: 'むずかしい', sub: '修羅', color: '#f97316', bg: 'linear-gradient(160deg,#9a3412,#7c2d12)', icon: '🔥' },
        { id: 'oni',    label: 'おに',       sub: '仏界', color: '#f43f5e', bg: 'linear-gradient(160deg,#881337,#581c87)', icon: '👹' }
    ];

    // ノーミス王冠＆全良王冠の定義（0:未クリア, 1:銀王冠クリア, 2:金王冠ノーミス, 3:虹王冠全良）
    const CROWNS = [
        { lv: 0, icon: '',   short: '未',     label: '未クリア',         color: '#64748b', cls: 'cr-none' },
        { lv: 1, icon: '🥈', short: 'クリア', label: '銀王冠 (クリア)',   color: '#cbd5e1', cls: 'cr-silver' },
        { lv: 2, icon: '👑', short: '金冠',   label: '金王冠 (ノーミス!)', color: '#fde047', cls: 'cr-gold' },
        { lv: 3, icon: '🌈', short: '虹冠',   label: '虹王冠 (全良成仏!)', color: '#f0abfc', cls: 'cr-rainbow' }
    ];

    const NORMA_CLEAR_PCT = 70; // 魂ゲージ 70%以上でクリア（銀王冠以上）

    // お布施BP倍率アップ専用（判定緩和なし・純粋なガチ音ゲー公平仕様！）
    const OFFERING_UPGRADES = [
        { lv: 1, name: '標準スピーカー',   mult: 1.00, cost: 0    },
        { lv: 2, name: '木魚アンプ増設',   mult: 1.25, cost: 400  },
        { lv: 3, name: '重低音ウーファー', mult: 1.50, cost: 900  },
        { lv: 4, name: '極楽サラウンド',   mult: 1.80, cost: 1800 },
        { lv: 5, name: '不動明王爆音音響', mult: 2.20, cost: 3200 }
    ];

    // 全16称号＆初回ボーナスBP
    const TITLES = [
        { id: 'first_clear',  icon: '🥈', name: '見習い木魚DJ',       cond: 'いずれかの楽曲をノルマクリア（銀王冠）する',       bonusBP: 300  },
        { id: 'gold_crown_1', icon: '👑', name: 'ノーミス金冠の証',   cond: 'いずれかの譜面でノーミス達成（金王冠獲得）',       bonusBP: 600  },
        { id: 'gold_crown_4', icon: '✨', name: '黄金のクラウンコレクター', cond: '合計4譜面以上で金王冠（または虹王冠）を獲得', bonusBP: 1200 },
        { id: 'all4_clear',   icon: '🎃', name: 'ハロウィン寺院の主', cond: '内蔵インスト4曲をすべてクリアする（難易度不問）',   bonusBP: 1000 },
        { id: 'vocal_first',  icon: '🎤', name: '歌声ライブデビュー', cond: 'ボーカル曲を1曲クリアする（難易度不問）',           bonusBP: 300  },
        { id: 'vocal_all6',   icon: '🌟', name: 'ボーカル6曲制覇',    cond: '収録ボーカル曲を6曲以上クリアする（難易度不問）',   bonusBP: 1800 },
        { id: 'vocal_all13',  icon: '👑', name: 'ボーカル13曲制覇',      cond: '収録ボーカル曲を13曲以上クリアする（難易度不問）',   bonusBP: 2600 },
        { id: 'vocal_all17',  icon: '💎', name: 'ボーカル17曲制覇',      cond: '収録ボーカル曲を17曲以上クリアする（難易度不問）',   bonusBP: 3200 },
        { id: 'vocal_all24',  icon: '🌈', name: 'ボーカル24曲制覇',      cond: '収録ボーカル曲を24曲以上クリアする（難易度不問）',   bonusBP: 4000 },
        { id: 'vocal_all30',  icon: '🌌', name: '全30曲ボーカル完全制覇', cond: '収録ボーカル全30曲をすべてクリアする（難易度不問）', bonusBP: 5000 },
        { id: 'hard_clear',   icon: '🔥', name: '修羅ビートマスター', cond: '難易度「むずかしい」でいずれかの曲をクリア',       bonusBP: 700  },
        { id: 'oni_clear',    icon: '👹', name: '仏界・おに突破',     cond: '難易度「おに」でいずれかの曲をクリアする',         bonusBP: 1000 },
        { id: 'boss_oni',     icon: '⚡', name: '不動明王顕現',       cond: '『HALLOWEEN FUDOMYOO』をおにでクリアする',         bonusBP: 1800 },
        { id: 'rank_ss',      icon: '💎', name: '極楽SSランク',       cond: '精度95%以上でランクSSを獲得する',                 bonusBP: 700  },
        { id: 'all_perfect',  icon: '🌈', name: '虹王冠・完全成仏',   cond: '全ノーツ『成仏(PERFECT)』で虹王冠を獲得する',      bonusBP: 2200 },
        { id: 'combo_108',    icon: '🔔', name: '百八煩悩突破',       cond: '1プレイで108コンボ以上を達成する',                 bonusBP: 600  },
        { id: 'endless_108',  icon: '♾️', name: '無限読経の始まり',   cond: 'エンドレスモードで108ノーツ浄化を達成',           bonusBP: 500  },
        { id: 'endless_324',  icon: '🌙', name: '深夜の324ビート',    cond: 'エンドレスモードで324ノーツ浄化を達成',           bonusBP: 1200 },
        { id: 'endless_540',  icon: '💀', name: '不滅のハロウィンDJ', cond: 'エンドレスモードで540ノーツ浄化を達成',           bonusBP: 2200 },
        { id: 'max_offering', icon: '🔊', name: '爆音お布施長者',     cond: 'お布施BP倍率アップをLv.5(×2.2)まで強化する',      bonusBP: 1500 }
    ];

    function getOfferingInfo(lv) {
        const idx = Math.max(1, Math.min(5, Number(lv) || 1)) - 1;
        return OFFERING_UPGRADES[idx];
    }

    function getCrownInfo(lv) {
        const idx = Math.max(0, Math.min(3, Math.floor(Number(lv) || 0)));
        return CROWNS[idx];
    }

    function pitchToLane(midi, prevLane, stepIndex) {
        let base;
        if (midi <= 72) base = 0;
        else if (midi <= 77) base = 1;
        else if (midi <= 82) base = 2;
        else base = 3;
        if (base === prevLane && (stepIndex % 2 === 1)) {
            base = (base + (stepIndex % 4 === 1 ? 1 : 3)) % 4;
        }
        return base;
    }

    const ROLE_NAMES = ['kick', 'snare', 'hat', 'rim', 'openhat', 'ride', 'tomH', 'tomM', 'tomL', 'crash'];
    function isTomRole(r) { return r === 'tomH' || r === 'tomM' || r === 'tomL'; }

    // Determine musical drum role by beat position (1&3拍=kick, 2&4拍=snare, offbeats=hat, chord=crash)
    function getBeatRole(beatVal, subDiv, isChord) {
        if (isChord) return 'chord';
        const isQuarter = (subDiv === 0) || (subDiv === undefined && Math.abs(beatVal - Math.round(beatVal)) < 0.16);
        if (isQuarter) {
            const q = ((Math.round(beatVal) % 4) + 4) % 4;
            return (q === 0 || q === 2) ? 'kick' : 'snare';
        }
        return 'hat';
    }

    // Build a 100% musically synced 4-lane chart for easy / normal / hard / oni!
    function buildChart(track, diffId, opts) {
        const o = opts || {};
        const speedMult = o.speed || 1.0;
        const beatOffset = o.beatOffset || 0;
        const beatSec = 60 / (track.bpm * speedMult);
        const isEasy   = diffId === 'easy';
        const isNormal = diffId === 'normal';
        const isHard   = diffId === 'hard';
        const isOni    = diffId === 'oni';

        const bellStart = track.bellWindow ? track.bellWindow[0] : (track.totalBeats - 14);
        const bellEnd   = track.bellWindow ? track.bellWindow[1] : (track.totalBeats - 2);

        const minGapBeat = isEasy ? 0.96 : (isNormal ? 0.50 : (isHard ? 0.45 : 0.24));

        const rawCandidates = [];
        const events = track.events || [];
        for (let i = 0; i < events.length; i++) {
            const e = events[i];
            if (e.beat < 4) continue;
            if (e.beat >= bellStart - 0.5 && e.beat <= bellEnd + 0.5) continue;
            if (e.beat >= track.totalBeats - 1.5) continue;

            if (e.melodyNote) {
                rawCandidates.push({ beat: e.beat, midi: e.midi || 76, dur: e.dur || 0.5, prio: 3 });
            } else if (e.beat < 16 && (e.type === 'mokugyo' || e.type === 'celesta')) {
                rawCandidates.push({ beat: e.beat, midi: e.midi || (e.high ? 80 : 72), dur: 0.4, prio: 2 });
            } else if ((isHard || isOni) && (e.type === 'snare' || e.type === 'mokugyo')) {
                rawCandidates.push({ beat: e.beat, midi: e.high ? 82 : 70, dur: 0.25, prio: 1 });
            } else if (isOni && e.type === 'harpsi' && (Math.round(e.beat * 4) % 2 === 0)) {
                rawCandidates.push({ beat: e.beat, midi: e.midi || 74, dur: 0.25, prio: 1 });
            }
        }
        rawCandidates.sort((a, b) => a.beat - b.beat || b.prio - a.prio);

        const filtered = [];
        for (let i = 0; i < rawCandidates.length; i++) {
            const c = rawCandidates[i];
            if (filtered.length > 0 && (c.beat - filtered[filtered.length - 1].beat) < 0.20) continue;
            if (filtered.length > 0 && (c.beat - filtered[filtered.length - 1].beat) < minGapBeat) {
                if (!isOni && !(isHard && c.prio >= 3)) continue;
            }
            if (isEasy && c.prio < 2) continue;
            filtered.push(c);
        }

        const notes = [];
        let nextId = o.idStart || 1;
        let prevLane = 1;
        const laneBusyUntil = [-99, -99, -99, -99];

        for (let i = 0; i < filtered.length; i++) {
            const c = filtered[i];
            const absBeat = beatOffset + c.beat;
            const timeSec = absBeat * beatSec;

            let lane = pitchToLane(c.midi, prevLane, i);
            if (absBeat < laneBusyUntil[lane] + 0.30) {
                let found = -1;
                for (let l = 0; l < 4; l++) {
                    if (absBeat >= laneBusyUntil[l] + 0.30) { found = l; break; }
                }
                if (found === -1) continue;
                lane = found;
            }

            const nextBeat = (i + 1 < filtered.length) ? (beatOffset + filtered[i + 1].beat) : (beatOffset + track.totalBeats);
            const canHold = (c.dur >= 0.95) && (absBeat + c.dur <= nextBeat - 0.12) && (absBeat + c.dur < beatOffset + bellStart - 0.5);

            if (canHold && (!isEasy || i % 2 === 0)) {
                const holdBeats = Math.min(2.0, c.dur);
                notes.push({
                    id: nextId++, kind: 'hold', lane, beatRole: getBeatRole(absBeat, undefined, false),
                    beat: absBeat, endBeat: absBeat + holdBeats,
                    time: timeSec, endTime: (absBeat + holdBeats) * beatSec,
                    judged: false, holding: false, completed: false, missed: false, lastTickTime: timeSec
                });
                laneBusyUntil[lane] = absBeat + holdBeats;
                prevLane = lane;
                continue;
            }

            const isBarDownbeat = Math.abs(c.beat % 4) < 0.05;
            const isHalfBeat    = Math.abs(c.beat % 2) < 0.05;
            const makeChord = (!isEasy) && (
                (isOni && (isBarDownbeat || (isHalfBeat && i % 3 === 0))) ||
                (isHard && isBarDownbeat) ||
                (isNormal && isBarDownbeat && i % 3 === 0)
            );
            if (makeChord) {
                const partnerLane = (lane <= 1) ? (lane + 2) : (lane - 2);
                if (absBeat >= laneBusyUntil[partnerLane] + 0.30) {
                    const barIdxC = Math.floor(c.beat / 4);
                    const inBarC = c.beat - barIdxC * 4;
                    const isDropCrash = (barIdxC === 16 || barIdxC === 28 || barIdxC === 32) && inBarC < 0.15;
                    const baseChRole = getBeatRole(absBeat, undefined, false);
                    const chRoleInst = isDropCrash ? 'crash' : (baseChRole === 'snare' ? 'chordSnare' : 'chordKick');
                    notes.push({ id: nextId++, kind: 'chord', lane, beatRole: chRoleInst, beat: absBeat, time: timeSec, endTime: timeSec, judged: false, missed: false });
                    notes.push({ id: nextId++, kind: 'chord', lane: partnerLane, beatRole: chRoleInst, beat: absBeat, time: timeSec, endTime: timeSec, judged: false, missed: false });
                    laneBusyUntil[lane] = absBeat;
                    laneBusyUntil[partnerLane] = absBeat;
                    prevLane = lane;
                    continue;
                }
            }

            // Built-in tracks: add Tom Fills in last 2 beats before Chorus/Climax (bars 16, 28, 32) & Crash on entry!
            const barIdx = Math.floor(c.beat / 4);
            const inBarBeat = c.beat - barIdx * 4;
            let instRole = getBeatRole(absBeat, undefined, false);
            const isDropBar = (barIdx === 16 || barIdx === 28 || barIdx === 32) && inBarBeat < 0.15;
            const isFillBar = (barIdx === 15 || barIdx === 27 || barIdx === 31) && inBarBeat >= 1.95;
            if (isDropBar) {
                instRole = 'crash';
            } else if (isFillBar) {
                instRole = inBarBeat < 2.6 ? 'tomH' : (inBarBeat < 3.3 ? 'tomM' : 'tomL');
            }
            notes.push({ id: nextId++, kind: 'tap', lane, beatRole: instRole, beat: absBeat, time: timeSec, endTime: timeSec, judged: false, missed: false });
            laneBusyUntil[lane] = absBeat;
            prevLane = lane;
        }

        // Sweep lanes cleanly on consecutive built-in tom fills!
        let fillRun = 0;
        for (let i = 0; i < notes.length; i++) {
            if (isTomRole(notes[i].beatRole)) {
                notes[i].lane = fillRun % 4;
                fillRun++;
            } else {
                fillRun = 0;
            }
        }

        const bellEvent = {
            startBeat: beatOffset + bellStart,
            endBeat: beatOffset + bellEnd,
            startTime: (beatOffset + bellStart) * beatSec,
            endTime: (beatOffset + bellEnd) * beatSec,
            hits: 0, active: false, done: false
        };

        return {
            notes,
            bellEvent,
            totalNotes: notes.length,
            durationSec: track.totalBeats * beatSec
        };
    }


    // Build a 4-lane musical chart directly from real MP3/WAV onset analysis!
    function buildChartFromAudioAnalysis(analysis, track, diffId, opts) {
        const o = opts || {};
        const dur = (analysis && analysis.durationSec) || 90;
        const bpm = (analysis && analysis.bpm) || track.bpm || 130;
        const beatSec = 60 / bpm;

        const isEasy   = diffId === 'easy';
        const isNormal = diffId === 'normal';
        const isHard   = diffId === 'hard';
        const isOni    = diffId === 'oni';

        const minGapSec  = isEasy ? 0.52 : (isNormal ? 0.32 : (isHard ? 0.20 : 0.135));
        const minStr     = isEasy ? 0.30 : (isNormal ? 0.18 : (isHard ? 0.11 : 0.06));
        const chordStr   = isEasy ? 9.9  : (isNormal ? 0.82 : (isHard ? 0.68 : 0.56));

        const bellStart = Math.max(12, dur * 0.86);
        const bellEnd   = Math.min(dur - 2.0, bellStart + 5.2);

        const raw = (analysis && analysis.onsets) ? analysis.onsets : [];
        const cands = [];
        let lastT = -99;
        for (let i = 0; i < raw.length; i++) {
            const on = raw[i];
            if (on.time < 1.8) continue;
            if (on.time > dur - 1.5) break;
            if (on.time >= bellStart - 0.35 && on.time <= bellEnd + 0.35) continue;
            if (on.strength < minStr) continue;
            if (on.time - lastT < minGapSec) continue;
            cands.push(on);
            lastT = on.time;
        }

        const brts = cands.map((x) => x.bright).sort((a, b) => a - b);
        const p25 = brts.length ? brts[Math.floor(brts.length * 0.25)] : 0.25;
        const p50 = brts.length ? brts[Math.floor(brts.length * 0.50)] : 0.50;
        const p75 = brts.length ? brts[Math.floor(brts.length * 0.75)] : 0.75;

        const notes = [];
        let nextId = o.idStart || 1;
        let prevLane = -1;
        const laneBusyUntil = [-99, -99, -99, -99];
        const laneHist = [0, 0, 0, 0];

        for (let i = 0; i < cands.length; i++) {
            const on = cands[i];
            const tSec = on.time;
            let lane = on.bright < p25 ? 0 : (on.bright < p50 ? 1 : (on.bright < p75 ? 2 : 3));
            if (lane === prevLane && (i % 2 === 1)) {
                const lL = (lane + 3) % 4, lR = (lane + 1) % 4;
                lane = laneHist[lL] <= laneHist[lR] ? lL : lR;
            }
            if (tSec < laneBusyUntil[lane] + 0.16) {
                const free = [0, 1, 2, 3].filter((l) => tSec >= laneBusyUntil[l] + 0.16);
                if (!free.length) continue;
                lane = free.reduce((a, b) => laneHist[a] <= laneHist[b] ? a : b);
            }

            const bVal = tSec / beatSec;
            const nextC = cands[i + 1];
            const gapToNext = nextC ? (nextC.time - tSec) : 1.5;

            if (!isOni && on.sustainSec >= 0.42 && gapToNext >= 0.56 && (tSec + 0.45 < bellStart - 0.35) && (i % 7 === 0)) {
                const holdDur = Math.min(1.05, on.sustainSec, gapToNext - 0.16);
                if (holdDur >= 0.36) {
                    notes.push({
                        id: nextId++, kind: 'hold', lane, beatRole: getBeatRole(bVal, undefined, false),
                        beat: bVal, endBeat: (tSec + holdDur) / beatSec,
                        time: tSec, endTime: tSec + holdDur,
                        judged: false, holding: false, completed: false, missed: false, lastTickTime: tSec
                    });
                    laneBusyUntil[lane] = tSec + holdDur;
                    laneHist[lane]++;
                    prevLane = lane;
                    continue;
                }
            }

            if (!isEasy && on.strength >= chordStr) {
                const partner = (lane <= 1) ? (lane + 2) : (lane - 2);
                if (tSec >= laneBusyUntil[partner] + 0.16) {
                    const baseARole = getBeatRole(bVal, undefined, false);
                    const chARole = baseARole === 'snare' ? 'chordSnare' : 'chordKick';
                    notes.push({ id: nextId++, kind: 'chord', lane, beatRole: chARole, beat: bVal, time: tSec, endTime: tSec, judged: false, missed: false });
                    notes.push({ id: nextId++, kind: 'chord', lane: partner, beatRole: chARole, beat: bVal, time: tSec, endTime: tSec, judged: false, missed: false });
                    laneBusyUntil[lane] = tSec; laneBusyUntil[partner] = tSec;
                    laneHist[lane]++; laneHist[partner]++;
                    prevLane = lane;
                    continue;
                }
            }

            notes.push({ id: nextId++, kind: 'tap', lane, beatRole: getBeatRole(bVal, undefined, false), beat: bVal, time: tSec, endTime: tSec, judged: false, missed: false });
            laneBusyUntil[lane] = tSec;
            laneHist[lane]++;
            prevLane = lane;
        }

        const bellEvent = {
            startBeat: bellStart / beatSec,
            endBeat: bellEnd / beatSec,
            startTime: bellStart,
            endTime: bellEnd,
            hits: 0, active: false, done: false
        };

        return {
            notes,
            bellEvent,
            totalNotes: notes.length,
            durationSec: dur
        };
    }

    // Build a beat-locked, arcade-balanced 4-lane chart from offline MPEG-analyzed prebaked onset data!
    function buildChartFromPrebaked(pre, track, diffId) {
        const dur = (pre && pre.durationSec) || track.durationSec || 180;
        const bpm = (pre && pre.bpm) || track.exactBpm || track.bpm || 130;
        const phaseSec = (pre && typeof pre.phaseSec === 'number') ? pre.phaseSec : 0;
        const beatSec = 60 / bpm;
        const cfg = (pre && pre.tuned && pre.tuned[diffId]) || { thr: 0.25, minGap: 0.28, chordThr: 0.85, subMode: 'e8' };
        const isEasy = diffId === 'easy';
        const isNormal = diffId === 'normal';
        const isHard = diffId === 'hard';
        const isOni  = diffId === 'oni';

        const bellStart = (pre && typeof pre.bellStart === 'number') ? pre.bellStart : Math.max(20, dur - 16);
        const bellEnd   = (pre && typeof pre.bellEnd === 'number')   ? pre.bellEnd   : Math.min(dur - 2, bellStart + 5.2);

        const raw = (pre && pre.onsets) ? pre.onsets : [];
        const cands = [];
        let lastT = -99;
        for (let i = 0; i < raw.length; i++) {
            const pt = raw[i]; // [tSec, strength, bright, sustainSec, subDiv(0=4th,2=8th,1/3=16th), roleCode(0..9)]
            const tSec = pt[0], str = pt[1], sub = pt[4];
            const rc = (pt.length >= 6 && pt[5] !== undefined) ? pt[5] : -1;
            const isCrash = (rc === 9);
            const isFillTom = (rc === 6 || rc === 7 || rc === 8);

            if (tSec >= bellStart - 0.35 && tSec <= bellEnd + 0.35) continue;
            if (cfg.subMode === 'q' && sub !== 0) continue;
            if (cfg.subMode === 'e8' && sub !== 0 && sub !== 2) continue;

            // Protect Crash downbeats & cohesive Fill Toms so every difficulty gets thrilling fills -> crash!
            const effThr = isCrash ? Math.min(cfg.thr, 0.55) : (isFillTom && (sub === 0 || sub === 2) ? Math.min(cfg.thr, 0.60) : cfg.thr);
            if (str < effThr) continue;

            // Groove Regularity Filter (Hard): prune isolated erratic 16th-note blips (never prune real tom fills!)
            if (isHard && !isFillTom && (sub === 1 || sub === 3) && str < cfg.thr + 0.14) {
                const prevPt = i > 0 ? raw[i - 1] : null;
                const nextPt = i + 1 < raw.length ? raw[i + 1] : null;
                const nearPrev = prevPt && (tSec - prevPt[0] <= beatSec * 0.30) && prevPt[1] >= cfg.thr;
                const nearNext = nextPt && (nextPt[0] - tSec <= beatSec * 0.30) && nextPt[1] >= cfg.thr;
                if (!nearPrev && !nearNext) continue;
            }
            const effGap = isFillTom ? Math.min(cfg.minGap, beatSec * (isEasy ? 0.85 : (isNormal ? 0.44 : 0.22))) : cfg.minGap;
            if (tSec - lastT < effGap) continue;
            cands.push(pt);
            lastT = tSec;
        }

        // Gentle max-gap fill for quiet intros/verses so easy/normal never have awkward dead zones!
        if ((isEasy || isNormal) && cands.length >= 2) {
            const maxAllowedGap = isEasy ? 3.2 : 2.6;
            const extras = [];
            for (let i = 0; i < cands.length - 1; i++) {
                const tA = cands[i][0], tB = cands[i + 1][0];
                if (tA < bellStart && tB > bellEnd) continue;
                if (tB - tA <= maxAllowedGap) continue;
                let cursorT = tA;
                while (tB - cursorT > maxAllowedGap) {
                    const winLo = cursorT + Math.max(0.95, beatSec * 1.8);
                    const winHi = Math.min(tB - Math.max(0.85, beatSec * 1.5), cursorT + maxAllowedGap);
                    if (winHi <= winLo) break;
                    let bestPt = null;
                    for (let j = 0; j < raw.length; j++) {
                        const r = raw[j];
                        if (r[4] !== 0) continue;
                        if (r[0] < winLo || r[0] > winHi) continue;
                        if (r[0] >= bellStart - 0.35 && r[0] <= bellEnd + 0.35) continue;
                        if (!bestPt || r[1] > bestPt[1]) bestPt = r;
                    }
                    if (bestPt) { extras.push(bestPt); cursorT = bestPt[0]; }
                    else break;
                }
            }
            if (extras.length) {
                extras.forEach((e) => cands.push(e));
                cands.sort((a, b) => a[0] - b[0]);
            }
        }

        // Quantile-based 4-lane distribution so ALL 4 lanes get balanced play!
        const brts = cands.map((pt) => pt[2]).sort((a, b) => a - b);
        const nC = brts.length;
        const p25 = nC ? brts[Math.floor(nC * 0.25)] : 0.25;
        const p50 = nC ? brts[Math.floor(nC * 0.50)] : 0.50;
        const p75 = nC ? brts[Math.floor(nC * 0.75)] : 0.75;

        const notes = [];
        let nextId = 1;
        let prevLane = -1;
        const laneBusyUntil = [-99, -99, -99, -99];
        const laneHist = [0, 0, 0, 0];
        let fillSeqIdx = 0;
        let fillSweepDir = 1; // Alternate 1->2->3->4 and 4->3->2->1 on each tom roll for exhilarating hand flow!

        for (let i = 0; i < cands.length; i++) {
            const pt = cands[i];
            const tSec = pt[0], str = pt[1], brt = pt[2], sus = pt[3], sub = pt[4];
            const dpRole = (pt.length >= 6 && pt[5] !== undefined && ROLE_NAMES[pt[5]]) ? ROLE_NAMES[pt[5]] : null;
            const bVal = (tSec - phaseSec) / beatSec;
            const finalRole = dpRole || getBeatRole(bVal, sub, false);
            const isTom = isTomRole(finalRole);
            const isCrash = (finalRole === 'crash');

            let lane;
            if (isTom) {
                // Sweeping staircase lane progression across the 4 pads (`タム回し`!)
                if (fillSeqIdx === 0) {
                    fillSweepDir = (prevLane >= 2) ? -1 : 1;
                }
                lane = fillSweepDir > 0 ? (fillSeqIdx % 4) : (3 - (fillSeqIdx % 4));
                fillSeqIdx++;
            } else {
                fillSeqIdx = 0;
                lane = brt < p25 ? 0 : (brt < p50 ? 1 : (brt < p75 ? 2 : 3));
                if (lane === prevLane && (i % 2 === 1)) {
                    const lL = (lane + 3) % 4, lR = (lane + 1) % 4;
                    lane = laneHist[lL] <= laneHist[lR] ? lL : lR;
                }
            }

            if (tSec < laneBusyUntil[lane] + 0.14) {
                const free = [0, 1, 2, 3].filter((l) => tSec >= laneBusyUntil[l] + 0.14);
                if (!free.length) continue;
                lane = free.reduce((a, b) => laneHist[a] <= laneHist[b] ? a : b);
            }

            // Musical Hold note (never overwrite a Tom Fill or Crash downbeat!)
            const nextPt = cands[i + 1];
            const gapToNext = nextPt ? (nextPt[0] - tSec) : 1.5;
            if (!isOni && !isTom && !isCrash && sus >= 0.45 && gapToNext >= 0.58 && (tSec + 0.45 < bellStart - 0.35) && (i % 7 === 0)) {
                const holdDur = Math.min(1.05, sus, gapToNext - 0.16);
                if (holdDur >= 0.38) {
                    notes.push({
                        id: nextId++, kind: 'hold', lane, subDiv: sub, beatRole: finalRole,
                        beat: bVal, endBeat: (tSec + holdDur - phaseSec) / beatSec,
                        time: tSec, endTime: tSec + holdDur,
                        judged: false, holding: false, completed: false, missed: false, lastTickTime: tSec
                    });
                    laneBusyUntil[lane] = tSec + holdDur;
                    laneHist[lane]++;
                    prevLane = lane;
                    continue;
                }
            }

            // Simultaneous 2-lane Gold Crash Chord on major Crash downbeats (or strong downbeats)!
            if (!isEasy && sub === 0 && (isCrash || str >= cfg.chordThr)) {
                // On Crash after a sweep, place symmetrical outer/balanced pair (0+3 or 1+2) for huge visual impact!
                const lA = isCrash ? (prevLane <= 1 ? 0 : 1) : lane;
                const lB = isCrash ? (lA === 0 ? 3 : 2) : ((lane <= 1) ? (lane + 2) : (lane - 2));
                if (tSec >= laneBusyUntil[lA] + 0.14 && tSec >= laneBusyUntil[lB] + 0.14) {
                    const chRole = isCrash ? 'crash' : (finalRole === 'snare' ? 'chordSnare' : (finalRole === 'rim' ? 'rim' : 'chordKick'));
                    notes.push({ id: nextId++, kind: 'chord', lane: lA, subDiv: sub, beatRole: chRole, beat: bVal, time: tSec, endTime: tSec, judged: false, missed: false });
                    notes.push({ id: nextId++, kind: 'chord', lane: lB, subDiv: sub, beatRole: chRole, beat: bVal, time: tSec, endTime: tSec, judged: false, missed: false });
                    laneBusyUntil[lA] = tSec; laneBusyUntil[lB] = tSec;
                    laneHist[lA]++; laneHist[lB]++;
                    prevLane = lB;
                    continue;
                }
            }

            notes.push({ id: nextId++, kind: 'tap', lane, subDiv: sub, beatRole: finalRole, beat: bVal, time: tSec, endTime: tSec, judged: false, missed: false });
            laneBusyUntil[lane] = tSec;
            laneHist[lane]++;
            prevLane = lane;
        }

        const bellEvent = {
            startBeat: (bellStart - phaseSec) / beatSec,
            endBeat: (bellEnd - phaseSec) / beatSec,
            startTime: bellStart,
            endTime: bellEnd,
            hits: 0, active: false, done: false
        };

        return {
            notes,
            bellEvent,
            totalNotes: notes.length,
            durationSec: dur,
            phaseSec,
            exactBpm: bpm
        };
    }

    window.MB_CHARTS = {
        DIFFS,
        CROWNS,
        NORMA_CLEAR_PCT,
        OFFERING_UPGRADES,
        TITLES,
        getOfferingInfo,
        getCrownInfo,
        buildChart,
        buildChartFromAudioAnalysis,
        buildChartFromPrebaked
    };
})();
