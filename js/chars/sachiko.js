'use strict';
/**
 * 新プレイアブルキャラクター：タイムセールの覇者「特売ハンター・サチコ」(sachiko)
 * - 固有システム『半額シール（50% OFF）』：強・崩し・下強・超必殺を当てると、相手に6秒間「半額シール」を貼付！
 *   シールを貼られた相手は防御が激減し、受ける全ダメージが1.25倍に跳ね上がる！
 * - 武器：長ネギ＆巨大冷凍ブリ＆特売ショッピングカート
 * - 超必殺：『閉店5分前・ショッピングカート大暴走』特売品満載のカートで相手を押し潰す！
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

    const sachikoAudio = {
        // スーパーのレジスター「ピッ！チーン！」
        playRegisterDing() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const g1 = ac.createGain();
            o1.type = 'square';
            o1.frequency.setValueAtTime(1760, now);
            g1.gain.setValueAtTime(0.11, now);
            g1.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            o1.connect(g1); g1.connect(ac.destination);
            o1.start(now); o1.stop(now + 0.07);

            const o2 = ac.createOscillator();
            const g2 = ac.createGain();
            o2.type = 'sine';
            o2.frequency.setValueAtTime(2349, now + 0.07);
            g2.gain.setValueAtTime(0.18, now + 0.07);
            g2.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
            o2.connect(g2); g2.connect(ac.destination);
            o2.start(now + 0.07); o2.stop(now + 0.45);
        },
        // 長ネギ＆冷凍ブリ打撃音
        playFishWhack() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(340, now);
            o.frequency.exponentialRampToValueAtTime(95, now + 0.13);
            g.gain.setValueAtTime(0.24, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.16);
        }
    };

    function applyHalfPriceSticker(fighter, opponent, battleCtx) {
        if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
        const ocs = opponent.customState || (opponent.customState = {});
        const already = (ocs.halfPriceTimer || 0) > 0;
        ocs.halfPriceTimer = 360; // 6秒間 被ダメ1.25倍
        sachikoAudio.playRegisterDing();
        battleCtx.spawnCallout('🏷️ 半額シール貼付!! (6秒間・被ダメ+25%)', opponent.x, opponent.y - 195, '#fde047');
        if (!already) {
            battleCtx.spawnEffect({
                kind: 'halfPriceBadge',
                x: opponent.x,
                y: opponent.y - 120,
                life: 360,
                worldSpace: true,
                onUpdate(fx) {
                    if (!opponent || opponent.hp <= 0 || opponent.state === 'ko' || !opponent.customState || (opponent.customState.halfPriceTimer || 0) <= 0) {
                        fx.life = 0;
                        return;
                    }
                    fx.x = opponent.x;
                    fx.y = opponent.y - 118;
                    fx.life = Math.min(fx.life, opponent.customState.halfPriceTimer);
                }
            });
        }
    }

    function drawLeek(ctx, x, y, angle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        // 白い根元
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(-4, -8, 8, 34, 3); ctx.fill(); ctx.stroke();
        // 緑の葉先（2本分かれ）
        ctx.fillStyle = '#16a34a';
        ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-4, -8); ctx.lineTo(-9, -46); ctx.lineTo(-1, -40); ctx.lineTo(0, -14);
        ctx.lineTo(2, -52); ctx.lineTo(9, -44); ctx.lineTo(4, -8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    function drawFrozenFish(ctx, x, y, angle, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);
        const fg = H.cGrad(ctx, 'sachiko_fish', 'linear', [-12, -48, 14, 16], [
            [0, '#bae6fd'], [0.45, '#38bdf8'], [1, '#1e3a8a']
        ]);
        ctx.fillStyle = fg;
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.quadraticCurveTo(17, -26, 8, 8);
        ctx.lineTo(15, 22); ctx.lineTo(0, 14); ctx.lineTo(-15, 22); ctx.lineTo(-8, 8);
        ctx.quadraticCurveTo(-17, -26, 0, -56);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 目＆氷結晶ハイライト
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(4, -40, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(4, -40, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'sachiko',
        name: '特売ハンター・サチコ',
        title: '🛍️ タイムセールの覇者',
        type: 'tricky',
        rawTypeLabel: '半額デバフ・パワー主婦',
        color: '#f43f5e',
        subColor: '#fde047',
        cardColorClass: 'text-rose-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入（S17〜・残HP50%以下で勝利/崩し決着）で解放',
        rumorHint: '残HP50%以下（半額ライン！）で勝利するか、ガード崩しを決めて勝利すると特売チラシを握った最強主婦が乱入するらしい…（チャレンジ17戦目以降）',
        desc: '半額シールで被ダメ+25%・長ネギ＆冷凍ブリ',
        summary: '閉店間際のスーパーを制する最強主婦！強攻撃・崩し・超必殺で相手に「半額シール(50%OFF)」を貼り6秒間被ダメージ+25%！超必殺は特売カート大暴走！',

        headRx: 19,
        headRy: 21,
        portraitScale: 0.64,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1120,
            atk: 1.07,
            speed: 5.9,
            cpuSpeed: 5.3,
            mtr: 1.06,
            jumpVy: -16.8,
            hpStep: 80,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: '長ネギビンタ',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 180,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.2, hitstun: 16, pushback: 10
            },
            light2: {
                name: '連続ネギチョップ',
                attr: 'high',
                damage: 58,
                range: 192,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '買い物カゴ吹き飛ばし',
                attr: 'mid',
                damage: 86,
                range: 206,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '冷凍ブリ叩きつけ',
                attr: 'mid',
                damage: 132,
                range: 218,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '冷凍ブリ・フルスイング',
                cmd: '強（半額シール貼付!）',
                attr: 'high',
                damage: 124,
                range: 222,
                startup: 8, active: 9, recovery: 12,
                lungeSpeed: 6.2, hitstun: 23, pushback: 18
            },
            fwdHeavy: {
                name: 'タイムセール割り込みタックル',
                cmd: '→＋強',
                attr: 'mid',
                damage: 130,
                range: 240,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 14.5, hitstun: 24, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: '特売チラシ足元すくい',
                cmd: '↓＋強（半額シール貼付!）',
                attr: 'low',
                damage: 112,
                range: 218,
                startup: 7, active: 8, recovery: 14,
                lungeSpeed: 9.8, hitstun: 24, pushback: 15,
                knockdown: true
            },
            special: {
                name: '半額シール強引貼付ブレイク',
                cmd: '崩しボタン（半額シール確定!）',
                attr: 'break',
                damage: 146,
                range: 236,
                startup: 11, active: 10, recovery: 12,
                lungeSpeed: 7.4, hitstun: 28, pushback: 22,
                knockdown: true
            },
            super: {
                name: '閉店5分前・ショッピングカート大暴走',
                cmd: '超必殺ボタン',
                attr: 'super',
                damage: 342,
                range: 470,
                startup: 5, active: 38, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { stickersPlaced: 0 };
        },

        drawFace(ctx, headInfo, faceState) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 19;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // お団子アップヘア
            ctx.fillStyle = '#3f2318';
            ctx.strokeStyle = '#1c0f0a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(-14, -18, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 首
            ctx.fillStyle = '#eec2a0';
            ctx.fillRect(-7, ry - 4, 14, 14);

            // 顔ベース
            const faceG = H.cGrad(ctx, 'sachiko_face', 'radial', [3, -4, 3, 0, 0, 26], [
                [0, '#fff0e2'], [0.65, '#f2c4a2'], [1, '#d3956f']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#6c3e24'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 髪
            ctx.fillStyle = '#3f2318';
            ctx.beginPath();
            ctx.moveTo(-rx, -4);
            ctx.quadraticCurveTo(-rx - 1, -ry - 4, 1, -ry - 3);
            ctx.quadraticCurveTo(rx + 2, -ry - 2, rx, -4);
            ctx.quadraticCurveTo(8, -14, -rx, -4);
            ctx.closePath();
            ctx.fill();

            // 「特売」赤ハチマキ
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-rx, -16, rx * 2 + 1, 7, 2.5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 7px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('特売', 1, -10.5);

            // 気迫の目（単一パス）
            const eyeY = -1;
            [-5.5, 8.5].forEach(ex => {
                if (isDead) {
                    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2);
                    ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 2); ctx.lineTo(ex + 2.4, eyeY); ctx.lineTo(ex - 3.2, eyeY + 2);
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = '#27140d'; ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 4.5, eyeY - 5.2); ctx.lineTo(ex + 4.5, eyeY - 3.5);
                    ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.3;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.0, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = isAtk ? '#dc2626' : '#18181b';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, 1.8, 0, Math.PI * 2); ctx.fill();
                }
            });

            // 口（値切り気迫の叫び or ニヤリ）
            const my = 11;
            if (isAtk || isHurt) {
                ctx.fillStyle = '#991b1b';
                ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.ellipse(2, my, 5.2, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, my - 2.6, 8, 1.8);
            } else {
                ctx.strokeStyle = '#be123c'; ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(-3, my); ctx.quadraticCurveTo(2, my + 2.2, 8, my - 1);
                ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const breath = Math.sin(t * 0.11) * 1.8;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -66 : -90 + breath * 0.4;
            let torsoLean = 0.06;
            let lFootX = -18, lFootY = -5, rFootX = 20, rFootY = -5;
            let lHandX = -18, lHandY = -124 + breath;
            let rHandX = 32, rHandY = -128 + breath;
            let weaponAngle = -0.3;
            let useFish = (pose === 'attack' && (vr === 'heavy' || vr === 'comboHeavy' || vr === 'special'));

            if (pose === 'walk') {
                const cyc = t * 0.28;
                lFootX = -12 + Math.sin(cyc) * 20;
                rFootX = 12 - Math.sin(cyc) * 20;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                torsoLean = 0.25 * ext;
                rHandX = 28 + ext * 54;
                rHandY = -128;
                weaponAngle = 1.2 * ext - 0.3;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56, shY = hipY - cosT * 56;

            // 後ろ腕＆特売カゴ
            const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 29, 29, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 11, 9, '#f43f5e', '#881337');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9, 7.5, '#eec2a0', '#7c4728');
            // 買い物カゴ
            ctx.fillStyle = '#ef4444';
            ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(lHandX - 16, lHandY + 4, 28, 22, 4); ctx.fill(); ctx.stroke();

            // 脚
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 43, 42, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 43, 42, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 13, 10, '#334155', '#0f172a');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 10, 7.8, '#334155', '#0f172a');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 13, 10, '#1e293b', '#0f172a');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 10, 7.8, '#1e293b', '#0f172a');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 22, 9, 4); ctx.fill();
            });

            // 胴体（フリル付きピンク赤エプロン＋黄色ポケット）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-20, -62, 40, 56, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e11d48';
            ctx.strokeStyle = '#881337'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-18, -56, 36, 68, 8); ctx.fill(); ctx.stroke();
            // ポケット＆「50%OFF」バッジ
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-12, -26, 24, 18, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#b91c1c';
            ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('半額', 0, -14);

            state.drawFace(ctx, { x: 2, y: -66, scale: 0.98 });
            ctx.restore();

            // 前腕＆武器（長ネギ or 冷凍ブリ）
            const rElb = H.solveIK(shX + 12, shY + 5, rHandX, rHandY, 29, 29, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 12, shY + 5, rElb.jx, rElb.jy, 11, 9, '#fb7185', '#881337');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9, 7.5, '#f2c4a2', '#7c4728');

            if (useFish) {
                drawFrozenFish(ctx, rHandX + 10, rHandY - 4, weaponAngle, 1.15);
            } else {
                drawLeek(ctx, rHandX + 6, rHandY - 6, weaponAngle);
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            if (effect.kind === 'halfPriceBadge') {
                // 相手に貼付された「半額 50% OFF」シール（worldSpace）
                ctx.save();
                ctx.translate(effect.x, effect.y - 54);
                ctx.rotate(-0.12 + Math.sin(f * 0.2) * 0.05);
                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#dc2626';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.roundRect(-30, -14, 60, 28, 6);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#dc2626';
                ctx.font = '900 12px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('半額50%', 0, 4);
                ctx.restore();
            } else if (effect.kind === 'bargainCartRush') {
                ctx.save();
                // 暴走ショッピングカート本体
                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                ctx.beginPath(); ctx.ellipse(0, -2, 66, 10, 0, 0, Math.PI * 2); ctx.fill();
                // キャスター
                [-40, 40].forEach(wx => {
                    ctx.fillStyle = '#18181b';
                    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(wx, -10, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                });
                // 金属カゴ
                ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(-54, -76); ctx.lineTo(62, -70); ctx.lineTo(48, -22); ctx.lineTo(-42, -22);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                // 特売品（肉パック・ネギ・冷凍ブリ・半額シール山積み）
                drawLeek(ctx, -20, -68, -0.3);
                drawFrozenFish(ctx, 26, -64, 0.45, 0.9);
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-24, -66, 54, 24, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#dc2626';
                ctx.font = '900 12px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('全品半額!', 3, -50);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'heavy') {
                sachikoAudio.playFishWhack();
            } else if (moveKey === 'special') {
                sachikoAudio.playRegisterDing();
                battleCtx.spawnCallout('🏷️ 半額にしてあげるわよ!!', fighter.x, fighter.y - 190, '#fde047');
            } else if (moveKey === 'super') {
                sachikoAudio.playRegisterDing();
                battleCtx.flashScreen('#f43f5e', 8);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout('🛒💨 閉店5分前!! ショッピングカート大暴走!!', fighter.x, fighter.y - 210, '#fde047');
                const startX = Math.max(battleCtx.STAGE_LEFT - 45, Math.min(battleCtx.STAGE_RIGHT + 45, fighter.x - dir * 130));
                battleCtx.spawnEffect({
                    kind: 'bargainCartRush',
                    x: startX,
                    y: battleCtx.GROUND_Y,
                    vx: dir * 16.5,
                    life: 42,
                    facing: dir,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [7, 13, 19, 25, 31];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 31;
                            if (Math.abs(opponent.x - fx.x) <= 135) {
                                fighter.hasHit = true;
                                if (fx.frame === 7) applyHalfPriceSticker(fighter, opponent, ctx2);
                                ctx2.shakeScreen(isFinal ? 20 : 8, isFinal ? 15 : 7);
                                if (isFinal) ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 60, '#f43f5e', '#fef08a', 180, 7, 18);
                                ctx2.resolveHit(opponent, {
                                    name: 'ショッピングカート大暴走',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 152 : 48,
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 32 : 5,
                                    launchVy: isFinal ? -12 : -3,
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
            if (mk === 'heavy' || mk === 'lowHeavy' || mk === 'special' || mk === 'comboHeavy' || (battleCtx && battleCtx.isGuardCrush)) {
                applyHalfPriceSticker(fighter, opponent, battleCtx);
            }
        }
    });
})();
