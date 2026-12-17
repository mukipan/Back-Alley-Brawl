'use strict';
/**
 * 新プレイアブルキャラクター：デス・メタルギタリスト「ヘル・シュレッド」(hellshred)
 * - Web Audio API による本格ディストーション・エレキギター演奏SEを完全内蔵（audio.js改変不要・SEボタン連動）
 * - 白塗りコープスペイント×スタッズ革ジャン×赤黒トゲ付き変形ギター×ガード時巨大スタックアンプ
 * - HP50%以下で『オーバーヒート・炎上LIVEモード』へ覚醒（目元赤発光・火柱・ハイゲイン化・攻撃力1.14倍）
 * - 超必殺『全壊アンプ・デスシャウトLIVE』：アンプの壁・赤スポットライト・炎のイコライザー＆ギターソロ爆発！
 * - KO時は折れたギターと片手メロイックサイン（🤘）で倒れる。顔は drawFace 1か所のみ（二重描画ゼロ）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    function isOverheated(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.5005;
    }

    function getMetalPalette(hot) {
        return hot
            ? {
                main: '#ff1e42',
                bright: '#fef08a',
                mid: '#f97316',
                dark: '#7f1d1d',
                glow: 'rgba(255, 30, 66, 0.52)',
                wave: '#fb7185'
            }
            : {
                main: '#e11d48',
                bright: '#fda4af',
                mid: '#f43f5e',
                dark: '#4c0519',
                glow: 'rgba(225, 29, 72, 0.38)',
                wave: '#f43f5e'
            };
    }

    // =========================================================================
    // 内蔵エレキギター演奏シンセ（Web Audio API・ディストーション＋アンプキャビネット）
    // =========================================================================
    let _localAudioCtx = null;
    let _distCurveNorm = null;
    let _distCurveHot = null;

    function getAudioCtx() {
        if (typeof sfx !== 'undefined' && sfx) {
            if (sfx.seEnabled === false) return null;
            if (typeof sfx.init === 'function' && !sfx.ctx) {
                try { sfx.init(); } catch (_) {}
            }
            if (sfx.ctx) {
                if (sfx.ctx.state === 'suspended') {
                    try { sfx.ctx.resume(); } catch (_) {}
                }
                return sfx.ctx;
            }
        }
        if (typeof window === 'undefined') return null;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!_localAudioCtx) {
            try { _localAudioCtx = new AC(); } catch (_) { return null; }
        }
        if (_localAudioCtx.state === 'suspended') {
            try { _localAudioCtx.resume(); } catch (_) {}
        }
        return _localAudioCtx;
    }

    function getDistortionCurve(hot) {
        if (hot && _distCurveHot) return _distCurveHot;
        if (!hot && _distCurveNorm) return _distCurveNorm;
        const k = hot ? 160 : 95;
        const n = 2048;
        const curve = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const x = (i * 2) / n - 1;
            curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
        }
        if (hot) _distCurveHot = curve;
        else _distCurveNorm = curve;
        return curve;
    }

    function buildGuitarChain(ac, hot, vol) {
        const shaper = ac.createWaveShaper();
        shaper.curve = getDistortionCurve(hot);
        shaper.oversample = '2x';

        // ギターアンプ・キャビネット風フィルター（耳障りな高域を丸めつつ中域をゴリッと強調）
        const midBoost = ac.createBiquadFilter();
        midBoost.type = 'peaking';
        midBoost.frequency.value = hot ? 1350 : 1150;
        midBoost.Q.value = 1.6;
        midBoost.gain.value = hot ? 7.5 : 5.5;

        const cabLp = ac.createBiquadFilter();
        cabLp.type = 'lowpass';
        cabLp.frequency.value = hot ? 3600 : 3000;
        cabLp.Q.value = 0.9;

        const master = ac.createGain();
        master.gain.value = vol || 0.22;

        shaper.connect(midBoost);
        midBoost.connect(cabLp);
        cabLp.connect(master);
        master.connect(ac.destination);
        return { input: shaper, master };
    }

    // パワーコード発音（ルート + 5度 + オクターブをディストーションへ流し込む）
    function playPowerChord(ac, freq, startTime, dur, hot, vol, palmMute) {
        const chain = buildGuitarChain(ac, hot, vol || 0.20);
        const ratios = [1, 1.498, 2.004];
        const env = ac.createGain();
        env.gain.setValueAtTime(0.0001, startTime);
        env.gain.linearRampToValueAtTime(1.0, startTime + 0.008);
        if (palmMute) {
            env.gain.exponentialRampToValueAtTime(0.12, startTime + Math.min(0.07, dur * 0.6));
            env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
        } else {
            env.gain.exponentialRampToValueAtTime(0.42, startTime + dur * 0.55);
            env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
        }
        env.connect(chain.input);

        for (let i = 0; i < ratios.length; i++) {
            const osc = ac.createOscillator();
            osc.type = i === 0 ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(freq * ratios[i], startTime);
            // わずかなピッキング・アタックピッチ揺れ
            osc.frequency.exponentialRampToValueAtTime(freq * ratios[i] * 0.996, startTime + Math.min(0.08, dur));
            const g = ac.createGain();
            g.gain.value = i === 0 ? 0.55 : (i === 1 ? 0.40 : 0.28);
            osc.connect(g);
            g.connect(env);
            osc.start(startTime);
            osc.stop(startTime + dur + 0.02);
        }
    }

    // 単音リード・速弾き用（チョーキング対応）
    function playLeadNote(ac, freqStart, freqEnd, startTime, dur, hot, vol) {
        const chain = buildGuitarChain(ac, hot, vol || 0.17);
        const env = ac.createGain();
        env.gain.setValueAtTime(0.0001, startTime);
        env.gain.linearRampToValueAtTime(1.0, startTime + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
        env.connect(chain.input);

        const osc1 = ac.createOscillator();
        const osc2 = ac.createOscillator();
        osc1.type = 'sawtooth';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(freqStart, startTime);
        osc2.frequency.setValueAtTime(freqStart * 1.005, startTime);
        if (freqEnd && freqEnd !== freqStart) {
            osc1.frequency.exponentialRampToValueAtTime(freqEnd, startTime + dur * 0.85);
            osc2.frequency.exponentialRampToValueAtTime(freqEnd * 1.005, startTime + dur * 0.85);
        }
        const g1 = ac.createGain(); g1.gain.value = 0.65;
        const g2 = ac.createGain(); g2.gain.value = 0.25;
        osc1.connect(g1); g1.connect(env);
        osc2.connect(g2); g2.connect(env);
        osc1.start(startTime); osc2.start(startTime);
        osc1.stop(startTime + dur + 0.02); osc2.stop(startTime + dur + 0.02);
    }

    const metalAudio = {
        // 弱：ズン・ズン・ジャァン！
        playPowerChug(variant, hot) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            if (variant === 'light') {
                playPowerChord(ac, 82.41, now, 0.13, hot, 0.22, true); // E2 ミュート
            } else if (variant === 'light2') {
                playPowerChord(ac, 87.31, now, 0.14, hot, 0.23, true); // F2 ミュート
            } else {
                playPowerChord(ac, 98.00, now, 0.09, hot, 0.22, true); // G2
                playPowerChord(ac, 82.41, now + 0.08, 0.34, hot, 0.26, false); // E2 開放ジャァン!
            }
        },
        // 強：ピロピロピロッ！（高速マイナースケール速弾きリフ）
        playShredRun(hot) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // E Phrygian Dominant / Metal scale run
            const notes = hot
                ? [329.63, 349.23, 415.30, 440.00, 493.88, 523.25, 659.25]
                : [329.63, 349.23, 392.00, 440.00, 493.88, 659.25];
            const step = 0.048;
            for (let i = 0; i < notes.length; i++) {
                const isLast = (i === notes.length - 1);
                playLeadNote(ac, notes[i], isLast ? notes[i] * 1.03 : notes[i], now + i * step, isLast ? 0.22 : 0.06, hot, isLast ? 0.20 : 0.16);
            }
        },
        // 前＋強：ギュイィィィン!!（ピックスクラッチ＋チョーキング上昇）
        playPickSlideBend(hot) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // ノイズのバンドパススイープでピックスクラッチ
            try {
                const bufLen = Math.floor(ac.sampleRate * 0.18);
                const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < bufLen; i++) ch[i] = (Math.random() * 2 - 1);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(2400, now);
                bp.frequency.exponentialRampToValueAtTime(420, now + 0.17);
                bp.Q.value = 3.5;
                const gn = ac.createGain();
                gn.gain.setValueAtTime(0.22, now);
                gn.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                src.connect(bp); bp.connect(gn); gn.connect(ac.destination);
                src.start(now); src.stop(now + 0.19);
            } catch (_) {}
            // チョーキング上昇リード
            playLeadNote(ac, 246.94, hot ? 493.88 : 440.00, now + 0.04, 0.34, hot, 0.21);
        },
        // 下＋強：ドゴォォォン!!（ドロップD極太重低音リフ＋地鳴り）
        playDropDRiff(hot) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            playPowerChord(ac, 73.42, now, 0.11, hot, 0.25, true);           // D2 刻み
            playPowerChord(ac, 73.42, now + 0.10, 0.44, hot, 0.28, false);   // D2 轟音
            // サブベース地鳴り
            const sub = ac.createOscillator();
            const g = ac.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(92, now + 0.08);
            sub.frequency.exponentialRampToValueAtTime(34, now + 0.48);
            g.gain.setValueAtTime(0.28, now + 0.08);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
            sub.connect(g); g.connect(ac.destination);
            sub.start(now + 0.08); sub.stop(now + 0.52);
        },
        // 崩し：キィィィン…ジャァァァン!!（フィードバックハウリング→轟音コード）
        playFeedbackBlast(hot) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // ハウリング高音
            const fb = ac.createOscillator();
            const fbg = ac.createGain();
            fb.type = 'sine';
            fb.frequency.setValueAtTime(1480, now);
            fb.frequency.exponentialRampToValueAtTime(2150, now + 0.15);
            fbg.gain.setValueAtTime(0.001, now);
            fbg.gain.linearRampToValueAtTime(0.14, now + 0.08);
            fbg.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
            fb.connect(fbg); fbg.connect(ac.destination);
            fb.start(now); fb.stop(now + 0.21);
            // 爆音パワーコード（トライトーン不協和ニュアンス）
            playPowerChord(ac, 82.41, now + 0.13, 0.45, true, 0.28, false);
            playPowerChord(ac, 116.54, now + 0.14, 0.36, true, 0.16, false);
        },
        // ガード時：巨大アンプの重低音「ブンッ！」
        playAmpGuard() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            playPowerChord(ac, 65.41, now, 0.14, false, 0.20, true);
        },
        // 超必殺：ツーバス連打＋高速メタルソロ→極悪パワーコード轟音爆発！
        playSuperMetalSolo(hot) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // ツーバス連打キック（8連発）
            for (let k = 0; k < 8; k++) {
                const kt = now + k * 0.065;
                const osc = ac.createOscillator();
                const kg = ac.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(135, kt);
                osc.frequency.exponentialRampToValueAtTime(38, kt + 0.06);
                kg.gain.setValueAtTime(0.24, kt);
                kg.gain.exponentialRampToValueAtTime(0.001, kt + 0.065);
                osc.connect(kg); kg.connect(ac.destination);
                osc.start(kt); osc.stop(kt + 0.07);
            }
            // 高速デスメタルソロ8連音
            const solo = [329.63, 392.00, 493.88, 523.25, 493.88, 659.25, 783.99, 987.77];
            for (let i = 0; i < solo.length; i++) {
                playLeadNote(ac, solo[i], solo[i] * 1.02, now + i * 0.055, 0.075, true, 0.18);
            }
            // フィニッシュ轟音パワーコード＋アンプ爆裂
            playPowerChord(ac, 73.42, now + 0.46, 0.65, true, 0.30, false);
            playPowerChord(ac, 146.83, now + 0.47, 0.58, true, 0.20, false);
        },
        // HP50%以下・オーバーヒート覚醒リフ
        playOverheatIgnite() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            playPowerChord(ac, 82.41, now, 0.10, true, 0.24, true);
            playPowerChord(ac, 98.00, now + 0.09, 0.10, true, 0.24, true);
            playPowerChord(ac, 110.00, now + 0.18, 0.38, true, 0.28, false);
        }
    };

    // =========================================================================
    // 共通描画ヘルパー：変形トゲ付きデスメタルギター / 巨大スタックアンプ / 炎
    // =========================================================================
    function drawMetalGuitar(ctx, x, y, rot, hot, t, broken) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);

        if (broken) {
            // KO時：真っ二つに折れたギター＋火花
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 1.6;
            // 折れたボディ側
            ctx.beginPath();
            ctx.moveTo(-22, -16); ctx.lineTo(4, -6); ctx.lineTo(-2, 8); ctx.lineTo(-24, 16); ctx.lineTo(-14, 0);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 折れたネック側（ズレて転がる）
            ctx.save();
            ctx.translate(18, 6);
            ctx.rotate(0.45);
            ctx.fillStyle = '#27272a';
            ctx.fillRect(-4, -3, 34, 6);
            ctx.fillStyle = '#e11d48';
            ctx.beginPath();
            ctx.moveTo(30, -5); ctx.lineTo(44, 0); ctx.lineTo(30, 6); ctx.closePath();
            ctx.fill();
            ctx.restore();
            // 断面の火花
            if (Math.floor(t / 4) % 2 === 0) {
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(6, -2); ctx.lineTo(14, -12);
                ctx.moveTo(8, 2);  ctx.lineTo(18, -2);
                ctx.stroke();
            }
            ctx.restore();
            return;
        }

        // 鋭利なV字変形ギターボディ（黒鉄×深紅エッジ）
        const bodyGrad = H.cGrad(ctx, 'hellshred_gtr', 'linear', [-26, -18, 18, 18], [
            [0, '#18181b'],
            [0.5, '#09090b'],
            [1, '#4c0519']
        ]);
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = hot ? '#ff1e42' : '#e11d48';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-30, -20);  // 上の鋭いウイング先端
        ctx.lineTo(12, -8);
        ctx.lineTo(16, 0);
        ctx.lineTo(12, 8);
        ctx.lineTo(-30, 20);   // 下の鋭いウイング先端
        ctx.lineTo(-14, 4);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-14, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // ピックアップ＆赤い稲妻ストライプ
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-6, -6, 5, 12);
        ctx.fillRect(3, -5, 4, 10);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-22, -13); ctx.lineTo(-10, -7); ctx.lineTo(-15, -3);
        ctx.stroke();

        // ロングネック＆フレット
        ctx.fillStyle = '#27272a';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.4;
        ctx.fillRect(14, -3.5, 42, 7);
        ctx.strokeRect(14, -3.5, 42, 7);
        ctx.strokeStyle = '#a1a1aa';
        ctx.lineWidth = 1.0;
        for (let fr = 1; fr <= 5; fr++) {
            ctx.beginPath();
            ctx.moveTo(14 + fr * 7, -3);
            ctx.lineTo(14 + fr * 7, 3);
            ctx.stroke();
        }

        // トゲ付きリバースヘッド
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = hot ? '#fde047' : '#e11d48';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(56, -4);
        ctx.lineTo(74, -8);
        ctx.lineTo(66, 0);
        ctx.lineTo(72, 7);
        ctx.lineTo(56, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // オーバーヒート中：ギターヘッド先端から火柱が噴き出す！
        if (hot) {
            const fl = 12 + Math.sin(t * 0.45) * 6;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(70, -6);
            ctx.quadraticCurveTo(84 + fl, -14, 96 + fl, -2);
            ctx.quadraticCurveTo(84 + fl, 10, 70, 6);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(72, -3);
            ctx.lineTo(86 + fl * 0.6, -1);
            ctx.lineTo(72, 3);
            ctx.closePath();
            ctx.fill();
        }

        ctx.restore();
    }

    function drawStackAmp(ctx, x, y, w, h, hot, pulse) {
        const vib = pulse ? (Math.sin(pulse * 1.4) * 2.5) : 0;
        ctx.save();
        ctx.translate(x + vib, y);

        // 黒レザーキャビネット
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = hot ? '#ff1e42' : '#52525b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.roundRect(-w * 0.5, -h, w, h, 4);
        ctx.fill();
        ctx.stroke();

        // 上部のゴールド・コントロールパネル（マーシャル風）
        const panelH = Math.max(12, h * 0.16);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(-w * 0.46, -h + 4, w * 0.92, panelH);
        ctx.fillStyle = '#09090b';
        for (let k = 0; k < 5; k++) {
            ctx.beginPath();
            ctx.arc(-w * 0.34 + k * (w * 0.17), -h + 4 + panelH * 0.5, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        // パイロットランプ（赤発光）
        ctx.fillStyle = hot ? '#ff1e42' : '#ef4444';
        ctx.beginPath();
        ctx.arc(w * 0.36, -h + 4 + panelH * 0.5, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // メッシュグリル＆4発スピーカーコーン
        const grillY = -h + panelH + 8;
        const grillH = h - panelH - 13;
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-w * 0.44, grillY, w * 0.88, grillH);
        ctx.strokeRect(-w * 0.44, grillY, w * 0.88, grillH);

        const rSpk = Math.min(w * 0.18, grillH * 0.21);
        const cxOff = w * 0.21;
        const cy1 = grillY + grillH * 0.28;
        const cy2 = grillY + grillH * 0.72;
        const centers = [[-cxOff, cy1], [cxOff, cy1], [-cxOff, cy2], [cxOff, cy2]];
        for (let c = 0; c < centers.length; c++) {
            ctx.fillStyle = '#27272a';
            ctx.beginPath();
            ctx.arc(centers[c][0], centers[c][1], rSpk, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = hot ? '#991b1b' : '#18181b';
            ctx.beginPath();
            ctx.arc(centers[c][0], centers[c][1], rSpk * 0.45, 0, Math.PI * 2);
            ctx.fill();
        }

        // 白ロゴライン
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-w * 0.24, grillY + grillH * 0.5);
        ctx.lineTo(w * 0.24, grillY + grillH * 0.5);
        ctx.stroke();

        ctx.restore();
    }

    function drawFlameJet(ctx, x, y, h, t) {
        const flick = Math.sin(t * 0.45 + x) * 5;
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.quadraticCurveTo(-12, -h * 0.55, flick, -h);
        ctx.quadraticCurveTo(12, -h * 0.55, 9, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.quadraticCurveTo(-5, -h * 0.4, flick * 0.5, -h * 0.68);
        ctx.quadraticCurveTo(5, -h * 0.4, 4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'hellshred',
        name: 'ヘル・シュレッド',
        title: '🎸 地獄の爆音ギタリスト',
        type: 'weapon',
        rawTypeLabel: 'デスメタル・爆音ライブ型',
        color: '#e11d48',
        subColor: '#facc15',
        cardColorClass: 'text-rose-400',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（爆音LIVE条件）で解放',
        rumorHint: '1試合の中で累計15HIT以上の連撃を叩き込むか、超必殺技でトドメを刺して勝利すると、爆音のライブ乱入が開演するらしい…',
        desc: 'ギター演奏SE・巨大アンプ・炎上LIVE',
        summary: '技ごとに歪んだエレキギターの演奏音が鳴り響くデスメタル戦士。HP50%以下で『オーバーヒート・炎上LIVEモード』へ覚醒し、火柱・ハイゲイン化・攻撃力1.14倍でステージを焼き尽くす！',

        headRx: 20,
        headRy: 23,
        portraitScale: 0.64,
        portraitOffsetX: -0.5,

        stats: {
            hp: 1120,
            atk: 1.12,
            speed: 6.4,
            mtr: 1.10,
            jumpVy: -17.3,
            hpStep: 82,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'パワーコード刻み',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 184,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.6, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'ネック殴り二連',
                attr: 'high',
                damage: 58,
                range: 196,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '開放コード逆袈裟',
                attr: 'mid',
                damage: 84,
                range: 214,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'フルスイング・ギタークラッシュ',
                attr: 'mid',
                damage: 130,
                range: 228,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '音速シュレッド弾',
                cmd: '強',
                attr: 'high',
                damage: 116,
                range: 245,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.2, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'スライド・ヘッドバング突進',
                cmd: '→＋強',
                attr: 'mid',
                damage: 132,
                range: 264,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 15.8, hitstun: 24, pushback: 21,
                knockdown: true
            },
            lowHeavy: {
                name: 'ドロップD・地割れリフ',
                cmd: '↓＋強',
                attr: 'low',
                damage: 122,
                range: 280,
                startup: 9, active: 9, recovery: 16,
                lungeSpeed: 1.0, hitstun: 25, pushback: 15,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '爆音ハウリング・ウォール',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 154,
                range: 270,
                startup: 11, active: 12, recovery: 13,
                lungeSpeed: 2.5, hitstun: 28, pushback: 24,
                knockdown: true,
                suppressMeleeHit: true
            },
            super: {
                name: '全壊アンプ・デスシャウトLIVE',
                cmd: '超必殺ボタン（ゲージMAX）',
                attr: 'super',
                damage: 345,
                range: 490,
                startup: 5, active: 40, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        /**
         * 単一顔描画（本体頭部・HP横ポートレート・タイトル・超必殺カットイン共通）
         * 白塗りコープスペイント・逆立つ黒長髪・攻撃時の舌出し絶叫顔・オーバーヒート時の紅眼発光
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 20;
            const ry = headInfo.headRy || 23;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const hot = isOverheated(fighter);
            const pal = getMetalPalette(hot);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();

            // ポートレート背景：赤スポットライト＆アンプメッシュ
            if (headInfo.isPortrait) {
                ctx.fillStyle = '#09090b';
                ctx.fillRect(hx - 30, hy - 30, 60, 60);
                ctx.fillStyle = pal.glow;
                ctx.beginPath();
                ctx.moveTo(hx - 24, hy - 30);
                ctx.lineTo(hx + 28, hy + 30);
                ctx.lineTo(hx - 28, hy + 30);
                ctx.closePath();
                ctx.fill();
            }

            // 1. 逆立つワイルドな黒長髪（後ろ髪）
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = hot ? '#991b1b' : '#27272a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(hx - rx - 8, hy + 18);
            ctx.lineTo(hx - rx - 11, hy - 6);
            ctx.lineTo(hx - rx - 5, hy - 18);
            ctx.lineTo(hx - 14, hy - ry - 14);
            ctx.lineTo(hx - 4, hy - ry - 7);
            ctx.lineTo(hx + 3, hy - ry - 16);
            ctx.lineTo(hx + 12, hy - ry - 7);
            ctx.lineTo(hx + rx + 6, hy - ry - 10);
            ctx.lineTo(hx + rx + 8, hy - 2);
            ctx.lineTo(hx + rx + 4, hy + 20);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 2. 首＆スタッズ付き黒チョーカー
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(hx - 7.5, hy + ry - 4, 15, 14);
            ctx.fillStyle = '#18181b';
            ctx.fillRect(hx - 9.5, hy + ry + 1, 19, 6);
            ctx.fillStyle = '#e2e8f0';
            for (let st = -6; st <= 6; st += 6) {
                ctx.beginPath();
                ctx.moveTo(hx + st - 2, hy + ry + 4);
                ctx.lineTo(hx + st, hy + ry + 1.5);
                ctx.lineTo(hx + st + 2, hy + ry + 4);
                ctx.closePath();
                ctx.fill();
            }

            // 3. 白塗りコープスペイントの顔輪郭
            const paintGrad = H.cGrad(ctx, 'hellshred_paint', 'linear', [-18, -48, 20, 4], [
                [0, '#ffffff'],
                [0.7, '#f1f5f9'],
                [1, '#cbd5e1']
            ]);
            ctx.fillStyle = paintGrad;
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(hx - rx + 2, hy - 11);
            ctx.quadraticCurveTo(hx - rx + 1, hy - ry, hx + 1, hy - ry);
            ctx.quadraticCurveTo(hx + rx, hy - ry, hx + rx, hy - 9);
            ctx.lineTo(hx + rx - 1, hy + 8);
            ctx.quadraticCurveTo(hx + 10, hy + ry, hx + 2, hy + ry + 1);
            ctx.quadraticCurveTo(hx - 9, hy + ry - 1, hx - rx + 3, hy + 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 4. コープスペイント（目周りの鋭い黒の逆トゲ模様＋額の逆十字紋）
            ctx.fillStyle = '#09090b';
            // 左目ペイント
            ctx.beginPath();
            ctx.moveTo(hx - 14, hy - 10);
            ctx.lineTo(hx - 1, hy - 7);
            ctx.lineTo(hx - 3, hy + 3);
            ctx.lineTo(hx - 8, hy + 9);
            ctx.lineTo(hx - 13, hy + 1);
            ctx.closePath();
            ctx.fill();
            // 右目ペイント
            ctx.beginPath();
            ctx.moveTo(hx + 3, hy - 7);
            ctx.lineTo(hx + 17, hy - 11);
            ctx.lineTo(hx + 15, hy + 2);
            ctx.lineTo(hx + 10, hy + 9);
            ctx.lineTo(hx + 4, hy + 2);
            ctx.closePath();
            ctx.fill();

            // 額の鋭い黒ペイント紋
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(hx + 1.5, hy - 19); ctx.lineTo(hx + 1.5, hy - 10);
            ctx.moveTo(hx - 2.5, hy - 13); ctx.lineTo(hx + 5.5, hy - 13);
            ctx.stroke();

            // 5. 目（単一パス：通常は狂気の白眼、オーバーヒートは真っ赤に十字発光）
            const eyeY = hy - 2.2;
            const eyeXs = [hx - 7.0, hx + 9.5];
            for (let i = 0; i < eyeXs.length; i++) {
                const ex = eyeXs[i];
                if (isDead) {
                    ctx.strokeStyle = '#f8fafc';
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.8, eyeY - 2.2); ctx.lineTo(ex + 2.8, eyeY + 2.2);
                    ctx.moveTo(ex + 2.8, eyeY - 2.2); ctx.lineTo(ex - 2.8, eyeY + 2.2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#f8fafc';
                    ctx.lineWidth = 1.9;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 1.5);
                    ctx.lineTo(ex + 2.8, eyeY);
                    ctx.lineTo(ex - 3.2, eyeY + 1.8);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = hot ? '#ff1e42' : '#ffffff';
                    ctx.beginPath();
                    ctx.ellipse(ex, eyeY, 3.6, isAtk ? 3.0 : 2.3, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = hot ? '#fef08a' : '#09090b';
                    ctx.beginPath();
                    ctx.arc(ex + 0.5, eyeY, hot ? 1.5 : 1.2, 0, Math.PI * 2);
                    ctx.fill();
                    if (hot) {
                        ctx.strokeStyle = '#fda4af';
                        ctx.lineWidth = 1.1;
                        ctx.beginPath();
                        ctx.moveTo(ex - 5.5, eyeY); ctx.lineTo(ex + 5.5, eyeY);
                        ctx.moveTo(ex, eyeY - 4.5); ctx.lineTo(ex, eyeY + 4.5);
                        ctx.stroke();
                    }
                }
            }

            // 6. 口（攻撃時は舌を突き出したデスシャウト・ヘッドバンギング顔！）
            const my = hy + 12.2;
            // 口角の黒ペイントライン
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(hx - 9, my - 2); ctx.lineTo(hx - 4, my + 0.5);
            ctx.moveTo(hx + 12, my - 2.5); ctx.lineTo(hx + 8, my + 0.5);
            ctx.stroke();

            if (isAtk || fs === 'win') {
                // 大きく開いた叫び口＋長い赤い舌をペロッ！
                ctx.fillStyle = '#09090b';
                ctx.beginPath();
                ctx.ellipse(hx + 2, my + 0.5, 7.0, 5.2, 0, 0, Math.PI * 2);
                ctx.fill();
                // ギザ歯
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(hx - 3, my - 3.8, 10, 2.2);
                // 突き出した舌
                const tongueWag = Math.sin(t * 0.4) * 1.4;
                ctx.fillStyle = '#e11d48';
                ctx.strokeStyle = '#4c0519';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(hx - 1.5, my + 1.5);
                ctx.quadraticCurveTo(hx + 2 + tongueWag, my + 13, hx + 6.5, my + 1.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else if (isHurt) {
                ctx.fillStyle = '#09090b';
                ctx.beginPath();
                ctx.ellipse(hx + 2, my, 5.0, 3.8, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // ニヤリと不敵な黒リップ
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(hx - 4.5, my + 0.5);
                ctx.quadraticCurveTo(hx + 2.5, my + 2.5, hx + 9.0, my - 1.2);
                ctx.stroke();
            }

            ctx.restore();
        },

        /**
         * スタッズ付き黒革ジャン×鎖ベルト×変形トゲ付きギター×巨大アンプガード×KOメロイックサイン
         * 足裏 y = 0 厳密接地、+X 前向き
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const hot = isOverheated(fighter);
            const isDead = (pose === 'ko');

            ctx.save();
            ctx.scale(1.10, 1.10);

            // メタルらしく待機中もわずかにリズムを刻むヘッドバンギング揺れ
            const headbang = (pose === 'attack') ? Math.sin(t * 0.65) * 3.5 : Math.sin(t * 0.16) * 2.0;
            let hipX = 0;
            let hipY = -90 + headbang * 0.35;
            let torsoLean = 0.08 + (pose === 'idle' ? Math.sin(t * 0.16) * 0.04 : 0);
            let lFootX = -20, lFootY = -5;
            let rFootX = 22,  rFootY = -5;
            let lHandX = -10, lHandY = -120;
            let rHandX = 32,  rHandY = -122;
            let gtrRot = -0.32;
            let gtrX = 12, gtrY = -112;

            if (isDead) {
                // KO時：倒れながらも右腕を天へ掲げてメロイックサイン（🤘）＋そばに折れたギター！
                ctx.save();
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
                lHandX = -16; lHandY = -108;
                rHandX = 34;  rHandY = -142;
            } else if (pose === 'walk') {
                const cyc = t * 0.27;
                lFootX = -15 + Math.sin(cyc) * 21;
                rFootX = 17 - Math.sin(cyc) * 21;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
            } else if (pose === 'crouch') {
                hipY = -66;
                torsoLean = 0.22;
                gtrY = -88;
            } else if (fs === 'hit' || fs === 'heavyHit') {
                torsoLean = -0.24;
                hipX = -6;
                gtrRot = -0.75;
            } else if (fs === 'guard') {
                torsoLean = 0.04;
                lHandX = 12; lHandY = -124;
                rHandX = 28; rHandY = -122;
                gtrRot = -1.1;
                gtrX = -6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.35;
                if (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy') {
                    torsoLean = 0.26 * ext;
                    rHandX = 36 + ext * 38;
                    rHandY = -126;
                    gtrX = 16 + ext * 22;
                    gtrY = -120;
                    gtrRot = vr === 'light2' ? -0.55 : (0.28 * ext);
                } else if (vr === 'heavy') {
                    // 高速シュレッド速弾きフォーム！
                    torsoLean = 0.14;
                    lHandX = 34; lHandY = -118;
                    rHandX = 10 + Math.sin(t * 1.6) * 5;
                    rHandY = -114 + Math.cos(t * 1.6) * 4;
                    gtrX = 14; gtrY = -114; gtrRot = -0.18;
                } else if (vr === 'fwdHeavy') {
                    // ギターを前へ突き出して猛ヘッドバンギング突進
                    torsoLean = 0.34;
                    rHandX = 48; rHandY = -124;
                    gtrX = 28; gtrY = -118; gtrRot = 0.05;
                } else if (vr === 'lowHeavy') {
                    // ギターを地面へ叩きつけるドロップD地割れフォーム！
                    hipY = -72;
                    torsoLean = 0.42;
                    rHandX = 34; rHandY = -48;
                    gtrX = 34; gtrY = -36; gtrRot = 1.25;
                } else if (vr === 'special') {
                    // パワーコード天高かき鳴らし
                    torsoLean = -0.08;
                    rHandX = 38; rHandY = -152;
                    gtrX = 14; gtrY = -126; gtrRot = -0.68;
                } else if (vr === 'super') {
                    // 魂のデスシャウト＆神速ギターソロ姿勢！
                    torsoLean = -0.14;
                    lHandX = 36; lHandY = -132;
                    rHandX = 12 + Math.sin(t * 2.0) * 6;
                    rHandY = -120;
                    gtrX = 14; gtrY = -124; gtrRot = -0.45 + Math.sin(t * 0.5) * 0.15;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58;
            const shY = hipY - cosT * 58;

            // オーバーヒート・炎上LIVEモード：肩の背後からメラメラ火柱！
            if (hot && !isDead) {
                drawFlameJet(ctx, shX - 18, shY - 6, 48, t);
                drawFlameJet(ctx, shX + 14, shY - 8, 42, t + 2);
            }

            // 1. 後ろ腕
            const lElb = H.solveIK(shX - 14, shY + 5, lHandX, lHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 14, shY + 5, lElb.jx, lElb.jy, 11.5, 9.5, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.2, 7.5, '#27272a', '#09090b');

            // 2. 黒タイトジーンズ＆厚底スタッズブーツ（足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            const drawMetalLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
                H.drawRoundedLimb(ctx, hx, hy, kx, ky, 13, 10.2, isFront ? '#18181b' : '#09090b', '#000000');
                H.drawRoundedLimb(ctx, kx, ky, fx, fy, 10.5, 8.2, isFront ? '#27272a' : '#18181b', '#000000');
                // 膝の赤い破れ＆銀スタッズ
                ctx.fillStyle = '#e11d48';
                ctx.fillRect(kx - 4, ky - 2, 8, 3);
                // 厚底メタルブーツ（fy = -5 のとき底面 y = 0）
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#a1a1aa';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(fx - 9, fy - 7);
                ctx.lineTo(fx + 15, fy - 4);
                ctx.lineTo(fx + 21, fy + 5);
                ctx.lineTo(fx - 10, fy + 5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            };
            drawMetalLeg(hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
            drawMetalLeg(hipX + 10, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

            // 3. 胴体（スタッズ付き黒ライダース革ジャン＋銀の鎖ベルト）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 黒革ジャン
            const jktGrad = H.cGrad(ctx, 'hellshred_jkt', 'linear', [-22, -66, 22, 0], [
                [0, '#27272a'],
                [0.55, '#18181b'],
                [1, '#09090b']
            ]);
            ctx.fillStyle = jktGrad;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-22, -64);
            ctx.quadraticCurveTo(0, -70, 22, -64);
            ctx.lineTo(17, -2);
            ctx.lineTo(-17, -2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 赤いインナーV字＆銀の斜めジッパー
            ctx.fillStyle = '#991b1b';
            ctx.beginPath();
            ctx.moveTo(-7, -64); ctx.lineTo(8, -64); ctx.lineTo(2, -32);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(8, -60); ctx.lineTo(-6, -12);
            ctx.stroke();

            // 両肩のトゲスタッズ
            ctx.fillStyle = '#f8fafc';
            [-19, -13, 13, 19].forEach(sx => {
                ctx.beginPath();
                ctx.moveTo(sx - 2.5, -63);
                ctx.lineTo(sx, -73);
                ctx.lineTo(sx + 2.5, -63);
                ctx.closePath();
                ctx.fill();
            });

            // 腰の鎖ベルト（じゃらじゃら垂れる銀チェーン）
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-17, -6);
            ctx.quadraticCurveTo(0, 6, 17, -6);
            ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-5, -9, 10, 6);

            // 顔・コープスペイントの単一描画（二重描画ゼロ）
            state.drawFace(ctx, { x: 2, y: -69, scale: 0.98 });
            ctx.restore();

            // 4. 変形エレキギター（通常・攻撃時）＆前腕
            if (!isDead) {
                drawMetalGuitar(ctx, gtrX, gtrY, gtrRot, hot, t, false);
            }

            const rElb = H.solveIK(shX + 14, shY + 5, rHandX, rHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 14, shY + 5, rElb.jx, rElb.jy, 12, 9.8, '#27272a', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.5, 7.6, '#18181b', '#09090b');

            // 銀スタッズ付きリストバンド＆手
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(rHandX - 5, rHandY - 5, 10, 4);
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.arc(rHandX, rHandY, 5.8, 0, Math.PI * 2);
            ctx.fill();

            if (!isDead && fs === 'guard') {
                // ガード時：目の前に巨大な2段スタックアンプをドスンと出現させてガード！
                drawStackAmp(ctx, 42, 0, 42, 124, hot, t);
            }

            if (isDead) {
                // 倒れた体から片手でメロイックサイン（🤘）を掲げる！
                ctx.restore();
                ctx.save();
                ctx.translate(46, -42);
                ctx.fillStyle = '#f1f5f9';
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 1.5;
                // 握りこぶしベース
                ctx.beginPath();
                ctx.roundRect(-8, -6, 16, 14, 4);
                ctx.fill(); ctx.stroke();
                // 人差し指＆小指をピンと立てる🤘
                ctx.fillRect(-8, -20, 4.5, 15); ctx.strokeRect(-8, -20, 4.5, 15);
                ctx.fillRect(3.5, -19, 4.5, 14); ctx.strokeRect(3.5, -19, 4.5, 14);
                ctx.restore();

                // 足元に真っ二つに折れたギターが転がって火花＆煙！
                drawMetalGuitar(ctx, -38, -14, 0.15, hot, t, true);
            }

            ctx.restore();
        },

        /**
         * 固有飛び道具・音波エフェクト・巨大アンプ召喚・超必殺デスシャウトLIVE描画
         */
        drawEffect(ctx, effect, fighter) {
            const hot = (effect.data && effect.data.hot !== undefined) ? effect.data.hot : isOverheated(fighter);
            const pal = getMetalPalette(hot);
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 30);

            if (effect.kind === 'shredProjectile') {
                // 鋭いトゲ付き音符＆ギターピック弾
                const isPick = !!(effect.data && effect.data.isPick);
                ctx.save();
                ctx.rotate(f * 0.35);
                if (isPick) {
                    ctx.fillStyle = pal.main;
                    ctx.strokeStyle = pal.bright;
                    ctx.lineWidth = 2.0;
                    ctx.beginPath();
                    ctx.moveTo(16, 0);
                    ctx.quadraticCurveTo(4, -13, -12, -8);
                    ctx.quadraticCurveTo(-15, 0, -12, 8);
                    ctx.quadraticCurveTo(4, 13, 16, 0);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    // 稲妻マーク
                    ctx.strokeStyle = '#facc15';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(-4, -3); ctx.lineTo(4, 0); ctx.lineTo(0, 3);
                    ctx.stroke();
                } else {
                    // トゲ付きデスメタル音符（♪）
                    ctx.fillStyle = '#09090b';
                    ctx.strokeStyle = pal.main;
                    ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.ellipse(-4, 7, 10, 7, -0.35, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(4, 5);
                    ctx.lineTo(4, -16);
                    ctx.lineTo(18, -8);
                    ctx.lineTo(10, -2);
                    ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'headbangWave') {
                // 突進時の赤い音波リング
                const prog = f / maxL;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - prog);
                ctx.strokeStyle = pal.main;
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.ellipse(0, -85, 16 + prog * 34, 48 + prog * 24, 0, -Math.PI * 0.5, Math.PI * 0.5);
                ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'dropDCrack') {
                // ドロップD・地割れリフ：地面を這う赤い音波の亀裂＆噴き上がるイコライザー柱！
                const erupted = f >= 7;
                const alpha = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = alpha;

                // 地面の赤い音波クラック
                ctx.strokeStyle = pal.bright;
                ctx.lineWidth = 3.0;
                ctx.beginPath();
                ctx.moveTo(-58, -2);
                ctx.lineTo(-26, -12);
                ctx.lineTo(-4, -3);
                ctx.lineTo(22, -14);
                ctx.lineTo(58, -2);
                ctx.stroke();

                if (erupted) {
                    // イコライザー型の爆音火柱が下段からズドンと突き上げる！
                    const barCount = 5;
                    for (let b = 0; b < barCount; b++) {
                        const bx = -44 + b * 22;
                        const bh = (b === 2 ? 155 : (b === 1 || b === 3 ? 115 : 75)) * (hot ? 1.15 : 1.0);
                        ctx.fillStyle = pal.glow;
                        ctx.fillRect(bx - 10, -bh, 20, bh);
                        ctx.fillStyle = pal.main;
                        ctx.fillRect(bx - 7, -bh * 0.85, 14, bh * 0.85);
                        ctx.fillStyle = pal.bright;
                        ctx.fillRect(bx - 3, -bh * 0.55, 6, bh * 0.55);
                    }
                }
                ctx.restore();
            } else if (effect.kind === 'ampWallBlast') {
                // 崩し『爆音ハウリング・ウォール』：巨大アンプ召喚→極太音波衝撃波！
                const alpha = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                const blasting = f >= 8;
                ctx.save();
                ctx.globalAlpha = alpha;

                drawStackAmp(ctx, 0, 0, 56, 138, hot, blasting ? f : 0);

                if (blasting) {
                    const bp = (f - 8) / Math.max(1, maxL - 8);
                    // アンプ前面から極太の音波衝撃リングが3重でドーン！
                    for (let r = 0; r < 3; r++) {
                        const rx = 28 + bp * 155 + r * 26;
                        ctx.strokeStyle = r === 0 ? '#ffffff' : (r === 1 ? pal.bright : pal.main);
                        ctx.lineWidth = Math.max(1.5, 6.5 - r * 1.6);
                        ctx.beginPath();
                        ctx.ellipse(rx, -72, 18 + r * 10, 58 + bp * 32, 0, -Math.PI * 0.45, Math.PI * 0.45);
                        ctx.stroke();
                    }
                }
                ctx.restore();
            } else if (effect.kind === 'deathShoutLive') {
                // 超必殺『全壊アンプ・デスシャウトLIVE』（worldSpace）
                const vw = 900;
                const vh = 520;
                const gY = 456;
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                const isBoom = f >= 27;

                ctx.save();
                ctx.globalAlpha = fade;

                // ライブ暗転＆交差する赤いスポットライト
                ctx.fillStyle = 'rgba(9, 4, 12, 0.52)';
                ctx.fillRect(0, 0, vw, vh);

                const sweep = Math.sin(f * 0.22) * 140;
                for (let sp = 0; sp < 3; sp++) {
                    const topX = 160 + sp * 290;
                    ctx.fillStyle = sp === 1 ? 'rgba(250, 204, 21, 0.20)' : 'rgba(225, 29, 72, 0.24)';
                    ctx.beginPath();
                    ctx.moveTo(topX, 0);
                    ctx.lineTo(topX - 125 + sweep * (sp === 1 ? -1 : 1), gY);
                    ctx.lineTo(topX + 125 + sweep * (sp === 1 ? -1 : 1), gY);
                    ctx.closePath();
                    ctx.fill();
                }

                // 背後にそびえ立つ巨大アンプの壁（左右＆中央）
                const ampXs = [150, 260, 640, 750];
                for (let a = 0; a < ampXs.length; a++) {
                    drawStackAmp(ctx, ampXs[a], gY, 82, isBoom ? 145 : 195, true, f + a);
                }

                // ステージ床一面に激しく跳ねる炎のイコライザー波形
                const bars = 24;
                const barW = vw / bars;
                for (let b = 0; b < bars; b++) {
                    const waveH = (isBoom ? 160 : 85) * (0.35 + Math.abs(Math.sin(f * 0.45 + b * 0.65)) * 0.85);
                    ctx.fillStyle = b % 2 === 0 ? 'rgba(225, 29, 72, 0.48)' : 'rgba(249, 115, 22, 0.42)';
                    ctx.fillRect(b * barW + 3, gY - waveH, barW - 6, waveH);
                    ctx.fillStyle = '#fef08a';
                    ctx.fillRect(b * barW + 3, gY - waveH - 5, barW - 6, 4);
                }

                // 巨大ロックタイトルバナー
                ctx.save();
                ctx.font = '900 34px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.lineWidth = 6;
                ctx.strokeStyle = '#09090b';
                const label = isBoom ? '🎸💥 DEATH SHOUT!! アンプ全壊!! 💥🎸' : '🔥 HELL SHRED LIVE — GUITAR SOLO!! 🔥';
                ctx.strokeText(label, vw * 0.5, 92);
                ctx.fillStyle = isBoom ? '#fef08a' : '#fda4af';
                ctx.fillText(label, vw * 0.5, 92);
                ctx.restore();

                ctx.restore();
            } else if (effect.kind === 'overheatBurst') {
                const prog = f / maxL;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - prog);
                ctx.strokeStyle = '#ff1e42';
                ctx.lineWidth = 6 * (1 - prog);
                ctx.beginPath();
                ctx.arc(0, -90, 28 + prog * 115, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const hot = isOverheated(fighter);
            const pal = getMetalPalette(hot);
            const dir = fighter.facing || 1;

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                metalAudio.playPowerChug(moveKey, hot);
            } else if (moveKey === 'heavy') {
                // 音速シュレッド弾：高速ギター速弾きSE＋トゲ音符＆ピック3連射！
                metalAudio.playShredRun(hot);
                battleCtx.spawnCallout(hot ? '🎸🔥 爆速シュレッド連弾!!' : '🎸 音速シュレッド弾!!', fighter.x, fighter.y - 210, pal.bright);
                const shotCount = hot ? 4 : 3;
                for (let i = 0; i < shotCount; i++) {
                    battleCtx.spawnProjectile({
                        kind: 'shredProjectile',
                        delayFrames: 5 + i * 3,
                        y: fighter.y - 122 + (i % 2 === 0 ? -10 : 12),
                        speed: hot ? 16.2 : 14.2,
                        radius: 30,
                        hitHeight: 108,
                        damage: hot ? 34 : 39,
                        hitLevel: 'high',
                        data: { hot, isPick: i % 2 === 1 }
                    });
                }
            } else if (moveKey === 'fwdHeavy') {
                // スライド・ヘッドバング突進：ピックスクラッチ＆チョーキングSE＋音波トレイル
                metalAudio.playPickSlideBend(hot);
                battleCtx.spawnCallout('🤘 ギュイィィン!! ヘッドバング突進!!', fighter.x, fighter.y - 210, '#facc15');
                for (let w = 0; w < 3; w++) {
                    battleCtx.spawnEffect({
                        kind: 'headbangWave',
                        delayFrames: w * 3,
                        x: fighter.x,
                        y: fighter.y,
                        life: 14,
                        facing: dir,
                        data: { hot }
                    });
                }
            } else if (moveKey === 'lowHeavy') {
                // ドロップD・地割れリフ：重低音SE＋相手足元の赤い音波クラック＆イコライザー柱！
                metalAudio.playDropDRiff(hot);
                const rawDist = opponent ? Math.abs(opponent.x - fighter.x) : 165;
                const clampedDist = Math.max(70, Math.min(275, rawDist));
                const crackX = Math.max(battleCtx.STAGE_LEFT + 20, Math.min(battleCtx.STAGE_RIGHT - 20, fighter.x + dir * clampedDist));
                battleCtx.spawnCallout('🎸 ドロップD・地割れリフ!!', fighter.x, fighter.y - 205, pal.main);

                battleCtx.spawnEffect({
                    kind: 'dropDCrack',
                    x: crackX,
                    y: battleCtx.GROUND_Y,
                    life: 24,
                    facing: dir,
                    data: { hot, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 8 && fx.frame <= 15 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            if (Math.abs(opponent.x - fx.x) <= (hot ? 74 : 62) && (battleCtx.GROUND_Y - opponent.y) <= 135) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(10, 9);
                                ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 70, pal.bright, 18);
                                ctx2.resolveHit(opponent, {
                                    name: 'ドロップD・地割れリフ',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: hot ? 132 : 122,
                                    hitstun: 26,
                                    pushback: 15,
                                    launchVy: -11.5,
                                    meterGain: 19,
                                    hitLevel: 'low',
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                // 爆音ハウリング・ウォール：フィードバックSE＋巨大アンプ召喚＆極太音波ガードクラッシュ！
                metalAudio.playFeedbackBlast(hot);
                battleCtx.spawnCallout('🔊 爆音ハウリング・ウォール!!', fighter.x, fighter.y - 215, '#facc15');
                const ampX = Math.max(battleCtx.STAGE_LEFT + 25, Math.min(battleCtx.STAGE_RIGHT - 25, fighter.x + dir * 68));

                battleCtx.spawnEffect({
                    kind: 'ampWallBlast',
                    x: ampX,
                    y: battleCtx.GROUND_Y,
                    life: 26,
                    facing: dir,
                    data: { hot, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 10 && fx.frame <= 18 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const relX = (opponent.x - fx.x) * dir;
                            if (relX >= -25 && relX <= (hot ? 225 : 198) && (battleCtx.GROUND_Y - opponent.y) <= 150) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(13, 11);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, pal.bright, 22);
                                ctx2.spawnImpactRing(opponent.x, opponent.y - 95, pal.main, '#fef08a', 120, 6, 14);
                                ctx2.resolveHit(opponent, {
                                    name: '爆音ハウリング・ウォール',
                                    variant: 'special',
                                    baseType: 'special',
                                    damage: hot ? 166 : 154,
                                    hitstun: 28,
                                    pushback: 24,
                                    launchVy: -9.5,
                                    meterGain: 24,
                                    hitLevel: 'mid',
                                    isGuardBreak: true,
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'super') {
                // 超必殺『全壊アンプ・デスシャウトLIVE』：ツーバス＆ソロSE＋ステージ全体ライブ＆大爆発！
                metalAudio.playSuperMetalSolo(hot);
                battleCtx.flashScreen('#fda4af', 8);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout(
                    hot ? '🎸🔥 全壊アンプ・炎上デスシャウトLIVE!!' : '🎸🔊 全壊アンプ・デスシャウトLIVE!!',
                    fighter.x, fighter.y - 240, '#fef08a'
                );

                battleCtx.spawnEffect({
                    kind: 'deathShoutLive',
                    worldSpace: true,
                    x: 0,
                    y: 0,
                    life: 40,
                    facing: dir,
                    data: { hot },
                    onUpdate(fx, ctx2) {
                        const hitFrames = [7, 13, 19, 24, 29];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = (fx.frame === 29);
                            fighter.hasHit = true;
                            ctx2.shakeScreen(isFinal ? 22 : 9, isFinal ? 16 : 8);
                            if (isFinal) {
                                ctx2.flashScreen('#ffffff', 10);
                                ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#ff1e42', '#fef08a', 185, 8, 20);
                            } else {
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, pal.bright, 16);
                            }
                            ctx2.resolveHit(opponent, {
                                name: '全壊アンプ・デスシャウトLIVE',
                                variant: 'super',
                                baseType: 'super',
                                damage: isFinal ? (hot ? 168 : 148) : (hot ? 54 : 48),
                                hitstun: isFinal ? 42 : 14,
                                pushback: isFinal ? 34 : 5,
                                launchVy: isFinal ? -13.0 : -3.5,
                                meterGain: 0,
                                hitLevel: 'mid',
                                isSuper: isFinal,
                                isSuperIntermediate: !isFinal,
                                causesKnockdown: isFinal
                            });
                        }
                    }
                });
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            if (battleCtx && battleCtx.isBlocked) {
                // 巨大スタックアンプでガードした瞬間に重低音「ブンッ！」
                metalAudio.playAmpGuard();
                return;
            }
            const back = -(fighter.facing || 1);
            const cols = ['#e11d48', '#facc15', '#ffffff'];
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x,
                    y: fighter.y - 105 - (i % 3) * 20,
                    vx: back * (2.4 + (i % 3) * 1.3),
                    vy: -2.0 - (i % 3) * 1.0,
                    color: cols[i % 3],
                    size: 3.6,
                    life: 16
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const hot = isOverheated(fighter);
            const cs = fighter.customState || (fighter.customState = {});

            // 攻撃力倍率のリアルタイム同期（炎上LIVE中は1.14倍、練習モードでHP100%へ戻せば即復帰）
            const baseAtk = fighter.baseAtkMult || 1.12;
            fighter.atkMult = Number((baseAtk * (hot ? 1.14 : 1.0)).toFixed(3));

            if (cs.wasHot === undefined) {
                cs.wasHot = hot;
            } else if (hot && !cs.wasHot) {
                cs.wasHot = true;
                metalAudio.playOverheatIgnite();
                battleCtx.flashScreen('#ff1e42', 8);
                battleCtx.shakeScreen(14, 10);
                battleCtx.spawnEffect({
                    kind: 'overheatBurst',
                    x: fighter.x,
                    y: fighter.y,
                    life: 22,
                    facing: fighter.facing || 1
                });
                battleCtx.spawnCallout('🎸🔥 オーバーヒート・炎上LIVEモード (攻撃力1.14倍)!!', fighter.x, fighter.y - 230, '#fef08a');
            } else if (!hot && cs.wasHot) {
                cs.wasHot = false;
            }
        }
    });
})();
