'use strict';
/**
 * シナリオ第7弾『AIKI外伝』最終話（第5話）最終ボス＆クリア報酬キャラ：
 * 闇店舗の個人情報怪人「ブローカー・リーク」(brokerleak)
 * - 解放条件：シナリオ第7弾『AIKI外伝』全5話クリアでプレイアブル解放（解放暗号2929でも即時解放可）
 * - 見た目：ネオンピンク×紫の怪しい雑居ビル・キャッチ風ロングコートを羽織った異形のボス！
 *   顔面はICチップ付きカードリーダー＆発光スキャンラインのモニター怪人。
 *   両肩に「本人確認必須」「特別案内」のネオン看板と通知ポップアップが浮遊！（※実在番号・個人情報は一切描かずダミー記号のみ使用）
 * - 固有スキル①『3段階データスキャン＆拡散モード＋情報保護アーマー』：
 *   ・クールダウン付きの軽打撃アーマー（80ダメ未満・非ダウン耐性）を持つ！
 *   ・攻撃ヒットで相手のデータスキャン段階が進行：
 *     Stage 1（プロフィール）➔ Stage 2（連絡先）➔ Stage 3（IDカード・拡散モード突入！）
 *   ・拡散モード中（約8秒間）は攻撃力+14%になり、上空から不審なスパム通知アイコンが自動で降り注ぐ！
 * - 固有スキル②『ダークウェブ完全公開（LEAK OVERDRIVE／HP40%以下ピンチ覚醒）』：
 *   コートが弾けて体中から真っ赤な光ファイバー触手＆警告ポップアップが展開！
 *   攻撃力+16%・ゲージ自動回復・強攻撃のスパム弾幕が3WAY➔4WAYへ超強化！
 * - 必殺技群：
 *   ・弱／連携：闇キャッチ連撃 ➔ カードリーダー叩き ➔ 強制契約フィニッシュ
 *   ・強：迷惑着信＆スパム広告・3WAY弾幕（覚醒時は4WAY！）
 *   ・↓＋強：光ファイバー配線・足元ハッキング（ロックオン＆0.9秒ハッキング拘束※CT付）
 *   ・→＋強：ぼったくり伝票・衝撃波タックル（中段高速踏み込み＋特大請求書！）
 *   ・崩：本人確認スキャン・カード強制回収（ガード不能フラッシュ＋スキャン段階一気に+1！）
 *   ・超必殺：『全世界へデータ拡散!! ダークウェブ・メガリーク砲』（全画面ダークウェブ通知嵐＆極太データ拡散レーザー！）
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

    const leakAudio = {
        // ICカードリーダー読取ビープ「ピピッ！」
        playScanBeep(high) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = high ? [1480, 1975, 2489] : [1320, 1760];
            freqs.forEach((f, i) => {
                const t0 = now + i * 0.045;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'square';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.10, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.055);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.06);
            });
        },
        // 迷惑通知＆スパムポップアップ音「ポコンッ！」
        playSpamPop() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(520, now);
            o.frequency.exponentialRampToValueAtTime(1140, now + 0.07);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.10);
        },
        // ダークウェブ・データ拡散重低音レーザー
        playLeakOverdrive() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [98, 147, 294, 587].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx < 2 ? 'sawtooth' : 'square';
                o.frequency.setValueAtTime(f, now);
                o.frequency.exponentialRampToValueAtTime(f * 0.45, now + 0.55);
                g.gain.setValueAtTime(idx < 2 ? 0.16 : 0.08, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.60);
            });
            this.playScanBeep(true);
        }
    };

    function isLeakAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.leakAwakened);
    }

    function getScanStage(fighter) {
        return (fighter && fighter.customState && Number(fighter.customState.scanStage)) || 0;
    }

    // 浮遊スパム通知アイコン描画（ダミー文字のみ・安全表現）
    function drawSpamPopup(ctx, x, y, w, h, label, accentCol, facingDir) {
        ctx.save();
        ctx.translate(x, y);
        if (facingDir && facingDir < 0) ctx.scale(-1, 1);
        ctx.fillStyle = '#0f0718';
        ctx.strokeStyle = accentCol || '#ec4899';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 5); ctx.fill(); ctx.stroke();
        // 赤い通知バッジ丸
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(w * 0.5 - 3, -h * 0.5 + 3, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('99', w * 0.5 - 3, -h * 0.5 + 3.5);
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 9px "Noto Sans JP", monospace';
        ctx.fillText(label || '⚠ SPAM', 0, 1);
        ctx.restore();
    }

    // ダミーICチップ付きカードアイコン（番号一切なし・安全記号のみ）
    function drawDummyIcCard(ctx, x, y, w, h, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.fillStyle = '#fce7f3';
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 4); ctx.fill(); ctx.stroke();
        // 金色ICチップ端子パッド
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.1;
        ctx.fillRect(-w * 0.34, -h * 0.18, w * 0.24, h * 0.36);
        ctx.strokeRect(-w * 0.34, -h * 0.18, w * 0.24, h * 0.36);
        // 黒塗りバー（ダミー）
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-w * 0.02, -h * 0.22, w * 0.38, h * 0.14);
        ctx.fillRect(-w * 0.02,  h * 0.04, w * 0.30, h * 0.14);
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'brokerleak',
        name: 'ブローカー・リーク',
        title: '🕵️ 闇店舗の個人情報怪人',
        type: 'boss',
        rawTypeLabel: 'ボス・3段階データスキャン＆ダークウェブ覚醒',
        color: '#ec4899',
        subColor: '#a855f7',
        cardColorClass: 'text-fuchsia-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオ第7弾『AIKI外伝』全5話クリアで解放',
        rumorHint: '怪しげな店の奥に潜む闇の情報ブローカー。シナリオ第7弾『AIKI外伝』最終話のボスとして立ち塞がり、撃破でプレイアブル解放されるらしい…',
        desc: '3段階データスキャン拡散・光ファイバー拘束・ダークウェブ完全公開',
        summary: 'シナリオ第7弾『AIKI外伝』最終ボス！攻撃ヒットで『3段階データスキャン』が進行し、Stage 3で『拡散モード』突入（攻撃+14%＆スパム通知自動追撃）！情報保護アーマーを備え、HP40%以下で『ダークウェブ完全公開』覚醒！',

        headRx: 20,
        headRy: 22,
        portraitScale: 0.90,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1500,
            atk: 1.24,
            speed: 6.1,
            cpuSpeed: 5.7,
            mtr: 1.22,
            jumpVy: -16.8,
            hpStep: 90,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: '闇キャッチ・連撃',
                cmd: '弱（しつこい闇店舗キャッチ連打）',
                attr: 'high',
                damage: 58,
                range: 198,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 4.5, hitstun: 17, pushback: 10
            },
            light2: {
                name: 'カードリーダー叩き',
                attr: 'mid',
                damage: 66,
                range: 214,
                startup: 5, active: 6, recovery: 7
            },
            light3: {
                name: '強制契約フィニッシュ',
                attr: 'mid',
                damage: 100,
                range: 238,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '情報抜取・高圧クラッシュ',
                attr: 'mid',
                damage: 140,
                range: 248,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '迷惑着信＆スパム広告・3WAY弾幕',
                cmd: '強（スパム通知3WAY! 覚醒時4WAY）',
                attr: 'high',
                damage: 132,
                range: 325,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 16,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '光ファイバー配線・足元ハッキング',
                cmd: '↓＋強（足元ロックオン＆0.9秒ハッキング拘束!）',
                attr: 'low',
                damage: 118,
                range: 350,
                startup: 10, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 25, pushback: 10,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ぼったくり伝票・衝撃波タックル',
                cmd: '→＋強（中段・特大伝票の高速踏み込み!）',
                attr: 'mid',
                damage: 148,
                range: 270,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 16.0, hitstun: 26, pushback: 22,
                knockdown: true
            },
            special: {
                name: '本人確認スキャン・カード強制回収',
                cmd: '崩しボタン（ガード粉砕＆スキャン段階一気に+1!）',
                attr: 'break',
                damage: 164,
                range: 278,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.5, hitstun: 30, pushback: 24,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '全世界へデータ拡散!! ダークウェブ・メガリーク砲',
                cmd: '超必殺（通知嵐＆極太データ拡散レーザー!!）',
                attr: 'super',
                damage: 368,
                range: 520,
                startup: 8, active: 30, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 36,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                scanStage: 0,
                spreadTimer: 0,
                leakAwakened: false,
                leakArmorCd: 0,
                hackCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const sc = headInfo.scale || 1;
            const fs = faceState || 'normal';
            const t = (fighter && fighter.animTime) || headInfo.animTime || 0;
            const awak = isLeakAwakened(fighter);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHit = (fs === 'hit' || fs === 'heavyHit' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);
            ctx.scale(sc, sc);

            // ポートレート背景：怪しいピンク×紫のネオン闇店舗
            if (headInfo.isPortrait || sc <= 0.96) {
                const bg = ctx.createRadialGradient(0, -2, 4, 0, 0, 32);
                bg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.78)' : 'rgba(236, 72, 153, 0.72)');
                bg.addColorStop(0.65, 'rgba(88, 28, 135, 0.75)');
                bg.addColorStop(1, '#09030f');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(0, -2, 30, 0, Math.PI * 2); ctx.fill();
            }

            // 中折れキャッチハット（ネオンピンク帯付き）
            ctx.fillStyle = '#180822';
            ctx.strokeStyle = awak ? '#ef4444' : '#ec4899';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(0, -17, 25, 4.5, -0.04, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillRect(-15, -34, 30, 17);
            ctx.strokeRect(-15, -34, 30, 17);
            ctx.fillStyle = awak ? '#ef4444' : '#ec4899';
            ctx.fillRect(-15, -22, 30, 4);

            // カードリーダー・モニター顔面筐体
            const mg = ctx.createLinearGradient(-19, -18, 19, 20);
            mg.addColorStop(0, '#1e1030');
            mg.addColorStop(0.55, '#09030f');
            mg.addColorStop(1, '#2e0820');
            ctx.fillStyle = mg;
            ctx.strokeStyle = isHit ? '#fde047' : (awak ? '#ef4444' : '#ec4899');
            ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.roundRect(-18, -16, 36, 35, 6); ctx.fill(); ctx.stroke();

            // 動く赤いスキャンライン
            const scanY = -12 + ((t * 1.6) % 26);
            ctx.fillStyle = awak ? 'rgba(239, 68, 68, 0.85)' : 'rgba(236, 72, 153, 0.75)';
            ctx.fillRect(-15, scanY, 30, 2.4);

            // モニター内の目＆ICチップ口スロット
            if (isHit) {
                ctx.fillStyle = '#fde047';
                ctx.font = '900 11px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('ERR!', 0, 0);
            } else {
                // 左右に光る不気味なスキャンアイ
                ctx.fillStyle = awak ? '#ef4444' : '#facc15';
                ctx.fillRect(-12, -8, 9, isAtk ? 5 : 3.5);
                ctx.fillRect(3, -8, 9, isAtk ? 5 : 3.5);
                // カード差込口スリット（口）
                ctx.fillStyle = '#020617';
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 1.2;
                ctx.fillRect(-12, 6, 24, 5.5);
                ctx.strokeRect(-12, 6, 24, 5.5);
                ctx.fillStyle = awak ? '#ef4444' : '#4ade80';
                ctx.font = '900 6.8px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(awak ? 'LEAK_MAX' : 'SCAN_ID', 0, 2.5);
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isLeakAwakened(fighter);
            const scanSt = getScanStage(fighter);
            const spreadActive = !!(fighter && fighter.customState && (fighter.customState.spreadTimer || 0) > 0);
            const breath = Math.sin(t * 0.1) * 2.5;

            ctx.save();
            ctx.scale(1.24, 1.24);
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -68 : -94 + breath * 0.4;
            let torsoLean = 0.05;
            let lFootX = -20, lFootY = -5;
            let rFootX = 22,  rFootY = -5;
            let lHandX = -24, lHandY = -126 + breath;
            let rHandX = 36,  rHandY = -132 + breath;

            if (pose === 'walk') {
                const cyc = t * 0.24;
                lFootX = -15 + Math.sin(cyc) * 20;
                rFootX = 17 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
            } else if (pose === 'crouch') {
                torsoLean = 0.16;
            } else if (pose === 'hit' || pose === 'dizzy') {
                torsoLean = -0.20; hipX = -6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 16) ? 1 : 0.35;
                torsoLean = 0.22 * ext;
                rHandX = 38 + ext * 50; rHandY = -130;
                if (atkVar === 'special' || state.attackType === 'super') {
                    lHandX = -32; lHandY = -146;
                    rHandX = 48;  rHandY = -142;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 60;
            const shY = hipY - cosT * 60;

            // ① 覚醒時：背後から展開する真っ赤な光ファイバー触手＆ネオン警告リング！
            if (awak && pose !== 'ko') {
                const ag = ctx.createRadialGradient(0, -90, 12, 0, -90, 108);
                ag.addColorStop(0, 'rgba(239, 68, 68, 0.48)');
                ag.addColorStop(0.55, 'rgba(236, 72, 153, 0.28)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(0, -90, 108, 0, Math.PI * 2); ctx.fill();

                for (let fIdx = 0; fIdx < 6; fIdx++) {
                    const sd = fIdx % 2 === 0 ? -1 : 1;
                    const wave = Math.sin(t * 0.16 + fIdx * 1.1) * 18;
                    const tx = sd * (68 + (fIdx % 3) * 14);
                    const ty = -145 + (fIdx % 3) * 38 + wave;
                    ctx.strokeStyle = fIdx % 2 === 0 ? '#ef4444' : '#ec4899';
                    ctx.lineWidth = 3.2;
                    ctx.beginPath();
                    ctx.moveTo(shX, shY + 12);
                    ctx.quadraticCurveTo(tx * 0.5, ty - 24, tx, ty);
                    ctx.stroke();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath(); ctx.arc(tx, ty, 3.6, 0, Math.PI * 2); ctx.fill();
                }
            }

            // ② 両肩に浮遊する闇店舗ネオン看板（「本人確認必須」「特別案内」※反転補正付き！）
            if (pose !== 'ko') {
                const hover1 = Math.sin(t * 0.11) * 5;
                const hover2 = Math.cos(t * 0.11) * 5;
                drawSpamPopup(ctx, -64, shY - 24 + hover1, 66, 22, '本人確認必須', '#ec4899', facingDir);
                drawSpamPopup(ctx,  64, shY - 34 + hover2, 62, 22, awak ? '全データ公開' : '特別案内', awak ? '#ef4444' : '#a855f7', facingDir);
            }

            // ③ 後ろ腕（逆関節防止 'backArm'）
            const lElb = H.solveIK(shX - 15, shY + 5, lHandX, lHandY, 32, 32, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 15, shY + 5, lElb.jx, lElb.jy, 11.5, 9.5, '#3b0764', '#09090b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.5, 7.5, '#581c87', '#ec4899');

            // ④ 脚（足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 10, hipY, lKnee.jx, lKnee.jy, 12.5, 9.8, '#0f071a', '#020617');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.8, 7.8, '#1e1030', '#020617');
            H.drawRoundedLimb(ctx, hipX + 10, hipY, rKnee.jx, rKnee.jy, 12.5, 9.8, '#1e1030', '#020617');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.8, 7.8, '#2e1065', '#020617');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09030f';
                ctx.strokeStyle = '#ec4899';
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // ⑤ 胴体（ネオンピンク×紫の闇キャッチ・トレンチコート＋内側の光るデータサーバー網）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            const coatG = H.cGrad(ctx, awak ? 'leak_coat_a' : 'leak_coat', 'linear', [-28, -68, 28, 36], awak
                ? [[0, '#7f1d1d'], [0.5, '#4c0519'], [1, '#09030f']]
                : [[0, '#581c87'], [0.5, '#2e1065'], [1, '#09030f']]);
            ctx.fillStyle = coatG;
            ctx.strokeStyle = awak ? '#ef4444' : '#ec4899';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-24, -66); ctx.quadraticCurveTo(0, -73, 24, -66);
            ctx.lineTo(32, 34); ctx.lineTo(-32, 34);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // コートの開いた内側に並ぶダミーICカード＆警告LEDパネル
            ctx.fillStyle = '#020617';
            ctx.fillRect(-12, -56, 24, 62);
            drawDummyIcCard(ctx, 0, -40, 18, 12, 0);
            ctx.fillStyle = spreadActive || awak ? '#ef4444' : '#4ade80';
            for (let row = 0; row < 3; row++) {
                const lit = (row < scanSt) || spreadActive || awak;
                ctx.fillStyle = lit ? (awak ? '#ef4444' : '#facc15') : '#334155';
                ctx.fillRect(-9 + row * 7, -20, 5, 10);
            }

            // 頭部単一描画
            state.drawFace(ctx, { x: 2, y: -76, scale: 1.0 });
            ctx.restore();

            // ⑥ 前腕＋ダミーICカード／ぼったくり伝票
            const rElb = H.solveIK(shX + 15, shY + 5, rHandX, rHandY, 32, 32, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 15, shY + 5, rElb.jx, rElb.jy, 11.8, 9.5, '#4c1d95', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.5, 7.5, '#701a75', '#ec4899');
            if (pose !== 'ko') {
                if (pose === 'attack' && atkVar === 'fwdHeavy') {
                    // 特大ぼったくり伝票！
                    ctx.save();
                    ctx.translate(rHandX + 20, rHandY - 4);
                    if (facingDir < 0) ctx.scale(-1, 1);
                    ctx.fillStyle = '#fffbeb';
                    ctx.strokeStyle = '#dc2626';
                    ctx.lineWidth = 2.2;
                    ctx.fillRect(-20, -28, 40, 56);
                    ctx.strokeRect(-20, -28, 40, 56);
                    ctx.fillStyle = '#dc2626';
                    ctx.font = '900 9px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('特別請求', 0, -10);
                    ctx.fillText('¥999,999', 0, 8);
                    ctx.restore();
                } else {
                    drawDummyIcCard(ctx, rHandX + 10, rHandY - 2, 24, 16, pose === 'attack' ? 0.35 : -0.2);
                }
            }

            // 頭上スキャン段階＆覚醒バッジ（反転補正付き）
            if (pose !== 'ko' && (awak || scanSt > 0 || spreadActive)) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 134);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 136;
                ctx.fillStyle = awak ? 'rgba(69, 10, 10, 0.94)' : 'rgba(24, 6, 36, 0.92)';
                ctx.strokeStyle = awak ? '#ef4444' : (spreadActive ? '#facc15' : '#ec4899');
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = awak ? '#fca5a5' : '#fef08a';
                ctx.font = '900 8.2px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                const label = awak
                    ? '🚨 DARKWEB OVERDRIVE!!'
                    : (spreadActive ? '📡 拡散モード稼働中 (+14%)' : `🔍 SCAN STAGE ${scanSt} / 3`);
                ctx.fillText(label, 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'spamProj') {
                const label = (effect.data && effect.data.label) || '⚠ SPAM';
                const col = (effect.data && effect.data.col) || '#ec4899';
                drawSpamPopup(ctx, 0, 0, 68, 30, label, col, 1);
            } else if (effect.kind === 'fiberHackTrap') {
                // ↓＋強『光ファイバー配線・足元ハッキング』(worldSpace)
                const gY = effect.y;
                const lockPhase = f < 10;
                if (lockPhase) {
                    const p = f / 10;
                    ctx.strokeStyle = awak ? '#ef4444' : '#ec4899';
                    ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.ellipse(effect.x, gY - 4, 66 * (1.2 - p * 0.2), 14, 0, 0, Math.PI * 2); ctx.stroke();
                } else {
                    const fade = Math.max(0, 1 - (f - 10) / 18);
                    ctx.save();
                    ctx.globalAlpha = fade;
                    for (let i = -2; i <= 2; i++) {
                        ctx.strokeStyle = i % 2 === 0 ? '#ef4444' : '#ec4899';
                        ctx.lineWidth = 3.5;
                        ctx.beginPath();
                        ctx.moveTo(effect.x + i * 24, gY);
                        ctx.quadraticCurveTo(effect.x + i * 10, gY - 95, effect.x + i * 18, gY - 170);
                        ctx.stroke();
                    }
                    ctx.fillStyle = '#fef08a';
                    ctx.font = '900 13px monospace';
                    ctx.textAlign = 'center';
                    ctx.fillText('ACCESS HACKED!!', effect.x, gY - 155);
                    ctx.restore();
                }
            } else if (effect.kind === 'scanFlashBreak') {
                // 崩し『本人確認スキャン・カード強制回収』(worldSpace)
                const fade = Math.max(0, 1 - f / 24);
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.fillStyle = 'rgba(236, 72, 153, 0.28)';
                ctx.fillRect(effect.x - 58, effect.y - 185, 116, 180);
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 3;
                ctx.strokeRect(effect.x - 58, effect.y - 185, 116, 180);
                drawDummyIcCard(ctx, effect.x, effect.y - 98, 72, 46, Math.sin(f * 0.3) * 0.15);
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 13px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('ID SCANNED!!', effect.x, effect.y - 154);
                ctx.restore();
            } else if (effect.kind === 'darkwebMegaLeakSuper') {
                // 超必殺『全世界へデータ拡散!! ダークウェブ・メガリーク砲』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const dir = effect.facing || 1;
                const sx = effect.x;
                const sy = effect.y - 115;
                const fade = f > 42 ? Math.max(0, 1 - (f - 42) / 12) : 1;

                ctx.save();
                ctx.globalAlpha = fade;

                // ダークウェブ暗黒ネットワーク背景
                ctx.fillStyle = 'rgba(18, 4, 28, 0.80)';
                ctx.fillRect(0, 0, W, Ht);

                // 無数に飛び交うダミー拡散ポップアップ
                const tags = ['⚠ LEAKED', '📞 迷惑着信', '💳 特別請求', '📡 拡散完了', '⚠ SPAM'];
                for (let k = 0; k < 10; k++) {
                    const px = ((k * 173 + f * 18) % (W - 80)) + 40;
                    const py = 54 + ((k * 89 + f * 5) % (Ht - 140));
                    drawSpamPopup(ctx, px, py, 76, 26, tags[k % tags.length], k % 2 === 0 ? '#ef4444' : '#ec4899', 1);
                }

                // 極太メガリークデータ砲（f >= 10 で発射！）
                if (f >= 10 && f <= 46) {
                    const bxEnd = dir > 0 ? W + 30 : -30;
                    const beamH = 104 + Math.sin(f * 0.7) * 16;
                    const bg = ctx.createLinearGradient(0, sy - beamH * 0.6, 0, sy + beamH * 0.6);
                    bg.addColorStop(0, 'rgba(239, 68, 68, 0)');
                    bg.addColorStop(0.22, 'rgba(236, 72, 153, 0.90)');
                    bg.addColorStop(0.5, '#ffffff');
                    bg.addColorStop(0.78, 'rgba(168, 85, 247, 0.90)');
                    bg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                    ctx.fillStyle = bg;
                    ctx.fillRect(Math.min(sx, bxEnd), sy - beamH * 0.6, Math.abs(bxEnd - sx), beamH * 1.2);
                }

                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#881337';
                ctx.lineWidth = 4;
                ctx.font = '900 26px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                const cap = '📡🚨 全世界へデータ拡散!! ダークウェブ・メガリーク砲!!';
                ctx.strokeText(cap, W * 0.5, 92);
                ctx.fillText(cap, W * 0.5, 92);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isLeakAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { scanStage: 0, spreadTimer: 0, leakAwakened: false, leakArmorCd: 0, hackCd: 0 });

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                leakAudio.playScanBeep(moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLow');
                if (moveKey === 'chainFwd') leakAudio.playSpamPop();
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                if (moveKey === 'comboFinish') leakAudio.playLeakOverdrive(); else leakAudio.playSpamPop();
            } else if (moveKey === 'heavy') {
                leakAudio.playSpamPop();
                battleCtx.spawnCallout(awak ? '📱🔥 4WAY迷惑スパム大嵐!!' : '📱 迷惑着信＆スパム3WAY弾幕!!', fighter.x, fighter.y - 230, '#f472b6');
                const shots = [
                    { delay: 6,  yOff: -162, spd: 15.0, vy: 0.4,  dmg: 48, level: 'high', label: '📞 迷惑着信', col: '#ef4444' },
                    { delay: 11, yOff: -112, spd: 16.4, vy: 0,    dmg: 56, level: 'mid',  label: '⚠ 当選通知', col: '#ec4899' },
                    { delay: 16, yOff: -62,  spd: 15.2, vy: -0.3, dmg: 50, level: 'low',  label: '💳 特別請求', col: '#a855f7' }
                ];
                if (awak) {
                    shots.push({ delay: 21, yOff: -120, spd: 18.2, vy: 0, dmg: 54, level: 'mid', label: '🚨 拡散完了', col: '#facc15' });
                }
                shots.forEach(s => {
                    battleCtx.spawnProjectile({
                        kind: 'spamProj',
                        name: '迷惑着信＆スパム広告',
                        delayFrames: s.delay,
                        y: fighter.y + s.yOff,
                        speed: awak ? s.spd * 1.10 : s.spd,
                        vy: s.vy,
                        radius: 30,
                        hitHeight: 95,
                        damage: awak ? Math.round(s.dmg * 1.08) : s.dmg,
                        hitLevel: s.level,
                        causesKnockdown: awak && s.label === '🚨 拡散完了',
                        data: { label: s.label, col: s.col }
                    });
                });
            } else if (moveKey === 'lowHeavy') {
                leakAudio.playScanBeep(false);
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 210);
                const deltaX = Math.max(-45, Math.min(360, (rawTargetX - fighter.x) * dir));
                const hackX = Math.max(battleCtx.STAGE_LEFT + 34, Math.min(battleCtx.STAGE_RIGHT - 34, fighter.x + dir * Math.max(85, deltaX)));
                battleCtx.spawnCallout('🔌 光ファイバー配線・足元ハッキング!!', hackX, battleCtx.GROUND_Y - 210, '#f472b6');

                battleCtx.spawnEffect({
                    kind: 'fiberHackTrap',
                    x: hackX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true,
                    data: { awak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 10 && fx.data && !fx.data.hitDone) {
                            leakAudio.playScanBeep(true);
                            ctx2.shakeScreen(12, 9);
                            ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 12, awak ? '#ef4444' : '#ec4899', '#fef08a', 140, 6, 14);
                            if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                if (Math.abs(opponent.x - fx.x) <= 92 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 105) {
                                    fx.data.hitDone = true;
                                    fighter.hasHit = true;
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 75, '#ec4899', 20);
                                    ctx2.resolveHit(opponent, {
                                        name: '光ファイバー配線・足元ハッキング',
                                        variant: 'lowHeavy',
                                        baseType: 'heavy',
                                        damage: awak ? 130 : 118,
                                        hitstun: 25,
                                        pushback: 8,
                                        meterGain: 15,
                                        hitLevel: 'low',
                                        causesKnockdown: false
                                    });
                                    if (!fighter.wasBlocked && (cs.hackCd || 0) <= 0 && opponent.hp > 0 && opponent.id !== 'matron') {
                                        cs.hackCd = 230;
                                        ctx2.restrainOpponent(opponent, 54, '🔌 ハッキング拘束!! (0.9秒通信停止)');
                                    }
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'fwdHeavy') {
                leakAudio.playSpamPop();
                battleCtx.spawnCallout('🧾💥 ぼったくり伝票・衝撃波タックル!!', fighter.x, fighter.y - 225, '#fef08a');
            } else if (moveKey === 'special') {
                leakAudio.playScanBeep(true);
                const scanX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * Math.min(255, Math.max(85, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 150);
                battleCtx.spawnCallout('💳🔍 本人確認スキャン・カード強制回収!!', scanX, battleCtx.GROUND_Y - 220, '#fde047');
                battleCtx.spawnEffect({
                    kind: 'scanFlashBreak',
                    x: scanX,
                    y: battleCtx.GROUND_Y,
                    life: 24,
                    worldSpace: true
                });
            } else if (moveKey === 'super') {
                leakAudio.playLeakOverdrive();
                battleCtx.flashScreen('#ec4899', 14);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnCallout('📡🚨 全世界へデータ拡散!! ダークウェブ・メガリーク砲!!', fighter.x, fighter.y - 250, '#fef08a');

                battleCtx.spawnEffect({
                    kind: 'darkwebMegaLeakSuper',
                    x: fighter.x + dir * 32,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 54,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [12, 18, 24, 30, 38];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -35 && Math.abs(opponent.x - fighter.x) <= 620;
                            if (inFront) {
                                const isFinal = (fx.frame === 38);
                                fighter.hasHit = true;
                                if (isFinal) {
                                    leakAudio.playLeakOverdrive();
                                    ctx2.flashScreen('#fef08a', 12);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#ec4899', '#fef08a', 230, 9, 22);
                                } else {
                                    leakAudio.playSpamPop();
                                }
                                ctx2.shakeScreen(isFinal ? 24 : 8, isFinal ? 18 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, isFinal ? '#fef08a' : '#ec4899', isFinal ? 28 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? 'ダークウェブ・メガリーク砲' : '個人情報拡散レーザー',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 172 : 156) : (awak ? 54 : 50),
                                    hitstun: isFinal ? 46 : 16,
                                    pushback: isFinal ? 36 : 5,
                                    launchVy: isFinal ? -13.0 : -2.5,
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
            const cs = fighter.customState || (fighter.customState = { scanStage: 0, spreadTimer: 0, leakAwakened: false, leakArmorCd: 0, hackCd: 0 });
            if ((cs.spreadTimer || 0) > 0) return; // すでに拡散モード稼働中

            const mk = battleCtx && battleCtx.moveKey;
            const prevSt = cs.scanStage || 0;
            const gain = (mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) ? 2 : 1;
            cs.scanStage = Math.min(3, prevSt + gain);

            if (cs.scanStage > prevSt) {
                leakAudio.playScanBeep(cs.scanStage >= 3);
                if (cs.scanStage === 1) {
                    battleCtx.spawnCallout('🔍 SCAN 1/3：プロフィール抜取完了!', opponent.x, opponent.y - 190, '#f472b6');
                } else if (cs.scanStage === 2) {
                    battleCtx.spawnCallout('🔍 SCAN 2/3：連絡先抜取完了!', opponent.x, opponent.y - 190, '#c084fc');
                } else if (cs.scanStage >= 3) {
                    cs.spreadTimer = 480; // 約8秒間の拡散モード
                    battleCtx.flashScreen('#ec4899', 8);
                    battleCtx.spawnCallout('📡🚨 SCAN 3/3：ID完全流出!! 拡散モード突入!!', fighter.x, fighter.y - 235, '#fef08a');
                }
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { scanStage: 0, spreadTimer: 0, leakAwakened: false, leakArmorCd: 0, hackCd: 0 });
            if ((cs.leakArmorCd || 0) > 0) cs.leakArmorCd--;
            if ((cs.hackCd || 0) > 0) cs.hackCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;
            const opponent = battleCtx.opponent;

            // 拡散モード中：定期的に頭上から迷惑スパム通知アイコンが自動追撃！
            if ((cs.spreadTimer || 0) > 0) {
                cs.spreadTimer--;
                if (playing && fighter.hp > 0 && opponent && opponent.hp > 0 && cs.spreadTimer % 95 === 45) {
                    leakAudio.playSpamPop();
                    const dropX = Math.max(battleCtx.STAGE_LEFT + 30, Math.min(battleCtx.STAGE_RIGHT - 30, opponent.x));
                    battleCtx.spawnProjectile({
                        kind: 'spamProj',
                        name: '自動拡散スパム通知',
                        x: dropX,
                        y: 65,
                        vx: 0,
                        vy: 7.2,
                        radius: 26,
                        hitHeight: 75,
                        damage: 34,
                        hitLevel: 'mid',
                        data: { label: '📞 自動迷惑通知', col: '#ef4444' }
                    });
                }
                if (cs.spreadTimer <= 0) {
                    cs.scanStage = 0;
                }
            }

            // HP40%以下で『ダークウェブ完全公開（LEAK OVERDRIVE）』覚醒！
            if (!cs.leakAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.leakAwakened = true;
                cs.scanStage = 3;
                cs.spreadTimer = Math.max(cs.spreadTimer || 0, 360);
                leakAudio.playLeakOverdrive();
                battleCtx.flashScreen('#ef4444', 12);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 115, '#ef4444', '#ec4899', 220, 8, 20);
                battleCtx.spawnCallout('🕵️🚨 ダークウェブ完全公開覚醒!! (攻撃+16%・4WAYスパム!)', fighter.x, fighter.y - 250, '#fef08a');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.leakAwakened && fighter.state !== 'attack') {
                cs.leakAwakened = false;
                cs.scanStage = 0;
                cs.spreadTimer = 0;
            }

            const baseAtk = fighter.baseAtkMult || 1.24;
            const spreadBonus = (cs.spreadTimer || 0) > 0 ? 0.14 : 0;
            const awakBonus = cs.leakAwakened ? 0.16 : 0;
            fighter.atkMult = Number((baseAtk * (1 + spreadBonus + awakBonus)).toFixed(3));

            if (cs.leakAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.105);
            }
        }
    });
})();
