'use strict';
/**
 * 新プレイアブルキャラクター2：終末の堕天使「アザゼル」(azazel)
 * - ドラゴン・魔王と並ぶ威圧感のダークファンタジー裏ボス（白銀×黒鉄×燻し金の装飾甲冑＋6枚翼＋幾何学光輪）
 * - HP50%以下で黄金の仮面が砕け散り「多眼覚醒（フェーズ2）」へ移行（光輪＆全技エフェクトが黄金→深紅へ変質＋攻撃力1.15倍）
 * - 練習モードのHP切替（100% / 30% / 10%）にもリアルタイム連動、仮面＆多眼描画は drawFace 1か所のみ（二重描画ゼロ）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    function isAwakened(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.5005;
    }

    function getThemePalette(awakened) {
        return awakened
            ? {
                main: '#e11d48',
                bright: '#fda4af',
                core: '#fff1f2',
                dark: '#881337',
                glow: 'rgba(225, 29, 72, 0.48)'
            }
            : {
                main: '#f59e0b',
                bright: '#fef08a',
                core: '#ffffff',
                dark: '#92400e',
                glow: 'rgba(245, 158, 11, 0.44)'
            };
    }

    // 幾何学多重リング光輪（ヘイロー）描画
    function drawGeometricHalo(ctx, cx, cy, radius, rot, pal, broken, flare) {
        ctx.save();
        ctx.translate(cx, cy);
        const r = radius * (flare ? 1.24 : 1.0);

        if (broken) {
            // down / ko：砕け散った光輪の破片アーク
            ctx.strokeStyle = pal.main;
            ctx.lineWidth = 2.0;
            for (let i = 0; i < 5; i++) {
                const a = i * 1.25 + 0.3;
                ctx.save();
                ctx.translate(Math.cos(a) * 10, Math.sin(a) * 8 + 6);
                ctx.rotate(0.25 * (i % 2 === 0 ? 1 : -1));
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.85, a, a + 0.55);
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
            return;
        }

        // 外周発光オーラ
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(rot);

        // 外輪＆内輪
        ctx.strokeStyle = pal.bright;
        ctx.lineWidth = flare ? 3.0 : 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = pal.main;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
        ctx.stroke();

        // 幾何学八芒星（2つの回転正方形）＋古代紋様ティック
        for (let sq = 0; sq < 2; sq++) {
            ctx.save();
            ctx.rotate(sq * (Math.PI / 4));
            const s = r * 0.52;
            ctx.strokeStyle = sq === 0 ? pal.bright : pal.main;
            ctx.lineWidth = 1.35;
            ctx.strokeRect(-s, -s, s * 2, s * 2);
            ctx.restore();
        }

        ctx.strokeStyle = pal.core;
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r * 0.76, Math.sin(ang) * r * 0.76);
            ctx.lineTo(Math.cos(ang) * r * 1.08, Math.sin(ang) * r * 1.08);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 片翼1枚（羽根の束感と多層シェーディング）を描画
    function drawFeatheredWing(ctx, ox, oy, angle, span, tier, sideSign, broken) {
        // tier 0: 上段＝純白, tier 1: 中段＝銀灰, tier 2: 下段＝焦げた漆黒
        const palettes = [
            { base: '#f8fafc', mid: '#e2e8f0', tip: '#cbd5e1', stroke: '#64748b' },
            { base: '#cbd5e1', mid: '#94a3b8', tip: '#475569', stroke: '#1e293b' },
            { base: '#27272a', mid: '#18181b', tip: '#09090b', stroke: '#450a0a' }
        ];
        const wp = palettes[tier];

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sideSign, 1);
        ctx.rotate(broken ? (0.88 + tier * 0.16) : angle);

        // 翼骨格ベース膜
        ctx.fillStyle = wp.mid;
        ctx.strokeStyle = wp.stroke;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(span * 0.48, -22, span, -8);
        ctx.quadraticCurveTo(span * 0.65, 16, 0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 重なり合う6本の風切羽束
        const plumes = 6;
        for (let i = 0; i < plumes; i++) {
            const ratio = i / (plumes - 1);
            const px = span * (0.24 + ratio * 0.74);
            const py = -12 + ratio * 7;
            const len = (24 - ratio * 5) * (tier === 0 ? 1.12 : 0.96);
            ctx.fillStyle = i % 2 === 0 ? wp.base : wp.tip;
            ctx.strokeStyle = wp.stroke;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(px - 6, py);
            ctx.lineTo(px + len * 0.42, py + len);
            ctx.lineTo(px - 3, py + len * 0.86);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 下段漆黒翼の焦げた残り火エッジ
            if (tier === 2 && i >= 2) {
                ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
                ctx.beginPath();
                ctx.arc(px + len * 0.35, py + len * 0.92, 1.4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    function drawAwakenedEye(ctx, x, y, rx, ry, pal, flare) {
        ctx.fillStyle = '#18040a';
        ctx.strokeStyle = pal.main;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(x + 0.35, y, Math.min(rx, ry) * 0.64, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = flare ? '#ffffff' : '#7f1d1d';
        ctx.beginPath();
        ctx.ellipse(x + 0.4, y, Math.max(0.55, rx * 0.18), ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        if (flare) {
            ctx.strokeStyle = pal.bright;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(x - rx * 1.5, y); ctx.lineTo(x + rx * 1.5, y);
            ctx.moveTo(x, y - ry * 1.6); ctx.lineTo(x, y + ry * 1.6);
            ctx.stroke();
        }
    }

    window.BABCharRegistry.register({
        id: 'azazel',
        name: 'アザゼル',
        title: '終末の堕天使',
        type: '裏ボス・覚醒型',
        color: '#fbbf24',
        subColor: '#e11d48',
        cardColorClass: 'text-amber-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（魔王撃破時）で解放',
        rumorHint: '魔王を究極の一撃で葬るか、一度も倒れず辿り着いた者の前に終末の堕天使が舞い降りるらしい…',
        desc: '6枚翼・HP半減で仮面崩壊覚醒',
        summary: '純白〜漆黒の6枚翼と幾何学光輪を纏う裏ボス。HP50%以下で黄金の仮面が砕け散り『多眼覚醒（フェーズ2）』へ移行、光輪と全攻撃が黄金から紅蓮へ変質し攻撃力が1.15倍に強化！',

        headRx: 20,
        headRy: 24,
        portraitScale: 0.64,
        portraitOffsetX: -0.5,

        stats: {
            hp: 1480,
            atk: 1.24,
            speed: 6.7,
            mtr: 1.12,
            jumpVy: -17.6,
            hpStep: 115,
            atkStep: 9,
            mtrStep: 9,
            isGiant: true
        },

        moves: {
            light: {
                name: '断罪の光刃',
                cmd: '弱',
                attr: 'high',
                damage: 60,
                range: 208,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 6.5, hitstun: 16, pushback: 10
            },
            light2: {
                name: '断罪の光刃・二連',
                attr: 'high',
                damage: 58,
                range: 220,
                startup: 3, active: 6, recovery: 6
            },
            light3: {
                name: '断罪の十字光刃',
                attr: 'high',
                damage: 82,
                range: 238,
                startup: 5, active: 6, recovery: 11,
                knockdown: true
            },
            comboHeavy: {
                name: '裁きの聖魔大光斬',
                attr: 'mid',
                damage: 132,
                range: 262,
                startup: 7, active: 8, recovery: 13,
                knockdown: true
            },
            heavy: {
                name: '堕天の羽根嵐',
                cmd: '強',
                attr: 'high',
                damage: 124,
                range: 255,
                startup: 7, active: 8, recovery: 11,
                lungeSpeed: 1.8, hitstun: 22, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '刹那の瞬移斬り',
                cmd: '→＋強',
                attr: 'mid',
                damage: 136,
                range: 286,
                startup: 7, active: 8, recovery: 14,
                lungeSpeed: 16.0, hitstun: 24, pushback: 18,
                knockdown: false
            },
            lowHeavy: {
                name: '天罰の光柱',
                cmd: '↓＋強',
                attr: 'low',
                damage: 122,
                range: 295,
                startup: 9, active: 9, recovery: 17,
                lungeSpeed: 1.2, hitstun: 25, pushback: 14,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '光輪ブレイク',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 156,
                range: 268,
                startup: 11, active: 11, recovery: 13,
                lungeSpeed: 7.4, hitstun: 28, pushback: 22,
                knockdown: true
            },
            super: {
                name: '終末の審判',
                cmd: '超必殺ボタン（ゲージMAX）',
                attr: 'super',
                damage: 345,
                range: 460,
                startup: 5, active: 38, recovery: 14,
                lungeSpeed: 0, hitstun: 40, pushback: 28,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        /**
         * 単一描画（Single Source of Truth）：
         * - HP > 50%：精巧な黄金の仮面＋スリットから覗く鋭い金色の眼光
         * - HP <= 50%：彫りの深い冷酷で神々しい素顔＋額と両頬が開眼した6眼の「多眼覚醒フェイス」
         * 本体頭部とHP横ポートレート・タイトル・超必殺カットインすべてでこの1関数のみを使用（二重描画厳禁）
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 20;
            const ry = headInfo.headRy || 24;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const awakened = isAwakened(fighter);
            const pal = getThemePalette(awakened);
            const isFlare = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();

            // ポートレート時にも背後に小さく光輪を覗かせ、HP50%以下の黄金→深紅変化を直感的に連動表示
            if (headInfo.isPortrait) {
                drawGeometricHalo(ctx, hx - 2, hy - 2, 24, t * (awakened ? 0.08 : 0.025), pal, isDead, isFlare);
            }

            // 1. 後ろ髪（白銀の長髪）
            const hairGrad = H.cGrad(ctx, 'azazel_silver_hair', 'linear', [-22, -52, 22, 12], [
                [0, '#ffffff'],
                [0.5, '#cbd5e1'],
                [1, '#64748b']
            ]);
            ctx.fillStyle = hairGrad;
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(hx - rx - 3, hy - 8);
            ctx.quadraticCurveTo(hx - rx - 5, hy - ry - 9, hx, hy - ry - 7);
            ctx.quadraticCurveTo(hx + rx + 5, hy - ry - 7, hx + rx + 3, hy - 6);
            ctx.lineTo(hx + rx + 5, hy + ry + 7);
            ctx.lineTo(hx - rx - 6, hy + ry + 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 2. 首＆黒鉄の襟甲冑
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(hx - 7.5, hy + ry - 4, 15, 13);
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(hx - 12, hy + ry + 2);
            ctx.lineTo(hx + 13, hy + ry + 2);
            ctx.lineTo(hx + 10, hy + ry + 12);
            ctx.lineTo(hx - 10, hy + ry + 12);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 3. 彫りの深い神々しい素顔ベース輪郭
            const skinGrad = H.cGrad(ctx, 'azazel_divine_skin', 'linear', [-18, -48, 20, 4], [
                [0, '#f8fafc'],
                [0.58, '#e2e8f0'],
                [1, '#94a3b8']
            ]);
            ctx.fillStyle = skinGrad;
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(hx - rx + 2, hy - 10);
            ctx.quadraticCurveTo(hx - rx + 1, hy - ry, hx + 1, hy - ry);
            ctx.quadraticCurveTo(hx + rx, hy - ry, hx + rx, hy - 8);
            ctx.lineTo(hx + rx - 2, hy + 8);
            ctx.quadraticCurveTo(hx + 10, hy + ry, hx + 2, hy + ry + 1);
            ctx.quadraticCurveTo(hx - 9, hy + ry - 1, hx - rx + 3, hy + 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            if (!awakened) {
                // ===== フェーズ1（HP > 50%）：精巧な黄金の仮面 =====
                // 仮面の下からわずかに覗く冷徹な口元
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(hx - 2.5, hy + 15);
                ctx.lineTo(hx + 6.5, hy + (isFlare ? 16.2 : 14.8));
                ctx.stroke();

                // 黄金仮面の多層メタリック本体（顔上部〜鼻梁〜頬骨を覆う）
                const maskGrad = H.cGrad(ctx, 'azazel_gold_mask', 'linear', [-20, -48, 22, -6], [
                    [0, '#fef9c3'],
                    [0.35, '#facc15'],
                    [0.72, '#b45309'],
                    [1, '#78350f']
                ]);
                ctx.fillStyle = maskGrad;
                ctx.strokeStyle = '#451a03';
                ctx.lineWidth = 1.7;
                ctx.beginPath();
                ctx.moveTo(hx - rx + 1, hy - 14);
                ctx.lineTo(hx - 9, hy - ry - 4);
                ctx.lineTo(hx + 2, hy - ry - 8); // 額の冠尖り
                ctx.lineTo(hx + 12, hy - ry - 4);
                ctx.lineTo(hx + rx + 1, hy - 13);
                ctx.lineTo(hx + rx - 1, hy + 5);
                ctx.lineTo(hx + 8, hy + 11);
                ctx.lineTo(hx + 2.5, hy + 7);
                ctx.lineTo(hx - 5, hy + 11);
                ctx.lineTo(hx - rx + 2, hy + 4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 仮面中央の彫金稜線＆古代額紋章
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(hx + 2, hy - ry - 5);
                ctx.lineTo(hx + 2.5, hy + 6);
                ctx.moveTo(hx - 6, hy - 13);
                ctx.lineTo(hx + 2, hy - 18);
                ctx.lineTo(hx + 10, hy - 13);
                ctx.stroke();

                // 仮面の鋭いアイスリット＆奥から覗く金色の眼光
                const slitPositions = [
                    { x1: hx - 11.5, y1: hy - 4.5, x2: hx - 2.0, y2: hy - 2.2, ex: hx - 6.2, ey: hy - 3.3 },
                    { x1: hx + 5.0,  y1: hy - 2.2, x2: hx + 15.0, y2: hy - 4.8, ex: hx + 10.2, ey: hy - 3.4 }
                ];
                for (let i = 0; i < slitPositions.length; i++) {
                    const s = slitPositions[i];
                    ctx.fillStyle = '#09090b';
                    ctx.beginPath();
                    ctx.moveTo(s.x1, s.y1);
                    ctx.lineTo(s.x2, s.y2 - 1.8);
                    ctx.lineTo(s.x2, s.y2 + 1.8);
                    ctx.lineTo(s.x1, s.y1 + 1.6);
                    ctx.closePath();
                    ctx.fill();

                    if (!isDead) {
                        ctx.fillStyle = isFlare ? '#ffffff' : '#fde047';
                        ctx.beginPath();
                        ctx.arc(s.ex, s.ey, isFlare ? 2.1 : 1.5, 0, Math.PI * 2);
                        ctx.fill();
                        if (isFlare) {
                            ctx.strokeStyle = '#fde047';
                            ctx.lineWidth = 1.2;
                            ctx.beginPath();
                            ctx.moveTo(s.ex - 6, s.ey); ctx.lineTo(s.ex + 6, s.ey);
                            ctx.moveTo(s.ex, s.ey - 5); ctx.lineTo(s.ex, s.ey + 5);
                            ctx.stroke();
                        }
                    }
                }
            } else {
                // ===== フェーズ2（HP <= 50%）：仮面崩壊・多眼覚醒素顔 =====
                // 彫りの深い鼻筋と冷酷な眉
                ctx.strokeStyle = '#64748b';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(hx + 2.5, hy - 5);
                ctx.lineTo(hx + 4.4, hy + 4.2);
                ctx.lineTo(hx + 1.8, hy + 5.2);
                ctx.stroke();

                // 口（攻撃・被弾・通常の表情変化）
                const my = hy + 12.5;
                if (isFlare || isHurt) {
                    ctx.fillStyle = '#4c0519';
                    ctx.strokeStyle = '#1e293b';
                    ctx.lineWidth = 1.3;
                    ctx.beginPath();
                    ctx.ellipse(hx + 2.2, my, 4.5, isHurt ? 3.2 : 2.6, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = '#334155';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(hx - 2.4, my);
                    ctx.quadraticCurveTo(hx + 2.4, my + (fs === 'win' ? 1.8 : -0.4), hx + 7.2, my - 0.3);
                    ctx.stroke();
                }

                // 6つの覚醒多眼（主眼2 ＋ 額2 ＋ 両頬2）— 単一パス描画
                const eyeSpecs = [
                    { x: hx - 6.0, y: hy - 3.5, rx: 4.1, ry: isHurt ? 3.2 : 2.5 }, // 左主眼
                    { x: hx + 9.4, y: hy - 3.5, rx: 4.1, ry: isHurt ? 3.2 : 2.5 }, // 右主眼
                    { x: hx - 3.5, y: hy - 11.5, rx: 2.8, ry: 1.8 },               // 額・左副眼
                    { x: hx + 7.2, y: hy - 11.5, rx: 2.8, ry: 1.8 },               // 額・右副眼
                    { x: hx - 7.4, y: hy + 3.8,  rx: 2.6, ry: 1.6 },               // 左頬・副眼
                    { x: hx + 10.6, y: hy + 3.8, rx: 2.6, ry: 1.6 }                // 右頬・副眼
                ];
                for (let e = 0; e < eyeSpecs.length; e++) {
                    const es = eyeSpecs[e];
                    if (isDead) {
                        ctx.strokeStyle = '#475569';
                        ctx.lineWidth = 1.3;
                        ctx.beginPath();
                        ctx.moveTo(es.x - es.rx, es.y);
                        ctx.lineTo(es.x + es.rx, es.y);
                        ctx.stroke();
                    } else {
                        drawAwakenedEye(ctx, es.x, es.y, es.rx, es.ry, pal, isFlare);
                    }
                }
            }

            // 4. サイドに流れる白銀の前髪束（仮面・素顔の輪郭を美しく縁取る）
            ctx.fillStyle = '#f1f5f9';
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(hx - rx, hy - 12);
            ctx.quadraticCurveTo(hx - rx + 3, hy - ry - 4, hx - 2, hy - ry + 2);
            ctx.quadraticCurveTo(hx - 12, hy - 16, hx - rx + 1, hy + 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(hx + rx, hy - 12);
            ctx.quadraticCurveTo(hx + rx - 2, hy - ry - 4, hx + 6, hy - ry + 2);
            ctx.quadraticCurveTo(hx + 15, hy - 15, hx + rx, hy + 4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.restore();
        },

        /**
         * 魔王級の重厚ダークファンタジー甲冑＋6枚翼＋幾何学光輪の2D描画
         * 足裏 y = 0 厳密接地・スケール 1.54 倍で迫力ある裏ボスプロポーション
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const awakened = isAwakened(fighter);
            const pal = getThemePalette(awakened);
            const isDead = (pose === 'ko' || fs === 'down' || fs === 'ko');
            const isFlare = (fs === 'attack' || fs === 'special');
            const isSuper = (pose === 'attack' && state.attackType === 'super');

            ctx.save();
            ctx.scale(1.54, 1.54);

            // 超必殺『終末の審判』発動中は神々しく宙へ浮上！
            const superHoverY = isSuper
                ? -(af <= 10 ? (af / 10) * 44 : (af <= 32 ? 44 : Math.max(0, (1 - (af - 32) / 10) * 44)))
                : 0;
            const breath = Math.sin(t * 0.08) * 2.2;

            let hipX = 0;
            let hipY = -94 + breath * 0.45 + superHoverY;
            let torsoLean = 0.05;
            let lFootX = -19, lFootY = -5 + superHoverY * 0.85;
            let rFootX = 21,  rFootY = -5 + superHoverY * 0.85;
            let lHandX = -22, lHandY = -130 + breath + superHoverY;
            let rHandX = 32,  rHandY = -134 + breath + superHoverY;

            // 刹那の瞬移斬り：残像シルエットを背後に描画
            if (pose === 'attack' && vr === 'fwdHeavy' && af >= 3 && af <= 16) {
                for (let g = 1; g <= 2; g++) {
                    ctx.save();
                    ctx.globalAlpha = 0.26 / g;
                    ctx.fillStyle = pal.main;
                    ctx.beginPath();
                    ctx.ellipse(-g * 34, hipY - 26, 22, 68, 0.14, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            if (isDead) {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 92);
            } else if (pose === 'walk') {
                const cyc = t * 0.22;
                lFootX = -10 + Math.sin(cyc) * 22;
                rFootX = 12 - Math.sin(cyc) * 22;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 8;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 8;
            } else if (pose === 'crouch') {
                hipY = -70;
                torsoLean = 0.16;
            } else if (fs === 'hit' || fs === 'heavyHit') {
                torsoLean = -0.22;
                hipX = -6;
            } else if (pose === 'attack') {
                if (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy' || vr === 'fwdHeavy') {
                    const ext = (af >= 3 && af <= 14) ? 1 : 0.3;
                    torsoLean = 0.24 * ext;
                    rHandX = 34 + ext * 52;
                    rHandY = -136 + superHoverY;
                } else if (vr === 'heavy' || isSuper) {
                    // 翼と両腕を大きく広げる神々しい詠唱姿勢
                    torsoLean = -0.06;
                    lHandX = -42; lHandY = -152 + superHoverY;
                    rHandX = 48;  rHandY = -154 + superHoverY;
                } else if (vr === 'lowHeavy') {
                    torsoLean = 0.10;
                    rHandX = 38; rHandY = -158;
                } else if (vr === 'special') {
                    torsoLean = 0.26;
                    lHandX = 36; lHandY = -136;
                    rHandX = 54; rHandY = -132;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 60;
            const shY = hipY - cosT * 60;

            // 1. 背後の幾何学多重光輪（通常:黄金ゆっくり回転 / 覚醒:深紅高速回転 / KO:粉砕）
            const haloRot = t * (awakened ? 0.085 : 0.024);
            drawGeometricHalo(ctx, shX - 6, shY - 22, isSuper ? 56 : 42, haloRot, pal, isDead, isFlare || isSuper);

            // 2. 6枚の巨大な翼（左右3対：上段＝純白、中段＝銀灰、下段＝炭化漆黒）
            const flapBase = Math.sin(t * (awakened ? 0.13 : 0.085)) * 0.12;
            const spreadBoost = (isSuper || vr === 'heavy') ? 26 : (isFlare ? 10 : 0);
            const wingSpecs = [
                { tier: 0, oy: shY - 12, ang: -0.46 + flapBase,        span: 86 + spreadBoost },
                { tier: 1, oy: shY + 4,  ang: -0.10 + flapBase * 0.85, span: 78 + spreadBoost * 0.85 },
                { tier: 2, oy: shY + 20, ang:  0.28 + flapBase * 0.7,  span: 70 + spreadBoost * 0.7 }
            ];
            for (let w = 0; w < wingSpecs.length; w++) {
                const ws = wingSpecs[w];
                drawFeatheredWing(ctx, shX - 10, ws.oy, ws.ang, ws.span, ws.tier, -1, isDead);
                drawFeatheredWing(ctx, shX + 6,  ws.oy, ws.ang - 0.08, ws.span * 0.92, ws.tier, 1, isDead);
            }

            // 3. 裾が焦げて風になびく純白×漆黒マント・腰布
            const sway = Math.sin(t * 0.11) * 6;
            const mantleGrad = H.cGrad(ctx, 'azazel_mantle', 'linear', [-45, -145, 25, -4], [
                [0, '#f8fafc'],
                [0.58, '#94a3b8'],
                [0.85, '#18181b'],
                [1, '#09090b']
            ]);
            ctx.fillStyle = mantleGrad;
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(shX - 18, shY + 4);
            ctx.quadraticCurveTo(-48 + sway, hipY, -54 + sway * 1.3, -6 + superHoverY);
            ctx.lineTo(-30 + sway, -14 + superHoverY);
            ctx.lineTo(-14 + sway * 0.6, -5 + superHoverY);
            ctx.lineTo(12, hipY + 4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 4. 後ろ腕（黒鉄×白銀篭手）
            const drawArmoredArm = (sx, sy, hx, hy, isFront) => {
                const elb = H.solveIK(sx, sy, hx, hy, 33, 33, 1, 'arm');
                H.drawRoundedLimb(ctx, sx, sy, elb.jx, elb.jy, 11.5, 9.5, isFront ? '#334155' : '#1e293b', '#09090b');
                H.drawRoundedLimb(ctx, elb.jx, elb.jy, hx, hy, 9.5, 7.5, isFront ? '#e2e8f0' : '#94a3b8', '#1e293b');
                // 燻し金の肩甲冑（ポールドロン）
                ctx.fillStyle = isFront ? '#f8fafc' : '#cbd5e1';
                ctx.strokeStyle = '#b45309';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(sx - 13, sy + 2);
                ctx.quadraticCurveTo(sx, sy - 14, sx + 15, sy - 2);
                ctx.lineTo(sx + 10, sy + 10);
                ctx.lineTo(sx - 10, sy + 8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            };
            drawArmoredArm(shX - 15, shY + 5, lHandX, lHandY, false);

            // 5. 脚甲冑（グリーヴ・サバトン：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 47, 45, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 47, 45, 1, 'leg');
            const drawArmoredLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
                H.drawRoundedLimb(ctx, hx, hy, kx, ky, 13.5, 10.5, '#18181b', '#09090b');
                H.drawRoundedLimb(ctx, kx, ky, fx, fy, 10.8, 8.2, isFront ? '#e2e8f0' : '#94a3b8', '#1e293b');
                // 膝の黄金装飾当て
                ctx.fillStyle = '#d97706';
                ctx.beginPath();
                ctx.moveTo(kx, ky - 6); ctx.lineTo(kx + 5, ky); ctx.lineTo(kx, ky + 6); ctx.lineTo(kx - 4, ky);
                ctx.closePath();
                ctx.fill();
                // 鉄靴サバトン（fy = -5 のとき下端 fy + 5 = 0）
                ctx.fillStyle = isFront ? '#cbd5e1' : '#64748b';
                ctx.strokeStyle = '#92400e';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(fx - 8, fy - 4);
                ctx.lineTo(fx + 18, fy - 2);
                ctx.lineTo(fx + 22, fy + 5);
                ctx.lineTo(fx - 9, fy + 5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            };
            drawArmoredLeg(hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
            drawArmoredLeg(hipX + 10, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

            // 6. 胸甲冑（白銀×黒鉄×燻し金レリーフ）＆頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 腰垂れ（純白＆焦げ黒の前垂れ布＋金縁草摺）
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-9, -4); ctx.lineTo(10, -4); ctx.lineTo(13, 34); ctx.lineTo(-1, 42); ctx.lineTo(-12, 33);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#18181b';
            ctx.fillRect(-10, 26, 21, 12);

            const armorGrad = H.cGrad(ctx, 'azazel_cuirass', 'linear', [-22, -68, 22, 0], [
                [0, '#f8fafc'],
                [0.48, '#cbd5e1'],
                [1, '#1e293b']
            ]);
            ctx.fillStyle = armorGrad;
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-22, -64);
            ctx.quadraticCurveTo(0, -71, 22, -64);
            ctx.lineTo(16, -2);
            ctx.lineTo(-16, -2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 胸部中央の聖魔コア宝玉（覚醒で黄金→深紅へ変化）
            ctx.fillStyle = pal.main;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(2, -55); ctx.lineTo(8, -45); ctx.lineTo(2, -35); ctx.lineTo(-4, -45);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 顔・仮面／多眼覚醒素顔の単一描画（二重描画ゼロ）
            state.drawFace(ctx, { x: 2, y: -70, scale: 0.96 });
            ctx.restore();

            // 7. 前腕＋武器エフェクト（弱・突進：断罪の光刃 / 崩：前方巨大光輪 / ガード：幾何学聖盾魔法陣）
            drawArmoredArm(shX + 15, shY + 5, rHandX, rHandY, true);

            if (!isDead && pose === 'attack' && (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy' || vr === 'fwdHeavy')) {
                // 手元から生み出す光の短剣・大光刃
                const bladeLen = (vr === 'comboHeavy' || vr === 'fwdHeavy') ? 68 : 44;
                ctx.save();
                ctx.translate(rHandX, rHandY);
                ctx.rotate(vr === 'light2' ? -0.25 : 0.12);
                ctx.fillStyle = pal.core;
                ctx.strokeStyle = pal.main;
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(-4, -4);
                ctx.lineTo(bladeLen, 0);
                ctx.lineTo(-4, 5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            } else if (!isDead && pose === 'attack' && vr === 'special' && af >= 7 && af <= 24) {
                // 光輪ブレイク：前方へ巨大展開する幾何学光輪
                drawGeometricHalo(ctx, rHandX + 34, rHandY + 12, 46, t * 0.22, pal, false, true);
            } else if (!isDead && fs === 'guard') {
                // ガード時：前方に幾何学光の魔法陣（聖盾）を展開
                drawGeometricHalo(ctx, 36, hipY - 22, 36, -t * 0.09, pal, false, false);
            }

            // normal / win：周囲に静かに舞う光粒子と微細な羽根、down / ko：降り注ぐ白い羽根と黒い灰
            const moteCount = isDead ? 7 : ((fs === 'normal' || fs === 'win') ? 4 : 0);
            for (let m = 0; m < moteCount; m++) {
                const mx = -42 + ((m * 29 + t * (isDead ? 0.3 : 0.4)) % 92);
                const my = isDead
                    ? (-120 + ((t * 1.1 + m * 22) % 115))
                    : (-35 - ((t * 0.45 + m * 37) % 130));
                ctx.fillStyle = isDead ? (m % 2 === 0 ? '#f8fafc' : '#27272a') : pal.bright;
                ctx.beginPath();
                ctx.ellipse(mx, my, isDead ? 3.5 : 2.0, 1.3, m * 0.7 + t * 0.05, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        },

        /**
         * 固有飛び道具＆特殊攻撃描画：
         * - featherBlade: 『堕天の羽根嵐』の鋭利な白黒の羽根刃
         * - heavenPillar: 『天罰の光柱』の足元幾何学魔法陣＆天を貫く光柱
         * - judgmentLaser: 超必殺『終末の審判』の上空から降り注ぐ極太断罪レーザー
         * - maskShatter: HP50%以下移行時の黄金仮面破砕エフェクト
         */
        drawEffect(ctx, effect, fighter) {
            const awakened = (effect.data && effect.data.awakened !== undefined)
                ? effect.data.awakened
                : isAwakened(fighter);
            const pal = getThemePalette(awakened);
            const f = effect.frame || 0;

            if (effect.kind === 'featherBlade') {
                const isDark = !!(effect.data && effect.data.isDark);
                ctx.save();
                ctx.rotate((effect.vy || 0) * 0.06);
                // 光の尾
                ctx.strokeStyle = pal.main;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(-28, 0); ctx.lineTo(14, 0);
                ctx.stroke();

                // 鋭利な白／黒の羽根刃
                ctx.fillStyle = isDark ? '#18181b' : '#f8fafc';
                ctx.strokeStyle = pal.bright;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(22, 0);
                ctx.quadraticCurveTo(2, -7, -18, -3);
                ctx.lineTo(-12, 0);
                ctx.lineTo(-18, 3);
                ctx.quadraticCurveTo(2, 7, 22, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'heavenPillar') {
                // 足元の幾何学魔法陣 → 下から天へ貫く光の柱
                const maxL = Math.max(1, effect.maxLife || 24);
                const erupted = f >= 6;
                const alpha = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;

                ctx.save();
                ctx.globalAlpha = alpha;
                // 地面の幾何学魔法陣（y = 0 が地面）
                ctx.save();
                ctx.scale(1, 0.28);
                drawGeometricHalo(ctx, 0, 0, 56, f * 0.16, pal, false, erupted);
                ctx.restore();

                if (erupted) {
                    const w = awakened ? 54 : 44;
                    ctx.fillStyle = pal.glow;
                    ctx.fillRect(-w * 0.85, -360, w * 1.7, 360);
                    ctx.fillStyle = pal.main;
                    ctx.fillRect(-w * 0.5, -360, w, 360);
                    ctx.fillStyle = pal.core;
                    ctx.fillRect(-w * 0.22, -360, w * 0.44, 360);
                }
                ctx.restore();
            } else if (effect.kind === 'judgmentLaser') {
                // 超必殺『終末の審判』：上空から一直線に降り注ぐ極太断罪レーザー（覚醒時は紅蓮極太化！）
                const maxL = Math.max(1, effect.maxLife || 36);
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : Math.min(1, f / 4);
                const beamW = (awakened ? 112 : 82) * (0.85 + Math.sin(f * 0.9) * 0.12);

                ctx.save();
                ctx.globalAlpha = fade;

                // 天上の巨大魔法陣ゲート
                ctx.save();
                ctx.translate(-55, -370);
                ctx.scale(1, 0.35);
                drawGeometricHalo(ctx, 0, 0, awakened ? 110 : 88, f * 0.2, pal, false, true);
                ctx.restore();

                // 斜め上空（-55, -370）から地上（0, 0）へ貫く極太レーザー
                ctx.save();
                ctx.beginPath();
                ctx.moveTo(-55 - beamW * 0.8, -375);
                ctx.lineTo(-55 + beamW * 0.8, -375);
                ctx.lineTo(beamW * 0.95, 4);
                ctx.lineTo(-beamW * 0.95, 4);
                ctx.closePath();
                ctx.fillStyle = pal.glow;
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(-55 - beamW * 0.46, -375);
                ctx.lineTo(-55 + beamW * 0.46, -375);
                ctx.lineTo(beamW * 0.54, 4);
                ctx.lineTo(-beamW * 0.54, 4);
                ctx.closePath();
                ctx.fillStyle = pal.main;
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(-55 - beamW * 0.22, -375);
                ctx.lineTo(-55 + beamW * 0.22, -375);
                ctx.lineTo(beamW * 0.25, 4);
                ctx.lineTo(-beamW * 0.25, 4);
                ctx.closePath();
                ctx.fillStyle = pal.core;
                ctx.fill();
                ctx.restore();

                // 地表炸裂リング
                ctx.fillStyle = pal.core;
                ctx.beginPath();
                ctx.ellipse(0, -4, beamW * 0.95, 16, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            } else if (effect.kind === 'maskShatter') {
                // 黄金仮面の破片が四方へ美しく舞い散る覚醒演出
                const prog = f / Math.max(1, effect.maxLife || 28);
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - prog);
                for (let s = 0; s < 8; s++) {
                    const ang = (s / 8) * Math.PI * 2 - 0.4;
                    const dist = 12 + prog * 86;
                    const sx = Math.cos(ang) * dist;
                    const sy = Math.sin(ang) * dist + prog * prog * 28;
                    ctx.save();
                    ctx.translate(sx, sy);
                    ctx.rotate(f * 0.25 + s);
                    ctx.fillStyle = s % 2 === 0 ? '#facc15' : '#fef08a';
                    ctx.strokeStyle = '#92400e';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(-6, -4); ctx.lineTo(6, -1); ctx.lineTo(1, 6);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const awakened = isAwakened(fighter);
            const pal = getThemePalette(awakened);

            if (moveKey === 'heavy') {
                // 堕天の羽根嵐：白黒の鋭利な羽根刃を扇状に3連発射
                const fanVys = [-2.1, -0.1, 1.8];
                for (let i = 0; i < 3; i++) {
                    battleCtx.spawnProjectile({
                        kind: 'featherBlade',
                        delayFrames: 5 + i * 2,
                        y: fighter.y - 150 + i * 16,
                        speed: awakened ? 15.2 : 13.5,
                        vy: fanVys[i],
                        radius: 36,
                        hitHeight: 120,
                        damage: i === 1 ? 52 : 38,
                        hitLevel: 'high',
                        data: { awakened, isDark: i % 2 === 1 }
                    });
                }
            } else if (moveKey === 'fwdHeavy') {
                battleCtx.spawnCallout(awakened ? '⚡ 紅蓮瞬移斬り!!' : '⚡ 刹那の瞬移斬り!!', fighter.x, fighter.y - 235, pal.bright);
            } else if (moveKey === 'lowHeavy') {
                // 天罰の光柱：相手の足元（遠すぎる場合は最大射程285px地点）の地面から下段光柱を噴出
                const dir = fighter.facing || 1;
                const rawDist = opponent ? Math.abs(opponent.x - fighter.x) : 170;
                const clampedDist = Math.max(75, Math.min(280, rawDist));
                const pillarX = Math.max(battleCtx.STAGE_LEFT + 15, Math.min(battleCtx.STAGE_RIGHT - 15, fighter.x + dir * clampedDist));
                battleCtx.spawnEffect({
                    kind: 'heavenPillar',
                    x: pillarX,
                    y: battleCtx.GROUND_Y,
                    life: 24,
                    facing: dir,
                    data: { awakened, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 7 && fx.frame <= 14 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            if (Math.abs(opponent.x - fx.x) <= (awakened ? 68 : 56) && (battleCtx.GROUND_Y - opponent.y) <= 135) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(9, 8);
                                ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 70, pal.bright, 18);
                                ctx2.resolveHit(opponent, {
                                    name: '天罰の光柱',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: 122,
                                    hitstun: 25,
                                    pushback: 14,
                                    launchVy: -10.5,
                                    meterGain: 18,
                                    hitLevel: 'low',
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'super') {
                // 超必殺『終末の審判』：上空から一直線に降り注ぐ極太断罪レーザー（多段ヒット＋大爆発）
                const dir = fighter.facing || 1;
                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 20, Math.min(battleCtx.STAGE_RIGHT - 20,
                        fighter.x + dir * Math.min(430, Math.max(105, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 200);
                battleCtx.flashScreen(pal.bright, 8);
                battleCtx.spawnCallout(
                    awakened ? '👁️‍🗨️🔥 紅蓮覚醒・終末の審判!!' : '✨🪽 終末の審判!!',
                    fighter.x, fighter.y - 260, pal.bright
                );
                battleCtx.spawnEffect({
                    kind: 'judgmentLaser',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 36,
                    facing: dir,
                    data: { awakened, hits: 0 },
                    onUpdate(fx, ctx2) {
                        const hitFrames = [6, 11, 16, 21, 27];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            // 追尾補正でレーザーが相手を捉え続ける
                            fx.x += Math.sign(opponent.x - fx.x) * Math.min(18, Math.abs(opponent.x - fx.x));
                            const halfW = awakened ? 115 : 92;
                            if (Math.abs(opponent.x - fx.x) <= halfW) {
                                fx.data.hits++;
                                const isFinal = (fx.frame === 27);
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 18 : 8, isFinal ? 15 : 8);
                                if (isFinal) {
                                    ctx2.flashScreen(pal.main, 9);
                                    ctx2.spawnImpactRing(fx.x, opponent.y - 95, pal.main, pal.core, 165, 7, 18);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '終末の審判',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awakened ? 155 : 138) : (awakened ? 52 : 46),
                                    hitstun: isFinal ? 40 : 14,
                                    pushback: isFinal ? 28 : 4,
                                    launchVy: isFinal ? -12.0 : -3,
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
            // 被弾時：白と黒の羽根＆光の破片が美しく舞い散る
            const pal = getThemePalette(isAwakened(fighter));
            const back = -(fighter.facing || 1);
            const cols = ['#ffffff', '#18181b', pal.bright];
            for (let i = 0; i < 7; i++) {
                battleCtx.pushParticle({
                    x: fighter.x + (i % 2 === 0 ? -12 : 12),
                    y: fighter.y - 115 - (i % 4) * 26,
                    vx: back * (2.2 + (i % 4) * 1.3),
                    vy: -2.0 - (i % 3) * 1.1,
                    color: cols[i % 3],
                    size: 3.8,
                    life: 20
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const awakened = isAwakened(fighter);
            const cs = fighter.customState;

            // 攻撃力倍率のリアルタイム同期（覚醒中は約1.15倍、練習モードでHP100%へ戻せば即座に標準へ復帰）
            const baseAtk = fighter.baseAtkMult || 1.24;
            fighter.atkMult = Number((baseAtk * (awakened ? 1.15 : 1.0)).toFixed(3));

            // HP > 50% から HP <= 50% へ変化した瞬間に「黄金仮面崩壊」エフェクトを発火
            if (cs.wasAwakened === undefined) {
                cs.wasAwakened = awakened;
            } else if (awakened && !cs.wasAwakened) {
                cs.wasAwakened = true;
                battleCtx.flashScreen('#fda4af', 8);
                battleCtx.shakeScreen(14, 11);
                battleCtx.spawnEffect({
                    kind: 'maskShatter',
                    x: fighter.x + (fighter.facing || 1) * 6,
                    y: fighter.y - 235,
                    life: 28,
                    facing: fighter.facing
                });
                battleCtx.spawnCallout('👁️‍🗨️ 黄金仮面崩壊 ― 多眼覚醒 (攻撃力1.15倍)!!', fighter.x, fighter.y - 262, '#fda4af');
            } else if (!awakened && cs.wasAwakened) {
                cs.wasAwakened = false;
            }
        }
    });
})();
