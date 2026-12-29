// ============================================================================
// BACK ALLEY MEDAL PUSHER 777 — Web Audio Arcade Casino Sound Engine
// 金属メダル落下音・チャリン回収音・チェッカー通過音・スロット回転＆リーチ・
// 777フィーバーファンファーレ・ジャックポットルーレット音
// ============================================================================
(function () {
    'use strict';

    let ctx = null;
    let muted = false;
    let lastClinkAt = 0;
    let lastCollectAt = 0;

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
        o.start(t0); o.stop(t0 + dur + 0.02);
    }

    // Crisp metallic coin clink onto metal shelf
    function playCoinDrop() {
        if (muted) return;
        const now = performance.now();
        if (now - lastClinkAt < 38) return;
        lastClinkAt = now;
        const base = 2400 + Math.random() * 520;
        tone(base, 0.065, 'triangle', 0.055, 0, base * 1.12);
        tone(base * 1.48, 0.045, 'sine', 0.032, 0.006);
    }

    // Bright "Chariin!" payout coin collected over front lip
    function playCoinCollect(isBig) {
        if (muted) return;
        const now = performance.now();
        if (!isBig && now - lastCollectAt < 34) return;
        lastCollectAt = now;
        const f1 = isBig ? 1568 : (1318 + Math.random() * 140);
        const f2 = isBig ? 2349 : (f1 * 1.335);
        tone(f1, 0.09, 'sine', isBig ? 0.095 : 0.068, 0);
        tone(f2, 0.14, 'triangle', isBig ? 0.085 : 0.058, 0.042);
        if (isBig) tone(3136, 0.22, 'sine', 0.06, 0.085);
    }

    // Checker gate passed -> slot stock added!
    function playChecker() {
        tone(987.77, 0.08, 'triangle', 0.085, 0);
        tone(1318.5, 0.11, 'triangle', 0.09, 0.055);
        tone(1975.5, 0.16, 'sine', 0.065, 0.11);
    }

    // Slot reel stop mechanical thud + chime
    function playReelStop(idx) {
        const pitches = [440, 523.25, 659.25];
        tone(160, 0.07, 'square', 0.055, 0, 80);
        tone(pitches[idx % 3] || 523.25, 0.09, 'triangle', 0.075, 0.015);
    }

    // Reach! (2 matching reels — rising arcade tension)
    function playReach() {
        [523.25, 659.25, 783.99, 1046.5, 1174.66].forEach((f, i) => {
            tone(f, 0.11, 'sawtooth', 0.052, i * 0.055);
        });
    }

    // Normal Slot Win Fanfare
    function playSlotWin(big) {
        const notes = big
            ? [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98]
            : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
            const isLast = i === notes.length - 1;
            tone(f, isLast ? 0.36 : 0.10, 'triangle', 0.09, i * 0.075);
            if (big) tone(f * 0.5, isLast ? 0.36 : 0.09, 'sawtooth', 0.035, i * 0.075);
        });
    }

    // 777 FEVER / MEGA JACKPOT Explosion!
    function playJackpot() {
        const fan = [
            [523.25, 0.00, 0.10], [659.25, 0.10, 0.10], [783.99, 0.20, 0.10],
            [1046.5, 0.30, 0.22], [783.99, 0.54, 0.11], [1046.5, 0.66, 0.11],
            [1318.5, 0.78, 0.24], [1567.98, 1.04, 0.52]
        ];
        fan.forEach(([f, d, dur]) => {
            tone(f, dur, 'sawtooth', 0.065, d);
            tone(f * 0.5, dur, 'triangle', 0.075, d);
        });
    }

    // Heavy glass orb drop thud
    function playOrbDrop() {
        tone(220, 0.16, 'sine', 0.11, 0, 95);
        tone(880, 0.18, 'triangle', 0.065, 0.02, 1320);
    }

    // Roulette peg tick
    function playWheelTick(speedRatio) {
        const f = 920 + (speedRatio || 0.5) * 480;
        tone(f, 0.032, 'triangle', 0.055, 0);
    }

    // Guard wall raise
    function playGuardUp() {
        tone(392, 0.12, 'triangle', 0.075, 0, 784);
        tone(784, 0.18, 'sine', 0.065, 0.09, 1046.5);
    }

    let lastBashAt = 0;
    function playKinokoSpawn() {
        tone(280, 0.14, 'sawtooth', 0.075, 0, 520);
        tone(420, 0.18, 'square', 0.055, 0.07, 680);
        tone(660, 0.22, 'triangle', 0.08, 0.14, 480);
    }
    function playKinokoSplit() {
        tone(340, 0.09, 'triangle', 0.07, 0, 740);
        tone(560, 0.12, 'sine', 0.065, 0.05, 980);
    }
    function playKinokoBash() {
        if (muted) return;
        const now = performance.now();
        if (now - lastBashAt < 90) return;
        lastBashAt = now;
        tone(175, 0.08, 'square', 0.055, 0, 95);
        tone(1450 + Math.random() * 400, 0.05, 'triangle', 0.04, 0.01);
    }
    function playKinokoWiltCoin() {
        tone(520, 0.16, 'sine', 0.06, 0, 220);
        tone(1318.5, 0.12, 'triangle', 0.085, 0.12, 1760);
        tone(2093.0, 0.18, 'sine', 0.075, 0.18);
    }

    function playClick(pitch) {
        tone(pitch || 720, 0.045, 'sine', 0.055, 0, (pitch || 720) * 1.18);
    }

    window.MP_AUDIO = {
        init,
        isMuted() { return muted; },
        toggleMute() { muted = !muted; return muted; },
        playCoinDrop,
        playCoinCollect,
        playChecker,
        playReelStop,
        playReach,
        playSlotWin,
        playJackpot,
        playOrbDrop,
        playWheelTick,
        playGuardUp,
        playKinokoSpawn,
        playKinokoSplit,
        playKinokoBash,
        playKinokoWiltCoin,
        playClick
    };
})();
