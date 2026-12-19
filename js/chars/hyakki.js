'use strict';
/**
 * サバイバル50戦目『ヘリオス』ノーダメージ撃破で顕現する究極隠し大ボス：
 * 百鬼夜行・大妖魔（ヒャッキヤコウ・ダイヨウマ）(hyakki)
 * - 出現条件：サバイバルモード50戦目の『ヘリオス』を被弾ゼロ（ノーダメージ）で撃破すると、
 *   紅月の闇と共に降臨する本作最強クラスの化け物大ボス！
 * - 撃破報酬：『看護師長』プレイアブル解放（＆『百鬼夜行・大妖魔』解放＋3,500BP＋専用称号）！
 * - 見た目：漆黒と血紅の瘴気渦の中に浮かぶ巨大な怨念髑髏＆鬼角の化け物集合体！
 *   裂けた注連縄と呪符を纏い、周囲に14個の瞬く赤い妖眼・蒼い鬼火・輪入道・提灯お化け・からかさ小僧が群がる百鬼夜行！
 * - 固有スキル①『百鬼の怪異外殻』：常時軽打撃アーマー（85ダメ未満・非ダウン無効）＋強/崩/超必殺でランダム怪異呪詛（鬼火焼却 or 闇夜視界阻害）！
 * - 固有スキル②『逢魔が時・大百鬼覚醒（HP45%以下ピンチ覚醒）』：背後に巨大な血紅の満月が昇り、注連縄が弾け飛ぶ！
 *   攻撃力+18%・超必殺ゲージ自動増加・三妖弾幕強化・がしゃどくろ圧殺に怨念衝撃波追加！
 * - 必殺技群：
 *   ・弱／連携：妖手百裂・鬼爪斬 ➔ 百目睨み・怨念爪 ➔ 大獄門・怨嗟叩きつけ
 *   ・強：百鬼大行進・三妖弾幕（提灯お化け[上] ＋ からかさ小僧[中] ＋ 炎の輪入道[下]の3連妖怪弾！）
 *   ・→＋強：がしゃどくろ・大頭蓋圧殺（相手の頭上から巨大な骸骨頭蓋が落下プレス！）
 *   ・↓＋強：黄泉の鬼火・怨念這い手（足元から無数の白骨手と鬼火が突き上げ呪詛付与！）
 *   ・崩：大百鬼・丸呑み怨嗟（巨大な妖顎と血鎖でガード粉砕＆わずかにHP吸収！）
 *   ・超必殺：奥義・百鬼夜行 終焉大行進（紅月暗転＆百目開眼の中、妖怪大群と大獄門が全てを飲み込む！）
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

    const hyakkiAudio = {
        // 妖怪の咆哮＋不気味な和太鼓重低音
        playYokaiRoar(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const freqs = heavy ? [58, 116, 173, 311] : [88, 176, 263];
            freqs.forEach((f, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i === 0 ? 'sine' : (i === 1 ? 'sawtooth' : 'triangle');
                o.frequency.setValueAtTime(f * 1.15, now);
                o.frequency.exponentialRampToValueAtTime(f * 0.58, now + (heavy ? 0.65 : 0.28));
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(i === 0 ? (heavy ? 0.28 : 0.18) : 0.08, now + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.72 : 0.30));
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + (heavy ? 0.76 : 0.34));
            });
        },
        // 篠笛風・不気味な妖音（百鬼夜行の合図）
        playEerieFlute() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const lfo = ac.createOscillator();
            const lfoG = ac.createGain();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(987, now);
            o.frequency.linearRampToValueAtTime(1108, now + 0.16);
            o.frequency.linearRampToValueAtTime(880, now + 0.42);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(11, now);
            lfoG.gain.setValueAtTime(28, now);
            lfo.connect(lfoG); lfoG.connect(o.frequency);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.14, now + 0.04);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
            o.connect(g); g.connect(ac.destination);
            o.start(now); lfo.start(now);
            o.stop(now + 0.48); lfo.stop(now + 0.48);
        },
        // がしゃどくろ骨砕き＆大爆発
        playSkullCrash() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const len = Math.floor(ac.sampleRate * 0.34);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const filt = ac.createBiquadFilter();
                filt.type = 'lowpass';
                filt.frequency.setValueAtTime(620, now);
                const g = ac.createGain();
                g.gain.setValueAtTime(0.32, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
                src.connect(filt); filt.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + 0.36);
            } catch (_) {}
            this.playYokaiRoar(true);
        }
    };

    function isOumagatokiAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.oumaAwakened);
    }

    // ------------------------------------------------------------------------
    // 百鬼夜行・個別妖怪スプライト描画ヘルパー
    // ------------------------------------------------------------------------
    function drawOnibiFlame(ctx, x, y, r, t, crimson) {
        ctx.save();
        ctx.translate(x, y);
        const wob = Math.sin((t || 0) * 0.25 + x * 0.1) * 3;
        const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, -r * 0.2, r * 1.8);
        if (crimson) {
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.35, '#fca5a5');
            g.addColorStop(0.7, 'rgba(220, 38, 38, 0.72)');
            g.addColorStop(1, 'rgba(127, 29, 29, 0)');
        } else {
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.35, '#a5f3fc');
            g.addColorStop(0.7, 'rgba(139, 92, 246, 0.72)');
            g.addColorStop(1, 'rgba(59, 7, 100, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.9);
        ctx.quadraticCurveTo(r * 1.2 + wob, -r * 0.2, 0, r * 1.1);
        ctx.quadraticCurveTo(-r * 1.2 + wob, -r * 0.2, 0, -r * 1.9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawChochinObake(ctx, x, y, scale, t, awakened) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        const bob = Math.sin((t || 0) * 0.18) * 3;
        ctx.translate(0, bob);

        // 提灯の黒金具（上下）
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-10, -24, 20, 5);
        ctx.fillRect(-9, 17, 18, 5);

        // 赤白い和紙ボディ
        const lg = ctx.createRadialGradient(-2, -4, 3, 0, -2, 22);
        lg.addColorStop(0, '#fef3c7');
        lg.addColorStop(0.65, awakened ? '#f87171' : '#fb923c');
        lg.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = lg;
        ctx.strokeStyle = '#270505'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, -3, 17, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 巨大な一つ目
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(2, -10, 7.5, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(3.5, -10, 3.0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(4, -10, 1.4, 0, Math.PI * 2); ctx.fill();

        // 裂けた大口＆ベロリと伸びる長い赤舌
        ctx.fillStyle = '#270505';
        ctx.beginPath(); ctx.ellipse(2, 4, 13, 6.5, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.quadraticCurveTo(14, 10 + Math.sin((t || 0) * 0.35) * 4, 19, 18);
        ctx.quadraticCurveTo(8, 22, -2, 8);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    function drawWanyudo(ctx, x, y, scale, t, awakened) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);

        // 炎の輪オーラ
        const fg = ctx.createRadialGradient(0, 0, 10, 0, 0, 32);
        fg.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
        fg.addColorStop(0.55, awakened ? 'rgba(239, 68, 68, 0.8)' : 'rgba(249, 115, 22, 0.78)');
        fg.addColorStop(1, 'rgba(185, 28, 28, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();

        // 回転する牛車輪
        ctx.save();
        ctx.rotate((t || 0) * 0.25);
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); ctx.stroke();
        }
        ctx.restore();

        // 中央の怨念大入道顔
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(-4, -3, 2.6, 0, Math.PI * 2); ctx.arc(5, -3, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(-3.5, -3, 1.2, 0, Math.PI * 2); ctx.arc(5.5, -3, 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); ctx.ellipse(0.5, 5, 6.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function drawKasaObake(ctx, x, y, scale, t) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        const hop = -Math.abs(Math.sin((t || 0) * 0.24)) * 9;
        ctx.translate(0, hop);

        // 一本足＆下駄
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, 24); ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-7, 22, 14, 5);

        // 赤い番傘ボディ
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.quadraticCurveTo(18, -12, 18, 6);
        ctx.lineTo(-18, 6);
        ctx.quadraticCurveTo(-18, -12, 0, -26);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 巨大一つ目＋舌
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(2, -10, 6.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(3.5, -10, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.ellipse(5, 3, 6.5, 3.2, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 巨大怨念頭蓋（本体頭部＆ポートレート＆がしゃどくろ圧殺で共通使用！）
    function drawHyakkiSkullFace(ctx, hx, hy, sc, fs, awak, t) {
        const isAtk = (fs === 'attack' || fs === 'special');
        const isHurt = (fs === 'hit' || fs === 'heavyHit');
        const isDead = (fs === 'down' || fs === 'ko');
        const jawDrop = isDead ? 3 : (isAtk || awak ? 10 : 4);

        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(sc || 1, sc || 1);

        // 巨大な湾曲鬼角（左右2対＝4本！）
        const hornG = ctx.createLinearGradient(0, -48, 0, -8);
        hornG.addColorStop(0, awak ? '#fef08a' : '#ef4444');
        hornG.addColorStop(0.55, '#7f1d1d');
        hornG.addColorStop(1, '#18181b');
        ctx.fillStyle = hornG;
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
        [-1, 1].forEach(sd => {
            // 主角
            ctx.beginPath();
            ctx.moveTo(sd * 14, -14);
            ctx.quadraticCurveTo(sd * 32, -32, sd * 24, -48);
            ctx.quadraticCurveTo(sd * 18, -32, sd * 8, -18);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 副角
            ctx.beginPath();
            ctx.moveTo(sd * 18, -8);
            ctx.quadraticCurveTo(sd * 34, -14, sd * 36, -26);
            ctx.quadraticCurveTo(sd * 26, -12, sd * 16, -2);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        });

        // 闇を纏う怨念髑髏頭蓋（象牙白〜紫灰の異形スカル）
        const skullG = ctx.createRadialGradient(-4, -10, 3, 0, -4, 28);
        skullG.addColorStop(0, awak ? '#fef2f2' : '#f1f5f9');
        skullG.addColorStop(0.55, awak ? '#cbd5e1' : '#94a3b8');
        skullG.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = skullG;
        ctx.strokeStyle = awak ? '#ef4444' : '#09090b'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-21, -8);
        ctx.bezierCurveTo(-24, -28, 24, -28, 21, -8);
        ctx.lineTo(18, 8);
        ctx.lineTo(12, 13);
        ctx.lineTo(-12, 13);
        ctx.lineTo(-18, 8);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 額のひび割れ＋第三の紅眼！
        ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-3, -15); ctx.lineTo(-7, -11); ctx.stroke();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.ellipse(0, -14.5, 4.4, 2.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = awak ? '#fef08a' : '#ef4444';
        ctx.beginPath(); ctx.arc(0, -14.5, awak ? 2.4 : 1.7, 0, Math.PI * 2); ctx.fill();

        // 深淵の眼窩＆燃える妖眼
        [-8.5, 8.5].forEach((ex, i) => {
            ctx.fillStyle = '#050208';
            ctx.beginPath(); ctx.ellipse(ex, -3, 6.8, 5.6, i === 0 ? 0.16 : -0.16, 0, Math.PI * 2); ctx.fill();
            if (!isDead) {
                const eyeR = isAtk || awak ? 3.4 : 2.6;
                ctx.fillStyle = isHurt ? '#38bdf8' : (awak ? '#fef08a' : '#ef4444');
                ctx.beginPath(); ctx.arc(ex + (i === 0 ? 0.8 : -0.8), -3, eyeR, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(ex + (i === 0 ? 0.8 : -0.8), -3, eyeR * 0.42, 0, Math.PI * 2); ctx.fill();
            }
        });

        // 鼻腔
        ctx.fillStyle = '#050208';
        ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(-3.2, 7.5); ctx.lineTo(3.2, 7.5); ctx.closePath(); ctx.fill();

        // 裂けた大顎＆乱杭牙（内部から深淵の紅光が漏れる！）
        ctx.fillStyle = awak ? '#7f1d1d' : '#1a0518';
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-14, 10, 28, 8 + jawDrop, 4);
        ctx.fill(); ctx.stroke();

        // 下顎の骨枠
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.roundRect(-14, 15 + jawDrop, 28, 7, 3);
        ctx.fill(); ctx.stroke();

        // 鋭い牙列
        ctx.fillStyle = '#fefce8';
        for (let tx = -11; tx <= 9; tx += 4.5) {
            ctx.beginPath();
            ctx.moveTo(tx, 10); ctx.lineTo(tx + 2, 16); ctx.lineTo(tx + 4, 10);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(tx + 0.5, 16 + jawDrop); ctx.lineTo(tx + 2.2, 11 + jawDrop); ctx.lineTo(tx + 4, 16 + jawDrop);
            ctx.fill();
        }

        ctx.restore();
    }

    // ------------------------------------------------------------------------
    // オフスクリーンキャッシュ（巨大な百鬼夜行の瘴気体・肋骨・注連縄・呪符を60FPS描画！）
    // ------------------------------------------------------------------------
    const _hyakkiCache = { normal: null, awakened: null };
    const CW = 440, CH = 380, CX = 220, CFY = 342;

    function buildHyakkiCache(awak) {
        if (typeof document === 'undefined' || !document.createElement) return null;
        const key = awak ? 'awakened' : 'normal';
        if (_hyakkiCache[key]) return _hyakkiCache[key];
        const cv = document.createElement('canvas');
        cv.width = CW; cv.height = CH;
        const c = cv.getContext('2d');
        if (!c) return null;

        c.save();
        c.translate(CX, CFY);

        // 1. 巨大な闇の瘴気オーラ（覚醒時は背後に血紅の満月『紅月』！）
        if (awak) {
            const moonG = c.createRadialGradient(0, -190, 20, 0, -190, 128);
            moonG.addColorStop(0, '#fca5a5');
            moonG.addColorStop(0.55, '#dc2626');
            moonG.addColorStop(0.88, 'rgba(127, 29, 29, 0.55)');
            moonG.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = moonG;
            c.beginPath(); c.arc(0, -190, 128, 0, Math.PI * 2); c.fill();
            c.fillStyle = 'rgba(220, 38, 38, 0.85)';
            c.beginPath(); c.arc(0, -190, 84, 0, Math.PI * 2); c.fill();
        } else {
            const auraG = c.createRadialGradient(0, -145, 24, 0, -145, 146);
            auraG.addColorStop(0, 'rgba(88, 28, 135, 0.72)');
            auraG.addColorStop(0.55, 'rgba(24, 10, 36, 0.65)');
            auraG.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = auraG;
            c.beginPath(); c.arc(0, -145, 146, 0, Math.PI * 2); c.fill();
        }

        // 2. うねり広がる漆黒の百鬼瘴気マント（雲海シルエット）
        const cloudNodes = [
            [-74, -145, 52], [74, -145, 52], [-86, -86, 48], [86, -86, 48],
            [-54, -206, 46], [54, -206, 46], [0, -140, 74], [0, -70, 68]
        ];
        c.fillStyle = awak ? '#1a040c' : '#0b0714';
        c.strokeStyle = awak ? '#ef4444' : '#6d28d9';
        c.lineWidth = 2.2;
        cloudNodes.forEach(n => {
            c.beginPath(); c.arc(n[0], n[1], n[2], 0, Math.PI * 2); c.fill();
        });

        // 3. 巨大な化け物肋骨ケージ（中に渦巻く深淵の怨念コア）
        const coreG = c.createRadialGradient(0, -126, 6, 0, -126, 48);
        coreG.addColorStop(0, awak ? '#fef08a' : '#f43f5e');
        coreG.addColorStop(0.5, awak ? '#dc2626' : '#7e22ce');
        coreG.addColorStop(1, 'rgba(9, 5, 18, 0.95)');
        c.fillStyle = coreG;
        c.beginPath(); c.ellipse(0, -126, 44, 54, 0, 0, Math.PI * 2); c.fill();

        // 白骨の肋骨（左右5対）
        c.strokeStyle = '#e2e8f0'; c.lineWidth = 6.5; c.lineCap = 'round';
        for (let r = 0; r < 5; r++) {
            const ry = -164 + r * 17;
            const rw = 46 - Math.abs(r - 1.5) * 4;
            c.beginPath();
            c.moveTo(-10, ry); c.quadraticCurveTo(-rw - 10, ry + 4, -rw, ry + 14);
            c.moveTo(10, ry);  c.quadraticCurveTo(rw + 10, ry + 4, rw, ry + 14);
            c.stroke();
            c.strokeStyle = '#475569'; c.lineWidth = 1.6;
            c.stroke();
            c.strokeStyle = '#e2e8f0'; c.lineWidth = 6.5;
        }

        // 4. 体に巻き付いた太い封印の注連縄（しめ縄）＆裂けた呪符（お札）
        c.strokeStyle = awak ? '#dc2626' : '#d97706';
        c.lineWidth = 10;
        c.beginPath();
        c.moveTo(-62, -172);
        c.quadraticCurveTo(0, -132, 62, -172);
        c.stroke();
        c.strokeStyle = '#fef3c7'; c.lineWidth = 2.4; c.setLineDash([7, 6]);
        c.stroke();
        c.setLineDash([]);

        // 垂れ下がる紙垂（しで）＆呪符
        [-46, -22, 22, 46].forEach((ox, idx) => {
            const oy = -158 + (idx === 1 || idx === 2 ? 12 : 0);
            c.fillStyle = idx % 2 === 0 ? '#fef08a' : '#f8fafc';
            c.strokeStyle = '#dc2626'; c.lineWidth = 1.3;
            c.save();
            c.translate(ox, oy);
            c.rotate(idx < 2 ? -0.18 : 0.18);
            c.fillRect(-5, 0, 10, 26);
            c.strokeRect(-5, 0, 10, 26);
            c.fillStyle = '#dc2626';
            c.font = '900 8px serif';
            c.textAlign = 'center';
            c.fillText(awak ? '破' : '封', 0, 16);
            c.restore();
        });

        c.restore();
        _hyakkiCache[key] = cv;
        return cv;
    }

    // 怨念の巨大な鬼爪アーム
    function drawDemonClawArm(ctx, sx, sy, ex, ey, hx, hy, scale, awak) {
        ctx.save();
        const col1 = awak ? '#7f1d1d' : '#1e1b4b';
        const col2 = awak ? '#dc2626' : '#4c1d95';
        const line = awak ? '#fef08a' : '#c084fc';
        H.drawRoundedLimb(ctx, sx, sy, ex, ey, 14 * (scale || 1), 11 * (scale || 1), col1, line);
        H.drawRoundedLimb(ctx, ex, ey, hx, hy, 11 * (scale || 1), 8.5 * (scale || 1), col2, line);
        // 鋭く長い鬼爪×4
        const ang = Math.atan2(hy - ey, hx - ex);
        ctx.translate(hx, hy);
        ctx.rotate(ang);
        ctx.fillStyle = '#fefce8';
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.2;
        [-0.45, -0.15, 0.15, 0.45].forEach(da => {
            ctx.save();
            ctx.rotate(da);
            ctx.beginPath();
            ctx.moveTo(0, -3); ctx.lineTo(24 * (scale || 1), 0); ctx.lineTo(0, 3);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        });
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'hyakki',
        name: '百鬼夜行・大妖魔',
        title: '👹 究極隠し大ボス・万魔集合体',
        type: 'boss',
        rawTypeLabel: '究極隠し大ボス・百鬼夜行＆紅月覚醒',
        color: '#dc2626',
        subColor: '#c084fc',
        cardColorClass: 'text-rose-300',
        unlockedByDefault: false,
        unlockTag: '👹サバ50無傷',
        unlockHint: '👹サバイバル50戦目『ヘリオス』ノーダメージ勝利で顕現＆撃破で解放（看護師長も同時解放！）',
        rumorHint: 'サバイバル50戦目の恒星『ヘリオス』を一撃も受けずノーダメージで撃破した者の前に、百体の妖怪が合体した化け物『百鬼夜行・大妖魔』が顕現するらしい…撃破で『看護師長』が解放されるという噂。',
        desc: '常時軽打撃アーマー・三妖弾幕・がしゃどくろ圧殺・紅月覚醒',
        summary: 'サバイバル50戦目ヘリオスをノーダメージ撃破すると顕現する化け物級の最強隠し大ボス！常時軽打撃スーパーアーマーと怪異呪詛を持ち、提灯・からかさ・輪入道の三妖弾幕、頭上がしゃどくろ圧殺、黄泉這い手で圧倒！HP45%以下で『逢魔が時・大百鬼覚醒』！',

        headRx: 21,
        headRy: 22,
        portraitScale: 0.62,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1680,
            atk: 1.28,
            speed: 5.6,
            cpuSpeed: 5.2,
            mtr: 1.24,
            jumpVy: -15.6,
            hpStep: 98,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: '妖手百裂・鬼爪斬',
                cmd: '弱（怪異の剛爪連撃!）',
                attr: 'high',
                damage: 68,
                range: 224,
                startup: 5, active: 7, recovery: 6,
                lungeSpeed: 2.2, hitstun: 18, pushback: 12
            },
            light2: {
                name: '百目睨み・怨念爪',
                attr: 'mid',
                damage: 76,
                range: 242,
                startup: 5, active: 7, recovery: 7
            },
            light3: {
                name: '大獄門・怨嗟叩きつけ',
                attr: 'mid',
                damage: 114,
                range: 264,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '百鬼乱撃・骨砕き',
                attr: 'mid',
                damage: 154,
                range: 270,
                startup: 7, active: 9, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '百鬼大行進・三妖弾幕',
                cmd: '強（提灯[上]・傘[中]・輪入道[下]!）',
                attr: 'high',
                damage: 146,
                range: 315,
                startup: 9, active: 10, recovery: 14,
                lungeSpeed: 0, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'がしゃどくろ・大頭蓋圧殺',
                cmd: '→＋強（頭上巨大髑髏・中段衝撃波!）',
                attr: 'mid',
                damage: 162,
                range: 365,
                startup: 12, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 28, pushback: 22,
                knockdown: true,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '黄泉の鬼火・怨念這い手',
                cmd: '↓＋強（足元奇襲＆鬼火呪詛!）',
                attr: 'low',
                damage: 126,
                range: 335,
                startup: 10, active: 10, recovery: 15,
                lungeSpeed: 0, hitstun: 26, pushback: 10,
                suppressMeleeHit: true
            },
            special: {
                name: '大百鬼・丸呑み怨嗟',
                cmd: '崩しボタン（長距離妖顎粉砕＆魂吸収!）',
                attr: 'break',
                damage: 182,
                range: 300,
                startup: 12, active: 12, recovery: 15,
                lungeSpeed: 2.5, hitstun: 30, pushback: 28,
                knockdown: true
            },
            super: {
                name: '奥義・百鬼夜行 終焉大行進',
                cmd: '超必殺ボタン（紅月暗転＆百鬼総進撃!）',
                attr: 'super',
                damage: 440,
                range: 560,
                startup: 7, active: 48, recovery: 17,
                lungeSpeed: 0, hitstun: 46, pushback: 38,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                oumaAwakened: false,
                curseTick: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -24;
            const awak = isOumagatokiAwakened(fighter);
            const t = headInfo.animTime || 0;

            if (headInfo.isPortrait) {
                ctx.save();
                ctx.translate(hx, hy);
                const bg = ctx.createRadialGradient(0, -4, 4, 0, -4, 34);
                bg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.90)' : 'rgba(126, 34, 206, 0.85)');
                bg.addColorStop(0.65, 'rgba(24, 5, 22, 0.88)');
                bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(0, -4, 34, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            drawHyakkiSkullFace(ctx, hx, hy + 4, 0.95, faceState || 'normal', awak, t);
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const awak = isOumagatokiAwakened(fighter);
            const facingDir = (fighter && fighter.facing) || 1;
            const hoverY = pose === 'ko' ? 22 : (-12 + Math.sin(t * 0.07) * 7);

            ctx.save();
            const giantScale = 0.94;
            ctx.translate(0, hoverY);
            if (pose === 'ko') {
                ctx.globalAlpha = 0.72;
                ctx.translate(0, 28);
                ctx.rotate(-0.24);
            }
            ctx.scale(giantScale, giantScale);

            // 1. 足元の深淵結界＆這い上がる鬼火
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(0, 8 - hoverY);
                const gRing = ctx.createRadialGradient(0, 0, 10, 0, 0, 134);
                gRing.addColorStop(0, awak ? 'rgba(220, 38, 38, 0.55)' : 'rgba(126, 34, 206, 0.48)');
                gRing.addColorStop(0.65, 'rgba(15, 5, 24, 0.42)');
                gRing.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = gRing;
                ctx.beginPath(); ctx.ellipse(0, 0, 134, 24, 0, 0, Math.PI * 2); ctx.fill();

                for (let f = 0; f < 5; f++) {
                    const fx = Math.sin(t * 0.05 + f * 1.35) * 96;
                    const fy = -16 - ((t * 1.4 + f * 42) % 160);
                    drawOnibiFlame(ctx, fx, fy, 7.5, t + f * 7, awak || f % 2 === 0);
                }
                ctx.restore();
            }

            // 2. オフスクリーンキャッシュ（瘴気雲・肋骨・注連縄・紅月）
            const cached = buildHyakkiCache(awak);
            if (cached) {
                ctx.drawImage(cached, -CX, -CFY);
            }

            // 3. 瘴気の中に浮かぶ12個の瞬く紅・黄金の妖眼（百目演出！）
            if (pose !== 'ko') {
                const eyeSpots = [
                    [-84, -152], [-66, -192], [-96, -104], [-58, -82],
                    [84, -152],  [66, -192],  [96, -104],  [58, -82],
                    [-36, -214], [36, -214],  [-74, -126], [74, -126]
                ];
                eyeSpots.forEach((pt, idx) => {
                    const blink = ((t + idx * 17) % 95) < 6;
                    if (blink) return;
                    const er = (idx % 3 === 0) ? 5.6 : 4.2;
                    ctx.fillStyle = '#050208';
                    ctx.beginPath(); ctx.ellipse(pt[0], pt[1], er * 1.35, er * 0.85, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = (awak || idx % 2 === 0) ? '#ef4444' : '#facc15';
                    ctx.beginPath(); ctx.arc(pt[0] + 1.2, pt[1], er * 0.55, 0, Math.PI * 2); ctx.fill();
                });
            }

            // 4. 周囲を浮遊する百鬼夜行の眷属たち（輪入道・提灯お化け・からかさ小僧！）
            if (pose !== 'ko') {
                const orbA = t * 0.045;
                drawChochinObake(ctx, -108 + Math.cos(orbA) * 10, -172 + Math.sin(orbA * 1.4) * 10, 0.86, t, awak);
                drawWanyudo(ctx, 108 + Math.sin(orbA) * 10, -162 + Math.cos(orbA * 1.2) * 10, 0.78, t, awak);
                drawKasaObake(ctx, -96, -42, 0.84, t);
            }

            // 5. メイン巨大怨念髑髏フェイス（リアルタイム表情・顎開閉！）
            state.drawFace(ctx, { x: 0, y: -194, scale: 1.24 });

            // 6. 巨大な鬼爪アーム（待機・攻撃でダイナミックに伸びる！）
            if (pose !== 'ko') {
                if (pose === 'attack') {
                    const ext = (af >= 3 && af <= 18) ? 1 : 0.35;
                    if (vr === 'light' || vr === 'light2' || vr === 'light3' || vr === 'comboHeavy') {
                        const reach = 74 + ext * 145;
                        drawDemonClawArm(ctx, 36, -148, reach * 0.55, -162, reach, -124 + Math.sin(af * 1.2) * 18, 1.18, awak);
                        drawDemonClawArm(ctx, -32, -138, reach * 0.45, -102, reach * 0.88, -94, 1.05, awak);
                    } else if (vr === 'special') {
                        const reach = 82 + ext * 190;
                        drawDemonClawArm(ctx, 32, -130, reach * 0.52, -142, reach, -116, 1.55, awak);
                    } else {
                        drawDemonClawArm(ctx, 42, -152, 86, -196, 118, -225, 1.22, awak);
                        drawDemonClawArm(ctx, -42, -152, -86, -196, -118, -225, 1.22, awak);
                    }
                } else {
                    const sway = Math.sin(t * 0.08) * 10;
                    drawDemonClawArm(ctx, 42, -134, 82, -106 + sway * 0.5, 112, -86 + sway, 1.12, awak);
                    drawDemonClawArm(ctx, -42, -134, -80, -118 - sway * 0.4, -102, -152 - sway * 0.6, 1.02, awak);
                }
            }

            // 7. 逢魔が時・大百鬼覚醒バッジ（反転補正）
            if (awak && pose !== 'ko') {
                ctx.save();
                ctx.translate(0, -296);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(45, 5, 12, 0.94)';
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-72, -9, 144, 18, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('👹🌕 逢魔が時・大百鬼覚醒', 0, 3);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'yokaiParadeProj') {
                const yokai = (effect.data && effect.data.yokai) || 'chochin';
                if (yokai === 'chochin') drawChochinObake(ctx, 0, 0, 1.25, f, awak);
                else if (yokai === 'kasa') drawKasaObake(ctx, 0, 0, 1.25, f);
                else drawWanyudo(ctx, 0, 0, 1.25, f, awak);
            } else if (effect.kind === 'gashadokuroCrush') {
                // →＋強『がしゃどくろ・大頭蓋圧殺』(worldSpace)
                const dropP = Math.min(1, f / 11);
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                const skullY = -285 + dropP * 205;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);

                // 足元の血紅ロックオン陣
                ctx.strokeStyle = awak ? '#fde047' : '#ef4444';
                ctx.lineWidth = 3.5;
                ctx.beginPath(); ctx.ellipse(0, -6, 92 * dropP, 20 * dropP, 0, 0, Math.PI * 2); ctx.stroke();

                // 落下する超巨大な怨念髑髏！
                drawHyakkiSkullFace(ctx, 0, skullY, 2.75, 'attack', awak, f);

                if (f >= 11) {
                    const ringR = 40 + (f - 11) * 15;
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5 * fade;
                    ctx.beginPath(); ctx.ellipse(0, -10, ringR, ringR * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'yomiHandsTrap') {
                // ↓＋強『黄泉の鬼火・怨念這い手』(worldSpace)
                const rise = Math.min(1, f / 9);
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y);

                // 地面の紫黒ポータル
                ctx.fillStyle = 'rgba(30, 6, 46, 0.85)';
                ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.ellipse(0, -4, 72 * rise, 15 * rise, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

                // 突き上げる白骨の手＆鬼火
                [-42, -18, 0, 18, 42].forEach((hx, i) => {
                    const h = (78 + (i % 2) * 32) * rise;
                    drawDemonClawArm(ctx, hx, 0, hx * 0.75, -h * 0.5, hx * 0.55, -h, 0.72, awak);
                    drawOnibiFlame(ctx, hx * 0.8, -h - 14, 7, f + i * 5, awak);
                });
                ctx.restore();
            } else if (effect.kind === 'hyakkiNightParadeSuper') {
                // 超必殺『奥義・百鬼夜行 終焉大行進』(worldSpace)
                const fade = f > maxL - 8 ? Math.max(0, (maxL - f) / 8) : 1;
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x;
                const ty = effect.y - 110;
                ctx.save();
                ctx.globalAlpha = fade;

                // 紅月の闇夜暗転
                ctx.fillStyle = 'rgba(12, 2, 10, 0.68)';
                ctx.fillRect(0, 0, W, Ht);

                // 巨大な血紅満月
                const mg = ctx.createRadialGradient(W * 0.5, 130, 18, W * 0.5, 130, 150);
                mg.addColorStop(0, '#fecaca');
                mg.addColorStop(0.5, '#dc2626');
                mg.addColorStop(1, 'rgba(127, 29, 29, 0)');
                ctx.fillStyle = mg;
                ctx.beginPath(); ctx.arc(W * 0.5, 130, 150, 0, Math.PI * 2); ctx.fill();

                // 夜空一面に開く無数の赤い妖眼
                for (let e = 0; e < 18; e++) {
                    const ex = ((e * 113 + 45) % (W - 80)) + 40;
                    const ey = 65 + ((e * 67) % 195);
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.ellipse(ex, ey, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, Math.PI * 2); ctx.fill();
                }

                // 殺到する百鬼夜行の妖怪大群！
                for (let k = 0; k < 6; k++) {
                    const px = ((f * 18 + k * 145) % (W + 120)) - 60;
                    const py = effect.y - 46 - (k % 3) * 58;
                    if (k % 3 === 0) drawWanyudo(ctx, px, py, 1.05, f + k * 5, true);
                    else if (k % 3 === 1) drawChochinObake(ctx, px, py, 1.15, f + k * 7, true);
                    else drawKasaObake(ctx, px, effect.y - 36, 1.15, f + k * 3);
                }

                // 後半（f >= 24）：超巨大な怨念髑髏＆大獄門が相手を丸呑み爆発！
                if (f >= 24) {
                    const sc = 1.6 + Math.min(1, (f - 24) / 10) * 2.2;
                    drawHyakkiSkullFace(ctx, tx, ty, sc, 'attack', true, f);
                    if (f >= 34) {
                        const bp = (f - 34) / Math.max(1, maxL - 34);
                        const bg = ctx.createRadialGradient(tx, ty, 12, tx, ty, 90 + bp * 240);
                        bg.addColorStop(0, '#ffffff');
                        bg.addColorStop(0.35, '#fca5a5');
                        bg.addColorStop(0.7, 'rgba(220, 38, 38, 0.78)');
                        bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                        ctx.fillStyle = bg;
                        ctx.beginPath(); ctx.arc(tx, ty, 90 + bp * 240, 0, Math.PI * 2); ctx.fill();
                    }
                }

                ctx.fillStyle = '#fecaca';
                ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 4;
                ctx.font = '900 22px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const txt = f >= 34 ? '👹💥 百鬼夜行・終焉大獄門!!' : '👹🌕 逢魔が時・百鬼大行進!!';
                ctx.strokeText(txt, W * 0.5, 86);
                ctx.fillText(txt, W * 0.5, 86);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isOumagatokiAwakened(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                hyakkiAudio.playYokaiRoar(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('👹 大獄門・怨嗟叩きつけ!!', fighter.x, fighter.y - 245, '#f87171');
                }
            } else if (moveKey === 'heavy') {
                // 強：百鬼大行進・三妖弾幕（提灯[上]・からかさ[中]・輪入道[下]）
                hyakkiAudio.playEerieFlute();
                battleCtx.spawnCallout('🏮☂️🔥 百鬼大行進・三妖弾幕!!', fighter.x, fighter.y - 255, '#fca5a5');
                const parade = [
                    { yokai: 'chochin', delay: 7,  yOff: -158, spd: 13.8, vy: 0.4, dmg: 60, level: 'high' },
                    { yokai: 'kasa',    delay: 14, yOff: -102, spd: 14.8, vy: 0,   dmg: 62, level: 'mid'  },
                    { yokai: 'wanyudo', delay: 21, yOff: -44,  spd: 16.5, vy: 0,   dmg: 68, level: 'low'  }
                ];
                parade.forEach(p => {
                    battleCtx.spawnProjectile({
                        kind: 'yokaiParadeProj',
                        name: '百鬼大行進・三妖弾幕',
                        delayFrames: p.delay,
                        y: fighter.y + p.yOff,
                        speed: awak ? p.spd * 1.12 : p.spd,
                        vy: p.vy,
                        radius: 32,
                        hitHeight: 100,
                        damage: awak ? Math.round(p.dmg * 1.12) : p.dmg,
                        hitLevel: p.level,
                        causesKnockdown: p.yokai === 'wanyudo' && awak,
                        data: { yokai: p.yokai, awak }
                    });
                });
            } else if (moveKey === 'fwdHeavy') {
                // →＋強：がしゃどくろ・大頭蓋圧殺（頭上から巨大髑髏が落下！）
                hyakkiAudio.playYokaiRoar(true);
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 240);
                const deltaX = Math.max(-50, Math.min(395, (rawTargetX - fighter.x) * dir));
                const pressX = Math.max(battleCtx.STAGE_LEFT + 34, Math.min(battleCtx.STAGE_RIGHT - 34, fighter.x + dir * Math.max(95, deltaX)));
                battleCtx.spawnCallout('💀⚡ がしゃどくろ・大頭蓋圧殺!!', pressX, battleCtx.GROUND_Y - 250, '#fca5a5');

                battleCtx.spawnEffect({
                    kind: 'gashadokuroCrush',
                    x: pressX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true,
                    data: { awak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 11 && fx.data && !fx.data.hitDone) {
                            hyakkiAudio.playSkullCrash();
                            ctx2.shakeScreen(17, 14);
                            ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 12, '#ef4444', '#fef08a', 170, 7, 16);
                            if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                                if (Math.abs(opponent.x - fx.x) <= (awak ? 114 : 102)) {
                                    fx.data.hitDone = true;
                                    fighter.hasHit = true;
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 80, '#ef4444', 24);
                                    ctx2.resolveHit(opponent, {
                                        name: 'がしゃどくろ・大頭蓋圧殺',
                                        variant: 'fwdHeavy',
                                        baseType: 'heavy',
                                        damage: awak ? 176 : 156,
                                        hitstun: 28,
                                        pushback: 22,
                                        launchVy: -10.8,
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
                // ↓＋強：黄泉の鬼火・怨念這い手
                hyakkiAudio.playEerieFlute();
                const rawTargetX = opponent ? opponent.x : (fighter.x + dir * 210);
                const deltaX = Math.max(-40, Math.min(350, (rawTargetX - fighter.x) * dir));
                const trapX = Math.max(battleCtx.STAGE_LEFT + 34, Math.min(battleCtx.STAGE_RIGHT - 34, fighter.x + dir * Math.max(85, deltaX)));
                battleCtx.spawnCallout('👻🔥 黄泉の鬼火・怨念這い手!!', trapX, battleCtx.GROUND_Y - 210, '#c084fc');

                battleCtx.spawnEffect({
                    kind: 'yomiHandsTrap',
                    x: trapX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true,
                    data: { awak, hitDone: false },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 9 && fx.data && !fx.data.hitDone && opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            if (Math.abs(opponent.x - fx.x) <= 98 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 105) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                ctx2.shakeScreen(12, 10);
                                ctx2.spawnHitSparks(opponent.x, battleCtx.GROUND_Y - 45, '#c084fc', 20);
                                ctx2.resolveHit(opponent, {
                                    name: '黄泉の鬼火・怨念這い手',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: awak ? 136 : 118,
                                    hitstun: 26,
                                    pushback: 10,
                                    meterGain: 14,
                                    hitLevel: 'low',
                                    causesKnockdown: false
                                });
                                if (!fighter.wasBlocked && opponent.hp > 0 && opponent.id !== 'matron') {
                                    opponent.burnTimer = Math.max(opponent.burnTimer || 0, 150);
                                    opponent.inkBlindTimer = Math.max(opponent.inkBlindTimer || 0, 120);
                                    ctx2.spawnCallout('👻 怨念呪詛!! (鬼火焼却＆闇夜鈍化)', opponent.x, opponent.y - 185, '#c084fc');
                                }
                            }
                        }
                    }
                });
            } else if (moveKey === 'special') {
                hyakkiAudio.playYokaiRoar(true);
                battleCtx.spawnCallout('👹💥 大百鬼・丸呑み怨嗟!!', fighter.x, fighter.y - 255, '#f87171');
            } else if (moveKey === 'super') {
                hyakkiAudio.playEerieFlute();
                hyakkiAudio.playYokaiRoar(true);
                battleCtx.flashScreen('#dc2626', 14);
                battleCtx.shakeScreen(18, 14);
                battleCtx.spawnCallout('👹🌕 奥義・百鬼夜行 終焉大行進!!', fighter.x, fighter.y - 265, '#fecaca');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 210));

                battleCtx.spawnEffect({
                    kind: 'hyakkiNightParadeSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 48,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const flurryFrames = [9, 15, 21, 27];
                        const finalFrame = 34;
                        if ((flurryFrames.includes(fx.frame) || fx.frame === finalFrame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === finalFrame;
                            if (Math.abs(opponent.x - fx.x) <= 220) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    hyakkiAudio.playSkullCrash();
                                    ctx2.flashScreen('#ffffff', 12);
                                    ctx2.shakeScreen(28, 20);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 110, '#ef4444', '#fef08a', 260, 10, 24);
                                    ctx2.spawnHitSparks(fx.x, battleCtx.GROUND_Y - 110, '#ef4444', 28);
                                } else {
                                    hyakkiAudio.playYokaiRoar(false);
                                    ctx2.shakeScreen(9, 8);
                                    ctx2.spawnHitSparks(opponent.x, opponent.y - 95, '#c084fc', 16);
                                }
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '百鬼夜行・終焉大獄門' : '百鬼大行進',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? 198 : 54,
                                    hitstun: isFinal ? 46 : 15,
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
            if (!opponent || opponent.hp <= 0 || opponent.id === 'matron') return;
            const mk = battleCtx && battleCtx.moveKey;
            if (mk === 'special' || (battleCtx && battleCtx.isGuardCrush)) {
                // 崩し『丸呑み怨嗟』：わずかに魂吸収(+55HP)
                battleCtx.heal(fighter, 55);
                battleCtx.spawnCallout('👹 魂吸収 +55 HP', fighter.x, fighter.y - 235, '#c084fc');
            }
            if (isOumagatokiAwakened(fighter) || mk === 'heavy' || mk === 'fwdHeavy' || mk === 'special') {
                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 120);
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { oumaAwakened: false, curseTick: 0 });
            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            // HP45%以下で『逢魔が時・大百鬼覚醒』発動！
            if (!cs.oumaAwakened && fighter.hp > 0 && hpPct <= 0.45 && playing) {
                cs.oumaAwakened = true;
                hyakkiAudio.playEerieFlute();
                hyakkiAudio.playSkullCrash();
                battleCtx.flashScreen('#dc2626', 14);
                battleCtx.shakeScreen(20, 15);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 140, '#dc2626', '#c084fc', 240, 10, 22);
                battleCtx.spawnCallout('👹🌕 逢魔が時・大百鬼覚醒!! (紅月顕現・攻撃+18%・ゲージ自動回復!)', fighter.x, fighter.y - 265, '#fecaca');
                const opp = battleCtx.opponent;
                if (opp && opp.hp > 0 && Math.abs(opp.x - fighter.x) < 260) {
                    opp.vx = (opp.x >= fighter.x ? 1 : -1) * 18;
                }
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.oumaAwakened && fighter.state !== 'attack') {
                cs.oumaAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.28;
            fighter.atkMult = Number((baseAtk * (cs.oumaAwakened ? 1.18 : 1.0)).toFixed(3));
            if (cs.oumaAwakened && playing) {
                fighter.meter = Math.min(100, (fighter.meter || 0) + 0.14);
            }
        }
    });
})();
