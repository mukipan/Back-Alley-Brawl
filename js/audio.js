'use strict';

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.seEnabled = true;
        this.bgmTrack = 1;
        this.bgmTimer = null;
        this.step = 0;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }

    startBGM() {
        this.init();
        this.stopBGM();
        if (!this.ctx || this.bgmTrack === 0) return;
        const tempoMs = this.bgmTrack === 1 ? 135 : (this.bgmTrack === 2 ? 155 : 112);
        this.bgmTimer = setInterval(() => {
            if (!this.ctx || this.bgmTrack === 0 || (typeof gameState !== 'undefined' && gameState === 'title')) return;
            this.playBGMStep(this.step);
            this.step = (this.step + 1) % 16;
        }, tempoMs);
    }

    stopBGM() {
        if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        }
    }

    playBGMStep(s) {
        const now = this.ctx.currentTime;
        const bassLines = {
            1: [82.4, 82.4, 98.0, 82.4, 110.0, 110.0, 123.5, 98.0, 82.4, 82.4, 98.0, 82.4, 146.8, 130.8, 123.5, 98.0],
            2: [65.4, 0, 65.4, 77.8, 0, 65.4, 98.0, 87.3, 65.4, 0, 65.4, 77.8, 0, 116.5, 98.0, 77.8],
            3: [110.0, 110.0, 130.8, 110.0, 146.8, 130.8, 110.0, 98.0, 110.0, 110.0, 164.8, 146.8, 130.8, 123.5, 110.0, 98.0]
        };
        if (s % 4 === 0) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.frequency.setValueAtTime(125, now);
            osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.12);
        }
        if (s % 8 === 4) this.playNoise(0.08, 0.09, 900);
        const bf = (bassLines[this.bgmTrack] || bassLines[1])[s];
        if (bf > 0) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(bf, now);
            g.gain.setValueAtTime(0.07, now);
            g.gain.exponentialRampToValueAtTime(0.005, now + 0.12);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.13);
        }
    }

    playNoise(duration, vol, filterFreq = 1000) {
        if (!this.seEnabled || !this.ctx) return;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = filterFreq;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
    }

    whoosh() {
        this.init();
        this.playNoise(0.09, 0.14, 650);
    }

    whiff() {
        this.whoosh();
    }

    hitLight() {
        this.init();
        this.playNoise(0.11, 0.25, 1100);
    }

    hitHeavy() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        this.playNoise(0.22, 0.4, 480);
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.2);
        g.gain.setValueAtTime(0.35, now);
        g.gain.exponentialRampToValueAtTime(0.01, now + 0.21);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
    }

    block() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.08);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
    }

    counterHit() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        this.playNoise(0.18, 0.38, 1250);
        const now = this.ctx.currentTime;
        [
            { type: 'sawtooth', start: 920, end: 340, gain: 0.24, dur: 0.14 },
            { type: 'triangle', start: 1600, end: 680, gain: 0.18, dur: 0.12 },
            { type: 'triangle', start: 175, end: 40, gain: 0.36, dur: 0.22 }
        ].forEach((cfg) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = cfg.type;
            osc.frequency.setValueAtTime(cfg.start, now);
            osc.frequency.exponentialRampToValueAtTime(cfg.end, now + cfg.dur);
            g.gain.setValueAtTime(cfg.gain, now);
            g.gain.exponentialRampToValueAtTime(0.005, now + cfg.dur + 0.02);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + cfg.dur + 0.03);
        });
    }

    guardCrush() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        this.playNoise(0.32, 0.48, 350);
        this.playNoise(0.18, 0.34, 1400);
        const now = this.ctx.currentTime;
        [
            { type: 'sawtooth', start: 480, end: 130, gain: 0.26, dur: 0.24 },
            { type: 'square',   start: 360, end: 95,  gain: 0.20, dur: 0.26 },
            { type: 'triangle', start: 160, end: 32,  gain: 0.38, dur: 0.28 }
        ].forEach((cfg) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = cfg.type;
            osc.frequency.setValueAtTime(cfg.start, now);
            osc.frequency.exponentialRampToValueAtTime(cfg.end, now + cfg.dur);
            g.gain.setValueAtTime(cfg.gain, now);
            g.gain.exponentialRampToValueAtTime(0.005, now + cfg.dur + 0.02);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + cfg.dur + 0.03);
        });
    }

    justGuard() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        this.playNoise(0.07, 0.26, 2600);
        const now = this.ctx.currentTime;
        [
            { type: 'sine',     start: 1480, end: 2640, gain: 0.24, dur: 0.16 },
            { type: 'triangle', start: 2210, end: 3120, gain: 0.18, dur: 0.18 },
            { type: 'sine',     start: 1980, end: 1920, gain: 0.14, dur: 0.22 }
        ].forEach((cfg) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = cfg.type;
            osc.frequency.setValueAtTime(cfg.start, now);
            osc.frequency.exponentialRampToValueAtTime(cfg.end, now + cfg.dur);
            g.gain.setValueAtTime(cfg.gain, now);
            g.gain.exponentialRampToValueAtTime(0.004, now + cfg.dur + 0.02);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + cfg.dur + 0.03);
        });
    }

    knockdownThud() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        this.playNoise(0.20, 0.34, 210);
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.22);
        g.gain.setValueAtTime(0.42, now);
        g.gain.exponentialRampToValueAtTime(0.005, now + 0.24);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    }

    roosterCrow() { this.init(); this.playNoise(0.25, 0.28, 1200); }
    ghostScream() { this.init(); this.playNoise(0.35, 0.32, 1850); }
    horseStampede() { this.init(); this.playNoise(0.28, 0.3, 520); }
    poisonBreath() { this.init(); this.playNoise(0.38, 0.35, 480); }
    bioFlop() { this.init(); this.playNoise(0.26, 0.3, 720); }
    demonRoar() { this.init(); this.playNoise(0.48, 0.45, 240); }

    moneyCar() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [1567.98, 2093.0, 2637.02].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.04);
            g.gain.setValueAtTime(0.16, now + i * 0.04);
            g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.04 + 0.16);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.04);
            osc.stop(now + i * 0.04 + 0.17);
        });
        const horn = this.ctx.createOscillator();
        const hg = this.ctx.createGain();
        horn.type = 'sawtooth';
        horn.frequency.setValueAtTime(145, now);
        horn.frequency.exponentialRampToValueAtTime(85, now + 0.32);
        hg.gain.setValueAtTime(0.22, now);
        hg.gain.exponentialRampToValueAtTime(0.008, now + 0.34);
        horn.connect(hg);
        hg.connect(this.ctx.destination);
        horn.start(now);
        horn.stop(now + 0.35);
        this.playNoise(0.28, 0.25, 380);
    }

    babyZombieScream() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const screech = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        screech.type = 'sawtooth';
        screech.frequency.setValueAtTime(780, now);
        screech.frequency.linearRampToValueAtTime(1380, now + 0.08);
        screech.frequency.exponentialRampToValueAtTime(420, now + 0.28);
        sg.gain.setValueAtTime(0.22, now);
        sg.gain.exponentialRampToValueAtTime(0.008, now + 0.3);
        screech.connect(sg);
        sg.connect(this.ctx.destination);
        screech.start(now);
        screech.stop(now + 0.31);

        const saw = this.ctx.createOscillator();
        const wg = this.ctx.createGain();
        saw.type = 'square';
        saw.frequency.setValueAtTime(115, now);
        saw.frequency.linearRampToValueAtTime(195, now + 0.24);
        wg.gain.setValueAtTime(0.18, now);
        wg.gain.exponentialRampToValueAtTime(0.008, now + 0.28);
        saw.connect(wg);
        wg.connect(this.ctx.destination);
        saw.start(now);
        saw.stop(now + 0.29);
        this.playNoise(0.24, 0.28, 1200);
    }

    dragonRoarBreath() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [92, 138, 184].forEach((freq) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 1.4, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.44);
            g.gain.setValueAtTime(0.2, now);
            g.gain.exponentialRampToValueAtTime(0.008, now + 0.45);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.46);
        });
        this.playNoise(0.45, 0.42, 420);
    }

    bacteriaSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [240, 380, 520, 310].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.045);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.65, now + i * 0.045 + 0.09);
            g.gain.setValueAtTime(0.16, now + i * 0.045);
            g.gain.exponentialRampToValueAtTime(0.006, now + i * 0.045 + 0.11);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.045);
            osc.stop(now + i * 0.045 + 0.12);
        });
        this.playNoise(0.28, 0.26, 760);
    }

    superFlash() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [440, 554, 659, 880].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + idx * 0.04);
            g.gain.setValueAtTime(0.14, now + idx * 0.04);
            g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.04 + 0.25);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + idx * 0.04);
            osc.stop(now + idx * 0.04 + 0.26);
        });
        const sh = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sh.type = 'sine';
        sh.frequency.setValueAtTime(1760, now + 0.02);
        sh.frequency.exponentialRampToValueAtTime(2640, now + 0.24);
        sg.gain.setValueAtTime(0.11, now + 0.02);
        sg.gain.exponentialRampToValueAtTime(0.004, now + 0.26);
        sh.connect(sg);
        sg.connect(this.ctx.destination);
        sh.start(now + 0.02);
        sh.stop(now + 0.27);
    }

    koSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) { this.playNoise(0.55, 0.5, 280); return; }
        this.playNoise(0.55, 0.5, 280);
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(26, now + 0.55);
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.006, now + 0.58);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.6);
    }

    phantomWaveSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [523.25, 783.99, 1046.5].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.03);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.28);
            g.gain.setValueAtTime(0.15, now + i * 0.03);
            g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.03 + 0.29);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.03);
            osc.stop(now + 0.30);
        });
    }

    phantomVanishSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [880, 1174.66, 1760].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.05);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + i * 0.05 + 0.25);
            g.gain.setValueAtTime(0.18, now + i * 0.05);
            g.gain.exponentialRampToValueAtTime(0.004, now + i * 0.05 + 0.26);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.05);
            osc.stop(now + i * 0.05 + 0.27);
        });
    }

    chronosBellSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [440, 880, 1318.5].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(0.22 / (i + 1), now);
            g.gain.exponentialRampToValueAtTime(0.004, now + 0.55);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.56);
        });
    }

    defibShockSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.linearRampToValueAtTime(1860, now + 0.18);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.008, now + 0.26);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.27);
        this.playNoise(0.22, 0.35, 1600);
    }

    vendingClankSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [320, 640, 1280].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + i * 0.04);
            g.gain.setValueAtTime(0.14, now + i * 0.04);
            g.gain.exponentialRampToValueAtTime(0.006, now + i * 0.04 + 0.12);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.04);
            osc.stop(now + i * 0.04 + 0.13);
        });
        this.playNoise(0.16, 0.25, 800);
    }

    venusSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [65.4, 98.0, 130.8, 196.0].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(freq * 1.3, now + i * 0.03);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.45);
            g.gain.setValueAtTime(0.18, now + i * 0.03);
            g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.03 + 0.43);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.03);
            osc.stop(now + i * 0.03 + 0.44);
        });
        this.playNoise(0.38, 0.34, 520);
    }

    planetExplosion() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        this.playNoise(0.55, 0.55, 260);
        [110, 73.4, 55.0].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 1.8, now + idx * 0.04);
            osc.frequency.exponentialRampToValueAtTime(24, now + 0.52);
            g.gain.setValueAtTime(0.32, now + idx * 0.04);
            g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.04 + 0.54);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + idx * 0.04);
            osc.stop(now + 0.55);
        });
    }

    wokSizzleSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [740, 1110].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.05);
            osc.frequency.exponentialRampToValueAtTime(280, now + i * 0.05 + 0.09);
            g.gain.setValueAtTime(0.22, now + i * 0.05);
            g.gain.exponentialRampToValueAtTime(0.006, now + i * 0.05 + 0.1);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.05);
            osc.stop(now + i * 0.05 + 0.11);
        });
        this.playNoise(0.34, 0.35, 1400);
    }

    boneRattleSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [1320, 1760, 990, 1540].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + i * 0.035);
            osc.frequency.exponentialRampToValueAtTime(420, now + i * 0.035 + 0.05);
            g.gain.setValueAtTime(0.16, now + i * 0.035);
            g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.035 + 0.055);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.035);
            osc.stop(now + i * 0.035 + 0.06);
        });
        this.playNoise(0.14, 0.22, 2200);
    }

    stretcherSirenSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(960, now);
        osc.frequency.setValueAtTime(770, now + 0.14);
        osc.frequency.setValueAtTime(960, now + 0.28);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.006, now + 0.42);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.43);
        this.playNoise(0.24, 0.25, 1800);
    }

    trafficBuzzerSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [1568, 1318.5, 440].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = i === 2 ? 'sawtooth' : 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.06);
            g.gain.setValueAtTime(0.18, now + i * 0.06);
            g.gain.exponentialRampToValueAtTime(0.006, now + i * 0.06 + 0.14);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.06);
            osc.stop(now + i * 0.06 + 0.15);
        });
    }

    abyssGravitySound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [55, 82.4, 110].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 1.6, now);
            osc.frequency.exponentialRampToValueAtTime(28, now + 0.52);
            g.gain.setValueAtTime(0.24 / (i + 1), now);
            g.gain.exponentialRampToValueAtTime(0.005, now + 0.54);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.55);
        });
        this.playNoise(0.45, 0.35, 320);
    }

    slotSpinSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [1046.5, 1318.5, 1567.98, 2093.0].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + i * 0.04);
            g.gain.setValueAtTime(0.15, now + i * 0.04);
            g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.04 + 0.12);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.04);
            osc.stop(now + i * 0.04 + 0.13);
        });
    }

    xrayFlashSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(2480, now + 0.22);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.006, now + 0.25);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
        this.playNoise(0.18, 0.28, 1900);
    }

    saunaSteamSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        this.playNoise(0.38, 0.36, 1250);
    }

    krakenInkSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.24);
        g.gain.setValueAtTime(0.25, now);
        g.gain.exponentialRampToValueAtTime(0.008, now + 0.26);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.27);
        this.playNoise(0.25, 0.3, 640);
    }

    heliosFlareSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [73.4, 110.0, 146.8, 220.0].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 1.5, now + i * 0.025);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 0.48);
            g.gain.setValueAtTime(0.22 / (i + 1), now + i * 0.025);
            g.gain.exponentialRampToValueAtTime(0.005, now + 0.5);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.025);
            osc.stop(now + 0.52);
        });
        this.playNoise(0.45, 0.42, 720);
    }

    katanaSlashSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [1760, 2637, 880].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = i === 2 ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.025);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.28, now + i * 0.025 + 0.16);
            g.gain.setValueAtTime(0.20, now + i * 0.025);
            g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.025 + 0.17);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.025);
            osc.stop(now + i * 0.025 + 0.18);
        });
        this.playNoise(0.18, 0.32, 2400);
    }

    godDemonBellSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [73.4, 110, 1046.5, 1567.98].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = i < 2 ? 'sawtooth' : 'sine';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(i < 2 ? freq * 0.55 : freq * 1.15, now + 0.42);
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.005, now + 0.44);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.45);
        });
        this.playNoise(0.32, 0.35, 650);
    }

    matronReflectSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [1318.5, 1975.5, 2637.0].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.03);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + i * 0.03 + 0.16);
            g.gain.setValueAtTime(0.22, now + i * 0.03);
            g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.03 + 0.18);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + i * 0.03);
            osc.stop(now + i * 0.03 + 0.19);
        });
    }

    aikiPhoneRingSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        [0, 0.09, 0.19, 0.28].forEach((dt, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
            const f = idx % 2 === 0 ? 880 : 1174.66;
            osc.frequency.setValueAtTime(f, now + dt);
            osc.frequency.exponentialRampToValueAtTime(f * 1.04, now + dt + 0.065);
            g.gain.setValueAtTime(0.18, now + dt);
            g.gain.exponentialRampToValueAtTime(0.005, now + dt + 0.07);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + dt);
            osc.stop(now + dt + 0.075);
        });
    }

    aikiPotSplashSound() {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.14);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.005, now + 0.15);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
        this.playNoise(0.20, 0.30, 1400);
    }

    aikiEyeBeamSound(swellLv = 0) {
        this.init();
        if (!this.seEnabled || !this.ctx) return;
        const lv = Math.max(0, Math.min(4, Number(swellLv) || 0));
        const now = this.ctx.currentTime;
        const dur = 0.28 + lv * 0.06;
        [240 - lv * 28, 760 + lv * 140, 1280 + lv * 220].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = i === 0 ? 'sawtooth' : 'sine';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * (i === 0 ? 0.42 : 0.72)), now + dur);
            g.gain.setValueAtTime((i === 0 ? 0.22 : 0.15) + lv * 0.025, now);
            g.gain.exponentialRampToValueAtTime(0.005, now + dur);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        });
        this.playNoise(0.24 + lv * 0.05, 0.28 + lv * 0.06, 1600 + lv * 400);
    }
}

