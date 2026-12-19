'use strict';
/**
 * シナリオモード第1弾『神々の襲来』最終ボス＆クリア報酬キャラ：
 * 降臨神・アマテラス（高天原のヘッドライナー）(amaterasu)
 * - 解放条件：シナリオモード第1弾『神々の襲来 ― 高天原フェス大戦 ―』全5話クリアでプレイアブル解放！
 * - 見た目：長い漆黒の髪・額の紅珠・背後に回転する黄金の日輪（後光）・金×緋の豪華な着物羽織り・
 *   紅のワイドストリートパンツ＆黄金ハイカットスニーカー・片手に光る黄金マイク！
 *   足元に舞う紙吹雪＆ペンライトの光の中で歌い舞う太陽神ライブクイーン！
 * - 固有スキル①『神域のカリスマ（信仰ボルテージ＆太陽神アーマー）』：
 *   攻撃＆ヒットで背後の日輪と観客ボルテージが最大3段階まで増幅（攻撃最大+15%・紙吹雪＆光波強化）！
 *   さらにクールダウン付きの『太陽神の威厳アーマー』で軽打撃（80ダメ未満・非ダウン）ののけぞりを耐える！
 * - 固有スキル②『天岩戸・アンコール覚醒（HP40%以下ピンチ覚醒）』：
 *   発動時に一瞬だけ皆既日食のように暗転し、歓声と紙吹雪爆発と共に岩戸開き！
 *   紅蓮×黄金の二重日輪＆太陽炎オーラへ変貌（攻撃+15%・ゲージ自動回復・スポットライト2連落下！）
 * - 必殺技群：
 *   ・弱／連携：ソーラー・フロウ（マイク振り→黄金ビート波→シャウト衝撃波！）
 *   ・強：八咫鏡・乱反射レーザー（黄金ミラーボール展開・敵飛び道具を消去/反射＆3WAY黄金レーザー！）
 *   ・→＋強：日輪ステップ・アンセム（黄金スニーカー高速踏み込み＆紙吹雪・太陽衝撃波！）
 *   ・↓＋強：天照スポットライト（頭上ロックオン極太太陽光柱！覚醒時は2本連続落下！）
 *   ・崩：高天原コール（強制礼拝・黄金シャウト衝撃波でガード粉砕！）
 *   ・超必殺：神域フェス『天照大降臨』（「天照」朝焼けLEDスクリーン＆満員のペンライト客席＋紙吹雪＋極太太陽砲！）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    let _localAudioCtx = null;
    function getAudioCtx() {
        if (typeof sfx !== 'undefined' && sfx) {
            if (sfx.seEnabled === false) return null;
            if (typeof sfx.init === 'function' && !sfx.ctx) {
                try { sfx.init(); } catch (_) {}
            }
            if (sfx.ctx) {
                if (sfx.ctx.state === 'suspended') { try { sfx.ctx.resume(); } catch (_) {} }
                return sfx.ctx;
            }
        }
        if (typeof window === 'undefined') return null;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!_localAudioCtx) { try { _localAudioCtx = new AC(); } catch (_) { return null; } }
        if (_localAudioCtx.state === 'suspended') { try { _localAudioCtx.resume(); } catch (_) {} }
        return _localAudioCtx;
    }

    const amaterasuAudio = {
        // 黄金のライブチャイム＆シャウト和音
        playSolarChord(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = heavy ? [293.66, 440, 587.33, 880, 1174.66] : [392, 587.33, 784];
            freqs.forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i % 2 === 0 ? 'triangle' : 'sine';
                o.frequency.setValueAtTime(f, now + i * 0.015);
                o.frequency.exponentialRampToValueAtTime(f * 1.03, now + (heavy ? 0.48 : 0.22));
                g.gain.setValueAtTime(0.001, now + i * 0.015);
                g.gain.linearRampToValueAtTime(heavy ? 0.14 : 0.09, now + i * 0.015 + 0.015);
                g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.52 : 0.25));
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.015); o.stop(now + (heavy ? 0.56 : 0.28));
            });
        },
        // 八咫鏡・プリズム乱反射音
        playMirrorLaser() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [1320, 1760, 2200].forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(f, now + i * 0.03);
                o.frequency.exponentialRampToValueAtTime(f * 0.35, now + 0.26 + i * 0.03);
                g.gain.setValueAtTime(0.001, now + i * 0.03);
                g.gain.linearRampToValueAtTime(0.08, now + i * 0.03 + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.28 + i * 0.03);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.03); o.stop(now + 0.30 + i * 0.03);
            });
        },
        // スポットライト落下＆太陽光柱ドーン
        playSpotlightDrop() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(760, now);
            o.frequency.exponentialRampToValueAtTime(82, now + 0.34);
            g.gain.setValueAtTime(0.24, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.40);
        },
        // 天岩戸開き・アンコール爆発ファンファーレ
        playEncoreAwaken() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // 一瞬の低音日食 → 黄金ファンファーレ
            const sub = ac.createOscillator();
            const sg = ac.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(110, now);
            sub.frequency.exponentialRampToValueAtTime(48, now + 0.28);
            sg.gain.setValueAtTime(0.26, now);
            sg.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
            sub.connect(sg); sg.connect(ac.destination);
            sub.start(now); sub.stop(now + 0.34);

            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                const t0 = now + 0.16 + idx * 0.045;
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.001, t0);
                g.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.72);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.76);
            });
        },
        // 超必殺：神域フェス大歓声＋ソーラービーム
        playSolarFestivalSuper() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // 歓声風ノイズ＋重低音ビーム
            try {
                const dur = 0.95;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    const env = Math.sin((i / len) * Math.PI);
                    ch[i] = (Math.random() * 2 - 1) * env * 0.55;
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const filt = ac.createBiquadFilter();
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(980, now);
                filt.Q.setValueAtTime(1.4, now);
                const ng = ac.createGain();
                ng.gain.setValueAtTime(0.18, now);
                ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(filt); filt.connect(ng); ng.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.02);
            } catch (_) {}
            this.playSolarChord(true);
        }
    };

    function isEncoreAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.encoreAwakened);
    }

    function getFaithTier(fighter) {
        const faith = (fighter && fighter.customState && Number(fighter.customState.faith)) || 0;
        if (faith >= 100) return 3;
        if (faith >= 70) return 2;
        if (faith >= 35) return 1;
        return 0;
    }

    // 黄金の日輪（後光）描画（動画の象徴的モチーフ！）
    function drawSolarHalo(ctx, x, y, radius, t, tier, awakened) {
        ctx.save();
        ctx.translate(x, y);

        const pulse = 1 + Math.sin(t * 0.11) * (awakened ? 0.07 : 0.04);
        const r = radius * pulse * (1 + tier * 0.07) * (awakened ? 1.18 : 1.0);

        // 外側グロウ
        const gg = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.42);
        if (awakened) {
            gg.addColorStop(0, 'rgba(255, 248, 220, 0.72)');
            gg.addColorStop(0.45, 'rgba(251, 146, 60, 0.44)');
            gg.addColorStop(0.75, 'rgba(220, 38, 38, 0.26)');
            gg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
            gg.addColorStop(0, 'rgba(254, 249, 195, 0.65)');
            gg.addColorStop(0.55, 'rgba(250, 204, 21, 0.34)');
            gg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2);
        ctx.fill();

        // 回転する放射太陽光線（24本）
        ctx.save();
        ctx.rotate(t * (awakened ? 0.028 : 0.014));
        const rayCount = awakened ? 24 : 16;
        for (let i = 0; i < rayCount; i++) {
            const ang = (Math.PI * 2 * i) / rayCount;
            const longRay = (i % 2 === 0);
            const rIn = r * 0.72;
            const rOut = r * (longRay ? (awakened ? 1.38 : 1.24) : 1.04);
            ctx.fillStyle = longRay
                ? (awakened ? 'rgba(254, 240, 138, 0.88)' : 'rgba(253, 224, 71, 0.78)')
                : (awakened ? 'rgba(248, 113, 113, 0.75)' : 'rgba(245, 158, 11, 0.58)');
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang - 0.055) * rIn, Math.sin(ang - 0.055) * rIn);
            ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
            ctx.lineTo(Math.cos(ang + 0.055) * rIn, Math.sin(ang + 0.055) * rIn);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // 主日輪リング
        ctx.strokeStyle = awakened ? '#fef08a' : '#fde047';
        ctx.lineWidth = awakened ? 5.2 : 4.0;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2);
        ctx.stroke();

        // 内側装飾リング
        ctx.strokeStyle = awakened ? '#f97316' : '#f59e0b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();

        // 覚醒時は二重の紅蓮外輪
        if (awakened) {
            ctx.save();
            ctx.rotate(-t * 0.022);
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.82)';
            ctx.lineWidth = 3.0;
            ctx.setLineDash([12, 8]);
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.02, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        // 信仰レベル珠（tier 1..3で日輪上の宝珠が点灯）
        for (let k = 0; k < tier; k++) {
            const a = -Math.PI * 0.5 + (k - (tier - 1) * 0.5) * 0.55;
            const gx = Math.cos(a) * r * 0.80;
            const gy = Math.sin(a) * r * 0.80;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(gx, gy, 4.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        ctx.restore();
    }

    // 黄金ハンドマイク描画
    function drawSolarMic(ctx, x, y, angle, awakened) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        // グリップ
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-2.8, -2, 5.6, 17, 2);
        ctx.fill(); ctx.stroke();
        // 金リング
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-3.2, 1, 6.4, 2.5);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-2.5, 7, 5, 3);
        // 黄金グリルヘッド
        const mg = ctx.createRadialGradient(-1, -7, 1, 0, -6, 7);
        mg.addColorStop(0, '#ffffff');
        mg.addColorStop(0.5, awakened ? '#fb923c' : '#fde047');
        mg.addColorStop(1, '#b45309');
        ctx.fillStyle = mg;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, -6, 6.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // マイク光波リング
        ctx.strokeStyle = awakened ? 'rgba(251, 146, 60, 0.7)' : 'rgba(254, 240, 138, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, -6, 9.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // 八咫鏡（ミラーボール風黄金神鏡）描画
    function drawYataMirror(ctx, x, y, radius, t, awakened) {
        ctx.save();
        ctx.translate(x, y);
        const r = radius || 28;
        // 外側オーラ
        const og = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.7);
        og.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        og.addColorStop(0.45, awakened ? 'rgba(249, 115, 22, 0.55)' : 'rgba(250, 204, 21, 0.55)');
        og.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2); ctx.fill();

        // 八角・花形の金枠
        ctx.save();
        ctx.rotate(t * 0.14);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
            const a = (Math.PI * 2 * i) / 16;
            const rad = i % 2 === 0 ? r * 1.08 : r * 0.86;
            const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 鏡面（ミラーボール風プリズム格子）
        const mg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r * 0.78);
        mg.addColorStop(0, '#ffffff');
        mg.addColorStop(0.6, '#fef08a');
        mg.addColorStop(1, awakened ? '#f97316' : '#eab308');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.1;
        for (let k = -2; k <= 2; k++) {
            ctx.beginPath(); ctx.moveTo(-r * 0.7, k * r * 0.28); ctx.lineTo(r * 0.7, k * r * 0.28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(k * r * 0.28, -r * 0.7); ctx.lineTo(k * r * 0.28, r * 0.7); ctx.stroke();
        }
        ctx.restore();
        ctx.restore();
    }

    // 舞い散る紙吹雪（金・紅・白）
    function drawLiveConfetti(ctx, cx, cy, w, h, t, count) {
        const colors = ['#fde047', '#f59e0b', '#ef4444', '#ffffff', '#fb7185'];
        for (let i = 0; i < count; i++) {
            const seed = i * 97.3;
            const px = cx - w * 0.5 + (((seed * 13.7 + Math.sin(t * 0.06 + i) * 24 + t * (0.4 + (i % 3) * 0.25)) % w + w) % w);
            const py = cy - h * 0.5 + (((seed * 7.1 + t * (1.2 + (i % 4) * 0.45)) % h + h) % h);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(t * 0.12 + i * 0.9);
            ctx.fillStyle = colors[i % colors.length];
            ctx.globalAlpha = 0.72 + Math.sin(t * 0.15 + i) * 0.22;
            ctx.fillRect(-3.2, -1.6, 6.4, 3.2);
            ctx.restore();
        }
        ctx.globalAlpha = 1;
    }

    window.BABCharRegistry.register({
        id: 'amaterasu',
        name: '降臨神・アマテラス',
        title: '☀️ 高天原のヘッドライナー',
        type: 'boss',
        rawTypeLabel: '太陽神・信仰ボルテージ＆八咫鏡',
        color: '#f59e0b',
        subColor: '#fef08a',
        cardColorClass: 'text-amber-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオモード第1弾『神々の襲来』全5話クリアで解放',
        rumorHint: '神々の襲来シナリオ（必須キャラ4体集結で解禁）の最終話で降臨する太陽の歌姫。撃破すればプレイアブル解放されるらしい…',
        desc: '信仰日輪強化・太陽神アーマー・八咫鏡レーザー・天照スポットライト',
        summary: 'シナリオ第1弾『神々の襲来』最終ボス！背後の黄金日輪と紙吹雪が戦うほど輝き攻撃UP＋軽打撃耐性アーマーを持つ！八咫鏡で敵弾を打ち消しつつ3WAY乱反射、↓＋強で極太スポットライト照射！HP40%以下で皆既日食からの『天岩戸・アンコール覚醒』！',

        headRx: 17,
        headRy: 19,
        portraitScale: 0.92,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1460,
            atk: 1.22,
            speed: 6.2,
            cpuSpeed: 5.8,
            mtr: 1.24,
            jumpVy: -16.8,
            hpStep: 90,
            atkStep: 9,
            mtrStep: 10
        },

        moves: {
            light: {
                name: 'ソーラー・フロウ（マイクビート）',
                cmd: '弱（黄金音波の高速連撃!）',
                attr: 'high',
                damage: 58,
                range: 185,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 3.4, hitstun: 17, pushback: 10
            },
            light2: {
                name: 'サンライト・コール',
                attr: 'mid',
                damage: 66,
                range: 205,
                startup: 5, active: 6, recovery: 7
            },
            light3: {
                name: '高天原シャウト・フィニッシュ',
                attr: 'mid',
                damage: 98,
                range: 230,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '日輪ビート・クラッシュ',
                attr: 'mid',
                damage: 138,
                range: 245,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '八咫鏡・乱反射レーザー',
                cmd: '強（敵弾消去＆3WAY黄金レーザー!）',
                attr: 'high',
                damage: 132,
                range: 310,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '日輪ステップ・アンセム',
                cmd: '→＋強（黄金スニーカー突進＆太陽衝撃波!）',
                attr: 'mid',
                damage: 146,
                range: 265,
                startup: 9, active: 10, recovery: 13,
                lungeSpeed: 15.8, hitstun: 26, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: '天照スポットライト',
                cmd: '↓＋強（頭上ロックオン極太光柱!覚醒時2連）',
                attr: 'low',
                damage: 126,
                range: 370,
                startup: 10, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 26, pushback: 14,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '高天原コール（強制礼拝）',
                cmd: '崩しボタン（黄金シャウトでガード粉砕!）',
                attr: 'break',
                damage: 162,
                range: 265,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.5, hitstun: 30, pushback: 26,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '神域フェス『天照大降臨』',
                cmd: '超必殺（朝焼けLED＆満員ライブ太陽砲!!）',
                attr: 'super',
                damage: 350,
                range: 480,
                startup: 9, active: 26, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 36,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        createCustomState() {
            return {
                faith: 20,          // 信仰ボルテージ 0..100
                encoreAwakened: false,
                sunArmorCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.x || 0;
            const hy = headInfo.y || 0;
            const sc = headInfo.scale || 1;
            const awak = isEncoreAwakened(fighter);
            const t = (fighter && fighter.animTime) || 0;

            ctx.save();
            ctx.translate(hx, hy);
            ctx.scale(sc, sc);

            // ポートレート用のミニ日輪（キャラ選択・HUDで一目で太陽神とわかる！）
            if (sc <= 0.96) {
                drawSolarHalo(ctx, 0, -2, 22, t, getFaithTier(fighter), awak);
            }

            // 後ろ髪（漆黒ロングヘア＋紅紐飾り）
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-17, -8);
            ctx.quadraticCurveTo(-22, 10, -18, 28);
            ctx.lineTo(18, 28);
            ctx.quadraticCurveTo(22, 10, 17, -8);
            ctx.quadraticCurveTo(0, -25, -17, -8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 顔輪郭（明るく透明感のある肌）
            const fg = ctx.createLinearGradient(0, -16, 0, 18);
            fg.addColorStop(0, '#fff1e6');
            fg.addColorStop(1, '#f5d0b5');
            ctx.fillStyle = fg;
            ctx.strokeStyle = '#7c4728';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.ellipse(0, 1, 13.8, 15.8, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 額の紅珠（神聖な太陽紋・動画の特徴！）
            ctx.fillStyle = awak ? '#fef08a' : '#ef4444';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(0, -11.5);
            ctx.lineTo(2.4, -7.8);
            ctx.lineTo(0, -4.6);
            ctx.lineTo(-2.4, -7.8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 前髪（黒髪＋黄金の毛先ハイライト）
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(-15, -4);
            ctx.quadraticCurveTo(-14, -19, 0, -20);
            ctx.quadraticCurveTo(14, -19, 15, -4);
            ctx.lineTo(11, -9);
            ctx.lineTo(7, -3);
            ctx.lineTo(3, -10);
            ctx.lineTo(-1, -4);
            ctx.lineTo(-6, -10);
            ctx.lineTo(-10, -3);
            ctx.closePath();
            ctx.fill();
            // 金の髪飾り（左右の太陽かんざし）
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(-13, -10, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(13, -10, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 凛々しい眉＆鋭いカリスマアイ
            const isAtk = faceState === 'attack' || faceState === 'win';
            const isHit = faceState === 'hit' || faceState === 'ko';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-9.5, -3.8); ctx.lineTo(-2.8, isAtk ? -1.8 : -2.6);
            ctx.moveTo(9.5, -3.8);  ctx.lineTo(2.8, isAtk ? -1.8 : -2.6);
            ctx.stroke();

            if (isHit) {
                ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-8, -1); ctx.lineTo(-3, 3); ctx.moveTo(-3, -1); ctx.lineTo(-8, 3);
                ctx.moveTo(3, -1);  ctx.lineTo(8, 3);  ctx.moveTo(8, -1);  ctx.lineTo(3, 3);
                ctx.stroke();
            } else {
                [-5.8, 5.8].forEach(ex => {
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.ellipse(ex, 1.2, 3.7, 2.7, 0, 0, Math.PI * 2); ctx.fill();
                    // 黄金〜緋色の瞳
                    ctx.fillStyle = awak ? '#ef4444' : '#d97706';
                    ctx.beginPath(); ctx.arc(ex + 0.4, 1.2, 2.2, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = awak ? '#fef08a' : '#18181b';
                    ctx.beginPath(); ctx.arc(ex + 0.4, 1.2, 1.0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 0.6, 0.2, 0.85, 0, Math.PI * 2); ctx.fill();
                    // 紅アイライン
                    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.1;
                    ctx.beginPath(); ctx.moveTo(ex - 4, 0.2); ctx.quadraticCurveTo(ex, -1.8, ex + 4.2, 0.4); ctx.stroke();
                });
            }

            // 口（攻撃中はマイクに向かって堂々シャウト、通常は余裕のカリスマ笑み）
            if (isAtk) {
                ctx.fillStyle = '#991b1b';
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.ellipse(0.5, 9.2, 4.4, 3.2, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            } else if (isHit) {
                ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(0, 10.5, 3, Math.PI, 0); ctx.stroke();
            } else {
                ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(-4, 8.2);
                ctx.quadraticCurveTo(0.5, 11.4, 5, 7.8);
                ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkType = (fighter && fighter.attackType) || '';
            const atkVar = (fighter && fighter.attackVariant) || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isEncoreAwakened(fighter);
            const tier = getFaithTier(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -14);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 76);
            }

            const bounce = pose === 'ko' ? 0 : Math.sin(t * 0.14) * 2.5;
            let hipX = 0;
            let hipY = pose === 'crouch' ? -62 : (-82 + bounce);
            let torsoLean = pose === 'walk' ? 0.08 : (pose === 'attack' ? 0.12 : 0.02);

            // 脚（ゴツめ黄金スニーカーでどっしり＆リズム感のある立ち姿）
            const walkSw = pose === 'walk' ? Math.sin(t * 0.28) * 16 : 0;
            let lFootX = -20 + walkSw, lFootY = 0;
            let rFootX = 22 - walkSw, rFootY = 0;
            if (pose === 'jump') { lFootX = -16; lFootY = -12; rFootX = 18; rFootY = -6; }
            if (pose === 'crouch') { lFootX = -22; rFootX = 24; }

            // 腕（前手＝黄金マイクを構える／後ろ手＝観客を煽る・後ろ曲げIK固定で破綻ゼロ！）
            let lHandX = -24, lHandY = hipY - 30 + bounce;
            let rHandX = 22, rHandY = hipY - 38 + bounce;
            let micAngle = -0.35;

            if (pose === 'guard') {
                rHandX = 18; rHandY = hipY - 46;
                lHandX = 6;  lHandY = hipY - 34;
                micAngle = -0.15;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 16) ? 1 : 0.35;
                if (atkType === 'super' || atkVar === 'lowHeavy') {
                    // マイクを天へ掲げてスポットライト＆フェス召喚！
                    rHandX = 26 + ext * 16;
                    rHandY = hipY - 62 - ext * 26;
                    lHandX = -26 - ext * 10;
                    lHandY = hipY - 44 - ext * 16;
                    micAngle = -0.75;
                } else if (atkVar === 'heavy' || atkType === 'special') {
                    // マイクを口元へ近づけてシャウト＆八咫鏡展開！
                    rHandX = 18 + ext * 14;
                    rHandY = hipY - 54;
                    lHandX = 14 + ext * 24;
                    lHandY = hipY - 36;
                    micAngle = -0.95;
                } else {
                    // ソーラー・フロウ＆突進ステップ
                    rHandX = 24 + ext * 38;
                    rHandY = hipY - 40 - ext * 8;
                    lHandX = -22 - ext * 12;
                    lHandY = hipY - 26;
                    micAngle = 0.25;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 52, shY = hipY - cosT * 52;

            // ① 背後：黄金の日輪（後光）＆足元のライブ紙吹雪！
            if (pose !== 'ko') {
                drawSolarHalo(ctx, shX - 4, shY - 12, 54, t, tier, awak);
                // 足元のライブスポット円＆紙吹雪
                const sg = ctx.createRadialGradient(0, 0, 6, 0, 0, awak ? 76 : 56);
                sg.addColorStop(0, awak ? 'rgba(254, 240, 138, 0.45)' : 'rgba(253, 224, 71, 0.34)');
                sg.addColorStop(0.65, awak ? 'rgba(239, 68, 68, 0.22)' : 'rgba(245, 158, 11, 0.14)');
                sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = sg;
                ctx.beginPath(); ctx.ellipse(0, 0, awak ? 76 : 56, 13, 0, 0, Math.PI * 2); ctx.fill();
                drawLiveConfetti(ctx, 0, -96, 145, 185, t, awak ? 16 : (8 + tier * 2));
            }

            // ② 後ろになびく漆黒ロングヘア（背面レイヤー）
            ctx.save();
            ctx.translate(shX, shY);
            const hairWave = Math.sin(t * 0.12) * 6;
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-12, -14);
            ctx.quadraticCurveTo(-28 + hairWave * 0.5, 22, -24 + hairWave, 66);
            ctx.quadraticCurveTo(-4, 74, 14 + hairWave * 0.6, 62);
            ctx.quadraticCurveTo(18, 20, 12, -14);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 髪の黄金インナーメッシュ
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-14, 10); ctx.quadraticCurveTo(-20 + hairWave * 0.7, 38, -16 + hairWave, 62);
            ctx.stroke();
            ctx.restore();

            // ③ 後ろ腕（着物袖つき・後ろ曲げIK固定で関節破綻ゼロ！）
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 27, 27, 1, 'backArm');
            // 後ろ着物袖（金×緋）
            ctx.fillStyle = '#b91c1c';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(shX - 11, shY + 2);
            ctx.lineTo(lElb.jx - 4, lElb.jy - 4);
            ctx.lineTo(lElb.jx - 10, lElb.jy + 16);
            ctx.lineTo(shX - 16, shY + 24);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 6.2, 5.2, '#e6bda0', '#7c4728');
            ctx.fillStyle = '#e6bda0';
            ctx.beginPath(); ctx.arc(lHandX, lHandY, 5.2, 0, Math.PI * 2); ctx.fill();

            // ④ ダボッとした紅ストリートワイドパンツ＆ゴツめ黄金ハイカットスニーカー
            const lKnee = H.solveIK(hipX - 8, hipY, lFootX, lFootY - 12, 42, 42, 1, 'leg');
            const rKnee = H.solveIK(hipX + 8, hipY, rFootX, rFootY - 12, 42, 42, 1, 'leg');
            const drawWideLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
                const pantCol = isFront ? '#dc2626' : '#991b1b';
                const trimCol = isFront ? '#facc15' : '#ca8a04';
                H.drawRoundedLimb(ctx, hx, hy, kx, ky, 15.5, 14.5, pantCol, '#450a0a');
                H.drawRoundedLimb(ctx, kx, ky, fx, fy - 10, 15.0, 13.5, pantCol, '#450a0a');
                // サイドの金色ライン
                ctx.strokeStyle = trimCol; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.moveTo(hx, hy + 4); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy - 12); ctx.stroke();
                // ゴツめ黄金ハイカットスニーカー（動画の印象的な足元！）
                ctx.save();
                ctx.translate(fx, fy);
                ctx.fillStyle = isFront ? '#facc15' : '#ca8a04';
                ctx.strokeStyle = '#78350f';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.roundRect(-12, -16, 29, 13, 4);
                ctx.fill(); ctx.stroke();
                // 厚底ホワイト×緋ソール
                ctx.fillStyle = '#fffbeb';
                ctx.fillRect(-13, -5, 31, 5);
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(-9, -12, 14, 4);
                ctx.restore();
            };
            drawWideLeg(hipX - 8, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
            drawWideLeg(hipX + 8, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

            // ⑤ 胴体（豪華な金×緋の着物羽織り＋黒インナー＋金帯）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 黒×紅のストリートインナー
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(-14, -52, 28, 48, 6);
            ctx.fill(); ctx.stroke();

            // 豪華な金×緋色の着物羽織り（左右が開いたストリート着こなし）
            const haoriG = H.cGrad(ctx, 'ama_haori', 'linear', [-18, -56, 18, 8], [
                [0, '#fde047'], [0.35, '#f59e0b'], [0.75, '#dc2626'], [1, '#7f1d1d']
            ]);
            ctx.fillStyle = haoriG;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.7;
            // 左身頃
            ctx.beginPath();
            ctx.moveTo(-16, -54); ctx.lineTo(-4, -54);
            ctx.lineTo(-6, 10);   ctx.lineTo(-22, 6);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 右身頃
            ctx.beginPath();
            ctx.moveTo(4, -54);  ctx.lineTo(16, -54);
            ctx.lineTo(22, 6);   ctx.lineTo(6, 10);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 金色の太陽帯＆緋の帯締めタッセル
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(-16, -15, 32, 12, 3);
            ctx.fill(); ctx.stroke();
            // 太陽紋バックル
            ctx.fillStyle = awak ? '#ef4444' : '#ffffff';
            ctx.beginPath(); ctx.arc(0, -9, 3.8, 0, Math.PI * 2); ctx.fill();
            // 揺れる紅の帯紐
            const cordSw = Math.sin(t * 0.16) * 4;
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-4, -3); ctx.quadraticCurveTo(-8 + cordSw, 14, -10 + cordSw, 26); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(4, -3);  ctx.quadraticCurveTo(8 + cordSw, 14, 11 + cordSw, 25); ctx.stroke();

            // ⑥ 頭部（drawFace呼び出し）
            ctx.save();
            ctx.translate(1, -67);
            ctx.rotate(pose === 'attack' ? -0.06 : Math.sin(t * 0.08) * 0.04);
            state.drawFace(ctx, { x: 0, y: 0, scale: 1.04 });
            ctx.restore();
            ctx.restore();

            // ⑦ 前腕（豪華な金×緋の振袖＋黄金マイク！）
            const rElb = H.solveIK(shX + 10, shY + 5, rHandX, rHandY, 27, 27, 1, 'arm');
            // 振袖（大きく翻る金縁の緋袖）
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(shX + 10, shY + 2);
            ctx.lineTo(rElb.jx + 4, rElb.jy - 4);
            ctx.lineTo(rElb.jx - 2, rElb.jy + 22);
            ctx.lineTo(shX + 2, shY + 26);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 袖の太陽刺繍ドット
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc((shX + rElb.jx) * 0.5 + 2, (shY + rElb.jy) * 0.5 + 11, 3.2, 0, Math.PI * 2); ctx.fill();

            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 6.4, 5.4, '#f5d0b5', '#7c4728');
            // 黄金ハンドマイク
            drawSolarMic(ctx, rHandX + 2, rHandY - 2, micAngle, awak);
            ctx.fillStyle = '#f5d0b5';
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 5.2, 0, Math.PI * 2); ctx.fill();

            // 攻撃時の黄金音波エフェクト（マイク先端から放射）
            if (pose === 'attack' && af >= 3 && af <= 16) {
                const waveR = 14 + af * 3.0;
                ctx.strokeStyle = awak ? 'rgba(251, 146, 60, 0.85)' : 'rgba(254, 240, 138, 0.85)';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.arc(rHandX + 12, rHandY - 8, waveR, -0.8, 0.8);
                ctx.stroke();
            }

            // 頭上の信仰ボルテージ＆アンコール覚醒バッジ（反転補正）
            if (pose !== 'ko' && (awak || tier >= 1)) {
                ctx.save();
                ctx.translate(hipX, hipY - 122);
                if (facingDir < 0) ctx.scale(-1, 1);
                const label = awak ? '☀️🔥 ENCORE AWAKENED' : `☀️ 信仰LV.${tier} (+${tier * 5}%)`;
                const bw = awak ? 136 : 108;
                ctx.fillStyle = awak ? 'rgba(69, 10, 10, 0.92)' : 'rgba(24, 16, 4, 0.88)';
                ctx.strokeStyle = awak ? '#f97316' : '#facc15';
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.8px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(label, 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'yataMirror') {
                const sc = Math.min(1, f / 4) * (effect.life < 6 ? effect.life / 6 : 1);
                drawYataMirror(ctx, 0, 0, 28 * sc, f, awak);
            } else if (effect.kind === 'solarLaserProj') {
                const ang = Math.atan2(effect.vy || 0, effect.vx || 1);
                ctx.save();
                ctx.rotate(ang);
                const lg = ctx.createLinearGradient(-34, 0, 22, 0);
                lg.addColorStop(0, 'rgba(250, 204, 21, 0)');
                lg.addColorStop(0.55, awak ? '#f97316' : '#facc15');
                lg.addColorStop(1, '#ffffff');
                ctx.fillStyle = lg;
                ctx.beginPath();
                ctx.ellipse(-4, 0, 32, 7.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(16, 0, 5.5, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            } else if (effect.kind === 'solarSpotlight') {
                // 頭上から極太スポットライト光柱が照射！
                const lockPhase = f < 9;
                const gY = effect.y;
                if (lockPhase) {
                    const p = f / 9;
                    ctx.strokeStyle = awak ? '#f97316' : '#fde047';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.ellipse(effect.x, gY - 4, 62 * (1.25 - p * 0.3), 14, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
                    ctx.fill();
                } else {
                    const fade = Math.max(0, 1 - (f - 9) / 18);
                    const beamW = (awak ? 116 : 94) * (0.85 + fade * 0.25);
                    const bg = ctx.createLinearGradient(effect.x - beamW * 0.5, 0, effect.x + beamW * 0.5, 0);
                    bg.addColorStop(0, 'rgba(245, 158, 11, 0)');
                    bg.addColorStop(0.25, awak ? `rgba(249, 115, 22, ${(0.75 * fade).toFixed(2)})` : `rgba(250, 204, 21, ${(0.72 * fade).toFixed(2)})`);
                    bg.addColorStop(0.5, `rgba(255, 255, 255, ${(0.95 * fade).toFixed(2)})`);
                    bg.addColorStop(0.75, awak ? `rgba(249, 115, 22, ${(0.75 * fade).toFixed(2)})` : `rgba(250, 204, 21, ${(0.72 * fade).toFixed(2)})`);
                    bg.addColorStop(1, 'rgba(245, 158, 11, 0)');
                    ctx.fillStyle = bg;
                    ctx.fillRect(effect.x - beamW * 0.5, 0, beamW, gY + 12);
                    // 地面爆発リング
                    ctx.strokeStyle = `rgba(254, 240, 138, ${fade.toFixed(2)})`;
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.ellipse(effect.x, gY - 4, beamW * 0.72, 18, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
            } else if (effect.kind === 'amaterasuEclipse') {
                // 天岩戸開き：一瞬の皆既日食暗転 → 黄金爆発！
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 500;
                const p = f / 36;
                if (p < 0.45) {
                    const a = Math.sin((p / 0.45) * Math.PI) * 0.82;
                    ctx.fillStyle = `rgba(5, 4, 12, ${a.toFixed(2)})`;
                    ctx.fillRect(0, 0, W, Ht);
                    // 中央の皆既日食リング
                    ctx.strokeStyle = '#fef08a';
                    ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.arc(W * 0.5, Ht * 0.36, 56, 0, Math.PI * 2); ctx.stroke();
                    ctx.fillStyle = '#020617';
                    ctx.beginPath(); ctx.arc(W * 0.5, Ht * 0.36, 52, 0, Math.PI * 2); ctx.fill();
                } else {
                    const burst = 1 - (p - 0.45) / 0.55;
                    ctx.fillStyle = `rgba(254, 240, 138, ${(burst * 0.48).toFixed(2)})`;
                    ctx.fillRect(0, 0, W, Ht);
                    drawLiveConfetti(ctx, W * 0.5, Ht * 0.5, W, Ht, f * 2, 34);
                }
            } else if (effect.kind === 'amaterasuFestivalSuper') {
                // 超必殺：動画の「朝焼けLED『天照』＋満員のペンライト客席＋紙吹雪＋極太太陽砲」を再現！
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 500;
                const p = f / 56;
                const alpha = p < 0.12 ? (p / 0.12) : (p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1);
                const dir = effect.facing || 1;
                const sx = effect.data ? effect.data.startX : W * 0.3;
                const sy = effect.data ? effect.data.startY : Ht * 0.62;

                ctx.save();
                ctx.globalAlpha = alpha;

                // 朝焼けライブLED背景幕
                const sky = ctx.createLinearGradient(0, 0, 0, Ht);
                sky.addColorStop(0, 'rgba(45, 10, 10, 0.86)');
                sky.addColorStop(0.45, 'rgba(180, 50, 12, 0.72)');
                sky.addColorStop(0.82, 'rgba(251, 146, 60, 0.62)');
                sky.addColorStop(1, 'rgba(15, 5, 5, 0.90)');
                ctx.fillStyle = sky;
                ctx.fillRect(0, 0, W, Ht);

                // 背景の巨大LED日輪＆「天照」ロゴ
                drawSolarHalo(ctx, W * 0.5, Ht * 0.34, 108, f * 1.4, 3, true);
                ctx.font = '900 84px "Noto Serif JP", "Yu Mincho", serif';
                ctx.fillStyle = 'rgba(255, 251, 235, 0.24)';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('天 照', W * 0.5, Ht * 0.34);

                // 下部の満員観客シルエット＆揺れるペンライトの海！
                ctx.fillStyle = 'rgba(12, 6, 10, 0.88)';
                ctx.fillRect(0, Ht - 64, W, 64);
                for (let c = 0; c < 34; c++) {
                    const cx = (c + 0.5) * (W / 34);
                    const sway = Math.sin(f * 0.32 + c * 0.7) * 9;
                    const penCol = (c % 3 === 0) ? '#fde047' : ((c % 3 === 1) ? '#fb923c' : '#f43f5e');
                    // 観客の頭
                    ctx.fillStyle = '#09090b';
                    ctx.beginPath(); ctx.arc(cx, Ht - 46 + (c % 3) * 5, 11, 0, Math.PI * 2); ctx.fill();
                    // ペンライト光棒
                    ctx.strokeStyle = penCol;
                    ctx.lineWidth = 3.2;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(cx + 4, Ht - 52);
                    ctx.lineTo(cx + 4 + sway, Ht - 78 - (c % 2) * 8);
                    ctx.stroke();
                }

                // 紙吹雪の嵐
                drawLiveConfetti(ctx, W * 0.5, Ht * 0.45, W, Ht * 0.85, f * 2.2, 42);

                // 極太ソーラー・アンセム光線（f >= 10 で発射！）
                if (f >= 10 && f <= 46) {
                    const bp = (f - 10) / 36;
                    const beamH = (96 + Math.sin(f * 0.65) * 16) * (bp > 0.8 ? (1 - bp) / 0.2 : 1);
                    const bx0 = sx;
                    const bx1 = dir > 0 ? W + 40 : -40;
                    const bg = ctx.createLinearGradient(0, sy - beamH * 0.6, 0, sy + beamH * 0.6);
                    bg.addColorStop(0, 'rgba(239, 68, 68, 0)');
                    bg.addColorStop(0.22, 'rgba(251, 146, 60, 0.88)');
                    bg.addColorStop(0.5, '#ffffff');
                    bg.addColorStop(0.78, 'rgba(250, 204, 21, 0.88)');
                    bg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                    ctx.fillStyle = bg;
                    ctx.fillRect(Math.min(bx0, bx1), sy - beamH * 0.6, Math.abs(bx1 - bx0), beamH * 1.2);

                    // 発射口の日輪フレア
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(bx0, sy, beamH * 0.52, 0, Math.PI * 2); ctx.fill();
                }

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isEncoreAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { faith: 20, encoreAwakened: false, sunArmorCd: 0 });
            cs.faith = Math.min(100, (cs.faith || 0) + 6);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                amaterasuAudio.playSolarChord(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('☀️ 高天原シャウト!!', fighter.x, fighter.y - 210, '#fde047');
                }
            } else if (moveKey === 'heavy') {
                // 強：八咫鏡・乱反射レーザー（敵飛び道具消去/反射＋3WAY黄金レーザー！）
                amaterasuAudio.playMirrorLaser();
                battleCtx.spawnCallout('🪞✨ 八咫鏡・乱反射レーザー!!', fighter.x, fighter.y - 215, '#fde047');

                const mirrorX = fighter.x + dir * 68;
                const mirrorY = fighter.y - 110;
                battleCtx.spawnEffect({
                    kind: 'yataMirror',
                    x: mirrorX,
                    y: mirrorY,
                    life: 24,
                    data: { awak },
                    onUpdate(fx, ctx2) {
                        // 周囲の敵アドオン飛び道具を八咫鏡で消去＆反射！
                        if (typeof BABCharRegistry !== 'undefined' && typeof BABCharRegistry.getEffects === 'function') {
                            const list = BABCharRegistry.getEffects();
                            for (let i = 0; i < list.length; i++) {
                                const ef = list[i];
                                if (!ef || !ef.isProjectile || ef.owner === fighter || (ef.data && ef.data._reflectedByYata)) continue;
                                if (Math.abs(ef.x - fx.x) <= 78 && Math.abs(ef.y - fx.y) <= 105) {
                                    const origOwner = ef.owner;
                                    ef.owner = fighter;
                                    ef.target = origOwner;
                                    ef.facing = dir;
                                    ef.vx = dir * Math.max(17, Math.abs(ef.vx || 12) * 1.35);
                                    ef.vy = 0;
                                    ef.life = Math.max(ef.life, 40);
                                    ef.data = Object.assign({}, ef.data || {}, { _reflectedByYata: true });
                                    ctx2.spawnImpactRing(ef.x, ef.y, '#fef08a', '#ffffff', 90, 5, 12);
                                    ctx2.spawnCallout('🪞 八咫鏡反射!!', fx.x, fx.y - 60, '#fef08a');
                                }
                            }
                        }
                    }
                });

                // 3WAY黄金反射レーザー射出
                const rays = [
                    { delay: 5,  vy: -2.2, spd: 16.5, dmg: 52, level: 'high' },
                    { delay: 8,  vy: 0,    spd: 18.2, dmg: 64, level: 'mid'  },
                    { delay: 11, vy: 2.0,  spd: 16.5, dmg: 52, level: 'low'  }
                ];
                rays.forEach(r => {
                    battleCtx.spawnProjectile({
                        kind: 'solarLaserProj',
                        name: '八咫鏡・乱反射レーザー',
                        x: mirrorX,
                        y: mirrorY,
                        delayFrames: r.delay,
                        speed: awak ? r.spd * 1.12 : r.spd,
                        vy: r.vy,
                        radius: 28,
                        hitHeight: 92,
                        damage: awak ? Math.round(r.dmg * 1.1) : r.dmg,
                        hitLevel: r.level,
                        causesKnockdown: awak && r.vy === 0,
                        data: { awak }
                    });
                });
            } else if (moveKey === 'fwdHeavy') {
                amaterasuAudio.playSolarChord(true);
                battleCtx.spawnCallout('👟☀️ 日輪ステップ・アンセム!!', fighter.x, fighter.y - 210, '#fb923c');
                battleCtx.spawnImpactRing(fighter.x + dir * 24, fighter.y - 30, '#fde047', '#ef4444', 110, 5, 14);
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：天照スポットライト（頭上から極太光柱！覚醒時は2連落下！）
                amaterasuAudio.playSpotlightDrop();
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 220);
                const deltaX = Math.max(-50, Math.min(390, (rawTargetX - fighter.x) * dir));
                const spotX1 = Math.max(battleCtx.STAGE_LEFT + 36, Math.min(battleCtx.STAGE_RIGHT - 36, fighter.x + dir * Math.max(95, deltaX)));
                battleCtx.spawnCallout(awak ? '☀️✨ 天照ツインスポットライト!!' : '☀️ 天照スポットライト!!', spotX1, battleCtx.GROUND_Y - 235, '#fef08a');

                const spawnPillar = (px, delayF) => {
                    battleCtx.spawnEffect({
                        kind: 'solarSpotlight',
                        x: px,
                        y: battleCtx.GROUND_Y,
                        delayFrames: delayF,
                        life: 28,
                        worldSpace: true,
                        data: { awak, hitDone: false },
                        onUpdate(fx, ctx2) {
                            if (fx.frame === 9 && fx.data && !fx.data.hitDone) {
                                amaterasuAudio.playSpotlightDrop();
                                ctx2.shakeScreen(12, 10);
                                ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 10, '#fde047', '#ffffff', 140, 6, 14);
                                if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                    if (Math.abs(opponent.x - fx.x) <= (awak ? 88 : 74)) {
                                        fx.data.hitDone = true;
                                        fighter.hasHit = true;
                                        ctx2.spawnHitSparks(opponent.x, opponent.y - 90, '#fde047', 20);
                                        ctx2.resolveHit(opponent, {
                                            name: '天照スポットライト',
                                            variant: 'lowHeavy',
                                            baseType: 'heavy',
                                            damage: awak ? 112 : 126,
                                            hitstun: 26,
                                            pushback: 14,
                                            launchVy: -9.5,
                                            meterGain: 15,
                                            hitLevel: 'low',
                                            causesKnockdown: true
                                        });
                                    }
                                }
                            }
                        }
                    });
                };
                spawnPillar(spotX1, 0);
                if (awak) {
                    const spotX2 = Math.max(battleCtx.STAGE_LEFT + 36, Math.min(battleCtx.STAGE_RIGHT - 36, spotX1 + dir * 92));
                    spawnPillar(spotX2, 11);
                }
            } else if (moveKey === 'special') {
                amaterasuAudio.playSolarChord(true);
                battleCtx.spawnCallout('🎤💥 声出せーッ!! 高天原コール!!', fighter.x, fighter.y - 215, '#fde047');
                battleCtx.spawnImpactRing(fighter.x + dir * 40, fighter.y - 105, '#fde047', '#f97316', 145, 6, 15);
            } else if (moveKey === 'super') {
                // 超必殺：神域フェス『天照大降臨』
                amaterasuAudio.playSolarFestivalSuper();
                battleCtx.flashScreen('#fef08a', 14);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnCallout('☀️🎤 神域フェス『天照大降臨』!!', fighter.x, fighter.y - 230, '#fef08a');

                const startX = fighter.x + dir * 44;
                const startY = fighter.y - 108;
                battleCtx.spawnEffect({
                    kind: 'amaterasuFestivalSuper',
                    x: fighter.x,
                    y: fighter.y,
                    facing: dir,
                    life: 56,
                    worldSpace: true,
                    data: { startX, startY, hitTicks: 0 },
                    onUpdate(fx, ctx2) {
                        // 12, 18, 24, 30, 38フレームで多段ソーラー・アンセム光線＋最終大爆発！
                        const hitFrames = [12, 18, 24, 30, 38];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -35 && Math.abs(opponent.x - fighter.x) <= 560;
                            if (inFront) {
                                const isFinal = (fx.frame === 38);
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 18 : 7, isFinal ? 15 : 6);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, isFinal ? '#ffffff' : '#fde047', isFinal ? 28 : 14);
                                if (isFinal) {
                                    ctx2.flashScreen('#fef08a', 10);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 90, '#fde047', '#ef4444', 200, 8, 18);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '神域フェス『天照大降臨』',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 132 : 118) : (awak ? 62 : 56),
                                    hitstun: isFinal ? 46 : 22,
                                    pushback: isFinal ? 36 : 5,
                                    launchVy: isFinal ? -12.5 : -2.5,
                                    meterGain: 0,
                                    hitLevel: 'mid',
                                    isSuper: true,
                                    isSuperIntermediate: !isFinal,
                                    causesKnockdown: isFinal
                                });
                            }
                        }
                    }
                });
            }
        },

        onHit(fighter, opponent, damage, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { faith: 20, encoreAwakened: false, sunArmorCd: 0 });
            const prevTier = getFaithTier(fighter);
            cs.faith = Math.min(100, (cs.faith || 0) + 12);
            const nextTier = getFaithTier(fighter);
            if (nextTier > prevTier) {
                amaterasuAudio.playSolarChord(false);
                battleCtx.spawnCallout(`☀️ 信仰ボルテージ LV.${nextTier}!!`, fighter.x, fighter.y - 220, '#fef08a');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { faith: 20, encoreAwakened: false, sunArmorCd: 0 });
            if (cs.sunArmorCd > 0) cs.sunArmorCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『天岩戸・アンコール覚醒』発動！
            if (!cs.encoreAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.encoreAwakened = true;
                cs.faith = 100;
                amaterasuAudio.playEncoreAwaken();
                battleCtx.flashScreen('#020617', 8);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnCallout('🌑➔☀️ 天岩戸開き・アンコール覚醒!!', fighter.x, fighter.y - 235, '#fef08a');
                battleCtx.spawnEffect({
                    kind: 'amaterasuEclipse',
                    x: fighter.x,
                    y: fighter.y,
                    life: 36,
                    worldSpace: true
                });
            }

            // トレーニングでHP100%へ戻した場合は覚醒リセット
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.encoreAwakened) {
                cs.encoreAwakened = false;
                cs.faith = 20;
            }

            const baseAtk = (fighter.baseAtkMult || 1.22);
            const tierBonus = getFaithTier(fighter) * 0.05;
            const encoreBonus = cs.encoreAwakened ? 0.15 : 0;
            fighter.atkMult = Number((baseAtk * (1 + tierBonus + encoreBonus)).toFixed(3));

            // 覚醒中はゲージ自動増加
            if (cs.encoreAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.095);
            }
        }
    });
})();
