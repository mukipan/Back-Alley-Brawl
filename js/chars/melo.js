'use strict';
/**
 * 新プレイアブルキャラクター：地下アイドル「爆レス天使・メロ」(melo)
 * - 固有システム『推しコール（熱狂度 Lv.0〜3）』：技を当てるごとに推しコールが上昇！
 *   Lv.3『神レス状態』で火力＋15%＆サイリウム光波が拡大！
 * - 強攻撃：『親衛隊オタ芸ウェーブ』ピンク＆シアンのサイリウムを振る親衛隊シルエットが突撃！
 * - 超必殺：『アンコール必至・親衛隊ロマンス大突撃』ライブスポットライト＆極上ウインク光線＋親衛隊大行進！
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

    const meloAudio = {
        // アイドルキラキラシンセ和音「キラリン♪」
        playIdolSparkle() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [1046.5, 1318.5, 1568.0, 2093.0].forEach((freq, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(freq, now + i * 0.035);
                g.gain.setValueAtTime(0.11, now + i * 0.035);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.18);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.035); o.stop(now + i * 0.035 + 0.20);
            });
        },
        // サイリウム振り音「ビュン！」
        playGlowstickSwing() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(680, now);
            o.frequency.exponentialRampToValueAtTime(1280, now + 0.07);
            g.gain.setValueAtTime(0.13, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.10);
        }
    };

    function getCallState(fighter) {
        const cs = (fighter && fighter.customState) || {};
        const hype = Math.max(0, Math.min(100, Number(cs.hype || 0)));
        const lv = hype >= 90 ? 3 : (hype >= 55 ? 2 : (hype >= 25 ? 1 : 0));
        return { hype, lv };
    }

    function drawGlowstick(ctx, x, y, angle, color, glowCol, len) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        const L = len || 34;
        // グリップ
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
        ctx.fillRect(-3.5, -2, 7, 13);
        ctx.strokeRect(-3.5, -2, 7, 13);
        // 発光バー
        ctx.fillStyle = glowCol;
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.roundRect(-7, -L - 4, 14, L + 6, 7); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(-4.2, -L, 8.4, L, 4); ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    function drawFanSilhouette(ctx, x, y, frame, color) {
        ctx.save();
        ctx.translate(x, y);
        const wave = Math.sin((frame || 0) * 0.65) * 0.7;
        // オタク親衛隊シルエット
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = color; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, -68, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(-14, -56, 28, 36, 7); ctx.fill(); ctx.stroke();
        // ハチマキ
        ctx.fillStyle = color;
        ctx.fillRect(-12, -73, 24, 4);
        // 両手にサイリウム振ってオタ芸突撃！
        drawGlowstick(ctx, -18, -50, -0.6 + wave, '#ec4899', '#f472b6', 26);
        drawGlowstick(ctx, 18, -50, 0.6 - wave, '#22d3ee', '#67e8f9', 26);
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'melo',
        name: '爆レス天使・メロ',
        title: '🎤 路地裏の地下アイドル',
        type: 'tricky',
        rawTypeLabel: '推しコール＆親衛隊召喚',
        color: '#f472b6',
        subColor: '#22d3ee',
        cardColorClass: 'text-pink-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入（S21〜・累計12HIT以上/最大6HITコンボで勝利）で解放',
        rumorHint: '1試合で累計12HIT以上の連撃か、6HIT以上のコンボを決めて会場を沸かせると、極太サイリウムの地下アイドルがゲリラLIVE乱入するらしい…（チャレンジ21戦目以降）',
        desc: '推しコール蓄積・サイリウム二刀流＆親衛隊突撃',
        summary: 'ピンク＆シアンの極太サイリウム二刀流で戦う地下アイドル！コンボを繋ぐほど「推しコール」が溜まり最大Lv.3『神レス状態』で火力+15%！強＆超必殺で親衛隊がオタ芸突撃！',

        headRx: 18,
        headRy: 20,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 970,
            atk: 1.05,
            speed: 6.9,
            cpuSpeed: 6.0,
            mtr: 1.15,
            jumpVy: -17.8,
            hpStep: 70,
            atkStep: 7,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'サイリウム二刀斬り',
                cmd: '弱',
                attr: 'high',
                damage: 50,
                range: 174,
                startup: 4, active: 6, recovery: 5,
                lungeSpeed: 5.8, hitstun: 16, pushback: 8
            },
            light2: {
                name: 'キラキラ☆ダブルビート',
                attr: 'high',
                damage: 54,
                range: 186,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '爆レス☆ウインクフィニッシュ',
                attr: 'mid',
                damage: 80,
                range: 200,
                startup: 5, active: 6, recovery: 9,
                knockdown: true
            },
            comboHeavy: {
                name: '星屑☆サイリウムクロス',
                attr: 'mid',
                damage: 122,
                range: 212,
                startup: 6, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: '親衛隊オタ芸ウェーブ',
                cmd: '強（親衛隊召喚!）',
                attr: 'high',
                damage: 112,
                range: 255,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.0, hitstun: 21, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ステージダイブ☆急襲',
                cmd: '→＋強',
                attr: 'mid',
                damage: 126,
                range: 238,
                startup: 6, active: 9, recovery: 12,
                lungeSpeed: 14.8, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: 'リズムステップ足元スイング',
                cmd: '↓＋強',
                attr: 'low',
                damage: 108,
                range: 222,
                startup: 7, active: 8, recovery: 13,
                lungeSpeed: 11.4, hitstun: 24, pushback: 15,
                knockdown: true
            },
            special: {
                name: 'ガチ恋口上・神レスブレイク',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 146,
                range: 242,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 8.0, hitstun: 27, pushback: 22,
                knockdown: true
            },
            super: {
                name: 'アンコール必至・親衛隊ロマンス大突撃',
                cmd: '超必殺ボタン',
                attr: 'super',
                damage: 338,
                range: 490,
                startup: 5, active: 38, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { hype: 0, hypeDecayTick: 0 };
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
            const tailWave = Math.sin(t * 0.14) * 4;

            ctx.save();
            ctx.translate(hx, hy);

            // ピンク＆シアンの大きなアイドルツインテール
            ctx.fillStyle = '#ec4899';
            ctx.strokeStyle = '#831843'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-16, -12);
            ctx.quadraticCurveTo(-36, -6 + tailWave, -34, 24 + tailWave);
            ctx.quadraticCurveTo(-22, 18 + tailWave, -14, 2);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#06b6d4';
            ctx.strokeStyle = '#164e63';
            ctx.beginPath();
            ctx.moveTo(16, -12);
            ctx.quadraticCurveTo(34, -4 - tailWave, 32, 22 - tailWave);
            ctx.quadraticCurveTo(22, 16 - tailWave, 14, 2);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 星型リボン
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(-16, -14, 4.5, 0, Math.PI * 2); ctx.arc(16, -14, 4.5, 0, Math.PI * 2); ctx.fill();

            // 首＆顔
            ctx.fillStyle = '#fde4d2';
            ctx.fillRect(-6, ry - 4, 12, 14);
            const faceG = H.cGrad(ctx, 'melo_face', 'radial', [2, -4, 3, 0, 0, 26], [
                [0, '#fff7f2'], [0.68, '#fde0cc'], [1, '#e8b094']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#9d6b53'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // ふわふわ前髪（ピンク）
            ctx.fillStyle = '#f472b6';
            ctx.strokeStyle = '#9d174d'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-rx, -4);
            ctx.quadraticCurveTo(-rx, -ry - 4, 1, -ry - 3);
            ctx.quadraticCurveTo(rx + 2, -ry - 2, rx + 1, -4);
            ctx.lineTo(12, -10); ctx.lineTo(6, -4); ctx.lineTo(0, -11); ctx.lineTo(-6, -4); ctx.lineTo(-12, -10);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 頬チーク
            ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
            ctx.beginPath();
            ctx.ellipse(-7, 5, 4.5, 2.5, 0, 0, Math.PI * 2);
            ctx.ellipse(10.5, 5, 4.5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // キラキラアイドル瞳（攻撃・勝利時はウインク☆）
            const eyeY = -1;
            [-5.2, 8.2].forEach((ex, idx) => {
                if (isDead) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.9;
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.8, eyeY - 2); ctx.lineTo(ex + 2.8, eyeY + 2);
                    ctx.moveTo(ex + 2.8, eyeY - 2); ctx.lineTo(ex - 2.8, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt || ((isAtk || fs === 'win') && idx === 1)) {
                    ctx.strokeStyle = '#831843'; ctx.lineWidth = 2.0;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 1.8); ctx.lineTo(ex + 2.2, eyeY); ctx.lineTo(ex - 3.2, eyeY + 1.8);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#831843'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.3, 4.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#db2777';
                    ctx.beginPath(); ctx.arc(ex + 0.4, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath(); ctx.arc(ex + 0.8, eyeY + 0.8, 1.0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 1.0, eyeY - 1.4, 1.1, 0, Math.PI * 2); ctx.fill();
                }
            });

            // ヘッドセットマイク
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-17, 2); ctx.quadraticCurveTo(-12, 10, -2, 10); ctx.stroke();
            ctx.fillStyle = '#22d3ee';
            ctx.beginPath(); ctx.arc(-1, 10, 2.4, 0, Math.PI * 2); ctx.fill();

            // 口（笑顔☆）
            const my = 10.5;
            if (isAtk || isHurt || fs === 'win') {
                ctx.fillStyle = '#f43f5e';
                ctx.beginPath(); ctx.ellipse(2.5, my, 4.4, 3.2, 0, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.strokeStyle = '#be185d'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(-2, my - 0.5); ctx.quadraticCurveTo(2.5, my + 2.8, 7, my - 0.5);
                ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const bounce = Math.sin(t * 0.16) * 2.4;
            const { hype, lv } = getCallState(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -64 : -92 + bounce * 0.4;
            let torsoLean = 0.05;
            let lFootX = -16, lFootY = -5, rFootX = 18, rFootY = -5;
            let lHandX = -20, lHandY = -128 + bounce;
            let rHandX = 28, rHandY = -134 - bounce;
            let lAng = -0.55 + Math.sin(t * 0.2) * 0.2;
            let rAng = 0.45 - Math.sin(t * 0.2) * 0.2;

            if (pose === 'walk') {
                const cyc = t * 0.34;
                lFootX = -10 + Math.sin(cyc) * 22;
                rFootX = 10 - Math.sin(cyc) * 22;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                torsoLean = 0.22 * ext;
                rHandX = 32 + ext * 52; rHandY = -132;
                lHandX = 14 + ext * 34; lHandY = -124;
                rAng = 1.45 * ext;
                lAng = 0.9 * ext;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 54, shY = hipY - cosT * 54;

            // 神レスオーラ
            if (lv >= 2 && pose !== 'ko') {
                const aG = ctx.createRadialGradient(0, -90, 8, 0, -90, 72);
                aG.addColorStop(0, lv >= 3 ? 'rgba(244, 114, 182, 0.35)' : 'rgba(34, 211, 238, 0.22)');
                aG.addColorStop(1, 'rgba(244, 114, 182, 0)');
                ctx.fillStyle = aG;
                ctx.beginPath(); ctx.ellipse(0, -90, 62, 80, 0, 0, Math.PI * 2); ctx.fill();
            }

            // 後ろ腕＆シアンサイリウム
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 28, 28, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 11, shY + 5, lElb.jx, lElb.jy, 8.8, 7.2, '#fde0cc', '#9d6b53');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 7.2, 6.0, '#fde0cc', '#9d6b53');
            drawGlowstick(ctx, lHandX, lHandY, lAng, '#22d3ee', '#67e8f9', lv >= 3 ? 42 : 34);

            // 脚（ニーハイソックス＋厚底アイドルブーツ）
            const lKnee = H.solveIK(hipX - 7, hipY, lFootX, lFootY, 44, 43, 1, 'leg');
            const rKnee = H.solveIK(hipX + 7, hipY, rFootX, rFootY, 44, 43, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 7, hipY, lKnee.jx, lKnee.jy, 10.5, 8.2, '#fde0cc', '#9d6b53');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 8.2, 6.4, '#ffffff', '#db2777');
            H.drawRoundedLimb(ctx, hipX + 7, hipY, rKnee.jx, rKnee.jy, 10.5, 8.2, '#fde0cc', '#9d6b53');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 8.2, 6.4, '#ffffff', '#0891b2');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#ec4899';
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 6, 22, 11, 4); ctx.fill(); ctx.stroke();
            });

            // 胴体（星付きピンク×白フリルアイドルドレス）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            // フリルスカート
            ctx.fillStyle = '#ec4899';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-16, -16); ctx.lineTo(16, -16); ctx.lineTo(27, 16); ctx.lineTo(-27, 16);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 白レース裾
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-25, 11, 50, 4.5);
            // トップス
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-16, -58, 32, 44, 8); ctx.fill(); ctx.stroke();
            // 胸の大きな水色リボン＆星
            ctx.fillStyle = '#22d3ee';
            ctx.beginPath(); ctx.arc(0, -44, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★', 0, -40.5);

            state.drawFace(ctx, { x: 2, y: -64, scale: 0.96 });
            ctx.restore();

            // 前腕＆ピンク極太サイリウム
            const rElb = H.solveIK(shX + 11, shY + 5, rHandX, rHandY, 28, 28, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 11, shY + 5, rElb.jx, rElb.jy, 8.8, 7.2, '#fde0cc', '#9d6b53');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 7.2, 6.0, '#fde0cc', '#9d6b53');
            drawGlowstick(ctx, rHandX, rHandY, rAng, '#ec4899', '#f472b6', lv >= 3 ? 44 : 36);

            // 頭上の推しコールゲージ（反転補正付き）
            if (pose !== 'ko' && hype > 0) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 134);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 72;
                ctx.fillStyle = 'rgba(9, 12, 20, 0.88)';
                ctx.fillRect(-bw * 0.5, 0, bw, 8);
                ctx.fillStyle = lv >= 3 ? '#f472b6' : '#22d3ee';
                ctx.fillRect(-bw * 0.5 + 1.5, 1.5, (bw - 3) * (hype / 100), 5);
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
                ctx.strokeRect(-bw * 0.5, 0, bw, 8);
                ctx.fillStyle = lv >= 3 ? '#fbcfe8' : '#a5f3fc';
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(lv >= 3 ? '💖神レスMAX!' : `🎤推しコールLv.${lv}`, 0, -3);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            if (effect.kind === 'fanWaveShot') {
                drawFanSilhouette(ctx, 0, 44, f, '#ec4899');
                ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(16, -8, 34, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
            } else if (effect.kind === 'idolEncoreRush') {
                ctx.save();
                // ステージスポットライト光柱
                const spot = ctx.createLinearGradient(0, -320, 0, 0);
                spot.addColorStop(0, 'rgba(244, 114, 182, 0.55)');
                spot.addColorStop(0.5, 'rgba(34, 211, 238, 0.32)');
                spot.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = spot;
                ctx.beginPath();
                ctx.moveTo(-40, -320); ctx.lineTo(40, -320); ctx.lineTo(130, 0); ctx.lineTo(-130, 0);
                ctx.closePath(); ctx.fill();
                // 親衛隊3連オタ芸突撃！
                drawFanSilhouette(ctx, -45, 0, f, '#22d3ee');
                drawFanSilhouette(ctx, 0, 0, f + 4, '#ec4899');
                drawFanSilhouette(ctx, 45, 0, f + 8, '#fde047');
                ctx.fillStyle = '#fde047';
                ctx.font = '900 16px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('＼ メロちゃ〜ん!! ／', 0, -118);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const { lv } = getCallState(fighter);
            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                meloAudio.playGlowstickSwing();
            } else if (moveKey === 'heavy') {
                meloAudio.playIdolSparkle();
                battleCtx.spawnCallout('📣 親衛隊オタ芸ウェーブ!!', fighter.x, fighter.y - 195, '#f472b6');
                battleCtx.spawnProjectile({
                    kind: 'fanWaveShot',
                    delayFrames: 6,
                    y: fighter.y - 86,
                    speed: 13.0 + lv * 0.8,
                    radius: 38 + lv * 4,
                    hitHeight: 118,
                    damage: Math.round(112 * (1 + lv * 0.05)),
                    hitLevel: 'high'
                });
            } else if (moveKey === 'special') {
                meloAudio.playIdolSparkle();
                battleCtx.spawnCallout('💖 ガチ恋口上・神レスブレイク!!', fighter.x, fighter.y - 195, '#22d3ee');
            } else if (moveKey === 'super') {
                meloAudio.playIdolSparkle();
                battleCtx.flashScreen('#f472b6', 8);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout('🎤✨ アンコール必至!! 親衛隊ロマンス大突撃!!', fighter.x, fighter.y - 215, '#fbcfe8');
                const startX = Math.max(battleCtx.STAGE_LEFT - 50, Math.min(battleCtx.STAGE_RIGHT + 50, fighter.x - dir * 130));
                battleCtx.spawnEffect({
                    kind: 'idolEncoreRush',
                    x: startX,
                    y: battleCtx.GROUND_Y,
                    vx: dir * 16.5,
                    life: 42,
                    facing: dir,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [7, 13, 19, 25, 31];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 31;
                            if (Math.abs(opponent.x - fx.x) <= 145) {
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 20 : 8, isFinal ? 15 : 7);
                                if (isFinal) ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 75, '#f472b6', '#22d3ee', 185, 8, 18);
                                ctx2.resolveHit(opponent, {
                                    name: '親衛隊ロマンス大突撃',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 150 : 47,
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
            const cs = fighter.customState || (fighter.customState = { hype: 0, hypeDecayTick: 0 });
            const prevLv = getCallState(fighter).lv;
            cs.hype = Math.min(100, (cs.hype || 0) + 16);
            cs.hypeDecayTick = 150;
            const nextLv = getCallState(fighter).lv;
            if (nextLv > prevLv) {
                meloAudio.playIdolSparkle();
                battleCtx.spawnCallout(nextLv >= 3 ? '💖✨ 神レス状態MAX!! (火力+15%)' : `🎤 推しコール Lv.${nextLv}!`, fighter.x, fighter.y - 210, '#f472b6');
            }
        },

        onUpdate(fighter) {
            const cs = fighter.customState || (fighter.customState = { hype: 0, hypeDecayTick: 0 });
            if ((cs.hypeDecayTick || 0) > 0) {
                cs.hypeDecayTick--;
            } else if ((cs.hype || 0) > 0) {
                cs.hype = Math.max(0, cs.hype - 0.30);
            }
            const { lv } = getCallState(fighter);
            const baseAtk = fighter.baseAtkMult || 1.05;
            fighter.atkMult = Number((baseAtk * (1 + lv * 0.05)).toFixed(3));
        }
    });
})();
