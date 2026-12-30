// ============================================================================
// 深夜の路地裏かくれんぼ脱出!! — ホラー音響・心拍・怨霊絶叫・効果音エンジン
// ============================================================================
(function () {
    'use strict';

    let ctx = null;
    let masterGain = null;
    let sfxGain = null;
    let ambGain = null;
    let noiseBuf = null;
    let muted = false;

    let ambTimer = null;
    let ambStep = 0;
    let chaseIntensity = 0; // 0..1 proximity / chase tension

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

            ambGain = ctx.createGain();
            ambGain.gain.value = 0.28;
            ambGain.connect(masterGain);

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

    function tone(f0, f1, dur, type, vol, dest, delay) {
        const c = init(); if (!c || muted) return;
        const t = c.currentTime + (delay || 0);
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(f0, t);
        if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(22, f1), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.006);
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
        flt.frequency.setValueAtTime(freq || 900, t);
        if (q) flt.Q.setValueAtTime(q, t);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.12, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        src.connect(flt); flt.connect(g); g.connect(sfxGain);
        src.start(t, Math.random() * 0.25, dur + 0.02);
    }

    // Eerie Midnight Ward Music-Box / Low Drone Loop + Tense Chase Bass!
    const WARD_NOTES = [293.7, 0, 349.2, 0, 329.6, 0, 277.2, 0, 293.7, 0, 440.0, 0, 415.3, 0, 329.6, 0];

    function startAmbience() {
        init();
        if (ambTimer) return;
        ambStep = 0;
        ambTimer = setInterval(() => {
            if (muted || !ctx || ctx.state !== 'running') return;
            const i = ambStep % 16;
            const n = WARD_NOTES[i];
            if (n > 0) {
                tone(n, n * 0.996, 0.42, 'sine', 0.14, ambGain, 0);
            }
            if (chaseIntensity > 0.35) {
                // Tense chase pulse
                const bassF = (i % 4 === 0) ? 73.4 : ((i % 2 === 0) ? 65.4 : 0);
                if (bassF > 0) tone(bassF, bassF * 0.92, 0.18, 'sawtooth', 0.09 * chaseIntensity, ambGain, 0);
            }
            ambStep++;
        }, 290);
    }

    function stopAmbience() {
        if (ambTimer) { clearInterval(ambTimer); ambTimer = null; }
        chaseIntensity = 0;
    }

    window.SH_AUDIO = {
        init,
        startAmbience,
        stopAmbience,
        setTension(v) { chaseIntensity = Math.max(0, Math.min(1, Number(v) || 0)); },
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, ctx.currentTime, 0.02);
            return muted;
        },
        playClick(f) { tone(f || 720, (f || 720) * 1.15, 0.045, 'triangle', 0.10); },
        playHeartbeat(strength) {
            const v = 0.10 + Math.min(1, strength || 0.5) * 0.18;
            tone(68, 38, 0.11, 'sine', v, sfxGain, 0);
            tone(62, 34, 0.12, 'sine', v * 0.78, sfxGain, 0.14);
        },
        playFootstep(loud) {
            noise(loud ? 0.05 : 0.025, 'lowpass', loud ? 720 : 420, 1.0, loud ? 0.09 : 0.035);
        },
        playKeyPickup(allCollected) {
            const seq = allCollected ? [659, 880, 1046, 1318] : [880, 1175, 1568];
            seq.forEach((f, idx) => tone(f, f, 0.16, 'triangle', 0.15, sfxGain, idx * 0.065));
        },
        playItemPickup() {
            tone(740, 1110, 0.10, 'sine', 0.12);
            tone(1110, 1480, 0.12, 'sine', 0.10, sfxGain, 0.05);
        },
        playLocker(enter) {
            // Metallic coin-locker door creak & latch clank!
            tone(enter ? 220 : 310, enter ? 140 : 420, 0.14, 'sawtooth', 0.09);
            noise(0.08, 'bandpass', 1450, 2.2, 0.15, 0.04);
        },
        playLockerRattle() {
            noise(0.09, 'bandpass', 1800, 3.0, 0.18);
            tone(115, 72, 0.12, 'sawtooth', 0.12);
        },
        playFlashbang() {
            // Bright tactical stun flash zap!
            tone(1850, 420, 0.22, 'triangle', 0.18);
            tone(2640, 1320, 0.16, 'sine', 0.14);
            noise(0.16, 'highpass', 2200, 0.8, 0.20);
        },
        playAlert() {
            // Sharp horror spotted sting!
            tone(880, 940, 0.16, 'sawtooth', 0.14);
            tone(622, 587, 0.22, 'sawtooth', 0.13, sfxGain, 0.04);
        },
        playSirenDash() {
            tone(580, 920, 0.18, 'sawtooth', 0.12);
            tone(920, 580, 0.18, 'sawtooth', 0.12, sfxGain, 0.18);
        },
        playGhostShriek() {
            // Chilling layered J-horror ghostly shriek + bone crackle + sub-bass dread!
            tone(1180, 620, 0.55, 'sawtooth', 0.12, sfxGain, 0);
            tone(1245, 585, 0.58, 'triangle', 0.13, sfxGain, 0.02);
            tone(88, 44, 0.62, 'sine', 0.22, sfxGain, 0);
            noise(0.45, 'bandpass', 1650, 3.2, 0.15, 0.03);
            // Rapid eerie throat/joint rattle clicks
            [0.08, 0.15, 0.23, 0.32].forEach((dl) => {
                noise(0.028, 'bandpass', 2600, 4.0, 0.11, dl);
            });
        },
        playGhostSpot() {
            // Sharp discordant horror violin/shriek sting when Yomibai locks eyes with you!
            tone(1480, 1540, 0.24, 'sawtooth', 0.13, sfxGain, 0);
            tone(1396, 1320, 0.28, 'sawtooth', 0.12, sfxGain, 0.01);
            tone(74, 42, 0.32, 'sine', 0.24, sfxGain, 0);
            noise(0.22, 'highpass', 1900, 1.2, 0.16, 0);
        },
        playPhaseCrawl() {
            // Creepy wet spider-skitter + hollow ghostly exhale during phase lunge!
            noise(0.26, 'bandpass', 920, 2.0, 0.15, 0);
            [0.02, 0.08, 0.14, 0.20].forEach((dl, i) => {
                tone(260 - i * 30, 110, 0.05, 'triangle', 0.09, sfxGain, dl);
            });
        },
        playNearMissBonus() {
            // Relief chime after narrowly surviving inside 404 locker!
            tone(660, 880, 0.12, 'sine', 0.12, sfxGain, 0);
            tone(990, 1320, 0.18, 'triangle', 0.13, sfxGain, 0.07);
        },
        playHurt() {
            tone(185, 58, 0.20, 'sawtooth', 0.22);
            noise(0.14, 'lowpass', 650, 1.0, 0.20);
        },
        playFanfare(win) {
            const seq = win ? [523, 659, 784, 1046, 1318] : [311, 277, 247, 185];
            seq.forEach((f, i) => tone(f, f, 0.24, win ? 'triangle' : 'sawtooth', 0.14, sfxGain, i * 0.095));
        }
    };
})();
