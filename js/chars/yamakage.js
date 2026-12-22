'use strict';
/**
 * シナリオ第7弾『AIKI外伝』第2話 対戦相手＆クリア報酬キャラ：
 * 山影の旧友「ヤマカゲ」(yamakage)
 * - 解放条件：シナリオ第7弾『AIKI外伝』第2話クリアでプレイアブル解放（解放暗号2929でも即時解放可）
 * - 見た目：色褪せた高校時代の学ラン襟の上に泥だらけの深緑レインコート＆長靴！
 *   目元はテレビニュース風の『黒目線＆粗いモザイク』で覆われ、不気味な笑みの口元だけが覗く。
 *   頭上に赤い『NEWS速報』テロップが流れ、後ろ手に黄色い『KEEP OUT』規制線、前手に泥まみれの鉄スコップ！
 * - 固有スキル①『KEEP OUT 規制線トラップ（地面設置拘束）』：
 *   ↓＋強で相手の足元・前方に黄色い『KEEP OUT』規制線＆泥沼トラップを設置（約6秒間持続）。
 *   相手が踏むと規制線と泥が絡みつきダメージ＋短時間拘束（0.75秒※連続拘束防止CT付）！
 * - 固有スキル②『モザイク崩壊・山霧モード（HP40%以下ピンチ覚醒）』：
 *   顔のモザイクが赤いノイズで崩れ、足元から深い山霧とパトカーの赤青ストロボが明滅！
 *   攻撃力+14%・ゲージ自動回復・強攻撃の土砂投げ飛ばしが2連投へ強化！
 * - 必殺技群：
 *   ・弱／連携：鉄スコップ斬り ➔ 泥はね払い ➔ 背後の一振り
 *   ・強：土砂投げ飛ばし（泥塊飛び道具！覚醒時は2連投！）
 *   ・↓＋強：KEEP OUT・規制線トラップ（下段攻撃＋地面に規制線トラップ設置！）
 *   ・→＋強：速報テロップ・スライディング（赤い「NEWS速報」帯を纏って低空高速突進！）
 *   ・崩：底なし泥沼・穴掘り落とし（スコップで足元を掘り崩しガード粉砕＆泥噴出ダウン！）
 *   ・超必殺：『緊急速報・山奥の記憶封印』（巨大ニュース速報テロップ＆山霧赤青フラッシュ＋無数の規制線＆泥津波！）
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

    const yamakageAudio = {
        // ニュース速報チャイム「ピポン・ピポン！」
        playNewsChime() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [1046.5, 1318.5, 1046.5, 1567.98].forEach((f, i) => {
                const t0 = now + i * 0.065;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.001, t0);
                g.gain.linearRampToValueAtTime(0.14, t0 + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.15);
            });
        },
        // 鉄スコップの乾いた金属音「ガキンッ！」
        playShovelClang(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = heavy ? [420, 790, 1280] : [560, 1040];
            freqs.forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx === 0 ? 'triangle' : 'square';
                o.frequency.setValueAtTime(f, now);
                o.frequency.exponentialRampToValueAtTime(f * 0.55, now + (heavy ? 0.22 : 0.11));
                g.gain.setValueAtTime(heavy ? 0.13 : 0.08, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.12));
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + (heavy ? 0.25 : 0.13));
            });
        },
        // 重い泥塊・穴掘り音「ドサッ！」
        playMudSplash() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const dur = 0.18;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const lp = ac.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(680, now);
                lp.frequency.exponentialRampToValueAtTime(180, now + dur);
                const g = ac.createGain();
                g.gain.setValueAtTime(0.32, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(lp); lp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.02);
            } catch (_) {}
        },
        // 規制線トラップ引っ掛かり音「ビシッ！」
        playTapeSnap() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(880, now);
            o.frequency.exponentialRampToValueAtTime(160, now + 0.14);
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.18);
        },
        // 山霧モード覚醒：不気味な遠方サイレン＆風音
        playFogSiren() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(520, now);
            o.frequency.linearRampToValueAtTime(760, now + 0.24);
            o.frequency.linearRampToValueAtTime(480, now + 0.50);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.16, now + 0.06);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.56);
        }
    };

    function isFogAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.fogAwakened);
    }

    // 泥まみれの鉄スコップ描画
    function drawIronShovel(ctx, x, y, angle, scale, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(scale || 1, scale || 1);

        // D字ハンドル＆木柄
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(42, 0); ctx.stroke();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(-36, -6, 12, 12, 3); ctx.stroke();

        // 鉄の剣先スコップ刃
        const sg = ctx.createLinearGradient(40, -14, 78, 14);
        sg.addColorStop(0, '#94a3b8');
        sg.addColorStop(0.55, '#475569');
        sg.addColorStop(1, '#1e293b');
        ctx.fillStyle = sg;
        ctx.strokeStyle = awak ? '#ef4444' : '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(40, -11);
        ctx.lineTo(62, -13);
        ctx.lineTo(78, 0);
        ctx.lineTo(62, 13);
        ctx.lineTo(40, 11);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // こびりついた山の泥汚れ
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(60, 4, 9, 4.5, 0.25, 0, Math.PI * 2);
        ctx.ellipse(52, -5, 6, 3.2, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // 黄色×黒の KEEP OUT 規制線テープ帯描画
    function drawKeepOutTape(ctx, x1, y1, x2, y2, width, facingDir) {
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        if (len < 4) return;
        const ang = Math.atan2(dy, dx);
        const w = width || 11;
        ctx.save();
        ctx.translate(x1, y1);
        ctx.rotate(ang);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.3;
        ctx.fillRect(0, -w * 0.5, len, w);
        ctx.strokeRect(0, -w * 0.5, len, w);
        // 斜め黒警戒ストライプ
        ctx.fillStyle = '#09090b';
        for (let sx = 4; sx < len - 6; sx += 16) {
            ctx.beginPath();
            ctx.moveTo(sx, -w * 0.5); ctx.lineTo(sx + 6, -w * 0.5);
            ctx.lineTo(sx + 2, w * 0.5); ctx.lineTo(sx - 4, w * 0.5);
            ctx.closePath(); ctx.fill();
        }
        if (len >= 58) {
            ctx.save();
            ctx.translate(len * 0.5, 0);
            if (facingDir && facingDir < 0) ctx.scale(-1, 1);
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 2.4;
            ctx.font = '900 8px "Black Ops One", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeText('KEEP OUT', 0, 0);
            ctx.fillText('KEEP OUT', 0, 0);
            ctx.restore();
        }
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'yamakage',
        name: 'ヤマカゲ',
        title: '📰 山影の旧友',
        type: 'tricky',
        rawTypeLabel: 'トリッキー・規制線トラップ＆山霧覚醒',
        color: '#eab308',
        subColor: '#ef4444',
        cardColorClass: 'text-amber-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオ第7弾『AIKI外伝』第2話クリアで解放',
        rumorHint: '数日前に再会したばかりの高校の同級生が、ニュース速報で報じられた山の影となって現れるらしい…（シナリオ第7弾『AIKI外伝』第2話で解放）',
        desc: '目線モザイク・KEEP OUT規制線罠・土砂投げ・山霧モード覚醒',
        summary: '目元をニュース風の黒目線＆モザイクで隠した不気味な旧友！↓＋強で『KEEP OUT』規制線トラップを地面に設置し踏んだ相手を拘束！HP40%以下で『モザイク崩壊・山霧モード』へ覚醒し赤青ストロボと共に2連土砂投げ解禁！',

        headRx: 18,
        headRy: 21,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1090,
            atk: 1.06,
            speed: 6.3,
            cpuSpeed: 5.8,
            mtr: 1.10,
            jumpVy: -17.2,
            hpStep: 76,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: '鉄スコップ斬り',
                cmd: '弱（泥まみれスコップの素早い一撃）',
                attr: 'high',
                damage: 53,
                range: 184,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.4, hitstun: 16, pushback: 9
            },
            light2: {
                name: '泥はね払い',
                attr: 'high',
                damage: 58,
                range: 198,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '背後の一振り',
                attr: 'mid',
                damage: 86,
                range: 218,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '山影スコップ叩きつけ',
                attr: 'mid',
                damage: 130,
                range: 230,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '土砂投げ飛ばし',
                cmd: '強（泥塊飛び道具! 覚醒時は2連投）',
                attr: 'high',
                damage: 114,
                range: 255,
                startup: 7, active: 8, recovery: 11,
                lungeSpeed: 1.4, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: 'KEEP OUT・規制線トラップ',
                cmd: '↓＋強（下段＋踏むと拘束する規制線罠を設置!）',
                attr: 'low',
                damage: 104,
                range: 210,
                startup: 8, active: 8, recovery: 14,
                lungeSpeed: 2.5, hitstun: 22, pushback: 12,
                knockdown: true
            },
            fwdHeavy: {
                name: '速報テロップ・スライディング',
                cmd: '→＋強（中段・NEWS速報帯の高速突進!）',
                attr: 'mid',
                damage: 128,
                range: 258,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 15.6, hitstun: 24, pushback: 19,
                knockdown: true
            },
            special: {
                name: '底なし泥沼・穴掘り落とし',
                cmd: '崩しボタン（足元から泥噴出＆ガード粉砕!）',
                attr: 'break',
                damage: 150,
                range: 255,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.0, hitstun: 28, pushback: 20,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '緊急速報・山奥の記憶封印',
                cmd: '超必殺ボタン（ニュース速報＆規制線泥津波!!）',
                attr: 'super',
                damage: 342,
                range: 465,
                startup: 6, active: 36, recovery: 16,
                lungeSpeed: 0, hitstun: 42, pushback: 30,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                fogAwakened: false,
                trapRestrainCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const awak = isFogAwakened(fighter);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // ポートレート背景：夜の山霧＆赤青ストロボ
            if (headInfo.isPortrait) {
                ctx.fillStyle = '#090e0c';
                ctx.fillRect(-30, -30, 60, 60);
                if (awak) {
                    const strobeCol = (Math.floor(t / 6) % 2 === 0) ? 'rgba(239, 68, 68, 0.42)' : 'rgba(59, 130, 246, 0.42)';
                    ctx.fillStyle = strobeCol;
                    ctx.fillRect(-30, -30, 60, 60);
                }
            }

            // レインコートのフード外枠
            ctx.fillStyle = '#2d372b';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(0, -1, rx + 5.5, ry + 5.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 首＆高校時代の学ラン詰襟＋金ボタン
            ctx.fillStyle = '#18181b';
            ctx.fillRect(-10, ry - 4, 20, 14);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(-8, ry - 3, 16, 2.5);
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(1, ry + 4, 2.2, 0, Math.PI * 2); ctx.fill();

            // 蒼白い同級生の顔輪郭
            const faceG = H.cGrad(ctx, 'yamakage_face', 'linear', [-16, -20, 16, 20], [
                [0, '#e2e8f0'],
                [0.65, '#cbd5e1'],
                [1, '#64748b']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(1, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 頬の泥はね汚れ
            ctx.fillStyle = 'rgba(69, 26, 3, 0.55)';
            ctx.beginPath(); ctx.arc(-8, 8, 3.0, 0, Math.PI * 2); ctx.arc(11, 6, 2.2, 0, Math.PI * 2); ctx.fill();

            // 濡れて垂れた黒髪前髪
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(-rx + 1, -6);
            ctx.quadraticCurveTo(0, -ry - 2, rx, -6);
            ctx.lineTo(12, -10); ctx.lineTo(5, -5); ctx.lineTo(-3, -11); ctx.lineTo(-11, -5);
            ctx.closePath(); ctx.fill();

            // 象徴的な『テレビニュース黒目線＆粗いモザイクブロック』！
            const mJitter = awak ? (((t % 5) - 2) * 1.4) : (((Math.floor(t / 8) % 3) - 1) * 0.5);
            ctx.save();
            ctx.translate(mJitter, -3);
            // ベース黒目線バー
            ctx.fillStyle = '#050507';
            ctx.fillRect(-16, -5.5, 34, 10.5);

            // 粗いモザイクタイル（覚醒時は赤いノイズが崩壊して光る！）
            const cols = awak
                ? ['#18181b', '#ef4444', '#27272a', '#3b82f6', '#7f1d1d']
                : ['#09090b', '#1e293b', '#334155', '#0f172a', '#475569'];
            for (let mx = 0; mx < 7; mx++) {
                for (let my = 0; my < 2; my++) {
                    const idx = (mx * 3 + my * 5 + Math.floor(t / (awak ? 3 : 10))) % cols.length;
                    ctx.fillStyle = cols[idx];
                    ctx.fillRect(-15 + mx * 4.6, -4.8 + my * 4.6, 4.4, 4.4);
                }
            }
            // 覚醒時はモザイクの隙間から不気味な白い眼光が覗く
            if (awak && !isDead) {
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(-7, -1.5, 3.2, 2.2);
                ctx.fillRect(7, -1.5, 3.2, 2.2);
            }
            ctx.restore();

            // 目線の下から覗く不気味な口元（通常＝静かな歪み笑み ／ 攻撃＝ニヤッと大きく笑う）
            const my = 10.5;
            if (isDead) {
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(-5, my + 1); ctx.lineTo(7, my + 1); ctx.stroke();
            } else if (isHurt) {
                ctx.fillStyle = '#450a0a';
                ctx.beginPath(); ctx.ellipse(2, my, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
            } else if (isAtk || awak) {
                ctx.fillStyle = '#18181b';
                ctx.beginPath();
                ctx.moveTo(-7, my - 1);
                ctx.quadraticCurveTo(2, my + 7, 11, my - 2);
                ctx.quadraticCurveTo(2, my + 1, -7, my - 1);
                ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(-4, my, 12, 2.2);
            } else {
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-5, my + 0.5);
                ctx.quadraticCurveTo(2, my + 4.2, 9.5, my - 1.5);
                ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isFogAwakened(fighter);
            const breath = Math.sin(t * 0.1) * 1.8;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -66 : -92 + breath * 0.4;
            let torsoLean = 0.08;
            let lFootX = -18, lFootY = -5;
            let rFootX = 20,  rFootY = -5;
            let lHandX = -20, lHandY = -120 + breath;
            let rHandX = 30,  rHandY = -126 + breath;
            let shovelAng = -0.55;

            if (pose === 'walk') {
                const cyc = t * 0.25;
                lFootX = -14 + Math.sin(cyc) * 20;
                rFootX = 16 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
            } else if (pose === 'crouch') {
                torsoLean = 0.20;
                rHandX = 28; rHandY = -92;
                shovelAng = 0.25;
            } else if (pose === 'hit' || pose === 'dizzy') {
                torsoLean = -0.22;
                hipX = -6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                if (atkVar === 'fwdHeavy') {
                    // 速報テロップ・スライディング低空姿勢
                    hipY = -52;
                    torsoLean = -0.35;
                    rFootX = 48 * ext + 16; rFootY = -12;
                    rHandX = 28; rHandY = -74;
                    shovelAng = 0.1;
                } else if (atkVar === 'lowHeavy') {
                    hipY = -66;
                    torsoLean = 0.32 * ext;
                    rHandX = 32 + ext * 38; rHandY = -70;
                    shovelAng = 0.72;
                } else {
                    torsoLean = 0.26 * ext;
                    rHandX = 34 + ext * 46; rHandY = -124;
                    shovelAng = ext > 0.5 ? 0.32 : -1.15;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56;
            const shY = hipY - cosT * 56;

            // 覚醒時：足元の深い山霧＆赤青パトカーストロボ光！
            if (awak && pose !== 'ko') {
                const strobeRed = (Math.floor(t / 7) % 2 === 0);
                const fogG = ctx.createRadialGradient(0, -18, 12, 0, -18, 96);
                fogG.addColorStop(0, strobeRed ? 'rgba(239, 68, 68, 0.36)' : 'rgba(59, 130, 246, 0.36)');
                fogG.addColorStop(0.55, 'rgba(148, 163, 184, 0.28)');
                fogG.addColorStop(1, 'rgba(148, 163, 184, 0)');
                ctx.fillStyle = fogG;
                ctx.beginPath(); ctx.ellipse(0, -18, 96, 36, 0, 0, Math.PI * 2); ctx.fill();
            }

            // 後ろ腕（逆関節防止 'backArm'）＋風になびく KEEP OUT 規制線テープ！
            const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 30, 30, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 11, 9, '#2d372b', '#09090b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9, 7.2, '#3f4a3c', '#09090b');
            if (pose !== 'ko') {
                const wave = Math.sin(t * 0.14) * 14;
                drawKeepOutTape(ctx, lHandX - 4, lHandY, lHandX - 58, lHandY + 26 + wave, 9, facingDir);
            }

            // 脚（色褪せた学ランズボン＋泥まみれ長靴：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 44, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 44, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 12, 9.5, '#18181b', '#020617');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.5, 8.2, '#27272a', '#020617');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 12, 9.5, '#1e293b', '#020617');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.5, 8.2, '#334155', '#020617');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#1c1917';
                ctx.strokeStyle = '#78350f';
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 5, 24, 10, 3); ctx.fill(); ctx.stroke();
                // 長靴の泥ハネ
                ctx.fillStyle = '#451a03';
                ctx.fillRect(ft[0] - 6, ft[1] + 1, 18, 3);
            });

            // 胴体（泥だらけ深緑レインコート＋下に覗く学ラン）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            const coatG = H.cGrad(ctx, 'yamakage_coat', 'linear', [-24, -64, 24, 24], [
                [0, '#4b5946'],
                [0.6, '#364133'],
                [1, '#1f261e']
            ]);
            ctx.fillStyle = coatG;
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-21, -64); ctx.quadraticCurveTo(0, -69, 21, -64);
            ctx.lineTo(27, 22); ctx.lineTo(-27, 22);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // レインコート裾の泥汚れ
            ctx.fillStyle = 'rgba(69, 26, 3, 0.72)';
            ctx.beginPath();
            ctx.ellipse(-14, 15, 9, 5, 0.1, 0, Math.PI * 2);
            ctx.ellipse(10, 17, 11, 5, -0.15, 0, Math.PI * 2);
            ctx.ellipse(2, 6, 5, 3, 0, 0, Math.PI * 2);
            ctx.fill();

            // 胸元から覗く学ラン黒前立て＆黄色の規制線たすき
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-5, -62, 10, 42);
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(0, -52, 2.2, 0, Math.PI * 2); ctx.arc(0, -38, 2.2, 0, Math.PI * 2); ctx.fill();

            state.drawFace(ctx, { x: 2, y: -68, scale: 0.98 });
            ctx.restore();

            // 前腕＆泥まみれの鉄スコップ
            const rElb = H.solveIK(shX + 13, shY + 5, rHandX, rHandY, 30, 30, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 13, shY + 5, rElb.jx, rElb.jy, 11, 9, '#3f4a3c', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9, 7.2, '#4b5946', '#09090b');
            if (pose !== 'ko') {
                drawIronShovel(ctx, rHandX, rHandY, shovelAng, awak ? 1.15 : 1.0, awak);
            }
            ctx.fillStyle = '#cbd5e1';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // fwdHeavy「速報テロップ・スライディング」時の赤い帯残像
            if (pose === 'attack' && atkVar === 'fwdHeavy' && af >= 4 && af <= 16) {
                ctx.save();
                ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
                ctx.fillRect(-55, hipY - 12, 130, 22);
                if (facingDir < 0) {
                    ctx.translate(10, hipY - 1);
                    ctx.scale(-1, 1);
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 10px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('🚨 NEWS 速報!!', 0, 3);
                } else {
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 10px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('🚨 NEWS 速報!!', 10, hipY + 2);
                }
                ctx.restore();
            }

            // 頭上『NEWS 速報』テロップバー（反転補正付き）
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 138);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = awak ? 136 : 114;
                ctx.fillStyle = awak ? 'rgba(153, 27, 27, 0.94)' : 'rgba(15, 23, 42, 0.90)';
                ctx.strokeStyle = awak ? '#facc15' : '#ef4444';
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 3); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(-bw * 0.5 + 2, -6, 28, 13);
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 8px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('速報', -bw * 0.5 + 16, 3.5);
                ctx.fillStyle = awak ? '#fef08a' : '#f8fafc';
                ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(awak ? '山霧警報・記憶崩壊' : '山中で旧友を目撃…', -bw * 0.5 + 34, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'mudClodProj') {
                // 土砂投げ飛ばし（泥塊＋小石飛び道具）
                ctx.save();
                ctx.rotate(f * 0.28);
                ctx.fillStyle = '#451a03';
                ctx.strokeStyle = awak ? '#ef4444' : '#78350f';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-16, -6); ctx.lineTo(-4, -17); ctx.lineTo(14, -10);
                ctx.lineTo(18, 6); ctx.lineTo(4, 15); ctx.lineTo(-14, 10);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#92400e';
                ctx.beginPath(); ctx.arc(-4, -3, 5, 0, Math.PI * 2); ctx.arc(7, 4, 4, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            } else if (effect.kind === 'keepOutTrap') {
                // 地面設置『KEEP OUT・規制線トラップ』(worldSpace)
                const triggered = !!(effect.data && effect.data.triggered);
                const fade = effect.life < 20 ? (effect.life / 20) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                // 泥沼ベース
                ctx.fillStyle = 'rgba(69, 26, 3, 0.85)';
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.ellipse(effect.x, effect.y - 4, 52, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

                // 左右の警戒杭
                [-46, 46].forEach(ox => {
                    ctx.fillStyle = '#18181b';
                    ctx.fillRect(effect.x + ox - 3, effect.y - 38, 6, 36);
                    ctx.fillStyle = '#facc15';
                    ctx.fillRect(effect.x + ox - 3, effect.y - 32, 6, 6);
                    ctx.fillRect(effect.x + ox - 3, effect.y - 18, 6, 6);
                });
                drawKeepOutTape(ctx, effect.x - 46, effect.y - 30, effect.x + 46, effect.y - 26, 10, 1);
                if (triggered) {
                    drawKeepOutTape(ctx, effect.x - 42, effect.y - 85, effect.x + 42, effect.y - 45, 11, 1);
                    drawKeepOutTape(ctx, effect.x + 42, effect.y - 85, effect.x - 42, effect.y - 45, 11, 1);
                }
                ctx.restore();
            } else if (effect.kind === 'mudPitBreak') {
                // 崩し『底なし泥沼・穴掘り落とし』(worldSpace)
                const grow = Math.min(1, f / 7);
                const fade = f > 18 ? Math.max(0, 1 - (f - 18) / 10) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.fillStyle = '#291003';
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.ellipse(effect.x, effect.y - 4, 68 * grow, 16 * grow, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // 噴き上がる泥柱
                ctx.fillStyle = 'rgba(120, 53, 15, 0.82)';
                ctx.beginPath();
                ctx.moveTo(effect.x - 36, effect.y - 4);
                ctx.lineTo(effect.x - 54, effect.y - 135 * grow);
                ctx.lineTo(effect.x + 54, effect.y - 135 * grow);
                ctx.lineTo(effect.x + 36, effect.y - 4);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            } else if (effect.kind === 'yamakageSuper') {
                // 超必殺『緊急速報・山奥の記憶封印』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x;
                const gY = effect.y;
                const fade = f > 42 ? Math.max(0, 1 - (f - 42) / 10) : 1;
                const strobeRed = (Math.floor(f / 4) % 2 === 0);

                ctx.save();
                ctx.globalAlpha = fade;

                // 山霧＆赤青ストロボ背景幕
                ctx.fillStyle = strobeRed ? 'rgba(69, 10, 10, 0.65)' : 'rgba(15, 23, 58, 0.65)';
                ctx.fillRect(0, 0, W, Ht);

                // 画面上部の巨大テレビ『緊急ニュース速報』テロップ
                ctx.fillStyle = 'rgba(9, 9, 11, 0.92)';
                ctx.fillRect(24, 58, W - 48, 52);
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(24, 58, 138, 52);
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 3;
                ctx.strokeRect(24, 58, W - 48, 52);

                ctx.fillStyle = '#ffffff';
                ctx.font = '900 22px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('緊急速報', 93, 92);
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 18px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText('数日前に会っていた高校の同級生が山奥で…【KEEP OUT】', 178, 91);

                // 画面を斜めに切り裂く無数の KEEP OUT 規制線テープ
                if (f >= 8) {
                    drawKeepOutTape(ctx, 0, gY - 180, W, gY - 60, 18, 1);
                    drawKeepOutTape(ctx, 0, gY - 40, W, gY - 190, 18, 1);
                }

                // 泥津波＆特大鉄スコップの振り下ろし
                if (f >= 18) {
                    const waveH = Math.min(190, (f - 18) * 16);
                    ctx.fillStyle = 'rgba(69, 26, 3, 0.86)';
                    ctx.beginPath();
                    ctx.ellipse(tx, gY - waveH * 0.4, 155, waveH * 0.55, 0, 0, Math.PI * 2);
                    ctx.fill();
                    const slamP = Math.min(1, (f - 22) / 10);
                    drawIronShovel(ctx, tx - 90, gY - 135, -1.1 + slamP * 1.55, 2.2, true);
                }
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isFogAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { fogAwakened: false, trapRestrainCd: 0 });

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                yamakageAudio.playShovelClang(moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainFwd');
                if (moveKey === 'chainLow') yamakageAudio.playTapeSnap();
                if (moveKey === 'chainFwd') yamakageAudio.playNewsChime();
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                yamakageAudio.playShovelClang(true);
                if (moveKey === 'comboFinish') yamakageAudio.playFogSiren(); else yamakageAudio.playMudSplash();
            } else if (moveKey === 'heavy') {
                // 強：土砂投げ飛ばし（覚醒時は2連投！）
                yamakageAudio.playMudSplash();
                battleCtx.spawnCallout(awak ? '⛰️ 2連土砂投げ飛ばし!!' : '🪨 土砂投げ飛ばし!!', fighter.x, fighter.y - 205, '#eab308');
                const shots = awak
                    ? [{ delay: 6, spd: 14.5, vy: -2.0, dmg: 76 }, { delay: 13, spd: 16.2, vy: -0.4, dmg: 74 }]
                    : [{ delay: 6, spd: 13.5, vy: -1.4, dmg: 114 }];
                shots.forEach(s => {
                    battleCtx.spawnProjectile({
                        kind: 'mudClodProj',
                        name: '土砂投げ飛ばし',
                        delayFrames: s.delay,
                        y: fighter.y - 115,
                        speed: s.spd,
                        vy: s.vy,
                        gravity: 0.14,
                        radius: 32,
                        hitHeight: 105,
                        damage: s.dmg,
                        hitLevel: 'high',
                        data: { awak }
                    });
                });
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：KEEP OUT・規制線トラップ設置（既存トラップがあれば上書き更新）
                yamakageAudio.playTapeSnap();
                const trapX = Math.max(battleCtx.STAGE_LEFT + 48, Math.min(battleCtx.STAGE_RIGHT - 48, fighter.x + dir * 130));
                battleCtx.spawnCallout('🚧 KEEP OUT 規制線トラップ設置!!', trapX, battleCtx.GROUND_Y - 190, '#facc15');

                // 既存の自前トラップを削除して1個に制限
                if (typeof BABCharRegistry !== 'undefined' && typeof BABCharRegistry.getEffects === 'function') {
                    const list = BABCharRegistry.getEffects();
                    for (let i = list.length - 1; i >= 0; i--) {
                        if (list[i] && list[i].kind === 'keepOutTrap' && list[i].owner === fighter) {
                            list.splice(i, 1);
                        }
                    }
                }

                battleCtx.spawnEffect({
                    kind: 'keepOutTrap',
                    x: trapX,
                    y: battleCtx.GROUND_Y,
                    life: 360,
                    worldSpace: true,
                    data: { triggered: false, postTriggerLife: 0 },
                    onUpdate(fx, ctx2) {
                        if (fx.data.triggered) {
                            fx.data.postTriggerLife--;
                            if (fx.data.postTriggerLife <= 0) fx.life = 0;
                            return;
                        }
                        if (fx.frame < 12) return;
                        if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && opponent.isGrounded && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            if (Math.abs(opponent.x - fx.x) <= 58) {
                                fx.data.triggered = true;
                                fx.data.postTriggerLife = 24;
                                yamakageAudio.playTapeSnap();
                                yamakageAudio.playMudSplash();
                                ctx2.shakeScreen(9, 8);
                                ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 55, '#facc15', 18);
                                ctx2.resolveHit(opponent, {
                                    name: 'KEEP OUT・規制線トラップ',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: awak ? 78 : 64,
                                    hitstun: 22,
                                    pushback: 4,
                                    meterGain: 12,
                                    hitLevel: 'low',
                                    causesKnockdown: false
                                });
                                if ((cs.trapRestrainCd || 0) <= 0 && opponent.hp > 0 && opponent.id !== 'matron') {
                                    cs.trapRestrainCd = 210; // 3.5秒連続拘束防止
                                    ctx2.restrainOpponent(opponent, 45, '🚧 規制線＆泥に絡まった!!');
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'fwdHeavy') {
                yamakageAudio.playNewsChime();
                battleCtx.spawnCallout('🚨 速報テロップ・スライディング!!', fighter.x, fighter.y - 200, '#ef4444');
            } else if (moveKey === 'special') {
                yamakageAudio.playMudSplash();
                yamakageAudio.playShovelClang(true);
                const pitX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * Math.min(235, Math.max(80, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 140);
                battleCtx.spawnCallout('🕳️ 底なし泥沼・穴掘り落とし!!', pitX, battleCtx.GROUND_Y - 205, '#eab308');
                battleCtx.spawnEffect({
                    kind: 'mudPitBreak',
                    x: pitX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true
                });
            } else if (moveKey === 'super') {
                yamakageAudio.playNewsChime();
                yamakageAudio.playFogSiren();
                battleCtx.flashScreen('#ef4444', 10);
                battleCtx.shakeScreen(14, 11);
                battleCtx.spawnCallout('🚨 緊急速報・山奥の記憶封印!!', fighter.x, fighter.y - 230, '#fef08a');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * Math.min(410, Math.max(110, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 195);

                battleCtx.spawnEffect({
                    kind: 'yamakageSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 52,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [9, 16, 24, 32];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -30 && Math.abs(opponent.x - fx.x) <= 215;
                            if (inFront) {
                                const isFinal = (fx.frame === 32);
                                fighter.hasHit = true;
                                if (fx.frame === 16) yamakageAudio.playTapeSnap();
                                if (isFinal) {
                                    yamakageAudio.playShovelClang(true);
                                    yamakageAudio.playMudSplash();
                                    ctx2.flashScreen('#facc15', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 90, '#ef4444', '#facc15', 210, 8, 20);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, isFinal ? '#facc15' : '#ef4444', isFinal ? 26 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '山奥の記憶封印・大スコップ' : '緊急速報・規制線泥津波',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 170 : 154) : (awak ? 63 : 57),
                                    hitstun: isFinal ? 44 : 18,
                                    pushback: isFinal ? 32 : 5,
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

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { fogAwakened: false, trapRestrainCd: 0 });
            if ((cs.trapRestrainCd || 0) > 0) cs.trapRestrainCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『モザイク崩壊・山霧モード』覚醒！
            if (!cs.fogAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.fogAwakened = true;
                yamakageAudio.playFogSiren();
                yamakageAudio.playNewsChime();
                battleCtx.flashScreen('#ef4444', 10);
                battleCtx.shakeScreen(14, 10);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 105, '#ef4444', '#3b82f6', 180, 7, 16);
                battleCtx.spawnCallout('🚨 モザイク崩壊・山霧モード覚醒!! (攻撃+14%・2連土砂投げ!)', fighter.x, fighter.y - 230, '#fef08a');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.fogAwakened) {
                cs.fogAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.06;
            fighter.atkMult = Number((baseAtk * (cs.fogAwakened ? 1.14 : 1.0)).toFixed(3));

            if (cs.fogAwakened && playing && fighter.hp > 0) {
                if (fighter.meter < 100) fighter.meter = Math.min(100, fighter.meter + 0.085);
                if (fighter.animTime % 18 === 0) {
                    battleCtx.pushParticle({
                        x: fighter.x + (Math.random() - 0.5) * 70,
                        y: fighter.y - 15 - Math.random() * 45,
                        vx: (Math.random() - 0.5) * 1.4,
                        vy: -0.9,
                        color: fighter.animTime % 36 === 0 ? 'rgba(239,68,68,0.65)' : 'rgba(148,163,184,0.65)',
                        size: 5.5,
                        life: 22
                    });
                }
            }
        }
    });
})();
