'use strict';
/**
 * 新プレイアブルキャラクター：暴走レトロPC＆エラー窓「エラー98」(error98)
 * - クラシックPC風エラーダイアログ本体＋浮遊する2つの白いマウスカーソル
 * - HP50%以下で『メモリリーク・致命的暴走モード』へ移行（青→赤タイトルバー・残像エラー窓・攻撃力1.12倍）
 * - 超必殺技が2種類に変化!!
 *   1. HP > 30%：『強制ブルースクリーン（BSOD）』— 画面全体を青画面0x0000DEADで乗っ取り強制再起動爆破（基礎340）
 *   2. HP <= 30%：『禁忌・見てはいけない顔』— 昔流行したフラッシュホラー式ジャンプスケア！画面いっぱいにリアルで恐ろしい顔が出現し、巨大な口で敵を丸呑み捕食する超高火力奥義（基礎460）
 * - 練習モードのHP切替（100% / 30% / 10%）で2種類の超必殺をいつでも切替テスト可能！
 * - 内蔵 Web Audio API による警告音・クリック・フリーズ音・ホラージャンプスケア音（SEボタン連動）
 */
(function () {
    const H = window.BABCharRegistry.helpers;

    function isLeakMode(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.5005;
    }

    function isHorrorSuperReady(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.3005;
    }

    // =========================================================================
    // 内蔵レトロPC＆フラッシュホラー SEシンセ（Web Audio API）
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

    const pcAudio = {
        // 懐かしい「ポンッ！」警告ダイアログ音
        playErrorPon(high) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = 'triangle';
            const f0 = high ? 587.33 : 440;
            osc.frequency.setValueAtTime(f0, now);
            osc.frequency.exponentialRampToValueAtTime(f0 * 0.52, now + 0.14);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.24, now + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(g); g.connect(ac.destination);
            osc.start(now); osc.stop(now + 0.24);
        },
        // マウスダブルクリック＆Delete音
        playDeleteClick() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [0, 0.055].forEach(dt => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'square';
                o.frequency.setValueAtTime(1600, now + dt);
                o.frequency.exponentialRampToValueAtTime(320, now + dt + 0.028);
                g.gain.setValueAtTime(0.14, now + dt);
                g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.032);
                o.connect(g); g.connect(ac.destination);
                o.start(now + dt); o.stop(now + dt + 0.036);
            });
            // 削除スイープ
            const o2 = ac.createOscillator();
            const g2 = ac.createGain();
            o2.type = 'sawtooth';
            o2.frequency.setValueAtTime(880, now + 0.12);
            o2.frequency.exponentialRampToValueAtTime(110, now + 0.34);
            g2.gain.setValueAtTime(0.16, now + 0.12);
            g2.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
            o2.connect(g2); g2.connect(ac.destination);
            o2.start(now + 0.12); o2.stop(now + 0.38);
        },
        // ゴミ箱シュレッダー音
        playTrashShred() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.26);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const d = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    d[i] = (Math.random() * 2 - 1) * (1 - i / len);
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(900, now);
                bp.frequency.exponentialRampToValueAtTime(240, now + 0.25);
                bp.Q.value = 2.0;
                const g = ac.createGain();
                g.gain.setValueAtTime(0.28, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
                src.connect(bp); bp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.28);
            } catch (_) {}
        },
        // カスケード連続エラー音
        playCascadePong() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [0, 0.07, 0.14].forEach((dt, idx) => {
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = 'triangle';
                const f = 520 - idx * 42;
                osc.frequency.setValueAtTime(f, now + dt);
                osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + dt + 0.09);
                g.gain.setValueAtTime(0.18, now + dt);
                g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.11);
                osc.connect(g); g.connect(ac.destination);
                osc.start(now + dt); osc.stop(now + dt + 0.12);
            });
        },
        // 強制終了警告クラング
        playForceQuit() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [196, 207.65, 311.13].forEach(freq => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(freq, now);
                g.gain.setValueAtTime(0.09, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.36);
            });
        },
        // ブルースクリーン（BSOD）フリーズ「ブーーーーッ！」＋再起動チャイム
        playBSODBuzz() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const buzz = ac.createOscillator();
            const bg = ac.createGain();
            buzz.type = 'sawtooth';
            buzz.frequency.setValueAtTime(110, now);
            buzz.frequency.setValueAtTime(108, now + 0.18);
            const lp = ac.createBiquadFilter();
            lp.type = 'lowpass'; lp.frequency.value = 1100;
            bg.gain.setValueAtTime(0.22, now);
            bg.gain.setValueAtTime(0.22, now + 0.48);
            bg.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
            buzz.connect(lp); lp.connect(bg); bg.connect(ac.destination);
            buzz.start(now); buzz.stop(now + 0.64);

            // 再起動爆発
            [523.25, 659.25, 783.99].forEach((f, i) => {
                const r = ac.createOscillator();
                const rg = ac.createGain();
                r.type = 'triangle';
                r.frequency.setValueAtTime(f, now + 0.56 + i * 0.04);
                rg.gain.setValueAtTime(0.14, now + 0.56 + i * 0.04);
                rg.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
                r.connect(rg); rg.connect(ac.destination);
                r.start(now + 0.56 + i * 0.04); r.stop(now + 0.90);
            });
        },
        // フラッシュホラー式ジャンプスケア音（静寂からの急激な絶叫ノイズ＋重低音顎咬み砕き！）
        playJumpscareHorror() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;

            // 1. 偽の無邪気なクリック（油断させる一瞬の静けさ）
            const click = ac.createOscillator();
            const cg = ac.createGain();
            click.type = 'sine';
            click.frequency.setValueAtTime(780, now);
            cg.gain.setValueAtTime(0.10, now);
            cg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            click.connect(cg); cg.connect(ac.destination);
            click.start(now); click.stop(now + 0.07);

            // 2. 0.16秒後：急激な不協和ホラースクリーム＋砂嵐絶叫
            const scareT = now + 0.16;
            const freqs = [155.56, 220.0, 622.25, 932.33, 1318.5];
            freqs.forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx % 2 === 0 ? 'sawtooth' : 'square';
                o.frequency.setValueAtTime(f, scareT);
                o.frequency.linearRampToValueAtTime(f * (idx >= 2 ? 1.18 : 0.72), scareT + 0.48);
                g.gain.setValueAtTime(0.001, scareT);
                g.gain.linearRampToValueAtTime(0.085, scareT + 0.012);
                g.gain.exponentialRampToValueAtTime(0.001, scareT + 0.56);
                o.connect(g); g.connect(ac.destination);
                o.start(scareT); o.stop(scareT + 0.58);
            });

            // 荒々しいノイズ絶叫レイヤー
            try {
                const len = Math.floor(ac.sampleRate * 0.45);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    const env = i < 1200 ? i / 1200 : Math.pow(1 - i / len, 0.7);
                    ch[i] = (Math.random() * 2 - 1) * env;
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(1650, scareT);
                bp.frequency.exponentialRampToValueAtTime(480, scareT + 0.44);
                bp.Q.value = 1.1;
                const ng = ac.createGain();
                ng.gain.setValueAtTime(0.28, scareT);
                ng.gain.exponentialRampToValueAtTime(0.001, scareT + 0.46);
                src.connect(bp); bp.connect(ng); ng.connect(ac.destination);
                src.start(scareT); src.stop(scareT + 0.48);
            } catch (_) {}

            // 3. 0.62秒後：顎が閉じる丸呑み重低音「ガブゥッ!!」
            const biteT = now + 0.62;
            const sub = ac.createOscillator();
            const sg = ac.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(140, biteT);
            sub.frequency.exponentialRampToValueAtTime(28, biteT + 0.24);
            sg.gain.setValueAtTime(0.35, biteT);
            sg.gain.exponentialRampToValueAtTime(0.001, biteT + 0.28);
            sub.connect(sg); sg.connect(ac.destination);
            sub.start(biteT); sub.stop(biteT + 0.30);
        }
    };

    // =========================================================================
    // 共通描画ヘルパー：Win98風エラー窓・マウスカーソル・ゴミ箱・リアルホラー顔
    // =========================================================================
    function drawWin98Box(ctx, x, y, w, h, titleText, leakMode, titleColor) {
        ctx.save();
        // 立体グレー外枠
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(x, y, w, h);
        // ハイライト（上・左）
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + h - 1); ctx.lineTo(x + 1, y + 1); ctx.lineTo(x + w - 1, y + 1);
        ctx.stroke();
        // シャドウ（下・右）
        ctx.strokeStyle = '#404040';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w - 1, y + 1); ctx.lineTo(x + w - 1, y + h - 1); ctx.lineTo(x + 1, y + h - 1);
        ctx.stroke();

        // タイトルバー
        const barCol = titleColor || (leakMode ? '#991b1b' : '#000080');
        ctx.fillStyle = barCol;
        ctx.fillRect(x + 4, y + 4, w - 8, 17);

        // タイトル文字
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "Courier New", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(titleText || 'ERROR_98.EXE', x + 8, y + 13, w - 34);

        // 右上の [×] ボタン
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(x + w - 20, y + 6, 13, 13);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + w - 17, y + 9); ctx.lineTo(x + w - 10, y + 16);
        ctx.moveTo(x + w - 10, y + 9); ctx.lineTo(x + w - 17, y + 16);
        ctx.stroke();
        ctx.restore();
    }

    function drawMouseCursor(ctx, x, y, scale, rot, tint) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.scale(scale || 1, scale || 1);
        ctx.fillStyle = tint || '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 26);
        ctx.lineTo(7, 20);
        ctx.lineTo(12, 30);
        ctx.lineTo(16, 28);
        ctx.lineTo(11, 18);
        ctx.lineTo(19, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function drawRecycleBin(ctx, x, y, scale, openAngle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        // 本体バケツ
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-22, -48);
        ctx.lineTo(22, -48);
        ctx.lineTo(16, 0);
        ctx.lineTo(-16, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 縦リブ線
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        [-8, 0, 8].forEach(lx => {
            ctx.beginPath();
            ctx.moveTo(lx, -40); ctx.lineTo(lx * 0.72, -8);
            ctx.stroke();
        });
        // 緑のリサイクルマーク風三角
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -34); ctx.lineTo(9, -18); ctx.lineTo(-9, -18); ctx.closePath();
        ctx.stroke();

        // 蓋
        ctx.save();
        ctx.translate(-22, -49);
        ctx.rotate(-(openAngle || 0));
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-2, -6, 48, 7);
        ctx.strokeRect(-2, -6, 48, 7);
        ctx.restore();
        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // ★ 禁忌ポップアップ『見てはいけない顔』：画面いっぱいリアル・フラッシュホラー顔 ★
    // -------------------------------------------------------------------------
    function drawRealisticHorrorFace(ctx, vw, vh, f, jawOpenRatio, zoomScale, jitterX, jitterY, isChomping) {
        const cx = vw * 0.5 + jitterX;
        const cy = vh * 0.46 + jitterY;

        ctx.save();
        // 画面全体を不気味な暗黒で塗りつぶす
        ctx.fillStyle = isChomping ? '#180004' : '#050304';
        ctx.fillRect(0, 0, vw, vh);

        // 背後の激しい赤黒いCRT歪みオーラ
        const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 460);
        bgGrad.addColorStop(0, isChomping ? 'rgba(153, 27, 27, 0.85)' : 'rgba(69, 10, 10, 0.58)');
        bgGrad.addColorStop(0.55, 'rgba(20, 4, 8, 0.90)');
        bgGrad.addColorStop(1, '#000000');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, vw, vh);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(zoomScale, zoomScale);

        // 色収差グリッチ（一瞬だけ赤とシアンのズレた顔シルエットを背後に走らせる）
        if (f % 3 === 0 || isChomping) {
            ctx.save();
            ctx.globalAlpha = 0.25;
            ctx.fillStyle = '#ff0033';
            ctx.beginPath(); ctx.ellipse(-10, -8, 196, 240, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#00e5ff';
            ctx.beginPath(); ctx.ellipse(10, 6, 196, 240, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // 1. 闇から浮かび上がる青白いリアル骨格ベース輪郭（首〜額〜頬骨）
        const jawDrop = jawOpenRatio * 120;
        const skinGrad = ctx.createRadialGradient(0, -68, 18, 0, 15, 255);
        skinGrad.addColorStop(0, '#ded7cc');
        skinGrad.addColorStop(0.32, '#b9afa2');
        skinGrad.addColorStop(0.62, '#695d57');
        skinGrad.addColorStop(0.86, '#261d1e');
        skinGrad.addColorStop(1, 'rgba(5, 3, 4, 0)');

        ctx.fillStyle = skinGrad;
        ctx.beginPath();
        ctx.moveTo(-175, -165);
        ctx.quadraticCurveTo(-185, -245, 0, -252);
        ctx.quadraticCurveTo(185, -245, 175, -165);
        ctx.bezierCurveTo(192, -45, 182, 60 + jawDrop * 0.65, 118, 165 + jawDrop);
        ctx.quadraticCurveTo(0, 215 + jawDrop * 1.12, -118, 165 + jawDrop);
        ctx.bezierCurveTo(-182, 60 + jawDrop * 0.65, -192, -45, -175, -165);
        ctx.closePath();
        ctx.fill();

        // 不気味な肌の陰影ムラ（リアルな写真調の凹凸表現）
        const blotches = [
            { x: -115, y: 12, rx: 46, ry: 82, a: 0.34 },
            { x: 115,  y: 12, rx: 46, ry: 82, a: 0.34 },
            { x: 0,    y: -175, rx: 125, ry: 38, a: 0.28 },
            { x: -64,  y: -125, rx: 52, ry: 22, a: 0.22 },
            { x: 64,   y: -125, rx: 52, ry: 22, a: 0.22 }
        ];
        blotches.forEach(bl => {
            const g = ctx.createRadialGradient(bl.x, bl.y, 4, bl.x, bl.y, Math.max(bl.rx, bl.ry));
            g.addColorStop(0, `rgba(24, 16, 18, ${bl.a})`);
            g.addColorStop(1, 'rgba(24, 16, 18, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(bl.x, bl.y, bl.rx, bl.ry, 0, 0, Math.PI * 2);
            ctx.fill();
        });

        // 額の深いシワ・眉間の皺
        ctx.strokeStyle = 'rgba(32, 20, 22, 0.62)';
        ctx.lineWidth = 3.2;
        [-148, -130, -112].forEach((wy, idx) => {
            ctx.beginPath();
            ctx.moveTo(-90 + idx * 8, wy);
            ctx.quadraticCurveTo(0, wy + 12, 90 - idx * 8, wy);
            ctx.stroke();
        });
        // 眉間の立てジワ
        ctx.lineWidth = 4.0;
        ctx.beginPath();
        ctx.moveTo(-14, -108); ctx.quadraticCurveTo(-8, -76, -18, -56);
        ctx.moveTo(14, -108);  ctx.quadraticCurveTo(8, -76, 18, -56);
        ctx.stroke();

        // 2. 深く落ち窪んだ両眼窩（不気味なクマと陥没シャドウ）
        const eyeSpecs = [
            { x: -72, y: -56, rx: 49, ry: 37, rot: -0.08, pupilShift: -2 },
            { x: 74,  y: -52, rx: 52, ry: 40, rot: 0.11,  pupilShift: 3 }
        ];
        eyeSpecs.forEach(es => {
            // 眼窩陥没シャドウ
            const sockG = ctx.createRadialGradient(es.x, es.y, 12, es.x, es.y, es.rx * 1.48);
            sockG.addColorStop(0, '#090406');
            sockG.addColorStop(0.65, 'rgba(30, 12, 16, 0.88)');
            sockG.addColorStop(1, 'rgba(30, 12, 16, 0)');
            ctx.fillStyle = sockG;
            ctx.beginPath();
            ctx.ellipse(es.x, es.y + 4, es.rx * 1.45, es.ry * 1.55, es.rot, 0, Math.PI * 2);
            ctx.fill();

            // 充血した生々しい白目（見開かれた狂気の目）
            ctx.save();
            ctx.translate(es.x, es.y);
            ctx.rotate(es.rot);

            const scleraG = ctx.createRadialGradient(0, 0, es.rx * 0.28, 0, 0, es.rx);
            scleraG.addColorStop(0, '#f4efe8');
            scleraG.addColorStop(0.68, '#ddd0c6');
            scleraG.addColorStop(1, '#9e3232');
            ctx.fillStyle = scleraG;
            ctx.beginPath();
            ctx.ellipse(0, 0, es.rx * 0.88, es.ry * 0.86, 0, 0, Math.PI * 2);
            ctx.fill();

            // 毛細血管（リアルな充血脈）
            ctx.strokeStyle = 'rgba(153, 27, 27, 0.72)';
            ctx.lineWidth = 1.4;
            for (let v = 0; v < 8; v++) {
                const ang = (v / 8) * Math.PI * 2 + 0.2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * es.rx * 0.86, Math.sin(ang) * es.ry * 0.82);
                ctx.quadraticCurveTo(
                    Math.cos(ang + 0.12) * es.rx * 0.56,
                    Math.sin(ang - 0.10) * es.ry * 0.54,
                    Math.cos(ang) * es.rx * 0.34,
                    Math.sin(ang) * es.ry * 0.34
                );
                ctx.stroke();
            }

            // 虹彩（薄く濁った不気味な灰琥珀色）＋極小の黒瞳孔！
            const irX = es.pupilShift + Math.sin(f * 1.9) * 1.5;
            const irY = Math.cos(f * 2.1) * 1.5;
            const irR = 17.5;
            const irisG = ctx.createRadialGradient(irX, irY, 3, irX, irY, irR);
            irisG.addColorStop(0, '#000000');
            irisG.addColorStop(0.28, '#1a110e');
            irisG.addColorStop(0.55, '#9d9581');
            irisG.addColorStop(0.86, '#574e42');
            irisG.addColorStop(1, '#120d0d');
            ctx.fillStyle = irisG;
            ctx.beginPath();
            ctx.arc(irX, irY, irR, 0, Math.PI * 2);
            ctx.fill();

            // 異常に縮んだ狂気の針穴瞳孔
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(irX, irY, 5.0, 0, Math.PI * 2);
            ctx.fill();

            // わずかなモニター反射光
            ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            ctx.beginPath();
            ctx.arc(irX - 5, irY - 5, 2.8, 0, Math.PI * 2);
            ctx.fill();

            // 上下まぶたの濃い淵取り
            ctx.strokeStyle = '#18080a';
            ctx.lineWidth = 4.6;
            ctx.beginPath();
            ctx.ellipse(0, 0, es.rx * 0.90, es.ry * 0.88, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.restore();
        });

        // 3. げっそりしたリアルな鼻筋と暗い鼻孔
        const noseG = ctx.createLinearGradient(-22, -45, 22, 26);
        noseG.addColorStop(0, 'rgba(30, 18, 18, 0.65)');
        noseG.addColorStop(0.45, 'rgba(235, 228, 218, 0.45)');
        noseG.addColorStop(1, 'rgba(26, 15, 16, 0.72)');
        ctx.fillStyle = noseG;
        ctx.beginPath();
        ctx.moveTo(-14, -44); ctx.lineTo(14, -44); ctx.lineTo(28, 22); ctx.lineTo(-28, 22);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#080304';
        ctx.beginPath();
        ctx.ellipse(-13, 18, 10, 6.5, -0.35, 0, Math.PI * 2);
        ctx.ellipse(13, 18, 10, 6.5, 0.35, 0, Math.PI * 2);
        ctx.fill();

        // 4. 異常に裂け広がる捕食口（敵を丸呑みする深淵！）
        const mCenterY = 74 + jawOpenRatio * 48;
        const mRx = 114 + jawOpenRatio * 34;
        const mRy = isChomping ? 12 : (38 + jawOpenRatio * 102);

        // 口周りの張り詰めたシワと暗い頬の陰
        ctx.strokeStyle = 'rgba(42, 16, 20, 0.78)';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-132, 34); ctx.quadraticCurveTo(-158, mCenterY, -118, mCenterY + mRy + 12);
        ctx.moveTo(132, 34);  ctx.quadraticCurveTo(158, mCenterY, 118, mCenterY + mRy + 12);
        ctx.stroke();

        // 外唇リム（不気味な赤黒く干からびた唇）
        ctx.fillStyle = '#381216';
        ctx.beginPath();
        ctx.ellipse(0, mCenterY, mRx + 14, mRy + 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // 咽頭の無限の闇（敵を吸い込む渦！）
        const mawG = ctx.createRadialGradient(0, mCenterY, 8, 0, mCenterY, Math.max(mRx, mRy));
        mawG.addColorStop(0, '#000000');
        mawG.addColorStop(0.65, '#120205');
        mawG.addColorStop(1, '#4a0d16');
        ctx.fillStyle = mawG;
        ctx.beginPath();
        ctx.ellipse(0, mCenterY, mRx, mRy, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!isChomping && mRy > 28) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, mCenterY, mRx, mRy, 0, 0, Math.PI * 2);
            ctx.clip();

            // 深淵へ吸い込むスピード線＆暗い繊維スジ
            ctx.strokeStyle = 'rgba(185, 28, 28, 0.45)';
            ctx.lineWidth = 2.6;
            for (let s = 0; s < 14; s++) {
                const ang = (s / 14) * Math.PI * 2 + f * 0.14;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * mRx * 1.1, mCenterY + Math.sin(ang) * mRy * 1.1);
                ctx.lineTo(Math.cos(ang) * 14, mCenterY + Math.sin(ang) * 10);
                ctx.stroke();
            }

            // 顎の奥に引きずり込まれていく敵の暗い人型シルエット演出！
            const pullProg = Math.min(1, jawOpenRatio);
            const victimScale = Math.max(0.18, 0.95 - pullProg * 0.72);
            ctx.save();
            ctx.translate(0, mCenterY + 6);
            ctx.scale(victimScale, victimScale);
            ctx.rotate(Math.sin(f * 1.2) * 0.25);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.beginPath(); ctx.arc(0, -34, 16, 0, Math.PI * 2); ctx.fill();
            ctx.fillRect(-18, -16, 36, 52);
            ctx.restore();

            // 不揃いで生々しい上下の歯列（黄ばんだ牙状リアル歯）
            const topToothCount = 12;
            for (let ti = 0; ti < topToothCount; ti++) {
                const r = (ti / (topToothCount - 1)) * 2 - 1;
                const tx = r * (mRx * 0.88);
                const archY = mCenterY - mRy * Math.sqrt(Math.max(0, 1 - r * r * 0.72));
                const th = 22 + ((ti * 7) % 13) + jawOpenRatio * 12;
                const tw = 16;
                const tG = ctx.createLinearGradient(tx, archY, tx, archY + th);
                tG.addColorStop(0, '#5c4b3a');
                tG.addColorStop(0.3, '#e3dcc7');
                tG.addColorStop(1, '#c4b89c');
                ctx.fillStyle = tG;
                ctx.beginPath();
                ctx.moveTo(tx - tw * 0.5, archY - 4);
                ctx.lineTo(tx + tw * 0.5, archY - 4);
                ctx.lineTo(tx + (ti % 2 === 0 ? 3 : -2), archY + th);
                ctx.closePath();
                ctx.fill();
            }

            const botToothCount = 11;
            for (let bi = 0; bi < botToothCount; bi++) {
                const r = (bi / (botToothCount - 1)) * 2 - 1;
                const bx = r * (mRx * 0.84);
                const archY = mCenterY + mRy * Math.sqrt(Math.max(0, 1 - r * r * 0.75));
                const bh = 20 + ((bi * 5) % 11) + jawOpenRatio * 10;
                const bw = 16;
                const bG = ctx.createLinearGradient(bx, archY, bx, archY - bh);
                bG.addColorStop(0, '#5c4b3a');
                bG.addColorStop(0.35, '#ded6c0');
                bG.addColorStop(1, '#bfb397');
                ctx.fillStyle = bG;
                ctx.beginPath();
                ctx.moveTo(bx - bw * 0.5, archY + 4);
                ctx.lineTo(bx + bw * 0.5, archY + 4);
                ctx.lineTo(bx + (bi % 2 === 0 ? -2 : 3), archY - bh);
                ctx.closePath();
                ctx.fill();
            }

            // 口角に引き攣って伸びる赤い腱スジ
            ctx.strokeStyle = '#6b1822';
            ctx.lineWidth = 4;
            [-1, 1].forEach(side => {
                for (let st = -1; st <= 1; st++) {
                    ctx.beginPath();
                    ctx.moveTo(side * (mRx * 0.92), mCenterY - mRy * 0.35 + st * 14);
                    ctx.quadraticCurveTo(side * (mRx * 0.68), mCenterY, side * (mRx * 0.92), mCenterY + mRy * 0.35 + st * 14);
                    ctx.stroke();
                }
            });

            ctx.restore();
        } else if (isChomping) {
            // 咬み砕き！真っ黒な割れ目から歯がギチッと噛み合う！
            ctx.strokeStyle = '#e3dcc7';
            ctx.lineWidth = 6;
            ctx.beginPath();
            for (let z = -mRx; z <= mRx; z += 18) {
                ctx.moveTo(z, mCenterY - 10);
                ctx.lineTo(z + 9, mCenterY + 10);
            }
            ctx.stroke();
        }

        ctx.restore();

        // 画面上部の不気味なレトロCRT走査線＆警告エラーバー
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        for (let sy = 0; sy < vh; sy += 6) {
            ctx.fillRect(0, sy, vw, 2);
        }

        if (isChomping) {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.38)';
            ctx.fillRect(0, 0, vw, vh);
            drawWin98Box(ctx, vw * 0.5 - 195, vh * 0.5 - 42, 390, 84, 'FATAL_SWALLOW.EXE', true, '#7f1d1d');
            ctx.fillStyle = '#09090b';
            ctx.font = '900 18px "Courier New", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('対象データは捕食されました。', vw * 0.5, vh * 0.5 + 12);
        } else {
            ctx.fillStyle = '#ff1e42';
            ctx.font = '900 22px "Courier New", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(f % 4 < 2 ? '⚠ ERR: 見てはいけない顔.EXE [捕食中]' : '0xDEADBEEF // DO NOT LOOK BACK', vw * 0.5, 36);
        }

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'error98',
        name: 'エラー98',
        title: '💻 暴走レトロPC',
        type: 'tricky',
        rawTypeLabel: '無機物・エラー暴走＆2種超必殺型',
        color: '#3b82f6',
        subColor: '#ef4444',
        cardColorClass: 'text-blue-400',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（カウンター/余裕勝利）で解放',
        rumorHint: '中盤以降の激戦でカウンターヒットを2回以上決めるか、残HP70%以上の余裕で勝利すると、致命的なシステム異常が強制起動するらしい…（チャレンジ16戦目以降）',
        desc: 'エラー窓増殖・BSOD・HP30%ホラー超必殺',
        summary: '浮遊エラー窓と巨大マウスカーソルで暴れ回るPC怪人。HP50%以下で赤タイトル暴走覚醒（1.12倍）。さらにHP30%以下で超必殺を撃つとフラッシュホラー式の『見てはいけない顔』が画面いっぱいに襲来し敵を丸呑み（高火力460）！',

        headRx: 20,
        headRy: 21,
        portraitScale: 0.62,
        portraitOffsetX: 0,

        stats: {
            hp: 1100,
            atk: 1.10,
            speed: 6.3,
            mtr: 1.12,
            jumpVy: -17.1,
            hpStep: 80,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'ポップアップ連打',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 176,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.5, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'カーソル連続クリック',
                attr: 'high',
                damage: 56,
                range: 188,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '警告ビープ突き',
                attr: 'mid',
                damage: 82,
                range: 206,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '致命的ダイアログ撃',
                attr: 'mid',
                damage: 126,
                range: 222,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'エラー窓カスケード',
                cmd: '強',
                attr: 'high',
                damage: 116,
                range: 245,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.0, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ドラッグ＆Delete',
                cmd: '→＋強',
                attr: 'mid',
                damage: 132,
                range: 264,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 15.2, hitstun: 24, pushback: 22,
                knockdown: true
            },
            lowHeavy: {
                name: 'ゴミ箱シュレッダー',
                cmd: '↓＋強',
                attr: 'low',
                damage: 120,
                range: 278,
                startup: 9, active: 9, recovery: 16,
                lungeSpeed: 1.0, hitstun: 25, pushback: 15,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '強制終了ダイアログ',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 152,
                range: 272,
                startup: 11, active: 12, recovery: 13,
                lungeSpeed: 2.0, hitstun: 28, pushback: 24,
                knockdown: true,
                suppressMeleeHit: true
            },
            super: {
                name: '強制BSOD ／ 見てはいけない顔(HP30%↓)',
                cmd: '超必殺ボタン（HP30%以下でホラー強化!）',
                attr: 'super',
                damage: 340,
                range: 500,
                startup: 5, active: 44, recovery: 16,
                lungeSpeed: 0, hitstun: 44, pushback: 34,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        /**
         * 単一顔描画：クラシックダイアログ窓内部のアイコン＆顔表情
         * HP30%以下時は不気味な血走った目玉アイコンがチラつく！
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const leak = isLeakMode(fighter);
            const horror = isHorrorSuperReady(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            // 窓型フェースフレーム
            const titleCol = horror ? '#450a0a' : (leak ? '#991b1b' : '#000080');
            drawWin98Box(ctx, -25, -24, 50, 46, horror ? '⚠!!' : (leak ? 'ERR!' : '98.EXE'), leak, titleCol);

            // 中央アイコン顔（単一パス）
            if (isDead) {
                // シャットダウン灰色砂嵐顔
                ctx.fillStyle = '#09090b';
                ctx.fillRect(-19, -2, 38, 19);
                ctx.fillStyle = '#94a3b8';
                ctx.font = 'bold 9px "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('OFF', 0, 10);
            } else if (horror && (Math.floor(t / 16) % 3 === 0 || isAtk)) {
                // HP30%以下：窓の奥から不気味な「見開いたリアルな目」が覗き込む！
                ctx.fillStyle = '#090204';
                ctx.fillRect(-19, -3, 38, 20);
                [-9, 9].forEach(ex => {
                    ctx.fillStyle = '#f1eae0';
                    ctx.beginPath(); ctx.ellipse(ex, 7, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#991b1b';
                    ctx.beginPath(); ctx.arc(ex, 7, 3.8, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#000000';
                    ctx.beginPath(); ctx.arc(ex, 7, 1.5, 0, Math.PI * 2); ctx.fill();
                });
            } else if (isHurt) {
                // 警告 [!] マークがバグ点滅
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(0, 7, 10, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(-4, 3); ctx.lineTo(4, 11);
                ctx.moveTo(4, 3); ctx.lineTo(-4, 11);
                ctx.stroke();
            } else {
                // 通常：黄色い警告三角 or 怒り顔 [×] ＆ >:(
                ctx.fillStyle = leak ? '#ef4444' : '#facc15';
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(0, -4); ctx.lineTo(13, 17); ctx.lineTo(-13, 17); ctx.closePath();
                ctx.fill(); ctx.stroke();

                ctx.fillStyle = '#09090b';
                ctx.font = '900 12px "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(isAtk ? '×' : '!', 0, 12);
            }

            ctx.restore();
        },

        /**
         * 本体描画：宙に浮く立体エラーダイアログ本体＋浮遊マウスカーソル手2本
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const leak = isLeakMode(fighter);
            const horror = isHorrorSuperReady(fighter);
            const isDead = (pose === 'ko');

            ctx.save();
            const hoverY = isDead ? 0 : Math.sin(t * 0.11) * 7;

            if (isDead) {
                ctx.translate(0, -14);
                ctx.rotate(-Math.PI * 0.45);
                ctx.translate(0, 62);
            }

            // メモリリーク暴走中：背後にズレて増殖するエラー窓残像！
            if (leak && !isDead) {
                for (let g = 3; g >= 1; g--) {
                    ctx.save();
                    ctx.globalAlpha = 0.25 + (3 - g) * 0.1;
                    drawWin98Box(
                        ctx,
                        -46 - g * 11,
                        -146 - g * 10 + hoverY,
                        92, 92,
                        horror ? 'FATAL_FACE.EXE' : 'ERROR_98.EXE',
                        true
                    );
                    ctx.restore();
                }
            }

            // メイン浮遊ボディ（立体エラーウィンドウ＋下部のOKボタン等）
            const bodyY = -142 + (pose === 'crouch' ? 24 : 0) + hoverY;
            drawWin98Box(
                ctx, -46, bodyY, 92, 94,
                horror ? '⚠ 禁忌ﾌｧｲﾙ解放!' : (leak ? 'FATAL_ERROR!' : 'ERROR_98.EXE'),
                leak,
                horror ? '#450a0a' : (leak ? '#991b1b' : '#000080')
            );

            // ダイアログ内の警告メッセージ＆立体OKボタン
            ctx.fillStyle = '#09090b';
            ctx.font = 'bold 9.5px "Courier New", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(horror ? '見てはいけません' : (leak ? 'ﾒﾓﾘ不足:暴走中' : '致命的なエラー'), 0, bodyY + 64);

            // OK / キャンセルボタン装飾
            ctx.fillStyle = '#c0c0c0';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.4;
            ctx.fillRect(-34, bodyY + 70, 32, 16);
            ctx.strokeRect(-34, bodyY + 70, 32, 16);
            ctx.fillRect(2, bodyY + 70, 32, 16);
            ctx.strokeRect(2, bodyY + 70, 32, 16);
            ctx.fillStyle = '#09090b';
            ctx.font = 'bold 9px "Courier New", sans-serif';
            ctx.fillText('OK', -18, bodyY + 81);
            ctx.fillText('無視', 18, bodyY + 81);

            // 顔接続（上部窓の内部に1回だけ単一描画）
            state.drawFace(ctx, { x: 0, y: bodyY + 56, scale: 0.68 });

            // 2つの浮遊白いマウスカーソル（腕代わり！）
            let lCurX = -56, lCurY = bodyY + 48 + Math.sin(t * 0.14) * 6;
            let rCurX = 52,  rCurY = bodyY + 44 + Math.cos(t * 0.14) * 6;
            let rScale = 1.15;
            let rRot = -0.35;

            if (pose === 'attack') {
                if (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy') {
                    rCurX = 68 + (af >= 3 && af <= 14 ? 32 : 0);
                    rRot = -0.85;
                    rScale = 1.38;
                } else if (vr === 'fwdHeavy') {
                    // 巨大な範囲選択ドラッグ枠＆ [Delete] キー突進！
                    ctx.save();
                    ctx.strokeStyle = '#38bdf8';
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
                    ctx.lineWidth = 2.0;
                    ctx.setLineDash([6, 4]);
                    ctx.fillRect(20, bodyY - 8, 96, 114);
                    ctx.strokeRect(20, bodyY - 8, 96, 114);
                    ctx.setLineDash([]);
                    ctx.fillStyle = '#e2e8f0';
                    ctx.strokeStyle = '#09090b';
                    ctx.lineWidth = 1.6;
                    ctx.fillRect(46, bodyY + 34, 52, 26);
                    ctx.strokeRect(46, bodyY + 34, 52, 26);
                    ctx.fillStyle = '#ef4444';
                    ctx.font = '900 12px "Courier New", sans-serif';
                    ctx.fillText('Delete', 72, bodyY + 51);
                    ctx.restore();
                    rCurX = 114; rCurY = bodyY + 96; rScale = 1.55;
                }
            }

            drawMouseCursor(ctx, lCurX, lCurY, 1.05, 0.25, '#ffffff');
            drawMouseCursor(ctx, rCurX, rCurY, rScale, rRot, horror ? '#fda4af' : '#ffffff');

            // ガード時：[アクセスが拒否されました] ポップアップ盾
            if (!isDead && fs === 'guard') {
                drawWin98Box(ctx, 26, bodyY - 12, 76, 108, 'ACCESS DENIED', true, '#991b1b');
                ctx.fillStyle = '#09090b';
                ctx.font = 'bold 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('アクセスが', 64, bodyY + 42);
                ctx.fillText('拒否されました', 64, bodyY + 56);
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(64, bodyY + 76, 11, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(57, bodyY + 74, 14, 4);
            }

            // 地面の浮遊影
            if (!isDead) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                ctx.beginPath(); ctx.ellipse(0, 0, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
            }

            // HP30%以下：ホラー超必殺準備完了バッジ
            if (horror && !isDead) {
                ctx.save();
                ctx.globalAlpha = 0.72 + Math.sin(t * 0.45) * 0.28;
                ctx.fillStyle = '#7f1d1d';
                ctx.strokeStyle = '#fca5a5';
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-52, bodyY - 24, 104, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('⚠ 禁忌超必殺 READY', 0, bodyY - 12);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect, fighter) {
            const leak = (effect.data && effect.data.leak !== undefined) ? effect.data.leak : isLeakMode(fighter);
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 30);

            if (effect.kind === 'errorCascade') {
                // 斜めに残像を引きながら増殖して飛ぶエラー窓
                for (let g = 2; g >= 0; g--) {
                    ctx.save();
                    ctx.globalAlpha = g === 0 ? 1 : (0.35 - g * 0.08);
                    drawWin98Box(ctx, -26 - g * 9, -20 - g * 8, 52, 40, 'ERR!', leak);
                    ctx.fillStyle = '#ef4444';
                    ctx.font = '900 14px "Courier New", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('×', -g * 9, 8 - g * 8);
                    ctx.restore();
                }
            } else if (effect.kind === 'trashShred') {
                const open = f >= 6 && f <= 18 ? 1.25 : 0.05;
                drawRecycleBin(ctx, 0, 0, 1.35, open);
                if (f >= 7 && f <= 18) {
                    // シュレッダー紙片＆データ破片が噴き上がる
                    for (let p = 0; p < 7; p++) {
                        const px = -24 + p * 8;
                        const py = -58 - ((f - 6) * 9 + (p % 3) * 14);
                        ctx.fillStyle = p % 2 === 0 ? '#f8fafc' : '#3b82f6';
                        ctx.fillRect(px, py, 6, 12);
                    }
                }
            } else if (effect.kind === 'forceQuitDialog') {
                const slam = Math.min(1, f / 7);
                const dy = -120 * (1 - slam);
                ctx.save();
                ctx.translate(0, dy);
                drawWin98Box(ctx, -84, -148, 168, 96, '応答していません', true, '#991b1b');
                ctx.fillStyle = '#09090b';
                ctx.font = '900 13px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('この相手は応答していません。', 0, -104);
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(-52, -88, 104, 24);
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 12px "Noto Sans JP", sans-serif';
                ctx.fillText('[ 強制終了 ]', 0, -72);
                ctx.restore();
            } else if (effect.kind === 'bsodSuper') {
                // 通常超必殺（HP > 30%）：強制ブルースクリーン（BSOD）
                const vw = 900, vh = 520;
                const isReboot = f >= 32;
                ctx.save();
                if (!isReboot) {
                    ctx.fillStyle = '#0000aa';
                    ctx.fillRect(0, 0, vw, vh);

                    ctx.fillStyle = '#aaaaaa';
                    ctx.fillRect(vw * 0.5 - 115, 68, 230, 32);
                    ctx.fillStyle = '#0000aa';
                    ctx.font = '900 19px "Courier New", monospace';
                    ctx.textAlign = 'center';
                    ctx.fillText('FATAL ERROR 98', vw * 0.5, 90);

                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 17px "Courier New", "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'left';
                    const lines = [
                        ':(  問題が発生したため、対戦相手を強制終了します。',
                        '*** STOP: 0x0000DEAD (0xBAD0F00D, 0xERROR098, 0xFFFFFFFF)',
                        `メモリダンプ実行中... ${Math.min(100, Math.round((f / 32) * 100))}% 完了`,
                        '続行するには何かキーを押してください（反撃不可）。'
                    ];
                    lines.forEach((ln, idx) => ctx.fillText(ln, 96, 152 + idx * 34));

                    // 降り注ぐエラーコードの嵐
                    ctx.font = 'bold 13px "Courier New", monospace';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
                    for (let c = 0; c < 12; c++) {
                        ctx.fillText('0xDEAD' + ((f * 13 + c * 97) % 9999), 65 + (c * 72) % 760, 320 + ((f * 12 + c * 31) % 160));
                    }
                } else {
                    const fade = Math.max(0, 1 - (f - 32) / Math.max(1, maxL - 32));
                    ctx.globalAlpha = fade;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, vw, vh);
                }
                ctx.restore();
            } else if (effect.kind === 'horrorFaceSuper') {
                // ★ HP <= 30% 超必殺：フラッシュホラー式『見てはいけない顔』（画面いっぱい捕食ジャンプスケア！）
                const vw = 900, vh = 520;
                if (f <= 9) {
                    // 静寂の前振り：無邪気なポップアップを開かせて油断させる
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
                    ctx.fillRect(0, 0, vw, vh);
                    drawWin98Box(ctx, vw * 0.5 - 165, vh * 0.5 - 58, 330, 116, 'image_viewer.exe', false, '#000080');
                    ctx.fillStyle = '#09090b';
                    ctx.font = 'bold 14px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('隠しファイル『face.exe』を開きます...', vw * 0.5, vh * 0.5 - 10);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(vw * 0.5 - 120, vh * 0.5 + 14, 240, 20);
                    ctx.fillStyle = '#000080';
                    const pct = Math.min(1, f / 7);
                    ctx.fillRect(vw * 0.5 - 118, vh * 0.5 + 16, 236 * pct, 16);
                    if (f >= 7) drawMouseCursor(ctx, vw * 0.5 + 12, vh * 0.5 + 22, 1.25, 0, '#ffffff');
                } else if (f <= 37) {
                    // 急襲!! 画面いっぱいのリアルホラー顔が開口しながら敵を引きずり込む！
                    const prog = (f - 9) / 28;
                    const jawOpen = Math.min(1, prog * 1.18);
                    const zoom = 0.94 + prog * 0.34;
                    const jx = (Math.sin(f * 3.7) * 14) * (0.6 + prog * 0.6);
                    const jy = (Math.cos(f * 4.3) * 11) * (0.6 + prog * 0.6);
                    drawRealisticHorrorFace(ctx, vw, vh, f, jawOpen, zoom, jx, jy, false);
                } else if (f <= 45) {
                    // 丸呑み咬砕 (CHOMP!!)
                    const jx = Math.sin(f * 6.5) * 18;
                    const jy = Math.cos(f * 5.2) * 14;
                    drawRealisticHorrorFace(ctx, vw, vh, f, 0.05, 1.28, jx, jy, true);
                } else {
                    // 強制リセット砂嵐＆赤黒爆散
                    const fade = Math.max(0, 1 - (f - 45) / Math.max(1, maxL - 45));
                    ctx.save();
                    ctx.globalAlpha = fade;
                    ctx.fillStyle = '#09090b';
                    ctx.fillRect(0, 0, vw, vh);
                    for (let i = 0; i < 36; i++) {
                        ctx.fillStyle = i % 3 === 0 ? '#ef4444' : (i % 2 === 0 ? '#f8fafc' : '#27272a');
                        ctx.fillRect((i * 113 + f * 47) % vw, (i * 41 + f * 23) % vh, 95, 14);
                    }
                    ctx.restore();
                }
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const leak = isLeakMode(fighter);
            const horror = isHorrorSuperReady(fighter);
            const dir = fighter.facing || 1;

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                pcAudio.playErrorPon(moveKey === 'light2');
            } else if (moveKey === 'heavy') {
                pcAudio.playCascadePong();
                battleCtx.spawnCallout('💻 エラー窓カスケード!!', fighter.x, fighter.y - 200, '#60a5fa');
                const cnt = leak ? 4 : 3;
                for (let i = 0; i < cnt; i++) {
                    battleCtx.spawnProjectile({
                        kind: 'errorCascade',
                        delayFrames: 5 + i * 3,
                        y: fighter.y - 118 + (i % 2 === 0 ? -12 : 12),
                        speed: leak ? 16.0 : 14.0,
                        radius: 34,
                        hitHeight: 112,
                        damage: leak ? 35 : 39,
                        hitLevel: 'high',
                        data: { leak }
                    });
                }
            } else if (moveKey === 'fwdHeavy') {
                pcAudio.playDeleteClick();
                battleCtx.spawnCallout('🖱 ドラッグ＆Delete!!', fighter.x, fighter.y - 205, '#38bdf8');
            } else if (moveKey === 'lowHeavy') {
                pcAudio.playTrashShred();
                const rawDist = opponent ? Math.abs(opponent.x - fighter.x) : 165;
                const clampedDist = Math.max(70, Math.min(270, rawDist));
                const binX = Math.max(battleCtx.STAGE_LEFT + 22, Math.min(battleCtx.STAGE_RIGHT - 22, fighter.x + dir * clampedDist));
                battleCtx.spawnCallout('🗑 ゴミ箱シュレッダー!!', fighter.x, fighter.y - 205, '#94a3b8');

                battleCtx.spawnEffect({
                    kind: 'trashShred',
                    x: binX,
                    y: battleCtx.GROUND_Y,
                    life: 24,
                    facing: dir,
                    data: { leak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 8 && fx.frame <= 15 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            if (Math.abs(opponent.x - fx.x) <= 68 && (battleCtx.GROUND_Y - opponent.y) <= 135) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(10, 9);
                                ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 70, '#e2e8f0', 18);
                                ctx2.resolveHit(opponent, {
                                    name: 'ゴミ箱シュレッダー',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: leak ? 130 : 120,
                                    hitstun: 25,
                                    pushback: 15,
                                    launchVy: -11.5,
                                    meterGain: 19,
                                    hitLevel: 'low',
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                pcAudio.playForceQuit();
                battleCtx.spawnCallout('⚠ 応答していません：強制終了!!', fighter.x, fighter.y - 210, '#f87171');
                const dqX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 45, Math.min(battleCtx.STAGE_RIGHT - 45, fighter.x + dir * Math.min(265, Math.max(90, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 160);

                battleCtx.spawnEffect({
                    kind: 'forceQuitDialog',
                    x: dqX,
                    y: battleCtx.GROUND_Y,
                    life: 26,
                    facing: dir,
                    data: { leak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.hitDone && fx.frame >= 7 && fx.frame <= 15 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            if (Math.abs(opponent.x - fx.x) <= 110) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(14, 12);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, '#ef4444', 22);
                                ctx2.resolveHit(opponent, {
                                    name: '強制終了ダイアログ',
                                    variant: 'special',
                                    baseType: 'special',
                                    damage: leak ? 164 : 152,
                                    hitstun: 28,
                                    pushback: 24,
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
                if (horror) {
                    // ★ HP30%以下：フラッシュホラー式『禁忌・見てはいけない顔』（通常超必殺340より大幅強化→基礎460!!）
                    pcAudio.playJumpscareHorror();
                    if (fighter.moveToast) fighter.moveToast.name = '禁忌・見てはいけない顔!! (捕食超必殺)';
                    battleCtx.spawnCallout('👁⚠ 禁忌ファイル開放…『見てはいけない顔』!!', fighter.x, fighter.y - 235, '#ff1e42');

                    battleCtx.spawnEffect({
                        kind: 'horrorFaceSuper',
                        worldSpace: true,
                        x: 0, y: 0,
                        life: 58,
                        facing: dir,
                        data: { leak: true },
                        onUpdate(fx, ctx2) {
                            // 顔出現中（f:10..37）は相手を中央の口の中へグイグイ吸い込む！
                            if (fx.frame >= 10 && fx.frame <= 37 && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                                opponent.x += (450 - opponent.x) * 0.24;
                                opponent.vx = 0;
                                opponent._swallowedTimer = 6;
                            }
                            if (fx.frame === 10) {
                                ctx2.flashScreen('#ff1e42', 10);
                                ctx2.shakeScreen(18, 15);
                            }
                            const hitFrames = [12, 18, 24, 30, 42];
                            if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                                const isFinal = (fx.frame === 42);
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 26 : 12, isFinal ? 19 : 11);
                                if (isFinal) {
                                    ctx2.flashScreen('#ffffff', 12);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#ff1e42', '#000000', 210, 9, 22);
                                    ctx2.spawnCallout('🦷💥 捕食完了 ― 強制吐出!!', 450, 150, '#ff1e42');
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '禁忌・見てはいけない顔',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 200 : 65, // 計 4×65 + 200 = 460（通常BSOD 340 の約1.35倍！）
                                    hitstun: isFinal ? 46 : 16,
                                    pushback: isFinal ? 36 : 4,
                                    launchVy: isFinal ? -13.5 : -3,
                                    meterGain: 0,
                                    hitLevel: 'mid',
                                    isSuper: isFinal,
                                    isSuperIntermediate: !isFinal,
                                    causesKnockdown: isFinal
                                });
                            }
                        }
                    });
                } else {
                    // 通常超必殺（HP > 30%）：強制ブルースクリーン（BSOD）（基礎340）
                    pcAudio.playBSODBuzz();
                    if (fighter.moveToast) fighter.moveToast.name = '強制ブルースクリーン(BSOD)';
                    battleCtx.flashScreen('#3b82f6', 8);
                    battleCtx.shakeScreen(12, 10);
                    battleCtx.spawnCallout('💻 強制ブルースクリーン (0x0000DEAD)!!', fighter.x, fighter.y - 230, '#93c5fd');

                    battleCtx.spawnEffect({
                        kind: 'bsodSuper',
                        worldSpace: true,
                        x: 0, y: 0,
                        life: 44,
                        facing: dir,
                        data: { leak },
                        onUpdate(fx, ctx2) {
                            const hitFrames = [7, 13, 19, 25, 32];
                            if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                                const isFinal = (fx.frame === 32);
                                fighter.hasHit = true;
                                ctx2.shakeScreen(isFinal ? 20 : 8, isFinal ? 15 : 8);
                                if (isFinal) {
                                    ctx2.flashScreen('#ffffff', 10);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#3b82f6', '#ffffff', 180, 8, 18);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: '強制ブルースクリーン(BSOD)',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 148 : 48, // 計 4×48 + 148 = 340
                                    hitstun: isFinal ? 42 : 14,
                                    pushback: isFinal ? 32 : 5,
                                    launchVy: isFinal ? -12.5 : -3,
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
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            if (battleCtx && battleCtx.isBlocked) {
                pcAudio.playErrorPon(true);
                return;
            }
            const back = -(fighter.facing || 1);
            const cols = ['#3b82f6', '#ef4444', '#c0c0c0'];
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x,
                    y: fighter.y - 105 - (i % 3) * 20,
                    vx: back * (2.4 + (i % 3) * 1.4),
                    vy: -2.0 - (i % 3) * 1.0,
                    color: cols[i % 3],
                    size: 4.0,
                    life: 16
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const leak = isLeakMode(fighter);
            const horror = isHorrorSuperReady(fighter);
            const cs = fighter.customState || (fighter.customState = {});

            const baseAtk = fighter.baseAtkMult || 1.10;
            fighter.atkMult = Number((baseAtk * (leak ? 1.12 : 1.0)).toFixed(3));

            if (cs.wasLeak === undefined) {
                cs.wasLeak = leak;
            } else if (leak && !cs.wasLeak) {
                cs.wasLeak = true;
                pcAudio.playForceQuit();
                battleCtx.flashScreen('#fca5a5', 7);
                battleCtx.spawnCallout('💻⚠ メモリリーク・暴走モード (攻撃力1.12倍)!!', fighter.x, fighter.y - 220, '#fca5a5');
            } else if (!leak && cs.wasLeak) {
                cs.wasLeak = false;
            }

            if (cs.wasHorror === undefined) {
                cs.wasHorror = horror;
            } else if (horror && !cs.wasHorror) {
                cs.wasHorror = true;
                pcAudio.playErrorPon(false);
                battleCtx.spawnCallout('👁⚠ 禁忌超必殺『見てはいけない顔』使用可能!!', fighter.x, fighter.y - 242, '#ff1e42');
            } else if (!horror && cs.wasHorror) {
                cs.wasHorror = false;
            }
        }
    });
})();
