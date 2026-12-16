'use strict';
/**
 * 新プレイアブルキャラクター1：開かずのコインロッカー「404番」(locker404)
 * - 駅裏の錆びた縦3段レトロコインロッカー（怪奇ホラー無機物・トリッキー型）
 * - HP連動3段階ギミック（61-100%:微振動＆赤視線 / 31-60%:半開き充血目＆蒼白い指 / <=30%:大開放・多眼蠢き＆黒瘴気）
 * - 顔・扉・目玉描画は drawFace 1か所のみ（Single Source of Truth・本体＆HP横ポートレート完全連動）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    // 60fps維持のための事前計算済み錆・塗装ハゲ・傷テーブル（毎フレーム乱数アロケーションゼロ）
    const RUST_PATCHES = [
        { x: -31, y: -191, rx: 9,  ry: 4.5, rot: 0.2 },
        { x:  24, y: -185, rx: 11, ry: 5.0, rot: -0.15 },
        { x: -28, y: -142, rx: 8,  ry: 5.5, rot: 0.35 },
        { x:  29, y: -64,  rx: 10, ry: 4.8, rot: -0.25 },
        { x: -25, y: -18,  rx: 12, ry: 5.2, rot: 0.12 },
        { x:  18, y: -13,  rx: 9,  ry: 4.0, rot: -0.1 }
    ];
    const SCRATCH_LINES = [
        [-30, -178, -14, -171], [12, -162, 31, -156],
        [-26, -54,  -8,  -49],  [10, -34,  28, -26],
        [-33, -118, -26, -98]
    ];
    const ABYSS_EYES_SPEC = [
        { ox: -3.5, oy: -9.5, r: 5.6, spd: 0.13, ph: 0.2 },
        { ox:  6.2, oy: -2.0, r: 4.4, spd: 0.19, ph: 1.4 },
        { ox: -6.8, oy:  5.5, r: 4.8, spd: 0.16, ph: 2.7 },
        { ox:  3.8, oy:  9.8, r: 3.6, spd: 0.22, ph: 3.9 },
        { ox: -0.5, oy: -1.2, r: 6.4, spd: 0.11, ph: 5.1 },
        { ox:  7.4, oy: -12.2, r: 3.3, spd: 0.25, ph: 0.9 }
    ];
    const LOST_ITEMS = ['umbrella', 'shoe', 'blackBag'];

    function getHorrorStage(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return 0;
        const pct = (Math.max(0, fighter.hp) / fighter.maxHp) * 100;
        if (pct > 60.05) return 0; // 61〜100%
        if (pct > 30.05) return 1; // 31〜60%
        return 2;                  // 30%以下
    }

    function drawBloodshotEye(ctx, cx, cy, r, lookX, lookY, intense) {
        ctx.fillStyle = intense ? '#ffe4e6' : '#f8fafc';
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = Math.max(0.8, r * 0.22);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 充血毛細血管
        if (r >= 3.5) {
            ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)';
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(cx - r * 0.88, cy - r * 0.2); ctx.lineTo(cx - r * 0.38, cy - r * 0.05);
            ctx.moveTo(cx - r * 0.78, cy + r * 0.45); ctx.lineTo(cx - r * 0.32, cy + r * 0.18);
            ctx.moveTo(cx + r * 0.82, cy - r * 0.35); ctx.lineTo(cx + r * 0.4,  cy - r * 0.1);
            ctx.stroke();
        }

        // 紅蓮の虹彩＆収縮瞳孔
        const px = cx + Math.max(-r * 0.36, Math.min(r * 0.42, lookX));
        const py = cy + Math.max(-r * 0.32, Math.min(r * 0.32, lookY));
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.52, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(px + r * 0.05, py, r * (intense ? 0.20 : 0.26), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px - r * 0.16, py - r * 0.18, Math.max(0.6, r * 0.16), 0, Math.PI * 2);
        ctx.fill();
    }

    function drawPaleArm(ctx, sx, sy, ex, ey, hx, hy, scaleW) {
        const w = scaleW || 1;
        H.drawRoundedLimb(ctx, sx, sy, ex, ey, 8.5 * w, 6.8 * w, '#cbd5e1', '#334155');
        H.drawRoundedLimb(ctx, ex, ey, hx, hy, 6.6 * w, 5.0 * w, '#e2e8f0', '#334155');
        // 節くれだった蒼白い5本爪指
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.4 * w;
        ctx.lineCap = 'round';
        for (let f = -2; f <= 2; f++) {
            const ang = f * 0.24;
            const fx = hx + Math.cos(ang) * (13 * w);
            const fy = hy + Math.sin(ang) * (11 * w) + (f * 1.2);
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.quadraticCurveTo(hx + 7 * w, hy + f * 2.2, fx, fy);
            ctx.stroke();
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(fx + 1.2, fy, 1.3 * w, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    window.BABCharRegistry.register({
        id: 'locker404',
        name: '404番',
        title: '開かずのコインロッカー',
        type: 'ホラー・トリッキー',
        color: '#ef4444',
        subColor: '#4ade80',
        cardColorClass: 'text-rose-400',
        unlockedByDefault: false,
        unlockTag: '🏆チャレンジ解放',
        unlockHint: '🏆チャレンジモードS26撃破で解放',
        rumorHint: '駅裏の深部まで勝ち進んだ者の前に、決して開けてはならない『404番』の鉄扉が立ち塞がるらしい…',
        desc: 'HP連動開扉・忘れ物＆丸呑み',
        summary: 'HP減少で鉄扉が3段階に軋んで開き赤い多眼と蒼白い指が露出！忘れ物投擲・足首掴み・相手を内部へ丸呑みして揺さぶる超必殺『404番へご招待』を操る怪奇ロッカー',

        headRx: 25,
        headRy: 26,
        portraitScale: 0.72,
        portraitOffsetX: 0,

        stats: {
            hp: 1320,
            atk: 1.16,
            speed: 5.7,
            mtr: 1.08,
            jumpVy: -15.8,
            hpStep: 78,
            atkStep: 7,
            mtrStep: 8
        },

        moves: {
            light: {
                name: '鉄扉パタパタ',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 174,
                startup: 4, active: 7, recovery: 6,
                lungeSpeed: 5.0, hitstun: 16, pushback: 9
            },
            light2: {
                name: '鉄扉パタパタ・連打',
                attr: 'high',
                damage: 50,
                range: 184,
                startup: 3, active: 6, recovery: 6
            },
            light3: {
                name: '鉄扉パタパタ・強挟み',
                attr: 'high',
                damage: 70,
                range: 198,
                startup: 5, active: 6, recovery: 12,
                knockdown: true
            },
            comboHeavy: {
                name: '怪異・ビックリ箱強打',
                attr: 'mid',
                damage: 118,
                range: 222,
                startup: 7, active: 8, recovery: 14,
                knockdown: true
            },
            heavy: {
                name: '忘れ物投擲',
                cmd: '強',
                attr: 'high',
                damage: 116,
                range: 235,
                startup: 7, active: 8, recovery: 11,
                lungeSpeed: 1.5, hitstun: 22, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '闇からの手招き',
                cmd: '→＋強',
                attr: 'mid',
                damage: 128,
                range: 278,
                hitY: 135,
                startup: 8, active: 9, recovery: 15,
                lungeSpeed: 5.4, hitstun: 24, pushback: 18,
                knockdown: false
            },
            lowHeavy: {
                name: '足元ロッカー掴み',
                cmd: '↓＋強',
                attr: 'low',
                damage: 112,
                range: 228,
                startup: 8, active: 8, recovery: 18,
                lungeSpeed: 2.4, hitstun: 24, pushback: 12,
                knockdown: true
            },
            special: {
                name: '鉄扉ドアバン',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 146,
                range: 245,
                startup: 11, active: 11, recovery: 13,
                lungeSpeed: 8.2, hitstun: 27, pushback: 22,
                knockdown: true
            },
            super: {
                name: '404番へご招待',
                cmd: '超必殺ボタン（ゲージMAX）',
                attr: 'super',
                damage: 325,
                range: 310,
                startup: 5, active: 58, recovery: 14,
                lungeSpeed: 0, hitstun: 38, pushback: 28,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        /**
         * 単一描画（Single Source of Truth）：中央「404番」扉・番号札・使用中札・通気スリット・内部の赤い多眼＆蒼白い指
         * 本体の中段扉とHPバー横ポートレート・タイトル表示・超必殺カットインすべてがこの1関数を共有（二重描画ゼロ）
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const t = headInfo.animTime || 0;
            const stage = getHorrorStage(fighter);
            const fs = faceState || 'normal';
            const isEmptyDead = (fs === 'down' || fs === 'ko');
            const isBurstOpen = (fs === 'attack' || fs === 'special');
            const isLockedGuard = (fs === 'guard');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isSwallowing = !!(fighter && fighter.customState && fighter.customState.swallowTimer > 0);

            // 微振動／被弾歪み
            let jx = 0, jy = 0;
            if (isSwallowing) {
                jx = Math.sin(t * 2.7) * 3.2;
                jy = Math.cos(t * 3.1) * 1.8;
            } else if (isHurt) {
                const mag = fs === 'heavyHit' ? 3.0 : 1.7;
                jx = Math.sin(t * 2.8) * mag;
                jy = Math.cos(t * 3.4) * mag * 0.6;
            } else if (!isEmptyDead && !isLockedGuard) {
                const vib = stage === 2 ? 1.15 : (stage === 1 ? 0.65 : 0.35);
                jx = Math.sin(t * 1.35) * vib;
                jy = Math.cos(t * 1.7) * vib * 0.4;
            }

            const cx = (headInfo.headX || 0) + jx;
            const cy = (headInfo.headY !== undefined ? headInfo.headY : -26) + jy;
            const w = 56;
            const h = 56;
            const left = cx - w * 0.5;
            const top = cy - h * 0.5;

            ctx.save();

            // 1. ロッカー中段の外枠＆内部空間
            ctx.fillStyle = isEmptyDead ? '#29322f' : '#040307';
            ctx.strokeStyle = '#141c18';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.rect(left, top, w, h);
            ctx.fill();
            ctx.stroke();

            if (isEmptyDead) {
                // down / ko：闇と目玉が完全に霧散した「ただの空っぽの錆びた鉄箱」内部
                const emptyGrad = H.cGrad(ctx, 'lk404_empty_box', 'linear', [-28, -54, 28, 2], [
                    [0, '#1f2824'], [0.55, '#33403a'], [1, '#1b2320']
                ]);
                ctx.fillStyle = emptyGrad;
                ctx.fillRect(left + 3, top + 3, w - 6, h - 6);

                // 空っぽの奥壁溶接線と底板の錆だけが見える
                ctx.strokeStyle = 'rgba(15, 23, 20, 0.75)';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(left + 3, top + 3); ctx.lineTo(left + 10, top + 10);
                ctx.moveTo(left + w - 3, top + 3); ctx.lineTo(left + w - 10, top + 10);
                ctx.moveTo(left + 3, top + h - 3); ctx.lineTo(left + 10, top + h - 9);
                ctx.stroke();
                ctx.strokeRect(left + 10, top + 10, w - 20, h - 19);

                ctx.fillStyle = 'rgba(124, 45, 18, 0.48)';
                ctx.beginPath();
                ctx.ellipse(cx - 4, top + h - 7, 13, 3.2, 0, 0, Math.PI * 2);
                ctx.fill();

                // 全開で垂れ下がった空の鉄扉（右端ヒンジ外開き表現）
                ctx.fillStyle = '#2d3f37';
                ctx.strokeStyle = '#111815';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.lineTo(left - 11, top + 7);
                ctx.lineTo(left - 11, top + h + 5);
                ctx.lineTo(left, top + h);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
                return;
            }

            // 2. 扉の開放率決定（HP段階 ＋ アクション状態）
            let openRatio = stage === 0 ? 0.0 : (stage === 1 ? 0.28 : 0.54);
            if (isLockedGuard || isSwallowing) openRatio = 0.0;
            else if (isBurstOpen) openRatio = 0.84;
            else if (isHurt) openRatio = Math.min(0.68, openRatio + 0.16);

            const gapW = Math.round(w * openRatio);
            const doorW = Math.max(10, w - gapW);

            // 3. 隙間（暗闇の奥）の描画：目玉・黒い瘴気・蒼白い指／異形の腕
            if (gapW > 3) {
                const gapLeft = left + doorW;
                ctx.save();
                ctx.beginPath();
                ctx.rect(gapLeft - 1, top + 2, gapW + 10, h - 4);
                ctx.clip();

                // 漆黒の奥行きグラデーション
                ctx.fillStyle = '#030106';
                ctx.fillRect(gapLeft - 2, top + 2, gapW + 4, h - 4);

                // HP30%以下 or 攻撃時：漏れ出す黒い瘴気
                if (stage >= 2 || isBurstOpen) {
                    for (let m = 0; m < 4; m++) {
                        const mx = gapLeft + 4 + ((t * 0.6 + m * 9) % Math.max(8, gapW + 8));
                        const my = top + 12 + m * 11 + Math.sin(t * 0.15 + m) * 3;
                        ctx.fillStyle = 'rgba(24, 9, 36, 0.72)';
                        ctx.beginPath();
                        ctx.arc(mx, my, 7 + (m % 2) * 3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                // 内部の充血した赤い目玉群（単一描画：ここだけで描画！）
                const eyeCount = isBurstOpen ? 6 : (stage >= 2 ? 6 : 2);
                for (let e = 0; e < eyeCount; e++) {
                    const spec = ABYSS_EYES_SPEC[e];
                    const ex = gapLeft + Math.min(gapW - 4, Math.max(4, gapW * 0.52 + spec.ox * 0.85));
                    const ey = cy + spec.oy * 1.45;
                    const lookX = isBurstOpen ? 1.8 : (1.1 + Math.sin(t * spec.spd + spec.ph) * 1.3);
                    const lookY = Math.cos(t * spec.spd * 1.1 + spec.ph) * 1.1;
                    drawBloodshotEye(ctx, ex, ey, spec.r * (isBurstOpen ? 1.12 : 1.0), lookX, lookY, stage >= 2 || isBurstOpen);
                }

                ctx.restore();
            }

            // 4. 鉄扉パネル本体（レトロ深緑〜錆鉄グラデーション）
            const doorGrad = H.cGrad(ctx, 'lk404_door_metal', 'linear', [-28, -54, 28, 2], [
                [0, '#2e473d'],
                [0.52, '#22362e'],
                [1, '#16241e']
            ]);
            ctx.fillStyle = doorGrad;
            ctx.strokeStyle = '#0c1411';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.rect(left, top, doorW, h);
            ctx.fill();
            ctx.stroke();

            // 扉表面の塗装ハゲ＆赤茶錆びシミ
            ctx.fillStyle = 'rgba(124, 45, 18, 0.52)';
            ctx.beginPath();
            ctx.ellipse(left + doorW * 0.28, top + h - 8, Math.min(10, doorW * 0.25), 3.8, 0.12, 0, Math.PI * 2);
            ctx.ellipse(left + doorW * 0.72, top + 8, Math.min(7, doorW * 0.18), 2.8, -0.2, 0, Math.PI * 2);
            ctx.fill();

            // 扉が十分に閉まっている時（doorW >= 18）のディテール部品
            if (doorW >= 18) {
                const scaleX = doorW / w;

                // 白く掠れた「404」番号プレート
                const plateW = Math.max(12, 23 * scaleX);
                const plateX = left + 5 * scaleX;
                const plateY = top + 6;
                ctx.fillStyle = '#e2e8f0';
                ctx.strokeStyle = '#475569';
                ctx.lineWidth = 1.0;
                ctx.fillRect(plateX, plateY, plateW, 11);
                ctx.strokeRect(plateX, plateY, plateW, 11);
                // プレート角の赤錆垂れ
                ctx.fillStyle = 'rgba(154, 52, 18, 0.65)';
                ctx.fillRect(plateX, plateY + 8, 3.5, 5);

                if (doorW >= 26) {
                    ctx.save();
                    ctx.translate(plateX + plateW * 0.5, plateY + 8.6);
                    ctx.scale(scaleX, 1);
                    ctx.fillStyle = '#18181b';
                    ctx.font = '900 8.5px monospace';
                    ctx.textAlign = 'center';
                    ctx.fillText('404', 0, 0);
                    ctx.restore();
                }

                // 通気口ルーバースリット（4本）＋ HP61-100%でも漏れる赤い視線・丸呑み時の赤閃光
                const slitW = Math.max(8, 22 * scaleX);
                const slitX = left + 6 * scaleX;
                for (let s = 0; s < 4; s++) {
                    const sy = top + 22 + s * 4.2;
                    ctx.fillStyle = isSwallowing && (t % 4 < 2) ? '#ef4444' : '#070b09';
                    ctx.fillRect(slitX, sy, slitW, 2.3);
                    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
                    ctx.lineWidth = 0.7;
                    ctx.beginPath();
                    ctx.moveTo(slitX, sy); ctx.lineTo(slitX + slitW, sy);
                    ctx.stroke();
                }

                // 扉閉鎖中（Stage 0）または丸呑み中：通気スリット奥で光る不気味な赤い双眸＆黒煙
                if ((stage === 0 && !isBurstOpen && !isLockedGuard) || isSwallowing) {
                    const glintY = top + 26.5;
                    const gx1 = slitX + slitW * 0.34 + Math.sin(t * 0.09) * 1.2;
                    const gx2 = slitX + slitW * 0.72 + Math.sin(t * 0.09) * 1.2;
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath();
                    ctx.arc(gx1, glintY, 1.7, 0, Math.PI * 2);
                    ctx.arc(gx2, glintY, 1.7, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath();
                    ctx.arc(gx1 + 0.3, glintY, 0.7, 0, Math.PI * 2);
                    ctx.arc(gx2 + 0.3, glintY, 0.7, 0, Math.PI * 2);
                    ctx.fill();

                    // スリットから漏れる細い黒煙
                    const smokeAlpha = 0.32 + Math.sin(t * 0.12) * 0.12;
                    ctx.fillStyle = `rgba(15, 10, 24, ${smokeAlpha})`;
                    ctx.beginPath();
                    ctx.arc(slitX + slitW * 0.55 + Math.sin(t * 0.1) * 3, top + 18 - (t % 16) * 0.4, 3.6, 0, Math.PI * 2);
                    ctx.fill();
                }

                // 右側の100円硬貨投入口・鍵穴・少し傾いた赤い「使用中」札
                const lockPanelX = left + doorW - Math.max(8, 13 * scaleX);
                ctx.fillStyle = '#94a3b8';
                ctx.strokeStyle = '#1e293b';
                ctx.lineWidth = 0.9;
                ctx.fillRect(lockPanelX, top + 8, Math.max(6, 9 * scaleX), 26);
                ctx.strokeRect(lockPanelX, top + 8, Math.max(6, 9 * scaleX), 26);
                // 100円スリット＆鍵穴
                ctx.fillStyle = '#09090b';
                ctx.fillRect(lockPanelX + 3 * scaleX, top + 11, 1.6, 6);
                ctx.beginPath();
                ctx.arc(lockPanelX + 4 * scaleX, top + 24, 2.1, 0, Math.PI * 2);
                ctx.fill();

                // 少し傾いた赤い「使用中」プレート
                ctx.save();
                const tagTilt = (fs === 'win' ? Math.sin(t * 0.25) * 0.22 : 0.16) + (isHurt ? -0.25 : 0);
                ctx.translate(lockPanelX + 3.5 * scaleX, top + 40);
                ctx.rotate(tagTilt);
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#fecaca';
                ctx.lineWidth = 0.8;
                ctx.fillRect(-5.5 * scaleX, -4, 11 * scaleX, 13);
                ctx.strokeRect(-5.5 * scaleX, -4, 11 * scaleX, 13);
                if (doorW >= 28) {
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 5.5px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('使用', 0, 2);
                    ctx.fillText('中', 0, 7.5);
                }
                ctx.restore();
            }

            // 5. Stage 1〜2：半開き扉の縁にぬるりと掛かる蒼白い長い指（4本）
            if ((stage >= 1 && gapW > 4 && !isBurstOpen && !isLockedGuard) || (fs === 'win' && stage >= 1)) {
                const edgeX = left + doorW;
                for (let f = 0; f < 4; f++) {
                    const fy = top + 15 + f * 7.2 + Math.sin(t * 0.16 + f) * 0.9;
                    ctx.fillStyle = '#cbd5e1';
                    ctx.strokeStyle = '#334155';
                    ctx.lineWidth = 1.0;
                    ctx.beginPath();
                    ctx.ellipse(edgeX - 1.5, fy, 5.2, 2.1, -0.12, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = '#475569';
                    ctx.beginPath();
                    ctx.arc(edgeX - 5.4, fy - 0.2, 1.1, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // 6. attack / special：鉄扉がバンッと開き、蒼白い異形の腕が前方へ飛び出すビックリ箱ホラー
            if (isBurstOpen) {
                const surge = 10 + Math.abs(Math.sin(t * 0.7)) * 9;
                drawPaleArm(ctx, left + doorW + 4, cy + 4, cx + 16 + surge * 0.5, cy - 5, cx + 26 + surge, cy - 2, 0.72);
            }

            // 7. guard：重厚な鉄閂ロックバー＆金属火花
            if (isLockedGuard) {
                ctx.fillStyle = '#64748b';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 1.4;
                ctx.fillRect(left - 2, cy - 4, w + 4, 8);
                ctx.strokeRect(left - 2, cy - 4, w + 4, 8);
                for (let sp = 0; sp < 4; sp++) {
                    const ang = -0.9 + sp * 0.6 + (t % 3) * 0.15;
                    ctx.strokeStyle = sp % 2 === 0 ? '#fde047' : '#f97316';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(left + w, cy);
                    ctx.lineTo(left + w + Math.cos(ang) * 11, cy + Math.sin(ang) * 11);
                    ctx.stroke();
                }
            }

            // 8. hit / heavyHit：飛び散る100円玉・金属火花・赤錆・黒煙（ポートレート＆本体共通）
            if (isHurt) {
                for (let c = 0; c < 3; c++) {
                    const cxCoin = left - 5 - c * 7 - (t % 6);
                    const cyCoin = top + 10 + c * 14;
                    ctx.fillStyle = '#e2e8f0';
                    ctx.strokeStyle = '#64748b';
                    ctx.lineWidth = 1.0;
                    ctx.beginPath();
                    ctx.ellipse(cxCoin, cyCoin, 3.6, 2.4, c * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }
            }

            ctx.restore();
        },

        /**
         * 縦3段レトロコインロッカー本体の2D描画（足元台座 y = 0 厳密接地・高さ約204px）
         * 中段「404番」扉は state.drawFace() 1回呼び出しに完全委譲（二重描画ゼロ）
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const stage = getHorrorStage(fighter);
            const cs = (fighter && fighter.customState) || {};
            const isSwallowing = (cs.swallowTimer || 0) > 0;

            ctx.save();

            // down / ko：バタンと横倒しになり、全段の扉が開いた空っぽの錆びた鉄箱に戻る
            if (pose === 'ko' || fs === 'down' || fs === 'ko') {
                ctx.translate(-12, -40);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 100);
            } else {
                // 歩行ガタゴト揺れ・しゃがみ沈み込み・攻撃踏み込み傾き・丸呑み暴れ振動
                let offX = 0, offY = 0, tilt = 0;
                if (isSwallowing) {
                    offX = Math.sin(t * 2.8) * 6.5;
                    offY = -Math.abs(Math.cos(t * 2.4)) * 5.0;
                    tilt = Math.sin(t * 2.5) * 0.075;
                } else if (pose === 'walk') {
                    offY = -Math.abs(Math.sin(t * 0.34)) * 6;
                    tilt = Math.sin(t * 0.34) * 0.055;
                } else if (pose === 'crouch') {
                    offY = 16;
                    ctx.scale(1.06, 0.91);
                } else if (fs === 'hit' || fs === 'heavyHit') {
                    const m = fs === 'heavyHit' ? 5.5 : 3.0;
                    offX = -4 + Math.sin(t * 2.9) * m;
                    tilt = -0.09;
                } else if (pose === 'attack') {
                    if (vr === 'special') {
                        tilt = (af >= 9 && af <= 22) ? 0.19 : -0.08;
                        offX = (af >= 9 && af <= 22) ? 12 : -4;
                    } else if (vr === 'fwdHeavy') {
                        tilt = 0.08;
                    }
                } else if (stage >= 1) {
                    offX = Math.sin(t * 1.1) * (stage === 2 ? 1.4 : 0.7);
                }
                ctx.translate(offX, offY);
                ctx.rotate(tilt);
            }

            const cabLeft = -36;
            const cabW = 72;
            const cabTop = -202;
            const cabH = 192;
            const isDeadBox = (pose === 'ko' || fs === 'down' || fs === 'ko');

            // Stage 2（HP30%以下）：ロッカー背面から漂う黒い瘴気オーラ（生存時のみ）
            if (stage >= 2 && !isDeadBox) {
                for (let k = 0; k < 5; k++) {
                    const ang = t * 0.06 + k * 1.25;
                    const mx = Math.cos(ang) * 44;
                    const my = -105 + Math.sin(ang * 1.3) * 58;
                    ctx.fillStyle = 'rgba(15, 7, 28, 0.42)';
                    ctx.beginPath();
                    ctx.arc(mx, my, 15 + (k % 3) * 5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // 1. 背面側の立体側面奥行きベベル（重厚な鉄箱の厚み）
            ctx.fillStyle = '#121d18';
            ctx.strokeStyle = '#090f0c';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(cabLeft, cabTop);
            ctx.lineTo(cabLeft - 11, cabTop + 7);
            ctx.lineTo(cabLeft - 11, -3);
            ctx.lineTo(cabLeft, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 2. 足元スチール台座（y = 0 厳密接地）
            ctx.fillStyle = '#111815';
            ctx.strokeStyle = '#050807';
            ctx.lineWidth = 2.0;
            ctx.fillRect(cabLeft - 2, -11, cabW + 4, 11);
            ctx.strokeRect(cabLeft - 2, -11, cabW + 4, 11);

            // 3. ロッカー外装メイン筐体（深緑くすみ鉄グラデーション）
            const bodyGrad = H.cGrad(ctx, 'lk404_cabinet_main', 'linear', [-38, -204, 38, 0], [
                [0, '#334e43'],
                [0.45, '#243930'],
                [1, '#15231d']
            ]);
            ctx.fillStyle = bodyGrad;
            ctx.strokeStyle = '#0a120e';
            ctx.lineWidth = 2.4;
            ctx.fillRect(cabLeft, cabTop, cabW, cabH);
            ctx.strokeRect(cabLeft, cabTop, cabW, cabH);

            // 天板の庇（コーニス）
            ctx.fillStyle = '#3b594c';
            ctx.strokeStyle = '#0a120e';
            ctx.lineWidth = 1.8;
            ctx.fillRect(cabLeft - 3, cabTop - 5, cabW + 6, 6);
            ctx.strokeRect(cabLeft - 3, cabTop - 5, cabW + 6, 6);

            // 4. 上段ロッカー（403番：y = -196..-138）
            const tierW = 60;
            const tierLeft = -30;
            ctx.fillStyle = isDeadBox ? '#26312d' : '#263d34';
            ctx.strokeStyle = '#0e1713';
            ctx.lineWidth = 1.6;
            ctx.fillRect(tierLeft, -195, tierW, 56);
            ctx.strokeRect(tierLeft, -195, tierW, 56);
            if (!isDeadBox) {
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(tierLeft + 5, -189, 20, 9);
                ctx.fillStyle = '#1e293b';
                ctx.font = '900 7px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('403', tierLeft + 15, -182);
                for (let s = 0; s < 3; s++) {
                    ctx.fillStyle = '#0b120f';
                    ctx.fillRect(tierLeft + 6, -173 + s * 4, 20, 2);
                }
                ctx.fillStyle = '#64748b';
                ctx.fillRect(tierLeft + tierW - 12, -187, 7, 20);
            }

            // 5. 下段ロッカー（405番：y = -71..-14）— lowHeavy『足元ロッカー掴み』でパカッと開いて足首を掴む！
            const isLowGrab = (pose === 'attack' && (vr === 'lowHeavy' || vr === 'lowLight') && af >= 4 && af <= 22);
            ctx.fillStyle = (isDeadBox || isLowGrab) ? (isDeadBox ? '#26312d' : '#050208') : '#21352d';
            ctx.strokeStyle = '#0e1713';
            ctx.lineWidth = 1.6;
            ctx.fillRect(tierLeft, -71, tierW, 57);
            ctx.strokeRect(tierLeft, -71, tierW, 57);

            if (!isDeadBox && !isLowGrab) {
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(tierLeft + 5, -65, 20, 9);
                ctx.fillStyle = '#1e293b';
                ctx.font = '900 7px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('405', tierLeft + 15, -58);
                for (let s = 0; s < 3; s++) {
                    ctx.fillStyle = '#0b120f';
                    ctx.fillRect(tierLeft + 6, -49 + s * 4, 20, 2);
                }
                ctx.fillStyle = '#64748b';
                ctx.fillRect(tierLeft + tierW - 12, -63, 7, 20);
            } else if (isLowGrab) {
                // 最下段の鉄扉が前へ跳ね開き、地面スレスレを蒼白い長い腕が伸びて足首を掴む！
                ctx.fillStyle = '#2a4238';
                ctx.strokeStyle = '#0a120e';
                ctx.fillRect(tierLeft, -71, 14, 57);
                const reach = Math.min(1, (af - 3) / 6) * 148;
                drawPaleArm(ctx, 10, -28, 16 + reach * 0.48, -16, 26 + reach, -12, 0.95);
            }

            // 6. 筐体全体の錆パッチ・塗装ハゲ・金属ひっかき傷（キャッシュ配列で高速描画）
            ctx.fillStyle = 'rgba(124, 45, 18, 0.50)';
            for (let i = 0; i < RUST_PATCHES.length; i++) {
                const rp = RUST_PATCHES[i];
                ctx.beginPath();
                ctx.ellipse(rp.x, rp.y, rp.rx, rp.ry, rp.rot, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.strokeStyle = 'rgba(203, 213, 225, 0.24)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            for (let i = 0; i < SCRATCH_LINES.length; i++) {
                const sl = SCRATCH_LINES[i];
                ctx.moveTo(sl[0], sl[1]);
                ctx.lineTo(sl[2], sl[3]);
            }
            ctx.stroke();

            // 7. 中央「404番」扉＆目玉・指の単一描画呼び出し（x=0, y=-76, scale=1.07 -> 中心 y=-104）
            state.drawFace(ctx, { x: 0, y: -76, scale: 1.07 });

            // 8. 固有攻撃モーション（弱:パタパタ扉残像 / 前＋強:闇からの異様長腕 / 崩:フルスイング鉄扉ドアバン）
            if (pose === 'attack' && !isDeadBox) {
                if (vr === 'light' || vr === 'light2' || vr === 'light3') {
                    const flap = Math.sin(af * 1.85);
                    ctx.save();
                    ctx.fillStyle = 'rgba(46, 71, 61, 0.88)';
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 1.8;
                    const doorExt = 34 + Math.abs(flap) * 52;
                    ctx.beginPath();
                    ctx.moveTo(28, -135);
                    ctx.lineTo(28 + doorExt, -142 + flap * 10);
                    ctx.lineTo(28 + doorExt, -72 + flap * 10);
                    ctx.lineTo(28, -75);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                } else if (vr === 'fwdHeavy' && af >= 5 && af <= 20) {
                    // 扉の奥から異様に長い蒼白い3関節の腕が伸びて引き裂く
                    const ext = af <= 13 ? Math.min(1, (af - 4) / 5) : Math.max(0.2, 1 - (af - 13) / 8);
                    const reach = 45 + ext * 185;
                    drawPaleArm(ctx, 18, -106, 24 + reach * 0.46, -122, 32 + reach, -104, 1.18);
                    // 爪裂きの紅蓮軌跡
                    if (ext > 0.65) {
                        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
                        ctx.lineWidth = 2.6;
                        for (let c = -1; c <= 1; c++) {
                            ctx.beginPath();
                            ctx.moveTo(15 + reach * 0.7, -122 + c * 11);
                            ctx.lineTo(46 + reach, -92 + c * 11);
                            ctx.stroke();
                        }
                    }
                } else if (vr === 'special' && af >= 8 && af <= 24) {
                    // 鉄扉ドアバン：巨大鉄扉フルスイング＋赤黒い衝撃弧
                    const swing = Math.min(1, (af - 7) / 5);
                    ctx.save();
                    ctx.fillStyle = '#294238';
                    ctx.strokeStyle = '#ef4444';
                    ctx.lineWidth = 2.8;
                    ctx.beginPath();
                    ctx.moveTo(26, -182);
                    ctx.lineTo(26 + swing * 96, -172);
                    ctx.lineTo(26 + swing * 96, -26);
                    ctx.lineTo(26, -20);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }
            }

            // 丸呑み揺さぶり中の赤閃光リーク
            if (isSwallowing && (t % 4 < 2)) {
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
                ctx.lineWidth = 3.2;
                ctx.strokeRect(cabLeft - 4, cabTop - 4, cabW + 8, cabH + 4);
            }

            ctx.restore();
        },

        /**
         * 忘れ物飛び道具（傘・片方の靴・謎の黒い袋）＆超必殺『404番へご招待』闇吸引渦の描画
         */
        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            if (effect.kind === 'lostItem') {
                const itemType = (effect.data && effect.data.itemType) || 'umbrella';
                ctx.save();
                ctx.rotate(f * 0.24);

                // まとわりつく黒い瘴気尾
                ctx.fillStyle = 'rgba(15, 10, 28, 0.45)';
                ctx.beginPath();
                ctx.ellipse(-12, 0, 18, 9, 0, 0, Math.PI * 2);
                ctx.fill();

                if (itemType === 'umbrella') {
                    // ボロボロの骨が露出したビニール・黒傘
                    ctx.strokeStyle = '#94a3b8';
                    ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.moveTo(-22, 0); ctx.lineTo(20, 0);
                    ctx.arc(-22, 4, 4, -Math.PI * 0.5, Math.PI * 0.6);
                    ctx.stroke();
                    ctx.fillStyle = '#1e293b';
                    ctx.strokeStyle = '#ef4444';
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.moveTo(18, 0);
                    ctx.lineTo(-8, -13);
                    ctx.lineTo(-3, -4);
                    ctx.lineTo(-10, 0);
                    ctx.lineTo(-3, 5);
                    ctx.lineTo(-8, 13);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                } else if (itemType === 'shoe') {
                    // 泥と錆がついた片方の古い革靴
                    ctx.fillStyle = '#3f2314';
                    ctx.strokeStyle = '#09090b';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.roundRect(-15, -7, 30, 14, 5);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = '#18181b';
                    ctx.fillRect(-15, 4, 31, 4);
                    ctx.strokeStyle = '#cbd5e1';
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.moveTo(-2, -6); ctx.lineTo(4, -2);
                    ctx.moveTo(2, -6);  ctx.lineTo(8, -2);
                    ctx.stroke();
                } else {
                    // 口が縛られた謎の黒い袋（何かが中で蠢く）
                    const pulse = Math.sin(f * 0.6) * 2.2;
                    ctx.fillStyle = '#111827';
                    ctx.strokeStyle = '#dc2626';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.ellipse(0, 2, 16 + pulse, 13 - pulse * 0.5, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    // 結び目
                    ctx.fillStyle = '#1f2937';
                    ctx.beginPath();
                    ctx.moveTo(-4, -9); ctx.lineTo(-9, -17); ctx.lineTo(0, -13); ctx.lineTo(9, -17); ctx.lineTo(4, -9);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();
            } else if (effect.kind === 'vortex404') {
                // 超必殺『404番へご招待』の闇吸引渦
                const maxR = 72;
                ctx.save();
                for (let ring = 4; ring >= 0; ring--) {
                    const r = 14 + ring * 13 + Math.sin(f * 0.4 + ring) * 4;
                    ctx.strokeStyle = ring % 2 === 0 ? 'rgba(220, 38, 38, 0.72)' : 'rgba(15, 6, 30, 0.88)';
                    ctx.lineWidth = 5 - ring * 0.6;
                    ctx.beginPath();
                    ctx.arc(0, 0, Math.min(maxR, r), f * 0.25 + ring, f * 0.25 + ring + Math.PI * 1.45);
                    ctx.stroke();
                }
                ctx.fillStyle = 'rgba(4, 2, 10, 0.92)';
                ctx.beginPath();
                ctx.arc(0, 0, 20, 0, Math.PI * 2);
                ctx.fill();
                drawBloodshotEye(ctx, 2, -2, 6.2, 1.5, 0, true);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            if (moveKey === 'heavy') {
                const idx = ((fighter.attackSerial || 0) + (fighter.animTime || 0)) % LOST_ITEMS.length;
                const itemType = LOST_ITEMS[idx];
                const labels = { umbrella: '☂️ 呪いの破れ傘', shoe: '👞 片方の古靴', blackBag: '🗑️ 謎の黒袋' };
                battleCtx.spawnProjectile({
                    kind: 'lostItem',
                    delayFrames: 6,
                    y: fighter.y - 106,
                    speed: 12.2,
                    vy: -1.4,
                    gravity: 0.08,
                    radius: 38,
                    hitHeight: 115,
                    damage: 116,
                    hitLevel: 'high',
                    data: { itemType },
                    onHit(owner, target, ctx2) {
                        ctx2.spawnHitSparks(target.x, target.y - 95, '#ef4444', 14);
                        ctx2.spawnCallout(`${labels[itemType]}直撃!!`, target.x, target.y - 175, '#fca5a5');
                    }
                });
            } else if (moveKey === 'lowHeavy') {
                battleCtx.spawnCallout('🖐️ 足元ロッカー掴み!!', fighter.x + fighter.facing * 60, fighter.y - 45, '#cbd5e1');
            } else if (moveKey === 'super') {
                fighter.customState.superPhase = 'suction';
                fighter.customState.superTimer = 0;
                fighter.customState.swallowTimer = 0;
                fighter.customState.swallowedTarget = null;
                battleCtx.spawnEffect({
                    kind: 'vortex404',
                    x: fighter.x + fighter.facing * 76,
                    y: fighter.y - 104,
                    life: 20,
                    facing: fighter.facing
                });
                battleCtx.spawnCallout('🚪👁️ 404番へご招待…!!', fighter.x, fighter.y - 220, '#ef4444');
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            // 被弾時：金属火花・錆・古い100円玉・黒い煙が後方へ飛び散る
            const back = -(fighter.facing || 1);
            const colors = ['#fde047', '#9a3412', '#e2e8f0', '#18181b'];
            for (let i = 0; i < 8; i++) {
                battleCtx.pushParticle({
                    x: fighter.x + back * 14,
                    y: fighter.y - 80 - (i % 4) * 24,
                    vx: back * (3.2 + (i % 4) * 1.6),
                    vy: -2.5 - (i % 3) * 1.4,
                    color: colors[i % colors.length],
                    size: i % 4 === 2 ? 4.4 : 3.4,
                    life: 18
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState;
            const opp = battleCtx.opponent;

            // HP段階変化の告知演出
            const stg = getHorrorStage(fighter);
            if (cs.lastStage === undefined) cs.lastStage = stg;
            if (stg > cs.lastStage && battleCtx.gameState === 'playing') {
                if (stg === 1) {
                    battleCtx.spawnCallout('🚪…ｷｨｨ… (404番・半開き)', fighter.x, fighter.y - 218, '#fda4af');
                } else if (stg === 2) {
                    battleCtx.spawnCallout('👁️‍🗨️ 404番・暴走開放!!', fighter.x, fighter.y - 222, '#ef4444');
                }
            }
            cs.lastStage = stg;

            // 超必殺『404番へご招待』：吸引 → ロッカー内部へ丸呑み揺さぶり → 吐き出し大爆発
            if (cs.superPhase === 'suction') {
                cs.superTimer = (cs.superTimer || 0) + 1;
                if (opp && opp.hp > 0 && opp.state !== 'ko' && opp.id !== 'matron') {
                    const dist = Math.abs(opp.x - fighter.x);
                    if (dist < 340) {
                        opp.x += Math.sign(fighter.x + fighter.facing * 52 - opp.x) * 9.5;
                    }
                    if (cs.superTimer >= 10 && dist <= 305 && (opp.invincibleTimer || 0) <= 0) {
                        cs.superPhase = 'swallowing';
                        cs.swallowTimer = 36;
                        cs.swallowedTarget = opp;
                        fighter.hasHit = true;
                        opp._swallowedTimer = 37;
                        opp.freezeTimer = 38;
                        opp.vx = 0;
                        opp.vy = 0;
                        opp.x = fighter.x + fighter.facing * 12;
                        opp.y = battleCtx.GROUND_Y;
                        battleCtx.shakeScreen(12, 8);
                        battleCtx.spawnHitSparks(fighter.x + fighter.facing * 26, fighter.y - 104, '#ef4444', 18);
                        battleCtx.spawnCallout('🚪💥 ガチャン!!【404番・丸呑み密室】', fighter.x, fighter.y - 225, '#f43f5e');
                        return;
                    }
                }
                if (cs.superTimer >= 24) {
                    cs.superPhase = null;
                }
            } else if (cs.superPhase === 'swallowing') {
                const target = cs.swallowedTarget;
                if (!target || target.state === 'ko') {
                    cs.superPhase = null;
                    cs.swallowTimer = 0;
                    if (target) target._swallowedTimer = 0;
                    return;
                }
                cs.swallowTimer--;
                target._swallowedTimer = Math.max(1, cs.swallowTimer + 1);
                target.freezeTimer = Math.max(1, cs.swallowTimer + 2);
                target.x = fighter.x + fighter.facing * 10;

                // 内部でガタガタ揺さぶり＋赤閃光＆悲鳴エフェクト4連撃
                if (cs.swallowTimer === 28 || cs.swallowTimer === 20 || cs.swallowTimer === 12) {
                    battleCtx.shakeScreen(7, 8);
                    battleCtx.spawnHitSparks(fighter.x, fighter.y - 106, '#dc2626', 12);
                    const screams = ['ｶﾞﾀｶﾞﾀｶﾞﾀｶﾞﾀ!!', 'ｷﾞｬｧｧｧ…!!', '開けてくれぇ!!'];
                    const sIdx = cs.swallowTimer === 28 ? 0 : (cs.swallowTimer === 20 ? 1 : 2);
                    battleCtx.spawnCallout(`💢 ${screams[sIdx]}`, fighter.x, fighter.y - 216, '#fca5a5');
                    battleCtx.resolveHit(target, {
                        name: '404番・密室揺さぶり',
                        variant: 'super',
                        baseType: 'super',
                        damage: 45,
                        hitstun: 16,
                        pushback: 2,
                        meterGain: 0,
                        hitLevel: 'mid',
                        isSuper: false,
                        isSuperIntermediate: true,
                        causesKnockdown: false
                    });
                    target._swallowedTimer = Math.max(1, cs.swallowTimer + 1);
                    target.freezeTimer = Math.max(1, cs.swallowTimer + 2);
                    target.x = fighter.x + fighter.facing * 10;
                }

                // フィニッシュ：扉全開で外へ勢いよく吐き出し大ダメージ！
                if (cs.swallowTimer <= 0) {
                    cs.superPhase = null;
                    cs.swallowedTarget = null;
                    target._swallowedTimer = 0;
                    target.freezeTimer = 0;
                    target.x = Math.max(battleCtx.STAGE_LEFT + 10, Math.min(battleCtx.STAGE_RIGHT - 10, fighter.x + fighter.facing * 82));
                    battleCtx.flashScreen('#ef4444', 9);
                    battleCtx.shakeScreen(18, 15);
                    battleCtx.spawnImpactRing(target.x, target.y - 100, '#ef4444', '#fde047', 148, 7, 18);
                    battleCtx.spawnCallout('🚪🤮 404番・強制排出!!', fighter.x, fighter.y - 225, '#fde047');
                    battleCtx.resolveHit(target, {
                        name: '404番へご招待',
                        variant: 'super',
                        baseType: 'super',
                        damage: 190,
                        hitstun: 38,
                        pushback: 30,
                        launchVy: -11.5,
                        meterGain: 0,
                        hitLevel: 'mid',
                        isSuper: true,
                        causesKnockdown: true
                    });
                }
            }
        }
    });
})();
