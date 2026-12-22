'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入キャラ（プラン3『黄金の万馬券争奪戦』必須枠）：
 * カジノの紅女帝「ルーレット・クイーン」(roulettequeen)
 * - 解放条件：2周目（裏チャレンジ）裏S21以降で「カウンターヒット2回以上」または「累計14HIT以上決めて勝利」で乱入＆撃破！
 * - 見た目：深紅のカジノドレス＆漆黒テーラードベスト、優雅なダークバーガンディの艶髪＋黄金ティアラ髪飾り＆ダイヤピアス。
 *   後ろ手に扇状のトランプ（backArm IK）、前手に回転する黄金の『ルーレット・チャクラム（盤盾）』を装備！
 * - 固有スキル①『運命のルーレット抽選（RED / BLACK / GREEN 0）』：
 *   強・↓＋強・崩のたびにルーレットが回転して運命の色が確定（氷・拘束ゼロの爽快カジノスタイル！）：
 *   ・🔴 RED（ハイローラー紅焔）：6秒間、攻撃力+15%＆紅蓮オーラ！
 *   ・⚫ BLACK（クールディーラー加速）：6秒間、移動速度＆弾速+18%＋被弾時に周囲へ自動チップ散弾反撃（CT2.5秒）！
 *   ・🟢 GREEN 0（大当たり0）：HP+65回復＆ゲージ+22%＆次の技が『オールイン1.3倍』強化！
 * - 固有スキル②『往復ブーメラン＆2段バウンド跳弾』：
 *   ・強『ルーレット・ブーメラン投げ』：巨大ルーレット盤が前方260pxで折り返して手元へ戻る往復2ヒット軌道！
 *   ・↓＋強『跳弾ポーカーチップ』：地面を2回跳ねながら飛ぶ変則バウンド下段弾！
 * - 固有スキル③『VIPテーブル解禁・紅の女帝モード（HP40%以下ピンチ覚醒）』：
 *   背後に黄金のトランプ4スート後光（♠♥♦♣）＆金貨が舞い、攻撃力+14%・ゲージ自動回復・GREEN 0確率大幅UP！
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

    const queenAudio = {
        // トランプ一閃のシャープな風切り音「シュッ！」
        playCardSlice(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const dur = heavy ? 0.12 : 0.07;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.0);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const hp = ac.createBiquadFilter();
                hp.type = 'bandpass';
                hp.frequency.setValueAtTime(heavy ? 2800 : 3800, now);
                hp.Q.value = 1.8;
                const g = ac.createGain();
                g.gain.setValueAtTime(heavy ? 0.30 : 0.20, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(hp); hp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.01);
            } catch (_) {}
        },
        // カジノチップの乾いた「チャリン！カチャカチャ！」
        playChipClink(count) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const n = Math.max(1, Math.min(5, count || 3));
            for (let i = 0; i < n; i++) {
                const t0 = now + i * 0.032;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                const baseF = 2400 + (i % 3) * 420;
                o.frequency.setValueAtTime(baseF, t0);
                o.frequency.exponentialRampToValueAtTime(baseF * 1.15, t0 + 0.04);
                g.gain.setValueAtTime(0.11, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.075);
            }
        },
        // ルーレット玉の高速回転カタカタ音
        playRouletteSpin() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            for (let i = 0; i < 6; i++) {
                const t0 = now + i * (0.025 + i * 0.005);
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(1450 + (i % 2) * 260, t0);
                o.frequency.exponentialRampToValueAtTime(620, t0 + 0.024);
                g.gain.setValueAtTime(0.10, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.028);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.03);
            }
        },
        // 大当たり GREEN 0 ＆ VIP覚醒ベルファンファーレ
        playJackpotBell(big) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const notes = big ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98] : [783.99, 1046.5, 1318.5];
            notes.forEach((f, i) => {
                const t0 = now + i * 0.045;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.14, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + (big ? 0.34 : 0.22));
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + (big ? 0.36 : 0.24));
            });
            this.playChipClink(big ? 5 : 3);
        }
    };

    function isVipAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.vipAwakened);
    }

    // ルーレット色抽選＆バフ反映
    function spinFateRoulette(fighter, battleCtx) {
        const cs = fighter.customState || (fighter.customState = { vipAwakened: false, rouletteColor: 'none', rouletteTimer: 0, allInReady: false, blackCounterCd: 0 });
        const awak = !!cs.vipAwakened;
        const r = Math.random();
        const greenChance = awak ? 0.34 : 0.20;
        let result = 'red';
        if (r < greenChance) result = 'green';
        else if (r < greenChance + (1 - greenChance) * 0.5) result = 'red';
        else result = 'black';

        cs.rouletteColor = result;
        cs.rouletteTimer = 360; // 約6秒間

        if (result === 'green') {
            cs.allInReady = true;
            queenAudio.playJackpotBell(false);
            battleCtx.heal(fighter, 65);
            fighter.meter = Math.min(100, (fighter.meter || 0) + 22);
            battleCtx.spawnImpactRing(fighter.x, fighter.y - 110, '#10b981', '#fef08a', 135, 5, 14);
            battleCtx.spawnCallout('🟢 00 JACKPOT!! (HP+65 / ゲージ+22% / 次撃1.3倍!)', fighter.x, fighter.y - 225, '#4ade80');
        } else if (result === 'red') {
            queenAudio.playRouletteSpin();
            battleCtx.spawnCallout('🔴 RED BET!! (6秒間 攻撃力+15%!)', fighter.x, fighter.y - 215, '#fb7185');
        } else {
            queenAudio.playRouletteSpin();
            battleCtx.spawnCallout('⚫ BLACK BET!! (6秒間 高速化＆チップ反撃!)', fighter.x, fighter.y - 215, '#e2e8f0');
        }
        return result;
    }

    // 黄金ルーレット盤（チャクラム／武器／演出共通）描画
    function drawRouletteWheel(ctx, x, y, radius, rot, highlightColor, awak) {
        ctx.save();
        ctx.translate(x, y);
        const r = radius || 24;

        if (awak || highlightColor === 'green') {
            const gg = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.45);
            gg.addColorStop(0, highlightColor === 'green' ? 'rgba(52, 211, 153, 0.52)' : 'rgba(250, 204, 21, 0.45)');
            gg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = gg;
            ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2); ctx.fill();
        }

        ctx.rotate(rot || 0);

        // 外側マホガニー＆黄金リム
        ctx.fillStyle = '#451a03';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = Math.max(2, r * 0.11);
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 12分割の赤・黒・緑0ポケット
        const segs = 12;
        for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * Math.PI * 2;
            const a1 = ((i + 1) / segs) * Math.PI * 2;
            ctx.fillStyle = (i === 0) ? '#10b981' : (i % 2 === 1 ? '#dc2626' : '#09090b');
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, r * 0.84, a0, a1);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 0.9;
            ctx.stroke();
        }

        // 内側の黄金スピナー十字
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = Math.max(1.8, r * 0.09);
        ctx.beginPath();
        ctx.moveTo(-r * 0.36, 0); ctx.lineTo(r * 0.36, 0);
        ctx.moveTo(0, -r * 0.36); ctx.lineTo(0, r * 0.36);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();

        // 転がる白い象牙ルーレット玉
        const ballAng = -(rot || 0) * 1.8;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(Math.cos(ballAng) * r * 0.68, Math.sin(ballAng) * r * 0.68, Math.max(2.2, r * 0.10), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // カジノポーカーチップ描画
    function drawPokerChip(ctx, x, y, r, color, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.fillStyle = color || '#dc2626';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, r || 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(0, 0, (r || 13) * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fef08a';
        ctx.font = `900 ${Math.round((r || 13) * 0.78)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♦', 0, 1);
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'roulettequeen',
        name: 'ルーレット・クイーン',
        title: '🎰 カジノの紅女帝',
        type: 'weapon',
        rawTypeLabel: '中距離テクニカル・ルーレット抽選＆ブーメラン',
        color: '#e11d48',
        subColor: '#facc15',
        cardColorClass: 'text-rose-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S21〜・カウンター2回/累計14HIT勝利）で解放',
        rumorHint: '裏チャレンジ21戦目以降、カウンターヒットを2回以上決めるか累計14HIT以上の猛攻で勝利すると、黄金のルーレット盤を操る麗しきカジノの女帝が乱入するらしい…（2周目限定）',
        desc: '運命のルーレット抽選(赤/黒/緑0)・往復ブーメラン盤・跳弾チップ',
        summary: '黄金のルーレット盤とポーカーチップを操るクールなカジノ女帝！強『ルーレット・ブーメラン』は往復2ヒット軌道、↓＋強は床を跳ねるバウンドチップ！技ごとに赤(攻+15%)・黒(加速＆チップ反撃)・緑0(回復＆次撃1.3倍)を抽選！HP40%以下で『VIP女帝モード』覚醒！',

        headRx: 17.5,
        headRy: 20.5,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1090,
            atk: 1.09,
            speed: 6.5,
            cpuSpeed: 6.0,
            mtr: 1.12,
            jumpVy: -17.4,
            hpStep: 76,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'トランプ・スラッシュ連撃',
                cmd: '弱（鋭いトランプ＆チップの連斬）',
                attr: 'high',
                damage: 53,
                range: 190,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.6, hitstun: 16, pushback: 9
            },
            light2: {
                name: 'カジノチップ連弾',
                attr: 'high',
                damage: 59,
                range: 206,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'ルーレットエッジ斬り上げ',
                attr: 'mid',
                damage: 88,
                range: 224,
                startup: 5, active: 7, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'ロイヤル・フラッシュ斬',
                attr: 'mid',
                damage: 132,
                range: 238,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: 'ルーレット・ブーメラン投げ',
                cmd: '強（往復2ヒットブーメラン盤＋運命ルーレット抽選!）',
                attr: 'high',
                damage: 112,
                range: 290,
                startup: 7, active: 9, recovery: 12,
                lungeSpeed: 0.8, hitstun: 22, pushback: 15,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '跳弾ポーカーチップ・バウンド弾',
                cmd: '↓＋強（地面を2回跳ねる変則バウンド下段弾!）',
                attr: 'low',
                damage: 108,
                range: 280,
                startup: 7, active: 8, recovery: 13,
                lungeSpeed: 1.0, hitstun: 23, pushback: 14,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: 'ディーラー・スライドステップ',
                cmd: '→＋強（中段・低姿勢スライディング踏み込み斬り!）',
                attr: 'mid',
                damage: 134,
                range: 262,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 16.2, hitstun: 25, pushback: 19,
                knockdown: true
            },
            special: {
                name: 'オールイン・チップタワー崩し',
                cmd: '崩しボタン（巨大チップ塔でガード粉砕＋強制ルーレット!）',
                attr: 'break',
                damage: 152,
                range: 268,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.2, hitstun: 28, pushback: 22,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: 'ロイヤル・ルーレット・オールイン!!',
                cmd: '超必殺（巨大カジノ盤00大当たり＆金貨トランプ嵐!!）',
                attr: 'super',
                damage: 355,
                range: 500,
                startup: 6, active: 36, recovery: 16,
                lungeSpeed: 0, hitstun: 44, pushback: 34,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                vipAwakened: false,
                rouletteColor: 'none',
                rouletteTimer: 0,
                allInReady: false,
                blackCounterCd: 0
            };
        },

        // 美しいクール美女カジノディーラー顔（単一描画）
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 17.5;
            const ry = headInfo.headRy || 20.5;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const awak = isVipAwakened(fighter);
            const rCol = (fighter && fighter.customState && fighter.customState.rouletteColor) || 'none';
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            if (headInfo.isPortrait) {
                const bg = ctx.createRadialGradient(0, -2, 3, 0, 0, 32);
                bg.addColorStop(0, awak ? 'rgba(250, 204, 21, 0.78)' : (rCol === 'green' ? 'rgba(16, 185, 129, 0.65)' : 'rgba(225, 29, 72, 0.65)'));
                bg.addColorStop(1, '#12040a');
                ctx.fillStyle = bg;
                ctx.fillRect(-30, -30, 60, 60);
            }

            // 艶やかなダークバーガンディの波打つサイドロングヘア
            const hairG = H.cGrad(ctx, 'queen_hair', 'linear', [-20, -24, 20, 24], [
                [0, '#4c0519'],
                [0.5, '#2b0612'],
                [1, '#090306']
            ]);
            ctx.fillStyle = hairG;
            ctx.strokeStyle = '#090306';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(-17, -10);
            ctx.quadraticCurveTo(-24, 8, -21, 27);
            ctx.lineTo(19, 24);
            ctx.quadraticCurveTo(22, 6, 17, -10);
            ctx.quadraticCurveTo(0, -26, -17, -10);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 黄金のミニティアラ（クイーン冠）
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-11, -18); ctx.lineTo(-13, -27); ctx.lineTo(-5, -22);
            ctx.lineTo(0, -30);   ctx.lineTo(5, -22);   ctx.lineTo(13, -27); ctx.lineTo(11, -18);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(0, -22, 2.2, 0, Math.PI * 2); ctx.fill();

            // ほっそり首＆黒チョーカー（金ダイヤチャーム）
            ctx.fillStyle = '#ecc0a4';
            ctx.fillRect(-5.2, ry - 5, 10.4, 14);
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-5.8, ry + 1, 11.6, 3.2);
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(0.5, ry + 2.6, 1.8, 0, Math.PI * 2); ctx.fill();

            // 左耳＆揺れるゴールデンダイヤピアス
            ctx.fillStyle = '#f6cfb5';
            ctx.beginPath(); ctx.ellipse(-rx + 1.5, 1.5, 3.0, 5.0, -0.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(-rx + 1.5, 5.5); ctx.lineTo(-rx + 4.0, 8.8); ctx.lineTo(-rx + 1.5, 12.0); ctx.lineTo(-rx - 1.0, 8.8);
            ctx.closePath(); ctx.fill();

            // 透明感のあるクール美女Vライン小顔輪郭
            const fg = H.cGrad(ctx, 'queen_face', 'radial', [3, -4, 3, 0, 0, 23], [
                [0, '#fff7f2'],
                [0.65, '#fce0ce'],
                [1, '#e2b294']
            ]);
            ctx.fillStyle = fg;
            ctx.strokeStyle = '#9c6648';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-rx + 1.8, -8);
            ctx.quadraticCurveTo(-rx + 1.5, -ry, 0.5, -ry);
            ctx.quadraticCurveTo(rx + 1.0, -ry, rx + 0.5, -7);
            ctx.quadraticCurveTo(rx, 7.5, 10.5, ry - 4.5);
            ctx.quadraticCurveTo(3.5, ry + 0.8, 0.5, ry + 0.5);
            ctx.quadraticCurveTo(-8.5, ry - 2.0, -rx + 2.4, 6.5);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 右頬の小さなダイヤ紋様メイク
            ctx.fillStyle = '#e11d48';
            ctx.beginPath();
            ctx.moveTo(12.2, 3.2); ctx.lineTo(14.0, 5.2); ctx.lineTo(12.2, 7.2); ctx.lineTo(10.4, 5.2);
            ctx.closePath(); ctx.fill();

            // クールな美眉
            ctx.strokeStyle = '#2b0612';
            ctx.lineWidth = 1.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-11.5, -8.8); ctx.quadraticCurveTo(-6.8, -10.6, -2.4, isAtk ? -7.4 : -8.2);
            ctx.moveTo(5.2, isAtk ? -7.4 : -8.2); ctx.quadraticCurveTo(9.8, -10.6, 13.8, -8.8);
            ctx.stroke();

            // クールなエメラルド×ゴールドの切れ長美人瞳
            const eyeY = -2.8;
            [-5.8, 8.6].forEach((ex, i) => {
                if (isDead) {
                    ctx.strokeStyle = '#2b0612'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.moveTo(ex - 3.5, eyeY - 2); ctx.lineTo(ex + 3.5, eyeY + 2); ctx.moveTo(ex + 3.5, eyeY - 2); ctx.lineTo(ex - 3.5, eyeY + 2); ctx.stroke();
                    return;
                }
                const ryEye = isHurt ? 1.5 : 3.0;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.3, ryEye, i === 0 ? 0.06 : -0.06, 0, Math.PI * 2); ctx.fill();
                const irisG = ctx.createLinearGradient(ex, eyeY - ryEye, ex, eyeY + ryEye);
                if (awak) {
                    irisG.addColorStop(0, '#991b1b'); irisG.addColorStop(0.55, '#f59e0b'); irisG.addColorStop(1, '#fef08a');
                } else {
                    irisG.addColorStop(0, '#064e3b'); irisG.addColorStop(0.55, '#10b981'); irisG.addColorStop(1, '#fde047');
                }
                ctx.fillStyle = irisG;
                ctx.beginPath(); ctx.ellipse(ex + 0.4, eyeY, 2.5, ryEye * 0.92, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#09090b';
                ctx.beginPath(); ctx.arc(ex + 0.5, eyeY, 1.15, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(ex - 0.6, eyeY - 1.0, 1.0, 0, Math.PI * 2); ctx.fill();
                // 切れ長アイライン＆跳ね上げまつ毛
                ctx.strokeStyle = '#090306'; ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(ex - 4.6, eyeY - 0.2);
                ctx.quadraticCurveTo(ex, eyeY - 3.6, ex + 4.8, eyeY - 0.6);
                ctx.stroke();
            });

            // 繊細な鼻筋
            ctx.strokeStyle = 'rgba(156, 102, 72, 0.72)'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(2.4, -0.5); ctx.lineTo(3.8, 4.5); ctx.lineTo(1.8, 5.2); ctx.stroke();

            // 深紅の艶ルージュ（余裕の不敵笑み）
            const mouthY = 11.4;
            if (isHurt) {
                ctx.fillStyle = '#881337';
                ctx.beginPath(); ctx.ellipse(2, mouthY, 3.8, 2.8, 0, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillStyle = '#dc2626';
                ctx.beginPath();
                ctx.moveTo(-3.2, mouthY);
                ctx.quadraticCurveTo(2.0, mouthY - 1.5, 7.2, mouthY - 0.8);
                ctx.quadraticCurveTo(2.2, mouthY + (isAtk ? 4.2 : 3.0), -3.2, mouthY);
                ctx.closePath(); ctx.fill();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
                ctx.beginPath(); ctx.ellipse(2.6, mouthY + 1.1, 1.5, 0.6, 0, 0, Math.PI * 2); ctx.fill();
            }

            // エレガントな斜め流し前髪＆髪ツヤハイライト
            ctx.fillStyle = hairG;
            ctx.beginPath();
            ctx.moveTo(-rx - 1, -6);
            ctx.quadraticCurveTo(-rx, -ry - 4, 1, -ry - 3.5);
            ctx.quadraticCurveTo(rx + 2, -ry - 3, rx + 1.5, -5);
            ctx.lineTo(12, -11); ctx.quadraticCurveTo(2, -7, -6, -13); ctx.lineTo(-14, -5);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(253, 164, 175, 0.45)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(-10, -16); ctx.quadraticCurveTo(0, -19, 11, -14); ctx.stroke();

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isVipAwakened(fighter);
            const cs = (fighter && fighter.customState) || {};
            const rCol = (cs.rouletteTimer > 0) ? (cs.rouletteColor || 'none') : 'none';
            const breath = Math.sin(t * 0.12) * 1.8;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 86);
            }

            let hipX = 0;
            let hipY = pose === 'crouch' ? -66 : -92 + breath * 0.4;
            let torsoLean = 0.04;
            let lFootX = -16, lFootY = -5;
            let rFootX = 18,  rFootY = -5;
            let lHandX = -16, lHandY = -108 + breath;
            let rHandX = 28,  rHandY = -118 + breath;

            if (pose === 'walk') {
                const cyc = t * 0.30;
                lFootX = -13 + Math.sin(cyc) * 20;
                rFootX = 15 - Math.sin(cyc) * 20;
                lFootY = -5 - Math.max(0, Math.cos(cyc)) * 8;
                rFootY = -5 - Math.max(0, -Math.cos(cyc)) * 8;
            } else if (pose === 'crouch') {
                torsoLean = 0.18;
                rHandX = 26; rHandY = -92;
            } else if (pose === 'hit' || pose === 'dizzy') {
                torsoLean = -0.22; hipX = -6;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.3;
                if (atkVar === 'fwdHeavy') {
                    // ディーラー・スライドステップ低姿勢
                    hipY = -56;
                    torsoLean = -0.32;
                    rFootX = 16 + ext * 50; rFootY = -10;
                    rHandX = 32 + ext * 38; rHandY = -88;
                } else {
                    torsoLean = 0.24 * ext;
                    rHandX = 32 + ext * 48; rHandY = -124;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 54;
            const shY = hipY - cosT * 54;

            // ① 覚醒＆ルーレット色オーラ（背後：黄金トランプスート後光）
            if (pose !== 'ko' && (awak || rCol !== 'none')) {
                const auraRgb = awak
                    ? '250, 204, 21'
                    : (rCol === 'green' ? '16, 185, 129' : (rCol === 'red' ? '239, 68, 68' : '148, 163, 184'));
                const ag = ctx.createRadialGradient(0, -90, 12, 0, -90, awak ? 98 : 74);
                ag.addColorStop(0, `rgba(${auraRgb}, 0.42)`);
                ag.addColorStop(1, `rgba(${auraRgb}, 0)`);
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(0, -90, awak ? 98 : 74, 0, Math.PI * 2); ctx.fill();

                if (awak) {
                    const suits = ['♠', '♥', '♦', '♣'];
                    ctx.font = '900 18px serif';
                    ctx.textAlign = 'center';
                    for (let s = 0; s < 4; s++) {
                        const a = t * 0.05 + (s / 4) * Math.PI * 2;
                        ctx.fillStyle = (s === 1 || s === 2) ? '#fb7185' : '#fef08a';
                        ctx.fillText(suits[s], Math.cos(a) * 56, -98 + Math.sin(a) * 58);
                    }
                }
            }

            // ② 後ろ腕（逆関節防止 'backArm'）＋扇状に広げたトランプ束！
            const lElb = H.solveIK(shX - 11, shY + 5, lHandX, lHandY, 26, 26, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 11, shY + 5, lElb.jx, lElb.jy, 8.2, 6.8, '#09090b', '#020617');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 6.8, 5.4, '#f6cfb5', '#8b573c');
            if (pose !== 'ko') {
                for (let c = -1; c <= 1; c++) {
                    ctx.save();
                    ctx.translate(lHandX - 4, lHandY - 4);
                    ctx.rotate(-0.4 + c * 0.25);
                    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.2;
                    ctx.fillRect(-5, -14, 10, 15); ctx.strokeRect(-5, -14, 10, 15);
                    ctx.restore();
                }
            }

            // ③ 脚（すっきり黒タイツ＋深紅ヒールブーツ：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 7.5, hipY, lFootX, lFootY, 44, 43, 1, 'leg');
            const rKnee = H.solveIK(hipX + 7.5, hipY, rFootX, rFootY, 44, 43, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 7.5, hipY, lKnee.jx, lKnee.jy, 10.2, 7.6, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 7.6, 5.8, '#09090b', '#020617');
            H.drawRoundedLimb(ctx, hipX + 7.5, hipY, rKnee.jx, rKnee.jy, 10.2, 7.6, '#27272a', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 7.6, 5.8, '#18181b', '#020617');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#9f1239';
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(ft[0] - 7, ft[1] - 4, 21, 9, 3); ctx.fill(); ctx.stroke();
            });

            // ④ 胴体（深紅カジノドレス＆黒ディーラーベスト＆金のトランプ縁スカート）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // スリット入り深紅ロングテールスカート
            ctx.fillStyle = '#9f1239';
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-14, -4); ctx.lineTo(14, -4);
            ctx.lineTo(22, 34);  ctx.lineTo(4, 20); ctx.lineTo(-24, 38);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 漆黒テーラード・カジノベスト＋白シャツ＋黄金ネクタイ
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-16, -58); ctx.quadraticCurveTo(0, -62, 16, -58);
            ctx.lineTo(13, 2);    ctx.lineTo(-13, 2);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(-7, -58); ctx.lineTo(7, -58); ctx.lineTo(1, -24); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#e11d48';
            ctx.beginPath(); ctx.moveTo(-2, -52); ctx.lineTo(3, -52); ctx.lineTo(2, -26); ctx.lineTo(-1, -26); ctx.closePath(); ctx.fill();

            state.drawFace(ctx, { x: 2, y: -65, scale: 1.04 });
            ctx.restore();

            // ⑤ 前腕＋回転する黄金の『ルーレット・チャクラム盤』！
            const rElb = H.solveIK(shX + 11, shY + 5, rHandX, rHandY, 26, 26, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 11, shY + 5, rElb.jx, rElb.jy, 8.5, 7.0, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 7.0, 5.6, '#fce0ce', '#8b573c');

            const boomerangOut = (pose === 'attack' && atkVar === 'heavy' && af >= 6 && af <= 24);
            if (pose !== 'ko' && !boomerangOut) {
                drawRouletteWheel(ctx, rHandX + 10, rHandY - 2, awak ? 26 : 22, t * 0.12, rCol, awak);
            }

            // 頭上ステータスバッジ（左向き反転補正付き）
            if (pose !== 'ko' && (awak || rCol !== 'none' || cs.allInReady)) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 140);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 136;
                const bCol = cs.allInReady ? '#10b981' : (rCol === 'red' ? '#ef4444' : (rCol === 'black' ? '#94a3b8' : '#facc15'));
                ctx.fillStyle = 'rgba(18, 4, 10, 0.92)';
                ctx.strokeStyle = bCol; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.5px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                const txt = cs.allInReady
                    ? '🟢 00 ALL-IN 待機(1.3倍!)'
                    : (rCol === 'red'
                        ? '🔴 RED BET (攻撃+15%)'
                        : (rCol === 'black' ? '⚫ BLACK BET (加速＆反撃)' : '👑 VIP女帝モード覚醒!!'));
                ctx.fillText(txt, 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'rouletteBoomerang') {
                // 往復ブーメラン・ルーレット盤 (worldSpace)
                const rCol = (effect.data && effect.data.rCol) || 'none';
                const returning = !!(effect.data && effect.data.returning);
                drawRouletteWheel(ctx, effect.x, effect.y, returning ? 34 : 30, f * 0.42, rCol, awak);
            } else if (effect.kind === 'bounceChipProj') {
                const col = (effect.data && effect.data.col) || '#e11d48';
                drawPokerChip(ctx, 0, 0, 15, col, f * 0.35);
            } else if (effect.kind === 'chipTowerBreak') {
                // 崩し『オールイン・チップタワー崩し』(worldSpace)
                const fade = f > 18 ? Math.max(0, 1 - (f - 18) / 10) : 1;
                const collapse = f >= 9 ? (f - 9) * 5.5 : 0;
                ctx.save();
                ctx.globalAlpha = fade;
                const cols = ['#dc2626', '#09090b', '#10b981', '#facc15', '#dc2626', '#09090b'];
                for (let k = 0; k < 6; k++) {
                    const cx = effect.x + (k % 2 === 0 ? -1 : 1) * collapse * (0.4 + k * 0.14);
                    const cy = effect.y - 18 - k * 24 + collapse * 0.6;
                    ctx.fillStyle = cols[k];
                    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.ellipse(cx, cy, 34, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'royalRouletteSuper') {
                // 超必殺『ロイヤル・ルーレット・オールイン!!』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x, gY = effect.y;
                const fade = f > 42 ? Math.max(0, 1 - (f - 42) / 10) : 1;

                ctx.save();
                ctx.globalAlpha = fade;

                // 深紅＆エメラルドのVIPカジノテーブル背景
                const bg = ctx.createRadialGradient(W * 0.5, Ht * 0.45, 30, W * 0.5, Ht * 0.45, 480);
                bg.addColorStop(0, 'rgba(6, 78, 59, 0.72)');
                bg.addColorStop(0.65, 'rgba(136, 19, 55, 0.78)');
                bg.addColorStop(1, 'rgba(9, 3, 8, 0.88)');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, W, Ht);

                // 中央で高速回転する特大ルーレット盤！
                drawRouletteWheel(ctx, tx, gY - 125, 115, f * 0.25, 'green', true);

                // 飛び交うポーカーチップ＆トランプ嵐！
                const chipCols = ['#dc2626', '#10b981', '#facc15', '#09090b'];
                for (let k = 0; k < 8; k++) {
                    const ang = f * 0.24 + (k / 8) * Math.PI * 2;
                    const rad = 140 - Math.min(80, f * 1.8);
                    drawPokerChip(ctx, tx + Math.cos(ang) * rad, gY - 120 + Math.sin(ang) * (rad * 0.65), 16, chipCols[k % 4], f * 0.3 + k);
                }

                // 00 JACKPOT バナー
                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#064e3b';
                ctx.lineWidth = 4;
                ctx.font = '900 28px "Noto Sans JP", serif';
                ctx.textAlign = 'center';
                const cap = f >= 26 ? '🟢🎰 00 JACKPOT!! ロイヤル・オールイン!!' : '🎰 ロイヤル・ルーレット・オールイン!!';
                ctx.strokeText(cap, W * 0.5, 86);
                ctx.fillText(cap, W * 0.5, 86);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isVipAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { vipAwakened: false, rouletteColor: 'none', rouletteTimer: 0, allInReady: false, blackCounterCd: 0 });
            const isBlackFast = (cs.rouletteTimer > 0 && cs.rouletteColor === 'black');
            const allInMult = cs.allInReady ? 1.30 : 1.0;

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                queenAudio.playCardSlice(moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainFwd');
                if (moveKey === 'chainLow' || moveKey === 'chainLight') queenAudio.playChipClink();
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                queenAudio.playCardSlice(true);
                if (moveKey === 'comboFinish') queenAudio.playJackpotBell(); else queenAudio.playRouletteSpin();
            } else if (moveKey === 'heavy') {
                // 強：往復ブーメラン・ルーレット盤投げ（行き＋帰りの最大2ヒット！）＋ルーレット色抽選！
                const rCol = spinFateRoulette(fighter, battleCtx);
                const useMult = (rCol === 'green') ? 1.30 : allInMult;
                if (cs.allInReady && rCol !== 'green') cs.allInReady = false;

                battleCtx.spawnCallout('🎰 ルーレット・ブーメラン!! (往復軌道)', fighter.x, fighter.y - 200, '#fde047');
                const startX = fighter.x + dir * 42;
                const spdOut = (isBlackFast ? 15.8 : 13.4);

                battleCtx.spawnEffect({
                    kind: 'rouletteBoomerang',
                    x: startX,
                    y: fighter.y - 110,
                    vx: dir * spdOut,
                    vy: 0,
                    life: 54,
                    worldSpace: true,
                    data: { awak, rCol, returning: false, hitOut: false, hitBack: false, startX },
                    onUpdate(fx, ctx2) {
                        // 18フレーム目で折り返して手元へ帰還するブーメラン軌道！
                        if (!fx.data.returning && fx.frame >= 18) {
                            fx.data.returning = true;
                            queenAudio.playCardSlice(true);
                        }
                        if (fx.data.returning) {
                            const targetReturnX = fighter ? fighter.x : fx.data.startX;
                            const dx = targetReturnX - fx.x;
                            const step = (isBlackFast ? 16.8 : 14.4);
                            fx.vx = Math.sign(dx || -dir) * step;
                            if (Math.abs(dx) <= 28 && fx.frame >= 26) {
                                fx.life = 0;
                                return;
                            }
                        }
                        if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            const canHitNow = fx.data.returning ? !fx.data.hitBack : !fx.data.hitOut;
                            if (canHitNow && Math.abs(opponent.x - fx.x) <= 46 && Math.abs((opponent.y - 95) - fx.y) <= 105) {
                                if (fx.data.returning) fx.data.hitBack = true;
                                else fx.data.hitOut = true;
                                fighter.hasHit = true;
                                queenAudio.playChipClink(3);
                                ctx2.spawnHitSparks(fx.x, fx.y, fx.data.returning ? '#fde047' : '#e11d48', 16);
                                ctx2.resolveHit(opponent, {
                                    name: fx.data.returning ? 'ルーレット・ブーメラン(帰り)' : 'ルーレット・ブーメラン(行き)',
                                    variant: 'heavy',
                                    baseType: 'heavy',
                                    damage: Math.round((fx.data.returning ? 74 : 84) * useMult),
                                    hitstun: 22,
                                    pushback: fx.data.returning ? 16 : 8,
                                    meterGain: 12,
                                    hitLevel: 'high',
                                    causesKnockdown: fx.data.returning
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：床を2回ポーンと跳ねながら飛ぶ『跳弾ポーカーチップ』！
                queenAudio.playChipClink(4);
                battleCtx.spawnCallout('♦️ 跳弾ポーカーチップ・バウンド弾!!', fighter.x, fighter.y - 195, '#fb7185');
                const usedMult = cs.allInReady ? 1.30 : 1.0;
                cs.allInReady = false;
                battleCtx.spawnProjectile({
                    kind: 'bounceChipProj',
                    name: '跳弾ポーカーチップ',
                    delayFrames: 5,
                    x: fighter.x + dir * 40,
                    y: fighter.y - 82,
                    speed: isBlackFast ? 14.5 : 12.2,
                    vy: 5.5,
                    gravity: 0.42,
                    life: 58,
                    radius: 30,
                    hitHeight: 96,
                    damage: Math.round(108 * usedMult),
                    hitLevel: 'low',
                    causesKnockdown: true,
                    data: { col: (cs.rouletteColor === 'green') ? '#10b981' : '#dc2626', bounces: 0 },
                    onUpdate(fx) {
                        if (fx.y >= battleCtx.GROUND_Y - 14 && fx.vy > 0 && fx.data.bounces < 2) {
                            fx.y = battleCtx.GROUND_Y - 15;
                            fx.vy = -(9.4 - fx.data.bounces * 1.8);
                            fx.data.bounces++;
                            queenAudio.playChipClink(2);
                        }
                    }
                });
            } else if (moveKey === 'fwdHeavy') {
                queenAudio.playCardSlice(true);
                battleCtx.spawnCallout('♠️ ディーラー・スライドステップ!!', fighter.x, fighter.y - 205, '#fde047');
            } else if (moveKey === 'special') {
                // 崩し：オールイン・チップタワー崩し＋強制ルーレット抽選！
                spinFateRoulette(fighter, battleCtx);
                queenAudio.playChipClink(5);
                const towerX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * Math.min(250, Math.max(85, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 150);
                battleCtx.spawnCallout('🎰💥 オールイン・チップタワー崩し!!', towerX, battleCtx.GROUND_Y - 215, '#fde047');
                battleCtx.spawnEffect({
                    kind: 'chipTowerBreak',
                    x: towerX,
                    y: battleCtx.GROUND_Y,
                    life: 28,
                    worldSpace: true
                });
            } else if (moveKey === 'super') {
                // 超必殺：ロイヤル・ルーレット・オールイン!!
                queenAudio.playJackpotBell(true);
                battleCtx.flashScreen('#e11d48', 12);
                battleCtx.shakeScreen(15, 11);
                battleCtx.spawnCallout('🎰👑 ロイヤル・ルーレット・オールイン!!', fighter.x, fighter.y - 235, '#fef08a');
                const usedMult = cs.allInReady ? 1.20 : 1.0;
                cs.allInReady = false;

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * Math.min(430, Math.max(110, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 195);

                battleCtx.spawnEffect({
                    kind: 'royalRouletteSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 52,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [9, 16, 23, 30, 36];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -35 && Math.abs(opponent.x - fx.x) <= 230;
                            if (inFront) {
                                const isFinal = (fx.frame === 36);
                                fighter.hasHit = true;
                                if (isFinal) {
                                    queenAudio.playJackpotBell(true);
                                    ctx2.flashScreen('#fef08a', 10);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 105, '#10b981', '#facc15', 225, 8, 20);
                                } else {
                                    queenAudio.playChipClink(2);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 8, isFinal ? 16 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, isFinal ? '#fef08a' : '#e11d48', isFinal ? 28 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '00 JACKPOT ロイヤル斬撃' : 'チップ＆トランプ嵐',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: Math.round((isFinal ? (awak ? 174 : 156) : (awak ? 60 : 54)) * usedMult),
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

        onDamaged(fighter, damage, battleCtx) {
            const cs = fighter.customState || {};
            const opp = battleCtx && battleCtx.opponent;
            // BLACK BET 発動中：被弾すると周囲へ自動チップ散弾反撃（CT2.5秒）
            if (cs.rouletteTimer > 0 && cs.rouletteColor === 'black' && (cs.blackCounterCd || 0) <= 0 && opp && opp.hp > 0 && opp.id !== 'matron' && Math.abs(opp.x - fighter.x) <= 175) {
                cs.blackCounterCd = 150;
                queenAudio.playChipClink(4);
                const cDmg = Math.round(28 * (fighter.atkMult || 1.09));
                opp.hp = Math.max(1, opp.hp - cDmg);
                opp.vx = (opp.x >= fighter.x ? 1 : -1) * 9.5;
                battleCtx.spawnHitSparks(opp.x, opp.y - 95, '#fde047', 14);
                battleCtx.spawnCallout(`⚫ BLACKチップ反撃!! (-${cDmg} HP)`, fighter.x, fighter.y - 210, '#e2e8f0');
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { vipAwakened: false, rouletteColor: 'none', rouletteTimer: 0, allInReady: false, blackCounterCd: 0 });
            if ((cs.blackCounterCd || 0) > 0) cs.blackCounterCd--;
            if ((cs.rouletteTimer || 0) > 0) {
                cs.rouletteTimer--;
                if (cs.rouletteTimer <= 0) cs.rouletteColor = 'none';
            }

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『VIPテーブル解禁・紅の女帝モード』覚醒！
            if (!cs.vipAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.vipAwakened = true;
                queenAudio.playJackpotBell(true);
                battleCtx.flashScreen('#facc15', 10);
                battleCtx.shakeScreen(14, 10);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 110, '#e11d48', '#facc15', 195, 7, 18);
                battleCtx.spawnCallout('👑🎰 VIP女帝モード覚醒!! (攻撃+14%・GREEN 0確率大幅UP!)', fighter.x, fighter.y - 235, '#fef08a');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.vipAwakened) {
                cs.vipAwakened = false;
                cs.rouletteColor = 'none';
                cs.rouletteTimer = 0;
                cs.allInReady = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.09;
            const redBonus = (cs.rouletteTimer > 0 && cs.rouletteColor === 'red') ? 0.15 : 0;
            const vipBonus = cs.vipAwakened ? 0.14 : 0;
            fighter.atkMult = Number((baseAtk * (1 + redBonus + vipBonus)).toFixed(3));

            if (cs.rouletteTimer > 0 && cs.rouletteColor === 'black' && fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.18));
            }
            if (cs.vipAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.09);
            }
        }
    });
})();
