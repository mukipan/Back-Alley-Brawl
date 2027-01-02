'use strict';
(function () {
    let ctx = null;
    let muted = false;
    let bgmOn = false;
    let bgmTimer = null;
    let bgmStep = 0;

    function ensureCtx() {
        if (muted) return null;
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try { ctx = new AC(); } catch (_) { return null; }
        }
        if (ctx.state === 'suspended') { try { ctx.resume(); } catch (_) {} }
        return ctx;
    }

    function tone(freq, dur, type, vol, slideTo, delay) {
        const ac = ensureCtx();
        if (!ac) return;
        const t0 = ac.currentTime + (delay || 0);
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, t0);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(22, slideTo), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(ac.destination);
        o.start(t0); o.stop(t0 + dur + 0.02);
    }

    function noise(dur, vol, freq, q, delay) {
        const ac = ensureCtx();
        if (!ac) return;
        const t0 = ac.currentTime + (delay || 0);
        const len = Math.max(1, Math.floor(ac.sampleRate * dur));
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const f = ac.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.setValueAtTime(freq || 700, t0); f.Q.value = q || 1.2;
        const g = ac.createGain();
        g.gain.setValueAtTime(vol || 0.14, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(f); f.connect(g); g.connect(ac.destination);
        src.start(t0); src.stop(t0 + dur + 0.02);
    }

    // Energetic Boxing Brass & Driving Rock Bassline
    const MEL = [329.63, 0, 392, 440, 0, 493.88, 440, 392, 329.63, 0, 293.66, 329.63, 392, 440, 493.88, 0];
    const BAS = [110, 110, 130.81, 110, 146.83, 146.83, 164.81, 146.83, 130.81, 130.81, 146.83, 130.81, 98, 98, 123.47, 130.81];

    function setBgm(on) {
        bgmOn = !!on;
        if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
        if (!bgmOn || muted) return;
        bgmTimer = setInterval(() => {
            if (muted || !bgmOn) return;
            const m = MEL[bgmStep % MEL.length];
            const b = BAS[bgmStep % BAS.length];
            if (m > 0) tone(m, 0.10, 'sawtooth', 0.018);
            if (b > 0) tone(b, 0.12, 'triangle', 0.036);
            if (bgmStep % 4 === 0) tone(62, 0.08, 'sine', 0.065, 30);
            if (bgmStep % 4 === 2) noise(0.045, 0.04, 2600, 1.0);
            bgmStep++;
        }, 134);
    }

    window.BPB_AUDIO = {
        unlock: ensureCtx,
        isMuted() { return muted; },
        setMuted(m) {
            muted = !!m;
            if (muted && bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
            else if (!muted && bgmOn) setBgm(true);
        },
        setBgm,
        playClick(p) { tone(p || 720, 0.05, 'triangle', 0.07, (p || 720) * 1.15); },
        playBell(count) {
            const n = count || 1;
            for (let i = 0; i < n; i++) {
                const d = i * 0.21;
                tone(1185, 0.58, 'sine', 0.16, 1175, d);
                tone(2370, 0.36, 'triangle', 0.08, 2350, d);
                tone(3555, 0.20, 'sine', 0.04, 3510, d);
            }
        },
        playWhoosh(weight, comboStage) {
            const w = weight || 1;
            const cs = comboStage || 1;
            const dur = Math.max(0.045, (0.06 + w * 0.03) * (cs >= 2 ? (1 - (cs - 1) * 0.12) : 1));
            noise(dur, 0.08 + w * 0.025 + (cs - 1) * 0.015, 1450 - w * 210 + (cs - 1) * 260, 1.6);
            tone(460 - w * 60 + (cs - 1) * 95, dur, 'sine', 0.048 + w * 0.01, 150 - w * 16 + (cs - 1) * 40);
        },
        playHit(weight, isCounter, comboStage) {
            const w = weight || 2;
            const cs = comboStage || 1;
            // Layer 1: Deep leather-on-body sub-bass chest thump (heavier with combo stage!)
            tone(185 - w * 20, 0.10 + w * 0.032 + (cs - 1) * 0.015, 'sine', Math.min(0.42, 0.22 + w * 0.04 + (cs - 1) * 0.03), 30);
            // Layer 2: Crisp leather-on-jaw crack (rises in urgency per combo hit!)
            noise(0.07 + w * 0.022, Math.min(0.36, 0.18 + w * 0.04 + (cs - 1) * 0.025), 920 - w * 110 + (cs - 1) * 220, 0.85);
            // Layer 3: Heavy snap for hooks/uppercuts or Combo Stage 3+
            if (w >= 3 || cs >= 3) {
                noise(0.055, 0.22, 2300 + (cs - 1) * 180, 1.05, 0.008);
                tone(102, 0.19, 'triangle', 0.20, 26, 0.01);
            }
            // Musical ascending combo chime ("Da! Da! Zudon! BAGOON!!")
            if (cs >= 2) {
                const pitchMap = [0, 0, 587.33, 783.99, 1174.66];
                const cf = pitchMap[Math.min(4, cs)];
                tone(cf, cs >= 4 ? 0.22 : 0.10, 'triangle', cs >= 4 ? 0.13 : 0.075, cf * (cs >= 4 ? 1.35 : 1.12), 0.01);
                if (cs >= 4) {
                    // 4-Hit Combination Finish shock boom + crowd eruption!
                    tone(88, 0.28, 'sine', 0.30, 22, 0.015);
                    tone(1567.98, 0.22, 'sine', 0.10, null, 0.045);
                    noise(0.42, 0.095, 920, 0.50, 0.05);
                }
            }
            if (isCounter) {
                tone(1046, 0.12, 'triangle', 0.11, 1568, 0.015);
                tone(1396, 0.16, 'sine', 0.09, null, 0.05);
                noise(0.32, 0.07, 820, 0.55, 0.06);
            }
        },
        playPlayerHit(heavy) {
            // Visceral heavy gut/jaw impact + brief ear-ringing concussion tone!
            tone(heavy ? 115 : 155, heavy ? 0.24 : 0.15, 'sine', heavy ? 0.34 : 0.25, 26);
            noise(heavy ? 0.18 : 0.11, heavy ? 0.28 : 0.20, 420, 0.8);
            if (heavy) {
                tone(2680, 0.38, 'sine', 0.045, 2420, 0.02); // subtle boxing ear-ringing!
            }
        },
        playGuardHit() {
            // Tight padded leather glove block thud!
            tone(135, 0.09, 'sine', 0.24, 52);
            noise(0.07, 0.18, 340, 1.4);
        },
        playGuardBreak() {
            noise(0.28, 0.28, 1750, 0.75);
            tone(580, 0.22, 'sawtooth', 0.16, 85);
            tone(290, 0.30, 'square', 0.13, 48, 0.04);
        },
        playDodge(perfect) {
            noise(0.11, 0.11, 1700, 1.7);
            if (perfect) {
                tone(660, 0.09, 'triangle', 0.11, 1220);
                tone(1046, 0.12, 'sine', 0.095, 1568, 0.04);
            }
        },
        playExhausted() { tone(175, 0.15, 'sawtooth', 0.065, 102); },
        playTelegraph(warn) {
            tone(warn ? 940 : 620, 0.08, 'square', 0.075, warn ? 1320 : 880);
        },
        playDempseyStart() {
            noise(0.55, 0.22, 480, 0.7);
            [220, 330, 440, 660, 880].forEach((f, i) => tone(f, 0.26, 'sawtooth', 0.08, f * 1.25, i * 0.05));
        },
        playKnockdown() {
            // Dramatic cinematic slow-mo KO impact boom!
            noise(0.44, 0.32, 220, 0.7);
            tone(135, 0.52, 'sine', 0.34, 22);
            tone(68, 0.65, 'triangle', 0.22, 20, 0.03);
            // Sweeping stadium crowd gasp -> eruption!
            noise(0.95, 0.13, 760, 0.42, 0.12);
            noise(0.85, 0.10, 1280, 0.48, 0.22);
        },
        playMatCrash() {
            // Heavy body slamming onto boxing ring canvas + springs rattle!
            tone(92, 0.26, 'sine', 0.36, 24);
            noise(0.24, 0.28, 280, 0.75);
            noise(0.16, 0.12, 1600, 1.2, 0.04);
        },
        playCrowdCheer(big) {
            // Rich multi-band stadium cheer + whistle/horn hype!
            const dur = big ? 1.8 : 1.05;
            noise(dur, big ? 0.16 : 0.11, 680, 0.38, 0.0);
            noise(dur * 0.9, big ? 0.12 : 0.08, 1250, 0.45, 0.08);
            noise(dur * 0.75, big ? 0.08 : 0.05, 2100, 0.60, 0.16);
            if (big) {
                tone(523.25, 0.18, 'triangle', 0.07, 659.25, 0.10);
                tone(783.99, 0.28, 'triangle', 0.08, 1046.5, 0.26);
            }
        },
        playSlowMoBoom() {
            // Deep dramatic slow-motion replay bass drop!
            tone(110, 0.75, 'sine', 0.30, 26);
            noise(0.55, 0.16, 360, 0.85);
            noise(1.10, 0.10, 920, 0.45, 0.18);
        },
        playCountTick(num) { tone(num >= 8 ? 880 : 587, 0.10, 'triangle', 0.12); },
        playVictory() {
            noise(0.65, 0.10, 950, 0.5, 0.05);
            [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5].forEach((f, i) =>
                tone(f, i === 6 ? 0.46 : 0.14, 'triangle', 0.13, null, i * 0.09));
        },
        playDefeat() {
            [392, 349.23, 311.13, 261.63, 196].forEach((f, i) =>
                tone(f, 0.22, 'sawtooth', 0.09, f * 0.9, i * 0.14));
        },
        playBossWarning() {
            // Ominous underground siren + thunderous sub-bass slam for Secret Boss intrusion!
            for (let i = 0; i < 3; i++) {
                const d = i * 0.30;
                tone(520, 0.22, 'sawtooth', 0.11, 260, d);
                tone(130, 0.26, 'sine', 0.22, 42, d);
            }
            noise(0.55, 0.18, 420, 0.7, 0.15);
        },
        playPerkSelect() {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
                tone(f, 0.14, 'triangle', 0.11, null, i * 0.06));
        },
        playBossSkill(skillId) {
            if (skillId === 'magma_aura') {
                // Volcanic roar & roaring flame burst!
                noise(0.55, 0.22, 520, 0.65);
                tone(160, 0.42, 'sawtooth', 0.14, 72);
                tone(320, 0.30, 'triangle', 0.10, 580, 0.06);
            } else if (skillId === 'gravity_curse') {
                // Eerie descending dark gravity warp!
                tone(460, 0.55, 'sawtooth', 0.13, 68);
                tone(230, 0.60, 'sine', 0.20, 38, 0.05);
                noise(0.45, 0.12, 340, 1.4, 0.04);
            } else if (skillId === 'dragon_scales') {
                // Metallic crystalline dragon-scale clang!
                [660, 990, 1320].forEach((f, i) => tone(f, 0.32, 'triangle', 0.12, f * 1.06, i * 0.045));
                tone(140, 0.28, 'sine', 0.20, 62);
            } else if (skillId === 'thunder_overclock') {
                // Raijin Taiko Thunder-Drum slam + crackling electric arc!
                tone(110, 0.38, 'sine', 0.28, 32);
                noise(0.32, 0.24, 2800, 0.75);
                [1480, 1975, 2637].forEach((f, i) => tone(f, 0.14, 'sawtooth', 0.08, f * 0.65, 0.03 + i * 0.04));
            } else if (skillId === 'god_requiem') {
                // Heavenly celestial trumpet chord + deep divine gong!
                tone(82, 0.65, 'sine', 0.30, 26);
                [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
                    tone(f, 0.55, 'triangle', 0.085, f * 1.02, i * 0.035));
                noise(0.45, 0.14, 1900, 0.6, 0.05);
            } else {
                // Cosmic spacetime fracture & eclipse chime!
                tone(920, 0.35, 'sawtooth', 0.12, 180);
                tone(180, 0.45, 'sawtooth', 0.14, 1280, 0.08);
                noise(0.48, 0.18, 1600, 0.7, 0.02);
                tone(75, 0.52, 'sine', 0.26, 26);
            }
        },
        playGrandChampionFanfare() {
            noise(1.6, 0.15, 920, 0.45, 0.05);
            [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, i) =>
                tone(f, i === 7 ? 0.72 : 0.16, 'triangle', 0.14, null, i * 0.10));
        },
        playSkillBreak() {
            // Crisp shattering glass/armor break chime!
            noise(0.24, 0.24, 2600, 0.85);
            [1174.66, 1567.98, 2093.0].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, f * 1.12, i * 0.035));
        }
    };
})();
