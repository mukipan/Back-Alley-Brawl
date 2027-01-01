// ============================================================================
// DJ和尚の爆音木魚 108ビート!! — Studio Synth, Japanese Formant Vocal Engine,
// Karaoke Lyrics Sync & Optional External Audio (MP3/WAV) Playback
// ============================================================================
(function () {
    'use strict';

    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let vocalGain = null;
    let sfxGain = null;
    let stemGateGain = null;
    let delayNode = null;
    let delayFeedback = null;
    let delayWet = null;
    let noiseBuffer = null;
    let muted = false;
    let bgmVol = 0.85;
    let vocalVol = 0.92;
    let sfxVol = 0.80;
    let hitKitPref = 'auto'; // 'auto' | 'rock' | 'jazz' | 'rnb' | 'electro' | 'taiko' | 'arcade' | 'off'

    const HIT_KITS = [
        { id: 'auto',    label: '🎵 曲に最適(自動)' },
        { id: 'rock',    label: '🎸 ロックドラム' },
        { id: 'jazz',    label: '🎷 ジャズドラム' },
        { id: 'rnb',     label: '🌙 R&B / チル' },
        { id: 'electro', label: '⚡ エレクトロPOP' },
        { id: 'taiko',   label: '🏯 和モダン和太鼓' },
        { id: 'arcade',  label: '✨ 王道タップ' },
        { id: 'off',     label: '🔇 打撃音OFF' }
    ];

    const HIT_SYNC_MODES = [
        { id: 'just', label: '⚡ ジャスト同期(0ms)' },
        { id: 'live', label: '🎯 リアルタイム打音' }
    ];

    let hitSyncMode = 'just'; // 'just' (Guitar-Hero style 0ms beat-locked stem) | 'live' (reactive tap)

    // Pre-baked Zero-Latency Hit PCM Buffers + Keep-Alive Node + Web Audio BGM + Beat-Lock Stem State
    let drumBank = null;
    let keepAliveSrc = null;
    const pendingBufferLoads = new Map();
    const bufferLruOrder = [];
    const MAX_DECODED_BUFFERS = 5;
    let activeBufEnded = false;

    let stemEvents = [];
    let stemCursor = 0;
    let stemTimerId = null;
    let stemGateOpen = true;
    const activeStemSources = new Set();

    // Decoded AudioBuffer cache & AudioBufferSourceNode for 0-drift real vocal MP3/WAV playback!
    const bufferCache = new Map();
    const analysisCache = new Map();
    let activeBufSource = null;
    let activeAudioEl = null;
    let audioClockAnchorPerf = 0;
    let audioClockAnchorSec = 0;
    let audioClockReady = false;
    let audioFailedMsg = null;
    let lastRawAudioT = -1;
    let lastReportedSongT = 0;
    let lastMissSfxAt = 0;
    let lastHitSfxAt = 0;

    // Japanese Vowel Formant Table (Hz): [F1, F2, F3]
    const VOWEL_FORMANTS = {
        a: [760, 1280, 2650],
        i: [310, 2320, 3100],
        u: [360, 1120, 2500],
        e: [510, 1940, 2760],
        o: [490,  900, 2520],
        n: [280, 1200, 2200]
    };

    function m2f(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    function init() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try {
                ctx = new AC({ latencyHint: 'interactive' });
            } catch (_) {
                ctx = new AC();
            }

            const comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -14;
            comp.knee.value = 18;
            comp.ratio.value = 4.5;
            comp.attack.value = 0.004;
            comp.release.value = 0.16;

            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.94;

            bgmGain = ctx.createGain();
            bgmGain.gain.value = bgmVol;

            vocalGain = ctx.createGain();
            vocalGain.gain.value = vocalVol;

            // Direct zero-latency SFX bus (bypasses DynamicsCompressor 6ms lookahead & BGM ducking!)
            sfxGain = ctx.createGain();
            sfxGain.gain.value = sfxVol * 1.28;

            // Guitar-Hero style Beat-Lock Stem Gate (instantly mutes on miss, opens on hit -> 0.00ms lag!)
            stemGateGain = ctx.createGain();
            stemGateGain.gain.value = 1.0;
            stemGateGain.connect(sfxGain);

            // Spooky Cathedral Slapback Echo Send
            delayNode = ctx.createDelay(1.0);
            delayNode.delayTime.value = 0.24;
            const delayFlt = ctx.createBiquadFilter();
            delayFlt.type = 'lowpass';
            delayFlt.frequency.value = 2600;
            delayFeedback = ctx.createGain();
            delayFeedback.gain.value = 0.26;
            delayWet = ctx.createGain();
            delayWet.gain.value = 0.21;

            delayNode.connect(delayFlt);
            delayFlt.connect(delayFeedback);
            delayFeedback.connect(delayNode);
            delayFlt.connect(delayWet);
            delayWet.connect(bgmGain);

            bgmGain.connect(comp);
            vocalGain.connect(comp);
            comp.connect(masterGain);
            sfxGain.connect(masterGain);
            masterGain.connect(ctx.destination);

            const len = Math.floor(ctx.sampleRate * 1.2);
            noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

            // Pre-bake studio-mastered drum PCM buffers once so tap playback is 0-allocation & instant!
            buildDrumBank(ctx);
        }
        if (ctx && ctx.state === 'suspended') {
            try { ctx.resume(); } catch (_) {}
        }
        return ctx;
    }

    // =========================================================================
    // Studio Drum / Bass / Halloween Gothic Instruments
    // =========================================================================
    function playKick(t, vol) {
        if (!ctx) return;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(148, t);
        o.frequency.exponentialRampToValueAtTime(46, t + 0.085);
        o.frequency.exponentialRampToValueAtTime(34, t + 0.22);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime((vol || 0.52), t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
        o.connect(g); g.connect(bgmGain);
        o.start(t); o.stop(t + 0.26);

        const c = ctx.createOscillator(), cg = ctx.createGain();
        c.type = 'triangle';
        c.frequency.setValueAtTime(1100, t);
        c.frequency.exponentialRampToValueAtTime(180, t + 0.018);
        cg.gain.setValueAtTime((vol || 0.52) * 0.28, t);
        cg.gain.exponentialRampToValueAtTime(0.0005, t + 0.02);
        c.connect(cg); cg.connect(bgmGain);
        c.start(t); c.stop(t + 0.025);
    }

    function playSnare(t, vol) {
        if (!ctx || !noiseBuffer) return;
        const v = vol || 0.28;
        const src = ctx.createBufferSource(); src.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1850; hp.Q.value = 0.85;
        const g = ctx.createGain();
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.145);
        src.connect(hp); hp.connect(g); g.connect(bgmGain);
        src.start(t); src.stop(t + 0.16);

        const o = ctx.createOscillator(), og = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(215, t); o.frequency.exponentialRampToValueAtTime(125, t + 0.07);
        og.gain.setValueAtTime(v * 0.72, t); og.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
        o.connect(og); og.connect(bgmGain); o.start(t); o.stop(t + 0.10);
    }

    function playHat(t, open, vol) {
        if (!ctx || !noiseBuffer) return;
        const src = ctx.createBufferSource(); src.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = open ? 6200 : 7800;
        const g = ctx.createGain();
        const dur = open ? 0.18 : 0.042;
        g.gain.setValueAtTime(vol || (open ? 0.11 : 0.08), t);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        src.connect(hp); hp.connect(g); g.connect(bgmGain);
        src.start(t); src.stop(t + dur + 0.01);
    }

    function playMokugyo(t, high, vol, toSfx) {
        if (!ctx) return;
        const dest = toSfx ? sfxGain : bgmGain;
        const f0 = high ? 785 : 585;
        const o = ctx.createOscillator(), o2 = ctx.createOscillator();
        const flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'triangle'; o2.type = 'sine';
        o.frequency.setValueAtTime(f0 * 1.18, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.025);
        o2.frequency.setValueAtTime(f0 * 1.62, t); o2.frequency.exponentialRampToValueAtTime(f0 * 1.48, t + 0.03);
        flt.type = 'bandpass'; flt.frequency.value = f0 * 1.25; flt.Q.value = 3.2;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.24, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.095);
        o.connect(flt); o2.connect(flt); flt.connect(g); g.connect(dest);
        o.start(t); o2.start(t); o.stop(t + 0.11); o2.stop(t + 0.11);
    }

    function playTempleBell(t, midi, vol, dur) {
        if (!ctx) return;
        const base = m2f(midi || 45), len = dur || 1.65;
        [[1.0, 0.55], [2.0, 0.30], [2.42, 0.22], [3.0, 0.14], [4.18, 0.09]].forEach(([ratio, amp]) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(base * ratio, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime((vol || 0.18) * amp, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0004, t + len / Math.pow(ratio, 0.45));
            o.connect(g); g.connect(bgmGain);
            if (ratio <= 2.5) g.connect(delayNode);
            o.start(t); o.stop(t + len + 0.05);
        });
    }

    function playBass(t, midi, dur, vol, style) {
        if (!ctx) return;
        const f = m2f(midi);
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
        const flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o1.type = style === 'slap' ? 'sawtooth' : (style === 'metal' ? 'sawtooth' : 'square');
        o2.type = 'sine';
        o1.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * 0.5, t);
        flt.type = 'lowpass';
        const peakF = style === 'slap' ? 1950 : (style === 'metal' ? 1400 : 950);
        flt.frequency.setValueAtTime(peakF, t);
        flt.frequency.exponentialRampToValueAtTime(220, t + Math.min(dur, 0.18));
        flt.Q.value = style === 'slap' ? 4.2 : 2.2;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.24, t + 0.006);
        g.gain.setValueAtTime((vol || 0.24) * 0.82, t + Math.max(0.02, dur * 0.65));
        g.gain.exponentialRampToValueAtTime(0.0006, t + dur + 0.02);
        o1.connect(flt); o2.connect(g); flt.connect(g); g.connect(bgmGain);
        o1.start(t); o2.start(t); o1.stop(t + dur + 0.04); o2.stop(t + dur + 0.04);
    }

    function playHarpsi(t, midi, dur, vol) {
        if (!ctx) return;
        const f = m2f(midi);
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
        const flt = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain();
        o1.type = 'sawtooth'; o2.type = 'square';
        o1.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * 2.002, t);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(5200, t);
        flt.frequency.exponentialRampToValueAtTime(1100, t + Math.min(dur, 0.26));
        flt.Q.value = 1.6;
        const v = vol || 0.11;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
        g.gain.exponentialRampToValueAtTime(v * 0.28, t + Math.min(dur, 0.18));
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.04);
        g2.gain.value = 0.35;
        o1.connect(flt); o2.connect(g2); g2.connect(flt);
        flt.connect(g); g.connect(bgmGain); g.connect(delayNode);
        o1.start(t); o2.start(t); o1.stop(t + dur + 0.06); o2.stop(t + dur + 0.06);
    }

    function playOrganChord(t, midiNotes, dur, vol) {
        if (!ctx || !midiNotes || !midiNotes.length) return;
        const v = (vol || 0.10) / Math.sqrt(midiNotes.length);
        const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 2800;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.025);
        g.gain.setValueAtTime(v * 0.9, t + Math.max(0.04, dur - 0.06));
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.08);
        flt.connect(g); g.connect(bgmGain); g.connect(delayNode);
        midiNotes.forEach((m) => {
            const f = m2f(m), o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
            o1.type = 'sawtooth'; o2.type = 'triangle';
            o1.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * 2.004, t);
            o1.connect(flt); o2.connect(flt);
            o1.start(t); o2.start(t); o1.stop(t + dur + 0.10); o2.stop(t + dur + 0.10);
        });
    }

    function playCelesta(t, midi, dur, vol) {
        if (!ctx) return;
        const f = m2f(midi), v = vol || 0.12;
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
        const g = ctx.createGain(), g2 = ctx.createGain();
        o1.type = 'sine'; o2.type = 'sine';
        o1.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * 3.005, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0004, t + Math.max(0.28, dur));
        g2.gain.setValueAtTime(v * 0.25, t); g2.gain.exponentialRampToValueAtTime(0.0003, t + 0.11);
        o1.connect(g); o2.connect(g2); g2.connect(g);
        g.connect(bgmGain); g.connect(delayNode);
        o1.start(t); o2.start(t); o1.stop(t + Math.max(0.32, dur + 0.04)); o2.stop(t + 0.14);
    }

    function playLead(t, midi, dur, vol, timbre, prevMidi) {
        if (!ctx) return;
        const f = m2f(midi), v = vol || 0.13;
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
        const flt = ctx.createBiquadFilter(), g = ctx.createGain();
        if (timbre === 'theremin') {
            o1.type = 'sine'; o2.type = 'triangle';
            if (prevMidi && Math.abs(prevMidi - midi) <= 7) {
                o1.frequency.setValueAtTime(m2f(prevMidi), t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.065);
                o2.frequency.setValueAtTime(m2f(prevMidi), t); o2.frequency.exponentialRampToValueAtTime(f, t + 0.065);
            } else { o1.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f, t); }
            const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
            lfo.frequency.value = 6.2; lfoG.gain.value = f * 0.018;
            lfo.connect(lfoG); lfoG.connect(o1.frequency); lfoG.connect(o2.frequency);
            lfo.start(t); lfo.stop(t + dur + 0.05);
            flt.type = 'lowpass'; flt.frequency.value = 3400;
        } else if (timbre === 'metal') {
            o1.type = 'sawtooth'; o2.type = 'square';
            o1.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * 1.005, t);
            flt.type = 'lowpass'; flt.frequency.setValueAtTime(4800, t);
            flt.frequency.exponentialRampToValueAtTime(1900, t + dur); flt.Q.value = 2.8;
        } else {
            o1.type = 'sawtooth'; o2.type = 'sawtooth';
            o1.frequency.setValueAtTime(f * 0.997, t); o2.frequency.setValueAtTime(f * 1.003, t);
            flt.type = 'lowpass'; flt.frequency.setValueAtTime(3600, t);
            flt.frequency.exponentialRampToValueAtTime(1400, t + dur); flt.Q.value = 1.8;
        }
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012);
        g.gain.setValueAtTime(v * 0.85, t + Math.max(0.03, dur - 0.04));
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.04);
        o1.connect(flt); o2.connect(flt); flt.connect(g);
        g.connect(bgmGain); g.connect(delayNode);
        o1.start(t); o2.start(t); o1.stop(t + dur + 0.06); o2.stop(t + dur + 0.06);
    }

    function playScratch(t, vol) {
        if (!ctx) return;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(280, t);
        o.frequency.exponentialRampToValueAtTime(980, t + 0.065);
        o.frequency.exponentialRampToValueAtTime(220, t + 0.14);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 0.15);
        o.connect(g); g.connect(bgmGain); o.start(t); o.stop(t + 0.16);
    }

    // =========================================================================
    // Pre-Baked Zero-Latency Studio Drum PCM Bank & Mobile Audio Keep-Alive!
    // =========================================================================
    function makePrng(seed) {
        let s = (seed >>> 0) || 123456789;
        return () => {
            s = (s * 1664525 + 1013904223) >>> 0;
            return (s / 4294967296) * 2 - 1;
        };
    }

    function softClip(x, drive) {
        const d = drive || 1.8;
        return Math.tanh(x * d) / Math.tanh(d);
    }

    function filterBandNoise(n, sr, hpHz, lpHz, seed) {
        const rnd = makePrng(seed);
        const out = new Float32Array(n);
        const aLp = 1 - Math.exp(-2 * Math.PI * lpHz / sr);
        const aHp = 1 - Math.exp(-2 * Math.PI * hpHz / sr);
        let lp = 0, hpLp = 0;
        for (let i = 0; i < n; i++) {
            const x = rnd();
            hpLp += aHp * (x - hpLp);
            const hp = x - hpLp;
            lp += aLp * (hp - lp);
            out[i] = lp;
        }
        return out;
    }

    function normalizeIntoBuffer(c, samples, targetPeak) {
        const buf = c.createBuffer(1, samples.length, c.sampleRate);
        const ch = buf.getChannelData(0);
        let pk = 0.0001;
        for (let i = 0; i < samples.length; i++) {
            const a = Math.abs(samples[i]);
            if (a > pk) pk = a;
        }
        const sc = (targetPeak || 0.96) / pk;
        // Ultra-short 4-sample tail fade to avoid click at buffer end (sample 0 stays full punch!)
        const tail = Math.min(256, Math.floor(samples.length * 0.08));
        for (let i = 0; i < samples.length; i++) {
            let v = samples[i] * sc;
            if (i >= samples.length - tail) v *= (samples.length - 1 - i) / tail;
            ch[i] = v;
        }
        return buf;
    }

    function bakeKitSample(c, spec) {
        const sr = c.sampleRate;
        const n = Math.max(1024, Math.floor(sr * spec.dur));
        const out = new Float32Array(n);
        const nz1 = spec.n1Gain ? filterBandNoise(n, sr, spec.n1Hp || 1200, spec.n1Lp || 7500, spec.seed || 11) : null;
        const nz2 = spec.n2Gain ? filterBandNoise(n, sr, spec.n2Hp || 4500, spec.n2Lp || 12500, (spec.seed || 11) + 97) : null;
        let ph1 = 0, ph2 = 0;
        const twoPi = Math.PI * 2;

        for (let i = 0; i < n; i++) {
            const t = i / sr;
            let s = 0;

            // 1. Punchy Drum Body / Membrane Pitch Drop (instant transient right at sample 0!)
            if (spec.bodyGain) {
                const f = spec.fEnd + (spec.fStart - spec.fEnd) * Math.exp(-t / spec.fDecay);
                ph1 += (twoPi * f) / sr;
                const env = Math.exp(-t / spec.bodyDecay);
                let b = Math.sin(ph1);
                if (spec.harmRatio && spec.harmGain) {
                    ph2 += (twoPi * f * spec.harmRatio) / sr;
                    b += Math.sin(ph2) * spec.harmGain * Math.exp(-t / (spec.bodyDecay * 0.55));
                }
                s += b * env * spec.bodyGain;
            }

            // 2. Beater / Stick Click Transient (gives unmistakable tap-instant clarity!)
            if (spec.clickGain) {
                s += Math.sin(twoPi * (spec.clickFreq || 1350) * t) * Math.exp(-t / (spec.clickDecay || 0.006)) * spec.clickGain;
            }

            // 3. Snare Wire / Mallet Snap Noise Layer
            if (nz1 && spec.n1Gain) {
                let env1 = Math.exp(-t / (spec.n1Decay || 0.055));
                if (spec.clapDouble && t >= 0.009) {
                    env1 += Math.exp(-(t - 0.009) / 0.026) * 0.55;
                }
                s += nz1[i] * env1 * spec.n1Gain;
            }

            // 4. Crash / Splash Cymbal Air Shimmer (for 2-lane chords & heavy accents!)
            if (nz2 && spec.n2Gain) {
                s += nz2[i] * Math.exp(-t / (spec.n2Decay || 0.16)) * spec.n2Gain;
            }

            out[i] = softClip(s, spec.drive || 1.9);
        }
        return normalizeIntoBuffer(c, out, spec.peak || 0.96);
    }

    function bakeClosedHat(c, seed, brightScale, hpHz, decaySec, peak) {
        const sr = c.sampleRate;
        const dec = decaySec || 0.014;
        const n = Math.max(1024, Math.floor(sr * Math.max(0.048, dec * 3.6)));
        const nz = filterBandNoise(n, sr, hpHz || 6000, 14500, seed || 703);
        const out = new Float32Array(n);
        const twoPi = Math.PI * 2;
        const bs = brightScale || 1.0;
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            const metal = (Math.sin(twoPi * 4120 * bs * t) + Math.sin(twoPi * 5870 * bs * t) + Math.sin(twoPi * 7640 * bs * t)) * 0.13 * Math.exp(-t / (dec * 0.65));
            const hiss = nz[i] * Math.exp(-t / dec) * 1.15;
            out[i] = softClip(metal + hiss, 1.6);
        }
        return normalizeIntoBuffer(c, out, peak || 0.80);
    }

    function bakeOpenHat(c, seed, hpHz, decaySec, peak) {
        const sr = c.sampleRate;
        const dec = decaySec || 0.058;
        const n = Math.max(2048, Math.floor(sr * Math.min(0.18, dec * 2.5 + 0.025)));
        const nz = filterBandNoise(n, sr, hpHz || 6200, 12800, seed || 751);
        const out = new Float32Array(n);
        const twoPi = Math.PI * 2;
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            const metal = (Math.sin(twoPi * 4180 * t) + Math.sin(twoPi * 5920 * t)) * 0.075 * Math.exp(-t / (dec * 0.42));
            const sizz = nz[i] * Math.exp(-t / dec) * 0.92;
            out[i] = softClip(metal + sizz, 1.45);
        }
        return normalizeIntoBuffer(c, out, peak || 0.68);
    }

    function bakeRideCymbal(c, bellFreq, decaySec, seed, peak) {
        const sr = c.sampleRate;
        const dec = decaySec || 0.095;
        const n = Math.max(2048, Math.floor(sr * Math.min(0.24, dec * 2.2 + 0.04)));
        const nz = filterBandNoise(n, sr, 5800, 12200, seed || 761);
        const out = new Float32Array(n);
        const twoPi = Math.PI * 2;
        const bf = bellFreq || 1920;
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            const ping = (Math.sin(twoPi * bf * t) * 0.40 + Math.sin(twoPi * bf * 1.48 * t) * 0.24) * Math.exp(-t / (dec * 0.48));
            const tip  = Math.sin(twoPi * bf * 2.6 * t) * Math.exp(-t / 0.0045) * 0.30;
            const wash = nz[i] * Math.exp(-t / dec) * 0.62;
            out[i] = softClip(ping + tip + wash, 1.45);
        }
        return normalizeIntoBuffer(c, out, peak || 0.66);
    }

    function bakeTom(c, fStart, fEnd, decaySec, durSec, seed, drive, peak) {
        const sr = c.sampleRate;
        const n = Math.max(2048, Math.floor(sr * (durSec || 0.24)));
        const nz = filterBandNoise(n, sr, 1350, 6200, seed || 811);
        const out = new Float32Array(n);
        const twoPi = Math.PI * 2;
        let ph1 = 0, ph2 = 0;
        const dec = decaySec || 0.12;
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            const f = fEnd + (fStart - fEnd) * Math.exp(-t / 0.022);
            ph1 += (twoPi * f) / sr;
            ph2 += (twoPi * f * 1.58) / sr;
            const body = (Math.sin(ph1) + Math.sin(ph2) * 0.24 * Math.exp(-t / (dec * 0.45))) * Math.exp(-t / dec);
            const stick = nz[i] * Math.exp(-t / 0.0065) * 0.78 + Math.sin(twoPi * (fStart * 3.1) * t) * Math.exp(-t / 0.0042) * 0.32;
            out[i] = softClip(body * 1.15 + stick, drive || 1.85);
        }
        return normalizeIntoBuffer(c, out, peak || 0.94);
    }

    function bakeCrashCymbal(c, kickEndHz, cymHpHz, cymDecay, brightGain, seed, isTaikoBronze) {
        // Studio-mixed pleasant Crash + Kick: warm solid kick punch + airy silky cymbal shimmer (never harsh or loud!)
        const sr = c.sampleRate;
        const dec = cymDecay || 0.175;
        const n = Math.max(4096, Math.floor(sr * Math.min(0.56, dec * 2.5 + 0.10)));
        const nzHi  = filterBandNoise(n, sr, cymHpHz || 5200, 12600, seed || 901);
        const nzMid = filterBandNoise(n, sr, 3000, 6200, (seed || 901) + 17);
        const out = new Float32Array(n);
        const twoPi = Math.PI * 2;
        const mFreqs = isTaikoBronze
            ? [440, 710, 1080, 1620, 2410]
            : [520, 790, 1180, 1740, 2580];
        let phK = 0;
        const bg = (brightGain || 0.62);
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            const fk = (kickEndHz || 54) + 165 * Math.exp(-t / 0.020);
            phK += (twoPi * fk) / sr;
            const kick = Math.sin(phK) * Math.exp(-t / 0.095) * 1.15;
            let metal = 0;
            for (let k = 0; k < mFreqs.length; k++) metal += Math.sin(twoPi * mFreqs[k] * t);
            metal *= (isTaikoBronze ? 0.055 : 0.036) * Math.exp(-t / (dec * 0.50));
            const wash = (nzHi[i] * 0.85 + nzMid[i] * 0.18) * (0.35 + 0.65 * (1 - Math.exp(-t / 0.010))) * Math.exp(-t / dec) * bg;
            out[i] = softClip(kick + metal + wash, 1.65);
        }
        return normalizeIntoBuffer(c, out, 0.82);
    }

    function bakeCrossStick(c, woodHz, seed, peak) {
        const sr = c.sampleRate;
        const n = Math.max(1024, Math.floor(sr * 0.070));
        const nz = filterBandNoise(n, sr, 1550, 6400, seed || 851);
        const out = new Float32Array(n);
        const twoPi = Math.PI * 2;
        const fw = woodHz || 920;
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            const wood = (Math.sin(twoPi * fw * t) * 0.82 + Math.sin(twoPi * fw * 1.68 * t) * 0.45) * Math.exp(-t / 0.013);
            const snap = nz[i] * Math.exp(-t / 0.007) * 0.72;
            out[i] = softClip(wood + snap, 1.7);
        }
        return normalizeIntoBuffer(c, out, peak || 0.88);
    }

    function bakeArcadeTap(c, isChord, pitchMult) {
        const sr = c.sampleRate;
        const pm = pitchMult || 1.0;
        const n = Math.max(1024, Math.floor(sr * (isChord ? 0.095 : 0.050)));
        const nz = filterBandNoise(n, sr, isChord ? 3400 : 2800, isChord ? 13000 : 11000, isChord ? 702 : 701);
        const out = new Float32Array(n);
        const twoPi = Math.PI * 2;
        let ph = 0;
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            const f = ((isChord ? 1320 : 1150) + (isChord ? 2100 : 1850) * Math.exp(-t / (isChord ? 0.005 : 0.0045))) * pm;
            ph += (twoPi * f) / sr;
            const tick = Math.sin(ph) * Math.exp(-t / (isChord ? 0.011 : 0.0085)) * 0.92;
            const shimmer = isChord
                ? (Math.sin(twoPi * 2640 * t) * 0.36 + Math.sin(twoPi * 3960 * t) * 0.26) * Math.exp(-t / 0.030)
                : Math.sin(twoPi * 3420 * pm * t) * Math.exp(-t / 0.011) * 0.30;
            const crisp = nz[i] * Math.exp(-t / (isChord ? 0.024 : 0.012)) * 0.92;
            out[i] = softClip(tick + shimmer + crisp, 1.65);
        }
        return normalizeIntoBuffer(c, out, isChord ? 0.96 : 0.90);
    }

    function buildDrumBank(c) {
        if (!c || drumBank) return;
        drumBank = {
            // 🎸 ロックドラム (Tight rock kick, cracking rimshot snare, resonant rock toms & bright shimmering crash!)
            rock: {
                kick:    bakeKitSample(c, { dur: 0.20, fStart: 235, fEnd: 56, fDecay: 0.017, bodyGain: 1.24, bodyDecay: 0.084, harmRatio: 2.0, harmGain: 0.20, clickFreq: 1950, clickDecay: 0.0045, clickGain: 0.68, n1Gain: 1.02, n1Hp: 1850, n1Lp: 6500, n1Decay: 0.007, drive: 2.2, peak: 0.97, seed: 201 }),
                snare:   bakeKitSample(c, { dur: 0.18, fStart: 395, fEnd: 194, fDecay: 0.012, bodyGain: 0.92, bodyDecay: 0.048, harmRatio: 1.62, harmGain: 0.30, clickFreq: 2500, clickDecay: 0.004, clickGain: 0.52, n1Gain: 1.32, n1Hp: 1450, n1Lp: 10400, n1Decay: 0.072, drive: 2.0, peak: 0.96, seed: 202 }),
                rim:     bakeCrossStick(c, 1080, 203, 0.88),
                hat:     bakeClosedHat(c, 204, 1.06, 6500, 0.013, 0.68),
                openhat: bakeOpenHat(c, 205, 6200, 0.060, 0.68),
                ride:    bakeRideCymbal(c, 2220, 0.095, 206, 0.66),
                tomH:    bakeTom(c, 320, 222, 0.105, 0.21, 207, 1.95, 0.96),
                tomM:    bakeTom(c, 240, 156, 0.125, 0.23, 208, 1.95, 0.96),
                tomL:    bakeTom(c, 172,  98, 0.155, 0.27, 209, 2.00, 0.97),
                crash:   bakeCrashCymbal(c, 56, 5200, 0.185, 0.66, 210, false)
            },
            // 🎷 ジャズドラム (Warm feathered acoustic bass drum, crisp jazz brush/snare, singing bebop toms & Turkish ride!)
            jazz: {
                kick:    bakeKitSample(c, { dur: 0.22, fStart: 172, fEnd: 62, fDecay: 0.025, bodyGain: 1.12, bodyDecay: 0.105, harmRatio: 1.85, harmGain: 0.15, clickFreq: 780, clickDecay: 0.008, clickGain: 0.30, n1Gain: 0.48, n1Hp: 800, n1Lp: 3200, n1Decay: 0.010, drive: 1.55, peak: 0.93, seed: 301 }),
                snare:   bakeKitSample(c, { dur: 0.17, fStart: 360, fEnd: 215, fDecay: 0.013, bodyGain: 0.78, bodyDecay: 0.044, harmRatio: 1.52, harmGain: 0.22, clickFreq: 1850, clickDecay: 0.005, clickGain: 0.34, n1Gain: 1.18, n1Hp: 1750, n1Lp: 11200, n1Decay: 0.064, drive: 1.60, peak: 0.92, seed: 302 }),
                rim:     bakeCrossStick(c, 840, 303, 0.86),
                hat:     bakeClosedHat(c, 304, 0.94, 5600, 0.014, 0.64),
                openhat: bakeOpenHat(c, 305, 5400, 0.064, 0.64),
                ride:    bakeRideCymbal(c, 1840, 0.110, 306, 0.68),
                tomH:    bakeTom(c, 385, 275, 0.115, 0.22, 307, 1.65, 0.94),
                tomM:    bakeTom(c, 285, 198, 0.135, 0.24, 308, 1.65, 0.94),
                tomL:    bakeTom(c, 210, 136, 0.160, 0.27, 309, 1.70, 0.95),
                crash:   bakeCrashCymbal(c, 62, 4600, 0.195, 0.50, 310, false)
            },
            // 🌙 R&B / チルドラム (Warm sub-kissed neo-soul kick, tight dry pocket snare, silky sidestick, mellow deep toms!)
            rnb: {
                kick:    bakeKitSample(c, { dur: 0.24, fStart: 175, fEnd: 46, fDecay: 0.024, bodyGain: 1.28, bodyDecay: 0.115, harmRatio: 2.0, harmGain: 0.10, clickFreq: 980, clickDecay: 0.006, clickGain: 0.36, n1Gain: 0.45, n1Hp: 1100, n1Lp: 4200, n1Decay: 0.007, drive: 1.85, peak: 0.96, seed: 401 }),
                snare:   bakeKitSample(c, { dur: 0.14, fStart: 315, fEnd: 172, fDecay: 0.012, bodyGain: 0.86, bodyDecay: 0.038, harmRatio: 1.50, harmGain: 0.18, clickFreq: 1950, clickDecay: 0.004, clickGain: 0.40, n1Gain: 1.15, n1Hp: 1650, n1Lp: 8600, n1Decay: 0.046, clapDouble: true, drive: 1.75, peak: 0.94, seed: 402 }),
                rim:     bakeCrossStick(c, 960, 403, 0.90),
                hat:     bakeClosedHat(c, 404, 1.00, 7000, 0.010, 0.62),
                openhat: bakeOpenHat(c, 405, 6600, 0.054, 0.62),
                ride:    bakeRideCymbal(c, 2020, 0.090, 406, 0.60),
                tomH:    bakeTom(c, 275, 192, 0.100, 0.20, 407, 1.75, 0.94),
                tomM:    bakeTom(c, 205, 136, 0.120, 0.22, 408, 1.75, 0.94),
                tomL:    bakeTom(c, 150,  88, 0.145, 0.26, 409, 1.80, 0.95),
                crash:   bakeCrashCymbal(c, 48, 5000, 0.165, 0.48, 410, false)
            },
            // ⚡ エレクトロ / POP (Punchy 909 EDM kick, snappy layered snare+clap, crisp synth toms & bright splash crash!)
            electro: {
                kick:    bakeKitSample(c, { dur: 0.21, fStart: 245, fEnd: 50, fDecay: 0.019, bodyGain: 1.28, bodyDecay: 0.092, harmRatio: 2.0, harmGain: 0.14, clickFreq: 1700, clickDecay: 0.0045, clickGain: 0.60, n1Gain: 0.75, n1Hp: 2100, n1Lp: 7600, n1Decay: 0.006, drive: 2.1, peak: 0.98, seed: 501 }),
                snare:   bakeKitSample(c, { dur: 0.16, fStart: 365, fEnd: 188, fDecay: 0.013, bodyGain: 0.82, bodyDecay: 0.042, harmRatio: 1.5, harmGain: 0.18, clickFreq: 2100, clickDecay: 0.004, clickGain: 0.38, n1Gain: 1.28, n1Hp: 1500, n1Lp: 9600, n1Decay: 0.056, clapDouble: true, drive: 1.88, peak: 0.96, seed: 502 }),
                rim:     bakeCrossStick(c, 1280, 503, 0.88),
                hat:     bakeClosedHat(c, 504, 1.12, 7400, 0.011, 0.68),
                openhat: bakeOpenHat(c, 505, 6800, 0.056, 0.68),
                ride:    bakeRideCymbal(c, 2480, 0.088, 506, 0.64),
                tomH:    bakeTom(c, 355, 248, 0.095, 0.19, 507, 1.95, 0.96),
                tomM:    bakeTom(c, 260, 172, 0.115, 0.21, 508, 1.95, 0.96),
                tomL:    bakeTom(c, 185, 108, 0.145, 0.25, 509, 2.00, 0.97),
                crash:   bakeCrashCymbal(c, 50, 5600, 0.175, 0.62, 510, false)
            },
            // 🏯 和モダン和太鼓 (Thunderous Nagado-daiko DON, Shime-daiko & Fuchi KA, 3-step Taiko roll & Chappa bronze crash!)
            taiko: {
                kick:    bakeKitSample(c, { dur: 0.23, fStart: 215, fEnd: 64, fDecay: 0.026, bodyGain: 1.22, bodyDecay: 0.115, harmRatio: 2.03, harmGain: 0.26, clickFreq: 480, clickDecay: 0.012, clickGain: 0.46, n1Gain: 0.94, n1Hp: 900, n1Lp: 3800, n1Decay: 0.009, drive: 1.95, peak: 0.97, seed: 601 }),
                snare:   bakeKitSample(c, { dur: 0.14, fStart: 560, fEnd: 235, fDecay: 0.011, bodyGain: 0.86, bodyDecay: 0.036, harmRatio: 1.54, harmGain: 0.38, clickFreq: 960, clickDecay: 0.012, clickGain: 0.40, n1Gain: 1.18, n1Hp: 1550, n1Lp: 6600, n1Decay: 0.019, drive: 1.88, peak: 0.95, seed: 602 }),
                rim:     bakeCrossStick(c, 1180, 603, 0.90),
                hat:     bakeKitSample(c, { dur: 0.095, fStart: 720, fEnd: 290, fDecay: 0.009, bodyGain: 0.72, bodyDecay: 0.022, harmRatio: 1.58, harmGain: 0.34, clickFreq: 1180, clickDecay: 0.010, clickGain: 0.38, n1Gain: 1.08, n1Hp: 1850, n1Lp: 7400, n1Decay: 0.014, drive: 1.75, peak: 0.86, seed: 604 }),
                openhat: bakeOpenHat(c, 605, 5400, 0.058, 0.66),
                ride:    bakeRideCymbal(c, 1680, 0.100, 606, 0.66),
                tomH:    bakeTom(c, 420, 315, 0.090, 0.18, 607, 1.90, 0.96), // 小太鼓 (Shime-daiko high)
                tomM:    bakeTom(c, 295, 205, 0.115, 0.22, 608, 1.95, 0.96), // 中太鼓 (Chudaiko mid)
                tomL:    bakeTom(c, 195, 112, 0.155, 0.27, 609, 2.00, 0.98), // 大太鼓 (Odaiko low)
                crash:   bakeCrashCymbal(c, 62, 4800, 0.20, 0.60, 610, true)  // 上品なチャッパ＋大太鼓!!
            },
            // ✨ 王道タップ (Uniform ProSeka/Bandori crisp tick + subtle pitch-shifted fill ticks + sparkling crash chord!)
            arcade: {
                tap:   bakeArcadeTap(c, false, 1.0),
                tomH:  bakeArcadeTap(c, false, 1.18),
                tomM:  bakeArcadeTap(c, false, 1.05),
                tomL:  bakeArcadeTap(c, false, 0.92),
                chord: bakeArcadeTap(c, true,  1.0),
                razor: (function () {
                    const sr = c.sampleRate;
                    const n = Math.max(512, Math.floor(sr * 0.020));
                    const nz = filterBandNoise(n, sr, 4200, 13500, 709);
                    const out = new Float32Array(n);
                    for (let i = 0; i < n; i++) {
                        const t = i / sr;
                        const s = Math.sin(Math.PI * 2 * (1800 + 2200 * Math.exp(-t / 0.0025)) * t) * Math.exp(-t / 0.0042) * 0.85
                                + nz[i] * Math.exp(-t / 0.0055) * 0.95;
                        out[i] = softClip(s, 1.55);
                    }
                    return normalizeIntoBuffer(c, out, 0.82);
                })()
            },
            // Muted gentle wooden thump for miss
            miss: bakeKitSample(c, { dur: 0.072, fStart: 120, fEnd: 62, fDecay: 0.024, bodyGain: 0.62, bodyDecay: 0.034, n1Gain: 0.32, n1Hp: 220, n1Lp: 650, n1Decay: 0.018, drive: 1.3, peak: 0.38, seed: 599 }),
            // Pre-baked Joya-no-Kane Bell Hit
            bell: (function () {
                const sr = c.sampleRate;
                const n = Math.floor(sr * 0.40);
                const out = new Float32Array(n);
                const nz = filterBandNoise(n, sr, 900, 3200, 699);
                const base = 110;
                const partials = [[1.0, 0.42, 0.27], [2.0, 0.24, 0.21], [2.44, 0.16, 0.16], [3.02, 0.10, 0.12]];
                let phKick = 0;
                for (let i = 0; i < n; i++) {
                    const t = i / sr;
                    const fk = 58 + 130 * Math.exp(-t / 0.022);
                    phKick += (Math.PI * 2 * fk) / sr;
                    let s = Math.sin(phKick) * Math.exp(-t / 0.088) * 0.85 + nz[i] * Math.exp(-t / 0.012) * 0.65;
                    for (let p = 0; p < partials.length; p++) {
                        s += Math.sin(Math.PI * 2 * base * partials[p][0] * t) * Math.exp(-t / partials[p][2]) * partials[p][1];
                    }
                    out[i] = softClip(s, 1.75);
                }
                return normalizeIntoBuffer(c, out, 0.94);
            })()
        };
    }

    // Keep mobile Web Audio render thread wide-awake during HTMLAudioElement fallback playback!
    function startKeepAlive() {
        const c = init();
        if (!c || keepAliveSrc) return;
        try {
            const buf = c.createBuffer(1, 2048, c.sampleRate);
            const ch = buf.getChannelData(0);
            ch[0] = 0.00001;
            const src = c.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            const g = c.createGain();
            g.gain.value = 0.0001;
            src.connect(g);
            g.connect(c.destination);
            src.start(0);
            keepAliveSrc = src;
        } catch (_) {}
    }

    function stopKeepAlive() {
        if (keepAliveSrc) {
            try { keepAliveSrc.stop(); keepAliveSrc.disconnect(); } catch (_) {}
            keepAliveSrc = null;
        }
    }

    function normalizeKitId(id) {
        if (id === 'auto' || id === 'rock' || id === 'jazz' || id === 'rnb' || id === 'electro' || id === 'taiko' || id === 'arcade' || id === 'off') return id;
        if (id === 'beattaiko' || id === 'temple') return 'taiko';
        if (id === 'beatrock') return 'rock';
        if (id === 'beatdrum' || id === 'drum') return 'rnb';
        if (id === 'pop') return 'electro';
        return 'auto';
    }

    function resolveHitKit(trackObj) {
        const pref = normalizeKitId(hitKitPref);
        if (pref !== 'auto') return pref;
        const tr = trackObj || seqTrack;
        if (tr && tr.hitKit) {
            const tk = normalizeKitId(tr.hitKit);
            if (tk !== 'auto' && tk !== 'off') return tk;
        }
        return 'rock';
    }

    function getKitShortLabel(kitId) {
        const map = { rock: '🎸ロック', jazz: '🎷ジャズ', rnb: '🌙R&B', electro: '⚡エレクトロ', taiko: '🏯和太鼓', arcade: '✨タップ', off: '🔇OFF' };
        return map[kitId] || '🎸ロック';
    }

    // Hardware speaker output buffer latency (seconds): keeps visual notes, calibration & speaker output 1:1!
    function getSpeakerOutputLatency() {
        if (!ctx) return 0;
        const baseL = (typeof ctx.baseLatency === 'number' && isFinite(ctx.baseLatency)) ? ctx.baseLatency : 0;
        const outL  = (typeof ctx.outputLatency === 'number' && isFinite(ctx.outputLatency)) ? ctx.outputLatency : 0;
        return Math.max(0, Math.min(0.16, baseL + outL));
    }

    function playBufferAt(c, buf, gainVal, rate, whenSec, destNode, trackInStem) {
        if (!c || !buf || gainVal <= 0.001) return;
        const dest = destNode || sfxGain;
        const src = c.createBufferSource();
        src.buffer = buf;
        if (rate && rate !== 1.0) src.playbackRate.value = rate;
        if (Math.abs(gainVal - 1.0) < 0.02) {
            src.connect(dest);
        } else {
            const g = c.createGain();
            g.gain.value = gainVal;
            src.connect(g);
            g.connect(dest);
        }
        if (trackInStem) {
            activeStemSources.add(src);
            src.onended = () => { activeStemSources.delete(src); };
        }
        src.start(whenSec || 0);
    }

    function playBufferInstant(c, buf, gainVal, rate) {
        playBufferAt(c, buf, gainVal, rate, 0, sfxGain, false);
    }

    function resolveSampleForKit(kit, role, lane, isLiveMode) {
        if (!drumBank || kit === 'off') return null;
        if (kit === 'arcade') {
            if (role === 'crash') return { buf: drumBank.arcade.chord, vol: 0.88, rate: 1.0 };
            if (role === 'chord' || role === 'chordKick' || role === 'chordSnare') return { buf: drumBank.arcade.chord, vol: 0.76, rate: 0.96 };
            if (role === 'tomH') return { buf: drumBank.arcade.tomH, vol: 0.90, rate: 1.0 };
            if (role === 'tomM') return { buf: drumBank.arcade.tomM, vol: 0.90, rate: 1.0 };
            if (role === 'tomL') return { buf: drumBank.arcade.tomL, vol: 0.92, rate: 1.0 };
            if (isLiveMode && drumBank.arcade.razor) return { buf: drumBank.arcade.razor, vol: 0.86, rate: (lane === 1 || lane === 2 ? 1.04 : 0.98) };
            return { buf: drumBank.arcade.tap, vol: 0.86, rate: (lane === 1 || lane === 2 ? 1.04 : 0.98) };
        }
        const bank = drumBank[kit] || drumBank.rock;
        const isChillKit = (kit === 'jazz' || kit === 'rnb');
        switch (role) {
            // ONLY genuine climax/chorus crash triggers Cymbal — smoothly balanced below harsh level!
            case 'crash':      return { buf: bank.crash,   vol: isChillKit ? 0.68 : 0.78, rate: 1.0 };
            // Regular 2-lane chords keep tight, punchy Drum Groove (ZERO cymbal spam!)
            case 'chordSnare': return { buf: bank.snare,   vol: 1.02, rate: 0.97 };
            case 'chordKick':
            case 'chord':      return { buf: bank.kick,    vol: 1.04, rate: 0.97 };
            case 'tomH':       return { buf: bank.tomH,    vol: 0.98, rate: 1.0 };
            case 'tomM':       return { buf: bank.tomM,    vol: 1.00, rate: 1.0 };
            case 'tomL':       return { buf: bank.tomL,    vol: 1.04, rate: 1.0 };
            case 'openhat':    return { buf: bank.openhat, vol: isChillKit ? 0.56 : 0.64, rate: 1.0 };
            case 'ride':       return { buf: bank.ride,    vol: isChillKit ? 0.58 : 0.60, rate: 1.0 };
            case 'rim':        return { buf: bank.rim,     vol: 0.88, rate: 1.0 };
            case 'snare':      return { buf: bank.snare,   vol: 0.96, rate: 1.0 };
            case 'hat':        return { buf: bank.hat,     vol: isChillKit ? 0.52 : 0.60, rate: 1.0 };
            case 'kick':
            default:           return { buf: bank.kick,    vol: 0.98, rate: 1.0 };
        }
    }

    // Guitar-Hero style 0ms Hardware-Scheduled Beat-Lock Stem!
    function stopBeatLockStem() {
        if (stemTimerId) { clearInterval(stemTimerId); stemTimerId = null; }
        stemEvents = [];
        stemCursor = 0;
        activeStemSources.forEach((s) => {
            try { s.onended = null; s.stop(); s.disconnect(); } catch (_) {}
        });
        activeStemSources.clear();
    }

    function setStemGate(isOpen) {
        stemGateOpen = !!isOpen;
        if (!ctx || !stemGateGain) return;
        const now = ctx.currentTime;
        try {
            stemGateGain.gain.cancelScheduledValues(now);
            stemGateGain.gain.setTargetAtTime(stemGateOpen ? 1.0 : 0.0, now, stemGateOpen ? 0.004 : 0.006);
        } catch (_) {
            stemGateGain.gain.value = stemGateOpen ? 1.0 : 0.0;
        }
    }

    function pumpBeatLockStem() {
        if (!seqActive || !ctx || hitSyncMode !== 'just' || !stemEvents.length) return;
        const kit = resolveHitKit(seqTrack);
        if (muted || sfxVol <= 0.01 || kit === 'off') return;
        if (!drumBank) buildDrumBank(ctx);
        if (!drumBank) return;

        const now = ctx.currentTime;
        const lookahead = 0.18;
        const outLat = getSpeakerOutputLatency();

        if (activeAudioEl) {
            const rawSongT = getSongTimeSec();
            if (activeAudioEl.paused && rawSongT <= 0.01) return;
            while (stemCursor < stemEvents.length) {
                const ev = stemEvents[stemCursor];
                const dtSpeaker = (ev.time - rawSongT) / seqSpeed;
                if (dtSpeaker > lookahead) break;
                if (dtSpeaker >= -0.025) {
                    const whenCtx = Math.max(now + 0.001, now + dtSpeaker - outLat);
                    const smp = resolveSampleForKit(kit, ev.role, ev.lane, false);
                    if (smp) playBufferAt(ctx, smp.buf, smp.vol, smp.rate, whenCtx, stemGateGain, true);
                }
                stemCursor++;
            }
            return;
        }

        // Unified Web Audio BGM / Built-in Synth path: 100% EXACT SAME HARDWARE CLOCK (+6ms compressor match)!
        const compMatch = 0.006;
        while (stemCursor < stemEvents.length) {
            const ev = stemEvents[stemCursor];
            const whenCtx = seqStartTime + ((ev.time - seqStartSecOffset) / seqSpeed) + compMatch;
            if (whenCtx > now + lookahead) break;
            if (whenCtx >= now - 0.025) {
                const smp = resolveSampleForKit(kit, ev.role, ev.lane, false);
                if (smp) playBufferAt(ctx, smp.buf, smp.vol, smp.rate, Math.max(now + 0.001, whenCtx), stemGateGain, true);
            }
            stemCursor++;
        }
    }

    function startBeatLockStem(notes) {
        stopBeatLockStem();
        if (!notes || !notes.length) return;
        const dedup = [];
        for (let i = 0; i < notes.length; i++) {
            const nt = notes[i];
            const role = nt.beatRole || (nt.kind === 'chord' ? 'chordKick' : 'kick');
            if (dedup.length > 0 && Math.abs(nt.time - dedup[dedup.length - 1].time) < 0.018) {
                // Only promote to 'crash' if one of the paired notes is genuinely a climax crash!
                if (role === 'crash') dedup[dedup.length - 1].role = 'crash';
                else if (dedup[dedup.length - 1].role !== 'crash' && role === 'chordSnare') dedup[dedup.length - 1].role = 'chordSnare';
                continue;
            }
            dedup.push({ time: nt.time, lane: nt.lane, role });
        }
        stemEvents = dedup;
        stemCursor = 0;
        setStemGate(true);
        stemTimerId = setInterval(pumpBeatLockStem, 25);
        pumpBeatLockStem();
    }

    function playHitSfx(grade, lane, isChord, kitOverride, trackObj, beatRole) {
        if (muted || sfxVol <= 0.01) return;
        const kit = kitOverride ? (kitOverride === 'auto' ? resolveHitKit(trackObj) : normalizeKitId(kitOverride)) : resolveHitKit(trackObj);
        if (kit === 'off') return;
        const c = init(); if (!c) return;
        if (!drumBank) buildDrumBank(c);
        if (!drumBank) return;

        const nowMs = performance.now();

        if (grade === 'miss') {
            if (nowMs - lastMissSfxAt < 65) return;
            lastMissSfxAt = nowMs;
            playBufferInstant(c, drumBank.miss, 0.65, 1.0);
            return;
        }

        if (!kitOverride && (nowMs - lastHitSfxAt < 12)) return;
        lastHitSfxAt = nowMs;

        const isEmptyTap = (grade === 'tap');
        const vol = isEmptyTap ? 0.50 : (grade === 'great' ? 0.90 : (grade === 'good' ? 0.76 : 1.0));
        const role = beatRole || (isChord ? 'chordKick' : ((lane === 0 || lane === 3) ? 'kick' : 'snare'));
        const smp = resolveSampleForKit(kit, role, lane, !kitOverride && hitSyncMode === 'live');
        if (!smp) return;
        playBufferInstant(c, smp.buf, Math.min(1.12, vol * smp.vol), smp.rate);
    }

    function playBellHitSfx(combo) {
        if (muted || sfxVol <= 0.01) return;
        const c = init(); if (!c) return;
        if (!drumBank) buildDrumBank(c);
        if (!drumBank) return;
        const rate = 1.0 + Math.min(0.28, Math.floor((combo || 0) / 5) * 0.035);
        playBufferInstant(c, drumBank.bell, 0.95, rate);
    }

    // Play an exhilarating 1-bar demo: Kick -> Hat -> Snare -> TomH -> TomM -> TomL -> CRASH!!
    function testHitSfx(kitOverride, trackObj) {
        const kit = kitOverride ? (kitOverride === 'auto' ? resolveHitKit(trackObj) : normalizeKitId(kitOverride)) : resolveHitKit(trackObj);
        if (kit === 'off') return;
        const seq = [
            [0,   'kick',  0, false],
            [150, 'hat',   1, false],
            [300, 'snare', 2, false],
            [450, 'tomH',  0, false],
            [560, 'tomM',  1, false],
            [670, 'tomL',  2, false],
            [800, 'crash', 3, true]
        ];
        seq.forEach(([ms, role, ln, ch]) => {
            setTimeout(() => playHitSfx('perfect', ln, ch, kit, trackObj, role), ms);
        });
    }

    // Precision Metronome Click for 5-Second Auto-Calibration!
    function playMetronomeClick(isAccent, whenSec) {
        const c = init();
        if (!c) return;
        const t = Math.max(c.currentTime, whenSec || c.currentTime);
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle';
        const f = isAccent ? 1480 : 980;
        o.frequency.setValueAtTime(f * 1.15, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.014);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(isAccent ? 0.36 : 0.24, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.048);
        o.connect(g);
        g.connect(masterGain || c.destination);
        o.start(t);
        o.stop(t + 0.055);
    }

    function playUiClick(pitch) {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(pitch || 760, now);
        o.frequency.exponentialRampToValueAtTime((pitch || 760) * 1.2, now + 0.045);
        g.gain.setValueAtTime(0.075, now); g.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);
        o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.055);
    }

    function playFanfare(isClear) {
        if (muted) return;
        const c = init(); if (!c) return;
        const now = c.currentTime + 0.02;
        const notes = isClear ? [62, 65, 69, 74, 73, 74, 77, 81] : [62, 60, 58, 57];
        notes.forEach((m, i) => {
            const o = c.createOscillator(), g = c.createGain();
            o.type = 'triangle'; o.frequency.setValueAtTime(m2f(m), now + i * 0.085);
            g.gain.setValueAtTime(0.001, now + i * 0.085);
            g.gain.linearRampToValueAtTime(0.11, now + i * 0.085 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0006, now + i * 0.085 + (i === notes.length - 1 ? 0.45 : 0.14));
            o.connect(g); g.connect(sfxGain); o.start(now + i * 0.085); o.stop(now + i * 0.085 + 0.5);
        });
    }

    // =========================================================================
    // 4 Built-in Instrumental Tracks (All Kept Pure Instrumental!)
    // =========================================================================
    function buildTrack1() {
        // 1. PUMPKIN MOKUGYO SWING — BPM 124 — D Harmonic Minor (36 bars = ~70s)
        // Spooky Electro-Swing × Wooden Mokugyo Bounce! Catchy, mischievous, addictive!
        const bpm = 124;
        const swing = 0.09; // Authentic bouncy swing on offbeat 8ths!
        const bars = 36;
        const ev = [];
        const add = (beat, type, data) => ev.push(Object.assign({ beat, type }, data || {}));

        // 4-bar gothic swing progression: Dm | A7 | Bbmaj7 | A7  (and Dm | Gm | E7 | A7)
        const chordsA = [
            { root: 38, notes: [62, 65, 69] }, // Dm
            { root: 45, notes: [61, 64, 67, 69] }, // A7
            { root: 46, notes: [62, 65, 70] }, // Bb
            { root: 45, notes: [61, 64, 69] }  // A
        ];
        const chordsB = [
            { root: 38, notes: [62, 65, 69] }, // Dm
            { root: 43, notes: [62, 67, 70] }, // Gm
            { root: 40, notes: [62, 64, 68, 71] }, // E7
            { root: 45, notes: [61, 64, 69, 73] }  // A7#5
        ];

        // Catchy mischievous Halloween swing melodies (in D Harmonic Minor: D E F G A Bb C# D)
        const melVerse = [
            [0, 74, 0.5], [0.5, 73, 0.5], [1, 74, 0.5], [1.5, 77, 0.5], [2, 76, 1.0], [3, 74, 0.5], [3.5, 73, 0.5],
            [4, 69, 0.5], [4.5, 73, 0.5], [5, 76, 0.5], [5.5, 79, 0.5], [6, 77, 1.0], [7, 76, 1.0],
            [8, 70, 0.5], [8.5, 74, 0.5], [9, 77, 0.5], [9.5, 81, 0.5], [10, 79, 0.5], [10.5, 77, 0.5], [11, 76, 0.5], [11.5, 74, 0.5],
            [12, 73, 1.0], [13, 69, 0.5], [13.5, 73, 0.5], [14, 76, 1.5]
        ];
        const melChorus = [
            [0, 81, 0.5], [0.5, 82, 0.5], [1, 81, 0.5], [1.5, 79, 0.5], [2, 77, 0.5], [2.5, 74, 0.5], [3, 77, 1.0],
            [4, 76, 0.5], [4.5, 73, 0.5], [5, 69, 0.5], [5.5, 73, 0.5], [6, 76, 0.5], [6.5, 79, 0.5], [7, 81, 1.0],
            [8, 82, 0.5], [8.5, 81, 0.5], [9, 79, 0.5], [9.5, 77, 0.5], [10, 74, 0.5], [10.5, 77, 0.5], [11, 81, 0.5], [11.5, 82, 0.5],
            [12, 85, 1.0], [13, 81, 0.5], [13.5, 79, 0.5], [14, 77, 0.5], [14.5, 76, 0.5], [15, 74, 1.0]
        ];
        const melBridge = [
            [0, 86, 0.5], [0.5, 85, 0.5], [1, 86, 0.5], [1.5, 81, 0.5], [2, 82, 0.5], [2.5, 81, 0.5], [3, 77, 1.0],
            [4, 79, 0.5], [4.5, 77, 0.5], [5, 76, 0.5], [5.5, 74, 0.5], [6, 73, 1.5]
        ];

        for (let bar = 0; bar < bars; bar++) {
            const b0 = bar * 4;
            const sec = bar < 4 ? 'intro' : (bar < 12 ? 'verse' : (bar < 16 ? 'build' : (bar < 24 ? 'chorus' : (bar < 28 ? 'break' : 'climax'))));
            const ch = ((bar >= 8 && bar < 12) || (bar >= 20 && bar < 24) || bar >= 32 ? chordsB : chordsA)[bar % 4];

            // Walking Swing Bassline
            if (sec !== 'break') {
                const walk = [ch.root, ch.root + 7, ch.root + 10, ch.root + 11];
                for (let s = 0; s < 4; s++) {
                    if (sec === 'intro' && bar < 2 && s % 2 === 1) continue;
                    add(b0 + s, 'bass', { midi: walk[s], dur: 0.42, vol: sec === 'chorus' || sec === 'climax' ? 0.25 : 0.20, style: 'swing' });
                }
            } else {
                add(b0, 'bell', { midi: ch.root + 12, vol: 0.16, dur: 1.7 });
            }

            // Drums & Wooden Mokugyo Percussion!
            if (sec === 'intro') {
                add(b0 + 0, 'mokugyo', { high: false, vol: 0.24 });
                add(b0 + 1, 'mokugyo', { high: true,  vol: 0.20 });
                add(b0 + 2, 'mokugyo', { high: false, vol: 0.24 });
                add(b0 + 2.5 + swing, 'mokugyo', { high: true, vol: 0.18 });
                add(b0 + 3, 'mokugyo', { high: true,  vol: 0.22 });
                if (bar >= 2) { add(b0, 'kick', { vol: 0.42 }); add(b0 + 2, 'kick', { vol: 0.42 }); }
            } else if (sec === 'break') {
                // Haunted Music Box + Mokugyo Call-and-Response
                add(b0 + 0, 'mokugyo', { high: false, vol: 0.22 });
                add(b0 + 1.5 + swing, 'mokugyo', { high: true, vol: 0.20 });
                add(b0 + 3, 'mokugyo', { high: false, vol: 0.22 });
                if (bar === 27) {
                    for (let r = 0; r < 8; r++) add(b0 + r * 0.5, 'snare', { vol: 0.12 + r * 0.025 });
                    add(b0 + 3.5, 'scratch', { vol: 0.16 });
                }
            } else {
                // Full Electro-Swing Four-on-the-Floor + Swung Hats + Mokugyo!
                for (let s = 0; s < 4; s++) {
                    add(b0 + s, 'kick', { vol: 0.48 });
                    add(b0 + s + 0.5 + swing, 'hat', { open: s === 3, vol: 0.085 });
                }
                add(b0 + 1, 'snare', { vol: 0.26 });
                add(b0 + 3, 'snare', { vol: 0.28 });
                add(b0 + 0.5 + swing, 'mokugyo', { high: true, vol: 0.17 });
                add(b0 + 2.5 + swing, 'mokugyo', { high: false, vol: 0.19 });
                if (sec === 'build' && bar === 15) {
                    for (let r = 0; r < 8; r++) add(b0 + r * 0.5, 'snare', { vol: 0.14 + r * 0.025 });
                    add(b0 + 3.5, 'scratch', { vol: 0.17 });
                }
            }

            // Gothic Harpsichord Offbeat Comping + Organ Pads on Chorus
            if (sec === 'verse' || sec === 'build' || sec === 'chorus' || sec === 'climax') {
                [0.5 + swing, 1.5 + swing, 2.5 + swing, 3.5 + swing].forEach((off, idx) => {
                    add(b0 + off, 'harpsi', { midi: ch.notes[idx % ch.notes.length], dur: 0.24, vol: 0.10 });
                });
            }
            if (sec === 'chorus' || sec === 'climax') {
                add(b0, 'organ', { notes: ch.notes, dur: 1.8, vol: 0.10 });
                if (bar % 4 === 0) add(b0, 'bell', { midi: 50, vol: 0.13, dur: 1.5 });
            }
            if (sec === 'intro') {
                [0, 1, 2, 3].forEach((s) => add(b0 + s, 'celesta', { midi: ch.notes[s % ch.notes.length] + 12, dur: 0.45, vol: 0.11 }));
            }
        }

        // Layer full melodies cleanly on each section!
        const placePhrase = (startBar, phrase, timbre, vol, addChart) => {
            let prev = null;
            phrase.forEach(([off, m, dur]) => {
                const bt = startBar * 4 + off + (Math.abs((off % 1) - 0.5) < 0.01 ? swing : 0);
                add(bt, 'lead', { midi: m, dur, vol, timbre, prevMidi: prev, melodyNote: !!addChart });
                prev = m;
            });
        };
        placePhrase(4,  melVerse,  'brass',    0.13, true);
        placePhrase(8,  melVerse,  'theremin', 0.13, true);
        placePhrase(12, melBridge, 'harpsi',   0.13, true);
        placePhrase(16, melChorus, 'brass',    0.15, true);
        placePhrase(20, melChorus, 'brass',    0.16, true);
        // Haunted celesta breakdown melody
        melBridge.forEach(([off, m, dur]) => {
            add(24 * 4 + off, 'celesta', { midi: m, dur: dur + 0.2, vol: 0.14, melodyNote: true });
        });
        placePhrase(28, melChorus, 'brass',    0.16, true);
        placePhrase(32, melChorus, 'theremin', 0.16, true);

        return {
            id: 'pumpkin_swing',
            hitKit: 'jazz',
            num: 1,
            title: 'PUMPKIN MOKUGYO SWING',
            sub: 'ハロウィンスウィング × 爆音木魚グルーヴ',
            bpm,
            totalBeats: bars * 4,
            bellWindow: [32 * 4, 35.5 * 4], // Joya-no-Kane Fever during final 3.5 bars!
            color: '#f97316',
            genre: 'ハロウィンSWING',
            genreColor: '#f97316',
            hasVocal: false,
            audioUrl: null,
            diffStars: { easy: 2, normal: 4, hard: 6, oni: 8 },
            baseBP: { easy: 140, normal: 240, hard: 360, oni: 520 },
            lyrics: [],
            events: ev.sort((a, b) => a.beat - b.beat)
        };
    }

    function buildTrack2() {
        // 2. MIDNIGHT OBAKE FUNK (🎹 INST) — BPM 136 — G Minor Funk
        const bpm = 136, bars = 40;
        const ev = [];
        const add = (beat, type, data) => ev.push(Object.assign({ beat, type }, data || {}));
        const prog = [
            { root: 43, notes: [67, 70, 74] }, { root: 48, notes: [67, 72, 75] },
            { root: 46, notes: [65, 70, 74] }, { root: 50, notes: [66, 69, 74] }
        ];
        const bassRiff = [[0,0,0.35],[0.75,0,0.2],[1.5,3,0.35],[2,5,0.35],[2.75,7,0.22],[3.25,10,0.3],[3.75,7,0.2]];
        const melA = [
            [0,79,0.5],[0.75,77,0.25],[1,79,0.5],[1.5,82,0.5],[2,81,0.75],[3,79,0.5],[3.5,77,0.5],
            [4,75,0.5],[4.5,74,0.5],[5,72,0.5],[5.5,74,0.5],[6,75,1.0],[7,79,0.75],
            [8,74,0.5],[8.5,77,0.5],[9,82,0.5],[9.5,81,0.5],[10,79,0.5],[10.5,77,0.5],[11,74,0.75],
            [12,78,0.75],[13,81,0.5],[13.5,84,0.5],[14,86,1.25]
        ];
        const melChorus = [
            [0,86,0.5],[0.5,85,0.25],[0.75,86,0.25],[1,82,0.5],[1.5,79,0.5],[2,82,0.75],[3,86,0.75],
            [4,84,0.5],[4.5,82,0.5],[5,79,0.5],[5.5,75,0.5],[6,79,0.75],[7,84,0.75],
            [8,82,0.5],[8.5,81,0.5],[9,79,0.5],[9.5,77,0.5],[10,74,0.5],[10.5,79,0.5],[11,82,0.75],
            [12,86,0.5],[12.5,84,0.5],[13,81,0.5],[13.5,78,0.5],[14,79,1.5]
        ];

        for (let bar = 0; bar < bars; bar++) {
            const b0 = bar * 4;
            const sec = bar < 4 ? 'intro' : (bar < 12 ? 'verse' : (bar < 16 ? 'build' : (bar < 24 ? 'chorus' : (bar < 28 ? 'break' : 'climax'))));
            const ch = prog[bar % 4];
            if (sec !== 'break') {
                bassRiff.forEach(([off, semi, dur]) => {
                    if (sec === 'intro' && bar < 2 && off >= 2) return;
                    add(b0 + off, 'bass', { midi: ch.root + semi, dur, vol: 0.24, style: 'slap' });
                });
            } else {
                add(b0, 'organ', { notes: ch.notes.map((n) => n - 12), dur: 3.6, vol: 0.13 });
            }
            if (sec === 'intro') {
                add(b0, 'kick', { vol: 0.44 }); add(b0 + 2, 'kick', { vol: 0.44 });
                for (let h = 0; h < 8; h++) add(b0 + h * 0.5, 'hat', { open: h === 7, vol: 0.07 });
                add(b0 + 1, 'mokugyo', { high: true, vol: 0.21 }); add(b0 + 3, 'mokugyo', { high: false, vol: 0.23 });
            } else if (sec === 'break') {
                add(b0, 'bell', { midi: ch.root + 12, vol: 0.15, dur: 1.5 });
                add(b0 + 1.5, 'mokugyo', { high: true, vol: 0.20 }); add(b0 + 2.5, 'mokugyo', { high: false, vol: 0.20 });
                if (bar === 27) { for (let r = 0; r < 8; r++) add(b0 + r * 0.5, 'snare', { vol: 0.12 + r * 0.025 }); add(b0 + 3.5, 'scratch', { vol: 0.18 }); }
            } else {
                for (let s = 0; s < 4; s++) { add(b0 + s, 'kick', { vol: 0.48 }); add(b0 + s + 0.5, 'hat', { open: s % 2 === 1, vol: 0.085 }); }
                add(b0 + 1, 'snare', { vol: 0.27 }); add(b0 + 3, 'snare', { vol: 0.28 });
                add(b0 + 0.75, 'mokugyo', { high: true, vol: 0.17 }); add(b0 + 2.25, 'mokugyo', { high: false, vol: 0.18 });
                if (bar % 4 === 3) add(b0 + 3.5, 'scratch', { vol: 0.15 });
                if (sec === 'build' && bar === 15) { for (let r = 0; r < 8; r++) add(b0 + r * 0.5, 'snare', { vol: 0.13 + r * 0.026 }); }
            }
            if (sec !== 'intro') [0.5, 1.75, 2.5, 3.25].forEach((off, idx) => add(b0 + off, 'harpsi', { midi: ch.notes[idx % 3], dur: 0.22, vol: 0.095 }));
            if (sec === 'chorus' || sec === 'climax') add(b0, 'organ', { notes: ch.notes, dur: 1.9, vol: 0.11 });
        }
        const place = (sb, ph, tm, v) => { let prev = null; ph.forEach(([o, m, d]) => { add(sb * 4 + o, 'lead', { midi: m, dur: d, vol: v, timbre: tm, prevMidi: prev, melodyNote: true }); prev = m; }); };
        place(4, melA, 'theremin', 0.14); place(8, melA, 'brass', 0.14); place(12, melA, 'theremin', 0.14);
        place(16, melChorus, 'brass', 0.16); place(20, melChorus, 'theremin', 0.15);
        melA.forEach(([o, m, d]) => { if (o < 16) add(24 * 4 + o, 'celesta', { midi: m, dur: d + 0.15, vol: 0.14, melodyNote: true }); });
        place(28, melChorus, 'brass', 0.16); place(32, melChorus, 'theremin', 0.16); place(36, melChorus, 'brass', 0.17);

        return {
            id: 'obake_funk',
            hitKit: 'electro',
            num: 2,
            title: 'MIDNIGHT OBAKE FUNK',
            sub: '怪奇スラップベース × テルミン＆読経ファンク',
            genre: '怪奇ファンク',
            genreColor: '#a855f7',
            hasVocal: false,
            audioUrl: null,
            bpm,
            totalBeats: bars * 4,
            bellWindow: [36 * 4, 39.5 * 4],
            color: '#a855f7',
            diffStars: { easy: 3, normal: 5, hard: 7, oni: 9 },
            baseBP: { easy: 180, normal: 300, hard: 450, oni: 650 },
            lyrics: [],
            events: ev.sort((a, b) => a.beat - b.beat)
        };
    }

    function buildTrack3() {
        // 3. TRICK OR JOU-BUTSU — BPM 152 — C Harmonic Minor (44 bars = ~70s)
        // Gothic Electro-House × Driving 16th Harpsichord Arps × Joya-no-Kane Drop!
        const bpm = 152;
        const bars = 44;
        const ev = [];
        const add = (beat, type, data) => ev.push(Object.assign({ beat, type }, data || {}));

        // Dramatic Gothic progression: Cm | Ab | Fm | G7
        const prog = [
            { root: 36, notes: [60, 63, 67, 72] }, // Cm
            { root: 44, notes: [63, 68, 72, 75] }, // Ab
            { root: 41, notes: [60, 65, 68, 72] }, // Fm
            { root: 43, notes: [62, 67, 71, 74] }  // G7
        ];

        const melChorus = [
            [0, 84, 0.5], [0.5, 83, 0.5], [1, 84, 0.5], [1.5, 79, 0.5], [2, 80, 0.5], [2.5, 79, 0.5], [3, 75, 1.0],
            [4, 80, 0.5], [4.5, 79, 0.5], [5, 75, 0.5], [5.5, 72, 0.5], [6, 75, 0.5], [6.5, 79, 0.5], [7, 80, 1.0],
            [8, 77, 0.5], [8.5, 75, 0.5], [9, 77, 0.5], [9.5, 80, 0.5], [10, 79, 0.5], [10.5, 77, 0.5], [11, 75, 0.5], [11.5, 74, 0.5],
            [12, 79, 0.75], [12.75, 83, 0.25], [13, 86, 0.5], [13.5, 83, 0.5], [14, 79, 0.5], [14.5, 83, 0.5], [15, 84, 1.0]
        ];

        for (let bar = 0; bar < bars; bar++) {
            const b0 = bar * 4;
            const sec = bar < 4 ? 'intro' : (bar < 12 ? 'verse' : (bar < 16 ? 'build' : (bar < 24 ? 'chorus' : (bar < 28 ? 'break' : (bar < 32 ? 'build2' : 'climax')))));
            const ch = prog[bar % 4];

            // Pumping Electro Octave Bass (offbeat sidechain bounce!)
            if (sec !== 'intro' && sec !== 'break') {
                for (let s = 0; s < 4; s++) {
                    add(b0 + s, 'bass', { midi: ch.root, dur: 0.22, vol: 0.24, style: 'electro' });
                    add(b0 + s + 0.5, 'bass', { midi: ch.root + 12, dur: 0.34, vol: 0.22, style: 'electro' });
                }
            }

            // Gothic Harpsichord 8th-Note Haunted Arpeggio (keeps energy thrilling!)
            for (let a = 0; a < 8; a++) {
                const n = ch.notes[a % ch.notes.length];
                const v = (sec === 'intro' || sec === 'break') ? 0.12 : 0.085;
                add(b0 + a * 0.5, 'harpsi', { midi: n, dur: 0.22, vol: v });
            }

            // Driving Electro-House Drums + Mokugyo + Temple Bells!
            if (sec === 'intro' || sec === 'break') {
                add(b0, 'bell', { midi: ch.root + 12, vol: 0.17, dur: 1.8 });
                add(b0 + 1, 'mokugyo', { high: false, vol: 0.20 });
                add(b0 + 2.5, 'mokugyo', { high: true, vol: 0.20 });
                add(b0 + 3, 'mokugyo', { high: true, vol: 0.22 });
            } else if (sec === 'build' || sec === 'build2') {
                const isLastBuild = (bar === 15 || bar === 31);
                const step = isLastBuild ? 0.25 : 0.5;
                for (let r = 0; r < 4 / step; r++) {
                    add(b0 + r * step, 'snare', { vol: 0.12 + (r / (4 / step)) * 0.18 });
                    if (r % 2 === 0) add(b0 + r * step, 'mokugyo', { high: r % 4 === 2, vol: 0.18 });
                }
                add(b0, 'organ', { notes: ch.notes, dur: 3.6, vol: 0.12 });
            } else {
                for (let s = 0; s < 4; s++) {
                    add(b0 + s, 'kick', { vol: 0.50 });
                    add(b0 + s + 0.5, 'hat', { open: true, vol: 0.085 });
                }
                add(b0 + 1, 'snare', { vol: 0.28 });
                add(b0 + 3, 'snare', { vol: 0.29 });
                add(b0 + 0.5, 'mokugyo', { high: true, vol: 0.17 });
                add(b0 + 2.5, 'mokugyo', { high: false, vol: 0.19 });
                if (sec === 'chorus' || sec === 'climax') {
                    add(b0, 'organ', { notes: ch.notes, dur: 1.9, vol: 0.12 });
                    if (bar % 4 === 0) add(b0, 'bell', { midi: 48, vol: 0.15, dur: 1.6 });
                }
            }
        }

        const place = (startBar, phrase, timbre, vol) => {
            let prev = null;
            phrase.forEach(([off, m, dur]) => {
                add(startBar * 4 + off, 'lead', { midi: m, dur, vol, timbre, prevMidi: prev, melodyNote: true });
                prev = m;
            });
        };
        place(4,  melChorus, 'theremin', 0.13);
        place(8,  melChorus, 'brass',    0.14);
        place(16, melChorus, 'brass',    0.16);
        place(20, melChorus, 'metal',    0.15);
        melChorus.forEach(([off, m, dur]) => {
            if (off < 16) add(24 * 4 + off, 'celesta', { midi: m, dur: dur + 0.18, vol: 0.15, melodyNote: true });
        });
        place(32, melChorus, 'metal',    0.16);
        place(36, melChorus, 'brass',    0.16);
        place(40, melChorus, 'metal',    0.17);

        return {
            id: 'trick_or_joubutsu',
            hitKit: 'electro',
            num: 3,
            title: 'TRICK OR JOU-BUTSU',
            sub: 'ゴシックハープシコード × サイバー除夜の鐘エレクトロ',
            bpm,
            totalBeats: bars * 4,
            bellWindow: [40 * 4, 43.5 * 4],
            color: '#ec4899',
            genre: 'ゴシックEDM',
            genreColor: '#ec4899',
            hasVocal: false,
            audioUrl: null,
            diffStars: { easy: 4, normal: 6, hard: 8, oni: 9 },
            baseBP: { easy: 230, normal: 380, hard: 560, oni: 760 },
            lyrics: [],
            events: ev.sort((a, b) => a.beat - b.beat)
        };
    }

    function buildTrack4() {
        // 4. HALLOWEEN FUDOMYOO (🎹 INST) — BPM 168 — E Harmonic Minor Boss Metal!
        const bpm = 168, bars = 48;
        const ev = [];
        const add = (beat, type, data) => ev.push(Object.assign({ beat, type }, data || {}));
        const prog = [
            { root: 40, notes: [64, 67, 71, 76] }, { root: 36, notes: [60, 64, 67, 72] },
            { root: 45, notes: [64, 69, 72, 76] }, { root: 47, notes: [63, 66, 71, 75] }
        ];
        const melBoss = [
            [0,76,0.5],[0.5,79,0.5],[1,83,0.5],[1.5,84,0.5],[2,83,0.5],[2.5,79,0.5],[3,78,0.5],[3.5,79,0.5],
            [4,72,0.5],[4.5,76,0.5],[5,79,0.5],[5.5,84,0.5],[6,83,0.5],[6.5,81,0.5],[7,79,1.0],
            [8,81,0.5],[8.5,84,0.5],[9,88,0.5],[9.5,86,0.5],[10,84,0.5],[10.5,83,0.5],[11,81,0.5],[11.5,79,0.5],
            [12,78,0.5],[12.5,75,0.5],[13,78,0.5],[13.5,83,0.5],[14,87,0.5],[14.5,83,0.5],[15,88,1.0]
        ];
        const melVerse = [
            [0,76,0.5],[0.5,75,0.5],[1,76,0.5],[1.5,79,0.5],[2,78,1.0],[3,76,0.5],[3.5,75,0.5],
            [4,72,0.5],[4.5,76,0.5],[5,79,0.5],[5.5,83,0.5],[6,84,1.0],[7,83,1.0],
            [8,81,0.5],[8.5,79,0.5],[9,78,0.5],[9.5,76,0.5],[10,79,0.5],[10.5,81,0.5],[11,83,1.0],
            [12,87,1.0],[13,83,0.5],[13.5,81,0.5],[14,79,0.5],[14.5,78,0.5],[15,76,1.0]
        ];
        for (let bar = 0; bar < bars; bar++) {
            const b0 = bar * 4;
            const sec = bar < 4 ? 'intro' : (bar < 12 ? 'verse' : (bar < 16 ? 'build' : (bar < 28 ? 'chorus' : (bar < 32 ? 'break' : 'climax'))));
            const ch = prog[bar % 4];
            if (sec !== 'intro' && sec !== 'break') {
                for (let s = 0; s < 4; s++) {
                    add(b0 + s, 'bass', { midi: ch.root, dur: 0.24, vol: 0.25, style: 'metal' });
                    add(b0 + s + 0.5, 'bass', { midi: ch.root + (s % 2 === 0 ? 0 : 7), dur: 0.24, vol: 0.21, style: 'metal' });
                }
            }
            if (sec === 'intro') {
                add(b0, 'organ', { notes: ch.notes, dur: 3.7, vol: 0.16 });
                add(b0, 'bell', { midi: ch.root + 12, vol: 0.18, dur: 2.0 });
                for (let a = 0; a < 8; a++) add(b0 + a * 0.5, 'harpsi', { midi: ch.notes[a % 4] + (a >= 4 ? 12 : 0), dur: 0.20, vol: 0.10 });
            } else if (sec === 'break') {
                add(b0, 'organ', { notes: ch.notes.map((n) => n - 12), dur: 3.6, vol: 0.13 });
                add(b0, 'bell', { midi: ch.root + 12, vol: 0.16, dur: 1.7 });
                add(b0 + 1, 'mokugyo', { high: false, vol: 0.22 }); add(b0 + 2, 'mokugyo', { high: true, vol: 0.22 }); add(b0 + 3, 'mokugyo', { high: true, vol: 0.24 });
                if (bar === 31) for (let r = 0; r < 16; r++) add(b0 + r * 0.25, 'snare', { vol: 0.10 + r * 0.014 });
            } else {
                for (let s = 0; s < 4; s++) {
                    add(b0 + s, 'kick', { vol: 0.50 });
                    if (sec === 'chorus' || sec === 'climax') add(b0 + s + 0.5, 'kick', { vol: 0.34 });
                    add(b0 + s + 0.5, 'hat', { open: s === 3, vol: 0.08 });
                }
                add(b0 + 1, 'snare', { vol: 0.29 }); add(b0 + 3, 'snare', { vol: 0.30 });
                for (let m = 0; m < 4; m++) add(b0 + m + 0.5, 'mokugyo', { high: m % 2 === 1, vol: 0.17 });
                for (let a = 0; a < 8; a++) add(b0 + a * 0.5, 'harpsi', { midi: ch.notes[a % 4], dur: 0.18, vol: 0.085 });
                if (sec === 'chorus' || sec === 'climax') {
                    add(b0, 'organ', { notes: ch.notes, dur: 1.85, vol: 0.12 });
                    if (bar % 4 === 0) add(b0, 'bell', { midi: 52, vol: 0.16, dur: 1.7 });
                }
            }
        }
        const place = (sb, ph, tm, v) => { let prev = null; ph.forEach(([o, m, d]) => { add(sb * 4 + o, 'lead', { midi: m, dur: d, vol: v, timbre: tm, prevMidi: prev, melodyNote: true }); prev = m; }); };
        place(4, melVerse, 'metal', 0.15); place(8, melVerse, 'theremin', 0.15); place(12, melBoss, 'metal', 0.15);
        place(16, melBoss, 'metal', 0.17); place(20, melBoss, 'brass', 0.16); place(24, melBoss, 'metal', 0.17);
        melVerse.forEach(([o, m, d]) => { if (o < 16) add(28 * 4 + o, 'celesta', { midi: m, dur: d + 0.18, vol: 0.15, melodyNote: true }); });
        place(32, melBoss, 'metal', 0.17); place(36, melBoss, 'brass', 0.17); place(40, melBoss, 'metal', 0.18); place(44, melBoss, 'metal', 0.18);

        return {
            id: 'halloween_fudomyoo',
            hitKit: 'rock',
            num: 4,
            title: 'HALLOWEEN FUDOMYOO',
            sub: 'シンフォニックハロウィンメタル × 不動明王オーバードライブ',
            genre: '寺院メタル',
            genreColor: '#ef4444',
            hasVocal: false,
            audioUrl: null,
            bpm,
            totalBeats: bars * 4,
            bellWindow: [44 * 4, 47.5 * 4],
            color: '#ef4444',
            diffStars: { easy: 5, normal: 7, hard: 9, oni: 10 },
            baseBP: { easy: 280, normal: 460, hard: 680, oni: 950 },
            lyrics: [],
            events: ev.sort((a, b) => a.beat - b.beat)
        };
    }


    const BUILTIN_TRACKS = [buildTrack1(), buildTrack2(), buildTrack3(), buildTrack4()];
    const TRACKS = BUILTIN_TRACKS.slice();
    if (Array.isArray(window.MB_EXTERNAL_TRACKS)) {
        window.MB_EXTERNAL_TRACKS.forEach((et) => TRACKS.push(et));
    }

    // =========================================================================
    // Real Vocal MP3 / WAV AudioBuffer Loader & Musical Onset/BPM Analyzer!
    // =========================================================================
    function analyzeAudioBuffer(buffer, fallbackBpm) {
        const sr = buffer.sampleRate;
        const ch0 = buffer.getChannelData(0);
        const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
        const hopSec = 0.015; // 15ms resolution (~66.7 frames/sec)
        const hop = Math.max(128, Math.floor(sr * hopSec));
        const numFrames = Math.floor(ch0.length / hop);

        const energy = new Float32Array(numFrames);
        const brightness = new Float32Array(numFrames);
        const flux = new Float32Array(numFrames);

        let prevE = 0;
        let maxFlux = 0.0001;
        for (let f = 0; f < numFrames; f++) {
            const start = f * hop;
            let sumSq = 0;
            let diffSq = 0;
            let prevS = 0;
            for (let i = 0; i < hop; i++) {
                const idx = start + i;
                const s = ch1 ? (ch0[idx] + ch1[idx]) * 0.5 : ch0[idx];
                sumSq += s * s;
                const ds = s - prevS;
                diffSq += ds * ds;
                prevS = s;
            }
            const rms = Math.sqrt(sumSq / hop);
            energy[f] = rms;
            // High-frequency proxy (zero-crossing/derivative energy ratio) -> maps low bass vs vocal/snare!
            brightness[f] = rms > 0.002 ? Math.min(1, Math.sqrt(diffSq / hop) / (rms * 1.45)) : 0.5;
            const dE = Math.max(0, rms - prevE);
            flux[f] = dE;
            if (dE > maxFlux) maxFlux = dE;
            prevE = rms;
        }

        // Normalize flux & pick local onset peaks using adaptive moving average threshold!
        const winR = 16; // ±240ms local window
        const onsets = [];
        for (let f = 2; f < numFrames - 2; f++) {
            const v = flux[f];
            if (v <= 0 || v < flux[f - 1] || v < flux[f + 1]) continue;
            let localSum = 0, cnt = 0;
            const a = Math.max(0, f - winR), b = Math.min(numFrames - 1, f + winR);
            for (let k = a; k <= b; k++) { localSum += flux[k]; cnt++; }
            const localAvg = localSum / Math.max(1, cnt);
            if (v > localAvg * 1.55 && energy[f] > 0.025) {
                // Measure how long energy stays sustained after this onset (for hold note candidates!)
                let sustainFrames = 0;
                const refE = energy[f] * 0.62;
                while (f + sustainFrames + 1 < numFrames && sustainFrames < 70 && energy[f + sustainFrames + 1] >= refE) {
                    sustainFrames++;
                }
                onsets.push({
                    time: f * hopSec,
                    strength: Math.min(1, v / (maxFlux * 0.55)),
                    bright: brightness[f],
                    sustainSec: sustainFrames * hopSec
                });
            }
        }

        // Estimate dominant BPM (96..176) via inter-onset-interval histogram!
        let estBpm = fallbackBpm || 130;
        if (onsets.length >= 16) {
            const bins = new Float32Array(181);
            for (let i = 0; i < Math.min(onsets.length, 240); i++) {
                for (let j = i + 1; j < Math.min(onsets.length, i + 10); j++) {
                    const dt = onsets[j].time - onsets[i].time;
                    if (dt < 0.25 || dt > 1.35) continue;
                    let bpm = 60 / dt;
                    while (bpm < 96) bpm *= 2;
                    while (bpm > 176) bpm /= 2;
                    const bi = Math.round(bpm);
                    if (bi >= 96 && bi <= 176) {
                        bins[bi] += (onsets[i].strength + onsets[j].strength);
                    }
                }
            }
            let bestB = estBpm, bestVal = -1;
            for (let b = 96; b <= 176; b++) {
                const score = bins[b] + bins[b - 1] * 0.5 + bins[b + 1] * 0.5;
                if (score > bestVal) { bestVal = score; bestB = b; }
            }
            if (bestVal > 1.5) estBpm = bestB;
        }

        return {
            durationSec: buffer.duration,
            bpm: estBpm,
            onsets
        };
    }


    // =========================================================================
    // IndexedDB Persistence for User-Loaded Vocal Audio (MP3 / WAV / M4A)
    // =========================================================================
    const IDB_NAME = 'bab_mokugyo_vocal_db_v1';
    const IDB_STORE = 'tracks';
    const rawBlobCache = new Map();

    function openAudioDB() {
        return new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') { resolve(null); return; }
            try {
                const req = indexedDB.open(IDB_NAME, 1);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(IDB_STORE)) {
                        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
            } catch (_) {
                resolve(null);
            }
        });
    }

    async function saveRecordToDB(rec) {
        const db = await openAudioDB();
        if (!db) return;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(IDB_STORE, 'readwrite');
                tx.objectStore(IDB_STORE).put(rec);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch (_) {
                resolve(false);
            }
        });
    }

    async function deleteRecordFromDB(id) {
        const db = await openAudioDB();
        if (!db) return;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(IDB_STORE, 'readwrite');
                tx.objectStore(IDB_STORE).delete(id);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch (_) {
                resolve(false);
            }
        });
    }

    async function getAllRecordsFromDB() {
        const db = await openAudioDB();
        if (!db) return [];
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(IDB_STORE, 'readonly');
                const req = tx.objectStore(IDB_STORE).getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => resolve([]);
            } catch (_) {
                resolve([]);
            }
        });
    }

    async function restoreSavedLocalTracks() {
        const recs = await getAllRecordsFromDB();
        let restored = 0;
        for (let i = 0; i < recs.length; i++) {
            const r = recs[i];
            if (!r || !r.id || !r.arrayBuffer) continue;
            rawBlobCache.set(r.id, r.arrayBuffer);
            const existing = TRACKS.find((t) => t.id === r.id);
            if (existing) {
                existing.bpm = r.bpm || existing.bpm || 132;
                existing.durationSec = r.durationSec || existing.durationSec || 90;
                existing.loadedLocalName = r.fileName || 'saved_audio';
                existing.hasStoredBlob = true;
                restored++;
            } else {
                TRACKS.push({
                    id: r.id,
                    num: TRACKS.length + 1,
                    title: r.title || 'MY VOCAL TRACK',
                    sub: `🎤 保存済みボーカル曲 (${r.fileName || '音声ファイル'})`,
                    genre: 'マイVOCAL',
                    genreColor: '#ec4899',
                    hasVocal: true,
                    isExternal: true,
                    isLocalCustom: true,
                    hasStoredBlob: true,
                    loadedLocalName: r.fileName || '',
                    audioUrl: null,
                    bpm: r.bpm || 132,
                    durationSec: r.durationSec || 90,
                    color: '#f43f5e',
                    diffStars: { easy: 3, normal: 5, hard: 7, oni: 9 },
                    baseBP: { easy: 200, normal: 340, hard: 520, oni: 760 },
                    lyrics: []
                });
                restored++;
            }
        }
        return restored;
    }

    async function removeLocalTrack(trackId) {
        await deleteRecordFromDB(trackId);
        rawBlobCache.delete(trackId);
        bufferCache.delete(trackId);
        analysisCache.delete(trackId);
        const idx = TRACKS.findIndex((t) => t.id === trackId);
        if (idx >= 0) {
            if (TRACKS[idx].isLocalCustom) {
                TRACKS.splice(idx, 1);
            } else {
                TRACKS[idx].hasStoredBlob = false;
                TRACKS[idx].loadedLocalName = null;
            }
        }
    }

    function cacheDecodedBuffer(trackId, decoded) {
        bufferCache.set(trackId, decoded);
        const idx = bufferLruOrder.indexOf(trackId);
        if (idx >= 0) bufferLruOrder.splice(idx, 1);
        bufferLruOrder.push(trackId);
        while (bufferLruOrder.length > MAX_DECODED_BUFFERS) {
            const evictId = bufferLruOrder.shift();
            if (evictId === trackId || (seqTrack && evictId === seqTrack.id)) {
                bufferLruOrder.push(evictId);
                break;
            }
            bufferCache.delete(evictId);
        }
    }

    // Unified Web Audio BGM loader for prebaked MP3s (runs on http/https -> 0-drift same-clock playback!)
    async function preloadBufferOnly(track) {
        if (!track || !track.isExternal || !track.audioUrl) return false;
        if (bufferCache.has(track.id)) return true;
        try {
            if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') return false;
        } catch (_) {}
        if (pendingBufferLoads.has(track.id)) return pendingBufferLoads.get(track.id);

        const job = (async () => {
            try {
                const c = init();
                if (!c) return false;
                const res = await fetch(track.audioUrl);
                if (!res.ok) return false;
                const arr = await res.arrayBuffer();
                const decoded = await c.decodeAudioData(arr);
                cacheDecodedBuffer(track.id, decoded);
                return true;
            } catch (_) {
                return false;
            } finally {
                pendingBufferLoads.delete(track.id);
            }
        })();
        pendingBufferLoads.set(track.id, job);
        return job;
    }

    async function ensureExternalLoaded(track) {
        if (!track || !track.isExternal) return null;
        if (bufferCache.has(track.id) && analysisCache.has(track.id)) {
            return { buffer: bufferCache.get(track.id), analysis: analysisCache.get(track.id) };
        }
        const c = init();
        if (!c) throw new Error('AudioContext not supported');

        let arr = null;
        if (rawBlobCache.has(track.id)) {
            arr = rawBlobCache.get(track.id).slice(0);
        } else {
            if (!track.audioUrl) throw new Error('音声ファイルが設定されていません');
            const res = await fetch(track.audioUrl);
            if (!res.ok) throw new Error(`音声ファイルが見つかりません (${track.audioUrl})`);
            arr = await res.arrayBuffer();
        }
        const decoded = await c.decodeAudioData(arr);
        const analysis = analyzeAudioBuffer(decoded, track.bpm || 130);
        track.bpm = analysis.bpm;
        track.durationSec = analysis.durationSec;
        bufferCache.set(track.id, decoded);
        analysisCache.set(track.id, analysis);
        return { buffer: decoded, analysis };
    }

    async function registerLocalAudioFile(file, existingTrackId) {
        const c = init();
        if (!c) throw new Error('AudioContext not supported');
        const rawArr = await file.arrayBuffer();
        const decoded = await c.decodeAudioData(rawArr.slice(0));
        const hintTarget = existingTrackId ? TRACKS.find((t) => t.id === existingTrackId) : null;
        const analysis = analyzeAudioBuffer(decoded, (hintTarget && hintTarget.bpm) || 130);

        const cleanName = (file.name || 'MY VOCAL TRACK').replace(/\.[^.]+$/, '');

        // If binding directly to an existing external track slot (e.g., vocal_halloween_01), attach & persist!
        if (existingTrackId) {
            const target = TRACKS.find((t) => t.id === existingTrackId);
            if (target) {
                target.bpm = analysis.bpm;
                target.durationSec = analysis.durationSec;
                target.loadedLocalName = file.name;
                target.hasStoredBlob = true;
                rawBlobCache.set(target.id, rawArr);
                bufferCache.set(target.id, decoded);
                analysisCache.set(target.id, analysis);
                await saveRecordToDB({
                    id: target.id,
                    title: target.title,
                    fileName: file.name,
                    bpm: analysis.bpm,
                    durationSec: analysis.durationSec,
                    arrayBuffer: rawArr
                });
                return target;
            }
        }

        const newId = `local_vocal_${Date.now()}`;
        const newTitle = cleanName.toUpperCase().slice(0, 28);
        const newTrack = {
            id: newId,
            num: TRACKS.length + 1,
            title: newTitle,
            sub: `🎤 保存済みボーカル曲 (${file.name})`,
            genre: 'マイVOCAL',
            genreColor: '#ec4899',
            hasVocal: true,
            isExternal: true,
            isLocalCustom: true,
            hasStoredBlob: true,
            loadedLocalName: file.name,
            audioUrl: null,
            bpm: analysis.bpm,
            durationSec: analysis.durationSec,
            color: '#f43f5e',
            diffStars: { easy: 3, normal: 5, hard: 7, oni: 9 },
            baseBP: { easy: 200, normal: 340, hard: 520, oni: 760 },
            lyrics: []
        };
        rawBlobCache.set(newId, rawArr);
        bufferCache.set(newId, decoded);
        analysisCache.set(newId, analysis);
        TRACKS.push(newTrack);
        await saveRecordToDB({
            id: newId,
            title: newTitle,
            fileName: file.name,
            bpm: analysis.bpm,
            durationSec: analysis.durationSec,
            arrayBuffer: rawArr
        });
        return newTrack;
    }

    function getExternalAnalysis(trackId) {
        return analysisCache.get(trackId) || null;
    }

    function hasLoadedBuffer(trackId) {
        return bufferCache.has(trackId) || rawBlobCache.has(trackId);
    }

    function isBufferDecoded(trackId) {
        return bufferCache.has(trackId);
    }

    function hasPrebakedData(track) {
        return !!(track && !track.isLocalCustom && track.audioUrl &&
            window.MB_PREBAKED_ONSETS && window.MB_PREBAKED_ONSETS[track.id]);
    }

    function getPrebakedData(trackId) {
        return (window.MB_PREBAKED_ONSETS && window.MB_PREBAKED_ONSETS[trackId]) || null;
    }

    function isTrackReadyForPlay(track) {
        if (!track) return false;
        if (!track.isExternal) return true;
        return hasPrebakedData(track) || isBufferDecoded(track.id);
    }

    function getActiveLyric(track, currentBeat, currentSec) {
        if (!track || !track.lyrics || !track.lyrics.length) return null;
        const list = track.lyrics;
        for (let i = 0; i < list.length; i++) {
            const ln = list[i];
            if (typeof ln.startSec === 'number') {
                const s = currentSec || 0;
                if (s >= ln.startSec - 0.25 && s <= ln.endSec) return { current: ln, next: list[i + 1] || null };
                if (s < ln.startSec - 0.25) return { current: null, next: ln };
            } else {
                if (currentBeat >= ln.startBeat - 0.5 && currentBeat <= ln.endBeat) return { current: ln, next: list[i + 1] || null };
                if (currentBeat < ln.startBeat - 0.5) return { current: null, next: ln };
            }
        }
        return null;
    }

    // =========================================================================
    // Sample-Accurate Sequencer (Built-in Synth Tracks + 0-Drift AudioBuffer Tracks!)
    // =========================================================================
    let seqActive = false;
    let seqTrack = null;
    let seqSpeed = 1.0;
    let seqStartTime = 0;
    let seqCursor = 0;
    let seqLoop = false;
    let seqTimerId = null;
    let seqStartBeatOffset = 0;
    let seqStartSecOffset = 0;

    function fireEvent(e, t) {
        if (!ctx) return;
        const beatSec = 60 / (seqTrack.bpm * seqSpeed);
        switch (e.type) {
            case 'kick':    playKick(t, e.vol); break;
            case 'snare':   playSnare(t, e.vol); break;
            case 'hat':     playHat(t, e.open, e.vol); break;
            case 'mokugyo': playMokugyo(t, e.high, e.vol, false); break;
            case 'bell':    playTempleBell(t, e.midi, e.vol, e.dur); break;
            case 'bass':    playBass(t, e.midi, (e.dur || 0.35) * beatSec, e.vol, e.style); break;
            case 'harpsi':  playHarpsi(t, e.midi, (e.dur || 0.22) * beatSec, e.vol); break;
            case 'organ':   playOrganChord(t, e.notes, (e.dur || 1.6) * beatSec, e.vol); break;
            case 'celesta': playCelesta(t, e.midi, (e.dur || 0.45) * beatSec, e.vol); break;
            case 'lead':    playLead(t, e.midi, (e.dur || 0.45) * beatSec, e.vol, e.timbre, e.prevMidi); break;
            case 'scratch': playScratch(t, e.vol); break;
        }
    }

    function pumpSequencer() {
        if (!seqActive || !ctx || !seqTrack || seqTrack.isExternal) return;
        const lookahead = 0.14;
        const now = ctx.currentTime;
        const beatSec = 60 / (seqTrack.bpm * seqSpeed);
        const events = seqTrack.events || [];

        while (seqCursor < events.length) {
            const e = events[seqCursor];
            const evTime = seqStartTime + (e.beat - seqStartBeatOffset) * beatSec;
            if (evTime > now + lookahead) break;
            if (evTime >= now - 0.04) {
                fireEvent(e, Math.max(now + 0.002, evTime));
            }
            seqCursor++;
        }

        const endTime = seqStartTime + (seqTrack.totalBeats - seqStartBeatOffset) * beatSec;
        if (seqLoop && now >= endTime - 0.15) {
            seqStartTime = endTime;
            seqStartBeatOffset = 0;
            seqCursor = 0;
        }
    }

    function startTrack(track, opts) {
        const c = init();
        if (!c) return 0;
        stopTrack();
        const o = opts || {};
        seqTrack = track;
        seqSpeed = o.speed || 1.0;
        seqLoop = !!o.loop;
        seqStartBeatOffset = o.startBeat || 0;
        seqStartSecOffset = o.startSec || 0;
        const leadInSec = o.leadInSec !== undefined ? o.leadInSec : 1.6;
        seqStartTime = c.currentTime + leadInSec;
        startKeepAlive();

        if (track.isExternal) {
            // 1. Pre-baked bundled vocal MP3s (tracks/vocal_01.mp3 .. vocal_06.mp3):
            //    Play synchronously via HTMLAudioElement! Works on BOTH HTTP/HTTPS & PC file://
            //    AND unlocks immediately inside user tap gesture on iOS Safari!
            if (hasPrebakedData(track) && !bufferCache.has(track.id)) {
                if (!window._mbSharedAudioEl) {
                    window._mbSharedAudioEl = new Audio();
                    window._mbSharedAudioEl.preload = 'auto';
                }
                const el = window._mbSharedAudioEl;
                try { el.pause(); } catch (_) {}
                el.src = track.audioUrl;
                el.preload = 'auto';
                el.loop = seqLoop;
                try {
                    if ('preservesPitch' in el) el.preservesPitch = true;
                    else if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
                } catch (_) {}
                el.playbackRate = seqSpeed;
                el.volume = muted ? 0 : bgmVol;
                audioFailedMsg = null;

                const targetOff = Math.max(0, seqStartSecOffset || 0);
                let seekApplied = (targetOff === 0);
                const applySeek = () => {
                    if (seekApplied) return;
                    try {
                        if (el.readyState >= 1) {
                            const maxT = Math.max(0, (el.duration || 180) - 1);
                            el.currentTime = Math.min(targetOff, maxT);
                            seekApplied = true;
                        }
                    } catch (_) {}
                };
                el.onloadedmetadata = () => {
                    applySeek();
                    audioClockAnchorSec = el.currentTime || targetOff;
                    audioClockAnchorPerf = performance.now();
                };
                el.onerror = () => {
                    audioFailedMsg = `音声ファイル (${track.audioUrl}) を読み込めませんでした。`;
                };
                applySeek();

                audioClockAnchorSec = targetOff;
                audioClockAnchorPerf = performance.now();
                audioClockReady = false;
                lastRawAudioT = -1;
                lastReportedSongT = targetOff;
                activeAudioEl = el;
                seqActive = true;
                seqStartTime = c.currentTime; // Lead-in = 0s for immediate tap gesture start!

                try {
                    const pr = el.play();
                    if (pr && typeof pr.catch === 'function') {
                        pr.catch(() => {
                            // Ignore abort if track was switched quickly
                        });
                    }
                } catch (_) {}
                return seqStartTime;
            }

            // 2. Unified Web Audio API Playback (0-drift same hardware clock as Hit SFX!)
            const buf = bufferCache.get(track.id);
            if (!buf) return 0;
            const src = c.createBufferSource();
            src.buffer = buf;
            src.playbackRate.value = seqSpeed;
            src.loop = seqLoop;
            src.connect(bgmGain);
            activeBufEnded = false;
            src.onended = () => {
                if (activeBufSource === src && !seqLoop) activeBufEnded = true;
            };
            const offSec = Math.max(0, Math.min(buf.duration - 0.5, seqStartSecOffset));
            src.start(seqStartTime, offSec);
            activeBufSource = src;
            seqActive = true;
            return seqStartTime;
        }

        seqCursor = 0;
        while (seqCursor < track.events.length && track.events[seqCursor].beat < seqStartBeatOffset) {
            seqCursor++;
        }
        seqActive = true;
        seqTimerId = setInterval(pumpSequencer, 25);
        pumpSequencer();
        return seqStartTime;
    }

    function stopTrack() {
        seqActive = false;
        stopBeatLockStem();
        if (seqTimerId) { clearInterval(seqTimerId); seqTimerId = null; }
        if (activeBufSource) {
            try { activeBufSource.onended = null; activeBufSource.stop(); activeBufSource.disconnect(); } catch (_) {}
            activeBufSource = null;
        }
        activeBufEnded = false;
        if (activeAudioEl) {
            try { activeAudioEl.pause(); } catch (_) {}
            activeAudioEl = null;
        }
        stopKeepAlive();
        audioClockReady = false;
        audioFailedMsg = null;
        lastRawAudioT = -1;
        lastReportedSongT = 0;
    }

    function getSongTimeSec() {
        if (!seqActive) return 0;
        if (activeAudioEl) {
            const rawT = activeAudioEl.currentTime;
            const nowP = performance.now();
            // Wait calmly while initial MP3 buffering finishes so notes never silently pass before sound starts!
            if ((activeAudioEl.paused && rawT <= 0.01) || (activeAudioEl.readyState < 2 && rawT <= (seqStartSecOffset || 0) + 0.01)) {
                audioClockAnchorPerf = nowP;
                audioClockAnchorSec = seqStartSecOffset || 0;
                lastReportedSongT = audioClockAnchorSec;
                return audioClockAnchorSec;
            }
            // Monotonic PLL: ONLY adjust clock when browser actually updates rawT (prevents 60fps backwards micro-jitter!)
            if (!audioClockReady) {
                audioClockAnchorSec = rawT;
                audioClockAnchorPerf = nowP;
                lastRawAudioT = rawT;
                lastReportedSongT = rawT;
                audioClockReady = true;
            } else if (rawT !== lastRawAudioT) {
                const pred = audioClockAnchorSec + ((nowP - audioClockAnchorPerf) / 1000) * seqSpeed;
                lastRawAudioT = rawT;
                const err = rawT - pred;
                if (Math.abs(err) > 0.095) {
                    // Genuine seek / loop wrap / tab resume -> snap immediately
                    audioClockAnchorSec = rawT;
                    audioClockAnchorPerf = nowP;
                    lastReportedSongT = rawT;
                } else {
                    // Smooth low-pass phase steer (zero visual shake!)
                    audioClockAnchorSec = pred + err * 0.16;
                    audioClockAnchorPerf = nowP;
                }
            }
            let out = audioClockAnchorSec + ((nowP - audioClockAnchorPerf) / 1000) * seqSpeed;
            // Enforce strict forward monotonicity during playback (eliminates all note ghosting/double-vision!)
            if (out < lastReportedSongT && (lastReportedSongT - out) < 0.25) {
                out = lastReportedSongT;
            }
            lastReportedSongT = Math.max(0, out);
            return lastReportedSongT;
        }
        if (!ctx) return 0;
        // Subtract hardware output buffer latency so songT represents the EXACT audio exiting the speakers!
        const elapsed = (ctx.currentTime - getSpeakerOutputLatency()) - seqStartTime;
        if (seqTrack && seqTrack.isExternal) {
            return elapsed < 0 ? elapsed : (elapsed * seqSpeed + seqStartSecOffset);
        }
        return elapsed;
    }

    function getTrackDurationSec(track, speed) {
        if (track.isExternal) {
            const pre = getPrebakedData(track.id);
            const dur = track.durationSec || (pre && pre.durationSec) || (analysisCache.has(track.id) ? analysisCache.get(track.id).durationSec : 180);
            return dur / (speed || 1.0);
        }
        return track.totalBeats * (60 / (track.bpm * (speed || 1.0)));
    }

    window.MB_MUSIC = {
        TRACKS,
        init,
        ensureExternalLoaded,
        registerLocalAudioFile,
        restoreSavedLocalTracks,
        removeLocalTrack,
        getExternalAnalysis,
        hasLoadedBuffer,
        isBufferDecoded,
        hasPrebakedData,
        getPrebakedData,
        isTrackReadyForPlay,
        getAudioError() { return audioFailedMsg; },
        isAudioEnded() { return !!(activeBufEnded || (activeAudioEl && activeAudioEl.ended)); },
        isUsingWebAudioBgm() { return !!activeBufSource; },
        getCtxTime() { const c = init(); return c ? c.currentTime : 0; },
        getSpeakerCtxTime() { const c = init(); return c ? (c.currentTime - getSpeakerOutputLatency()) : 0; },
        getSpeakerOutputLatency,
        preloadBufferOnly,
        playMetronomeClick,
        HIT_SYNC_MODES,
        setHitSyncMode(m) { hitSyncMode = (m === 'live') ? 'live' : 'just'; },
        getHitSyncMode() { return hitSyncMode; },
        startBeatLockStem,
        stopBeatLockStem,
        setStemGate,
        isStemGateOpen() { return stemGateOpen; },
        startTrack,
        stopTrack,
        startKeepAlive,
        stopKeepAlive,
        getSongTimeSec,
        getTrackDurationSec,
        getActiveLyric,
        isPlaying() { return seqActive; },
        getActiveTrackId() { return seqActive && seqTrack ? seqTrack.id : null; },
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.92, ctx.currentTime, 0.02);
            if (activeAudioEl) activeAudioEl.volume = muted ? 0 : bgmVol;
            return muted;
        },
        HIT_KITS,
        setHitKit(kitId) { hitKitPref = kitId || 'auto'; },
        getHitKit() { return hitKitPref; },
        setHitSfxVol(v) {
            sfxVol = Math.max(0, Math.min(1, Number(v)));
            if (sfxGain && ctx) sfxGain.gain.setTargetAtTime(sfxVol * 1.28, ctx.currentTime, 0.012);
        },
        getHitSfxVol() { return sfxVol; },
        resolveHitKit,
        getKitShortLabel,
        testHitSfx,
        playHitSfx,
        playBellHitSfx,
        playUiClick,
        playFanfare
    };
})();
