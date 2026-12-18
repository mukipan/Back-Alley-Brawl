'use strict';
/**
 * 新プレイアブルキャラクター：承認欲求の化身「バズ姫・ミラ」(mira)
 * - 固有システム『フォロワー数（いいね♡カウンター）』：攻撃を当てるたびにフォロワーが増加（1K ➔ 10K ➔ 10万 ➔ 100万）！
 *   10万突破で【トレンド入り（バズ状態）】になり攻撃力＋12%＆ゲージ自然増加！
 * - 崩し：『強制ツーショット（無加工晒し）』ガードを粉砕しつつ相手を無加工撮影し、4.5秒間被ダメ＋20%！
 * - 超必殺：『100万バズ・ストーリーズ大炎上』相手をスマホ縦画面ライブ配信枠に閉じ込め、コメント弾幕＆ハート爆発！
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

    const miraAudio = {
        // カメラシャッター音「カシャッ！」
        playShutter() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.06);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const g = ac.createGain();
                g.gain.setValueAtTime(0.24, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
                src.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.07);
            } catch (_) {}
            const o = ac.createOscillator();
            const g2 = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(1920, now + 0.02);
            g2.gain.setValueAtTime(0.11, now + 0.02);
            g2.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            o.connect(g2); g2.connect(ac.destination);
            o.start(now + 0.02); o.stop(now + 0.10);
        },
        // SNSいいね通知音「ポロン♪」
        playLikeDing() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [1174.6, 1568.0].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, now + idx * 0.05);
                g.gain.setValueAtTime(0.12, now + idx * 0.05);
                g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.14);
                o.connect(g); g.connect(ac.destination);
                o.start(now + idx * 0.05); o.stop(now + idx * 0.05 + 0.16);
            });
        }
    };

    function getFollowerInfo(fighter) {
        const cs = (fighter && fighter.customState) || {};
        const count = Math.max(0, Number(cs.followers || 0));
        const buzz = count >= 100000;
        let label = `${count}`;
        if (count >= 1000000) label = `${(count / 1000000).toFixed(1)}M`;
        else if (count >= 10000) label = `${Math.floor(count / 10000)}万`;
        else if (count >= 1000) label = `${(count / 1000).toFixed(1)}K`;
        return { count, buzz, label };
    }

    function applyUnfilteredDebuff(opponent, battleCtx) {
        if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
        const ocs = opponent.customState || (opponent.customState = {});
        const already = (ocs.unfilteredTimer || 0) > 0;
        ocs.unfilteredTimer = 270; // 4.5秒間 被ダメ+20%
        miraAudio.playShutter();
        battleCtx.flashScreen('#ffffff', 5);
        battleCtx.spawnCallout('📸 無加工晒し完了!! (4.5秒間・被ダメ+20%)', opponent.x, opponent.y - 195, '#e879f9');
        if (!already) {
            battleCtx.spawnEffect({
                kind: 'unfilteredTag',
                x: opponent.x,
                y: opponent.y - 125,
                life: 270,
                worldSpace: true,
                onUpdate(fx) {
                    if (!opponent || opponent.hp <= 0 || opponent.state === 'ko' || !opponent.customState || (opponent.customState.unfilteredTimer || 0) <= 0) {
                        fx.life = 0;
                        return;
                    }
                    fx.x = opponent.x;
                    fx.y = opponent.y - 125;
                    fx.life = Math.min(fx.life, opponent.customState.unfilteredTimer);
                }
            });
        }
    }

    function drawRingLightStick(ctx, x, y, angle, flashing) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        // 自撮り棒シャフト
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -56); ctx.stroke();
        // 光るリングライト
        ctx.strokeStyle = flashing ? '#fde047' : '#ffffff';
        ctx.lineWidth = flashing ? 6 : 4;
        ctx.beginPath(); ctx.arc(0, -68, 15, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, -68, 18, 0, Math.PI * 2); ctx.stroke();
        // 中央のスマホ
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.2;
        ctx.fillRect(-5, -76, 10, 16);
        ctx.strokeRect(-5, -76, 10, 16);
        if (flashing) {
            const fg = ctx.createRadialGradient(0, -68, 2, 0, -68, 46);
            fg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            fg.addColorStop(1, 'rgba(232, 121, 249, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(0, -68, 46, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'mira',
        name: 'バズ姫・ミラ',
        title: '📸 承認欲求の化身',
        type: 'weapon',
        rawTypeLabel: '自撮り棒リーチ＆バズ覚醒',
        color: '#c084fc',
        subColor: '#f472b6',
        cardColorClass: 'text-fuchsia-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入（S23〜・超必殺KO/カウンター＆崩し勝利）で解放',
        rumorHint: '終盤の試合を超必殺技でド派手に決めるか、カウンターとガード崩しを両方決めて映える勝利を収めると、フォロワー100万のバズ姫が緊急生配信で乱入するらしい…（チャレンジ23戦目以降）',
        desc: 'フォロワー増加でバズ強化・自撮り棒＆無加工晒し',
        summary: 'リングライト自撮り棒で中距離を制圧するインフルエンサー！技ヒットでフォロワー増加、10万突破の「トレンド入り」で火力+12%！崩し『無加工晒し』で敵被ダメ+20%！',

        headRx: 18,
        headRy: 20,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1010,
            atk: 1.07,
            speed: 6.5,
            cpuSpeed: 5.8,
            mtr: 1.12,
            jumpVy: -17.4,
            hpStep: 72,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'ロングネイル連撃',
                cmd: '弱',
                attr: 'high',
                damage: 52,
                range: 178,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.5, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'スマホ角ビンタ',
                attr: 'high',
                damage: 56,
                range: 190,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '映えポーズハイキック',
                attr: 'mid',
                damage: 82,
                range: 204,
                startup: 5, active: 6, recovery: 9,
                knockdown: true
            },
            comboHeavy: {
                name: 'リングライト叩きつけ',
                attr: 'mid',
                damage: 126,
                range: 222,
                startup: 7, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: 'リングライト自撮り棒スイング',
                cmd: '強（長リーチ＆フラッシュ!）',
                attr: 'high',
                damage: 122,
                range: 248,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 5.4, hitstun: 22, pushback: 16
            },
            fwdHeavy: {
                name: 'モデルウォーク急襲連写',
                cmd: '→＋強',
                attr: 'mid',
                damage: 128,
                range: 246,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 14.5, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: 'ローアングル映え撮影刈り',
                cmd: '↓＋強',
                attr: 'low',
                damage: 110,
                range: 230,
                startup: 7, active: 8, recovery: 14,
                lungeSpeed: 10.6, hitstun: 24, pushback: 16,
                knockdown: true
            },
            special: {
                name: '強制ツーショット（無加工晒し）',
                cmd: '崩しボタン（被ダメ+20%付与!）',
                attr: 'break',
                damage: 148,
                range: 248,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 7.6, hitstun: 28, pushback: 22,
                knockdown: true
            },
            super: {
                name: '100万バズ・ストーリーズ大炎上',
                cmd: '超必殺ボタン',
                attr: 'super',
                damage: 344,
                range: 500,
                startup: 5, active: 40, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { followers: 1200, buzzNotified: false };
        },

        drawFace(ctx, headInfo, faceState) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 20;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');
            const sway = Math.sin(t * 0.12) * 3;

            ctx.save();
            ctx.translate(hx, hy);

            // 巻き髪ロング（ブロンド×ピンクインナーカラー）
            const hairG = H.cGrad(ctx, 'mira_hair', 'linear', [-20, -24, 20, 26], [
                [0, '#fef08a'], [0.65, '#f59e0b'], [1, '#ec4899']
            ]);
            ctx.fillStyle = hairG;
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(-2, 4, rx + 7, ry + 8, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 首＆顔
            ctx.fillStyle = '#fde4d2';
            ctx.fillRect(-6, ry - 4, 12, 14);
            const faceG = H.cGrad(ctx, 'mira_face', 'radial', [3, -4, 3, 0, 0, 26], [
                [0, '#fff7f2'], [0.68, '#fcdcc6'], [1, '#e5aa8c']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#8c5a44'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 前髪
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(-rx, -5);
            ctx.quadraticCurveTo(0, -ry - 4, rx + 1, -5);
            ctx.lineTo(12, -12 + sway * 0.2); ctx.lineTo(2, -6); ctx.lineTo(-9, -12);
            ctx.closePath(); ctx.fill();

            // おでこに載せた映えサングラス
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(-14, -22, 12, 7.5, 3);
            ctx.roundRect(3, -22, 12, 7.5, 3);
            ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-2, -18.5); ctx.lineTo(3, -18.5); ctx.stroke();

            // 目（まつ毛ばっちりギャル・インフルエンサー瞳）
            const eyeY = -1;
            [-5.2, 8.2].forEach(ex => {
                if (isDead) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.9;
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.8, eyeY - 2); ctx.lineTo(ex + 2.8, eyeY + 2);
                    ctx.moveTo(ex + 2.8, eyeY - 2); ctx.lineTo(ex - 2.8, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.0;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 1.8); ctx.lineTo(ex + 2.2, eyeY); ctx.lineTo(ex - 3.2, eyeY + 1.8);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.2, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#a855f7';
                    ctx.beginPath(); ctx.arc(ex + 0.5, eyeY, 2.2, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 0.8, eyeY - 1.2, 1.0, 0, Math.PI * 2); ctx.fill();
                }
            });

            // 艶リップ
            const my = 10.5;
            ctx.fillStyle = '#ec4899';
            if (isAtk || isHurt) {
                ctx.beginPath(); ctx.ellipse(2.2, my, 4.5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.beginPath(); ctx.ellipse(2.2, my, 4.2, 2.1, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(3.4, my - 0.5, 0.9, 0, Math.PI * 2); ctx.fill();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const breath = Math.sin(t * 0.12) * 1.8;
            const fol = getFollowerInfo(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -66 : -94 + breath * 0.4;
            let torsoLean = 0.04;
            let lFootX = -16, lFootY = -5, rFootX = 18, rFootY = -5;
            let lHandX = -18, lHandY = -126 + breath;
            let rHandX = 32, rHandY = -132 + breath;
            let stickAngle = 0.25;
            let flashing = (pose === 'attack' && af >= 5 && af <= 15);

            if (pose === 'walk') {
                const cyc = t * 0.28;
                lFootX = -10 + Math.sin(cyc) * 20;
                rFootX = 10 - Math.sin(cyc) * 20;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                torsoLean = 0.22 * ext;
                rHandX = 34 + ext * 54; rHandY = -132;
                stickAngle = 1.42 * ext;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56, shY = hipY - cosT * 56;

            // バズ状態オーラ
            if (fol.buzz && pose !== 'ko') {
                const aG = ctx.createRadialGradient(0, -90, 8, 0, -90, 74);
                aG.addColorStop(0, 'rgba(192, 132, 252, 0.34)');
                aG.addColorStop(0.65, 'rgba(244, 114, 182, 0.18)');
                aG.addColorStop(1, 'rgba(192, 132, 252, 0)');
                ctx.fillStyle = aG;
                ctx.beginPath(); ctx.ellipse(0, -90, 62, 82, 0, 0, Math.PI * 2); ctx.fill();
            }

            // 後ろ腕＆タピオカドリンク
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 28, 28, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 11, shY + 5, lElb.jx, lElb.jy, 9.2, 7.6, '#c084fc', '#581c87');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 7.6, 6.2, '#fcdcc6', '#8c5a44');
            // タピオカカップ
            ctx.fillStyle = '#fde68a';
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.roundRect(lHandX - 7, lHandY - 8, 14, 18, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#18181b';
            [-3, 0, 3].forEach(px => { ctx.beginPath(); ctx.arc(lHandX + px, lHandY + 6, 1.8, 0, Math.PI * 2); ctx.fill(); });

            // 脚（ミニスカート＋黒ハイブーツ）
            const lKnee = H.solveIK(hipX - 7, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 7, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 7, hipY, lKnee.jx, lKnee.jy, 10.5, 8.2, '#fcdcc6', '#8c5a44');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 8.2, 6.6, '#18181b', '#c084fc');
            H.drawRoundedLimb(ctx, hipX + 7, hipY, rKnee.jx, rKnee.jy, 10.5, 8.2, '#fcdcc6', '#8c5a44');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 8.2, 6.6, '#09090b', '#e879f9');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 5, 22, 10, 3); ctx.fill(); ctx.stroke();
            });

            // 胴体（クロップド丈パープルジャケット＋黒インナー＋ミニスカ）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-17, -14, 34, 24, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.roundRect(-14, -56, 28, 42, 6); ctx.fill();
            // パープルクロップドジャケット
            ctx.fillStyle = '#a855f7';
            ctx.strokeStyle = '#581c87'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-18, -60, 36, 30, 8); ctx.fill(); ctx.stroke();

            state.drawFace(ctx, { x: 2, y: -66, scale: 0.96 });
            ctx.restore();

            // 前腕＆リングライト自撮り棒
            const rElb = H.solveIK(shX + 11, shY + 5, rHandX, rHandY, 28, 28, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 11, shY + 5, rElb.jx, rElb.jy, 9.2, 7.6, '#c084fc', '#581c87');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 7.6, 6.2, '#fcdcc6', '#8c5a44');
            drawRingLightStick(ctx, rHandX + 4, rHandY - 2, stickAngle, flashing);

            // 頭上フォロワー数カウンター（反転補正付き）
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 134);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 78;
                ctx.fillStyle = 'rgba(15, 10, 28, 0.90)';
                ctx.strokeStyle = fol.buzz ? '#f472b6' : '#c084fc';
                ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -6, bw, 16, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = fol.buzz ? '#fbcfe8' : '#e9d5ff';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(fol.buzz ? `🔥バズ ${fol.label}` : `♥ ${fol.label}`, 0, 5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'unfilteredTag') {
                ctx.save();
                ctx.translate(effect.x, effect.y - 54);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
                ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-38, -13, 76, 24, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f5d0fe';
                ctx.font = '900 10px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('📸 無加工晒し', 0, 3);
                ctx.restore();
            } else if (effect.kind === 'viralStreamTrap') {
                // 相手をスマホ縦画面ストーリーズ枠に閉じ込めてコメント＆ハート爆撃！(worldSpace)
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y - 110);

                // 縦スマホフレーム
                ctx.fillStyle = 'rgba(24, 10, 36, 0.36)';
                ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.roundRect(-78, -118, 156, 236, 18); ctx.fill(); ctx.stroke();

                // 上部 LIVE バッジ＆視聴者数
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.roundRect(-66, -106, 44, 18, 5); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 10px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('● LIVE', -44, -93);
                ctx.fillStyle = 'rgba(0,0,0,0.65)';
                ctx.beginPath(); ctx.roundRect(-16, -106, 80, 18, 5); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.fillText('👁 1,000,000', 24, -93);

                // 流れるバズコメント弾幕
                const comments = ['いいね♡', '草www', '炎上確定🔥', 'バズった!!', '無加工やばw'];
                ctx.font = '900 11px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'left';
                comments.forEach((txt, idx) => {
                    const cy = 96 - ((f * 5 + idx * 36) % 180);
                    ctx.fillStyle = idx % 2 === 0 ? '#fbcfe8' : '#fde047';
                    ctx.fillText(txt, -64 + (idx % 2) * 28, cy);
                });

                // 舞い上がるハート群
                for (let h = 0; h < 6; h++) {
                    const hy = 95 - ((f * 6 + h * 32) % 190);
                    const hx = 48 + Math.sin(f * 0.4 + h) * 14;
                    ctx.fillStyle = h % 2 === 0 ? '#f43f5e' : '#e879f9';
                    ctx.font = '900 16px sans-serif';
                    ctx.fillText('♥', hx, hy);
                }

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            if (moveKey === 'heavy' || moveKey === 'fwdHeavy') {
                miraAudio.playShutter();
            } else if (moveKey === 'special') {
                miraAudio.playShutter();
                battleCtx.spawnCallout('📸 はいチーズ♡ 無加工晒しブレイク!!', fighter.x, fighter.y - 195, '#e879f9');
            } else if (moveKey === 'super') {
                miraAudio.playShutter();
                miraAudio.playLikeDing();
                battleCtx.flashScreen('#e879f9', 8);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout('📱🔥 100万バズ!! ストーリーズ大炎上!!', fighter.x, fighter.y - 215, '#f5d0fe');

                const targetX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 155));

                battleCtx.spawnEffect({
                    kind: 'viralStreamTrap',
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
                                if (fx.frame === 7) applyUnfilteredDebuff(opponent, ctx2);
                                miraAudio.playLikeDing();
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                if (isFinal) ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 90, '#e879f9', '#fde047', 190, 8, 20);
                                ctx2.resolveHit(opponent, {
                                    name: '100万バズ・ストーリーズ大炎上',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 154 : 48,
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 32 : 5,
                                    launchVy: isFinal ? -12.5 : -3,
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
            const cs = fighter.customState || (fighter.customState = { followers: 1200, buzzNotified: false });
            const mk = battleCtx && battleCtx.moveKey;
            const gain = (mk === 'special' || mk === 'super') ? 45000 : 18500;
            cs.followers = Math.min(9990000, (cs.followers || 1200) + gain);
            miraAudio.playLikeDing();

            // いいねハート粒子
            for (let i = 0; i < 4; i++) {
                battleCtx.pushParticle({
                    x: fighter.x + (Math.random() - 0.5) * 40,
                    y: fighter.y - 130,
                    vx: (Math.random() - 0.5) * 1.8,
                    vy: -2.4 - Math.random() * 1.6,
                    color: i % 2 === 0 ? '#f472b6' : '#c084fc',
                    size: 4.5,
                    life: 20
                });
            }

            if (mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) {
                applyUnfilteredDebuff(opponent, battleCtx);
            }
            if (cs.followers >= 100000 && !cs.buzzNotified) {
                cs.buzzNotified = true;
                battleCtx.spawnCallout('🔥📱 トレンド入り(10万フォロワー突破)!! 火力+12%!', fighter.x, fighter.y - 215, '#fde047');
            }
        },

        onUpdate(fighter) {
            const fol = getFollowerInfo(fighter);
            const baseAtk = fighter.baseAtkMult || 1.07;
            fighter.atkMult = Number((baseAtk * (fol.buzz ? 1.12 : 1.0)).toFixed(3));
            if (fol.buzz && typeof gameState !== 'undefined' && gameState === 'playing') {
                fighter.meter = Math.min(100, (fighter.meter || 0) + 0.06);
            }
        }
    });
})();
