// ============================================================================
// コインロッカー404 — Jホラー音響エンジン (Web Audio API 100%プロシージャル)
// ============================================================================
(function () {
    'use strict';

    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let noiseBuf = null;

    let muted = false;
    let bgmRunning = false;
    let bgmTimer = null;
    let droneNodes = null;
    let dangerLevel = 0; // 0..1
    let highestTierLv = 1; // 1..11 (darkens BGM harmonies as horror escalates!)
    let stepIdx = 0;
    let nextBeatAt = 0;
    let nextHeartAt = 0;

    // Eerie J-Horror Hirajoshi + Phrygian semitone frequencies (Hz)
    // D5, Eb5, G5, A5, Bb5, D6, Eb6, C#5 (tritone/semitone dread!)
    const BOX_SCALE = [587.33, 622.25, 783.99, 880.00, 932.33, 1174.66, 1244.51, 554.37];
    // Haunting sparse music-box melody pattern (null = eerie silence)
    const MELODY = [
        0, null, 1, null, 0, null, null, 7,
        3, null, 4, null, 1, null, 0, null,
        2, null, 1, null, 0, null, 7, null,
        5, null, 4, 3, 1, null, null, null
    ];

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try { ctx = new AC({ latencyHint: 'interactive' }); } catch (_) { ctx = new AC(); }

            const comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -12;
            comp.ratio.value = 5;
            comp.attack.value = 0.005;
            comp.release.value = 0.2;

            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.88;

            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.56;

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.92;

            bgmGain.connect(comp);
            sfxGain.connect(comp);
            comp.connect(masterGain);
            masterGain.connect(ctx.destination);

            // White noise buffer for whispers, metallic scrapes & jumpscare static
            const len = Math.floor(ctx.sampleRate * 2.0);
            noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            const ch = noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
        return ctx;
    }

    function startDrone(c) {
        if (droneNodes) return;
        const g = c.createGain();
        g.gain.setValueAtTime(0.001, c.currentTime);
        g.gain.linearRampToValueAtTime(0.24, c.currentTime + 1.8);

        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 210;
        lp.Q.value = 3.2;

        // Unsettling beating low sub-drone (D1 = 36.7Hz & Eb1 = 38.9Hz -> eerie 2.2Hz horror throb!)
        const o1 = c.createOscillator();
        const o2 = c.createOscillator();
        const o3 = c.createOscillator();
        o1.type = 'sawtooth'; o1.frequency.value = 36.71;
        o2.type = 'triangle'; o2.frequency.value = 38.89;
        o3.type = 'sine';     o3.frequency.value = 73.42;

        // Slow LFO modulating filter cutoff like breathing inside a metal locker
        const lfo = c.createOscillator();
        const lfoG = c.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 0.14;
        lfoG.gain.value = 85;
        lfo.connect(lfoG);
        lfoG.connect(lp.frequency);

        // Subtle wind/whisper ambience
        const wSrc = c.createBufferSource();
        wSrc.buffer = noiseBuf;
        wSrc.loop = true;
        const wBp = c.createBiquadFilter();
        wBp.type = 'bandpass';
        wBp.frequency.value = 920;
        wBp.Q.value = 6.5;
        const wG = c.createGain();
        wG.gain.value = 0.045;

        o1.connect(lp); o2.connect(lp); o3.connect(lp);
        lp.connect(g);
        wSrc.connect(wBp); wBp.connect(wG); wG.connect(g);
        g.connect(bgmGain);

        o1.start(); o2.start(); o3.start(); lfo.start(); wSrc.start();
        droneNodes = { o1, o2, o3, lfo, wSrc, g, lp, wG };
    }

    function stopDrone() {
        if (!droneNodes) return;
        const dn = droneNodes;
        droneNodes = null;
        try {
            dn.o1.stop(); dn.o2.stop(); dn.o3.stop(); dn.lfo.stop(); dn.wSrc.stop();
            dn.g.disconnect();
        } catch (_) {}
    }

    function playCursedMusicBoxNote(c, freq, when, vol) {
        // Slightly detuned creepy antique music-box chime + metallic overtone
        const detune = (Math.random() - 0.5) * 28;
        const o1 = c.createOscillator();
        const o2 = c.createOscillator();
        const g = c.createGain();

        o1.type = 'sine';
        o1.frequency.setValueAtTime(freq, when);
        o1.detune.setValueAtTime(detune, when);
        // Subtle eerie downward pitch sag (like a dying wind-up spring!)
        o1.frequency.exponentialRampToValueAtTime(freq * 0.986, when + 1.15);

        o2.type = 'triangle';
        o2.frequency.setValueAtTime(freq * 2.756, when); // inharmonic bell partial
        o2.detune.setValueAtTime(-detune, when);

        const g2 = c.createGain();
        g2.gain.setValueAtTime(0.16, when);
        g2.gain.exponentialRampToValueAtTime(0.0005, when + 0.25);

        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(vol || 0.13, when + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0004, when + 1.35);

        o1.connect(g);
        o2.connect(g2); g2.connect(g);
        g.connect(bgmGain);

        o1.start(when); o2.start(when);
        o1.stop(when + 1.4); o2.stop(when + 0.3);
    }

    function playEerieViolinSwell(c, when) {
        // High-pitched dissonant bowed string scrape (classic J-horror tension!)
        const baseF = 880 + Math.random() * 520;
        const o1 = c.createOscillator();
        const o2 = c.createOscillator();
        const bp = c.createBiquadFilter();
        const g = c.createGain();

        o1.type = 'sawtooth';
        o2.type = 'sawtooth';
        o1.frequency.setValueAtTime(baseF, when);
        o1.frequency.linearRampToValueAtTime(baseF * 1.035, when + 1.8);
        o2.frequency.setValueAtTime(baseF * 1.059, when); // minor 2nd clash!
        o2.frequency.linearRampToValueAtTime(baseF * 1.02, when + 1.8);

        bp.type = 'bandpass';
        bp.frequency.value = baseF * 1.4;
        bp.Q.value = 4.0;

        const peak = 0.032 + dangerLevel * 0.055 + (highestTierLv >= 8 ? 0.025 : 0);
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(peak, when + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0004, when + 2.1);

        o1.connect(bp); o2.connect(bp);
        bp.connect(g); g.connect(bgmGain);
        o1.start(when); o2.start(when);
        o1.stop(when + 2.15); o2.stop(when + 2.15);
    }

    function playHeartbeat(c, when, intensity) {
        // Double thud: "ドクン…"
        const hits = [0, 0.17];
        hits.forEach((off, idx) => {
            const t = when + off;
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(idx === 0 ? 74 : 62, t);
            o.frequency.exponentialRampToValueAtTime(28, t + 0.14);
            const v = (idx === 0 ? 0.38 : 0.28) * Math.max(0.25, intensity);
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(v, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
            o.connect(g); g.connect(bgmGain);
            o.start(t); o.stop(t + 0.21);
        });
    }

    function pumpBgm() {
        if (!bgmRunning || !ctx) return;
        const now = ctx.currentTime;

        // Modulate drone intensity by danger & highest spirit tier
        if (droneNodes) {
            const targetLp = 180 + dangerLevel * 280 + Math.min(11, highestTierLv) * 16;
            const targetW  = 0.035 + dangerLevel * 0.075;
            droneNodes.lp.frequency.setTargetAtTime(targetLp, now, 0.25);
            droneNodes.wG.gain.setTargetAtTime(targetW, now, 0.25);
        }

        // Schedule haunted music-box motif (slower, creepier tempo ~ 72 BPM eighth steps = 0.42s)
        while (nextBeatAt < now + 0.22) {
            const noteIdx = MELODY[stepIdx % MELODY.length];
            if (noteIdx !== null) {
                // Drop an octave occasionally when high-tier evil spirits are present!
                const oct = (highestTierLv >= 8 && stepIdx % 6 === 0) ? 0.5 : 1.0;
                playCursedMusicBoxNote(ctx, BOX_SCALE[noteIdx] * oct, nextBeatAt, 0.105 + (highestTierLv >= 6 ? 0.025 : 0));
            }
            // Occasional dissonant violin swell on bar starts
            if (stepIdx % 16 === 0 && (highestTierLv >= 5 || dangerLevel > 0.25 || Math.random() < 0.45)) {
                playEerieViolinSwell(ctx, nextBeatAt);
            }
            stepIdx++;
            nextBeatAt += 0.43;
        }

        // Dynamic heartbeat when danger > 0.15 or Lv.9+ exists!
        const heartIntensity = Math.max(dangerLevel, highestTierLv >= 9 ? 0.35 : 0);
        if (heartIntensity > 0.12 && nextHeartAt < now + 0.18) {
            playHeartbeat(ctx, Math.max(now, nextHeartAt), heartIntensity);
            const interval = Math.max(0.46, 1.15 - heartIntensity * 0.65);
            nextHeartAt = Math.max(now, nextHeartAt) + interval;
        } else if (heartIntensity <= 0.12) {
            nextHeartAt = now + 0.2;
        }
    }

    function startBgm() {
        const c = init();
        if (!c || bgmRunning) return;
        bgmRunning = true;
        stepIdx = 0;
        nextBeatAt = c.currentTime + 0.15;
        nextHeartAt = c.currentTime + 0.5;
        startDrone(c);
        bgmTimer = setInterval(pumpBgm, 70);
    }

    function stopBgm() {
        bgmRunning = false;
        if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
        stopDrone();
    }

    function setMood(danger01, topLv) {
        dangerLevel = Math.max(0, Math.min(1, Number(danger01) || 0));
        highestTierLv = Math.max(1, Math.min(11, Number(topLv) || 1));
    }

    // -------------------------------------------------------------------------
    // Horror SFX
    // -------------------------------------------------------------------------
    function playDropSfx(lv) {
        if (muted) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle';
        const f = Math.max(120, 320 - (lv || 1) * 24);
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.08);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        o.connect(g); g.connect(sfxGain);
        o.start(t); o.stop(t + 0.10);
    }

    function playThudSfx(impact) {
        if (muted || impact < 0.18) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(98, t);
        o.frequency.exponentialRampToValueAtTime(36, t + 0.06);
        const v = Math.min(0.22, impact * 0.16);
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        o.connect(g); g.connect(sfxGain);
        o.start(t); o.stop(t + 0.075);
    }

    function playMergeSfx(newLv, chainCount) {
        if (muted) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;

        // 1. Eerie ascending cursed bell/spirit chime (pitch rises with chain!)
        const idx = Math.min(BOX_SCALE.length - 1, Math.max(0, (chainCount - 1) % BOX_SCALE.length));
        const baseFreq = BOX_SCALE[idx] * (chainCount > 6 ? 1.5 : 1.0);
        const o1 = c.createOscillator(), g1 = c.createGain();
        o1.type = 'sine';
        o1.frequency.setValueAtTime(baseFreq * 0.92, t);
        o1.frequency.exponentialRampToValueAtTime(baseFreq, t + 0.035);
        g1.gain.setValueAtTime(0.001, t);
        g1.gain.linearRampToValueAtTime(0.26, t + 0.01);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        o1.connect(g1); g1.connect(sfxGain);
        o1.start(t); o1.stop(t + 0.36);

        // 2. Wet/organic horror squish + sub punch
        const oSub = c.createOscillator(), gSub = c.createGain();
        oSub.type = 'triangle';
        oSub.frequency.setValueAtTime(150 + newLv * 6, t);
        oSub.frequency.exponentialRampToValueAtTime(34, t + 0.14 + newLv * 0.012);
        gSub.gain.setValueAtTime(0.26 + Math.min(0.22, newLv * 0.02), t);
        gSub.gain.exponentialRampToValueAtTime(0.001, t + 0.16 + newLv * 0.014);
        oSub.connect(gSub); gSub.connect(sfxGain);
        oSub.start(t); oSub.stop(t + 0.18 + newLv * 0.014);

        // 3. High-tier evolution (Lv.6+ 怨霊 / 悪霊 / 集合体 / 化け物): haunting spirit wail + gong!
        if (newLv >= 6) {
            const wail = c.createOscillator(), wG = c.createGain();
            wail.type = 'sawtooth';
            const bp = c.createBiquadFilter();
            bp.type = 'bandpass'; bp.frequency.value = 650 + newLv * 85; bp.Q.value = 5.0;
            const wf = 240 + newLv * 28;
            wail.frequency.setValueAtTime(wf, t);
            wail.frequency.linearRampToValueAtTime(wf * 1.18, t + 0.16);
            wail.frequency.exponentialRampToValueAtTime(wf * 0.62, t + 0.62);
            wG.gain.setValueAtTime(0.001, t);
            wG.gain.linearRampToValueAtTime(0.16 + (newLv - 6) * 0.025, t + 0.06);
            wG.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
            wail.connect(bp); bp.connect(wG); wG.connect(sfxGain);
            wail.start(t); wail.stop(t + 0.72);
        }
    }

    function playLockerKickSfx() {
        if (muted) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        // Heavy metallic locker slam ("ガコンッ!!")
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(145, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.22);
        g.gain.setValueAtTime(0.38, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        o.connect(g); g.connect(sfxGain);
        o.start(t); o.stop(t + 0.28);

        if (noiseBuf) {
            const ns = c.createBufferSource(); ns.buffer = noiseBuf;
            const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 2.8;
            const ng = c.createGain();
            ng.gain.setValueAtTime(0.42, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
            ns.connect(bp); bp.connect(ng); ng.connect(sfxGain);
            ns.start(t); ns.stop(t + 0.26);
        }
    }

    function playExorcismSfx() {
        if (muted) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        // Sacred Buddhist bell + spiritual sweep
        [880, 1320, 1760, 2349].forEach((f, i) => {
            const o = c.createOscillator(), g = c.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(f, t + i * 0.04);
            g.gain.setValueAtTime(0.18, t + i * 0.04);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
            o.connect(g); g.connect(sfxGain);
            o.start(t + i * 0.04); o.stop(t + 0.90);
        });
    }

    function playBombSfx() {
        if (muted) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(120, t);
        o.frequency.exponentialRampToValueAtTime(24, t + 0.45);
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        o.connect(g); g.connect(sfxGain);
        o.start(t); o.stop(t + 0.50);

        if (noiseBuf) {
            const ns = c.createBufferSource(); ns.buffer = noiseBuf;
            const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
            const ng = c.createGain();
            ng.gain.setValueAtTime(0.46, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
            ns.connect(lp); lp.connect(ng); ng.connect(sfxGain);
            ns.start(t); ns.stop(t + 0.45);
        }
    }

    // JUMPSCARE STINGER! (Dissonant screech + white-noise burst + deep slam — respects intensity!)
    function playScareSfx(intensity) {
        if (muted || intensity === 'off') return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        const scale = intensity === 'mild' ? 0.42 : 0.95;

        // 1. Harsh tritone/cluster shriek (Waterphone / horror sting!)
        const freqs = [554.37, 587.33, 830.61, 1244.51, 1760.0];
        freqs.forEach((f) => {
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(f * 1.15, t);
            o.frequency.exponentialRampToValueAtTime(f * 0.88, t + 0.48);
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.11 * scale, t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0005, t + 0.52);
            o.connect(g); g.connect(sfxGain);
            o.start(t); o.stop(t + 0.55);
        });

        // 2. Sudden static roar burst
        if (noiseBuf) {
            const ns = c.createBufferSource(); ns.buffer = noiseBuf;
            const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
            const ng = c.createGain();
            ng.gain.setValueAtTime(0.42 * scale, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
            ns.connect(hp); hp.connect(ng); ng.connect(sfxGain);
            ns.start(t); ns.stop(t + 0.38);
        }

        // 3. Chest-thumping sub slam
        const oSub = c.createOscillator(), gSub = c.createGain();
        oSub.type = 'sine';
        oSub.frequency.setValueAtTime(110, t);
        oSub.frequency.exponentialRampToValueAtTime(24, t + 0.38);
        gSub.gain.setValueAtTime(0.55 * scale, t);
        gSub.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        oSub.connect(gSub); gSub.connect(sfxGain);
        oSub.start(t); oSub.stop(t + 0.45);
    }

    function playWhisperGlitchSfx() {
        if (muted || !noiseBuf) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        const ns = c.createBufferSource(); ns.buffer = noiseBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200, t);
        bp.frequency.linearRampToValueAtTime(900, t + 0.25);
        bp.Q.value = 8.0;
        const g = c.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        ns.connect(bp); bp.connect(g); g.connect(sfxGain);
        ns.start(t); ns.stop(t + 0.30);
    }

    function playUiClick(freq) {
        if (muted) return;
        const c = init(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq || 640, t);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        o.connect(g); g.connect(sfxGain);
        o.start(t); o.stop(t + 0.06);
    }

    window.L404_AUDIO = {
        init,
        startBgm,
        stopBgm,
        setMood,
        suspend() {
            if (ctx && ctx.state === 'running') {
                try { ctx.suspend(); } catch (_) {}
            }
        },
        resume() {
            if (ctx && ctx.state === 'suspended' && !muted) {
                try { ctx.resume(); } catch (_) {}
            }
        },
        setMuted(m) {
            muted = !!m;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, ctx.currentTime, 0.03);
        },
        isMuted() { return muted; },
        playDropSfx,
        playThudSfx,
        playMergeSfx,
        playLockerKickSfx,
        playExorcismSfx,
        playBombSfx,
        playScareSfx,
        playWhisperGlitchSfx,
        playUiClick
    };
})();
