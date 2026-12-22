'use strict';
/**
 * シナリオ第9弾『黄金の万馬券争奪戦 ― 路地裏カジノ＆海賊団 ―』最終ボス＆クリア報酬キャラ：
 * 財宝の黄金海賊王「黄金海賊王・エルドラド」(eldorado)
 * - 解放条件：シナリオ第9弾『黄金の万馬券争奪戦』全6話クリアでプレイアブル解放（解放暗号2929でも即時解放可）
 * - 見た目：全身が純金に輝く重厚海賊鎧＆黒コート、黄金ドクロ付きの特大二角帽（トリコーン）、
 *   黄金口髭＆片目の金眼帯＆ルビーの眼光！背中には常にパクパク噛みつく『巨大宝箱ミミック』を背負い、
 *   右手に黄金の錨カットラス、左手に黄金の連装キャノン砲を装備！
 * - 固有スキル①『財宝コイン収集＆ゴールドラッシュ（金貨奪い合いバトル！）』：
 *   ・技ヒットや『↓＋強 金貨の津波』でステージ床に光る黄金コインがドロップ（最大3枚・約5秒持続）。
 *   ・エルドラド自身が金貨を拾うと HP+25回復＆ゲージ+6%＆『財宝スタック+1（最大5）』！
 *     スタックに応じて攻撃力が最大+15%アップ！
 *   ・逆に相手が先に金貨を拾うと相手のゲージが+5%回復して奪い取れる熱い駆け引き！
 * - 固有スキル②『黄金鎧の威厳アーマー＆黄金郷完全顕現（HP40%以下ピンチ覚醒）』：
 *   ・クールダウン付き軽打撃アーマー（80ダメ未満・非ダウン耐性）を搭載！
 *   ・HP40%以下で背中の巨大宝箱ミミックが全開して純金＆真紅宝石の財宝オーラが噴出！
 *     攻撃力+15%・ゲージ自動回復・強攻撃『黄金キャノン』が3連斉射へ進化！
 * - 必殺技群（拘束・氷ゼロ！豪快な砲撃＆財宝アクション）：
 *   ・弱／連携：黄金錨カットラス斬り ➔ 宝箱ミミック噛みつき ➔ 黄金フック叩きつけ〆
 *   ・強：黄金キャノン・大砲一斉射撃（放物線＋直線の2連砲撃！覚醒時は3連斉射＆着弾で金貨ドロップ！）
 *   ・↓＋強：金貨の津波・ザクザク波濤（地面を這う黄金コインの波濤・確定ダウン＆金貨ドロップ！）
 *   ・→＋強：宝箱ミミック・大口丸呑み突進（背中の巨大ミミックを前方へ突き出して噛みつき突進！ヒット時HP+40吸収！）
 *   ・崩：黄金の錨・天地砕きプレス（特大アンカー叩きつけでガード粉砕＆大衝撃波！）
 *   ・超必殺：『黄金郷大爆発 ― エルドラド・トレジャーキャノン ―』（黄金海賊船＆8門大砲一斉砲撃＋金貨の大津波＆特大ミミック噛み砕き！）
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

    const goldAudio = {
        // 黄金海賊砲の轟音「ドォォォン!!」
        playCannonBoom(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const sub = ac.createOscillator();
            const sg = ac.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(heavy ? 135 : 160, now);
            sub.frequency.exponentialRampToValueAtTime(32, now + (heavy ? 0.34 : 0.22));
            sg.gain.setValueAtTime(heavy ? 0.36 : 0.26, now);
            sg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.36 : 0.24));
            sub.connect(sg); sg.connect(ac.destination);
            sub.start(now); sub.stop(now + (heavy ? 0.38 : 0.26));

            try {
                const dur = heavy ? 0.26 : 0.16;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const lp = ac.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(heavy ? 880 : 1200, now);
                const ng = ac.createGain();
                ng.gain.setValueAtTime(heavy ? 0.32 : 0.22, now);
                ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(lp); lp.connect(ng); ng.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.02);
            } catch (_) {}
        },
        // 黄金コインのザクザク金属音「ジャラジャラッ!!」
        playGoldCoins(count) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const n = Math.max(2, Math.min(6, count || 4));
            for (let i = 0; i < n; i++) {
                const t0 = now + i * 0.032;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine';
                const f = 2200 + (i % 3) * 520 + (i % 2) * 180;
                o.frequency.setValueAtTime(f, t0);
                o.frequency.exponentialRampToValueAtTime(f * 1.12, t0 + 0.05);
                g.gain.setValueAtTime(0.11, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.10);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.11);
            }
        },
        // 宝箱ミミックの重い噛みつき「ガブッ!!」
        playMimicChomp() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(260, now);
            o.frequency.exponentialRampToValueAtTime(68, now + 0.14);
            g.gain.setValueAtTime(0.24, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.17);
            this.playGoldCoins(2);
        },
        // 黄金郷覚醒＆大船団ファンファーレ
        playElDoradoFanfare() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
                const t0 = now + i * 0.055;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.11, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.30);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.32);
            });
            this.playGoldCoins(5);
        }
    };

    function isGoldAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.goldAwakened);
    }

    function getTreasureStacks(fighter) {
        return (fighter && fighter.customState && Number(fighter.customState.treasureStacks)) || 0;
    }

    // 黄金コイン（床ドロップ＆津波共通）描画
    function drawGoldCoin(ctx, x, y, r, rot) {
        ctx.save();
        ctx.translate(x, y);
        const rx = Math.max(3, r * (0.55 + 0.45 * Math.abs(Math.cos(rot || 0))));
        const g = ctx.createRadialGradient(-rx * 0.25, -r * 0.25, 1, 0, 0, r);
        g.addColorStop(0, '#fef9c3');
        g.addColorStop(0.55, '#facc15');
        g.addColorStop(1, '#b45309');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.55, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    }

    // 噛みつく巨大宝箱ミミック描画（背中＆突進＆超必殺共通）
    function drawTreasureMimic(ctx, x, y, sc, t, awak, chomp) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc || 1, sc || 1);

        const openAng = chomp
            ? (0.52 + Math.abs(Math.sin(t * 0.55)) * 0.36)
            : (awak ? 0.42 + Math.sin(t * 0.2) * 0.14 : 0.22 + Math.abs(Math.sin(t * 0.12)) * 0.14);

        // 下箱（純金フレーム＋赤褐色の木箱）
        ctx.fillStyle = '#78350f';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(-24, -4, 48, 28, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-6, -4, 12, 28);

        // 口の中の暗闇＋うねる真っ赤な舌＋鋭い金牙＆溢れる宝石
        ctx.fillStyle = '#2a060a';
        ctx.fillRect(-20, -14, 40, 14);
        // 溢れ出す宝石＆金貨
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(-10, -4, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(8, -5, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(0, -6, 4.5, 0, Math.PI * 2); ctx.fill();
        // 赤い舌
        const tongueWig = Math.sin(t * 0.35) * 4;
        ctx.fillStyle = '#e11d48';
        ctx.strokeStyle = '#881337'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-4, -5);
        ctx.quadraticCurveTo(18, -12 + tongueWig, 32, -2 + tongueWig);
        ctx.quadraticCurveTo(14, 6, -4, -1);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // 下牙
        ctx.fillStyle = '#ffffff';
        for (let i = -16; i <= 16; i += 8) {
            ctx.beginPath(); ctx.moveTo(i - 3, -3); ctx.lineTo(i, -11); ctx.lineTo(i + 3, -3); ctx.closePath(); ctx.fill();
        }

        // 上蓋（パクパク開閉！）
        ctx.save();
        ctx.translate(-22, -6);
        ctx.rotate(-openAng);
        const lidG = ctx.createLinearGradient(0, -18, 46, 0);
        lidG.addColorStop(0, '#fde047');
        lidG.addColorStop(0.5, '#b45309');
        lidG.addColorStop(1, '#78350f');
        ctx.fillStyle = lidG;
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(0, -18, 46, 18, [12, 12, 2, 2]); ctx.fill(); ctx.stroke();
        // 上牙
        ctx.fillStyle = '#ffffff';
        for (let i = 6; i <= 40; i += 8) {
            ctx.beginPath(); ctx.moveTo(i - 3, 0); ctx.lineTo(i, 8); ctx.lineTo(i + 3, 0); ctx.closePath(); ctx.fill();
        }
        // 蓋に光る不気味なルビー眼×2
        ctx.fillStyle = awak ? '#fef08a' : '#ef4444';
        ctx.beginPath(); ctx.arc(16, -9, 3.8, 0, Math.PI * 2); ctx.arc(32, -9, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.restore();
    }

    // 黄金の錨カットラス（アンカーブレード）描画
    function drawGoldAnchorBlade(ctx, x, y, angle, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(scale || 1, scale || 1);

        const g = ctx.createLinearGradient(0, -16, 74, 16);
        g.addColorStop(0, '#fef9c3');
        g.addColorStop(0.5, '#facc15');
        g.addColorStop(1, '#b45309');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.8;

        // 柄＆錨クロスガード
        ctx.fillRect(-14, -3.5, 22, 7);
        ctx.strokeRect(-14, -3.5, 22, 7);
        ctx.beginPath(); ctx.roundRect(6, -15, 7, 30, 3); ctx.fill(); ctx.stroke();

        // 豪快な黄金ワイドブレード＆先端の錨フック
        ctx.beginPath();
        ctx.moveTo(13, -5);
        ctx.lineTo(54, -9);
        ctx.quadraticCurveTo(72, -16, 78, -2);
        ctx.lineTo(66, 14);
        ctx.quadraticCurveTo(54, 6, 48, 8);
        ctx.lineTo(13, 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // ルビー埋め込み装飾
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(28, 0, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 床にドロップする奪い合い用黄金コインを生成（最大3枚）
    function spawnCollectibleGoldCoin(fighter, opponent, dropX, battleCtx) {
        if (typeof BABCharRegistry === 'undefined') return;
        const list = BABCharRegistry.getEffects();
        const ownCoins = list.filter(e => e && e.kind === 'goldCoinPickup' && e.owner === fighter);
        if (ownCoins.length >= 3) {
            const idx0 = list.indexOf(ownCoins[0]);
            if (idx0 !== -1) list.splice(idx0, 1);
        }
        const cx = Math.max(battleCtx.STAGE_LEFT + 44, Math.min(battleCtx.STAGE_RIGHT - 44, dropX));
        battleCtx.spawnEffect({
            kind: 'goldCoinPickup',
            x: cx,
            y: battleCtx.GROUND_Y - 18,
            life: 300,
            worldSpace: true,
            onUpdate(fx, ctx2) {
                if (fx.frame < 14) return;
                // エルドラド自身が拾った場合：HP+25・ゲージ+6%・財宝スタック+1（最大5）！
                if (fighter && fighter.hp > 0 && fighter.state !== 'ko' && Math.abs(fighter.x - fx.x) <= 56 && Math.abs(fighter.y - battleCtx.GROUND_Y) <= 85) {
                    fx.life = 0;
                    const cs = fighter.customState || (fighter.customState = { goldAwakened: false, eldoradoArmorCd: 0, treasureStacks: 0 });
                    cs.treasureStacks = Math.min(5, (cs.treasureStacks || 0) + 1);
                    ctx2.heal(fighter, 25);
                    fighter.meter = Math.min(100, (fighter.meter || 0) + 6);
                    goldAudio.playGoldCoins(3);
                    ctx2.spawnHitSparks(fx.x, fx.y, '#fef08a', 12);
                    ctx2.spawnCallout(`💰 財宝回収!! (スタック ${cs.treasureStacks}/5・HP+25)`, fighter.x, fighter.y - 230, '#fef08a');
                    return;
                }
                // 相手が先に奪った場合：相手ゲージ+5%（駆け引き成立！）
                if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && Math.abs(opponent.x - fx.x) <= 46 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 75) {
                    fx.life = 0;
                    opponent.meter = Math.min(100, (opponent.meter || 0) + 5);
                    goldAudio.playGoldCoins(2);
                    ctx2.spawnHitSparks(fx.x, fx.y, '#38bdf8', 10);
                    ctx2.spawnCallout('💎 金貨を横取り!! (ゲージ+5%)', opponent.x, opponent.y - 190, '#7dd3fc');
                }
            }
        });
    }

    window.BABCharRegistry.register({
        id: 'eldorado',
        name: '黄金海賊王・エルドラド',
        title: '🏴‍☠️ 財宝の黄金海賊王',
        type: 'boss',
        rawTypeLabel: 'ボス・金貨奪い合い＆巨大宝箱ミミック',
        color: '#facc15',
        subColor: '#d97706',
        cardColorClass: 'text-amber-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオ第9弾『黄金の万馬券争奪戦』全6話クリアで解放',
        rumorHint: '全身純金の鎧と噛みつく巨大宝箱ミミックを背負う伝説の海賊王。シナリオ第9弾『黄金の万馬券争奪戦』最終話撃破でプレイアブル解放されるらしい…',
        desc: '財宝コイン奪い合い強化・宝箱ミミック丸呑み・黄金キャノン3連射',
        summary: 'シナリオ第9弾『黄金の万馬券争奪戦』最終ボス！技で床に散らばる『黄金コイン』を拾うとHP回復＆財宝スタック蓄積（最大攻撃+15%）！相手に奪われる前に回収する駆け引きが熱い！黄金鎧アーマー搭載、HP40%以下で『黄金郷完全顕現』覚醒！',

        headRx: 20,
        headRy: 21,
        portraitScale: 0.88,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1550,
            atk: 1.25,
            speed: 6.0,
            cpuSpeed: 5.7,
            mtr: 1.22,
            jumpVy: -16.8,
            hpStep: 94,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: '黄金錨カットラス斬り',
                cmd: '弱（純金アンカーブレードの豪快連撃!）',
                attr: 'high',
                damage: 59,
                range: 204,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 4.5, hitstun: 17, pushback: 10
            },
            light2: {
                name: '宝箱ミミック噛みつき',
                attr: 'mid',
                damage: 68,
                range: 222,
                startup: 5, active: 6, recovery: 7
            },
            light3: {
                name: '黄金フック叩きつけ〆',
                attr: 'mid',
                damage: 104,
                range: 244,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: 'エルドラド・財宝一閃',
                attr: 'mid',
                damage: 144,
                range: 256,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '黄金キャノン・大砲一斉射撃',
                cmd: '強（2連黄金砲撃! 覚醒時3連斉射＆金貨ドロップ!）',
                attr: 'high',
                damage: 132,
                range: 340,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '金貨の津波・ザクザク波濤',
                cmd: '↓＋強（地面を這う金貨の大波＋床に金貨ドロップ!）',
                attr: 'low',
                damage: 120,
                range: 315,
                startup: 8, active: 10, recovery: 14,
                lungeSpeed: 1.5, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '宝箱ミミック・大口丸呑み突進',
                cmd: '→＋強（中段・ミミック噛みつき突進＋ヒット時HP+40吸収!）',
                attr: 'mid',
                damage: 150,
                range: 276,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 15.8, hitstun: 26, pushback: 21,
                knockdown: true
            },
            special: {
                name: '黄金の錨・天地砕きプレス',
                cmd: '崩しボタン（特大純金アンカーでガード粉砕＆衝撃波!）',
                attr: 'break',
                damage: 168,
                range: 280,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 4.5, hitstun: 30, pushback: 25,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '黄金郷大爆発 ― エルドラド・トレジャーキャノン ―',
                cmd: '超必殺（黄金海賊船8門斉射＆金貨の大津波＋特大ミミック!!）',
                attr: 'super',
                damage: 376,
                range: 540,
                startup: 8, active: 32, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 38,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                goldAwakened: false,
                eldoradoArmorCd: 0,
                treasureStacks: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const sc = headInfo.scale || 1;
            const fs = faceState || 'normal';
            const t = (fighter && fighter.animTime) || headInfo.animTime || 0;
            const awak = isGoldAwakened(fighter);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHit = (fs === 'hit' || fs === 'heavyHit' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);
            ctx.scale(sc, sc);

            if (headInfo.isPortrait || sc <= 0.96) {
                const bg = ctx.createRadialGradient(0, -2, 4, 0, 0, 32);
                bg.addColorStop(0, awak ? 'rgba(254, 240, 138, 0.92)' : 'rgba(250, 204, 21, 0.72)');
                bg.addColorStop(0.65, 'rgba(180, 83, 9, 0.72)');
                bg.addColorStop(1, '#1c0f02');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(0, -2, 30, 0, Math.PI * 2); ctx.fill();
            }

            // 特大・黄金海賊王の二角帽（トリコーン＋黄金ドクロ紋章！）
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-30, -12);
            ctx.quadraticCurveTo(-22, -34, 0, -30);
            ctx.quadraticCurveTo(22, -34, 30, -12);
            ctx.quadraticCurveTo(0, -18, -30, -12);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 帽子の黄金ドクロ＆ルビー眼
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(0, -21, 5.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(-2, -21, 1.3, 0, Math.PI * 2); ctx.arc(2, -21, 1.3, 0, Math.PI * 2); ctx.fill();

            // 純金の海賊王フェイス（黄金の金属光沢マスク肌）
            const fg = ctx.createLinearGradient(-16, -16, 16, 20);
            fg.addColorStop(0, '#fef9c3');
            fg.addColorStop(0.5, '#eab308');
            fg.addColorStop(1, '#92400e');
            ctx.fillStyle = fg;
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(1, 2, 16.5, 18.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 左目の黄金眼帯＆斜めバンド
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(14, -14); ctx.stroke();
            ctx.fillStyle = '#09090b'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(-5.5, -3.5, 5.2, 4.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(-5.5, -3.5, 1.8, 0, Math.PI * 2); ctx.fill();

            // 右目（燃えるルビー＆黄金の眼光！）
            if (isHit) {
                ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.moveTo(5, -6); ctx.lineTo(11, -1); ctx.moveTo(11, -6); ctx.lineTo(5, -1); ctx.stroke();
            } else {
                ctx.fillStyle = '#09090b';
                ctx.beginPath(); ctx.ellipse(8.5, -3.5, 4.8, 3.0, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = awak ? '#fef08a' : '#ef4444';
                ctx.beginPath(); ctx.arc(9, -3.5, isAtk ? 2.6 : 2.1, 0, Math.PI * 2); ctx.fill();
            }

            // 豪華な黄金の海賊口髭＆顎髭
            ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(2, 6);
            ctx.quadraticCurveTo(-10, 4, -16, 12);
            ctx.quadraticCurveTo(-6, 11, 2, 9);
            ctx.quadraticCurveTo(10, 11, 18, 12);
            ctx.quadraticCurveTo(12, 4, 2, 6);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // ニヤリと輝く金歯スマイル
            ctx.fillStyle = '#450a0a';
            ctx.beginPath(); ctx.ellipse(2, 12.5, 6.5, isAtk ? 4.2 : 2.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(-3, 10.5, 10, 2.2);

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isGoldAwakened(fighter);
            const stacks = getTreasureStacks(fighter);
            const breath = Math.sin(t * 0.1) * 2.4;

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
            let lHandX = -22, lHandY = -124 + breath;
            let rHandX = 36,  rHandY = -130 + breath;
            let bladeAng = -0.45;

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
                const ext = (af >= 3 && af <= 16) ? 1 : 0.3;
                torsoLean = 0.24 * ext;
                if (atkVar === 'heavy') {
                    lHandX = 28 + ext * 32; lHandY = -124;
                } else if (atkVar === 'special') {
                    rHandX = 34 + ext * 44; rHandY = -148 + ext * 46;
                    bladeAng = ext > 0.5 ? 0.85 : -1.35;
                } else {
                    rHandX = 38 + ext * 50; rHandY = -128;
                    bladeAng = ext > 0.5 ? 0.25 : -1.05;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 60;
            const shY = hipY - cosT * 60;

            // ① 覚醒＆財宝オーラ（黄金粒子＋ルビー閃光）
            if (pose !== 'ko' && (awak || stacks >= 3)) {
                const ag = ctx.createRadialGradient(0, -92, 12, 0, -92, awak ? 112 : 84);
                ag.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
                ag.addColorStop(0.55, awak ? 'rgba(239, 68, 68, 0.30)' : 'rgba(234, 179, 8, 0.26)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(0, -92, awak ? 112 : 84, 0, Math.PI * 2); ctx.fill();
            }

            // ② 背中に背負う『巨大宝箱ミミック』（→＋強中は前方へ飛び出して大口噛みつき！）
            if (pose !== 'ko') {
                const isMimicCharge = (pose === 'attack' && (atkVar === 'fwdHeavy' || atkVar === 'light2'));
                const mx = isMimicCharge ? (hipX + 54) : (hipX - 38);
                const my = isMimicCharge ? (hipY - 34) : (shY + 6);
                drawTreasureMimic(ctx, mx, my, isMimicCharge ? 1.28 : (awak ? 1.15 : 0.98), t, awak, isMimicCharge || awak);
            }

            // ③ 後ろ腕（逆関節防止 'backArm'）＋黄金の連装キャノン砲！
            const lElb = H.solveIK(shX - 15, shY + 5, lHandX, lHandY, 32, 32, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 15, shY + 5, lElb.jx, lElb.jy, 11.8, 9.5, '#b45309', '#451a03');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.5, 7.6, '#facc15', '#451a03');
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(lHandX + 4, lHandY);
                ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.roundRect(-8, -10, 34, 20, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#facc15';
                ctx.fillRect(20, -11, 8, 22);
                ctx.restore();
            }

            // ④ 脚（純金グリーヴ装甲ブーツ：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 10, hipY, lKnee.jx, lKnee.jy, 13.0, 10.2, '#18181b', '#09090b');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 10.2, 8.6, '#ca8a04', '#451a03');
            H.drawRoundedLimb(ctx, hipX + 10, hipY, rKnee.jx, rKnee.jy, 13.0, 10.2, '#27272a', '#09090b');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 10.2, 8.6, '#facc15', '#451a03');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#eab308';
                ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // ⑤ 胴体（純金海賊プレート鎧＋漆黒海賊マント羽織り＆赤宝石バックル）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            const armG = H.cGrad(ctx, awak ? 'eldorado_arm_a' : 'eldorado_arm', 'linear', [-26, -68, 26, 10], awak
                ? [[0, '#fef08a'], [0.45, '#f59e0b'], [0.85, '#dc2626'], [1, '#78350f']]
                : [[0, '#fef9c3'], [0.5, '#eab308'], [1, '#92400e']]);
            ctx.fillStyle = armG;
            ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-24, -66); ctx.quadraticCurveTo(0, -73, 24, -66);
            ctx.lineTo(19, 6);    ctx.lineTo(-19, 6);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 黒海賊ロングコートの縁＆豪華ベルト
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-19, -4, 38, 9);
            ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-7, -6, 14, 13, 3); ctx.fill(); ctx.stroke();

            // 胸の巨大ルビー＆黄金ドクロ装飾
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(8, -42); ctx.lineTo(0, -32); ctx.lineTo(-8, -42); ctx.closePath(); ctx.fill(); ctx.stroke();

            state.drawFace(ctx, { x: 2, y: -74, scale: 0.98 });
            ctx.restore();

            // ⑥ 前腕＋黄金の錨カットラス！
            const rElb = H.solveIK(shX + 15, shY + 5, rHandX, rHandY, 32, 32, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 15, shY + 5, rElb.jx, rElb.jy, 12.0, 9.6, '#eab308', '#451a03');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.6, 7.6, '#fef08a', '#451a03');
            if (pose !== 'ko') {
                drawGoldAnchorBlade(ctx, rHandX, rHandY, bladeAng, (pose === 'attack' && atkVar === 'special') ? 1.48 : (awak ? 1.18 : 1.0));
            }
            ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 頭上『財宝スタック＆黄金郷覚醒』バッジ（左向き反転補正付き）
            if (pose !== 'ko' && (awak || stacks > 0)) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 138);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 138;
                ctx.fillStyle = awak ? 'rgba(69, 26, 3, 0.94)' : 'rgba(24, 16, 4, 0.90)';
                ctx.strokeStyle = awak ? '#fef08a' : '#facc15'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.2px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                const label = awak
                    ? `👑💰 黄金郷覚醒!! (財宝${stacks}/5)`
                    : `💰 財宝スタック ${stacks}/5 (+${stacks * 3}%)`;
                ctx.fillText(label, 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'goldCannonBall') {
                const bg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 19);
                bg.addColorStop(0, '#fef9c3');
                bg.addColorStop(0.55, '#facc15');
                bg.addColorStop(1, '#92400e');
                ctx.fillStyle = bg;
                ctx.strokeStyle = awak ? '#ef4444' : '#451a03';
                ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(254, 240, 138, 0.65)';
                ctx.beginPath(); ctx.arc(-20, 0, 9, 0, Math.PI * 2); ctx.fill();
            } else if (effect.kind === 'goldCoinPickup') {
                // ステージ床の奪い合い用黄金コイン (worldSpace)
                const bob = Math.sin(f * 0.18) * 5;
                const fade = effect.life < 24 ? Math.max(0, effect.life / 24) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                // 光柱ガイド
                const beamG = ctx.createLinearGradient(effect.x, effect.y - 52, effect.x, effect.y + 14);
                beamG.addColorStop(0, 'rgba(254, 240, 138, 0)');
                beamG.addColorStop(1, 'rgba(250, 204, 21, 0.36)');
                ctx.fillStyle = beamG;
                ctx.fillRect(effect.x - 14, effect.y - 52, 28, 66);
                drawGoldCoin(ctx, effect.x, effect.y + bob, 14, f * 0.16);
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.5px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('GET!', effect.x, effect.y - 20 + bob);
                ctx.restore();
            } else if (effect.kind === 'coinTsunamiWave') {
                // ↓＋強『金貨の津波・ザクザク波濤』(worldSpace)
                const h = 58 + Math.sin(f * 0.4) * 8;
                const wg = ctx.createLinearGradient(effect.x, effect.y - h, effect.x, effect.y);
                wg.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
                wg.addColorStop(0.55, 'rgba(234, 179, 8, 0.88)');
                wg.addColorStop(1, 'rgba(146, 64, 14, 0.90)');
                ctx.fillStyle = wg;
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(effect.x - 42, effect.y);
                ctx.quadraticCurveTo(effect.x, effect.y - h * 1.35, effect.x + 42, effect.y);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                for (let k = -1; k <= 1; k++) {
                    drawGoldCoin(ctx, effect.x + k * 20, effect.y - 22 - Math.abs(k) * 8, 9, f * 0.3 + k);
                }
            } else if (effect.kind === 'anchorCrushFx') {
                // 崩し『黄金の錨・天地砕きプレス』(worldSpace)
                const fade = Math.max(0, 1 - f / 24);
                ctx.save();
                ctx.globalAlpha = fade;
                const r = Math.max(8, 32 + f * 6.5);
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.ellipse(effect.x, effect.y - 6, r, r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
                drawGoldAnchorBlade(ctx, effect.x - 10, effect.y - 98, Math.PI * 0.5, 1.6);
                ctx.restore();
            } else if (effect.kind === 'eldoradoSuper') {
                // 超必殺『黄金郷大爆発 ― エルドラド・トレジャーキャノン ―』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const tx = effect.x, gY = effect.y;
                const fade = f > 44 ? Math.max(0, 1 - (f - 44) / 10) : 1;

                ctx.save();
                ctx.globalAlpha = fade;

                // 黄金の海＆巨大黄金海賊船シルエット背景
                const bg = ctx.createLinearGradient(0, 0, 0, Ht);
                bg.addColorStop(0, 'rgba(28, 14, 2, 0.80)');
                bg.addColorStop(0.55, 'rgba(146, 64, 14, 0.72)');
                bg.addColorStop(1, 'rgba(250, 204, 21, 0.65)');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, W, Ht);

                // 黄金の帆船マストシルエット
                ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
                ctx.beginPath();
                ctx.moveTo(W * 0.15, gY - 80); ctx.lineTo(W * 0.85, gY - 80);
                ctx.lineTo(W * 0.72, gY); ctx.lineTo(W * 0.28, gY);
                ctx.closePath(); ctx.fill();

                // 画面いっぱいに降り注ぐ金貨の大津波＆8門砲弾！
                for (let k = 0; k < 14; k++) {
                    const cx = ((k * 137 + f * 22) % (W - 40)) + 20;
                    const cy = 70 + ((k * 83 + f * 12) % (Ht - 120));
                    drawGoldCoin(ctx, cx, cy, 12 + (k % 3) * 3, f * 0.25 + k);
                }

                // フィニッシュ：超巨大宝箱ミミックが画面中央でガブリ!!
                if (f >= 20) {
                    const mSc = Math.min(2.6, 1.2 + (f - 20) * 0.14);
                    drawTreasureMimic(ctx, tx, gY - 105, mSc, f * 1.4, true, true);
                }

                ctx.fillStyle = '#fef9c3';
                ctx.strokeStyle = '#78350f';
                ctx.lineWidth = 4;
                ctx.font = '900 26px "Noto Sans JP", serif';
                ctx.textAlign = 'center';
                const cap = '🏴‍☠️💰 黄金郷大爆発 ― エルドラド・トレジャーキャノン ―!!';
                ctx.strokeText(cap, W * 0.5, 82);
                ctx.fillText(cap, W * 0.5, 82);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isGoldAwakened(fighter);
            const stacks = getTreasureStacks(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                if (moveKey === 'light2' || moveKey === 'chainFwd') goldAudio.playMimicChomp();
                else goldAudio.playGoldCoins(moveKey === 'light3' || moveKey === 'chainLow' ? 4 : 2);
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                if (moveKey === 'comboFinish') goldAudio.playElDoradoFanfare(); else goldAudio.playCannonBoom(awak);
            } else if (moveKey === 'heavy') {
                // 強：黄金キャノン・大砲一斉射撃（通常2連・覚醒3連斉射＆着弾で金貨ドロップ！）
                goldAudio.playCannonBoom(awak);
                battleCtx.spawnCallout(awak ? '💣💰 黄金キャノン3連斉射!!' : '💣 黄金キャノン・大砲一斉射撃!!', fighter.x, fighter.y - 235, '#fef08a');
                const bonusDmg = stacks * 4;
                const shots = [
                    { delay: 6,  yOff: -128, spd: 15.6, vy: 0,    grav: 0,    dmg: 74 + bonusDmg, lvl: 'high' },
                    { delay: 12, yOff: -144, spd: 13.4, vy: -3.2, grav: 0.22, dmg: 78 + bonusDmg, lvl: 'mid' }
                ];
                if (awak) {
                    shots.push({ delay: 18, yOff: -86, spd: 16.8, vy: 0, grav: 0, dmg: 72 + bonusDmg, lvl: 'low' });
                }
                shots.forEach((s, idx) => {
                    battleCtx.spawnProjectile({
                        kind: 'goldCannonBall',
                        name: '黄金キャノン砲弾',
                        delayFrames: s.delay,
                        y: fighter.y + s.yOff,
                        speed: s.spd,
                        vy: s.vy,
                        gravity: s.grav,
                        radius: 34,
                        hitHeight: 102,
                        damage: s.dmg,
                        hitLevel: s.lvl,
                        causesKnockdown: awak && idx === 2,
                        data: { awak },
                        onHit(owner, target, bCtx) {
                            goldAudio.playGoldCoins(3);
                            if (idx === 0 && target) {
                                spawnCollectibleGoldCoin(fighter, target, (fighter.x + target.x) * 0.5, bCtx);
                            }
                        }
                    });
                });
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：金貨の津波・ザクザク波濤（地面を走るコイン波＋床に金貨ドロップ！）
                goldAudio.playGoldCoins(6);
                battleCtx.spawnCallout('🌊💰 金貨の津波・ザクザク波濤!!', fighter.x, fighter.y - 220, '#fde047');
                const startX = fighter.x + dir * 48;
                battleCtx.spawnEffect({
                    kind: 'coinTsunamiWave',
                    x: startX,
                    y: battleCtx.GROUND_Y,
                    vx: dir * (awak ? 14.5 : 12.2),
                    vy: 0,
                    life: 32,
                    worldSpace: true,
                    data: { hitDone: false, droppedCoin: false },
                    onUpdate(fx, ctx2) {
                        if (!fx.data.droppedCoin && fx.frame === 16) {
                            fx.data.droppedCoin = true;
                            spawnCollectibleGoldCoin(fighter, opponent, fx.x, ctx2);
                        }
                        if (!fx.data.hitDone && opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            if (Math.abs(opponent.x - fx.x) <= 58 && Math.abs(opponent.y - battleCtx.GROUND_Y) <= 86) {
                                fx.data.hitDone = true;
                                fighter.hasHit = true;
                                goldAudio.playGoldCoins(4);
                                ctx2.shakeScreen(10, 9);
                                ctx2.spawnHitSparks(opponent.x, battleCtx.GROUND_Y - 40, '#fef08a', 20);
                                ctx2.resolveHit(opponent, {
                                    name: '金貨の津波・ザクザク波濤',
                                    variant: 'lowHeavy',
                                    baseType: 'heavy',
                                    damage: 120 + stacks * 5,
                                    hitstun: 25,
                                    pushback: 20,
                                    launchVy: -9.5,
                                    meterGain: 15,
                                    hitLevel: 'low',
                                    causesKnockdown: true
                                });
                            }
                        }
                    }
                });
            } else if (moveKey === 'fwdHeavy') {
                goldAudio.playMimicChomp();
                battleCtx.spawnCallout('🧰🦷 宝箱ミミック・大口丸呑み突進!!', fighter.x, fighter.y - 230, '#fb7185');
            } else if (moveKey === 'special') {
                goldAudio.playCannonBoom(true);
                const ax = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 35, Math.min(battleCtx.STAGE_RIGHT - 35, fighter.x + dir * Math.min(260, Math.max(90, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 155);
                battleCtx.spawnCallout('⚓💥 黄金の錨・天地砕きプレス!!', ax, battleCtx.GROUND_Y - 225, '#fef08a');
                battleCtx.spawnEffect({ kind: 'anchorCrushFx', x: ax, y: battleCtx.GROUND_Y, life: 24, worldSpace: true });
            } else if (moveKey === 'super') {
                goldAudio.playElDoradoFanfare();
                goldAudio.playCannonBoom(true);
                battleCtx.flashScreen('#facc15', 14);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnCallout('🏴‍☠️💰 黄金郷大爆発 ― エルドラド・トレジャーキャノン ―!!', fighter.x, fighter.y - 250, '#fef9c3');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * Math.min(440, Math.max(110, Math.abs(opponent.x - fighter.x)))))
                    : (fighter.x + dir * 200);

                battleCtx.spawnEffect({
                    kind: 'eldoradoSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 54,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [10, 17, 24, 31, 38];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -40 && Math.abs(opponent.x - fx.x) <= 245;
                            if (inFront) {
                                const isFinal = (fx.frame === 38);
                                fighter.hasHit = true;
                                if (isFinal) {
                                    goldAudio.playMimicChomp();
                                    goldAudio.playCannonBoom(true);
                                    ctx2.flashScreen('#fef9c3', 12);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 95, '#facc15', '#ef4444', 240, 9, 22);
                                } else {
                                    goldAudio.playCannonBoom(false);
                                }
                                ctx2.shakeScreen(isFinal ? 24 : 9, isFinal ? 18 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, '#fef08a', isFinal ? 30 : 16);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '特大ミミック噛み砕き＆黄金郷大爆発' : '黄金海賊船8門斉射',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 178 : 160) : (awak ? 56 : 51),
                                    hitstun: isFinal ? 46 : 18,
                                    pushback: isFinal ? 38 : 6,
                                    launchVy: isFinal ? -13.0 : -3.0,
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
            if (!opponent || opponent.hp <= 0) return;
            const mk = battleCtx && battleCtx.moveKey;
            if (mk === 'fwdHeavy') {
                battleCtx.heal(fighter, 40);
                battleCtx.spawnCallout('🧰💚 ミミック丸呑み吸収!! (+40 HP)', fighter.x, fighter.y - 215, '#4ade80');
                spawnCollectibleGoldCoin(fighter, opponent, (fighter.x + opponent.x) * 0.5, battleCtx);
            } else if (mk === 'special' || mk === 'light3' || mk === 'comboHeavy') {
                spawnCollectibleGoldCoin(fighter, opponent, (fighter.x + opponent.x) * 0.5, battleCtx);
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { goldAwakened: false, eldoradoArmorCd: 0, treasureStacks: 0 });
            if ((cs.eldoradoArmorCd || 0) > 0) cs.eldoradoArmorCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『黄金郷完全顕現（EL DORADO OVERDRIVE）』覚醒！
            if (!cs.goldAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.goldAwakened = true;
                cs.treasureStacks = Math.min(5, (cs.treasureStacks || 0) + 2);
                goldAudio.playElDoradoFanfare();
                battleCtx.flashScreen('#facc15', 12);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 115, '#facc15', '#ef4444', 225, 8, 20);
                battleCtx.spawnCallout('👑💰 黄金郷完全顕現覚醒!! (攻撃+15%・3連キャノン解禁!)', fighter.x, fighter.y - 250, '#fef9c3');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.goldAwakened && fighter.state !== 'attack') {
                cs.goldAwakened = false;
                cs.treasureStacks = 0;
            }

            const baseAtk = fighter.baseAtkMult || 1.25;
            const awakBonus = cs.goldAwakened ? 0.15 : 0;
            const stackBonus = Math.min(5, cs.treasureStacks || 0) * 0.03;
            fighter.atkMult = Number((baseAtk * (1 + awakBonus + stackBonus)).toFixed(3));

            if (cs.goldAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.10);
            }
        }
    });
})();
