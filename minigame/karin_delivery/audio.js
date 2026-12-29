// ============================================================================
// 3分厳守!! ママチャリ爆走デリバリー — Web Audio Arcade Action SFX Engine
// ママチャリベル・ウィリージャンプ・ジャスト回避・ドリフト・配達完了・
// ボス警報・スープこぼれ・称号獲得＆ステージクリアファンファーレ
// ============================================================================
(function () {
    'use strict';

    let ctx = null;
    let muted = false;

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

    function tone(freq, dur, type, vol, delay, endFreq) {
        if (muted) return;
        const c = init(); if (!c) return;
        const t0 = c.currentTime + (delay || 0);
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t0);
        if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t0); o.stop(t0 + dur + 0.025);
    }

    function noiseBurst(dur, freq, q, vol, delay) {
        if (muted) return;
        const c = init(); if (!c) return;
        const t0 = c.currentTime + (delay || 0);
        const len = Math.max(1, Math.floor(c.sampleRate * dur));
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource();
        src.buffer = buf;
        const flt = c.createBiquadFilter();
        flt.type = 'bandpass'; flt.frequency.value = freq || 900; flt.Q.value = q || 1.2;
        const g = c.createGain();
        g.gain.setValueAtTime(vol || 0.12, t0);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
        src.connect(flt); flt.connect(g); g.connect(c.destination);
        src.start(t0);
    }

    // Classic Mama-chari Bell ("チリンチリン!")
    function playBell() {
        tone(2217.5, 0.14, 'sine', 0.085, 0);
        tone(3322.4, 0.10, 'triangle', 0.045, 0.005);
        tone(2217.5, 0.18, 'sine', 0.09, 0.095);
        tone(3322.4, 0.12, 'triangle', 0.05, 0.10);
    }

    // Crisp tire swoosh on lane drift
    function playLaneShift(dir) {
        const f0 = dir > 0 ? 320 : 280;
        tone(f0, 0.075, 'triangle', 0.055, 0, f0 * 1.45);
        noiseBurst(0.055, 1600, 2.2, 0.035, 0);
    }

    // Wheelie jump launch
    function playJump() {
        tone(240, 0.15, 'triangle', 0.085, 0, 640);
        tone(420, 0.12, 'sine', 0.05, 0.03, 880);
    }

    // Fast-fall slam landing
    function playSlam() {
        tone(190, 0.11, 'square', 0.065, 0, 72);
        noiseBurst(0.08, 420, 1.0, 0.08, 0);
    }

    // JUST DODGE! Sharp arcade slow-mo spark ping
    function playJustDodge() {
        tone(880, 0.09, 'triangle', 0.09, 0, 1318.5);
        tone(1760, 0.18, 'sine', 0.085, 0.045, 2093);
        tone(587.3, 0.12, 'sawtooth', 0.04, 0.02, 1174.6);
    }

    // Road coin pickup
    function playCoin() {
        tone(1318.5, 0.07, 'sine', 0.065, 0);
        tone(1760.0, 0.11, 'triangle', 0.06, 0.04);
    }

    // Successful ramen delivery ("へいお待ち!!")
    function playDeliver(isVip) {
        playBell();
        const seq = isVip
            ? [587.33, 739.99, 880.0, 1174.66, 1479.98]
            : [523.25, 659.25, 783.99, 1046.5];
        seq.forEach((f, i) => {
            tone(f, i === seq.length - 1 ? 0.28 : 0.09, 'triangle', 0.085, 0.04 + i * 0.055);
        });
    }

    // Missed delivery gate
    function playMissDeliver() {
        tone(330, 0.14, 'sawtooth', 0.06, 0, 220);
        tone(220, 0.18, 'sawtooth', 0.055, 0.11, 155);
    }

    // Crash / soup spill
    function playCrash() {
        tone(160, 0.24, 'sawtooth', 0.11, 0, 52);
        noiseBurst(0.22, 650, 0.9, 0.14, 0);
        noiseBurst(0.14, 2400, 1.8, 0.06, 0.04);
    }

    // Boss warning siren
    function playBossWarn() {
        for (let i = 0; i < 3; i++) {
            tone(580, 0.14, 'sawtooth', 0.065, i * 0.22, 860);
            tone(860, 0.10, 'square', 0.04, i * 0.22 + 0.11, 520);
        }
    }

    // Stage Clear Fanfare
    function playStageClear() {
        const notes = [
            [523.25, 0.00, 0.10], [659.25, 0.10, 0.10], [783.99, 0.20, 0.10],
            [1046.5, 0.32, 0.24], [880.00, 0.58, 0.12], [1046.5, 0.72, 0.12],
            [1318.5, 0.86, 0.45]
        ];
        notes.forEach(([f, d, dur]) => {
            tone(f, dur, 'triangle', 0.095, d);
            tone(f * 0.5, dur, 'sawtooth', 0.038, d);
        });
    }

    // Game Over / Time Up
    function playGameOver() {
        [392.0, 349.23, 311.13, 261.63].forEach((f, i) => {
            tone(f, i === 3 ? 0.42 : 0.16, 'sawtooth', 0.065, i * 0.16);
        });
    }

    // Upgrade & Title Unlock Chime
    function playUpgrade() {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            tone(f, i === 4 ? 0.26 : 0.075, 'triangle', 0.08, i * 0.045);
        });
    }

    function playClick(pitch) {
        tone(pitch || 740, 0.045, 'sine', 0.055, 0, (pitch || 740) * 1.18);
    }

    window.KD_AUDIO = {
        init,
        isMuted() { return muted; },
        toggleMute() { muted = !muted; return muted; },
        playBell,
        playLaneShift,
        playJump,
        playSlam,
        playJustDodge,
        playCoin,
        playDeliver,
        playMissDeliver,
        playCrash,
        playBossWarn,
        playStageClear,
        playGameOver,
        playUpgrade,
        playClick
    };
})();
