'use strict';
/**
 * 新プレイアブルキャラクター：ゆるキャラの皮を被った災厄「モフモフ様」(mofumofu)
 * - HP > 50%：パステルピンク＆白の超キュートなご当地ウサギ系ゆるキャラ（ハート・花びら・可愛いSE）
 * - HP <= 50%：『チャック破損モード』背中のジッパーが開き、異形の黒い腕とギョロ目が覗く（攻撃力1.13倍・不協和オルゴールSE）
 * - 超必殺技が2種類に変化!!
 *   1. HP > 30%：『ご当地PR大行進！』— 紙吹雪とハートの中で巨大化して転がるポップな突撃（基礎330）
 *   2. HP <= 30%：『中の人、脱皮解禁』— 着ぐるみの頭がゴロンと転がり落ち、中から真っ黒な無数の目と触手の本体が画面いっぱいに溢れ出して捕食する超高火力ホラー奥義（基礎445）
 * - 練習モードのHP切替（100% / 30% / 10%）で全段階＆2種超必殺を即座にテスト可能！
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    function isZipBroken(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.5005;
    }

    function isShedReady(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.3005;
    }

    // =========================================================================
    // 内蔵ファンシーSE ⇔ 不協和オルゴール＆ホラー脱皮SE（Web Audio API）
    // =========================================================================
    let _localAudioCtx = null;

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

    const mofuAudio = {
        // 可愛い「ぴょん♪」 or 破損時の不気味オルゴール単音
        playCuteOrCreepy(broken, step) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            if (!broken) {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                const base = 523.25 + (step || 0) * 110;
                o.frequency.setValueAtTime(base, now);
                o.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(0.20, now + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.16);
            } else {
                // 不協和オルゴール（わずかにピッチを狂わせた金属的ベル）
                const f = 659.25 - (step || 0) * 48;
                [f, f * 1.06].forEach((fr, idx) => {
                    const o = ac.createOscillator();
                    const g = ac.createGain();
                    o.type = idx === 0 ? 'triangle' : 'sine';
                    o.frequency.setValueAtTime(fr, now);
                    o.frequency.linearRampToValueAtTime(fr * 0.94, now + 0.24);
                    g.gain.setValueAtTime(0.11, now);
                    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
                    o.connect(g); g.connect(ac.destination);
                    o.start(now); o.stop(now + 0.28);
                });
            }
        },
        // キュピーン♪ ファンシーチャイム（破損時は逆再生風不協和音）
        playHeartChime(broken) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const notes = broken ? [622.25, 587.33, 415.30] : [587.33, 783.99, 1046.5];
            notes.forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = broken ? 'sawtooth' : 'sine';
                const t = now + i * 0.055;
                o.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(broken ? 0.09 : 0.16, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
                o.connect(g); g.connect(ac.destination);
                o.start(t); o.stop(t + 0.18);
            });
        },
        // チャック破損「ジジジジッ…」
        playZipperRip() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            for (let i = 0; i < 8; i++) {
                const t = now + i * 0.032;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(900 + i * 95, t);
                g.gain.setValueAtTime(0.12, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
                o.connect(g); g.connect(ac.destination);
                o.start(t); o.stop(t + 0.032);
            }
        },
        // 通常超必殺：パレード・ファンファーレ♪
        playCuteParade() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
            melody.forEach((f, idx) => {
                const t = now + idx * 0.075;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(0.18, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
                o.connect(g); g.connect(ac.destination);
                o.start(t); o.stop(t + 0.18);
            });
        },
        // HP30%以下超必殺：不協和オルゴール→頭ゴロン→深淵の咆哮!!
        playEldritchShed() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // 歪んだ子守唄オルゴール（3音）
            [659.25, 622.25, 466.16].forEach((f, idx) => {
                const t = now + idx * 0.08;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, t);
                o.frequency.linearRampToValueAtTime(f * 0.88, t + 0.16);
                g.gain.setValueAtTime(0.15, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
                o.connect(g); g.connect(ac.destination);
                o.start(t); o.stop(t + 0.20);
            });
            // 0.25秒後：深淵解放・不協和クワイヤ＆触手圧殺重低音
            const burstT = now + 0.24;
            [65.41, 92.5, 138.59, 466.16, 493.88].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx < 2 ? 'sawtooth' : 'square';
                o.frequency.setValueAtTime(f, burstT);
                o.frequency.exponentialRampToValueAtTime(f * (idx < 2 ? 0.65 : 1.15), burstT + 0.58);
                g.gain.setValueAtTime(0.001, burstT);
                g.gain.linearRampToValueAtTime(idx < 2 ? 0.14 : 0.06, burstT + 0.03);
                g.gain.exponentialRampToValueAtTime(0.001, burstT + 0.65);
                o.connect(g); g.connect(ac.destination);
                o.start(burstT); o.stop(burstT + 0.68);
            });
        }
    };

    function drawCuteHeart(ctx, x, y, size, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color || '#f472b6';
        ctx.beginPath();
        ctx.moveTo(0, size * 0.35);
        ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.55, -size, 0, -size * 0.35);
        ctx.bezierCurveTo(size * 0.55, -size, size, -size * 0.35, 0, size * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawEldritchEye(ctx, x, y, rx, ry, t, seed) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#09020a';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#f8f0e3';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.84, ry * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();

        const px = Math.sin(t * 0.25 + seed) * rx * 0.22;
        const py = Math.cos(t * 0.21 + seed) * ry * 0.18;
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(px, py, Math.min(rx, ry) * 0.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(px, py, Math.min(rx, ry) * 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px - rx * 0.14, py - ry * 0.14, Math.max(1.2, rx * 0.1), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'mofumofu',
        name: 'モフモフ様',
        title: '🎀 ゆるキャラ(中身???)',
        type: 'tricky',
        rawTypeLabel: 'ゆるキャラ・ホラー脱皮型',
        color: '#f472b6',
        subColor: '#991b1b',
        cardColorClass: 'text-pink-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（5HIT/超必殺なし勝利）で解放',
        rumorHint: '序盤〜中盤の試合で5HIT以上の連撃を決めるか、超必殺を一度も使わずに勝利すると、愛らしいご当地キャラがやってくるらしい…（ただし背中は見るな）',
        desc: '可愛いPR⇔チャック破損・HP30%脱皮ホラー',
        summary: '愛らしいピンクのウサギ系ご当地ゆるキャラ。HP50%以下で背中のチャックが破れ黒い腕と目が出現（攻撃1.13倍）。さらにHP30%以下で超必殺を撃つと着ぐるみの頭が転がり落ち『中の人、脱皮解禁』（高火力445）へ変貌！',

        headRx: 24,
        headRy: 22,
        portraitScale: 0.60,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1090,
            atk: 1.09,
            speed: 6.4,
            mtr: 1.11,
            jumpVy: -17.6,
            hpStep: 80,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'ふわふわパンチ',
                cmd: '弱',
                attr: 'high',
                damage: 53,
                range: 174,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.6, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'ぽよぽよ二連撃',
                attr: 'high',
                damage: 56,
                range: 186,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'ぴょんぴょんフィニッシュ',
                attr: 'mid',
                damage: 82,
                range: 204,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '着ぐるみスマッシュ',
                attr: 'mid',
                damage: 124,
                range: 220,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'ご当地ハート弾',
                cmd: '強',
                attr: 'high',
                damage: 114,
                range: 245,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.2, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ぴょんぴょん体当たり',
                cmd: '→＋強',
                attr: 'mid',
                damage: 130,
                range: 260,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 15.6, hitstun: 24, pushback: 21,
                knockdown: true
            },
            lowHeavy: {
                name: 'お花畑スライド',
                cmd: '↓＋強',
                attr: 'low',
                damage: 118,
                range: 274,
                startup: 8, active: 9, recovery: 15,
                lungeSpeed: 1.0, hitstun: 25, pushback: 15,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: 'ぬくもりハグ',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 150,
                range: 255,
                startup: 11, active: 11, recovery: 13,
                lungeSpeed: 7.2, hitstun: 28, pushback: 22,
                knockdown: true
            },
            super: {
                name: 'PR大行進 ／ 脱皮解禁(HP30%↓)',
                cmd: '超必殺ボタン（HP30%以下で脱皮ホラー!）',
                attr: 'super',
                damage: 330,
                range: 500,
                startup: 5, active: 44, recovery: 15,
                lungeSpeed: 0, hitstun: 44, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        /**
         * 単一顔描画：パステルピンクのウサギ系着ぐるみヘッド
         * HP50%以下で額に暗い影＋目元に不気味なヒビ＆赤光、HP30%以下で首が斜めに傾いて震える！
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 24;
            const ry = headInfo.headRy || 22;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const broken = isZipBroken(fighter);
            const shedReady = isShedReady(fighter);
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // HP30%以下：首が不自然にガクッと傾く
            if (shedReady && !headInfo.isPortrait && !isDead) {
                ctx.rotate(0.20 + Math.sin(t * 0.55) * 0.05);
            }

            // ポートレート背景：パステルハート ⇔ 闇の紫黒
            if (headInfo.isPortrait) {
                ctx.fillStyle = broken ? '#1c0512' : '#fdf2f8';
                ctx.fillRect(-30, -30, 60, 60);
                if (!broken) drawCuteHeart(ctx, -16, -16, 8, '#fbcfe8');
            }

            // 長いウサギ耳2本
            const earWobble = Math.sin(t * 0.14) * 0.08;
            [[-10, -0.22 + earWobble], [11, 0.25 - earWobble]].forEach(([ex, er]) => {
                ctx.save();
                ctx.translate(ex, -ry + 4);
                ctx.rotate(er);
                ctx.fillStyle = '#fbcfe8';
                ctx.strokeStyle = '#9d174d';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(0, -15, 7, 17, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f472b6';
                ctx.beginPath();
                ctx.ellipse(0, -14, 3.5, 11, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });

            // まん丸ピンクの着ぐるみ頭部
            const headGrad = H.cGrad(ctx, 'mofu_head', 'radial', [-4, -8, 4, 0, 0, 26], [
                [0, '#fff1f5'],
                [0.65, '#fbcfe8'],
                [1, '#f472b6']
            ]);
            ctx.fillStyle = headGrad;
            ctx.strokeStyle = '#9d174d';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // チャック破損後：額から落ちる不気味な暗い縦線グラデーション影
            if (broken) {
                const shad = ctx.createLinearGradient(0, -ry, 0, 4);
                shad.addColorStop(0, 'rgba(9, 2, 12, 0.78)');
                shad.addColorStop(1, 'rgba(9, 2, 12, 0)');
                ctx.fillStyle = shad;
                ctx.beginPath();
                ctx.ellipse(0, 0, rx - 1, ry - 1, 0, Math.PI, Math.PI * 2);
                ctx.fill();
            }

            // ぽわぽわピンクほっぺ
            ctx.fillStyle = 'rgba(244, 114, 182, 0.65)';
            ctx.beginPath();
            ctx.ellipse(-13, 6, 5.2, 3.2, 0, 0, Math.PI * 2);
            ctx.ellipse(15, 6, 5.2, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // 目（単一パス）
            const eyeY = -1;
            const eyeXs = [-8, 10];
            for (let i = 0; i < eyeXs.length; i++) {
                const ex = eyeXs[i];
                if (isDead) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.0;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.5, eyeY - 3); ctx.lineTo(ex + 3.5, eyeY + 3);
                    ctx.moveTo(ex + 3.5, eyeY - 3); ctx.lineTo(ex - 3.5, eyeY + 3);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.0;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.5, eyeY - 2); ctx.lineTo(ex + 2.5, eyeY); ctx.lineTo(ex - 3.5, eyeY + 2);
                    ctx.stroke();
                } else if (broken && i === 1) {
                    // チャック破損時：右目の奥から真っ赤な「中の人」の瞳がギョロッと覗く！
                    ctx.fillStyle = '#09020a';
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 5.2, 5.6, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ff1e42';
                    ctx.beginPath(); ctx.arc(ex + 0.5, eyeY, 2.2, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 0.5, eyeY - 0.8, 0.9, 0, Math.PI * 2); ctx.fill();
                } else {
                    // キラキラまん丸可愛いゆるキャラ目
                    ctx.fillStyle = '#18181b';
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.2, 4.8, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 1.3, eyeY - 1.6, 1.7, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(ex + 1.2, eyeY + 1.2, 0.8, 0, Math.PI * 2); ctx.fill();
                }
            }

            // 鼻＆「ω」型の可愛い口（ただし破損時＋攻撃時は不気味に裂けた闇が覗く）
            ctx.fillStyle = '#db2777';
            ctx.beginPath(); ctx.ellipse(1, 4.5, 2.6, 1.8, 0, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = '#4a044e';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(-5, 9.5);
            ctx.quadraticCurveTo(-2, 13, 1, 9);
            ctx.quadraticCurveTo(4, 13, 7, 9.5);
            ctx.stroke();

            // 頭のリボン
            ctx.fillStyle = broken ? '#7f1d1d' : '#ec4899';
            ctx.beginPath();
            ctx.moveTo(-14, -18); ctx.lineTo(-22, -23); ctx.lineTo(-20, -13); ctx.closePath();
            ctx.moveTo(-14, -18); ctx.lineTo(-6, -23); ctx.lineTo(-8, -13); ctx.closePath();
            ctx.fill();

            ctx.restore();
        },

        /**
         * まん丸着ぐるみボディ＋チャック破損時の黒い異形腕＆ギョロ目＋脱皮超必殺時の首なし状態
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const broken = isZipBroken(fighter);
            const shedReady = isShedReady(fighter);
            const isDead = (pose === 'ko');
            const isShedding = !!(fighter && fighter.customState && (fighter.customState.shedActiveFrames || 0) > 0);

            ctx.save();
            // ふわふわピョコピョコ跳ねる着ぐるみモーション
            const bounce = isDead ? 0 : (pose === 'walk' ? Math.abs(Math.sin(t * 0.28)) * -10 : Math.abs(Math.sin(t * 0.11)) * -4);
            const crouchSquish = pose === 'crouch' ? 18 : 0;

            if (isDead) {
                ctx.translate(0, -14);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 68);
            }

            // チャック破損時：背後からじわじわ溢れる紫黒の瘴気オーラ＆覗く黒い触手腕！
            if (broken && !isDead) {
                ctx.save();
                ctx.fillStyle = 'rgba(24, 4, 28, 0.42)';
                ctx.beginPath();
                ctx.ellipse(-18, -76 + bounce, 36, 52, 0, 0, Math.PI * 2);
                ctx.fill();

                // 開いたジッパーから伸びてピクピク動く異形の黒い鉤爪腕
                const armWave = Math.sin(t * 0.22) * 10;
                ctx.strokeStyle = '#09020a';
                ctx.lineWidth = 7.5;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-26, -86 + bounce);
                ctx.quadraticCurveTo(-52, -108 + armWave, -38, -138 + armWave);
                ctx.stroke();
                // 鉤爪3本
                ctx.strokeStyle = '#dc2626';
                ctx.lineWidth = 2.2;
                [-44, -38, -32].forEach(cx => {
                    ctx.beginPath();
                    ctx.moveTo(cx, -138 + armWave);
                    ctx.lineTo(cx - 4, -150 + armWave);
                    ctx.stroke();
                });
                ctx.restore();
            }

            // 短い足2本（足裏 y = 0 厳密接地）
            const walkStep = pose === 'walk' ? Math.sin(t * 0.28) * 14 : 0;
            ctx.fillStyle = '#fbcfe8';
            ctx.strokeStyle = '#9d174d';
            ctx.lineWidth = 1.8;
            [[-15 + walkStep, -10], [16 - walkStep, -10]].forEach(([fx, fy]) => {
                ctx.beginPath();
                ctx.ellipse(fx, fy, 13, 10, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            });

            // まん丸ずんぐりピンク着ぐるみ胴体
            const bodyCy = -64 + crouchSquish + bounce;
            const bodyGrad = H.cGrad(ctx, 'mofu_body', 'radial', [-6, bodyCy - 14, 8, 0, bodyCy, 48], [
                [0, '#fff5f8'],
                [0.65, '#fbcfe8'],
                [1, '#f472b6']
            ]);
            ctx.fillStyle = bodyGrad;
            ctx.strokeStyle = '#9d174d';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, bodyCy, 38, pose === 'crouch' ? 38 : 48, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 白いふわふわお腹マーク（中央に赤いハート）
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(6, bodyCy + 4, 21, 27, 0, 0, Math.PI * 2);
            ctx.fill();
            drawCuteHeart(ctx, 7, bodyCy + 4, 11, broken ? '#7f1d1d' : '#f472b6');

            // 背中のジッパー（通常は閉じている／HP50%以下でパックリ開いて中からギョロ目が覗く！）
            if (!broken) {
                ctx.strokeStyle = '#94a3b8';
                ctx.lineWidth = 2.4;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.moveTo(-34, bodyCy - 24);
                ctx.lineTo(-34, bodyCy + 20);
                ctx.stroke();
                ctx.setLineDash([]);
            } else {
                // パックリ裂けたジッパーの闇＆覗き込むギョロ目！
                ctx.fillStyle = '#09020a';
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(-28, bodyCy - 4, 11, 24, 0.12, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
                drawEldritchEye(ctx, -27, bodyCy - 6, 7.5, 5.5, t, 3.1);
            }

            // 首元の赤いリボン蝶ネクタイ
            ctx.fillStyle = broken ? '#991b1b' : '#ec4899';
            ctx.beginPath();
            ctx.moveTo(4, bodyCy - 42); ctx.lineTo(-8, bodyCy - 48); ctx.lineTo(-8, bodyCy - 36); ctx.closePath();
            ctx.moveTo(4, bodyCy - 42); ctx.lineTo(16, bodyCy - 48); ctx.lineTo(16, bodyCy - 36); ctx.closePath();
            ctx.fill();

            // 頭部（脱皮超必殺の発動中だけは頭がゴロンと転がり落ちた首なし状態！）
            if (isShedding) {
                // 空っぽの首穴から闇が噴き出す
                ctx.fillStyle = '#09020a';
                ctx.beginPath();
                ctx.ellipse(2, bodyCy - 44, 16, 7, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                state.drawFace(ctx, { x: 2, y: bodyCy - 46, scale: 1.05 });
            }

            // 短いふわふわ腕（チャック破損後の攻撃時は、袖の中から黒い異形の爪が突き出す！）
            const punchExt = (pose === 'attack' && af >= 3 && af <= 14) ? 28 : 0;
            ctx.fillStyle = '#fbcfe8';
            ctx.strokeStyle = '#9d174d';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(24 + punchExt * 0.6, bodyCy - 6, 15, 11, 0.15, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            if (broken && punchExt > 0) {
                // 可愛い袖の先から伸びる漆黒の異形爪！
                ctx.strokeStyle = '#09020a';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(32, bodyCy - 6);
                ctx.lineTo(66, bodyCy - 10);
                ctx.stroke();
                ctx.strokeStyle = '#ff1e42';
                ctx.lineWidth = 2.2;
                [-16, -10, -4].forEach(cy => {
                    ctx.beginPath();
                    ctx.moveTo(64, bodyCy + cy + 2);
                    ctx.lineTo(78, bodyCy + cy);
                    ctx.stroke();
                });
            }

            // ガード時：ハートクッション盾（破損後は黒い目玉バリア）
            if (!isDead && fs === 'guard') {
                if (!broken) {
                    drawCuteHeart(ctx, 44, bodyCy - 4, 34, '#f472b6');
                } else {
                    ctx.fillStyle = 'rgba(9, 2, 12, 0.85)';
                    ctx.strokeStyle = '#dc2626';
                    ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.ellipse(42, bodyCy - 6, 18, 52, 0, 0, Math.PI * 2);
                    ctx.fill(); ctx.stroke();
                    drawEldritchEye(ctx, 42, bodyCy - 6, 11, 8, t, 1.2);
                }
            }

            // HP30%以下：脱皮超必殺 READY 警告バッジ
            if (shedReady && !isDead && !isShedding) {
                ctx.save();
                ctx.globalAlpha = 0.72 + Math.sin(t * 0.45) * 0.28;
                ctx.fillStyle = '#4c0519';
                ctx.strokeStyle = '#fda4af';
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-52, bodyCy - 122, 104, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('👁 脱皮解禁 READY', 0, bodyCy - 110);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect, fighter) {
            const broken = (effect.data && effect.data.broken !== undefined) ? effect.data.broken : isZipBroken(fighter);
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 30);

            if (effect.kind === 'mofuHeartShot') {
                if (!broken) {
                    drawCuteHeart(ctx, 0, 0, 18, '#f472b6');
                    drawCuteHeart(ctx, -4, -4, 7, '#ffffff');
                } else {
                    // 割れたハートの中からギョロ目が睨むホラー弾！
                    drawCuteHeart(ctx, 0, 0, 20, '#881337');
                    drawEldritchEye(ctx, 0, -2, 10, 7.5, f * 2, 0.8);
                }
            } else if (effect.kind === 'flowerTentacle') {
                const alpha = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                const erupted = f >= 6;
                ctx.save();
                ctx.globalAlpha = alpha;
                if (!broken) {
                    // 可愛いお花畑＆舞い上がるピンク花びら
                    for (let p = 0; p < 5; p++) {
                        const px = -42 + p * 21;
                        const py = erupted ? (-25 - ((f - 6) * 8 + (p % 2) * 20)) : -8;
                        ctx.fillStyle = p % 2 === 0 ? '#f472b6' : '#fef08a';
                        ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
                    }
                } else {
                    // 地面の亀裂から突き上がる黒い触手3本＋目玉！
                    ctx.fillStyle = '#09020a';
                    ctx.beginPath(); ctx.ellipse(0, -2, 54, 10, 0, 0, Math.PI * 2); ctx.fill();
                    if (erupted) {
                        const h = Math.min(145, (f - 5) * 22);
                        [-26, 0, 26].forEach((tx, idx) => {
                            ctx.strokeStyle = '#09020a';
                            ctx.lineWidth = 14 - idx % 2 * 3;
                            ctx.lineCap = 'round';
                            ctx.beginPath();
                            ctx.moveTo(tx, 0);
                            ctx.quadraticCurveTo(tx + Math.sin(f * 0.4 + idx) * 20, -h * 0.55, tx, -h);
                            ctx.stroke();
                            drawEldritchEye(ctx, tx, -h * 0.72, 6, 4.5, f, idx * 2);
                        });
                    }
                }
                ctx.restore();
            } else if (effect.kind === 'cuteParadeSuper') {
                // 通常超必殺（HP > 30%）：『ご当地PR大行進！』
                const vw = 900, vh = 520;
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.fillStyle = 'rgba(253, 242, 248, 0.35)';
                ctx.fillRect(0, 0, vw, vh);

                // 紙吹雪＆大量のハートが舞う！
                const cols = ['#f472b6', '#facc15', '#38bdf8', '#4ade80'];
                for (let c = 0; c < 26; c++) {
                    const cx = (c * 97 + f * 18) % vw;
                    const cy = (c * 61 + f * 11) % vh;
                    drawCuteHeart(ctx, cx, cy, 10 + (c % 3) * 4, cols[c % cols.length]);
                }

                // ステージを横断する巨大モフモフ大回転スタンプ！
                const rollX = (effect.facing > 0) ? (-80 + f * 28) : (vw + 80 - f * 28);
                ctx.save();
                ctx.translate(rollX, 340);
                ctx.rotate(f * 0.25 * (effect.facing || 1));
                ctx.fillStyle = '#fbcfe8';
                ctx.strokeStyle = '#db2777';
                ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                drawCuteHeart(ctx, 0, 0, 36, '#ec4899');
                ctx.restore();

                ctx.fillStyle = '#db2777';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 5;
                ctx.font = '900 34px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeText('🎀 ご当地PR大行進！モフモフ〜♪ 🎀', vw * 0.5, 88);
                ctx.fillText('🎀 ご当地PR大行進！モフモフ〜♪ 🎀', vw * 0.5, 88);
                ctx.restore();
            } else if (effect.kind === 'eldritchShedSuper') {
                // ★ HP <= 30% 超必殺：『中の人、脱皮解禁』（頭ゴロン→画面いっぱいの漆黒・無数の目と触手！）
                const vw = 900, vh = 520;
                const fade = f > maxL - 8 ? Math.max(0, (maxL - f) / 8) : 1;
                ctx.save();
                ctx.globalAlpha = fade;

                if (f <= 11) {
                    // 静寂の中、可愛いピンクの着ぐるみ頭がゴロンと地面を転がっていく…
                    ctx.fillStyle = 'rgba(9, 2, 12, 0.65)';
                    ctx.fillRect(0, 0, vw, vh);
                    const rx = 310 + f * 14;
                    ctx.save();
                    ctx.translate(rx, 434);
                    ctx.rotate(f * 0.35);
                    ctx.fillStyle = '#fbcfe8';
                    ctx.strokeStyle = '#9d174d';
                    ctx.lineWidth = 2.4;
                    ctx.beginPath(); ctx.ellipse(0, 0, 26, 23, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#18181b';
                    ctx.beginPath(); ctx.arc(-8, -2, 4, 0, Math.PI * 2); ctx.arc(9, -2, 4, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();

                    ctx.fillStyle = '#fda4af';
                    ctx.font = '900 22px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('「……あっ、頭がとれちゃった。」', vw * 0.5, 130);
                } else {
                    // 漆黒の本体が画面いっぱいに溢れ出し、無数のリアル目玉と触手がうごめく！
                    const prog = (f - 11) / Math.max(1, maxL - 11);
                    ctx.fillStyle = '#060108';
                    ctx.fillRect(0, 0, vw, vh);

                    // 画面周囲から中央の相手へうねり寄る16本の極太触手！
                    for (let tn = 0; tn < 16; tn++) {
                        const ang = (tn / 16) * Math.PI * 2 + f * 0.04;
                        const sx = vw * 0.5 + Math.cos(ang) * 520;
                        const sy = vh * 0.5 + Math.sin(ang) * 340;
                        const reach = Math.min(1, prog * 1.45);
                        const ex = sx + (vw * 0.5 - sx) * reach;
                        const ey = sy + (vh * 0.52 - sy) * reach;
                        const mx = (sx + ex) * 0.5 + Math.sin(f * 0.35 + tn) * 65;
                        const my = (sy + ey) * 0.5 + Math.cos(f * 0.31 + tn) * 55;

                        ctx.strokeStyle = tn % 2 === 0 ? '#120318' : '#240519';
                        ctx.lineWidth = 28 - (tn % 3) * 5;
                        ctx.lineCap = 'round';
                        ctx.beginPath();
                        ctx.moveTo(sx, sy);
                        ctx.quadraticCurveTo(mx, my, ex, ey);
                        ctx.stroke();

                        ctx.strokeStyle = 'rgba(220, 38, 38, 0.45)';
                        ctx.lineWidth = 3;
                        ctx.stroke();
                    }

                    // 闇の奥に一斉に開眼する18個の不気味な目玉！
                    const eyeCoords = [
                        [180, 120, 38, 26], [720, 130, 40, 28], [450, 95, 48, 34],
                        [290, 210, 32, 22], [610, 200, 34, 24], [120, 290, 30, 20],
                        [780, 300, 32, 22], [240, 390, 36, 24], [660, 385, 36, 24],
                        [450, 420, 44, 28], [360, 150, 22, 16], [540, 155, 22, 16],
                        [185, 220, 20, 14], [715, 225, 20, 14], [340, 330, 26, 18],
                        [560, 330, 26, 18], [450, 265, 62, 44], [450, 180, 24, 16]
                    ];
                    for (let e = 0; e < eyeCoords.length; e++) {
                        const [ex, ey, erx, ery] = eyeCoords[e];
                        const openScale = Math.min(1, Math.max(0.15, (f - 11 - (e % 5)) / 5));
                        drawEldritchEye(ctx, ex, ey, erx, ery * openScale, f, e * 1.7);
                    }

                    ctx.fillStyle = '#ff1e42';
                    ctx.font = '900 28px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(f % 4 < 2 ? '👁 中 の 人 、 脱 皮 解 禁 👁' : 'ミテハ イケナイ ナカミノ セカイ', vw * 0.5, 46);
                }

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const broken = isZipBroken(fighter);
            const shedReady = isShedReady(fighter);
            const dir = fighter.facing || 1;

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                mofuAudio.playCuteOrCreepy(broken, moveKey === 'light' ? 0 : (moveKey === 'light2' ? 1 : 2));
            } else if (moveKey === 'heavy') {
                mofuAudio.playHeartChime(broken);
                battleCtx.spawnCallout(broken ? '👁 ギョロ目ハート弾!!' : '💕 ご当地ハート弾♪', fighter.x, fighter.y - 205, broken ? '#ff1e42' : '#f472b6');
                const cnt = broken ? 3 : 2;
                for (let i = 0; i < cnt; i++) {
                    battleCtx.spawnProjectile({
                        kind: 'mofuHeartShot',
                        delayFrames: 5 + i * 4,
                        y: fighter.y - 108 + (i % 2 === 0 ? -12 : 12),
                        speed: broken ? 14.8 : 12.6,
                        radius: 32,
                        hitHeight: 108,
                        damage: broken ? 44 : 58,
                        hitLevel: 'high',
                        data: { broken }
                    });
                }
            } else if (moveKey === 'fwdHeavy') {
                mofuAudio.playCuteOrCreepy(broken, 2);
                battleCtx.spawnCallout(broken ? '🖤 異形ぴょん突進!!' : '🎀 ぴょんぴょん体当たり♪', fighter.x, fighter.y - 205, broken ? '#fda4af' : '#f472b6');
            } else if (moveKey === 'lowHeavy') {
                mofuAudio.playHeartChime(broken);
                const rawDist = opponent ? Math.abs(opponent.x - fighter.x) : 165;
                const clampedDist = Math.max(70, Math.min(270, rawDist));
                const fxX = Math.max(battleCtx.STAGE_LEFT + 22, Math.min(battleCtx.STAGE_RIGHT - 22, fighter.x + dir * clampedDist));
                battleCtx.spawnCallout(broken ? '🖤 闇触手噴出!!' : '🌸 お花畑スライド♪', fighter.x, fighter.y - 205, broken ? '#dc2626' : '#f472b6');
                battleCtx.spawnEffect({
                    kind: 'flowerTentacle',
                    x: fxX,
                    y: battleCtx.GROUND_Y,
                    life: 24,
                    facing: dir,
                    data: { broken, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 7 && fx.frame <= 14 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            if (Math.abs(opponent.x - fx.x) <= (broken ? 76 : 64) && (battleCtx.GROUND_Y - opponent.y) <= 135) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(10, 9);
                                ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 70, broken ? '#dc2626' : '#f472b6', 18);
                                ctx2.resolveHit(opponent, {
                                    name: broken ? '闇の触手噴出' : 'お花畑スライド',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: broken ? 130 : 118,
                                    hitstun: 25,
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
                mofuAudio.playCuteOrCreepy(broken, 1);
                battleCtx.spawnCallout(broken ? '🖤 ジッパー闇ハグ!!' : '💗 ぬくもりハグ♪', fighter.x, fighter.y - 205, broken ? '#ef4444' : '#f472b6');
            } else if (moveKey === 'super') {
                if (shedReady) {
                    // ★ HP30%以下：『中の人、脱皮解禁』（超高火力 445！）
                    mofuAudio.playEldritchShed();
                    fighter.customState.shedActiveFrames = 56;
                    if (fighter.moveToast) fighter.moveToast.name = '中の人、脱皮解禁!! (深淵超必殺)';
                    battleCtx.spawnCallout('👁🖤 中の人、脱皮解禁!!', fighter.x, fighter.y - 230, '#ff1e42');

                    battleCtx.spawnEffect({
                        kind: 'eldritchShedSuper',
                        worldSpace: true,
                        x: 0, y: 0,
                        life: 56,
                        facing: dir,
                        data: { broken: true },
                        onUpdate(fx, ctx2) {
                            if (fx.frame >= 12 && fx.frame <= 40 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                                opponent.x += (450 - opponent.x) * 0.22;
                                opponent.vx = 0;
                            }
                            if (fx.frame === 12) {
                                ctx2.flashScreen('#ff1e42', 10);
                                ctx2.shakeScreen(18, 14);
                            }
                            const hitFrames = [14, 20, 26, 32, 42];
                            if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                                const isFinal = (fx.frame === 42);
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 25 : 11, isFinal ? 18 : 10);
                                if (isFinal) {
                                    ctx2.flashScreen('#ffffff', 12);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#ff1e42', '#09020a', 200, 9, 20);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '中の人、脱皮解禁',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 185 : 65, // 4×65 + 185 = 445
                                    hitstun: isFinal ? 46 : 16,
                                    pushback: isFinal ? 34 : 4,
                                    launchVy: isFinal ? -13.0 : -3,
                                    meterGain: 0,
                                    hitLevel: 'mid',
                                    isSuper: isFinal,
                                    isSuperIntermediate: !isFinal,
                                    causesKnockdown: isFinal
                                });
                            }
                        }
                    });
                } else {
                    // 通常超必殺（HP > 30%）：『ご当地PR大行進！』（基礎 330）
                    mofuAudio.playCuteParade();
                    if (fighter.moveToast) fighter.moveToast.name = 'ご当地PR大行進！';
                    battleCtx.flashScreen('#fbcfe8', 8);
                    battleCtx.shakeScreen(10, 8);
                    battleCtx.spawnCallout('🎀 ご当地PR大行進！モフモフ〜♪', fighter.x, fighter.y - 225, '#f472b6');

                    battleCtx.spawnEffect({
                        kind: 'cuteParadeSuper',
                        worldSpace: true,
                        x: 0, y: 0,
                        life: 40,
                        facing: dir,
                        data: { broken: false },
                        onUpdate(fx, ctx2) {
                            const hitFrames = [7, 13, 19, 25, 31];
                            if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                                const isFinal = (fx.frame === 31);
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 18 : 8, isFinal ? 14 : 7);
                                if (isFinal) {
                                    ctx2.flashScreen('#ffffff', 8);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#f472b6', '#fef08a', 170, 7, 18);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: 'ご当地PR大行進！',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 142 : 47, // 4×47 + 142 = 330
                                    hitstun: isFinal ? 40 : 14,
                                    pushback: isFinal ? 30 : 5,
                                    launchVy: isFinal ? -12.0 : -3,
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
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            const broken = isZipBroken(fighter);
            const back = -(fighter.facing || 1);
            const cols = broken ? ['#09020a', '#dc2626', '#fbcfe8'] : ['#f472b6', '#ffffff', '#fef08a'];
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x,
                    y: fighter.y - 95 - (i % 3) * 18,
                    vx: back * (2.3 + (i % 3) * 1.4),
                    vy: -2.0 - (i % 3) * 1.0,
                    color: cols[i % 3],
                    size: 4.0,
                    life: 16
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const broken = isZipBroken(fighter);
            const shedReady = isShedReady(fighter);
            const cs = fighter.customState || (fighter.customState = {});
            if ((cs.shedActiveFrames || 0) > 0) cs.shedActiveFrames--;

            const baseAtk = fighter.baseAtkMult || 1.09;
            fighter.atkMult = Number((baseAtk * (broken ? 1.13 : 1.0)).toFixed(3));

            if (cs.wasBroken === undefined) {
                cs.wasBroken = broken;
            } else if (broken && !cs.wasBroken) {
                cs.wasBroken = true;
                mofuAudio.playZipperRip();
                battleCtx.flashScreen('#4c0519', 7);
                battleCtx.shakeScreen(12, 9);
                battleCtx.spawnCallout('🖤 背中のチャックが破れた… (攻撃力1.13倍)!!', fighter.x, fighter.y - 220, '#fda4af');
            } else if (!broken && cs.wasBroken) {
                cs.wasBroken = false;
            }

            if (cs.wasShedReady === undefined) {
                cs.wasShedReady = shedReady;
            } else if (shedReady && !cs.wasShedReady) {
                cs.wasShedReady = true;
                mofuAudio.playCuteOrCreepy(true, 2);
                battleCtx.spawnCallout('👁 禁忌超必殺『中の人、脱皮解禁』使用可能!!', fighter.x, fighter.y - 242, '#ff1e42');
            } else if (!shedReady && cs.wasShedReady) {
                cs.wasShedReady = false;
            }
        }
    });
})();
