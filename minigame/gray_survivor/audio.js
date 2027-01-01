// ============================================================================
// 観測者グレイの星屑サバイバー — ネオン宇宙シンセウェーブ音響エンジン (v1)
// ============================================================================
(function () {
    'use strict';

    let ctx = null, masterGain = null, bgmGain = null, sfxGain = null, noiseBuf = null;
    let muted = false, bgmRunning = false, bgmTimer = null, bossMode = false;
    let stepIdx = 0, nextStepAt = 0, gemStreak = 0, lastGemAt = 0, lastShotAt = 0;

    const BASS_NORM = [73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 82.41, 65.41, 58.27, 58.27, 73.42, 58.27, 65.41, 73.42, 82.41, 87.31];
    const ARP_NORM  = [293.66, 349.23, 440.00, 523.25, 587.33, 523.25, 440.00, 349.23, 261.63, 329.63, 392.00, 493.88, 523.25, 440.00, 392.00, 329.63];
    const BASS_BOSS = [73.42, 73.42, 77.78, 73.42, 87.31, 87.31, 82.41, 73.42, 58.27, 58.27, 65.41, 73.42, 87.31, 82.41, 77.78, 65.41];
    const ARP_BOSS  = [587.33, 622.25, 698.46, 880.00, 932.33, 880.00, 698.46, 622.25, 523.25, 659.25, 783.99, 880.00, 1046.5, 932.33, 880.00, 698.46];
    const GEM_SCALE = [587.33, 659.25, 783.99, 880.00, 1046.5, 1174.66, 1318.51, 1567.98];

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try { ctx = new AC({ latencyHint: 'interactive' }); } catch (_) { ctx = new AC(); }
            const comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -13; comp.ratio.value = 4.5;
            masterGain = ctx.createGain(); masterGain.gain.value = muted ? 0 : 0.85;
            bgmGain = ctx.createGain(); bgmGain.gain.value = 0.44;
            sfxGain = ctx.createGain(); sfxGain.gain.value = 0.82;
            bgmGain.connect(comp); sfxGain.connect(comp); comp.connect(masterGain); masterGain.connect(ctx.destination);
            const len = Math.floor(ctx.sampleRate * 1.0);
            noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            const ch = noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return ctx;
    }

    function synthKick(c, t, gv) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(145, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(gv || 0.34, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        o.connect(g); g.connect(bgmGain); o.start(t); o.stop(t + 0.15);
    }
    function synthSnare(c, t) {
        if (!noiseBuf) return;
        const ns = c.createBufferSource(); ns.buffer = noiseBuf;
        const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1350;
        const g = c.createGain(); g.gain.setValueAtTime(0.20, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        ns.connect(hp); hp.connect(g); g.connect(bgmGain); ns.start(t); ns.stop(t + 0.12);
    }
    function synthHat(c, t, acc) {
        if (!noiseBuf) return;
        const ns = c.createBufferSource(); ns.buffer = noiseBuf;
        const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6800;
        const g = c.createGain(); g.gain.setValueAtTime(acc ? 0.085 : 0.045, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        ns.connect(hp); hp.connect(g); g.connect(bgmGain); ns.start(t); ns.stop(t + 0.05);
    }
    function synthBass(c, freq, t, dur) {
        const o = c.createOscillator(), flt = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(freq, t);
        flt.type = 'lowpass'; flt.frequency.setValueAtTime(bossMode ? 980 : 720, t); flt.frequency.exponentialRampToValueAtTime(200, t + dur);
        g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(flt); flt.connect(g); g.connect(bgmGain); o.start(t); o.stop(t + dur + 0.01);
    }
    function synthArp(c, freq, t, dur) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = bossMode ? 'square' : 'triangle'; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(bossMode ? 0.075 : 0.095, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g); g.connect(bgmGain); o.start(t); o.stop(t + dur + 0.01);
    }

    function pumpBgm() {
        if (!bgmRunning || !ctx) return;
        const now = ctx.currentTime;
        const stepSec = bossMode ? (60 / 140) / 4 : (60 / 126) / 4;
        while (nextStepAt < now + 0.16) {
            const s16 = stepIdx % 16, bar = Math.floor(stepIdx / 16) % 4;
            const bassArr = bossMode ? BASS_BOSS : BASS_NORM;
            const arpArr  = bossMode ? ARP_BOSS  : ARP_NORM;
            if (s16 % 4 === 0) synthKick(ctx, nextStepAt, bossMode ? 0.38 : 0.32);
            if (s16 === 4 || s16 === 12) synthSnare(ctx, nextStepAt);
            if (s16 % 2 === 0 || bossMode) synthHat(ctx, nextStepAt, s16 % 4 === 2);
            if (s16 % 2 === 0) synthBass(ctx, bassArr[s16], nextStepAt, stepSec * 1.8);
            if (bossMode || s16 % 2 === 0 || bar >= 2) {
                const oct = (bar === 3 && s16 >= 8) ? 2.0 : 1.0;
                synthArp(ctx, arpArr[s16] * oct, nextStepAt, stepSec * 1.45);
            }
            stepIdx++; nextStepAt += stepSec;
        }
    }

    function startBgm() {
        const c = init(); if (!c || bgmRunning) return;
        bgmRunning = true; stepIdx = 0; nextStepAt = c.currentTime + 0.08;
        bgmTimer = setInterval(pumpBgm, 35);
    }
    function stopBgm() {
        bgmRunning = false;
        if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    }

    function playLaserSfx(isEvo) {
        if (muted) return;
        const now = performance.now(); if (now - lastShotAt < 48) return; lastShotAt = now;
        const c = init(); if (!c) return; const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = isEvo ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(isEvo ? 1180 : 880, t); o.frequency.exponentialRampToValueAtTime(isEvo ? 240 : 280, t + 0.075);
        g.gain.setValueAtTime(isEvo ? 0.11 : 0.085, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.085);
    }
    function playGemSfx() {
        if (muted) return;
        const now = performance.now(); if (now - lastGemAt < 35) return;
        gemStreak = (now - lastGemAt < 380) ? Math.min(GEM_SCALE.length - 1, gemStreak + 1) : 0;
        lastGemAt = now;
        const c = init(); if (!c) return; const t = c.currentTime, f = GEM_SCALE[gemStreak];
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.06);
        g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.095);
    }
    function playExplosionSfx(big) {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(big ? 130 : 165, t); o.frequency.exponentialRampToValueAtTime(28, t + (big ? 0.34 : 0.16));
        g.gain.setValueAtTime(big ? 0.28 : 0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + (big ? 0.36 : 0.17));
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + (big ? 0.38 : 0.18));
    }
    function playLevelUpSfx() {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        [587.33, 739.99, 880.00, 1174.66].forEach((f, i) => {
            const o = c.createOscillator(), g = c.createGain();
            o.type = 'triangle'; o.frequency.setValueAtTime(f, t + i * 0.055);
            g.gain.setValueAtTime(0.18, t + i * 0.055); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.28);
            o.connect(g); g.connect(sfxGain); o.start(t + i * 0.055); o.stop(t + i * 0.055 + 0.30);
        });
    }
    function playWarningSirenSfx() {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        for (let k = 0; k < 2; k++) {
            const s = t + k * 0.48;
            const o = c.createOscillator(), g = c.createGain();
            o.type = 'sawtooth'; o.frequency.setValueAtTime(420, s); o.frequency.linearRampToValueAtTime(840, s + 0.22); o.frequency.linearRampToValueAtTime(420, s + 0.44);
            g.gain.setValueAtTime(0.18, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.45);
            o.connect(g); g.connect(sfxGain); o.start(s); o.stop(s + 0.46);
        }
    }
    function playBossAppealSfx() {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        [110, 164.81, 220, 329.63].forEach((f) => {
            const o = c.createOscillator(), g = c.createGain();
            o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.04, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14);
            g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
            o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.75);
        });
    }
    function playRouletteTickSfx(pitchIdx) {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(520 + (pitchIdx % 8) * 70, t);
        g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.045);
    }
    function playJackpotFanfareSfx(tier) {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        const notes = tier >= 5 ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98] : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
            const o = c.createOscillator(), g = c.createGain();
            o.type = 'triangle'; o.frequency.setValueAtTime(f, t + i * 0.065);
            g.gain.setValueAtTime(0.20, t + i * 0.065); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.065 + 0.42);
            o.connect(g); g.connect(sfxGain); o.start(t + i * 0.065); o.stop(t + i * 0.065 + 0.44);
        });
    }
    function playWarpFlashSfx() {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(1760, t + 0.25);
        g.gain.setValueAtTime(0.26, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.38);
    }
    function playHitPlayerSfx() {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.14);
        g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.17);
    }
    function playUiClick(freq) {
        if (muted) return;
        const c = init(); if (!c) return; const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(freq || 740, t);
        g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.055);
    }

    window.GS_AUDIO = {
        init, startBgm, stopBgm,
        setBossMode(b) { bossMode = !!b; },
        suspend() { if (ctx && ctx.state === 'running') { try { ctx.suspend(); } catch (_) {} } },
        resume()  { if (ctx && ctx.state === 'suspended' && !muted) { try { ctx.resume(); } catch (_) {} } },
        setMuted(m) { muted = !!m; if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02); },
        isMuted() { return muted; },
        playLaserSfx, playGemSfx, playExplosionSfx, playLevelUpSfx, playWarningSirenSfx,
        playBossAppealSfx, playRouletteTickSfx, playJackpotFanfareSfx, playWarpFlashSfx, playHitPlayerSfx, playUiClick
    };
})();
