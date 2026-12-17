'use strict';
/**
 * 新プレイアブルキャラクター：鉄壁の殻割れ亀戦士「甲羅丸」(kouramaru)
 * - 固有システム『鉄壁の甲羅ガード』：殻がある状態で「↓（しゃがみ）」を押している間、完全に殻にこもり、
 *   あらゆる攻撃（中段・崩し・飛び道具・超必殺含む）を殻が肩代わりし、本体ダメージは完全に0！
 * - ただし甲羅には耐久値（450）があり、上限を超えると「パキィィィン!!」と甲羅＆亀被り物が大破!!
 * - 中身はなんと【人間】！甲羅大破後は『赤いふんどし一丁』の人間になり、胸と股間を両手で隠して顔を真っ赤にした
 *   恥ずかしがりポーズがデフォルトに！
 *   （被ダメージ1.15倍の紙防御になる代わり、羞恥パニックで移動速度＋28%＆攻撃力1.12倍の高速暴れモードへ！）
 * - 超必殺『漢の恥辱・新甲羅再生プレス』：ふんどし状態で撃つと空から新しい巨大甲羅を呼び寄せて相手を圧殺し、自分の甲羅耐久＆亀装備も全回復！
 * - 頭上の甲羅HPゲージ・恥ずかしがり吹き出しは、現在の頭部位置から自動計算して顔に絶対被らず、左右反転時（facing=-1）も文字が正しく読めるよう補正済み。
 */
