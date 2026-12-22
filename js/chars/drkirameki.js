'use strict';
/**
 * シナリオ第7弾『AIKI外伝』第4話 対戦相手＆クリア報酬キャラ：
 * 美容整形のカリスマ執刀医「Dr.キラメキ」(drkirameki)
 * - 解放条件：シナリオ第7弾『AIKI外伝』第4話クリアでプレイアブル解放（解放暗号2929でも即時解放可）
 * - 見た目：純白のデザイナーズ白衣に金縁の医療用拡大ルーペ、キザな金髪オールバック、常時キラーンと光る白い歯！
 *   前手に黄金の二重プッシャー＆美容レーザーペン、後ろ手に糸リフトの極細黄金ワイヤー！
 * - 固有スキル①『ダウンタイム腫れスタック（術後ガーゼ×3）』：
 *   攻撃ヒットで相手に『🩹 術後ガーゼ』を付与（1〜3スタック）。
 *   3スタック到達で『ダウンタイム発動!!』が炸裂し、追加ダメージ＋0.75秒の腫れ硬直（連続拘束防止CT3.5秒付）！
 * - 固有スキル②『クレーム拒否・黄金比オーバードーズ（HP40%以下ピンチ覚醒）』：
 *   拡大ルーペが虹色に発光し、背後にナルシストな黄金比後光が展開！
 *   攻撃力+15%・ゲージ自動回復・強攻撃の美容レーザーが2連フラッシュへ進化！
 * - 必殺技群：
 *   ・弱／連携：二重プッシャー高速突き ➔ 黄金比マーキング ➔ 華麗なる抜糸スラッシュ
 *   ・強：美容レーザー・フラッシュ照射（貫通気味の高速光弾！覚醒時は2連射！）
 *   ・↓＋強：糸リフト・足元引き寄せワイヤー（下段ワイヤーで相手を手前へ引き寄せつつダウン！）
 *   ・→＋強：ヒアルロン酸メガ注射・突進（中段の高速踏み込み注射突撃！）
 *   ・崩：眼瞼下垂・強制カウンセリング拘束（ガード粉砕＋強制診断フラッシュ＆ガーゼ+1！）
 *   ・超必殺：『夢のぱっちりデカ目・ダウンタイムMAX手術』（無影灯＋黄金比グリッド＆極太レーザー＋特大ガーゼ爆破！）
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

    const kiramekiAudio = {
        // キラーン！ナルシスト歯の光＆黄金比チャイム
        playSparkleChime(bright) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const notes = bright ? [1318.5, 1760, 2093, 2637] : [1174.66, 1567.98, 2349.3];
            notes.forEach((f, i) => {
                const t0 = now + i * 0.03;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.001, t0);
                g.gain.linearRampToValueAtTime(bright ? 0.12 : 0.09, t0 + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + (bright ? 0.28 : 0.16));
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + (bright ? 0.30 : 0.18));
            });
        },
        // 美容レーザー照射「ピシュゥゥン！」
        playBeautyLaser() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(2200, now);
            o.frequency.exponentialRampToValueAtTime(480, now + 0.16);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.20);
        },
        // 糸リフトワイヤー「ビンッ！」
        playWirePull() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(360, now);
            o.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.15);
        },
        // ダウンタイム腫れ発動「ポヨォォン・ドォン！」
        playDowntimeBurst() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(180, now);
            o.frequency.exponentialRampToValueAtTime(520, now + 0.10);
            o.frequency.exponentialRampToValueAtTime(95, now + 0.28);
            g.gain.setValueAtTime(0.24, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.32);
        }
    };

    function isGoldenAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.goldenAwakened);
    }

    // 4芒星のキラーン閃光描画
    function drawKiramekiStar(ctx, x, y, r, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color || '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.22, -r * 0.22);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.22, r * 0.22);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.22, r * 0.22);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.22, -r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    // 黄金の二重プッシャー＆美容レーザーペン描画
    function drawGoldenPusher(ctx, x, y, angle, length, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        const len = length || 64;
        const g = ctx.createLinearGradient(0, -3, len, 3);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.5, '#facc15');
        g.addColorStop(1, awak ? '#f43f5e' : '#06b6d4');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(-8, -3, len, 6, 2); ctx.fill(); ctx.stroke();
        // 先端Y字二重プッシャーフォーク
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(len - 8, 0); ctx.lineTo(len + 6, -7);
        ctx.moveTo(len - 8, 0); ctx.lineTo(len + 6, 7);
        ctx.stroke();
        drawKiramekiStar(ctx, len + 4, 0, awak ? 10 : 7, '#ffffff');
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'drkirameki',
        name: 'Dr.キラメキ',
        title: '✨ カリスマ美容執刀医',
        type: 'weapon',
        rawTypeLabel: '長リーチ・ダウンタイム腫れ＆黄金比レーザー',
        color: '#facc15',
        subColor: '#38bdf8',
        cardColorClass: 'text-amber-200',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオ第7弾『AIKI外伝』第4話クリアで解放',
        rumorHint: 'モテたい一心で眼瞼下垂の手術を受けたAIKIの前に立ちはだかるナルシスト美容外科医。シナリオ第7弾『AIKI外伝』第4話で解放されるらしい…',
        desc: '術後ガーゼ3連ダウンタイム・美容レーザー・糸リフト引き寄せ',
        summary: '黄金の二重プッシャーと美容レーザーを操るナルシスト美容外科医！攻撃ヒットで相手に『🩹 術後ガーゼ』を付与し、3回溜まると『ダウンタイム発動』で追加ダメージ＆腫れ硬直！HP40%以下で『黄金比オーバードーズ』覚醒し2連レーザー解禁！',

        headRx: 18,
        headRy: 21,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1100,
            atk: 1.09,
            speed: 6.3,
            cpuSpeed: 5.8,
            mtr: 1.12,
            jumpVy: -17.2,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: '二重プッシャー高速突き',
                cmd: '弱（黄金プッシャーの鋭い連突き）',
                attr: 'high',
                damage: 53,
                range: 192,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.4, hitstun: 16, pushback: 9
            },
            light2: {
                name: '黄金比マーキング',
                attr: 'high',
                damage: 58,
                range: 206,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '華麗なる抜糸スラッシュ',
                attr: 'mid',
                damage: 88,
                range: 226,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'ダイヤモンド・リフト斬',
                attr: 'mid',
                damage: 132,
                range: 242,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '美容レーザー・フラッシュ照射',
                cmd: '強（高速美容レーザー! 覚醒時は2連射）',
                attr: 'high',
                damage: 116,
                range: 270,
                startup: 7, active: 8, recovery: 11,
                lungeSpeed: 1.0, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '糸リフト・足元引き寄せワイヤー',
                cmd: '↓＋強（下段・相手を手前へ引き寄せダウン!）',
                attr: 'low',
                damage: 108,
                range: 264,
                startup: 8, active: 8, recovery: 14,
                lungeSpeed: 2.0, hitstun: 24, pushback: 4,
                knockdown: true
            },
            fwdHeavy: {
                name: 'ヒアルロン酸メガ注射・突進',
                cmd: '→＋強（中段・高速踏み込み注射突撃!）',
                attr: 'mid',
                damage: 134,
                range: 256,
                startup: 8, active: 9, recovery: 13,
                lungeSpeed: 15.6, hitstun: 25, pushback: 20,
                knockdown: true
            },
            special: {
                name: '眼瞼下垂・強制カウンセリング',
                cmd: '崩しボタン（ガード粉砕＆強制ガーゼ付与!）',
                attr: 'break',
                damage: 150,
                range: 255,
                startup: 11, active: 11, recovery: 13,
                lungeSpeed: 5.0, hitstun: 28, pushback: 20,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '夢のぱっちりデカ目・ダウンタイムMAX手術',
                cmd: '超必殺（無影灯＆黄金比レーザー＋特大ガーゼ爆破!!）',
                attr: 'super',
                damage: 348,
                range: 480,
                startup: 6, active: 36, recovery: 16,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                goldenAwakened: false,
                downtimeCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const awak = isGoldenAwakened(fighter);
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // ポートレート背景：ラグジュアリー美容クリニックの黄金＆ピンク後光
            if (headInfo.isPortrait) {
                const bg = ctx.createRadialGradient(0, -2, 3, 0, 0, 32);
                bg.addColorStop(0, awak ? 'rgba(254, 240, 138, 0.90)' : 'rgba(250, 204, 21, 0.55)');
                bg.addColorStop(0.65, awak ? 'rgba(236, 72, 153, 0.55)' : 'rgba(14, 165, 233, 0.35)');
                bg.addColorStop(1, '#1e1b4b');
                ctx.fillStyle = bg;
                ctx.fillRect(-30, -30, 60, 60);
            }

            // キザな金髪オールバック＆跳ね毛
            const hairG = H.cGrad(ctx, 'kirameki_hair', 'linear', [-18, -32, 18, 6], [
                [0, '#fef9c3'],
                [0.5, '#facc15'],
                [1, '#b45309']
            ]);
            ctx.fillStyle = hairG;
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-rx - 2, -2);
            ctx.quadraticCurveTo(-rx - 6, -ry - 12, 2, -ry - 10);
            ctx.quadraticCurveTo(rx + 8, -ry - 6, rx + 2, -2);
            ctx.lineTo(rx - 2, 10);
            ctx.lineTo(-rx, 10);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 首＆シルクスカーフ
            ctx.fillStyle = '#f1c6a5';
            ctx.fillRect(-6, ry - 4, 12, 13);
            ctx.fillStyle = '#ec4899';
            ctx.beginPath(); ctx.roundRect(-10, ry + 3, 20, 8, 3); ctx.fill();

            // エステ級に輝く美肌フェイス輪郭
            const fg = H.cGrad(ctx, 'kirameki_face', 'linear', [-16, -20, 16, 20], [
                [0, '#fff7ed'],
                [0.65, '#fed7aa'],
                [1, '#e5a980']
            ]);
            ctx.fillStyle = fg;
            ctx.strokeStyle = '#8b573c';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(1, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // キザな前髪の流し房
            ctx.fillStyle = hairG;
            ctx.beginPath();
            ctx.moveTo(-rx + 1, -8);
            ctx.quadraticCurveTo(-6, -ry - 5, rx + 1, -10);
            ctx.quadraticCurveTo(6, -15, -4, -12);
            ctx.quadraticCurveTo(-12, -10, -rx + 1, -8);
            ctx.closePath();
            ctx.fill();

            // 金縁の医療用拡大ルーペ眼鏡（覚醒時は虹色発光！）
            const eyeY = -3;
            const lensCol = isDead ? '#18181b' : (awak ? `hsl(${(t * 9) % 360}, 95%, 72%)` : '#bae6fd');
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.9;
            [-5.5, 8.5].forEach(ex => {
                ctx.fillStyle = lensCol;
                ctx.beginPath(); ctx.ellipse(ex, eyeY, 5.4, 4.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // 拡大鏡筒（ルーペレンズ）
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.arc(ex + 1.2, eyeY + 0.5, 2.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = awak ? '#ffffff' : '#38bdf8';
                ctx.beginPath(); ctx.arc(ex + 1.4, eyeY + 0.5, 1.4, 0, Math.PI * 2); ctx.fill();
            });
            ctx.beginPath(); ctx.moveTo(-0.2, eyeY); ctx.lineTo(3.2, eyeY); ctx.stroke();

            // スッとした整形級ノーズ
            ctx.strokeStyle = '#9a6342'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(4.2, 6); ctx.lineTo(1.5, 6.8); ctx.stroke();

            // 常時キラーンと輝く白い歯のナルシスト笑顔！
            const my = 11.5;
            if (isDead || isHurt) {
                ctx.fillStyle = '#7f1d1d';
                ctx.beginPath(); ctx.ellipse(2, my, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#78350f';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(-5, my - 1.5);
                ctx.quadraticCurveTo(2.5, my + 5.5, 10, my - 2);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                // 歯の上で周期的に光るキラーン星！
                const starPulse = 4 + Math.abs(Math.sin(t * 0.18)) * 5.5;
                drawKiramekiStar(ctx, 8.5, my - 0.5, starPulse, '#ffffff');
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isGoldenAwakened(fighter);
            const breath = Math.sin(t * 0.11) * 2.0;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -66 : -92 + breath * 0.4;
            let torsoLean = 0.04;
            let lFootX = -18, lFootY = -5;
            let rFootX = 20,  rFootY = -5;
            let lHandX = -20, lHandY = -126 + breath;
            let rHandX = 32,  rHandY = -134 + breath;
            let pusherAng = -0.35;

            if (pose === 'walk') {
                const cyc = t * 0.27;
                lFootX = -14 + Math.sin(cyc) * 20;
                rFootX = 16 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
            } else if (pose === 'crouch') {
                torsoLean = 0.16;
                rHandX = 26; rHandY = -98;
            } else if (pose === 'hit' || pose === 'dizzy') {
                torsoLean = -0.22; hipX = -6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                torsoLean = 0.24 * ext;
                if (atkVar === 'lowHeavy') {
                    hipY = -66;
                    lHandX = 24 + ext * 50; lHandY = -74;
                } else {
                    rHandX = 34 + ext * 52; rHandY = -132;
                    pusherAng = ext > 0.5 ? 0.05 : -0.85;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58;
            const shY = hipY - cosT * 58;

            // 覚醒時：背後に眩しすぎるナルシスト黄金比オーラ＆キラキラ星！
            if (awak && pose !== 'ko') {
                const ag = ctx.createRadialGradient(0, -108, 12, 0, -108, 108);
                ag.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
                ag.addColorStop(0.5, 'rgba(236, 72, 153, 0.25)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(0, -108, 108, 0, Math.PI * 2); ctx.fill();
                for (let k = 0; k < 5; k++) {
                    const a = t * 0.05 + (k / 5) * Math.PI * 2;
                    drawKiramekiStar(ctx, Math.cos(a) * 62, -108 + Math.sin(a) * 68, 8 + (k % 2) * 3, '#fef08a');
                }
            }

            // 後ろ腕（逆関節防止 'backArm'）＋黄金の糸リフトワイヤー
            const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 31, 31, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 10.5, 8.5, awak ? '#fde047' : '#e2e8f0', '#64748b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 8.5, 6.8, '#ffffff', '#64748b');
            if (pose === 'attack' && atkVar === 'lowHeavy' && af >= 5 && af <= 16) {
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(lHandX, lHandY);
                ctx.quadraticCurveTo(lHandX + 95, lHandY + 26, lHandX + 195, -18);
                ctx.stroke();
            }

            // 脚（純白スリムパンツ＋金バックル革靴：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 11.5, 9.0, '#e2e8f0', '#475569');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.0, 7.0, '#f1f5f9', '#475569');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 11.5, 9.0, '#f8fafc', '#475569');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.0, 7.0, '#ffffff', '#475569');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // 胴体（純白デザイナーズ白衣×金縁ラペル＋ピンクインナー）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 白衣のロング裾
            ctx.fillStyle = awak ? '#fffbeb' : '#ffffff';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-21, -64); ctx.quadraticCurveTo(0, -70, 21, -64);
            ctx.lineTo(26, 28); ctx.lineTo(6, 24); ctx.lineTo(0, -4); ctx.lineTo(-6, 24); ctx.lineTo(-26, 28);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // ローズピンクのシルクシャツVゾーン＆金の聴診器アクセサリー
            ctx.fillStyle = '#ec4899';
            ctx.beginPath(); ctx.moveTo(-9, -64); ctx.lineTo(9, -64); ctx.lineTo(2, -16); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, -52, 11, 0.2, Math.PI - 0.2); ctx.stroke();

            state.drawFace(ctx, { x: 2, y: -70, scale: 0.98 });
            ctx.restore();

            // 前腕（白医療グローブ＋黄金の二重プッシャー／メガ注射器）
            const rElb = H.solveIK(shX + 13, shY + 5, rHandX, rHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 13, shY + 5, rElb.jx, rElb.jy, 11, 8.8, '#ffffff', '#64748b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 8.8, 7.0, '#f8fafc', '#64748b');

            if (pose !== 'ko') {
                if (pose === 'attack' && atkVar === 'fwdHeavy') {
                    // ヒアルロン酸メガ注射器！
                    ctx.save();
                    ctx.translate(rHandX, rHandY);
                    ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
                    ctx.strokeStyle = '#ec4899';
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.roundRect(-12, -10, 52, 20, 4); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#f472b6';
                    ctx.fillRect(0, -8, 34, 16);
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(74, 0); ctx.stroke();
                    ctx.restore();
                } else {
                    drawGoldenPusher(ctx, rHandX, rHandY, pusherAng, awak ? 78 : 64, awak);
                }
            }
            ctx.fillStyle = '#e0f2fe';
            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 6.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 頭上覚醒バッジ（反転補正付き）
            if (awak && pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 140);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(76, 5, 25, 0.92)';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-72, -8, 144, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.8px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('✨🌈 黄金比オーバードーズ!!', 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'beautyLaserProj') {
                const lg = ctx.createLinearGradient(-34, 0, 26, 0);
                lg.addColorStop(0, 'rgba(236, 72, 153, 0)');
                lg.addColorStop(0.5, awak ? '#fde047' : '#38bdf8');
                lg.addColorStop(1, '#ffffff');
                ctx.fillStyle = lg;
                ctx.beginPath(); ctx.ellipse(-4, 0, 32, 7.5, 0, 0, Math.PI * 2); ctx.fill();
                drawKiramekiStar(ctx, 18, 0, 12, '#ffffff');
            } else if (effect.kind === 'downtimeGauzeBurst') {
                // ダウンタイム発動時の特大術後ガーゼ爆破！(worldSpace)
                const fade = Math.max(0, 1 - f / 26);
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#f43f5e';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(effect.x - 42, effect.y - 125, 84, 52, 8); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(effect.x - 5, effect.y - 114, 10, 30);
                ctx.fillRect(effect.x - 15, effect.y - 104, 30, 10);
                ctx.restore();
            } else if (effect.kind === 'kiramekiSuper') {
                // 超必殺『夢のぱっちりデカ目・ダウンタイムMAX手術』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x;
                const gY = effect.y;
                const fade = f > 42 ? Math.max(0, 1 - (f - 42) / 10) : 1;

                ctx.save();
                ctx.globalAlpha = fade;

                // 眩い無影灯スポットライト＆黄金比グリッド背景
                ctx.fillStyle = 'rgba(255, 251, 235, 0.36)';
                ctx.fillRect(0, 0, W, Ht);
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
                ctx.lineWidth = 2;
                ctx.strokeRect(tx - 110, gY - 220, 220, 210);
                ctx.beginPath();
                ctx.moveTo(tx, gY - 220); ctx.lineTo(tx, gY - 10);
                ctx.moveTo(tx - 110, gY - 115); ctx.lineTo(tx + 110, gY - 115);
                ctx.stroke();

                // 頭上から無影灯極太レーザー照射！
                if (f >= 8 && f <= 36) {
                    const beamW = 92 + Math.sin(f * 0.6) * 14;
                    const bg = ctx.createLinearGradient(tx - beamW * 0.5, 0, tx + beamW * 0.5, 0);
                    bg.addColorStop(0, 'rgba(236, 72, 153, 0)');
                    bg.addColorStop(0.25, 'rgba(250, 204, 21, 0.78)');
                    bg.addColorStop(0.5, '#ffffff');
                    bg.addColorStop(0.75, 'rgba(56, 189, 248, 0.78)');
                    bg.addColorStop(1, 'rgba(236, 72, 153, 0)');
                    ctx.fillStyle = bg;
                    ctx.fillRect(tx - beamW * 0.5, 0, beamW, gY);
                }

                // フィニッシュ：特大術後ガーゼ＆キラーン星嵐！
                if (f >= 28) {
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#facc15';
                    ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.roundRect(tx - 78, gY - 145, 156, 86, 12); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ec4899';
                    ctx.font = '900 22px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('術後パンパン!!', tx, gY - 94);
                }

                for (let s = 0; s < 6; s++) {
                    drawKiramekiStar(ctx, tx - 140 + ((s * 63 + f * 7) % 280), gY - 40 - ((s * 41 + f * 5) % 180), 14, '#fef08a');
                }

                ctx.fillStyle = '#78350f';
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 4;
                ctx.font = '900 26px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const cap = '✨🩺 夢のぱっちりデカ目・ダウンタイムMAX手術!!';
                ctx.strokeText(cap, W * 0.5, 92);
                ctx.fillText(cap, W * 0.5, 92);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isGoldenAwakened(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                kiramekiAudio.playSparkleChime(moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainFwd');
                if (moveKey === 'chainLow') kiramekiAudio.playWirePull();
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                kiramekiAudio.playBeautyLaser();
                if (moveKey === 'comboFinish') kiramekiAudio.playSparkleChime(true);
            } else if (moveKey === 'heavy') {
                kiramekiAudio.playBeautyLaser();
                battleCtx.spawnCallout(awak ? '✨ 2連・美容レーザー照射!!' : '✨ 美容レーザー・フラッシュ照射!!', fighter.x, fighter.y - 210, '#fde047');
                const rays = awak
                    ? [{ delay: 6, yOff: -124, dmg: 76 }, { delay: 13, yOff: -102, dmg: 74 }]
                    : [{ delay: 6, yOff: -116, dmg: 116 }];
                rays.forEach(r => {
                    battleCtx.spawnProjectile({
                        kind: 'beautyLaserProj',
                        name: '美容レーザー・フラッシュ照射',
                        delayFrames: r.delay,
                        y: fighter.y + r.yOff,
                        speed: awak ? 17.5 : 15.2,
                        radius: 30,
                        hitHeight: 100,
                        damage: r.dmg,
                        hitLevel: 'high',
                        data: { awak }
                    });
                });
            } else if (moveKey === 'lowHeavy') {
                kiramekiAudio.playWirePull();
                battleCtx.spawnCallout('🧵 糸リフト・足元引き寄せワイヤー!!', fighter.x, fighter.y - 195, '#fde047');
            } else if (moveKey === 'fwdHeavy') {
                kiramekiAudio.playSparkleChime(true);
                battleCtx.spawnCallout('💉 ヒアルロン酸メガ注射・突進!!', fighter.x, fighter.y - 205, '#f472b6');
            } else if (moveKey === 'special') {
                kiramekiAudio.playSparkleChime(true);
                battleCtx.spawnCallout('🩺 眼瞼下垂・強制カウンセリング!!', fighter.x, fighter.y - 210, '#fef08a');
            } else if (moveKey === 'super') {
                kiramekiAudio.playSparkleChime(true);
                kiramekiAudio.playBeautyLaser();
                battleCtx.flashScreen('#fef08a', 10);
                battleCtx.shakeScreen(13, 10);
                battleCtx.spawnCallout('✨🩺 夢のぱっちりデカ目・ダウンタイムMAX手術!!', fighter.x, fighter.y - 235, '#fef08a');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * Math.min(420, Math.max(105, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 195);

                battleCtx.spawnEffect({
                    kind: 'kiramekiSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 52,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [9, 16, 23, 32];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -30 && Math.abs(opponent.x - fx.x) <= 210;
                            if (inFront) {
                                const isFinal = (fx.frame === 32);
                                fighter.hasHit = true;
                                if (isFinal) {
                                    kiramekiAudio.playDowntimeBurst();
                                    ctx2.flashScreen('#ffffff', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 95, '#facc15', '#ec4899', 210, 8, 20);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, isFinal ? '#fef08a' : '#38bdf8', isFinal ? 28 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? 'ダウンタイムMAX特大ガーゼ爆破' : '黄金比レーザー執刀',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 174 : 156) : (awak ? 65 : 58),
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
            if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
            const cs = fighter.customState || (fighter.customState = { goldenAwakened: false, downtimeCd: 0 });
            const mk = battleCtx && battleCtx.moveKey;

            // 糸リフト足元ワイヤーが当たったら相手を手前へ引き寄せ！
            if (mk === 'lowHeavy') {
                const pullTarget = fighter.x + (fighter.facing || 1) * 86;
                opponent.x = Math.max(battleCtx.STAGE_LEFT + 12, Math.min(battleCtx.STAGE_RIGHT - 12, opponent.x + (pullTarget - opponent.x) * 0.55));
            }

            // 『🩹 術後ガーゼ』スタック蓄積（3回でダウンタイム発動！）
            if (battleCtx && battleCtx.isSuper) return;
            opponent.customState = opponent.customState || {};
            const addStack = (mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) ? 2 : 1;
            opponent.customState.gauzeStacks = (opponent.customState.gauzeStacks || 0) + addStack;

            if (opponent.customState.gauzeStacks >= 3) {
                opponent.customState.gauzeStacks = 0;
                const bonusDmg = Math.round((isGoldenAwakened(fighter) ? 58 : 44) * (fighter.atkMult || 1.09));
                opponent.hp = Math.max(1, opponent.hp - bonusDmg);
                kiramekiAudio.playDowntimeBurst();
                battleCtx.spawnEffect({
                    kind: 'downtimeGauzeBurst',
                    x: opponent.x,
                    y: battleCtx.GROUND_Y,
                    life: 26,
                    worldSpace: true
                });
                if ((cs.downtimeCd || 0) <= 0) {
                    cs.downtimeCd = 210; // 3.5秒連続拘束防止
                    battleCtx.restrainOpponent(opponent, 44, `🩹💥 ダウンタイム発動!! (-${bonusDmg} HP・目がパンパン!)`);
                } else {
                    battleCtx.spawnCallout(`🩹💥 ダウンタイム腫れ炸裂!! (-${bonusDmg} HP)`, opponent.x, opponent.y - 190, '#fef08a');
                }
            } else {
                battleCtx.spawnCallout(`🩹 術後ガーゼ (${opponent.customState.gauzeStacks}/3)`, opponent.x, opponent.y - 175, '#f8fafc');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { goldenAwakened: false, downtimeCd: 0 });
            if ((cs.downtimeCd || 0) > 0) cs.downtimeCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『クレーム拒否・黄金比オーバードーズ』覚醒！
            if (!cs.goldenAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.goldenAwakened = true;
                kiramekiAudio.playSparkleChime(true);
                battleCtx.flashScreen('#fef08a', 10);
                battleCtx.shakeScreen(14, 10);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 115, '#facc15', '#ec4899', 195, 7, 16);
                battleCtx.spawnCallout('✨🌈 クレーム拒否・黄金比オーバードーズ覚醒!! (攻撃+15%・2連レーザー!)', fighter.x, fighter.y - 235, '#fef08a');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.goldenAwakened) {
                cs.goldenAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.09;
            fighter.atkMult = Number((baseAtk * (cs.goldenAwakened ? 1.15 : 1.0)).toFixed(3));
            if (cs.goldenAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.09);
            }
        }
    });
})();
