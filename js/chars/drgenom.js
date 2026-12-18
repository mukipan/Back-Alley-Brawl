'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入②：闇医者＆キメラ「Dr.ゲノム」(drgenom)
 * - 常に背後に鎖で繋いだ合成獣『キメラ0号（ライオン剛腕＋ワシ翼＋サソリ毒尾＋包帯）』を従えて戦う！
 * - 固有ギミック①『禁断の血清投与（キメラ暴走 Lv.0 ➔ Lv.3 リミッター解除）』：
 *   弱・派生強・崩しで攻撃するたびに闇医者が背後のキメラへ怪しい蛍光緑の薬液を打ち込み、
 *   キメラの体が段階的に大きく肥大化（0.95x ➔ 1.22x ➔ 1.52x ➔ 1.85x）＆紫電スパークを纏って暴走！
 *   強攻撃『キメラ突撃』は溜めたLvに応じて威力が大幅変化（Lv.0:85 ➔ Lv.1:125 ➔ Lv.2:170 ➔ Lv.3:230・ガード粉砕＆毒）し、発射後にLv.0へリセット！
 * - 固有ギミック②『ダメージによる狂気変化』：
 *   残HP70%以下で白衣が破れモノクルにヒビが入り、残HP35%以下でマスクが割れて狂気の素顔が露出＆キメラの鎖が引きちぎれる！
 * - 超必殺『倫理規定違反・完全体キメラ解放オペ』：自分の前方へ完全体キメラ0号を解放して相手を粉砕（※遠距離は届かない）！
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

    const genomAudio = {
        playChimeraRoar(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const o2 = ac.createOscillator();
            const g = ac.createGain();
            o1.type = 'sawtooth';
            o2.type = 'square';
            o1.frequency.setValueAtTime(heavy ? 140 : 210, now);
            o1.frequency.exponentialRampToValueAtTime(heavy ? 48 : 88, now + (heavy ? 0.36 : 0.18));
            o2.frequency.setValueAtTime(heavy ? 295 : 410, now);
            o2.frequency.exponentialRampToValueAtTime(92, now + (heavy ? 0.34 : 0.16));
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.14, now + 0.01);
            g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.40 : 0.20));
            o1.connect(g); o2.connect(g); g.connect(ac.destination);
            o1.start(now); o2.start(now);
            o1.stop(now + 0.42); o2.stop(now + 0.42);
        },
        playSerumInject() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [420, 680, 980].forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, now + i * 0.04);
                g.gain.setValueAtTime(0.13, now + i * 0.04);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.11);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.04); o.stop(now + i * 0.04 + 0.13);
            });
        }
    };

    function getRageInfo(fighter) {
        const cs = (fighter && fighter.customState) || {};
        const rage = Math.max(0, Math.min(100, Number(cs.rage || 0)));
        const lv = rage >= 90 ? 3 : (rage >= 55 ? 2 : (rage >= 25 ? 1 : 0));
        return { rage, lv };
    }

    function getDamageStage(fighter) {
        if (!fighter || !fighter.maxHp) return 0;
        const pct = fighter.hp / Math.max(1, fighter.maxHp);
        if (pct <= 0.35) return 2; // 重傷：マスク割れ・狂気素顔・鎖引きちぎり
        if (pct <= 0.70) return 1; // 中傷：白衣破れ・血＆薬液染み・モノクルひび
        return 0;
    }

    function boostChimeraSerum(fighter, amount, battleCtx, fromAttack) {
        const cs = fighter.customState || (fighter.customState = { rage: 0, injectFlash: 0 });
        const prevLv = getRageInfo(fighter).lv;
        cs.rage = Math.min(100, (cs.rage || 0) + amount);
        if (fromAttack) {
            cs.injectFlash = 18;
            genomAudio.playSerumInject();
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x - (fighter.facing || 1) * (35 + Math.random() * 25),
                    y: fighter.y - 95 - Math.random() * 45,
                    vx: (Math.random() - 0.5) * 3.0,
                    vy: -1.8 - Math.random() * 2.0,
                    color: i % 2 === 0 ? '#4ade80' : '#c084fc',
                    size: 4.5,
                    life: 18
                });
            }
        }
        const nextLv = getRageInfo(fighter).lv;
        if (nextLv > prevLv) {
            genomAudio.playChimeraRoar(nextLv >= 3);
            battleCtx.shakeScreen(nextLv >= 3 ? 12 : 6, nextLv >= 3 ? 10 : 5);
            battleCtx.spawnCallout(
                nextLv >= 3
                    ? '⚡☣ キメラ0号 暴走Lv.3 MAX!! (巨体化＆紫電・全技毒付与!)'
                    : `🧪⚡ 薬液注入!! キメラ暴走 Lv.${nextLv} (肥大化＆紫電!)`,
                fighter.x, fighter.y - 220, nextLv >= 3 ? '#f43f5e' : '#d8b4fe'
            );
        }
        return nextLv;
    }

    // 合成獣「キメラ0号」描画（Lv.0->3で0.95x -> 1.22x -> 1.52x -> 1.85xへ明確に肥大化＆紫電スパーク！）
    function drawChimeraBeast(ctx, x, y, baseScale, t, rageLv, isLunging, injectFlash) {
        ctx.save();
        ctx.translate(x, y);
        const lvScales = [0.95, 1.22, 1.52, 1.85];
        const sc = (baseScale || 1) * (lvScales[Math.min(3, Math.max(0, rageLv))] || 0.95);
        ctx.scale(sc, sc);
        const flap = Math.sin(t * 0.22) * 12;

        // 暴走紫電オーラ（Lv.1から段階的に強化！）
        if (rageLv >= 1 || injectFlash > 0) {
            const auraRad = 48 + rageLv * 12;
            const cg = ctx.createRadialGradient(0, -35, 6, 0, -35, auraRad);
            cg.addColorStop(0, injectFlash > 0 ? 'rgba(74, 222, 128, 0.55)' : (rageLv >= 3 ? 'rgba(217, 70, 239, 0.52)' : 'rgba(168, 85, 247, 0.34)'));
            cg.addColorStop(0.65, rageLv >= 2 ? 'rgba(126, 34, 206, 0.28)' : 'rgba(74, 222, 128, 0.14)');
            cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath(); ctx.arc(0, -35, auraRad, 0, Math.PI * 2); ctx.fill();
        }

        // ワシの翼
        ctx.fillStyle = rageLv >= 3 ? '#581c87' : '#3b0764';
        ctx.strokeStyle = rageLv >= 2 ? '#e879f9' : '#c084fc'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, -42);
        ctx.quadraticCurveTo(-48, -88 + flap, -64, -52 + flap);
        ctx.lineTo(-42, -32 + flap * 0.5);
        ctx.lineTo(-22, -26);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // サソリ毒尾
        ctx.strokeStyle = '#15803d'; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-16, -20);
        ctx.bezierCurveTo(-44, -18, -50, -64, -22, -78 + Math.sin(t * 0.25) * 6);
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        const stY = -78 + Math.sin(t * 0.25) * 6;
        ctx.moveTo(-22, stY); ctx.lineTo(-8, stY + 4); ctx.lineTo(-18, stY - 7);
        ctx.closePath(); ctx.fill();

        // ツギハギ獣ボディ（Lvが上がると血管が蛍光緑〜紫に浮き出る）
        ctx.fillStyle = rageLv >= 3 ? '#4a1d32' : '#573620';
        ctx.strokeStyle = rageLv >= 2 ? '#c084fc' : '#1c1917'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -32, 26, 20, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 浮き出る蛍光薬液血管
        if (rageLv >= 1 || injectFlash > 0) {
            ctx.strokeStyle = injectFlash > 0 ? '#86efac' : '#4ade80';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-14, -34); ctx.lineTo(-2, -28); ctx.lineTo(12, -36);
            ctx.moveTo(-6, -42); ctx.lineTo(6, -22);
            ctx.stroke();
        }

        // 包帯ラップ
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-10, -48, 12, 32);
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-12, -40); ctx.lineTo(4, -36); ctx.moveTo(-12, -28); ctx.lineTo(4, -24); ctx.stroke();

        // ライオン鬣＋異形頭部
        ctx.fillStyle = rageLv >= 3 ? '#7f1d1d' : '#78350f';
        ctx.beginPath(); ctx.arc(22, -42, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3f2318';
        ctx.strokeStyle = rageLv >= 2 ? '#e879f9' : '#a855f7'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(26, -42, 14, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 狂気の蛍光目
        ctx.fillStyle = rageLv >= 3 ? '#f43f5e' : '#e879f9';
        ctx.beginPath(); ctx.arc(30, -45, isLunging ? 4.8 : 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(31, -45.5, 1.4, 0, Math.PI * 2); ctx.fill();

        // 開いた牙顎
        ctx.fillStyle = '#450a0a';
        ctx.fillRect(24, -38, 16, (isLunging || rageLv >= 2) ? 11 : 6);
        ctx.fillStyle = '#fef9c3';
        [26, 31, 36].forEach(fx => {
            ctx.beginPath(); ctx.moveTo(fx, -38); ctx.lineTo(fx + 2, -32); ctx.lineTo(fx + 4, -38); ctx.fill();
        });

        // 巨大なライオン剛腕クロー
        const clawX = isLunging ? 54 : 34;
        H.drawRoundedLimb(ctx, 12, -26, clawX, -18, 10, 9, '#78350f', '#1c1917');
        ctx.strokeStyle = rageLv >= 2 ? '#e879f9' : '#fef08a'; ctx.lineWidth = 2.6;
        [-4, 0, 4].forEach(cy => {
            ctx.beginPath(); ctx.moveTo(clawX + 4, -18 + cy); ctx.lineTo(clawX + 17, -15 + cy); ctx.stroke();
        });

        // バチバチ走る紫電スパーク（Lv.1: 2本 / Lv.2: 4本 / Lv.3: 6本！）
        const sparkCount = rageLv === 0 ? 0 : (rageLv * 2);
        if (sparkCount > 0) {
            ctx.strokeStyle = rageLv >= 3 ? '#f0abfc' : '#c084fc';
            ctx.lineWidth = rageLv >= 3 ? 2.4 : 1.7;
            for (let s = 0; s < sparkCount; s++) {
                const ang = (s / sparkCount) * Math.PI * 2 + t * 0.22;
                const r0 = 24 + (s % 2) * 8;
                const sx = Math.cos(ang) * r0;
                const sy = -36 + Math.sin(ang) * r0;
                const mx = sx + Math.cos(ang + 0.5) * 14;
                const my = sy + Math.sin(ang - 0.5) * 14;
                const ex = sx + Math.cos(ang) * 26;
                const ey = sy + Math.sin(ang) * 26;
                ctx.beginPath();
                ctx.moveTo(sx, sy); ctx.lineTo(mx, my); ctx.lineTo(ex, ey);
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'drgenom',
        name: 'Dr.ゲノム',
        title: '🩺 闇医者＆キメラ0号',
        type: 'tricky',
        rawTypeLabel: '合成獣キメラ肥大暴走・毒デバフ',
        color: '#a855f7',
        subColor: '#4ade80',
        cardColorClass: 'text-purple-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S12〜・崩し決着/累計10HIT勝利）で解放',
        rumorHint: '裏チャレンジ12戦目以降、ガード崩しを決めるか累計10HIT以上の猛攻で勝利すると、異形の合成獣『キメラ0号』を鎖に繋いだ無免許の闇医者が乱入するらしい…（2周目限定）',
        desc: '弱・強ごとに薬液注入でキメラ肥大＆紫電暴走・被弾で狂気変化',
        summary: '弱・派生強・崩しでキメラ0号へ薬液注入しLv.0→3へ段階肥大化＆紫電暴走！強『キメラ突撃』はLvごとに威力が激変（Lv.3は超威力・ガード粉砕＆毒）し、放つとLv.0へリセット！残HP減少で狂気変化！',

        headRx: 18,
        headRy: 20,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1060,
            atk: 1.07,
            speed: 6.1,
            cpuSpeed: 5.5,
            mtr: 1.12,
            jumpVy: -17.0,
            hpStep: 76,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: '手術メス閃斬（薬液注入+）',
                cmd: '弱',
                attr: 'high',
                damage: 52,
                range: 178,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.4, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'キメラ0号・ライオン爪（薬液注入+）',
                attr: 'high',
                damage: 58,
                range: 200,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'サソリ毒尾・刺突',
                attr: 'mid',
                damage: 86,
                range: 218,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'キメラ連撃噛みつき',
                attr: 'mid',
                damage: 128,
                range: 228,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'キメラ突撃「行け、0号!!」',
                cmd: '強（Lv消費で威力激変＆Lv.0へリセット!）',
                attr: 'high',
                damage: 125,
                range: 260,
                startup: 7, active: 10, recovery: 12,
                lungeSpeed: 1.0, hitstun: 22, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ワシ翼・急降下ダイブ',
                cmd: '→＋強',
                attr: 'mid',
                damage: 130,
                range: 244,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 14.4, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: 'サソリ尾・地中奇襲',
                cmd: '↓＋強（毒スリップ付与!）',
                attr: 'low',
                damage: 112,
                range: 238,
                startup: 7, active: 9, recovery: 14,
                lungeSpeed: 7.5, hitstun: 25, pushback: 16,
                knockdown: true
            },
            special: {
                name: '禁断の血清ブースト（強制実験）',
                cmd: '崩しボタン（一気に暴走大幅UP!）',
                attr: 'break',
                damage: 148,
                range: 242,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 7.4, hitstun: 28, pushback: 22,
                knockdown: true
            },
            super: {
                name: '倫理規定違反・完全体キメラ解放オペ',
                cmd: '超必殺ボタン（前方近〜中距離）',
                attr: 'super',
                damage: 355,
                range: 285,
                startup: 5, active: 40, recovery: 15,
                lungeSpeed: 0, hitstun: 44, pushback: 34,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { rage: 0, injectFlash: 0 };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 20;
            const fs = faceState || 'normal';
            const dmgStage = getDamageStage(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // 乱れ黒髪（ダメージが大きいほど逆立ちボサボサに）
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.ellipse(-2, -2, rx + (dmgStage >= 2 ? 6 : 4), ry + 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(-6, ry - 4, 12, 14);
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // ダメージ傷＆返り血・緑薬液汚れ
            if (dmgStage >= 1) {
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(-11, -10); ctx.lineTo(-4, -5); ctx.stroke();
                ctx.fillStyle = 'rgba(74, 222, 128, 0.55)';
                ctx.beginPath(); ctx.arc(-9, 2, 3.2, 0, Math.PI * 2); ctx.fill();
            }

            // 前髪
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.moveTo(-rx, -4);
            ctx.quadraticCurveTo(0, -ry - 4, rx + 1, -4);
            ctx.lineTo(12, -10); ctx.lineTo(4, -3); ctx.lineTo(-4, -12); ctx.lineTo(-13, -4);
            ctx.closePath(); ctx.fill();

            // 口元：通常〜中傷はペストマスク風黒マスク ／ 重傷(HP35%以下)はマスク割れ＆狂気のニヤリ素顔露出！
            if (dmgStage >= 2) {
                // 引き裂かれたマスク残骸（左端だけ残る）
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.moveTo(-14, 3); ctx.lineTo(-4, 6); ctx.lineTo(-9, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
                // 狂気に満ちた大きく裂けたニヤリ口＋ギザ歯！
                ctx.fillStyle = '#450a0a';
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.ellipse(3, 10, 10, 5.2, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                [-4, 0, 4, 8].forEach(tx => {
                    ctx.beginPath(); ctx.moveTo(tx, 6); ctx.lineTo(tx + 2, 10.5); ctx.lineTo(tx + 4, 6); ctx.fill();
                });
            } else {
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(-14, 2); ctx.lineTo(17, 2); ctx.lineTo(13, 18); ctx.lineTo(-10, 18);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.1;
                ctx.beginPath(); ctx.moveTo(-6, 9); ctx.lineTo(10, 9); ctx.stroke();
                if (dmgStage === 1) {
                    // マスクにヒビ＆血痕
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.moveTo(3, 4); ctx.lineTo(8, 13); ctx.stroke();
                }
            }

            // 目＆片目蛍光グリーン・モノクルレンズ（HP低下でヒビ→破損＆狂気眼！）
            const eyeY = -3;
            if (isDead) {
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
                [-5.5, 8.5].forEach(ex => {
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.8, eyeY - 2); ctx.lineTo(ex + 2.8, eyeY + 2);
                    ctx.moveTo(ex + 2.8, eyeY - 2); ctx.lineTo(ex - 2.8, eyeY + 2);
                    ctx.stroke();
                });
            } else {
                // 左目（重傷時は充血＆見開き狂気眼）
                ctx.fillStyle = dmgStage >= 2 ? '#fecaca' : '#ffffff';
                ctx.beginPath(); ctx.ellipse(-5.5, eyeY, dmgStage >= 2 ? 4.4 : 3.6, dmgStage >= 2 ? 3.5 : 2.4, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = (isHurt || dmgStage >= 2) ? '#dc2626' : '#7e22ce';
                ctx.beginPath(); ctx.arc(-5, eyeY, dmgStage >= 2 ? 1.3 : 1.6, 0, Math.PI * 2); ctx.fill();

                // 右目モノクル
                if (dmgStage >= 2) {
                    // 破損したモノクル枠から蛍光緑の閃光＆狂気眼！
                    ctx.fillStyle = '#09090b';
                    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.arc(8.5, eyeY, 5.2, -0.8, 3.6); ctx.stroke();
                    ctx.fillStyle = '#4ade80';
                    ctx.beginPath(); ctx.arc(8.5, eyeY, 3.6, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.arc(9.2, eyeY, 1.4, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillStyle = isAtk ? '#86efac' : '#4ade80';
                    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(8.5, eyeY, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#052e16';
                    ctx.beginPath(); ctx.arc(9.2, eyeY, 1.5, 0, Math.PI * 2); ctx.fill();
                    if (dmgStage === 1) {
                        // モノクルに走るヒビ
                        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
                        ctx.beginPath(); ctx.moveTo(5, eyeY - 3); ctx.lineTo(9, eyeY + 1); ctx.lineTo(12, eyeY + 4); ctx.stroke();
                    }
                }
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const breath = Math.sin(t * 0.11) * 2;
            const { rage, lv } = getRageInfo(fighter);
            const dmgStage = getDamageStage(fighter);
            const injectFlash = (fighter && fighter.customState && fighter.customState.injectFlash) || 0;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -66 : -94 + breath * 0.4;
            let torsoLean = 0.08;
            let lFootX = -17, lFootY = -5, rFootX = 19, rFootY = -5;
            let lHandX = injectFlash > 0 ? -34 : -20, lHandY = injectFlash > 0 ? -112 : -120 + breath;
            let rHandX = 32, rHandY = -126 + breath;

            if (pose === 'walk') {
                const cyc = t * 0.28;
                lFootX = -12 + Math.sin(cyc) * 20;
                rFootX = 12 - Math.sin(cyc) * 20;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                torsoLean = 0.22 * ext;
                rHandX = 32 + ext * 50; rHandY = -128;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56, shY = hipY - cosT * 56;

            // 1. 背後にうごめく合成獣『キメラ0号』＋鎖（重傷時は鎖が千切れて完全暴走！）
            if (pose !== 'ko' && !(pose === 'attack' && vr === 'heavy' && af >= 6)) {
                const beastX = (pose === 'attack' && (vr === 'light2' || vr === 'light3' || vr === 'comboHeavy')) ? 42 : (-52 - lv * 6);
                const beastY = -82 + Math.sin(t * 0.14) * 8;
                if (dmgStage < 2) {
                    ctx.strokeStyle = lv >= 2 ? '#e879f9' : '#a855f7'; ctx.lineWidth = 2.6; ctx.setLineDash([5, 3]);
                    ctx.beginPath(); ctx.moveTo(lHandX, lHandY); ctx.quadraticCurveTo(-24, -95, beastX + 12, beastY - 24); ctx.stroke();
                    ctx.setLineDash([]);
                } else {
                    // 引きちぎれた鎖の断片が宙に舞う！
                    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.4; ctx.setLineDash([4, 3]);
                    ctx.beginPath(); ctx.moveTo(lHandX, lHandY); ctx.lineTo(lHandX - 18, lHandY + 14); ctx.stroke();
                    ctx.setLineDash([]);
                }
                drawChimeraBeast(ctx, beastX, beastY, 0.90, t, lv, pose === 'attack', injectFlash);

                // 弱・強攻撃時の薬液注入ビーム＆注射器エフェクト！
                if (injectFlash > 0) {
                    ctx.save();
                    ctx.strokeStyle = '#4ade80';
                    ctx.lineWidth = 4.5;
                    ctx.beginPath();
                    ctx.moveTo(lHandX - 4, lHandY);
                    ctx.lineTo(beastX + 10, beastY - 30);
                    ctx.stroke();
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.6;
                    ctx.stroke();
                    ctx.restore();
                }
            }

            // 後ろ腕（注射器を持っている！）
            const lElb = H.solveIK(shX - 12, shY + 5, lHandX, lHandY, 29, 29, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 12, shY + 5, lElb.jx, lElb.jy, 10.5, 8.5, '#18181b', '#581c87');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 8.5, 7, '#27272a', '#a855f7');

            // 怪しい蛍光緑の注射器（キメラへ薬液投与！）
            ctx.save();
            ctx.translate(lHandX, lHandY);
            ctx.rotate(injectFlash > 0 ? -2.75 : -2.2);
            ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.2;
            ctx.fillRect(0, -3.5, 18, 7); ctx.strokeRect(0, -3.5, 18, 7);
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(29, 0); ctx.stroke();
            ctx.restore();

            // 脚
            const lKnee = H.solveIK(hipX - 8, hipY, lFootX, lFootY, 44, 43, 1, 'leg');
            const rKnee = H.solveIK(hipX + 8, hipY, rFootX, rFootY, 44, 43, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 8, hipY, lKnee.jx, lKnee.jy, 12, 9.2, '#0f172a', '#020617');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.2, 7.2, '#0f172a', '#020617');
            H.drawRoundedLimb(ctx, hipX + 8, hipY, rKnee.jx, rKnee.jy, 12, 9.2, '#1e293b', '#020617');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.2, 7.2, '#1e293b', '#020617');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // 胴体（漆黒ロングドクターコート＋ダメージ段階によるボロボロ破れ・血＆薬液染み！）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = dmgStage >= 2 ? '#ef4444' : '#a855f7'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-20, -64); ctx.lineTo(20, -64);
            if (dmgStage >= 1) {
                // 破れてギザギザになった裾！
                ctx.lineTo(27, 16); ctx.lineTo(16, 26); ctx.lineTo(6, 15); ctx.lineTo(-4, 27); ctx.lineTo(-15, 16); ctx.lineTo(-27, 24);
            } else {
                ctx.lineTo(27, 26); ctx.lineTo(-27, 26);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();

            if (dmgStage >= 1) {
                // 返り血と蛍光薬液の飛沫
                ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
                ctx.beginPath(); ctx.ellipse(-9, -12, 6, 8, 0.2, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(74, 222, 128, 0.65)';
                ctx.beginPath(); ctx.ellipse(10, 4, 7, 5, -0.3, 0, Math.PI * 2); ctx.fill();
            }

            // 蛍光緑のアンプル3本（重傷時は1本割れて液漏れ）
            [-10, 0, 10].forEach((ax, idx) => {
                if (dmgStage >= 2 && idx === 1) return;
                ctx.fillStyle = '#4ade80';
                ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1;
                ctx.fillRect(ax - 2.5, -36, 5, 16); ctx.strokeRect(ax - 2.5, -36, 5, 16);
            });

            state.drawFace(ctx, { x: 2, y: -68, scale: 0.98 });
            ctx.restore();

            // 前腕＆大型手術メス
            const rElb = H.solveIK(shX + 12, shY + 5, rHandX, rHandY, 29, 29, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 12, shY + 5, rElb.jx, rElb.jy, 10.5, 8.5, '#18181b', '#581c87');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 8.5, 7, '#a855f7', '#581c87');

            ctx.save();
            ctx.translate(rHandX + 6, rHandY - 2);
            ctx.rotate(pose === 'attack' ? 0.35 : -0.25);
            ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(34, -1); ctx.lineTo(26, 5); ctx.lineTo(0, 3); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();

            // 頭上キメラ暴走ゲージ（反転補正付き）
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 134);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 90;
                ctx.fillStyle = 'rgba(12, 8, 22, 0.90)';
                ctx.strokeStyle = lv >= 3 ? '#f43f5e' : '#a855f7';
                ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -6, bw, 16, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = lv >= 3 ? '#f43f5e' : '#4ade80';
                ctx.fillRect(-bw * 0.5 + 2, 6, (bw - 4) * (rage / 100), 2.5);
                ctx.fillStyle = lv >= 3 ? '#fda4af' : '#d8b4fe';
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(lv >= 3 ? '⚡☣ キメラMAX' : `🧪 キメラLv.${lv}`, 0, 4);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'chimeraLungeShot') {
                const lv = (effect.data && effect.data.rageLv) || 0;
                drawChimeraBeast(ctx, 0, 34, 1.08, f, lv, true, 0);
            } else if (effect.kind === 'scorpionAmbush') {
                const grow = Math.min(1, f / 7);
                const fade = f > maxL - 5 ? Math.max(0, (maxL - f) / 5) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.strokeStyle = '#15803d'; ctx.lineWidth = 12; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-18, -55 * grow, 12, -105 * grow); ctx.stroke();
                ctx.fillStyle = '#4ade80';
                ctx.beginPath();
                ctx.moveTo(12, -105 * grow); ctx.lineTo(28, -94 * grow); ctx.lineTo(8, -86 * grow);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            } else if (effect.kind === 'chimeraReleaseSuper') {
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);
                if (effect.facing < 0) ctx.scale(-1, 1);
                drawChimeraBeast(ctx, -20, -24, 1.25, f, 3, true, 1);
                if (f >= 12) {
                    ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 6;
                    ctx.beginPath();
                    ctx.moveTo(-65, -145); ctx.lineTo(65, -25);
                    ctx.moveTo(65, -145); ctx.lineTo(-65, -25);
                    ctx.stroke();
                }
                if (effect.facing < 0) ctx.scale(-1, 1);
                ctx.fillStyle = '#4ade80';
                ctx.font = '900 15px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('☣ 完全体キメラ0号・リミッター解除!!', 0, -190);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const isInjectMove = ['light', 'light2', 'light3', 'comboHeavy', 'fwdHeavy', 'lowHeavy'].includes(moveKey);
            // 弱・派生強で攻撃するたびに闇医者がキメラへ薬液注入！確実にLvアップ＆肥大化・紫電反映！
            const lv = isInjectMove
                ? boostChimeraSerum(fighter, (moveKey === 'fwdHeavy' || moveKey === 'lowHeavy') ? 32 : 26, battleCtx, true)
                : getRageInfo(fighter).lv;

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                genomAudio.playChimeraRoar(false);
            } else if (moveKey === 'heavy') {
                // キメラ突撃：現在Lvに応じて攻撃力・弾速・サイズ・属性が大きく変化し、発射後はLv.0へリセット！
                const dmgByLv = [85, 125, 170, 230];
                const spdByLv = [12.6, 14.6, 16.8, 19.2];
                const radByLv = [38, 48, 58, 72];
                const hitHByLv = [110, 124, 140, 158];
                const pushByLv = [12, 16, 22, 30];
                const calloutByLv = [
                    '🦁 キメラ突撃 (Lv.0 / 通常)',
                    '🧪🦁 肥大キメラ突撃!! (Lv.1 / 威力UP)',
                    '⚡🦁 紫電キメラ突撃!! (Lv.2 / 高威力)',
                    '⚡☣ 暴走MAXキメラ突撃!! (Lv.3 / 超威力・ガード粉砕＆毒!)'
                ];
                const colorByLv = ['#c084fc', '#4ade80', '#e879f9', '#f43f5e'];
                const shotLv = Math.max(0, Math.min(3, lv));

                genomAudio.playChimeraRoar(shotLv >= 2);
                if (shotLv >= 3) {
                    battleCtx.flashScreen('#e879f9', 6);
                    battleCtx.shakeScreen(10, 9);
                }
                battleCtx.spawnCallout(calloutByLv[shotLv], fighter.x, fighter.y - 205, colorByLv[shotLv]);

                // 発射時に溜めていた暴走レベルを全解放し、Lv.0へ戻す！
                const cs = fighter.customState || (fighter.customState = { rage: 0, injectFlash: 0 });
                cs.rage = 0;
                cs.injectFlash = 0;

                battleCtx.spawnProjectile({
                    kind: 'chimeraLungeShot',
                    name: `キメラ突撃Lv.${shotLv}`,
                    delayFrames: 6,
                    y: fighter.y - 82,
                    speed: spdByLv[shotLv],
                    radius: radByLv[shotLv],
                    hitHeight: hitHByLv[shotLv],
                    damage: dmgByLv[shotLv],
                    pushback: pushByLv[shotLv],
                    hitstun: 20 + shotLv * 4,
                    hitLevel: shotLv >= 3 ? 'mid' : 'high',
                    isGuardBreak: shotLv >= 3,
                    causesKnockdown: shotLv >= 2,
                    data: { rageLv: shotLv, fromChimeraCharge: true },
                    onHit(owner, target, bCtx) {
                        if (shotLv >= 3 && target && target.hp > 0 && target.id !== 'matron') {
                            target.burnTimer = Math.max(target.burnTimer || 0, 180);
                            bCtx.spawnCallout('☣ 猛毒スリップ付与!!', target.x, target.y - 180, '#4ade80');
                        }
                    }
                });
            } else if (moveKey === 'lowHeavy') {
                genomAudio.playChimeraRoar(false);
                // 射程制限：自分の前方140pxに発生（遠すぎたら当たらない）
                const ambX = Math.max(battleCtx.STAGE_LEFT + 20, Math.min(battleCtx.STAGE_RIGHT - 20, fighter.x + dir * 140));
                battleCtx.spawnEffect({
                    kind: 'scorpionAmbush',
                    x: ambX,
                    y: battleCtx.GROUND_Y,
                    life: 20,
                    facing: dir
                });
                battleCtx.spawnCallout('🦂 サソリ尾・地中奇襲!!', fighter.x, fighter.y - 195, '#4ade80');
            } else if (moveKey === 'special') {
                const nextLv = boostChimeraSerum(fighter, 45, battleCtx, true);
                if (nextLv >= 3) battleCtx.heal(fighter, 45);
                battleCtx.spawnCallout(`💉 禁断の血清ブースト!! (暴走Lv.${nextLv})`, fighter.x, fighter.y - 205, '#4ade80');
            } else if (moveKey === 'super') {
                genomAudio.playSerumInject();
                genomAudio.playChimeraRoar(true);
                battleCtx.flashScreen('#a855f7', 9);
                battleCtx.shakeScreen(15, 11);
                battleCtx.spawnCallout('🩺☣ オペ開始だ…完全体キメラ解放!!', fighter.x, fighter.y - 220, '#d8b4fe');
                // 射程制限：他キャラ同様に自分の前方155pxに発生（相手が遠すぎたら当たらない！）
                const targetX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 155));
                battleCtx.spawnEffect({
                    kind: 'chimeraReleaseSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 42,
                    facing: dir,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [8, 14, 20, 26, 32];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 32;
                            const inFront = (opponent.x - fighter.x) * dir >= -25;
                            if (inFront && Math.abs(opponent.x - fx.x) <= 130) {
                                fighter.hasHit = true;
                                if (fx.frame === 8) opponent.burnTimer = Math.max(opponent.burnTimer || 0, 210);
                                ctx2.shakeScreen(isFinal ? 24 : 9, isFinal ? 16 : 8);
                                if (isFinal) {
                                    genomAudio.playChimeraRoar(true);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 85, '#a855f7', '#4ade80', 200, 8, 20);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '完全体キメラ解放オペ',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 160 : 49,
                                    hitstun: isFinal ? 44 : 14,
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

        onHit(fighter, opponent, damage, battleCtx) {
            const mk = battleCtx && battleCtx.moveKey;
            const moveName = (battleCtx && battleCtx.move && battleCtx.move.name) || '';
            const isChimeraLunge = (mk === 'heavy') || moveName.includes('キメラ突撃');
            // キメラ突撃のヒットではLv.0リセット状態を維持する（それ以外の通常技ヒットで追加チャージ）
            const nextLv = isChimeraLunge ? getRageInfo(fighter).lv : boostChimeraSerum(fighter, 10, battleCtx, false);
            if (opponent && opponent.hp > 0 && opponent.id !== 'matron' && (!isChimeraLunge && (nextLv >= 3 || mk === 'lowHeavy' || mk === 'light3'))) {
                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 150);
            }
        },

        onUpdate(fighter) {
            const cs = fighter.customState || (fighter.customState = { rage: 0, injectFlash: 0 });
            if ((cs.injectFlash || 0) > 0) cs.injectFlash--;
            const { lv } = getRageInfo(fighter);
            const baseAtk = fighter.baseAtkMult || 1.07;
            fighter.atkMult = Number((baseAtk * (1 + lv * 0.07)).toFixed(3));
        }
    });
})();