(function () {
    const H = window.BABCharRegistry.helpers;
    const SHELL_MAX_HP = 450;

    function getShellState(fighter) {
        if (!fighter) return { hp: SHELL_MAX_HP, maxHp: SHELL_MAX_HP, broken: false, ratio: 1 };
        const cs = fighter.customState || (fighter.customState = {});
        if (cs.shellMaxHp === undefined) cs.shellMaxHp = SHELL_MAX_HP;
        if (cs.shellHp === undefined) cs.shellHp = SHELL_MAX_HP;
        if (cs.shellBroken === undefined) cs.shellBroken = false;
        const hp = Math.max(0, cs.shellHp);
        const broken = !!cs.shellBroken || hp <= 0;
        return {
            hp,
            maxHp: cs.shellMaxHp,
            broken,
            ratio: hp / Math.max(1, cs.shellMaxHp)
        };
    }

    // 現在のポーズから頭部中心Xと頭頂Y（髪の毛・ハチマキ・汗込み）を算出（UIの顔被り防止）
    function getHeadTopCoords(hipX, hipY, torsoLean, faceX, faceY, scale, naked) {
        const cosT = Math.cos(torsoLean);
        const sinT = Math.sin(torsoLean);
        const headCenterLocalY = -26;
        const headRy = 21;
        const extraTop = naked ? 11 : 4; // 人間時は髪・ハチマキの分の余裕を広めに確保
        const topLocalY = headCenterLocalY - headRy - extraTop;

        const cx = hipX + (faceX * cosT - (faceY + headCenterLocalY * scale) * sinT);
        const cy = hipY + (faceX * sinT + (faceY + headCenterLocalY * scale) * cosT);
        const topY = Math.min(
            cy - (headRy + extraTop) * scale,
            hipY + (faceX * sinT + (faceY + topLocalY * scale) * cosT)
        );
        return { cx, cy, topY };
    }

    // =========================================================================
    // 内蔵・甲羅ガード硬音＆粉砕「パキィン！」＆哀愁の笛SE（Web Audio API）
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

    const turtleAudio = {
        // 鉄壁甲羅の硬い「カンッ！コンッ！」
        playShellClang(cracked) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const o2 = ac.createOscillator();
            const g = ac.createGain();
            o1.type = 'triangle';
            o2.type = 'sine';
            o1.frequency.setValueAtTime(cracked ? 420 : 540, now);
            o1.frequency.exponentialRampToValueAtTime(cracked ? 190 : 280, now + 0.11);
            o2.frequency.setValueAtTime(cracked ? 1050 : 1380, now);
            o2.frequency.exponentialRampToValueAtTime(640, now + 0.08);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.24, now + 0.006);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            o1.connect(g); o2.connect(g); g.connect(ac.destination);
            o1.start(now); o2.start(now);
            o1.stop(now + 0.15); o2.stop(now + 0.15);
        },
        // 甲羅大破「パキィィィン!!」＋哀愁の「チーン…」
        playShellShatter() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.28);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const hp = ac.createBiquadFilter();
                hp.type = 'highpass'; hp.frequency.value = 1100;
                const ng = ac.createGain();
                ng.gain.setValueAtTime(0.32, now);
                ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
                src.connect(hp); hp.connect(ng); ng.connect(ac.destination);
                src.start(now); src.stop(now + 0.30);
            } catch (_) {}
            const bell = ac.createOscillator();
            const bg = ac.createGain();
            bell.type = 'sine';
            bell.frequency.setValueAtTime(1174.66, now + 0.14);
            bg.gain.setValueAtTime(0.001, now + 0.14);
            bg.gain.linearRampToValueAtTime(0.20, now + 0.16);
            bg.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
            bell.connect(bg); bg.connect(ac.destination);
            bell.start(now + 0.14); bell.stop(now + 0.98);
        },
        // 羞恥パニックの「ピピッ！」＆バシバシ音
        playPanicSlap() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(760, now);
            o.frequency.exponentialRampToValueAtTime(480, now + 0.06);
            g.gain.setValueAtTime(0.15, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.09);
        },
        // 超必殺：巨大甲羅落下の地響きドォォン！
        playGiantShellDrop() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(220, now);
            o.frequency.exponentialRampToValueAtTime(36, now + 0.45);
            g.gain.setValueAtTime(0.32, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.50);
        }
    };

    // 共通描画：重厚な亀の甲羅（ヒビ割れ度合い連動）
    function drawTortoiseShell(ctx, cx, cy, rx, ry, ratio, flash) {
        ctx.save();
        ctx.translate(cx, cy);

        const grad = H.cGrad(ctx, 'kouramaru_shell', 'radial', [-rx * 0.25, -ry * 0.35, 6, 0, 0, Math.max(rx, ry)], [
            [0, flash ? '#fef08a' : '#4ade80'],
            [0.55, '#15803d'],
            [1, '#052e16']
        ]);
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // 六角形の亀甲模様
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * rx * 0.44;
            const py = Math.sin(a) * ry * 0.44;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rx * 0.44, Math.sin(a) * ry * 0.44);
            ctx.lineTo(Math.cos(a) * rx * 0.92, Math.sin(a) * ry * 0.92);
            ctx.stroke();
        }

        // 耐久減少に応じたヒビ割れ（残り34%以下で割れ目からうっすら人間の肌色がチラ見え！）
        if (ratio <= 0.68) {
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-rx * 0.25, -ry * 0.55);
            ctx.lineTo(-rx * 0.05, -ry * 0.12);
            ctx.lineTo(rx * 0.18, -ry * 0.22);
            ctx.stroke();
        }
        if (ratio <= 0.34) {
            ctx.fillStyle = '#f5c6a5';
            ctx.beginPath();
            ctx.moveTo(-rx * 0.10, -ry * 0.08);
            ctx.lineTo(rx * 0.14, -ry * 0.14);
            ctx.lineTo(rx * 0.08, ry * 0.12);
            ctx.lineTo(-rx * 0.12, ry * 0.06);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(rx * 0.40, -ry * 0.40);
            ctx.lineTo(rx * 0.05, ry * 0.08);
            ctx.lineTo(-rx * 0.36, ry * 0.34);
            ctx.moveTo(rx * 0.05, ry * 0.08);
            ctx.lineTo(rx * 0.32, ry * 0.42);
            ctx.stroke();
        }

        ctx.restore();
    }

    // 共通：手のひらと指を描画（赤ふんどし時の「胸・股間を隠す」仕草を分かりやすく）
    function drawHumanHand(ctx, x, y, angle, flipY) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        if (flipY) ctx.scale(1, -1);
        ctx.fillStyle = '#f5c6a5';
        ctx.strokeStyle = '#6b341e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.2, 6.2, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // 指の区切り線
        ctx.strokeStyle = '#a05d3f';
        ctx.lineWidth = 1.0;
        [-3, 0, 3].forEach(fy => {
            ctx.beginPath();
            ctx.moveTo(1.5, fy);
            ctx.lineTo(6.2, fy);
            ctx.stroke();
        });
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'kouramaru',
        name: '甲羅丸',
        title: '🐢 鉄壁の殻割れ亀',
        type: 'striker',
        rawTypeLabel: '鉄壁甲羅⇔ふんどし人間型',
        color: '#22c55e',
        subColor: '#ef4444',
        cardColorClass: 'text-emerald-400',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（ガード3回/粘り勝利）で解放',
        rumorHint: '中盤の試合で相手の攻撃を3回以上ガードして勝利するか、残りタイム80秒以下まで粘って勝利すると、鉄壁の甲羅を誇る亀戦士が現れるらしい…（※割れすぎ注意）',
        desc: '↓鉄壁0ダメガード・割れると中の人間が露出',
        summary: '殻がある状態で『↓（しゃがみ）』を押すだけで鉄壁の甲羅ガード（本体ダメージ完全0・全攻撃を殻耐久450で肩代わり）！殻が砕けると中から【赤いふんどし一丁の人間】が露出し、恥ずかしがりながら紙防御＆速度＋28%＆攻撃1.12倍で暴れ回る！',

        headRx: 19,
        headRy: 21,
        portraitScale: 0.64,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1120,
            atk: 1.08,
            speed: 6.0,
            mtr: 1.09,
            jumpVy: -17.0,
            hpStep: 82,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: '甲羅ジャブ ／ 羞恥ビンタ',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 172,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.5, hitstun: 16, pushback: 9
            },
            light2: {
                name: '堅甲ストレート ／ ヤケクソ二連',
                attr: 'high',
                damage: 56,
                range: 184,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '万年アッパー ／ 見ないでフック',
                attr: 'mid',
                damage: 82,
                range: 198,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '亀甲ハンマー ／ 涙目チョップ',
                attr: 'mid',
                damage: 126,
                range: 214,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '甲羅スピン弾 ／ 破片投げ',
                cmd: '強',
                attr: 'high',
                damage: 114,
                range: 245,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.2, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ローリング甲羅 ／ 赤面ダッシュ',
                cmd: '→＋強',
                attr: 'mid',
                damage: 130,
                range: 258,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 15.6, hitstun: 24, pushback: 21,
                knockdown: true
            },
            lowHeavy: {
                name: '甲羅潜り刈り ／ 土下座スライディング',
                cmd: '↓＋強（※↓のみ長押しで鉄壁殻ガード!）',
                attr: 'low',
                damage: 112,
                range: 226,
                startup: 8, active: 8, recovery: 15,
                lungeSpeed: 11.5, hitstun: 24, pushback: 16,
                knockdown: true
            },
            special: {
                name: '万年頭突き ／ 漢のふんどし張り手',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 152,
                range: 246,
                startup: 11, active: 11, recovery: 13,
                lungeSpeed: 7.4, hitstun: 28, pushback: 24,
                knockdown: true
            },
            super: {
                name: '亀甲大プレス ／ 新甲羅再生プレス',
                cmd: '超必殺ボタン（殻割れ中なら新甲羅再生!）',
                attr: 'super',
                damage: 340,
                range: 490,
                startup: 5, active: 40, recovery: 15,
                lungeSpeed: 0, hitstun: 42, pushback: 32,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                shellMaxHp: SHELL_MAX_HP,
                shellHp: SHELL_MAX_HP,
                shellBroken: false,
                shellHitFlash: 0,
                wasBroken: false
            };
        },

        /**
         * 単一顔描画（本体頭部・HPバー横ポートレート・タイトル・超必殺カットイン共通）：
         * - 甲羅あり：キリッとした白ハチマキの硬派な亀武闘家フェイス
         * - 甲羅大破後：中身が露出！黒髪短髪＆肌色の【人間】が真っ赤な顔・涙目・冷や汗で超恥ずかしがるフェイス！
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 19;
            const ry = headInfo.headRy || 21;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const sh = getShellState(fighter);
            const naked = sh.broken;
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            if (!naked) {
                // ===== 甲羅あり：硬派な緑の亀武闘家フェイス =====
                ctx.fillStyle = '#84cc16';
                ctx.strokeStyle = '#365314';
                ctx.lineWidth = 1.4;
                ctx.fillRect(-7, ry - 4, 14, 14);

                const skinGrad = H.cGrad(ctx, 'koura_face', 'linear', [-18, -22, 18, 22], [
                    [0, '#bef264'], [0.65, '#84cc16'], [1, '#4d7c0f']
                ]);
                ctx.fillStyle = skinGrad;
                ctx.strokeStyle = '#365314';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();

                // 白い漢のハチマキ
                ctx.fillStyle = '#f8fafc';
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.roundRect(-rx, -14, rx * 2 + 1, 6.5, 2.5);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(-rx - 8, -13, 9, 4);

                const eyeY = -2;
                const eyeXs = [-6, 8.5];
                for (let i = 0; i < eyeXs.length; i++) {
                    const ex = eyeXs[i];
                    if (isDead) {
                        ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.0;
                        ctx.beginPath();
                        ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2);
                        ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2);
                        ctx.stroke();
                    } else if (isHurt) {
                        ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.1;
                        ctx.beginPath();
                        ctx.moveTo(ex - 3.5, eyeY - 2); ctx.lineTo(ex + 2.5, eyeY); ctx.lineTo(ex - 3.5, eyeY + 2);
                        ctx.stroke();
                    } else {
                        ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2.2;
                        ctx.beginPath();
                        ctx.moveTo(ex - 4.5, eyeY - 4.5); ctx.lineTo(ex + 4.5, eyeY - 3.2);
                        ctx.stroke();
                        ctx.fillStyle = '#ffffff';
                        ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.3;
                        ctx.beginPath(); ctx.ellipse(ex, eyeY, 3.8, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                        ctx.fillStyle = '#09090b';
                        ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, 1.5, 0, Math.PI * 2); ctx.fill();
                    }
                }

                const my = 11.5;
                ctx.strokeStyle = '#365314';
                ctx.lineWidth = 1.7;
                if (isAtk || isHurt) {
                    ctx.fillStyle = '#991b1b';
                    ctx.beginPath(); ctx.ellipse(2, my, 4.5, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                } else {
                    ctx.beginPath();
                    ctx.moveTo(-3, my + 0.5); ctx.lineTo(8, my - 0.5);
                    ctx.stroke();
                }
            } else {
                // ===== 甲羅大破後：中身は【人間】!!（赤面・涙目・短髪黒髪・恥ずかしがり男） =====
                if (headInfo.isPortrait) {
                    ctx.fillStyle = '#fff1f2';
                    ctx.fillRect(-30, -30, 60, 60);
                    // 羞恥の放射線背景（ポートレート用）
                    ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
                    ctx.lineWidth = 1.4;
                    for (let r = 0; r < 8; r++) {
                        const a = (r / 8) * Math.PI * 2;
                        ctx.beginPath();
                        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
                        ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
                        ctx.stroke();
                    }
                }

                // 人間の首（肌色）
                ctx.fillStyle = '#e8b896';
                ctx.strokeStyle = '#6b341e';
                ctx.lineWidth = 1.4;
                ctx.fillRect(-7, ry - 4, 14, 15);

                // 後ろの黒髪ベース＆襟足
                ctx.fillStyle = '#1c1917';
                ctx.beginPath();
                ctx.ellipse(-1, -4, rx + 2.5, ry + 1.5, 0, 0, Math.PI * 2);
                ctx.fill();

                // 耳（恥ずかしさで真っ赤に染まった人間の耳）
                ctx.fillStyle = '#fca5a5';
                ctx.strokeStyle = '#6b341e';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.ellipse(-rx + 1, 1, 4.2, 6.2, -0.1, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();

                // 人間の顔輪郭（温かみのある肌色＋羞恥の赤面グラデーション）
                const humanFaceGrad = H.cGrad(ctx, 'koura_human_face', 'linear', [-18, -22, 18, 22], [
                    [0, '#fde6d2'],
                    [0.52, '#f5c6a5'],
                    [1, '#f49ca5']
                ]);
                ctx.fillStyle = humanFaceGrad;
                ctx.strokeStyle = '#6b341e';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(1, 0, rx - 0.5, ry, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();

                // 黒い少しボサボサの短髪（前髪・サイドバーン・てっぺんのハネ毛）
                ctx.fillStyle = '#1c1917';
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(-rx + 1, -4);
                ctx.quadraticCurveTo(-rx - 1, -ry - 4, -7, -ry - 6);
                ctx.lineTo(-2, -ry - 10);
                ctx.lineTo(3, -ry - 5);
                ctx.lineTo(8, -ry - 9);
                ctx.lineTo(13, -ry - 4);
                ctx.quadraticCurveTo(rx + 2, -ry + 2, rx, -8);
                // 額にかかる前髪束
                ctx.lineTo(13, -10);
                ctx.lineTo(9, -6);
                ctx.lineTo(4, -12);
                ctx.lineTo(-2, -6);
                ctx.lineTo(-8, -12);
                ctx.lineTo(-14, -5);
                ctx.closePath();
                ctx.fill(); ctx.stroke();

                // 少しズレた白ハチマキ＆赤リボン端
                ctx.save();
                ctx.rotate(-0.08);
                ctx.fillStyle = '#fff1f2';
                ctx.strokeStyle = '#9f1239';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.roundRect(-rx, -15, rx * 2, 5.5, 2);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(-rx - 8, -14, 9, 3.6);
                ctx.restore();

                // 真っ赤な羞恥ほっぺ＋斜線（////）＋汗
                if (!isDead) {
                    ctx.fillStyle = 'rgba(244, 63, 94, 0.56)';
                    ctx.beginPath();
                    ctx.ellipse(-9, 6, 6.2, 3.8, 0, 0, Math.PI * 2);
                    ctx.ellipse(12.5, 6, 6.2, 3.8, 0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = '#be123c';
                    ctx.lineWidth = 1.1;
                    [-12, -9, -6, 9.5, 12.5, 15.5].forEach(bx => {
                        ctx.beginPath();
                        ctx.moveTo(bx, 8); ctx.lineTo(bx + 2, 4);
                        ctx.stroke();
                    });

                    // 汗は顔の外側寄り（こめかみ）へ控えめに配置
                    H.drawSweatDrop(ctx, -rx + 2, -6 + Math.sin(t * 0.4) * 1.3, 0.9);
                    H.drawSweatDrop(ctx, rx - 1, -8 + Math.cos(t * 0.4) * 1.3, 0.8);
                }

                // 困り眉（ハの字）＆目（単一パス）
                const eyeY = -1.5;
                const eyeXs = [-6, 8.5];
                if (!isDead) {
                    ctx.strokeStyle = '#1c1917';
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(-10, eyeY - 4.5); ctx.lineTo(-2.5, eyeY - 7);
                    ctx.moveTo(5, eyeY - 7); ctx.lineTo(13, eyeY - 4.5);
                    ctx.stroke();
                }

                for (let i = 0; i < eyeXs.length; i++) {
                    const ex = eyeXs[i];
                    if (isDead) {
                        ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2.0;
                        ctx.beginPath();
                        ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2);
                        ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2);
                        ctx.stroke();
                    } else if (isHurt || isAtk) {
                        // ヤケクソ攻撃・被弾時はぎゅっと目をつぶる（＞＜）
                        ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2.1;
                        ctx.beginPath();
                        ctx.moveTo(ex - 3.5, eyeY - 2); ctx.lineTo(ex + 2.5, eyeY); ctx.lineTo(ex - 3.5, eyeY + 2);
                        ctx.stroke();
                    } else {
                        // うるうる焦り目（黒目が小刻みに震える＋涙粒）
                        ctx.fillStyle = '#ffffff';
                        ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.4;
                        ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.3, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                        ctx.fillStyle = '#18181b';
                        ctx.beginPath(); ctx.arc(ex + Math.sin(t * 0.6) * 0.9, eyeY, 1.6, 0, Math.PI * 2); ctx.fill();
                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath(); ctx.arc(ex - 1.0, eyeY - 1.3, 0.9, 0, Math.PI * 2); ctx.fill();
                        // 涙
                        ctx.fillStyle = '#38bdf8';
                        ctx.beginPath(); ctx.arc(ex - 2.4, eyeY + 3.6, 1.8, 0, Math.PI * 2); ctx.fill();
                    }
                }

                // 人間の鼻
                ctx.strokeStyle = '#a05d3f';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(1.5, eyeY + 1.5);
                ctx.lineTo(3.4, eyeY + 6.5);
                ctx.lineTo(1.0, eyeY + 7.2);
                ctx.stroke();

                // 口（恥ずかしい震え口 or 叫び口）
                const my = 12;
                if (isAtk || isHurt) {
                    ctx.fillStyle = '#991b1b';
                    ctx.strokeStyle = '#451a03';
                    ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.ellipse(2, my, 4.8, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                } else {
                    ctx.strokeStyle = '#6b341e';
                    ctx.lineWidth = 1.7;
                    ctx.beginPath();
                    ctx.moveTo(-4, my);
                    ctx.quadraticCurveTo(-1, my - 2.5, 2, my);
                    ctx.quadraticCurveTo(5, my + 2.5, 8, my);
                    ctx.stroke();
                }
            }

            ctx.restore();
        },

        /**
         * 本体描画：
         * 1. 殻あり＆しゃがみ（↓）：完全に甲羅の中へこもる『鉄壁の甲羅ガード』状態（ゲージは甲羅ドームの十分上！）
         * 2. 殻あり＆通常：大きな亀甲羅を背負った硬派な亀武闘家（ゲージは頭頂のさらに上！）
         * 3. 殻大破後：中身は【人間】!! 赤いふんどし1枚で胸と股間を両手で隠して内股でプルプル震える恥ずかしがりポーズがデフォルト！
         *    （「恥ずかしい〜!!」吹き出しも頭頂＆髪の毛から十分な余白をとって上部に描画し、左右反転時でも文字が正しく読める！）
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const sh = getShellState(fighter);
            const naked = sh.broken;
            const flash = !!(fighter && fighter.customState && (fighter.customState.shellHitFlash || 0) > 0);
            const isDead = (pose === 'ko');
            const facingDir = (fighter && fighter.facing) || 1;

            ctx.save();

            // =================================================================
            // パターン1：殻あり＆しゃがみ（↓）＝ 完全鉄壁の甲羅こもり状態!!
            // =================================================================
            if (!naked && !isDead && pose === 'crouch') {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
                ctx.beginPath(); ctx.ellipse(0, 0, 56, 9, 0, 0, Math.PI * 2); ctx.fill();

                drawTortoiseShell(ctx, 0, -40, 56, 42, sh.ratio, flash);

                ctx.fillStyle = '#052e16';
                ctx.beginPath(); ctx.ellipse(38, -22, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(41, -22, 2.2, 0, Math.PI * 2); ctx.fill();

                ctx.strokeStyle = flash ? '#fef08a' : 'rgba(74, 222, 128, 0.72)';
                ctx.lineWidth = flash ? 4.5 : 2.6;
                ctx.beginPath();
                ctx.ellipse(0, -40, 62, 48, 0, Math.PI, Math.PI * 2);
                ctx.stroke();

                // 甲羅ドーム＆オーラ（上端 -88）から十分上に離して耐久バーを表示（反転補正付き）
                ctx.save();
                ctx.translate(0, -116);
                if (facingDir < 0) ctx.scale(-1, 1);
                const barW = 88;
                ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
                ctx.fillRect(-barW * 0.5, 0, barW, 13);
                ctx.fillStyle = sh.ratio <= 0.34 ? '#ef4444' : (sh.ratio <= 0.68 ? '#facc15' : '#4ade80');
                ctx.fillRect(-barW * 0.5 + 2, 2, (barW - 4) * sh.ratio, 9);
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
                ctx.strokeRect(-barW * 0.5, 0, barW, 13);
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`🐢 鉄壁殻 ${Math.round(sh.hp)}/${sh.maxHp}`, 0, -5);
                ctx.restore();

                ctx.restore();
                return;
            }

            // =================================================================
            // パターン2 & 3：殻あり通常立ち ＆ 殻割れ後の「赤ふんどし一丁・人間恥ずかしがりポーズ」
            // =================================================================
            const shiverX = (naked && !isDead && pose !== 'attack') ? Math.sin(t * 0.85) * 1.8 : 0;
            const breath = Math.sin(t * 0.1) * 1.8;

            ctx.translate(shiverX, 0);
            if (isDead) {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 84);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -62 : -88 + breath * 0.4;
            let torsoLean = naked ? 0.14 : 0.05;
            // 人間・ふんどし一丁時は恥ずかしがって少し内股の狭いスタンス！
            let lFootX = naked ? -10 : -18, lFootY = -5;
            let rFootX = naked ? 11 : 20,   rFootY = -5;

            // ★ ふんどし一丁のデフォルト：左手で胸を隠し、右手で股間（ふんどし前）を必死に隠す恥ずかしがりポーズ！
            let lHandX = naked ? 11 : -14;
            let lHandY = naked ? (hipY - 44) : -124 + breath;
            let rHandX = naked ? 7 : 28;
            let rHandY = naked ? (hipY + 2) : -128 + breath;

            if (!isDead && pose === 'walk') {
                const cyc = t * (naked ? 0.36 : 0.24);
                lFootX = (naked ? -8 : -14) + Math.sin(cyc) * (naked ? 16 : 20);
                rFootX = (naked ? 10 : 16) - Math.sin(cyc) * (naked ? 16 : 20);
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 7;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 7;
            } else if (!isDead && pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.35;
                if (vr === 'lowHeavy' && naked) {
                    // 土下座スライディング（「見ないでくれ〜！」）
                    hipY = -44; torsoLean = 0.72;
                    lHandX = 36; lHandY = -12;
                    rHandX = 46; rHandY = -10;
                } else if (vr === 'fwdHeavy' && !naked) {
                    ctx.save();
                    ctx.translate(0, -64);
                    ctx.rotate(af * 0.55);
                    drawTortoiseShell(ctx, 0, 0, 48, 40, sh.ratio, flash);
                    ctx.restore();
                    ctx.restore();
                    return;
                } else {
                    torsoLean = 0.24 * ext;
                    rHandX = 28 + ext * 50;
                    rHandY = -124 + (naked ? Math.sin(t * 1.4) * 10 : 0);
                    if (naked) {
                        // 攻撃中も左手だけは股間を隠そうと必死！
                        lHandX = 7; lHandY = hipY + 2;
                    }
                }
            } else if (!isDead && fs === 'guard' && naked) {
                // ふんどしガード：両手で顔＆胸を覆って縮こまる
                torsoLean = 0.22;
                lHandX = 12; lHandY = hipY - 72;
                rHandX = 18; rHandY = hipY - 68;
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 56;
            const shY = hipY - cosT * 56;

            const limbStroke = naked ? '#6b341e' : '#365314';
            const skinMainF = naked ? '#f5c6a5' : '#84cc16';
            const skinMainB = naked ? '#e3ab86' : '#65a30d';

            // 1. 甲羅あり時：背中にどっしり背負った巨大な亀の甲羅
            if (!naked) {
                drawTortoiseShell(ctx, hipX - 18, hipY - 30, 32, 46, sh.ratio, flash);
            }

            // 2. 後ろ腕（殻あり時は背後に描画、人間ふんどし時は胸隠しのため前面へ描画）
            if (!naked) {
                const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 30, 30, 1, 'arm');
                H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 11.5, 9.5, skinMainB, limbStroke);
                H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.5, 7.8, skinMainF, limbStroke);
            }

            // 3. 脚（足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - (naked ? 6 : 9), hipY, lFootX, lFootY, 44, 43, 1, 'leg');
            const rKnee = H.solveIK(hipX + (naked ? 6 : 9), hipY, rFootX, rFootY, 44, 43, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - (naked ? 6 : 9), hipY, lKnee.jx, lKnee.jy, naked ? 11.8 : 12.5, 9.4, skinMainB, limbStroke);
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.4, 7.4, skinMainB, limbStroke);
            H.drawRoundedLimb(ctx, hipX + (naked ? 6 : 9), hipY, rKnee.jx, rKnee.jy, naked ? 11.8 : 12.5, 9.4, skinMainF, limbStroke);
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.4, 7.4, skinMainF, limbStroke);

            // 足（殻あり＝亀の緑足 / 殻割れ後＝人間の素足）
            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = skinMainF;
                ctx.strokeStyle = limbStroke;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.roundRect(ft[0] - 8, ft[1] - 4, 22, 9, 4);
                ctx.fill(); ctx.stroke();
            });

            // 4. 胴体（殻あり＝黄色い腹甲プロテクター / 殻割れ後＝人間の素肌＋真っ赤な六尺ふんどし一丁！）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            if (!naked) {
                ctx.fillStyle = '#fde047';
                ctx.strokeStyle = '#a16207';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.roundRect(-18, -62, 36, 60, 10);
                ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(-16, -42); ctx.lineTo(16, -42);
                ctx.moveTo(-16, -22); ctx.lineTo(16, -22);
                ctx.moveTo(0, -60); ctx.lineTo(0, -4);
                ctx.stroke();
            } else {
                // ★ 中身は人間！温かみのある素肌胴体＋赤いふんどし一丁！
                const nakedBodyGrad = H.cGrad(ctx, 'koura_human_body', 'linear', [-16, -62, 16, 2], [
                    [0, '#fde6d2'],
                    [0.58, '#f5c6a5'],
                    [1, '#e5a47e']
                ]);
                ctx.fillStyle = nakedBodyGrad;
                ctx.strokeStyle = '#6b341e';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.roundRect(-16, -60, 32, 60, 10);
                ctx.fill(); ctx.stroke();

                // 鎖骨・胸筋の控えめなライン＆おへそ
                ctx.strokeStyle = 'rgba(139, 76, 48, 0.55)';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(-10, -51); ctx.quadraticCurveTo(0, -47, 10, -51);
                ctx.moveTo(-11, -39); ctx.quadraticCurveTo(-2, -35, 1, -38);
                ctx.moveTo(1, -38); ctx.quadraticCurveTo(6, -35, 12, -39);
                ctx.stroke();

                ctx.fillStyle = '#a05d3f';
                ctx.beginPath(); ctx.arc(2, -22, 1.5, 0, Math.PI * 2); ctx.fill();

                // 真っ赤な六尺ふんどし（腰ひも＋揺れる前垂れ＋後ろ結び目）
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 1.5;
                ctx.fillRect(-17, -14, 34, 8);
                ctx.strokeRect(-17, -14, 34, 8);
                const clothWave = Math.sin(t * 0.25) * 2.5;
                ctx.beginPath();
                ctx.moveTo(-7, -8);
                ctx.lineTo(9, -8);
                ctx.lineTo(8 + clothWave, 15);
                ctx.lineTo(-6 + clothWave, 15);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.beginPath();
                ctx.arc(-18, -10, 4.5, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            }

            // 顔接続（単一描画）
            const faceX = 2;
            const faceY = -67;
            const faceScale = 0.98;
            state.drawFace(ctx, { x: faceX, y: faceY, scale: faceScale });
            ctx.restore();

            // 5. 腕の前面描画
            if (naked) {
                const lElb = H.solveIK(shX - 13, shY + 5, lHandX, lHandY, 29, 29, 1, 'arm');
                H.drawRoundedLimb(ctx, shX - 13, shY + 5, lElb.jx, lElb.jy, 10.0, 8.2, skinMainB, limbStroke);
                H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 8.2, 6.8, skinMainF, limbStroke);
                drawHumanHand(ctx, lHandX, lHandY, -0.35, false);
            }
            const rElb = H.solveIK(shX + 13, shY + 5, rHandX, rHandY, 30, 30, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 13, shY + 5, rElb.jx, rElb.jy, naked ? 10.5 : 11.5, naked ? 8.5 : 9.5, skinMainF, limbStroke);
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, naked ? 8.5 : 9.5, naked ? 7.0 : 7.8, skinMainF, limbStroke);
            if (naked) {
                drawHumanHand(ctx, rHandX, rHandY, pose === 'attack' ? 0.0 : 1.1, true);
            }

            // 羞恥震え線（人間ふんどし一丁時・左右にブルブル描く）
            if (naked && !isDead && pose !== 'attack') {
                ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
                ctx.lineWidth = 1.6;
                [-29, 31].forEach((sx, idx) => {
                    const sgn = idx === 0 ? -1 : 1;
                    ctx.beginPath();
                    ctx.moveTo(sx, hipY - 52);
                    ctx.quadraticCurveTo(sx + sgn * 5, hipY - 38, sx, hipY - 24);
                    ctx.stroke();
                });
            }

            // 6. 頭上ステータス（実際の頭頂座標を基準に十分上へ配置＋左右反転時の文字逆さ防止！）
            if (!isDead) {
                const ht = getHeadTopCoords(hipX, hipY, torsoLean, faceX, faceY, faceScale, naked);
                if (!naked) {
                    // 甲羅あり時の耐久ゲージ：頭頂から18px以上クリアな空間を取って上へ配置
                    const uiX = ht.cx;
                    const uiY = ht.topY - 24;
                    ctx.save();
                    ctx.translate(uiX, uiY);
                    if (facingDir < 0) ctx.scale(-1, 1);
                    const bw = 72;
                    ctx.fillStyle = 'rgba(9, 9, 11, 0.86)';
                    ctx.fillRect(-bw * 0.5, -2, bw, 10);
                    ctx.fillStyle = sh.ratio <= 0.34 ? '#ef4444' : (sh.ratio <= 0.68 ? '#facc15' : '#4ade80');
                    ctx.fillRect(-bw * 0.5 + 1.5, -0.5, (bw - 3) * sh.ratio, 7);
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.1;
                    ctx.strokeRect(-bw * 0.5, -2, bw, 10);
                    ctx.fillStyle = '#fef08a';
                    ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(`🐢 殻 ${Math.round(sh.hp)}`, 0, -5);
                    ctx.restore();
                } else {
                    // 人間・ふんどし一丁時：髪の毛のてっぺんから十分離れた上に吹き出し＆しっぽを表示！
                    const bubbleText = (vr === 'lowHeavy')
                        ? '見ないでくれ〜！'
                        : (pose === 'attack' ? '見ないでェッ!!' : '恥ずかしい〜!!');
                    const uiX = ht.cx;
                    const bubbleBottomY = ht.topY - 16;
                    const bh = 20;
                    const bw = 104;
                    ctx.save();
                    ctx.translate(uiX, bubbleBottomY);
                    if (facingDir < 0) ctx.scale(-1, 1);

                    // 吹き出し本体＋下向きの小さなしっぽ（しっぽ先端も頭頂から10px上）
                    ctx.fillStyle = 'rgba(255, 241, 242, 0.96)';
                    ctx.strokeStyle = '#e11d48';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.roundRect(-bw * 0.5, -bh, bw, bh, 7);
                    ctx.fill(); ctx.stroke();

                    ctx.beginPath();
                    ctx.moveTo(-6, -1);
                    ctx.lineTo(0, 6);
                    ctx.lineTo(6, -1);
                    ctx.closePath();
                    ctx.fillStyle = 'rgba(255, 241, 242, 0.96)';
                    ctx.fill();
                    ctx.strokeStyle = '#e11d48';
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.moveTo(-6, 0); ctx.lineTo(0, 6); ctx.lineTo(6, 0);
                    ctx.stroke();

                    ctx.fillStyle = '#be123c';
                    ctx.font = '900 10px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(bubbleText, 0, -bh * 0.5 + 0.5);
                    ctx.restore();
                }
            }

            ctx.restore();
        },

        drawEffect(ctx, effect, fighter) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 30);

            if (effect.kind === 'shellSpinShot') {
                const naked = !!(effect.data && effect.data.naked);
                ctx.save();
                ctx.rotate(f * 0.45);
                if (!naked) {
                    drawTortoiseShell(ctx, 0, 0, 22, 16, 1.0, false);
                } else {
                    ctx.fillStyle = '#16a34a';
                    ctx.strokeStyle = '#ca8a04';
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(-14, -8); ctx.lineTo(14, -4); ctx.lineTo(6, 12); ctx.lineTo(-10, 8);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'shellShatterFx') {
                // 甲羅大破：緑と金の甲羅破片＋吹き飛ぶ「亀の被り物ヘッド」で中身が人間であることを視覚演出！
                const prog = f / maxL;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - prog);
                for (let s = 0; s < 10; s++) {
                    const ang = (s / 10) * Math.PI * 2 - 0.5;
                    const dist = 16 + prog * 125;
                    const sx = Math.cos(ang) * dist;
                    const sy = Math.sin(ang) * dist - 55 + prog * prog * 95;
                    ctx.save();
                    ctx.translate(sx, sy);
                    ctx.rotate(f * 0.35 + s);
                    ctx.fillStyle = s % 2 === 0 ? '#16a34a' : '#eab308';
                    ctx.strokeStyle = '#052e16';
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.moveTo(-9, -6); ctx.lineTo(10, -2); ctx.lineTo(2, 9);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.restore();
                }
                // 上へ回転しながら吹き飛ぶ亀の頭マスク
                ctx.save();
                ctx.translate(-prog * 58, -175 - prog * 55 + prog * prog * 80);
                ctx.rotate(-prog * 5.2);
                ctx.fillStyle = '#84cc16';
                ctx.strokeStyle = '#365314';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(0, 0, 19, 17, 0, Math.PI * 0.9, Math.PI * 2.1);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(-17, -6, 34, 5);
                ctx.restore();

                ctx.restore();
            } else if (effect.kind === 'giantShellPress') {
                const dropProg = Math.min(1, f / 18);
                const shellY = -360 + dropProg * 318;
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = fade;

                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                ctx.beginPath();
                ctx.ellipse(0, 0, 45 + dropProg * 95, 14, 0, 0, Math.PI * 2);
                ctx.fill();

                drawTortoiseShell(ctx, 0, shellY, 128, 92, 1.0, f >= 18 && f <= 26);

                if (f >= 18) {
                    const bp = (f - 18) / Math.max(1, maxL - 18);
                    ctx.strokeStyle = '#4ade80';
                    ctx.lineWidth = Math.max(1.5, 9 * (1 - bp));
                    ctx.beginPath();
                    ctx.ellipse(0, -10, 90 + bp * 150, 26 + bp * 25, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const sh = getShellState(fighter);
            const naked = sh.broken;
            const dir = fighter.facing || 1;

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                if (naked) turtleAudio.playPanicSlap();
                else turtleAudio.playShellClang(false);
            } else if (moveKey === 'heavy') {
                if (naked) turtleAudio.playPanicSlap();
                else turtleAudio.playShellClang(false);
                battleCtx.spawnCallout(naked ? '💦 破片＆恥じらい投げ!!' : '🐢 甲羅スピン弾!!', fighter.x, fighter.y - 258, naked ? '#fb7185' : '#4ade80');
                battleCtx.spawnProjectile({
                    kind: 'shellSpinShot',
                    delayFrames: 6,
                    y: fighter.y - 108,
                    speed: naked ? 15.2 : 13.0,
                    radius: 34,
                    hitHeight: 108,
                    damage: naked ? 122 : 114,
                    hitLevel: 'high',
                    data: { naked }
                });
            } else if (moveKey === 'fwdHeavy') {
                if (naked) turtleAudio.playPanicSlap();
                else turtleAudio.playShellClang(false);
                battleCtx.spawnCallout(naked ? '😳💨 赤面パニック突進!!' : '🐢💨 ローリング甲羅タックル!!', fighter.x, fighter.y - 258, naked ? '#fb7185' : '#4ade80');
            } else if (moveKey === 'lowHeavy') {
                if (naked) {
                    turtleAudio.playPanicSlap();
                    battleCtx.spawnCallout('🙇‍♂️ 土下座スライディング!!', fighter.x, fighter.y - 210, '#fda4af');
                } else {
                    turtleAudio.playShellClang(false);
                    battleCtx.spawnCallout('🐢 甲羅潜り刈り!!', fighter.x, fighter.y - 255, '#4ade80');
                }
            } else if (moveKey === 'special') {
                turtleAudio.playShellClang(naked);
                battleCtx.spawnCallout(naked ? '🔥 漢のふんどし張り手!!' : '🐢 万年頭突きブレイク!!', fighter.x, fighter.y - 258, naked ? '#ef4444' : '#facc15');
            } else if (moveKey === 'super') {
                turtleAudio.playGiantShellDrop();
                battleCtx.flashScreen('#4ade80', 8);
                battleCtx.shakeScreen(12, 9);
                const wasNaked = naked;
                if (fighter.moveToast) {
                    fighter.moveToast.name = wasNaked ? '漢の恥辱・新甲羅再生プレス!!' : '亀甲大回転・大甲羅プレス!!';
                }
                battleCtx.spawnCallout(
                    wasNaked ? '🐢✨ 新甲羅再生プレス!! (恥ずかしさ解消!)' : '🐢💥 亀甲大回転・大甲羅プレス!!',
                    fighter.x, fighter.y - 266, '#fef08a'
                );

                const dropX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * 180));

                battleCtx.spawnEffect({
                    kind: 'giantShellPress',
                    x: dropX,
                    y: battleCtx.GROUND_Y,
                    life: 38,
                    facing: dir,
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 18) {
                            ctx2.flashScreen('#fef08a', 9);
                            ctx2.shakeScreen(22, 16);
                            if (wasNaked && fighter.customState) {
                                fighter.customState.shellHp = fighter.customState.shellMaxHp || SHELL_MAX_HP;
                                fighter.customState.shellBroken = false;
                                fighter.customState.wasBroken = false;
                                ctx2.spawnCallout('🐢🛡️ 新甲羅＆亀マスク装着!! (耐久450全回復)', fighter.x, fighter.y - 260, '#4ade80');
                            }
                        }
                        const hitFrames = [8, 13, 18, 23, 28];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = (fx.frame === 28);
                            const rangeX = isFinal ? 165 : 135;
                            if (Math.abs(opponent.x - fx.x) <= rangeX) {
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 22 : 9, isFinal ? 16 : 8);
                                if (isFinal) {
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 60, '#4ade80', '#fef08a', 190, 8, 20);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: wasNaked ? '新甲羅再生プレス' : '亀甲大甲羅プレス',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 156 : 46,
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 34 : 5,
                                    launchVy: isFinal ? -12.5 : -3,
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
            if (battleCtx && battleCtx.isShellGuard) {
                if (battleCtx.shellBrokenNow) {
                    turtleAudio.playShellShatter();
                    battleCtx.spawnEffect({
                        kind: 'shellShatterFx',
                        x: fighter.x,
                        y: fighter.y,
                        life: 28,
                        facing: fighter.facing || 1
                    });
                } else {
                    const sh = getShellState(fighter);
                    turtleAudio.playShellClang(sh.ratio <= 0.5);
                }
                return;
            }
            const naked = getShellState(fighter).broken;
            const back = -(fighter.facing || 1);
            const cols = naked ? ['#f43f5e', '#f5c6a5', '#ffffff'] : ['#4ade80', '#facc15', '#ffffff'];
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x,
                    y: fighter.y - 95 - (i % 3) * 18,
                    vx: back * (2.2 + (i % 3) * 1.3),
                    vy: -2.0 - (i % 3) * 1.0,
                    color: cols[i % 3],
                    size: 3.8,
                    life: 16
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = {});
            if (cs.shellMaxHp === undefined) cs.shellMaxHp = SHELL_MAX_HP;
            if (cs.shellHp === undefined) cs.shellHp = SHELL_MAX_HP;
            if (cs.shellBroken === undefined) cs.shellBroken = false;
            if ((cs.shellHitFlash || 0) > 0) cs.shellHitFlash--;

            // 練習モードのHP切替（100% / 30% / 10%）連動
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1) {
                const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
                if (hpPct <= 0.12 && !cs.shellBroken) {
                    cs.shellHp = 0;
                    cs.shellBroken = true;
                    turtleAudio.playShellShatter();
                    battleCtx.spawnEffect({
                        kind: 'shellShatterFx',
                        x: fighter.x,
                        y: fighter.y,
                        life: 28,
                        facing: fighter.facing || 1
                    });
                    battleCtx.spawnCallout('💥🐢 甲羅大破!! 中身の人間(赤ふんどし一丁)露出!!', fighter.x, fighter.y - 266, '#f43f5e');
                } else if (hpPct >= 0.98 && cs.shellBroken && fighter.state !== 'attack') {
                    cs.shellHp = cs.shellMaxHp;
                    cs.shellBroken = false;
                }
            }

            // ふんどし人間モード中：恥ずかしさのあまり移動速度＋28%＆攻撃力1.12倍！
            const baseAtk = fighter.baseAtkMult || 1.08;
            fighter.atkMult = Number((baseAtk * (cs.shellBroken ? 1.12 : 1.0)).toFixed(3));
            if (cs.shellBroken && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.28));
            }
        }
    });
})();
