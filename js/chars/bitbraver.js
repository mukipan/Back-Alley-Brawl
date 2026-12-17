'use strict';
/**
 * 新プレイアブルキャラクター：異世界の8bitバグ勇者「ドット・ブレイバー」(bitbraver)
 * - 1人だけ完全8bitピクセル描画＆カクカク2コマ歩行＆頭上RPGコマンドウィンドウ連動
 * - 攻撃ヒットでEXP蓄積 → 試合中リアルタイムで Lv.1 → Lv.2 → Lv.3 → Lv.99(バグカンスト) へレベルアップ演出！
 * - 1ラウンド1回限り、瀕死／致死時に『ふっかつのじゅもん』を唱えてHP約40%回復＆無敵復帰＋バグ覚醒突入！
 * - HP50%以下（または復活後）はパレット色化け＆グリッチ残像の「カセット接触不良・バグ覚醒」モードへ移行
 */
(function () {
    function isBugAwakened(fighter) {
        if (!fighter || !(fighter.maxHp > 0)) return false;
        const cs = fighter.customState || {};
        if (cs.reviveUsed) return true;
        return (Math.max(0, fighter.hp) / fighter.maxHp) <= 0.5005;
    }

    function getLevel(fighter) {
        return (fighter && fighter.customState && fighter.customState.lv) ? fighter.customState.lv : 1;
    }

    function getPixelPalette(bug) {
        return bug
            ? {
                armor: '#06b6d4',     // 色化けシアン
                armorDark: '#0e7490',
                trim: '#4ade80',      // 毒ネオングリーン
                cape: '#f43f5e',      // 蛍光マゼンタ
                capeDark: '#881337',
                hair: '#f0abfc',
                skin: '#fde68a',
                skinDark: '#d97706',
                metal: '#22d3ee',
                metalDark: '#c026d3',
                ink: '#09090b',
                accent: '#4ade80'
            }
            : {
                armor: '#2563eb',     // 王道勇者ブルー
                armorDark: '#1e3a8a',
                trim: '#facc15',      // ゴールド縁取り
                cape: '#dc2626',      // 真っ赤な勇者マント
                capeDark: '#991b1b',
                hair: '#facc15',      // 金髪
                skin: '#fed7aa',
                skinDark: '#ea580c',
                metal: '#e2e8f0',
                metalDark: '#64748b',
                ink: '#09090b',
                accent: '#38bdf8'
            };
    }

    // 粗い8bitピクセル単位で矩形を描画（p = 1ドットサイズ）
    function px(ctx, gx, gy, gw, gh, color, p) {
        const s = p || 4;
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(gx * s), Math.round(gy * s), Math.round(gw * s), Math.round(gh * s));
    }

    // レトロRPG風の黒枠＋白二重線ウィンドウ
    function drawRpgWindow(ctx, x, y, w, h, lines, borderColor) {
        const bCol = borderColor || '#ffffff';
        ctx.save();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = bCol;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
        ctx.lineWidth = 1.0;
        ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 12px "Courier New", "Noto Sans JP", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const list = Array.isArray(lines) ? lines : [String(lines || '')];
        for (let i = 0; i < list.length; i++) {
            ctx.fillText(list[i], x + 10, y + 9 + i * 16, w - 20);
        }
        ctx.restore();
    }

    // ドット絵の8bitスライム描画（足元 y = 0）
    function drawPixelSlime(ctx, bug, frame) {
        const p = 4;
        const sq = (Math.floor(frame / 5) % 2 === 0) ? 0 : 1;
        const body = bug ? (Math.floor(frame / 3) % 2 === 0 ? '#f43f5e' : '#22d3ee') : '#38bdf8';
        const shade = bug ? '#701a75' : '#0284c7';
        const hi = '#ffffff';

        ctx.save();
        ctx.translate(0, sq * 3);
        // とんがり頭
        px(ctx, -1, -9, 2, 2, body, p);
        px(ctx, -2, -7, 4, 1, body, p);
        px(ctx, -4, -6, 8, 2, body, p);
        px(ctx, -5, -4, 10, 3, body, p);
        px(ctx, -4, -1, 8, 1, shade, p);
        // ハイライト
        px(ctx, -3, -5, 1, 2, hi, p);
        // まん丸ドット目
        px(ctx, -2, -4, 2, 2, '#ffffff', p);
        px(ctx, 1, -4, 2, 2, '#ffffff', p);
        px(ctx, -1, -3, 1, 1, '#09090b', p);
        px(ctx, 2, -3, 1, 1, '#09090b', p);
        // にっこり口
        px(ctx, -2, -2, 5, 1, '#ef4444', p);
        ctx.restore();
    }

    // 復活の呪文を発動させる共通処理（1ラウンド1回限り）
    function triggerReviveSpell(fighter, opponent, battleCtx) {
        const cs = fighter.customState || (fighter.customState = {});
        if (cs.reviveUsed) return false;
        cs.reviveUsed = true;
        cs.reviveTick = fighter.animTime || 1;
        cs.wasBugAwakened = true;

        const targetHp = Math.max(1, Math.round((fighter.maxHp || 1060) * 0.40));
        fighter.hp = targetHp;
        fighter.displayHp = targetHp;
        fighter.state = 'idle';
        fighter.isDown = false;
        fighter.hitstun = 0;
        fighter.freezeTimer = 0;
        fighter.vx = 0;
        fighter.vy = 0;
        fighter.invincibleTimer = Math.max(fighter.invincibleTimer || 0, 75);

        battleCtx.flashScreen('#ffffff', 12);
        battleCtx.shakeScreen(16, 12);
        battleCtx.spawnCallout('📜 ふっかつのじゅもん で よみがえった!!', fighter.x, fighter.y - 230, '#4ade80');
        battleCtx.spawnImpactRing(fighter.x, fighter.y - 95, '#4ade80', '#ffffff', 165, 6, 20);

        battleCtx.spawnEffect({
            kind: 'reviveSpellFx',
            x: fighter.x,
            y: fighter.y,
            life: 48,
            facing: fighter.facing || 1,
            data: { spell: 'ゆぼぺ ぶみぎ 8びと ばぐ' }
        });

        // 復活の衝撃波で密着している相手を軽く押し返す
        if (opponent && opponent.hp > 0 && opponent.state !== 'ko' && Math.abs(opponent.x - fighter.x) <= 185) {
            const pushDir = opponent.x >= fighter.x ? 1 : -1;
            opponent.vx = pushDir * 14;
            opponent.vy = -7;
            battleCtx.spawnHitSparks(opponent.x, opponent.y - 95, '#4ade80', 16);
        }
        return true;
    }

    window.BABCharRegistry.register({
        id: 'bitbraver',
        name: 'ドット・ブレイバー',
        title: '👾 異世界のバグ勇者',
        type: 'tricky',
        rawTypeLabel: '8bitレトロ・成長＆復活型',
        color: '#22d3ee',
        subColor: '#f43f5e',
        cardColorClass: 'text-cyan-300',
        unlockedByDefault: false,
        unlockTag: '🚨隠し乱入',
        unlockHint: '🚨隠し乱入戦（全コマンド制覇）で解放',
        rumorHint: '1試合の中で「弱・強・崩し・超必殺」すべてのコマンドを使いこなして勝利すると、異世界の8bitカセットが差し込まれるらしい…',
        desc: 'Lvアップ成長・復活の呪文・バグ技',
        summary: '1人だけファミコン風8bitドット絵で戦う異世界勇者。攻撃ヒットで試合中に『Lv.UP』して成長し、倒れそうになっても1度だけ『ふっかつのじゅもん』でHP40%回復＋バグ覚醒復活！',

        headRx: 20,
        headRy: 22,
        portraitScale: 0.64,
        portraitOffsetX: 0,

        stats: {
            hp: 1060,
            atk: 1.04,
            speed: 6.5,
            mtr: 1.08,
            jumpVy: -17.4,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 8,
            isGiant: false
        },

        moves: {
            light: {
                name: '▶ たたかう',
                cmd: '弱',
                attr: 'high',
                damage: 54,
                range: 176,
                startup: 4, active: 6, recovery: 6,
                lungeSpeed: 5.8, hitstun: 16, pushback: 9
            },
            light2: {
                name: '▶ たたかう（二連）',
                attr: 'high',
                damage: 56,
                range: 186,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: '▶ かいしんのいちげき！',
                attr: 'mid',
                damage: 86,
                range: 204,
                startup: 5, active: 6, recovery: 10,
                knockdown: true
            },
            comboHeavy: {
                name: '▶ ぎが・ばぐすらっしゅ',
                attr: 'mid',
                damage: 128,
                range: 224,
                startup: 7, active: 8, recovery: 12,
                knockdown: true
            },
            heavy: {
                name: '▶ まほう',
                cmd: '強',
                attr: 'high',
                damage: 112,
                range: 240,
                startup: 7, active: 8, recovery: 11,
                lungeSpeed: 1.4, hitstun: 21, pushback: 15,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '▶ にげる（※失敗）',
                cmd: '→＋強',
                attr: 'mid',
                damage: 128,
                range: 256,
                startup: 7, active: 9, recovery: 13,
                lungeSpeed: 16.5, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: '▶ どうぐ（スライム召喚）',
                cmd: '↓＋強',
                attr: 'low',
                damage: 108,
                range: 230,
                startup: 8, active: 8, recovery: 15,
                lungeSpeed: 1.0, hitstun: 24, pushback: 14,
                knockdown: true,
                suppressMeleeHit: true
            },
            special: {
                name: '▶ バグ斬り',
                cmd: '崩しボタン',
                attr: 'break',
                damage: 150,
                range: 258,
                startup: 11, active: 11, recovery: 13,
                lungeSpeed: 7.4, hitstun: 28, pushback: 22,
                knockdown: true
            },
            super: {
                name: '▶ カセットフーフー',
                cmd: '超必殺ボタン（ゲージMAX）',
                attr: 'super',
                damage: 335,
                range: 480,
                startup: 5, active: 40, recovery: 14,
                lungeSpeed: 0, hitstun: 42, pushback: 30,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = {
                exp: 0,
                lv: 1,
                reviveUsed: false,
                reviveTick: 0,
                magicIdx: 0,
                wasBugAwakened: false
            };
        },

        /**
         * 8bitドット絵の単一顔描画（本体頭部・HP横ポートレート・タイトル・超必殺カットイン共通）
         * ポートレート時はレトロRPGの黒枠＋白二重線＋Lv表記付きステータス窓風！
         */
        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const fs = faceState || 'normal';
            const t = headInfo.animTime || 0;
            const bug = isBugAwakened(fighter);
            const lv = getLevel(fighter);
            const pal = getPixelPalette(bug);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');
            const p = 4; // 1ドット = 4px

            ctx.save();
            ctx.translate(hx, hy);

            // ポートレート時：レトロRPGの黒枠ウィンドウ背景
            if (headInfo.isPortrait) {
                ctx.fillStyle = '#09090b';
                ctx.fillRect(-30, -30, 60, 60);
                ctx.strokeStyle = bug ? '#4ade80' : '#ffffff';
                ctx.lineWidth = 2.2;
                ctx.strokeRect(-28, -28, 56, 56);
            }

            // バグ覚醒時の1ドット・グリッチ揺れ
            const gxOff = (bug && (Math.floor(t / 5) % 4 === 0)) ? 2 : 0;
            ctx.translate(gxOff, 0);

            // 外枠シルエット（黒縁ピクセル）
            px(ctx, -5, -6, 10, 11, pal.ink, p);

            // 後ろ髪＆金髪ツンツン
            px(ctx, -5, -6, 10, 4, pal.hair, p);
            px(ctx, -4, -7, 3, 1, pal.hair, p);
            px(ctx, 1, -7, 3, 1, pal.hair, p);
            px(ctx, -5, -2, 2, 4, pal.hair, p);

            // 青いサークレット（勇者の額当て）＋中央宝石
            px(ctx, -5, -4, 10, 2, pal.armor, p);
            px(ctx, 0, -4, 2, 2, pal.trim, p);

            // ドット顔肌
            px(ctx, -3, -2, 7, 6, pal.skin, p);
            px(ctx, -3, 3, 7, 1, pal.skinDark, p);

            // 鎧の襟（首元）
            px(ctx, -3, 4, 7, 2, pal.armorDark, p);
            px(ctx, -1, 4, 3, 1, pal.trim, p);

            // 目（単一パス：通常は四角ドット目、被弾は＞＜、KOは×）
            if (isDead) {
                px(ctx, -2, -1, 1, 1, pal.ink, p);
                px(ctx, -1, 0, 1, 1, pal.ink, p);
                px(ctx, -2, 1, 1, 1, pal.ink, p);
                px(ctx, 2, -1, 1, 1, pal.ink, p);
                px(ctx, 3, 0, 1, 1, pal.ink, p);
                px(ctx, 2, 1, 1, 1, pal.ink, p);
            } else if (isHurt) {
                px(ctx, -2, -1, 2, 1, pal.ink, p);
                px(ctx, -1, 0, 1, 1, pal.ink, p);
                px(ctx, 2, -1, 2, 1, pal.ink, p);
                px(ctx, 2, 0, 1, 1, pal.ink, p);
            } else {
                const eyeCol = bug ? '#f43f5e' : pal.ink;
                px(ctx, -2, -1, 1, 2, eyeCol, p);
                px(ctx, 2, -1, 1, 2, eyeCol, p);
                // 白ハイライト
                px(ctx, -2, -1, 1, 1, '#ffffff', p * 0.5);
                px(ctx, 2, -1, 1, 1, '#ffffff', p * 0.5);
            }

            // 口
            if (isAtk || isHurt) {
                px(ctx, 0, 2, 2, 1, '#991b1b', p);
            } else if (fs === 'win') {
                px(ctx, -1, 2, 3, 1, '#ffffff', p);
            } else {
                px(ctx, 0, 2, 2, 1, pal.skinDark, p);
            }

            // ポートレート右下に現在のレベル表記（Lv.1〜Lv.99）
            if (headInfo.isPortrait) {
                ctx.fillStyle = bug ? '#4ade80' : '#facc15';
                ctx.font = '900 10px "Courier New", monospace';
                ctx.textAlign = 'right';
                ctx.fillText('Lv' + lv, 26, 24);
            }

            ctx.restore();
        },

        /**
         * 8bitピクセル描画による勇者本体（足裏 y = 0 厳密接地、+X 前向き）
         * 2コマのカクカク歩行・RPGコマンドウィンドウ・被弾時のファミコン点滅・KO時の『おお ゆうしゃよ…』
         */
        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const fs = state.faceState;
            const vr = state.attackVariant || state.attackType || '';
            const af = state.attackFrame || 0;
            const bug = isBugAwakened(fighter);
            const pal = getPixelPalette(bug);
            const isDead = (pose === 'ko');
            const p = 5.5; // 存在感ある8bitドット拡大サイズ（身長約165px相当）

            // ファミコン伝統の被弾＆無敵点滅
            const isInv = (fighter && (fighter.invincibleTimer || 0) > 0);
            if ((fs === 'hit' || fs === 'heavyHit' || isInv) && Math.floor(t / 3) % 2 === 1 && !isDead) {
                ctx.save();
                ctx.globalAlpha = 0.45;
            } else {
                ctx.save();
            }

            // 2コマのカクカク8bitアニメ周期
            const stepFrame = Math.floor(t / 9) % 2;
            const idleBob = (pose === 'idle') ? (Math.floor(t / 18) % 2) * -3 : 0;
            const crouchOff = (pose === 'crouch') ? 22 : 0;

            // バグ覚醒中：背後に色化けグリッチ残像＆文字化けタイルをチラつかせる
            if (bug && !isDead) {
                const glitchShift = (Math.floor(t / 4) % 3 - 1) * 7;
                ctx.save();
                ctx.globalAlpha = 0.28;
                ctx.fillStyle = (Math.floor(t / 6) % 2 === 0) ? '#22d3ee' : '#f43f5e';
                ctx.fillRect(-30 + glitchShift, -150 + crouchOff, 58, 145 - crouchOff);
                ctx.restore();

                const chars = ['ｱ', 'ｲ', 'ｳ', '99', '■', 'バ'];
                ctx.font = '900 11px "Courier New", monospace';
                for (let g = 0; g < 3; g++) {
                    const gx = -46 + ((g * 43 + Math.floor(t / 5) * 19) % 96);
                    const gy = -24 - ((Math.floor(t / 4) * 13 + g * 47) % 135);
                    ctx.fillStyle = g % 2 === 0 ? '#4ade80' : '#f43f5e';
                    ctx.fillText(chars[(Math.floor(t / 7) + g) % chars.length], gx, gy);
                }
            }

            ctx.save();
            if (isDead) {
                ctx.translate(0, -18);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 80);
            } else {
                ctx.translate(0, idleBob + crouchOff);
            }

            // 1. 赤い（バグ時は蛍光マゼンタ）8bitマント（2コマでバサッとなびく）
            const capeW = (pose === 'walk' || pose === 'attack') ? (stepFrame === 0 ? 7 : 5) : 5;
            px(ctx, -4 - capeW, -20, capeW + 2, 13, pal.capeDark, p);
            px(ctx, -3 - capeW, -19, capeW, 11, pal.cape, p);

            // 2. 脚＆ブーツ（足裏 y = 0 厳密接地、歩きは2コマ交互）
            const lShift = (pose === 'walk') ? (stepFrame === 0 ? -2 : 2) : -1;
            const rShift = (pose === 'walk') ? (stepFrame === 0 ? 2 : -2) : 2;
            const legH = (pose === 'crouch') ? 5 : 8;
            const legTopY = -legH;

            // 左脚（奥）
            px(ctx, -3 + lShift, legTopY, 3, legH - 2, pal.armorDark, p);
            px(ctx, -3 + lShift, -2, 4, 2, pal.ink, p);
            px(ctx, -2 + lShift, -2, 3, 1, pal.trim, p);

            // 右脚（手前）
            px(ctx, 0 + rShift, legTopY, 3, legH - 2, pal.armor, p);
            px(ctx, 0 + rShift, -2, 4, 2, pal.ink, p);
            px(ctx, 1 + rShift, -2, 3, 1, pal.trim, p);

            // 3. 鎧胴体（青いプレートアーマー＋金のベルト＆紋章）
            const torsoY = legTopY - 12;
            px(ctx, -5, torsoY, 10, 12, pal.ink, p);
            px(ctx, -4, torsoY + 1, 8, 10, pal.armor, p);
            px(ctx, -4, torsoY + 7, 8, 2, pal.armorDark, p);
            // 金ベルト＆胸十字紋章
            px(ctx, -4, torsoY + 9, 8, 1, pal.trim, p);
            px(ctx, 0, torsoY + 2, 1, 5, pal.trim, p);
            px(ctx, -1, torsoY + 4, 3, 1, pal.trim, p);
            // 肩当て
            px(ctx, -6, torsoY, 3, 3, pal.metal, p);
            px(ctx, 3, torsoY, 3, 3, pal.metal, p);

            // 4. 頭部単一描画（二重描画ゼロ）
            state.drawFace(ctx, { x: 2, y: torsoY * p - 4, scale: 1.12 });

            // 5. ドット剣＆ドット盾（ポーズ連動）
            if (!isDead && fs === 'guard') {
                // ガード時：前に8bitドット盾を大きく構える
                px(ctx, 5, torsoY - 1, 4, 12, pal.ink, p);
                px(ctx, 6, torsoY, 2, 10, pal.armor, p);
                px(ctx, 6, torsoY + 3, 2, 4, pal.trim, p);
            } else if (!isDead && pose === 'attack' && vr === 'special') {
                // 崩し『バグ斬り』：画面タイルが崩れて固まったような超巨大文字化けドット大剣！
                const swingY = af < 10 ? -24 : -10;
                px(ctx, 5, swingY, 18, 5, '#09090b', p);
                for (let b = 0; b < 9; b++) {
                    const bCol = (b + Math.floor(t / 2)) % 3 === 0 ? '#4ade80' : ((b % 2 === 0) ? '#f43f5e' : '#22d3ee');
                    px(ctx, 6 + b * 2, swingY + 1 + (b % 2), 2, 2, bCol, p);
                }
                px(ctx, 4, swingY + 1, 2, 4, pal.trim, p);
            } else if (!isDead) {
                // 通常・攻撃時の8bitドット剣
                const swing = (pose === 'attack' && af >= 3 && af <= 14);
                if (swing) {
                    // 水平一閃ドット剣＋8bit斬撃アーク
                    px(ctx, 4, torsoY + 3, 3, 3, pal.skin, p);
                    px(ctx, 6, torsoY + 1, 2, 7, pal.trim, p);
                    px(ctx, 8, torsoY + 3, 13, 3, pal.metal, p);
                    px(ctx, 8, torsoY + 3, 13, 1, '#ffffff', p);
                    // ドット斬撃光
                    px(ctx, 18, torsoY - 3, 2, 15, bug ? '#4ade80' : '#fef08a', p);
                } else {
                    // 待機時は斜め上にドット剣、手前に小盾
                    px(ctx, 4, torsoY + 4, 3, 3, pal.skin, p);
                    px(ctx, 6, torsoY + 3, 4, 2, pal.trim, p);
                    px(ctx, 7, torsoY - 6, 2, 9, pal.metal, p);
                    px(ctx, 7, torsoY - 6, 1, 9, '#ffffff', p);
                    // 腰横のドット小盾
                    px(ctx, -2, torsoY + 4, 4, 6, pal.armorDark, p);
                    px(ctx, -1, torsoY + 5, 2, 4, pal.trim, p);
                }
            }

            ctx.restore(); // 回転・オフセット解除

            // 6. 頭上のレトロRPGコマンドウィンドウ（技・ガード・KO時にパッと出現！）
            if (isDead) {
                drawRpgWindow(ctx, -78, -96, 156, 36, 'おお ゆうしゃよ…', '#ef4444');
            } else if (fs === 'guard') {
                drawRpgWindow(ctx, -48, -206, 98, 32, '▶ ぼうぎょ', '#38bdf8');
            } else if (pose === 'attack' && af <= 22) {
                let cmdText = '▶ たたかう';
                if (vr === 'heavy') cmdText = '▶ まほう';
                else if (vr === 'fwdHeavy') cmdText = '▶ にげられない!';
                else if (vr === 'lowHeavy') cmdText = '▶ どうぐ';
                else if (vr === 'special') cmdText = '▶ ばぐぎり!!';
                else if (vr === 'super') cmdText = '▶ ふうふう!!';
                else if (vr === 'light3') cmdText = '▶ かいしん!!';
                drawRpgWindow(ctx, -64, -214, 132, 32, cmdText, bug ? '#4ade80' : '#ffffff');
            }

            ctx.restore();
        },

        /**
         * 8bit魔法弾・ドットスライム・レベルアップ柱・ふっかつのじゅもん・超必殺カセットフーフー
         */
        drawEffect(ctx, effect, fighter) {
            const bug = (effect.data && effect.data.bug !== undefined) ? effect.data.bug : isBugAwakened(fighter);
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 30);

            if (effect.kind === 'pixelMagic') {
                const elem = (effect.data && effect.data.elem) || 0; // 0:炎, 1:氷, 2:雷
                const p = 5;
                if (elem === 0) {
                    // 8bitドット火の玉
                    px(ctx, -4, -2, 6, 4, '#ef4444', p);
                    px(ctx, -2, -3, 5, 6, '#f97316', p);
                    px(ctx, 0, -1, 2, 2, '#fef08a', p);
                    if (Math.floor(f / 2) % 2 === 0) px(ctx, -6, -1, 2, 2, '#f97316', p);
                } else if (elem === 1) {
                    // 8bitドット氷柱
                    px(ctx, -4, -1, 9, 2, '#38bdf8', p);
                    px(ctx, -2, -2, 6, 4, '#bae6fd', p);
                    px(ctx, 1, -1, 3, 2, '#ffffff', p);
                } else {
                    // 8bitジグザグドット雷
                    const col = (Math.floor(f / 2) % 2 === 0) ? '#facc15' : '#ffffff';
                    px(ctx, -5, -2, 3, 2, col, p);
                    px(ctx, -2, 0, 3, 2, col, p);
                    px(ctx, 1, -2, 4, 2, col, p);
                }
            } else if (effect.kind === 'dotSlime') {
                drawPixelSlime(ctx, bug, f);
            } else if (effect.kind === 'runPanicTrail') {
                const alpha = Math.max(0, 1 - f / maxL);
                ctx.save();
                ctx.globalAlpha = alpha * 0.65;
                ctx.fillStyle = bug ? '#4ade80' : '#22d3ee';
                ctx.fillRect(-18, -135, 36, 130);
                ctx.fillStyle = '#f43f5e';
                ctx.fillRect(-12, -125, 24, 18);
                ctx.restore();
            } else if (effect.kind === 'levelUpFx') {
                // レベルアップ演出：黄金の8bitドット光柱＋頭上のRPG黒枠ウィンドウ
                const alpha = f > maxL - 8 ? Math.max(0, (maxL - f) / 8) : 1;
                const lv = (effect.data && effect.data.lv) || 2;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
                ctx.fillRect(-34, -220, 68, 220);
                // 昇っていく8bitドット星
                for (let s = 0; s < 6; s++) {
                    const sx = -28 + s * 11;
                    const sy = -15 - ((f * 5 + s * 32) % 190);
                    px(ctx, 0, 0, 1, 1, s % 2 === 0 ? '#fef08a' : '#ffffff', 1);
                    ctx.fillStyle = s % 2 === 0 ? '#fef08a' : '#38bdf8';
                    ctx.fillRect(sx, sy, 6, 6);
                }
                const label = lv >= 99 ? '★ Lv.99 バグMAX!! ★' : `★ Lv.${lv} に あがった! ★`;
                drawRpgWindow(ctx, -96, -248, 192, 36, label, '#facc15');
                ctx.restore();
            } else if (effect.kind === 'reviveSpellFx') {
                // ふっかつのじゅもん演出：黒枠呪文ウィンドウ＋虹色ドット復活リング
                const alpha = f > maxL - 10 ? Math.max(0, (maxL - f) / 10) : 1;
                const spell = (effect.data && effect.data.spell) || 'ゆぼぺ ぶみぎ 8びと ばぐ';
                ctx.save();
                ctx.globalAlpha = alpha;

                // 復活ドットリング
                const r = 35 + f * 3.2;
                const cols = ['#4ade80', '#22d3ee', '#f43f5e', '#facc15'];
                for (let k = 0; k < 12; k++) {
                    const ang = (k / 12) * Math.PI * 2 + f * 0.15;
                    ctx.fillStyle = cols[k % cols.length];
                    ctx.fillRect(Math.cos(ang) * r - 4, -90 + Math.sin(ang) * r * 0.65 - 4, 8, 8);
                }

                drawRpgWindow(ctx, -118, -256, 236, 52, [
                    '▶ ふっかつのじゅもん！',
                    `『${spell}』`
                ], '#4ade80');
                ctx.restore();
            } else if (effect.kind === 'cassetteFufu') {
                // 超必殺『カセットフーフー』：画面全体（worldSpace）のファミコンバグ空間 → フーッ!!でリセット爆発
                const vw = 900;
                const vh = 520;
                const fade = f > maxL - 6 ? Math.max(0, (maxL - f) / 6) : 1;
                const isBlow = f >= 24;

                ctx.save();
                ctx.globalAlpha = fade;

                if (!isBlow) {
                    // ファミコン接触不良のバグタイル＆走査線ノイズで画面侵食
                    ctx.fillStyle = 'rgba(9, 9, 11, 0.42)';
                    ctx.fillRect(0, 0, vw, vh);

                    const bugCols = ['#22d3ee', '#f43f5e', '#4ade80', '#facc15', '#a855f7', '#09090b'];
                    for (let i = 0; i < 28; i++) {
                        const bx = ((i * 137 + f * 41) % (vw - 60));
                        const by = ((i * 89 + f * 29) % (vh - 30));
                        const bw = 24 + (i % 4) * 18;
                        const bh = 12 + (i % 3) * 12;
                        ctx.fillStyle = bugCols[(i + f) % bugCols.length];
                        ctx.fillRect(bx, by, bw, bh);
                    }

                    // 画面上部に巨大エラーウィンドウ
                    drawRpgWindow(ctx, vw * 0.5 - 190, 48, 380, 56, [
                        'ERROR 0xFF : カセットが ずれています!',
                        '▶ ふうふう して さしなおす！  9999ﾀﾞﾒｰｼﾞ'
                    ], '#f43f5e');
                } else {
                    // フーッ!!と息を吹きかけて強制リセット大爆発！
                    const blowProg = (f - 24) / Math.max(1, maxL - 24);
                    // 白いドット風の突風ライン
                    ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.max(0.1, 0.72 - blowProg * 0.65) + ')';
                    for (let s = 0; s < 10; s++) {
                        const sy = 60 + s * 42;
                        ctx.fillRect(0, sy, vw, 14);
                    }
                    drawRpgWindow(ctx, vw * 0.5 - 140, 62, 280, 44, '💨 フーーーッ!! 【リセット爆破】', '#ffffff');
                }

                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const bug = isBugAwakened(fighter);
            const dir = fighter.facing || 1;
            const cs = fighter.customState || (fighter.customState = {});

            if (moveKey === 'heavy') {
                // ▶ まほう：炎・氷・雷の8bit魔法を順番に発射
                const elem = (cs.magicIdx || 0) % 3;
                cs.magicIdx = elem + 1;
                const names = ['🔥 8bitメラ!!', '❄️ 8bitヒャド!!', '⚡ 8bitデイン!!'];
                const cols = ['#f97316', '#38bdf8', '#facc15'];
                battleCtx.spawnCallout(names[elem], fighter.x, fighter.y - 215, cols[elem]);

                battleCtx.spawnProjectile({
                    kind: 'pixelMagic',
                    delayFrames: 6,
                    y: fighter.y - 118,
                    speed: bug ? 16.0 : 13.8,
                    radius: 34,
                    hitHeight: 110,
                    damage: bug ? 122 : 112,
                    hitLevel: 'high',
                    data: { bug, elem }
                });
            } else if (moveKey === 'fwdHeavy') {
                // ▶ にげる（※失敗）：にげられない！パニック高速グリッチ突進
                battleCtx.spawnCallout('💦 にげられない!!', fighter.x, fighter.y - 215, '#fef08a');
                for (let r = 0; r < 3; r++) {
                    battleCtx.spawnEffect({
                        kind: 'runPanicTrail',
                        delayFrames: r * 3,
                        x: fighter.x,
                        y: fighter.y,
                        life: 14,
                        facing: dir,
                        data: { bug }
                    });
                }
            } else if (moveKey === 'lowHeavy') {
                // ▶ どうぐ：地面を滑る8bitドットスライム召喚（下段飛び道具）
                battleCtx.spawnCallout('💧 スライムが あらわれた!', fighter.x, fighter.y - 210, '#38bdf8');
                battleCtx.spawnProjectile({
                    kind: 'dotSlime',
                    delayFrames: 6,
                    y: battleCtx.GROUND_Y,
                    speed: bug ? 12.2 : 10.4,
                    radius: 34,
                    hitHeight: 92,
                    damage: bug ? 118 : 108,
                    hitLevel: 'low',
                    causesKnockdown: true,
                    data: { bug }
                });
            } else if (moveKey === 'special') {
                battleCtx.spawnCallout('👾 ばぐぎり!!', fighter.x, fighter.y - 215, '#4ade80');
            } else if (moveKey === 'super') {
                // ▶ カセットフーフー：画面全体バグ空間で多段ヒット → フーッ!!で強制リセット爆発
                battleCtx.flashScreen('#22d3ee', 8);
                battleCtx.shakeScreen(12, 9);
                battleCtx.spawnCallout('👾 カセットフーフー発動!!', fighter.x, fighter.y - 235, '#f43f5e');

                battleCtx.spawnEffect({
                    kind: 'cassetteFufu',
                    worldSpace: true,
                    x: 0,
                    y: 0,
                    life: 40,
                    facing: dir,
                    data: { bug },
                    onUpdate(fx, ctx2) {
                        const hitFrames = [6, 12, 18, 26];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = (fx.frame === 26);
                            fighter.hasHit = true;
                            ctx2.shakeScreen(isFinal ? 20 : 8, isFinal ? 16 : 8);
                            if (isFinal) {
                                ctx2.flashScreen('#ffffff', 10);
                                ctx2.spawnImpactRing(opponent.x, opponent.y - 95, '#4ade80', '#ffffff', 180, 8, 18);
                            } else {
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, '#22d3ee', 14);
                            }
                            ctx2.resolveHit(opponent, {
                                name: 'カセットフーフー',
                                variant: 'super',
                                baseType: 'super',
                                damage: isFinal ? (bug ? 175 : 155) : (bug ? 62 : 55),
                                hitstun: isFinal ? 42 : 15,
                                pushback: isFinal ? 32 : 5,
                                launchVy: isFinal ? -13.0 : -4.0,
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
        },

        onHit(fighter, opponent, damage, battleCtx) {
            // 攻撃ヒットで経験値（EXP）蓄積 → 試合中レベルアップ演出！
            const cs = fighter.customState || (fighter.customState = { exp: 0, lv: 1 });
            cs.exp = (cs.exp || 0) + Math.max(15, Math.round((damage || 50) * 0.55));
            const curLv = cs.lv || 1;
            let nextLv = curLv;

            if (curLv === 1 && cs.exp >= 95) nextLv = 2;
            else if (curLv === 2 && cs.exp >= 210) nextLv = 3;
            else if (curLv === 3 && cs.exp >= 350) nextLv = 99; // バグ勇者らしく一気にLv.99カンスト！

            if (nextLv > curLv) {
                cs.lv = nextLv;
                battleCtx.heal(fighter, 40);
                battleCtx.flashScreen('#fef08a', 6);
                battleCtx.spawnCallout(
                    nextLv >= 99 ? '👾★ Lv.99 バグカンスト!! (攻撃UP+回復)' : `⭐ Lv.${nextLv} に あがった!! (攻撃UP+回復)`,
                    fighter.x, fighter.y - 235, '#facc15'
                );
                battleCtx.spawnEffect({
                    kind: 'levelUpFx',
                    x: fighter.x,
                    y: fighter.y,
                    life: 36,
                    facing: fighter.facing || 1,
                    data: { lv: nextLv }
                });
            } else if (isBugAwakened(fighter) && (damage || 0) >= 80) {
                // バグ覚醒中の大ヒットはレトロRPG風『9999!?』演出文字を出す
                battleCtx.spawnCallout('9999!? ｶｲｼﾝ!!', opponent ? opponent.x : fighter.x, (opponent ? opponent.y : fighter.y) - 165, '#4ade80');
            }
        },

        onDamaged(fighter, damage, battleCtx) {
            const cs = fighter.customState || (fighter.customState = {});
            // 1ラウンド1回限り：HPが0以下または瀕死12%以下へ落ち込んだ瞬間に『ふっかつのじゅもん』で復活！
            const reviveThreshold = Math.round((fighter.maxHp || 1060) * 0.12);
            if (!cs.reviveUsed && fighter.hp <= reviveThreshold) {
                triggerReviveSpell(fighter, battleCtx.opponent, battleCtx);
                return;
            }

            // 被弾時：8bitカラーブロック粒子が飛び散る
            const back = -(fighter.facing || 1);
            const cols = ['#22d3ee', '#f43f5e', '#facc15'];
            for (let i = 0; i < 6; i++) {
                battleCtx.pushParticle({
                    x: fighter.x,
                    y: fighter.y - 105 - (i % 3) * 20,
                    vx: back * (2.5 + (i % 3) * 1.4),
                    vy: -2.2 - (i % 3) * 1.0,
                    color: cols[i % 3],
                    size: 4.5,
                    life: 16
                });
            }
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { exp: 0, lv: 1 });
            const lv = cs.lv || 1;
            const bug = isBugAwakened(fighter);

            // 練習モードでHPを100%に戻したら、ふっかつのじゅもん使用済みフラグも自動リセットして何度でも試せるように
            if (cs.reviveUsed && fighter.hp >= fighter.maxHp * 0.98 && (fighter.animTime - (cs.reviveTick || 0)) > 20) {
                cs.reviveUsed = false;
            }

            // レベル＆バグ覚醒に応じた攻撃力倍率のリアルタイム同期
            const baseAtk = fighter.baseAtkMult || 1.04;
            const lvBonus = lv >= 99 ? 1.18 : (lv === 3 ? 1.10 : (lv === 2 ? 1.05 : 1.0));
            const bugBonus = bug ? 1.06 : 1.0;
            fighter.atkMult = Number((baseAtk * lvBonus * bugBonus).toFixed(3));

            // HP50%以下での初バグ覚醒演出
            if (cs.wasBugAwakened === undefined) {
                cs.wasBugAwakened = bug;
            } else if (bug && !cs.wasBugAwakened) {
                cs.wasBugAwakened = true;
                battleCtx.flashScreen('#22d3ee', 7);
                battleCtx.shakeScreen(12, 9);
                battleCtx.spawnCallout('👾 カセット接触不良 ― バグ覚醒!!', fighter.x, fighter.y - 225, '#4ade80');
            } else if (!bug && cs.wasBugAwakened) {
                cs.wasBugAwakened = false;
            }
        }
    });
})();