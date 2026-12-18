'use strict';
/**
 * 2周目（裏チャレンジ）隠し乱入④：煩悩粉砕「DJ和尚・モクギョ」(mokugyo)
 * - 固有ギミック①『ジャスト木魚ビート』：
 *   頭上の木魚ビートが光るリズムに合わせて弱・強を押すと【JUST BEAT!!】発動！
 *   黄金のお経文字（「喝」「無」「空」「浄」）が追加飛び道具として発射される！
 * - 固有ギミック②『108の煩悩カウント（0〜108）』：
 *   攻撃ヒットや相手のガードで煩悩が蓄積！108到達（MAX）で次の崩し／超必殺が【煩悩滅殺ボーナス(+25%威力)】！
 * - 固有ギミック③『不動明王・背後顕現＆攻撃サポート（HP35%以下ピンチ姿）』：
 *   残HP35%以下になると、和尚の背後に恐ろしい憤怒の形相の巨大な【不動明王】が紅蓮の迦楼羅炎と共に顕現！
 *   和尚の弱・強・崩しに連動し、不動明王が【倶利伽羅剣の紅蓮斬撃】や【羂索（炎の縄）】で追撃サポート！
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

    const mokugyoAudio = {
        playMokugyoHit(isJustBeat) {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(isJustBeat ? 540 : 410, now);
            o.frequency.exponentialRampToValueAtTime(isJustBeat ? 310 : 250, now + 0.085);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(isJustBeat ? 0.28 : 0.18, now + 0.006);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.12);

            if (isJustBeat) {
                [880, 1320].forEach((f, idx) => {
                    const o2 = ac.createOscillator();
                    const g2 = ac.createGain();
                    o2.type = 'triangle';
                    o2.frequency.setValueAtTime(f, now + idx * 0.03);
                    g2.gain.setValueAtTime(0.11, now + idx * 0.03);
                    g2.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.16);
                    o2.connect(g2); g2.connect(ac.destination);
                    o2.start(now + idx * 0.03); o2.stop(now + idx * 0.03 + 0.18);
                });
            }
        },
        playTempleGong() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            [118, 236, 355, 512].forEach((freq, i) => {
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = i === 0 ? 'sine' : 'triangle';
                o.frequency.setValueAtTime(freq, now);
                o.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.85);
                g.gain.setValueAtTime(i === 0 ? 0.24 : 0.09, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.90);
                o.connect(g); g.connect(ac.destination);
                o.start(now); o.stop(now + 0.95);
            });
        },
        playMyooSlash() {
            const ac = getAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(340, now);
            o.frequency.exponentialRampToValueAtTime(75, now + 0.22);
            g.gain.setValueAtTime(0.20, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            o.connect(g); g.connect(ac.destination);
            o.start(now); o.stop(now + 0.26);
        }
    };

    const KANJI_LIST = ['喝', '無', '空', '浄'];

    function isMyooAwakened(fighter) {
        return !!(fighter && fighter.customState && fighter.customState.myooAwakened);
    }

    function getBonnou(fighter) {
        return Math.max(0, Math.min(108, Math.round(Number((fighter && fighter.customState && fighter.customState.bonnou) || 0))));
    }

    function isBeatSweetSpot(fighter) {
        const t = (fighter && fighter.animTime) || 0;
        const phase = (t % 36) / 36;
        return phase <= 0.20 || phase >= 0.82;
    }

    function addBonnou(fighter, delta, battleCtx) {
        if (!fighter) return 0;
        const cs = fighter.customState || (fighter.customState = { bonnou: 0, myooAwakened: false });
        const prev = cs.bonnou || 0;
        cs.bonnou = Math.min(108, prev + delta);
        if (prev < 108 && cs.bonnou >= 108 && battleCtx) {
            mokugyoAudio.playTempleGong();
            battleCtx.spawnCallout('📿🔥 煩悩108 MAX!! 次の崩し/超必殺が超強化!!', fighter.x, fighter.y - 215, '#fde047');
        }
        return cs.bonnou;
    }

    function drawMokugyoDeck(ctx, x, y, scale, beatGlow) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        if (beatGlow) {
            const bg = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
            bg.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
            bg.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
        }
        // 赤い座布団（木魚台）
        ctx.fillStyle = '#991b1b';
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(0, 12, 18, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 木魚本体（朱漆×木目＋ターンテーブル装飾）
        const wg = H.cGrad(ctx, 'mokugyo_wood', 'radial', [-4, -6, 3, 0, 0, 22], [
            [0, '#f59e0b'], [0.65, '#b45309'], [1, '#451a03']
        ]);
        ctx.fillStyle = wg;
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, 19, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 木魚のスリット
        ctx.strokeStyle = '#18181b'; ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.moveTo(-13, 3.5); ctx.quadraticCurveTo(0, 7.5, 13, 3.5); ctx.stroke();
        // DJレコード盤インレイ
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(-4, -3, 5.2, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    }

    // ピンチ時に和尚の背後へ顕現する「恐ろしい形相の不動明王」
    function drawFudoMyooAvatar(ctx, x, y, t, isAtk, af) {
        const hover = Math.sin(t * 0.09) * 5;
        const lungeX = isAtk ? (Math.sin(Math.min(1, (af || 0) / 14) * Math.PI) * 34) : 0;

        ctx.save();
        ctx.translate(x + lungeX, y + hover);

        // 1. 燃え上がる紅蓮の迦楼羅炎（巨大な炎の光背）
        const haloG = ctx.createRadialGradient(0, -18, 18, 0, -18, 122);
        haloG.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
        haloG.addColorStop(0.42, 'rgba(249, 115, 22, 0.56)');
        haloG.addColorStop(0.75, 'rgba(185, 28, 28, 0.40)');
        haloG.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx.fillStyle = haloG;
        ctx.beginPath(); ctx.ellipse(0, -18, 96, 124, 0, 0, Math.PI * 2); ctx.fill();

        // 炎の舌シルエット（荒々しく揺らぐ火焔）
        for (let i = 0; i < 11; i++) {
            const ang = -Math.PI * 1.15 + (i / 10) * Math.PI * 1.3;
            const flick = Math.sin(t * 0.34 + i * 1.7) * 12;
            const rIn = 52;
            const rOut = 92 + (i % 2) * 14 + flick;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(239, 68, 68, 0.78)' : 'rgba(251, 146, 60, 0.75)';
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang - 0.14) * rIn, -18 + Math.sin(ang - 0.14) * (rIn * 1.15));
            ctx.quadraticCurveTo(Math.cos(ang) * (rOut * 0.8), -18 + Math.sin(ang) * (rOut * 0.9), Math.cos(ang) * rOut, -18 + Math.sin(ang) * (rOut * 1.12));
            ctx.lineTo(Math.cos(ang + 0.14) * rIn, -18 + Math.sin(ang + 0.14) * (rIn * 1.15));
            ctx.closePath();
            ctx.fill();
        }

        // 2. 青黒不動の筋骨隆々たる巨体（上半身＋赤い条帛）
        const bodyG = H.cGrad(ctx, 'fudo_body', 'linear', [-46, -42, 46, 64], [
            [0, '#334155'], [0.45, '#1e293b'], [1, '#090d16']
        ]);
        ctx.fillStyle = bodyG;
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-44, -22);
        ctx.quadraticCurveTo(0, -40, 44, -22);
        ctx.lineTo(32, 58);
        ctx.lineTo(-32, 58);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 胸の筋肉＆赤い条帛（斜め袈裟布）
        ctx.strokeStyle = '#020617'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-22, -6); ctx.quadraticCurveTo(-8, 2, 0, -4); ctx.quadraticCurveTo(8, 2, 22, -6);
        ctx.stroke();
        ctx.fillStyle = '#b91c1c';
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-36, -24); ctx.lineTo(-14, -28); ctx.lineTo(32, 44); ctx.lineTo(14, 54);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 黄金の胸飾り（瓔珞）
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, -24, 20, 0.15, Math.PI - 0.15); ctx.stroke();

        // 3. 恐ろしい憤怒の形相の頭部（青黒肌・逆立つ炎髪・左肩の弁髪・天地眼・上下非対称の牙！）
        ctx.save();
        ctx.translate(4, -52);

        // 荒々しく逆立つ巻髪＋左側に垂れ下がる弁髪
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -8, 28, Math.PI * 0.85, Math.PI * 2.15);
        ctx.lineTo(24, 4); ctx.lineTo(-24, 4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 頭頂の蓮華髻（れんげけい）
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.ellipse(0, -34, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
        // 左肩へ垂れる弁髪（不動明王の象徴）
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-34, 18, -28, 42); ctx.stroke();

        // 恐ろしい憤怒の顔ベース（青黒い肌＋赤黒い隈取り影）
        const faceG = H.cGrad(ctx, 'fudo_face', 'radial', [4, -4, 4, 0, 0, 28], [
            [0, '#475569'], [0.6, '#1e293b'], [1, '#090d16']
        ]);
        ctx.fillStyle = faceG;
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-22, -16);
        ctx.quadraticCurveTo(0, -24, 22, -16);
        ctx.lineTo(24, 8);
        ctx.quadraticCurveTo(16, 24, 0, 25);
        ctx.quadraticCurveTo(-16, 24, -24, 8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 額の深い憤怒シワ（3本の激怒ライン）
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12, -15); ctx.quadraticCurveTo(0, -10, 12, -15);
        ctx.moveTo(-9, -11); ctx.quadraticCurveTo(0, -6, 9, -11);
        ctx.stroke();

        // 吊り上がった極太の怒り眉
        ctx.strokeStyle = '#020617'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-19, -12); ctx.lineTo(-3, -4);
        ctx.moveTo(20, -11); ctx.lineTo(4, -4);
        ctx.stroke();

        // 天地眼（右目はカッと見開き、左目は鋭く細めて睨む恐ろしい目！）
        // 左目（見開きギョロ目）
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(-10, 1, 6.5, 5.2, 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(-9, 1, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(-8.5, 1, 1.5, 0, Math.PI * 2); ctx.fill();

        // 右目（細めて睨みつける怒り眼）
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(11, 2, 6.8, 2.8, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(11.5, 2, 2.2, 0, Math.PI * 2); ctx.fill();

        // 獅子鼻
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.ellipse(1, 8, 5, 3.2, 0, 0, Math.PI * 2); ctx.fill();

        // 憤怒の口＆不動明王特有の「上下非対称の牙」（片方が上向き、片方が下向き！）
        ctx.fillStyle = '#450a0a';
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-14, 13, 28, isAtk ? 10 : 7, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.1;
        // 右側（向かって左）の牙は上向きに突き出す！
        ctx.beginPath();
        ctx.moveTo(-11, 20); ctx.lineTo(-8, 7); ctx.lineTo(-5, 20);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 左側（向かって右）の牙は下向きに突き出す！
        ctx.beginPath();
        ctx.moveTo(6, 13); ctx.lineTo(9, 26); ctx.lineTo(12, 13);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        ctx.restore();

        // 4. 左手：炎の縄「羂索（けんさく）」
        const ropeHandX = isAtk ? 58 : -44;
        const ropeHandY = isAtk ? 2 : 16;
        H.drawRoundedLimb(ctx, -38, -14, ropeHandX, ropeHandY, 14, 11, '#1e293b', '#f97316');
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(ropeHandX, ropeHandY + 10, 12, 0, Math.PI * 2); ctx.stroke();

        // 5. 右手：燃え盛る三鈷剣「倶利伽羅剣（くりからけん）」
        const swordHandX = isAtk ? 76 : 46;
        const swordHandY = isAtk ? 18 : -8;
        const swordAng = isAtk ? 1.35 : -0.18;
        H.drawRoundedLimb(ctx, 38, -14, swordHandX, swordHandY, 15, 12, '#334155', '#f97316');

        ctx.save();
        ctx.translate(swordHandX, swordHandY);
        ctx.rotate(swordAng);
        // 黄金の三鈷柄
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5;
        ctx.fillRect(-4, -2, 8, 22); ctx.strokeRect(-4, -2, 8, 22);
        ctx.fillRect(-13, -5, 26, 6); ctx.strokeRect(-13, -5, 26, 6);
        // 燃える両刃の剣身
        const bladeG = ctx.createLinearGradient(0, -86, 0, -4);
        bladeG.addColorStop(0, '#ffffff');
        bladeG.addColorStop(0.45, '#fde047');
        bladeG.addColorStop(1, '#ef4444');
        ctx.fillStyle = bladeG;
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7, -5); ctx.lineTo(-5, -72); ctx.lineTo(0, -90); ctx.lineTo(5, -72); ctx.lineTo(7, -5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();

        ctx.restore();
    }

    window.BABCharRegistry.register({
        id: 'mokugyo',
        name: 'DJ和尚・モクギョ',
        title: '🔔 煩悩粉砕DJ僧侶',
        type: 'tricky',
        rawTypeLabel: 'リズム木魚・煩悩＆不動明王援護',
        color: '#f59e0b',
        subColor: '#ef4444',
        cardColorClass: 'text-amber-300',
        unlockedByDefault: false,
        unlockTag: '🚨2周目乱入',
        unlockHint: '🚨2周目隠し乱入（裏S16〜・ジャストガード1回以上/ガード3回以上勝利）で解放',
        rumorHint: '裏チャレンジ16戦目以降、鉄壁のガード（3回以上）か見切りのジャストガードを決めて勝利すると、爆音で木魚を叩くファンキー僧侶が降臨するらしい…（2周目限定）',
        desc: 'リズム木魚・108の煩悩＆ピンチで不動明王が背後援護',
        summary: '黒法衣×五条袈裟のDJ僧侶！ビート合わせで黄金お経弾を発射し、煩悩108で超強化！HP35%以下で背後に恐ろしい形相の『不動明王』が顕現し、倶利伽羅剣＆羂索で全攻撃を炎追撃サポート！',

        headRx: 18.5,
        headRy: 20,
        portraitScale: 0.65,
        portraitOffsetX: 0,
        autoAttachFace: false,

        stats: {
            hp: 1090,
            atk: 1.08,
            speed: 6.2,
            cpuSpeed: 5.5,
            mtr: 1.12,
            jumpVy: -17.0,
            hpStep: 78,
            atkStep: 8,
            mtrStep: 9,
            isGiant: false
        },

        moves: {
            light: {
                name: 'ポクポク木魚ビート',
                cmd: '弱（ビート合わせでお経弾!）',
                attr: 'high',
                damage: 52,
                range: 174,
                startup: 4, active: 6, recovery: 5,
                lungeSpeed: 5.5, hitstun: 16, pushback: 9
            },
            light2: {
                name: '数珠スクラッチ連撃',
                attr: 'high',
                damage: 58,
                range: 190,
                startup: 4, active: 6, recovery: 6
            },
            light3: {
                name: 'バイ叩き落とし（喝!）',
                attr: 'mid',
                damage: 86,
                range: 206,
                startup: 5, active: 7, recovery: 9,
                knockdown: true
            },
            comboHeavy: {
                name: '煩悩破砕・黄金掌底',
                attr: 'mid',
                damage: 128,
                range: 214,
                startup: 6, active: 8, recovery: 11,
                knockdown: true
            },
            heavy: {
                name: '爆音お経ウェーブ『喝!!』',
                cmd: '強（ピンチ時は不動明王炎波も連動!）',
                attr: 'high',
                damage: 116,
                range: 255,
                startup: 7, active: 9, recovery: 11,
                lungeSpeed: 1.2, hitstun: 22, pushback: 16,
                suppressMeleeHit: true
            },
            fwdHeavy: {
                name: '数珠ローリングダイブ',
                cmd: '→＋強',
                attr: 'mid',
                damage: 130,
                range: 240,
                startup: 6, active: 9, recovery: 12,
                lungeSpeed: 14.4, hitstun: 24, pushback: 20,
                knockdown: true
            },
            lowHeavy: {
                name: '重低音ベース・煩悩払い',
                cmd: '↓＋強',
                attr: 'low',
                damage: 112,
                range: 226,
                startup: 7, active: 8, recovery: 13,
                lungeSpeed: 10.6, hitstun: 24, pushback: 16,
                knockdown: true
            },
            special: {
                name: '一喝・煩悩ブレイク',
                cmd: '崩しボタン（煩悩108で超威力!）',
                attr: 'break',
                damage: 152,
                range: 244,
                startup: 10, active: 11, recovery: 12,
                lungeSpeed: 7.4, hitstun: 28, pushback: 24,
                knockdown: true
            },
            super: {
                name: '除夜の鐘・108連打（煩悩滅殺）',
                cmd: '超必殺ボタン（前方近〜中距離）',
                attr: 'super',
                damage: 356,
                range: 285,
                startup: 5, active: 42, recovery: 15,
                lungeSpeed: 0, hitstun: 44, pushback: 34,
                knockdown: true,
                suppressMeleeHit: true
            }
        },

        onReset(fighter) {
            fighter.customState = { bonnou: 0, myooAwakened: false, myooSupportCd: 0 };
        },

        drawFace(ctx, headInfo, faceState, fighter) {
            const hx = headInfo.headX || 0;
            const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
            const rx = headInfo.headRx || 18.5;
            const ry = headInfo.headRy || 20;
            const fs = faceState || 'normal';
            const awak = isMyooAwakened(fighter);
            const isAtk = (fs === 'attack' || fs === 'special');
            const isHurt = (fs === 'hit' || fs === 'heavyHit');
            const isDead = (fs === 'down' || fs === 'ko');

            ctx.save();
            ctx.translate(hx, hy);

            ctx.fillStyle = '#cf9368';
            ctx.fillRect(-7, ry - 4, 14, 14);

            // ツルツル坊主頭＋テカリハイライト
            const faceG = H.cGrad(ctx, awak ? 'mokugyo_f_awak' : 'mokugyo_f', 'radial', [-4, -10, 3, 0, 0, 26], awak
                ? [[0, '#fed7aa'], [0.6, '#dc865a'], [1, '#991b1b']]
                : [[0, '#fde2c4'], [0.65, '#d6996c'], [1, '#945b35']]);
            ctx.fillStyle = faceG;
            ctx.strokeStyle = '#5c3116'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(1, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 坊主のテカリ
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath(); ctx.ellipse(-5, -13, 5.5, 2.8, -0.35, 0, Math.PI * 2); ctx.fill();

            // 額の白毫（覚醒時は黄金発光）
            ctx.fillStyle = awak ? '#fde047' : '#ef4444';
            ctx.beginPath(); ctx.arc(2, -9, awak ? 3.0 : 2.2, 0, Math.PI * 2); ctx.fill();

            // DJヘッドホン（金×黒）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.4;
            ctx.beginPath(); ctx.arc(0, -3, rx + 2.5, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(-rx - 5, -7, 8, 15, 4); ctx.fill(); ctx.stroke();

            // サングラス（ピンチ覚醒時は気迫の怒り眼が露出！）
            const eyeY = -1;
            if (isDead) {
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2;
                [-5, 8].forEach(ex => {
                    ctx.beginPath();
                    ctx.moveTo(ex - 3, eyeY - 2); ctx.lineTo(ex + 3, eyeY + 2);
                    ctx.moveTo(ex + 3, eyeY - 2); ctx.lineTo(ex - 3, eyeY + 2);
                    ctx.stroke();
                });
            } else if (awak) {
                [-5.5, 8.5].forEach(ex => {
                    ctx.fillStyle = '#09090b';
                    ctx.beginPath(); ctx.ellipse(ex, eyeY, 4.4, 3.2, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath(); ctx.arc(ex + 0.6, eyeY, 2.2, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.6;
                    ctx.beginPath(); ctx.moveTo(ex - 5, eyeY - 5.5); ctx.lineTo(ex + 4.5, eyeY - 3.2); ctx.stroke();
                });
            } else {
                ctx.fillStyle = isHurt ? '#7f1d1d' : '#09090b';
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-12, -5.5, 11.5, 8, 2.5);
                ctx.roundRect(2.5, -5.5, 11.5, 8, 2.5);
                ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-0.5, -2); ctx.lineTo(2.5, -2); ctx.stroke();
                if (isAtk) {
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-4, 1); ctx.moveTo(5, -4); ctx.lineTo(10, 1); ctx.stroke();
                }
            }

            // 口
            const my = 10.5;
            if (isAtk || isHurt || awak) {
                ctx.fillStyle = '#7f1d1d';
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.ellipse(2, my, 5.5, 4.0, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, my - 2.6, 8, 1.8);
            } else {
                ctx.strokeStyle = '#5c3116'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.moveTo(-3, my); ctx.quadraticCurveTo(2, my + 2.5, 8, my - 0.5); ctx.stroke();
            }

            ctx.restore();
        },

        drawBody(ctx, fighter, state) {
            const t = state.animTime || 0;
            const pose = state.pose;
            const af = state.attackFrame || 0;
            const facingDir = (fighter && fighter.facing) || 1;
            const awak = isMyooAwakened(fighter);
            const bonnou = getBonnou(fighter);
            const beatHit = isBeatSweetSpot(fighter);
            const groove = Math.sin(t * 0.16) * 2.0;

            ctx.save();
            if (pose === 'ko') {
                ctx.translate(0, -16);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(0, 88);
            }

            let hipX = 0, hipY = pose === 'crouch' ? -66 : -92 + groove * 0.4;
            let torsoLean = 0.05;
            let lFootX = -19, lFootY = -5, rFootX = 21, rFootY = -5;
            // 左手（奥腕）は体の前面やや下で木魚を自然に抱える位置、右手（手前腕）は横〜前方でバチを構える自然な位置！
            let lHandX = 22, lHandY = hipY - 12 + groove * 0.5;
            let rHandX = -2, rHandY = hipY - 34 - groove * 0.6;
            let malletAngle = 0.55;

            if (pose === 'walk') {
                const cyc = t * 0.28;
                lFootX = -12 + Math.sin(cyc) * 20;
                rFootX = 12 - Math.sin(cyc) * 20;
            } else if (pose === 'attack') {
                const ext = (af >= 3 && af <= 15) ? 1 : 0.25;
                torsoLean = 0.22 * ext;
                rHandX = 22 + ext * 38;
                rHandY = hipY - 32 + ext * 6;
                malletAngle = 1.45 * ext + 0.2;
            }

            const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
            const shX = hipX + sinT * 58, shY = hipY - cosT * 58;

            // 1. ピンチ時（HP35%以下）：背後に恐ろしい形相の『不動明王』が紅蓮の炎と共に常時顕現！
            if (awak && pose !== 'ko') {
                drawFudoMyooAvatar(ctx, -46, -158, t, pose === 'attack', af);
            }

            // 2. 後ろ腕（奥の左腕：胴体より奥に描画し、腰前へ伸びて木魚を支える！）
            const lShX = shX + 10, lShY = shY + 6;
            const lElb = H.solveIK(lShX, lShY, lHandX, lHandY, 28, 28, 1, 'arm');
            // 奥の広袖シルエット
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(lShX - 4, lShY - 4);
            ctx.lineTo(lElb.jx + 10, lElb.jy + 16);
            ctx.lineTo(lHandX - 4, lHandY + 10);
            ctx.lineTo(lHandX, lHandY - 5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            H.drawRoundedLimb(ctx, lElb.jx, lElb.jy, lHandX, lHandY, 9, 7.5, '#d6996c', '#5c3116');

            // 3. 脚（ゆったりした黒い法衣の袴＋白足袋＋草履）
            const lKnee = H.solveIK(hipX - 10, hipY, lFootX, lFootY, 43, 42, 1, 'leg');
            const rKnee = H.solveIK(hipX + 10, hipY, rFootX, rFootY, 43, 42, 1, 'leg');
            // 袴（裾広の和装シルエット）
            ctx.fillStyle = '#141418';
            ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(hipX - 24, hipY - 4);
            ctx.lineTo(hipX + 24, hipY - 4);
            ctx.lineTo(rFootX + 12, -16);
            ctx.lineTo(hipX + 2, -24);
            ctx.lineTo(lFootX - 12, -16);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 白足袋＋草履（赤い鼻緒）
            [[lFootX, lFootY], [rFootX, rFootY]].forEach(ft => {
                ctx.fillStyle = '#f8fafc';
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(ft[0] - 8, ft[1] - 11, 20, 10, 3); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#d97706';
                ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.3;
                ctx.beginPath(); ctx.roundRect(ft[0] - 10, ft[1] - 3, 26, 6, 2); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.moveTo(ft[0] + 6, ft[1] - 3); ctx.lineTo(ft[0] + 10, ft[1] - 8); ctx.stroke();
            });

            // 4. 胴体（本格的な黒法衣＋白襦袢の襟＋金襴の五条袈裟＋数珠）
            ctx.save();
            ctx.translate(hipX, hipY);
            ctx.rotate(torsoLean);

            // 黒法衣（着物ベース）
            ctx.fillStyle = '#141418';
            ctx.strokeStyle = '#52525b'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-24, -64); ctx.lineTo(24, -64);
            ctx.lineTo(28, 12); ctx.lineTo(-28, 12);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 白い襦袢（じゅばん）のV字襟元
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-11, -64); ctx.lineTo(11, -64); ctx.lineTo(2, -44);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 豪華な金襴の五条袈裟（肩から斜めに掛かる本格和尚スタイル）
            const kesaG = H.cGrad(ctx, 'mokugyo_kesa', 'linear', [-22, -62, 24, 6], [
                [0, '#f59e0b'], [0.45, '#b91c1c'], [0.8, '#d97706'], [1, '#78350f']
            ]);
            ctx.fillStyle = kesaG;
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-22, -62); ctx.lineTo(-3, -62); ctx.lineTo(25, -4); ctx.lineTo(25, 10); ctx.lineTo(6, 10); ctx.lineTo(-22, -44);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 袈裟の金糸格子ライン
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)'; ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(-14, -54); ctx.lineTo(18, 4);
            ctx.moveTo(-8, -56); ctx.lineTo(22, -2);
            ctx.stroke();

            // 腰の金帯
            ctx.fillStyle = '#78350f';
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4;
            ctx.fillRect(-25, -10, 50, 9);
            ctx.strokeRect(-25, -10, 50, 9);

            // 首の極太数珠ネックレス
            for (let b = 0; b < 7; b++) {
                const bx = -14 + b * 4.8;
                const by = -58 + Math.sin((b / 6) * Math.PI) * 14;
                ctx.fillStyle = b % 2 === 0 ? '#facc15' : '#92400e';
                ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.arc(bx, by, 4.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }

            state.drawFace(ctx, { x: 2, y: -70, scale: 1.0 });
            ctx.restore();

            // 5. 左手に抱えた木魚（胴体前面・腰横に自然配置）
            drawMokugyoDeck(ctx, lHandX + 10, lHandY - 6, 0.96, beatHit);

            // 6. 前腕（手前の右腕：ゆったり垂れ下がる黒法衣の広袖＋バチを握る手！）
            const rShX = shX - 10, rShY = shY + 6;
            const rElb = H.solveIK(rShX, rShY, rHandX, rHandY, 29, 29, 1, 'arm');

            // 広袖（着物特有の垂れ袖）
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#52525b'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(rShX - 6, rShY - 6);
            ctx.lineTo(rElb.jx - 12, rElb.jy + 22);
            ctx.lineTo(rHandX - 4, rHandY + 14);
            ctx.lineTo(rHandX + 2, rHandY - 4);
            ctx.lineTo(rShX + 8, rShY - 4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 手首〜握り拳
            H.drawRoundedLimb(ctx, rElb.jx, rElb.jy, rHandX, rHandY, 8.5, 7.2, '#e2a77a', '#5c3116');
            ctx.fillStyle = '#e2a77a'; ctx.strokeStyle = '#5c3116'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.arc(rHandX, rHandY, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // 木魚バイ（先端は白い布巻き／覚醒時は紅蓮発光）
            ctx.save();
            ctx.translate(rHandX + 2, rHandY);
            ctx.rotate(malletAngle);
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -30); ctx.stroke();
            ctx.fillStyle = awak ? '#ef4444' : '#f8fafc';
            ctx.strokeStyle = awak ? '#fde047' : '#78350f'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(0, -34, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();

            // 7. 頭上のビートリング＋煩悩108カウンター（反転補正）
            if (pose !== 'ko') {
                ctx.save();
                ctx.translate(hipX + 2, hipY - 138);
                if (facingDir < 0) ctx.scale(-1, 1);
                const bw = 104;
                ctx.fillStyle = 'rgba(15, 10, 22, 0.90)';
                ctx.strokeStyle = beatHit ? '#fde047' : (bonnou >= 108 ? '#ef4444' : '#f59e0b');
                ctx.lineWidth = beatHit ? 2.2 : 1.3;
                ctx.beginPath(); ctx.roundRect(-bw * 0.5, -7, bw, 17, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = bonnou >= 108 ? '#ef4444' : '#a855f7';
                ctx.fillRect(-bw * 0.5 + 2, 6, (bw - 4) * (bonnou / 108), 2.5);
                ctx.fillStyle = beatHit ? '#fde047' : '#fef08a';
                ctx.font = '900 8.8px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(beatHit ? `♪BEAT! 煩悩${bonnou}` : (awak ? `🔥明王援護 煩悩${bonnou}` : `📿 煩悩 ${bonnou}/108`), 0, 4);
                ctx.restore();
            }

            ctx.restore();
        },

        drawEffect(ctx, effect) {
            const f = effect.frame || 0;
            const maxL = Math.max(1, effect.maxLife || 36);
            if (effect.kind === 'sutraKanjiShot') {
                const ch = (effect.data && effect.data.kanji) || '喝';
                const big = !!(effect.data && effect.data.big);
                ctx.save();
                const r = big ? 30 : 20;
                const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.45);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.45, '#fde047');
                g.addColorStop(1, 'rgba(245, 158, 11, 0)');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2); ctx.fill();
                if (effect.facing < 0) ctx.scale(-1, 1);
                ctx.fillStyle = '#451a03';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
                ctx.font = `900 ${big ? 38 : 26}px "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.strokeText(ch, 0, 2);
                ctx.fillText(ch, 0, 2);
                ctx.restore();
            } else if (effect.kind === 'myooFlameSwordWave') {
                // 不動明王の倶利伽羅剣・紅蓮剣気波！
                ctx.save();
                const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 46);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.4, '#fde047');
                g.addColorStop(0.75, 'rgba(239, 68, 68, 0.85)');
                g.addColorStop(1, 'rgba(185, 28, 28, 0)');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(0, 0, 46, -Math.PI * 0.55, Math.PI * 0.55); ctx.fill();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(6, 0, 36, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
                ctx.restore();
            } else if (effect.kind === 'myooSupportSlash') {
                // 不動明王の背後連動・倶利伽羅剣斬撃サポートエフェクト！(worldSpace)
                const prog = Math.min(1, f / 10);
                const fade = Math.max(0, 1 - f / maxL);
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y - 95);
                if (effect.facing < 0) ctx.scale(-1, 1);
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 14 * fade + 3; ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-40, -75);
                ctx.quadraticCurveTo(38 * prog, -12, 62 * prog, 58 * prog);
                ctx.stroke();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5 * fade + 1.5;
                ctx.stroke();
                if (effect.data && effect.data.isRope) {
                    // 崩し時は羂索（炎の縄）リングも同時展開！
                    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
                    ctx.beginPath(); ctx.ellipse(22, 0, 48 * prog, 22, 0.2, 0, Math.PI * 2); ctx.stroke();
                }
                ctx.restore();
            } else if (effect.kind === 'joyaBellSuper') {
                const fade = f > maxL - 7 ? Math.max(0, (maxL - f) / 7) : 1;
                const swing = Math.sin(f * 0.9) * 0.14;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(effect.x, effect.y - 160);
                ctx.rotate(swing);
                const bg = H.cGrad(ctx, 'mokugyo_bell', 'linear', [-55, -75, 55, 75], [
                    [0, '#4d7c0f'], [0.4, '#365314'], [0.8, '#1a2e05'], [1, '#0f172a']
                ]);
                ctx.fillStyle = bg;
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(-36, -65); ctx.lineTo(36, -65);
                ctx.quadraticCurveTo(54, 15, 62, 68);
                ctx.lineTo(-62, 68);
                ctx.quadraticCurveTo(-54, 15, -36, -65);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 32px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('百八', 0, 18);
                ctx.rotate(-swing);
                const ringR = 55 + (f % 8) * 20;
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(0, 30, ringR, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }
        },

        onAttack(fighter, opponent, moveKey, battleCtx) {
            const dir = fighter.facing || 1;
            const just = isBeatSweetSpot(fighter);
            const awak = isMyooAwakened(fighter);
            const bonnou = getBonnou(fighter);
            const cs = fighter.customState || (fighter.customState = { bonnou: 0, myooAwakened: false, myooSupportCd: 0 });

            // 不動明王の背後連動サポート斬撃ヘルパー（ピンチ時のみ）
            const triggerMyooMeleeSupport = (dmg, isRope) => {
                if (!awak || (cs.myooSupportCd || 0) > 0) return;
                cs.myooSupportCd = 26;
                mokugyoAudio.playMyooSlash();
                const slashX = Math.max(battleCtx.STAGE_LEFT + 20, Math.min(battleCtx.STAGE_RIGHT - 20, fighter.x + dir * 125));
                battleCtx.spawnEffect({
                    kind: 'myooSupportSlash',
                    x: slashX,
                    y: battleCtx.GROUND_Y,
                    life: 16,
                    facing: dir,
                    worldSpace: true,
                    data: { isRope: !!isRope },
                    onUpdate(fx, ctx2) {
                        if (fx.frame === 6 && opponent && opponent.hp > 0 && opponent.state !== 'ko' && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                            const inFront = (opponent.x - fighter.x) * dir >= -20;
                            if (inFront && Math.abs(opponent.x - fx.x) <= 115) {
                                ctx2.spawnHitSparks(opponent.x, opponent.y - 95, '#f97316', 14);
                                ctx2.spawnCallout(isRope ? '🔥 不動明王・羂索＆倶利伽羅剣!!' : '🔥 不動明王・倶利伽羅剣追撃!!', opponent.x, opponent.y - 195, '#fde047');
                                opponent.burnTimer = Math.max(opponent.burnTimer || 0, 120);
                                ctx2.resolveHit(opponent, {
                                    name: '不動明王・倶利伽羅剣追撃',
                                    variant: isRope ? 'special' : 'light2',
                                    baseType: 'heavy',
                                    damage: dmg,
                                    hitstun: 18,
                                    pushback: isRope ? 16 : 8,
                                    meterGain: 6,
                                    hitLevel: 'mid',
                                    causesKnockdown: !!isRope
                                });
                            }
                        }
                    }
                });
            };

            if (moveKey === 'light' || moveKey === 'light2' || moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'fwdHeavy' || moveKey === 'lowHeavy') {
                mokugyoAudio.playMokugyoHit(just);
                if (just && (moveKey === 'light' || moveKey === 'light2')) {
                    const ch = KANJI_LIST[(fighter.animTime || 0) % KANJI_LIST.length];
                    battleCtx.spawnCallout(`🔔 JUST BEAT!! お経弾『${ch}』!`, fighter.x, fighter.y - 195, '#fde047');
                    battleCtx.spawnProjectile({
                        kind: 'sutraKanjiShot',
                        delayFrames: 4,
                        y: fighter.y - 110,
                        speed: 14.5,
                        radius: 26,
                        hitHeight: 100,
                        damage: 42,
                        hitLevel: 'high',
                        data: { kanji: ch, big: false }
                    });
                }
                if (awak && (moveKey === 'light3' || moveKey === 'comboHeavy' || moveKey === 'fwdHeavy' || moveKey === 'lowHeavy' || moveKey === 'light')) {
                    triggerMyooMeleeSupport(moveKey === 'light' ? 32 : 46, false);
                }
            } else if (moveKey === 'heavy') {
                mokugyoAudio.playMokugyoHit(true);
                const ch = just ? '喝' : KANJI_LIST[(fighter.animTime || 0) % KANJI_LIST.length];
                battleCtx.spawnCallout(awak ? '🔥🔔 不動明王連動・お経＆紅蓮剣気!!' : (just ? '🔔⚡ JUST BEAT 爆音『喝!!』' : `🔔 お経波動『${ch}!!』`), fighter.x, fighter.y - 200, '#fde047');
                battleCtx.spawnProjectile({
                    kind: 'sutraKanjiShot',
                    delayFrames: 6,
                    y: fighter.y - 108,
                    speed: just ? 16.5 : 13.5,
                    radius: just ? 42 : 34,
                    hitHeight: 120,
                    damage: Math.round((just ? 132 : 112)),
                    hitLevel: just ? 'mid' : 'high',
                    causesKnockdown: just,
                    data: { kanji: ch, big: true }
                });
                // ピンチ時は背後の不動明王が時間差で『倶利伽羅・紅蓮剣気波』を追加発射してサポート！
                if (awak) {
                    mokugyoAudio.playMyooSlash();
                    battleCtx.spawnProjectile({
                        kind: 'myooFlameSwordWave',
                        name: '不動明王・紅蓮剣気波',
                        delayFrames: 14,
                        y: fighter.y - 116,
                        speed: 15.8,
                        radius: 36,
                        hitHeight: 125,
                        damage: 48,
                        hitLevel: 'mid',
                        causesKnockdown: false
                    });
                }
            } else if (moveKey === 'special') {
                mokugyoAudio.playTempleGong();
                const isMax = bonnou >= 108;
                if (isMax && fighter.customState) fighter.customState.bonnou = 0;
                battleCtx.spawnCallout(isMax ? '📿💥 煩悩108一喝ブレイク!! (+25%威力)' : '🔔 一喝・煩悩ブレイク!!', fighter.x, fighter.y - 200, '#fde047');
                if (awak) triggerMyooMeleeSupport(54, true);
            } else if (moveKey === 'super') {
                mokugyoAudio.playTempleGong();
                battleCtx.flashScreen('#f59e0b', 9);
                battleCtx.shakeScreen(14, 12);
                const bonusMult = 1 + (bonnou / 108) * 0.25;
                if (fighter.customState) fighter.customState.bonnou = 0;
                battleCtx.spawnCallout(`🔔💥 除夜の鐘・108連打!! (煩悩倍率x${bonusMult.toFixed(2)})`, fighter.x, fighter.y - 215, '#fde047');
                const targetX = Math.max(battleCtx.STAGE_LEFT + 40, Math.min(battleCtx.STAGE_RIGHT - 40, fighter.x + dir * 155));
                battleCtx.spawnEffect({
                    kind: 'joyaBellSuper',
                    x: targetX,
                    y: battleCtx.GROUND_Y,
                    life: 42,
                    worldSpace: true,
                    onUpdate(fx, ctx2) {
                        const hitFrames = [7, 13, 19, 25, 31];
                        if (hitFrames.includes(fx.frame) && opponent && opponent.hp > 0 && opponent.state !== 'ko') {
                            const isFinal = fx.frame === 31;
                            const inFront = (opponent.x - fighter.x) * dir >= -25;
                            if (inFront && Math.abs(opponent.x - fx.x) <= 135) {
                                fighter.hasHit = true;
                                if (isFinal) {
                                    mokugyoAudio.playTempleGong();
                                    ctx2.spawnImpactRing(fx.x, battleCtx.GROUND_Y - 85, '#f59e0b', '#fef08a', 200, 8, 20);
                                }
                                ctx2.shakeScreen(isFinal ? 22 : 9, isFinal ? 16 : 8);
                                ctx2.resolveHit(opponent, {
                                    name: '除夜の鐘・108連打',
                                    variant: 'super',
                                    baseType: 'super',
                                    damage: Math.round((isFinal ? 160 : 49) * bonusMult),
                                    hitstun: isFinal ? 44 : 14,
                                    pushback: isFinal ? 34 : 5,
                                    launchVy: isFinal ? -13 : -3,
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
            addBonnou(fighter, 14, battleCtx);
        },

        onUpdate(fighter, dt, battleCtx) {
            const cs = fighter.customState || (fighter.customState = { bonnou: 0, myooAwakened: false, myooSupportCd: 0 });
            if ((cs.myooSupportCd || 0) > 0) cs.myooSupportCd--;

            const hpPct = fighter.hp / Math.max(1, fighter.maxHp);
            const playing = (typeof gameState !== 'undefined' && gameState === 'playing');

            if (playing && battleCtx && battleCtx.opponent && battleCtx.opponent.isBlocking && (fighter.animTime % 25 === 0)) {
                addBonnou(fighter, 5, battleCtx);
            }

            if (!cs.myooAwakened && fighter.hp > 0 && hpPct <= 0.35 && playing) {
                cs.myooAwakened = true;
                mokugyoAudio.playTempleGong();
                mokugyoAudio.playMyooSlash();
                battleCtx.flashScreen('#ef4444', 10);
                battleCtx.shakeScreen(14, 11);
                battleCtx.spawnImpactRing(fighter.x, fighter.y - 95, '#ef4444', '#fde047', 185, 7, 18);
                battleCtx.spawnCallout('🔥👹 背後・不動明王顕現!! (攻撃連動サポート＆火力+12%!)', fighter.x, fighter.y - 220, '#fde047');
            }
            if (typeof gameMode !== 'undefined' && gameMode === 'training' && fighter.isP1 && hpPct >= 0.98 && cs.myooAwakened && fighter.state !== 'attack') {
                cs.myooAwakened = false;
            }
            if (cs.myooAwakened && playing && (fighter.animTime % 30 === 0)) {
                addBonnou(fighter, 4, battleCtx);
            }

            const baseAtk = fighter.baseAtkMult || 1.08;
            fighter.atkMult = Number((baseAtk * (cs.myooAwakened ? 1.12 : 1.0)).toFixed(3));
        }
    });
})();
