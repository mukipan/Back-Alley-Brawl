'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入⑥：紅海賊団・大船長「パイレーツ・オブ・カニビアン」(kanibbean)
 * - 解放条件：チャレンジ2周目（裏）S23以降で「弱・強・崩し」をすべて使って勝利、または2-0ストレート勝利で乱入！
 * - 見た目：白い斑点のある真っ赤な甲羅頭、口元の触手、ドクロ海賊三角帽、銀ボタン黒ロングコート＆赤腰布、
 *   背中のカニ歩脚、4本腕フル装備（カトラス剣・二丁フリントロック銃・巨大トゲ付きハサミ）！
 * - 固有ギミック①『略奪ゴールド（0〜1000G）』：攻撃ヒットで金貨が散らばり、1000G満タンで火力+14%＆砲撃拡大！
 * - 固有ギミック②『カニ歩きの極意』：横歩き・後退スピードが素早い（+18%ブースト）！
 * - 固有ギミック③『ボイルド・キャプテン覚醒（HP35%以下ピンチ姿）』：
 *   怒りで甲羅が真っ赤に沸騰＆白煙スチーム噴出！攻撃+14%・速度+16%・銃撃＆大砲に火傷付与！
 * - 超必殺『カニビアン海賊団・総員一斉砲撃』：王冠ドクロ海賊旗の下、手下の青ガニ＆フレイルガニと大砲＆財宝を一斉砲撃！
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

    const kanibbeanAudio = {
        playCutlassSlash() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(1480, now);
            o.frequency.exponentialRampToValueAtTime(340, now + 0.11);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.14);
        },
        playClawSnap() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [640, 290].forEach((freq, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(freq, now + i * 0.02);
                o.frequency.exponentialRampToValueAtTime(freq * 0.45, now + i * 0.02 + 0.08);
                g.gain.setValueAtTime(0.24, now + i * 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.02 + 0.09);
                o.connect(g); g.connect(ac.destination);
                o.start(now + i * 0.02); o.stop(now + i * 0.02 + 0.10);
            });
        },
        playFlintlockBang(delaySec) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime + (delaySec || 0);
            try {
                const len = Math.floor(ac.sampleRate * 0.14);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.0);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const g = ac.createGain();
                g.gain.setValueAtTime(0.26, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
                src.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.15);
            } catch (_) {}
            const o = ac.createOscillator();
            const g2 = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(280, now);
            o.frequency.exponentialRampToValueAtTime(55, now + 0.11);
            g2.gain.setValueAtTime(0.22, now);
            g2.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            o.connect(g2); g2.connect(ac.destination);
            o.start(now); o.stop(now + 0.14);
        },
        playCannonBoom() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.32);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const g = ac.createGain();
                g.gain.setValueAtTime(0.32, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
                src.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.33);
            } catch (_) {}
            const o = ac.createOscillator();
            const g2 = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(135, now);
            o.frequency.exponentialRampToValueAtTime(32, now + 0.30);
            g2.gain.setValueAtTime(0.34, now);
            g2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
            o.connect(g2); g2.connect(ac.destination);
            o.start(now); o.stop(now + 0.34);
        },
        playGoldChime() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [1568, 2093, 2637].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, now + idx * 0.035);
                g.gain.setValueAtTime(0.11, now + idx * 0.035);
                g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.15);
                o.connect(g); g.connect(ac.destination);
                o.start(now + idx * 0.035); o.stop(now + idx * 0.035 + 0.17);
            });
        }
    };

    function getGoldInfo(fighter) {
        const cs = (fighter && fighter.customState) || {};
        const gold = Math.max(0, Math.min(1000, Math.round(Number(cs.gold || 0))));
        const lv = gold >= 1000 ? 2 : (gold >= 500 ? 1 : 0);
        return { gold, lv };
    }

    function isBoiledAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.boiledAwakened);
    }

    function addPlunderGold(fighter, amount, battleCtx) {
        if (!fighter) return 0;
        const cs = fighter.customState || (fighter.customState = { gold: 0, boiledAwakened: false });
        const prevLv = getGoldInfo(fighter).lv;
        cs.gold = Math.min(1000, (cs.gold || 0) + amount);
        const nextLv = getGoldInfo(fighter).lv;
        if (battleCtx) {
            for (let i = 0; i < 5; i++) {
                battleCtx.pushParticle({
                    x: (battleCtx.opponent ? battleCtx.opponent.x : fighter.x) + (Math.random() - 0.5) * 32,
                    y: (battleCtx.opponent ? battleCtx.opponent.y : fighter.y) - 95,
                    vx: (Math.random() - 0.5) * 7,
                    vy: -4 - Math.random() * 5,
                    color: i % 2 === 0 ? '#fde047' : '#f59e0b',
                    size: 4.8,
                    life: 22
                });
            }
            if (nextLv > prevLv) {
                kanibbeanAudio.playGoldChime();
                battleCtx.spawnCallout(
                    nextLv >= 2 ? '💰🏴‍☠️ 財宝1000G満タン!! (全火力+14%＆大砲拡大!)' : '💰 略奪500G突破!! (火力+7%)',
                    fighter.x, fighter.y - 215, '#fde047'
                );
            }
        }
        return cs.gold;
    }

    function drawPirateCutlass(ctx, x, y, angle, scale, boiled) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);
        // 黄金のナックルガード＆グリップ
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-3, 2, 6, 15);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(3, 9, 8.5, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-8, -1, 16, 4);
        // 湾曲した鋼鉄カトラス刃
        const bg = H.cGrad(ctx, 'kani_cutlass', 'linear', [-4, -64, 14, 0], [
            [0, '#ffffff'], [0.45, '#cbd5e1'], [1, '#475569']
        ]);
        ctx.fillStyle = bg;
        ctx.strokeStyle = boiled ? '#fb923c' : '#1e293b'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, -1);
        ctx.quadraticCurveTo(-8, -36, 4, -66);
        ctx.quadraticCurveTo(13, -44, 5, -1);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    function drawFlintlockPistol(ctx, x, y, angle, scale, firing) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);
        // 木目グリップ＆装飾金具
        ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#270e02'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-14, 6); ctx.lineTo(-4, 0); ctx.lineTo(14, 0); ctx.lineTo(14, 5); ctx.lineTo(-10, 14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 二連フリントロック鉄バレル
        ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4;
        ctx.fillRect(0, -6.5, 30, 5.5); ctx.strokeRect(0, -6.5, 30, 5.5);
        ctx.fillRect(0, -1.5, 26, 4.5); ctx.strokeRect(0, -1.5, 26, 4.5);
        // 金リング
        ctx.fillStyle = '#facc15';
        ctx.fillRect(10, -7, 3, 11);
        ctx.fillRect(22, -7, 3, 10);
        // 発砲マズルフラッシュ
        if (firing) {
            const fg = ctx.createRadialGradient(34, -3, 2, 34, -3, 22);
            fg.addColorStop(0, '#ffffff');
            fg.addColorStop(0.45, '#fde047');
            fg.addColorStop(0.8, 'rgba(249, 115, 22, 0.75)');
            fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(34, -3, 22, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function drawGiantCrabClaw(ctx, x, y, angle, scale, snapOpen, boiled) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);
        const openA = snapOpen ? 0.42 : 0.10;
        const c1 = boiled ? '#ff3b1f' : '#dc2626';
        const c2 = boiled ? '#991b1b' : '#7f1d1d';
        const cg = H.cGrad(ctx, boiled ? 'kani_claw_b' : 'kani_claw', 'radial', [-4, -10, 4, 0, -10, 32], [
            [0, '#fb923c'], [0.55, c1], [1, c2]
        ]);
        // 下の可動ハサミ
        ctx.save();
        ctx.rotate(openA);
        ctx.fillStyle = cg; ctx.strokeStyle = '#3b0707'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 4); ctx.quadraticCurveTo(22, 16, 36, -2); ctx.quadraticCurveTo(18, 4, 4, -2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        // 上の巨大ハサミ（白い斑点＆ギザギザ刃）
        ctx.save();
        ctx.rotate(-openA);
        ctx.fillStyle = cg; ctx.strokeStyle = '#3b0707'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-10, 4);
        ctx.quadraticCurveTo(-12, -24, 16, -28);
        ctx.quadraticCurveTo(36, -24, 42, -4);
        ctx.lineTo(28, -2); ctx.lineTo(24, -7); ctx.lineTo(18, -1); ctx.lineTo(12, -6); ctx.lineTo(4, 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // カニ特有の白い斑点模様
        ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
        [[-2, -12, 2.2], [8, -19, 2.6], [19, -17, 2.0], [14, -10, 1.8]].forEach(d => {
            ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
        ctx.restore();
    }

    function drawCrewCrab(ctx, x, y, blueStyle, frame) {
        ctx.save();
        ctx.translate(x, y);
        const hop = -Math.abs(Math.sin((frame || 0) * 0.45)) * 8;
        ctx.translate(0, hop);
        const shellCol = blueStyle ? '#2563eb' : '#ea580c';
        const darkCol = blueStyle ? '#1e3a8a' : '#7c2d12';
        // 脚
        ctx.strokeStyle = darkCol; ctx.lineWidth = 3.5;
        [-16, -8, 8, 16].forEach(lx => {
            ctx.beginPath(); ctx.moveTo(lx * 0.5, -16); ctx.lineTo(lx, 0); ctx.stroke();
        });
        // 甲羅体
        ctx.fillStyle = shellCol; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(0, -24, 24, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 三角海賊帽
        ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(-16, -34); ctx.quadraticCurveTo(0, -50, 16, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
        // 怒り目
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(-6, -24, 2.5, 0, Math.PI * 2); ctx.arc(8, -24, 2.5, 0, Math.PI * 2); ctx.fill();
        if (blueStyle) {
            drawFlintlockPistol(ctx, 18, -22, 0, 0.85, (frame % 8) < 4);
        } else {
            // トゲ付き鉄球フレイル（画像右奥の手下カニ再現！）
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(16, -32); ctx.lineTo(36, -54 + Math.sin(frame * 0.6) * 14); ctx.stroke();
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(38, -54 + Math.sin(frame * 0.6) * 14, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }

    function drawCrownSkullFlag(ctx, x, y, wave) {
        ctx.save();
        ctx.translate(x, y);
        // マスト柱
        ctx.fillStyle = '#451a03'; ctx.fillRect(-4, -10, 8, 175);
        // なびく黒海賊旗（画像右上の王冠ドクロ＆骸骨ハンド旗！）
        ctx.fillStyle = '#09090b'; ctx.strokeStyle = '#52525b'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(4, -6);
        ctx.quadraticCurveTo(54, -14 + wave, 108, -4 - wave);
        ctx.lineTo(98, 28);
        ctx.lineTo(106, 62 - wave);
        ctx.quadraticCurveTo(54, 52 + wave, 4, 62);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 旗紋章：骸骨ハンド＆黄金の三連ドクロ王冠！
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.roundRect(42, 34, 22, 16, 4); ctx.fill();
        [-8, -3, 2, 7].forEach(fx => { ctx.fillRect(51 + fx, 22, 3.2, 14); });
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(39, 20); ctx.lineTo(42, 8); ctx.lineTo(52, 14); ctx.lineTo(62, 8); ctx.lineTo(65, 20);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        [44, 52, 60].forEach(sx => { ctx.beginPath(); ctx.arc(sx, 14, 3.2, 0, Math.PI * 2); ctx.fill(); });
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'kanibbean',
        name: 'パイレーツ・オブ・カニビアン',
        title: '🦀 紅海賊団・大船長',
        type: 'weapon',
        rawTypeLabel: '4本腕海賊・略奪＆沸騰覚醒',
        color: '#ef4444',
        subColor: '#facc15',
        cardColorClass: 'text-red-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S23〜・弱強崩し全使用勝利/2-0ストレート勝利）で解放',
        rumorHint: '裏チャレンジ終盤（23戦目以降）、弱・強・崩しすべてを駆使して勝利するか、2-0の完全ストレート勝利を収めると、4本腕に剣と二丁拳銃を構えた紅のカニ海賊船長が甲板ごと乱入するらしい…（2周目限定）',
        desc: '4本腕カトラス＆二丁拳銃・略奪ゴールド＆沸騰覚醒',
        summary: '4本腕でカトラス・巨大ハサミ・二丁フリントロック銃を操るカニ海賊大船長！攻撃ヒットで略奪ゴールドが溜まり1000G満タンで火力+14%！残HP35%以下で甲羅が沸騰する『ボイルド・キャプテン覚醒』！',

        headRx: 24,
        headRy: 17,
        portraitScale: 0.60,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1140,
            atk: 1.09,
            speed: 6.4,
            cpuSpeed: 5.7,
            mtr: 1.10,
            jumpVy: -17.0,
            hpStep: 80,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'カトラス海賊斬り',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 184,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.6, hitstun: 16, pushback: 10
            },
            light2: {
                name: '巨大ハサミ・チョキ挟み',
                attr: 'high',
                damage: 60,
                range: 198,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'カニ脚・連打蹴り飛ばし',
                attr: 'mid',
                damage: 88,
                range: 212,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '船長の横なぎカトラス',
                attr: 'mid',
                damage: 132,
                range: 224,
                startup: 6, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '二丁フリントロック上下連射',
                cmd: '強（2連銃撃!）',
                attr: 'high',
                damage: 118,
                range: 270,
                startup: 7, active: 10, recovery: 12,
                lungeSpeed: 0.6, hitstun: 22, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '巨大ハサミ・チョキ突進',
                cmd: '→＋強',
                attr: 'mid',
                damage: 136,
                range: 244,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 14.8, hitstun: 25, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: '甲板大砲ぶっ放し',
                cmd: '↓＋強（低弾道キャノン!）',
                attr: 'low',
                damage: 116,
                range: 265,
                startup: 8, active: 9, recovery: 14,
                lungeSpeed: 0, hitstun: 26, pushback: 18,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: 'キャプテンズ・バイス（大ハサミ挟み砕き）',
                cmd: '崩しボタン（大量略奪＆火傷!）',
                attr: 'break',
                damage: 154,
                range: 246,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 7.8, hitstun: 28, pushback: 24,
                knockdown: true
            },
            super: {
                name: 'カニビアン海賊団・総員一斉砲撃',
                cmd: '超必殺ボタン（海賊団＆大砲総攻撃!）',
                attr: 'super',
                damage: 364,
                range: 340,
                startup: 5, active: 42, recovery: 15,
                lungeSpeed: 0, hitstun: 44, pushback: 36,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { gold: 0, boiledAwakened: false };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -24;
            const rx = headInfo.headRx || 24;
            const ry = headInfo.headRy || 17;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const boiled = isBoiledAwakened(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // 1. 広くトゲのある真っ赤なカニ甲羅頭（画像準拠！）
            const shellG = H.cGrad(ctx, boiled ? 'kani_head_b' : 'kani_head', 'radial', [0, -6, 4, 0, 0, 30], boiled
                ? [[0, '#fdba74'], [0.45, '#ff3b1f'], [1, '#7f1d1d']]
                : [[0, '#f97316'], [0.45, '#dc2626'], [1, '#6b1212']]);
            ctx.fillStyle = shellG;
            ctx.strokeStyle = '#3b0707'; ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(-rx - 6, -2);
            ctx.quadraticCurveTo(-rx, -ry - 4, 0, -ry - 2);
            ctx.quadraticCurveTo(rx, -ry - 4, rx + 7, -2);
            ctx.quadraticCurveTo(rx - 2, ry * 0.72, 0, ry * 0.85);
            ctx.quadraticCurveTo(-rx + 2, ry * 0.72, -rx - 6, -2);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 甲羅の白い斑点模様（画像そのままのディテール！）
            ctx.fillStyle = 'rgba(254, 243, 199, 0.80)';
            [[-15, -6, 1.8], [-10, -10, 1.5], [14, -7, 1.9], [19, -3, 1.4], [-18, -1, 1.4], [8, -11, 1.5]].forEach(d => {
                ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, Math.PI * 2); ctx.fill();
            });

            // 2. 口元のうねるカニ触手・大顎（ヒゲのように垂れ下がる！）
            const wiggle = Math.sin(t * 0.25) * 2.2;
            ctx.fillStyle = boiled ? '#fb923c' : '#ea580c';
            ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.3;
            [-10, -4, 4, 10].forEach((tx, i) => {
                const len = (i === 1 || i === 2) ? 16 : 13;
                ctx.beginPath();
                ctx.moveTo(tx - 2.6, 5);
                ctx.quadraticCurveTo(tx + (i < 2 ? -4 : 4) + wiggle * 0.4, 12, tx + (i < 2 ? -2 : 3), 5 + len);
                ctx.quadraticCurveTo(tx + 2.5, 11, tx + 2.6, 5);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            });

            // 3. 鋭く睨む黄金のカニ眼（甲羅の庇の下からギラリ！）
            const eyeY = -1.5;
            [-7.5, 9.5].forEach((ex, i) => {
                if (isDead) {
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2);
                    ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2);
                    ctx.stroke();
                } else if (isHurt) {
                    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 3.2, eyeY - 1.8); ctx.lineTo(ex + 2.2, eyeY); ctx.lineTo(ex - 3.2, eyeY + 1.8);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#09090b';
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.8, 3.2, i === 0 ? 0.18 : -0.18, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = (boiled || isAtk) ? '#fde047' : '#f59e0b';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, (boiled || isAtk) ? 2.4 : 1.9, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(ex - 0.5, eyeY - 0.8, 0.9, 0, Math.PI * 2); ctx.fill();
                }
            });

            // 4. ドクロ紋章付きの黒海賊三角帽（トリコーンハット！）
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#eab308'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-24, -10);
            ctx.quadraticCurveTo(-18, -32, 0, -29);
            ctx.quadraticCurveTo(18, -32, 24, -10);
            ctx.quadraticCurveTo(0, -16, -24, -10);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 帽子の白ドクロ紋章
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.arc(1, -21, 4.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillRect(-1.5, -18, 5, 3);
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.arc(-0.5, -21.2, 1.0, 0, Math.PI * 2); ctx.arc(2.5, -21.2, 1.0, 0, Math.PI * 2); ctx.fill();

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const boiled = isBoiledAwakened(fighter);
            const { gold, lv } = getGoldInfo(fighter);
            const breath = Math.sin(t * 0.11) * 2.2;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -66 : -94 + breath * 0.4;
            let torsoLean = 0.08;
            let lFootX = -21, lFootY = -5, rFootX = 23, rFootY = -5;
            // 前2本腕：右腕＝カトラス剣、左腕＝腰元二連フリントロック銃
            let lHandX = 16, lHandY = -104 + breath;
            let rHandX = 36, rHandY = -132 + breath;
            let cutlassAng = -0.35;
            let lowerGunAng = 0.22;
            // 背中上2本腕：左＝巨大トゲ付きハサミ、右＝上部フリントロック銃
            let backClawX = -34, backClawY = -176 + Math.sin(t * 0.14) * 5;
            let backClawAng = -1.25;
            let upperGunX = 40, upperGunY = -176 - Math.sin(t * 0.14) * 4;
            let upperGunAng = -0.14;
            let firingUpper = false, firingLower = false;

            if (pose === 'walk') {
                const cyc = t * 0.34;
                lFootX = -14 + Math.sin(cyc) * 22;
                rFootX = 14 - Math.sin(cyc) * 22;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                if (vr === 'heavy') {
                    torsoLean = -0.06;
                    upperGunX = 56; upperGunY = -168; upperGunAng = 0.02;
                    lHandX = 48; lHandY = -106; lowerGunAng = 0.0;
                    firingUpper = (af >= 5 && af <= 11);
                    firingLower = (af >= 10 && af <= 16);
                } else if (vr === 'light2' || vr === 'fwdHeavy' || vr === 'special') {
                    torsoLean = 0.28 * ext;
                    backClawX = 32 + ext * 68;
                    backClawY = -130;
                    backClawAng = 0.15;
                } else {
                    torsoLean = 0.25 * ext;
                    rHandX = 36 + ext * 58; rHandY = -130;
                    cutlassAng = 1.38 * ext - 0.3;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58, shY = hipY - cosT * 58;

            // 1. ボイルド・キャプテン覚醒（HP35%以下）：沸騰スチーム＆紅蓮オーラ！
            if (boiled && pose !== 'ko') {
                const bg = ctx.createRadialGradient(0, -96, 10, 0, -96, 86);
                bg.addColorStop(0, 'rgba(255, 80, 40, 0.36)');
                bg.addColorStop(0.65, 'rgba(250, 204, 21, 0.20)');
                bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.ellipse(0, -96, 72, 92, 0, 0, Math.PI * 2); ctx.fill();

                for (let s = 0; s < 5; s++) {
                    const p = ((t * 0.06 + s * 0.2) % 1);
                    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - p) * 0.65})`;
                    ctx.beginPath();
                    ctx.arc(-18 + s * 10 + Math.sin(t * 0.15 + s) * 8, -145 - p * 56, 6 + p * 11, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // 2. 背中から伸びるカニの歩脚（3対6本がワサワサ動く！）
            if (pose !== 'ko') {
                const legCol = boiled ? '#ff3b1f' : '#c2410c';
                [-1, 1].forEach(sd => {
                    for (let k = 0; k < 3; k++) {
                        const wig = Math.sin(t * 0.2 + k * 1.4 + sd) * 8;
                        const bx = hipX + sd * 14;
                        const by = hipY - 42 + k * 12;
                        const mx = bx + sd * (34 + k * 6);
                        const my = by - 14 + k * 8 + wig * 0.4;
                        const tx = bx + sd * (48 + k * 7);
                        const ty = by + 16 + k * 10 + wig;
                        H.drawRoundedLimb(ctx, bx, by, mx, my, 5.2, 4.0, legCol, '#450a0a');
                        H.drawRoundedLimb(ctx, mx, my, tx, ty, 4.0, 2.2, '#ea580c', '#450a0a');
                    }
                });
            }

            // 3. 背中上部の第3腕（巨大トゲ付きハサミ！）＆第4腕（上部フリントロック銃！）
            const clawElb = H.solveIK(shX - 18, shY - 6, backClawX, backClawY, 32, 32, -1, 'arm');
            H.drawRoundedLimb(ctx, shX - 18, shY - 6, clawElb.jx, clawElb.jy, 11, 9, boiled ? '#ff3b1f' : '#dc2626', '#450a0a');
            H.drawRoundedLimb(ctx, clawElb.jx, clawElb.jy, backClawX, backClawY, 9.5, 8.5, boiled ? '#f97316' : '#dc2626', '#450a0a');
            drawGiantCrabClaw(ctx, backClawX, backClawY, backClawAng, 1.02, pose === 'attack' || (t % 42 < 14), boiled);

            const gunElb = H.solveIK(shX + 16, shY - 6, upperGunX, upperGunY, 30, 30, -1, 'arm');
            H.drawRoundedLimb(ctx, shX + 16, shY - 6, gunElb.jx, gunElb.jy, 9.5, 7.8, boiled ? '#ff3b1f' : '#b91c1c', '#450a0a');
            H.drawRoundedLimb(ctx, gunElb.jx, gunElb.jy, upperGunX, upperGunY, 7.8, 6.5, '#dc2626', '#450a0a');
            drawFlintlockPistol(ctx, upperGunX + 4, upperGunY, upperGunAng, 0.96, firingUpper);

            // 4. 脚（暗褐色の海賊パンツ＆折り返し革ブーツ）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 10, hipY, lKnee.jx, lKnee.jy, 14.5, 11.2, '#292524', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 11.2, 8.8, '#1c1917', '#09090b');
            H.drawRoundedLimb(ctx, hipX + 10, hipY, rKnee.jx, rKnee.jy, 14.5, 11.2, '#44403c', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 11.2, 8.8, '#292524', '#09090b');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#1c1917';
                ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 10, ft[1] - 7, 28, 12, 3.5); ctx.fill(); ctx.stroke();
            });

            // 5. 胴体（銀ボタン付き黒海賊ロングコート＋赤腰布＋斜めベルト＋ドクロバックル！）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // ボロボロになびく黒ロングコートの裾
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#52525b'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-24, -64); ctx.lineTo(24, -64);
            ctx.lineTo(31, 32); ctx.lineTo(18, 26); ctx.lineTo(6, 36); ctx.lineTo(-10, 26); ctx.lineTo(-30, 34);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 白いフリルシャツ胸元
            ctx.fillStyle = '#f1f5f9';
            ctx.beginPath(); ctx.moveTo(-8, -64); ctx.lineTo(9, -64); ctx.lineTo(2, -32); ctx.closePath(); ctx.fill();

            // ダブルブレストの銀ボタン列
            ctx.fillStyle = '#cbd5e1';
            [-54, -42, -30].forEach(by => {
                ctx.beginPath(); ctx.arc(-12, by, 2.3, 0, Math.PI * 2); ctx.arc(14, by, 2.3, 0, Math.PI * 2); ctx.fill();
            });

            // 斜め掛け革バンドリア＆赤い海賊腰布＋黄金バックル
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.moveTo(-20, -60); ctx.lineTo(20, -14); ctx.stroke();
            ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-24, -14, 48, 13, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-5, -13, 12, 11, 2); ctx.fill(); ctx.stroke();

            state.drawFace(ctx, { x: 2, y: -70, scale: 1.02 });
            ctx.restore();

            // 6. 前面左腕（腰元のフリントロック二連短銃！）
            const lElb = H.solveIK(shX - 10, shY + 8, lHandX, lHandY, 28, 28, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 10, shY + 8, lElb.jx, lElb.jy, 11.5, 9.5, '#18181b', '#52525b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.5, 8.0, '#dc2626', '#450a0a');
            drawFlintlockPistol(ctx, lHandX + 4, lHandY, lowerGunAng, 1.0, firingLower);

            // 7. 前面右腕（カトラス海賊剣！）
            const rElb = H.solveIK(shX + 14, shY + 6, rHandX, rHandY, 30, 30, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 14, shY + 6, rElb.jx, rElb.jy, 12, 10, '#27272a', '#52525b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 10, 8.2, '#dc2626', '#450a0a');
            drawPirateCutlass(ctx, rHandX + 4, rHandY - 2, cutlassAng, 1.05, boiled);

            // 8. 頭上ステータスバッジ（略奪ゴールド / ボイルド覚醒）
            if (pose !== 'ko' && (gold > 0 || boiled)) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 144);
                if (facingDir < 0) ctx.scale(-1, 1);
                const label = boiled
                    ? `🔥🦀 沸騰覚醒! 💰${gold}G`
                    : (lv >= 2 ? '💰🏴‍☠️ 財宝1000G MAX!' : `💰 略奪 ${gold}/1000G`);
                const bw = boiled ? 124 : 108;
                ctx.fillStyle = 'rgba(15, 10, 10, 0.90)';
                ctx.strokeStyle = boiled ? '#fb923c' : '#facc15'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -7, bw, 17, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#eab308';
                ctx.fillRect(-bw * 0.5 + 2, 6, (bw - 4) * (gold / 1000), 2.5);
                ctx.fillStyle = boiled ? '#fed7aa' : '#fef08a';
                ctx.font = '900 8.8px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, 0, 4);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'flintlockBullet') {
                const boiled = !!(effect.data && effect.data.boiled);
                ctx.save();
                const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.45, boiled ? '#fb923c' : '#fde047');
                g.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'deckCannonball') {
                const big = !!(effect.data && effect.data.big);
                const r = big ? 20 : 15;
                ctx.save();
                const fg = ctx.createRadialGradient(-12, 0, 3, -10, 0, r * 1.9);
                fg.addColorStop(0, '#fef08a');
                fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.85)');
                fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = fg;
                ctx.beginPath(); ctx.arc(-10, 0, r * 1.9, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'kanibbeanBroadsideSuper') {
                // 超必殺『カニビアン海賊団・総員一斉砲撃』(worldSpace)
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                const tx = effect.x;
                const ty = effect.y;
                const dir = effect.facing || 1;
                ctx.save();
                ctx.globalAlpha = fade;

                // 背後に翻る王冠ドクロ海賊旗！
                drawCrownSkullFlag(ctx, tx - dir * 130, ty - 235, Math.sin(f * 0.4) * 10);

                // 手下の青ガニ（フリントロック）＆赤ガニ（鉄球フレイル）が突撃援護！
                drawCrewCrab(ctx, tx - dir * 75, ty - 4, true, f);
                drawCrewCrab(ctx, tx + dir * 70, ty - 4, false, f + 4);

                // 飛び交う大砲弾＆財宝金貨の大爆発！
                const blastR = 45 + (f % 8) * 16;
                const bg = ctx.createRadialGradient(tx, ty - 80, 10, tx, ty - 80, blastR + 40);
                bg.addColorStop(0, '#ffffff');
                bg.addColorStop(0.35, '#fde047');
                bg.addColorStop(0.7, 'rgba(239, 68, 68, 0.72)');
                bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(tx, ty - 80, blastR + 40, 0, Math.PI * 2); ctx.fill();

                for (let c = 0; c < 8; c++) {
                    const ang = (c / 8) * Math.PI * 2 + f * 0.25;
                    const cx = tx + Math.cos(ang) * (35 + (f * 4) % 95);
                    const cy = ty - 85 + Math.sin(ang) * (28 + (f * 3) % 75);
                    ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }

                ctx.fillStyle = '#fde047';
                ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 4;
                ctx.font = '900 19px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeText('🏴‍☠️🦀 カニビアン海賊団・総員一斉砲撃!!', tx, ty - 210);
                ctx.fillText('🏴‍☠️🦀 カニビアン海賊団・総員一斉砲撃!!', tx, ty - 210);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const boiled = isBoiledAwakened(fighter);
            const { lv } = getGoldInfo(fighter);

            if (moveKey === 'light' || moveKey === 'comboHeavy') {
                kanibbeanAudio.playCutlassSlash();
            } else if (moveKey === 'light2' || moveKey === 'fwdHeavy') {
                kanibbeanAudio.playClawSnap();
                if (moveKey === 'fwdHeavy') {
                    battleCtx.spawnCallout('🦀✂️ 巨大ハサミ・チョキ突進!!', fighter.x, fighter.y - 200, '#ef4444');
                }
            } else if (moveKey === 'heavy') {
                // 強攻撃：二丁フリントロック上下連射！
                kanibbeanAudio.playFlintlockBang(0);
                kanibbeanAudio.playFlintlockBang(0.10);
                battleCtx.spawnCallout('🔫🔫 二丁フリントロック連射!!', fighter.x, fighter.y - 205, '#fde047');
                const shots = [
                    { delay: 6,  yOff: -158, spd: boiled ? 18.8 : 16.5, dmg: 58, hitLv: 'mid' },
                    { delay: 12, yOff: -98,  spd: boiled ? 19.6 : 17.2, dmg: 64, hitLv: 'high' }
                ];
                shots.forEach(s => {
                    battleCtx.spawnProjectile({
                        kind: 'flintlockBullet',
                        name: '二丁フリントロック連射',
                        delayFrames: s.delay,
                        y: fighter.y + s.yOff,
                        speed: s.spd,
                        radius: lv >= 2 ? 28 : 22,
                        hitHeight: 88,
                        damage: s.dmg,
                        hitLevel: s.hitLv,
                        data: { boiled },
                        onHit(owner, target) {
                            if (boiled && target && target.hp > 0 && target.id !== 'matron') {
                                target.burnTimer = Math.max(target.burnTimer || 0, 120);
                            }
                        }
                    });
                });
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：甲板大砲ぶっ放し（足元を這う下段砲弾！）
                kanibbeanAudio.playCannonBoom();
                battleCtx.shakeScreen(9, 7);
                battleCtx.spawnCallout('💣🔥 甲板大砲ぶっ放し!!', fighter.x, fighter.y - 195, '#fb923c');
                battleCtx.spawnProjectile({
                    kind: 'deckCannonball',
                    name: '甲板大砲ぶっ放し',
                    delayFrames: 8,
                    y: battleCtx.GROUND_Y - 34,
                    speed: boiled ? 15.8 : 13.6,
                    radius: lv >= 2 ? 36 : 28,
                    hitHeight: 96,
                    damage: lv >= 2 ? 132 : 116,
                    hitLevel: 'low',
                    causesKnockdown: true,
                    data: { big: lv >= 2 || boiled },
                    onHit(owner, target) {
                        if (boiled && target && target.hp > 0 && target.id !== 'matron') {
                            target.burnTimer = Math.max(target.burnTimer || 0, 150);
                        }
                    }
                });
            } else if (moveKey === 'special') {
                kanibbeanAudio.playClawSnap();
                battleCtx.spawnCallout('🦀💥 キャプテンズ・バイス（大ハサミ砕き）!!', fighter.x, fighter.y - 205, '#ef4444');
            } else if (moveKey === 'super') {
                kanibbeanAudio.playCannonBoom();
                kanibbeanAudio.playGoldChime();
                battleCtx.flashScreen('#facc15', 10);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnCallout('🏴‍☠️🦀 野郎ども、一斉砲撃だぁぁっ!!', fighter.x, fighter.y - 220, '#fde047');

                const targetX = Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 185));
                const goldMult = 1 + (lv * 0.08);

                battleCtx.spawnEffect({
                    kind: 'kanibbeanBroadsideSuper',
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
                            if (inFront && Math.abs(opponent.x - fx.x) <= 165) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    kanibbeanAudio.playCannonBoom();
                                    ctx2.flashScreen('#ffffff', 9);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 80, '#fde047', '#ef4444', 210, 8, 22);
                                } else {
                                    kanibbeanAudio.playFlintlockBang(0);
                                }
                                ctx2.shakeScreen(isFinal ? 24 : 9, isFinal ? 17 : 8);
                                ctx2.resolveHit(opponent, {
                                    name: 'カニビアン海賊団・総員一斉砲撃',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: Math.round((isFinal ? 162 : 50) * goldMult),
                                    hitstun: isFinal ? 44 : 14,
                                    pushback: isFinal ? 36 : 5,
                                    launchVy: isFinal ? -13.5 : -3,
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
            const gain = (mk === 'special' || mk === 'super') ? 220 : 120;
            addPlunderGold(fighter, gain, battleCtx);
            if ((mk === 'special' || isBoiledAwakened(fighter)) && opponent && opponent.hp > 0 && opponent.id !== 'matron') {
                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 150);
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { gold: 0, boiledAwakened: false });
            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            // HP35%以下で『ボイルド・キャプテン覚醒（茹でガニ沸騰モード）』発動！
            if (!cs.boiledAwakened && fighter.hp > 0 && hpPct <= 0.35 && playing) {
                cs.boiledAwakened = true;
                kanibbeanAudio.playCannonBoom();
                battleCtx.flashScreen('#ef4444', 10);
                battleCtx.shakeScreen(14, 10);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 95, '#ef4444', '#fde047', 185, 7, 18);
                battleCtx.spawnCallout('🔥🦀 ボイルド・キャプテン覚醒!! (甲羅沸騰・攻撃+14%＆火傷付与!)', fighter.x, fighter.y - 225, '#fde047');
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.boiledAwakened && fighter.state !== 'attack') {
                cs.boiledAwakened = false;
            }

            const { lv } = getGoldInfo(fighter);
            const goldAtkMult = 1 + lv * 0.07; // 1.00 -> 1.07 -> 1.14
            const boilAtkMult = cs.boiledAwakened ? 1.14 : 1.0;
            const baseAtk = fighter.baseAtkMult || 1.09;
            fighter.atkMult = Number((baseAtk * goldAtkMult * boilAtkMult).toFixed(3));

            // カニ歩きの極意：横歩き＆後退ブースト（さらに沸騰覚醒で加速！）
            if (fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                const isBacking = (fighter.vx * (fighter.facing || 1)) < 0;
                const crabBonus = (isBacking ? 0.22 : 0.12) + (cs.boiledAwakened ? 0.14 : 0);
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * crabBonus));
            }
        }
    });
})();
