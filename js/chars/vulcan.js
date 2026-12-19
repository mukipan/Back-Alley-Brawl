'use strict';
/**
 * シナリオモード第5弾『地下迷宮と灼熱の筋肉源泉』最終ボス＆クリア報酬キャラ：
 * 灼熱の筋肉火山神・バルカン・マッスル (vulcan)
 * - 解放条件：シナリオモード第5弾『地下迷宮と灼熱の筋肉源泉』全7話クリアでプレイアブル解放！
 * - 見た目：黒曜石の岩肌と赤熱する溶岩血管が脈打つ超巨漢マッスルボディ！
 *   両肩に巨大なサウナストーン火口を背負い、燃え上がるマグマの炎髪と黄金の闘志アイ、
 *   両手に1000トン溶岩ダンベルを構えて1万年間パンプアップし続けた伝説の筋肉魔神！
 * - 固有スキル①『マグマ・パンプアップ（被弾加熱＆溶岩アーマー）』：
 *   クールダウン付きの軽打撃アーマー（80ダメ未満・非ダウン耐性）を所持！
 *   被弾や技発動で体内のマグマ熱量（0〜100%）が上昇し、身体の溶岩亀裂が赤熱！
 *   熱量が高いほど攻撃力UP（最大+12%）＆近接打撃すべてに灼熱火傷を付与！
 * - 固有スキル②『極熱ロウリュ大噴火（HP40%以下ピンチ覚醒）』：
 *   両肩のサウナストーン火口から常時マグマと白熱蒸気が噴き上がり、攻撃力+16%・ゲージ自動回復・
 *   強攻撃『大地割り溶岩波』が2連発へ強化＆移動にも熱気ブースト！
 * - 必殺技群：
 *   ・弱／連携：1000トンダンベル剛打 ➔ 溶岩ラリアット ➔ マグマダブルバイセップス衝撃波
 *   ・強：マグマダンベル・大地割り溶岩波（1000トンダンベル叩きつけで地を這う溶岩波！覚醒時2連波！）
 *   ・→＋強：火砕流・マッスルショルダータックル（溶岩オーラを纏った高速中段クラッシュ突進！）
 *   ・↓＋強：極熱ロウリュ・地下噴泉柱（相手足元にマグマ亀裂ロックオン→頭上まで噴き上がる溶岩＆蒸気柱！）
 *   ・崩：1000トン・マグマベアハッグ粉砕（溶岩ダンベルごとガード粉砕＆大熱波火傷！）
 *   ・超必殺：1万年のフルパンプ『火山大噴火プレス』（地下マグマ源泉暗転＆1000トンダンベル超跳躍・火山大爆発プレス！）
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

    const vulcanAudio = {
        // 1000トンダンベル重撃＆岩盤粉砕音
        playMagmaSlam(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = heavy ? 'sawtooth' : 'triangle';
            o.frequency.setValueAtTime(heavy ? 135 : 195, now);
            o.frequency.exponentialRampToValueAtTime(34, now + (heavy ? 0.34 : 0.16));
            g.gain.setValueAtTime(heavy ? 0.28 : 0.18, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.38 : 0.18));
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + (heavy ? 0.40 : 0.20));
        },
        // 極熱ロウリュ蒸気＆マグマ噴出音「ジュワァァッ！」
        playLoylySteam(longMode) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const dur = longMode ? 0.48 : 0.26;
            try {
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    const env = Math.sin((i / len) * Math.PI);
                    ch[i] = (Math.random() * 2 - 1) * env * 0.72;
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const filt = ac.createBiquadFilter();
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(1600, now);
                filt.frequency.exponentialRampToValueAtTime(520, now + dur);
                filt.Q.setValueAtTime(1.2, now);
                const g = ac.createGain();
                g.gain.setValueAtTime(0.24, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(filt); filt.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.02);
            } catch (_) {}
            this.playMagmaSlam(!!longMode);
        },
        // 火山大噴火の轟音＆雄叫び低音
        playVolcanoErupt() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [64, 96, 144, 216].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx % 2 === 0 ? 'sawtooth' : 'sine';
                o.frequency.setValueAtTime(f * 1.2, now);
                o.frequency.exponentialRampToValueAtTime(f * 0.48, now + 0.78);
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(idx === 0 ? 0.26 : 0.11, now + 0.025);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.86);
            });
            this.playLoylySteam(true);
        }
    };

    function isEruptionAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.eruptionAwakened);
    }

    function getMagmaHeat(fighter) {
        return Math.max(0, Math.min(100, Number((fighter && fighter.customState && fighter.customState.magmaHeat) || 0)));
    }

    function getHeatLevel(fighter) {
        const h = getMagmaHeat(fighter);
        if (h >= 90) return 3;
        if (h >= 55) return 2;
        if (h >= 25) return 1;
        return 0;
    }

    // 1000トン溶岩ダンベル描画
    function drawLavaDumbbell(ctx, x, y, angle, scale, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);

        // 黒曜石バー
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.6;
        ctx.fillRect(-4, -22, 8, 44);
        ctx.strokeRect(-4, -22, 8, 44);

        // 上下の超重量1000トン溶岩プレート
        [-22, 22].forEach(py => {
            const pg = ctx.createRadialGradient(-3, py - 2, 2, 0, py, 16);
            pg.addColorStop(0, awak ? '#fef08a' : '#fb923c');
            pg.addColorStop(0.5, '#27272a');
            pg.addColorStop(1, '#09090b');
            ctx.fillStyle = pg;
            ctx.strokeStyle = awak ? '#fef08a' : '#f97316';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-16, py - 9, 32, 18, 4);
            ctx.fill(); ctx.stroke();

            // 赤熱する溶岩亀裂
            ctx.strokeStyle = awak ? '#fef08a' : '#ef4444';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-11, py - 3); ctx.lineTo(-2, py + 2); ctx.lineTo(10, py - 4);
            ctx.stroke();
        });

        ctx.restore();
    }

    // 肩に背負うサウナストーン火口描画
    function drawShoulderCrater(ctx, x, y, sc, t, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc || 1, sc || 1);

        // 黒曜石の火山火口台座
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = awak ? '#fef08a' : '#ea580c';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-20, 12);
        ctx.lineTo(-14, -12);
        ctx.lineTo(14, -12);
        ctx.lineTo(20, 12);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 積み上げられた赤熱サウナストーン
        [[-8, -11, 7], [0, -14, 8], [8, -11, 7]].forEach(([sx, sy, r]) => {
            const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
            sg.addColorStop(0, awak ? '#ffffff' : '#fde047');
            sg.addColorStop(0.55, '#ea580c');
            sg.addColorStop(1, '#292524');
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
        });

        // 立ち昇るロウリュ蒸気＆火の粉
        const puffCount = awak ? 4 : 2;
        for (let i = 0; i < puffCount; i++) {
            const p = ((t * 0.045 + i * (1 / puffCount)) % 1);
            const px = Math.sin(t * 0.12 + i * 2) * 8;
            const py = -18 - p * (awak ? 46 : 28);
            ctx.fillStyle = awak
                ? `rgba(254, 215, 170, ${(1 - p) * 0.72})`
                : `rgba(226, 232, 240, ${(1 - p) * 0.55})`;
            ctx.beginPath(); ctx.arc(px, py, 5 + p * 11, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // 頭部：黒曜石＆溶岩血管・炎髪の筋肉火山神ヘッド
    function drawVulcanHead(ctx, hx, hy, sc, fs, awak, t) {
        const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
        const isHit = (fs === 'hit' || fs === 'heavyHit' || fs === 'ko');

        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(sc || 1, sc || 1);

        // ポートレート用のマグマ後光
        if (sc <= 0.96) {
            const bg = ctx.createRadialGradient(0, -4, 4, 0, -4, 30);
            bg.addColorStop(0, awak ? 'rgba(254, 240, 138, 0.75)' : 'rgba(249, 115, 22, 0.65)');
            bg.addColorStop(0.65, 'rgba(153, 27, 27, 0.65)');
            bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.arc(0, -4, 30, 0, Math.PI * 2); ctx.fill();
        }

        // 逆立つマグマの炎髪（メラメラ揺らぐ！）
        const flick = Math.sin((t || 0) * 0.25) * 3;
        const hairG = ctx.createLinearGradient(0, -34, 0, -6);
        hairG.addColorStop(0, '#fef08a');
        hairG.addColorStop(0.5, '#f97316');
        hairG.addColorStop(1, '#991b1b');
        ctx.fillStyle = hairG;
        ctx.beginPath();
        ctx.moveTo(-17, -6);
        ctx.lineTo(-22, -22 + flick);
        ctx.lineTo(-10, -18);
        ctx.lineTo(-6, -34 - flick);
        ctx.lineTo(2, -20);
        ctx.lineTo(10, -32 + flick);
        ctx.lineTo(14, -18);
        ctx.lineTo(22, -22 - flick);
        ctx.lineTo(17, -6);
        ctx.closePath();
        ctx.fill();

        // 黒曜石のゴツい男前・筋肉魔神輪郭
        const fg = ctx.createRadialGradient(-2, -4, 3, 0, 0, 24);
        fg.addColorStop(0, awak ? '#57534e' : '#44403c');
        fg.addColorStop(0.65, '#1c1917');
        fg.addColorStop(1, '#09090b');
        ctx.fillStyle = fg;
        ctx.strokeStyle = awak ? '#fef08a' : '#f97316';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-17, -12);
        ctx.lineTo(17, -12);
        ctx.lineTo(19, 4);
        ctx.lineTo(11, 16);
        ctx.lineTo(-11, 16);
        ctx.lineTo(-19, 4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 額＆頬を走る赤熱溶岩の亀裂（闘志ライン）
        ctx.strokeStyle = awak ? '#fef08a' : '#f97316';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-14, -7); ctx.lineTo(-5, -3);
        ctx.moveTo(14, -7);  ctx.lineTo(5, -3);
        ctx.moveTo(0, -12);  ctx.lineTo(0, -5);
        ctx.stroke();

        // 燃える黄金の闘志アイ
        [-6.8, 6.8].forEach((ex, i) => {
            if (isHit) {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(ex - 3, -3); ctx.lineTo(ex + 3, 1);
                ctx.moveTo(ex + 3, -3); ctx.lineTo(ex - 3, 1);
                ctx.stroke();
            } else {
                ctx.fillStyle = awak ? '#ffffff' : '#fde047';
                ctx.beginPath();
                ctx.moveTo(ex - 4.5, -2.5 + (i === 0 ? -1.5 : 1.5));
                ctx.lineTo(ex + 4.5, -2.5 + (i === 0 ? 1.5 : -1.5));
                ctx.lineTo(ex, 1.2);
                ctx.closePath();
                ctx.fill();
            }
        });

        // 豪快に食いしばる歯／雄叫び口
        if (isAtk || awak) {
            ctx.fillStyle = '#7f1d1d';
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-9, 5, 18, 7.5, 2.5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-7.5, 6, 15, 2.5);
        } else {
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-8, 6.5, 16, 4.5, 2); ctx.fill(); ctx.stroke();
        }

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'vulcan',
        name: 'バルカン・マッスル',
        title: '🌋 灼熱の筋肉火山神',
        type: 'boss',
        rawTypeLabel: '筋肉火山神・溶岩ダンベル＆ロウリュ噴火',
        color: '#ea580c',
        subColor: '#fde047',
        cardColorClass: 'text-orange-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオモード第5弾『地下迷宮と灼熱の筋肉源泉』全7話クリアで解放',
        rumorHint: '地下迷宮と灼熱の筋肉源泉シナリオ（AIKI・トトノイ親方・ギガパンプ・マンホールジャック集結で解禁）の最深部に眠る伝説の筋肉火山神。撃破でプレイアブル解放されるらしい…',
        desc: '溶岩パンプアップ・1000トンダンベル溶岩波・極熱ロウリュ大噴火',
        summary: 'シナリオ第5弾『地下迷宮と灼熱の筋肉源泉』最終ボス！被弾や技で体内マグマ熱量が上昇し火力UP＆全近接に火傷付与＋溶岩アーマー！HP40%以下で両肩のサウナストーン火口が噴火し、強攻撃溶岩波が2連発へ強化！',

        headRx: 19,
        headRy: 19,
        portraitScale: 0.90,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1620,
            atk: 1.27,
            speed: 5.7,
            cpuSpeed: 5.3,
            mtr: 1.18,
            jumpVy: -15.8,
            hpStep: 96,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: '1000トンダンベル剛打',
                cmd: '弱（灼熱ダンベル連打!）',
                attr: 'high',
                damage: 64,
                range: 204,
                startup: 5, active: 6, recovery: 6,
                lungeSpeed: 3.4, hitstun: 18, pushback: 12
            },
            light2: {
                name: '溶岩ラリアット',
                attr: 'mid',
                damage: 74,
                range: 222,
                startup: 5, active: 7, recovery: 7
            },
            light3: {
                name: 'マグマ・ダブルバイセップス衝撃波',
                attr: 'mid',
                damage: 110,
                range: 250,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '黒曜石ハンマー・ダンベル落とし',
                attr: 'mid',
                damage: 150,
                range: 258,
                startup: 7, active: 9, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'マグマダンベル・大地割り溶岩波',
                cmd: '強（地を這う溶岩波! 覚醒時2連波）',
                attr: 'low',
                damage: 140,
                range: 335,
                startup: 9, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '火砕流・マッスルショルダータックル',
                cmd: '→＋強（溶岩オーラ高速中段突進!）',
                attr: 'mid',
                damage: 156,
                range: 278,
                startup: 9, active: 10, recovery: 14,
                lungeSpeed: 16.0, hitstun: 26, pushback: 24,
                knockdown: true
            },
            lowHeavy: {
                name: '極熱ロウリュ・地下噴泉柱',
                cmd: '↓＋強（足元ロックオン溶岩＆蒸気柱!）',
                attr: 'low',
                damage: 130,
                range: 360,
                startup: 10, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 26, pushback: 14,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '1000トン・マグマベアハッグ粉砕',
                cmd: '崩しボタン（ガード粉砕＆大熱波火傷!）',
                attr: 'break',
                damage: 174,
                range: 280,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.4, hitstun: 30, pushback: 28,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '1万年のフルパンプ『火山大噴火プレス』',
                cmd: '超必殺（地下マグマ源泉＆1000トン火山爆発!!）',
                attr: 'super',
                damage: 385,
                range: 520,
                startup: 8, active: 30, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 40,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        createCustomState() {
            return {
                magmaHeat: 15,
                eruptionAwakened: false,
                vulcanArmorCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.x || 0;
            const hy = headInfo.y || 0;
            const sc = headInfo.scale || 1;
            const awak = isEruptionAwakened(fighter);
            const t = (fighter && fighter.animTime) || 0;
            drawVulcanHead(ctx, hx, hy, sc, faceState || 'normal', awak, t);
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkType = (fighter && fighter.attackType) || '';
            const atkVar = (fighter && fighter.attackVariant) || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isEruptionAwakened(fighter);
            const heatLv = getHeatLevel(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -18);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
            }

            // パンプアップ巨漢スケール（熱量＆覚醒でさらに一回りデカくなる！）
            const pumpSc = 0.96 + heatLv * 0.03 + (awak ? 0.05 : 0);
            ctx.scale(pumpSc, pumpSc);

            const breath = pose === 'ko' ? 0 : Math.sin(t * 0.13) * 2.5;
            let hipX = 0;
            let hipY = pose === 'crouch' ? -64 : (-92 + breath);
            let torsoLean = pose === 'walk' ? 0.10 : (pose === 'attack' ? 0.16 : 0.03);

            const walkSw = pose === 'walk' ? Math.sin(t * 0.25) * 18 : 0;
            let lFootX = -24 + walkSw, lFootY = 0;
            let rFootX = 26 - walkSw, rFootY = 0;
            if (pose === 'jump') { lFootX = -18; lFootY = -12; rFootX = 22; rFootY = -6; }

            let lHandX = -46, lHandY = hipY - 54 + breath;
            let rHandX = 48,  rHandY = hipY - 54 - breath;
            let lDumbAng = -0.35, rDumbAng = 0.35;

            if (pose === 'guard') {
                lHandX = 10; lHandY = hipY - 52;
                rHandX = 26; rHandY = hipY - 58;
                lDumbAng = 0; rDumbAng = 0;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 16) ? 1 : 0.35;
                if (atkType === 'super' || atkVar === 'heavy') {
                    // 両手の1000トンダンベルを頭上へ掲げて叩きつけ！
                    const slam = af >= 9 ? 1 : 0;
                    lHandX = slam ? 32 : -18;
                    lHandY = slam ? (hipY + 12) : (hipY - 115);
                    rHandX = slam ? 52 : 24;
                    rHandY = slam ? (hipY + 12) : (hipY - 115);
                    lDumbAng = slam ? 1.5 : 0.2;
                    rDumbAng = slam ? 1.5 : -0.2;
                } else if (atkVar === 'light3') {
                    // ダブルバイセップス・マッスルポーズ！
                    lHandX = -58; lHandY = hipY - 82;
                    rHandX = 58;  rHandY = hipY - 82;
                    lDumbAng = -0.8; rDumbAng = 0.8;
                } else {
                    rHandX = 44 + ext * 52;
                    rHandY = hipY - 48;
                    lHandX = -38 + ext * 16;
                    lHandY = hipY - 44;
                    rDumbAng = 1.25;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 62, shY = hipY - cosT * 62;

            // ① 足元のマグマ亀裂オーラ
            if (pose !== 'ko') {
                const mg = ctx.createRadialGradient(0, 0, 10, 0, 0, awak ? 105 : 74);
                mg.addColorStop(0, awak ? 'rgba(254, 240, 138, 0.55)' : 'rgba(249, 115, 22, 0.42)');
                mg.addColorStop(0.6, 'rgba(185, 28, 28, 0.26)');
                mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = mg;
                ctx.beginPath(); ctx.ellipse(0, 0, awak ? 105 : 74, 16, 0, 0, Math.PI * 2); ctx.fill();
            }

            // ② 後ろ腕（極太黒曜石マッスル腕＋1000トン溶岩ダンベル・後ろ曲げIK固定！）
            const lElb = H.solveIK(shX - 24, shY + 6, lHandX, lHandY, 34, 34, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 24, shY + 6, lElb.jx, lElb.jy, 17, 14, '#1c1917', awak ? '#fef08a' : '#ea580c');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 14, 11.5, '#292524', awak ? '#fef08a' : '#f97316');
            drawLavaDumbbell(ctx, lHandX, lHandY, lDumbAng, 1.0, awak);

            // ③ 脚（極太の黒曜石レッグ＆溶岩ブーツ）
            const lKnee = H.solveIK(hipX - 14, hipY, lFootX, lFootY - 12, 46, 46, 1, 'leg');
            const rKnee = H.solveIK(hipX + 14, hipY, rFootX, rFootY - 12, 46, 46, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 14, hipY, lKnee.jx, lKnee.jy, 19, 15, '#1c1917', '#ea580c');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY - 10, 15, 12, '#292524', '#ea580c');
            H.drawRoundedLimb(ctx, hipX + 14, hipY, rKnee.jx, rKnee.jy, 19, 15, '#292524', '#f97316');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY - 10, 15, 12, '#1c1917', '#f97316');
            [[lFootX, lFootY], [rFootX, rFootY]].forEach(([fx, fy]) => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = awak ? '#fef08a' : '#f97316'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.roundRect(fx - 13, fy - 14, 32, 14, 4); ctx.fill(); ctx.stroke();
            });

            // ④ 超巨漢マッスル胴体（黒曜石岩肌＋脈打つ溶岩血管＋両肩のサウナストーン火口！）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 逆三角形の極太マッチョ上体
            const torsoG = H.cGrad(ctx, awak ? 'vulc_t_a' : 'vulc_t', 'linear', [-44, -74, 44, 14], awak
                ? [[0, '#57534e'], [0.45, '#292524'], [1, '#7f1d1d']]
                : [[0, '#44403c'], [0.5, '#1c1917'], [1, '#09090b']]);
            ctx.fillStyle = torsoG;
            ctx.strokeStyle = awak ? '#fef08a' : '#ea580c'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-44, -68);
            ctx.quadraticCurveTo(0, -80, 44, -68);
            ctx.lineTo(28, 6);
            ctx.lineTo(-28, 6);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 脈打つ赤熱溶岩の大胸筋＆シックスパック血管！
            const veinCol = (awak || heatLv >= 2) ? '#fef08a' : '#f97316';
            ctx.strokeStyle = veinCol;
            ctx.lineWidth = awak ? 2.8 : (1.6 + heatLv * 0.4);
            ctx.beginPath();
            // 大胸筋ライン
            ctx.moveTo(-34, -50); ctx.quadraticCurveTo(-16, -34, -2, -46);
            ctx.moveTo(34, -50);  ctx.quadraticCurveTo(16, -34, 2, -46);
            // シックスパック溶岩溝
            ctx.moveTo(0, -64); ctx.lineTo(0, -6);
            ctx.moveTo(-16, -32); ctx.lineTo(16, -32);
            ctx.moveTo(-14, -20); ctx.lineTo(14, -20);
            ctx.stroke();

            // 赤い熱波まわし＆金バックルベルト
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.roundRect(-29, -8, 58, 17, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#991b1b';
            ctx.beginPath(); ctx.moveTo(-12, 9); ctx.lineTo(12, 9); ctx.lineTo(8, 30); ctx.lineTo(-8, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();

            // 両肩に背負う巨大なサウナストーン火口×2！
            drawShoulderCrater(ctx, -34, -70, 0.92, t, awak);
            drawShoulderCrater(ctx,  34, -70, 0.92, t + 18, awak);

            // ⑤ 頭部描画
            state.drawFace(ctx, { x: 0, y: -88, scale: 1.15 });
            ctx.restore();

            // ⑥ 前腕（極太黒曜石マッスル腕＋1000トン溶岩ダンベル）
            const rElb = H.solveIK(shX + 24, shY + 6, rHandX, rHandY, 34, 34, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 24, shY + 6, rElb.jx, rElb.jy, 17.5, 14.5, '#292524', awak ? '#fef08a' : '#f97316');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 14.5, 12, '#44403c', awak ? '#fef08a' : '#fb923c');
            drawLavaDumbbell(ctx, rHandX, rHandY, rDumbAng, 1.05, awak);

            // 頭上ステータスバッジ（マグマ熱量／覚醒・反転補正）
            if (pose !== 'ko' && (awak || heatLv >= 1)) {
                ctx.save();
                ctx.translate(hipX, hipY - 146);
                if (facingDir < 0) ctx.scale(-1, 1);
                const label = awak ? '🌋🔥 極熱ロウリュ大噴火!!' : `🌋 マグマ熱量 LV.${heatLv} (+${heatLv * 4}%)`;
                const bw = awak ? 142 : 122;
                ctx.fillStyle = awak ? 'rgba(69, 10, 10, 0.94)' : 'rgba(28, 12, 6, 0.90)';
                ctx.strokeStyle = awak ? '#fef08a' : '#f97316'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.8px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'lavaWaveProj') {
                // 地を這う灼熱溶岩波
                ctx.save();
                const g = ctx.createRadialGradient(0, 10, 4, 0, 0, 46);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.35, '#fef08a');
                g.addColorStop(0.7, awak ? 'rgba(239, 68, 68, 0.92)' : 'rgba(249, 115, 22, 0.90)');
                g.addColorStop(1, 'rgba(127, 29, 29, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(-36, 24);
                ctx.quadraticCurveTo(-8, -42 - Math.sin(f * 0.6) * 8, 28, -14);
                ctx.quadraticCurveTo(38, 10, 28, 24);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            } else if (effect.kind === 'loylyGeyserTrap') {
                // ↓＋強『極熱ロウリュ・地下噴泉柱』(worldSpace)
                const gY = effect.y;
                const lockPhase = f < 10;
                if (lockPhase) {
                    const p = f / 10;
                    ctx.strokeStyle = awak ? '#fef08a' : '#f97316';
                    ctx.lineWidth = 3.2;
                    ctx.beginPath(); ctx.ellipse(effect.x, gY - 4, 72 * (1.2 - p * 0.2), 15, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
                    ctx.fill();
                } else {
                    const fade = Math.max(0, 1 - (f - 10) / 18);
                    const colW = (awak ? 112 : 92) * (0.85 + fade * 0.25);
                    const bg = ctx.createLinearGradient(effect.x - colW * 0.5, 0, effect.x + colW * 0.5, 0);
                    bg.addColorStop(0, 'rgba(239, 68, 68, 0)');
                    bg.addColorStop(0.25, `rgba(249, 115, 22, ${(0.82 * fade).toFixed(2)})`);
                    bg.addColorStop(0.5, `rgba(254, 249, 195, ${(0.95 * fade).toFixed(2)})`);
                    bg.addColorStop(0.75, `rgba(249, 115, 22, ${(0.82 * fade).toFixed(2)})`);
                    bg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                    ctx.fillStyle = bg;
                    ctx.fillRect(effect.x - colW * 0.5, 0, colW, gY + 10);
                    // 噴き上がる白熱ロウリュ蒸気雲
                    for (let s = 0; s < 5; s++) {
                        ctx.fillStyle = `rgba(255, 247, 237, ${(0.65 * fade).toFixed(2)})`;
                        ctx.beginPath();
                        ctx.arc(effect.x + (s - 2) * 26, gY - 60 - (f - 10) * 12 - (s % 2) * 25, 22 + s * 3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            } else if (effect.kind === 'volcanoPressSuper') {
                // 超必殺：地下マグマ源泉＆1000トン溶岩ダンベル火山大噴火プレス！(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const p = f / 56;
                const alpha = p < 0.12 ? (p / 0.12) : (p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1);
                const tx = effect.x;
                const gY = effect.y;

                ctx.save();
                ctx.globalAlpha = alpha;

                // 灼熱の地下マグマ源泉暗転
                const sky = ctx.createLinearGradient(0, 0, 0, Ht);
                sky.addColorStop(0, 'rgba(35, 6, 4, 0.86)');
                sky.addColorStop(0.55, 'rgba(153, 27, 27, 0.72)');
                sky.addColorStop(1, 'rgba(249, 115, 22, 0.65)');
                ctx.fillStyle = sky;
                ctx.fillRect(0, 0, W, Ht);

                // 背景に噴き上がるマグマ火柱×4
                for (let k = 0; k < 4; k++) {
                    const px = 120 + k * 220;
                    const ph = 180 + Math.sin(f * 0.35 + k * 1.4) * 60;
                    const pg = ctx.createLinearGradient(px, gY, px, gY - ph);
                    pg.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
                    pg.addColorStop(0.5, 'rgba(239, 68, 68, 0.55)');
                    pg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                    ctx.fillStyle = pg;
                    ctx.fillRect(px - 26, gY - ph, 52, ph);
                }

                // 頭上から超巨大な1000トン溶岩ダンベルが落下プレス！
                const dropP = Math.min(1, Math.max(0, (f - 6) / 24));
                const dumbY = -60 + dropP * (gY - 40);
                drawLavaDumbbell(ctx, tx, dumbY, Math.PI * 0.5, 3.6, true);

                // 着弾後の火山大噴火ドーム爆発（f >= 30）
                if (f >= 30) {
                    const bp = (f - 30) / 26;
                    const rad = 110 + bp * 260;
                    const eg = ctx.createRadialGradient(tx, gY - 40, 16, tx, gY - 40, rad);
                    eg.addColorStop(0, '#ffffff');
                    eg.addColorStop(0.35, '#fef08a');
                    eg.addColorStop(0.7, 'rgba(239, 68, 68, 0.85)');
                    eg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = eg;
                    ctx.beginPath(); ctx.arc(tx, gY - 40, rad, 0, Math.PI * 2); ctx.fill();
                }

                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 4;
                ctx.font = '900 22px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const cap = f >= 30 ? '🌋💥 1万年のフルパンプ・火山大噴火!!' : '🌋🏋️ 1000トン溶岩ダンベル・超跳躍!!';
                ctx.strokeText(cap, W * 0.5, 76);
                ctx.fillText(cap, W * 0.5, 76);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isEruptionAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { magmaHeat: 15, eruptionAwakened: false, vulcanArmorCd: 0 });
            cs.magmaHeat = Math.min(100, (cs.magmaHeat || 0) + 7);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                vulcanAudio.playMagmaSlam(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('💪🔥 マグマ・ダブルバイセップス!!', fighter.x, fighter.y - 245, '#fde047');
                }
            } else if (moveKey === 'heavy') {
                // 強：マグマダンベル・大地割り溶岩波（覚醒時は2連波！）
                vulcanAudio.playMagmaSlam(true);
                battleCtx.shakeScreen(12, 10);
                battleCtx.spawnCallout(awak ? '🌋🔥 大地割り・二連溶岩波!!' : '🌋 マグマダンベル・大地割り溶岩波!!', fighter.x, fighter.y - 250, '#fb923c');
                const waves = awak ? [8, 17] : [8];
                waves.forEach((d, idx) => {
                    battleCtx.spawnProjectile({
                        kind: 'lavaWaveProj',
                        name: '大地割り溶岩波',
                        delayFrames: d,
                        y: battleCtx.GROUND_Y - 28,
                        speed: (awak ? 15.8 : 13.8) + idx * 1.4,
                        radius: 36,
                        hitHeight: 102,
                        damage: awak ? 96 : 134,
                        hitLevel: 'low',
                        causesKnockdown: true,
                        data: { awak },
                        onHit(owner, target) {
                            if (target && target.hp > 0 && target.id !== 'matron') {
                                target.burnTimer = Math.max(target.burnTimer || 0, 150);
                            }
                        }
                    });
                });
            } else if (moveKey === 'fwdHeavy') {
                vulcanAudio.playLoylySteam(false);
                battleCtx.spawnCallout('🌋💨 火砕流・マッスルショルダータックル!!', fighter.x, fighter.y - 245, '#fde047');
                battleCtx.spawnImpactRing(fighter.x + dir * 32, fighter.y - 95, '#f97316', '#fef08a', 125, 6, 14);
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：極熱ロウリュ・地下噴泉柱
                vulcanAudio.playLoylySteam(true);
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 225);
                const deltaX = Math.max(-45, Math.min(370, (rawTargetX - fighter.x) * dir));
                const geyserX = Math.max(battleCtx.STAGE_LEFT + 34, Math.min(battleCtx.STAGE_RIGHT - 34, fighter.x + dir * Math.max(85, deltaX)));
                battleCtx.spawnCallout('♨️🌋 極熱ロウリュ・地下噴泉柱!!', geyserX, battleCtx.GROUND_Y - 235, '#fef08a');

                battleCtx.spawnEffect({
                    kind: 'loylyGeyserTrap',
                    x: geyserX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true,
                    data: { awak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 10 && fx.data && !fx.data.hitDone) {
                            vulcanAudio.playLoylySteam(false);
                            ctx2.shakeScreen(14, 11);
                            ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 12, '#f97316', '#fef08a', 155, 7, 15);
                            if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                if (Math.abs(opponent.x - fx.x) <= (awak ? 94 : 82)) {
                                    fx.data.hitDone = true;
                                    fighter.hasHit = true;
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 80, '#fde047', 22);
                                    ctx2.resolveHit(opponent, {
                                        name: '極熱ロウリュ・地下噴泉柱',
                                        variant: 'lowHeavy',
                                        baseType: 'heavy',
                                        damage: awak ? 146 : 128,
                                        hitstun: 26,
                                        pushback: 14,
                                        launchVy: -11.0,
                                        meterGain: 15,
                                        hitLevel: 'low',
                                        causesKnockdown: true
                                    });
                                    if (!fighter.wasBlocked && opponent.hp > 0 && opponent.id !== 'matron') {
                                        opponent.burnTimer = Math.max(opponent.burnTimer || 0, 180);
                                    }
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                vulcanAudio.playMagmaSlam(true);
                battleCtx.spawnCallout('🏋️💥 1000トン・マグマベアハッグ粉砕!!', fighter.x, fighter.y - 250, '#fb923c');
            } else if (moveKey === 'super') {
                vulcanAudio.playVolcanoErupt();
                battleCtx.flashScreen('#f97316', 14);
                battleCtx.shakeScreen(18, 14);
                battleCtx.spawnCallout('🌋🏋️ 1万年のフルパンプ『火山大噴火プレス』!!', fighter.x, fighter.y - 265, '#fef08a');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 210));

                battleCtx.spawnEffect({
                    kind: 'volcanoPressSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 56,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [14, 20, 26, 32, 40];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = (fx.frame === 40);
                            if (Math.abs(opponent.x - fx.x) <= 225) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    vulcanAudio.playVolcanoErupt();
                                    ctx2.flashScreen('#ffffff', 12);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 80, '#fef08a', '#ef4444', 250, 10, 22);
                                } else {
                                    vulcanAudio.playMagmaSlam(false);
                                }
                                ctx2.shakeScreen(isFinal ? 28 : 9, isFinal ? 20 : 8);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 85, isFinal ? '#ffffff' : '#f97316', isFinal ? 30 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '1万年のフルパンプ・火山大爆発' : '火山大噴火プレス',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 182 : 166) : (awak ? 56 : 52),
                                    hitstun: isFinal ? 46 : 18,
                                    pushback: isFinal ? 40 : 4,
                                    launchVy: isFinal ? -14.5 : -2.5,
                                    meterGain: 0,
                                    hitLevel: 'mid',
                                    isSuper: isFinal,
                                    isSuperIntermediate: !isFinal,
                                    causesKnockdown: isFinal
                                });
                                if (opponent.hp > 0 && opponent.id !== 'matron') {
                                    opponent.burnTimer = Math.max(opponent.burnTimer || 0, 210);
                                }
                            }
                        }
                    }
                });
            }
        },

        onHit(fighter, opponent, damage, battleCtx) {
            if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
            const cs = fighter.customState || (fighter.customState = { magmaHeat: 15, eruptionAwakened: false, vulcanArmorCd: 0 });
            const prevLv = getHeatLevel(fighter);
            cs.magmaHeat = Math.min(100, (cs.magmaHeat || 0) + 10);
            const nextLv = getHeatLevel(fighter);
            if (nextLv > prevLv) {
                battleCtx.spawnCallout(`🌋 マグマ・パンプアップ LV.${nextLv}!!`, fighter.x, fighter.y - 245, '#fde047');
            }
            if (nextLv >= 1 || isEruptionAwakened(fighter)) {
                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 140);
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { magmaHeat: 15, eruptionAwakened: false, vulcanArmorCd: 0 });
            const prevLv = getHeatLevel(fighter);
            cs.magmaHeat = Math.min(100, (cs.magmaHeat || 0) + 14);
            const nextLv = getHeatLevel(fighter);
            if (nextLv > prevLv && fighter.hp > 0) {
                vulcanAudio.playLoylySteam(false);
                battleCtx.spawnCallout(`🌋🔥 被弾加熱!! マグマ熱量 LV.${nextLv}!!`, fighter.x, fighter.y - 245, '#fb923c');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { magmaHeat: 15, eruptionAwakened: false, vulcanArmorCd: 0 });
            if ((cs.vulcanArmorCd || 0) > 0) cs.vulcanArmorCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『極熱ロウリュ大噴火』覚醒発動！
            if (!cs.eruptionAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.eruptionAwakened = true;
                cs.magmaHeat = 100;
                vulcanAudio.playVolcanoErupt();
                battleCtx.flashScreen('#f97316', 14);
                battleCtx.shakeScreen(18, 14);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 120, '#f97316', '#fef08a', 225, 9, 20);
                battleCtx.spawnCallout('🌋🔥 極熱ロウリュ大噴火覚醒!! (攻撃+16%・二連溶岩波解放!)', fighter.x, fighter.y - 260, '#fef08a');
                const opp = battleCtx.opponent;
                if (opp && opp.hp > 0 && Math.abs(opp.x - fighter.x) < 250) {
                    opp.vx = (opp.x >= fighter.x ? 1 : -1) * 16;
                }
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.eruptionAwakened && fighter.state !== 'attack') {
                cs.eruptionAwakened = false;
                cs.magmaHeat = 15;
            }

            const baseAtk = fighter.baseAtkMult || 1.27;
            const heatBonus = getHeatLevel(fighter) * 0.04;
            const awakeBonus = cs.eruptionAwakened ? 0.16 : 0;
            fighter.atkMult = Number((baseAtk * (1 + heatBonus + awakeBonus)).toFixed(3));
            if (cs.eruptionAwakened && playing && fighter.hp > 0) {
                if (fighter.meter < 100) fighter.meter = Math.min(100, fighter.meter + 0.11);
                if (fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                    fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.15));
                }
            }
        }
    });
})();
