'use strict';
/**
 * シナリオ第7弾『AIKI外伝』第1話 対戦相手＆クリア報酬キャラ：
 * 漫才劇場の鬼審査員「サンパチ・ショウ」(sanpachi)
 * - 解放条件：シナリオ第7弾『AIKI外伝』第1話クリアでプレイアブル解放（解放暗号2929でも即時解放可）
 * - 見た目：紫×金の派手な舞台スーツに、頭部はレトロなサンパチマイク（C-38B）風マスク＆審査員サングラス！
 *   片手に極太ハリセン、後ろ手に銀色のサンパチマイクスタンド（崩し時は巨大「不合格」スタンプ）！
 * - 固有スキル①『ウケ／スベり温度計（Comedy Meter）』：
 *   ・攻撃ヒットで観客の爆笑SE＆ウケ温度上昇（最大+100・攻撃力最大+18%UP！）
 *   ・強・派生強・崩しが空振り／ガードされると温度が下がり、カラスの鳴き声と共に『スベりの極寒吹雪』が発生！
 *     周囲の相手を3秒間「スベりの寒気」で鈍足化させる変則トラップに転じる！
 * - 固有スキル②『強制終了・赤ランプ覚醒（HP40%以下ピンチ覚醒）』：
 *   頭上で舞台袖の赤ランプが回転点灯！ハリセンが『黄金の特大ハリセン』へ巨大化し、
 *   攻撃力+14%・超必殺ゲージ自動増加・強攻撃のツッコミ衝撃波が黄金強化！
 * - 必殺技群：
 *   ・弱／連携：高速ツッコミ連打 ➔ なんでやねん連撃 ➔ どつきハリセンフィニッシュ
 *   ・強：極太ハリセン・フルスイング（長リーチ打撃＋ツッコミ衝撃波を同時発射！）
 *   ・↓＋強：ボケ殺し・足元マイク払い（下段長リーチのスタンド薙ぎ払い・確定ダウン）
 *   ・→＋強：サンパチマイク突撃（中段高速踏み込み突き）
 *   ・崩：不合格スタンプ・強制退場（頭上から巨大「不合格」赤スタンプ押印＆ガード粉砕！）
 *   ・超必殺：『スベり地獄・爆笑フィナーレ』（極寒カラス吹雪で凍らせた後、満場スポットライト＆特大黄金ハリセンで叩き斬る！）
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

    const sanpachiAudio = {
        // 極太ハリセンの乾いた「バシィッ!!」
        playHarisenSlap(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const dur = heavy ? 0.14 : 0.08;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, heavy ? 1.8 : 2.5);
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(heavy ? 1350 : 1950, now);
                bp.Q.value = 1.6;
                const g = ac.createGain();
                g.gain.setValueAtTime(heavy ? 0.42 : 0.26, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(bp); bp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.01);
            } catch (_) {}
            const pop = ac.createOscillator();
            const pg = ac.createGain();
            pop.type = 'triangle';
            pop.frequency.setValueAtTime(heavy ? 240 : 320, now);
            pop.frequency.exponentialRampToValueAtTime(75, now + 0.09);
            pg.gain.setValueAtTime(heavy ? 0.22 : 0.14, now);
            pg.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
            pop.connect(pg); pg.connect(ac.destination);
            pop.start(now); pop.stop(now + 0.11);
        },
        // 客席ウケ・明るい拍手チャイム和音
        playAudienceLaugh() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                const t0 = now + idx * 0.025;
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.001, t0);
                g.gain.linearRampToValueAtTime(0.09, t0 + 0.012);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.20);
            });
        },
        // スベり極寒カラス「アホー…アホー…」＋冷風音
        playCrowSuberi() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [0, 0.18].forEach(dt => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(620, now + dt);
                o.frequency.exponentialRampToValueAtTime(340, now + dt + 0.14);
                g.gain.setValueAtTime(0.001, now + dt);
                g.gain.linearRampToValueAtTime(0.11, now + dt + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.15);
                o.connect(g); g.connect(ac.destination);
                o.start(now + dt); o.stop(now + dt + 0.16);
            });
        },
        // 鬼審査員の「ブブー!! 不合格！」ブザー音
        playFailBuzzer() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [138, 146].forEach(f => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(f, now);
                g.gain.setValueAtTime(0.18, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.38);
            });
        },
        // 赤ランプ強制終了サイレン＋覚醒ファンファーレ
        playRedLampAlarm() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            for (let i = 0; i < 4; i++) {
                const t0 = now + i * 0.09;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'square';
                o.frequency.setValueAtTime(i % 2 === 0 ? 880 : 620, t0);
                g.gain.setValueAtTime(0.12, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.09);
            }
        }
    };

    function isRedLampAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.redLampAwakened);
    }

    function getComedyHeat(fighter) {
        return (fighter && fighter.customState && typeof fighter.customState.heat === 'number')
            ? fighter.customState.heat
            : 0;
    }

    // 回転する舞台袖「強制終了・赤ランプ」描画
    function drawRedExitLamp(ctx, x, y, t, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        const pulse = 0.65 + 0.35 * Math.sin(t * 0.42);

        // 赤色光線スイープ
        ctx.save();
        const beamAngle = Math.sin(t * 0.25) * 0.8;
        ctx.rotate(beamAngle);
        const bg = ctx.createRadialGradient(0, 0, 3, 0, 0, 44);
        bg.addColorStop(0, `rgba(255, 220, 220, ${(0.88 * pulse).toFixed(2)})`);
        bg.addColorStop(0.45, `rgba(239, 68, 68, ${(0.55 * pulse).toFixed(2)})`);
        bg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // ランプ台座＆ドーム
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-10, 4, 20, 6);
        ctx.strokeRect(-10, 4, 20, 6);

        ctx.fillStyle = pulse > 0.78 ? '#fca5a5' : '#dc2626';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 4, 10, Math.PI, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-3, -1, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 極太ハリセン描画（通常＝白和紙×赤文字 ／ 覚醒＝黄金特大ハリセン）
    function drawHarisen(ctx, x, y, angle, length, awakened, facingDir) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        const len = length || (awakened ? 96 : 74);
        const tipW = awakened ? 26 : 20;

        // 持ち手（紅白テープ巻き）
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-12, -4, 16, 8);
        ctx.strokeRect(-12, -4, 16, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-8, -4, 4, 8);

        // ハリセン本体（蛇腹折り）
        const hg = ctx.createLinearGradient(0, -tipW * 0.5, len, tipW * 0.5);
        if (awakened) {
            hg.addColorStop(0, '#fef08a');
            hg.addColorStop(0.5, '#facc15');
            hg.addColorStop(1, '#d97706');
        } else {
            hg.addColorStop(0, '#ffffff');
            hg.addColorStop(0.65, '#f1f5f9');
            hg.addColorStop(1, '#cbd5e1');
        }
        ctx.fillStyle = hg;
        ctx.strokeStyle = awakened ? '#78350f' : '#334155';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(4, -4.5);
        ctx.lineTo(len, -tipW * 0.5);
        ctx.lineTo(len + 4, 0);
        ctx.lineTo(len, tipW * 0.5);
        ctx.lineTo(4, 4.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 蛇腹折り目線
        ctx.strokeStyle = awakened ? 'rgba(146, 64, 14, 0.45)' : 'rgba(100, 116, 139, 0.45)';
        ctx.lineWidth = 1.0;
        for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.moveTo(6, k * 1.4);
            ctx.lineTo(len, k * (tipW * 0.19));
            ctx.stroke();
        }

        // ハリセン文字（反転補正付き）
        ctx.save();
        ctx.translate(len * 0.58, 0);
        if (facingDir < 0) ctx.scale(-1, 1);
        ctx.fillStyle = awakened ? '#991b1b' : '#dc2626';
        ctx.font = `900 ${awakened ? 10.5 : 9}px "Noto Sans JP", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(awakened ? '強制終了' : 'ツッコミ', 0, 0);
        ctx.restore();

        ctx.restore();
    }

    // サンパチマイクスタンド描画
    function drawMicStand(ctx, x, y, angle, length) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        const len = length || 104;
        // 銀メッキポール
        const pg = ctx.createLinearGradient(0, -3, 0, 3);
        pg.addColorStop(0, '#f8fafc');
        pg.addColorStop(0.5, '#94a3b8');
        pg.addColorStop(1, '#334155');
        ctx.fillStyle = pg;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-len * 0.35, -2.6, len, 5.2);
        ctx.strokeRect(-len * 0.35, -2.6, len, 5.2);

        // 下部円形ベース
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(-len * 0.35, 0, 4.5, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 先端サンパチマイクヘッド
        const mx = len * 0.65;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(mx - 4, -7.5, 18, 15, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillRect(mx - 4, -6, 6, 12);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        for (let ly = -4; ly <= 4; ly += 2.5) {
            ctx.beginPath(); ctx.moveTo(mx + 3, ly); ctx.lineTo(mx + 12, ly); ctx.stroke();
        }
        ctx.restore();
    }

    // 「不合格」赤スタンプ印影
    function drawFailStampMark(ctx, x, y, w, h, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || -0.18);
        ctx.fillStyle = 'rgba(127, 29, 29, 0.25)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 8); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-w * 0.5 + 5, -h * 0.5 + 5, w - 10, h - 10, 5); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.font = `900 ${Math.round(h * 0.56)}px "Noto Sans JP", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('不合格', 0, 2);
        ctx.restore();
    }

    // スベり吹雪＆カラス描画
    function drawCrowIcon(ctx, x, y, wingPhase) {
        ctx.save();
        ctx.translate(x, y);
        const wy = Math.sin(wingPhase) * 8;
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-16, wy);
        ctx.quadraticCurveTo(-6, -10 + wy * 0.5, 0, 0);
        ctx.quadraticCurveTo(6, -10 + wy * 0.5, 16, wy);
        ctx.quadraticCurveTo(6, 2, 0, 5);
        ctx.quadraticCurveTo(-6, 2, -16, wy);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(14, 2); ctx.lineTo(8, 4); ctx.closePath(); ctx.fill();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'sanpachi',
        name: 'サンパチ・ショウ',
        title: '🎙️ 漫才劇場の鬼審査員',
        type: 'weapon',
        rawTypeLabel: '長リーチ・ウケ／スベり温度計＆赤ランプ覚醒',
        color: '#a855f7',
        subColor: '#facc15',
        cardColorClass: 'text-purple-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオ第7弾『AIKI外伝』第1話クリアで解放',
        rumorHint: 'AIKIが芸人を目指していた頃に立ち塞がった漫才劇場の鬼審査員。シナリオ第7弾『AIKI外伝』第1話で登場するらしい…',
        desc: 'ウケ/スベり温度計・極太ハリセン・不合格スタンプ・赤ランプ覚醒',
        summary: 'サンパチマイクと極太ハリセンを操る鬼審査員！技ヒットで『ウケ温度』が上がり攻撃最大+18%UP、空振りやガード時は極寒カラス吹雪で周囲の相手を鈍足化！HP40%以下で『強制終了・赤ランプ覚醒』し特大黄金ハリセンへ進化！',

        headRx: 18,
        headRy: 22,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1120,
            atk: 1.08,
            speed: 6.2,
            cpuSpeed: 5.7,
            mtr: 1.08,
            jumpVy: -17.0,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: '高速ツッコミ連打',
                cmd: '弱（キレのある連続ツッコミ!）',
                attr: 'high',
                damage: 54,
                range: 188,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.4, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'なんでやねん連撃',
                attr: 'high',
                damage: 60,
                range: 204,
                startup: 4, active: 6, recovery: 7
            },
            light3: {
                name: 'どつきハリセン・フィニッシュ',
                attr: 'mid',
                damage: 88,
                range: 226,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '黄金ツッコミ・スマッシュ',
                attr: 'mid',
                damage: 132,
                range: 242,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '極太ハリセン・フルスイング',
                cmd: '強（長リーチ斬撃＋ツッコミ衝撃波!）',
                attr: 'high',
                damage: 118,
                range: 245,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 4.0, hitstun: 22, pushback: 16
            },
            lowHeavy: {
                name: 'ボケ殺し・足元マイク払い',
                cmd: '↓＋強（長リーチ下段スタンド薙ぎ払い）',
                attr: 'low',
                damage: 112,
                range: 248,
                startup: 8, active: 8, recovery: 15,
                lungeSpeed: 3.5, hitstun: 24, pushback: 16,
                knockdown: true
            },
            fwdHeavy: {
                name: 'サンパチマイク突撃',
                cmd: '→＋強（中段・高速スタンド踏み込み突き）',
                attr: 'mid',
                damage: 134,
                range: 262,
                startup: 8, active: 9, recovery: 13,
                lungeSpeed: 15.2, hitstun: 25, pushback: 20,
                knockdown: true
            },
            special: {
                name: '不合格スタンプ・強制退場',
                cmd: '崩しボタン（巨大赤スタンプでガード粉砕!）',
                attr: 'break',
                damage: 152,
                range: 268,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.5, hitstun: 28, pushback: 24,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: 'スベり地獄・爆笑フィナーレ',
                cmd: '超必殺ボタン（極寒吹雪➔黄金満場大爆笑!!）',
                attr: 'super',
                damage: 345,
                range: 460,
                startup: 6, active: 36, recovery: 16,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                heat: 0,                // -100(スベり極寒) .. +100(爆笑ウケ)
                redLampAwakened: false,
                blizzardCd: 0,
                whiffCheckPending: false
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 22;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const awak = isRedLampAwakened(fighter);
            const heat = getComedyHeat(fighter);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // ポートレート背景：劇場の紫カーテン＆スポットライト
            if (headInfo.isPortrait) {
                const bg = ctx.createRadialGradient(0, -4, 4, 0, 0, 32);
                bg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.72)' : (heat <= -25 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(168, 85, 247, 0.65)'));
                bg.addColorStop(1, '#12061c');
                ctx.fillStyle = bg;
                ctx.fillRect(-30, -30, 60, 60);
            }

            // 首＆赤い蝶ネクタイ
            ctx.fillStyle = '#334155';
            ctx.fillRect(-7, ry - 4, 14, 14);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(-11, ry + 3); ctx.lineTo(0, ry + 11); ctx.lineTo(11, ry + 3); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.moveTo(0, ry + 7); ctx.lineTo(-9, ry + 2); ctx.lineTo(-9, ry + 11); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(0, ry + 7); ctx.lineTo(9, ry + 2); ctx.lineTo(9, ry + 11); ctx.closePath(); ctx.fill();

            // 後ろ髪（紫黒のリーゼント風シルエット）
            ctx.fillStyle = '#1e1030';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-rx - 2, -6);
            ctx.quadraticCurveTo(-rx - 4, -ry - 9, 4, -ry - 8);
            ctx.quadraticCurveTo(rx + 6, -ry - 4, rx + 2, -4);
            ctx.lineTo(rx - 2, 12);
            ctx.lineTo(-rx, 10);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // サンパチマイク（C-38B）型メタリックマスク本体
            const micG = H.cGrad(ctx, 'sanpachi_mic_head', 'linear', [-18, -24, 18, 22], [
                [0, '#f8fafc'],
                [0.45, '#cbd5e1'],
                [0.52, '#334155'],
                [1, '#0f172a']
            ]);
            ctx.fillStyle = micG;
            ctx.strokeStyle = awak ? '#facc15' : '#475569';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-rx + 1, -ry + 1, (rx - 1) * 2, (ry - 1) * 2, [14, 14, 9, 9]);
            ctx.fill(); ctx.stroke();

            // 上半分のマイク銀グリル横スリット線
            ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
            ctx.lineWidth = 1.1;
            for (let gy = -ry + 6; gy <= 0; gy += 3.5) {
                ctx.beginPath(); ctx.moveTo(-rx + 4, gy); ctx.lineTo(rx - 4, gy); ctx.stroke();
            }

            // 額の審査ステータスLEDランプ
            const ledCol = isDead ? '#475569' : (awak ? ((t % 8 < 4) ? '#ef4444' : '#fef08a') : (heat >= 40 ? '#facc15' : (heat <= -25 ? '#38bdf8' : '#4ade80')));
            ctx.fillStyle = ledCol;
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(1, -ry + 6.5, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 鬼審査員の鋭いサングラス（クリムゾン＆ゴールド枠）
            ctx.save();
            ctx.fillStyle = isDead ? '#18181b' : (awak ? '#dc2626' : (heat <= -25 ? '#0284c7' : '#7f1d1d'));
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.7;
            // 左レンズ
            ctx.beginPath();
            ctx.moveTo(-14, -7); ctx.lineTo(-1, -4.5); ctx.lineTo(-3, 3.5); ctx.lineTo(-13, 2);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 右レンズ
            ctx.beginPath();
            ctx.moveTo(3, -4.5); ctx.lineTo(16.5, -7); ctx.lineTo(15.5, 2); ctx.lineTo(4.5, 3.5);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // ブリッジ
            ctx.beginPath(); ctx.moveTo(-1, -4); ctx.lineTo(3, -4); ctx.stroke();
            // レンズの白い閃光反射
            if (!isDead) {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(-10, -4.5); ctx.lineTo(-6, 1);
                ctx.moveTo(7, -4.5);   ctx.lineTo(11, 1);
                ctx.stroke();
            }
            ctx.restore();

            // 下部スピーカー口（攻撃・爆笑時はイコライザーバー発光！）
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.roundRect(-9, 8, 20, isAtk || isHurt ? 8 : 5, 2); ctx.fill();
            if (!isDead) {
                const eqCol = isHurt ? '#ef4444' : (awak ? '#fde047' : (heat <= -25 ? '#38bdf8' : '#a855f7'));
                ctx.fillStyle = eqCol;
                for (let b = 0; b < 5; b++) {
                    const bh = isAtk ? (3 + ((b * 3 + Math.floor(t / 2)) % 5)) : 2;
                    ctx.fillRect(-7 + b * 3.6, 12 - bh * 0.5, 2.2, bh);
                }
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isRedLampAwakened(fighter);
            const heat = getComedyHeat(fighter);
            const breath = Math.sin(t * 0.12) * 2.0;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -66 : -92 + breath * 0.4;
            let torsoLean = 0.05;
            let lFootX = -19, lFootY = -5;
            let rFootX = 21,  rFootY = -5;
            let lHandX = -20, lHandY = -124 + breath;
            let rHandX = 32,  rHandY = -132 + breath;
            let harisenAng = -0.75;
            let micStandAng = -1.25;

            if (pose === 'walk') {
                const cyc = t * 0.27;
                lFootX = -14 + Math.sin(cyc) * 21;
                rFootX = 16 - Math.sin(cyc) * 21;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 8;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 8;
            } else if (pose === 'crouch') {
                torsoLean = 0.16;
                rHandX = 26; rHandY = -98;
                harisenAng = -0.35;
            } else if (pose === 'hit' || pose === 'dizzy') {
                torsoLean = -0.22;
                hipX = -6;
                lHandX = -26; lHandY = -136;
                rHandX = 14;  rHandY = -138;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                if (atkVar === 'lowHeavy') {
                    hipY = -68;
                    torsoLean = 0.28 * ext;
                    lHandX = 18 + ext * 44; lHandY = -72;
                    micStandAng = 0.14;
                } else if (atkVar === 'fwdHeavy') {
                    torsoLean = 0.32 * ext;
                    lHandX = 26 + ext * 52; lHandY = -124;
                    micStandAng = 0.0;
                } else if (atkVar === 'special') {
                    torsoLean = 0.24 * ext;
                    rHandX = 36 + ext * 38; rHandY = -142 + ext * 22;
                    harisenAng = 0.55;
                } else {
                    torsoLean = 0.26 * ext;
                    rHandX = 34 + ext * 50; rHandY = -132;
                    harisenAng = ext > 0.5 ? 0.32 : -1.25;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58;
            const shY = hipY - cosT * 58;

            // 覚醒時・足元スポットライト＆黄金紙吹雪オーラ
            if (pose !== 'ko' && (awak || heat >= 50 || heat <= -30)) {
                const sg = ctx.createRadialGradient(0, -6, 6, 0, -6, 66);
                if (awak) {
                    sg.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
                    sg.addColorStop(0.6, 'rgba(250, 204, 21, 0.22)');
                    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                } else if (heat <= -30) {
                    sg.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
                    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                } else {
                    sg.addColorStop(0, 'rgba(250, 204, 21, 0.36)');
                    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                }
                ctx.fillStyle = sg;
                ctx.beginPath(); ctx.ellipse(0, -6, 66, 14, 0, 0, Math.PI * 2); ctx.fill();
            }

            // 後ろ腕（逆関節防止のため 'backArm' 使用！）＋サンパチマイクスタンド
            const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 31, 31, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 11, 9, '#3b0764', '#09090b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9, 7.2, '#4c1d95', '#09090b');
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.arc(lHandX, lHandY, 6, 0, Math.PI * 2); ctx.fill();
            if (pose !== 'ko') {
                drawMicStand(ctx, lHandX, lHandY, micStandAng, (atkVar === 'lowHeavy' || atkVar === 'fwdHeavy') ? 132 : 98);
            }

            // 脚（黒スラックス＋エナメル舞台靴：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 12.5, 9.6, '#0f172a', '#020617');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.6, 7.5, '#0f172a', '#020617');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 12.5, 9.6, '#1e1b4b', '#020617');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.6, 7.5, '#1e1b4b', '#020617');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // 胴体（紫×金の派手な漫才ステージスーツ）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            const suitG = H.cGrad(ctx, awak ? 'sanpachi_suit_a' : 'sanpachi_suit', 'linear', [-22, -66, 22, 10], awak
                ? [[0, '#7e22ce'], [0.55, '#991b1b'], [1, '#1e1030']]
                : [[0, '#7e22ce'], [0.55, '#581c87'], [1, '#2e1065']]);
            ctx.fillStyle = suitG;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-21, -64); ctx.quadraticCurveTo(0, -70, 21, -64);
            ctx.lineTo(18, 6); ctx.lineTo(-18, 6);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 金ピンストライプ縦線
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
            ctx.lineWidth = 1.1;
            [-12, -4, 4, 12].forEach(sx => {
                ctx.beginPath(); ctx.moveTo(sx, -62); ctx.lineTo(sx, 4); ctx.stroke();
            });

            // 白ワイシャツVゾーン＆金の胸ポケットチーフ
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(-8, -64); ctx.lineTo(8, -64); ctx.lineTo(1, -28);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.moveTo(8, -46); ctx.lineTo(16, -46); ctx.lineTo(13, -53); ctx.closePath(); ctx.fill();

            // 金ボタン×2
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(1, -22, 2.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(1, -10, 2.4, 0, Math.PI * 2); ctx.fill();

            // 頭部単一描画
            state.drawFace(ctx, { x: 2, y: -70, scale: 0.98 });

            // 覚醒時の頭上・回転赤ランプ！
            if (awak && pose !== 'ko') {
                drawRedExitLamp(ctx, 2, -132, t, 1.08);
            }
            ctx.restore();

            // 前腕（白手袋＋極太ハリセン！）
            const rElb = H.solveIK(shX + 13, shY + 5, rHandX, rHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 13, shY + 5, rElb.jx, rElb.jy, 11.5, 9.2, '#6b21a8', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.2, 7.4, '#7e22ce', '#09090b');

            if (pose !== 'ko') {
                drawHarisen(ctx, rHandX, rHandY, harisenAng, awak ? 98 : 76, awak, facingDir);
            }
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // ハリセン振り抜きアーク残像
            if (pose === 'attack' && af >= 4 && af <= 14 && atkVar !== 'lowHeavy' && atkVar !== 'fwdHeavy') {
                ctx.strokeStyle = awak ? 'rgba(250, 204, 21, 0.85)' : 'rgba(244, 114, 182, 0.72)';
                ctx.lineWidth = awak ? 9 : 6;
                ctx.beginPath();
                ctx.arc(rHandX + 14, rHandY, awak ? 88 : 68, -0.75, 0.65);
                ctx.stroke();
            }

            // 頭上「ウケ／スベり温度計」バッジ（左向き時は反転補正）
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - (awak ? 156 : 138));
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = awak ? 128 : 108;
                const badgeCol = awak ? '#ef4444' : (heat >= 40 ? '#facc15' : (heat <= -25 ? '#38bdf8' : '#a855f7'));
                ctx.fillStyle = 'rgba(15, 6, 26, 0.90)';
                ctx.strokeStyle = badgeCol;
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -7, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = awak ? '#fef08a' : (heat <= -25 ? '#bae6fd' : '#fef08a');
                ctx.font = '900 8.8px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                const txt = awak
                    ? '🚨 赤ランプ強制終了!!'
                    : (heat >= 40
                        ? `😂 ウケ爆笑 +${Math.round((heat / 100) * 18)}%`
                        : (heat <= -25 ? '🥶 スベり極寒モード' : `🎙️ 審査温度 ${heat >= 0 ? '+' : ''}${Math.round(heat)}`));
                ctx.fillText(txt, 0, 4.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'tsukkomiWave') {
                // ハリセン衝撃波（飛び道具）
                const r = awak ? 36 : 28;
                const wg = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
                wg.addColorStop(0, '#ffffff');
                wg.addColorStop(0.5, awak ? '#facc15' : '#e879f9');
                wg.addColorStop(1, 'rgba(168, 85, 247, 0)');
                ctx.fillStyle = wg;
                ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.55, Math.PI * 0.55); ctx.closePath(); ctx.fill();
                ctx.strokeStyle = awak ? '#fef08a' : '#ffffff';
                ctx.lineWidth = 3.2;
                ctx.beginPath(); ctx.arc(-4, 0, r * 0.85, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
            } else if (effect.kind === 'suberiBlizzard') {
                // スベりの極寒吹雪＆カラス（worldSpace）
                const fade = Math.max(0, 1 - f / Math.max(1, effect.maxLife || 42));
                ctx.save();
                ctx.globalAlpha = fade;
                const fg = ctx.createRadialGradient(effect.x, effect.y - 75, 10, effect.x, effect.y - 75, 150);
                fg.addColorStop(0, 'rgba(186, 230, 253, 0.52)');
                fg.addColorStop(0.6, 'rgba(56, 189, 248, 0.25)');
                fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = fg;
                ctx.beginPath(); ctx.arc(effect.x, effect.y - 75, 150, 0, Math.PI * 2); ctx.fill();
                // 頭上を横切るカラス
                drawCrowIcon(ctx, effect.x - 110 + f * 6.5, effect.y - 195 + Math.sin(f * 0.35) * 10, f * 0.45);
                // 雪の結晶パーティクル
                ctx.fillStyle = '#e0f2fe';
                for (let i = 0; i < 10; i++) {
                    const sx = effect.x - 95 + ((i * 37 + f * 5) % 190);
                    const sy = effect.y - 160 + ((i * 29 + f * 3) % 150);
                    ctx.beginPath(); ctx.arc(sx, sy, 3.0, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            } else if (effect.kind === 'failStampDrop') {
                // 崩し『不合格スタンプ・強制退場』(worldSpace)
                const prog = Math.min(1, f / 9);
                const dropY = effect.y - 230 * (1 - prog) - 82;
                const fade = f > 18 ? Math.max(0, 1 - (f - 18) / 10) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                // 巨大ゴム印スタンプ本体
                if (f <= 16) {
                    ctx.fillStyle = '#7f1d1d';
                    ctx.strokeStyle = '#facc15';
                    ctx.lineWidth = 2.4;
                    ctx.beginPath(); ctx.roundRect(effect.x - 18, dropY - 68, 36, 44, 12); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#dc2626';
                    ctx.fillRect(effect.x - 56, dropY - 26, 112, 26);
                    ctx.strokeRect(effect.x - 56, dropY - 26, 112, 26);
                }
                if (f >= 8) {
                    drawFailStampMark(ctx, effect.x, effect.y - 84, 134, 58, -0.14);
                }
                ctx.restore();
            } else if (effect.kind === 'sanpachiSuper') {
                // 超必殺『スベり地獄・爆笑フィナーレ』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x;
                const gY = effect.y;
                const fade = f > 42 ? Math.max(0, 1 - (f - 42) / 10) : 1;

                ctx.save();
                ctx.globalAlpha = fade;

                // 左右の劇場赤カーテン幕
                ctx.fillStyle = 'rgba(127, 29, 29, 0.82)';
                ctx.fillRect(0, 0, 68, Ht);
                ctx.fillRect(W - 68, 0, 68, Ht);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(64, 0, 5, Ht);
                ctx.fillRect(W - 69, 0, 5, Ht);

                if (f < 22) {
                    // 前半：極寒スベり地獄（氷青背景＋カラス3羽）
                    ctx.fillStyle = 'rgba(8, 47, 73, 0.45)';
                    ctx.fillRect(68, 0, W - 136, Ht);
                    for (let c = 0; c < 3; c++) {
                        drawCrowIcon(ctx, 110 + ((f * 26 + c * 210) % 680), 95 + c * 42, f * 0.5 + c);
                    }
                    ctx.fillStyle = '#bae6fd';
                    ctx.font = '900 28px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('🥶 シーーーン… スベり地獄!!', W * 0.5, 110);
                } else {
                    // 後半：黄金スポットライト＋特大黄金ハリセン＋満場大爆笑!!
                    const spotG = ctx.createLinearGradient(tx, 0, tx, gY);
                    spotG.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
                    spotG.addColorStop(1, 'rgba(250, 204, 21, 0.14)');
                    ctx.fillStyle = spotG;
                    ctx.beginPath();
                    ctx.moveTo(tx - 48, 0); ctx.lineTo(tx + 48, 0);
                    ctx.lineTo(tx + 145, gY); ctx.lineTo(tx - 145, gY);
                    ctx.closePath(); ctx.fill();

                    // 特大黄金ハリセン叩きつけ！
                    const slapProg = Math.min(1, (f - 22) / 10);
                    drawHarisen(ctx, tx - 105, gY - 110, -1.2 + slapProg * 1.65, 175, true, 1);

                    if (f >= 30) {
                        drawFailStampMark(ctx, tx, gY - 95, 180, 72, -0.1);
                    }
                    ctx.fillStyle = '#fef08a';
                    ctx.strokeStyle = '#78350f';
                    ctx.lineWidth = 4;
                    ctx.font = '900 30px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    const cap = '😂💥 満場大爆笑フィナーレ!!（でも不合格!!）';
                    ctx.strokeText(cap, W * 0.5, 112);
                    ctx.fillText(cap, W * 0.5, 112);
                }
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isRedLampAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { heat: 0, redLampAwakened: false, blizzardCd: 0, whiffCheckPending: false });

            if (['heavy', 'lowHeavy', 'fwdHeavy', 'special'].includes(moveKey)) {
                cs.whiffCheckPending = true;
            }

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                sanpachiAudio.playHarisenSlap(moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainFwd');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('👋 なんでやねん!!', fighter.x, fighter.y - 205, '#facc15');
                }
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                sanpachiAudio.playHarisenSlap(true);
                if (moveKey === 'comboFinish') {
                    sanpachiAudio.playAudienceLaugh();
                    battleCtx.spawnCallout('😂 黄金ハリセン大オチ!!', fighter.x, fighter.y - 215, '#fde047');
                }
            } else if (moveKey === 'heavy') {
                sanpachiAudio.playHarisenSlap(true);
                battleCtx.spawnCallout(awak ? '✨ 黄金極太ハリセン!!' : '💥 極太ハリセン・フルスイング!!', fighter.x, fighter.y - 210, awak ? '#fde047' : '#e879f9');
                battleCtx.spawnProjectile({
                    kind: 'tsukkomiWave',
                    name: 'ツッコミ衝撃波',
                    delayFrames: 7,
                    y: fighter.y - 115,
                    speed: awak ? 16.5 : 13.8,
                    radius: awak ? 36 : 30,
                    hitHeight: 105,
                    damage: awak ? 76 : 62,
                    hitLevel: 'high',
                    data: { awak }
                });
            } else if (moveKey === 'lowHeavy') {
                sanpachiAudio.playHarisenSlap(false);
                battleCtx.spawnCallout('🎙️ ボケ殺し・足元払い!!', fighter.x, fighter.y - 195, '#c084fc');
            } else if (moveKey === 'fwdHeavy') {
                sanpachiAudio.playHarisenSlap(true);
                battleCtx.spawnCallout('🎙️⚡ サンパチマイク突撃!!', fighter.x, fighter.y - 205, '#facc15');
            } else if (moveKey === 'special') {
                sanpachiAudio.playFailBuzzer();
                const stampX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * Math.min(245, Math.max(85, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 150);
                battleCtx.spawnCallout('🚨 ブブー!! 不合格・強制退場!!', stampX, battleCtx.GROUND_Y - 210, '#ef4444');
                battleCtx.spawnEffect({
                    kind: 'failStampDrop',
                    x: stampX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true
                });
            } else if (moveKey === 'super') {
                sanpachiAudio.playCrowSuberi();
                sanpachiAudio.playFailBuzzer();
                battleCtx.flashScreen('#a855f7', 10);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout('🎙️🔥 スベり地獄・爆笑フィナーレ!!', fighter.x, fighter.y - 230, '#fef08a');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * Math.min(410, Math.max(110, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 190);

                battleCtx.spawnEffect({
                    kind: 'sanpachiSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 52,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [8, 15, 24, 32];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -30 && Math.abs(opponent.x - fx.x) <= 210;
                            if (inFront) {
                                const isFinal = (fx.frame === 32);
                                fighter.hasHit = true;
                                if (fx.frame === 24) sanpachiAudio.playAudienceLaugh();
                                if (isFinal) {
                                    sanpachiAudio.playHarisenSlap(true);
                                    sanpachiAudio.playFailBuzzer();
                                    ctx2.flashScreen('#fef08a', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 95, '#facc15', '#ef4444', 210, 8, 20);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, isFinal ? '#fde047' : '#bae6fd', isFinal ? 28 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '満場大爆笑・不合格ハリセン' : 'スベり極寒吹雪',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 172 : 155) : (awak ? 64 : 58),
                                    hitstun: isFinal ? 44 : 18,
                                    pushback: isFinal ? 34 : 5,
                                    launchVy: isFinal ? -12.5 : -2.5,
                                    meterGain: 0,
                                    hitLevel: 'mid',
                                    isSuper: isFinal,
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
            const cs = fighter.customState || (fighter.customState = { heat: 0, redLampAwakened: false, blizzardCd: 0, whiffCheckPending: false });
            cs.whiffCheckPending = false;
            const prevHeat = cs.heat || 0;
            cs.heat = Math.min(100, prevHeat + (damage >= 100 ? 28 : 18));
            if (prevHeat < 40 && cs.heat >= 40) {
                sanpachiAudio.playAudienceLaugh();
                battleCtx.spawnCallout('😂 ウケた!! 客席爆笑(攻撃UP!)', fighter.x, fighter.y - 215, '#fde047');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { heat: 0, redLampAwakened: false, blizzardCd: 0, whiffCheckPending: false });
            if ((cs.blizzardCd || 0) > 0) cs.blizzardCd--;

            const opponent = battleCtx.opponent;
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // スベり吹雪チェック：強／崩しがヒットせず硬直終盤に入ったら極寒カラス吹雪発生！
            if (cs.whiffCheckPending && fighter.state === 'attack') {
                const mv = fighter.getCurrentMove ? fighter.getCurrentMove() : null;
                if (mv && fighter.attackFrame >= mv.activeEnd + 2) {
                    cs.whiffCheckPending = false;
                    if ((!fighter.hasHit || fighter.wasBlocked) && (cs.blizzardCd || 0) <= 0) {
                        cs.heat = Math.max(-100, (cs.heat || 0) - 32);
                        cs.blizzardCd = 150;
                        sanpachiAudio.playCrowSuberi();
                        battleCtx.spawnCallout('🥶 スベった!! 極寒カラス吹雪(周囲鈍足!)', fighter.x, fighter.y - 210, '#7dd3fc');
                        battleCtx.spawnEffect({
                            kind: 'suberiBlizzard',
                            x: fighter.x,
                            y: battleCtx.GROUND_Y,
                            life: 44,
                            worldSpace: true
                        });
                        if (opponent && opponent.hp > 0 && opponent.id !== 'matron' && Math.abs(opponent.x - fighter.x) <= 235) {
                            opponent.customState = opponent.customState || {};
                            opponent.customState.sanpachiChillTimer = 180;
                            battleCtx.spawnCallout('❄️ スベりの寒気!! (3秒間鈍足)', opponent.x, opponent.y - 185, '#bae6fd');
                        }
                    }
                }
            } else if (fighter.state !== 'attack') {
                cs.whiffCheckPending = false;
            }

            // 相手の寒気デバフ処理（3秒間移動減速＋白い息パーティクル）
            if (opponent && opponent.customState && (opponent.customState.sanpachiChillTimer || 0) > 0) {
                opponent.customState.sanpachiChillTimer--;
                if (opponent.state === 'walk') {
                    opponent.vx *= 0.72;
                }
                if (fighter.animTime % 14 === 0) {
                    battleCtx.pushParticle({
                        x: opponent.x + (Math.random() - 0.5) * 30,
                        y: opponent.y - 95 - Math.random() * 35,
                        vx: (Math.random() - 0.5) * 1.2,
                        vy: -1.4,
                        color: '#bae6fd',
                        size: 3.5,
                        life: 16
                    });
                }
            }

            // HP40%以下で『強制終了・赤ランプ覚醒』発動！
            if (!cs.redLampAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.redLampAwakened = true;
                cs.heat = Math.max(cs.heat || 0, 60);
                sanpachiAudio.playRedLampAlarm();
                battleCtx.flashScreen('#ef4444', 10);
                battleCtx.shakeScreen(14, 10);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 110, '#ef4444', '#facc15', 180, 7, 16);
                battleCtx.spawnCallout('🚨 強制終了・赤ランプ覚醒!! (黄金特大ハリセン解禁!)', fighter.x, fighter.y - 235, '#fef08a');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.redLampAwakened) {
                cs.redLampAwakened = false;
                cs.heat = 0;
            }

            // 攻撃力補正（ウケ温度最大+18% ＋ 赤ランプ覚醒+14%）
            const baseAtk = fighter.baseAtkMult || 1.08;
            const heatBonus = Math.max(0, (cs.heat || 0) / 100) * 0.18;
            const lampBonus = cs.redLampAwakened ? 0.14 : 0;
            fighter.atkMult = Number((baseAtk * (1 + heatBonus + lampBonus)).toFixed(3));

            if (cs.redLampAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.085);
            }
        }
    });
})();
