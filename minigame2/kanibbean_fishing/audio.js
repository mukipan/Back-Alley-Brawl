'use strict';
(function () {
    let ctx = null;
    let muted = false;
    let bgmMode = 'none'; // 'none' | 'calm' | 'fight'
    let bgmTimer = null;
    let bgmStep = 0;

    function ensureCtx() {
        if (muted) return null;
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try { ctx = new AC(); } catch (_) { return null; }
        }
        if (ctx.state === 'suspended') { try { ctx.resume(); } catch (_) {} }
        return ctx;
    }

    function tone(freq, dur, type, vol, slideTo, delay) {
        const ac = ensureCtx();
        if (!ac) return;
        const t0 = ac.currentTime + (delay || 0);
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, t0);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(ac.destination);
        o.start(t0); o.stop(t0 + dur + 0.02);
    }

    function noise(dur, vol, filterFreq, delay) {
        const ac = ensureCtx();
        if (!ac) return;
        const t0 = ac.currentTime + (delay || 0);
        const len = Math.max(1, Math.floor(ac.sampleRate * dur));
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const f = ac.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.setValueAtTime(filterFreq || 900, t0);
        const g = ac.createGain();
        g.gain.setValueAtTime(vol || 0.12, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(f); f.connect(g); g.connect(ac.destination);
        src.start(t0); src.stop(t0 + dur + 0.02);
    }

    // Relaxed Sea Shanty Accordion/Marimba (Calm) vs Fast Pirate Rock (Fight)
    const CALM_MEL = [293.66, 0, 349.23, 440, 392, 0, 349.23, 329.63, 293.66, 0, 261.63, 293.66, 349.23, 0, 392, 0];
    const CALM_BAS = [146.83, 0, 0, 146.83, 130.81, 0, 0, 130.81, 116.54, 0, 0, 130.81, 146.83, 0, 110, 0];
    const FIGHT_MEL = [440, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 392, 440, 0, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25];
    const FIGHT_BAS = [146.83, 146.83, 174.61, 146.83, 130.81, 130.81, 164.81, 130.81, 116.54, 116.54, 146.83, 116.54, 164.81, 164.81, 220, 164.81];

    function setBgm(mode) {
        if (bgmMode === mode && bgmTimer) return;
        if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
        bgmMode = mode;
        if (mode === 'none' || muted) return;
        const stepMs = mode === 'fight' ? 128 : 240;
        bgmTimer = setInterval(() => {
            if (muted || bgmMode === 'none') return;
            const mel = bgmMode === 'fight' ? FIGHT_MEL : CALM_MEL;
            const bas = bgmMode === 'fight' ? FIGHT_BAS : CALM_BAS;
            const m = mel[bgmStep % mel.length];
            const b = bas[bgmStep % bas.length];
            if (m > 0) tone(m, bgmMode === 'fight' ? 0.10 : 0.18, bgmMode === 'fight' ? 'sawtooth' : 'triangle', bgmMode === 'fight' ? 0.024 : 0.022);
            if (b > 0) tone(b, bgmMode === 'fight' ? 0.11 : 0.22, 'sine', bgmMode === 'fight' ? 0.045 : 0.036);
            bgmStep++;
        }, stepMs);
    }

    window.KF_AUDIO = {
        unlock: ensureCtx,
        isMuted() { return muted; },
        setMuted(m) {
            muted = !!m;
            if (muted && bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
            else if (!muted && bgmMode !== 'none') { const prev = bgmMode; bgmMode = 'none'; setBgm(prev); }
        },
        setBgm,
        playClick(pitch) { tone(pitch || 680, 0.055, 'triangle', 0.08, (pitch || 680) * 1.2); },
        playCast() {
            noise(0.18, 0.11, 1400);
            tone(320, 0.18, 'sine', 0.07, 740);
        },
        playSplash(big) {
            noise(big ? 0.34 : 0.20, big ? 0.20 : 0.12, big ? 680 : 1100);
            tone(big ? 190 : 280, big ? 0.22 : 0.12, 'sine', 0.10, 85);
        },
        playNibble() { tone(520, 0.07, 'sine', 0.08, 380); },
        playBiteAlert() {
            tone(880, 0.09, 'square', 0.12);
            tone(1174, 0.14, 'square', 0.12, null, 0.07);
        },
        playHookSuccess(isJust) {
            const notes = isJust ? [587, 880, 1174, 1568] : [440, 659, 880];
            notes.forEach((f, i) => tone(f, 0.14, 'triangle', 0.11, null, i * 0.045));
        },
        playCutIn() {
            noise(0.28, 0.16, 420);
            [220, 277.18, 329.63, 440].forEach((f, i) => tone(f, 0.32, 'sawtooth', 0.07, f * 0.96, i * 0.05));
        },
        playReelTick() { tone(980, 0.028, 'square', 0.032, 740); },
        playCreak() { tone(190, 0.08, 'sawtooth', 0.075, 255); },
        playLineSnap() {
            noise(0.18, 0.22, 2200);
            tone(760, 0.16, 'sawtooth', 0.16, 110);
        },
        playEscape() {
            [380, 310, 240].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, f * 0.85, i * 0.09));
        },
        playBoilAwaken() {
            noise(0.45, 0.18, 1600);
            [330, 440, 587, 880].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.09, f * 1.15, i * 0.055));
        },
        playCatchFanfare(tier) {
            const big = tier === 'legend' || tier === 'phantom';
            const notes = big ? [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5] : [440, 554.37, 659.25, 880];
            notes.forEach((f, i) => tone(f, i === notes.length - 1 ? 0.42 : 0.14, 'triangle', 0.12, null, i * 0.09));
        },
        playSellGold() {
            [1174, 1480, 1760, 2349].forEach((f, i) => tone(f, 0.16, 'sine', 0.10, null, i * 0.05));
        }
    };
})();
