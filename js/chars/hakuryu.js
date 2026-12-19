'use strict';
/**
 * シナリオモード第6弾（最終章）『路地裏の伝説 ― 龍と始まりの番長 ―』最終ボス＆クリア報酬キャラ：
 * 始まりの路地裏伝説・白龍（ハクリュウ）(hakuryu)
 * - 解放条件：シナリオモード第6弾『路地裏の伝説 ― 龍と始まりの番長 ―』全8話クリアでプレイアブル解放！
 * - 見た目：龍のデニム・黒龍の黒ロングコートと対をなす、純白の長ラン（特攻服）を羽織り、
 *   背と裏地に白銀の昇り龍刺繍、銀髪のオールバック、白バンテージを巻いた拳のみを武器に戦う
 *   “始まりの路地裏伝説”たる究極の素手ストリートファイター！
 * - 固有スキル①『白銀の見切り・連環（Silver Foresight Chain）』＆『白龍の不屈アーマー』：
 *   ジャストガード成功時またはカウンターヒット成立時、白銀の残像分身が瞬時に飛び出して自動追撃（銀閃掌底）！
 *   さらにクールダウン付き軽打撃アーマー（80ダメ未満・非ダウン耐性）も所持！
 * - 固有スキル②『真・白龍覇王覚醒（HP45%以下ピンチ覚醒）』：
 *   純白の長ランが覇気で大きく翻り、全身に白銀×蒼の昇り龍オーラと龍魂が具現化！
 *   攻撃力+18%・移動速度+18%・ゲージ自動回復に加え、強『白銀真空波』が2連射へ強化！
 * - 必殺技群（武器も魔力も使わず、純粋な拳と覇気のみ！）：
 *   ・弱／連携：白銀ワンツー掌底 ➔ 旋風ソバット・白銀連脚 ➔ 覇王・白龍昇拳
 *   ・強：白銀真空波・龍牙掌（拳圧のみで放つ超高速白銀衝撃波！覚醒時は2連真空波！）
 *   ・→＋強：白龍・瞬歩剛拳（白銀の残像を残して踏み込む極速中段ストレート！）
 *   ・↓＋強：路地裏流・白銀足払い連環（高速下段スライディング＆白銀地走り衝撃波！）
 *   ・崩：初代極意・白龍崩拳（ガードを真っ向から粉砕する白銀覇気の一閃！）
 *   ・超必殺：路地裏極意『白龍天翔乱舞』（白銀閃光＆ネオン残像の純粋百烈拳 ➔ 巨大な白銀の昇り龍を纏った渾身の白龍アッパー！）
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

    const hakuryuAudio = {
        // 鋭く澄んだ白銀の拳圧・ソニックブーム音
        playSilverStrike(heavy) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o1 = ac.createOscillator();
            const o2 = ac.createOscillator();
            const g = ac.createGain();
            o1.type = 'triangle';
            o2.type = 'sine';
            o1.frequency.setValueAtTime(heavy ? 360 : 520, now);
            o1.frequency.exponentialRampToValueAtTime(heavy ? 64 : 110, now + (heavy ? 0.24 : 0.12));
            o2.frequency.setValueAtTime(heavy ? 1240 : 1680, now);
            o2.frequency.exponentialRampToValueAtTime(280, now + (heavy ? 0.18 : 0.09));
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.15, now + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.13));
            o1.connect(g); o2.connect(g); g.connect(ac.destination);
            o1.start(now); o2.start(now);
            o1.stop(now + 0.28); o2.stop(now + 0.28);
        },
        // 白銀の見切り・連環（残像閃光チャイム）
        playForesightFlash() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [1318.5, 1760, 2637].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx === 0 ? 'triangle' : 'sine';
                const t0 = now + idx * 0.025;
                o.frequency.setValueAtTime(f, t0);
                o.frequency.exponentialRampToValueAtTime(f * 1.18, t0 + 0.18);
                g.gain.setValueAtTime(0.14, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
                o.connect(g); g.connect(ac.destination);
                o.start(t0); o.stop(t0 + 0.24);
            });
        },
        // 白龍の昇天咆哮（荘厳な龍鳴＋澄んだ鐘響）
        playWhiteDragonRoar() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [110, 220, 440, 880].forEach((f, idx) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = idx < 2 ? 'sawtooth' : 'sine';
                o.frequency.setValueAtTime(f * 0.9, now);
                o.frequency.exponentialRampToValueAtTime(f * 1.65, now + 0.24);
                o.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.68);
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(idx === 0 ? 0.22 : 0.10, now + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.76);
            });
        }
    };

    if (typeof window !== 'undefined') window.hakuryuAudio = hakuryuAudio;

    function isHakuryuAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.hakuryuAwakened);
    }

    // ------------------------------------------------------------------------
    // 固有スキル①『白銀の見切り・連環』：JGまたはCOUNTER時に白銀残像が自動追撃！
    // （js/combat.js の JUST GUARD / COUNTER HIT から呼び出される）
    // ------------------------------------------------------------------------
    function triggerHakuryuSilverFollowup(hakuryu, target, mode) {
        if (!hakuryu || hakuryu.id !== 'hakuryu' || hakuryu.hp <= 0) return false;
        if (!target || target.hp <= 0 || target.state === 'ko' || target === hakuryu) return false;
        const cs = hakuryu.customState || (hakuryu.customState = {});
        if ((cs.silverFollowCd || 0) > 0) return false;
        if (Math.abs(target.x - hakuryu.x) > 360) return false;

        cs.silverFollowCd = 75; // 1.25秒クールダウンで連発しすぎ防止
        hakuryuAudio.playForesightFlash();

        const awak = isHakuryuAwakened(hakuryu);
        const dmg = mode === 'just_guard' ? (awak ? 82 : 68) : (awak ? 58 : 46);
        const dir = target.x >= hakuryu.x ? 1 : -1;

        if (typeof spawnCallout === 'function') {
            spawnCallout(
                mode === 'just_guard' ? '🐉⚡ 白銀の見切り・連環追撃!!' : '🐉✨ 白銀残像・連環追撃!!',
                hakuryu.x, hakuryu.y - 215, '#e0f2fe'
            );
        }

        // 視覚エフェクト（白銀の残像が相手へ踏み込み掌底を叩き込む！）
        if (typeof customEffects !== 'undefined' && Array.isArray(customEffects)) {
            customEffects.push({
                ownerId: 'hakuryu',
                kind: 'silverAfterimageStrike',
                x: target.x - dir * 48,
                y: target.y,
                facing: dir,
                frame: 0,
                life: 20,
                maxLife: 20,
                worldSpace: true,
                data: { targetX: target.x, targetY: target.y - 95, awak }
            });
        }

        // 追撃ダメージ適用（ガード不可の純粋見切り追撃・HP1未満には倒し切り可）
        if (target.id !== 'matron' || mode === 'just_guard') {
            const actualDmg = Math.max(1, Math.round(dmg * (hakuryu.atkMult || 1) * 0.72));
            target.hp = Math.max(0, target.hp - actualDmg);
            hakuryu.meter = Math.min(100, (hakuryu.meter || 0) + 10);
            if (typeof spawnHitSparks === 'function') spawnHitSparks(target.x, target.y - 95, '#e0f2fe', 20);
            if (typeof spawnImpactRing === 'function') spawnImpactRing(target.x, target.y - 95, '#ffffff', '#38bdf8', 135, 6, 15);
            if (target.hp <= 0 && target.state !== 'ko') {
                target.state = 'ko';
                target.isDown = true;
                target.vx = dir * 12;
                target.vy = -10;
            }
        }
        return true;
    }

    if (typeof window !== 'undefined') window.triggerHakuryuSilverFollowup = triggerHakuryuSilverFollowup;

    // ------------------------------------------------------------------------
    // 白銀の昇り龍オーラ・龍頭描画ヘルパー（覚醒背後＆超必殺で使用！）
    // ------------------------------------------------------------------------
    function drawWhiteDragonSpirit(ctx, x, y, scale, t, alpha) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        ctx.globalAlpha = alpha !== undefined ? alpha : 0.85;

        // うねる白銀×蒼の龍胴体（S字昇龍ライン）
        const bodyG = ctx.createLinearGradient(0, 75, 0, -105);
        bodyG.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
        bodyG.addColorStop(0.45, 'rgba(224, 242, 254, 0.72)');
        bodyG.addColorStop(1, '#ffffff');
        ctx.strokeStyle = bodyG;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const wob = Math.sin((t || 0) * 0.14) * 14;
        ctx.moveTo(-26, 70);
        ctx.bezierCurveTo(54 + wob, 32, -62 - wob, -18, 18 + wob * 0.5, -82);
        ctx.stroke();

        // 龍の背びれ閃光
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-22, 62);
        ctx.bezierCurveTo(46 + wob, 28, -54 - wob, -20, 14 + wob * 0.5, -80);
        ctx.stroke();

        // 白銀龍の頭部（角・髭・蒼く燃える龍眼）
        const hx = 18 + wob * 0.5, hy = -88;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-18, 6);
        ctx.lineTo(-10, -14);
        ctx.lineTo(18, -10);
        ctx.lineTo(28, 0);
        ctx.lineTo(16, 10);
        ctx.lineTo(-8, 12);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 龍角
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-8, -12); ctx.lineTo(-22, -30);
        ctx.moveTo(-2, -13); ctx.lineTo(-10, -34);
        ctx.stroke();

        // 蒼く燃える龍眼＆たなびく龍髭
        ctx.fillStyle = '#0284c7';
        ctx.beginPath(); ctx.arc(6, -3, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(7, -3.5, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(22, 2); ctx.quadraticCurveTo(38, -8 + wob * 0.4, 48, 6);
        ctx.moveTo(20, 6); ctx.quadraticCurveTo(34, 16 - wob * 0.4, 44, 22);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
    }

    // 頭部：後ろ結びの銀白長髪＋丸サングラス越しに薄っすら光る青い瞳＋堂々たる白い長髭！
    function drawHakuryuHead(ctx, hx, hy, fs, awak, t, isPortrait) {
        const isAtk = (fs === 'attack' || fs === 'special' || fs === 'win');
        const isHit = (fs === 'hit' || fs === 'heavyHit' || fs === 'ko');
        const wind = Math.sin((t || 0) * 0.14) * (awak ? 6.5 : 3.2);
        const eyePulse = 0.5 + 0.5 * Math.sin((t || 0) * 0.16);

        ctx.save();
        ctx.translate(hx, hy);

        // ポートレート用の重厚な白銀×蒼の覇気オーラ背景
        if (isPortrait) {
            const bg = ctx.createRadialGradient(0, -1, 4, 0, -1, 31);
            bg.addColorStop(0, awak ? 'rgba(224, 242, 254, 0.88)' : 'rgba(56, 189, 248, 0.42)');
            bg.addColorStop(0.62, 'rgba(15, 23, 42, 0.78)');
            bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.arc(0, -1, 31, 0, Math.PI * 2); ctx.fill();
        }

        // ① 後ろでくくった銀白の長髪ポニーテール（後ろへ力強くたなびく！）
        ctx.save();
        // 結び目（濃い藍＋金の組み紐）
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = awak ? '#7dd3fc' : '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-16.5, -5.5, 4.2, 5.2, -0.35, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // 後ろへ流れるポニーテールの房（メイン＋細毛束）
        const tailLen = isPortrait ? 18 : 34;
        const tailG = ctx.createLinearGradient(-17, -10, -18 - tailLen, 16);
        tailG.addColorStop(0, '#ffffff');
        tailG.addColorStop(0.55, '#e2e8f0');
        tailG.addColorStop(1, '#94a3b8');
        ctx.fillStyle = tailG;
        ctx.strokeStyle = awak ? '#38bdf8' : '#334155';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-17, -9);
        ctx.quadraticCurveTo(-28 - tailLen * 0.45, -14 + wind * 0.5, -20 - tailLen, 6 + wind);
        ctx.quadraticCurveTo(-24 - tailLen * 0.55, 16 + wind * 0.8, -15 - tailLen * 0.65, 20 + wind * 0.6);
        ctx.quadraticCurveTo(-22, 10 + wind * 0.3, -16, -2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // ポニーテール内の髪の流れ筋
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-18, -5);
        ctx.quadraticCurveTo(-26 - tailLen * 0.35, -3 + wind * 0.4, -20 - tailLen * 0.8, 10 + wind * 0.85);
        ctx.stroke();

        // 結び紐の垂れ飾り（藍×金）
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-17, -2);
        ctx.quadraticCurveTo(-24, 6 + wind * 0.4, -27, 13 + wind * 0.6);
        ctx.stroke();
        ctx.restore();

        // ② 太く逞しい首筋（歴戦の武道家感！）
        if (!isPortrait) {
            ctx.fillStyle = '#c58b60';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.4;
            ctx.fillRect(-9.5, 10, 19, 14);
            ctx.strokeRect(-9.5, 10, 19, 14);
        }

        // ③ 精悍でゴツい輪郭（日焼けした歴戦の肌＆彫りの深い頬骨）
        const skinG = ctx.createRadialGradient(2, -4, 3, 0, 0, 23);
        skinG.addColorStop(0, '#eac09b');
        skinG.addColorStop(0.62, '#cc9267');
        skinG.addColorStop(1, '#8c5633');
        ctx.fillStyle = skinG;
        ctx.strokeStyle = '#3b1c0a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-15.5, -13.5);
        ctx.lineTo(15.5, -13.5);
        ctx.lineTo(16.8, 3.5);
        ctx.lineTo(11.5, 14.5);
        ctx.lineTo(-9.5, 14.5);
        ctx.lineTo(-16.0, 4.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 彫りの深い頬の影＆歴戦の傷跡
        ctx.strokeStyle = 'rgba(92, 42, 18, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-11, 2.5); ctx.lineTo(-8, 7.5);
        ctx.moveTo(11, 2.5);  ctx.lineTo(9.5, 6.5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(153, 27, 27, 0.65)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-11.5, -9.5); ctx.lineTo(-6.5, -1.5);
        ctx.stroke();

        // ④ 後ろへピシッと撫でつけたくくり銀白髪（頭頂〜こめかみ）
        const hairG = ctx.createLinearGradient(-18, -22, 16, -6);
        hairG.addColorStop(0, '#ffffff');
        hairG.addColorStop(0.55, '#e2e8f0');
        hairG.addColorStop(1, '#94a3b8');
        ctx.fillStyle = hairG;
        ctx.strokeStyle = awak ? '#38bdf8' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-16.5, -2);
        ctx.quadraticCurveTo(-20.5, -16, -9, -20.5);
        ctx.quadraticCurveTo(4, -23.5, 14.5, -16.5);
        ctx.quadraticCurveTo(18.5, -12, 16.5, -4);
        // 額の鋭い生え際ライン
        ctx.lineTo(12.5, -10.5);
        ctx.lineTo(3, -12.5);
        ctx.lineTo(-9.5, -10.5);
        ctx.lineTo(-13.5, -2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 後ろへ引っ張られた毛流れ線＋こめかみのワイルドな白髪後れ毛
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.65)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(10, -14.5); ctx.quadraticCurveTo(-2, -18, -16, -8);
        ctx.moveTo(6, -17);    ctx.quadraticCurveTo(-5, -19.5, -16.5, -11);
        ctx.stroke();
        // こめかみの白いもみあげ
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-15.5, -3); ctx.lineTo(-11.5, -3); ctx.lineTo(-12.5, 6); ctx.lineTo(-16, 5);
        ctx.closePath(); ctx.fill();

        // ⑤ 太く厳しい純白の眉（サングラスの上から鋭く睨みつける！）
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.0;
        // 左眉
        ctx.beginPath();
        ctx.moveTo(-12.5, -9.8); ctx.lineTo(-1.2, -6.5); ctx.lineTo(-2.2, -4.0); ctx.lineTo(-13.0, -6.8);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 右眉
        ctx.beginPath();
        ctx.moveTo(13.8, -9.8); ctx.lineTo(2.4, -6.5); ctx.lineTo(3.4, -4.0); ctx.lineTo(14.2, -6.8);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // ⑥ 鼻筋
        ctx.strokeStyle = '#6c3a1a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(1.8, -1.5); ctx.lineTo(3.2, 4.2); ctx.lineTo(0.8, 4.8);
        ctx.stroke();

        // ⑦ 丸いサングラス ＆ サングラス越しに薄っすら光る青い瞳!!
        const lx = -5.6, rx = 7.4, ey = -1.8, lr = 5.4;
        // テンプル（つる）＆中央ブリッジ（渋いアンティークゴールド／銀フレーム）
        const rimCol = awak ? '#bae6fd' : '#e2e8f0';
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-15.5, ey - 0.5); ctx.lineTo(lx - lr, ey);
        ctx.moveTo(lx + lr, ey - 0.4); ctx.quadraticCurveTo(1.0, ey - 2.6, rx - lr, ey - 0.4);
        ctx.moveTo(rx + lr, ey); ctx.lineTo(16.0, ey - 0.5);
        ctx.stroke();

        [lx, rx].forEach(ex => {
            ctx.save();
            // 漆黒〜濃紺の丸スモークレンズ
            const lensG = ctx.createRadialGradient(ex - 1.2, ey - 1.5, 0.8, ex, ey, lr);
            lensG.addColorStop(0, '#1e293b');
            lensG.addColorStop(0.55, '#090d18');
            lensG.addColorStop(1, '#020617');
            ctx.fillStyle = lensG;
            ctx.beginPath();
            ctx.arc(ex, ey, lr, 0, Math.PI * 2);
            ctx.fill();

            // レンズ内にクリップして「サングラス越しに薄っすら光る青い瞳」を描画！
            ctx.clip();
            if (!isHit) {
                const glowAlpha = awak ? (0.72 + eyePulse * 0.22) : (isAtk ? 0.65 : (0.38 + eyePulse * 0.14));
                const coreAlpha = awak ? 0.95 : (isAtk ? 0.85 : 0.62);
                const px = ex + 0.8;
                // 滲む青い光彩ハロー
                const eyeG = ctx.createRadialGradient(px, ey, 0.4, px, ey, awak ? 4.8 : 3.9);
                eyeG.addColorStop(0, `rgba(224, 242, 254, ${coreAlpha.toFixed(2)})`);
                eyeG.addColorStop(0.42, `rgba(56, 189, 248, ${glowAlpha.toFixed(2)})`);
                eyeG.addColorStop(1, 'rgba(2, 132, 199, 0)');
                ctx.fillStyle = eyeG;
                ctx.beginPath();
                ctx.arc(px, ey, awak ? 4.8 : 3.9, 0, Math.PI * 2);
                ctx.fill();
                // 鋭く薄っすら光る蒼い瞳の芯
                ctx.fillStyle = `rgba(186, 230, 253, ${(coreAlpha * 0.92).toFixed(2)})`;
                ctx.beginPath();
                ctx.ellipse(px, ey, awak ? 2.1 : 1.6, awak ? 1.5 : 1.2, 0, 0, Math.PI * 2);
                ctx.fill();
                // 覚醒／攻撃時はサングラス越しの鋭い青光線キラリ
                if (awak || isAtk) {
                    ctx.strokeStyle = `rgba(125, 211, 252, ${(glowAlpha * 0.85).toFixed(2)})`;
                    ctx.lineWidth = 1.0;
                    ctx.beginPath();
                    ctx.moveTo(px - 4.2, ey); ctx.lineTo(px + 4.2, ey);
                    ctx.stroke();
                }
            } else {
                // 被弾時はレンズに小さなヒビ閃光
                ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(ex - 2.5, ey - 2); ctx.lineTo(ex + 2.5, ey + 2.5);
                ctx.stroke();
            }

            // レンズ表面の斜めガラス反射ハイライト（サングラスらしさ強調！）
            ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
            ctx.beginPath();
            ctx.moveTo(ex - 4.5, ey - 2.0);
            ctx.lineTo(ex - 0.8, ey - 5.2);
            ctx.lineTo(ex + 1.6, ey - 4.6);
            ctx.lineTo(ex - 3.2, ey + 0.6);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            // 丸サングラスの金属リム枠
            ctx.strokeStyle = awak ? '#7dd3fc' : '#cbd5e1';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(ex, ey, lr, 0, Math.PI * 2);
            ctx.stroke();
        });

        // ⑧ 堂々たる純白の長髭（立派な口髭＋胸元まで流れ落ちる白い長髭!!）
        const beardLen = isPortrait ? 20 : 46;
        const bSway = isPortrait ? 0 : wind * 0.85;
        const beardG = ctx.createLinearGradient(0, 5, bSway, 12 + beardLen);
        beardG.addColorStop(0, '#ffffff');
        beardG.addColorStop(0.55, '#f1f5f9');
        beardG.addColorStop(1, '#cbd5e1');

        // 顎〜胸へ豪快に流れる長い白髭（メイン本体）
        ctx.fillStyle = beardG;
        ctx.strokeStyle = awak ? '#38bdf8' : '#475569';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(-14.5, 4.5);
        ctx.quadraticCurveTo(-15.5, 16, -9.5 + bSway * 0.45, 14 + beardLen * 0.62);
        ctx.quadraticCurveTo(-3.5 + bSway * 0.8, 13 + beardLen * 0.92, 1.5 + bSway, 14 + beardLen);
        ctx.quadraticCurveTo(7.5 + bSway * 0.75, 13 + beardLen * 0.88, 12.0 + bSway * 0.4, 13 + beardLen * 0.56);
        ctx.quadraticCurveTo(16.5, 14, 15.2, 4.0);
        ctx.lineTo(10.5, 8.5);
        ctx.lineTo(-9.5, 8.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 長髭の立体毛束ライン（武道家大宗師の貫禄！）
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.50)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-7, 12); ctx.quadraticCurveTo(-6 + bSway * 0.4, 12 + beardLen * 0.5, -2.5 + bSway * 0.85, 12 + beardLen * 0.85);
        ctx.moveTo(1.5, 12); ctx.quadraticCurveTo(2 + bSway * 0.5, 12 + beardLen * 0.55, 1.5 + bSway * 0.95, 12 + beardLen * 0.94);
        ctx.moveTo(8.5, 12); ctx.quadraticCurveTo(8 + bSway * 0.4, 12 + beardLen * 0.45, 5.5 + bSway * 0.75, 12 + beardLen * 0.78);
        ctx.stroke();

        // 渋い口髭（左右へ力強く広がる白髭）＆その下の不敵な口元
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(1.0, 5.5);
        ctx.quadraticCurveTo(-6.5, 4.2, -14.8, 9.8);
        ctx.quadraticCurveTo(-8.5, 12.2, -2.5, 9.6);
        ctx.lineTo(1.2, 8.6);
        ctx.lineTo(5.0, 9.6);
        ctx.quadraticCurveTo(11.0, 12.2, 16.0, 9.5);
        ctx.quadraticCurveTo(8.5, 4.2, 1.0, 5.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 口元（攻撃・覚醒時は気迫の食いしばり／通常時は不敵な一文字）
        if (isAtk || awak) {
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath(); ctx.roundRect(-3.8, 9.2, 9.6, 3.8, 1.5); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-3.0, 9.6, 8.0, 1.5);
        } else {
            ctx.strokeStyle = '#3b1c0a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-3.2, 10.6); ctx.lineTo(5.0, 10.4);
            ctx.stroke();
        }

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'hakuryu',
        name: '白龍',
        title: '🐉 始まりの路地裏伝説',
        type: 'boss',
        rawTypeLabel: '始まりの番長・白銀見切り連環＆昇龍拳',
        color: '#e2e8f0',
        subColor: '#38bdf8',
        cardColorClass: 'text-sky-200',
        unlockedByDefault: false,
        unlockTag: '📜最終章報酬',
        unlockHint: '📜シナリオモード最終章『路地裏の伝説 ― 龍と始まりの番長 ―』全8話クリアで解放',
        rumorHint: '路地裏の伝説最終章（龍・零式ムサシ・ヘルシュレッド・黒龍集結で解禁）の最後に待つ、黒龍のさらに先代――『始まりの男・白龍』。撃破でプレイアブル解放されるらしい…',
        desc: '白髭＆丸サングラス・白銀見切り自動追撃・純白長ラン・真白龍覇王覚醒',
        summary: 'シナリオ最終章『路地裏の伝説』ラスボス！後ろ結びの銀白髪・白い長髭・丸サングラス越しに蒼い瞳が光る始まりの伝説！ジャストガード／カウンター成功時に白銀の残像が自動追撃し、HP45%以下で『真・白龍覇王覚醒』！',

        headRx: 17,
        headRy: 20,
        portraitScale: 0.74,
        portraitOffsetX: 3,
        autoAttachFace: false,

        stats: {
            hp: 1580,
            atk: 1.28,
            speed: 6.4,
            cpuSpeed: 6.0,
            mtr: 1.26,
            jumpVy: -17.2,
            hpStep: 95,
            atkStep: 10,
            mtrStep: 11
        },

        moves: {
            light: {
                name: '白銀ワンツー掌底',
                cmd: '弱（極速の白バンテージ連撃!）',
                attr: 'high',
                damage: 62,
                range: 192,
                startup: 4, active: 6, recovery: 5,
                lungeSpeed: 3.8, hitstun: 18, pushback: 10
            },
            light2: {
                name: '旋風ソバット・白銀連脚',
                attr: 'mid',
                damage: 72,
                range: 212,
                startup: 4, active: 7, recovery: 6
            },
            light3: {
                name: '覇王・白龍昇拳',
                attr: 'mid',
                damage: 112,
                range: 236,
                startup: 5, active: 8, recovery: 9,
                knockdown: true
            },
            comboHeavy: {
                name: '双龍連破・白銀鉄山靠',
                attr: 'mid',
                damage: 152,
                range: 248,
                startup: 6, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: '白銀真空波・龍牙掌',
                cmd: '強（拳圧の高速真空波! 覚醒時2連射）',
                attr: 'high',
                damage: 138,
                range: 340,
                startup: 7, active: 10, recovery: 12,
                lungeSpeed: 0, hitstun: 24, pushback: 18,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '白龍・瞬歩剛拳',
                cmd: '→＋強（銀残像の極速中段ストレート!）',
                attr: 'mid',
                damage: 156,
                range: 274,
                startup: 8, active: 10, recovery: 12,
                lungeSpeed: 17.5, hitstun: 26, pushback: 24,
                knockdown: true
            },
            lowHeavy: {
                name: '路地裏流・白銀足払い連環',
                cmd: '↓＋強（高速スライディング＆白銀地走り波!）',
                attr: 'low',
                damage: 126,
                range: 264,
                startup: 8, active: 10, recovery: 12,
                lungeSpeed: 13.8, hitstun: 25, pushback: 14,
                knockdown: true
            },
            special: {
                name: '初代極意・白龍崩拳',
                cmd: '崩しボタン（白銀覇気でガードを完全粉砕!）',
                attr: 'break',
                damage: 176,
                range: 276,
                startup: 10, active: 11, recovery: 13,
                lungeSpeed: 6.2, hitstun: 30, pushback: 28,
                isGuardBreak: true,
                knockdown: true
            },
            super: {
                name: '路地裏極意『白龍天翔乱舞』',
                cmd: '超必殺（白銀百烈拳 ➔ 渾身の白龍昇天アッパー!!）',
                attr: 'super',
                damage: 400,
                range: 520,
                startup: 7, active: 32, recovery: 17,
                lungeSpeed: 0, hitstun: 48, pushback: 40,
                isSuper: true,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        createCustomState() {
            return {
                hakuryuAwakened: false,
                hakuryuArmorCd: 0,
                silverFollowCd: 0
            };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const awak = isHakuryuAwakened(fighter);
            const t = (headInfo.animTime !== undefined) ? headInfo.animTime : ((fighter && fighter.animTime) || 0);
            drawHakuryuHead(ctx, hx, hy, faceState || 'normal', awak, t, !!headInfo.isPortrait);
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const atkType = (fighter && fighter.attackType) || '';
            const atkVar = (fighter && fighter.attackVariant) || '';
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isHakuryuAwakened(fighter);

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -18);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 92);
            }

            // 始まりの伝説にふさわしい堂々たる大柄・重厚な武道家体格！
            ctx.scale(1.06, 1.06);

            const breath = pose === 'ko' ? 0 : Math.sin(t * 0.10) * 2.2;
            let hipX = 0;
            let hipY = pose === 'crouch' ? -68 : (-98 + breath * 0.5);
            let torsoLean = pose === 'walk' ? 0.11 : (pose === 'attack' ? 0.22 : 0.05);

            const walkSw = pose === 'walk' ? Math.sin(t * 0.28) * 21 : 0;
            let lFootX = -25 + walkSw, lFootY = -2;
            let rFootX = 27 - walkSw,  rFootY = -2;
            if (pose === 'jump') { lFootX = -18; lFootY = -14; rFootX = 22; rFootY = -6; }

            // 貫禄の武道家構え（前手は鋭い掌底構え・後ろ拳は腰胸元に引き絞る！）
            let lHandX = -12, lHandY = hipY - 36 + breath;
            let rHandX = 38,  rHandY = hipY - 50 - breath;

            if (pose === 'guard') {
                lHandX = 16; lHandY = hipY - 52;
                rHandX = 30; rHandY = hipY - 58;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.35;
                if (atkVar === 'light3' || atkType === 'super') {
                    // 覇王・白龍昇拳アッパー！
                    rHandX = 32 + ext * 22;
                    rHandY = hipY - 62 - ext * 62;
                    lHandX = -22; lHandY = hipY - 28;
                } else if (atkVar === 'lowHeavy') {
                    rFootX = 42 + ext * 46; rFootY = -6;
                    rHandX = -20; rHandY = hipY - 14;
                } else {
                    rHandX = 34 + ext * 66;
                    rHandY = hipY - 48;
                    lHandX = -20 + ext * 14;
                    lHandY = hipY - 38;
                }
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 62, shY = hipY - cosT * 62;

            // ① 威圧感あふれる白銀×蒼の龍気オーラ＆足元の覇気霧（覚醒時は巨大な白銀昇龍が具現化！）
            if (pose !== 'ko') {
                const auraR = awak ? 116 : 78;
                const ag = ctx.createRadialGradient(0, hipY - 34, 10, 0, hipY - 34, auraR);
                ag.addColorStop(0, awak ? 'rgba(224, 242, 254, 0.58)' : 'rgba(186, 230, 253, 0.24)');
                ag.addColorStop(0.55, awak ? 'rgba(56, 189, 248, 0.30)' : 'rgba(14, 116, 144, 0.12)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.ellipse(0, hipY - 34, auraR * 0.88, auraR * 1.15, 0, 0, Math.PI * 2); ctx.fill();

                // 足元の静かな覇気リング
                const fg = ctx.createRadialGradient(0, 0, 6, 0, 0, awak ? 84 : 56);
                fg.addColorStop(0, awak ? 'rgba(56, 189, 248, 0.45)' : 'rgba(148, 163, 184, 0.26)');
                fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = fg;
                ctx.beginPath(); ctx.ellipse(0, 0, awak ? 84 : 56, 12, 0, 0, Math.PI * 2); ctx.fill();

                if (awak) {
                    drawWhiteDragonSpirit(ctx, -20, hipY - 58, 1.12, t, 0.78);
                }
            }

            // ② 重厚に翻る純白の特攻長ラン（背面ロングコート＋白銀の昇り龍刺繍＆重厚な影折れ！）
            const flutter = Math.sin(t * 0.16) * (awak ? 14 : 7);
            ctx.save();
            const coatBackG = H.cGrad(ctx, awak ? 'haku_coat_a2' : 'haku_coat2', 'linear', [-56, shY - 10, 26, 4], awak
                ? [[0, '#ffffff'], [0.48, '#e0f2fe'], [1, '#38bdf8']]
                : [[0, '#f8fafc'], [0.52, '#cbd5e1'], [1, '#64748b']]);
            ctx.fillStyle = coatBackG;
            ctx.strokeStyle = awak ? '#38bdf8' : '#334155';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(shX - 24, shY - 6);
            ctx.lineTo(shX + 22, shY - 6);
            ctx.quadraticCurveTo(hipX - 4, hipY + 34, hipX - 38 - flutter, -10);
            ctx.lineTo(hipX - 66 - flutter * 1.35, -18);
            ctx.quadraticCurveTo(hipX - 42 - flutter * 0.5, hipY + 20, shX - 28, shY + 12);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 長ラン裏地の濃紺×白銀の龍刺繍ライン
            ctx.strokeStyle = awak ? '#0284c7' : '#475569';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(shX - 18, shY + 16);
            ctx.quadraticCurveTo(hipX - 26, hipY + 12, hipX - 48 - flutter, -14);
            ctx.stroke();
            ctx.strokeStyle = awak ? '#7dd3fc' : '#f59e0b';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(hipX - 62 - flutter * 1.2, -16);
            ctx.lineTo(hipX - 38 - flutter, -10);
            ctx.stroke();
            ctx.restore();

            // ③ 後ろ腕（極太の筋骨隆々アーム＋白バンテージ拳・後ろ曲げIK固定！）
            const lElb = H.solveIK(shX - 16, shY + 6, lHandX, lHandY, 33, 32, 1, 'backArm');
            H.drawRoundedLimb(ctx, shX - 16, shY + 6, lElb.jx, lElb.jy, 13.0, 10.5, '#e2e8f0', '#334155');
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 10.5, 8.6, '#cbd5e1', '#334155');
            // 白バンテージ拳
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = awak ? '#38bdf8' : '#475569';
            ctx.lineWidth = 1.7;
            ctx.beginPath(); ctx.arc(lHandX, lHandY, 8.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // ④ 脚（重厚な純白ワイドボンタン袴風パンツ＆黒皮戦闘ブーツ）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY - 12, 49, 49, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY - 12, 49, 49, 1, 'leg');
            H.drawRoundedLimb(ctx, hipX - 10, hipY, lKnee.jx, lKnee.jy, 17.5, 13.5, '#cbd5e1', '#334155');
            H.drawRoundedLimb(ctx, lKnee.jx, lKnee.jy, lFootX, lFootY - 10, 14.0, 9.8, '#e2e8f0', '#334155');
            H.drawRoundedLimb(ctx, hipX + 10, hipY, rKnee.jx, rKnee.jy, 17.5, 13.5, '#f8fafc', '#334155');
            H.drawRoundedLimb(ctx, rKnee.jx, rKnee.jy, rFootX, rFootY - 10, 14.0, 9.8, '#f1f5f9', '#334155');
            [[lFootX, lFootY], [rFootX, rFootY]].forEach(([fx, fy]) => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(fx - 11, fy - 14, 29, 14, 3); ctx.fill(); ctx.stroke();
            });

            // ⑤ 胴体（逆三角形の分厚い胸筋＆古傷＋白サラシ＋重厚な純白長ラン立て襟＆金鎖！）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 分厚く鍛え抜かれた日焼け上半身（逆三角形シルエット）
            const chestG = H.cGrad(ctx, 'haku_chest', 'linear', [-22, -64, 22, 4], [
                [0, '#eac09b'], [0.55, '#c88c60'], [1, '#8c5633']
            ]);
            ctx.fillStyle = chestG;
            ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-23, -64); ctx.lineTo(23, -64);
            ctx.lineTo(17, 4);    ctx.lineTo(-17, 4);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 彫刻のような大胸筋・腹筋ライン＆斜め古傷！
            ctx.strokeStyle = 'rgba(92, 42, 18, 0.72)'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-16, -46); ctx.quadraticCurveTo(-7, -38, 0, -45);
            ctx.moveTo(16, -46);  ctx.quadraticCurveTo(7, -38, 0, -45);
            ctx.moveTo(0, -58);   ctx.lineTo(0, -28);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(153, 27, 27, 0.58)'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-12, -52); ctx.lineTo(10, -34);
            ctx.stroke();

            // 腹部の引き締まった白サラシ＆極太黒帯＋金龍バックル
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
            ctx.fillRect(-17.5, -26, 35, 25);
            ctx.strokeRect(-17.5, -26, 35, 25);
            ctx.beginPath();
            ctx.moveTo(-17.5, -18); ctx.lineTo(17.5, -14);
            ctx.moveTo(-17.5, -10); ctx.lineTo(17.5, -6);
            ctx.stroke();
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.3;
            ctx.fillRect(-19, -3, 38, 9); ctx.strokeRect(-19, -3, 38, 9);
            ctx.fillStyle = awak ? '#38bdf8' : '#f59e0b';
            ctx.fillRect(-6, -2, 12, 7);

            // 重厚な純白長ラン前身頃（肩パッド感＋金縁＋銀ボタン列）
            const frontG = H.cGrad(ctx, awak ? 'haku_f_a' : 'haku_f', 'linear', [-26, -66, 26, 36], [
                [0, '#ffffff'], [0.65, '#f1f5f9'], [1, '#cbd5e1']
            ]);
            ctx.fillStyle = frontG;
            ctx.strokeStyle = awak ? '#38bdf8' : '#334155'; ctx.lineWidth = 1.8;
            // 左側前身頃
            ctx.beginPath();
            ctx.moveTo(-26, -66); ctx.lineTo(-9, -63); ctx.lineTo(-11, 38); ctx.lineTo(-29, 32);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 右側前身頃
            ctx.beginPath();
            ctx.moveTo(26, -66); ctx.lineTo(10, -63); ctx.lineTo(13, 36); ctx.lineTo(29, 28);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // 威厳ある高い立て襟（純白＋濃紺内側＋金パイピング＆胸元の金鎖！）
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(-18, -76, 36, 15, 3); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = awak ? '#38bdf8' : '#334155'; ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(-20, -64); ctx.lineTo(-18, -77); ctx.lineTo(-9, -74); ctx.lineTo(-9, -62);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(20, -64); ctx.lineTo(18, -77); ctx.lineTo(10, -74); ctx.lineTo(10, -62);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // 立て襟の金装飾ライン＆鎖留め
            ctx.strokeStyle = awak ? '#7dd3fc' : '#f59e0b'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-10, -56); ctx.quadraticCurveTo(0, -49, 10, -56);
            ctx.stroke();
            // 金属ボタン列
            ctx.fillStyle = awak ? '#38bdf8' : '#f59e0b';
            [-50, -38, -26].forEach(by => {
                ctx.beginPath(); ctx.arc(16, by, 2.3, 0, Math.PI * 2); ctx.fill();
            });

            // ⑥ 頭部描画（chinY = -74 → 顔中心 -100、白い長髭が立て襟〜大胸筋へ堂々と掛かる！）
            ctx.save();
            ctx.rotate(pose === 'attack' ? 0.06 : Math.sin(t * 0.07) * 0.025);
            state.drawFace(ctx, { x: 2, y: -74, scale: 1.04 });
            ctx.restore();
            ctx.restore();

            // ⑦ 前腕（極太の純白長ラン袖＋白バンテージ拳＆白銀の覇気グロー！）
            const rElb = H.solveIK(shX + 16, shY + 6, rHandX, rHandY, 33, 32, 1, 'arm');
            H.drawRoundedLimb(ctx, shX + 16, shY + 6, rElb.jx, rElb.jy, 13.5, 11.0, '#ffffff', awak ? '#38bdf8' : '#334155');
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 11.0, 9.0, '#f8fafc', awak ? '#38bdf8' : '#334155');
            // 巻き上げた袖口カフス＆白バンテージ剛拳
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(rHandX - 5, rHandY, 7.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = awak ? '#0284c7' : '#38bdf8'; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 8.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (awak || pose === 'attack') {
                const fg = ctx.createRadialGradient(rHandX, rHandY, 2, rHandX, rHandY, 24);
                fg.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
                fg.addColorStop(0.5, 'rgba(56, 189, 248, 0.58)');
                fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = fg;
                ctx.beginPath(); ctx.arc(rHandX, rHandY, 24, 0, Math.PI * 2); ctx.fill();
            }

            // 頭上覚醒バッジ（反転補正）
            if (awak && pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX, hipY - 144);
                if (facingDir < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(12, 24, 48, 0.94)';
                ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-74, -8, 148, 17, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#e0f2fe';
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🐉✨ 真・白龍覇王覚醒!!', 0, 3.5);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const awak = !!(effect.data && effect.data.awak);

            if (effect.kind === 'silverVacuumProj') {
                // 拳圧のみで放つ白銀真空波（三日月型ソニックブーム！）
                ctx.save();
                const g = ctx.createRadialGradient(4, 0, 4, 0, 0, 42);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.45, '#bae6fd');
                g.addColorStop(0.8, 'rgba(56, 189, 248, 0.72)');
                g.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(26, 0);
                ctx.quadraticCurveTo(10, -44, -22, -32);
                ctx.quadraticCurveTo(2, 0, -22, 32);
                ctx.quadraticCurveTo(10, 44, 26, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            } else if (effect.kind === 'silverAfterimageStrike') {
                // 白銀の見切り・連環（白銀残像が踏み込んで掌底を放つ！）(worldSpace)
                const fade = Math.max(0, 1 - f / 20);
                const dir = effect.facing || 1;
                const tx = effect.data ? effect.data.targetX : (effect.x + dir * 48);
                const ty = effect.data ? effect.data.targetY : (effect.y - 95);
                ctx.save();
                ctx.globalAlpha = fade;
                // 残像シルエットダッシュ線
                ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(effect.x - dir * 55, ty);
                ctx.lineTo(tx, ty);
                ctx.stroke();
                // 白銀の拳衝撃波リング
                const r = 18 + f * 6.5;
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5 * fade;
                ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.stroke();
                drawWhiteDragonSpirit(ctx, tx - dir * 24, ty + 20, 0.65, f * 2, fade * 0.85);
                ctx.restore();
            } else if (effect.kind === 'whiteDragonDanceSuper') {
                // 超必殺：路地裏極意『白龍天翔乱舞』(worldSpace)
                const W = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
                const Ht = typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520;
                const p = f / 56;
                const alpha = p < 0.12 ? (p / 0.12) : (p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1);
                const tx = effect.x;
                const gY = effect.y;

                ctx.save();
                ctx.globalAlpha = alpha;

                // 白銀の閃光と路地裏の夜空暗転
                const bg = ctx.createLinearGradient(0, 0, 0, Ht);
                bg.addColorStop(0, 'rgba(6, 18, 42, 0.84)');
                bg.addColorStop(0.55, 'rgba(14, 116, 144, 0.50)');
                bg.addColorStop(1, 'rgba(224, 242, 254, 0.42)');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, W, Ht);

                // 前半（f < 34）：目にも留まらぬ白銀百烈拳ラッシュの残像閃光！
                if (f < 36) {
                    for (let i = 0; i < 9; i++) {
                        const ang = (i / 9) * Math.PI * 2 + f * 0.25;
                        const px = tx + Math.cos(ang) * (24 + (i % 3) * 28);
                        const py = gY - 100 + Math.sin(ang) * 52;
                        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#7dd3fc';
                        ctx.lineWidth = 4;
                        ctx.beginPath();
                        ctx.moveTo(px - Math.cos(ang) * 48, py - Math.sin(ang) * 22);
                        ctx.lineTo(px + Math.cos(ang) * 18, py + Math.sin(ang) * 10);
                        ctx.stroke();
                    }
                }

                // 後半（f >= 32）：巨大な白銀の昇り龍が夜空へ貫き上がる渾身の白龍アッパー！
                if (f >= 30) {
                    const up = (f - 30) / 26;
                    const pillarW = 115 + up * 70;
                    const pg = ctx.createLinearGradient(tx - pillarW * 0.5, 0, tx + pillarW * 0.5, 0);
                    pg.addColorStop(0, 'rgba(56, 189, 248, 0)');
                    pg.addColorStop(0.28, 'rgba(186, 230, 253, 0.82)');
                    pg.addColorStop(0.5, '#ffffff');
                    pg.addColorStop(0.72, 'rgba(186, 230, 253, 0.82)');
                    pg.addColorStop(1, 'rgba(56, 189, 248, 0)');
                    ctx.fillStyle = pg;
                    ctx.fillRect(tx - pillarW * 0.5, 0, pillarW, gY + 10);

                    drawWhiteDragonSpirit(ctx, tx, gY - 90 - up * 165, 2.2, f * 1.5, 0.96);
                }

                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 4;
                ctx.font = '900 22px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const cap = f >= 32 ? '🐉⚡ 路地裏極意・白龍天翔昇拳!!' : '🐉✨ 白銀百烈乱舞!!';
                ctx.strokeText(cap, W * 0.5, 76);
                ctx.fillText(cap, W * 0.5, 76);
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const awak = isHakuryuAwakened(fighter);

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy') {
                hakuryuAudio.playSilverStrike(moveKey === 'light3' || moveKey === 'comboHeavy');
                if (moveKey === 'light3') {
                    battleCtx.spawnCallout('🐉 覇王・白龍昇拳!!', fighter.x, fighter.y - 220, '#e0f2fe');
                }
            } else if (moveKey === 'heavy') {
                // 強：白銀真空波・龍牙掌（覚醒時は2連真空波！）
                hakuryuAudio.playSilverStrike(true);
                battleCtx.spawnCallout(awak ? '🐉⚡ 白銀二連真空波!!' : '🐉 白銀真空波・龍牙掌!!', fighter.x, fighter.y - 225, '#bae6fd');
                const shots = awak ? [6, 14] : [6];
                shots.forEach((d, idx) => {
                    battleCtx.spawnProjectile({
                        kind: 'silverVacuumProj',
                        name: '白銀真空波・龍牙掌',
                        delayFrames: d,
                        y: fighter.y - 108,
                        speed: (awak ? 19.8 : 17.5) + idx * 1.5,
                        radius: 34,
                        hitHeight: 102,
                        damage: awak ? 92 : 132,
                        hitLevel: 'high',
                        causesKnockdown: awak && idx === 1,
                        data: { awak }
                    });
                });
            } else if (moveKey === 'fwdHeavy') {
                hakuryuAudio.playForesightFlash();
                battleCtx.spawnCallout('⚡ 白龍・瞬歩剛拳!!', fighter.x, fighter.y - 225, '#e0f2fe');
                battleCtx.spawnImpactRing(fighter.x + dir * 24, fighter.y - 98, '#ffffff', '#38bdf8', 115, 5, 13);
            } else if (moveKey === 'lowHeavy') {
                hakuryuAudio.playSilverStrike(false);
                battleCtx.spawnCallout('💨 路地裏流・白銀足払い!!', fighter.x, fighter.y - 210, '#bae6fd');
            } else if (moveKey === 'special') {
                hakuryuAudio.playSilverStrike(true);
                hakuryuAudio.playForesightFlash();
                battleCtx.spawnCallout('🐉💥 初代極意・白龍崩拳!!', fighter.x, fighter.y - 230, '#ffffff');
            } else if (moveKey === 'super') {
                hakuryuAudio.playWhiteDragonRoar();
                battleCtx.flashScreen('#e0f2fe', 14);
                battleCtx.shakeScreen(18, 14);
                battleCtx.spawnCallout('🐉✨ 路地裏極意『白龍天翔乱舞』!!', fighter.x, fighter.y - 245, '#ffffff');

                const targetX = opponent
                    ? Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, opponent.x))
                    : Math.max(battleCtx.STAGE_LEFT + 55, Math.min(battleCtx.STAGE_RIGHT - 55, fighter.x + dir * 210));

                battleCtx.spawnEffect({
                    kind: 'whiteDragonDanceSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 56,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [10, 15, 20, 25, 30, 36];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = (fx.frame === 36);
                            if (Math.abs(opponent.x - fx.x) <= 230) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    hakuryuAudio.playWhiteDragonRoar();
                                    ctx2.flashScreen('#ffffff', 14);
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 120, '#ffffff', '#38bdf8', 260, 10, 22);
                                } else {
                                    hakuryuAudio.playSilverStrike(false);
                                }
                                ctx2.shakeScreen(isFinal ? 28 : 8, isFinal ? 20 : 6);
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, isFinal ? '#ffffff' : '#bae6fd', isFinal ? 32 : 14);
                                ctx2.resolveHit(opponent, {
                                    name: isFinal ? '白龍天翔昇拳・フィニッシュ' : '白銀百烈乱舞',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: isFinal ? (awak ? 186 : 168) : (awak ? 48 : 44),
                                    hitstun: isFinal ? 48 : 16,
                                    pushback: isFinal ? 40 : 4,
                                    launchVy: isFinal ? -15.5 : -2.5,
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
            const cs = fighter.customState || (fighter.customState = { hakuryuAwakened: false, hakuryuArmorCd: 0, silverFollowCd: 0 });
            if ((cs.hakuryuArmorCd || 0) > 0) cs.hakuryuArmorCd--;
            if ((cs.silverFollowCd || 0) > 0) cs.silverFollowCd--;

            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');
            const hpPct = fighter.maxHp > 0 ? (fighter.hp / fighter.maxHp) : 1;

            // HP45%以下で『真・白龍覇王覚醒』発動！
            if (!cs.hakuryuAwakened && fighter.hp > 0 && hpPct <= 0.45 && playing) {
                cs.hakuryuAwakened = true;
                hakuryuAudio.playWhiteDragonRoar();
                battleCtx.flashScreen('#e0f2fe', 14);
                battleCtx.shakeScreen(18, 14);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 110, '#ffffff', '#38bdf8', 235, 9, 20);
                battleCtx.spawnCallout('🐉✨ 真・白龍覇王覚醒!! (攻撃＆速度+18%・白銀二連真空波!)', fighter.x, fighter.y - 245, '#e0f2fe');
                const opp = battleCtx.opponent;
                if (opp && opp.hp > 0 && Math.abs(opp.x - fighter.x) < 250) {
                    opp.vx = (opp.x >= fighter.x ? 1 : -1) * 16;
                }
            }

            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.hakuryuAwakened && fighter.state !== 'attack') {
                cs.hakuryuAwakened = false;
            }

            const baseAtk = fighter.baseAtkMult || 1.28;
            fighter.atkMult = Number((baseAtk * (cs.hakuryuAwakened ? 1.18 : 1.0)).toFixed(3));
            if (cs.hakuryuAwakened && playing && fighter.hp > 0) {
                if (fighter.meter < 100) fighter.meter = Math.min(100, fighter.meter + 0.12);
                if (fighter.state === 'walk' && Math.abs(fighter.vx) > 0.1) {
                    fighter.x = Math.max(battleCtx.STAGE_LEFT, Math.min(battleCtx.STAGE_RIGHT, fighter.x + fighter.vx * 0.18));
                }
            }
        }
    });
})();
