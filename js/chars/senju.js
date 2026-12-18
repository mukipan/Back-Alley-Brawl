'use strict';
/**
 * 2周目（裏チャレンジ）究極隠し乱入ボス：巨像・千手観音（センジュカンノン）(senju)
 * - 解放条件：チャレンジ2周目（裏）STAGE 28『黒龍』にノーダメージで勝利すると降臨する究極隠しボス！
 * - 見た目：黄金の蓮華座に結跏趺坐し、胸前で合掌・腹前で宝珠を抱え、背後に30本以上の黄金の千手と
 *   法輪・聖炎・桃色の蓮・光球・宝剣・三叉戟・金剛杵・宝鈴を掲げ、頭上に十一面宝冠と光背を戴く巨像！
 *   半透明に光る黄金の霊体アームが伸びて戦う！
 * - 固有パッシブ①『不動の慈悲』：巨像の威厳により、弱攻撃（80ダメ未満・非ダウン）ののけぞりを無効化する常時スーパーアーマー！
 * - 固有パッシブ②『阿修羅開眼（HP40%以下ピンチ覚醒）』：半眼が開眼し紅蓮×黄金の千手阿修羅へ変貌（攻撃+15%・ゲージ自動回復・追加雷撃）！
 * - 特殊攻撃＆ド派手技群：
 *   ・弱／連携：本体は合掌したまま黄金の霊体アームが光速百烈張り手！
 *   ・強：六道法具一斉射出（回転黄金法輪＋聖炎弾＋銀刃の宝剣の3WAY神罰弾幕！）
 *   ・→＋強：天罰・巨大霊体掌プレス（相手の頭上から巨大な黄金の掌が落下プレス！）
 *   ・↓＋強：地中蓮華・千手拘束（相手の足元から黄金の蓮と霊手が突き上げ1.4秒拘束！）
 *   ・崩：大慈悲の万手握殺（長距離霊体アームがガードごと鷲掴み＆聖光叩きつけ！）
 *   ・超必殺：奥義・千手百烈掌 ➔ 大合掌プレス（嵐の百烈掌のあと左右から超巨大な両掌が相手を挟み潰す！）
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

    const senjuAudio = {
        // 荘厳な大梵鐘＋神聖和音
        playSacredGong(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = heavy ? [92, 184, 276, 415, 622] : [146, 292, 440, 660];
            freqs.forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i === 0 ? 'sine' : 'triangle';
                o.frequency.setValueAtTime(f, now);
                o.frequency.exponentialRampToValueAtTime(f * 0.96, now + (heavy ? 1.15 : 0.55));
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(i === 0 ? (heavy ? 0.28 : 0.18) : 0.08, now + 0.012);
                g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 1.25 : 0.60));
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + (heavy ? 1.30 : 0.65));
            });
        },
        // 霊体掌・神聖衝撃音
        playPalmThunder(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = heavy ? 'sawtooth' : 'triangle';
            o.frequency.setValueAtTime(heavy ? 210 : 480, now);
            o.frequency.exponentialRampToValueAtTime(heavy ? 36 : 110, now + (heavy ? 0.32 : 0.12));
            g.gain.setValueAtTime(heavy ? 0.28 : 0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.35 : 0.14));
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + (heavy ? 0.38 : 0.16));
        },
        // 大合掌プレスの轟音クラップ！
        playGreatClap() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.35);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const g = ac.createGain();
                g.gain.setValueAtTime(0.32, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                src.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.36);
            } catch (_) {}
            this.playSacredGong(true);
        }
    };

    function isAsuraAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.asuraAwakened);
    }

    // ------------------------------------------------------------------------
    // 高精細・黄金彫刻パーツ描画ヘルパー（参照イラスト準拠）
    // ------------------------------------------------------------------------
    function drawOpenGoldenPalm(ctx, x, y, rot, sc, asura, luminous) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(sc || 1, sc || 1);

        if (luminous) {
            ctx.fillStyle = asura ? 'rgba(251, 146, 60, 0.42)' : 'rgba(254, 240, 138, 0.42)';
            ctx.strokeStyle = asura ? '#fca5a5' : '#fef9c3';
            ctx.lineWidth = 1.6;
        } else {
            const pg = ctx.createLinearGradient(-8, -14, 10, 12);
            pg.addColorStop(0, asura ? '#fed7aa' : '#fef08a');
            pg.addColorStop(0.55, asura ? '#ea580c' : '#d97706');
            pg.addColorStop(1, asura ? '#7f1d1d' : '#713f12');
            ctx.fillStyle = pg;
            ctx.strokeStyle = '#3b1d06';
            ctx.lineWidth = 1.1;
        }

        // 掌（てのひら）
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 9.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // 5本の繊細な指（放射線状に開いた仏手）
        const fingers = [
            { x: -6.5, y: -2, len: 9.5, a: -0.78 },
            { x: -4.2, y: -7.5, len: 12.5, a: -0.25 },
            { x: -0.8, y: -8.8, len: 14.0, a: -0.04 },
            { x:  2.8, y: -8.2, len: 12.8, a:  0.14 },
            { x:  5.8, y: -6.2, len: 10.5, a:  0.34 }
        ];
        fingers.forEach(fg => {
            ctx.save();
            ctx.translate(fg.x, fg.y);
            ctx.rotate(fg.a);
            ctx.beginPath();
            ctx.roundRect(-1.8, -fg.len, 3.6, fg.len + 2, 1.8);
            ctx.fill(); ctx.stroke();
            ctx.restore();
        });

        // 掌中央の「千手眼（慈悲の眼紋）」
        ctx.fillStyle = luminous ? '#ffffff' : (asura ? '#fef08a' : '#78350f');
        ctx.beginPath(); ctx.ellipse(0, 0, 2.8, 1.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = asura ? '#dc2626' : '#fef08a';
        ctx.beginPath(); ctx.arc(0, 0, 1.0, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    }

    function drawDharmaTool(ctx, tool, x, y, angle, scale, asura) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);

        if (tool === 'wheel') {
            // 法輪（黄金のチャクラム）
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.arc(0, 0, 14.2, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8;
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); ctx.stroke();
            }
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
        } else if (tool === 'flame') {
            // 聖炎（燃え上がる宝珠炎）
            const fg = ctx.createRadialGradient(0, -4, 2, 0, -4, 18);
            fg.addColorStop(0, '#ffffff');
            fg.addColorStop(0.45, '#fde047');
            fg.addColorStop(0.8, '#f97316');
            fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.moveTo(0, -20);
            ctx.quadraticCurveTo(13, -6, 8, 8);
            ctx.quadraticCurveTo(0, 13, -8, 8);
            ctx.quadraticCurveTo(-13, -6, 0, -20);
            ctx.closePath(); ctx.fill();
        } else if (tool === 'orb') {
            // 光球（日輪・月輪マニ宝珠）
            const og = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
            og.addColorStop(0, '#ffffff');
            og.addColorStop(0.45, '#fef08a');
            og.addColorStop(0.85, asura ? 'rgba(239, 68, 68, 0.55)' : 'rgba(250, 204, 21, 0.45)');
            og.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = og;
            ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill();
        } else if (tool === 'lotus') {
            // 桃色の蓮の花（画像右上の象徴的アクセント！）
            const cols = ['#f472b6', '#f9a8d4', '#fbcfe8'];
            for (let i = -2; i <= 2; i++) {
                ctx.save();
                ctx.rotate(i * 0.34);
                ctx.fillStyle = cols[Math.abs(i) % cols.length];
                ctx.strokeStyle = '#9d174d'; ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(0, 4);
                ctx.quadraticCurveTo(-6, -6, 0, -16);
                ctx.quadraticCurveTo(6, -6, 0, 4);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.ellipse(0, 2, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
        } else if (tool === 'sword') {
            // 銀刃の宝剣（画像右下の輝く剣！）
            ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.1;
            ctx.fillRect(-2.5, 4, 5, 14); ctx.strokeRect(-2.5, 4, 5, 14);
            ctx.fillRect(-9, 1, 18, 4); ctx.strokeRect(-9, 1, 18, 4);
            const sg = ctx.createLinearGradient(-4, -38, 4, 2);
            sg.addColorStop(0, '#ffffff');
            sg.addColorStop(0.5, '#cbd5e1');
            sg.addColorStop(1, '#64748b');
            ctx.fillStyle = sg; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(-4, 1); ctx.lineTo(-3, -34); ctx.lineTo(0, -44); ctx.lineTo(3, -34); ctx.lineTo(4, 1);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (tool === 'trident') {
            // 黄金の三叉戟（トリシューラ）
            ctx.strokeStyle = '#d97706'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -24); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(0, -14); ctx.lineTo(0, -34);
            ctx.moveTo(-9, -28); ctx.quadraticCurveTo(-9, -14, 0, -14);
            ctx.quadraticCurveTo(9, -14, 9, -28);
            ctx.stroke();
        } else if (tool === 'bell') {
            // 黄金の宝鈴（金剛鈴）
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1.2;
            ctx.fillRect(-2, -16, 4, 10);
            ctx.beginPath();
            ctx.moveTo(-5, -6); ctx.lineTo(5, -6); ctx.lineTo(10, 12); ctx.lineTo(-10, 12);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#78350f';
            ctx.beginPath(); ctx.arc(0, 12, 3.2, 0, Math.PI * 2); ctx.fill();
        } else if (tool === 'vajra') {
            // 金剛杵（ヴァジュラ）
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
            ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            [-1, 1].forEach(dir => {
                ctx.beginPath();
                ctx.moveTo(-5, dir * 10); ctx.quadraticCurveTo(0, dir * 20, 5, dir * 10);
                ctx.stroke();
            });
        }

        ctx.restore();
    }

    // 頭部＆十一面宝冠（本体描画・HUDポートレート・図鑑で完全共通！）
    function drawSenjuHeadAndCrown(ctx, hx, hy, sc, fs, asura, t) {
        const isAtk = (fs === 'attack' || fs === 'special');
        const isHurt = (fs === 'hit' || fs === 'heavyHit');
        const isDead = (fs === 'down' || fs === 'ko');

        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(sc || 1, sc || 1);

        // 1. 首（三道シワ入り黄金彫像ネック）
        const neckG = ctx.createLinearGradient(-10, 8, 10, 26);
        neckG.addColorStop(0, asura ? '#fb923c' : '#fde047');
        neckG.addColorStop(0.55, asura ? '#c2410c' : '#ca8a04');
        neckG.addColorStop(1, '#5c2d0c');
        ctx.fillStyle = neckG;
        ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(-9, 10, 18, 17, 4); ctx.fill(); ctx.stroke();

        // 2. 肩へ垂れ下がる黒髪（画像準拠）
        ctx.fillStyle = '#141418';
        ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.1;
        [-1, 1].forEach(sd => {
            ctx.beginPath();
            ctx.moveTo(sd * 15, -14);
            ctx.quadraticCurveTo(sd * 23, 2, sd * 21, 26);
            ctx.quadraticCurveTo(sd * 15, 22, sd * 14, 6);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        });

        // 3. 福耳（長い耳たぶ＋黄金耳飾り）
        [-1, 1].forEach(sd => {
            ctx.fillStyle = asura ? '#ea580c' : '#eab308';
            ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(sd * 17.5, 2, 3.8, 11.5, sd * 0.08, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(sd * 17.5, 13.5, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });

        // 4. 荘厳な黄金の御顔
        const faceG = ctx.createRadialGradient(-3, -6, 3, 0, 0, 24);
        faceG.addColorStop(0, asura ? '#fed7aa' : '#fef9c3');
        faceG.addColorStop(0.45, asura ? '#f97316' : '#facc15');
        faceG.addColorStop(0.85, asura ? '#b91c1c' : '#a16207');
        faceG.addColorStop(1, '#422006');
        ctx.fillStyle = faceG;
        ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 20.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // 5. 螺髪・生え際
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(0, -6, 17.5, Math.PI * 1.05, Math.PI * 1.95);
        ctx.quadraticCurveTo(0, -14, -17, -6);
        ctx.closePath();
        ctx.fill();

        // 6. 十一面宝冠（額に並ぶ5体の小仏面＋左右脇面＋頂上の阿弥陀如来！）
        ctx.save();
        ctx.translate(0, -17);
        // 黄金の宝冠ベース
        const crownG = ctx.createLinearGradient(-20, -24, 20, 4);
        crownG.addColorStop(0, '#fef08a');
        crownG.addColorStop(0.5, '#eab308');
        crownG.addColorStop(1, '#713f12');
        ctx.fillStyle = crownG;
        ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-19, 2); ctx.lineTo(-21, -11); ctx.lineTo(-10, -19);
        ctx.lineTo(0, -28); ctx.lineTo(10, -19); ctx.lineTo(21, -11); ctx.lineTo(19, 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 頂上の阿弥陀如来（化仏）
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.ellipse(0, -23, 5.2, 6.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#422006';
        ctx.beginPath(); ctx.arc(-1.8, -23.5, 0.7, 0, Math.PI * 2); ctx.arc(1.8, -23.5, 0.7, 0, Math.PI * 2); ctx.fill();

        // 額に沿って並ぶ小仏面（5面）
        [-13, -6.8, 0, 6.8, 13].forEach((mx, idx) => {
            const my = idx === 2 ? -10 : (Math.abs(idx - 2) === 1 ? -8 : -5.5);
            const r = idx === 2 ? 4.4 : 3.5;
            ctx.fillStyle = asura ? '#fb923c' : '#fef08a';
            ctx.strokeStyle = '#422006'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.ellipse(mx, my, r, r * 1.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#422006';
            ctx.fillRect(mx - 1.6, my - 0.5, 1.1, 0.8);
            ctx.fillRect(mx + 0.5, my - 0.5, 1.1, 0.8);
        });
        ctx.restore();

        // 7. 額の白毫（白く輝く神聖な光の粒）
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.arc(0, -9.5, asura ? 2.6 : 2.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 8. 優美なアーチ眉
        ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-11, -5.5); ctx.quadraticCurveTo(-6.5, asura ? -9.5 : -8.5, -2.5, -5.2);
        ctx.moveTo(11, -5.5);  ctx.quadraticCurveTo(6.5, asura ? -9.5 : -8.5, 2.5, -5.2);
        ctx.stroke();

        // 9. 御目（通常：慈悲の半眼 ／ 阿修羅開眼 or 攻撃時：黄金〜紅蓮の神眼発光！）
        const eyeY = -2.2;
        [-6.5, 6.5].forEach(ex => {
            if (isDead) {
                ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(ex - 3.5, eyeY); ctx.quadraticCurveTo(ex, eyeY + 2.2, ex + 3.5, eyeY); ctx.stroke();
            } else if (asura || isAtk) {
                ctx.fillStyle = '#18181b';
                ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = asura ? '#ef4444' : '#fef08a';
                ctx.beginPath(); ctx.arc(ex, eyeY, 2.2, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(ex, eyeY, 1.0, 0, Math.PI * 2); ctx.fill();
            } else if (isHurt) {
                ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(ex - 3.5, eyeY - 1.2); ctx.lineTo(ex + 3.5, eyeY + 1.2); ctx.stroke();
            } else {
                // 穏やかな半眼（仏像特有の慈悲の伏し目）
                ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.7;
                ctx.beginPath();
                ctx.moveTo(ex - 4.2, eyeY - 0.5);
                ctx.quadraticCurveTo(ex, eyeY + 2.5, ex + 4.2, eyeY - 0.5);
                ctx.stroke();
                ctx.fillStyle = '#422006';
                ctx.beginPath(); ctx.arc(ex, eyeY + 0.6, 1.0, 0, Math.PI * 2); ctx.fill();
            }
        });

        // 10. 端正な鼻筋＆慈悲の口元
        ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 4.5); ctx.lineTo(-1.8, 5.2); ctx.stroke();
        ctx.strokeStyle = '#5c2d0c'; ctx.lineWidth = 1.6;
        if (asura && isAtk) {
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath(); ctx.ellipse(0, 11, 5.2, 3.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else {
            ctx.beginPath(); ctx.moveTo(-4.8, 10.5); ctx.quadraticCurveTo(0, 12.8, 4.8, 10.5); ctx.stroke();
        }

        ctx.restore();
    }

    // ------------------------------------------------------------------------
    // オフスクリーンキャッシュ（高密度な巨像ボディ・千手ファン・蓮華座を60FPS描画！）
    // ------------------------------------------------------------------------
    const _statueCache = { normal: null, asura: null };
    const CACHE_W = 460;
    const CACHE_H = 380;
    const CACHE_CX = 230;
    const CACHE_FOOT_Y = 342;

    function buildStatueCache(asura) {
        if (typeof document === 'undefined' || !document.createElement) return null;
        const key = asura ? 'asura' : 'normal';
        if (_statueCache[key]) return _statueCache[key];
        const cv = document.createElement('canvas');
        cv.width = CACHE_W;
        cv.height = CACHE_H;
        const c = cv.getContext('2d');
        if (!c) return null;

        c.save();
        c.translate(CACHE_CX, CACHE_FOOT_Y);

        // 1. 巨大な円形光背（模様入り黄金マンダラ）
        const haloY = -205;
        const haloGrad = c.createRadialGradient(0, haloY, 16, 0, haloY, 118);
        haloGrad.addColorStop(0, asura ? 'rgba(254, 202, 202, 0.92)' : 'rgba(255, 255, 240, 0.94)');
        haloGrad.addColorStop(0.35, asura ? 'rgba(239, 68, 68, 0.65)' : 'rgba(253, 224, 71, 0.72)');
        haloGrad.addColorStop(0.75, asura ? 'rgba(153, 27, 27, 0.30)' : 'rgba(217, 119, 6, 0.30)');
        haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = haloGrad;
        c.beginPath(); c.arc(0, haloY, 118, 0, Math.PI * 2); c.fill();

        // 光背リング＆唐草文様スポーク
        c.strokeStyle = asura ? '#fca5a5' : '#fef08a';
        c.lineWidth = 3.2;
        c.beginPath(); c.arc(0, haloY, 58, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = asura ? '#ef4444' : '#f59e0b';
        c.lineWidth = 2.0;
        c.beginPath(); c.arc(0, haloY, 47, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            c.beginPath();
            c.moveTo(Math.cos(a) * 47, haloY + Math.sin(a) * 47);
            c.lineTo(Math.cos(a) * 58, haloY + Math.sin(a) * 58);
            c.stroke();
        }
        // 十字フレア光条
        const flareG = c.createLinearGradient(-115, haloY, 115, haloY);
        flareG.addColorStop(0, 'rgba(255,255,255,0)');
        flareG.addColorStop(0.5, asura ? 'rgba(254,202,202,0.85)' : 'rgba(255,255,235,0.92)');
        flareG.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = flareG;
        c.fillRect(-115, haloY - 2.2, 230, 4.4);

        // 2. 外周の圧倒的な千手ファン（左右合計28本・2重レイヤー放射配列！）
        const fanOriginY = -148;
        // 外側大輪（18本）
        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < 9; i++) {
                const frac = i / 8; // 0(上) -> 1(下)
                const ang = (-Math.PI * 0.5) + side * (0.28 + frac * 2.15);
                const len = 148 + (i % 2) * 14 - Math.abs(frac - 0.45) * 18;
                const ex = Math.cos(ang) * (len * 0.56);
                const ey = fanOriginY + Math.sin(ang) * (len * 0.52);
                const hx = Math.cos(ang) * len;
                const hy = fanOriginY + Math.sin(ang) * (len * 0.90);

                // 黄金の腕（上腕→前腕）
                H.drawRoundedLimb(c, side * 14, fanOriginY, ex, ey, 7.5, 6.2, asura ? '#9a3412' : '#92400e', '#3b1d06');
                H.drawRoundedLimb(c, ex, ey, hx, hy, 6.2, 4.8, asura ? '#ea580c' : '#d97706', '#3b1d06');
                // 腕輪
                c.fillStyle = '#fde047';
                c.beginPath(); c.arc(ex, ey, 4.2, 0, Math.PI * 2); c.fill();
                // 大きく開いた黄金の掌
                drawOpenGoldenPalm(c, hx, hy, ang + Math.PI * 0.5, 0.96, asura, false);
            }
        }

        // 内側の仏具保持アーム（左右7本ずつ＝14本：画像と同じ仏具配置！）
        const leftTools  = ['wheel', 'flame', 'orb', 'wheel', 'vajra', 'trident', 'vajra'];
        const rightTools = ['lotus', 'wheel', 'orb', 'sword', 'trident', 'vajra', 'bell'];
        [-1, 1].forEach(side => {
            const tools = side < 0 ? leftTools : rightTools;
            tools.forEach((tool, idx) => {
                const frac = idx / (tools.length - 1);
                const ang = (-Math.PI * 0.5) + side * (0.34 + frac * 1.98);
                const len = 104 + (idx % 2) * 10;
                const ex = side * 22 + Math.cos(ang) * (len * 0.48);
                const ey = fanOriginY + 6 + Math.sin(ang) * (len * 0.48);
                const hx = Math.cos(ang) * len;
                const hy = fanOriginY + 6 + Math.sin(ang) * (len * 0.86);

                H.drawRoundedLimb(c, side * 18, fanOriginY + 6, ex, ey, 8.2, 6.8, asura ? '#c2410c' : '#b45309', '#3b1d06');
                H.drawRoundedLimb(c, ex, ey, hx, hy, 6.8, 5.4, asura ? '#f97316' : '#eab308', '#3b1d06');
                drawOpenGoldenPalm(c, hx, hy, ang + Math.PI * 0.5, 0.86, asura, false);
                drawDharmaTool(c, tool, hx + Math.cos(ang) * 10, hy + Math.sin(ang) * 10, ang + Math.PI * 0.5, 0.88, asura);
            });
        });

        // 3. 巨大な黄金の蓮華座（3層重なり立体蓮弁！）
        const lotusY = -44;
        const drawLotusRow = (count, spreadX, baseY, petalW, petalH, flipDown) => {
            for (let i = 0; i < count; i++) {
                const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1..1
                const px = t * spreadX;
                const py = baseY + Math.abs(t) * (flipDown ? -5 : 6);
                const rot = t * (flipDown ? -0.45 : 0.48);
                c.save();
                c.translate(px, py);
                c.rotate(rot);
                const lg = c.createLinearGradient(0, flipDown ? 0 : -petalH, 0, flipDown ? petalH : 0);
                lg.addColorStop(0, asura ? '#fed7aa' : '#fef9c3');
                lg.addColorStop(0.45, asura ? '#f97316' : '#eab308');
                lg.addColorStop(0.85, asura ? '#9a3412' : '#92400e');
                lg.addColorStop(1, '#422006');
                c.fillStyle = lg;
                c.strokeStyle = '#3b1d06'; c.lineWidth = 1.5;
                c.beginPath();
                if (flipDown) {
                    c.moveTo(0, 0);
                    c.quadraticCurveTo(-petalW, petalH * 0.55, 0, petalH);
                    c.quadraticCurveTo(petalW, petalH * 0.55, 0, 0);
                } else {
                    c.moveTo(0, 6);
                    c.quadraticCurveTo(-petalW, -petalH * 0.52, 0, -petalH);
                    c.quadraticCurveTo(petalW, -petalH * 0.52, 0, 6);
                }
                c.closePath(); c.fill(); c.stroke();
                c.restore();
            }
        };
        // 下段の反り花弁
        drawLotusRow(7, 74, lotusY + 8, 17, 24, true);
        // 奥の上向き蓮弁
        drawLotusRow(9, 86, lotusY + 4, 16, 36, false);
        // 手前メイン蓮弁（豪華な重なり）
        drawLotusRow(7, 70, lotusY + 12, 19, 40, false);

        // 4. 結跏趺坐（あぐら）の黄金座像下半身
        const lapY = -66;
        const robeG = c.createLinearGradient(-64, lapY - 24, 64, lapY + 26);
        robeG.addColorStop(0, asura ? '#fed7aa' : '#fef08a');
        robeG.addColorStop(0.5, asura ? '#ea580c' : '#d97706');
        robeG.addColorStop(1, '#5c2d0c');
        c.fillStyle = robeG;
        c.strokeStyle = '#3b1d06'; c.lineWidth = 2.0;
        c.beginPath();
        c.ellipse(0, lapY, 68, 25, 0, 0, Math.PI * 2);
        c.fill(); c.stroke();
        // あぐらの膝と衣の折り皺
        c.strokeStyle = '#5c2d0c'; c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(-58, lapY + 4); c.quadraticCurveTo(-20, lapY - 14, 18, lapY + 6);
        c.moveTo(58, lapY + 4);  c.quadraticCurveTo(18, lapY - 12, -16, lapY + 10);
        c.moveTo(-42, lapY + 14); c.quadraticCurveTo(0, lapY + 22, 42, lapY + 14);
        c.stroke();

        // 5. 黄金の上半身（天衣＋瓔珞ネックレス）
        const torsoG = c.createLinearGradient(-34, -182, 34, -76);
        torsoG.addColorStop(0, asura ? '#fed7aa' : '#fef9c3');
        torsoG.addColorStop(0.5, asura ? '#f97316' : '#eab308');
        torsoG.addColorStop(1, '#78350f');
        c.fillStyle = torsoG;
        c.strokeStyle = '#3b1d06'; c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(-34, -172);
        c.quadraticCurveTo(0, -184, 34, -172);
        c.lineTo(38, -80);
        c.lineTo(-38, -80);
        c.closePath();
        c.fill(); c.stroke();

        // 斜め掛けの黄金天衣（条帛）＆首元の豪華な瓔珞（胸飾り）
        c.fillStyle = asura ? '#b91c1c' : '#b45309';
        c.strokeStyle = '#fef08a'; c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(-32, -172); c.lineTo(-14, -175); c.lineTo(36, -92); c.lineTo(18, -82);
        c.closePath(); c.fill(); c.stroke();

        c.strokeStyle = '#fef08a'; c.lineWidth = 2.4;
        c.beginPath(); c.arc(0, -168, 22, 0.2, Math.PI - 0.2); c.stroke();
        for (let b = -3; b <= 3; b++) {
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(b * 5.2, -148 + Math.abs(b) * -1.4, 2.2, 0, Math.PI * 2); c.fill();
        }

        // 6. 腹前の瞑想手（2本：輝く宝珠を捧げ持つ）
        H.drawRoundedLimb(c, -30, -124, -18, -90, 9, 7, asura ? '#ea580c' : '#eab308', '#3b1d06');
        H.drawRoundedLimb(c,  30, -124,  18, -90, 9, 7, asura ? '#ea580c' : '#eab308', '#3b1d06');
        H.drawRoundedLimb(c, -18, -90, 0, -88, 7, 6, asura ? '#f97316' : '#facc15', '#3b1d06');
        H.drawRoundedLimb(c,  18, -90, 0, -88, 7, 6, asura ? '#f97316' : '#facc15', '#3b1d06');
        // 宝珠（チンターマニ）
        const orbG = c.createRadialGradient(0, -96, 1, 0, -96, 10);
        orbG.addColorStop(0, '#ffffff');
        orbG.addColorStop(0.5, '#fef08a');
        orbG.addColorStop(1, 'rgba(245, 158, 11, 0)');
        c.fillStyle = orbG;
        c.beginPath(); c.arc(0, -96, 10, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fef9c3'; c.strokeStyle = '#78350f'; c.lineWidth = 1.0;
        c.beginPath(); c.moveTo(0, -104); c.quadraticCurveTo(6, -96, 0, -90); c.quadraticCurveTo(-6, -96, 0, -104); c.fill(); c.stroke();

        // 7. 胸前の合掌手（2本：象徴的な祈りのポーズ！）
        H.drawRoundedLimb(c, -32, -162, -26, -126, 10, 8.5, asura ? '#ea580c' : '#eab308', '#3b1d06');
        H.drawRoundedLimb(c, -26, -126, -5, -132, 8.5, 7, asura ? '#f97316' : '#facc15', '#3b1d06');
        H.drawRoundedLimb(c,  32, -162,  26, -126, 10, 8.5, asura ? '#ea580c' : '#eab308', '#3b1d06');
        H.drawRoundedLimb(c,  26, -126,   5, -132, 8.5, 7, asura ? '#f97316' : '#facc15', '#3b1d06');
        // 合わせた両掌
        c.fillStyle = asura ? '#fed7aa' : '#fef08a';
        c.strokeStyle = '#3b1d06'; c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(0, -158);
        c.quadraticCurveTo(9, -142, 6, -124);
        c.lineTo(-6, -124);
        c.quadraticCurveTo(-9, -142, 0, -158);
        c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(0, -158); c.lineTo(0, -124); c.stroke();

        c.restore();
        _statueCache[key] = cv;
        return cv;
    }

    // 半透明に輝く黄金の霊体アーム（画像左下・右中のように伸びる神聖エネルギー腕！）
    function drawLuminousSpiritArm(ctx, sx, sy, ex, ey, hx, hy, palmAngle, scale, asura, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha !== undefined ? alpha : 0.85;
        ctx.strokeStyle = asura ? 'rgba(251, 146, 60, 0.55)' : 'rgba(254, 240, 138, 0.55)';
        ctx.lineWidth = 17 * (scale || 1);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();

        ctx.strokeStyle = asura ? '#fecaca' : '#fefce8';
        ctx.lineWidth = 6.5 * (scale || 1);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();

        drawOpenGoldenPalm(ctx, hx, hy, palmAngle, (scale || 1) * 1.25, asura, true);
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'senju',
        name: '千手観音',
        title: '🙏 究極神罰・巨像菩薩',
        type: 'boss',
        rawTypeLabel: '究極裏ボス・千手霊体＆六道法具',
        color: '#facc15',
        subColor: '#fef08a',
        cardColorClass: 'text-amber-200',
        unlockedByDefault: false,
        unlockTag: '🙏究極隠し乱入',
        unlockHint: '🙏裏STAGE 28『黒龍』にノーダメージ勝利で乱入降臨＆撃破で解放',
        rumorHint: 'チャレンジ2周目（裏）最終STAGE 28の黒龍を、一撃も受けず『ノーダメージ』で撃破した者の前にのみ、路地裏を覆い尽くす黄金の巨像が降臨するらしい…',
        desc: '巨像スーパーアーマー・霊体千手・天罰掌プレス・地中蓮華拘束',
        summary: '裏STAGE 28黒龍ノーダメージ勝利で降臨する究極隠しボス！合掌したまま常時軽打撃アーマーを持ち、霊体百烈張り手・六道法具3WAY・頭上巨大掌プレス・地中蓮華拘束・超必殺『大合掌プレス』で圧倒！HP40%以下で阿修羅開眼！',

        headRx: 19,
        headRy: 22,
        portraitScale: 0.62,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1580,
            atk: 1.26,
            speed: 5.4,
            cpuSpeed: 5.0,
            mtr: 1.22,
            jumpVy: -15.5,
            hpStep: 95,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: '霊体千手・光速張り手',
                cmd: '弱（合掌のまま霊体連撃!）',
                attr: 'high',
                damage: 64,
                range: 220,
                startup: 5, active: 7, recovery: 6,
                lungeSpeed: 1.8, hitstun: 18, pushback: 12
            },
            light2: {
                name: '千手連環・双掌打ち',
                attr: 'mid',
                damage: 72,
                range: 238,
                startup: 5, active: 7, recovery: 7
            },
            light3: {
                name: '喝掌・黄金衝撃波',
                attr: 'mid',
                damage: 108,
                range: 260,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '万手乱打・蓮華飛ばし',
                attr: 'mid',
                damage: 148,
                range: 265,
                startup: 7, active: 9, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '六道法具一斉射出（法輪・聖炎・宝剣）',
                cmd: '強（3WAY神罰弾幕!）',
                attr: 'high',
                damage: 138,
                range: 300,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '天罰・巨大霊体掌プレス',
                cmd: '→＋強（頭上落下・中段衝撃波!）',
                attr: 'mid',
                damage: 152,
                range: 360,
                startup: 11, active: 10, recovery: 14,
                lungeSpeed: 0, hitstun: 28, pushback: 22,
                knockdown: true,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '地中蓮華・千手拘束',
                cmd: '↓＋強（足元奇襲＆1.4秒拘束!）',
                attr: 'low',
                damage: 118,
                range: 320,
                startup: 10, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 26, pushback: 10,
                suppressMeleeHit: true
            },
            special: {
                name: '大慈悲の万手握殺',
                cmd: '崩しボタン（長距離霊手掴み＆聖光粉砕!）',
                attr: 'break',
                damage: 175,
                range: 305,
                startup: 12, active: 12, recovery: 14,
                lungeSpeed: 2.0, hitstun: 30, pushback: 28,
                knockdown: true
            },
            super: {
                name: '奥義・千手百烈掌 ➔ 大合掌プレス',
                cmd: '超必殺ボタン（広範囲・左右大合掌!）',
                attr: 'super',
                damage: 420,
                range: 560,
                startup: 6, active: 48, recovery: 16,
                lungeSpeed: 0, hitstun: 46, pushback: 38,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                asuraAwakened: false,
                lotusRestraintCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -24;
            const asura = isAsuraAwakened(fighter);
            const t = headInfo.animTime || 0;

            // HUDポートレート用：背後に黄金の光背フレアも描いて画像右上のアイコンそっくりに！
            if (headInfo.isPortrait) {
                ctx.save();
                ctx.translate(hx, hy);
                const hg = ctx.createRadialGradient(0, -4, 4, 0, -4, 34);
                hg.addColorStop(0, asura ? 'rgba(254, 202, 202, 0.90)' : 'rgba(254, 249, 195, 0.92)');
                hg.addColorStop(0.55, asura ? 'rgba(239, 68, 68, 0.55)' : 'rgba(234, 179, 8, 0.55)');
                hg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = hg;
                ctx.beginPath(); ctx.arc(0, -4, 34, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = asura ? '#ef4444' : '#fde047';
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(0, -4, 27, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }

            drawSenjuHeadAndCrown(ctx, hx, hy + 4, 0.96, faceState || 'normal', asura, t);
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const asura = isAsuraAwakened(fighter);
            const facingDir = (fighter && fighter.facing) || 1;
            const hoverY = pose === 'ko' ? 18 : (-10 + Math.sin(t * 0.065) * 6);
            const isBlocking = !!(fighter && fighter.isBlocking);

            ctx.save();
            // 巨像スケール（画面に圧倒的な威圧感を与えるサイズ！）
            const giantScale = 0.92;
            ctx.translate(0, hoverY);
            if (pose === 'ko') {
                ctx.globalAlpha = 0.72;
                ctx.translate(0, 26);
                ctx.rotate(-0.22);
            }
            ctx.scale(giantScale, giantScale);

            // 1. 足元の黄金オーラリング＆舞い散る蓮の花びら（画像下部そのままの演出！）
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(0, 6 - hoverY);
                const gRing = ctx.createRadialGradient(0, 0, 12, 0, 0, 128);
                gRing.addColorStop(0, asura ? 'rgba(239, 68, 68, 0.42)' : 'rgba(254, 240, 138, 0.44)');
                gRing.addColorStop(0.65, asura ? 'rgba(249, 115, 22, 0.20)' : 'rgba(234, 179, 8, 0.18)');
                gRing.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = gRing;
                ctx.beginPath(); ctx.ellipse(0, 0, 128, 22, 0, 0, Math.PI * 2); ctx.fill();

                ctx.strokeStyle = asura ? 'rgba(252, 165, 165, 0.78)' : 'rgba(254, 240, 138, 0.78)';
                ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.ellipse(0, 0, 102 + Math.sin(t * 0.1) * 5, 15, 0, 0, Math.PI * 2); ctx.stroke();

                // 宙を舞う蓮の花びら（ピンク×ゴールド）
                for (let p = 0; p < 7; p++) {
                    const ang = t * 0.035 + p * 0.92;
                    const px = Math.cos(ang) * (88 + (p % 3) * 26);
                    const py = -12 - ((t * 1.1 + p * 34) % 190);
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(ang * 1.6);
                    ctx.fillStyle = p % 2 === 0 ? 'rgba(251, 207, 232, 0.85)' : 'rgba(254, 240, 138, 0.85)';
                    ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }
                ctx.restore();
            }

            // 2. 背面でうねり揺れる動的千手ウェーブ（静止キャッシュに生命感を加えるアニメ層）
            if (pose !== 'ko') {
                ctx.save();
                for (let i = 0; i < 6; i++) {
                    const side = i < 3 ? -1 : 1;
                    const idx = i % 3;
                    const wave = Math.sin(t * 0.08 + i * 1.1) * 0.12;
                    const ang = (-Math.PI * 0.5) + side * (0.45 + idx * 0.58) + wave;
                    const len = 172 + (idx % 2) * 14;
                    const hx = Math.cos(ang) * len;
                    const hy = -148 + Math.sin(ang) * (len * 0.92);
                    drawOpenGoldenPalm(ctx, hx, hy, ang + Math.PI * 0.5, 0.88, asura, true);
                }
                ctx.restore();
            }

            // 3. 高精細オフスクリーンキャッシュから巨像本体・千手ファン・仏具・蓮華座を一括転送！
            const cached = buildStatueCache(asura);
            if (cached) {
                ctx.drawImage(cached, -CACHE_CX, -CACHE_FOOT_Y);
            }

            // 4. リアルタイム表情・十一面宝冠（状態・開眼・被弾を毎フレーム反映！）
            state.drawFace(ctx, { x: 0, y: -199, scale: 1.08 });

            // 5. 半透明に輝く黄金の霊体アーム（待機／ガード／攻撃で自在に伸びる！）
            if (pose !== 'ko') {
                if (isBlocking) {
                    // ガード時：無数の霊体掌が前方へ集結し『黄金蓮華バリア』を形成！
                    for (let g = -2; g <= 2; g++) {
                        drawLuminousSpiritArm(ctx, 22, -135 + g * 18, 56, -135 + g * 22, 86, -135 + g * 26, Math.PI * 0.5, 1.05, asura, 0.88);
                    }
                } else if (pose === 'attack') {
                    const ext = (af >= 3 && af <= 18) ? 1 : 0.35;
                    if (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy') {
                        // 百烈張り手：複数の黄金霊体アームが前方に高速ラッシュ！
                        for (let k = 0; k < 4; k++) {
                            const pulse = Math.sin(af * 1.45 + k * 1.6);
                            const rx = 68 + ext * (125 + pulse * 48);
                            const ry = -155 + k * 28 + Math.cos(af * 1.2 + k) * 12;
                            drawLuminousSpiritArm(ctx, 24, -140 + k * 14, rx * 0.55, ry - 8, rx, ry, Math.PI * 0.5, 1.15, asura, 0.92);
                        }
                    } else if (vr === 'special') {
                        // 崩し『大慈悲の万手握殺』：超巨大な黄金霊体アームが前へ大きく伸びて鷲掴み！
                        const reach = 75 + ext * 195;
                        drawLuminousSpiritArm(ctx, 20, -118, reach * 0.52, -108, reach, -118, Math.PI * 0.45, 1.75, asura, 0.95);
                    } else {
                        // 強／天罰／地中蓮華：神力を解き放つ挙手霊体アーム
                        drawLuminousSpiritArm(ctx, 28, -145, 68, -175, 96, -210, 0.15, 1.25, asura, 0.92);
                        drawLuminousSpiritArm(ctx, -28, -145, -68, -175, -96, -210, -0.15, 1.25, asura, 0.92);
                    }
                } else {
                    // 待機時：参照画像と同じように、左下に伸びる霊体アーム＆右中段の挙げた霊体掌がゆらめく！
                    const drift = Math.sin(t * 0.08) * 8;
                    drawLuminousSpiritArm(ctx, 28, -108, 72, -92 + drift * 0.5, 128, -82 + drift, Math.PI * 0.55, 1.18, asura, 0.80);
                    drawLuminousSpiritArm(ctx, -32, -118, -68, -124 - drift * 0.4, -84, -158 - drift * 0.6, -0.15, 1.08, asura, 0.78);
                }
            }

            // 6. 阿修羅開眼オーラバッジ（頭上・反転補正）
            if (asura && pose !== 'ko') {
                ctx.save();
                ctx.translate(0, -286);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(69, 10, 10, 0.92)';
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-62, -9, 124, 18, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🔥🙏 阿修羅開眼・千手憤怒', 0, 3);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            const asura = !!(effect.data && effect.data.asura);

            if (effect.kind === 'dharmaProj') {
                const tool = (effect.data && effect.data.tool) || 'wheel';
                ctx.save();
                if (tool === 'wheel') ctx.rotate(f * 0.45);
                else if (tool === 'sword') ctx.rotate(Math.PI * 0.5);
                drawDharmaTool(ctx, tool, 0, 0, 0, 1.75, asura);
                ctx.restore();
            } else if (effect.kind === 'heavenlyPalmPress') {
                // →＋強『天罰・巨大霊体掌プレス』(worldSpace)
                const dropProg = Math.min(1, f / 10);
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                const palmY = -280 + dropProg * 215;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);

                // 頭上と足元の黄金魔法陣（光背紋）
                ctx.strokeStyle = asura ? '#ef4444' : '#fde047';
                ctx.lineWidth = 3.5;
                ctx.beginPath(); ctx.ellipse(0, -6, 85 * dropProg, 18 * dropProg, 0, 0, Math.PI * 2); ctx.stroke();

                // 光柱
                const bg = ctx.createLinearGradient(0, -320, 0, 0);
                bg.addColorStop(0, 'rgba(254, 240, 138, 0)');
                bg.addColorStop(0.5, asura ? 'rgba(239, 68, 68, 0.36)' : 'rgba(254, 240, 138, 0.36)');
                bg.addColorStop(1, 'rgba(255, 255, 255, 0.55)');
                ctx.fillStyle = bg;
                ctx.fillRect(-58, -320, 116, 320);

                // 空から叩き潰す超巨大な黄金霊体掌！
                drawOpenGoldenPalm(ctx, 0, palmY, Math.PI, 4.4, asura, true);

                if (f >= 10) {
                    const ringR = 35 + (f - 10) * 14;
                    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5 * fade;
                    ctx.beginPath(); ctx.ellipse(0, -10, ringR, ringR * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'groundLotusBind') {
                // ↓＋強『地中蓮華・千手拘束』(worldSpace)
                const rise = Math.min(1, f / 8);
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);

                // 足元に咲く巨大な黄金＆桃色の蓮の花
                drawDharmaTool(ctx, 'lotus', 0, -12 * rise, 0, 3.2 * rise, asura);
                // 地面から突き上げて絡みつく6本の黄金霊手！
                [-46, -28, -10, 10, 28, 46].forEach((hx, i) => {
                    const h = (76 + (i % 2) * 28) * rise;
                    drawLuminousSpiritArm(ctx, hx, 0, hx * 0.7, -h * 0.5, hx * 0.45, -h, (i < 3 ? 0.35 : -0.35), 0.92, asura, 0.88);
                });
                ctx.restore();
            } else if (effect.kind === 'senjuGreatClapSuper') {
                // 超必殺『奥義・千手百烈掌 ➔ 大合掌プレス』(worldSpace)
                const fade = f > maxL - 8 ? Math.max(0, (maxL - f) / 8) : 1;
                ctx.save();
                ctx.globalAlpha = fade;

                // 画面全体を包む黄金曼荼羅サンクチュアリ暗転
                ctx.fillStyle = asura ? 'rgba(35, 6, 12, 0.52)' : 'rgba(18, 12, 4, 0.48)';
                ctx.fillRect(0, 0, 900, 520);

                const tx = effect.x;
                const ty = effect.y - 115;

                // 巨大回転光背
                ctx.save();
                ctx.translate(tx, ty);
                ctx.rotate(f * 0.04);
                ctx.strokeStyle = asura ? 'rgba(248, 113, 113, 0.75)' : 'rgba(254, 240, 138, 0.75)';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(0, 0, 145, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.arc(0, 0, 115, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();

                // 前半（f < 28）：四方八方から襲い掛かる千手百烈掌の嵐！
                if (f < 30) {
                    for (let i = 0; i < 10; i++) {
                        const ang = (i / 10) * Math.PI * 2 + f * 0.28;
                        const dist = 130 - ((f * 16 + i * 24) % 115);
                        const px = tx + Math.cos(ang) * dist;
                        const py = ty + Math.sin(ang) * (dist * 0.72);
                        drawOpenGoldenPalm(ctx, px, py, ang - Math.PI * 0.5, 1.85, asura, true);
                    }
                }

                // 後半（f >= 24）：画面左右から超巨大な黄金の両掌が迫り、中心で『大合掌プレス!!』
                if (f >= 24) {
                    const clapP = Math.min(1, (f - 24) / 10); // 34Fで完全合掌！
                    const gap = (1 - clapP) * 235 + 24;
                    drawOpenGoldenPalm(ctx, tx - gap, ty, Math.PI * 0.5, 5.8, asura, true);
                    drawOpenGoldenPalm(ctx, tx + gap, ty, -Math.PI * 0.5, 5.8, asura, true);

                    if (f >= 34) {
                        const bp = (f - 34) / Math.max(1, maxL - 34);
                        const bg = ctx.createRadialGradient(tx, ty, 12, tx, ty, 85 + bp * 235);
                        bg.addColorStop(0, '#ffffff');
                        bg.addColorStop(0.35, '#fef08a');
                        bg.addColorStop(0.7, asura ? 'rgba(239, 68, 68, 0.75)' : 'rgba(245, 158, 11, 0.65)');
                        bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                        ctx.fillStyle = bg;
                        ctx.beginPath(); ctx.arc(tx, ty, 85 + bp * 235, 0, Math.PI * 2); ctx.fill();
                    }
                }

                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#451a03'; ctx.lineWidth = 4;
                ctx.font = '900 22px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const txt = f >= 34 ? '🙏💥 大合掌プレス・解脱!!' : '🙏 奥義・千手百烈掌!!';
                ctx.strokeText(txt, tx, ty - 148);
                ctx.fillText(txt, tx, ty - 148);

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const asura = isAsuraAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = {});

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                senjuAudio.playPalmThunder(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('🙏 喝掌・黄金衝撃波!!', fighter.x, fighter.y - 245, '#fde047');
                }
            } else if (moveKey === 'heavy') {
                // 強攻撃：六道法具一斉射出（法輪＋聖炎＋宝剣の3WAY神罰弾幕！）
                senjuAudio.playSacredGong(false);
                battleCtx.spawnCallout('☸🔥⚔️ 六道法具・三連神罰!!', fighter.x, fighter.y - 255, '#fde047');
                const barrage = [
                    { tool: 'wheel', delay: 6,  yOff: -125, spd: 14.2, vy: 0,    dmg: 68,  rad: 34 },
                    { tool: 'flame', delay: 11, yOff: -185, spd: 13.0, vy: 2.2,  dmg: 54,  rad: 30 },
                    { tool: 'sword', delay: 16, yOff: -76,  spd: 17.5, vy: 0,    dmg: 64,  rad: 32 }
                ];
                barrage.forEach(b => {
                    battleCtx.spawnProjectile({
                        kind: 'dharmaProj',
                        name: '六道法具射出',
                        delayFrames: b.delay,
                        y: fighter.y + b.yOff,
                        speed: asura ? b.spd * 1.12 : b.spd,
                        vy: b.vy,
                        radius: b.rad,
                        hitHeight: 108,
                        damage: b.dmg,
                        hitLevel: b.tool === 'flame' ? 'mid' : 'high',
                        causesKnockdown: b.tool === 'sword' && asura,
                        data: { tool: b.tool, asura }
                    });
                });
            } else if (moveKey === 'fwdHeavy') {
                // →＋強：天罰・巨大霊体掌プレス（相手の頭上から巨大な黄金掌が落下！）
                senjuAudio.playPalmThunder(true);
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 240);
                // 射程上限（前方390px以内）にクランプしてフェアかつ大迫力に！
                const deltaX = Math.max(-60, Math.min(390, (rawTargetX - fighter.x) * dir));
                const pressX = Math.max(battleCtx.STAGE_LEFT + 30, Math.min(battleCtx.STAGE_RIGHT - 30, fighter.x + dir * Math.max(95, deltaX)));
                battleCtx.spawnCallout('✋⚡ 天罰・巨大霊体掌プレス!!', pressX, battleCtx.GROUND_Y - 250, '#fde047');

                battleCtx.spawnEffect({
                    kind: 'heavenlyPalmPress',
                    x: pressX,
                    y: battleCtx.GROUND_Y,
                    life: 26,
                    worldSpace: true,
                    data: { asura, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 10 && fx.data && !fx.data.hitDone) {
                            ctx2.shakeScreen(16, 13);
                            ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 12, '#fde047', '#ffffff', 165, 7, 16);
                            if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                if (Math.abs(opponent.x - fx.x) <= 105) {
                                    fx.data.hitDone = true;
                                    fighter.hasHit = true;
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 80, '#fde047', 22);
                                    ctx2.resolveHit(opponent, {
                                        name: '天罰・巨大霊体掌プレス',
                                        variant: 'fwdHeavy',
                                        baseType: 'heavy',
                                        damage: asura ? 168 : 148,
                                        hitstun: 28,
                                        pushback: 20,
                                        launchVy: -10.5,
                                        meterGain: 16,
                                        hitLevel: 'mid',
                                        causesKnockdown: true
                                    });
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：地中蓮華・千手拘束（相手の足元から蓮と6本の霊手が突き上げて拘束！）
                senjuAudio.playSacredGong(false);
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 200);
                const deltaX = Math.max(-40, Math.min(340, (rawTargetX - fighter.x) * dir));
                const bindX = Math.max(battleCtx.STAGE_LEFT + 30, Math.min(battleCtx.STAGE_RIGHT - 30, fighter.x + dir * Math.max(85, deltaX)));
                battleCtx.spawnCallout('🪷✋ 地中蓮華・千手拘束!!', bindX, battleCtx.GROUND_Y - 210, '#f9a8d4');

                battleCtx.spawnEffect({
                    kind: 'groundLotusBind',
                    x: bindX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true,
                    data: { asura, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 8 && fx.data && !fx.data.hitDone && opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            if (Math.abs(opponent.x - fx.x) <= 95 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 105) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(11, 9);
                                ctx2.spawnHitSparks(opponent.x, battleCtx.GROUND_Y - 40, '#f9a8d4', 18);
                                ctx2.resolveHit(opponent, {
                                    name: '地中蓮華・千手拘束',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: asura ? 128 : 110,
                                    hitstun: 26,
                                    pushback: 6,
                                    meterGain: 14,
                                    hitLevel: 'low',
                                    causesKnockdown: false
                                });
                                // クールダウン完了時かつ非ガード時に約1.4秒(85F)の霊手拘束を付与！
                                if (!fighter.wasBlocked && (cs.lotusRestraintCd || 0) <= 0 && opponent.hp > 0 && opponent.id !== 'matron') {
                                    cs.lotusRestraintCd = 240; // 4秒連続拘束防止
                                    ctx2.restrainOpponent(opponent, 85, '🪷 千手霊縛!! (1.4秒行動不能!)');
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                // 崩し：大慈悲の万手握殺
                senjuAudio.playPalmThunder(true);
                battleCtx.spawnCallout('✋💥 大慈悲の万手握殺!!', fighter.x, fighter.y - 255, '#fde047');
            } else if (moveKey === 'super') {
                // 超必殺：奥義・千手百烈掌 ➔ 大合掌プレス！
                senjuAudio.playSacredGong(true);
                battleCtx.flashScreen('#fef08a', 12);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnCallout('🙏✨ 奥義・千手百烈掌 ➔ 大合掌プレス!!', fighter.x, fighter.y - 265, '#fef08a');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 210));

                battleCtx.spawnEffect({
                    kind: 'senjuGreatClapSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 48,
                    worldSpace: true,
                    data: { asura },
                    onUpdate(fx, ctx2) {
                        const flurryFrames = [8, 13, 18, 23, 28];
                        const clapFrame = 34;
                        if ((flurryFrames.includes(fx.frame) || fx.frame === clapFrame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === clapFrame;
                            if (Math.abs(opponent.x - fx.x) <= 210) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    senjuAudio.playGreatClap();
                                    ctx2.flashScreen('#ffffff', 12);
                                    ctx2.shakeScreen(28, 20);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 110, '#fef08a', '#ffffff', 250, 10, 24);
                                    ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 110, '#fde047', 26);
                                } else {
                                    senjuAudio.playPalmThunder(false);
                                    ctx2.shakeScreen(9, 8);
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 100, '#fef08a', 14);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '大合掌プレス' : '千手百烈掌',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 195 : 48,
                                    hitstun: isFinal ? 46 : 14,
                                    pushback: isFinal ? 38 : 4,
                                    launchVy: isFinal ? -14.5 : -2.5,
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
            if (isAsuraAwakened(fighter) && opponent && opponent.hp > 0 && opponent.id !== 'matron') {
                // 阿修羅開眼中は聖炎スリップ付与！
                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 120);
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { asuraAwakened: false, lotusRestraintCd: 0 });
            if ((cs.lotusRestraintCd || 0) > 0) cs.lotusRestraintCd--;

            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            // HP40%以下で『阿修羅開眼（紅蓮千手）』覚醒！
            if (!cs.asuraAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.asuraAwakened = true;
                senjuAudio.playGreatClap();
                battleCtx.flashScreen('#ef4444', 12);
                battleCtx.shakeScreen(18, 14);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 140, '#ef4444', '#fde047', 220, 9, 22);
                battleCtx.spawnCallout('🔥🙏 阿修羅開眼!! 紅蓮千手顕現 (攻撃+15%・聖炎付与!)', fighter.x, fighter.y - 265, '#fde047');
                const opp = battleCtx.opponent;
                if (opp && opp.hp > 0 && Math.abs(opp.x - fighter.x) < 250) {
                    opp.vx = (opp.x >= fighter.x ? 1 : -1) * 18;
                }
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.asuraAwakened && fighter.state !== 'attack') {
                cs.asuraAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.26;
            fighter.atkMult = Number((baseAtk * (cs.asuraAwakened ? 1.15 : 1.0)).toFixed(3));
            if (cs.asuraAwakened && playing) {
                fighter.meter = Math.min(100, (fighter.meter || 0) + 0.12);
            }
        }
    });
})();
