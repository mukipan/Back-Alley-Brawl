// ============================================================================
// 路地裏パワフル甲子園!! — Web Audio 野球効果音＆甲子園ブラス応援BGM
// ============================================================================
(function () {
    'use strict';

    let ctx = null;
    let masterGain = null;
    let sfxGain = null;
    let bgmGain = null;
    let noiseBuf = null;
    let muted = false;

    let bgmTimer = null;
    let bgmStep = 0;
    let bgmChanceMode = false;

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.88;
            masterGain.connect(ctx.destination);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.85;
            sfxGain.connect(masterGain);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.22;
            bgmGain.connect(masterGain);

            const len = Math.floor(ctx.sampleRate * 0.8);
            noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            const ch = noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') {
            try { ctx.resume(); } catch (_) {}
        }
        return ctx;
    }

    function m2f(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    function tone(f0, f1, dur, type, vol, dest, delay) {
        const c = init(); if (!c || muted) return;
        const t = c.currentTime + (delay || 0);
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(f0, t);
        if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        o.connect(g); g.connect(dest || sfxGain);
        o.start(t); o.stop(t + dur + 0.02);
    }

    function noise(dur, filterType, freq, q, vol, delay) {
        const c = init(); if (!c || muted || !noiseBuf) return;
        const t = c.currentTime + (delay || 0);
        const src = c.createBufferSource();
        src.buffer = noiseBuf;
        const flt = c.createBiquadFilter();
        flt.type = filterType || 'bandpass';
        flt.frequency.setValueAtTime(freq || 1200, t);
        if (q) flt.Q.setValueAtTime(q, t);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        src.connect(flt); flt.connect(g); g.connect(sfxGain);
        src.start(t, Math.random() * 0.3, dur + 0.02);
    }

    // Upbeat Koshien Brass Band Cheer Loop
    const BRASS_NORMAL = [72, 76, 79, 79, 81, 79, 76, 74, 72, 74, 76, 79, 84, 83, 81, 79];
    const BASS_NORMAL  = [48, 55, 48, 55, 53, 55, 48, 55, 48, 52, 55, 52, 53, 55, 48, 55];
    const BRASS_CHANCE = [76, 79, 81, 84, 83, 81, 79, 76, 74, 76, 79, 81, 84, 86, 88, 84];

    function startBgm(chanceMode) {
        init();
        bgmChanceMode = !!chanceMode;
        if (bgmTimer) return;
        bgmStep = 0;
        bgmTimer = setInterval(() => {
            if (muted || !ctx || ctx.state !== 'running') return;
            const i = bgmStep % 16;
            const mel = bgmChanceMode ? BRASS_CHANCE : BRASS_NORMAL;
            tone(m2f(BASS_NORMAL[i]), m2f(BASS_NORMAL[i]), 0.16, 'triangle', 0.24, bgmGain, 0);
            if (i % 2 === 0 || bgmChanceMode) {
                tone(m2f(mel[i]), m2f(mel[i]), 0.13, 'sawtooth', bgmChanceMode ? 0.065 : 0.055, bgmGain, 0);
            }
            if (i % 4 === 0) tone(128, 50, 0.065, 'sine', 0.22, bgmGain, 0);
            bgmStep++;
        }, 210);
    }

    function setChanceBgm(on) { bgmChanceMode = !!on; }
    function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }

    window.MBB_AUDIO = {
        init,
        startBgm,
        setChanceBgm,
        stopBgm,
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, ctx.currentTime, 0.02);
            return muted;
        },
        playClick(f) {
            tone(f || 760, (f || 760) * 1.16, 0.045, 'triangle', 0.10);
        },
        playPitchRelease(isMagic) {
            noise(0.11, 'bandpass', isMagic ? 1600 : 1100, 1.4, isMagic ? 0.18 : 0.11);
            if (isMagic) {
                tone(340, 880, 0.16, 'sawtooth', 0.12);
                tone(680, 1320, 0.18, 'triangle', 0.10, sfxGain, 0.03);
            } else {
                tone(260, 130, 0.08, 'sine', 0.09);
            }
        },
        playSwing(isPower) {
            noise(isPower ? 0.13 : 0.09, 'bandpass', isPower ? 880 : 1250, 1.2, isPower ? 0.18 : 0.12);
            tone(isPower ? 240 : 320, 110, 0.08, 'triangle', 0.08);
        },
        playBatCrack(quality) {
            // quality: 'hr' | 'solid' | 'weak' | 'foul'
            if (quality === 'hr') {
                // Iconic Koshien metal bat "KAAAAN!!" + stadium roar!
                tone(1320, 1280, 0.36, 'triangle', 0.22);
                tone(2640, 2560, 0.28, 'sine', 0.16);
                tone(3920, 3850, 0.20, 'sine', 0.09);
                tone(210, 75, 0.09, 'triangle', 0.24);
                noise(0.05, 'bandpass', 2400, 1.8, 0.22);
                // Crowd cheer swell
                noise(0.65, 'bandpass', 950, 0.7, 0.16, 0.08);
            } else if (quality === 'solid') {
                tone(1180, 1100, 0.18, 'triangle', 0.18);
                tone(2320, 2240, 0.14, 'sine', 0.11);
                tone(190, 72, 0.07, 'triangle', 0.20);
                noise(0.035, 'bandpass', 2100, 1.6, 0.18);
            } else {
                // Jammed wood/dull bat tap
                tone(390, 180, 0.065, 'triangle', 0.14);
                noise(0.03, 'lowpass', 1200, 1.0, 0.14);
            }
        },
        playMittCatch(fast) {
            // Crisp leather catcher's mitt pop!
            tone(fast ? 165 : 135, 52, 0.065, 'sine', fast ? 0.24 : 0.17);
            noise(0.032, 'bandpass', fast ? 1850 : 1350, 1.5, fast ? 0.22 : 0.15);
        },
        playThrow() {
            noise(0.08, 'bandpass', 1500, 1.2, 0.10);
            tone(320, 180, 0.06, 'sine', 0.08);
        },
        playCall(kind) {
            // 'strike' | 'ball' | 'out' | 'safe' | 'hr'
            if (kind === 'hr') {
                [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, 0.22, 'sawtooth', 0.10, sfxGain, i * 0.075));
                noise(0.75, 'bandpass', 1000, 0.6, 0.18, 0.05);
            } else if (kind === 'safe') {
                tone(660, 880, 0.12, 'triangle', 0.15);
                tone(880, 1175, 0.16, 'triangle', 0.14, sfxGain, 0.08);
            } else if (kind === 'out') {
                tone(330, 220, 0.14, 'sawtooth', 0.12);
                tone(220, 165, 0.18, 'triangle', 0.12, sfxGain, 0.09);
            } else if (kind === 'strike') {
                tone(540, 460, 0.09, 'triangle', 0.12);
            } else {
                tone(360, 390, 0.08, 'sine', 0.09);
            }
        },
        playFanfare(win) {
            const notes = win ? [523, 659, 784, 1046, 784, 1046, 1318] : [392, 349, 311, 261];
            notes.forEach((f, i) => tone(f, f, 0.20, 'triangle', 0.15, sfxGain, i * 0.085));
        }
    };
})();
