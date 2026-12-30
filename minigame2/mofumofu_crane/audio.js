// ============================================================================
// 路地裏UFOキャッチャー!! — ゲーセンBGM・クレーンモーター・GETファンファーレ音響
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
    let bgmPanicMode = false; // Triggers eerie off-key twist when Mofumofu's zipper breaks!

    let motorOsc = null;
    let motorGain = null;

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.88;
            masterGain.connect(ctx.destination);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.86;
            sfxGain.connect(masterGain);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.22;
            bgmGain.connect(masterGain);

            const len = Math.floor(ctx.sampleRate * 0.6);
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
        g.gain.linearRampToValueAtTime(vol || 0.12, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        src.connect(flt); flt.connect(g); g.connect(sfxGain);
        src.start(t, Math.random() * 0.25, dur + 0.02);
    }

    // Cheerful Arcade UFO-Catcher Pop Loop (switches to slightly detuned music-box when Mofumofu panics!)
    const POP_MEL  = [76, 79, 84, 83, 79, 76, 74, 79, 81, 84, 86, 84, 83, 79, 76, 79];
    const POP_BASS = [60, 55, 57, 52, 53, 55, 60, 55, 53, 55, 57, 53, 55, 59, 60, 55];

    function startBgm() {
        init();
        if (bgmTimer) return;
        bgmStep = 0;
        bgmTimer = setInterval(() => {
            if (muted || !ctx || ctx.state !== 'running') return;
            const i = bgmStep % 16;
            const detune = bgmPanicMode ? ((i % 3 === 0) ? -0.35 : 0.25) : 0;
            tone(m2f(POP_BASS[i]), m2f(POP_BASS[i]), 0.16, 'triangle', 0.20, bgmGain, 0);
            tone(m2f(POP_MEL[i] + detune), m2f(POP_MEL[i] + detune), 0.13, bgmPanicMode ? 'sine' : 'square', bgmPanicMode ? 0.12 : 0.055, bgmGain, 0);
            if (i % 4 === 0) tone(150, 62, 0.05, 'sine', 0.16, bgmGain, 0);
            bgmStep++;
        }, 215);
    }

    function stopBgm() {
        if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
        setMotorHum(false);
    }

    function setMotorHum(on, pitch) {
        const c = init();
        if (!c || muted || !on) {
            if (motorGain && ctx) {
                try { motorGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); } catch (_) {}
            }
            return;
        }
        if (!motorOsc) {
            motorOsc = c.createOscillator();
            motorGain = c.createGain();
            const flt = c.createBiquadFilter();
            flt.type = 'lowpass'; flt.frequency.value = 460;
            motorOsc.type = 'sawtooth';
            motorOsc.frequency.value = pitch || 140;
            motorGain.gain.value = 0.0001;
            motorOsc.connect(flt); flt.connect(motorGain); motorGain.connect(sfxGain);
            motorOsc.start();
        }
        motorOsc.frequency.setTargetAtTime(pitch || 140, c.currentTime, 0.03);
        motorGain.gain.setTargetAtTime(0.055, c.currentTime, 0.03);
    }

    window.MC_AUDIO = {
        init,
        startBgm,
        stopBgm,
        setPanicMode(on) { bgmPanicMode = !!on; },
        setMotorHum,
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, ctx.currentTime, 0.02);
            if (muted) setMotorHum(false);
            return muted;
        },
        playClick(f) { tone(f || 820, (f || 820) * 1.15, 0.045, 'triangle', 0.11); },
        playCoinInsert() {
            tone(1318, 1318, 0.06, 'sine', 0.15, sfxGain, 0);
            tone(1975, 1975, 0.22, 'sine', 0.16, sfxGain, 0.055);
        },
        playClawGrab() {
            tone(420, 280, 0.08, 'triangle', 0.12);
            noise(0.05, 'bandpass', 1600, 1.6, 0.10);
        },
        playBump(hard) {
            tone(hard ? 160 : 210, 75, 0.055, 'sine', hard ? 0.11 : 0.06);
        },
        playZipperRip() {
            // Iconic Mofumofu back-zipper eerie rip!
            for (let k = 0; k < 6; k++) {
                tone(540 + k * 90, 420 + k * 70, 0.04, 'sawtooth', 0.09, sfxGain, k * 0.035);
            }
            noise(0.18, 'bandpass', 2200, 2.4, 0.14, 0.02);
        },
        playPrizeGet(rarity) {
            const isHigh = (rarity === 'SSR' || rarity === 'SR');
            const seq = isHigh
                ? [523, 659, 784, 1046, 988, 1046, 1318, 1568]
                : [523, 659, 784, 1046, 1318];
            seq.forEach((f, idx) => tone(f, f, 0.20, isHigh ? 'sawtooth' : 'triangle', isHigh ? 0.10 : 0.15, sfxGain, idx * 0.075));
            if (isHigh) noise(0.45, 'bandpass', 1200, 0.8, 0.14, 0.10);
        },
        playMiss() {
            tone(340, 260, 0.16, 'triangle', 0.11);
            tone(260, 210, 0.20, 'triangle', 0.10, sfxGain, 0.12);
        },
        playAssistReady() {
            [660, 880, 1175, 1320].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.14, sfxGain, i * 0.055));
        }
    };
})();
