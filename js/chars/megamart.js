'use strict';
/**
 * シナリオモード第3弾『商店街・大特売ウォーズ』最終ボス＆クリア報酬キャラ：
 * 超巨大レジロボ・メガマート・オメガ (megamart)
 * - 解放条件：シナリオモード第3弾『商店街・大特売ウォーズ』全6話クリアでプレイアブル解放！
 * - 見た目：ショッピングカート戦車の下半身に、巨大なキャッシュレジスター胴体＆光る価格LCD画面、
 *   頭部に「MEGA MART Ω」のネオン冠＆バーコード赤目バイザー、左腕に巨大な『自動ドア挟みプレス』、
 *   右腕に『バーコードスキャナー砲』を備えた資本主義の権化ロボット！
 * - 固有スキル①『定価3倍スキャン＆鉄カート装甲』：
 *   クールダウン付き軽打撃アーマー（80ダメ未満・非ダウン耐性）を持つ！
 *   強『バーコード砲』＆崩し『自動ドア強制精算』がヒットすると、相手の超必殺ゲージを没収（課税！）し、
 *   4.5秒間『定価3倍タグ（被ダメ+20%）』を貼り付ける！
 * - 固有スキル②『棚卸し・閉店大暴走（HP40%以下ピンチ覚醒）』：
 *   胸のレジ画面が真っ赤な『閉店セール!!』へ切り替わり、頭上パトランプ＆火花が暴発！
 *   攻撃力+16%・ゲージ自動回復・強攻撃のレーザーに特売缶詰2連発の追撃が追加！
 * - 必殺技群：
 *   ・弱／連携：自動ドア挟み打ち ➔ キャッシュドロワー強打 ➔ 鋼鉄カート体当たり
 *   ・強：定価3倍・バーコードスキャナー砲（赤色レーザー＆ゲージ没収＆定価3倍タグ！覚醒時は特売缶詰追撃！）
 *   ・→＋強：暴走カート戦車・突貫プレス（高速中段クラッシュ突進！）
 *   ・↓＋強：特売缶詰アバランチ（足元を転がる下段特売缶詰×2／覚醒時は3連射！）
 *   ・崩：自動ドア挟みプレス・強制精算（巨大ガラス扉でガード粉砕＆ゲージ-18%没収！）
 *   ・超必殺：全額一括精算『クレジット・クラッシュ』（巨大レシート帯拘束＋極太バーコード砲＆レジ大爆発！）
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

    const megaAudio = {
        // バーコードスキャナー「ピッ！」＋レジ「チーン!!」
        playScanRegister(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const g1 = ac.createGain();
            o1.type = 'square';
            o1.frequency.setValueAtTime(2200, now);
            g1.gain.setValueAtTime(0.11, now);
            g1.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
            o1.connect(g1); g1.connect(ac.destination);
            o1.start(now); o1.stop(now + 0.075);

            if (heavy) {
                [1568, 2349, 3136].forEach((f, idx) => {
                    const o = ac.createOscillator();
                    const g = ac.createGain();
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(f, now + 0.06 + idx * 0.02);
                    g.gain.setValueAtTime(0.14, now + 0.06 + idx * 0.02);
                    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42 + idx * 0.02);
                    o.connect(g); g.connect(ac.destination);
                    o.start(now + 0.06 + idx * 0.02); o.stop(now + 0.45 + idx * 0.02);
                });
            }
        },
        // 自動ドア＆鉄カート重衝撃音
        playDoorSlam(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = heavy ? 'sawtooth' : 'triangle';
            o.frequency.setValueAtTime(heavy ? 180 : 280, now);
            o.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.28 : 0.14));
            g.gain.setValueAtTime(heavy ? 0.26 : 0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.30 : 0.16));
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + (heavy ? 0.32 : 0.18));
        },
        // 閉店大暴走アラーム＆レジ爆発
        playClosingAlarm() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [660, 880, 660, 1174].forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sawtooth';
                const t0 = now + i * 0.085;
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.13, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.10);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.11);
            });
            this.playScanRegister(true);
        }
    };

    function isClosingAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.closingAwakened);
    }

    function applyOverpricedDebuff(opponent, meterDrain, battleCtx) {
        if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
        const ocs = opponent.customState || (opponent.customState = {});
        const already = (ocs.overpricedTimer || 0) > 0;
        ocs.overpricedTimer = 270; // 4.5秒間 被ダメ+20%
        if (meterDrain > 0) {
            opponent.meter = Math.max(0, (opponent.meter || 0) - meterDrain);
        }
        megaAudio.playScanRegister(true);
        battleCtx.spawnCallout(`🏷️💸 定価3倍課税!! (ゲージ-${meterDrain}%＆被ダメ+20%)`, opponent.x, opponent.y - 195, '#f87171');
        if (!already) {
            battleCtx.spawnEffect({
                kind: 'overpricedTag',
                x: opponent.x,
                y: opponent.y - 135,
                life: 270,
                worldSpace: true,
                onUpdate(fx) {
                    if (!opponent || opponent.hp <= 0 || opponent.state === 'ko' || !opponent.customState || (opponent.customState.overpricedTimer || 0) <= 0) {
                        fx.life = 0;
                        return;
                    }
                    fx.x = opponent.x;
                    fx.y = opponent.y - 135;
                    fx.life = Math.min(fx.life, opponent.customState.overpricedTimer);
                }
            });
        }
    }

    // 特売缶詰スプライト描画
    function drawSaleCan(ctx, x, y, rot, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.fillStyle = awak ? '#ef4444' : '#0284c7';
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-13, -10, 26, 20, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-11, -5, 22, 10);
        ctx.fillStyle = '#dc2626';
        ctx.font = '900 8px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('定価3倍', 0, 3);
        ctx.restore();
    }

    // 頭部：巨大レジロボAIバイザー＋「Ω」ネオン冠
    function drawMegaMartHead(ctx, hx, hy, sc, fs, awak, t) {
        const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
        const isHit = (fs === 'hit' || fs === 'heavyHit' || fs === 'ko');

        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(sc || 1, sc || 1);

        // 頭上のパトランプ＆「MEGA Ω」ネオン冠
        const blink = ((t || 0) % 14) < 7;
        ctx.fillStyle = (awak || isAtk) ? (blink ? '#ef4444' : '#fde047') : '#38bdf8';
        ctx.beginPath(); ctx.arc(-16, -24, 5.2, 0, Math.PI * 2); ctx.arc(16, -24, 5.2, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = awak ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-18, -14); ctx.lineTo(-14, -29); ctx.lineTo(14, -29); ctx.lineTo(18, -14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = awak ? '#fde047' : '#38bdf8';
        ctx.font = '900 12px "Black Ops One", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Ω', 0, -17);

        // 重装甲ホワイト×ブルーのロボット頭部筐体
        const hg = ctx.createLinearGradient(-22, -16, 22, 16);
        hg.addColorStop(0, '#f8fafc');
        hg.addColorStop(0.55, '#cbd5e1');
        hg.addColorStop(1, '#475569');
        ctx.fillStyle = hg;
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(-21, -15, 42, 31, 6); ctx.fill(); ctx.stroke();

        // 漆黒バイザーモニター＋赤いバーコードスキャナーアイ！
        ctx.fillStyle = '#020617';
        ctx.fillRect(-17, -10, 34, 16);
        const scanX = Math.sin((t || 0) * 0.22) * 10;
        const eyeCol = isHit ? '#38bdf8' : (awak ? '#fde047' : '#ef4444');
        ctx.strokeStyle = eyeCol; ctx.lineWidth = isAtk || awak ? 3.4 : 2.4;
        ctx.beginPath(); ctx.moveTo(-15, -2); ctx.lineTo(15, -2); ctx.stroke();
        // 左右に走るレーザーコア光点
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(scanX, -2, 3.4, 0, Math.PI * 2); ctx.fill();

        // スピーカー口グリル（「いらっしゃいませ！」）
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
        for (let gx = -12; gx <= 12; gx += 4) {
            ctx.beginPath(); ctx.moveTo(gx, 9); ctx.lineTo(gx, 14); ctx.stroke();
        }

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'megamart',
        name: 'メガマート・オメガ',
        title: '🛒 超巨大レジロボ店長',
        type: 'boss',
        rawTypeLabel: '超巨大レジロボ・定価3倍課税＆自動ドア',
        color: '#38bdf8',
        subColor: '#ef4444',
        cardColorClass: 'text-sky-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオモード第3弾『商店街・大特売ウォーズ』全6話クリアで解放',
        rumorHint: '商店街大特売ウォーズシナリオ（鉄鍋の源さん・カリン・サチコ・タナカ集結で解禁）の最終話に君臨する超巨大レジロボ店長。撃破でプレイアブル解放されるらしい…',
        desc: '鉄カート装甲・定価3倍ゲージ没収＆自動ドア挟みプレス',
        summary: 'シナリオ第3弾『商店街・大特売ウォーズ』最終ボス！強『バーコード砲』や崩し『自動ドア挟みプレス』で相手のゲージを没収＆被ダメ+20%の定価3倍課税！HP40%以下で『閉店大暴走』し特売缶詰を乱射！',

        headRx: 21,
        headRy: 18,
        portraitScale: 0.90,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1560,
            atk: 1.25,
            speed: 5.5,
            cpuSpeed: 5.1,
            mtr: 1.20,
            jumpVy: -15.4,
            hpStep: 94,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: '自動ドア挟み打ち',
                cmd: '弱（鋼鉄ドア連続バッシュ!）',
                attr: 'high',
                damage: 62,
                range: 205,
                startup: 5, active: 6, recovery: 6,
                lungeSpeed: 2.6, hitstun: 18, pushback: 12
            },
            light2: {
                name: 'キャッシュドロワー強打',
                attr: 'mid',
                damage: 70,
                range: 222,
                startup: 5, active: 7, recovery: 7
            },
            light3: {
                name: '鋼鉄カート体当たり',
                attr: 'mid',
                damage: 106,
                range: 248,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '店頭シャッター叩きつけ',
                attr: 'mid',
                damage: 146,
                range: 256,
                startup: 7, active: 9, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '定価3倍・バーコードスキャナー砲',
                cmd: '強（レーザー＆ゲージ-14%・定価3倍課税!）',
                attr: 'high',
                damage: 138,
                range: 340,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '暴走カート戦車・突貫プレス',
                cmd: '→＋強（鋼鉄カートの高速中段突進!）',
                attr: 'mid',
                damage: 154,
                range: 276,
                startup: 9, active: 10, recovery: 14,
                lungeSpeed: 15.8, hitstun: 26, pushback: 24,
                knockdown: true
            },
            lowHeavy: {
                name: '特売缶詰アバランチ',
                cmd: '↓＋強（足元を転がる下段缶詰弾×2〜3!）',
                attr: 'low',
                damage: 124,
                range: 320,
                startup: 9, active: 10, recovery: 14,
                lungeSpeed: 0, hitstun: 25, pushback: 14,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '自動ドア挟みプレス・強制精算',
                cmd: '崩しボタン（巨大扉粉砕＆ゲージ-18%課税!）',
                attr: 'break',
                damage: 170,
                range: 282,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 3.8, hitstun: 30, pushback: 26,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '全額一括精算『クレジット・クラッシュ』',
                cmd: '超必殺（巨大レシート拘束＆極太バーコード砲!!）',
                attr: 'super',
                damage: 375,
                range: 520,
                startup: 8, active: 30, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 38,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        createCustomState() {
            return {
                closingAwakened: false,
                megamartArmorCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.x || 0;
            const hy = headInfo.y || 0;
            const sc = headInfo.scale || 1;
            const awak = isClosingAwakened(fighter);
            const t = (fighter && fighter.animTime) || 0;
            drawMegaMartHead(ctx, hx, hy, sc, faceState || 'normal', awak, t);
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkType = (fighter && fighter.attackType) || '';
            const atkVar = (fighter && fighter.attackVariant) || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isClosingAwakened(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -18);
                ctx.rotate(-0.28);
                ctx.globalAlpha = 0.80;
            }
            const giantScale = 0.94;
            ctx.scale(giantScale, giantScale);

            const rumble = pose === 'walk' ? Math.sin(t * 0.45) * 2.5 : Math.sin(t * 0.14) * 1.2;
            const bodyY = pose === 'crouch' ? -62 : (-86 + rumble);
            const wheelRot = pose === 'walk' ? t * 0.35 : t * 0.04;

            // ① 覚醒時の特売パトランプ＆火花オーラ
            if (awak && pose !== 'ko') {
                const ag = ctx.createRadialGradient(0, -125, 18, 0, -125, 138);
                ag.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
                ag.addColorStop(0.55, 'rgba(250, 204, 21, 0.22)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.ellipse(0, -125, 138, 128, 0, 0, Math.PI * 2); ctx.fill();
            }

            // ② 下半身：超重装甲ショッピングカート戦車＆回転キャスター車輪×3
            ctx.save();
            // 戦車シャーシ台座
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = awak ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(-72, -48, 144, 34, 8); ctx.fill(); ctx.stroke();
            // ショッピングカート格子カゴ（前面装甲）
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.0;
            for (let gx = -56; gx <= 56; gx += 16) {
                ctx.beginPath(); ctx.moveTo(gx, -46); ctx.lineTo(gx, -16); ctx.stroke();
            }
            ctx.beginPath(); ctx.moveTo(-70, -32); ctx.lineTo(70, -32); ctx.stroke();
            // 前面バンパーの警告縞
            ctx.fillStyle = '#facc15';
            ctx.fillRect(58, -46, 14, 30);
            ctx.fillStyle = '#09090b';
            ctx.fillRect(62, -42, 6, 8); ctx.fillRect(62, -28, 6, 8);

            // 回転する大型カート車輪×3
            [-48, 0, 48].forEach(wx => {
                ctx.save();
                ctx.translate(wx, -13);
                ctx.rotate(wheelRot);
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3.0;
                ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = awak ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke();
                ctx.restore();
            });
            ctx.restore();

            // ③ 後ろ腕：巨大『自動ドア挟みプレス』（ガラス＆アルミ枠の電動扉アーム！）
            const doorExt = (pose === 'attack' && (atkType === 'special' || atkVar === 'light' || atkVar === 'comboHeavy') && af >= 3 && af <= 16) ? 1 : 0;
            const lDoorX = -56 + doorExt * 112;
            const lDoorY = bodyY - 56;
            H.drawRoundedLimb(ctx, -38, bodyY - 82, -58, bodyY - 70, 11, 9, '#475569', '#0f172a');
            H.drawRoundedLimb(ctx, -58, bodyY - 70, lDoorX, lDoorY, 9, 8, '#64748b', '#0f172a');
            // 自動ドアパネル（半透明ガラス＋『自動』ステッカー）
            ctx.save();
            ctx.translate(lDoorX, lDoorY);
            ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.roundRect(-16, -34, 34, 68, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(-10, -6, 22, 12);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 9px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('自動', 1, 3.5);
            ctx.restore();

            // ④ メイン胴体：超巨大キャッシュレジスター装甲＆LCD価格画面＆飛び出すドロワー！
            ctx.save();
            ctx.translate(0, bodyY);

            // 背後の商品陳列棚タワー（缶詰＆特売POP）
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
            ctx.fillRect(-58, -118, 116, 42); ctx.strokeRect(-58, -118, 116, 42);
            [-40, -14, 14, 40].forEach((cx, i) => {
                drawSaleCan(ctx, cx, -104, 0, awak || i % 2 === 0);
            });

            // 巨大レジスター筐体本体
            const regG = H.cGrad(ctx, awak ? 'mega_body_a' : 'mega_body', 'linear', [-54, -98, 54, 42], awak
                ? [[0, '#fef2f2'], [0.45, '#cbd5e1'], [1, '#450a0a']]
                : [[0, '#f8fafc'], [0.45, '#cbd5e1'], [1, '#1e293b']]);
            ctx.fillStyle = regG;
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-48, -94); ctx.lineTo(48, -94);
            ctx.lineTo(56, 36);   ctx.lineTo(-56, 36);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 企業ブルー／覚醒レッドの巨大モール帯
            ctx.fillStyle = awak ? '#dc2626' : '#0284c7';
            ctx.fillRect(-49, -86, 98, 16);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 10px "Black Ops One", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('MEGA MART OMEGA', 0, -74.5);

            // 胸の大型価格LCDスクリーン（反転補正で文字が必ず読める！）
            ctx.save();
            ctx.translate(0, -48);
            ctx.fillStyle = '#020617';
            ctx.strokeStyle = awak ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.roundRect(-40, -18, 80, 34, 4); ctx.fill(); ctx.stroke();
            if (facingDir < 0) ctx.scale(-1, 1);
            ctx.fillStyle = awak ? (((t % 12) < 6) ? '#fde047' : '#ef4444') : '#4ade80';
            ctx.font = '900 13px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(awak ? '閉店暴走!!' : '¥999,999', 0, -1);
            ctx.fillStyle = awak ? '#fca5a5' : '#bae6fd';
            ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
            ctx.fillText(awak ? '在庫一掃モード' : '全品定価3倍中', 0, 11);
            ctx.restore();

            // レジキーパッドボタン列
            for (let row = 0; row < 2; row++) {
                for (let col = 0; col < 5; col++) {
                    ctx.fillStyle = (col === 4) ? '#ef4444' : '#334155';
                    ctx.fillRect(-36 + col * 15, -24 + row * 11, 11, 7);
                }
            }

            // キャッシュドロワー（攻撃時にガシャーンと前方へ飛び出す！）
            const drawerOut = (pose === 'attack' && af >= 3 && af <= 15) ? 24 : 0;
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.roundRect(-44 + drawerOut, 4, 88, 24, 3); ctx.fill(); ctx.stroke();
            if (drawerOut > 0) {
                ctx.fillStyle = '#fde047';
                ctx.fillRect(-28 + drawerOut, 8, 56, 6);
            }

            // ⑤ 頭部描画
            state.drawFace(ctx, { x: 0, y: -112, scale: 1.15 });
            ctx.restore();

            // ⑥ 前腕：巨大『バーコードスキャナー砲』
            const gunExt = (pose === 'attack' && af >= 3 && af <= 16) ? 1 : 0;
            const rHandX = 62 + gunExt * 34;
            const rHandY = bodyY - 52;
            H.drawRoundedLimb(ctx, 44, bodyY - 78, 58, bodyY - 62, 12, 10, '#64748b', '#0f172a');
            H.drawRoundedLimb(ctx, 58, bodyY - 62, rHandX, rHandY, 10, 9, '#94a3b8', '#0f172a');

            // スキャナー砲身
            ctx.save();
            ctx.translate(rHandX, rHandY);
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = awak ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.roundRect(-10, -14, 48, 28, 6); ctx.fill(); ctx.stroke();
            // 砲口赤色レーザーレンズ
            ctx.fillStyle = (pose === 'attack' || awak) ? '#ef4444' : '#991b1b';
            ctx.fillRect(34, -10, 8, 20);
            if (pose === 'attack' && af >= 4 && af <= 16) {
                const lg = ctx.createRadialGradient(42, 0, 2, 42, 0, 28);
                lg.addColorStop(0, '#ffffff');
                lg.addColorStop(0.45, 'rgba(239, 68, 68, 0.85)');
                lg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = lg;
                ctx.beginPath(); ctx.arc(42, 0, 28, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();

            // 頭上覚醒バッジ（反転補正）
            if (awak && pose !== 'ko') {
                ctx.save();
                ctx.translate(0, -242);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(69, 10, 10, 0.94)';
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-70, -8, 140, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🛒🔥 棚卸し・閉店大暴走!!', 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'overpricedTag') {
                ctx.save();
                ctx.translate(effect.x, effect.y - 45);
                ctx.rotate(-0.1);
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(-38, -12, 76, 24, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 10px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('💸 定価3倍!', 0, 3.5);
                ctx.restore();
            } else if (effect.kind === 'barcodeLaserProj') {
                // 赤色バーコードスキャンレーザー弾
                ctx.save();
                const lg = ctx.createLinearGradient(-44, 0, 28, 0);
                lg.addColorStop(0, 'rgba(239, 68, 68, 0)');
                lg.addColorStop(0.5, '#ef4444');
                lg.addColorStop(1, '#ffffff');
                ctx.fillStyle = lg;
                ctx.fillRect(-44, -9, 72, 18);
                // 縦バーコード縞模様
                ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                [-14, -6, 2, 10, 16].forEach((bx, i) => {
                    ctx.fillRect(bx, -14, i % 2 === 0 ? 3 : 1.5, 28);
                });
                ctx.restore();
            } else if (effect.kind === 'saleCanProj') {
                drawSaleCan(ctx, 0, 0, f * 0.42, awak);
            } else if (effect.kind === 'creditCrashSuper') {
                // 超必殺：巨大レシート拘束＆極太バーコード砲＆レジ大爆発！(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const p = f / 54;
                const alpha = p < 0.12 ? (p / 0.12) : (p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1);
                const dir = effect.facing || 1;
                const sx = effect.data ? effect.data.startX : W * 0.3;
                const sy = effect.data ? effect.data.startY : Ht * 0.62;
                const tx = effect.data ? effect.data.targetX : W * 0.65;

                ctx.save();
                ctx.globalAlpha = alpha;

                // メガモール店内レジ画面暗転
                ctx.fillStyle = 'rgba(6, 14, 28, 0.72)';
                ctx.fillRect(0, 0, W, Ht);

                // 背景に巨大レシートロールが降り注ぐ！
                ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
                ctx.fillRect(tx - 66, 24, 132, Math.min(Ht - 60, f * 18));
                ctx.strokeRect(tx - 66, 24, 132, Math.min(Ht - 60, f * 18));
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 12px monospace';
                ctx.textAlign = 'center';
                if (f >= 8)  ctx.fillText('MEGA MART OMEGA', tx, 54);
                if (f >= 12) ctx.fillText('------------------', tx, 72);
                if (f >= 16) ctx.fillText('定価3倍税  ¥300,000', tx, 94);
                if (f >= 22) ctx.fillText('商店街撤去 ¥500,000', tx, 116);
                if (f >= 28) {
                    ctx.fillStyle = '#dc2626';
                    ctx.font = '900 15px monospace';
                    ctx.fillText('合計 ¥999,999', tx, 146);
                }

                // 極太バーコードスキャナー砲（f >= 14 で発射！）
                if (f >= 14 && f <= 46) {
                    const beamH = 88 + Math.sin(f * 0.7) * 14;
                    const bx1 = dir > 0 ? W + 40 : -40;
                    const bg = ctx.createLinearGradient(0, sy - beamH * 0.6, 0, sy + beamH * 0.6);
                    bg.addColorStop(0, 'rgba(239, 68, 68, 0)');
                    bg.addColorStop(0.25, 'rgba(239, 68, 68, 0.90)');
                    bg.addColorStop(0.5, '#ffffff');
                    bg.addColorStop(0.75, 'rgba(56, 189, 248, 0.85)');
                    bg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                    ctx.fillStyle = bg;
                    ctx.fillRect(Math.min(sx, bx1), sy - beamH * 0.6, Math.abs(bx1 - sx), beamH * 1.2);
                }

                ctx.fillStyle = '#fde047';
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                ctx.font = '900 22px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const txt = f >= 34 ? '💳💥 全額一括精算・お買い上げ完了!!' : '🛒💳 強制クレジット・クラッシュ!!';
                ctx.strokeText(txt, W * 0.5, 62);
                ctx.fillText(txt, W * 0.5, 62);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isClosingAwakened(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                megaAudio.playDoorSlam(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('🛒 鋼鉄カート体当たり!!', fighter.x, fighter.y - 235, '#38bdf8');
                }
            } else if (moveKey === 'heavy') {
                // 強：定価3倍・バーコードスキャナー砲（覚醒時は特売缶詰追撃つき！）
                megaAudio.playScanRegister(true);
                battleCtx.spawnCallout(awak ? '🔴🥫 閉店バーコード砲＆缶詰乱射!!' : '🔴 定価3倍・バーコードスキャナー砲!!', fighter.x, fighter.y - 240, '#f87171');
                battleCtx.spawnProjectile({
                    kind: 'barcodeLaserProj',
                    name: '定価3倍・バーコード砲',
                    delayFrames: 7,
                    y: fighter.y - 126,
                    speed: awak ? 20.5 : 18.0,
                    radius: 36,
                    hitHeight: 105,
                    damage: awak ? 148 : 132,
                    hitLevel: 'high',
                    causesKnockdown: awak,
                    data: { awak },
                    onHit(owner, target, ctx2) {
                        applyOverpricedDebuff(target, 14, ctx2);
                    }
                });
                if (awak) {
                    [13, 19].forEach((d, idx) => {
                        battleCtx.spawnProjectile({
                            kind: 'saleCanProj',
                            name: '閉店特売缶詰',
                            delayFrames: d,
                            y: fighter.y - 155 + idx * 45,
                            speed: 14.5 + idx * 1.5,
                            vy: 1.5,
                            radius: 24,
                            hitHeight: 86,
                            damage: 46,
                            hitLevel: 'mid',
                            data: { awak: true }
                        });
                    });
                }
            } else if (moveKey === 'fwdHeavy') {
                megaAudio.playDoorSlam(true);
                battleCtx.spawnCallout('🛒💨 暴走カート戦車・突貫プレス!!', fighter.x, fighter.y - 235, '#fde047');
                battleCtx.spawnImpactRing(fighter.x + dir * 34, fighter.y - 55, '#38bdf8', '#fde047', 120, 5, 14);
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：特売缶詰アバランチ（下段転がり弾×2〜3）
                megaAudio.playDoorSlam(false);
                battleCtx.spawnCallout('🥫 特売缶詰アバランチ!!', fighter.x, fighter.y - 235, '#38bdf8');
                const cans = awak ? [6, 13, 20] : [6, 14];
                cans.forEach((d, i) => {
                    battleCtx.spawnProjectile({
                        kind: 'saleCanProj',
                        name: '特売缶詰アバランチ',
                        delayFrames: d,
                        y: battleCtx.GROUND_Y - 26,
                        speed: (awak ? 15.0 : 13.0) + i * 1.1,
                        radius: 24,
                        hitHeight: 82,
                        damage: awak ? 54 : 62,
                        hitLevel: 'low',
                        causesKnockdown: i === cans.length - 1,
                        data: { awak }
                    });
                });
            } else if (moveKey === 'special') {
                megaAudio.playDoorSlam(true);
                megaAudio.playScanRegister(true);
                battleCtx.spawnCallout('🚪💥 自動ドア挟みプレス・強制精算!!', fighter.x, fighter.y - 245, '#fde047');
            } else if (moveKey === 'super') {
                megaAudio.playClosingAlarm();
                battleCtx.flashScreen('#38bdf8', 12);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnCallout('💳💥 全額一括精算『クレジット・クラッシュ』!!', fighter.x, fighter.y - 255, '#fde047');

                const startX = fighter.x + dir * 68;
                const startY = fighter.y - 122;
                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 230));

                battleCtx.spawnEffect({
                    kind: 'creditCrashSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 54,
                    worldSpace: true,
                    data: { startX, startY, targetX },
                    onUpdate(fx, ctx2) {
                        const hitFrames = [14, 20, 26, 32, 40];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -35 && Math.abs(opponent.x - fighter.x) <= 560;
                            if (inFront) {
                                const isFinal = (fx.frame === 40);
                                fighter.hasHit = true;
                                megaAudio.playScanRegister(isFinal);
                                ctx2.shakeScreen(isFinal ? 24 : 8, isFinal ? 18 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, isFinal ? '#fde047' : '#ef4444', isFinal ? 28 : 14);
                                if (isFinal) {
                                    ctx2.flashScreen('#ffffff', 10);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#38bdf8', '#fde047', 225, 9, 20);
                                    applyOverpricedDebuff(opponent, 20, ctx2);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '全額一括精算・クレジット爆発' : 'クレジット・クラッシュ',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 172 : 156) : (awak ? 56 : 52),
                                    hitstun: isFinal ? 46 : 18,
                                    pushback: isFinal ? 38 : 5,
                                    launchVy: isFinal ? -13.5 : -2.5,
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
            const mk = battleCtx && battleCtx.moveKey;
            if (mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) {
                applyOverpricedDebuff(opponent, 18, battleCtx);
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { closingAwakened: false, megamartArmorCd: 0 });
            if ((cs.megamartArmorCd || 0) > 0) cs.megamartArmorCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『棚卸し・閉店大暴走』発動！
            if (!cs.closingAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.closingAwakened = true;
                megaAudio.playClosingAlarm();
                battleCtx.flashScreen('#ef4444', 12);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 120, '#ef4444', '#fde047', 210, 8, 20);
                battleCtx.spawnCallout('🛒🔥 棚卸し・閉店大暴走!! (攻撃+16%・特売缶詰乱射モード!)', fighter.x, fighter.y - 255, '#fde047');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.closingAwakened && fighter.state !== 'attack') {
                cs.closingAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.25;
            fighter.atkMult = Number((baseAtk * (cs.closingAwakened ? 1.16 : 1.0)).toFixed(3));
            if (cs.closingAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.10);
            }
        }
    });
})();
