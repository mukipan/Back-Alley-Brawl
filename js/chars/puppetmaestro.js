'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入キャラ（プラン1『真夜中の呪いサーカス』必須枠）：
 * 呪いの腹話術師「パペット・マエストロ」(puppetmaestro)
 * - 解放条件：2周目（裏チャレンジ）裏S18以降で「ガード崩し2回以上」または「残り75秒以上のスピード勝利」で乱入＆撃破！
 * - 見た目：深紫×黒のクラシカル燕尾タキシードに高襟マント、右目に紫のモノクルを光らせる不気味な人形師。
 *   木製クロスバーから光る操り糸を伸ばし、前方に木彫りの腹話術人形『ギニョール（カタカタ動く割れ顎＆ボタン目）』を浮遊させて戦う！
 * - 固有スキル①『操り糸＆マリオネット化（左右移動反転＋与ダメ+12%）』：
 *   ・↓＋強『操り糸・足元引き寄せ』で相手を手前へグイッと引き寄せダウン！
 *   ・崩し『呪いの糸掛け・マリオネット化』ヒット時、相手の頭上に木製クロスバーが約3秒間出現し、
 *     相手の左右移動を反転＆鈍足化（連続付与防止CT4.5秒付）！さらにマリオネット中の相手への攻撃力+12%！
 * - 固有スキル②『主客逆転・呪いの木偶覚醒（HP40%以下ピンチ覚醒）』：
 *   人形師本体の目が真っ暗なボタン目に変わり、逆に木彫り人形ギニョールが赤眼で1.4倍巨大化して本体を操り始めるホラー覚醒！
 *   攻撃力+15%・ゲージ自動回復・強攻撃のギニョール飛来突撃が大小2体同時発射へ強化！
 * - 必殺技群：
 *   ・弱／連携：ギニョール・カタカタ噛みつき ➔ 木彫りビンタ二連 ➔ クロスバー叩きつけ〆
 *   ・強：腹話術・ギニョール飛来突撃（木彫り人形が操り糸ごと高速飛来！覚醒時は2体同時！）
 *   ・↓＋強：操り糸・足元引き寄せ（下段・ヒット時に相手を手前へ引き寄せ＆ダウン！）
 *   ・→＋強：人形劇・くるくる高速突進（中段・人形と本体が息を合わせた回転突撃！）
 *   ・崩：呪いの糸掛け・マリオネット化（ガード粉砕＆3秒間左右反転マリオネット状態！）
 *   ・超必殺：『真夜中の人形劇 ― グランド・ギニョール ―』（人形劇の赤い舞台幕＆巨大クロスバー降臨、無数の人形が一斉乱舞！）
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

    const puppetAudio = {
        // 木彫り人形のカタカタ顎音「カコンッ！カタカタッ！」
        playWoodClack(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const taps = heavy ? [0, 0.055, 0.11] : [0, 0.05];
            taps.forEach((dt, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                const f = (heavy ? 760 : 940) - idx * 90;
                o.frequency.setValueAtTime(f, now + dt);
                o.frequency.exponentialRampToValueAtTime(f * 0.42, now + dt + 0.045);
                g.gain.setValueAtTime(heavy ? 0.22 : 0.15, now + dt);
                g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.05);
                o.connect(g); g.connect(ac.destination);
                o.start(now + dt); o.stop(now + dt + 0.055);
            });
        },
        // 操り糸がピンッと張る弦音「ビィィン！」
        playStringTwang() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(310, now);
            o.frequency.exponentialRampToValueAtTime(980, now + 0.09);
            o.frequency.exponentialRampToValueAtTime(520, now + 0.18);
            g.gain.setValueAtTime(0.13, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.21);
        },
        // 不気味なアンティーク・オルゴール旋律
        playMusicBox(eerie) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const notes = eerie
                ? [659.25, 622.25, 659.25, 493.88, 587.33, 523.25, 440.0]
                : [783.99, 739.99, 659.25, 493.88];
            notes.forEach((f, i) => {
                const t0 = now + i * 0.075;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f * (eerie && i % 2 === 1 ? 0.985 : 1.0), t0);
                g.gain.setValueAtTime(0.001, t0);
                g.gain.linearRampToValueAtTime(0.11, t0 + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.26);
            });
        },
        // 開演ベル＋不協和オルゴール（覚醒＆超必殺）
        playGrandGuignol() {
            this.playMusicBox(true);
            this.playWoodClack(true);
            this.playStringTwang();
        }
    };

    function isRoleReversed(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.roleReversed);
    }

    // 木製クロスバー（マリオネット操り十字棒）描画
    function drawCrossbar(ctx, x, y, scale, rot, glowCol) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.scale(scale || 1, scale || 1);
        ctx.strokeStyle = glowCol || '#c084fc';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, 0); ctx.lineTo(22, 0);
        ctx.moveTo(0, -10); ctx.lineTo(0, 10);
        ctx.stroke();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-20, 0); ctx.lineTo(20, 0);
        ctx.moveTo(0, -9); ctx.lineTo(0, 9);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 木彫りの腹話術人形『ギニョール』描画（カタカタ動く割れ顎＆ボタン目／覚醒時は赤眼で巨大化！）
    function drawGuignolDoll(ctx, x, y, sc, t, awakened, chomp) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc || 1, sc || 1);

        const jawDrop = chomp ? (4.5 + Math.abs(Math.sin(t * 0.65)) * 5.5) : (Math.abs(Math.sin(t * 0.2)) * 2.5);

        // 小さな黒タキシード胴体＋赤い蝶ネクタイ
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = awakened ? '#ef4444' : '#a855f7';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-10, 6, 20, 24, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(-5, 7); ctx.lineTo(5, 7); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(0, 10); ctx.lineTo(-7, 7); ctx.lineTo(-7, 13); ctx.closePath();
        ctx.moveTo(0, 10); ctx.lineTo(7, 7); ctx.lineTo(7, 13); ctx.closePath();
        ctx.fill();

        // ブラブラ揺れる木彫り脚
        const legSw = Math.sin(t * 0.25) * 4;
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-5, 29); ctx.lineTo(-7 + legSw, 42);
        ctx.moveTo(5, 29);  ctx.lineTo(7 - legSw, 42);
        ctx.stroke();

        // 木彫り頭部（アンティークな艶木肌）
        const woodG = ctx.createRadialGradient(-2, -10, 2, 0, -6, 18);
        woodG.addColorStop(0, '#fef3c7');
        woodG.addColorStop(0.65, '#d6b07c');
        woodG.addColorStop(1, '#8c5a32');
        ctx.fillStyle = woodG;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, -8, 13.5, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // ぴっちり七三分けの木彫り黒髪
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.moveTo(-13.5, -10);
        ctx.quadraticCurveTo(-13, -24, 0, -23.5);
        ctx.quadraticCurveTo(13, -24, 13.5, -10);
        ctx.lineTo(6, -15); ctx.lineTo(-5, -12);
        ctx.closePath(); ctx.fill();

        // 割れ顎（カタカタ上下する腹話術人形パーツ！）
        ctx.fillStyle = '#450a0a';
        ctx.fillRect(-6, -2, 13, 4 + jawDrop);
        ctx.fillStyle = '#e6c597';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(-7, 1 + jawDrop, 15, 7, 2);
        ctx.fill(); ctx.stroke();
        // 木彫り歯
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-5, -1.5, 11, 2.2);

        // 赤い丸ほっぺ
        ctx.fillStyle = 'rgba(239, 68, 68, 0.78)';
        ctx.beginPath(); ctx.arc(-7.5, -3.5, 2.8, 0, Math.PI * 2); ctx.arc(8.5, -3.5, 2.8, 0, Math.PI * 2); ctx.fill();

        // ボタン目（通常＝漆黒ボタン目 ／ 覚醒＝赤く光る狂気眼！）
        [-4.5, 5.5].forEach(ex => {
            if (awakened) {
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(ex, -10, 4.0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(ex + 0.5, -10, 1.5, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#f8fafc';
                ctx.lineWidth = 0.9;
                ctx.beginPath(); ctx.arc(ex, -10, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(ex - 1.5, -11.5); ctx.lineTo(ex + 1.5, -8.5);
                ctx.moveTo(ex + 1.5, -11.5); ctx.lineTo(ex - 1.5, -8.5);
                ctx.stroke();
            }
        });

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'puppetmaestro',
        name: 'パペット・マエストロ',
        title: '🎭 呪いの腹話術師',
        type: 'tricky',
        rawTypeLabel: '操り糸・マリオネット混乱＆主客逆転覚醒',
        color: '#9333ea',
        subColor: '#ef4444',
        cardColorClass: 'text-purple-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S18〜・崩し2回以上/残り75秒以上勝利）で解放',
        rumorHint: '裏チャレンジ18戦目以降、ガード崩しを2回以上決めるか残り75秒以上の電撃決着で勝利すると、木彫りの腹話術人形『ギニョール』を操る不気味な人形師が乱入するらしい…（2周目限定）',
        desc: '操り糸引き寄せ・左右反転マリオネット化・主客逆転ホラー覚醒',
        summary: '木彫り人形『ギニョール』を操り糸で連携させる呪いの腹話術師！↓＋強で相手を引き寄せ、崩し『マリオネット化』で3秒間相手の左右移動を反転＆自身の与ダメ+12%！HP40%以下で本体がボタン目になり人形に操られる『主客逆転覚醒』へ豹変！',

        headRx: 18,
        headRy: 21,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1110,
            atk: 1.08,
            speed: 6.2,
            cpuSpeed: 5.8,
            mtr: 1.14,
            jumpVy: -17.2,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'ギニョール・カタカタ噛みつき',
                cmd: '弱（浮遊する木彫り人形の高速噛みつき!）',
                attr: 'high',
                damage: 54,
                range: 192,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 4.8, hitstun: 16, pushback: 9
            },
            light2: {
                name: '木彫りビンタ二連',
                attr: 'high',
                damage: 60,
                range: 208,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'クロスバー叩きつけ〆',
                attr: 'mid',
                damage: 88,
                range: 224,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '人形劇・連撃フィニッシュ',
                attr: 'mid',
                damage: 132,
                range: 240,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '腹話術・ギニョール飛来突撃',
                cmd: '強（木彫り人形が高速飛来! 覚醒時は大小2体同時!）',
                attr: 'high',
                damage: 118,
                range: 280,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 1.0, hitstun: 22, pushback: 15,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '操り糸・足元引き寄せ',
                cmd: '↓＋強（下段・ヒット時に相手を手前へ引き寄せダウン!）',
                attr: 'low',
                damage: 110,
                range: 268,
                startup: 8, active: 8, recovery: 14,
                lungeSpeed: 1.8, hitstun: 24, pushback: 4,
                knockdown: true
            },
            fwdHeavy: {
                name: '人形劇・くるくる高速突進',
                cmd: '→＋強（中段・人形と本体の息の合った回転突撃!）',
                attr: 'mid',
                damage: 134,
                range: 256,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 15.6, hitstun: 25, pushback: 20,
                knockdown: true
            },
            special: {
                name: '呪いの糸掛け・マリオネット化',
                cmd: '崩しボタン（ガード粉砕＆3秒間左右反転マリオネット!）',
                attr: 'break',
                damage: 152,
                range: 268,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.0, hitstun: 28, pushback: 18,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '真夜中の人形劇 ― グランド・ギニョール ―',
                cmd: '超必殺（赤い劇場幕＆無数の呪い人形一斉乱舞!!）',
                attr: 'super',
                damage: 356,
                range: 490,
                startup: 6, active: 36, recovery: 16,
                lungeSpeed: 0, hitstun: 44, pushback: 34,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                roleReversed: false,
                confuseCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const rev = isRoleReversed(fighter);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // 主客逆転覚醒時：人形師本体の首がガクッと不気味に傾ぐ！
            if (rev && !isDead) {
                ctx.rotate(0.22 + Math.sin(t * 0.2) * 0.06);
            }

            if (headInfo.isPortrait) {
                const bg = ctx.createRadialGradient(0, -2, 4, 0, 0, 32);
                bg.addColorStop(0, rev ? 'rgba(220, 38, 38, 0.78)' : 'rgba(147, 51, 234, 0.68)');
                bg.addColorStop(1, '#09030f');
                ctx.fillStyle = bg;
                ctx.fillRect(-30, -30, 60, 60);
            }

            // 首＆深紅の蝶ネクタイ
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(-6, ry - 4, 12, 13);
            ctx.fillStyle = '#be123c';
            ctx.beginPath();
            ctx.moveTo(0, ry + 5); ctx.lineTo(-9, ry + 1); ctx.lineTo(-9, ry + 9); ctx.closePath();
            ctx.moveTo(0, ry + 5); ctx.lineTo(9, ry + 1); ctx.lineTo(9, ry + 9); ctx.closePath();
            ctx.fill();

            // 蒼白い人形師の顔輪郭
            const faceG = H.cGrad(ctx, 'puppet_face', 'linear', [-16, -20, 16, 20], [
                [0, '#f8fafc'],
                [0.65, '#cbd5e1'],
                [1, '#64748b']
            ]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#1e1b4b';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // オールバックの銀混じり漆黒ヘア
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(-rx, -6);
            ctx.quadraticCurveTo(-rx - 2, -ry - 6, 1, -ry - 5);
            ctx.quadraticCurveTo(rx + 2, -ry - 5, rx + 1, -6);
            ctx.lineTo(12, -12); ctx.lineTo(3, -8); ctx.lineTo(-7, -13);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(-9, -18); ctx.quadraticCurveTo(0, -22, 10, -16); ctx.stroke();

            // 目（通常＝鋭い眼＆右目に紫モノクル ／ 主客逆転覚醒＝両目が真っ黒なボタン目に変貌!!）
            const eyeY = -3;
            if (isDead) {
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
                [-5.5, 8.5].forEach(ex => {
                    ctx.beginPath(); ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2); ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2); ctx.stroke();
                });
            } else if (rev) {
                // 主客逆転ホラー：人形師の目が真っ黒な縫い付けボタン目に!!
                [-5.5, 8.5].forEach(ex => {
                    ctx.fillStyle = '#09090b';
                    ctx.strokeStyle = '#ef4444';
                    ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.arc(ex, eyeY, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.moveTo(ex - 2.2, eyeY - 2.2); ctx.lineTo(ex + 2.2, eyeY + 2.2);
                    ctx.moveTo(ex + 2.2, eyeY - 2.2); ctx.lineTo(ex - 2.2, eyeY + 2.2);
                    ctx.stroke();
                });
                // 顎に木彫り人形の割れ線が入る！
                ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(-5, 9); ctx.lineTo(-5, 19);
                ctx.moveTo(9, 9);  ctx.lineTo(9, 19);
                ctx.stroke();
            } else {
                // 左目
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.ellipse(-5.5, eyeY, 3.8, isHurt ? 1.8 : 2.5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#581c87';
                ctx.beginPath(); ctx.arc(-5, eyeY, 1.8, 0, Math.PI * 2); ctx.fill();
                // 右目：妖しく光る紫のモノクル
                ctx.fillStyle = isAtk ? '#e879f9' : 'rgba(192, 132, 252, 0.75)';
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 1.7;
                ctx.beginPath(); ctx.arc(8.5, eyeY, 5.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(7, eyeY - 1.8, 1.4, 0, Math.PI * 2); ctx.fill();
            }

            // 細い紳士口髭＆不敵な笑み
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(2, 6.5); ctx.lineTo(-8, 8.8); ctx.lineTo(2, 8.2); ctx.lineTo(12, 8.8);
            ctx.closePath(); ctx.fill();

            ctx.strokeStyle = rev ? '#ef4444' : '#312e81';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            if (isAtk || isHurt || rev) {
                ctx.moveTo(-4, 12.5); ctx.quadraticCurveTo(2, 16.5, 9, 11.5);
            } else {
                ctx.moveTo(-3, 12.5); ctx.quadraticCurveTo(2, 14.5, 8, 11.8);
            }
            ctx.stroke();

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const rev = isRoleReversed(fighter);
            const breath = Math.sin(t * 0.11) * 2.0;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -66 : -92 + breath * 0.4;
            let torsoLean = rev ? 0.16 : 0.05;
            let lFootX = -18, lFootY = -5;
            let rFootX = 20,  rFootY = -5;
            let lHandX = -20, lHandY = -124 + breath;
            let rHandX = 34,  rHandY = -142 + breath;

            if (pose === 'walk') {
                const cyc = t * 0.27;
                lFootX = -14 + Math.sin(cyc) * 20;
                rFootX = 16 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
            } else if (pose === 'crouch') {
                torsoLean = 0.18;
                rHandX = 28; rHandY = -102;
            } else if (pose === 'hit' || pose === 'dizzy') {
                torsoLean = -0.22; hipX = -6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                torsoLean = 0.24 * ext;
                rHandX = 34 + ext * 44; rHandY = -138;
                if (atkVar === 'lowHeavy') {
                    hipY = -66;
                    rHandX = 34 + ext * 48; rHandY = -78;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58;
            const shY = hipY - cosT * 58;

            // ① 覚醒時（主客逆転）：本体の頭上に赤い巨大クロスバーが出現し、人形師を糸で吊る！
            if (rev && pose !== 'ko') {
                const ag = ctx.createRadialGradient(0, -92, 12, 0, -92, 96);
                ag.addColorStop(0, 'rgba(220, 38, 38, 0.38)');
                ag.addColorStop(0.6, 'rgba(147, 51, 234, 0.22)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(0, -92, 96, 0, Math.PI * 2); ctx.fill();

                drawCrossbar(ctx, 2, -206, 1.35, Math.sin(t * 0.14) * 0.15, '#ef4444');
                ctx.strokeStyle = 'rgba(248, 113, 113, 0.78)';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(2, -206); ctx.lineTo(2, hipY - 92);
                ctx.moveTo(-22, -206); ctx.lineTo(lHandX, lHandY);
                ctx.moveTo(26, -206); ctx.lineTo(rHandX, rHandY);
                ctx.stroke();
            }

            // ② 高襟ロングマント（背面）
            const capeSw = Math.sin(t * 0.12) * 6;
            ctx.fillStyle = '#2e1065';
            ctx.strokeStyle = rev ? '#ef4444' : '#a855f7';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(shX - 18, shY - 8);
            ctx.quadraticCurveTo(-40 + capeSw, hipY, -44 + capeSw, -12);
            ctx.lineTo(10, -18);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // ③ 後ろ腕（逆関節防止 'backArm'）
            const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 30, 30, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 10.5, 8.5, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 8.5, 6.8, '#27272a', '#09090b');
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.arc(lHandX, lHandY, 5.4, 0, Math.PI * 2); ctx.fill();

            // ④ 脚（足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 9, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 9, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 9, hipY, lKnee.jx, lKnee.jy, 11.8, 9.2, '#0f071a', '#020617');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.2, 7.2, '#18181b', '#020617');
            H.drawRoundedLimb(ctx, hipX + 9, hipY, rKnee.jx, rKnee.jy, 11.8, 9.2, '#18181b', '#020617');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.2, 7.2, '#27272a', '#020617');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // ⑤ 胴体（クラシカル黒タキシード＋深紅ベスト）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = rev ? '#ef4444' : '#a855f7'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-20, -64); ctx.quadraticCurveTo(0, -69, 20, -64);
            ctx.lineTo(16, 4); ctx.lineTo(-16, 4);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#881337';
            ctx.beginPath(); ctx.moveTo(-9, -62); ctx.lineTo(9, -62); ctx.lineTo(2, -12); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(1, -44, 2.2, 0, Math.PI * 2); ctx.arc(1, -30, 2.2, 0, Math.PI * 2); ctx.fill();

            state.drawFace(ctx, { x: 2, y: -69, scale: 0.98 });
            ctx.restore();

            // ⑥ 前腕＋木製クロスバー＋操り糸＋浮遊する木彫り人形『ギニョール』！
            const rElb = H.solveIK(shX + 13, shY + 5, rHandX, rHandY, 30, 30, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 13, shY + 5, rElb.jx, rElb.jy, 11, 8.8, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 8.8, 7.0, '#27272a', '#09090b');
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 5.6, 0, Math.PI * 2); ctx.fill();

            if (pose !== 'ko') {
                const barX = rHandX + 14;
                const barY = rHandY - 10;
                drawCrossbar(ctx, barX, barY, 0.95, Math.sin(t * 0.16) * 0.18, rev ? '#ef4444' : '#c084fc');

                // 通常時＆攻撃時に前方で連動するギニョール（強飛来中のみ一時非表示）
                const hideDollForShot = (pose === 'attack' && atkVar === 'heavy' && af >= 6 && af <= 20);
                if (!hideDollForShot) {
                    const lungeX = (pose === 'attack' && af >= 3 && af <= 15) ? 54 : 0;
                    const dollX = barX + 12 + lungeX;
                    const dollY = (rev ? -142 : -92) + Math.sin(t * 0.18) * 6;
                    const dollSc = rev ? 1.42 : 1.0;

                    // 光る操り糸3本
                    ctx.strokeStyle = rev ? 'rgba(248, 113, 113, 0.82)' : 'rgba(216, 180, 254, 0.80)';
                    ctx.lineWidth = 1.3;
                    ctx.beginPath();
                    ctx.moveTo(barX, barY);      ctx.lineTo(dollX, dollY - 20 * dollSc);
                    ctx.moveTo(barX - 14, barY); ctx.lineTo(dollX - 10 * dollSc, dollY + 6 * dollSc);
                    ctx.moveTo(barX + 14, barY); ctx.lineTo(dollX + 10 * dollSc, dollY + 6 * dollSc);
                    ctx.stroke();

                    drawGuignolDoll(ctx, dollX, dollY, dollSc, t, rev, pose === 'attack' || rev);
                }

                // ↓＋強『操り糸・足元引き寄せ』の長い糸ライン
                if (pose === 'attack' && atkVar === 'lowHeavy' && af >= 5 && af <= 16) {
                    ctx.strokeStyle = rev ? '#ef4444' : '#e879f9';
                    ctx.lineWidth = 2.6;
                    ctx.beginPath();
                    ctx.moveTo(rHandX, rHandY);
                    ctx.quadraticCurveTo(rHandX + 105, rHandY + 28, rHandX + 210, -14);
                    ctx.stroke();
                }
            }

            // 頭上ステータスバッジ（左向き反転補正付き）
            if (pose !== 'ko' && rev) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 146);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(69, 10, 10, 0.94)';
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-72, -8, 144, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.8px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('🎭🔴 主客逆転・呪いの木偶覚醒', 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const rev = !!(effect.data && effect.data.rev);

            if (effect.kind === 'guignolProj') {
                const sc = (effect.data && effect.data.scale) || 1.15;
                // 後方へ伸びる操り糸の残像
                ctx.strokeStyle = rev ? 'rgba(239, 68, 68, 0.78)' : 'rgba(192, 132, 252, 0.78)';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-88, -14); ctx.lineTo(0, -14);
                ctx.moveTo(-76, 4);   ctx.lineTo(0, 6);
                ctx.stroke();
                drawGuignolDoll(ctx, 0, 0, sc, f * 1.4, rev, true);
            } else if (effect.kind === 'marionetteStringsFx') {
                // 相手頭上に追従するマリオネット・クロスバー＆操り糸 (worldSpace)
                const target = effect.target;
                if (!target || target.hp <= 0 || target.state === 'ko') {
                    effect.life = 0;
                    return;
                }
                const fade = effect.life < 20 ? Math.max(0, effect.life / 20) : 1;
                const tx = target.x;
                const barY = Math.max(58, target.y - 210);
                ctx.save();
                ctx.globalAlpha = fade;
                drawCrossbar(ctx, tx, barY, 1.25, Math.sin(f * 0.25) * 0.25, '#e879f9');
                ctx.strokeStyle = 'rgba(232, 121, 249, 0.82)';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(tx, barY);      ctx.lineTo(tx, target.y - 135);
                ctx.moveTo(tx - 22, barY); ctx.lineTo(tx - 20, target.y - 95);
                ctx.moveTo(tx + 22, barY); ctx.lineTo(tx + 20, target.y - 95);
                ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 10px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('🎭 左右あべこべ操作中!', tx, barY - 14);
                ctx.restore();
            } else if (effect.kind === 'grandGuignolSuper') {
                // 超必殺『真夜中の人形劇 ― グランド・ギニョール ―』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x, gY = effect.y;
                const fade = f > 42 ? Math.max(0, 1 - (f - 42) / 10) : 1;
                ctx.save();
                ctx.globalAlpha = fade;

                // 深紅の人形劇場カーテン＆上部舞台幕
                ctx.fillStyle = 'rgba(24, 6, 36, 0.72)';
                ctx.fillRect(0, 0, W, Ht);
                ctx.fillStyle = 'rgba(136, 19, 55, 0.90)';
                ctx.fillRect(0, 0, 74, Ht);
                ctx.fillRect(W - 74, 0, 74, Ht);
                ctx.fillRect(0, 0, W, 56);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(72, 0, 4, Ht);
                ctx.fillRect(W - 76, 0, 4, Ht);
                ctx.fillRect(0, 54, W, 4);

                // 巨大クロスバー＆無数の操り糸
                drawCrossbar(ctx, tx, 98, 2.2, Math.sin(f * 0.25) * 0.16, '#ef4444');
                ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
                ctx.lineWidth = 2.0;
                [-44, -22, 0, 22, 44].forEach(ox => {
                    ctx.beginPath(); ctx.moveTo(tx + ox, 98); ctx.lineTo(tx + ox * 0.7, gY - 50); ctx.stroke();
                });

                // 3体のギニョール軍団が四方から噛みつき乱舞！
                for (let k = 0; k < 3; k++) {
                    const ang = f * 0.28 + (k / 3) * Math.PI * 2;
                    const dx = tx + Math.cos(ang) * (95 - Math.min(55, f * 1.6));
                    const dy = gY - 105 + Math.sin(ang) * 44;
                    drawGuignolDoll(ctx, dx, dy, k === 0 ? 1.55 : 1.15, f * 1.5 + k * 6, true, true);
                }

                // フィニッシュ：特大ギニョール顎クラッシュ！
                if (f >= 28) {
                    const r = Math.max(8, 36 + (f - 28) * 14);
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6;
                    ctx.beginPath(); ctx.arc(tx, gY - 95, r, 0, Math.PI * 2); ctx.stroke();
                }

                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#4c0519';
                ctx.lineWidth = 4;
                ctx.font = '900 26px "Noto Sans JP", serif';
                ctx.textAlign = 'center';
                const cap = '🎭 真夜中の人形劇 ― グランド・ギニョール ―';
                ctx.strokeText(cap, W * 0.5, 40);
                ctx.fillText(cap, W * 0.5, 40);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const rev = isRoleReversed(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                puppetAudio.playWoodClack(moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainFwd');
                if (moveKey === 'chainLow' || moveKey === 'comboHeavy') puppetAudio.playStringTwang();
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                puppetAudio.playWoodClack(true);
                puppetAudio.playStringTwang();
            } else if (moveKey === 'heavy') {
                puppetAudio.playWoodClack(true);
                puppetAudio.playStringTwang();
                battleCtx.spawnCallout(rev ? '🎭🔴 大小ギニョール2連飛来!!' : '🎭 腹話術・ギニョール飛来突撃!!', fighter.x, fighter.y - 215, rev ? '#f87171' : '#d8b4fe');
                const shots = rev
                    ? [{ delay: 6, yOff: -128, spd: 15.6, dmg: 82, sc: 1.4 }, { delay: 13, yOff: -90, spd: 17.2, dmg: 76, sc: 1.05 }]
                    : [{ delay: 6, yOff: -112, spd: 14.8, dmg: 118, sc: 1.18 }];
                shots.forEach(s => {
                    battleCtx.spawnProjectile({
                        kind: 'guignolProj',
                        name: 'ギニョール飛来突撃',
                        delayFrames: s.delay,
                        y: fighter.y + s.yOff,
                        speed: s.spd,
                        radius: 34,
                        hitHeight: 108,
                        damage: s.dmg,
                        hitLevel: 'high',
                        data: { rev, scale: s.sc }
                    });
                });
            } else if (moveKey === 'lowHeavy') {
                puppetAudio.playStringTwang();
                battleCtx.spawnCallout('🧵 操り糸・足元引き寄せ!!', fighter.x, fighter.y - 195, '#e879f9');
            } else if (moveKey === 'fwdHeavy') {
                puppetAudio.playMusicBox(false);
                battleCtx.spawnCallout('🎭 人形劇・くるくる高速突進!!', fighter.x, fighter.y - 205, '#fde047');
            } else if (moveKey === 'special') {
                puppetAudio.playStringTwang();
                puppetAudio.playMusicBox(true);
                battleCtx.spawnCallout('🎭🧵 呪いの糸掛け・マリオネット化!!', fighter.x, fighter.y - 215, '#e879f9');
            } else if (moveKey === 'super') {
                puppetAudio.playGrandGuignol();
                battleCtx.flashScreen('#9333ea', 10);
                battleCtx.shakeScreen(14, 11);
                battleCtx.spawnCallout('🎭🔥 真夜中の人形劇 ― グランド・ギニョール ―!!', fighter.x, fighter.y - 235, '#fef08a');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * Math.min(430, Math.max(110, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 195);

                battleCtx.spawnEffect({
                    kind: 'grandGuignolSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 52,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [9, 16, 23, 30, 36];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -30 && Math.abs(opponent.x - fx.x) <= 225;
                            if (inFront) {
                                const isFinal = (fx.frame === 36);
                                fighter.hasHit = true;
                                if (isFinal) {
                                    puppetAudio.playWoodClack(true);
                                    ctx2.flashScreen('#f43f5e', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 95, '#9333ea', '#ef4444', 215, 8, 20);
                                } else {
                                    puppetAudio.playWoodClack(false);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, isFinal ? '#fef08a' : '#e879f9', isFinal ? 28 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? 'グランド・ギニョール終幕' : '呪い人形一斉乱舞',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (rev ? 176 : 158) : (rev ? 62 : 55),
                                    hitstun: isFinal ? 44 : 18,
                                    pushback: isFinal ? 34 : 5,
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

        onHit(fighter, opponent, damage, battleCtx) {
            if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
            const cs = fighter.customState || (fighter.customState = { roleReversed: false, confuseCd: 0 });
            const mk = battleCtx && battleCtx.moveKey;

            // ↓＋強『操り糸・足元引き寄せ』：ヒット時に相手を自分の前へグイッと引き寄せる！
            if (mk === 'lowHeavy') {
                const pullTarget = fighter.x + (fighter.facing || 1) * 84;
                opponent.x = Math.max(battleCtx.STAGE_LEFT + 12, Math.min(battleCtx.STAGE_RIGHT - 12, opponent.x + (pullTarget - opponent.x) * 0.62));
                battleCtx.spawnCallout('🧵 操り糸で引き寄せ!!', opponent.x, opponent.y - 175, '#e879f9');
            }

            // 崩し『呪いの糸掛け・マリオネット化』：約3秒間、相手の左右移動を反転＆鈍足化（CT4.5秒）
            if ((mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) && (cs.confuseCd || 0) <= 0) {
                cs.confuseCd = 270;
                opponent.customState = opponent.customState || {};
                opponent.customState.puppetConfuseTimer = 180;
                puppetAudio.playStringTwang();
                battleCtx.spawnCallout('🎭🧵 マリオネット化!! (3秒間左右反転＆与ダメUP)', opponent.x, opponent.y - 195, '#e879f9');
                battleCtx.spawnEffect({
                    kind: 'marionetteStringsFx',
                    x: opponent.x,
                    y: opponent.y,
                    target: opponent,
                    life: 180,
                    worldSpace: true
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { roleReversed: false, confuseCd: 0 });
            if ((cs.confuseCd || 0) > 0) cs.confuseCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;
            const opp = battleCtx && battleCtx.opponent;

            // 相手のマリオネット混乱状態処理（歩行移動を逆方向へ引っ張り戻す＆紫の糸粒子）
            let oppPuppeted = false;
            if (opp && opp.customState && (opp.customState.puppetConfuseTimer || 0) > 0) {
                opp.customState.puppetConfuseTimer--;
                oppPuppeted = true;
                if (playing && opp.hp > 0 && opp.state === 'walk' && Math.abs(opp.vx) > 0.1) {
                    opp.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, opp.x - opp.vx * 1.65));
                }
                if (fighter.animTime % 14 === 0) {
                    battleCtx.pushParticle({
                        x: opp.x + (Math.random() - 0.5) * 32,
                        y: opp.y - 110 - Math.random() * 45,
                        vx: (Math.random() - 0.5) * 1.2,
                        vy: -1.6,
                        color: '#e879f9',
                        size: 3.4,
                        life: 16
                    });
                }
            }

            // HP40%以下で『主客逆転・呪いの木偶覚醒』発動！
            if (!cs.roleReversed && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.roleReversed = true;
                puppetAudio.playGrandGuignol();
                battleCtx.flashScreen('#ef4444', 10);
                battleCtx.shakeScreen(15, 11);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 110, '#9333ea', '#ef4444', 195, 7, 18);
                battleCtx.spawnCallout('🎭🔴 主客逆転・呪いの木偶覚醒!! (攻撃+15%・人形2体同時飛来!)', fighter.x, fighter.y - 235, '#fef08a');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.roleReversed) {
                cs.roleReversed = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.08;
            const revBonus = cs.roleReversed ? 0.15 : 0;
            const puppetBonus = oppPuppeted ? 0.12 : 0;
            fighter.atkMult = Number((baseAtk * (1 + revBonus + puppetBonus)).toFixed(3));

            if (cs.roleReversed && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.09);
            }
        }
    });
})();
