'use strict';
/**
 * 新プレイアブルキャラクター：商店街の出前少女「爆走バイト・カリン」(karin)
 * - 固有システム『熱々お届けボーナス』：連続して攻撃を当てると出前コンボ熱量が上昇（Lv.0〜Lv.3『アツアツMAX』）。
 *   熱々になるほど移動スピード・攻撃力（最大1.16倍）・超必殺ゲージ回収率がアップ！
 * - 強攻撃：『熱々ラーメン丼投げ』湯気立つラーメン丼を高速投擲（ナルト＆スープ飛沫エフェクト）
 * - 超必殺：『3分以内厳守！激走ママチャリドリフト』商店街最速のママチャリでドリフト突撃＆ラーメン大噴射！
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

    const karinAudio = {
        // ママチャリのベル「チリンチリン！」
        playBikeBell() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [0, 0.09].forEach(delay => {
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(2480, now + delay);
                osc.frequency.exponentialRampToValueAtTime(2180, now + delay + 0.14);
                g.gain.setValueAtTime(0.001, now + delay);
                g.gain.linearRampToValueAtTime(0.16, now + delay + 0.005);
                g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.16);
                osc.connect(g); g.connect(ac.destination);
                osc.start(now + delay); osc.stop(now + delay + 0.18);
            });
        },
        // 金属のおかもち「ガシャコンッ！」
        playOkamojiClang() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const o2 = ac.createOscillator();
            const g = ac.createGain();
            o1.type = 'triangle';
            o2.type = 'square';
            o1.frequency.setValueAtTime(720, now);
            o1.frequency.exponentialRampToValueAtTime(260, now + 0.10);
            o2.frequency.setValueAtTime(1420, now);
            o2.frequency.exponentialRampToValueAtTime(520, now + 0.08);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.18, now + 0.005);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            o1.connect(g); o2.connect(g); g.connect(ac.destination);
            o1.start(now); o2.start(now);
            o1.stop(now + 0.13); o2.stop(now + 0.13);
        },
        // 丼投げのシュッ＆湯気音
        playBowlThrow() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(520, now);
            o.frequency.exponentialRampToValueAtTime(1040, now + 0.08);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.11);
        }
    };

    function getHeatInfo(fighter) {
        const cs = (fighter && fighter.customState) || {};
        const heat = Math.max(0, Math.min(100, Number(cs.heat || 0)));
        const lv = heat >= 90 ? 3 : (heat >= 55 ? 2 : (heat >= 25 ? 1 : 0));
        return { heat, lv };
    }

    function drawOkamojiBox(ctx, x, y, angle, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);
        // 持ち手
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-14, -22); ctx.lineTo(-14, -32); ctx.lineTo(14, -32); ctx.lineTo(14, -22);
        ctx.stroke();
        // アルミ本体
        const g = H.cGrad(ctx, 'karin_box', 'linear', [-18, -22, 18, 16], [
            [0, '#f1f5f9'], [0.45, '#cbd5e1'], [1, '#64748b']
        ]);
        ctx.fillStyle = g;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-18, -22, 36, 36, 3);
        ctx.fill(); ctx.stroke();
        // 赤い出前文字
        ctx.fillStyle = '#dc2626';
        ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('出前', 0, -2);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-14, 4, 28, 3);
        ctx.restore();
    }

    function drawRamenBowl(ctx, x, y, scale, frame) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        // 湯気
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
            const wave = Math.sin((frame || 0) * 0.3 + i) * 3;
            ctx.beginPath();
            ctx.moveTo(i * 7, -10);
            ctx.quadraticCurveTo(i * 7 + wave, -18, i * 7 - wave, -25);
            ctx.stroke();
        }
        // 丼本体
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -4, 16, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 雷紋ライン
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-14, -4, 28, 3.5);
        // スープ＆ナルト
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.ellipse(0, -5, 15, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(4, -6, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(4, -6, 2.2, 0, Math.PI * 1.5); ctx.stroke();
        ctx.restore();
    }

    function drawMamachariBike(ctx, frame) {
        const wheelRot = (frame || 0) * 0.7;
        // タイヤ（前後）
        [-52, 54].forEach(wx => {
            ctx.save();
            ctx.translate(wx, -22);
            ctx.rotate(wheelRot);
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.3;
            for (let s = 0; s < 4; s++) {
                const a = (s / 4) * Math.PI;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * -19, Math.sin(a) * -19);
                ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
                ctx.stroke();
            }
            ctx.restore();
        });
        // フレーム（真っ赤な商店街ママチャリ）
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-52, -22); ctx.lineTo(-10, -22); ctx.lineTo(36, -60);
        ctx.moveTo(-10, -22); ctx.lineTo(-24, -62);
        ctx.moveTo(54, -22); ctx.lineTo(32, -80);
        ctx.stroke();
        // ハンドル＆前カゴ
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(22, -80); ctx.lineTo(42, -80); ctx.stroke();
        ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(38, -78, 28, 22, 3); ctx.fill(); ctx.stroke();
        // サドル＆荷台のおかもち
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.roundRect(-34, -66, 22, 7, 3); ctx.fill();
        drawOkamojiBox(ctx, -56, -54, -0.1, 0.92);
    }

    window.BABCharRegistry.register({
        id: 'karin',
        name: '爆走バイト・カリン',
        title: '🍜 商店街の出前少女',
        type: 'striker',
        rawTypeLabel: '超スピード出前娘',
        color: '#fb923c',
        subColor: '#fde047',
        cardColorClass: 'text-orange-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入（S15〜・残80秒以上スピード勝利/2-0勝利）で解放',
        rumorHint: '残り80秒以上の電撃スピード決着か、2-0のストレート勝利で商店街最速の出前少女がママチャリで駆けつけるらしい…（チャレンジ15戦目以降）',
        desc: '連続HITで熱々強化・ラーメン丼投げ＆ママチャリ',
        summary: '鉄鍋の源さんの店で働く元気いっぱいの出前少女！連続ヒットで「熱々ボーナス（最大Lv.3）」が溜まり火力＆ゲージ効率UP！超必殺は3分厳守の激走ママチャリドリフト！',

        headRx: 18,
        headRy: 20,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 960,
            atk: 1.04,
            speed: 7.4,
            cpuSpeed: 6.4,
            mtr: 1.12,
            jumpVy: -18.0,
            hpStep: 68,
            atkStep: 7,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'おかもちジャブ',
                cmd: '弱',
                attr: 'high',
                damage: 48,
                range: 165,
                startup: 3, active: 5, recovery: 5,
                lungeSpeed: 6.2, hitstun: 16, pushback: 8
            },
            light2: {
                name: 'へいお待ち連撃',
                attr: 'high',
                damage: 52,
                range: 178,
                startup: 3, active: 6, recovery: 5
            },
            light3: {
                name: '出前チョップダウン',
                attr: 'mid',
                damage: 76,
                range: 192,
                startup: 4, active: 6, recovery: 9,
                knockdown: true
            },
            comboHeavy: {
                name: 'おかもちアッパー',
                attr: 'mid',
                damage: 118,
                range: 204,
                startup: 6, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: '熱々ラーメン丼投げ',
                cmd: '強',
                attr: 'high',
                damage: 108,
                range: 250,
                startup: 7, active: 8, recovery: 10,
                lungeSpeed: 1.0, hitstun: 20, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'おかもちスマッシュ突進',
                cmd: '→＋強',
                attr: 'mid',
                damage: 124,
                range: 235,
                startup: 6, active: 9, recovery: 12,
                lungeSpeed: 15.2, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: 'スライディング配達',
                cmd: '↓＋強',
                attr: 'low',
                damage: 106,
                range: 222,
                startup: 6, active: 8, recovery: 13,
                lungeSpeed: 13.8, hitstun: 24, pushback: 15,
                knockdown: true
            },
            special: {
                name: '領収書ブチ込みおかもち砕き',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 142,
                range: 232,
                startup: 10, active: 10, recovery: 12,
                lungeSpeed: 8.4, hitstun: 26, pushback: 22,
                knockdown: true
            },
            super: {
                name: '3分厳守！激走ママチャリドリフト',
                cmd: '超必殺ボタン',
                attr: 'super',
                damage: 330,
                range: 460,
                startup: 5, active: 36, recovery: 14,
                lungeSpeed: 0, hitstun: 40, pushback: 30,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { heat: 0, heatDecayTick: 0 };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 20;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');
            const ponySway = Math.sin(t * 0.16) * 4;

            ctx.save();
            ctx.translate(hx, hy);

            // 元気なポニーテール（後ろ揺れ）
            ctx.fillStyle = '#7c2d12';
            ctx.strokeStyle = '#270a02';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-14, -12);
            ctx.quadraticCurveTo(-34, -22 + ponySway, -38, 8 + ponySway);
            ctx.quadraticCurveTo(-24, 2 + ponySway, -14, -2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // ヘアゴム（赤）
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(-15, -10, 4.2, 0, Math.PI * 2); ctx.fill();

            // 首
            ctx.fillStyle = '#f5c6a5';
            ctx.fillRect(-6, ry - 4, 12, 14);

            // 顔ベース
            const faceG = H.cGrad(ctx, 'karin_face', 'radial', [3, -4, 3, 0, 0, 26], [
                [0, '#fff2e6'], [0.65, '#f9ceb0'], [1, '#df9e78']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#7c4728';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 頬のチーク
            ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
            ctx.beginPath();
            ctx.ellipse(-7, 5, 4.5, 2.5, 0, 0, Math.PI * 2);
            ctx.ellipse(11, 5, 4.5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // 茶髪ボブ＆前髪
            ctx.fillStyle = '#7c2d12';
            ctx.beginPath();
            ctx.moveTo(-rx, -4);
            ctx.quadraticCurveTo(-rx, -ry - 4, 1, -ry - 3);
            ctx.quadraticCurveTo(rx + 2, -ry - 2, rx + 1, -4);
            ctx.lineTo(13, -10);
            ctx.lineTo(7, -5);
            ctx.lineTo(1, -11);
            ctx.lineTo(-5, -5);
            ctx.lineTo(-12, -10);
            ctx.closePath();
            ctx.fill();

            // ねじり鉢巻き（赤白）
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-rx, -15, rx * 2 + 1, 5.5, 2.5);
            ctx.fill(); ctx.stroke();

            // 目（単一パス）
            const eyeY = -1.5;
            [-5.2, 8.2].forEach(ex => {
                if (isDead) {
                    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.9;
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.8, eyeY - 2); ctx.lineTo(ex + 2.8, eyeY + 2);
                    ctx.moveTo(ex + 2.8, eyeY - 2); ctx.lineTo(ex - 2.8, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2.0;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 1.8); ctx.lineTo(ex + 2.2, eyeY); ctx.lineTo(ex - 3.2, eyeY + 1.8);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.1, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ea580c';
                    ctx.beginPath(); ctx.arc(ex + 0.5, eyeY, 2.2, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#09090b';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, 1.1, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 0.8, eyeY - 1.2, 1.0, 0, Math.PI * 2); ctx.fill();
                }
            });

            // 口
            const my = 10.5;
            if (isAtk || isHurt || fs === 'win') {
                ctx.fillStyle = '#be123c';
                ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.ellipse(2, my, 4.6, isAtk ? 3.8 : 2.8, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(-1, my - 2.4, 6, 1.6);
            } else {
                ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(-2.5, my - 0.5);
                ctx.quadraticCurveTo(2, my + 2.6, 6.5, my - 0.5);
                ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const breath = Math.sin(t * 0.14) * 2;
            const { heat, lv } = getHeatInfo(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -64 : -92 + breath * 0.4;
            let torsoLean = 0.08;
            let lFootX = -17, lFootY = -5, rFootX = 20, rFootY = -5;
            let lHandX = -16, lHandY = -124 + breath;
            let rHandX = 30, rHandY = -128 + breath;
            let boxAngle = 0.05;

            if (pose === 'walk') {
                const cyc = t * 0.36;
                lFootX = -10 + Math.sin(cyc) * 24;
                rFootX = 10 - Math.sin(cyc) * 24;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 10;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 10;
                torsoLean = 0.16;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 14) ? 1 : 0.3;
                if (vr === 'lowHeavy') {
                    hipY = -42; torsoLean = -0.35;
                    rFootX = 56 * ext + 22; rFootY = -8;
                    lFootX = -22; lFootY = -6;
                } else {
                    torsoLean = 0.28 * ext;
                    rHandX = 28 + ext * 54;
                    rHandY = -130;
                    boxAngle = 0.9 * ext;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 54, shY = hipY - cosT * 54;

            // 熱々オーラ（Lv2以上）
            if (lv >= 2 && pose !== 'ko') {
                const auraG = ctx.createRadialGradient(0, -90, 8, 0, -90, 68);
                auraG.addColorStop(0, lv >= 3 ? 'rgba(251, 146, 60, 0.32)' : 'rgba(253, 224, 71, 0.20)');
                auraG.addColorStop(1, 'rgba(251, 146, 60, 0)');
                ctx.fillStyle = auraG;
                ctx.beginPath(); ctx.ellipse(0, -90, 58, 76, 0, 0, Math.PI * 2); ctx.fill();
            }

            // 後ろ腕
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 28, 28, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 11, shY + 5, lElb.jx, lElb.jy, 9.5, 8, '#ea580c', '#431407');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 8, 6.5, '#f5c6a5', '#7c4728');

            // 脚（スパッツ＋元気なスニーカー）
            const lKnee = H.solveIK(hipX - 8, hipY, lFootX, lFootY, 44, 43, 1, 'leg');
            const rKnee = H.solveIK(hipX + 8, hipY, rFootX, rFootY, 44, 43, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 8, hipY, lKnee.jx, lKnee.jy, 11.5, 8.8, '#1e293b', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 8.4, 6.5, '#f5c6a5', '#7c4728');
            H.drawRoundedLimb(ctx, hipX + 8, hipY, rKnee.jx, rKnee.jy, 11.5, 8.8, '#0f172a', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 8.4, 6.5, '#f9ceb0', '#7c4728');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#f97316';
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 5, 23, 10, 4); ctx.fill(); ctx.stroke();
            });

            // 胴体（オレンジのバイトジャージ＋前掛け）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#f97316';
            ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-17, -60, 34, 56, 9); ctx.fill(); ctx.stroke();
            // 白のジャージライン
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-15, -58, 3.5, 50);
            ctx.fillRect(11.5, -58, 3.5, 50);
            // 紺色のラーメン屋前掛け
            ctx.fillStyle = '#1e3a8a';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-17, -14, 34, 28, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('源', 0, 5);

            state.drawFace(ctx, { x: 2, y: -64, scale: 0.96 });
            ctx.restore();

            // 前腕＆おかもち
            const rElb = H.solveIK(shX + 11, shY + 5, rHandX, rHandY, 28, 28, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 11, shY + 5, rElb.jx, rElb.jy, 9.8, 8.2, '#fb923c', '#7c2d12');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 8.2, 6.5, '#f9ceb0', '#7c4728');
            if (vr !== 'heavy' || pose !== 'attack') {
                drawOkamojiBox(ctx, rHandX + 12, rHandY + 18, boxAngle, 0.88);
            }

            // 頭上の熱々ゲージ（顔に被らない高い位置＋反転補正）
            if (pose !== 'ko' && heat > 0) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 134);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 66;
                ctx.fillStyle = 'rgba(9, 12, 20, 0.85)';
                ctx.fillRect(-bw * 0.5, 0, bw, 8);
                ctx.fillStyle = lv >= 3 ? '#ef4444' : (lv >= 2 ? '#f97316' : '#facc15');
                ctx.fillRect(-bw * 0.5 + 1.5, 1.5, (bw - 3) * (heat / 100), 5);
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1;
                ctx.strokeRect(-bw * 0.5, 0, bw, 8);
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(lv >= 3 ? '🍜アツアツMAX!' : `🍜熱々Lv.${lv}`, 0, -3);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            if (effect.kind === 'ramenBowlShot') {
                ctx.save();
                ctx.rotate(f * 0.25);
                drawRamenBowl(ctx, 0, 0, 1.25, f);
                ctx.restore();
            } else if (effect.kind === 'mamachariRush') {
                ctx.save();
                // 疾走スピード線＆タイヤ煙
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
                ctx.lineWidth = 3;
                for (let i = 0; i < 4; i++) {
                    const ly = -20 - i * 24;
                    ctx.beginPath();
                    ctx.moveTo(-140, ly); ctx.lineTo(-55, ly);
                    ctx.stroke();
                }
                drawMamachariBike(ctx, f);
                drawRamenBowl(ctx, 52, -88, 1.0, f);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const { lv } = getHeatInfo(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                karinAudio.playOkamojiClang();
            } else if (moveKey === 'heavy') {
                karinAudio.playBowlThrow();
                battleCtx.spawnCallout('🍜 熱々ラーメンお届け!!', fighter.x, fighter.y - 190, '#fb923c');
                battleCtx.spawnProjectile({
                    kind: 'ramenBowlShot',
                    delayFrames: 6,
                    y: fighter.y - 115,
                    speed: 13.5 + lv * 0.9,
                    radius: 32,
                    hitHeight: 105,
                    damage: Math.round(108 * (1 + lv * 0.05)),
                    hitLevel: 'high'
                });
            } else if (moveKey === 'fwdHeavy' || moveKey === 'special') {
                karinAudio.playOkamojiClang();
                battleCtx.spawnCallout(moveKey === 'special' ? '🧾 領収書ブチ込みブレイク!!' : '💨 出前ダッシュ!!', fighter.x, fighter.y - 190, '#fde047');
            } else if (moveKey === 'super') {
                karinAudio.playBikeBell();
                battleCtx.flashScreen('#fb923c', 7);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout('🚲💨 3分厳守!! 激走ママチャリドリフト!!', fighter.x, fighter.y - 210, '#fde047');
                const startX = Math.max(battleCtx.STAGE_LEFT - 40, Math.min(battleCtx.STAGE_RIGHT + 40, fighter.x - dir * 140));
                battleCtx.spawnEffect({
                    kind: 'mamachariRush',
                    x: startX,
                    y: battleCtx.GROUND_Y,
                    vx: dir * 18.5,
                    life: 40,
                    facing: dir,
                    onUpdate(fx, ctx2) {
                        if (fx.frame % 10 === 0) karinAudio.playBikeBell();
                        const hitFrames = [7, 13, 19, 25, 31];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 31;
                            if (Math.abs(opponent.x - fx.x) <= 135) {
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 20 : 8, isFinal ? 15 : 7);
                                if (isFinal) ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 60, '#fb923c', '#fef08a', 175, 7, 18);
                                ctx2.resolveHit(opponent, {
                                    name: '激走ママチャリドリフト',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 148 : 45,
                                    hitstun: isFinal ? 40 : 14,
                                    pushback: isFinal ? 30 : 5,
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
            const cs = fighter.customState || (fighter.customState = { heat: 0, heatDecayTick: 0 });
            const prevLv = getHeatInfo(fighter).lv;
            cs.heat = Math.min(100, (cs.heat || 0) + 18);
            cs.heatDecayTick = 140;
            const nextLv = getHeatInfo(fighter).lv;
            if (nextLv > prevLv) {
                battleCtx.spawnCallout(nextLv >= 3 ? '🔥🍜 アツアツMAX!! (火力＆速度UP!)' : `🍜 熱々ボーナス Lv.${nextLv}!`, fighter.x, fighter.y - 210, '#fde047');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { heat: 0, heatDecayTick: 0 });
            if ((cs.heatDecayTick || 0) > 0) {
                cs.heatDecayTick--;
            } else if ((cs.heat || 0) > 0) {
                cs.heat = Math.max(0, cs.heat - 0.35);
            }
            const { lv } = getHeatInfo(fighter);
            const baseAtk = fighter.baseAtkMult || 1.04;
            fighter.atkMult = Number((baseAtk * (1 + lv * 0.053)).toFixed(3));
            if (lv >= 2 && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * (lv >= 3 ? 0.18 : 0.10)));
            }
        }
    });
})();
