'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入③：入れ子怪人「マトリョーナ」(matryona)
 * - 固有ギミック『5段階パカッと脱皮（サイズ＆性能激変）』：
 *   残HPに応じて全5段階で外殻が割れ、中から一回り小さい本体が飛び出す！
 *   ・第1形態(HP>80%)：特大1.42x・鈍足(-24%)・高火力(+22%)・弱攻撃スーパーアーマー！
 *   ・第2形態(60〜80%)：大1.20x・標準速度・火力+12%・割れた外殻1体浮遊
 *   ・第3形態(40〜60%)：中0.98x・速度+14%・火力+5%・外殻2体浮遊
 *   ・第4形態(20〜40%)：小0.78x・速度+28%・外殻3体浮遊・強弾2連射！
 *   ・第5形態(HP<=20% ピンチ)：極小豆サイズ0.58x・超爆速(+45%)・外殻4体幽霊浮遊＆強弾2連射！
 * - 超必殺『強制入れ子・大回転シェイク』：割れた全外殻が合体し相手を中に閉じ込めて大シェイク爆発！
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

    const matryonaAudio = {
        playWoodPop(stageIdx) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const base = 320 + (stageIdx || 0) * 115;
            [base, base * 1.48].forEach((freq, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i === 0 ? 'triangle' : 'sine';
                o.frequency.setValueAtTime(freq, now + i * 0.045);
                o.frequency.exponentialRampToValueAtTime(freq * 1.35, now + i * 0.045 + 0.08);
                g.gain.setValueAtTime(0.001, now + i * 0.045);
                g.gain.linearRampToValueAtTime(0.22, now + i * 0.045 + 0.008);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.14);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.16);
            });
        },
        playWoodClack(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(heavy ? 240 : 520, now);
            o.frequency.exponentialRampToValueAtTime(heavy ? 95 : 190, now + 0.08);
            g.gain.setValueAtTime(heavy ? 0.24 : 0.15, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.11);
        }
    };

    const STAGE_THEMES = [
        { scale: 1.42, atk: 1.22, spdBonus: -0.24, coat: '#dc2626', scarf: '#b91c1c', trim: '#fde047', label: '第1形態(特大・鎧)' },
        { scale: 1.20, atk: 1.12, spdBonus:  0.00, coat: '#ea580c', scarf: '#c2410c', trim: '#fef08a', label: '第2形態(大)' },
        { scale: 0.98, atk: 1.05, spdBonus:  0.14, coat: '#10b981', scarf: '#047857', trim: '#fde047', label: '第3形態(中・俊敏)' },
        { scale: 0.78, atk: 1.00, spdBonus:  0.28, coat: '#2563eb', scarf: '#1d4ed8', trim: '#7dd3fc', label: '第4形態(小・高速)' },
        { scale: 0.58, atk: 1.08, spdBonus:  0.45, coat: '#c026d3', scarf: '#86198f', trim: '#fde047', label: '第5形態(極小豆MAX!)' }
    ];

    function getMatryonaStage(fighter) {
        if (!fighter) return 0;
        const cs = fighter.customState || {};
        if (typeof cs.forcedStage === 'number') return Math.max(0, Math.min(4, cs.forcedStage));
        const pct = (fighter.hp || 0) / Math.max(1, fighter.maxHp || 1000);
        if (pct <= 0.20) return 4;
        if (pct <= 0.40) return 3;
        if (pct <= 0.60) return 2;
        if (pct <= 0.80) return 1;
        return 0;
    }

    function drawMiniDollIcon(ctx, x, y, sc, theme, alpha, cracked) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc, sc);
        ctx.globalAlpha = alpha !== undefined ? alpha : 1;

        // 下半身シェル
        ctx.fillStyle = theme.coat;
        ctx.strokeStyle = theme.trim;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 12, 16, 20, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // 割れ目（脱皮済み外殻は少しパカッと開く）
        const splitY = cracked ? -5 : 0;
        ctx.save();
        ctx.translate(0, splitY);
        if (cracked) ctx.rotate(-0.18);
        ctx.fillStyle = theme.scarf;
        ctx.beginPath();
        ctx.arc(0, -10, 14, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(1, -10, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(-2, -11, 1.4, 0, Math.PI * 2);
        ctx.arc(4, -11, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 花柄エプロン
        ctx.fillStyle = theme.trim;
        ctx.beginPath(); ctx.arc(0, 14, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'matryona',
        name: 'マトリョーナ',
        title: '🪆 入れ子怪人',
        type: 'tricky',
        rawTypeLabel: '5段階脱皮・サイズ激変',
        color: '#f43f5e',
        subColor: '#fde047',
        cardColorClass: 'text-rose-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S9〜・残HP50%以下勝利/5HITコンボ勝利）で解放',
        rumorHint: '裏チャレンジ9戦目以降、残HP50%以下で逆転勝利するか5HIT以上の連撃を叩き込むと、戦うほど小さくなり超高速化する入れ子人形怪人が現れるらしい…（2周目限定）',
        desc: 'HP減で5段階脱皮＆極小超高速化・外殻幽霊浮遊',
        summary: 'HPが20%減るたびに「パカッ！」と脱皮し、特大スーパーアーマー重量級（1.42x）から極小豆サイズの超高速スピード型（0.58x）へ全5段階で激変！脱いだ4体の外殻が背後で浮遊し攻撃を援護！',

        headRx: 19,
        headRy: 19,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1120,
            atk: 1.05,
            speed: 6.2,
            cpuSpeed: 5.5,
            mtr: 1.10,
            jumpVy: -17.4,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: '木彫りボディータップ',
                cmd: '弱',
                attr: 'high',
                damage: 50,
                range: 168,
                startup: 4, active: 6, recovery: 5,
                lungeSpeed: 5.8, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'ラッカー回転ビンタ',
                attr: 'high',
                damage: 55,
                range: 184,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'パカッと木殻頭突き',
                attr: 'mid',
                damage: 84,
                range: 198,
                startup: 5, active: 6, recovery: 9,
                knockdown: true
            },
            comboHeavy: {
                name: '入れ子スタンプ叩きつけ',
                attr: 'mid',
                damage: 124,
                range: 208,
                startup: 6, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: '飛び出し入れ子弾',
                cmd: '強（第4形態〜は2連射!）',
                attr: 'high',
                damage: 108,
                range: 255,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.0, hitstun: 21, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ゴロゴロ大回転タックル',
                cmd: '→＋強',
                attr: 'mid',
                damage: 126,
                range: 240,
                startup: 6, active: 9, recovery: 12,
                lungeSpeed: 15.0, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: '木底スピン刈り',
                cmd: '↓＋強',
                attr: 'low',
                damage: 108,
                range: 222,
                startup: 7, active: 8, recovery: 13,
                lungeSpeed: 12.2, hitstun: 24, pushback: 15,
                knockdown: true
            },
            special: {
                name: 'パカッと強制収納クラッシュ',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 148,
                range: 238,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 7.8, hitstun: 28, pushback: 22,
                knockdown: true
            },
            super: {
                name: '強制入れ子・大回転シェイク',
                cmd: '超必殺ボタン（前方近〜中距離）',
                attr: 'super',
                damage: 348,
                range: 285,
                startup: 5, active: 40, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { lastStage: 0, popFlash: 0 };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 19;
            const ry = headInfo.headRy || 19;
            const fs = faceState || 'normal';
            const st = getMatryonaStage(fighter);
            const theme = STAGE_THEMES[st] || STAGE_THEMES[0];
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // 頭巾（バブーシュカ・木製艶あり）
            ctx.fillStyle = theme.scarf;
            ctx.strokeStyle = theme.trim;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(0, 0, rx + 5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 漆のハイライト
            ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.beginPath(); ctx.ellipse(-8, -12, 7, 3.5, -0.45, 0, Math.PI * 2); ctx.fill();

            // くり抜かれた木肌フェイス
            ctx.fillStyle = '#fef3c7';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(2, 1, rx - 3, ry - 3, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 前髪カーブ（金髪塗装）
            ctx.fillStyle = '#d97706';
            ctx.beginPath();
            ctx.arc(-5, -11, 7, 0.2, Math.PI - 0.1);
            ctx.arc(9, -11, 7, 0.1, Math.PI - 0.2);
            ctx.fill();

            // まん丸ピンクほっぺ
            ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
            ctx.beginPath();
            ctx.arc(-7, 5, 4.2, 0, Math.PI * 2);
            ctx.arc(11, 5, 4.2, 0, Math.PI * 2);
            ctx.fill();

            // 瞳（通常はドール風の大きな瞳、ピンチ/攻撃時は怪しく光る！）
            const eyeY = -1.5;
            [-4.5, 8.5].forEach(ex => {
                if (isDead) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.8, eyeY - 2); ctx.lineTo(ex + 2.8, eyeY + 2);
                    ctx.moveTo(ex + 2.8, eyeY - 2); ctx.lineTo(ex - 2.8, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 2, eyeY); ctx.lineTo(ex - 3, eyeY + 2);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.arc(ex, eyeY, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = st >= 4 ? '#f43f5e' : (isAtk ? '#ef4444' : '#1d4ed8');
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, st >= 4 ? 1.5 : 2.2, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 0.9, eyeY - 1.2, 1.0, 0, Math.PI * 2); ctx.fill();
                }
            });

            // ちょこんと赤いおちょぼ口（攻撃時は不気味にニヤリ）
            const my = 9.5;
            if (isAtk || isHurt || st >= 4) {
                ctx.fillStyle = '#991b1b';
                ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.ellipse(2, my, 4.6, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.5, my - 2, 7, 1.5);
            } else {
                ctx.fillStyle = '#e11d48';
                ctx.beginPath(); ctx.arc(2, my, 2.8, 0, Math.PI * 2); ctx.fill();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const st = getMatryonaStage(fighter);
            const theme = STAGE_THEMES[st] || STAGE_THEMES[0];
            const sc = theme.scale;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 68 * sc);
            }

            // 1. 脱皮済みの外殻（最大4体）が背後に不気味に幽霊浮遊！
            if (st > 0 && pose !== 'ko') {
                for (let i = 0; i < st; i++) {
                    const ang = t * 0.055 + i * ((Math.PI * 2) / st);
                    const gx = -46 - i * 16 + Math.cos(ang) * 12;
                    const gy = -72 - i * 20 + Math.sin(ang * 1.4) * 10;
                    const ghostScale = Math.max(0.55, 1.05 - i * 0.14);
                    drawMiniDollIcon(ctx, gx, gy, ghostScale, STAGE_THEMES[i], 0.56, true);
                }
            }

            // 2. マトリョーナ本体（ステージごとのスケールでサイズ激変！）
            const hopY = pose === 'walk' ? -Math.abs(Math.sin(t * (0.24 + st * 0.06))) * (10 + st * 2) : Math.sin(t * 0.12) * 2;
            const rollAng = (pose === 'attack' && vr === 'fwdHeavy') ? af * 0.55 : (pose === 'walk' ? Math.sin(t * 0.25) * 0.14 : 0);
            const openGap = (pose === 'attack' && (vr === 'special' || vr === 'light3') && af >= 4 && af <= 16) ? 18 : 0;

            ctx.save();
            ctx.translate(0, hopY);
            if (pose === 'crouch') ctx.scale(1.12, 0.72);
            ctx.scale(sc, sc);
            if (rollAng) {
                ctx.translate(0, -56);
                ctx.rotate(rollAng);
                ctx.translate(0, 56);
            }

            // 第1形態（特大）：黄金スーパーアーマーオーラ
            if (st === 0 && pose !== 'ko') {
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.ellipse(0, -58, 46, 62, 0, 0, Math.PI * 2); ctx.stroke();
            }

            // 下半身（丸い木製だるまボディ）
            const bodyG = H.cGrad(ctx, 'matryona_b_' + st, 'radial', [-10, -48, 6, 0, -42, 48], [
                [0, theme.coat], [0.75, theme.scarf], [1, '#18181b']
            ]);
            ctx.fillStyle = bodyG;
            ctx.strokeStyle = theme.trim;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-34, -46);
            ctx.bezierCurveTo(-40, -14, -28, 0, 0, 0);
            ctx.bezierCurveTo(28, 0, 40, -14, 34, -46);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 豪華なロシア民族花柄エプロン
            ctx.fillStyle = '#fef9c3';
            ctx.strokeStyle = theme.trim; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(4, -24, 18, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath(); ctx.arc(4, -24, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(4, -24, 2.8, 0, Math.PI * 2); ctx.fill();

            // パカッと開いた時の内部の闇＆内側の小さい人形がチラ見え！
            if (openGap > 0) {
                ctx.fillStyle = '#09090b';
                ctx.beginPath(); ctx.ellipse(0, -46, 31, 8, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(2, -52, 8, 0, Math.PI * 2); ctx.fill();
            }

            // 上半身シェル＋顔（パカッと上下に開く！）
            ctx.save();
            ctx.translate(0, -openGap);
            ctx.fillStyle = theme.coat;
            ctx.strokeStyle = theme.trim; ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-34, -46);
            ctx.quadraticCurveTo(-32, -88, 0, -96);
            ctx.quadraticCurveTo(32, -88, 34, -46);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 継ぎ目リング
            ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(-34, -46); ctx.lineTo(34, -46); ctx.stroke();

            // 攻撃時に飛び出す木製パンチアーム
            if (pose === 'attack' && vr !== 'fwdHeavy') {
                const ext = (af >= 3 && af <= 14) ? 1 : 0.3;
                const px = 26 + ext * 52;
                H.drawRoundedLimb(ctx, 18, -58, px, -60, 10, 8, '#fde68a', '#78350f');
                ctx.fillStyle = theme.trim;
                ctx.beginPath(); ctx.arc(px, -60, 11, 0, Math.PI * 2); ctx.fill();
            }

            state.drawFace(ctx, { x: 2, y: -76, scale: 1.02 });
            ctx.restore();
            ctx.restore();

            // 頭上の形態表示バッジ（サイズに合わせて位置調整＋反転補正）
            if (pose !== 'ko') {
                const topY = -Math.max(84, Math.round(118 * sc)) - 14;
                ctx.save();
                ctx.translate(2, topY);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 104;
                ctx.fillStyle = 'rgba(15, 10, 20, 0.90)';
                ctx.strokeStyle = theme.trim; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -6, bw, 16, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = st >= 4 ? '#f0abfc' : '#fef08a';
                ctx.font = '900 8.8px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`🪆 ${theme.label}`, 0, 5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'miniDollShot') {
                const theme = STAGE_THEMES[Math.min(4, (effect.data && effect.data.st) || 2)];
                ctx.save();
                ctx.rotate(f * 0.38);
                drawMiniDollIcon(ctx, 0, 0, 1.05, theme, 1.0, false);
                ctx.restore();
            } else if (effect.kind === 'nestingShakeSuper') {
                // 相手を巨大マトリョーシカに閉じ込めて大回転シェイク！(worldSpace)
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                const shakeX = Math.sin(f * 1.9) * 18;
                const shakeY = Math.cos(f * 2.3) * 14;
                const rot = Math.sin(f * 1.4) * 0.45;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x + shakeX, effect.y - 98 + shakeY);
                ctx.rotate(rot);
                drawMiniDollIcon(ctx, 0, 0, 3.3, STAGE_THEMES[f % 5], 0.95, f >= 29);
                ctx.rotate(-rot);
                ctx.fillStyle = '#fde047';
                ctx.font = '900 16px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(f >= 29 ? '💥 パカッと大爆発!!' : '🪆 強制入れ子シェイク!!', 0, -112);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const st = getMatryonaStage(fighter);
            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                matryonaAudio.playWoodClack(false);
            } else if (moveKey === 'heavy') {
                matryonaAudio.playWoodPop(st);
                const multi = st >= 3;
                battleCtx.spawnCallout(multi ? '🪆🪆 入れ子2連発!!' : '🪆 飛び出し入れ子弾!!', fighter.x, fighter.y - 175, '#fde047');
                const delays = multi ? [6, 14] : [6];
                delays.forEach((d, idx) => {
                    battleCtx.spawnProjectile({
                        kind: 'miniDollShot',
                        delayFrames: d,
                        y: fighter.y - 72 - idx * 24,
                        speed: 12.2 + st * 1.4,
                        radius: 28,
                        hitHeight: 105,
                        damage: multi ? 68 : 108,
                        hitLevel: 'high',
                        data: { st: Math.min(4, st + idx) }
                    });
                });
            } else if (moveKey === 'special') {
                matryonaAudio.playWoodClack(true);
                battleCtx.spawnCallout('🪆 パカッと強制収納クラッシュ!!', fighter.x, fighter.y - 180, '#fb7185');
            } else if (moveKey === 'super') {
                matryonaAudio.playWoodPop(4);
                battleCtx.flashScreen('#f43f5e', 9);
                battleCtx.shakeScreen(14, 11);
                battleCtx.spawnCallout('🪆🌀 強制入れ子・大回転シェイク!!', fighter.x, fighter.y - 205, '#fde047');
                const targetX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 155));
                battleCtx.spawnEffect({
                    kind: 'nestingShakeSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 40,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [7, 13, 19, 25, 31];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 31;
                            const inFront = (opponent.x - fighter.x) * dir >= -25;
                            if (inFront && Math.abs(opponent.x - fx.x) <= 130) {
                                fighter.hasHit = true;
                                matryonaAudio.playWoodClack(isFinal);
                                ctx2.shakeScreen(isFinal ? 22 : 9, isFinal ? 16 : 8);
                                if (isFinal) ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 85, '#f43f5e', '#fde047', 195, 8, 20);
                                ctx2.resolveHit(opponent, {
                                    name: '強制入れ子・大回転シェイク',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 158 : 48,
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 34 : 5,
                                    launchVy: isFinal ? -13 : -3,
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

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { lastStage: 0, popFlash: 0 });
            const st = getMatryonaStage(fighter);
            const theme = STAGE_THEMES[st] || STAGE_THEMES[0];
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            if (st > (cs.lastStage || 0) && playing && fighter.hp > 0) {
                cs.lastStage = st;
                cs.popFlash = 20;
                matryonaAudio.playWoodPop(st);
                battleCtx.shakeScreen(9, 7);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 60, theme.coat, theme.trim, 125, 5, 14);
                for (let p = 0; p < 10; p++) {
                    battleCtx.pushParticle({
                        x: fighter.x,
                        y: fighter.y - 60,
                        vx: (Math.random() - 0.5) * 10,
                        vy: -3 - Math.random() * 6,
                        color: p % 2 === 0 ? theme.coat : theme.trim,
                        size: 5,
                        life: 20
                    });
                }
                battleCtx.spawnCallout(`🪆 パカッ!! ${theme.label}へ脱皮!!`, fighter.x, fighter.y - 185, '#fde047');
            } else if (st < (cs.lastStage || 0)) {
                cs.lastStage = st;
            }
            if ((cs.popFlash || 0) > 0) cs.popFlash--;

            const baseAtk = fighter.baseAtkMult || 1.05;
            fighter.atkMult = Number((baseAtk * theme.atk).toFixed(3));
            if (fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1 && theme.spdBonus !== 0) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * theme.spdBonus));
            }
            if (st >= 4 && playing) {
                fighter.meter = Math.min(100, (fighter.meter || 0) + 0.08);
            }
        }
    });
})();
