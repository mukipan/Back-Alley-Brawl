'use strict';
/**
 * ============================================================================
 * 【新プレイアブルキャラ作成テンプレート】 js/chars/_template.js
 * ============================================================================
 * 使い方：
 * 1. このファイルを `js/chars/新キャラID.js` にコピーして内容を編集します。
 * 2. `index.html` の `main.js` 直前に `<script src="js/chars/新キャラID.js"></script>` を1行追加します。
 * ※ ローカル直開き（file://）対応のため ES Modules (import / export) は使用禁止です。
 * ※ この `_template.js` 自体は `index.html` から読み込まないでください。
 */

window.BABCharRegistry.register({
    // --- 1. 基本情報 ---
    id: 'template_fighter',           // 一意の英数字ID（既存34キャラと重複不可）
    name: 'テンプレート拳士',          // ゲーム内表示名
    title: '⚡ 蒼き疾風',              // 二つ名（カード上部・技表に表示）
    type: 'striker',                  // 'striker'(近接) | 'weapon'(武器) | 'tricky'(トリッキー) | 'boss'(ボス)
    color: '#38bdf8',                 // メインテーマカラー（HEX）
    subColor: '#fde047',              // サブカラー（エフェクト・発光等）
    unlockedByDefault: true,          // true: 初期解放 / false: 暗号2929等で解放（練習モードは常時使用可）
    summary: '被弾で闘気ゲージが溜まり、強攻撃で蒼炎弾を放つサンプル拳士',

    // --- 2. ステータス ---
    stats: {
        hp: 1080,                     // 標準最大HP（フリー対戦・練習基準）
        atk: 1.05,                    // 攻撃力倍率（1.0 = 標準）
        speed: 6.6,                   // 地上移動速度（6.4 = 標準）
        mtr: 1.05,                    // 超必殺ゲージ増加倍率
        jumpVy: -17.2                 // ジャンプ初速（マイナスで上方向）
    },

    // --- 3. 技・コンボ定義（技表＆練習モードのチェックリストへ自動反映） ---
    // startup:発生F / active:持続F / recovery:硬直F / range:横リーチpx / hitY:縦判定px
    // attr: 'high'(上段) | 'mid'(中段) | 'low'(下段) | 'break'(崩し) | 'super'(超必殺)
    moves: {
        light: {
            name: '蒼閃ジャブ',
            cmd: '弱',
            attr: 'high',
            damage: 54,
            range: 165,
            startup: 4, active: 6, recovery: 6,
            lungeSpeed: 5.6, hitstun: 16, pushback: 9
        },
        heavy: {
            name: '蒼炎ナックル弾',
            cmd: '強',
            attr: 'high',
            damage: 115,
            range: 220,
            startup: 7, active: 8, recovery: 10,
            lungeSpeed: 2.0, hitstun: 22, pushback: 16,
            suppressMeleeHit: true    // true にすると本体打撃を消し onAttack の飛び道具のみ判定
        },
        lowHeavy: {
            name: '疾風ローキック刈り',
            cmd: '↓＋強',
            attr: 'low',
            damage: 104,
            range: 195,
            startup: 8, active: 7, recovery: 18,
            knockdown: true
        },
        fwdHeavy: {
            name: '踏み込み蒼龍肘',
            cmd: '→＋強',
            attr: 'mid',
            damage: 124,
            range: 225,
            startup: 9, active: 8, recovery: 14,
            lungeSpeed: 12.0, knockdown: false
        },
        special: {
            name: '蒼雷ガードクラッシュ',
            cmd: '崩しボタン',
            attr: 'break',
            damage: 142,
            range: 240,
            startup: 11, active: 11, recovery: 12,
            lungeSpeed: 7.5, knockdown: true
        },
        super: {
            name: '奥義・蒼天流星乱舞',
            cmd: '超必殺ボタン（ゲージMAX）',
            attr: 'super',
            damage: 310,
            range: 280,
            startup: 5, active: 25, recovery: 12,
            lungeSpeed: 9.8, knockdown: true
        }
    },

    // --- 4. 2D描画フック（すべて任意実装：省略時は安全な標準ファイター描画にフォールバック） ---

    /**
     * 顔・表情の単一描画（本体頭部・HPバー横ポートレート・タイトル表示・超必殺カットイン共通）
     * ※ 二重描画禁止：目・鼻・口はこの関数内で1回だけ描画してください。
     * ※ 座標基準：顎下（首付け根）が (0, 0)、顔中心が (headX=0, headY=-26)、+X が前向きです。
     */
    drawFace(ctx, headInfo, faceState, fighter) {
        const { headX, headY, headRx, headRy } = headInfo;
        const isHurt = (faceState === 'hit' || faceState === 'heavyHit' || faceState === 'down' || faceState === 'ko');
        const auraLv = (fighter && fighter.customState && fighter.customState.rageLv) || 0;

        // 首・輪郭
        ctx.fillStyle = '#d9a47e';
        ctx.fillRect(headX - 7, headY + headRy - 3, 14, 15);
        ctx.fillStyle = '#f3c6a5';
        ctx.strokeStyle = '#5c3420';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(headX + 1, headY, headRx, headRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // ハチマキ＆黒髪
        ctx.fillStyle = auraLv >= 2 ? '#f43f5e' : '#38bdf8';
        ctx.fillRect(headX - headRx, headY - 15, headRx * 2, 6);
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(headX, headY - 12, headRx, Math.PI, Math.PI * 2);
        ctx.fill();

        // 目（+X が前向き）
        const eyeY = headY - 2;
        [-5, 7].forEach(ox => {
            if (isHurt) {
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(headX + ox - 3, eyeY - 1);
                ctx.lineTo(headX + ox + 3, eyeY + 1);
                ctx.stroke();
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(headX + ox, eyeY, 3.5, 2.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = auraLv >= 2 ? '#f43f5e' : '#0284c7';
                ctx.beginPath();
                ctx.arc(headX + ox + 0.6, eyeY, 1.6, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // 口
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(headX - 2, headY + 11);
        ctx.lineTo(headX + 6, headY + (faceState === 'attack' ? 13 : 10.5));
        ctx.stroke();
    },

    /**
     * 体・衣装・小物の描画（足裏接地 y = 0、上方向がマイナス、+X が前向き。自前の左右反転は不要）
     * ※ `state.drawFace(ctx, { x, y, scale })` を呼ぶと指定位置に顔が1回だけ描画されます（省略時も自動接続）。
     */
    drawBody(ctx, fighter, state) {
        const H = window.BABCharRegistry.helpers;
        const t = state.animTime;
        const hipY = state.pose === 'crouch' ? -64 : -90 + Math.sin(t * 0.1) * 1.5;
        const swing = state.pose === 'walk' ? Math.sin(t * 0.28) * 20 : 0;
        const punch = state.pose === 'attack' ? 46 : 0;

        if (state.pose === 'ko') {
            ctx.translate(0, -18);
            ctx.rotate(-Math.PI / 2);
            ctx.translate(0, 88);
        }

        // 脚（y = 0 が地面）
        H.drawRoundedLimb(ctx, -8, hipY, -16 + swing, -6, 12, 9, '#0f172a', '#020617');
        H.drawRoundedLimb(ctx,  8, hipY,  18 - swing, -6, 12, 9, '#1e293b', '#020617');

        // 道着胴体
        ctx.fillStyle = H.cGrad(ctx, 'tpl_jkt', 'linear', [-20, hipY - 64, 20, hipY], [
            [0, '#0284c7'], [1, '#1e3a8a']
        ]);
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-19, hipY - 64, 38, 62, 6);
        ctx.fill();
        ctx.stroke();

        // 顔接続（単一描画ガード付き）
        state.drawFace(ctx, { x: 2, y: hipY - 68, scale: 0.98 });

        // 前腕
        H.drawRoundedLimb(ctx, 12, hipY - 54, 28 + punch, hipY - 46, 10, 8, '#f3c6a5', '#5c3420');
    },

    /**
     * 固有飛び道具・召喚・エフェクト描画（原点 (0,0) が effect.x / effect.y、+X が進行方向）
     */
    drawEffect(ctx, effect, fighter) {
        if (effect.kind === 'blueOrb') {
            ctx.fillStyle = '#38bdf8';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    },

    // --- 5. バトルロジックフック（すべて任意実装） ---
    onAttack(fighter, opponent, moveKey, battleCtx) {
        if (moveKey === 'heavy') {
            battleCtx.spawnProjectile({
                kind: 'blueOrb',
                delayFrames: 6,
                y: fighter.y - 125,
                speed: 12.5,
                radius: 34,
                damage: 115,
                hitLevel: 'high'
            });
        }
    },

    onHit(fighter, opponent, damage, battleCtx) {
        fighter.customState.hitCount = (fighter.customState.hitCount || 0) + 1;
    },

    onDamaged(fighter, damage, battleCtx) {
        const lostRatio = 1 - (fighter.hp / Math.max(1, fighter.maxHp));
        fighter.customState.rageLv = lostRatio >= 0.6 ? 2 : (lostRatio >= 0.3 ? 1 : 0);
    },

    onUpdate(fighter, dt, battleCtx) {
        if ((fighter.customState.rageLv || 0) >= 2 && fighter.animTime % 30 === 0) {
            battleCtx.pushParticle({
                x: fighter.x, y: fighter.y - 90, vx: 0, vy: -2.2,
                color: '#38bdf8', size: 4, life: 16
            });
        }
    }
});