const sfx = new SoundEngine();

function playCharSelectVoice(charId) {
    if (charId === 'aiki')    { sfx.aikiPhoneRingSound(); return; }
    if (charId === 'musashi') { sfx.katanaSlashSound(); return; }
    if (charId === 'father')  { sfx.godDemonBellSound(); return; }
    if (charId === 'matron')  { sfx.matronReflectSound(); return; }
    if (charId === 'gensan')    { sfx.wokSizzleSound(); return; }
    if (charId === 'kraken')    { sfx.krakenInkSound(); return; }
    if (charId === 'drskull')   { sfx.boneRattleSound(); return; }
    if (charId === 'totonoi')   { sfx.saunaSteamSound(); return; }
    if (charId === 'stretcher') { sfx.stretcherSirenSound(); return; }
    if (charId === 'roentgen')  { sfx.xrayFlashSound(); return; }
    if (charId === 'traffic')   { sfx.trafficBuzzerSound(); return; }
    if (charId === 'slotjack')  { sfx.slotSpinSound(); return; }
    if (charId === 'abyss')     { sfx.abyssGravitySound(); return; }
    if (charId === 'helios')    { sfx.heliosFlareSound(); return; }
    if (charId === 'phantom')   { sfx.phantomVanishSound(); return; }
    if (charId === 'chronos')   { sfx.chronosBellSound(); return; }
    if (charId === 'pulserobo') { sfx.defibShockSound(); return; }
    if (charId === 'vending')   { sfx.vendingClankSound(); return; }
    if (charId === 'doppel')    { sfx.phantomWaveSound(); return; }
    if (charId === 'gigapump')  { sfx.demonRoar(); return; }
    if (charId === 'venus')     { sfx.venusSound(); return; }
    if (charId === 'gallo') sfx.roosterCrow();
    else if (charId === 'hanako') sfx.ghostScream();
    else if (charId === 'keita') sfx.horseStampede();
    else if (charId === 'ume') sfx.poisonBreath();
    else if (charId === 'tyrant') sfx.bioFlop();
    else if (charId === 'incho') sfx.moneyCar();
    else if (charId === 'baby') sfx.babyZombieScream();
    else if (charId === 'dragon') sfx.dragonRoarBreath();
    else if (charId === 'bacteria') sfx.bacteriaSound();
    else if (charId === 'maou') sfx.demonRoar();
    else if (charId === 'takeshi') sfx.hitHeavy();
    else sfx.whoosh();
}
