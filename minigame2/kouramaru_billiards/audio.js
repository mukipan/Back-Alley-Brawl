// ============================================================================
// 路地裏シェル・ビリヤード!! — プールバーBGM・撞球クラック・ポケット音響エンジン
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

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.88;
            masterGain.connect(ctx.destination);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.88;
            sfxGain.connect(masterGain);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.22;
            bgmGain.connect(masterGain);

            const len = Math.floor(ctx.sampleRate * 0.5);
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
        g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.004);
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
        flt.frequency.setValueAtTime(freq || 1400, t);
        if (q) flt.Q.setValueAtTime(q, t);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.10, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        src.connect(flt); flt.connect(g); g.connect(sfxGain);
        src.start(t, Math.random() * 0.2, dur + 0.02);
    }

    // Smooth Back-Alley Pool-Bar Walking Bass + Lounge Rhodes Chords!
    const WALK_BASS = [45, 48, 50, 51, 52, 50, 48, 47, 43, 47, 50, 53, 52, 50, 47, 43];
    const CHORDS = [
        [60, 64, 67, 71],
        [57, 60, 64, 67],
        [62, 65, 69, 72],
        [59, 62, 65, 69]
    ];

    function startBgm() {
        init();
        if (bgmTimer) return;
        bgmStep = 0;
        bgmTimer = setInterval(() => {
            if (muted || !ctx || ctx.state !== 'running') return;
            const i = bgmStep % 16;
            tone(m2f(WALK_BASS[i]), m2f(WALK_BASS[i]) * 0.995, 0.28, 'triangle', 0.22, bgmGain, 0);
            if (i % 4 === 0) {
                const ch = CHORDS[Math.floor(i / 4) % CHORDS.length];
                ch.forEach((n) => tone(m2f(n), m2f(n), 0.55, 'sine', 0.055, bgmGain, 0.01));
            }
            if (i % 2 === 1) {
                noise(0.035, 'highpass', 5200, 1.0, 0.035);
            }
            bgmStep++;
        }, 280);
    }

    function stopBgm() {
        if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    }

    window.KB_AUDIO = {
        init,
        startBgm,
        stopBgm,
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, ctx.currentTime, 0.02);
            return muted;
        },
        playClick(f) { tone(f || 780, (f || 780) * 1.12, 0.04, 'triangle', 0.10); },
        playCueHit(power, isTurbo) {
            const v = 0.12 + Math.min(1, power || 0.6) * 0.18;
            // Wood cue tip thwack + shell spin whoosh!
            tone(isTurbo ? 320 : 210, 92, 0.085, 'triangle', v);
            noise(0.06, 'bandpass', isTurbo ? 2400 : 1700, 1.6, v * 0.9);
            if (isTurbo) {
                tone(520, 1180, 0.22, 'sawtooth', 0.12, sfxGain, 0.02);
            }
        },
        playBallCollide(strength) {
            const s = Math.max(0.15, Math.min(1, strength || 0.5));
            // Classic ivory billiard clack + playful run-start squeak!
            tone(2200 + Math.random() * 280, 1550, 0.028, 'sine', 0.08 + s * 0.18);
            noise(0.025, 'bandpass', 3600, 2.5, 0.06 + s * 0.16);
        },
        playRailBounce(strength) {
            const s = Math.max(0.15, Math.min(1, strength || 0.4));
            tone(145, 68, 0.065, 'sine', 0.06 + s * 0.14);
        },
        playPocketDrop(is9Ball, isScratch) {
            if (isScratch) {
                tone(320, 150, 0.24, 'sawtooth', 0.14);
                tone(220, 110, 0.28, 'sawtooth', 0.13, sfxGain, 0.12);
                return;
            }
            // Pocket drop clunk + celebratory chime!
            tone(160, 72, 0.09, 'sine', 0.16);
            const seq = is9Ball ? [523, 659, 784, 1046, 1318, 1568] : [659, 880, 1175];
            seq.forEach((f, idx) => tone(f, f, 0.18, 'triangle', 0.14, sfxGain, 0.04 + idx * 0.065));
        },
        playSkillActivate() {
            [440, 660, 880, 1320].forEach((f, i) => tone(f, f * 1.05, 0.16, 'sawtooth', 0.09, sfxGain, i * 0.045));
        },
        playFanfare(win) {
            const seq = win ? [523, 659, 784, 1046, 1318] : [330, 294, 262, 220];
            seq.forEach((f, i) => tone(f, f, 0.24, win ? 'triangle' : 'sawtooth', 0.14, sfxGain, i * 0.09));
        }
    };
})();
