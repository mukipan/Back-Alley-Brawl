'use strict';
/**
 * 新プレイアブルキャラクター：歴戦の鬼軍曹「サージェント・クロガネ」(kurogane)
 * - 無骨な鬼軍曹＋暗視ゴーグル装備の特殊部隊連携＋設置爆弾（クレイモア）＋戦車砲（超必殺）
 * - HP50%以下で鉄ヘルメット＆黒サングラスが吹き飛び「赤バンダナ本気モード」へ移行
 *   （軍曹の火力1.12倍・特殊部隊の暗視ゴーグルが緑→赤へ変化・爆発＆援護演出強化）
 * - 練習モードのHP切替（100% / 30% / 10%）にもリアルタイム連動、顔は drawFace 1か所のみ（二重描画ゼロ）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    function isSerious(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.5005;
    }

    function getTacPalette(serious) {
        return serious
            ? {
                visor: '#f43f5e',
                visorGlow: 'rgba(244, 63, 94, 0.55)',
                laser: '#ef4444',
                laserGlow: 'rgba(239, 68, 68, 0.42)',
                fireMain: '#f97316',
                fireBright: '#fef08a',
                fireDark: '#991b1b',
                accent: '#ef4444'
            }
            : {
                visor: '#4ade80',
                visorGlow: 'rgba(74, 222, 128, 0.50)',
                laser: '#ef4444',
                laserGlow: 'rgba(239, 68, 68, 0.32)',
                fireMain: '#fb923c',
                fireBright: '#fef9c3',
                fireDark: '#b45309',
                accent: '#4ade80'
            };
    }

    // 共通：黒装備・ガスマスク・3眼暗視ゴーグルの特殊部隊員を描画（足元 y = 0 基準、+X 前向き）
    function drawSpecOpsUnit(ctx, opts) {
        const o = opts || {};
        const pal = getTacPalette(!!o.serious);
        const mode = o.mode || 'rifle'; // 'rifle' | 'breach' | 'rappel' | 'spotter'
        const scale = o.scale || 0.94;
        const muzzle = !!o.muzzle;
        const f = o.frame || 0;

        ctx.save();
        ctx.scale(scale, scale);

        const crouchY = (mode === 'spotter') ? 26 : (mode === 'rappel' ? -14 : 0);

        // ラペリング降下ロープ（上空から伸びる戦術ロープ）
        if (mode === 'rappel') {
            ctx.strokeStyle = '#d4d4d8';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-4, -260);
            ctx.lineTo(-4, -96 + crouchY);
            ctx.stroke();
        }

        // 脚（黒タクティカルパンツ＆ブーツ）
        ctx.strokeStyle = '#09090b';
        ctx.fillStyle = '#18181b';
        if (mode === 'spotter') {
            H.drawRoundedLimb(ctx, -6, -54 + crouchY, -22, -16, 10, 8, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, 8, -54 + crouchY, 18, -6, 10, 8, '#27272a', '#09090b');
        } else if (mode === 'rappel') {
            H.drawRoundedLimb(ctx, -6, -78 + crouchY, -18, -32 + crouchY, 10, 8, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, 6, -78 + crouchY, 20, -24 + crouchY, 10, 8, '#27272a', '#09090b');
        } else {
            const stride = mode === 'breach' ? Math.sin(f * 0.55) * 14 : 0;
            H.drawRoundedLimb(ctx, -8, -74, -18 + stride, -5, 10.5, 8, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, 8, -74, 20 - stride, -5, 10.5, 8, '#27272a', '#09090b');
        }

        // 胴体（黒アーマーベスト＆プレートキャリア）
        const torsoY = -126 + crouchY;
        ctx.fillStyle = '#27272a';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-16, torsoY, 32, 54, 5);
        ctx.fill();
        ctx.stroke();

        // 胸ポーチ＆無線アンテナ
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(-10, torsoY + 12, 22, 16);
        ctx.strokeStyle = '#71717a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-12, torsoY + 4);
        ctx.lineTo(-16, torsoY - 22);
        ctx.stroke();

        // 頭部（黒ヘルメット＋ガスマスク＋3眼暗視ゴーグル）
        const headY = torsoY - 16;
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, headY, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // ヘルメット天蓋
        ctx.fillStyle = '#3f3f46';
        ctx.beginPath();
        ctx.arc(0, headY - 3, 16, Math.PI * 0.95, Math.PI * 2.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // ガスマスク濾過缶
        ctx.fillStyle = '#52525b';
        ctx.beginPath();
        ctx.roundRect(6, headY + 3, 11, 9, 2.5);
        ctx.fill();
        ctx.stroke();

        // 3眼暗視ゴーグル（NVG：通常緑 / 軍曹本気モードで深紅発光）
        ctx.fillStyle = pal.visorGlow;
        ctx.beginPath();
        ctx.ellipse(10, headY - 2, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        const nvgDots = [
            { x: 6, y: headY - 1.5, r: 2.3 },
            { x: 11.5, y: headY - 4.8, r: 2.1 },
            { x: 13.5, y: headY - 0.8, r: 2.3 }
        ];
        for (let i = 0; i < nvgDots.length; i++) {
            ctx.fillStyle = pal.visor;
            ctx.beginPath();
            ctx.arc(nvgDots[i].x, nvgDots[i].y, nvgDots[i].r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 腕＆武装
        const shY = torsoY + 14;
        if (mode === 'rifle') {
            H.drawRoundedLimb(ctx, 4, shY, 26, shY + 6, 8, 6.5, '#18181b', '#09090b');
            // タクティカルカービン
            ctx.fillStyle = '#09090b';
            ctx.fillRect(4, shY - 1, 46, 8);
            ctx.fillStyle = '#52525b';
            ctx.fillRect(14, shY - 3, 20, 4);
            ctx.fillRect(22, shY + 7, 6, 11);
            if (muzzle) {
                ctx.fillStyle = pal.fireBright;
                ctx.beginPath();
                ctx.moveTo(50, shY + 3);
                ctx.lineTo(74, shY - 7);
                ctx.lineTo(66, shY + 3);
                ctx.lineTo(76, shY + 12);
                ctx.closePath();
                ctx.fill();
            }
        } else if (mode === 'breach') {
            // 大型軍用防弾シールド＋ショットガン
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#71717a';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.roundRect(14, torsoY - 16, 18, 96, 4);
            ctx.fill();
            ctx.stroke();

            // 覗き窓（装甲ガラス）
            ctx.fillStyle = pal.visorGlow;
            ctx.fillRect(18, torsoY - 4, 10, 14);
            ctx.strokeStyle = pal.visor;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(18, torsoY - 4, 10, 14);

            // 盾の隙間から突き出すショットガン銃身
            ctx.fillStyle = '#09090b';
            ctx.fillRect(22, shY + 10, 32, 7);
            if (muzzle) {
                ctx.fillStyle = pal.fireMain;
                ctx.beginPath();
                ctx.moveTo(54, shY + 13);
                ctx.lineTo(94, shY - 10);
                ctx.lineTo(84, shY + 13);
                ctx.lineTo(96, shY + 34);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(58, shY + 13, 8, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (mode === 'rappel') {
            H.drawRoundedLimb(ctx, 6, shY, 26, shY + 14, 8, 6.5, '#18181b', '#09090b');
            if (f < 10) {
                ctx.fillStyle = '#365314';
                ctx.strokeStyle = '#bef264';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.ellipse(28, shY + 16, 6, 8, 0.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        } else if (mode === 'spotter') {
            // レーザー照準器＆赤い誘導レーザー照射
            H.drawRoundedLimb(ctx, 6, shY, 26, shY - 2, 8, 6.5, '#18181b', '#09090b');
            ctx.fillStyle = '#3f3f46';
            ctx.fillRect(22, shY - 8, 15, 9);
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(37, shY - 3.5, 2.8, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    // 共通：リアルな多層爆炎エフェクト
    function drawExplosion(ctx, radius, prog, serious) {
        const pal = getTacPalette(serious);
        const alpha = Math.max(0, 1 - prog);
        const r = radius * (0.45 + prog * 0.85);

        ctx.save();
        ctx.globalAlpha = alpha;

        // 外周の黒煙リング
        ctx.fillStyle = 'rgba(24, 24, 27, 0.72)';
        for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2 + prog * 0.6;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * r * 0.65, Math.sin(ang) * r * 0.55 - prog * 18, r * 0.42, 0, Math.PI * 2);
            ctx.fill();
        }

        // 火球本体
        const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.32, pal.fireBright);
        grad.addColorStop(0.68, pal.fireMain);
        grad.addColorStop(1, 'rgba(153, 27, 27, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // 衝撃波リング
        ctx.strokeStyle = pal.fireBright;
        ctx.lineWidth = Math.max(1, 5 * (1 - prog));
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'kurogane',
        name: 'クロガネ',
        title: '🎖️ 歴戦の鬼軍曹',
        type: 'weapon',
        rawTypeLabel: 'ミリタリー・特殊部隊指揮官',
        color: '#65a30d',
        subColor: '#f97316',
        cardColorClass: 'text-lime-400',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（電撃制圧条件）で解放',
        rumorHint: '中盤以降の激戦でガードを粉砕し続けるか、圧倒的な電撃短期決着を制した者の前に歴戦の鬼軍曹が部隊ごと降下するらしい…',
        desc: '特殊部隊連携・地雷・戦車砲',
        summary: '銃器・クレイモア地雷・特殊部隊召喚で戦場を制圧する鬼指揮官。HP50%以下で鉄ヘルメットとサングラスが砕け散り『赤バンダナ本気モード』へ覚醒（攻撃力1.12倍＆特殊部隊の暗視ゴーグルが紅化）！',

        headRx: 20,
        headRy: 23,
        portraitScale: 0.64,
        portraitOffsetX: -0.5,

        stats: {
            hp: 1180,
            atk: 1.12,
            speed: 6.1,
            mtr: 1.06,
            jumpVy: -16.8,
            hpStep: 85,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: '銃床＆ナイフ連撃',
                cmd: '弱',
                attr: 'high',
                damage: 56,
                range: 174,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.5, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'コンバットナイフ斬り',
                attr: 'high',
                damage: 58,
                range: 186,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'タクティカル逆袈裟',
                attr: 'mid',
                damage: 80,
                range: 202,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '軍曹フルスイング銃床',
                attr: 'mid',
                damage: 126,
                range: 218,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '制圧クロスファイア',
                cmd: '強',
                attr: 'high',
                damage: 118,
                range: 250,
                startup: 7, active: 10, recovery: 12,
                lungeSpeed: 1.2, hitstun: 20, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ブリーチング突入',
                cmd: '→＋強',
                attr: 'mid',
                damage: 132,
                range: 280,
                startup: 8, active: 10, recovery: 14,
                lungeSpeed: 3.0, hitstun: 24, pushback: 22,
                knockdown: true,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: 'クレイモア地雷設置',
                cmd: '↓＋強',
                attr: 'low',
                damage: 124,
                range: 220,
                startup: 8, active: 8, recovery: 14,
                lungeSpeed: 1.0, hitstun: 24, pushback: 14,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '空挺ラペリング強襲',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 148,
                range: 285,
                startup: 11, active: 12, recovery: 13,
                lungeSpeed: 2.0, hitstun: 26, pushback: 20,
                knockdown: true,
                suppressMeleeHit: true
            },
            super: {
                name: '戦車砲・零距離砲撃',
                cmd: '超必殺ボタン（ゲージMAX）',
                attr: 'super',
                damage: 340,
                range: 480,
                startup: 6, active: 40, recovery: 16,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        /**
         * 単一顔描画（本体頭部・HP横ポートレート・タイトル・超必殺カットイン共通）
         * - HP > 50%：M1鉄ヘルメット＋黒サングラス＋葉巻
         * - HP <= 50%：ヘルメット＆サングラス破損→赤バンダナ＋額の古傷＋鋭い眼光＋燃え上がる葉巻
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 20;
            const ry = headInfo.headRy || 23;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const serious = isSerious(fighter);
            const pal = getTacPalette(serious);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();

            // ポートレート背景に戦術照準リングをうっすら描画（本気モードで緑→赤へ変化）
            if (headInfo.isPortrait) {
                ctx.strokeStyle = pal.visorGlow;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(hx + 1, hy - 1, 25, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(hx - 28, hy - 1); ctx.lineTo(hx - 20, hy - 1);
                ctx.moveTo(hx + 22, hy - 1); ctx.lineTo(hx + 30, hy - 1);
                ctx.stroke();
            }

            // 1. 太い首＆ドッグタグ
            ctx.fillStyle = '#c58c63';
            ctx.strokeStyle = '#5c341d';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(hx - 9.5, hy + ry - 5, 19, 16, 3);
            ctx.fill();
            ctx.stroke();

            // 迷彩襟
            ctx.fillStyle = '#365314';
            ctx.strokeStyle = '#1a2e05';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(hx - 14, hy + ry + 3);
            ctx.lineTo(hx + 14, hy + ry + 3);
            ctx.lineTo(hx + 11, hy + ry + 13);
            ctx.lineTo(hx - 11, hy + ry + 13);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 2. 角張った無骨な顔輪郭（日焼け肌）
            const skinGrad = H.cGrad(ctx, 'kurogane_skin', 'linear', [-20, -48, 22, 4], [
                [0, '#eab084'],
                [0.6, '#d6976a'],
                [1, '#a96d44']
            ]);
            ctx.fillStyle = skinGrad;
            ctx.strokeStyle = '#5c341d';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(hx - rx + 1, hy - 12);
            ctx.quadraticCurveTo(hx - rx + 1, hy - ry, hx + 1, hy - ry);
            ctx.quadraticCurveTo(hx + rx, hy - ry, hx + rx, hy - 10);
            ctx.lineTo(hx + rx, hy + 8);
            ctx.lineTo(hx + 11, hy + ry);      // 厳ついエラ・角顎
            ctx.lineTo(hx - 5, hy + ry);
            ctx.lineTo(hx - rx + 2, hy + 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 無精髭の青黒い陰影（口周り〜顎）
            ctx.fillStyle = 'rgba(39, 39, 42, 0.24)';
            ctx.beginPath();
            ctx.moveTo(hx - 12, hy + 7);
            ctx.lineTo(hx + 16, hy + 7);
            ctx.lineTo(hx + 11, hy + ry - 1);
            ctx.lineTo(hx - 5, hy + ry - 1);
            ctx.closePath();
            ctx.fill();

            // 頬の古傷
            ctx.strokeStyle = '#991b1b';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(hx - 11, hy + 2);
            ctx.lineTo(hx - 5, hy + 8);
            ctx.stroke();

            // 3. 頭部装備＆目元（通常：鉄ヘルメット＋黒サングラス / 本気：赤バンダナ＋古傷＋鋭い眼光）
            if (!serious) {
                // M1鉄ヘルメット（オリーブドラブ＋迷彩バンド）
                const helmGrad = H.cGrad(ctx, 'kurogane_helm', 'linear', [-24, -56, 24, -26], [
                    [0, '#65a30d'],
                    [0.5, '#3f6212'],
                    [1, '#1a2e05']
                ]);
                ctx.fillStyle = helmGrad;
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(hx - rx - 5, hy - 8);
                ctx.quadraticCurveTo(hx - rx - 4, hy - ry - 13, hx, hy - ry - 12);
                ctx.quadraticCurveTo(hx + rx + 4, hy - ry - 12, hx + rx + 6, hy - 8);
                ctx.lineTo(hx + rx + 2, hy - 12);
                ctx.lineTo(hx - rx - 2, hy - 12);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // ヘルメットバンド＆差し込まれた予備弾薬
                ctx.fillStyle = '#27272a';
                ctx.fillRect(hx - rx - 1, hy - 18, rx * 2 + 2, 5);
                ctx.fillStyle = '#eab308';
                ctx.fillRect(hx - 12, hy - 22, 3.5, 9);
                ctx.fillRect(hx - 7, hy - 22, 3.5, 9);

                // 黒ティアドロップサングラス
                ctx.fillStyle = isDead ? '#27272a' : '#09090b';
                ctx.strokeStyle = '#a1a1aa';
                ctx.lineWidth = 1.4;
                // 左レンズ
                ctx.beginPath();
                ctx.roundRect(hx - 12, hy - 7.5, 11, 8.5, 3);
                ctx.fill();
                ctx.stroke();
                // 右レンズ
                ctx.beginPath();
                ctx.roundRect(hx + 3, hy - 7.5, 13, 8.5, 3);
                ctx.fill();
                ctx.stroke();
                // ブリッジ
                ctx.beginPath();
                ctx.moveTo(hx - 1, hy - 5);
                ctx.lineTo(hx + 3, hy - 5);
                ctx.stroke();

                // レンズの鋭い反射光（攻撃時はマズルフラッシュ照り返し）
                ctx.strokeStyle = isAtk ? '#fef08a' : 'rgba(255,255,255,0.65)';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(hx - 9, hy - 5.5); ctx.lineTo(hx - 5, hy - 1.5);
                ctx.moveTo(hx + 6, hy - 5.5); ctx.lineTo(hx + 11, hy - 1.5);
                ctx.stroke();
            } else {
                // ===== HP50%以下：本気モード（剛毛＋赤バンダナ＋額の古傷＋鋭い眼光）=====
                // 後ろになびく赤バンダナの結び目
                const ribbonWave = Math.sin(t * 0.25) * 3.5;
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(hx - rx + 1, hy - 15);
                ctx.lineTo(hx - rx - 15, hy - 19 + ribbonWave);
                ctx.lineTo(hx - rx - 12, hy - 11 + ribbonWave);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 銀混じりの短い角刈り剛毛
                ctx.fillStyle = '#27272a';
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(hx - rx, hy - 14);
                ctx.lineTo(hx - rx + 2, hy - ry - 5);
                ctx.lineTo(hx + rx - 2, hy - ry - 5);
                ctx.lineTo(hx + rx, hy - 14);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // こめかみの白髪メッシュ
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(hx - rx + 1, hy - 16, 4, 7);

                // 真っ赤な戦闘バンダナ
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(hx - rx - 1, hy - 18, rx * 2 + 2, 7.5, 2.5);
                ctx.fill();
                ctx.stroke();

                // 額の斜め古傷
                ctx.strokeStyle = '#991b1b';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(hx + 6, hy - 11);
                ctx.lineTo(hx + 11, hy - 2);
                ctx.stroke();

                // 濃い怒り眉＆鋭い眼光（単一パス）
                const eyeY = hy - 2.5;
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(hx - 11, eyeY - 4.5); ctx.lineTo(hx - 2, eyeY - 2.2);
                ctx.moveTo(hx + 4, eyeY - 2.2); ctx.lineTo(hx + 15, eyeY - 4.8);
                ctx.stroke();

                const eyeXs = [hx - 6.2, hx + 9.2];
                for (let i = 0; i < eyeXs.length; i++) {
                    const ex = eyeXs[i];
                    if (isDead) {
                        ctx.strokeStyle = '#18181b';
                        ctx.lineWidth = 1.9;
                        ctx.beginPath();
                        ctx.moveTo(ex - 3, eyeY); ctx.lineTo(ex + 3, eyeY);
                        ctx.stroke();
                    } else if (isHurt) {
                        ctx.strokeStyle = '#18181b';
                        ctx.lineWidth = 2.0;
                        ctx.beginPath();
                        ctx.moveTo(ex - 3.2, eyeY - 1.5);
                        ctx.lineTo(ex + 2.8, eyeY);
                        ctx.lineTo(ex - 3.2, eyeY + 1.8);
                        ctx.stroke();
                    } else {
                        ctx.fillStyle = '#ffffff';
                        ctx.strokeStyle = '#18181b';
                        ctx.lineWidth = 1.3;
                        ctx.beginPath();
                        ctx.ellipse(ex, eyeY, 3.8, 2.3, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();

                        ctx.fillStyle = isAtk ? '#ef4444' : '#18181b';
                        ctx.beginPath();
                        ctx.arc(ex + 0.7, eyeY, 1.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            // 4. 鼻
            ctx.strokeStyle = '#6c3e20';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(hx + 2.5, hy - 1);
            ctx.lineTo(hx + 5.2, hy + 5.2);
            ctx.lineTo(hx + 2.0, hy + 6.0);
            ctx.stroke();

            // 5. 口（咆哮／不敵な笑み／食いしばり）＋くわえ葉巻
            const my = hy + 13;
            if (isAtk || isHurt) {
                ctx.fillStyle = '#7f1d1d';
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(hx - 4, my - 3.5, 14, 7.5, 2.5);
                ctx.fill();
                ctx.stroke();
                // 食いしばった白い歯
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(hx - 2.5, my - 2.5, 11, 2.5);
            } else {
                ctx.strokeStyle = '#3f1d0b';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(hx - 4, my + 0.5);
                ctx.quadraticCurveTo(hx + 3, my + (fs === 'win' ? 2.4 : -0.4), hx + 10, my - 1.2);
                ctx.stroke();
            }

            // 口の端に斜めにくわえた葉巻（KO時は消火）
            if (!isDead) {
                const cigarTilt = isHurt ? 0.35 : -0.18;
                ctx.save();
                ctx.translate(hx + 8, my);
                ctx.rotate(cigarTilt);
                ctx.fillStyle = '#713f12';
                ctx.strokeStyle = '#291506';
                ctx.lineWidth = 1.0;
                ctx.fillRect(0, -2, 14, 4);
                ctx.strokeRect(0, -2, 14, 4);

                // 葉巻の火種（本気モード＆攻撃時は真っ赤に強く発光）
                const emberPulse = 0.7 + Math.sin(t * 0.35) * 0.3;
                ctx.fillStyle = serious ? '#ef4444' : '#f97316';
                ctx.beginPath();
                ctx.arc(14.5, 0, (serious ? 3.0 : 2.1) * emberPulse, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.arc(14.5, 0, 1.1, 0, Math.PI * 2);
                ctx.fill();

                // わずかに立ち上る紫煙
                ctx.strokeStyle = 'rgba(228, 228, 231, 0.45)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(15, -2);
                ctx.quadraticCurveTo(18 + Math.sin(t * 0.15) * 3, -9, 13, -15);
                ctx.stroke();
                ctx.restore();
            }

            if (headInfo.isLowHp && !isDead) {
                H.drawSweatDrop(ctx, hx - rx + 3, hy - 5, 0.85);
            }

            ctx.restore();
        },

        /**
         * 歴戦の鬼軍曹 2D本体描画（足裏 y = 0 厳密接地、+X 前向き）
         * 迷彩服・タクティカルベスト・手榴弾・ライフル・ガード時防弾シールド・KO時敬礼＆無線ノイズ
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const serious = isSerious(fighter);
            const pal = getTacPalette(serious);
            const isDead = (pose === 'ko');

            ctx.save();
            ctx.scale(1.12, 1.12);

            const breath = Math.sin(t * 0.09) * 1.8;
            let hipX = 0;
            let hipY = -90 + breath * 0.4;
            let torsoLean = 0.06;
            let lFootX = -19, lFootY = -5;
            let rFootX = 21,  rFootY = -5;
            let lHandX = -12, lHandY = -124 + breath;
            let rHandX = 28,  rHandY = -126 + breath;

            if (isDead) {
                // KO時：倒れながらも右手を額に当てて敬礼！＋無線機ノイズ演出
                ctx.save();
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
                lHandX = -18; lHandY = -108;
                rHandX = 14;  rHandY = -156; // 敬礼位置
            } else if (pose === 'walk') {
                const cyc = t * 0.25;
                lFootX = -14 + Math.sin(cyc) * 20;
                rFootX = 16 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
                lHandX = -12 - Math.sin(cyc) * 10;
                rHandX = 28 + Math.sin(cyc) * 10;
            } else if (pose === 'crouch') {
                hipY = -66;
                torsoLean = 0.16;
                lHandX = 8;  lHandY = -100;
                rHandX = 32; rHandY = -102;
            } else if (fs === 'hit' || fs === 'heavyHit') {
                torsoLean = -0.22;
                hipX = -6;
                lHandX = -24; lHandY = -134;
                rHandX = 16;  rHandY = -138;
            } else if (fs === 'guard') {
                torsoLean = 0.04;
                lHandX = 18; lHandY = -124;
                rHandX = 30; rHandY = -122;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.35;
                if (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy') {
                    torsoLean = 0.24 * ext;
                    rHandX = 32 + ext * 50;
                    rHandY = -132 + (vr === 'light2' ? 10 : 0);
                } else if (vr === 'heavy') {
                    // 腰だめライフル連射＋左手ハンドサイン
                    torsoLean = 0.12;
                    lHandX = -24; lHandY = -156; // 背後部隊へ「撃て」のハンドサイン
                    rHandX = 36 - (af % 3 === 0 ? 4 : 0);
                    rHandY = -122;
                } else if (vr === 'fwdHeavy') {
                    // 前方指差し「突入！」指揮ポーズ
                    torsoLean = 0.16;
                    rHandX = 56; rHandY = -142;
                } else if (vr === 'lowHeavy') {
                    // しゃがんでクレイモア地雷を地面へ設置
                    hipY = -62;
                    torsoLean = 0.38;
                    rHandX = 44; rHandY = -18;
                } else if (vr === 'special') {
                    // 肩の無線機を押さえて空挺ラペリング要請
                    torsoLean = 0.04;
                    lHandX = -10; lHandY = -148;
                    rHandX = 38;  rHandY = -156;
                } else if (vr === 'super') {
                    // 無線機を握り拳を突き上げて「全砲門、撃てェッ！」
                    torsoLean = -0.06;
                    lHandX = -8; lHandY = -146;
                    rHandX = 28; rHandY = -184;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58;
            const shY = hipY - cosT * 58;

            // 1. 後ろ腕（迷彩袖＋たくましい前腕）
            const lElb = H.solveIK(shX - 15, shY + 5, lHandX, lHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 15, shY + 5, lElb.jx, lElb.jy, 12, 10, '#3f6212', '#1a2e05');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.5, 7.8, '#c58c63', '#5c341d');

            // 2. 迷彩カーゴパンツ＆軍用コンバットブーツ（足裏 y = 0 接地）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            const drawTacLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
                H.drawRoundedLimb(ctx, hx, hy, kx, ky, 14, 11.5, isFront ? '#4d7c0f' : '#365314', '#1a2e05');
                H.drawRoundedLimb(ctx, kx, ky, fx, fy, 11.2, 8.8, isFront ? '#3f6212' : '#2e4610', '#1a2e05');
                // 膝パッド（黒タクティカル）
                ctx.fillStyle = '#18181b';
                ctx.beginPath();
                ctx.ellipse(kx + 2, ky, 7.5, 6, 0.15, 0, Math.PI * 2);
                ctx.fill();
                // 頑丈なコンバットブーツ（fy = -5 のとき底面 y = 0）
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(fx - 9, fy - 7);
                ctx.lineTo(fx + 14, fy - 4);
                ctx.lineTo(fx + 20, fy + 5);
                ctx.lineTo(fx - 10, fy + 5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            };
            drawTacLeg(hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
            drawTacLeg(hipX + 10, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

            // 3. 胴体（迷彩ジャケット＋黒タクティカルベスト＋手榴弾＆弾倉ポーチ）＋頭部接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 背負い無線機＆ロングアンテナ
            ctx.fillStyle = '#27272a';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(-27, -60, 11, 34, 3);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#a1a1aa';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-22, -60);
            ctx.lineTo(-28, -104);
            ctx.stroke();

            // 迷彩ベース胴体
            const jktGrad = H.cGrad(ctx, 'kurogane_jkt', 'linear', [-24, -66, 24, 0], [
                [0, '#4d7c0f'],
                [0.55, '#3f6212'],
                [1, '#1a2e05']
            ]);
            ctx.fillStyle = jktGrad;
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-23, -64);
            ctx.quadraticCurveTo(0, -70, 23, -64);
            ctx.lineTo(18, -2);
            ctx.lineTo(-18, -2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 迷彩パッチ模様
            ctx.fillStyle = '#713f12';
            ctx.fillRect(-16, -52, 11, 9);
            ctx.fillRect(6, -24, 10, 10);
            ctx.fillStyle = '#18181b';
            ctx.fillRect(-10, -28, 12, 8);

            // タクティカルベスト（プレートキャリア）
            ctx.fillStyle = '#27272a';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(-18, -58, 36, 46, 5);
            ctx.fill();
            ctx.stroke();

            // 胸の弾倉マガジン3連＋フラグ手榴弾2個
            ctx.fillStyle = '#3f3f46';
            for (let m = 0; m < 3; m++) {
                ctx.fillRect(-13 + m * 9, -30, 7, 15);
            }
            // 手榴弾（胸元左右）
            ctx.fillStyle = '#65a30d';
            ctx.strokeStyle = '#1a2e05';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(-10, -44, 4.5, 6, 0, 0, Math.PI * 2);
            ctx.ellipse(10, -44, 4.5, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // 階級章（肩の三本線）
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-21, -50); ctx.lineTo(-17, -54); ctx.lineTo(-13, -50);
            ctx.moveTo(-21, -46); ctx.lineTo(-17, -50); ctx.lineTo(-13, -46);
            ctx.stroke();

            // 顔・表情の単一描画（二重描画ゼロ）
            state.drawFace(ctx, { x: 2, y: -69, scale: 0.98 });
            ctx.restore();

            // 4. 前腕＆所持武装（ナイフ／アサルトライフル／軍用防弾シールド）
            const rElb = H.solveIK(shX + 15, shY + 5, rHandX, rHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 15, shY + 5, rElb.jx, rElb.jy, 12.5, 10, '#4d7c0f', '#1a2e05');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.8, 8, '#eab084', '#5c341d');

            // 黒タクティカルグローブ
            ctx.fillStyle = '#18181b';
            ctx.beginPath();
            ctx.arc(rHandX, rHandY, 6.8, 0, Math.PI * 2);
            ctx.fill();

            if (!isDead && fs === 'guard') {
                // ガード時：軍用防弾シールドをガツンと構える
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#71717a';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.roundRect(26, hipY - 70, 22, 112, 5);
                ctx.fill();
                ctx.stroke();

                // 覗き窓＆警戒ストライプ
                ctx.fillStyle = pal.visorGlow;
                ctx.fillRect(31, hipY - 54, 12, 16);
                ctx.strokeStyle = pal.visor;
                ctx.lineWidth = 1.5;
                ctx.strokeRect(31, hipY - 54, 12, 16);

                ctx.fillStyle = '#facc15';
                ctx.fillRect(30, hipY + 18, 14, 5);
            } else if (!isDead && pose === 'attack' && (vr === 'light2' || vr === 'light3')) {
                // サバイバルナイフ斬撃
                ctx.save();
                ctx.translate(rHandX, rHandY);
                ctx.rotate(vr === 'light2' ? -0.18 : 0.24);
                ctx.fillStyle = '#e2e8f0';
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(0, -3);
                ctx.lineTo(36, -1);
                ctx.lineTo(28, 5);
                ctx.lineTo(0, 4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            } else if (!isDead && (pose === 'attack' && vr === 'heavy' || pose === 'idle' || pose === 'walk' || pose === 'attack' && (vr === 'light' || vr === 'comboHeavy'))) {
                // アサルトライフル構え
                const firing = (pose === 'attack' && vr === 'heavy' && af >= 5 && af <= 18 && af % 3 === 0);
                ctx.save();
                ctx.translate(rHandX - 18, rHandY - 4);
                if (pose === 'attack' && (vr === 'light' || vr === 'comboHeavy')) ctx.rotate(-0.18);
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 1.3;
                ctx.fillRect(-10, -3, 56, 9);
                ctx.fillStyle = '#52525b';
                ctx.fillRect(2, -6, 22, 4);
                ctx.fillRect(14, 6, 7, 13);
                if (firing) {
                    ctx.fillStyle = pal.fireBright;
                    ctx.beginPath();
                    ctx.moveTo(46, 1);
                    ctx.lineTo(80, -11);
                    ctx.lineTo(68, 1);
                    ctx.lineTo(82, 12);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();
            }

            if (isDead) {
                ctx.restore();
                // KO時の無線機ノイズ「応答せよ、軍曹！」演出
                const blink = Math.floor(t / 12) % 2 === 0;
                if (blink) {
                    ctx.strokeStyle = '#ef4444';
                    ctx.lineWidth = 1.8;
                    for (let w = 0; w < 3; w++) {
                        ctx.beginPath();
                        ctx.arc(-18, -32, 10 + w * 8, -Math.PI * 0.85, -Math.PI * 0.15);
                        ctx.stroke();
                    }
                    ctx.fillStyle = '#fca5a5';
                    ctx.font = '900 10px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('応答セヨ…軍曹!!', -18, -64);
                }
            }

            // 本気モード中：立ち上る硝煙オーラ粒子
            if (serious && !isDead) {
                for (let s = 0; s < 3; s++) {
                    const sx = -24 + ((s * 23 + t * 0.6) % 48);
                    const sy = -45 - ((t * 0.8 + s * 39) % 105);
                    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
                    ctx.beginPath();
                    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            ctx.restore();
        },

        /**
         * 固有飛び道具・特殊部隊召喚・クレイモア地雷・戦車砲の描画
         */
        drawEffect(ctx, effect, fighter) {
            const serious = (effect.data && effect.data.serious !== undefined)
                ? effect.data.serious
                : isSerious(fighter);
            const pal = getTacPalette(serious);
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 30);

            if (effect.kind === 'rifleBullet') {
                // 曳光弾（トレーサー）
                ctx.fillStyle = pal.fireMain;
                ctx.fillRect(-34, -2.5, 34, 5);
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(4, 0, 9, 3.2, 0, 0, Math.PI * 2);
                ctx.fill();
            } else if (effect.kind === 'squadCrossfire') {
                // 背後に現れる特殊部隊員（2名連携の1体）
                const fade = f < 4 ? (f / 4) : (f > maxL - 5 ? Math.max(0, (maxL - f) / 5) : 1);
                ctx.save();
                ctx.globalAlpha = fade;
                drawSpecOpsUnit(ctx, {
                    mode: 'rifle',
                    serious,
                    scale: 0.90,
                    muzzle: (f >= 4 && f <= 16 && f % 3 === 0),
                    frame: f
                });
                ctx.restore();
            } else if (effect.kind === 'breachSquad') {
                // 防弾盾＆ショットガン装備の特殊部隊員が前方へ高速突進！
                const fade = f > maxL - 5 ? Math.max(0, (maxL - f) / 5) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                // 突進スピード線
                ctx.strokeStyle = 'rgba(255,255,255,0.45)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-48, -95); ctx.lineTo(-16, -95);
                ctx.moveTo(-54, -60); ctx.lineTo(-20, -60);
                ctx.stroke();

                drawSpecOpsUnit(ctx, {
                    mode: 'breach',
                    serious,
                    scale: 0.96,
                    muzzle: !!(effect.data && effect.data.shotFlash > 0),
                    frame: f
                });
                ctx.restore();
            } else if (effect.kind === 'claymoreMine') {
                // 地面に仕掛けたクレイモア地雷＋赤いレーザー感知線
                const armed = f >= 10;
                const blink = Math.floor(f / (effect.life < 45 ? 4 : 10)) % 2 === 0;

                // 地面の影
                ctx.fillStyle = 'rgba(0,0,0,0.45)';
                ctx.beginPath();
                ctx.ellipse(0, 0, 18, 5, 0, 0, Math.PI * 2);
                ctx.fill();

                // 金属脚
                ctx.strokeStyle = '#52525b';
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(-9, -8); ctx.lineTo(-13, 0);
                ctx.moveTo(9, -8);  ctx.lineTo(13, 0);
                ctx.stroke();

                // クレイモア本体（湾曲オリーブケース）
                ctx.fillStyle = '#3f6212';
                ctx.strokeStyle = '#1a2e05';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.roundRect(-14, -22, 28, 15, 4);
                ctx.fill();
                ctx.stroke();

                // 起爆LEDランプ＆赤い赤外線トリップレーザー
                if (armed) {
                    ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
                    ctx.beginPath();
                    ctx.arc(0, -15, 2.8, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = blink ? 'rgba(239, 68, 68, 0.85)' : 'rgba(239, 68, 68, 0.35)';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(0, -18); ctx.lineTo(-42, -52);
                    ctx.moveTo(0, -18); ctx.lineTo(0, -64);
                    ctx.moveTo(0, -18); ctx.lineTo(42, -52);
                    ctx.stroke();
                }
            } else if (effect.kind === 'rappelSquad') {
                // 上空からロープ降下して手榴弾を投下する空挺特殊部隊員
                const fade = f > maxL - 5 ? Math.max(0, (maxL - f) / 5) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                drawSpecOpsUnit(ctx, {
                    mode: 'rappel',
                    serious,
                    scale: 0.92,
                    frame: f
                });
                ctx.restore();
            } else if (effect.kind === 'fragGrenade') {
                ctx.save();
                ctx.rotate(f * 0.35);
                ctx.fillStyle = '#365314';
                ctx.strokeStyle = '#bef264';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.ellipse(0, 0, 7, 9, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'explosionBlast') {
                const prog = f / maxL;
                drawExplosion(ctx, (effect.data && effect.data.radius) || 95, prog, serious);
            } else if (effect.kind === 'tankSpotter') {
                // 特殊部隊員が相手の足元へ赤い発煙筒投下＆レーザー照準ロックオン
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                const lockX = (effect.data && effect.data.lockRelX) || 170;
                ctx.save();
                ctx.globalAlpha = fade;

                drawSpecOpsUnit(ctx, {
                    mode: 'spotter',
                    serious,
                    scale: 0.92,
                    frame: f
                });

                // レーザー照射線
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(35, -82);
                ctx.lineTo(lockX, -65);
                ctx.stroke();

                // 相手の足元の赤い発煙筒＆赤煙＆ロックオン照準
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(lockX - 5, -10, 10, 10);
                for (let s = 0; s < 4; s++) {
                    const sy = -18 - ((f * 2.2 + s * 16) % 68);
                    const sx = lockX + Math.sin(f * 0.2 + s) * 14;
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
                    ctx.beginPath();
                    ctx.arc(sx, sy, 10 + s * 3, 0, Math.PI * 2);
                    ctx.fill();
                }

                // ターゲットロックオン照準リング
                const ringR = Math.max(26, 62 - f * 2.4);
                ctx.save();
                ctx.translate(lockX, -75);
                ctx.rotate(f * 0.14);
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.arc(0, 0, ringR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-ringR - 10, 0); ctx.lineTo(-ringR + 8, 0);
                ctx.moveTo(ringR - 8, 0);   ctx.lineTo(ringR + 10, 0);
                ctx.moveTo(0, -ringR - 10); ctx.lineTo(0, -ringR + 8);
                ctx.moveTo(0, ringR - 8);   ctx.lineTo(0, ringR + 10);
                ctx.stroke();
                ctx.restore();

                ctx.restore();
            } else if (effect.kind === 'tankCannon') {
                // 超必殺『戦車砲・零距離砲撃』：画面端から突き出す巨大戦車砲身＋極太砲撃ビーム＆爆炎！
                const slideIn = f < 10 ? (f / 10) : (f > maxL - 8 ? Math.max(0, (maxL - f) / 8) : 1);
                const recoil = (f >= 14 && f <= 21) ? -Math.sin(((f - 14) / 7) * Math.PI) * 38 : 0;
                const offsetX = -210 * (1 - slideIn) + recoil;
                const firing = (f >= 13 && f <= 30);

                ctx.save();
                ctx.translate(offsetX, 0);

                // 巨大戦車の前部装甲＆キャタピラ（画面端から迫り出す）
                ctx.fillStyle = '#1f2937';
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.roundRect(-145, -48, 155, 48, 18);
                ctx.fill();
                ctx.stroke();

                // 転輪
                ctx.fillStyle = '#374151';
                for (let w = 0; w < 4; w++) {
                    ctx.beginPath();
                    ctx.arc(-115 + w * 36, -24, 15, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }

                // 装甲車体（オリーブドラブ鋼鉄）
                const tankGrad = H.cGrad(ctx, 'kurogane_tank', 'linear', [-140, -145, 20, -35], [
                    [0, '#4d7c0f'],
                    [0.5, '#365314'],
                    [1, '#1a2e05']
                ]);
                ctx.fillStyle = tankGrad;
                ctx.beginPath();
                ctx.moveTo(-148, -42);
                ctx.lineTo(-132, -96);
                ctx.lineTo(14, -84);
                ctx.lineTo(24, -44);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 巨大砲塔
                ctx.beginPath();
                ctx.moveTo(-135, -94);
                ctx.lineTo(-115, -152);
                ctx.lineTo(6, -148);
                ctx.lineTo(26, -94);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 120mm 滑腔砲身（ど迫力に突き出す）
                ctx.fillStyle = '#3f6212';
                ctx.fillRect(14, -134, 175, 22);
                ctx.strokeRect(14, -134, 175, 22);
                // 排煙器（ボア・エバキュエーター）
                ctx.fillStyle = '#27272a';
                ctx.fillRect(88, -139, 42, 32);
                ctx.strokeRect(88, -139, 42, 32);
                // マズルブレーキ先端
                ctx.fillStyle = '#18181b';
                ctx.fillRect(184, -140, 22, 34);
                ctx.strokeRect(184, -140, 22, 34);

                // 発射炎＆極太徹甲砲撃ビーム
                if (firing) {
                    const fireProg = (f - 13) / 17;
                    const beamH = (serious ? 104 : 84) * Math.max(0.25, 1 - fireProg * 0.55);

                    // 砲口ブラスト
                    ctx.fillStyle = pal.fireMain;
                    ctx.beginPath();
                    ctx.ellipse(212, -123, 44, 62 * (1 - fireProg * 0.4), 0, 0, Math.PI * 2);
                    ctx.fill();

                    // ステージを貫く極太砲撃エネルギー
                    ctx.fillStyle = pal.laserGlow;
                    ctx.fillRect(204, -123 - beamH * 0.72, 690, beamH * 1.44);
                    ctx.fillStyle = pal.fireMain;
                    ctx.fillRect(204, -123 - beamH * 0.45, 690, beamH * 0.90);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(204, -123 - beamH * 0.20, 690, beamH * 0.40);
                }

                ctx.restore();
            } else if (effect.kind === 'gearBreak') {
                // HP50%以下：鉄ヘルメットと黒サングラスが後方へ吹き飛ぶ覚醒演出
                const prog = f / maxL;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - prog);

                // 飛んでいく鉄ヘルメット
                ctx.save();
                ctx.translate(-prog * 85, -prog * 55 + prog * prog * 95);
                ctx.rotate(-prog * 5.2);
                ctx.fillStyle = '#3f6212';
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(0, 0, 18, Math.PI, Math.PI * 2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // 砕け飛ぶ黒サングラス片
                for (let g = 0; g < 2; g++) {
                    ctx.save();
                    ctx.translate(-prog * (50 + g * 28), -prog * 30 + prog * prog * 70);
                    ctx.rotate(prog * (g === 0 ? 6 : -7));
                    ctx.fillStyle = '#09090b';
                    ctx.fillRect(-6, -4, 12, 8);
                    ctx.restore();
                }
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const serious = isSerious(fighter);
            const pal = getTacPalette(serious);
            const dir = fighter.facing || 1;
            fighter.customState = fighter.customState || {};

            if (moveKey === 'heavy') {
                // 制圧クロスファイア：軍曹の3点バースト＋背後に特殊部隊員2名が現れ一斉掃射！
                battleCtx.spawnCallout(serious ? '🔥 全員、一斉掃射ッ!!' : '🔫 制圧クロスファイア!!', fighter.x, fighter.y - 210, pal.visor);

                // 背後に特殊部隊員2名を展開
                const squadOffsets = [
                    { dx: -54, dy: 0, yShot: fighter.y - 118 },
                    { dx: -92, dy: 0, yShot: fighter.y - 98 }
                ];
                for (let s = 0; s < squadOffsets.length; s++) {
                    battleCtx.spawnEffect({
                        kind: 'squadCrossfire',
                        x: Math.max(battleCtx.STAGE_LEFT + 12, Math.min(battleCtx.STAGE_RIGHT - 12, fighter.x + dir * squadOffsets[s].dx)),
                        y: battleCtx.GROUND_Y,
                        life: 24,
                        facing: dir,
                        data: { serious }
                    });
                }

                // 軍曹＋特殊部隊の弾幕（3〜4連射）
                const shotCount = serious ? 4 : 3;
                for (let i = 0; i < shotCount; i++) {
                    battleCtx.spawnProjectile({
                        kind: 'rifleBullet',
                        delayFrames: 5 + i * 3,
                        x: fighter.x + dir * (38 - (i % 2) * 28),
                        y: fighter.y - 114 + (i % 2) * 16,
                        speed: serious ? 19.5 : 17.5,
                        radius: 26,
                        hitHeight: 96,
                        damage: serious ? 34 : 38,
                        hitLevel: 'high',
                        data: { serious }
                    });
                }

                // 空薬莢パーティクルを後ろへ飛ばす
                for (let c = 0; c < 4; c++) {
                    battleCtx.pushParticle({
                        x: fighter.x + dir * 10,
                        y: fighter.y - 122,
                        vx: -dir * (2.5 + c * 0.9),
                        vy: -3.5 - c * 0.6,
                        color: '#facc15',
                        size: 3.0,
                        life: 18
                    });
                }
            } else if (moveKey === 'fwdHeavy') {
                // ブリーチング突入：防弾盾＆ショットガン装備の特殊部隊員が前方へ突進し散弾ブチ込み！
                battleCtx.spawnCallout('🛡️ 突入せよッ!!', fighter.x, fighter.y - 210, pal.visor);
                battleCtx.spawnEffect({
                    kind: 'breachSquad',
                    x: fighter.x + dir * 32,
                    y: battleCtx.GROUND_Y,
                    vx: dir * (serious ? 15.0 : 13.2),
                    vy: 0,
                    life: 26,
                    facing: dir,
                    data: { serious, hitDone: false, shotFlash: 0 },
                    onUpdate(fx, ctx2) {
                        if (fx.data.shotFlash > 0) fx.data.shotFlash--;
                        if (!fx.data.hitDone && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const dist = Math.abs(opponent.x - fx.x);
                            if (dist <= 74 && (battleCtx.GROUND_Y - opponent.y) <= 130) {
                                fx.data.hitDone = true;
                                fx.data.shotFlash = 8;
                                fx.vx *= 0.2;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(10, 9);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, pal.fireBright, 20);
                                ctx2.spawnImpactRing(opponent.x, opponent.y - 95, pal.fireMain, '#ffffff', 95, 5, 12);
                                ctx2.resolveHit(opponent, {
                                    name: 'ブリーチング突入',
                                    variant: 'fwdHeavy',
                                    baseType: 'heavy',
                                    damage: serious ? 142 : 132,
                                    hitstun: 25,
                                    pushback: 24,
                                    launchVy: -6.5,
                                    meterGain: 20,
                                    hitLevel: 'mid',
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'lowHeavy') {
                // クレイモア地雷設置（同時に1個まで。相手が踏むか約3.5秒で自動起爆して真上打ち上げ！）
                const prev = fighter.customState.activeMine;
                if (prev && prev.life > 0) prev.life = 0;

                const mineX = Math.max(battleCtx.STAGE_LEFT + 22, Math.min(battleCtx.STAGE_RIGHT - 22, fighter.x + dir * 68));
                battleCtx.spawnCallout('💣 地雷設置！', mineX, battleCtx.GROUND_Y - 58, '#ef4444');

                const mineFx = battleCtx.spawnEffect({
                    kind: 'claymoreMine',
                    x: mineX,
                    y: battleCtx.GROUND_Y,
                    life: 215, // 約3.5秒
                    facing: dir,
                    data: { serious, detonated: false },
                    onUpdate(fx, ctx2) {
                        if (fx.data.detonated) return;
                        const armed = fx.frame >= 10;
                        const stepped = armed && opponent && opponent.hp > 0 && opponent.state !== 'ko' &&
                            !opponent.isDown && (opponent.invincibleTimer || 0) <= 0 &&
                            Math.abs(opponent.x - fx.x) <= 60 && (battleCtx.GROUND_Y - opponent.y) <= 78;
                        const timedOut = fx.life <= 2;

                        if (stepped || timedOut) {
                            fx.data.detonated = true;
                            fx.life = 0;
                            ctx2.shakeScreen(12, 11);
                            ctx2.spawnEffect({
                                kind: 'explosionBlast',
                                x: fx.x,
                                y: battleCtx.GROUND_Y - 45,
                                life: 20,
                                facing: fx.facing,
                                data: { serious, radius: serious ? 115 : 95 }
                            });
                            ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 55, pal.fireBright, 22);

                            if (opponent && opponent.hp > 0 && opponent.state !== 'ko' &&
                                !opponent.isDown && (opponent.invincibleTimer || 0) <= 0 &&
                                Math.abs(opponent.x - fx.x) <= (serious ? 115 : 98) &&
                                (battleCtx.GROUND_Y - opponent.y) <= 135) {
                                fighter.hasHit = true;
                                ctx2.resolveHit(opponent, {
                                    name: 'クレイモア地雷起爆',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: serious ? 136 : 124,
                                    hitstun: 28,
                                    pushback: 14,
                                    launchVy: -12.8,
                                    meterGain: 20,
                                    hitLevel: 'low',
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
                fighter.customState.activeMine = mineFx;
            } else if (moveKey === 'special') {
                // 空挺ラペリング強襲：上空からロープ降下してきた特殊部隊員がフラグ手榴弾を叩き込むガード崩し！
                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 30, Math.min(battleCtx.STAGE_RIGHT - 30,
                        fighter.x + dir * Math.min(280, Math.max(95, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 165);

                battleCtx.spawnCallout('🚁 空挺強襲・フラグ投下!!', fighter.x, fighter.y - 215, pal.fireBright);

                battleCtx.spawnEffect({
                    kind: 'rappelSquad',
                    x: targetX - dir * 32,
                    y: battleCtx.GROUND_Y - 195,
                    vy: 9.5,
                    life: 24,
                    facing: dir,
                    data: { serious, dropped: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame <= 9) {
                            fx.vy *= 0.86;
                        } else if (fx.frame === 10 && !fx.data.dropped) {
                            fx.data.dropped = true;
                            fx.vy = -8.5; // 投下後すぐ巻き上げ離脱
                            ctx2.spawnEffect({
                                kind: 'fragGrenade',
                                x: fx.x + dir * 24,
                                y: fx.y - 80,
                                vx: dir * 2.5,
                                vy: 6.5,
                                gravity: 0.9,
                                life: 16,
                                facing: dir,
                                data: { serious, exploded: false },
                                onUpdate(gr, ctx3) {
                                    if (!gr.data.exploded && (gr.y >= battleCtx.GROUND_Y - 10 || gr.life <= 2)) {
                                        gr.data.exploded = true;
                                        gr.life = 0;
                                        ctx3.shakeScreen(13, 11);
                                        ctx3.spawnEffect({
                                            kind: 'explosionBlast',
                                            x: gr.x,
                                            y: battleCtx.GROUND_Y - 52,
                                            life: 22,
                                            facing: dir,
                                            data: { serious, radius: serious ? 128 : 110 }
                                        });
                                        if (opponent && opponent.hp > 0 && opponent.state !== 'ko' &&
                                            Math.abs(opponent.x - gr.x) <= (serious ? 125 : 108)) {
                                            fighter.hasHit = true;
                                            ctx3.resolveHit(opponent, {
                                                name: '空挺ラペリング強襲',
                                                variant: 'special',
                                                baseType: 'special',
                                                damage: serious ? 160 : 148,
                                                hitstun: 28,
                                                pushback: 22,
                                                launchVy: -9.5,
                                                meterGain: 24,
                                                hitLevel: 'mid',
                                                isGuardBreak: true,
                                                causesKnockdown: true
                                            });
                                        }
                                    }
                                }
                            });
                        }
                    }
                });
            } else if (moveKey === 'super') {
                // 超必殺『戦車砲・零距離砲撃』：発煙筒＆レーザー誘導 → 画面端から巨大戦車砲身が出現して極太砲撃！
                battleCtx.flashScreen('#fef08a', 8);
                battleCtx.shakeScreen(10, 8);
                battleCtx.spawnCallout(
                    serious ? '🎖️🔥 全砲門、撃てェッ!!【極・戦車砲】' : '🎖️ 全砲門、撃てェッ!!',
                    fighter.x, fighter.y - 240, '#fef08a'
                );

                // 特殊部隊スポッターが前方へ滑り込み赤い発煙筒＆照準ロックオン
                const spotterX = Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * 56));
                const oppDist = opponent ? Math.max(90, Math.min(360, (opponent.x - spotterX) * dir)) : 190;
                battleCtx.spawnEffect({
                    kind: 'tankSpotter',
                    x: spotterX,
                    y: battleCtx.GROUND_Y,
                    life: 26,
                    facing: dir,
                    data: { serious, lockRelX: oppDist }
                });

                // 画面端から巨大戦車の砲身がゴゴゴッと突き出し、零距離砲撃！
                const tankOriginX = dir > 0 ? (battleCtx.STAGE_LEFT + 12) : (battleCtx.STAGE_RIGHT - 12);
                battleCtx.spawnEffect({
                    kind: 'tankCannon',
                    x: tankOriginX,
                    y: battleCtx.GROUND_Y,
                    life: 40,
                    facing: dir,
                    data: { serious },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 13) {
                            // 発射瞬間の強烈な閃光＆地響き
                            ctx2.flashScreen('#ffffff', 7);
                            ctx2.shakeScreen(22, 16);
                        }
                        const hitFrames = [14, 18, 22, 27];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = ((opponent.x - fx.x) * dir) >= -20;
                            if (inFront) {
                                const isFinal = (fx.frame === 27);
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 20 : 10, isFinal ? 16 : 9);
                                ctx2.spawnEffect({
                                    kind: 'explosionBlast',
                                    x: opponent.x,
                                    y: opponent.y - 95,
                                    life: isFinal ? 24 : 14,
                                    facing: dir,
                                    data: { serious, radius: isFinal ? (serious ? 155 : 132) : 75 }
                                });
                                if (isFinal) {
                                    ctx2.flashScreen('#f97316', 9);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#f97316', '#ffffff', 175, 8, 18);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '戦車砲・零距離砲撃',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (serious ? 175 : 155) : (serious ? 62 : 56),
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 34 : 6,
                                    launchVy: isFinal ? -12.5 : -3.5,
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

        onDamaged(fighter, damage, battleCtx) {
            // 被弾時：金属火花と硝煙が舞う
            const back = -(fighter.facing || 1);
            const cols = ['#facc15', '#71717a', '#f97316'];
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x,
                    y: fighter.y - 105 - (i % 3) * 20,
                    vx: back * (2.2 + (i % 3) * 1.4),
                    vy: -2.0 - (i % 3) * 1.1,
                    color: cols[i % 3],
                    size: 3.4,
                    life: 16
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const serious = isSerious(fighter);
            const cs = fighter.customState || (fighter.customState = {});

            // 攻撃力倍率のリアルタイム同期（本気モード中は1.12倍、練習モードでHP100%へ戻せば即復帰）
            const baseAtk = fighter.baseAtkMult || 1.12;
            fighter.atkMult = Number((baseAtk * (serious ? 1.12 : 1.0)).toFixed(3));

            // HP > 50% から HP <= 50% へ変化した瞬間にヘルメット＆サングラス破損演出を発火
            if (cs.wasSerious === undefined) {
                cs.wasSerious = serious;
            } else if (serious && !cs.wasSerious) {
                cs.wasSerious = true;
                battleCtx.flashScreen('#fca5a5', 7);
                battleCtx.shakeScreen(13, 10);
                battleCtx.spawnEffect({
                    kind: 'gearBreak',
                    x: fighter.x,
                    y: fighter.y - 160,
                    life: 26,
                    facing: fighter.facing
                });
                battleCtx.spawnCallout('🎖️ ヘルメット破損 ― 鬼軍曹・本気モード (攻撃力1.12倍)!!', fighter.x, fighter.y - 225, '#fca5a5');
            } else if (!serious && cs.wasSerious) {
                cs.wasSerious = false;
            }
        }
    });
})();