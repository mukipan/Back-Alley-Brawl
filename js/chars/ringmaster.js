'use strict';
/**
 * シナリオ第8弾『真夜中の呪いサーカス ― 閉園しない遊園地 ―』最終ボス＆クリア報酬キャラ：
 * 闇のサーカス団長「団長・リングマスター」(ringmaster)
 * - 解放条件：シナリオ第8弾『真夜中の呪いサーカス』全6話クリアでプレイアブル解放（解放暗号2929でも即時解放可）
 * - 見た目：深紅×黄金の豪華な燕尾団長コート、金の肩章タッセル、赤い帯の特大シルクハット、
 *   右手にしなる黒革の調教ムチ、左手に燃える指揮杖（バトン）！
 * - 固有スキル①『燃える火の輪（FIRE HOOP）設置＆くぐりブースト』：
 *   ・↓＋強で前方に『燃える火の輪』を最大1つ設置（約7秒持続）。
 *   ・団長の強攻撃『炎のライオン』がこの火の輪をくぐると、紅蓮ビッグライオンへ進化し威力1.35倍＆速度UP＆確定ダウン！
 *   ・団長自身が突進（→＋強）や空中ブランコ（崩）で火の輪をくぐると、団長ゲージ+10%＆炎ブースト衝撃波が発生！
 *   ・相手が火の輪に触れるとスリップ火傷ダメージ！
 * - 固有スキル②『団長の威厳アーマー＆閉園拒否・地獄の団長モード（HP40%以下ピンチ覚醒）』：
 *   ・クールダウン付き軽打撃アーマー（80ダメ未満・非ダウン耐性）を搭載！
 *   ・HP40%以下でシルクハットと燕尾コートが紅蓮の炎を纏い、攻撃力+15%・ゲージ自動回復・火の輪が極大サイズ化！
 * - 必殺技群（拘束なし・新鮮な軌道＆猛獣連携）：
 *   ・弱／連携：調教ムチ・高速しなり連打 ➔ 交差ムチ斬り ➔ 火花フィニッシュ
 *   ・強：炎のライオン・飛びかかり（放物線軌道で駆ける猛獣召喚！火の輪をくぐると紅蓮ビッグライオン化！）
 *   ・↓＋強：燃える火の輪・設置（下段火柱＋前方に火の輪を設置！）
 *   ・→＋強：玉乗りサーカス象・大進撃スタンプ（中段突進＋巨大象の足踏み衝撃波！）
 *   ・崩：空中ブランコ・奇襲ムチ引き裂き（一瞬空中へスイング跳躍してから斜め下へガード粉砕ムチ叩きつけ！）
 *   ・超必殺：『グランドサーカス ― 終幕の炎獣大行進 ―』（巨大サーカステント＆3連火の輪をくぐる炎ライオン＆サーカス象大行進！）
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

    const ringAudio = {
        // 調教ムチの鋭い「パシィィッ!!」
        playWhipCrack(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const dur = heavy ? 0.14 : 0.085;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    const env = Math.pow(1 - i / len, 2.2);
                    ch[i] = (Math.random() * 2 - 1) * env;
                }
                const src = ac.createBufferSource();
                src.buffer = buf;
                const hp = ac.createBiquadFilter();
                hp.type = 'bandpass';
                hp.frequency.setValueAtTime(heavy ? 2400 : 3200, now);
                hp.Q.value = 1.4;
                const g = ac.createGain();
                g.gain.setValueAtTime(heavy ? 0.42 : 0.28, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(hp); hp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.01);
            } catch (_) {}
        },
        // 炎のライオンの咆哮「ガォォォッ!!」
        playLionRoar(boosted) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const o2 = ac.createOscillator();
            const g = ac.createGain();
            o1.type = 'sawtooth';
            o2.type = 'triangle';
            o1.frequency.setValueAtTime(boosted ? 220 : 185, now);
            o1.frequency.exponentialRampToValueAtTime(boosted ? 62 : 78, now + 0.34);
            o2.frequency.setValueAtTime(boosted ? 330 : 270, now);
            o2.frequency.exponentialRampToValueAtTime(92, now + 0.32);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(boosted ? 0.26 : 0.18, now + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            o1.connect(g); o2.connect(g); g.connect(ac.destination);
            o1.start(now); o2.start(now);
            o1.stop(now + 0.40); o2.stop(now + 0.40);
        },
        // 火の輪の炎上点火＆くぐりブースト音「ボォォッ!!」
        playFireWhoosh(boost) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            try {
                const dur = boost ? 0.28 : 0.20;
                const len = Math.floor(ac.sampleRate * dur);
                const buf = ac.createBuffer(1, len, ac.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
                const src = ac.createBufferSource();
                src.buffer = buf;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(boost ? 920 : 560, now);
                const g = ac.createGain();
                g.gain.setValueAtTime(boost ? 0.34 : 0.22, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(bp); bp.connect(g); g.connect(ac.destination);
                src.start(now); src.stop(now + dur + 0.02);
            } catch (_) {}
            if (boost) {
                const chime = ac.createOscillator();
                const cg = ac.createGain();
                chime.type = 'triangle';
                chime.frequency.setValueAtTime(880, now);
                chime.frequency.exponentialRampToValueAtTime(1760, now + 0.14);
                cg.gain.setValueAtTime(0.14, now);
                cg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
                chime.connect(cg); cg.connect(ac.destination);
                chime.start(now); chime.stop(now + 0.17);
            }
        },
        // サーカス象のパオーン＆地響きスタンプ
        playElephantTrumpet() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(340, now);
            o.frequency.exponentialRampToValueAtTime(740, now + 0.12);
            o.frequency.exponentialRampToValueAtTime(480, now + 0.28);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.32);

            const stomp = ac.createOscillator();
            const sg = ac.createGain();
            stomp.type = 'sine';
            stomp.frequency.setValueAtTime(125, now + 0.06);
            stomp.frequency.exponentialRampToValueAtTime(34, now + 0.28);
            sg.gain.setValueAtTime(0.32, now + 0.06);
            sg.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
            stomp.connect(sg); sg.connect(ac.destination);
            stomp.start(now + 0.06); stomp.stop(now + 0.32);
        },
        // サーカス大ファンファーレ（覚醒＆超必殺）
        playGrandFanfare() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => {
                const t0 = now + i * 0.06;
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
                o.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.11, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.30);
            });
        }
    };

    function isRingAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.ringAwakened);
    }

    // 燃える火の輪（FIRE HOOP）描画
    function drawFireHoop(ctx, x, y, radiusY, t, awak, flashTimer) {
        ctx.save();
        ctx.translate(x, y);
        const rx = radiusY * 0.34;
        const ry = radiusY;
        const pulse = 1 + Math.sin(t * 0.24) * 0.05;

        // 鉄の支柱スタンド
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(0, ry - 4); ctx.lineTo(0, ry + 34);
        ctx.moveTo(-22, ry + 34); ctx.lineTo(22, ry + 34);
        ctx.stroke();

        // 外側炎グロウ
        const gg = ctx.createRadialGradient(0, 0, rx * 0.4, 0, 0, ry * 1.25);
        gg.addColorStop(0, flashTimer > 0 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(251, 146, 60, 0.22)');
        gg.addColorStop(0.7, awak ? 'rgba(220, 38, 38, 0.38)' : 'rgba(249, 115, 22, 0.32)');
        gg.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.8, ry * 1.22, 0, 0, Math.PI * 2); ctx.fill();

        // 鉄リング本体
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.ellipse(0, 0, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();

        // 燃え盛る火炎リング＋炎の舌×12
        ctx.strokeStyle = flashTimer > 0 ? '#ffffff' : (awak ? '#ef4444' : '#f97316');
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(0, 0, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 0, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();

        for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2 + t * 0.08;
            const fx = Math.cos(ang) * rx * pulse;
            const fy = Math.sin(ang) * ry * pulse;
            const fl = 9 + Math.sin(t * 0.4 + i * 1.7) * 5;
            ctx.fillStyle = (i % 2 === 0) ? '#f97316' : '#fde047';
            ctx.beginPath();
            ctx.arc(fx, fy - fl * 0.4, 5.5 + (awak ? 2 : 0), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // 炎のライオン（飛び道具猛獣）描画
    function drawFireLion(ctx, sc, f, boosted) {
        ctx.save();
        ctx.scale(sc || 1, sc || 1);
        const run = Math.sin(f * 0.55) * 8;

        // 炎のオーラ
        const ag = ctx.createRadialGradient(4, 0, 6, 4, 0, 46);
        ag.addColorStop(0, boosted ? 'rgba(255, 255, 255, 0.85)' : 'rgba(254, 240, 138, 0.65)');
        ag.addColorStop(0.55, boosted ? 'rgba(220, 38, 38, 0.75)' : 'rgba(249, 115, 22, 0.55)');
        ag.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(4, 0, 46, 0, Math.PI * 2); ctx.fill();

        // しっぽ炎
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-22, -2); ctx.quadraticCurveTo(-36, -14 + run * 0.4, -40, -6); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(-41, -6, 6, 0, Math.PI * 2); ctx.fill();

        // 跳躍ボディ＆脚
        ctx.fillStyle = boosted ? '#dc2626' : '#ea580c';
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(-2, 0, 24, 13, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 前脚・後脚
        ctx.strokeStyle = boosted ? '#ef4444' : '#f97316'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(14, 6);  ctx.lineTo(28, 12 + run);
        ctx.moveTo(-16, 6); ctx.lineTo(-30, 14 - run);
        ctx.stroke();

        // 燃え盛る炎のタテガミ＆獅子頭
        ctx.fillStyle = boosted ? '#fef08a' : '#f97316';
        for (let m = 0; m < 10; m++) {
            const a = (m / 10) * Math.PI * 2 + f * 0.15;
            ctx.beginPath();
            ctx.arc(16 + Math.cos(a) * 14, -5 + Math.sin(a) * 14, 7.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(18, -5, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 鋭い眼光＆開いた牙口
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(23, -8, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#450a0a';
        ctx.fillRect(19, -2, 12, 7);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(22, -2); ctx.lineTo(24, 3); ctx.lineTo(26, -2); ctx.fill();
        ctx.restore();
    }

    // サーカス象シルエット（→＋強＆超必殺）描画
    function drawCircusElephant(ctx, x, y, sc, f) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc || 1, sc || 1);
        const stompY = Math.abs(Math.sin(f * 0.45)) * -8;
        ctx.translate(0, stompY);

        // 大きな耳＆巨体
        ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(-10, -48, 42, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 赤×金のサーカス鞍（マント）
        ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-34, -76, 48, 34, 6); ctx.fill(); ctx.stroke();
        // 太い脚×2
        ctx.fillStyle = '#475569';
        ctx.fillRect(-36, -24, 18, 24); ctx.fillRect(4, -24, 18, 24);
        // 頭部・牙・振り上げた鼻
        ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(28, -62, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.ellipse(14, -60, 14, 20, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 鼻
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(44, -56); ctx.quadraticCurveTo(64, -54, 60, -82); ctx.stroke();
        // 牙
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath(); ctx.moveTo(38, -50); ctx.lineTo(58, -42); ctx.lineTo(42, -42); ctx.closePath(); ctx.fill();
        // サーカス帽子
        ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(18, -82); ctx.lineTo(28, -104); ctx.lineTo(38, -82); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'ringmaster',
        name: '団長・リングマスター',
        title: '🎩 闇のサーカス団長',
        type: 'boss',
        rawTypeLabel: 'ボス・炎の輪くぐりブースト＆猛獣召喚',
        color: '#dc2626',
        subColor: '#facc15',
        cardColorClass: 'text-red-300',
        unlockedByDefault: false,
        unlockTag: '📜シナリオ報酬',
        unlockHint: '📜シナリオ第8弾『真夜中の呪いサーカス』全6話クリアで解放',
        rumorHint: '真夜中に現れる閉園しないサーカス団の絶対的支配者。シナリオ第8弾『真夜中の呪いサーカス』最終話撃破でプレイアブル解放されるらしい…',
        desc: '火の輪くぐり1.35倍強化・炎のライオン・空中ブランコ奇襲・猛獣大行進',
        summary: 'シナリオ第8弾『真夜中の呪いサーカス』最終ボス！↓＋強で設置した『燃える火の輪』を炎のライオンや自身の突進がくぐると威力1.35倍＆紅蓮強化！空中ブランコ奇襲(崩)や団長アーマーも備え、HP40%以下で『閉園拒否・地獄の団長モード』覚醒！',

        headRx: 19,
        headRy: 21,
        portraitScale: 0.88,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1520,
            atk: 1.24,
            speed: 6.3,
            cpuSpeed: 5.9,
            mtr: 1.22,
            jumpVy: -17.4,
            hpStep: 92,
            atkStep: 9,
            mtrStep: 10,
            isGiant: true
        },

        moves: {
            light: {
                name: '調教ムチ・しなり連打',
                cmd: '弱（黒革ムチの鋭い中距離連撃!）',
                attr: 'high',
                damage: 58,
                range: 205,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 4.2, hitstun: 17, pushback: 10
            },
            light2: {
                name: '交差ムチ斬り',
                attr: 'mid',
                damage: 66,
                range: 222,
                startup: 5, active: 6, recovery: 7
            },
            light3: {
                name: '火花ムチ・フィニッシュ',
                attr: 'mid',
                damage: 102,
                range: 245,
                startup: 6, active: 8, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '猛獣調教・烈火ムチ打ち',
                attr: 'mid',
                damage: 142,
                range: 256,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '炎のライオン・飛びかかり',
                cmd: '強（猛獣召喚! 火の輪をくぐると紅蓮ビッグライオン1.35倍!）',
                attr: 'high',
                damage: 130,
                range: 330,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 0, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            lowHeavy: {
                name: '燃える火の輪・設置',
                cmd: '↓＋強（下段炎＋前方に強化用の火の輪を設置!）',
                attr: 'low',
                damage: 112,
                range: 240,
                startup: 8, active: 9, recovery: 13,
                lungeSpeed: 2.0, hitstun: 23, pushback: 14,
                knockdown: true
            },
            fwdHeavy: {
                name: '玉乗りサーカス象・大進撃スタンプ',
                cmd: '→＋強（中段突進＋巨大象の地響きスタンプ!）',
                attr: 'mid',
                damage: 150,
                range: 278,
                startup: 8, active: 10, recovery: 13,
                lungeSpeed: 16.0, hitstun: 26, pushback: 22,
                knockdown: true
            },
            special: {
                name: '空中ブランコ・奇襲ムチ引き裂き',
                cmd: '崩しボタン（空中スイング跳躍から斜め下へガード粉砕!）',
                attr: 'break',
                damage: 166,
                range: 282,
                startup: 11, active: 11, recovery: 14,
                lungeSpeed: 10.5, hopVy: -10.5, hitstun: 30, pushback: 24,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: 'グランドサーカス ― 終幕の炎獣大行進 ―',
                cmd: '超必殺（3連火の輪＆炎ライオン・サーカス象の大行進!!）',
                attr: 'super',
                damage: 372,
                range: 520,
                startup: 8, active: 32, recovery: 18,
                lungeSpeed: 0, hitstun: 46, pushback: 36,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                ringAwakened: false,
                ringArmorCd: 0,
                hoopBoostBuffTimer: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const sc = headInfo.scale || 1;
            const fs = faceState || 'normal';
            const t = (fighter && fighter.animTime) || headInfo.animTime || 0;
            const awak = isRingAwakened(fighter);
            const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
            const isHit = (fs === 'hit' || fs === 'heavyHit' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);
            ctx.scale(sc, sc);

            if (headInfo.isPortrait || sc <= 0.96) {
                const bg = ctx.createRadialGradient(0, -2, 4, 0, 0, 32);
                bg.addColorStop(0, awak ? 'rgba(239, 68, 68, 0.85)' : 'rgba(220, 38, 38, 0.65)');
                bg.addColorStop(0.65, 'rgba(120, 53, 15, 0.65)');
                bg.addColorStop(1, '#090306');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(0, -2, 30, 0, Math.PI * 2); ctx.fill();
            }

            // 特大シルクハット（漆黒＋真紅リボン＋黄金バックル＋覚醒時は炎上！）
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.7;
            ctx.beginPath(); ctx.ellipse(0, -14, 26, 4.8, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-16, -15); ctx.lineTo(-19, -42); ctx.lineTo(19, -42); ctx.lineTo(16, -15);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 真紅リボン＆黄金バックル
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(-16, -21, 32, 6);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-5, -22, 10, 8);
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-2.5, -20, 5, 4);
            if (awak) {
                ctx.fillStyle = (t % 6 < 3) ? '#fde047' : '#f97316';
                ctx.beginPath();
                ctx.arc(-10, -44, 6, 0, Math.PI * 2);
                ctx.arc(0, -48, 7.5, 0, Math.PI * 2);
                ctx.arc(10, -44, 6, 0, Math.PI * 2);
                ctx.fill();
            }

            // 影の差す威厳ある団長フェイス（半仮面風の濃い影＋黄金の眼光！）
            const fg = ctx.createLinearGradient(0, -16, 0, 20);
            fg.addColorStop(0, '#0f0710');
            fg.addColorStop(0.45, '#1e1018');
            fg.addColorStop(0.55, '#e2c2a8');
            fg.addColorStop(1, '#a67c5e');
            ctx.fillStyle = fg;
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 2, 16.5, 18.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 影の中から光る鋭い黄金の眼光
            const eyeY = -3;
            if (isHit) {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
                [-5.5, 8].forEach(ex => {
                    ctx.beginPath(); ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2); ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2); ctx.stroke();
                });
            } else {
                [-5.5, 8].forEach(ex => {
                    ctx.fillStyle = awak ? '#fef08a' : '#facc15';
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, isAtk ? 4.4 : 3.6, isAtk ? 2.4 : 1.9, 0, 0, Math.PI * 2); ctx.fill();
                });
            }

            // くるんと跳ね上がった見事なカイゼル髭＆不敵な笑み
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(2, 7.5); ctx.quadraticCurveTo(-8, 11, -14, 6);
            ctx.moveTo(2, 7.5); ctx.quadraticCurveTo(11, 11, 16, 5.5);
            ctx.stroke();

            ctx.fillStyle = isAtk || awak ? '#ffffff' : '#7f1d1d';
            ctx.beginPath();
            ctx.moveTo(-4, 12.5); ctx.quadraticCurveTo(2, 17, 9, 12); ctx.closePath(); ctx.fill();

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkVar = state.attackVariant || state.attackType || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isRingAwakened(fighter);
            const boostOn = !!(fighter && fighter.customState && (fighter.customState.hoopBoostBuffTimer || 0) > 0);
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
            let lHandX = -24, lHandY = -126 + breath;
            let rHandX = 34,  rHandY = -132 + breath;

            if (pose === 'walk') {
                const cyc = t * 0.25;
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
                rHandX = 36 + ext * 50; rHandY = -134;
                if (atkVar === 'special') {
                    // 空中ブランコ跳躍スイング姿勢！
                    torsoLean = 0.30;
                    lHandX = -14; lHandY = -176;
                    rHandX = 48;  rHandY = -114;
                }
            }

            const cosT = Math.cos(torsoLean);
            const sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 60;
            const shY = hipY - cosT * 60;

            // ① 覚醒＆火の輪ブースト炎オーラ
            if ((awak || boostOn) && pose !== 'ko') {
                const ag = ctx.createRadialGradient(0, -90, 12, 0, -90, awak ? 105 : 78);
                ag.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
                ag.addColorStop(0.55, 'rgba(220, 38, 38, 0.35)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(0, -90, awak ? 105 : 78, 0, Math.PI * 2); ctx.fill();
            }

            // 空中ブランコ・ロープ描画（崩し中）
            if (pose === 'attack' && atkVar === 'special' && af <= 24) {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(lHandX, lHandY); ctx.lineTo(lHandX - 18, -320); ctx.stroke();
                ctx.strokeStyle = '#b45309'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(lHandX - 16, lHandY); ctx.lineTo(lHandX + 16, lHandY); ctx.stroke();
            }

            // ② なびく深紅の燕尾コート裾（背面）
            const sway = Math.sin(t * 0.13) * 7;
            ctx.fillStyle = '#991b1b';
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(hipX - 18, hipY - 12);
            ctx.quadraticCurveTo(-48 + sway, hipY + 12, -46 + sway, -10);
            ctx.lineTo(-14 + sway * 0.5, -18);
            ctx.lineTo(14, hipY + 4);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // ③ 後ろ腕（逆関節防止 'backArm'）＋燃える指揮杖
            const lElb = H.solveIK(shX - 15, shY + 5, lHandX, lHandY, 32, 32, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 15, shY + 5, lElb.jx, lElb.jy, 11.5, 9.2, '#b91c1c', '#450a0a');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9.2, 7.4, '#dc2626', '#450a0a');
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(lHandX, lHandY, 5.8, 0, Math.PI * 2); ctx.fill();

            // ④ 脚（純白の乗馬パンツ＋漆黒ロング乗馬ブーツ：足裏 y = 0 厳密接地）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 10, hipY, lKnee.jx, lKnee.jy, 12.5, 9.8, '#e2e8f0', '#334155');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY, 9.8, 8.2, '#09090b', '#facc15');
            H.drawRoundedLimb(ctx, hipX + 10, hipY, rKnee.jx, rKnee.jy, 12.5, 9.8, '#f8fafc', '#334155');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY, 9.8, 8.2, '#18181b', '#facc15');

            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 4, 24, 9, 3); ctx.fill(); ctx.stroke();
            });

            // ⑤ 胴体（真紅×黄金の豪華団長ジャケット＆金肩章タッセル）＋頭部単一接続
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            const jktG = H.cGrad(ctx, awak ? 'ring_jkt_a' : 'ring_jkt', 'linear', [-24, -66, 24, 8], awak
                ? [[0, '#ef4444'], [0.55, '#991b1b'], [1, '#450a0a']]
                : [[0, '#dc2626'], [0.6, '#991b1b'], [1, '#450a0a']]);
            ctx.fillStyle = jktG;
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-23, -65); ctx.quadraticCurveTo(0, -72, 23, -65);
            ctx.lineTo(18, 4); ctx.lineTo(-18, 4);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 黄金の軍楽隊風モール装飾×3本＋金肩章
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
            [-50, -36, -22].forEach(by => {
                ctx.beginPath(); ctx.moveTo(-12, by); ctx.lineTo(12, by); ctx.stroke();
            });
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.ellipse(-22, -62, 8, 5, -0.2, 0, Math.PI * 2);
            ctx.ellipse(22, -62, 8, 5, 0.2, 0, Math.PI * 2);
            ctx.fill();

            state.drawFace(ctx, { x: 2, y: -74, scale: 0.98 });
            ctx.restore();

            // ⑥ 前腕＋しなる黒革の調教ムチ！
            const rElb = H.solveIK(shX + 15, shY + 5, rHandX, rHandY, 32, 32, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 15, shY + 5, rElb.jx, rElb.jy, 11.8, 9.4, '#dc2626', '#450a0a');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 9.4, 7.5, '#ef4444', '#450a0a');
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 6.0, 0, Math.PI * 2); ctx.fill();

            if (pose !== 'ko') {
                const isWhipAtk = (pose === 'attack' && (atkVar === 'light' || atkVar === 'light2' || atkVar === 'light3' || atkVar === 'comboHeavy' || atkVar === 'special'));
                ctx.save();
                ctx.strokeStyle = '#09090b';
                ctx.lineWidth = isWhipAtk ? 4.2 : 3.2;
                ctx.lineCap = 'round';
                ctx.beginPath();
                if (isWhipAtk && af >= 3 && af <= 15) {
                    const reach = atkVar === 'special' ? 148 : 118;
                    const dropY = atkVar === 'special' ? 54 : Math.sin(af * 0.9) * 24;
                    ctx.moveTo(rHandX, rHandY);
                    ctx.quadraticCurveTo(rHandX + reach * 0.55, rHandY - 28, rHandX + reach, rHandY + dropY);
                    ctx.stroke();
                    // 先端の赤い火花閃光
                    ctx.strokeStyle = awak || boostOn ? '#fde047' : '#f97316';
                    ctx.lineWidth = 2.4;
                    ctx.stroke();
                } else {
                    const sw = Math.sin(t * 0.14) * 8;
                    ctx.moveTo(rHandX, rHandY);
                    ctx.quadraticCurveTo(rHandX + 18, rHandY + 26, rHandX + 6 + sw, rHandY + 52);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // 頭上バッジ（左向き反転補正付き）
            if (pose !== 'ko' && (awak || boostOn)) {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 138);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = awak ? 136 : 118;
                ctx.fillStyle = awak ? 'rgba(69, 10, 10, 0.94)' : 'rgba(120, 53, 15, 0.92)';
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -8, bw, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.2px "Noto Sans JP", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(awak ? '🎩🔥 地獄の団長覚醒!!' : '🔥 HOOP BOOST!!', 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'fireHoop') {
                // 設置型『燃える火の輪』(worldSpace)
                const fade = effect.life < 24 ? Math.max(0, effect.life / 24) : 1;
                const rad = (effect.data && effect.data.radius) || (awak ? 88 : 74);
                const fl = (effect.data && effect.data.flashTimer) || 0;
                ctx.save();
                ctx.globalAlpha = fade;
                drawFireHoop(ctx, effect.x, effect.y - rad - 28, rad, f, awak, fl);
                ctx.restore();
            } else if (effect.kind === 'fireLionProj') {
                const boosted = !!(effect.data && effect.data.boosted);
                drawFireLion(ctx, boosted ? 1.48 : 1.05, f, boosted);
            } else if (effect.kind === 'elephantStampFx') {
                const fade = Math.max(0, 1 - f / 24);
                ctx.save();
                ctx.globalAlpha = fade;
                drawCircusElephant(ctx, effect.x, effect.y, 1.12, f);
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.ellipse(effect.x + 28, effect.y - 6, 36 + f * 4.5, 14, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'grandCircusSuper') {
                // 超必殺『グランドサーカス ― 終幕の炎獣大行進 ―』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const dir = effect.facing || 1;
                const gY = effect.y;
                const fade = f > 44 ? Math.max(0, 1 - (f - 44) / 10) : 1;

                ctx.save();
                ctx.globalAlpha = fade;

                // 巨大サーカステントの赤白ストライプ幕背景
                for (let s = 0; s < 12; s++) {
                    ctx.fillStyle = s % 2 === 0 ? 'rgba(153, 27, 27, 0.72)' : 'rgba(24, 12, 16, 0.72)';
                    ctx.fillRect(s * (W / 12), 0, W / 12 + 1, Ht);
                }

                // 3連の巨大な燃える火の輪！
                [240, 450, 660].forEach((hx, idx) => {
                    drawFireHoop(ctx, hx, gY - 115, 86, f + idx * 7, true, f > 14 ? 4 : 0);
                });

                // 火の輪をくぐり抜ける炎のライオン×2＆巨大サーカス象の大行進！
                const marchX = dir > 0 ? (-60 + f * 24) : (W + 60 - f * 24);
                ctx.save();
                ctx.translate(marchX, gY - 96);
                if (dir < 0) ctx.scale(-1, 1);
                drawFireLion(ctx, 1.65, f, true);
                ctx.restore();

                const eleX = dir > 0 ? (-190 + f * 20) : (W + 190 - f * 20);
                ctx.save();
                ctx.translate(eleX, gY);
                if (dir < 0) ctx.scale(-1, 1);
                drawCircusElephant(ctx, 0, 0, 1.45, f);
                ctx.restore();

                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 4;
                ctx.font = '900 26px "Noto Sans JP", serif';
                ctx.textAlign = 'center';
                const cap = '🎩🔥 グランドサーカス ― 終幕の炎獣大行進 ―!!';
                ctx.strokeText(cap, W * 0.5, 82);
                ctx.fillText(cap, W * 0.5, 82);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isRingAwakened(fighter);
            const cs = fighter.customState || (fighter.customState = { ringAwakened: false, ringArmorCd: 0, hoopBoostBuffTimer: 0 });

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'chainLight' || moveKey === 'chainLow' || moveKey === 'chainFwd') {
                ringAudio.playWhipCrack(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'chainLow') ringAudio.playFireWhoosh(false);
                if (moveKey === 'chainFwd') ringAudio.playLionRoar(false);
            } else if (moveKey === 'heavy2' || moveKey === 'comboFinish') {
                if (moveKey === 'comboFinish') ringAudio.playGrandFanfare(); else ringAudio.playElephantTrumpet();
            } else if (moveKey === 'heavy') {
                // 強：炎のライオン・飛びかかり（火の輪を通過すると紅蓮ビッグライオンへ1.35倍進化!!）
                ringAudio.playLionRoar(false);
                battleCtx.spawnCallout('🦁🔥 炎のライオン・飛びかかり!!', fighter.x, fighter.y - 230, '#fb923c');
                battleCtx.spawnProjectile({
                    kind: 'fireLionProj',
                    name: '炎のライオン・飛びかかり',
                    delayFrames: 7,
                    y: fighter.y - 96,
                    speed: awak ? 14.5 : 13.0,
                    vy: -2.4,
                    gravity: 0.14,
                    radius: 38,
                    hitHeight: 112,
                    damage: awak ? 136 : 124,
                    hitLevel: 'high',
                    causesKnockdown: false,
                    data: { boosted: false, awak },
                    onUpdate(fx, ctx2) {
                        if (fx.data && !fx.data.boosted && typeof BABCharRegistry !== 'undefined') {
                            const list = BABCharRegistry.getEffects();
                            for (let i = 0; i < list.length; i++) {
                                const ef = list[i];
                                if (ef && ef.kind === 'fireHoop' && ef.owner === fighter) {
                                    if (Math.abs(fx.x - ef.x) <= 44) {
                                        fx.data.boosted = true;
                                        ef.data.flashTimer = 14;
                                        fx.vx *= 1.28;
                                        fx.vy = Math.min(fx.vy, -1.6);
                                        fx.radius = 56;
                                        if (fx.hitbox) { fx.hitbox.rx = 56; fx.hitbox.ry = 132; }
                                        if (fx.move) {
                                            fx.move = Object.assign({}, fx.move, {
                                                name: '紅蓮ビッグライオン(火の輪ブースト)',
                                                damage: Math.round((fx.move.damage || 124) * 1.35),
                                                causesKnockdown: true
                                            });
                                        }
                                        ringAudio.playFireWhoosh(true);
                                        ringAudio.playLionRoar(true);
                                        ctx2.spawnImpactRing(ef.x, fx.y, '#fde047', '#ef4444', 120, 6, 14);
                                        ctx2.spawnCallout('🔥🦁 火の輪くぐり!! 紅蓮ビッグライオン(1.35倍!)', ef.x, fx.y - 95, '#fef08a');
                                        break;
                                    }
                                }
                            }
                        }
                    },
                    onHit(owner, target, bCtx) {
                        if (target && target.hp > 0 && target.id !== 'matron') {
                            target.burnTimer = Math.max(target.burnTimer || 0, 150);
                        }
                    }
                });
            } else if (moveKey === 'lowHeavy') {
                // ↓＋強：燃える火の輪・設置（既存があれば上書きして1個維持）
                ringAudio.playFireWhoosh(false);
                const hoopX = Math.max(battleCtx.STAGE_LEFT + 60, Math.min(battleCtx.STAGE_RIGHT - 60, fighter.x + dir * 145));
                battleCtx.spawnCallout(awak ? '🔥 極大・燃える火の輪設置!!' : '🔥 燃える火の輪設置!! (くぐると強化!)', hoopX, battleCtx.GROUND_Y - 215, '#fde047');

                if (typeof BABCharRegistry !== 'undefined') {
                    const list = BABCharRegistry.getEffects();
                    for (let i = list.length - 1; i >= 0; i--) {
                        if (list[i] && list[i].kind === 'fireHoop' && list[i].owner === fighter) {
                            list.splice(i, 1);
                        }
                    }
                }

                battleCtx.spawnEffect({
                    kind: 'fireHoop',
                    x: hoopX,
                    y: battleCtx.GROUND_Y,
                    life: 420,
                    worldSpace: true,
                    data: { awak, radius: awak ? 88 : 74, flashTimer: 0, burnTickCd: 0, fighterBoostCd: 0 },
                    onUpdate(fx, ctx2) {
                        if (fx.data.flashTimer > 0) fx.data.flashTimer--;
                        if (fx.data.burnTickCd > 0) fx.data.burnTickCd--;
                        if (fx.data.fighterBoostCd > 0) fx.data.fighterBoostCd--;

                        // 団長自身が攻撃突進中に火の輪をくぐるとブースト！
                        if (fx.data.fighterBoostCd <= 0 && fighter && fighter.state === 'attack' && (fighter.attackVariant === 'fwdHeavy' || fighter.attackVariant === 'special')) {
                            if (Math.abs(fighter.x - fx.x) <= 44) {
                                fx.data.fighterBoostCd = 45;
                                fx.data.flashTimer = 14;
                                cs.hoopBoostBuffTimer = 240;
                                fighter.meter = Math.min(100, (fighter.meter || 0) + 10);
                                ringAudio.playFireWhoosh(true);
                                ctx2.spawnImpactRing(fx.x, fighter.y - 95, '#fde047', '#ef4444', 135, 6, 14);
                                ctx2.spawnCallout('🔥🎩 火の輪くぐりブースト!! (攻撃UP＆ゲージ+10%)', fx.x, fighter.y - 220, '#fef08a');
                            }
                        }
                        // 相手が火の輪に触れるとスリップ火傷
                        if (fx.data.burnTickCd <= 0 && opponent && opponent.hp > 1 && opponent.id !== 'matron' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            if (Math.abs(opponent.x - fx.x) <= 34) {
                                fx.data.burnTickCd = 38;
                                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 90);
                                opponent.hp = Math.max(1, opponent.hp - 12);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 90, '#f97316', 8);
                            }
                        }
                    }
                });
            } else if (moveKey === 'fwdHeavy') {
                ringAudio.playElephantTrumpet();
                battleCtx.spawnCallout('🐘💥 サーカス象・大進撃スタンプ!!', fighter.x, fighter.y - 230, '#fde047');
                battleCtx.spawnEffect({
                    kind: 'elephantStampFx',
                    x: fighter.x + dir * 40,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 24,
                    worldSpace: true
                });
            } else if (moveKey === 'special') {
                ringAudio.playWhipCrack(true);
                battleCtx.spawnCallout('🎪⚡ 空中ブランコ・奇襲ムチ引き裂き!!', fighter.x, fighter.y - 235, '#fef08a');
            } else if (moveKey === 'super') {
                ringAudio.playGrandFanfare();
                ringAudio.playLionRoar(true);
                ringAudio.playElephantTrumpet();
                battleCtx.flashScreen('#dc2626', 14);
                battleCtx.shakeScreen(16, 13);
                battleCtx.spawnCallout('🎩🔥 グランドサーカス ― 終幕の炎獣大行進 ―!!', fighter.x, fighter.y - 250, '#fef08a');

                battleCtx.spawnEffect({
                    kind: 'grandCircusSuper',
                    x: fighter.x,
                    y: battleCtx.GROUND_Y,
                    facing: dir,
                    life: 54,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [10, 17, 24, 31, 38];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const inFront = (opponent.x - fighter.x) * dir >= -45 && Math.abs(opponent.x - fighter.x) <= 640;
                            if (inFront) {
                                const isFinal = (fx.frame === 38);
                                fighter.hasHit = true;
                                if (isFinal) {
                                    ringAudio.playElephantTrumpet();
                                    ctx2.flashScreen('#fef08a', 12);
                                    ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#ef4444', '#fde047', 235, 9, 22);
                                    if (opponent.id !== 'matron') opponent.burnTimer = Math.max(opponent.burnTimer || 0, 210);
                                } else if (fx.frame === 24) {
                                    ringAudio.playLionRoar(true);
                                }
                                ctx2.shakeScreen(isFinal ? 24 : 9, isFinal ? 18 : 7);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, isFinal ? '#fef08a' : '#f97316', isFinal ? 28 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '終幕のサーカス象＆紅蓮ライオン' : '炎獣大行進',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 176 : 158) : (awak ? 56 : 51),
                                    hitstun: isFinal ? 46 : 18,
                                    pushback: isFinal ? 36 : 6,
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

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { ringAwakened: false, ringArmorCd: 0, hoopBoostBuffTimer: 0 });
            if ((cs.ringArmorCd || 0) > 0) cs.ringArmorCd--;
            if ((cs.hoopBoostBuffTimer || 0) > 0) cs.hoopBoostBuffTimer--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP40%以下で『閉園拒否・地獄の団長モード』覚醒！
            if (!cs.ringAwakened && fighter.hp > 0 && hpPct <= 0.40 && playing) {
                cs.ringAwakened = true;
                ringAudio.playGrandFanfare();
                ringAudio.playFireWhoosh(true);
                battleCtx.flashScreen('#dc2626', 12);
                battleCtx.shakeScreen(16, 12);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 115, '#ef4444', '#facc15', 220, 8, 20);
                battleCtx.spawnCallout('🎩🔥 閉園拒否・地獄の団長モード覚醒!! (攻撃+15%・極大火の輪!)', fighter.x, fighter.y - 250, '#fef08a');
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.ringAwakened && fighter.state !== 'attack') {
                cs.ringAwakened = false;
                cs.hoopBoostBuffTimer = 0;
            }

            const baseAtk = fighter.baseAtkMult || 1.24;
            const awakBonus = cs.ringAwakened ? 0.15 : 0;
            const boostBonus = (cs.hoopBoostBuffTimer || 0) > 0 ? 0.14 : 0;
            fighter.atkMult = Number((baseAtk * (1 + awakBonus + boostBonus)).toFixed(3));

            if (cs.ringAwakened && playing && fighter.hp > 0 && fighter.meter < 100) {
                fighter.meter = Math.min(100, fighter.meter + 0.10);
            }
        }
    });
})();
