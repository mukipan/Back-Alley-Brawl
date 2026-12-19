'use strict';
/**
 * シナリオモード第4弾『電脳バグ大戦 ― 1998年の亡霊 ―』最終ボス＆クリア報酬キャラ：
 * 終末の電脳神・ブルースクリーン・ゼロ（BSOD-ZERO）(bsodzero)
 * - 解放条件：シナリオモード第4弾『電脳バグ大戦 ― 1998年の亡霊 ―』全6話クリアでプレイアブル解放！
 * - 見た目：青白いエラーコードとワイヤーフレームが渦巻く幾何学ポリゴン巨人！
 *   背後に巨大な白いマウスカーソル翼（左右一対の巨大矢印ポインター羽）と複数のWin98エラー窓が浮遊し、
 *   顔はブルースクリーン発光モニターに「:(」「0x000000」が点滅する終末の電脳神！
 * - 固有スキル①『ドラッグ＆ドロップ拘束＆カーネル保護アーマー』：
 *   クールダウン付き軽打撃アーマー（80ダメ未満・非ダウン耐性）を持つ！
 *   崩し『ドラッグ＆ドロップ強制移動』ヒット時、巨大カーソルが相手を掴んで画面上空へ持ち上げ、地面へ叩き落とす！
 * - 固有スキル②『FATAL EXCEPTION（HP40%以下ピンチ覚醒）』：
 *   全身と画面周囲に青いグリッチ走査線と危険コードが走り、攻撃力+16%・ゲージ自動回復・
 *   歩行時のフレーム飛ばし加速＆強攻撃エラーウィンドウ弾幕が3WAY➔4連へ強化！
 * - 必殺技群：
 *   ・弱／連携：ポインター斬り ➔ ポリゴン・グリッチ拳 ➔ タスク強制終了スマッシュ
 *   ・強：エラーウィンドウ・ポップアップ嵐（Win98エラー窓を3WAY高速射出！覚醒時は4連射！）
 *   ・→＋強：フレームスキップ・グリッチ突進（一瞬グリッチ残像を残してワープ踏み込み中段クラッシュ！）
 *   ・↓＋強：砂時計フリーズ・ロード地獄（相手足元に巨大砂時計ロックオン＆1.0秒フリーズ拘束※CT付！）
 *   ・崩：ドラッグ＆ドロップ強制移動（巨大白いカーソルがガード粉砕＆上空へドラッグして叩き落とし！）
 *   ・超必殺：完全フォーマット『ごみ箱へ移動』（画面全体が真っ青なBSODになり、巨大ごみ箱へ吸い込んで削除爆発！）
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

    const bsodAudio = {
        // レトロOS風エラー警告和音「ポーン！」
        playErrorChord(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = heavy ? [196, 261.6, 311.1, 466.2] : [329.6, 440, 587.3];
            freqs.forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i === 0 ? 'sawtooth' : 'triangle';
                o.frequency.setValueAtTime(f, now);
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(heavy ? 0.14 : 0.10, now + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.42 : 0.18));
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + (heavy ? 0.45 : 0.20));
            });
        },
        // マウスクリック＆ドラッグ電子音「カチッ・ビィィン！」
        playCursorClick(drag) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'square';
            o.frequency.setValueAtTime(1600, now);
            o.frequency.exponentialRampToValueAtTime(drag ? 340 : 720, now + (drag ? 0.22 : 0.06));
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + (drag ? 0.24 : 0.07));
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + (drag ? 0.26 : 0.08));
        },
        // 砂時計フリーズ＆デジタルグリッチノイズ
        playGlitchBuzz(durSec) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const dur = durSec || 0.22;
            const o = ac.createOscillator();
            const lfo = ac.createOscillator();
            const lfoG = ac.createGain();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(128, now);
            lfo.type = 'square';
            lfo.frequency.setValueAtTime(42, now);
            lfoG.gain.setValueAtTime(95, now);
            lfo.connect(lfoG); lfoG.connect(o.frequency);
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            o.connect(g); g.connect(ac.destination);
            o.start(now); lfo.start(now);
            o.stop(now + dur + 0.02); lfo.stop(now + dur + 0.02);
        },
        // ブルースクリーン強制クラッシュ重低音
        playBsodCrash() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [110, 104, 55].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx === 2 ? 'sine' : 'sawtooth';
                o.frequency.setValueAtTime(f, now);
                g.gain.setValueAtTime(idx === 2 ? 0.28 : 0.12, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.68);
            });
            this.playErrorChord(true);
        }
    };

    function isFatalAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.fatalAwakened);
    }

    // 巨大な白いマウスカーソル（翼・武器・ドラッグ演出に共用！）
    function drawMouseCursor(ctx, x, y, scale, rot, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.scale(scale || 1, scale || 1);

        // 電脳ブルーグロウ
        ctx.shadowColor = awak ? '#ef4444' : '#38bdf8';
        ctx.shadowBlur = 10;

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 32);
        ctx.lineTo(8, 24);
        ctx.lineTo(14, 36);
        ctx.lineTo(19, 33);
        ctx.lineTo(13, 21);
        ctx.lineTo(24, 21);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.restore();
    }

    // クラシックWin98エラーウィンドウ描画
    function drawErrorWindow(ctx, x, y, w, h, title, bodyTxt, awak) {
        ctx.save();
        ctx.translate(x, y);
        const hw = w * 0.5, hh = h * 0.5;
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
        ctx.fillRect(-hw, -hh, w, h);
        ctx.strokeRect(-hw, -hh, w, h);
        // タイトルバー
        ctx.fillStyle = awak ? '#991b1b' : '#000080';
        ctx.fillRect(-hw + 2, -hh + 2, w - 4, 14);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(title || 'FATAL ERROR', -hw + 5, -hh + 12);
        // 閉じる[x]
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(hw - 13, -hh + 4, 10, 10);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('x', hw - 8, -hh + 12);
        // 赤×アイコン＋本文
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(-hw + 14, 6, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-hw + 11, 3); ctx.lineTo(-hw + 17, 9);
        ctx.moveTo(-hw + 17, 3); ctx.lineTo(-hw + 11, 9);
        ctx.stroke();
        ctx.fillStyle = '#09090b';
        ctx.font = 'bold 8.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(bodyTxt || '0x000000', -hw + 25, 9);
        ctx.restore();
    }

    // クラシック砂時計アイコン描画
    function drawHourglassIcon(ctx, x, y, sc, rot, awak) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.scale(sc || 1, sc || 1);
        ctx.fillStyle = '#1e3a8a';
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
        ctx.fillRect(-16, -24, 32, 6); ctx.strokeRect(-16, -24, 32, 6);
        ctx.fillRect(-16, 18, 32, 6);  ctx.strokeRect(-16, 18, 32, 6);
        // ガラス本体
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-13, -18); ctx.lineTo(13, -18); ctx.lineTo(2, 0); ctx.lineTo(13, 18); ctx.lineTo(-13, 18); ctx.lineTo(-2, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 砂（シアン／覚醒レッド）
        ctx.fillStyle = awak ? '#ef4444' : '#38bdf8';
        ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(8, -14); ctx.lineTo(0, -3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-9, 16); ctx.lineTo(9, 16); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
        ctx.restore();
    }

    // 巨大「ごみ箱」アイコン描画（超必殺用）
    function drawRecycleBinIcon(ctx, x, y, sc, openAmt) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc || 1, sc || 1);
        // フタ（開く）
        ctx.save();
        ctx.translate(-34, -44);
        ctx.rotate(-(openAmt || 0) * 0.9);
        ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4;
        ctx.fillRect(0, -10, 68, 12); ctx.strokeRect(0, -10, 68, 12);
        ctx.fillRect(24, -18, 20, 8); ctx.strokeRect(24, -18, 20, 8);
        ctx.restore();
        // 本体
        const bg = ctx.createLinearGradient(-32, -40, 32, 46);
        bg.addColorStop(0, '#e2e8f0');
        bg.addColorStop(0.55, '#94a3b8');
        bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-34, -42); ctx.lineTo(34, -42); ctx.lineTo(26, 46); ctx.lineTo(-26, 46);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 縦リブ＆リサイクルマーク
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
        [-14, 0, 14].forEach(rx => {
            ctx.beginPath(); ctx.moveTo(rx, -32); ctx.lineTo(rx * 0.85, 36); ctx.stroke();
        });
        ctx.fillStyle = '#16a34a';
        ctx.font = '900 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♻', 0, 10);
        ctx.restore();
    }

    // 頭部：ブルースクリーン発光ポリゴン神ヘッド
    function drawBsodHead(ctx, hx, hy, sc, fs, awak, t) {
        const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
        const isHit = (fs === 'hit' || fs === 'heavyHit' || fs === 'ko');
        const jitter = awak && ((t || 0) % 7 < 2) ? ((t % 3) - 1) * 2.0 : 0;

        ctx.save();
        ctx.translate(hx + jitter, hy);
        ctx.scale(sc || 1, sc || 1);

        // ポートレート用のデジタル光背
        if (sc <= 0.96) {
            const bg = ctx.createRadialGradient(0, -2, 4, 0, -2, 30);
            bg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.72)' : 'rgba(56, 189, 248, 0.72)');
            bg.addColorStop(0.65, 'rgba(0, 0, 170, 0.78)');
            bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.arc(0, -2, 30, 0, Math.PI * 2); ctx.fill();
        }

        // 幾何学ポリゴン冠（浮遊する8面体クリスタル×3）
        ctx.fillStyle = awak ? '#fca5a5' : '#7dd3fc';
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3;
        [[-15, -24], [0, -31], [15, -24]].forEach(([cx, cy]) => {
            ctx.beginPath();
            ctx.moveTo(cx, cy - 6); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx, cy + 5); ctx.lineTo(cx - 5, cy);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        });

        // ブルースクリーン六角モニターヘッド
        const hg = ctx.createLinearGradient(-20, -20, 20, 20);
        hg.addColorStop(0, awak ? '#1d4ed8' : '#0033cc');
        hg.addColorStop(0.55, awak ? '#0f172a' : '#000099');
        hg.addColorStop(1, '#020617');
        ctx.fillStyle = hg;
        ctx.strokeStyle = isHit ? '#fde047' : (awak ? '#ef4444' : '#38bdf8');
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(20, -10);
        ctx.lineTo(18, 12);
        ctx.lineTo(0, 21);
        ctx.lineTo(-18, 12);
        ctx.lineTo(-20, -10);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 走査線グリッド
        ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
        for (let y = -16; y <= 14; y += 5) ctx.fillRect(-16, y, 32, 1.5);

        // 顔ディスプレイ文字（`:(` / `ERR` / `0x00`）
        ctx.fillStyle = isHit ? '#fde047' : (awak ? '#fca5a5' : '#ffffff');
        ctx.font = '900 15px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const faceTxt = isHit ? 'X_X' : (awak ? '!!:(' : (isAtk ? '>:(' : ':('));
        ctx.fillText(faceTxt, 0, -2);
        ctx.fillStyle = awak ? '#ef4444' : '#7dd3fc';
        ctx.font = 'bold 7.5px monospace';
        ctx.fillText(awak ? 'FATAL_0x00' : 'BSOD-ZERO', 0, 11);

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'bsodzero',
        name: 'ブルースクリーン・ゼロ',
        title: '💻 終末の電脳神 (BSOD-ZERO)',
        type: 'boss',
        rawTypeLabel: '電脳神・カーソル翼＆ドラッグ拘束',
        color: '#2563eb',
        subColor: '#7dd3fc',
        cardColorClass: 'text-sky-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオモード第4弾『電脳バグ大戦 ― 1998年の亡霊 ―』全6話クリアで解放',
        rumorHint: '電脳バグ大戦シナリオ（ドット・ブレイバー・エラー98・ミラ・シネマ・ノワール集結で解禁）の最深部に潜む終末の電脳神。撃破でプレイアブル解放されるらしい…',
        desc: 'カーソル翼・エラー窓弾幕・砂時計フリーズ・ドラッグ拘束',
        summary: 'シナリオ第4弾『電脳バグ大戦』最終ボス！背後に巨大な白いマウスカーソル翼を展開し、カーネル保護アーマーで軽打撃を耐える！崩し『ドラッグ＆ドロップ』で相手を空へ吊り上げ叩き落とし、↓＋強で砂時計フリーズ！HP40%以下で『FATAL EXCEPTION』覚醒！',

        headRx: 20,
        headRy: 21,
        portraitScale: 0.90,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1520,
            atk: 1.25,
            speed: 6.1,
            cpuSpeed: 5.7,
            mtr: 1.24,
            jumpVy: -16.8,
            hpStep: 92,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: 'ポインター斬り',
                cmd: '弱（巨大マウスカーソル連撃!）',
                attr: 'high',
                damage: 60,
                range: 202,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 3.2, hitstun: 17, pushback: 11
            },
            light2: {
                name: 'ポリゴン・グリッチ拳',
                attr: 'mid',
                damage: 68,
                range: 218,
                startup: 5, active: 7, recovery: 7
            },
            light3: {
                name: 'タスク強制終了スマッシュ',
                attr: 'mid',
                damage: 104,
                range: 244,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'カーネル・パニック連断',
                attr: 'mid',
                damage: 144,
                range: 252,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'エラーウィンドウ・ポップアップ嵐',
                cmd: '強（Win98エラー窓3WAY! 覚醒時4連射）',
                attr: 'high',
                damage: 136,
                range: 330,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'フレームスキップ・グリッチ突進',
                cmd: '→＋強（グリッチ残像の瞬間踏み込み中段!）',
                attr: 'mid',
                damage: 150,
                range: 274,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 16.4, hitstun: 26, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: '砂時計フリーズ・ロード地獄',
                cmd: '↓＋強（頭上砂時計ロックオン＆1.0秒フリーズ!）',
                attr: 'low',
                damage: 120,
                range: 355,
                startup: 10, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 26, pushback: 10,
                suppressMeleeHit: true
            },
            special: {
                name: 'ドラッグ＆ドロップ強制移動',
                cmd: '崩しボタン（巨大カーソルで空へドラッグ叩き落とし!）',
                attr: 'break',
                damage: 168,
                range: 280,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.0, hitstun: 30, pushback: 22,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '完全フォーマット『ごみ箱へ移動』',
                cmd: '超必殺（全画面BSOD＆巨大ごみ箱吸引削除!!）',
                attr: 'super',
                damage: 372,
                range: 520,
                startup: 8, active: 30, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 36,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        createCustomState() {
            return {
                fatalAwakened: false,
                bsodArmorCd: 0,
                hourglassCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.x || 0;
            const hy = headInfo.y || 0;
            const sc = headInfo.scale || 1;
            const awak = isFatalAwakened(fighter);
            const t = (fighter && fighter.animTime) || 0;
            drawBsodHead(ctx, hx, hy, sc, faceState || 'normal', awak, t);
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isFatalAwakened(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-0.24);
                ctx.globalAlpha = 0.72;
            }

            const hoverY = pose === 'ko' ? 14 : (-16 + Math.sin(t * 0.085) * 6.5);
            const glitchX = awak && (t % 9 < 2) ? ((t % 3) - 1) * 4.5 : 0;
            ctx.translate(glitchX, hoverY);

            const hipY = pose === 'crouch' ? -66 : -94;
            const torsoLean = pose === 'walk' ? 0.12 : (pose === 'attack' ? 0.16 : 0.02);

            // ① 地面のブルースクリーン魔法陣＆デジタルコード粒子
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(0, 12 - hoverY);
                const rg = ctx.createRadialGradient(0, 0, 10, 0, 0, awak ? 115 : 88);
                rg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.45)' : 'rgba(56, 189, 248, 0.45)');
                rg.addColorStop(0.6, 'rgba(0, 51, 204, 0.28)');
                rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = rg;
                ctx.beginPath(); ctx.ellipse(0, 0, awak ? 115 : 88, 18, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = awak ? '#fca5a5' : '#7dd3fc'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(0, 0, 74, 12, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }

            // ② 巨大な白いマウスカーソル翼（左右3枚ずつ羽ばたく象徴的シルエット！）
            if (pose !== 'ko') {
                const flap = Math.sin(t * 0.12) * 0.14;
                [-1, 1].forEach(sd => {
                    for (let w = 0; w < 3; w++) {
                        const wx = sd * (42 + w * 22);
                        const wy = hipY - 72 + w * 22 + Math.sin(t * 0.14 + w) * 5;
                        const rot = sd > 0 ? (-0.75 + w * 0.32 + flap) : (2.35 - w * 0.32 - flap);
                        drawMouseCursor(ctx, wx, wy, 1.35 - w * 0.14, rot, awak);
                    }
                });
                // 周囲を公転するミニエラーウィンドウ×2
                const orb = t * 0.045;
                drawErrorWindow(ctx, -96 + Math.cos(orb) * 8, hipY - 82 + Math.sin(orb * 1.4) * 8, 68, 36, 'ERR_98', '0x000E', awak);
                drawErrorWindow(ctx,  96 + Math.sin(orb) * 8, hipY - 46 + Math.cos(orb * 1.2) * 8, 68, 36, 'MEMORY', 'NULL', awak);
            }

            // ③ 浮遊ポリゴン下半身（ワイヤーフレーム逆三角錐コア）
            ctx.save();
            ctx.translate(0, hipY);
            ctx.rotate(torsoLean);

            const polyLowG = H.cGrad(ctx, awak ? 'bsod_low_a' : 'bsod_low', 'linear', [-36, 0, 36, 78], awak
                ? [[0, '#1e3a8a'], [0.6, '#7f1d1d'], [1, '#020617']]
                : [[0, '#0044cc'], [0.6, '#001a66'], [1, '#020617']]);
            ctx.fillStyle = polyLowG;
            ctx.strokeStyle = awak ? '#fca5a5' : '#7dd3fc'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-34, 4); ctx.lineTo(34, 4); ctx.lineTo(0, 76);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // ワイヤーフレーム分割線
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-22, 26); ctx.lineTo(22, 26);
            ctx.moveTo(-12, 50); ctx.lineTo(12, 50);
            ctx.moveTo(0, 4);    ctx.lineTo(0, 76);
            ctx.stroke();

            // ④ 幾何学ポリゴン巨人の上半身装甲（ブルースクリーン胸板＋コード表示）
            const torsoG = H.cGrad(ctx, awak ? 'bsod_top_a' : 'bsod_top', 'linear', [-44, -84, 44, 12], awak
                ? [[0, '#2563eb'], [0.5, '#1e1b4b'], [1, '#450a0a']]
                : [[0, '#0055ff'], [0.55, '#001f80'], [1, '#020617']]);
            ctx.fillStyle = torsoG;
            ctx.strokeStyle = awak ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-46, -74);
            ctx.lineTo(0, -90);
            ctx.lineTo(46, -74);
            ctx.lineTo(34, 4);
            ctx.lineTo(-34, 4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 胸部の発光BSODコード窓（反転補正）
            ctx.save();
            ctx.translate(0, -42);
            ctx.fillStyle = '#0000aa';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
            ctx.fillRect(-28, -16, 56, 32); ctx.strokeRect(-28, -16, 56, 32);
            if (facingDir < 0) ctx.scale(-1, 1);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('STOP:0x00', 0, -4);
            ctx.fillStyle = awak ? '#fca5a5' : '#7dd3fc';
            ctx.fillText(awak ? 'FATAL!!' : 'SYS_HALT', 0, 8);
            ctx.restore();

            // ⑤ 頭部描画
            state.drawFace(ctx, { x: 0, y: -112, scale: 1.15 });
            ctx.restore();

            // ⑥ 浮遊ポリゴン両腕＋巨大カーソルブレード手
            const ext = (pose === 'attack' && af >= 3 && af <= 16) ? 1 : 0;
            const lHandX = -46 + ext * 44;
            const lHandY = hipY - 38;
            const rHandX = 52 + ext * 68;
            const rHandY = hipY - 46;
            // 後ろ腕（浮遊セグメント）
            H.drawRoundedLimb(ctx, -38, hipY - 64, lHandX, lHandY, 10, 8, '#1e3a8a', '#7dd3fc');
            drawMouseCursor(ctx, lHandX - 8, lHandY - 10, 1.0, -0.5, awak);
            // 前腕（浮遊セグメント＋大型ポインター）
            H.drawRoundedLimb(ctx, 38, hipY - 64, rHandX, rHandY, 11, 8.5, '#2563eb', '#e0f2fe');
            drawMouseCursor(ctx, rHandX - 4, rHandY - 12, 1.18, 0.35 + ext * 0.45, awak);

            // 覚醒時グリッチ横帯ノイズ
            if (awak && pose !== 'ko' && (t % 5 < 2)) {
                ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
                ctx.fillRect(-75, hipY - 88 + (t * 17) % 120, 150, 4);
                ctx.fillStyle = 'rgba(239, 68, 68, 0.50)';
                ctx.fillRect(-65, hipY - 40 - (t * 13) % 90, 130, 3);
            }

            // 頭上覚醒バッジ（反転補正）
            if (awak && pose !== 'ko') {
                ctx.save();
                ctx.translate(0, hipY - 154);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(10, 14, 48, 0.94)';
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-74, -8, 148, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fca5a5';
                ctx.font = '900 9px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('💻⚠ FATAL EXCEPTION!!', 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'errorWinProj') {
                const title = (effect.data && effect.data.title) || 'ERROR';
                const body = (effect.data && effect.data.body) || '0x000000';
                drawErrorWindow(ctx, 0, 0, 74, 40, title, body, awak);
            } else if (effect.kind === 'hourglassFreezeTrap') {
                // ↓＋強『砂時計フリーズ・ロード地獄』(worldSpace)
                const gY = effect.y;
                const lockPhase = f < 10;
                if (lockPhase) {
                    const p = f / 10;
                    ctx.strokeStyle = awak ? '#ef4444' : '#38bdf8';
                    ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.ellipse(effect.x, gY - 4, 68 * (1.2 - p * 0.2), 14, 0, 0, Math.PI * 2); ctx.stroke();
                    drawHourglassIcon(ctx, effect.x, gY - 220 * (1 - p) - 34, 1.35, p * Math.PI, awak);
                } else {
                    const fade = Math.max(0, 1 - (f - 10) / 18);
                    ctx.save();
                    ctx.globalAlpha = fade;
                    ctx.fillStyle = awak ? 'rgba(239, 68, 68, 0.25)' : 'rgba(56, 189, 248, 0.28)';
                    ctx.fillRect(effect.x - 65, gY - 190, 130, 190);
                    drawHourglassIcon(ctx, effect.x, gY - 76, 1.85, (f - 10) * 0.16, awak);
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 13px monospace';
                    ctx.textAlign = 'center';
                    ctx.fillText('NOT RESPONDING...', effect.x, gY - 150);
                    ctx.restore();
                }
            } else if (effect.kind === 'dragDropCursorFx') {
                // 崩しヒット時：巨大マウスカーソルが相手を上空へドラッグ＆ドロップ！(worldSpace)
                const prog = Math.min(1, f / 22);
                const liftY = prog < 0.55
                    ? (-100 - (prog / 0.55) * 145)
                    : (-245 + ((prog - 0.55) / 0.45) * 180);
                ctx.save();
                ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
                ctx.strokeRect(effect.x - 36, effect.y + liftY - 46, 72, 92);
                ctx.setLineDash([]);
                drawMouseCursor(ctx, effect.x + 12, effect.y + liftY - 18, 2.2, -0.2, awak);
                ctx.restore();
            } else if (effect.kind === 'bsodRecycleSuper') {
                // 超必殺：全画面ブルースクリーン＆巨大ごみ箱吸引フォーマット！(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const p = f / 54;
                const alpha = p < 0.12 ? (p / 0.12) : (p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1);
                const tx = effect.x;
                const ty = effect.y - 90;

                ctx.save();
                ctx.globalAlpha = alpha;

                // 象徴的な真っ青なブルースクリーン背景！
                ctx.fillStyle = f >= 36 ? 'rgba(180, 20, 40, 0.78)' : 'rgba(0, 28, 168, 0.84)';
                ctx.fillRect(0, 0, W, Ht);

                // BSODエラーテキスト群
                ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
                ctx.font = 'bold 13px monospace';
                ctx.textAlign = 'left';
                ctx.fillText(':(  A fatal exception 0E has occurred at 0028:C0011E36 in VXD BSOD_ZERO.', 34, 62);
                ctx.fillText('*** STOP: 0x00000000 (0xDEADBEEF, 0x19980625, 0x00000000)', 34, 84);
                ctx.fillText(`Formatting Target Fighter... ${Math.min(100, Math.round(p * 125))}% complete`, 34, 106);

                // 中央ターゲット位置に巨大「ごみ箱」＆巨大カーソルが出現！
                const openAmt = f < 34 ? 1.0 : Math.max(0, 1 - (f - 34) / 6);
                drawRecycleBinIcon(ctx, tx, effect.y - 54, 1.75, openAmt);
                drawMouseCursor(ctx, tx + 64 - Math.min(48, f * 2), ty - 48, 2.4, -0.35, true);

                // 吸引データ渦＆最終削除爆発
                if (f < 36) {
                    for (let r = 0; r < 4; r++) {
                        const rad = Math.max(12, 160 - ((f * 7 + r * 38) % 150));
                        ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)'; ctx.lineWidth = 3;
                        ctx.beginPath(); ctx.arc(tx, ty, rad, 0, Math.PI * 2); ctx.stroke();
                    }
                } else {
                    const bp = (f - 36) / 18;
                    const bg = ctx.createRadialGradient(tx, ty, 12, tx, ty, 90 + bp * 230);
                    bg.addColorStop(0, '#ffffff');
                    bg.addColorStop(0.45, '#7dd3fc');
                    bg.addColorStop(0.8, 'rgba(37, 99, 235, 0.75)');
                    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = bg;
                    ctx.beginPath(); ctx.arc(tx, ty, 90 + bp * 230, 0, Math.PI * 2); ctx.fill();
                }

                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#000066'; ctx.lineWidth = 4;
                ctx.font = '900 22px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                const cap = f >= 36 ? '🗑💥 完全削除（EMPTY RECYCLE BIN）!!' : '💻🗑 完全フォーマット『ごみ箱へ移動』!!';
                ctx.strokeText(cap, W * 0.5, 148);
                ctx.fillText(cap, W * 0.5, 148);

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isFatalAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = {});

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                bsodAudio.playCursorClick(false);
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('💻 タスク強制終了スマッシュ!!', fighter.x, fighter.y - 235, '#7dd3fc');
                }
            } else if (moveKey === 'heavy') {
                // 強：エラーウィンドウ・ポップアップ嵐（3WAY ／ 覚醒時4連！）
                bsodAudio.playErrorChord(false);
                battleCtx.spawnCallout(awak ? '💻⚠ FATALエラー窓4連嵐!!' : '💻 エラーウィンドウ・ポップアップ嵐!!', fighter.x, fighter.y - 240, '#7dd3fc');
                const wins = [
                    { delay: 6,  yOff: -162, spd: 15.2, vy: 0.5,  dmg: 50, level: 'high', title: 'FATAL 0x0E', body: 'MEM_ERR' },
                    { delay: 11, yOff: -112, spd: 16.8, vy: 0,    dmg: 58, level: 'mid',  title: 'WARNING',    body: 'NO_RESP' },
                    { delay: 16, yOff: -62,  spd: 15.4, vy: -0.3, dmg: 52, level: 'low',  title: 'SYS_HALT',   body: '0x00000' }
                ];
                if (awak) {
                    wins.push({ delay: 21, yOff: -120, spd: 18.5, vy: 0, dmg: 54, level: 'mid', title: 'CRITICAL', body: 'REBOOT!' });
                }
                wins.forEach(w => {
                    battleCtx.spawnProjectile({
                        kind: 'errorWinProj',
                        name: 'エラーウィンドウ・ポップアップ嵐',
                        delayFrames: w.delay,
                        y: fighter.y + w.yOff,
                        speed: awak ? w.spd * 1.12 : w.spd,
                        vy: w.vy,
                        radius: 32,
                        hitHeight: 96,
                        damage: awak ? Math.round(w.dmg * 1.08) : w.dmg,
                        hitLevel: w.level,
                        causesKnockdown: awak && w.title === 'CRITICAL',
                        data: { awak, title: w.title, body: w.body }
                    });
                });
            } else if (moveKey === 'fwdHeavy') {
                bsodAudio.playGlitchBuzz(0.16);
                battleCtx.spawnCallout('⚡ フレームスキップ・グリッチ突進!!', fighter.x, fighter.y - 235, '#7dd3fc');
                battleCtx.spawnImpactRing(fighter.x + dir * 24, fighter.y - 100, '#38bdf8', '#ffffff', 120, 5, 13);
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：砂時計フリーズ・ロード地獄（ロックオン＆1.0秒フリーズ※CT付き）
                bsodAudio.playErrorChord(false);
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 215);
                const deltaX = Math.max(-45, Math.min(365, (rawTargetX - fighter.x) * dir));
                const dropX = Math.max(battleCtx.STAGE_LEFT + 34, Math.min(battleCtx.STAGE_RIGHT - 34, fighter.x + dir * Math.max(85, deltaX)));
                battleCtx.spawnCallout('⏳ 砂時計フリーズ・ロード地獄!!', dropX, battleCtx.GROUND_Y - 220, '#7dd3fc');

                battleCtx.spawnEffect({
                    kind: 'hourglassFreezeTrap',
                    x: dropX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true,
                    data: { awak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 10 && fx.data && !fx.data.hitDone) {
                            bsodAudio.playGlitchBuzz(0.20);
                            ctx2.shakeScreen(12, 9);
                            ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 12, awak ? '#ef4444' : '#38bdf8', '#ffffff', 140, 6, 14);
                            if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                if (Math.abs(opponent.x - fx.x) <= 92 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 105) {
                                    fx.data.hitDone = true;
                                    fighter.hasHit = true;
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 75, '#7dd3fc', 20);
                                    ctx2.resolveHit(opponent, {
                                        name: '砂時計フリーズ・ロード地獄',
                                        variant: 'lowHeavy',
                                        baseType: 'heavy',
                                        damage: awak ? 132 : 116,
                                        hitstun: 26,
                                        pushback: 8,
                                        meterGain: 15,
                                        hitLevel: 'low',
                                        causesKnockdown: false
                                    });
                                    if (!fighter.wasBlocked && (cs.hourglassCd || 0) <= 0 && opponent.hp > 0 && opponent.id !== 'matron') {
                                        cs.hourglassCd = 240; // 4秒連続フリーズ防止
                                        ctx2.restrainOpponent(opponent, 62, '⏳ 応答なし!! (1.0秒フリーズ!)');
                                    }
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                bsodAudio.playCursorClick(true);
                battleCtx.spawnCallout('🖱️💥 ドラッグ＆ドロップ強制移動!!', fighter.x, fighter.y - 240, '#ffffff');
            } else if (moveKey === 'super') {
                bsodAudio.playBsodCrash();
                battleCtx.flashScreen('#2563eb', 14);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnCallout('💻🗑 完全フォーマット『ごみ箱へ移動』!!', fighter.x, fighter.y - 255, '#7dd3fc');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 210));

                battleCtx.spawnEffect({
                    kind: 'bsodRecycleSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 54,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [12, 18, 24, 30, 36];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = (fx.frame === 36);
                            if (Math.abs(opponent.x - fx.x) <= 220) {
                                fighter.hasHit = true;
                                if (fx.frame < 34 && opponent.id !== 'matron') {
                                    opponent.x += (fx.x - opponent.x) * 0.42;
                                }
                                if (isFinal) {
                                    bsodAudio.playBsodCrash();
                                    ctx2.flashScreen('#ffffff', 12);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 90, '#7dd3fc', '#ffffff', 235, 9, 22);
                                } else {
                                    bsodAudio.playErrorChord(false);
                                }
                                ctx2.shakeScreen(isFinal ? 25 : 8, isFinal ? 18 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, isFinal ? '#ffffff' : '#38bdf8', isFinal ? 28 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '完全削除・フォーマット爆発' : 'ごみ箱へ移動',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 174 : 158) : (awak ? 55 : 51),
                                    hitstun: isFinal ? 46 : 16,
                                    pushback: isFinal ? 38 : 4,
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
                // 巨大カーソルで上空へドラッグ＆ドロップ演出！
                bsodAudio.playCursorClick(true);
                opponent.vy = -13.5;
                battleCtx.spawnEffect({
                    kind: 'dragDropCursorFx',
                    x: opponent.x,
                    y: battleCtx.GROUND_Y,
                    life: 24,
                    worldSpace: true,
                    data: { awak: isFatalAwakened(fighter) }
                });
                battleCtx.spawnCallout('🖱️ 上空ドラッグ＆ドロップ!!', opponent.x, opponent.y - 205, '#7dd3fc');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { fatalAwakened: false, bsodArmorCd: 0, hourglassCd: 0 });
            if ((cs.bsodArmorCd || 0) > 0) cs.bsodArmorCd--;
            if ((cs.hourglassCd || 0) > 0) cs.hourglassCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『FATAL EXCEPTION』覚醒発動！
            if (!cs.fatalAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.fatalAwakened = true;
                bsodAudio.playBsodCrash();
                bsodAudio.playGlitchBuzz(0.32);
                battleCtx.flashScreen('#2563eb', 14);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 115, '#38bdf8', '#ef4444', 220, 8, 20);
                battleCtx.spawnCallout('💻⚠ FATAL EXCEPTION!! (攻撃+16%・高速グリッチ＆4連窓!)', fighter.x, fighter.y - 250, '#fca5a5');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.fatalAwakened && fighter.state !== 'attack') {
                cs.fatalAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.25;
            fighter.atkMult = Number((baseAtk * (cs.fatalAwakened ? 1.16 : 1.0)).toFixed(3));
            if (cs.fatalAwakened && playing && fighter.hp > 0) {
                if (fighter.meter < 100) fighter.meter = Math.min(100, fighter.meter + 0.11);
                // 覚醒時は歩行にフレームスキップ加速ブースト！
                if (fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                    fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.20));
                }
            }
        }
    });
})();
