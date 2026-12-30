// ============================================================================
// タイムセール無双!! 爆買いサバイバー — Web Audio 効果音＆特売BGMエンジン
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
    let bgmBossMode = false;

    let lastHitAt = 0;
    let lastGemAt = 0;

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.85;
            masterGain.connect(ctx.destination);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.82;
            sfxGain.connect(masterGain);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.24;
            bgmGain.connect(masterGain);

            // Short white noise buffer for punchy impacts & cart rumble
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

    function playTone(f0, f1, dur, type, vol, dest, delay) {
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
        o.start(t); o.stop(t + dur + 0.015);
    }

    function playNoise(dur, filterType, freq, vol, delay) {
        const c = init(); if (!c || muted || !noiseBuf) return;
        const t = c.currentTime + (delay || 0);
        const src = c.createBufferSource();
        src.buffer = noiseBuf;
        const flt = c.createBiquadFilter();
        flt.type = filterType || 'bandpass';
        flt.frequency.setValueAtTime(freq || 1200, t);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.12, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        src.connect(flt); flt.connect(g); g.connect(sfxGain);
        src.start(t, Math.random() * 0.25, dur + 0.015);
    }

    // Energetic Supermarket Time-Sale BGM (142 BPM upbeat bass + melody)
    const MELODY_NORMAL = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 84, 81, 79, 76];
    const BASS_NORMAL   = [48, 48, 55, 48, 53, 53, 55, 55, 48, 48, 52, 55, 53, 55, 48, 55];
    const MELODY_BOSS   = [69, 72, 76, 75, 76, 81, 79, 76, 69, 72, 74, 75, 76, 79, 81, 84];
    const BASS_BOSS     = [45, 45, 52, 45, 48, 48, 50, 52, 45, 45, 50, 52, 48, 50, 52, 45];

    function startBgm(bossMode) {
        init();
        bgmBossMode = !!bossMode;
        if (bgmTimer) return;
        bgmStep = 0;
        const stepMs = 205; // ~146 BPM eighth-note drive
        bgmTimer = setInterval(() => {
            if (muted || !ctx || ctx.state !== 'running') return;
            const i = bgmStep % 16;
            const mel = bgmBossMode ? MELODY_BOSS : MELODY_NORMAL;
            const bas = bgmBossMode ? BASS_BOSS : BASS_NORMAL;
            playTone(m2f(bas[i]), m2f(bas[i]) * 0.98, 0.14, 'triangle', 0.26, bgmGain, 0);
            if (i % 2 === 0 || bgmBossMode) {
                playTone(m2f(mel[i]), m2f(mel[i]), 0.11, bgmBossMode ? 'sawtooth' : 'square', bgmBossMode ? 0.08 : 0.09, bgmGain, 0);
            }
            if (i % 4 === 0) {
                playTone(135, 48, 0.06, 'sine', 0.26, bgmGain, 0);
            }
            bgmStep++;
        }, stepMs);
    }

    function setBossBgm(on) {
        bgmBossMode = !!on;
    }

    function stopBgm() {
        if (bgmTimer) {
            clearInterval(bgmTimer);
            bgmTimer = null;
        }
    }

    window.SS_AUDIO = {
        init,
        startBgm,
        setBossBgm,
        stopBgm,
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02);
            return muted;
        },
        playClick(freq) {
            playTone(freq || 780, (freq || 780) * 1.15, 0.045, 'triangle', 0.10);
        },
        playHit(heavy) {
            const now = performance.now();
            if (now - lastHitAt < (heavy ? 24 : 38)) return;
            lastHitAt = now;
            if (heavy) {
                playTone(210, 68, 0.085, 'triangle', 0.17);
                playNoise(0.035, 'bandpass', 1400, 0.12);
            } else {
                playTone(290, 110, 0.045, 'triangle', 0.09);
                playNoise(0.018, 'bandpass', 1900, 0.07);
            }
        },
        playStickerPulse() {
            // Iconic supermarket register "Pi! Chi-n!"
            playTone(1660, 1660, 0.045, 'square', 0.07);
            playTone(2217, 2217, 0.20, 'sine', 0.12, sfxGain, 0.045);
        },
        playFishSlam() {
            playTone(260, 52, 0.15, 'triangle', 0.22);
            playNoise(0.08, 'lowpass', 950, 0.18);
        },
        playGem(big) {
            const now = performance.now();
            if (!big && now - lastGemAt < 34) return;
            lastGemAt = now;
            const base = big ? 1175 : (880 + Math.random() * 220);
            playTone(base, base * 1.32, 0.06, 'sine', big ? 0.13 : 0.075);
        },
        playHurt() {
            playTone(170, 72, 0.12, 'sawtooth', 0.16);
            playNoise(0.06, 'lowpass', 500, 0.14);
        },
        playLevelUp() {
            [523, 659, 784, 1046].forEach((f, idx) => {
                playTone(f, f, 0.14, 'triangle', 0.15, sfxGain, idx * 0.055);
            });
        },
        playRushStart() {
            playTone(330, 880, 0.18, 'sawtooth', 0.15);
            playTone(660, 1320, 0.22, 'triangle', 0.16, sfxGain, 0.08);
            playNoise(0.14, 'bandpass', 1100, 0.16, 0.04);
        },
        playBossDash() {
            playTone(380, 120, 0.22, 'sawtooth', 0.16);
            playNoise(0.16, 'bandpass', 900, 0.16);
        },
        playBossAlarm() {
            [660, 880, 660, 1174].forEach((f, i) => {
                playTone(f, f, 0.10, 'sawtooth', 0.14, sfxGain, i * 0.09);
            });
        },
        playFanfare(win) {
            const seq = win ? [523, 659, 784, 1046, 1318] : [392, 349, 311, 261];
            seq.forEach((f, i) => {
                playTone(f, f, 0.20, 'triangle', 0.15, sfxGain, i * 0.08);
            });
        }
    };
})();
