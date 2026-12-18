'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入⑦：異星観測体「観測者グレイ（CODE: ZETA-00）」(zeta00)
 * - 解放条件：チャレンジ2周目（裏）STAGE 25以降で「ノーコンティニュー勝利」または「超必殺フィニッシュ勝利」で
 *   砂嵐画面ジャック演出と共に乱入！撃破でプレイアブル解放！
 * - 見た目：灰白の細い体躯、やや大きな逆三角形の頭、瞬きしない真っ黒な巨大アーモンドアイ、無表情。
 *   足音ゼロで地面から常時浮遊し、指先をわずかに上げる／首を傾げる無機質なモーションで戦う。
 * - 固有ギミック①『上空UFO追従＆ミステリーサークル照準』：
 *   画面上空を銀色の円盤（UFO）が慣性つきでスライド飛行し、真下の地面に幾何学照準（ミステリーサークル）を投影！
 * - 固有ギミック②『↓＋強：トラクタービーム（検体回収＆牛ドロップ）』：
 *   上空UFOが急停止して真下へ緑の円錐ビームを照射！
 *   ・ヒット時：相手を宙吊りにしてUFOまで吸い上げ、白色解析フラッシュのあと地面へ無造作に叩き落とす！
 *   ・空振り時（不要検体投棄）：ハッチから耳標付きのホルスタイン牛が低い「モー…」エコー付きで落下し、
 *     着地バウンド後にパニックで前方へ突進する飛び道具になる（約15%で緑発光する『被験体牛（強化型）』落下！）。
 * - 固有ギミック③『崩し：テレキネシス・ロック』：
 *   ガードごと相手を紫〜白グリッチで拘束し、強制的に上空UFOの照準真下へ引き寄せて浮かせる（↓＋強へ確定連携！）。
 * - ピンチ姿（HP35%以下）：『臨界観測・マザーシップ襲来』
 *   黒い瞳が白いノイズ光へ変貌しグリッチ振動！上空UFOが漆黒＆赤点滅の巨大マザーシップに大型化！
 *   ビーム幅1.5倍・攻撃+14%・空振り時は牛が2頭同時落下！
 * - 超必殺：『完全誘拐（ABDUCTION PROTOCOL）』
 *   暗視スコープ風グリーン暗転＋心電図波形の中、マザーシップが相手を完全吸引＆大量の牛と共に吐き出し衛星プラズマ砲で焼き切る！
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

    const zetaAudio = {
        // 不気味な念力パルス＆重低音ハム
        playPsychoPulse(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = heavy ? [72, 138, 520] : [96, 189, 640];
            freqs.forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i === 0 ? 'sine' : (i === 1 ? 'triangle' : 'sawtooth');
                o.frequency.setValueAtTime(f, now);
                o.frequency.exponentialRampToValueAtTime(f * (i === 2 ? 0.45 : 0.88), now + (heavy ? 0.28 : 0.14));
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(i === 0 ? 0.22 : (i === 1 ? 0.11 : 0.05), now + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.30 : 0.16));
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + (heavy ? 0.32 : 0.18));
            });
        },
        // 冷徹な衛星レーザー音
        playOrbitalScan() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(1780, now);
            o.frequency.exponentialRampToValueAtTime(220, now + 0.20);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.24);
        },
        // UFOトラクタービーム特有のうねる電子吸引音
        playTractorBeam(longMode) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const dur = longMode ? 0.65 : 0.38;
            const carrier = ac.createOscillator();
            const lfo = ac.createOscillator();
            const lfoGain = ac.createGain();
            const g = ac.createGain();
            carrier.type = 'sine';
            carrier.frequency.setValueAtTime(longMode ? 240 : 320, now);
            carrier.frequency.linearRampToValueAtTime(longMode ? 520 : 440, now + dur);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(14, now);
            lfoGain.gain.setValueAtTime(42, now);
            lfo.connect(lfoGain);
            lfoGain.connect(carrier.frequency);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.18, now + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            carrier.connect(g); g.connect(ac.destination);
            carrier.start(now); lfo.start(now);
            carrier.stop(now + dur + 0.02); lfo.stop(now + dur + 0.02);
        },
        // 低いエコー付きのシュールな「モー…」合成音
        playCowMoo(enhanced) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [0, 0.14].forEach((delay, echoIdx) => {
                const o = ac.createOscillator();
                const filt = ac.createBiquadFilter();
                const g = ac.createGain();
                o.type = 'sawtooth';
                const baseF = enhanced ? 132 : 108;
                o.frequency.setValueAtTime(baseF * 1.15, now + delay);
                o.frequency.linearRampToValueAtTime(baseF * 0.84, now + delay + 0.32);
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(enhanced ? 540 : 390, now + delay);
                filt.frequency.linearRampToValueAtTime(280, now + delay + 0.32);
                filt.Q.setValueAtTime(3.2, now + delay);
                const vol = echoIdx === 0 ? 0.22 : 0.08;
                g.gain.setValueAtTime(0.001, now + delay);
                g.gain.linearRampToValueAtTime(vol, now + delay + 0.04);
                g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.36);
                o.connect(filt); filt.connect(g); g.connect(ac.destination);
                o.start(now + delay); o.stop(now + delay + 0.38);
            });
        },
        // 無線ノイズ＆グリッチ砂嵐音
        playRadioStatic(durSec) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const d = durSec || 0.20;
            try {
                const len = Math.floor(ac.sampleRate * d);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i * 0.08));
                const src = ac.createBufferSource();
                src.buffer = buf;
                const filt = ac.createBiquadFilter();
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(1400, now);
                const g = ac.createGain();
                g.gain.setValueAtTime(0.16, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + d);
                src.connect(filt); filt.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + d + 0.02);
            } catch (_) {}
        }
    };

    function isMothershipAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.mothershipAwakened);
    }

    function getMyOverheadUfo(fighter) {
        if (!fighter) return null;
        return window.BABCharRegistry.getEffects().find(fx => fx.kind === 'zetaOverheadUfo' && fx.owner === fighter && fx.life > 0) || null;
    }

    // 上空UFOの描画（通常＝銀色円盤 / ピンチ覚醒＝漆黒＆赤点滅マザーシップ）
    function drawSaucerSprite(ctx, x, y, scale, t, isMothership, beamActive) {
        ctx.save();
        ctx.translate(x, y);
        const sc = (scale || 1) * (isMothership ? 1.52 : 1.0);
        ctx.scale(sc, sc);
        const hover = Math.sin((t || 0) * 0.14) * 2.5;
        ctx.translate(0, hover);

        // 下部発光ハッチオーラ
        const glowR = beamActive ? 54 : 30;
        const ug = ctx.createRadialGradient(0, 12, 3, 0, 12, glowR);
        ug.addColorStop(0, isMothership ? 'rgba(248, 113, 113, 0.72)' : 'rgba(74, 222, 128, 0.65)');
        ug.addColorStop(0.55, isMothership ? 'rgba(16, 185, 129, 0.30)' : 'rgba(16, 185, 129, 0.22)');
        ug.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ug;
        ctx.beginPath(); ctx.ellipse(0, 12, glowR, glowR * 0.45, 0, 0, Math.PI * 2); ctx.fill();

        // 上部ガラスドーム
        const domeG = H.cGrad(ctx, isMothership ? 'zeta_dome_m' : 'zeta_dome', 'radial', [-6, -16, 2, 0, -10, 26], isMothership
            ? [[0, '#fecaca'], [0.45, '#450a0a'], [1, '#09090b']]
            : [[0, '#e0f2fe'], [0.5, '#475569'], [1, '#0f172a']]);
        ctx.fillStyle = domeG;
        ctx.strokeStyle = isMothership ? '#ef4444' : '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -4, 22, Math.PI, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 円盤メインボディ（冷たい金属装甲）
        const hullG = H.cGrad(ctx, isMothership ? 'zeta_hull_m' : 'zeta_hull', 'linear', [-52, -8, 52, 16], isMothership
            ? [[0, '#18181b'], [0.5, '#3f3f46'], [1, '#09090b']]
            : [[0, '#94a3b8'], [0.45, '#f1f5f9'], [1, '#334155']]);
        ctx.fillStyle = hullG;
        ctx.strokeStyle = isMothership ? '#ef4444' : '#1e293b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, 2, 52, 13, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // マザーシップ時は両翼フィン＆アンテナ追加
        if (isMothership) {
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4;
            [-1, 1].forEach(sd => {
                ctx.beginPath();
                ctx.moveTo(sd * 44, -2); ctx.lineTo(sd * 64, 6); ctx.lineTo(sd * 46, 10);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            });
        }

        // 外周の回転点滅ライト（不気味な緑／赤）
        const lightCount = isMothership ? 7 : 5;
        const activeIdx = Math.floor((t || 0) / 5) % lightCount;
        for (let i = 0; i < lightCount; i++) {
            const frac = (i / (lightCount - 1)) * 2 - 1;
            const lx = frac * 38;
            const ly = 3 + Math.cos(frac * Math.PI * 0.5) * 4;
            const isLit = (i === activeIdx || beamActive);
            ctx.fillStyle = isMothership
                ? (isLit ? '#ef4444' : '#450a0a')
                : (isLit ? '#4ade80' : '#064e3b');
            ctx.beginPath(); ctx.arc(lx, ly, isLit ? 3.5 : 2.3, 0, Math.PI * 2); ctx.fill();
        }

        // 下部トラクタービーム射出ハッチ
        ctx.fillStyle = beamActive ? '#bbf7d0' : '#064e3b';
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(0, 12, 16, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.restore();
    }

    // 地面に浮かぶ幾何学ミステリーサークル照準
    function drawCropCircleTarget(ctx, x, y, halfW, t, isMothership, activeBeam) {
        ctx.save();
        ctx.translate(x, y);
        const col = activeBeam
            ? 'rgba(134, 239, 172, 0.92)'
            : (isMothership ? 'rgba(248, 113, 113, 0.58)' : 'rgba(74, 222, 128, 0.48)');
        ctx.strokeStyle = col;
        ctx.lineWidth = activeBeam ? 2.6 : 1.6;
        ctx.beginPath(); ctx.ellipse(0, -2, halfW, 11, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -2, halfW * 0.56, 6.2, 0, 0, Math.PI * 2); ctx.stroke();

        // 回転する幾何学クロス＆小円（ミステリーサークル紋様）
        const ang = (t || 0) * 0.04;
        for (let i = 0; i < 4; i++) {
            const a = ang + (i * Math.PI) / 2;
            const px = Math.cos(a) * halfW * 0.78;
            const py = -2 + Math.sin(a) * 8.5;
            ctx.beginPath(); ctx.arc(px, py, 3.0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
    }

    // 真顔＆耳標付きのホルスタイン牛（約15%で緑発光『被験体牛（強化型）』！）
    function drawSpecimenCow(ctx, x, y, scale, facing, enhanced, frame, airborne) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale((facing || 1) * (scale || 1), scale || 1);
        if (airborne) {
            ctx.rotate(Math.sin((frame || 0) * 0.16) * 0.16);
        }

        // 被験体牛の蛍光グリーンオーラ
        if (enhanced) {
            const eg = ctx.createRadialGradient(0, -14, 4, 0, -14, 38);
            eg.addColorStop(0, 'rgba(74, 222, 128, 0.65)');
            eg.addColorStop(1, 'rgba(74, 222, 128, 0)');
            ctx.fillStyle = eg;
            ctx.beginPath(); ctx.arc(0, -14, 38, 0, Math.PI * 2); ctx.fill();
        }

        const runCycle = airborne ? 0 : Math.sin((frame || 0) * 0.65) * 8;
        // 4本の脚（落下中は棒立ち脱力・着地後はパニック突進！）
        ctx.strokeStyle = enhanced ? '#bbf7d0' : '#f8fafc';
        ctx.lineWidth = 4.6; ctx.lineCap = 'round';
        [[-14, runCycle], [-7, -runCycle], [8, -runCycle], [15, runCycle]].forEach(lg => {
            ctx.beginPath(); ctx.moveTo(lg[0], -10); ctx.lineTo(lg[0] + lg[1], 4); ctx.stroke();
            ctx.fillStyle = '#18181b';
            ctx.fillRect(lg[0] + lg[1] - 2.5, 2, 5, 3);
        });

        // 胴体（白＋ホルスタイン黒ブチ模様）
        ctx.fillStyle = enhanced ? '#dcfce7' : '#f8fafc';
        ctx.strokeStyle = enhanced ? '#22c55e' : '#1e293b'; ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.roundRect(-22, -28, 42, 22, 8); ctx.fill(); ctx.stroke();

        // ホルスタイン黒斑点
        ctx.fillStyle = enhanced ? '#14532d' : '#18181b';
        ctx.beginPath();
        ctx.ellipse(-8, -20, 8, 6, 0.2, 0, Math.PI * 2);
        ctx.ellipse(8, -14, 6, 5, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // しっぽ
        ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(-30, -14); ctx.stroke();

        // 頭部（真顔のホルスタイン！）
        ctx.fillStyle = enhanced ? '#dcfce7' : '#f8fafc';
        ctx.strokeStyle = enhanced ? '#16a34a' : '#1e293b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(14, -34, 17, 17, 5); ctx.fill(); ctx.stroke();
        // ピンクの鼻口部
        ctx.fillStyle = enhanced ? '#86efac' : '#fbcfe8';
        ctx.beginPath(); ctx.roundRect(22, -24, 11, 8, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.arc(26, -20, 1.1, 0, Math.PI * 2); ctx.arc(30, -20, 1.1, 0, Math.PI * 2); ctx.fill();
        // ツノ＆黄色い実験耳標（タグ）！
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.moveTo(18, -34); ctx.lineTo(15, -40); ctx.lineTo(21, -34); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1;
        ctx.fillRect(10, -31, 6, 5); ctx.strokeRect(10, -31, 6, 5);
        // 無表情な真顔の目（強化牛は蛍光緑に光る！）
        ctx.fillStyle = enhanced ? '#22c55e' : '#09090b';
        ctx.beginPath(); ctx.arc(24, -29, enhanced ? 2.4 : 1.8, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    }

    function dropSpecimenCow(fighter, opponent, dropX, dir, battleCtx, delayFrames) {
        const isEnhanced = Math.random() < 0.18; // 約18%で被験体牛（強化型）！
        battleCtx.spawnEffect({
            kind: 'specimenCowProj',
            x: dropX,
            y: 86,
            vx: 0,
            vy: 4.5,
            gravity: 0.62,
            facing: dir,
            delayFrames: delayFrames || 0,
            life: 115,
            maxLife: 115,
            worldSpace: true,
            isProjectile: true,
            hitbox: { rx: isEnhanced ? 42 : 34, ry: 72 },
            move: {
                name: isEnhanced ? '被験体牛ドロップ（強化型）' : '余剰検体投棄（牛）',
                variant: 'lowHeavy',
                baseType: 'heavy',
                damage: isEnhanced ? 128 : 88,
                hitstun: 24,
                pushback: isEnhanced ? 22 : 15,
                meterGain: isEnhanced ? 20 : 12,
                hitLevel: 'mid',
                causesKnockdown: isEnhanced
            },
            data: { enhanced: isEnhanced, bounced: 0, mooPlayed: false },
            onUpdate(fx, ctx2) {
                if (fx.data && !fx.data.mooPlayed) {
                    fx.data.mooPlayed = true;
                    zetaAudio.playCowMoo(isEnhanced);
                    if (isEnhanced) {
                        ctx2.spawnCallout('🐄🧪 被験体牛（強化型）投棄!!', fx.x, 128, '#4ade80');
                    }
                }
                const gY = battleCtx.GROUND_Y - 6;
                if (fx.y >= gY) {
                    fx.y = gY;
                    if (fx.data && fx.data.bounced === 0) {
                        fx.data.bounced = 1;
                        fx.vy = -7.2;
                        fx.vx = dir * (isEnhanced ? 11.2 : 8.2);
                        ctx2.shakeScreen(6, 5);
                        ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 6, isEnhanced ? '#4ade80' : '#e2e8f0', 10);
                    } else {
                        fx.vy = 0;
                        fx.gravity = 0;
                        fx.vx = dir * (isEnhanced ? 12.2 : 8.8);
                    }
                }
            },
            onHit(owner, target, ctx2) {
                if (isEnhanced && target && target.hp > 0) {
                    zetaAudio.playRadioStatic(0.18);
                    ctx2.spawnCallout('📡🐄 被験体ノイズ衝撃!!', target.x, target.y - 170, '#4ade80');
                }
            }
        });
    }

    function ensureOverheadUfo(fighter, battleCtx) {
        let ufo = getMyOverheadUfo(fighter);
        if (ufo) return ufo;
        const initX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + (fighter.facing || 1) * 90));
        ufo = battleCtx.spawnEffect({
            kind: 'zetaOverheadUfo',
            x: initX,
            y: 66,
            life: 99999,
            maxLife: 99999,
            worldSpace: true,
            data: { lockTimer: 0, beamTimer: 0, beamWidth: 76, abductTargetY: 0 },
            onUpdate(fx) {
                if (typeof gameState !== 'undefined' && gameState !== 'playing') {
                    fx.life = 0;
                    return;
                }
                if (fx.life > 0) fx.life = 99999;
                const d = fx.data || (fx.data = { lockTimer: 0, beamTimer: 0, beamWidth: 76 });
                if (d.beamTimer > 0) d.beamTimer--;
                if (d.lockTimer > 0) {
                    d.lockTimer--;
                } else if (fighter && fighter.hp > 0) {
                    // 本体のやや前方を滑らかな慣性でスライド追従！
                    const desiredX = Math.max(
                        battleCtx.STAGE_LEFT + 45,
                        Math.min(battleCtx.STAGE_RIGHT - 45, fighter.x + (fighter.facing || 1) * 110)
                    );
                    fx.x += (desiredX - fx.x) * 0.055;
                }
                if (fighter && fighter.customState) {
                    fighter.customState.ufoX = fx.x;
                }
            }
        });
        return ufo;
    }

    window.BABCharRegistry.register({
        id: 'zeta00',
        name: '観測者グレイ',
        title: '👽 CODE: ZETA-00',
        type: 'tricky',
        rawTypeLabel: '念力・上空UFO誘拐＆牛ドロップ',
        color: '#4ade80',
        subColor: '#cbd5e1',
        cardColorClass: 'text-emerald-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S25〜・ノーコンティニュー勝利/超必殺KO勝利）で解放',
        rumorHint: '裏チャレンジ終盤（25戦目以降）、ノーコンティニューか超必殺フィニッシュで勝利すると画面に砂嵐が走り、空から緑の光と共に謎の宇宙人と「牛」が降ってくるらしい…（2周目限定）',
        desc: '上空UFO誘拐＆空振り牛ドロップ・念力引き寄せ',
        summary: '瞬きも感情もない不気味なグレイ型宇宙人！上空を慣性追従するUFOへ崩し『テレキネシス』で相手を運び、↓＋強『トラクタービーム』で誘拐！ビーム空振り時はハッチから牛（低確率で強化被験体牛）が降ってくる！',

        headRx: 19,
        headRy: 23,
        portraitScale: 0.62,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1080,
            atk: 1.09,
            speed: 6.3,
            cpuSpeed: 5.7,
            mtr: 1.14,
            jumpVy: -17.4,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'サイコ・ノイズ（念力波）',
                cmd: '弱',
                attr: 'high',
                damage: 52,
                range: 192,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 2.2, hitstun: 17, pushback: 10
            },
            light2: {
                name: 'テレキネティック・パルス',
                attr: 'high',
                damage: 58,
                range: 206,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'グラビティ・ドロップ',
                attr: 'mid',
                damage: 86,
                range: 220,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'オービタル・クロスビーム',
                attr: 'mid',
                damage: 130,
                range: 235,
                startup: 6, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'オービタル・スキャン（衛星レーザー）',
                cmd: '強（上空レーザー照射!）',
                attr: 'high',
                damage: 120,
                range: 310,
                startup: 8, active: 10, recovery: 12,
                lungeSpeed: 0, hitstun: 23, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '位相シフト突進',
                cmd: '→＋強',
                attr: 'mid',
                damage: 132,
                range: 245,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 14.2, hitstun: 25, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: 'トラクタービーム（検体回収／牛ドロップ）',
                cmd: '↓＋強（当:誘拐 / 外:牛落下!）',
                attr: 'mid',
                damage: 138,
                range: 360,
                startup: 9, active: 14, recovery: 14,
                lungeSpeed: 0, hitstun: 28, pushback: 14,
                knockdown: true,
                suppressMeleeHit: true
            },
            airHeavy: {
                name: '反重力サスペンション（幾何学弾）',
                cmd: '空中＋強（滞空投下!）',
                attr: 'mid',
                damage: 112,
                range: 240,
                startup: 6, active: 9, recovery: 11,
                hoverAir: true,
                suppressMeleeHit: true
            },
            special: {
                name: 'テレキネシス・ロック（UFO下へ念力誘導）',
                cmd: '崩しボタン（UFO真下へ運搬!）',
                attr: 'break',
                damage: 142,
                range: 265,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 2.0, hitstun: 30, pushback: 4,
                knockdown: false
            },
            super: {
                name: '完全誘拐（ABDUCTION PROTOCOL）',
                cmd: '超必殺ボタン（暗視暗転＆牛の雨＋衛星砲!）',
                attr: 'super',
                damage: 372,
                range: 480,
                startup: 5, active: 46, recovery: 15,
                lungeSpeed: 0, hitstun: 46, pushback: 36,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                mothershipAwakened: false,
                ufoX: fighter.x + (fighter.facing || 1) * 100
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -25;
            const rx = headInfo.headRx || 19;
            const ry = headInfo.headRy || 23;
            const t = headInfo.animTime || 0;
            const awak = isMothershipAwakened(fighter);
            const glitchX = awak && (t % 7 < 2) ? ((t % 3) - 1) * 2.2 : 0;

            ctx.save();
            ctx.translate(hx + glitchX, hy);

            // 細い灰白の首
            ctx.fillStyle = '#94a3b8';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-5, ry - 6, 10, 16, 3); ctx.fill(); ctx.stroke();

            // 逆三角形〜洋梨型の不気味なグレイ頭部（滑らかで冷たい灰白色）
            const headG = H.cGrad(ctx, awak ? 'zeta_h_a' : 'zeta_h', 'radial', [-4, -10, 3, 0, -4, 30], awak
                ? [[0, '#f1f5f9'], [0.55, '#cbd5e1'], [1, '#334155']]
                : [[0, '#e2e8f0'], [0.58, '#94a3b8'], [1, '#334155']]);
            ctx.fillStyle = headG;
            ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, -ry - 2);
            ctx.bezierCurveTo(rx + 6, -ry - 1, rx + 5, -2, rx * 0.55, ry * 0.58);
            ctx.quadraticCurveTo(2, ry + 1, 0, ry);
            ctx.quadraticCurveTo(-2, ry + 1, -rx * 0.55, ry * 0.58);
            ctx.bezierCurveTo(-rx - 5, -2, -rx - 6, -ry - 1, 0, -ry - 2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 一度も瞬きしない真っ黒な巨大アーモンドアイ（ピンチ覚醒時は真っ白なノイズ光！）
            const drawAlmondEye = (ex, ey, tilt) => {
                ctx.save();
                ctx.translate(ex, ey);
                ctx.rotate(tilt);
                ctx.fillStyle = awak ? '#ffffff' : '#020617';
                ctx.strokeStyle = awak ? '#4ade80' : '#0f172a';
                ctx.lineWidth = awak ? 1.8 : 1.2;
                ctx.beginPath();
                ctx.moveTo(-7.8, 0);
                ctx.quadraticCurveTo(0, -6.2, 7.8, 0);
                ctx.quadraticCurveTo(0, 6.2, -7.8, 0);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                if (awak) {
                    // 砂嵐ノイズライン
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
                    ctx.fillRect(-5, ((t * 3) % 7) - 3, 10, 1.4);
                } else {
                    // 微かな冷たい白ハイライトのみ（感情ゼロ）
                    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
                    ctx.beginPath(); ctx.ellipse(-2.6, -1.6, 2.0, 1.0, -0.3, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            };
            drawAlmondEye(-7.2, 1.5, 0.34);
            drawAlmondEye(8.2, 1.5, -0.34);

            // 小さな鼻孔2点＆決して動かない一文字のスリット口
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(-1.0, 9.5, 0.85, 0, Math.PI * 2);
            ctx.arc(2.0, 9.5, 0.85, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(-3.2, 14.5); ctx.lineTo(4.2, 14.5); ctx.stroke();

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isMothershipAwakened(fighter);
            const hoverY = pose === 'ko' ? 0 : (-14 + Math.sin(t * 0.08) * 5.5);
            const glitchX = awak && (t % 9 < 2) ? ((t % 3) - 1) * 3 : 0;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -14);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 84);
            }

            // バトル外（図鑑・キャラ選択画面など）では頭上にUFO／マザーシップ＆ミステリーサークルもプレビュー表示！
            const inLiveBattle = (typeof gameState !== 'undefined' && gameState === 'playing' && !!getMyOverheadUfo(fighter));
            if (!inLiveBattle && pose !== 'ko') {
                drawCropCircleTarget(ctx, 0, 0, awak ? 58 : 42, t, awak, false);
                drawSaucerSprite(ctx, -4, -198, 0.68, t, awak, false);
            }

            // ピンチ覚醒：深夜電磁嵐の冷たいグリーン＆グリッチオーラ
            if (awak && pose !== 'ko') {
                const ag = ctx.createRadialGradient(0, -96 + hoverY, 8, 0, -96 + hoverY, 82);
                ag.addColorStop(0, 'rgba(74, 222, 128, 0.28)');
                ag.addColorStop(0.65, 'rgba(239, 68, 68, 0.16)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.ellipse(0, -96 + hoverY, 62, 90, 0, 0, Math.PI * 2); ctx.fill();
            }

            ctx.translate(glitchX, hoverY);

            // 完全に無機質な直立浮遊ポーズ（攻撃時も首をわずかに傾げ、指先を少し上げるだけ！）
            let hipX = 0, hipY = pose === 'crouch' ? -68 : -86;
            let torsoLean = pose === 'walk' ? 0.06 : 0;
            let headTilt = pose === 'attack' ? 0.18 : (Math.sin(t * 0.04) * 0.04);
            let lFootX = -9, lFootY = -6, rFootX = 10, rFootY = -10;
            let lHandX = -14, lHandY = hipY + 3;
            let rHandX = 18, rHandY = hipY - 12;

            if (pose === 'attack') {
                const raise = (af >= 2 && af <= 18) ? 1 : 0.35;
                rHandX = 24 + raise * 26;
                rHandY = hipY - 28 - raise * 22;
                lHandX = -15 + raise * 5;
                lHandY = hipY + 1 - raise * 8;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 52, shY = hipY - cosT * 52;
            const skinCol = '#cbd5e1';
            const darkCol = '#94a3b8';
            const lineCol = '#334155';

            // 細い後ろ腕（肘が胴体側へ逆折れしないよう後ろ曲げ固定）
            const lElb = H.solveIK(shX - 10, shY + 4, lHandX, lHandY, 28, 30, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 10, shY + 4, lElb.jx, lElb.jy, 5.5, 4.4, darkCol, lineCol);
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 4.4, 3.6, darkCol, lineCol);
            // 後ろ手の長い3本指
            const lAng = Math.atan2(lHandY - lElb.jy, lHandX - lElb.jx);
            ctx.strokeStyle = darkCol; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
            [-0.28, 0, 0.28].forEach(da => {
                ctx.beginPath();
                ctx.moveTo(lHandX, lHandY);
                ctx.lineTo(lHandX + Math.cos(lAng + da) * 8.5, lHandY + Math.sin(lAng + da) * 8.5);
                ctx.stroke();
            });

            // 細く長い脚（地面につかず宙に浮いている）
            const lKnee = H.solveIK(hipX - 6, hipY, lFootX, lFootY, 42, 42, 1, 'leg');
            const rKnee = H.solveIK(hipX + 6, hipY, rFootX, rFootY, 42, 42, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 6, hipY, lKnee.jx, lKnee.jy, 6.8, 5.0, darkCol, lineCol);
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 5.0, 3.6, darkCol, lineCol);
            H.drawRoundedLimb(ctx, hipX + 6, hipY, rKnee.jx, rKnee.jy, 6.8, 5.0, skinCol, lineCol);
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 5.0, 3.6, skinCol, lineCol);

            // 細身の灰白ボディ（宇宙人特有の華奢な胸部＆腹部）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            const bodyG = H.cGrad(ctx, 'zeta_body', 'linear', [-12, -56, 14, 0], [
                [0, '#e2e8f0'], [0.6, '#94a3b8'], [1, '#475569']
            ]);
            ctx.fillStyle = bodyG;
            ctx.strokeStyle = lineCol; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-13, -54);
            ctx.quadraticCurveTo(0, -60, 13, -54);
            ctx.quadraticCurveTo(10, -28, 12, -4);
            ctx.quadraticCurveTo(0, 3, -12, -4);
            ctx.quadraticCurveTo(-10, -28, -13, -54);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 胸部の発光観測コア（極小の幾何学インジケーター）
            ctx.fillStyle = awak ? '#ef4444' : '#4ade80';
            ctx.beginPath(); ctx.arc(1, -38, 2.8, 0, Math.PI * 2); ctx.fill();

            // 首をカクッと傾げる頭部描画
            ctx.save();
            ctx.translate(2, -62);
            ctx.rotate(headTilt);
            state.drawFace(ctx, { x: 0, y: 0, scale: 1.06 });
            ctx.restore();
            ctx.restore();

            // 細い前腕＋長い3本指＆念力空間歪みリング
            const rElb = H.solveIK(shX + 10, shY + 4, rHandX, rHandY, 30, 32, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 10, shY + 4, rElb.jx, rElb.jy, 5.8, 4.6, skinCol, lineCol);
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 4.6, 3.8, skinCol, lineCol);
            // 長い3本指
            ctx.strokeStyle = skinCol; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
            [-4, 0, 4].forEach(fy => {
                ctx.beginPath(); ctx.moveTo(rHandX, rHandY); ctx.lineTo(rHandX + 10, rHandY + fy - 2); ctx.stroke();
            });

            // 攻撃時：指先に浮かぶ冷たい蛍光グリーン＆色収差の念力歪みリング
            if (pose === 'attack' && af >= 2 && af <= 18) {
                const pr = 12 + af * 2.2;
                ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.arc(rHandX + 12, rHandY - 2, pr, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.arc(rHandX + 15, rHandY - 2, pr * 0.72, 0, Math.PI * 2); ctx.stroke();
            }

            // 頭上の機密ステータス表示（反転補正）
            if (awak && pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 122);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 132;
                ctx.fillStyle = 'rgba(4, 12, 10, 0.92)';
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -7, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#86efac';
                ctx.font = '900 8.8px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('🛸 MOTHERSHIP MODE', 0, 4);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            const owner = effect.owner;
            const awak = isMothershipAwakened(owner);

            if (effect.kind === 'zetaOverheadUfo') {
                // 常時ホバリングする上空UFO＆地面ミステリーサークル照準 (worldSpace)
                const d = effect.data || {};
                const beamOn = (d.beamTimer || 0) > 0;
                const halfW = awak ? 114 : 76;
                const gY = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;

                // 地面のミステリーサークル照準
                drawCropCircleTarget(ctx, effect.x, gY, halfW, f, awak, beamOn);

                // 照射中のトラクタービーム（緑の円錐光＋上昇データリング）
                if (beamOn) {
                    ctx.save();
                    const bg = ctx.createLinearGradient(effect.x, effect.y + 12, effect.x, gY);
                    bg.addColorStop(0, awak ? 'rgba(248, 113, 113, 0.85)' : 'rgba(187, 247, 208, 0.88)');
                    bg.addColorStop(0.45, 'rgba(74, 222, 128, 0.45)');
                    bg.addColorStop(1, 'rgba(16, 185, 129, 0.22)');
                    ctx.fillStyle = bg;
                    ctx.beginPath();
                    ctx.moveTo(effect.x - (awak ? 26 : 18), effect.y + 12);
                    ctx.lineTo(effect.x + (awak ? 26 : 18), effect.y + 12);
                    ctx.lineTo(effect.x + halfW, gY);
                    ctx.lineTo(effect.x - halfW, gY);
                    ctx.closePath();
                    ctx.fill();

                    // 上昇する走査リング
                    for (let r = 0; r < 4; r++) {
                        const prog = ((f * 0.08 + r * 0.25) % 1);
                        const ry = gY - prog * (gY - effect.y - 20);
                        const rw = halfW * (1 - prog * 0.72);
                        ctx.strokeStyle = `rgba(220, 252, 231, ${(1 - prog) * 0.85})`;
                        ctx.lineWidth = 2.2;
                        ctx.beginPath(); ctx.ellipse(effect.x, ry, rw, 8, 0, 0, Math.PI * 2); ctx.stroke();
                    }
                    ctx.restore();
                }

                // UFO本体
                drawSaucerSprite(ctx, effect.x, effect.y, 1.0, f, awak, beamOn);
            } else if (effect.kind === 'specimenCowProj') {
                // 落下＆突進するホルスタイン牛／被験体牛 (worldSpace)
                const enh = !!(effect.data && effect.data.enhanced);
                const airborne = !(effect.data && effect.data.bounced > 0 && effect.vy === 0);
                drawSpecimenCow(ctx, effect.x, effect.y, enh ? 1.25 : 1.05, effect.facing, enh, f, airborne);
            } else if (effect.kind === 'orbitalScanBeam') {
                // 強攻撃：空から落ちる細い青白い衛星スキャンレーザー (worldSpace)
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                const active = f >= 6;
                ctx.save();
                ctx.globalAlpha = fade;
                const gY = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
                if (!active) {
                    // 予告ロックオン細線
                    ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
                    ctx.lineWidth = 2;
                    ctx.setLineDash([6, 4]);
                    ctx.beginPath(); ctx.moveTo(effect.x - (effect.facing || 1) * 45, 0); ctx.lineTo(effect.x, gY); ctx.stroke();
                    ctx.setLineDash([]);
                } else {
                    const bw = 26 * fade;
                    const lg = ctx.createLinearGradient(effect.x - bw, 0, effect.x + bw, 0);
                    lg.addColorStop(0, 'rgba(56, 189, 248, 0)');
                    lg.addColorStop(0.5, '#e0f2fe');
                    lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
                    ctx.fillStyle = lg;
                    ctx.beginPath();
                    ctx.moveTo(effect.x - (effect.facing || 1) * 45 - bw, 0);
                    ctx.lineTo(effect.x - (effect.facing || 1) * 45 + bw, 0);
                    ctx.lineTo(effect.x + bw * 1.4, gY);
                    ctx.lineTo(effect.x - bw * 1.4, gY);
                    ctx.closePath();
                    ctx.fill();
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4 * fade;
                    ctx.beginPath(); ctx.moveTo(effect.x - (effect.facing || 1) * 45, 0); ctx.lineTo(effect.x, gY); ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'antiGravPolyShot') {
                // 空中強：回転する幾何学プラズマ八面体
                ctx.save();
                ctx.rotate(f * 0.25);
                ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';
                ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2.2;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * Math.PI * 2;
                    const px = Math.cos(a) * 16, py = Math.sin(a) * 16;
                    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                }
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'abductionProtocolSuper') {
                // 超必殺『完全誘拐（ABDUCTION PROTOCOL）』(worldSpace)
                const fade = f > maxL - 8 ? Math.max(0, (maxL - f) / 8) : 1;
                const tx = effect.x;
                const gY = effect.y;
                ctx.save();
                ctx.globalAlpha = fade;

                // 1. 暗視スコープ風の緑モノクロ暗転＆走査線
                ctx.fillStyle = 'rgba(2, 24, 14, 0.56)';
                ctx.fillRect(0, 0, 900, 520);
                ctx.fillStyle = 'rgba(74, 222, 128, 0.08)';
                for (let y = 0; y < 520; y += 6) ctx.fillRect(0, y, 900, 2);

                // 2. 画面上部に走る生体解析心電図＆機密ログ
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.2;
                ctx.beginPath();
                for (let x = 30; x < 280; x += 6) {
                    const pulseY = ((x + f * 8) % 60 < 8) ? -22 : (((x + f * 8) % 60 < 14) ? 14 : 0);
                    const py = 122 + pulseY;
                    if (x === 30) ctx.moveTo(x, py); else ctx.lineTo(x, py);
                }
                ctx.stroke();
                ctx.fillStyle = '#86efac';
                ctx.font = '900 12px monospace';
                ctx.textAlign = 'left';
                ctx.fillText('REC ● // ABDUCTION PROTOCOL', 32, 92);

                // 3. 中央へ低空降下する巨大マザーシップ＆極太トラクタービーム
                const ufoY = f < 10 ? (60 + f * 5) : 110;
                const beamW = f >= 34 ? 175 : 135;
                const bg = ctx.createLinearGradient(tx, ufoY + 18, tx, gY);
                bg.addColorStop(0, f >= 34 ? 'rgba(255, 255, 255, 0.96)' : 'rgba(187, 247, 208, 0.85)');
                bg.addColorStop(0.55, f >= 34 ? 'rgba(186, 230, 253, 0.80)' : 'rgba(74, 222, 128, 0.45)');
                bg.addColorStop(1, 'rgba(16, 185, 129, 0.25)');
                ctx.fillStyle = bg;
                ctx.beginPath();
                ctx.moveTo(tx - 38, ufoY + 16);
                ctx.lineTo(tx + 38, ufoY + 16);
                ctx.lineTo(tx + beamW, gY);
                ctx.lineTo(tx - beamW, gY);
                ctx.closePath();
                ctx.fill();

                drawSaucerSprite(ctx, tx, ufoY, 1.35, f, true, true);

                // 4. 後半（f >= 24）：ハッチから大量のホルスタイン牛の群れが降り注ぐ！
                if (f >= 24) {
                    for (let c = 0; c < 6; c++) {
                        const cp = Math.min(1, (f - 24 + c * 2) / 14);
                        const cx = tx + (c - 2.5) * 44;
                        const cy = (ufoY + 28) + cp * (gY - ufoY - 40);
                        drawSpecimenCow(ctx, cx, cy, 0.95, c % 2 === 0 ? 1 : -1, c === 2 || c === 4, f + c * 5, cp < 0.95);
                    }
                }

                ctx.fillStyle = f >= 34 ? '#ffffff' : '#86efac';
                ctx.strokeStyle = '#022c22'; ctx.lineWidth = 4;
                ctx.font = '900 18px monospace';
                ctx.textAlign = 'center';
                const txt = f >= 34 ? '>>> ORBITAL STERILIZATION <<<' : '>>> SPECIMEN CAPTURE IN PROGRESS <<<';
                ctx.strokeText(txt, tx, 70);
                ctx.fillText(txt, tx, 70);

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isMothershipAwakened(fighter);
            const ufo = ensureOverheadUfo(fighter, battleCtx);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'fwdHeavy') {
                zetaAudio.playPsychoPulse(moveKey === 'fwdHeavy' || moveKey === 'comboHeavy');
                if (moveKey === 'fwdHeavy') {
                    zetaAudio.playRadioStatic(0.12);
                    battleCtx.spawnCallout('👽 位相シフト突進!!', fighter.x, fighter.y - 195, '#4ade80');
                }
            } else if (moveKey === 'heavy') {
                // 強攻撃：空からの衛星レーザー『オービタル・スキャン』
                zetaAudio.playOrbitalScan();
                const scanX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * Math.min(310, Math.max(95, Math.abs(opponent.x - fighter.x)))))
                    : Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * 210));
                battleCtx.spawnCallout('🛰️ オービタル・スキャン!!', scanX, 115, '#7dd3fc');
                battleCtx.spawnEffect({
                    kind: 'orbitalScanBeam',
                    x: scanX,
                    y: battleCtx.GROUND_Y,
                    life: 20,
                    facing: dir,
                    worldSpace: true,
                    data: { hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 7 && fx.data && !fx.data.hitDone && opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            if (Math.abs(opponent.x - fx.x) <= 64) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(9, 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, '#7dd3fc', 16);
                                ctx2.resolveHit(opponent, {
                                    name: 'オービタル・スキャン',
                                    variant: 'heavy',
                                    baseType: 'heavy',
                                    damage: awak ? 132 : 118,
                                    hitstun: 23,
                                    pushback: 16,
                                    meterGain: 16,
                                    hitLevel: 'high',
                                    causesKnockdown: false
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'airHeavy') {
                // 空中強：反重力サスペンション（幾何学プラズマ弾を斜め下へ投下）
                zetaAudio.playPsychoPulse(false);
                battleCtx.spawnProjectile({
                    kind: 'antiGravPolyShot',
                    name: '反重力プラズマ弾',
                    delayFrames: 4,
                    y: fighter.y - 95,
                    vx: dir * 10.5,
                    vy: 6.2,
                    radius: 26,
                    hitHeight: 90,
                    damage: 105,
                    hitLevel: 'mid'
                });
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：トラクタービーム（当たれば誘拐＆解析叩きつけ、空振り時は牛ドロップ！）
                zetaAudio.playTractorBeam(false);
                if (ufo && ufo.data) {
                    ufo.data.lockTimer = 32;
                    ufo.data.beamTimer = 26;
                }
                const beamX = ufo ? ufo.x : (fighter.x + dir * 130);
                const beamHalfW = awak ? 114 : 76;
                battleCtx.spawnCallout('🛸 トラクタービーム照射!!', beamX, 118, '#4ade80');

                battleCtx.spawnEffect({
                    kind: 'tractorLogicRunner',
                    x: beamX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true,
                    data: { captured: false, resolved: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data) return;
                        // 8F目で照射判定：UFO真下に相手がいれば誘拐成立、いなければ牛ドロップ！
                        if (fx.frame === 8 && !fx.data.resolved) {
                            fx.data.resolved = true;
                            const hittable = opponent && opponent.hp > 0 && opponent.state !== 'ko' &&
                                (opponent.id === 'matron' || (!opponent.isDown && (opponent.invincibleTimer || 0) <= 0));
                            if (hittable && Math.abs(opponent.x - fx.x) <= beamHalfW) {
                                fx.data.captured = true;
                                fighter.hasHit = true;
                                opponent.x = fx.x;
                                opponent.vx = 0;
                                opponent.vy = -12.5;
                                if (opponent.id !== 'matron') {
                                    opponent.zeroGravityTimer = Math.max(opponent.zeroGravityTimer || 0, 24);
                                }
                                ctx2.flashScreen('#bbf7d0', 6);
                                ctx2.shakeScreen(10, 8);
                                ctx2.spawnCallout('👽🛸 検体回収（アブダクション）!!', fx.x, 160, '#86efac');
                                ctx2.resolveHit(opponent, {
                                    name: 'トラクタービーム・吸引解析',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: 58,
                                    hitstun: 26,
                                    pushback: 0,
                                    meterGain: 12,
                                    hitLevel: 'mid',
                                    causesKnockdown: false
                                });
                            } else {
                                // 空振り：不要検体（牛）をハッチから投棄!!
                                ctx2.spawnCallout(awak ? '🛸🐄🐄 余剰検体×2 投棄!!' : '🛸🐄 検体なし…余剰牛を投棄!!', fx.x, 145, '#fde047');
                                dropSpecimenCow(fighter, opponent, fx.x, dir, ctx2, 0);
                                if (awak) {
                                    dropSpecimenCow(fighter, opponent, Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fx.x + dir * 48)), dir, ctx2, 7);
                                }
                            }
                        } else if (fx.data.captured && fx.frame === 20 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            // 吊り上げ解析のフィニッシュ叩き落とし！
                            opponent.zeroGravityTimer = 0;
                            opponent.vy = 14;
                            ctx2.flashScreen('#ffffff', 6);
                            ctx2.shakeScreen(14, 11);
                            ctx2.spawnImpactRing(opponent.x, battleCtx.GROUND_Y - 12, '#4ade80', '#ffffff', 145, 6, 16);
                            ctx2.resolveHit(opponent, {
                                name: '検体解析・落下リリース',
                                variant: 'lowHeavy',
                                baseType: 'heavy',
                                damage: awak ? 105 : 88,
                                hitstun: 28,
                                pushback: 14,
                                launchVy: -7.5,
                                meterGain: 10,
                                hitLevel: 'mid',
                                causesKnockdown: true
                            });
                        }
                    }
                });
            } else if (moveKey === 'special') {
                // 崩し：テレキネシス・ロック（ヒット時に相手をUFO照準の真下へ強制誘導！）
                zetaAudio.playPsychoPulse(true);
                battleCtx.spawnCallout('👽🔮 テレキネシス・ロック!!', fighter.x, fighter.y - 200, '#c084fc');
            } else if (moveKey === 'super') {
                // 超必殺：完全誘拐（ABDUCTION PROTOCOL）
                zetaAudio.playRadioStatic(0.32);
                zetaAudio.playTractorBeam(true);
                battleCtx.flashScreen('#4ade80', 10);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnCallout('👽🛸 ABDUCTION PROTOCOL — 完全誘拐!!', fighter.x, fighter.y - 215, '#86efac');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 65, Math.min(battleCtx.STAGE_RIGHT - 65, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 65, Math.min(battleCtx.STAGE_RIGHT - 65, fighter.x + dir * 185));

                if (ufo && ufo.data) {
                    ufo.x = targetX;
                    ufo.data.lockTimer = 46;
                }

                battleCtx.spawnEffect({
                    kind: 'abductionProtocolSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 46,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [8, 15, 22, 29, 36];
                        if (fx.frame === 25) zetaAudio.playCowMoo(true);
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 36;
                            if (Math.abs(opponent.x - fx.x) <= 185) {
                                fighter.hasHit = true;
                                if (fx.frame < 28 && opponent.id !== 'matron') {
                                    opponent.x += (fx.x - opponent.x) * 0.45;
                                    opponent.y = Math.min(opponent.y, battleCtx.GROUND_Y - 125);
                                }
                                if (isFinal) {
                                    zetaAudio.playOrbitalScan();
                                    ctx2.flashScreen('#ffffff', 12);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 75, '#ffffff', '#4ade80', 235, 9, 24);
                                } else {
                                    zetaAudio.playPsychoPulse(false);
                                }
                                ctx2.shakeScreen(isFinal ? 26 : 10, isFinal ? 18 : 8);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '完全誘拐・衛星プラズマ砲' : '生体解析・キャトルドロップ',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 176 : 49,
                                    hitstun: isFinal ? 46 : 14,
                                    pushback: isFinal ? 36 : 4,
                                    launchVy: isFinal ? -13.5 : -3,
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
            const mk = battleCtx && battleCtx.moveKey;
            // 崩し『テレキネシス・ロック』命中時：相手を上空UFOの真下へ念力で強制誘導して浮かせる！
            if ((mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) && opponent && opponent.hp > 0 && opponent.id !== 'matron') {
                const ufo = getMyOverheadUfo(fighter);
                const destX = ufo ? ufo.x : Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + (fighter.facing || 1) * 125));
                opponent.x = destX;
                opponent.vx = 0;
                opponent.vy = -8.5;
                if (ufo && ufo.data) ufo.data.lockTimer = 36;
                battleCtx.spawnImpactRing(destX, opponent.y - 90, '#c084fc', '#4ade80', 110, 4.5, 14);
                battleCtx.spawnCallout('🛸 UFO照準下へ強制誘導!! (↓＋強チャンス!)', destX, opponent.y - 195, '#86efac');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { mothershipAwakened: false, ufoX: fighter.x });
            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            if (playing && fighter.hp > 0) {
                ensureOverheadUfo(fighter, battleCtx);
            }

            // HP35%以下で『臨界観測・マザーシップ襲来』覚醒！
            if (!cs.mothershipAwakened && fighter.hp > 0 && hpPct <= 0.35 && playing) {
                cs.mothershipAwakened = true;
                zetaAudio.playRadioStatic(0.35);
                zetaAudio.playTractorBeam(true);
                battleCtx.flashScreen('#4ade80', 10);
                battleCtx.shakeScreen(15, 11);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 95, '#4ade80', '#ef4444', 195, 7, 18);
                battleCtx.spawnCallout('🛸🚨 臨界観測・マザーシップ襲来!! (ビーム1.5倍＆牛2頭投棄!)', fighter.x, fighter.y - 225, '#86efac');
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.mothershipAwakened && fighter.state !== 'attack') {
                cs.mothershipAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.09;
            fighter.atkMult = Number((baseAtk * (cs.mothershipAwakened ? 1.14 : 1.0)).toFixed(3));
        }
    });
})();
