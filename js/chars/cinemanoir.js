'use strict';
/**
 * 新プレイアブルキャラクター：無声映画の映写機怪人「シネマ・ノワール」(cinemanoir)
 * - カラー画面の中で1人だけ白黒×セピアの古い無声映画スタイル（縦キズ・送り穴・モノクル発光）
 * - 固有ギミック『◀◀ フィルム巻き戻し (REWIND)』：常に2秒前の座標＆HPを記録！
 *   下＋強発動時に直近被弾していれば2秒前へ逆行ワープ＆被ダメージの50%回復（CT約6秒）
 * - HP50%以下で『フィルム過熱・ディレクターズカット覚醒』（セピア→焦げ琥珀紅・攻撃力1.13倍）
 * - 超必殺『THE END ― フィルム炎上』：映画の上下黒帯＆白字幕→中央からフィルムが焼け溶けて紅蓮爆発！
 * - 内蔵 Web Audio API によるカチンコ音・巻き戻し逆回転音・不気味な無声映画ピアノ（SEボタン連動）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    function isReelOverheated(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.5005;
    }

    function getNoirPalette(hot) {
        return hot
            ? {
                sepiaHi: '#fde68a',
                sepiaMid: '#d97706',
                sepiaDark: '#451a03',
                accent: '#f97316',
                burn: '#dc2626',
                ink: '#090707'
            }
            : {
                sepiaHi: '#f5efe2',
                sepiaMid: '#a89b84',
                sepiaDark: '#3f382e',
                accent: '#e7dcc5',
                burn: '#b45309',
                ink: '#09090b'
            };
    }

    // =========================================================================
    // 内蔵シネマ・映写機＆無声映画ピアノ SEシンセ（Web Audio API）
    // =========================================================================
    let _localAudioCtx = null;

    function getAudioCtx() {
        if (typeof sfx !== 'undefined' && sfx) {
            if (sfx.seEnabled === false) return null;
            if (typeof sfx.init === 'function' && !sfx.ctx) {
                try { sfx.init(); } catch (_) {}
            }
            if (sfx.ctx) {
                if (sfx.ctx.state === 'suspended') {
                    try { sfx.ctx.resume(); } catch (_) {}
                }
                return sfx.ctx;
            }
        }
        if (typeof window === 'undefined') return null;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!_localAudioCtx) {
            try { _localAudioCtx = new AC(); } catch (_) { return null; }
        }
        if (_localAudioCtx.state === 'suspended') {
            try { _localAudioCtx.resume(); } catch (_) {}
        }
        return _localAudioCtx;
    }

    const noirAudio = {
        // 木製カチンコの「パチン！」
        playClapperSnap(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.08);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.value = heavy ? 1100 : 1850;
                bp.Q.value = 1.8;
                const g = ac.createGain();
                g.gain.setValueAtTime(heavy ? 0.36 : 0.24, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                src.connect(bp); bp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.09);
            } catch (_) {}
        },
        // フィルム鞭のシュッ！
        playFilmWhip() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(640, now);
            o.frequency.exponentialRampToValueAtTime(180, now + 0.09);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.12);
        },
        // キュルルルッ！高速フィルム巻き戻し
        playRewindWhir() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            for (let i = 0; i < 6; i++) {
                const t = now + i * 0.042;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(280 + i * 165, t);
                o.frequency.exponentialRampToValueAtTime(680 + i * 190, t + 0.045);
                g.gain.setValueAtTime(0.12, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
                o.connect(g); g.connect(ac.destination);
                o.start(t); o.stop(t + 0.055);
            }
        },
        // 不気味な無声映画ピアノトレモロ→フィルム焼け溶け大爆発！
        playSilentMovieSuper() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            // 不穏なレトロピアノ短調アルペジオ
            const keys = [220, 261.63, 311.13, 293.66, 220, 207.65, 220];
            keys.forEach((f, idx) => {
                const t = now + idx * 0.07;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(0.18, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
                o.connect(g); g.connect(ac.destination);
                o.start(t); o.stop(t + 0.20);
            });
            // 焼け溶け爆発（ノイズ＋重低音）
            const burnT = now + 0.45;
            try {
                const len = Math.floor(ac.sampleRate * 0.42);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const lp = ac.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(2200, burnT);
                lp.frequency.exponentialRampToValueAtTime(260, burnT + 0.40);
                const ng = ac.createGain();
                ng.gain.setValueAtTime(0.32, burnT);
                ng.gain.exponentialRampToValueAtTime(0.001, burnT + 0.42);
                src.connect(lp); lp.connect(ng); ng.connect(ac.destination);
                src.start(burnT); src.stop(burnT + 0.44);
            } catch (_) {}
        }
    };

    // カチンコ（クラッパーボード）共通描画
    function drawClapperboard(ctx, x, y, w, h, openAngle, hot) {
        const pal = getNoirPalette(hot);
        ctx.save();
        ctx.translate(x, y);

        // 下板スレート
        ctx.fillStyle = '#181512';
        ctx.strokeStyle = pal.sepiaHi;
        ctx.lineWidth = 2.0;
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);

        // 白チョーク風文字
        ctx.fillStyle = pal.sepiaHi;
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SCENE: 99  TAKE: 1', 0, 2);
        ctx.fillText('NOIR CUT!', 0, 18);

        // 上部の斜め縞棒（開閉）
        ctx.save();
        ctx.translate(-w * 0.5, -h * 0.5);
        ctx.rotate(-(openAngle || 0));
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, -14, w, 14);
        ctx.fillStyle = pal.sepiaHi;
        for (let sx = 6; sx < w - 6; sx += 18) {
            ctx.beginPath();
            ctx.moveTo(sx, -14); ctx.lineTo(sx + 8, -14); ctx.lineTo(sx + 2, 0); ctx.lineTo(sx - 6, 0);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'cinemanoir',
        name: 'シネマ・ノワール',
        title: '🎞️ 無声映画の怪人',
        type: 'tricky',
        rawTypeLabel: '無声映画・時間巻き戻し型',
        color: '#d6c7a9',
        subColor: '#f59e0b',
        cardColorClass: 'text-amber-200',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（名勝負/無傷R条件）で解放',
        rumorHint: 'ファイナルラウンド（1対1）の激闘を制するか、無傷のパーフェクトラウンドを達成して勝利すると、無声映画の怪人が開演するらしい…（チャレンジ20戦目以降）',
        desc: '2秒前巻き戻し回復・カチンコ・フィルム炎上',
        summary: 'カラー世界の中で1人だけ白黒セピアで存在する無声映画怪人。下＋強の『◀◀ フィルム巻き戻し』で2秒前の座標へ逆行し直前ダメージの50%を回復！HP50%以下でフィルム過熱覚醒（1.13倍）！',

        headRx: 19,
        headRy: 23,
        portraitScale: 0.64,
        portraitOffsetX: 0,

        stats: {
            hp: 1110,
            atk: 1.11,
            speed: 6.5,
            mtr: 1.09,
            jumpVy: -17.4,
            hpStep: 80,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'フィルム鞭＆ステッキ',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 184,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.7, hitstun: 16, pushback: 9
            },
            light2: {
                name: '銀幕ステッキ二連',
                attr: 'high',
                damage: 58,
                range: 198,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'フィルム・スナップ斬',
                attr: 'mid',
                damage: 82,
                range: 214,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'クライマックス一閃',
                attr: 'mid',
                damage: 128,
                range: 228,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'カチンコ・カット割り',
                cmd: '強',
                attr: 'high',
                damage: 116,
                range: 265,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 1.2, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'コマ飛び・ステップ突き',
                cmd: '→＋強',
                attr: 'mid',
                damage: 132,
                range: 268,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 16.5, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: '◀◀ フィルム巻き戻し',
                cmd: '↓＋強（2秒前へ逆行＆50%回復）',
                attr: 'low',
                damage: 108,
                range: 250,
                startup: 8, active: 8, recovery: 14,
                lungeSpeed: 0, hitstun: 24, pushback: 15,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: 'NGカット・強制リテイク',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 152,
                range: 274,
                startup: 11, active: 12, recovery: 13,
                lungeSpeed: 2.0, hitstun: 28, pushback: 22,
                knockdown: true,
                suppressMeleeHit: true
            },
            super: {
                name: 'THE END ― フィルム炎上',
                cmd: '超必殺ボタン（ゲージMAX）',
                attr: 'super',
                damage: 345,
                range: 490,
                startup: 5, active: 42, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                history: [],
                rewindCd: 0,
                wasHot: false
            };
        },

        /**
         * 単一顔描画：白黒セピア紳士＋シルクハット＋光る映写機モノクル（片眼鏡）
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 19;
            const ry = headInfo.headRy || 23;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const hot = isReelOverheated(fighter);
            const pal = getNoirPalette(hot);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();

            // ポートレート背景：セピアの円形スポットライト＆フィルム縦キズ
            if (headInfo.isPortrait) {
                ctx.fillStyle = '#090706';
                ctx.fillRect(hx - 30, hy - 30, 60, 60);
                ctx.fillStyle = hot ? 'rgba(217, 119, 6, 0.35)' : 'rgba(231, 220, 197, 0.22)';
                ctx.beginPath(); ctx.arc(hx, hy, 25, 0, Math.PI * 2); ctx.fill();
            }

            // 首＆白い蝶ネクタイ
            ctx.fillStyle = pal.sepiaMid;
            ctx.fillRect(hx - 7, hy + ry - 4, 14, 13);
            ctx.fillStyle = pal.sepiaHi;
            ctx.beginPath();
            ctx.moveTo(hx, hy + ry + 6);
            ctx.lineTo(hx - 9, hy + ry + 2);
            ctx.lineTo(hx - 9, hy + ry + 10);
            ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(hx, hy + ry + 6);
            ctx.lineTo(hx + 9, hy + ry + 2);
            ctx.lineTo(hx + 9, hy + ry + 10);
            ctx.closePath(); ctx.fill();

            // 白黒セピアのシャープな紳士輪郭
            const faceGrad = H.cGrad(ctx, 'noir_face', 'linear', [-18, -46, 18, 2], [
                [0, pal.sepiaHi],
                [0.65, pal.sepiaMid],
                [1, pal.sepiaDark]
            ]);
            ctx.fillStyle = faceGrad;
            ctx.strokeStyle = pal.ink;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(hx + 1, hy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // シルクハット（つば＋リボン＋高いクラウン）
            ctx.fillStyle = '#181512';
            ctx.strokeStyle = pal.sepiaHi;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.ellipse(hx, hy - 14, rx + 9, 4.5, -0.05, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#181512';
            ctx.fillRect(hx - 14, hy - 42, 28, 28);
            ctx.strokeRect(hx - 14, hy - 42, 28, 28);
            // 帽子リボン
            ctx.fillStyle = hot ? pal.burn : pal.sepiaHi;
            ctx.fillRect(hx - 14, hy - 20, 28, 5);

            // 左目（暗い影の奥の鋭い紳士の目）
            const eyeY = hy - 2;
            if (isDead) {
                ctx.strokeStyle = pal.ink; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(hx - 10, eyeY); ctx.lineTo(hx - 3, eyeY);
                ctx.stroke();
            } else {
                ctx.fillStyle = pal.ink;
                ctx.beginPath();
                ctx.ellipse(hx - 6.5, eyeY, 3.6, isHurt ? 1.4 : 2.5, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // 右目：光る映写機レンズのモノクル（片眼鏡）！
            ctx.fillStyle = isDead ? '#27272a' : (hot ? '#fb923c' : '#fef9c3');
            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(hx + 8.5, eyeY, 6.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            if (!isDead && isAtk) {
                // 映写光ビームライン
                ctx.strokeStyle = hot ? 'rgba(249, 115, 22, 0.7)' : 'rgba(254, 249, 195, 0.75)';
                ctx.lineWidth = 3.0;
                ctx.beginPath();
                ctx.moveTo(hx + 14, eyeY); ctx.lineTo(hx + 28, eyeY - 4);
                ctx.stroke();
            }
            // モノクル鎖
            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(hx + 14.5, eyeY + 2);
            ctx.quadraticCurveTo(hx + 16, hy + 16, hx + 8, hy + ry);
            ctx.stroke();

            // ちょび髭＆ニヤリと笑う紳士口
            ctx.fillStyle = pal.ink;
            ctx.beginPath();
            ctx.moveTo(hx + 2, hy + 8);
            ctx.lineTo(hx - 8, hy + 11);
            ctx.lineTo(hx + 2, hy + 10);
            ctx.lineTo(hx + 12, hy + 11);
            ctx.closePath(); ctx.fill();

            ctx.strokeStyle = pal.ink;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            if (isAtk || fs === 'win') {
                ctx.moveTo(hx - 3, hy + 14);
                ctx.quadraticCurveTo(hx + 3, hy + 18, hx + 10, hy + 12);
            } else {
                ctx.moveTo(hx - 2, hy + 14);
                ctx.lineTo(hx + 8, hy + 13.5);
            }
            ctx.stroke();

            ctx.restore();
        },

        /**
         * 白黒セピア燕尾服＋映写ステッキ＋フィルム縦キズ＆ガード時[PAUSE]＋KO時[Fin]
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const hot = isReelOverheated(fighter);
            const pal = getNoirPalette(hot);
            const isDead = (pose === 'ko');
            const rewindCd = (fighter && fighter.customState && fighter.customState.rewindCd) || 0;

            ctx.save();
            // 古い無声映画らしくわずかにコマ落ち感のある揺れ
            const jerkyT = Math.floor(t / 3) * 3;
            const bob = Math.sin(jerkyT * 0.12) * 2.0;

            // 周囲にチラつく縦フィルムキズ＆送り穴フレーム
            if (!isDead) {
                ctx.strokeStyle = hot ? 'rgba(249, 115, 22, 0.35)' : 'rgba(245, 239, 226, 0.32)';
                ctx.lineWidth = 1.2;
                const scratchX = -38 + ((Math.floor(t / 5) * 29) % 76);
                ctx.beginPath();
                ctx.moveTo(scratchX, -225); ctx.lineTo(scratchX, -6);
                ctx.stroke();
            }

            ctx.save();
            let hipX = 0;
            let hipY = -92 + bob * 0.4;
            let torsoLean = 0.06;
            let lFootX = -18, lFootY = -5;
            let rFootX = 20,  rFootY = -5;
            let lHandX = -16, lHandY = -126;
            let rHandX = 30,  rHandY = -128;

            if (isDead) {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
            } else if (pose === 'walk') {
                const cyc = jerkyT * 0.24;
                lFootX = -14 + Math.sin(cyc) * 20;
                rFootX = 16 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
            } else if (pose === 'crouch') {
                hipY = -66; torsoLean = 0.16;
            } else if (fs === 'hit' || fs === 'heavyHit') {
                torsoLean = -0.22; hipX = -6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.35;
                if (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy' || vr === 'fwdHeavy') {
                    torsoLean = 0.24 * ext;
                    rHandX = 34 + ext * 48;
                } else if (vr === 'lowHeavy') {
                    torsoLean = -0.10;
                    lHandX = -28; lHandY = -145;
                    rHandX = 38; rHandY = -140;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58;
            const shY = hipY - cosT * 58;

            // 燕尾服のなびくテール（後ろ裾）
            const sway = Math.sin(jerkyT * 0.15) * 6;
            ctx.fillStyle = '#181512';
            ctx.strokeStyle = pal.sepiaHi;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(hipX - 16, hipY - 12);
            ctx.lineTo(-42 + sway, -24);
            ctx.lineTo(-22 + sway * 0.5, -18);
            ctx.lineTo(-6, hipY + 4);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 後ろ腕
            const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 10.5, 8.5, '#181512', pal.ink);
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 8.5, 6.8, pal.sepiaHi, pal.ink);

            // 脚＆革靴（足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 12, 9.5, '#181512', pal.ink);
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.5, 7.2, '#272320', pal.ink);
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 12, 9.5, '#272320', pal.ink);
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.5, 7.2, '#3b342e', pal.ink);

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = pal.sepiaHi;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.roundRect(ft[0] - 8, ft[1] - 4, 22, 9, 3);
                ctx.fill(); ctx.stroke();
            });

            // 胴体（白黒燕尾ジャケット＋白ベスト）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#181512';
            ctx.strokeStyle = pal.sepiaHi;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-20, -64); ctx.quadraticCurveTo(0, -69, 20, -64);
            ctx.lineTo(15, -2); ctx.lineTo(-15, -2);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 白ベストのVゾーン
            ctx.fillStyle = pal.sepiaHi;
            ctx.beginPath();
            ctx.moveTo(-8, -62); ctx.lineTo(8, -62); ctx.lineTo(2, -16);
            ctx.closePath(); ctx.fill();
            // 背中の小さなフィルムリール飾り
            ctx.fillStyle = '#272320';
            ctx.strokeStyle = pal.sepiaMid;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(-22, -46, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = pal.sepiaHi;
            ctx.beginPath(); ctx.arc(-22, -46, 3, 0, Math.PI * 2); ctx.fill();

            state.drawFace(ctx, { x: 2, y: -69, scale: 0.96 });
            ctx.restore();

            // 前腕＆白手袋＆紳士ステッキ
            const rElb = H.solveIK(shX + 13, shY + 5, rHandX, rHandY, 31, 31, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 13, shY + 5, rElb.jx, rElb.jy, 11, 8.8, '#272320', pal.ink);
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 8.8, 7.0, pal.sepiaHi, pal.ink);

            if (!isDead) {
                // 銀の丸頭ステッキ
                ctx.save();
                ctx.translate(rHandX, rHandY);
                ctx.rotate(pose === 'attack' ? 0.14 : 0.72);
                ctx.strokeStyle = '#181512'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(54, 0); ctx.stroke();
                ctx.strokeStyle = pal.sepiaHi; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(54, 0); ctx.stroke();
                ctx.fillStyle = '#facc15';
                ctx.beginPath(); ctx.arc(-8, 0, 5.2, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            ctx.restore();

            // ガード時：目の前に [❚❚ PAUSE] フィルム枠シールド
            if (!isDead && fs === 'guard') {
                ctx.save();
                ctx.fillStyle = 'rgba(24, 21, 18, 0.75)';
                ctx.strokeStyle = pal.sepiaHi;
                ctx.lineWidth = 2.6;
                ctx.fillRect(28, -144, 26, 118);
                ctx.strokeRect(28, -144, 26, 118);
                ctx.fillStyle = pal.sepiaHi;
                ctx.fillRect(34, -96, 5, 22);
                ctx.fillRect(43, -96, 5, 22);
                ctx.restore();
            }

            // REWIND 準備完了バッジ（CT0時のみ控えめに点灯）
            if (!isDead && rewindCd <= 0) {
                ctx.fillStyle = 'rgba(24, 21, 18, 0.78)';
                ctx.strokeStyle = pal.sepiaHi;
                ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(-42, -248, 84, 15, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = pal.sepiaHi;
                ctx.font = 'bold 9px "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('◀◀ REWIND OK', 0, -237);
            }

            // KO時：切れたフィルム帯＆無声映画カード『Fin』
            if (isDead) {
                ctx.fillStyle = '#090706';
                ctx.strokeStyle = pal.sepiaHi;
                ctx.lineWidth = 2.2;
                ctx.fillRect(-38, -96, 76, 36);
                ctx.strokeRect(-38, -96, 76, 36);
                ctx.fillStyle = pal.sepiaHi;
                ctx.font = 'italic 900 18px Georgia, serif';
                ctx.textAlign = 'center';
                ctx.fillText('Fin', 0, -72);
            }

            ctx.restore();
        },

        drawEffect(ctx, effect, fighter) {
            const hot = (effect.data && effect.data.hot !== undefined) ? effect.data.hot : isReelOverheated(fighter);
            const pal = getNoirPalette(hot);
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 30);

            if (effect.kind === 'cutSlash') {
                // カチンコ・カット割り：スポットライト＋斜め切断斬撃線
                const alpha = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = hot ? 'rgba(249, 115, 22, 0.25)' : 'rgba(245, 239, 226, 0.24)';
                ctx.beginPath();
                ctx.moveTo(-48, -280); ctx.lineTo(48, -280); ctx.lineTo(72, 0); ctx.lineTo(-72, 0);
                ctx.closePath(); ctx.fill();
                if (f <= 8) drawClapperboard(ctx, 0, -185, 76, 46, Math.max(0, 0.65 - f * 0.14), hot);
                if (f >= 6) {
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.moveTo(-64, -148); ctx.lineTo(64, -40); ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'rewindWave') {
                // 地面を走る逆回転フィルム波
                const prog = f / maxL;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - prog);
                ctx.fillStyle = '#181512';
                ctx.strokeStyle = pal.sepiaHi;
                ctx.lineWidth = 2.0;
                ctx.fillRect(-38, -26, 76, 26);
                ctx.strokeRect(-38, -26, 76, 26);
                ctx.fillStyle = pal.sepiaHi;
                ctx.font = '900 13px "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('◀◀◀', 0, -8);
                ctx.restore();
            } else if (effect.kind === 'rewindTrail') {
                const alpha = Math.max(0, 1 - f / maxL);
                ctx.save();
                ctx.globalAlpha = alpha * 0.72;
                ctx.fillStyle = pal.sepiaMid;
                ctx.fillRect(-20, -145, 40, 140);
                ctx.fillStyle = pal.sepiaHi;
                ctx.font = '900 14px "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('◀◀ REWIND', 0, -158);
                ctx.restore();
            } else if (effect.kind === 'ngClapperBreak') {
                // 崩し：巨大カチンコが相手を挟み込み真っ赤な [NG!!] スタンプ
                const open = f < 9 ? 0.85 : 0;
                ctx.save();
                drawClapperboard(ctx, 0, -90, 128, 86, open, hot);
                if (f >= 9) {
                    ctx.save();
                    ctx.translate(0, -92);
                    ctx.rotate(-0.22);
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5;
                    ctx.strokeRect(-42, -26, 84, 52);
                    ctx.fillStyle = '#ef4444';
                    ctx.font = '900 32px Georgia, serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('NG!!', 0, 11);
                    ctx.restore();
                }
                ctx.restore();
            } else if (effect.kind === 'filmBurnSuper') {
                // 超必殺『THE END ― フィルム炎上』（worldSpace）
                const vw = 900, vh = 520;
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                ctx.save();
                ctx.globalAlpha = fade;

                if (f <= 13) {
                    // 無声映画の白字幕インタータイトル
                    ctx.fillStyle = '#090706';
                    ctx.fillRect(0, 0, vw, vh);
                    ctx.strokeStyle = pal.sepiaHi; ctx.lineWidth = 3.5;
                    ctx.strokeRect(48, 56, vw - 96, vh - 112);
                    ctx.lineWidth = 1.4;
                    ctx.strokeRect(58, 66, vw - 116, vh - 132);
                    ctx.fillStyle = pal.sepiaHi;
                    ctx.font = 'bold 34px Georgia, "Noto Serif JP", serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('……そして、幕は下りた。', vw * 0.5, vh * 0.5 + 10);
                } else {
                    // フィルム中央が焼け溶け、焦げ穴がどんどん広がって紅蓮大爆発！
                    const bp = (f - 13) / Math.max(1, maxL - 13);
                    const holeR = 36 + bp * 490;
                    ctx.fillStyle = 'rgba(24, 14, 8, 0.72)';
                    ctx.fillRect(0, 0, vw, vh);

                    // 焦げリング＆燃えるオレンジ炎の縁
                    const bGrad = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.max(1, holeR * 0.55), vw * 0.5, vh * 0.5, holeR * 1.15);
                    bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
                    bGrad.addColorStop(0.65, 'rgba(249, 115, 22, 0.85)');
                    bGrad.addColorStop(0.84, 'rgba(185, 28, 28, 0.90)');
                    bGrad.addColorStop(1, 'rgba(18, 8, 6, 0)');
                    ctx.fillStyle = bGrad;
                    ctx.beginPath(); ctx.arc(vw * 0.5, vh * 0.5, holeR * 1.15, 0, Math.PI * 2); ctx.fill();

                    if (f >= 28) {
                        ctx.fillStyle = '#fef08a';
                        ctx.font = 'italic 900 72px Georgia, serif';
                        ctx.textAlign = 'center';
                        ctx.fillText('THE END', vw * 0.5, vh * 0.5 + 22);
                    }
                }

                // 上下シネマスコープ黒帯＆フィルム送り穴
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, vw, 52);
                ctx.fillRect(0, vh - 52, vw, 52);
                ctx.fillStyle = '#d6c7a9';
                const scroll = (f * 14) % 48;
                for (let hx = -48 + scroll; hx < vw + 48; hx += 48) {
                    ctx.fillRect(hx, 14, 24, 18);
                    ctx.fillRect(hx, vh - 32, 24, 18);
                }

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const hot = isReelOverheated(fighter);
            const dir = fighter.facing || 1;
            const cs = fighter.customState || (fighter.customState = { history: [], rewindCd: 0 });

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                noirAudio.playFilmWhip();
            } else if (moveKey === 'heavy') {
                noirAudio.playClapperSnap(false);
                const rawDist = opponent ? Math.abs(opponent.x - fighter.x) : 185;
                const clampedDist = Math.max(70, Math.min(285, rawDist));
                const sx = Math.max(battleCtx.STAGE_LEFT + 20, Math.min(battleCtx.STAGE_RIGHT - 20, fighter.x + dir * clampedDist));
                battleCtx.spawnCallout('🎬 カット割り!!', sx, battleCtx.GROUND_Y - 210, '#f5efe2');
                battleCtx.spawnEffect({
                    kind: 'cutSlash',
                    x: sx,
                    y: battleCtx.GROUND_Y,
                    life: 20,
                    facing: dir,
                    data: { hot, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 6 && fx.frame <= 13 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            if (Math.abs(opponent.x - fx.x) <= 78) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(8, 7);
                                ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 95, '#f5efe2', 16);
                                ctx2.resolveHit(opponent, {
                                    name: 'カチンコ・カット割り',
                                    variant: 'heavy',
                                    baseType: 'heavy',
                                    damage: hot ? 128 : 116,
                                    hitstun: 22,
                                    pushback: 15,
                                    meterGain: 18,
                                    hitLevel: 'high'
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'fwdHeavy') {
                noirAudio.playFilmWhip();
                battleCtx.spawnCallout('🎞 コマ飛びステップ!!', fighter.x, fighter.y - 210, '#fde68a');
            } else if (moveKey === 'lowHeavy') {
                // 攻撃：足元を走る逆回転フィルム波
                battleCtx.spawnProjectile({
                    kind: 'rewindWave',
                    delayFrames: 5,
                    y: battleCtx.GROUND_Y,
                    speed: hot ? 13.8 : 11.8,
                    radius: 36,
                    hitHeight: 98,
                    damage: hot ? 118 : 108,
                    hitLevel: 'low',
                    causesKnockdown: true,
                    data: { hot }
                });

                // 固有ギミック：直近2秒前（最大120F前）へ逆行ワープ＆直前ダメージの50%を回復！（CT6秒）
                if ((cs.rewindCd || 0) <= 0 && cs.history && cs.history.length >= 16) {
                    const snap = cs.history[0];
                    const oldX = fighter.x;
                    const dmgDelta = Math.max(0, Math.round(snap.hp - fighter.hp));
                    const healAmt = Math.round(dmgDelta * 0.5);
                    if (dmgDelta >= 12 || Math.abs(oldX - snap.x) >= 40) {
                        cs.rewindCd = 360; // 約6秒クールタイム
                        noirAudio.playRewindWhir();
                        battleCtx.spawnEffect({
                            kind: 'rewindTrail',
                            x: oldX,
                            y: fighter.y,
                            life: 20,
                            facing: dir,
                            data: { hot }
                        });
                        fighter.x = Math.max(battleCtx.STAGE_LEFT + 12, Math.min(battleCtx.STAGE_RIGHT - 12, snap.x));
                        if (healAmt > 0) {
                            battleCtx.heal(fighter, healAmt);
                            battleCtx.spawnCallout(`◀◀ REWIND!! (2秒前へ逆行 / +${healAmt}HP回復)`, fighter.x, fighter.y - 220, '#fde68a');
                        } else {
                            battleCtx.spawnCallout('◀◀ REWIND!! (2秒前へ逆行ワープ)', fighter.x, fighter.y - 220, '#f5efe2');
                        }
                        battleCtx.flashScreen('#f5efe2', 5);
                    }
                } else if ((cs.rewindCd || 0) > 0) {
                    noirAudio.playClapperSnap(false);
                    battleCtx.spawnCallout(`⏳ REWIND充電中 (${Math.ceil(cs.rewindCd / 60)}s)`, fighter.x, fighter.y - 205, '#a89b84');
                }
            } else if (moveKey === 'special') {
                noirAudio.playClapperSnap(true);
                battleCtx.spawnCallout('🎬 NG!! 強制リテイク!!', fighter.x, fighter.y - 215, '#ef4444');
                const sx = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * Math.min(265, Math.max(90, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 160);
                battleCtx.spawnEffect({
                    kind: 'ngClapperBreak',
                    x: sx,
                    y: battleCtx.GROUND_Y,
                    life: 26,
                    facing: dir,
                    data: { hot, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 9 && fx.frame <= 16 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            if (Math.abs(opponent.x - fx.x) <= 95) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(13, 11);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, '#ef4444', 22);
                                ctx2.resolveHit(opponent, {
                                    name: 'NGカット・強制リテイク',
                                    variant: 'special',
                                    baseType: 'special',
                                    damage: hot ? 166 : 152,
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
            } else if (moveKey === 'super') {
                noirAudio.playSilentMovieSuper();
                battleCtx.flashScreen('#f5efe2', 8);
                battleCtx.shakeScreen(12, 9);
                battleCtx.spawnCallout('🎞🔥 THE END ― フィルム炎上!!', fighter.x, fighter.y - 235, '#fde68a');

                battleCtx.spawnEffect({
                    kind: 'filmBurnSuper',
                    worldSpace: true,
                    x: 0, y: 0,
                    life: 44,
                    facing: dir,
                    data: { hot },
                    onUpdate(fx, ctx2) {
                        const hitFrames = [14, 19, 24, 29, 34];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = (fx.frame === 34);
                            fighter.hasHit = true;
                            ctx2.shakeScreen(isFinal ? 22 : 9, isFinal ? 16 : 8);
                            if (isFinal) {
                                ctx2.flashScreen('#f97316', 10);
                                ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#f97316', '#ffffff', 190, 8, 20);
                            }
                            ctx2.resolveHit(opponent, {
                                name: 'THE END ― フィルム炎上',
                                variant: 'super',
                                baseType: 'super',
                                damage: isFinal ? (hot ? 170 : 150) : (hot ? 54 : 49),
                                hitstun: isFinal ? 42 : 14,
                                pushback: isFinal ? 32 : 5,
                                launchVy: isFinal ? -13.0 : -3,
                                meterGain: 0,
                                hitLevel: 'mid',
                                isSuper: isFinal,
                                isSuperIntermediate: !isFinal,
                                causesKnockdown: isFinal
                            });
                        }
                    }
                });
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            if (battleCtx && battleCtx.isBlocked) {
                noirAudio.playClapperSnap(false);
                return;
            }
            const back = -(fighter.facing || 1);
            const cols = ['#f5efe2', '#a89b84', '#f59e0b'];
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x,
                    y: fighter.y - 105 - (i % 3) * 20,
                    vx: back * (2.2 + (i % 3) * 1.4),
                    vy: -2.0 - (i % 3) * 1.0,
                    color: cols[i % 3],
                    size: 3.6,
                    life: 16
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { history: [], rewindCd: 0 });
            if (!Array.isArray(cs.history)) cs.history = [];
            if (cs.rewindCd > 0) cs.rewindCd--;

            // 最大約2秒（120フレーム）分の座標・HPを録画バッファへ保存
            cs.history.push({ x: fighter.x, y: fighter.y, hp: fighter.hp });
            if (cs.history.length > 120) cs.history.shift();

            const hot = isReelOverheated(fighter);
            const baseAtk = fighter.baseAtkMult || 1.11;
            fighter.atkMult = Number((baseAtk * (hot ? 1.13 : 1.0)).toFixed(3));

            if (cs.wasHot === undefined) {
                cs.wasHot = hot;
            } else if (hot && !cs.wasHot) {
                cs.wasHot = true;
                noirAudio.playClapperSnap(true);
                battleCtx.flashScreen('#fde68a', 7);
                battleCtx.spawnCallout('🎞🔥 フィルム過熱・ディレクターズカット覚醒 (1.13倍)!!', fighter.x, fighter.y - 220, '#fde68a');
            } else if (!hot && cs.wasHot) {
                cs.wasHot = false;
            }
        }
    });
})();
