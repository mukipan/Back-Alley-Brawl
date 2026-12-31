// ============================================================================
// タナカの定時退社ディフェンス!! — オフィス疾走BGM・設置・攻撃・有給スタンプ効果音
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
    let bossMode = false;

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.88;
            masterGain.connect(ctx.destination);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.84;
            sfxGain.connect(masterGain);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.20;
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
        g.gain.linearRampToValueAtTime(vol || 0.12, t + 0.004);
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

    // Energetic 17:55 "Beat the Clock!" Synth-Funk Office Defense Loop!
    const MEL_NORMAL = [72, 76, 79, 84, 79, 76, 74, 79, 77, 81, 84, 81, 79, 76, 74, 72];
    const MEL_BOSS   = [69, 72, 76, 75, 72, 69, 68, 71, 69, 76, 81, 80, 76, 72, 71, 69];
    const BASS_LINE  = [48, 48, 55, 48, 50, 50, 55, 50, 53, 53, 57, 53, 55, 55, 59, 55];

    function startBgm() {
        init();
        if (bgmTimer) return;
        bgmStep = 0;
        bgmTimer = setInterval(() => {
            if (muted || !ctx || ctx.state !== 'running') return;
            const i = bgmStep % 16;
            const mel = bossMode ? MEL_BOSS : MEL_NORMAL;
            const bNote = bossMode ? (BASS_LINE[i] - 3) : BASS_LINE[i];
            tone(m2f(bNote), m2f(bNote), 0.14, 'triangle', 0.20, bgmGain, 0);
            tone(m2f(mel[i]), m2f(mel[i]), 0.11, bossMode ? 'sawtooth' : 'square', bossMode ? 0.055 : 0.045, bgmGain, 0);
            if (i % 4 === 0) tone(140, 52, 0.05, 'sine', 0.18, bgmGain, 0);
            if (i % 4 === 2) noise(0.035, 'highpass', 4800, 1.0, 0.045);
            bgmStep++;
        }, 185);
    }

    function stopBgm() {
        if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
        bossMode = false;
    }

    let lastShotSfx = 0;
    window.TD_AUDIO = {
        init,
        startBgm,
        stopBgm,
        setBossMode(on) { bossMode = !!on; },
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, ctx.currentTime, 0.02);
            return muted;
        },
        playClick(f) { tone(f || 780, (f || 780) * 1.15, 0.04, 'triangle', 0.10); },
        playPlace() {
            tone(523, 784, 0.09, 'triangle', 0.15);
            tone(784, 1046, 0.10, 'sine', 0.12, sfxGain, 0.045);
        },
        playUpgrade() {
            [587, 784, 1046, 1318].forEach((f, idx) => tone(f, f, 0.12, 'triangle', 0.13, sfxGain, idx * 0.045));
        },
        playSell() {
            tone(880, 1175, 0.08, 'sine', 0.12);
            tone(1175, 1480, 0.10, 'sine', 0.10, sfxGain, 0.04);
        },
        playShot(kind) {
            const now = performance.now();
            if (now - lastShotSfx < 55) return; // Throttle dense tower fire!
            lastShotSfx = now;
            if (kind === 'melee') {
                tone(220, 95, 0.06, 'sawtooth', 0.09);
                noise(0.04, 'bandpass', 1400, 1.4, 0.09);
            } else if (kind === 'bomb') {
                tone(180, 62, 0.14, 'sawtooth', 0.13);
                noise(0.11, 'lowpass', 900, 1.0, 0.14);
            } else if (kind === 'laser') {
                tone(920, 280, 0.15, 'sawtooth', 0.10);
                tone(1320, 440, 0.12, 'triangle', 0.08, sfxGain, 0.02);
            } else if (kind === 'slow') {
                tone(680, 980, 0.08, 'sine', 0.08);
            } else {
                tone(540, 320, 0.055, 'triangle', 0.08);
            }
        },
        playEnemyDefeat(isBoss) {
            if (isBoss) {
                [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, 0.22, 'sawtooth', 0.11, sfxGain, i * 0.065));
                noise(0.32, 'lowpass', 820, 0.8, 0.18, 0.04);
            } else {
                tone(620, 960, 0.06, 'sine', 0.07);
            }
        },
        playGateHit() {
            tone(190, 62, 0.18, 'sawtooth', 0.20);
            noise(0.14, 'lowpass', 720, 1.0, 0.18);
        },
        playBossAlarm() {
            [620, 460, 620, 460].forEach((f, i) => tone(f, f * 0.92, 0.16, 'sawtooth', 0.14, sfxGain, i * 0.16));
        },
        playBossSkill(kind) {
            if (kind === 'jam') {
                // Copier crunch & beep error!
                noise(0.22, 'bandpass', 1800, 2.2, 0.16);
                tone(960, 960, 0.08, 'square', 0.10, sfxGain, 0.04);
                tone(640, 640, 0.12, 'square', 0.10, sfxGain, 0.14);
            } else if (kind === 'shield') {
                // Neon KPI barrier power-up!
                tone(340, 880, 0.24, 'triangle', 0.14);
                tone(510, 1180, 0.24, 'sine', 0.11, sfxGain, 0.05);
            } else {
                // Deep ominous clock-rewind chime (Overtime Lord!)
                tone(180, 62, 0.36, 'sawtooth', 0.16);
                [880, 659, 440].forEach((f, idx) => tone(f, f * 0.92, 0.18, 'triangle', 0.13, sfxGain, idx * 0.09));
            }
        },
        playPaidLeaveStamp() {
            // Iconic heavy "HANKO STAMP" thud + triumphant chime!
            tone(150, 48, 0.22, 'sine', 0.26);
            noise(0.15, 'bandpass', 1100, 1.2, 0.22);
            [523, 659, 784, 1046, 1568].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.14, sfxGain, 0.08 + i * 0.055));
        },
        playFanfare(win) {
            const seq = win ? [523, 659, 784, 1046, 1318] : [330, 294, 262, 196];
            seq.forEach((f, i) => tone(f, f, 0.24, win ? 'triangle' : 'sawtooth', 0.14, sfxGain, i * 0.095));
        }
    };
})();
