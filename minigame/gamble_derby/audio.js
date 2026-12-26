// ============================================================================
// BACK ALLEY DERBY — Web Audio Broadcast Sound Engine
// グレード別ブラスファンファーレ・ゲート開放音・芝/ダート蹄音・歓声スウェル・写真判定音
// ============================================================================
(function () {
    'use strict';

    let ctx = null;
    let muted = false;
    let crowdNode = null;
    let crowdGain = null;
    let crowdFilter = null;

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) ctx = new AC();
        }
        if (ctx && ctx.state === 'suspended') {
            try { ctx.resume(); } catch (_) {}
        }
        return ctx;
    }

    function createNoiseBuffer(c, seconds) {
        const len = Math.floor(c.sampleRate * seconds);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + w * 0.029;
            b1 = 0.985 * b1 + w * 0.032;
            b2 = 0.950 * b2 + w * 0.048;
            data[i] = (b0 + b1 + b2 + w * 0.08) * 1.4;
        }
        return buf;
    }

    function brassNote(c, freq, startT, dur, vol) {
        const g = c.createGain();
        const flt = c.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(freq * 4.2, startT);
        flt.frequency.exponentialRampToValueAtTime(freq * 2.1, startT + dur);

        g.gain.setValueAtTime(0.0001, startT);
        g.gain.linearRampToValueAtTime(vol, startT + 0.028);
        g.gain.setValueAtTime(vol * 0.88, startT + Math.max(0.04, dur - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, startT + dur + 0.04);

        const o1 = c.createOscillator();
        const o2 = c.createOscillator();
        o1.type = 'sawtooth';
        o2.type = 'triangle';
        o1.frequency.setValueAtTime(freq, startT);
        o2.frequency.setValueAtTime(freq * 1.003, startT);

        o1.connect(flt);
        o2.connect(flt);
        flt.connect(g);
        g.connect(c.destination);

        o1.start(startT);
        o2.start(startT);
        o1.stop(startT + dur + 0.06);
        o2.stop(startT + dur + 0.06);
    }

    function timpaniHit(c, freq, startT, vol) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq * 1.25, startT);
        o.frequency.exponentialRampToValueAtTime(freq, startT + 0.14);
        g.gain.setValueAtTime(0.0001, startT);
        g.gain.linearRampToValueAtTime(vol, startT + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, startT + 0.36);
        o.connect(g); g.connect(c.destination);
        o.start(startT); o.stop(startT + 0.38);
    }

    function playFanfare(grade) {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime + 0.03;
        // Notes in Hz
        const G4 = 392.0, A4 = 440.0, B4 = 493.88, C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880.0, C6 = 1046.5;
        let seq;
        if (grade === 'KI') {
            // 異種カオス重賞『KI』専用・緊迫＆高揚ハイテンションファンファーレ！
            const D4 = 293.66, Eb5 = 622.25, Bb4 = 466.16, Bb5 = 932.33;
            seq = [
                [D5, 0.00, 0.11], [D5, 0.13, 0.11], [F5, 0.26, 0.18],
                [D5, 0.46, 0.12], [G5, 0.60, 0.22], [A5, 0.84, 0.24],
                [Bb5, 1.10, 0.18], [A5, 1.30, 0.14], [G5, 1.46, 0.16],
                [A5, 1.64, 0.22], [C6, 1.88, 0.16], [D5 * 2, 2.06, 0.68]
            ];
            [0.0, 0.26, 0.60, 1.10, 1.64, 2.06].forEach((dt, i) => timpaniHit(c, i === 5 ? 146.8 : 110.0, now + dt, 0.19));
            brassNote(c, A5, now + 2.06, 0.68, 0.055);
            brassNote(c, F5, now + 2.06, 0.68, 0.048);
        } else if (grade === 'GI') {
            // 壮大GIファンファーレ（トランペット＆ティンパニ）
            seq = [
                [C5, 0.00, 0.14], [C5, 0.16, 0.14], [C5, 0.32, 0.14],
                [E5, 0.48, 0.28], [G5, 0.78, 0.28], [E5, 1.08, 0.16],
                [F5, 1.26, 0.24], [A5, 1.52, 0.30], [G5, 1.84, 0.20],
                [E5, 2.06, 0.16], [G5, 2.24, 0.22], [C6, 2.48, 0.72]
            ];
            [0.0, 0.48, 0.78, 1.52, 2.48].forEach((dt, i) => timpaniHit(c, i === 4 ? 130.8 : 98.0, now + dt, 0.18));
            brassNote(c, G5, now + 2.48, 0.72, 0.055);
            brassNote(c, E5, now + 2.48, 0.72, 0.05);
        } else if (grade === 'GII' || grade === 'GIII') {
            // 重賞ファンファーレ
            seq = [
                [G4, 0.00, 0.15], [C5, 0.17, 0.15], [E5, 0.34, 0.24],
                [D5, 0.60, 0.16], [E5, 0.78, 0.16], [G5, 0.96, 0.36],
                [F5, 1.35, 0.18], [G5, 1.55, 0.56]
            ];
            [0.0, 0.96, 1.55].forEach((dt) => timpaniHit(c, 110.0, now + dt, 0.14));
        } else {
            // 一般・オープン戦ファンファーレ
            seq = [
                [G4, 0.00, 0.14], [C5, 0.15, 0.14], [E5, 0.30, 0.22],
                [G5, 0.54, 0.22], [E5, 0.78, 0.15], [G5, 0.95, 0.48]
            ];
            timpaniHit(c, 130.8, now + 0.95, 0.12);
        }
        seq.forEach(([f, t0, d]) => brassNote(c, f, now + t0, d, 0.078));
    }

    function playGateOpen() {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime;
        // 1. Metallic gate clang
        const src = c.createBufferSource();
        src.buffer = createNoiseBuffer(c, 0.28);
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 1.4;
        const g = c.createGain();
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        src.connect(bp); bp.connect(g); g.connect(c.destination);
        src.start(now);

        // 2. Starting bell ring
        [1480, 2217].forEach((f, idx) => {
            const o = c.createOscillator();
            const bg = c.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(f, now + idx * 0.01);
            bg.gain.setValueAtTime(0.10, now);
            bg.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);
            o.connect(bg); bg.connect(c.destination);
            o.start(now); o.stop(now + 0.48);
        });
    }

    function playHoofbeat(surface, intensity) {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime;
        const src = c.createBufferSource();
        src.buffer = createNoiseBuffer(c, 0.07);
        const flt = c.createBiquadFilter();
        flt.type = surface === 'dirt' ? 'bandpass' : 'lowpass';
        flt.frequency.value = surface === 'dirt' ? (420 + Math.random() * 240) : (230 + Math.random() * 110);
        flt.Q.value = surface === 'dirt' ? 1.6 : 0.9;
        const g = c.createGain();
        const v = Math.max(0.02, Math.min(0.12, (intensity || 0.5) * 0.095));
        g.gain.setValueAtTime(v, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
        src.connect(flt); flt.connect(g); g.connect(c.destination);
        src.start(now);
    }

    function startCrowdRoar() {
        if (muted) return;
        const c = init(); if (!c) return;
        stopCrowdRoar();
        const buf = createNoiseBuffer(c, 3.0);
        crowdNode = c.createBufferSource();
        crowdNode.buffer = buf;
        crowdNode.loop = true;

        crowdFilter = c.createBiquadFilter();
        crowdFilter.type = 'bandpass';
        crowdFilter.frequency.value = 620;
        crowdFilter.Q.value = 0.7;

        crowdGain = c.createGain();
        crowdGain.gain.setValueAtTime(0.001, c.currentTime);
        crowdGain.gain.linearRampToValueAtTime(0.032, c.currentTime + 0.5);

        crowdNode.connect(crowdFilter);
        crowdFilter.connect(crowdGain);
        crowdGain.connect(c.destination);
        crowdNode.start();
    }

    function updateCrowdRoar(excitement) {
        if (muted || !ctx || !crowdGain || !crowdFilter) return;
        const e = Math.max(0, Math.min(1, excitement || 0));
        const now = ctx.currentTime;
        crowdGain.gain.setTargetAtTime(0.022 + e * 0.095, now, 0.16);
        crowdFilter.frequency.setTargetAtTime(540 + e * 680, now, 0.2);
    }

    function stopCrowdRoar() {
        if (crowdNode) {
            try {
                if (crowdGain && ctx) {
                    crowdGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.18);
                }
                const n = crowdNode;
                setTimeout(() => { try { n.stop(); } catch (_) {} }, 350);
            } catch (_) {}
            crowdNode = null;
            crowdGain = null;
            crowdFilter = null;
        }
    }

    function playAwaken() {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime;
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(f, now + i * 0.045);
            g.gain.setValueAtTime(0.001, now + i * 0.045);
            g.gain.linearRampToValueAtTime(0.11, now + i * 0.045 + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.24);
            o.connect(g); g.connect(c.destination);
            o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.26);
        });
    }

    function playShutter() {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime;
        [0, 0.065].forEach((dt) => {
            const src = c.createBufferSource();
            src.buffer = createNoiseBuffer(c, 0.04);
            const hp = c.createBiquadFilter();
            hp.type = 'highpass'; hp.frequency.value = 1800;
            const g = c.createGain();
            g.gain.setValueAtTime(0.15, now + dt);
            g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.035);
            src.connect(hp); hp.connect(g); g.connect(c.destination);
            src.start(now + dt);
        });
    }

    function playPayout(bigWin) {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime;
        const notes = bigWin
            ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5]
            : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
            brassNote(c, f, now + i * 0.09, i === notes.length - 1 ? 0.45 : 0.11, 0.085);
        });
    }

    function playClick(pitch) {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(pitch || 680, now);
        o.frequency.exponentialRampToValueAtTime((pitch || 680) * 1.25, now + 0.045);
        g.gain.setValueAtTime(0.065, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        o.connect(g); g.connect(c.destination);
        o.start(now); o.stop(now + 0.055);
    }

    function playBet() { playClick(880); }
    function playCancel() { playClick(340); }

    window.GD_AUDIO = {
        init,
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (muted) stopCrowdRoar();
            return muted;
        },
        playFanfare,
        playGateOpen,
        playHoofbeat,
        startCrowdRoar,
        updateCrowdRoar,
        stopCrowdRoar,
        playAwaken,
        playShutter,
        playPayout,
        playClick,
        playBet,
        playCancel
    };
})();
